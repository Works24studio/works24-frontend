"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { ProfileProgressRing } from "@/components/shared/profile-progress-ring";
import { DeleteAccountModal } from "@/components/shared/delete-account-modal";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import {
  clearLocalDraft,
  loadLocalDraft,
  saveLocalDraft,
} from "@/lib/utils/draft-storage";
import {
  computeEmployerCompletionPct,
  getProgressTone,
} from "@/lib/utils/profile-progress";
import { useAuthStore } from "@/store/auth-store";
import type { HiringAccountType } from "@/types/employer";

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

const PROFILE_STAGES = [
  { id: "stage-1", step: "1", label: "Account Type" },
  { id: "stage-2", step: "2", label: "Your Details" },
  { id: "stage-3", step: "3", label: "Organisation" },
  { id: "stage-4", step: "4", label: "Hiring Plans" },
  { id: "stage-5", step: "5", label: "Authorisation" },
] as const;

interface EmployerProfileDraftSnapshot {
  account_type: HiringAccountType;
  representative_name: string;
  representative_job_title: string;
  work_email: string;
  mobile_number: string;
  alternate_contact_number: string | null;
  organisation_name: string;
  city: string;
  industries: string[];
  company_size: string | null;
  recruitment_services: string[];
  website: string | null;
  linkedin_url: string | null;
  about: string | null;
  usual_roles: string[];
  hiring_locations: string[];
  planned_hires: number | null;
  recruiter_team_size: string | null;
  is_authorized: boolean;
}

export default function EmployerHiringProfilePage() {
  const queryClient = useQueryClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { platformUser, setPlatformUser, activeCompanyId } = useAuthStore();

  const profileQuery = useQuery({
    queryKey: ["employer-profile", activeCompanyId],
    queryFn: employerApi.getProfile,
  });

  const optionsQuery = useQuery({
    queryKey: ["employer-form-options"],
    queryFn: employerApi.getFormOptions,
  });

  const [hydrated, setHydrated] = useState(false);
  const [restoredFromExpiredSession, setRestoredFromExpiredSession] =
    useState(false);
  const [activeStageId, setActiveStageId] = useState<string>("stage-1");
  const [accountType, setAccountType] =
    useState<HiringAccountType>("DIRECT_EMPLOYER");

  // Your Details
  const [representativeName, setRepresentativeName] = useState("");
  const [representativeJobTitle, setRepresentativeJobTitle] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [verifiedEmailSnapshot, setVerifiedEmailSnapshot] = useState<
    string | null
  >(null);
  const [mobileNumber, setMobileNumber] = useState("");
  const [alternateContactNumber, setAlternateContactNumber] = useState("");

  // Organisation Details
  const [organisationName, setOrganisationName] = useState("");
  const [city, setCity] = useState("");
  const [industries, setIndustries] = useState<string[]>([]);
  const [companySize, setCompanySize] = useState("");
  const [recruitmentServices, setRecruitmentServices] = useState<string[]>([]);

  // Optional Online Presence
  const [website, setWebsite] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [about, setAbout] = useState("");

  // Optional Hiring Plans
  const [usualRoles, setUsualRoles] = useState<string[]>([]);
  const [roleInput, setRoleInput] = useState("");
  const [hiringLocations, setHiringLocations] = useState<string[]>([]);
  const [locationInput, setLocationInput] = useState("");
  const [plannedHires, setPlannedHires] = useState("");
  const [recruiterTeamSize, setRecruiterTeamSize] = useState("");

  // Authorisation & Terms
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Pop-ups & Modals
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [confirmLogoDeleteOpen, setConfirmLogoDeleteOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  useEffect(() => {
    setHydrated(false);
    setFormError(null);
  }, [activeCompanyId]);

  useEffect(() => {
    const p = profileQuery.data;
    if (!p || hydrated) return;

    const localEnvelope = loadLocalDraft<EmployerProfileDraftSnapshot>(
      "employer_profile",
      activeCompanyId || p.id,
      platformUser?.email
    );
    const recovered =
      localEnvelope && !localEnvelope.syncedToServer
        ? localEnvelope.data
        : null;

    setAccountType(recovered?.account_type ?? p.account_type);
    setRepresentativeName(
      recovered?.representative_name ??
        p.representative_name ??
        platformUser?.full_name ??
        ""
    );
    setRepresentativeJobTitle(
      recovered?.representative_job_title ?? p.representative_job_title ?? ""
    );
    const initialEmail =
      recovered?.work_email ?? p.work_email ?? platformUser?.email ?? "";
    setWorkEmail(initialEmail);
    if (p.work_email_verified && initialEmail) {
      setVerifiedEmailSnapshot(initialEmail.toLowerCase());
    } else {
      setVerifiedEmailSnapshot(null);
    }
    setMobileNumber(
      recovered?.mobile_number ?? p.mobile_number ?? platformUser?.phone ?? "+91"
    );
    setAlternateContactNumber(
      recovered?.alternate_contact_number ?? p.alternate_contact_number ?? ""
    );

    setOrganisationName(
      recovered?.organisation_name ?? p.organisation_name ?? ""
    );
    setCity(recovered?.city ?? p.city ?? "");
    setIndustries(recovered?.industries ?? p.industries ?? []);
    setCompanySize(recovered?.company_size ?? p.company_size ?? "");
    setRecruitmentServices(
      recovered?.recruitment_services ?? p.recruitment_services ?? []
    );

    setWebsite(recovered?.website ?? p.website ?? "");
    setLinkedinUrl(recovered?.linkedin_url ?? p.linkedin_url ?? "");
    setAbout(recovered?.about ?? p.about ?? "");

    setUsualRoles(recovered?.usual_roles ?? p.usual_roles ?? []);
    setHiringLocations(recovered?.hiring_locations ?? p.hiring_locations ?? []);
    const hiresVal =
      recovered?.planned_hires !== undefined
        ? recovered.planned_hires
        : p.planned_hires;
    setPlannedHires(
      hiresVal !== null && hiresVal !== undefined ? String(hiresVal) : ""
    );
    setRecruiterTeamSize(
      recovered?.recruiter_team_size ?? p.recruiter_team_size ?? ""
    );
    setIsAuthorized(
      recovered ? Boolean(recovered.is_authorized) : Boolean(p.is_authorized)
    );

    if (recovered) {
      setRestoredFromExpiredSession(true);
    }
    setHydrated(true);
  }, [profileQuery.data, hydrated, platformUser, activeCompanyId]);

  const buildPayload = () => ({
    account_type: accountType,
    representative_name: representativeName.trim(),
    representative_job_title: representativeJobTitle.trim(),
    work_email: workEmail.trim().toLowerCase(),
    mobile_number: mobileNumber.trim(),
    alternate_contact_number: alternateContactNumber.trim() || null,
    organisation_name: organisationName.trim(),
    city: city.trim(),
    industries,
    company_size: accountType === "DIRECT_EMPLOYER" ? companySize || null : null,
    recruitment_services:
      accountType === "RECRUITMENT_AGENCY" ? recruitmentServices : [],
    website: website.trim() || null,
    linkedin_url: linkedinUrl.trim() || null,
    about: about.trim() || null,
    usual_roles: usualRoles,
    hiring_locations: hiringLocations,
    planned_hires:
      accountType === "DIRECT_EMPLOYER" && plannedHires
        ? Number(plannedHires)
        : null,
    recruiter_team_size:
      accountType === "RECRUITMENT_AGENCY" && recruiterTeamSize
        ? recruiterTeamSize
        : null,
    is_authorized: isAuthorized,
    accepted_terms_and_privacy: acceptedTerms,
  });

  useEffect(() => {
    if (!hydrated) return;
    const scopeId = activeCompanyId || profileQuery.data?.id;
    const timer = setTimeout(() => {
      saveLocalDraft({
        kind: "employer_profile",
        scopeId,
        userEmail: platformUser?.email,
        title: `${organisationName.trim() || "Hiring Profile"} Draft`,
        syncedToServer: false,
        data: buildPayload(),
      });
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hydrated,
    accountType,
    representativeName,
    representativeJobTitle,
    workEmail,
    mobileNumber,
    alternateContactNumber,
    organisationName,
    city,
    industries,
    companySize,
    recruitmentServices,
    website,
    linkedinUrl,
    about,
    usualRoles,
    hiringLocations,
    plannedHires,
    recruiterTeamSize,
    isAuthorized,
  ]);

  const scrollToStage = (stageId: string) => {
    setActiveStageId(stageId);
    if (typeof document !== "undefined") {
      const el = document.getElementById(stageId);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const isEmailVerified =
    Boolean(verifiedEmailSnapshot) &&
    verifiedEmailSnapshot === workEmail.trim().toLowerCase();

  const invalidateEmployerProfileCaches = () => {
    queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    queryClient.invalidateQueries({ queryKey: ["navbar-employer-profile"] });
    queryClient.invalidateQueries({
      queryKey: ["shell-employer-profile-status"],
    });
  };

  const switchTypeMutation = useMutation({
    mutationFn: (nextType: HiringAccountType) =>
      employerApi.switchAccountType(nextType),
    onSuccess: (updated) => {
      setAccountType(updated.account_type);
      setIsAuthorized(false);
      setFormError(null);
      if (updated.account_type === "DIRECT_EMPLOYER") {
        setRecruitmentServices([]);
        setRecruiterTeamSize("");
        if (industries.length > 1) setIndustries(industries.slice(0, 1));
      } else {
        setCompanySize("");
        setPlannedHires("");
      }
      if (platformUser) {
        setPlatformUser({
          ...platformUser,
          companies: platformUser.companies.map((c) =>
            c.company_id === updated.id
              ? { ...c, account_type: updated.account_type }
              : c
          ),
        });
      }
      setToast({
        type: "success",
        title: "Workspace Mode Switched",
        message: `Switched to ${
          updated.account_type === "RECRUITMENT_AGENCY"
            ? "Recruitment Agency"
            : "Direct Employer"
        }. Please confirm hiring authorisation before saving.`,
      });
      invalidateEmployerProfileCaches();
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Switch Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const logoUploadMutation = useMutation({
    mutationFn: (file: File) => employerApi.uploadLogo(file),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Logo Updated",
        message: res.message,
      });
      invalidateEmployerProfileCaches();
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Logo Upload Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const logoRemoveMutation = useMutation({
    mutationFn: employerApi.removeLogo,
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Logo Removed",
        message: res.message,
      });
      invalidateEmployerProfileCaches();
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Removal Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const validateSubmission = (): string | null => {
    if (representativeName.trim().length < 2) {
      return "Please enter your full name in Your Details.";
    }
    if (representativeJobTitle.trim().length < 2) {
      return "Please enter your job title in Your Details.";
    }
    if (!workEmail.trim().includes("@")) {
      return "Please enter a valid work email address.";
    }
    if (mobileNumber.trim().length < 8) {
      return "Please enter a valid mobile number.";
    }
    if (organisationName.trim().length < 2) {
      return "Please enter your organisation name.";
    }
    if (city.trim().length < 2) {
      return "Please enter your organisation city.";
    }
    if (accountType === "DIRECT_EMPLOYER") {
      if (industries.length !== 1) {
        return "Please select one primary industry for your company.";
      }
      if (!companySize) {
        return "Please select your company size.";
      }
    } else {
      if (industries.length < 1) {
        return "Please select at least one industry your agency serves.";
      }
      if (recruitmentServices.length < 1) {
        return "Please select at least one recruitment service.";
      }
    }
    if (!isAuthorized) {
      return "Please confirm that you are authorised to hire for this organisation.";
    }
    if (!acceptedTerms) {
      return "Please accept the Terms of Use and Privacy Policy to continue.";
    }
    return null;
  };

  const draftMutation = useMutation({
    mutationFn: () => {
      const payload = buildPayload();
      const scopeId = activeCompanyId || profileQuery.data?.id;
      saveLocalDraft({
        kind: "employer_profile",
        scopeId,
        userEmail: platformUser?.email,
        title: `${payload.organisation_name || "Hiring Profile"} Draft`,
        syncedToServer: false,
        data: payload,
      });
      return employerApi.saveDraft(payload);
    },
    onSuccess: (res) => {
      const payload = buildPayload();
      const scopeId = activeCompanyId || profileQuery.data?.id;
      saveLocalDraft({
        kind: "employer_profile",
        scopeId,
        userEmail: platformUser?.email,
        title: `${payload.organisation_name || "Hiring Profile"} Draft`,
        syncedToServer: true,
        data: payload,
      });
      setRestoredFromExpiredSession(false);
      setFormError(null);
      setToast({
        type: "success",
        title: "Draft Saved",
        message:
          res.message ||
          "Draft saved. Your progress is preserved across sessions.",
      });
      invalidateEmployerProfileCaches();
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Draft Preserved Locally",
        message: `${extractApiErrorMessage(err)} Your draft was saved in your browser so nothing is lost.`,
      }),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const errMsg = validateSubmission();
      if (errMsg) throw new Error(errMsg);
      return employerApi.submitProfile(buildPayload());
    },
    onSuccess: (updated) => {
      clearLocalDraft("employer_profile", activeCompanyId || updated.id);
      setRestoredFromExpiredSession(false);
      setFormError(null);
      if (platformUser) {
        setPlatformUser({
          ...platformUser,
          companies: platformUser.companies.map((c) =>
            c.company_id === updated.id
              ? {
                  ...c,
                  company_name: updated.organisation_name,
                  account_type: updated.account_type,
                }
              : c
          ),
        });
      }
      setToast({
        type: "success",
        title: "Hiring Profile Saved",
        message: `Your ${
          updated.account_type === "RECRUITMENT_AGENCY"
            ? "Recruitment Agency"
            : "Employer"
        } profile is now active.`,
      });
      invalidateEmployerProfileCaches();
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err);
      setFormError(msg);
      setToast({
        type: "error",
        title: "Please Check Required Fields",
        message: msg,
      });
    },
  });

  const handleLogoFileChange = (file: File) => {
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".png") &&
      !lower.endsWith(".jpg") &&
      !lower.endsWith(".jpeg")
    ) {
      setToast({
        type: "error",
        title: "Invalid Logo Format",
        message: "Only PNG or JPG images are accepted.",
      });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setToast({
        type: "error",
        title: "Logo Too Large",
        message: "Organisation logo must be under 2 MB.",
      });
      return;
    }
    logoUploadMutation.mutate(file);
  };

  const toggleIndustry = (ind: string) => {
    if (accountType === "DIRECT_EMPLOYER") {
      setIndustries([ind]);
      return;
    }
    setIndustries((prev) =>
      prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
    );
  };

  const toggleService = (srv: string) => {
    setRecruitmentServices((prev) =>
      prev.includes(srv) ? prev.filter((x) => x !== srv) : [...prev, srv]
    );
  };

  const profile = profileQuery.data;
  const options = optionsQuery.data;

  const employerCompletionPct = computeEmployerCompletionPct({
    account_type: accountType,
    representative_name: representativeName,
    representative_job_title: representativeJobTitle,
    work_email: workEmail,
    mobile_number: mobileNumber,
    organisation_name: organisationName,
    city,
    industries,
    company_size: companySize || null,
    recruitment_services: recruitmentServices,
    is_authorized: isAuthorized,
    logo_url: profile?.logo_url ?? null,
    about: about || null,
    website: website || null,
    linkedin_url: linkedinUrl || null,
  });
  const employerProgressTone = getProgressTone(employerCompletionPct);
  const employerInitials =
    (organisationName || profile?.organisation_name || "W2")
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "W2";

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Session-Expired Draft Recovery Banner */}
        {restoredFromExpiredSession && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-4 text-xs text-[#041E42] sm:text-sm">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#9A6F26]" />
              <span>
                <strong>Draft Preserved:</strong> Your unsaved profile changes
                from before your session expired were automatically restored.
              </span>
            </div>
            <button
              type="button"
              onClick={() => draftMutation.mutate()}
              className="cursor-pointer rounded-xl bg-[#041E42] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
            >
              Sync Draft Now
            </button>
          </div>
        )}

        {/* Top Adaptive Header Card (Synced Ring + Color Tone with Navbar) */}
        <div
          style={{ perspective: "1200px" }}
          className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-center gap-4">
            <ProfileProgressRing
              percentage={employerCompletionPct}
              photoUrl={profile?.logo_url}
              initials={employerInitials}
              altText={organisationName || "Organisation Logo"}
              size={68}
              strokeWidth={5}
              imageClassName="rounded-full border border-slate-100 bg-white object-cover"
              initialsClassName="flex items-center justify-center rounded-full bg-[#041E42] text-base font-bold text-[#C69749]"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                  {profile?.profile_status === "ACTIVE"
                    ? "Active Workspace Profile"
                    : "Profile Draft"}
                </span>
                {employerCompletionPct > 0 && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors duration-300 ${employerProgressTone.pillClass}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${employerProgressTone.dotClass}`}
                    />
                    <span>{employerCompletionPct}% Complete</span>
                  </span>
                )}
              </div>
              <h1 className="mt-1.5 text-xl font-semibold text-[#041E42] sm:text-2xl">
                Hiring Profile
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Configure how your organisation hires directly or recruits for
                client mandates. Fields marked * are required.
              </p>
            </div>
          </div>

          {profile?.profile_status === "ACTIVE" && (
            <Link
              href="/employer/jobs/new"
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
            >
              <span>{profile.next_cta_label}</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          )}
        </div>

        {/* Stage Jump Bar */}
        <div className="animate-auth-enter flex gap-2 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-2xs">
          {PROFILE_STAGES.map((st) => {
            const active = activeStageId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => scrollToStage(st.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-150 sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                    active
                      ? "bg-[#C69749] text-[#041E42]"
                      : "bg-white text-[#041E42]"
                  }`}
                >
                  {st.step}
                </span>
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        {/* Admin Rejection Alert */}
        {profile?.verification_status === "REJECTED" && (
          <div className="animate-auth-enter flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 sm:text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">
                Verification Feedback from Works24 Review Team
              </p>
              <p className="mt-1">
                {profile.rejection_reason ||
                  "Please verify your official company website, work email domain, and representative details, then resubmit."}
              </p>
            </div>
          </div>
        )}

        {/* Inline Form Validation Banner */}
        {formError && (
          <div className="animate-auth-enter flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800 sm:text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{formError}</span>
          </div>
        )}

        {profileQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : (
          <div style={{ perspective: "1200px" }} className="space-y-5">
            {/* Stage 1: Account Type */}
            <section
              id="stage-1"
              style={{ animationDelay: "30ms" }}
              className="animate-auth-enter scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:p-6"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                  1. Account Type *
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  How are you hiring? Switching types preserves shared contact
                  details and resets authorisation.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={switchTypeMutation.isPending}
                  onClick={() => {
                    if (accountType !== "DIRECT_EMPLOYER") {
                      switchTypeMutation.mutate("DIRECT_EMPLOYER");
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                    accountType === "DIRECT_EMPLOYER"
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-[0_4px_0_0_#021126]"
                      : "border-slate-200 bg-[#F6F7F9]/80 text-[#041E42] hover:border-[#C69749] hover:bg-white"
                  }`}
                >
                  <Building2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      accountType === "DIRECT_EMPLOYER"
                        ? "text-[#C69749]"
                        : "text-[#041E42]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold">Direct Employer</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        accountType === "DIRECT_EMPLOYER"
                          ? "text-slate-200"
                          : "text-slate-600"
                      }`}
                    >
                      Hiring directly for your own organisation.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={switchTypeMutation.isPending}
                  onClick={() => {
                    if (accountType !== "RECRUITMENT_AGENCY") {
                      switchTypeMutation.mutate("RECRUITMENT_AGENCY");
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                    accountType === "RECRUITMENT_AGENCY"
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-[0_4px_0_0_#021126]"
                      : "border-slate-200 bg-[#F6F7F9]/80 text-[#041E42] hover:border-[#C69749] hover:bg-white"
                  }`}
                >
                  <Users
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      accountType === "RECRUITMENT_AGENCY"
                        ? "text-[#C69749]"
                        : "text-[#041E42]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold">Recruitment Agency</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        accountType === "RECRUITMENT_AGENCY"
                          ? "text-slate-200"
                          : "text-slate-600"
                      }`}
                    >
                      Recruiting on behalf of client companies.
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Stage 2: Your Details */}
            <section
              id="stage-2"
              style={{ animationDelay: "70ms" }}
              className="animate-auth-enter scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                    2. Your Details
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Representative contact details remain private on public job
                    cards
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F6F7F9] px-3 py-1 text-xs font-medium text-slate-600">
                  <Lock className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Private Contact</span>
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={representativeName}
                    onChange={(e) => setRepresentativeName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    value={representativeJobTitle}
                    onChange={(e) => setRepresentativeJobTitle(e.target.value)}
                    placeholder="e.g., Talent Lead or HR Manager"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Work Email *
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                    {isEmailVerified ? (
                      <span className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 sm:text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOtpModalOpen(true)}
                        disabled={!workEmail.includes("@")}
                        className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
                      >
                        <MailCheck className="h-4 w-4 text-[#C69749]" />
                        <span>Verify Email</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+919811122233"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Alternate Contact Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={alternateContactNumber}
                    onChange={(e) => setAlternateContactNumber(e.target.value)}
                    placeholder="Backup phone number"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Stage 3: Organisation Details */}
            <section
              id="stage-3"
              style={{ animationDelay: "110ms" }}
              className="animate-auth-enter scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:p-6"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                  3.{" "}
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "Agency Details"
                    : "Organisation Details"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Logo, website, and LinkedIn are optional and can be updated
                  anytime.
                </p>
              </div>

              <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#F6F7F9]/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#C69749] bg-white text-xs font-semibold text-[#041E42]">
                    {profile?.logo_url ? (
                      <Image
                        src={profile.logo_url}
                        alt={organisationName || "Organisation Logo"}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-[#B28336]" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#041E42] sm:text-sm">
                      {accountType === "RECRUITMENT_AGENCY"
                        ? "Agency Logo (Optional)"
                        : "Company Logo (Optional)"}
                    </p>
                    <p className="text-xs text-slate-500">
                      PNG or JPG up to 2 MB
                    </p>
                  </div>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoFileChange(file);
                    e.target.value = "";
                  }}
                />

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <button
                    type="button"
                    disabled={logoUploadMutation.isPending}
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
                  >
                    {logoUploadMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5 text-[#C69749]" />
                    )}
                    <span>
                      {profile?.logo_url ? "Replace Logo" : "Upload Logo"}
                    </span>
                  </button>

                  {profile?.logo_url && (
                    <button
                      type="button"
                      disabled={logoRemoveMutation.isPending}
                      onClick={() => setConfirmLogoDeleteOpen(true)}
                      className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 sm:text-sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency Name *"
                      : "Company Name *"}
                  </label>
                  <input
                    type="text"
                    value={organisationName}
                    onChange={(e) => setOrganisationName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency City *"
                      : "Company City *"}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru, Noida, Mumbai"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                {accountType === "DIRECT_EMPLOYER" ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Company Size *
                    </label>
                    <select
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      <option value="">Choose an employee range</option>
                      {(
                        options?.company_size_options ?? [
                          "1–10",
                          "11–50",
                          "51–200",
                          "201–500",
                          "501–1,000",
                          "1,001+",
                        ]
                      ).map((sz) => (
                        <option key={sz} value={sz}>
                          {sz} employees
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Recruitment Services * (Select one or more)
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(
                        options?.recruitment_service_options ?? [
                          "Permanent Hiring",
                          "Contract Staffing",
                          "Bulk Hiring",
                          "Executive Search",
                          "Other",
                        ]
                      ).map((srv) => {
                        const active = recruitmentServices.includes(srv);
                        return (
                          <button
                            key={srv}
                            type="button"
                            onClick={() => toggleService(srv)}
                            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                              active
                                ? "bg-[#041E42] text-white"
                                : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                            }`}
                          >
                            {srv}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency Website (Optional)"
                      : "Company Website (Optional)"}
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://yourcompany.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency LinkedIn Page (Optional)"
                      : "Company LinkedIn Page (Optional)"}
                  </label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/company/yourcompany"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-700">
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "Industries Served * (Select one or more)"
                    : "Primary Industry * (Select one)"}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(options?.industry_options ?? []).map((ind) => {
                    const active = industries.includes(ind);
                    return (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => toggleIndustry(ind)}
                        className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                          active
                            ? "bg-[#041E42] text-white"
                            : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                        }`}
                      >
                        {ind}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-700">
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "About the Agency (Optional)"
                    : "About the Company (Optional)"}
                </label>
                <textarea
                  rows={3}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Share a short overview of your organisation or hiring focus..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                />
              </div>
            </section>

            {/* Stage 4: Hiring Plans */}
            <section
              id="stage-4"
              style={{ animationDelay: "150ms" }}
              className="animate-auth-enter scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:p-6"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                  4. Hiring Plans (Optional)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Helps tailor role suggestions and hiring insights for your
                  workspace.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Roles You Recruit For"
                      : "Roles You Usually Hire For"}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = roleInput.trim();
                          if (val && !usualRoles.includes(val)) {
                            setUsualRoles([...usualRoles, val]);
                          }
                          setRoleInput("");
                        }
                      }}
                      placeholder="e.g., Backend Engineer"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = roleInput.trim();
                        if (val && !usualRoles.includes(val)) {
                          setUsualRoles([...usualRoles, val]);
                        }
                        setRoleInput("");
                      }}
                      className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
                    >
                      Add
                    </button>
                  </div>
                  {usualRoles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {usualRoles.map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1 text-xs font-medium text-white"
                        >
                          <span>{r}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setUsualRoles(usualRoles.filter((x) => x !== r))
                            }
                            aria-label={`Remove ${r}`}
                            className="cursor-pointer text-white/80 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Hiring Locations (including Remote)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = locationInput.trim();
                          if (val && !hiringLocations.includes(val)) {
                            setHiringLocations([...hiringLocations, val]);
                          }
                          setLocationInput("");
                        }
                      }}
                      placeholder="e.g., Bengaluru, Remote"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = locationInput.trim();
                        if (val && !hiringLocations.includes(val)) {
                          setHiringLocations([...hiringLocations, val]);
                        }
                        setLocationInput("");
                      }}
                      className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
                    >
                      Add
                    </button>
                  </div>
                  {hiringLocations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {hiringLocations.map((loc) => (
                        <span
                          key={loc}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-1 text-xs font-medium text-[#9A6F26]"
                        >
                          <span>{loc}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setHiringLocations(
                                hiringLocations.filter((x) => x !== loc)
                              )
                            }
                            aria-label={`Remove ${loc}`}
                            className="cursor-pointer text-[#9A6F26] hover:text-red-700"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {accountType === "DIRECT_EMPLOYER" ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Planned Number of Hires
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={plannedHires}
                      onChange={(e) => setPlannedHires(e.target.value)}
                      placeholder="e.g., 15"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Recruiter Team Size
                    </label>
                    <input
                      type="text"
                      value={recruiterTeamSize}
                      onChange={(e) => setRecruiterTeamSize(e.target.value)}
                      placeholder="e.g., 11–25 recruiters"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Stage 5: Hiring Authorisation & Save Actions */}
            <section
              id="stage-5"
              style={{ animationDelay: "190ms" }}
              className="animate-auth-enter scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:p-6"
            >
              <div className="rounded-xl border border-[#C69749]/50 bg-[#FBF7F0]/70 p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-[#041E42] sm:text-sm">
                  <input
                    type="checkbox"
                    checked={isAuthorized}
                    onChange={(e) => setIsAuthorized(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#041E42]"
                  />
                  <span>
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "I represent this agency and will only post roles I am authorised to recruit for. *"
                      : "I confirm that I am authorised to hire for this organisation. *"}
                  </span>
                </label>
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-700 sm:text-sm">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#041E42]"
                />
                <span>
                  I agree to Works24&apos;s{" "}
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

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:flex sm:justify-end">
                <button
                  type="button"
                  disabled={draftMutation.isPending || submitMutation.isPending}
                  onClick={() => draftMutation.mutate()}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-6 text-xs font-semibold text-[#9A6F26] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#C69749] hover:text-[#041E42] disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {draftMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  disabled={draftMutation.isPending || submitMutation.isPending}
                  onClick={() => submitMutation.mutate()}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-6 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 text-[#C69749]" />
                  )}
                  <span>
                    {profile?.profile_status === "ACTIVE"
                      ? "Save Profile"
                      : "Activate Hiring Profile"}
                  </span>
                </button>
              </div>
            </section>

            {/* Delete Account Section */}
            <section className="rounded-2xl border border-red-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-semibold text-red-700 sm:text-lg">
                    Delete Account
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Permanently remove your user account from Works24. If you
                    are the sole administrator of this workspace, the
                    organisation profile and job postings will also be removed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteAccountOpen(true)}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-red-300 bg-red-50 px-4 text-xs font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white sm:text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete My Account</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      <OtpVerificationModal
        isOpen={otpModalOpen}
        email={workEmail.trim()}
        purpose="verify_email"
        recipientName={representativeName}
        autoSendOnOpen={true}
        onClose={() => setOtpModalOpen(false)}
        onVerified={() => {
          setVerifiedEmailSnapshot(workEmail.trim().toLowerCase());
          setOtpModalOpen(false);
          setToast({
            type: "success",
            title: "Work Email Verified",
            message: "Your official work email is now verified.",
          });
        }}
      />

      {confirmLogoDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="animate-auth-enter w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
              Remove Organisation Logo?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Your organisation initials will appear on job listings until you
              upload a new PNG or JPG logo.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmLogoDeleteOpen(false)}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-[#041E42] hover:bg-slate-50 sm:text-sm"
              >
                Keep Logo
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLogoDeleteOpen(false);
                  logoRemoveMutation.mutate();
                }}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-red-700 sm:text-sm"
              >
                Remove Logo
              </button>
            </div>
          </div>
        </div>
      )}

      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        accountLabel={organisationName || platformUser?.email}
      />
    </EmployerShell>
  );
}