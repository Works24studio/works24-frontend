"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Download,
  FilePenLine,
  Loader2,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { ProfileProgressRing } from "@/components/shared/profile-progress-ring";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { ProfileBasicSection } from "@/components/candidate/profile/profile-basic-section";
import { ProfileExperienceSection } from "@/components/candidate/profile/profile-experience-section";
import { ProfileEducationSkills } from "@/components/candidate/profile/profile-education-skills";
import { ProfilePreferencesSection } from "@/components/candidate/profile/profile-preferences-section";
import { candidateApi } from "@/lib/api/candidate";
import { extractApiErrorMessage } from "@/lib/api/client";
import {
  clearLocalDraft,
  loadLocalDraft,
  saveLocalDraft,
} from "@/lib/utils/draft-storage";
import { clampProgress, getProgressTone } from "@/lib/utils/profile-progress";
import { useAuthStore } from "@/store/auth-store";
import type {
  AvailabilityType,
  CandidateCertificationItem,
  CandidateEducationItem,
  CandidateExperienceItem,
  CandidateProjectItem,
  CandidateSkillItem,
  EmploymentStatus,
  ExperienceMode,
  WorkMode,
} from "@/types/candidate";

interface CandidateProfileDraftSnapshot {
  experienceMode: ExperienceMode;
  currentEmploymentStatus: EmploymentStatus | "";
  fullName: string;
  currentCity: string;
  headline: string;
  aboutMe: string;
  dateOfBirth: string;
  linkedinUrl: string;
  portfolioGithubUrl: string;
  experiences: CandidateExperienceItem[];
  projects: CandidateProjectItem[];
  educations: CandidateEducationItem[];
  skills: CandidateSkillItem[];
  certifications: CandidateCertificationItem[];
  preferredJobRoles: string[];
  preferredIndustries: string[];
  workMode: WorkMode | "";
  preferredWorkLocations: string[];
  expectedCtcMin: string;
  expectedCtcMax: string;
  availabilityType: AvailabilityType | "";
  noticePeriodDays: string;
  availableFromDate: string;
}

function scrollToSection(sectionId: string) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function ProfileFormSkeleton() {
  return (
    <div className="space-y-5">
      {[1, 2, 3].map((section) => (
        <div
          key={section}
          className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="space-y-2">
              <div className="h-5 w-48 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-3.5 w-64 animate-pulse rounded-md bg-slate-100" />
            </div>
            <div className="h-8 w-28 animate-pulse rounded-xl bg-slate-200" />
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((field) => (
              <div key={field} className="space-y-2">
                <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
                <div className="h-11 w-full animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CandidateProfilePage() {
  const queryClient = useQueryClient();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const { platformUser } = useAuthStore();

  const profileQuery = useQuery({
    queryKey: ["candidate-profile-self"],
    queryFn: candidateApi.getMyProfile,
  });

  const optionsQuery = useQuery({
    queryKey: ["candidate-form-options"],
    queryFn: candidateApi.getFormOptions,
  });

  const [initialized, setInitialized] = useState(false);
  const [restoredFromExpiredSession, setRestoredFromExpiredSession] =
    useState(false);
  const [experienceMode, setExperienceMode] =
    useState<ExperienceMode>("FRESHER");
  const [currentEmploymentStatus, setCurrentEmploymentStatus] = useState<
    EmploymentStatus | ""
  >("");
  const [fullName, setFullName] = useState("");
  const [currentCity, setCurrentCity] = useState("");
  const [headline, setHeadline] = useState("");
  const [aboutMe, setAboutMe] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioGithubUrl, setPortfolioGithubUrl] = useState("");

  const [experiences, setExperiences] = useState<CandidateExperienceItem[]>([]);
  const [projects, setProjects] = useState<CandidateProjectItem[]>([]);
  const [educations, setEducations] = useState<CandidateEducationItem[]>([]);
  const [skills, setSkills] = useState<CandidateSkillItem[]>([]);
  const [certifications, setCertifications] = useState<
    CandidateCertificationItem[]
  >([]);

  const [preferredJobRoles, setPreferredJobRoles] = useState<string[]>([]);
  const [preferredIndustries, setPreferredIndustries] = useState<string[]>([]);
  const [workMode, setWorkMode] = useState<WorkMode | "">("");
  const [preferredWorkLocations, setPreferredWorkLocations] = useState<
    string[]
  >([]);
  const [expectedCtcMin, setExpectedCtcMin] = useState("");
  const [expectedCtcMax, setExpectedCtcMax] = useState("");
  const [availabilityType, setAvailabilityType] = useState<
    AvailabilityType | ""
  >("");
  const [noticePeriodDays, setNoticePeriodDays] = useState("");
  const [availableFromDate, setAvailableFromDate] = useState("");

  // Auto-tick removed: user must explicitly confirm before publishing/saving
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Track un-added chip inputs so we can guide users if they forget to click Add
  const [pendingSkillInput, setPendingSkillInput] = useState("");
  const [pendingRoleInput, setPendingRoleInput] = useState("");
  const [pendingCityInput, setPendingCityInput] = useState("");

  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    const p = profileQuery.data;
    if (!p || initialized) return;

    const localEnvelope = loadLocalDraft<CandidateProfileDraftSnapshot>(
      "candidate_profile",
      platformUser?.id,
      platformUser?.email
    );
    const recovered =
      localEnvelope && !localEnvelope.syncedToServer
        ? localEnvelope.data
        : null;

    setExperienceMode(recovered?.experienceMode ?? p.experience_mode);
    setCurrentEmploymentStatus(
      recovered?.currentEmploymentStatus ?? p.current_employment_status ?? ""
    );
    setFullName(recovered?.fullName ?? p.full_name ?? "");
    setCurrentCity(recovered?.currentCity ?? p.current_city ?? "");
    setHeadline(recovered?.headline ?? p.headline ?? "");
    setAboutMe(recovered?.aboutMe ?? p.about_me ?? "");
    setDateOfBirth(recovered?.dateOfBirth ?? p.date_of_birth ?? "");
    setLinkedinUrl(recovered?.linkedinUrl ?? p.linkedin_url ?? "");
    setPortfolioGithubUrl(
      recovered?.portfolioGithubUrl ?? p.portfolio_github_url ?? ""
    );

    setExperiences(recovered?.experiences ?? p.experiences ?? []);
    setProjects(recovered?.projects ?? p.projects ?? []);
    setEducations(
      recovered?.educations?.length
        ? recovered.educations
        : p.educations?.length
          ? p.educations
          : [
              {
                qualification: "",
                institution: "",
                field_of_study: "",
                graduation_year: new Date().getFullYear(),
                is_currently_studying: false,
              },
            ]
    );
    setSkills(recovered?.skills ?? p.skills ?? []);
    setCertifications(recovered?.certifications ?? p.certifications ?? []);

    setPreferredJobRoles(
      recovered?.preferredJobRoles ?? p.preferred_job_roles ?? []
    );
    setPreferredIndustries(
      recovered?.preferredIndustries ?? p.preferred_industries ?? []
    );
    setWorkMode(recovered?.workMode ?? p.work_mode ?? "");
    setPreferredWorkLocations(
      recovered?.preferredWorkLocations ?? p.preferred_work_locations ?? []
    );
    setExpectedCtcMin(
      recovered?.expectedCtcMin !== undefined
        ? recovered.expectedCtcMin
        : p.expected_annual_ctc_min !== null &&
            p.expected_annual_ctc_min !== undefined
          ? String(p.expected_annual_ctc_min)
          : ""
    );
    setExpectedCtcMax(
      recovered?.expectedCtcMax !== undefined
        ? recovered.expectedCtcMax
        : p.expected_annual_ctc_max !== null &&
            p.expected_annual_ctc_max !== undefined
          ? String(p.expected_annual_ctc_max)
          : ""
    );
    setAvailabilityType(
      recovered?.availabilityType ?? p.availability_type ?? ""
    );
    setNoticePeriodDays(
      recovered?.noticePeriodDays !== undefined
        ? recovered.noticePeriodDays
        : p.notice_period_days !== null && p.notice_period_days !== undefined
          ? String(p.notice_period_days)
          : ""
    );
    setAvailableFromDate(
      recovered?.availableFromDate ?? p.available_from_date ?? ""
    );

    if (recovered) {
      setRestoredFromExpiredSession(true);
    }
    setInitialized(true);
  }, [profileQuery.data, initialized, platformUser?.id, platformUser?.email]);

  const buildSnapshot = (): CandidateProfileDraftSnapshot => ({
    experienceMode,
    currentEmploymentStatus,
    fullName,
    currentCity,
    headline,
    aboutMe,
    dateOfBirth,
    linkedinUrl,
    portfolioGithubUrl,
    experiences,
    projects,
    educations,
    skills,
    certifications,
    preferredJobRoles,
    preferredIndustries,
    workMode,
    preferredWorkLocations,
    expectedCtcMin,
    expectedCtcMax,
    availabilityType,
    noticePeriodDays,
    availableFromDate,
  });

  useEffect(() => {
    if (!initialized) return;
    const timer = setTimeout(() => {
      saveLocalDraft({
        kind: "candidate_profile",
        scopeId: platformUser?.id,
        userEmail: platformUser?.email,
        title: `${fullName.trim() || "Candidate Profile"} Draft`,
        syncedToServer: false,
        data: buildSnapshot(),
      });
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    initialized,
    experienceMode,
    currentEmploymentStatus,
    fullName,
    currentCity,
    headline,
    aboutMe,
    dateOfBirth,
    linkedinUrl,
    portfolioGithubUrl,
    experiences,
    projects,
    educations,
    skills,
    certifications,
    preferredJobRoles,
    preferredIndustries,
    workMode,
    preferredWorkLocations,
    expectedCtcMin,
    expectedCtcMax,
    availabilityType,
    noticePeriodDays,
    availableFromDate,
  ]);

  // Count completed CV stages live — any 1 stage unlocks instant ATS CV download
  const completedCvStagesCount = useMemo(() => {
    let count = 0;
    if (fullName.trim() || headline.trim() || aboutMe.trim()) count += 1;
    if (
      experiences.some(
        (e) => e.job_title?.trim() || e.company_name?.trim()
      )
    ) {
      count += 1;
    }
    if (projects.some((p) => p.project_name?.trim())) count += 1;
    if (
      educations.some(
        (ed) => ed.qualification?.trim() || ed.institution?.trim()
      )
    ) {
      count += 1;
    }
    if (
      skills.some((s) => (s.canonical_name || s.name || "").trim()) ||
      pendingSkillInput.trim().length > 0 ||
      certifications.some((c) => c.certification_name?.trim())
    ) {
      count += 1;
    }
    return count;
  }, [
    fullName,
    headline,
    aboutMe,
    experiences,
    projects,
    educations,
    skills,
    pendingSkillInput,
    certifications,
  ]);

  const canDownloadCv = completedCvStagesCount > 0;

  const invalidateProfileCaches = () => {
    queryClient.invalidateQueries({ queryKey: ["candidate-profile-self"] });
    queryClient.invalidateQueries({ queryKey: ["navbar-candidate-profile"] });
    queryClient.invalidateQueries({
      queryKey: ["shell-candidate-profile-status"],
    });
    queryClient.invalidateQueries({
      queryKey: ["candidate-engagement-summary"],
    });
  };

  const isDraftCompletelyEmpty = () => {
    const validEdu = educations.some(
      (ed) => ed.qualification.trim() || ed.institution.trim()
    );
    const validSkills = skills.some((s) =>
      (s.canonical_name || s.name || "").trim()
    );
    return (
      !fullName.trim() &&
      !currentCity.trim() &&
      !headline.trim() &&
      !aboutMe.trim() &&
      !dateOfBirth &&
      !linkedinUrl.trim() &&
      !portfolioGithubUrl.trim() &&
      experiences.length === 0 &&
      projects.length === 0 &&
      !validEdu &&
      !validSkills &&
      certifications.length === 0 &&
      preferredJobRoles.length === 0 &&
      preferredIndustries.length === 0 &&
      !workMode &&
      preferredWorkLocations.length === 0 &&
      !expectedCtcMin &&
      !expectedCtcMax &&
      !availabilityType
    );
  };

  const buildPayload = () => ({
    experience_mode: experienceMode,
    current_employment_status: currentEmploymentStatus || null,
    full_name: fullName.trim(),
    current_city: currentCity.trim(),
    headline: headline.trim() || null,
    about_me: aboutMe.trim() || null,
    date_of_birth: dateOfBirth || null,
    experiences,
    projects,
    educations: educations.filter(
      (ed) => ed.qualification.trim() || ed.institution.trim()
    ),
    skills: skills
      .filter((s) => (s.canonical_name || s.name || "").trim())
      .map((s) => ({
        name: s.canonical_name || s.name || "",
        is_pinned: s.is_pinned,
      })),
    certifications,
    preferred_job_roles: preferredJobRoles,
    preferred_industries: preferredIndustries,
    preferred_employment_types: ["FULL_TIME"],
    work_mode: workMode || null,
    preferred_work_locations: preferredWorkLocations,
    expected_annual_ctc_min: expectedCtcMin ? Number(expectedCtcMin) : null,
    expected_annual_ctc_max: expectedCtcMax ? Number(expectedCtcMax) : null,
    availability_type: availabilityType || null,
    notice_period_days:
      availabilityType === "NOTICE_PERIOD" && noticePeriodDays
        ? Number(noticePeriodDays)
        : null,
    available_from_date:
      availabilityType === "SPECIFIC_DATE" && availableFromDate
        ? availableFromDate
        : null,
    linkedin_url: linkedinUrl.trim() || null,
    portfolio_github_url: portfolioGithubUrl.trim() || null,
    accepted_terms_and_privacy: acceptedTerms,
  });

  const buildDownloadCvPayload = () => {
    const cleanSkills = skills
      .filter((s) => (s.canonical_name || s.name || "").trim())
      .map((s) => ({
        name: (s.canonical_name || s.name || "").trim(),
        canonical_name: (s.canonical_name || s.name || "").trim(),
        is_pinned: s.is_pinned,
      }));

    if (pendingSkillInput.trim()) {
      cleanSkills.push({
        name: pendingSkillInput.trim(),
        canonical_name: pendingSkillInput.trim(),
        is_pinned: false,
      });
    }

    return {
      full_name: fullName.trim() || null,
      current_city: currentCity.trim() || null,
      headline: headline.trim() || null,
      about_me: aboutMe.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
      portfolio_github_url: portfolioGithubUrl.trim() || null,
      experiences: experiences.map((e) => ({
        company_name: e.company_name,
        job_title: e.job_title,
        start_month: e.start_month,
        start_year: e.start_year,
        end_month: e.end_month ?? null,
        end_year: e.end_year ?? null,
        is_current: e.is_current,
        description: e.description ?? null,
      })),
      projects: projects.map((p) => ({
        project_name: p.project_name,
        organisation_name: p.organisation_name ?? null,
        start_month: p.start_month ?? null,
        start_year: p.start_year ?? null,
        end_month: p.end_month ?? null,
        end_year: p.end_year ?? null,
        is_ongoing: p.is_ongoing,
        description: p.description ?? null,
        project_url: p.project_url ?? null,
      })),
      educations: educations
        .filter((ed) => ed.qualification?.trim() || ed.institution?.trim())
        .map((ed) => ({
          qualification: ed.qualification,
          institution: ed.institution,
          field_of_study: ed.field_of_study ?? null,
          graduation_year: ed.graduation_year,
          is_currently_studying: ed.is_currently_studying,
        })),
      skills: cleanSkills,
      certifications: certifications.map((c) => ({
        certification_name: c.certification_name,
        issuing_organisation: c.issuing_organisation ?? null,
        issue_year: c.issue_year ?? null,
        credential_url: c.credential_url ?? null,
      })),
    };
  };

  const downloadCvMutation = useMutation({
    mutationFn: () => candidateApi.downloadProfileCv(buildDownloadCvPayload()),
    onSuccess: ({ filename }) => {
      setToast({
        type: "success",
        title: "ATS CV Downloaded",
        message: `${filename} is ready (${completedCvStagesCount} of 5 profile sections included).`,
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Couldn't generate your CV",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const handleDownloadCvClick = () => {
    if (!canDownloadCv) {
      scrollToSection("basic_details");
      setToast({
        type: "info",
        title: "Complete any section first",
        message:
          "Add at least one section (such as your name, work experience, education, or skills) to download your ATS CV.",
      });
      return;
    }
    downloadCvMutation.mutate();
  };

  const photoUploadMutation = useMutation({
    mutationFn: (file: File) => candidateApi.uploadPhoto(file),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Looking great!",
        message: res.message || "Your new profile photo is live.",
      });
      invalidateProfileCaches();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Couldn't upload your photo",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const photoRemoveMutation = useMutation({
    mutationFn: candidateApi.removePhoto,
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Photo removed",
        message: res.message || "We've removed your profile photo.",
      });
      invalidateProfileCaches();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Couldn't remove photo",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const draftMutation = useMutation({
    mutationFn: () => {
      saveLocalDraft({
        kind: "candidate_profile",
        scopeId: platformUser?.id,
        userEmail: platformUser?.email,
        title: `${fullName.trim() || "Candidate Profile"} Draft`,
        syncedToServer: false,
        data: buildSnapshot(),
      });
      return candidateApi.saveDraft(buildPayload());
    },
    onSuccess: (res) => {
      saveLocalDraft({
        kind: "candidate_profile",
        scopeId: platformUser?.id,
        userEmail: platformUser?.email,
        title: `${fullName.trim() || "Candidate Profile"} Draft`,
        syncedToServer: true,
        data: buildSnapshot(),
      });
      setRestoredFromExpiredSession(false);
      setToast({
        type: "success",
        title: "Draft safely saved",
        message:
          res.message ||
          "You can come back anytime and pick up right where you left off.",
      });
      invalidateProfileCaches();
    },
    onError: (err) => {
      setToast({
        type: "warning",
        title: "Saved on this device",
        message: `${extractApiErrorMessage(err)} Don't worry — your edits are still safely stored in your browser.`,
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: () => candidateApi.submitProfile(buildPayload()),
    onSuccess: () => {
      clearLocalDraft("candidate_profile", platformUser?.id);
      setRestoredFromExpiredSession(false);
      setToast({
        type: "success",
        title: "You're live on Works24!",
        message:
          "Your profile is published and ready to be discovered by verified employers.",
      });
      invalidateProfileCaches();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Let's double-check a detail",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const checkPendingChipInputs = (): boolean => {
    if (pendingSkillInput.trim()) {
      scrollToSection("skills");
      setToast({
        type: "info",
        title: "One quick click needed",
        message: `You typed "${pendingSkillInput.trim()}" in Key Skills — click "Add Skill" (or press Enter) to add it before saving.`,
      });
      return true;
    }

    if (pendingRoleInput.trim()) {
      scrollToSection("job_preferences");
      setToast({
        type: "info",
        title: "Don't forget to add your job title",
        message: `You typed "${pendingRoleInput.trim()}" — click "Add Role" (or press Enter) so it's included in your preferences.`,
      });
      return true;
    }

    if (pendingCityInput.trim()) {
      scrollToSection("job_preferences");
      setToast({
        type: "info",
        title: "Don't forget to add your city",
        message: `You typed "${pendingCityInput.trim()}" — click "Add City" (or press Enter) so employers know where you want to work.`,
      });
      return true;
    }

    return false;
  };

  const handleSaveDraftClick = () => {
    if (checkPendingChipInputs()) return;

    if (isDraftCompletelyEmpty()) {
      setToast({
        type: "info",
        title: "Nothing to save yet",
        message:
          "Add your name, city, or any detail first — then hit Save Draft.",
      });
      return;
    }
    draftMutation.mutate();
  };

  const handlePublishClick = () => {
    if (checkPendingChipInputs()) return;

    if (!fullName.trim() || !currentCity.trim()) {
      scrollToSection("basic_details");
      setToast({
        type: "warning",
        title: "Almost there — basic details needed",
        message: !fullName.trim()
          ? "Please enter your Full Name so recruiters know who you are."
          : "Please add your Current City so we can match you with nearby roles.",
      });
      return;
    }

    if (experienceMode === "EXPERIENCED" && experiences.length === 0) {
      scrollToSection("work_experience");
      setToast({
        type: "warning",
        title: "Add your work experience",
        message:
          'Since you selected Experienced, click "Add Role" to include at least one past or current job.',
      });
      return;
    }

    const validEdu = educations.some(
      (ed) => ed.qualification.trim() && ed.institution.trim()
    );
    if (!validEdu) {
      scrollToSection("education");
      setToast({
        type: "warning",
        title: "Add your education",
        message:
          "Please fill in your Qualification and College/University before publishing.",
      });
      return;
    }

    const validSkills = skills.filter((s) =>
      (s.canonical_name || s.name || "").trim()
    );
    if (validSkills.length < 3) {
      scrollToSection("skills");
      const remaining = 3 - validSkills.length;
      setToast({
        type: "warning",
        title: `Add ${remaining} more skill${remaining === 1 ? "" : "s"}`,
        message:
          'Type a skill and click "Add Skill" (or press Enter). Adding at least 3 skills helps our AI match you to better jobs.',
      });
      return;
    }

    if (preferredJobRoles.length === 0) {
      scrollToSection("job_preferences");
      setToast({
        type: "warning",
        title: "What role are you looking for?",
        message:
          'Type a job title under Job Preferences and click "Add Role" (or press Enter) to add it.',
      });
      return;
    }

    if (workMode !== "REMOTE" && preferredWorkLocations.length === 0) {
      scrollToSection("job_preferences");
      setToast({
        type: "warning",
        title: "Where would you like to work?",
        message:
          'Type a city under Preferred Cities and click "Add City" (or press Enter) — or switch Work Mode to Remote.',
      });
      return;
    }

    if (!acceptedTerms) {
      scrollToSection("terms_confirmation");
      setToast({
        type: "warning",
        title: "Quick confirmation needed",
        message:
          "Please tick the confirmation box below to agree to our Terms of Use and Privacy Policy.",
      });
      return;
    }

    publishMutation.mutate();
  };

  const handlePhotoFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setToast({
        type: "warning",
        title: "That photo is a bit large",
        message: "Please pick a PNG, JPG, or WEBP image under 2 MB.",
      });
      return;
    }
    photoUploadMutation.mutate(file);
    e.target.value = "";
  };

  const profile = profileQuery.data;
  const completenessScore = clampProgress(profile?.completeness_score);
  const progressTone = getProgressTone(completenessScore);
  const initials =
    (fullName || profile?.full_name || "U")
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "W2";

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="animate-auth-enter space-y-5">
        {/* Session-Expired Draft Recovery Banner */}
        {restoredFromExpiredSession && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-4 text-xs text-[#041E42] sm:text-sm">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#9A6F26]" />
              <span>
                <strong>Draft Restored:</strong> Your unsaved profile edits from
                before your session expired are back.
              </span>
            </div>
            <button
              type="button"
              onClick={() => draftMutation.mutate()}
              className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
            >
              Save Draft Now
            </button>
          </div>
        )}

        {/* Top Profile Header (Synced Ring + Color Tone with Navbar) */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs xl:flex-row xl:items-center xl:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <ProfileProgressRing
                percentage={completenessScore}
                photoUrl={profile?.photo_url}
                initials={initials}
                altText={fullName || "Candidate Photo"}
                size={72}
                strokeWidth={5}
                imageClassName="rounded-full border border-white/80 bg-white object-cover shadow-xs"
                initialsClassName="flex items-center justify-center rounded-full bg-[#041E42] text-base font-bold text-[#C69749]"
              />
              <button
                type="button"
                disabled={photoUploadMutation.isPending}
                onClick={() => photoInputRef.current?.click()}
                title="Upload or change profile photo"
                className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#041E42] text-[#C69749] shadow-md transition-transform hover:scale-105"
              >
                {photoUploadMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoFileSelected}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-semibold text-[#041E42] sm:text-2xl">
                  My Profile
                </h2>
                {profile && completenessScore > 0 && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold tabular-nums transition-colors duration-300 ${progressTone.pillClass}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${progressTone.dotClass}`}
                    />
                    <span>{completenessScore}% Complete</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {profile?.profile_status === "ACTIVE"
                  ? "Live Profile · Visible to verified hiring teams"
                  : "Draft · Employers can see your profile once you publish it."}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="cursor-pointer font-semibold text-[#9A6F26] hover:underline"
                >
                  {profile?.photo_url ? "Change Photo" : "Add Photo"}
                </button>
                {profile?.photo_url && (
                  <button
                    type="button"
                    disabled={photoRemoveMutation.isPending}
                    onClick={() => photoRemoveMutation.mutate()}
                    className="inline-flex cursor-pointer items-center gap-1 font-medium text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Uniform h-10 Header Actions: Download CV (any stage done) | Sync CV | Upload CV */}
          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:shrink-0 sm:items-center">
            <button
              type="button"
              disabled={downloadCvMutation.isPending}
              onClick={handleDownloadCvClick}
              title={
                canDownloadCv
                  ? `Download ATS PDF CV (${completedCvStagesCount} of 5 sections ready)`
                  : "Complete any section of your profile to download your CV"
              }
              className={`inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-all duration-200 sm:w-auto sm:text-sm ${
                canDownloadCv
                  ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42] shadow-[0_3px_0_0_rgba(198,151,73,0.45)] hover:-translate-y-0.5 hover:bg-[#C69749] hover:text-[#041E42] active:translate-y-0"
                  : "border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300"
              } disabled:opacity-60`}
            >
              {downloadCvMutation.isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#9A6F26]" />
              ) : (
                <Download
                  className={`h-4 w-4 shrink-0 ${
                    canDownloadCv ? "text-[#9A6F26]" : "text-slate-400"
                  }`}
                />
              )}
              <span>
                {downloadCvMutation.isPending ? "Preparing CV..." : "Download CV"}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 sm:contents">
              <Link
                href="/candidate/cv-tools#sync"
                className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 sm:w-auto sm:text-sm"
              >
                <RefreshCw className="h-4 w-4 shrink-0 text-[#C69749]" />
                <span>Sync CV</span>
              </Link>

              <Link
                href="/candidate/cv-tools"
                className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C69749] bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] px-4 text-xs font-semibold text-white shadow-[0_3px_0_0_#2A030A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5B869] hover:from-[#6A1020] hover:via-[#540B18] hover:to-[#3E0610] active:translate-y-0 sm:w-auto sm:text-sm"
              >
                <FilePenLine className="h-4 w-4 shrink-0 text-[#E5B869]" />
                <span>Upload CV</span>
              </Link>
            </div>
          </div>
        </div>

        {profileQuery.isLoading ? (
          <ProfileFormSkeleton />
        ) : (
          <>
            <ProfileBasicSection
              experienceMode={experienceMode}
              onChangeExperienceMode={setExperienceMode}
              currentEmploymentStatus={currentEmploymentStatus}
              onChangeEmploymentStatus={setCurrentEmploymentStatus}
              fullName={fullName}
              onChangeFullName={setFullName}
              currentCity={currentCity}
              onChangeCurrentCity={setCurrentCity}
              headline={headline}
              onChangeHeadline={setHeadline}
              aboutMe={aboutMe}
              onChangeAboutMe={setAboutMe}
              dateOfBirth={dateOfBirth}
              onChangeDateOfBirth={setDateOfBirth}
              linkedinUrl={linkedinUrl}
              onChangeLinkedinUrl={setLinkedinUrl}
              portfolioGithubUrl={portfolioGithubUrl}
              onChangePortfolioGithubUrl={setPortfolioGithubUrl}
              email={profile?.email ?? ""}
              phone={profile?.phone}
              totalExperienceLabel={
                profile?.total_experience_label ?? "Fresher (0 months)"
              }
              formOptions={optionsQuery.data}
            />

            <ProfileExperienceSection
              experienceMode={experienceMode}
              experiences={experiences}
              onChangeExperiences={setExperiences}
              projects={projects}
              onChangeProjects={setProjects}
            />

            <ProfileEducationSkills
              educations={educations}
              onChangeEducations={setEducations}
              skills={skills}
              onChangeSkills={setSkills}
              certifications={certifications}
              onChangeCertifications={setCertifications}
              skillInput={pendingSkillInput}
              onChangeSkillInput={setPendingSkillInput}
            />

            <ProfilePreferencesSection
              preferredJobRoles={preferredJobRoles}
              onChangePreferredJobRoles={setPreferredJobRoles}
              preferredIndustries={preferredIndustries}
              onChangePreferredIndustries={setPreferredIndustries}
              workMode={workMode}
              onChangeWorkMode={setWorkMode}
              preferredWorkLocations={preferredWorkLocations}
              onChangePreferredWorkLocations={setPreferredWorkLocations}
              expectedCtcMin={expectedCtcMin}
              onChangeExpectedCtcMin={setExpectedCtcMin}
              expectedCtcMax={expectedCtcMax}
              onChangeExpectedCtcMax={setExpectedCtcMax}
              availabilityType={availabilityType}
              onChangeAvailabilityType={setAvailabilityType}
              noticePeriodDays={noticePeriodDays}
              onChangeNoticePeriodDays={setNoticePeriodDays}
              availableFromDate={availableFromDate}
              onChangeAvailableFromDate={setAvailableFromDate}
              formOptions={optionsQuery.data}
              roleInput={pendingRoleInput}
              onChangeRoleInput={setPendingRoleInput}
              locInput={pendingCityInput}
              onChangeLocInput={setPendingCityInput}
            />

            {/* Confirmation & Save Bar (Unchecked by default) */}
            <div
              id="terms_confirmation"
              className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
            >
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700 sm:text-sm">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#041E42]"
                />
                <span>
                  I confirm that the profile details above are accurate and agree
                  to Works24&apos;s{" "}
                  <Link
                    href="/terms"
                    className="font-medium text-[#041E42] underline"
                  >
                    Terms of Use
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy-policy"
                    className="font-medium text-[#041E42] underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:flex sm:items-center sm:justify-end">
                <button
                  type="button"
                  disabled={draftMutation.isPending || publishMutation.isPending}
                  onClick={handleSaveDraftClick}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C69749] bg-white px-6 text-xs font-semibold text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {draftMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 shrink-0 text-[#B28336]" />
                  )}
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  disabled={draftMutation.isPending || publishMutation.isPending}
                  onClick={handlePublishClick}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-6 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {publishMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 shrink-0 text-[#C69749]" />
                  )}
                  <span>
                    {profile?.profile_status === "ACTIVE"
                      ? "Save Changes"
                      : "Publish Profile"}
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </CandidateShell>
  );
}