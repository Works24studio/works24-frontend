"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Coins,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobPreviewModal } from "@/components/employer/job-preview-modal";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { platformBillingApi } from "@/lib/api/billing";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import {
  extractApiErrorMessage,
  isBillingPaymentRequiredError,
} from "@/lib/api/client";
import {
  clearLocalDraft,
  loadLocalDraft,
  saveLocalDraft,
} from "@/lib/utils/draft-storage";
import { useAuthStore } from "@/store/auth-store";
import type {
  EmployerEmploymentType,
  EmployerExperienceRange,
  EmployerJobItem,
  EmployerJobPayload,
  EmployerWorkplaceType,
} from "@/types/employer-jobs";

type JobPreviewData = {
  job_title: string;
  hiring_organisation_display: string;
  is_client_confidential: boolean;
  company_logo_url?: string | null;
  department: string;
  workforce_track: string;
  number_of_openings: number;
  employment_type: string;
  workplace_type: string;
  job_location?: string | null;
  remote_location_restriction?: string | null;
  experience_range: string;
  target_skills: string[];
  educational_qualification?: string | null;
  max_notice_period?: string | null;
  salary_min_lpa?: number | null;
  salary_max_lpa?: number | null;
  working_days?: string | null;
  work_shift?: string | null;
  benefits_and_perks: string[];
  application_deadline?: string | null;
  job_description: string;
};

interface EmployerJobDraftSnapshot {
  activeDraftId: string | null;
  clientCompanyId: string;
  isClientConfidential: boolean;
  jobTitle: string;
  department: string;
  workforceTrack: string;
  openings: string;
  employmentType: EmployerEmploymentType;
  workplaceType: EmployerWorkplaceType;
  jobLocation: string;
  remoteRestriction: string;
  experienceRange: EmployerExperienceRange;
  salaryMinLpa: string;
  salaryMaxLpa: string;
  skills: string[];
  qualification: string;
  maxNoticePeriod: string;
  workingDays: string;
  workShift: string;
  travelRequired: boolean;
  perks: string[];
  jobDescription: string;
  applicationDeadline: string;
}

function JobWizardSkeleton() {
  return (
    <div className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-72 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-xl bg-slate-200" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className="h-11 animate-pulse rounded-xl bg-[#F6F7F9]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((f) => (
          <div key={f} className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NewEmployerJobPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const activeCompany =
    getActiveCompany() ??
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";
  const orgName = activeCompany?.company_name ?? "Works24 Partner";
  const companyScopeId = activeCompany?.company_id ?? activeCompanyId;

  const [hydratedDraft, setHydratedDraft] = useState(false);
  const [restoredFromExpiredSession, setRestoredFromExpiredSession] =
    useState(false);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stepNotice, setStepNotice] = useState<string | null>(null);
  const [billingGateError, setBillingGateError] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<JobPreviewData | null>(null);
  const [popupEditJob, setPopupEditJob] = useState<EmployerJobItem | null>(
    null
  );

  // Step 1: Role & Client Mandate
  const [clientCompanyId, setClientCompanyId] = useState("");
  const [isClientConfidential, setIsClientConfidential] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientCity, setNewClientCity] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("IT");
  const [workforceTrack, setWorkforceTrack] = useState("IT");
  const [openings, setOpenings] = useState("1");
  const [employmentType, setEmploymentType] =
    useState<EmployerEmploymentType>("FULL_TIME");
  const [workplaceType, setWorkplaceType] =
    useState<EmployerWorkplaceType>("HYBRID");
  const [jobLocation, setJobLocation] = useState("");
  const [remoteRestriction, setRemoteRestriction] = useState("");

  // Step 2: Requirements & CTC
  const [experienceRange, setExperienceRange] =
    useState<EmployerExperienceRange>("1_3");
  const [salaryMinLpa, setSalaryMinLpa] = useState("");
  const [salaryMaxLpa, setSalaryMaxLpa] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [qualification, setQualification] = useState("");
  const [maxNoticePeriod, setMaxNoticePeriod] = useState("UP_TO_30_DAYS");
  const [workingDays, setWorkingDays] = useState("FIVE_DAYS");
  const [workShift, setWorkShift] = useState("DAY");
  const [travelRequired, setTravelRequired] = useState(false);
  const [perks, setPerks] = useState<string[]>([
    "Health Insurance",
    "PF & Gratuity",
  ]);
  const [perkInput, setPerkInput] = useState("");

  // Step 3: Description & Deadline
  const [jobDescription, setJobDescription] = useState("");
  const [applicationDeadline, setApplicationDeadline] = useState("");

  // Hydrate any locally preserved job draft after session expiration
  useEffect(() => {
    const localEnvelope = loadLocalDraft<EmployerJobDraftSnapshot>(
      "employer_job",
      companyScopeId,
      platformUser?.email
    );
    if (localEnvelope && !localEnvelope.syncedToServer && localEnvelope.data) {
      const d = localEnvelope.data;
      setActiveDraftId(d.activeDraftId ?? null);
      setClientCompanyId(d.clientCompanyId ?? "");
      setIsClientConfidential(Boolean(d.isClientConfidential));
      setJobTitle(d.jobTitle ?? "");
      setDepartment(d.department || "IT");
      setWorkforceTrack(d.workforceTrack || "IT");
      setOpenings(d.openings || "1");
      setEmploymentType(d.employmentType || "FULL_TIME");
      setWorkplaceType(d.workplaceType || "HYBRID");
      setJobLocation(d.jobLocation ?? "");
      setRemoteRestriction(d.remoteRestriction ?? "");
      setExperienceRange(d.experienceRange || "1_3");
      setSalaryMinLpa(d.salaryMinLpa ?? "");
      setSalaryMaxLpa(d.salaryMaxLpa ?? "");
      setSkills(d.skills ?? []);
      setQualification(d.qualification ?? "");
      setMaxNoticePeriod(d.maxNoticePeriod || "UP_TO_30_DAYS");
      setWorkingDays(d.workingDays || "FIVE_DAYS");
      setWorkShift(d.workShift || "DAY");
      setTravelRequired(Boolean(d.travelRequired));
      setPerks(d.perks ?? ["Health Insurance", "PF & Gratuity"]);
      setJobDescription(d.jobDescription ?? "");
      setApplicationDeadline(d.applicationDeadline ?? "");
      setRestoredFromExpiredSession(true);
    }

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const preselectClient = params.get("client_id");
      if (preselectClient) setClientCompanyId(preselectClient);
    }
    setHydratedDraft(true);
  }, [companyScopeId, platformUser?.email]);

  const buildSnapshot = (): EmployerJobDraftSnapshot => ({
    activeDraftId,
    clientCompanyId,
    isClientConfidential,
    jobTitle,
    department,
    workforceTrack,
    openings,
    employmentType,
    workplaceType,
    jobLocation,
    remoteRestriction,
    experienceRange,
    salaryMinLpa,
    salaryMaxLpa,
    skills,
    qualification,
    maxNoticePeriod,
    workingDays,
    workShift,
    travelRequired,
    perks,
    jobDescription,
    applicationDeadline,
  });

  // Continuous debounced local autosave so session expiry never loses job draft edits
  useEffect(() => {
    if (!hydratedDraft) return;
    const hasContent =
      jobTitle.trim().length > 0 ||
      jobLocation.trim().length > 0 ||
      jobDescription.trim().length > 0 ||
      skills.length > 0;
    if (!hasContent) return;

    const timer = setTimeout(() => {
      saveLocalDraft({
        kind: "employer_job",
        scopeId: companyScopeId,
        userEmail: platformUser?.email,
        title: jobTitle.trim() || "Untitled Job Draft",
        syncedToServer: false,
        data: buildSnapshot(),
      });
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hydratedDraft,
    activeDraftId,
    clientCompanyId,
    isClientConfidential,
    jobTitle,
    department,
    workforceTrack,
    openings,
    employmentType,
    workplaceType,
    jobLocation,
    remoteRestriction,
    experienceRange,
    salaryMinLpa,
    salaryMaxLpa,
    skills,
    qualification,
    maxNoticePeriod,
    workingDays,
    workShift,
    travelRequired,
    perks,
    jobDescription,
    applicationDeadline,
  ]);

  const optionsQuery = useQuery({
    queryKey: ["employer-job-form-options"],
    queryFn: employerJobsApi.getFormOptions,
  });

  const billingStatusQuery = useQuery({
    queryKey: ["platform-billing-status", companyScopeId],
    queryFn: () => platformBillingApi.getStatus(companyScopeId),
    enabled: Boolean(companyScopeId),
    staleTime: 30_000,
    retry: false,
  });

  const clientsQuery = useQuery({
    queryKey: ["employer-clients-list", activeCompanyId],
    queryFn: employerJobsApi.listClientCompanies,
    enabled: Boolean(isAgency),
  });

  const activateFreeMutation = useMutation({
    mutationFn: () => platformBillingApi.activateFreePlan(companyScopeId),
    onSuccess: (res) => {
      setBillingGateError(null);
      queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
      setToast({
        type: "success",
        title: "Free Plan Activated",
        message: res.message,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Activate Free Plan",
        message: extractApiErrorMessage(err),
      }),
  });

  const addClientMutation = useMutation({
    mutationFn: () =>
      employerJobsApi.addClientCompany({
        client_name: newClientName.trim(),
        client_city: newClientCity.trim() || undefined,
      }),
    onSuccess: (created) => {
      setClientCompanyId(created.id);
      setNewClientName("");
      setNewClientCity("");
      setStepNotice(null);
      setToast({
        type: "success",
        title: "Client Company Added",
        message: `${created.client_name} is now selected for this vacancy.`,
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-clients-list", activeCompanyId],
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Add Client",
        message: extractApiErrorMessage(err),
      }),
  });

  const buildPublishPayload = (): EmployerJobPayload => ({
    job_title: jobTitle.trim(),
    department,
    workforce_track: workforceTrack,
    number_of_openings: Math.max(1, Number(openings) || 1),
    employment_type: employmentType,
    workplace_type: workplaceType,
    job_location: jobLocation.trim() || null,
    remote_location_restriction:
      workplaceType === "REMOTE" ? remoteRestriction.trim() || null : null,
    application_deadline: applicationDeadline || null,
    job_description: jobDescription.trim(),
    experience_range: experienceRange,
    target_skills: skills,
    educational_qualification: qualification.trim() || null,
    max_notice_period: maxNoticePeriod || null,
    required_languages: [],
    industry_experience: [],
    travel_required: travelRequired,
    salary_min_lpa: salaryMinLpa ? Number(salaryMinLpa) : null,
    salary_max_lpa: salaryMaxLpa ? Number(salaryMaxLpa) : null,
    working_days: workingDays || null,
    work_shift: workShift || null,
    benefits_and_perks: perks,
    client_company_id: isAgency ? clientCompanyId || null : null,
    is_client_confidential: isAgency ? isClientConfidential : false,
  });

  const validateStep1 = (): string | null => {
    if (isAgency && !clientCompanyId) {
      return "Select a client company or quick-add one above before continuing.";
    }
    if (jobTitle.trim().length < 2) {
      return "Enter a clear role title (at least 2 characters).";
    }
    if (
      (workplaceType === "ONSITE" || workplaceType === "HYBRID") &&
      !jobLocation.trim()
    ) {
      return "Enter a city/location for On-site and Hybrid roles.";
    }
    return null;
  };

  const validateStep2 = (): string | null => {
    const minSal = salaryMinLpa ? Number(salaryMinLpa) : null;
    const maxSal = salaryMaxLpa ? Number(salaryMaxLpa) : null;
    if (minSal !== null && maxSal !== null && minSal > maxSal) {
      return "Minimum salary (LPA) cannot be higher than maximum salary (LPA).";
    }
    return null;
  };

  const validateBeforePreviewOrPublish = (): string | null => {
    const s1 = validateStep1();
    if (s1) return s1;
    const s2 = validateStep2();
    if (s2) return s2;
    if (jobDescription.trim().length < 20) {
      return "Write at least 20 characters in the role description so candidates know what to expect.";
    }
    return null;
  };

  const handleNextStep = () => {
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setStepNotice(err);
        return;
      }
      setStepNotice(null);
      setStep(2);
      return;
    }
    if (step === 2) {
      const err = validateStep2();
      if (err) {
        setStepNotice(err);
        return;
      }
      setStepNotice(null);
      setStep(3);
    }
  };

  const previewMutation = useMutation({
    mutationFn: () => {
      const err = validateBeforePreviewOrPublish();
      if (err) throw new Error(err);
      return employerJobsApi.previewJob(buildPublishPayload());
    },
    onSuccess: (res) => {
      setStepNotice(null);
      setPreviewData(res.preview);
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Preview Not Ready",
        message: extractApiErrorMessage(err),
      }),
  });

  const draftMutation = useMutation({
    mutationFn: () => {
      saveLocalDraft({
        kind: "employer_job",
        scopeId: companyScopeId,
        userEmail: platformUser?.email,
        title: jobTitle.trim() || "Untitled Job Draft",
        syncedToServer: false,
        data: buildSnapshot(),
      });
      const draftPayload: Partial<EmployerJobPayload> = {
        ...buildPublishPayload(),
        job_title: jobTitle.trim() || "Untitled Draft Job",
        job_description: jobDescription.trim() || undefined,
      };
      return activeDraftId
        ? employerJobsApi.updateDraft(activeDraftId, draftPayload)
        : employerJobsApi.createDraft(draftPayload);
    },
    onSuccess: (res) => {
      setActiveDraftId(res.job.id);
      saveLocalDraft({
        kind: "employer_job",
        scopeId: companyScopeId,
        userEmail: platformUser?.email,
        title: res.job.job_title || "Saved Job Draft",
        syncedToServer: true,
        data: { ...buildSnapshot(), activeDraftId: res.job.id },
      });
      setRestoredFromExpiredSession(false);
      setStepNotice(null);
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["employer-drafts-jobs"] });
      queryClient.invalidateQueries({
        queryKey: ["shell-employer-draft-jobs"],
      });
      queryClient.invalidateQueries({
        queryKey: ["navbar-employer-draft-jobs"],
      });
      setToast({
        type: "success",
        title: "Draft Saved",
        message:
          res.message ||
          "Your job draft is saved and preserved across login sessions.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Draft Preserved Locally",
        message: `${extractApiErrorMessage(err)} Your draft was saved in your browser so nothing is lost.`,
      }),
  });

  const publishMutation = useMutation({
    mutationFn: () => {
      const err = validateBeforePreviewOrPublish();
      if (err) throw new Error(err);
      const payload = buildPublishPayload();
      return activeDraftId
        ? employerJobsApi.publishExistingJob(activeDraftId, payload)
        : employerJobsApi.publishNewJob(payload);
    },
    onSuccess: (res) => {
      clearLocalDraft("employer_job", companyScopeId);
      setRestoredFromExpiredSession(false);
      setStepNotice(null);
      setBillingGateError(null);
      queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["employer-drafts-jobs"] });
      queryClient.invalidateQueries({
        queryKey: ["shell-employer-draft-jobs"],
      });
      queryClient.invalidateQueries({
        queryKey: ["navbar-employer-draft-jobs"],
      });
      setToast({
        type: "success",
        title: "Submitted for Review",
        message:
          res.message ||
          "Your vacancy has been submitted and will go live once approved.",
      });
      setTimeout(() => {
        router.push("/employer/jobs");
      }, 650);
    },
    onError: (err) => {
      if (isBillingPaymentRequiredError(err)) {
        saveLocalDraft({
          kind: "employer_job",
          scopeId: companyScopeId,
          userEmail: platformUser?.email,
          title: jobTitle.trim() || "Untitled Job Draft",
          syncedToServer: false,
          data: buildSnapshot(),
        });
        setBillingGateError(err.message);
        queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
        setToast({
          type: "error",
          title: "Plan or Job Credit Required",
          message: err.message,
        });
        return;
      }
      setToast({
        type: "error",
        title: "Submission Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const addSkill = () => {
    const val = skillInput.trim();
    if (val && !skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setSkills([...skills, val]);
    }
    setSkillInput("");
  };

  const addPerk = () => {
    const val = perkInput.trim();
    if (val && !perks.includes(val)) {
      setPerks([...perks, val]);
    }
    setPerkInput("");
  };

  const opts = optionsQuery.data;
  const selectedClient = clientsQuery.data?.items.find(
    (c) => c.id === clientCompanyId
  );
  const hiringDisplayLabel = isAgency
    ? isClientConfidential
      ? `Hiring through ${orgName}`
      : selectedClient
        ? `${selectedClient.client_name} (via ${orgName})`
        : orgName
    : orgName;

  const isBusy =
    previewMutation.isPending ||
    draftMutation.isPending ||
    publishMutation.isPending ||
    addClientMutation.isPending ||
    activateFreeMutation.isPending;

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
                <strong>Job Draft Preserved:</strong> Your unsaved job details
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

        {/* Top Adaptive Header Card */}
        <div
          style={{ perspective: "1200px" }}
          className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="min-w-0">
            <Link
              href="/employer/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#041E42]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B28336]" />
              <span>Back to Open Roles</span>
            </Link>
            <h1 className="mt-2 truncate text-xl font-semibold text-[#041E42] sm:text-2xl">
              {isAgency ? "Post a Client Vacancy" : "Post a New Role"}
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Shown to candidates as:{" "}
              <strong className="font-semibold text-[#041E42]">
                {hiringDisplayLabel}
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:shrink-0 sm:items-center">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => previewMutation.mutate()}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-50 sm:text-sm"
            >
              {previewMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-[#B28336]" />
              )}
              <span>Preview Card</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => draftMutation.mutate()}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#F6F7F9] px-4 py-2 text-xs font-medium text-[#041E42] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white disabled:opacity-50 sm:text-sm"
            >
              {draftMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 text-[#B28336]" />
              )}
              <span>Save Draft</span>
            </button>
          </div>
        </div>

        {/* Live Job Credits & 402 Entitlement Bar */}
        {billingStatusQuery.data && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:px-5 ${
              billingGateError ||
              billingStatusQuery.data.entitlement_state === "NO_PLAN" ||
              billingStatusQuery.data.job_credits_balance <= 0
                ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42]"
                : "border-slate-200/90 bg-white text-slate-700"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Coins className="h-4 w-4 shrink-0 text-[#C69749]" />
              <div>
                <p className="font-semibold text-[#041E42]">
                  {billingGateError
                    ? billingGateError
                    : billingStatusQuery.data.entitlement_state === "NO_PLAN"
                      ? "No active plan yet — saving drafts is free; activate a plan to publish."
                      : `${billingStatusQuery.data.plan_name || "Active Plan"} · ${billingStatusQuery.data.job_credits_balance} Job Credit${billingStatusQuery.data.job_credits_balance === 1 ? "" : "s"} Available`}
                </p>
                <p className="text-[11px] text-slate-600">
                  1 job credit is deducted only when you submit a role for
                  publishing.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {billingStatusQuery.data.entitlement_state === "NO_PLAN" && (
                <button
                  type="button"
                  disabled={activateFreeMutation.isPending}
                  onClick={() => activateFreeMutation.mutate()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A6F26] hover:bg-[#FBF7F0] disabled:opacity-50"
                >
                  {activateFreeMutation.isPending && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  <span>Activate Free (1 Credit)</span>
                </button>
              )}

              {billingStatusQuery.data.eligible_for_trial && (
                <Link
                  href="/employer/checkout?plan=TRIAL_1&cycle=TRIAL"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  <Sparkles className="h-3 w-3 text-[#C69749]" />
                  <span>Try 7 Days for ₹1</span>
                </Link>
              )}

              <Link
                href="/pricing"
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#041E42] hover:border-[#C69749]"
              >
                Upgrade Plan
              </Link>
            </div>
          </div>
        )}

        {optionsQuery.isLoading ? (
          <JobWizardSkeleton />
        ) : (
          <div className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 sm:p-6">
            {/* 3-Step Progression Bar */}
            <div className="grid grid-cols-1 gap-2 border-b border-slate-100 pb-5 sm:grid-cols-3">
              {[
                {
                  id: 1 as const,
                  title: "1. Role & Location",
                  subtitle: isAgency
                    ? "Client mandate, title & work mode"
                    : "Role title, openings & location",
                },
                {
                  id: 2 as const,
                  title: "2. Skills & Compensation",
                  subtitle: "Experience, CTC, skills & perks",
                },
                {
                  id: 3 as const,
                  title: "3. Description & Publish",
                  subtitle: "Responsibilities, deadline & review",
                },
              ].map((s) => {
                const active = step === s.id;
                const completed = step > s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStepNotice(null);
                      setStep(s.id);
                    }}
                    className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 ${
                      active
                        ? "border-[#041E42] bg-[#041E42] text-white shadow-xs"
                        : completed
                          ? "border-[#C69749]/60 bg-[#FBF7F0]/70 text-[#041E42] hover:border-[#C69749]"
                          : "border-slate-200 bg-[#F6F7F9] text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-semibold sm:text-sm">
                      {s.title}
                    </p>
                    <p
                      className={`mt-0.5 truncate text-[11px] ${
                        active ? "text-slate-200" : "text-slate-500"
                      }`}
                    >
                      {s.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {stepNotice && (
              <div className="animate-auth-enter mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{stepNotice}</span>
              </div>
            )}

            {/* STEP 1 */}
            {step === 1 && (
              <div className="animate-auth-enter mt-5 space-y-5">
                {isAgency && (
                  <div className="space-y-3.5 rounded-2xl border border-[#C69749]/70 bg-[#FBF7F0]/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                        <Building2 className="h-4 w-4 text-[#B28336]" />
                        <span>Client Company Mandate *</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749]/60 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Agency Workflow</span>
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Select Registered Client
                      </label>
                      <select
                        value={clientCompanyId}
                        onChange={(e) => setClientCompanyId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                      >
                        <option value="">Choose a client company...</option>
                        {(clientsQuery.data?.items ?? []).map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.client_name}
                            {client.client_city
                              ? ` · ${client.client_city}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="Quick-add client name"
                        className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                      />
                      <input
                        type="text"
                        value={newClientCity}
                        onChange={(e) => setNewClientCity(e.target.value)}
                        placeholder="Client city (optional)"
                        className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={
                          addClientMutation.isPending ||
                          newClientName.trim().length < 2
                        }
                        onClick={() => addClientMutation.mutate()}
                        className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
                      >
                        {addClientMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5 text-[#C69749]" />
                        )}
                        <span>Add Client</span>
                      </button>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs font-medium text-[#041E42] sm:items-center sm:text-sm">
                      <input
                        type="checkbox"
                        checked={isClientConfidential}
                        onChange={(e) =>
                          setIsClientConfidential(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                      />
                      <span>
                        Keep client name confidential (show &ldquo;Hiring through{" "}
                        {orgName}&rdquo;)
                      </span>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Job Title *
                    </label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="e.g., Senior Backend Engineer or HR Business Partner"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Department *
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.departments ?? [
                          "Sales",
                          "HR",
                          "IT",
                          "Finance",
                          "Operations",
                          "Marketing",
                          "Manufacturing",
                          "Other",
                        ]
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Workforce Track *
                    </label>
                    <select
                      value={workforceTrack}
                      onChange={(e) => setWorkforceTrack(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.workforce_tracks ?? [
                          "Recruitment",
                          "IT",
                          "Sales",
                          "Operations",
                          "Finance",
                          "HR",
                          "Payroll",
                          "Other",
                        ]
                      ).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Open Positions *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={openings}
                      onChange={(e) => setOpenings(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Employment Type *
                    </label>
                    <select
                      value={employmentType}
                      onChange={(e) =>
                        setEmploymentType(
                          e.target.value as EmployerEmploymentType
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.employment_types ?? [
                          "FULL_TIME",
                          "PART_TIME",
                          "CONTRACT",
                          "INTERNSHIP",
                        ]
                      ).map((et) => (
                        <option key={et} value={et}>
                          {et.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Work Mode *
                    </label>
                    <select
                      value={workplaceType}
                      onChange={(e) =>
                        setWorkplaceType(e.target.value as EmployerWorkplaceType)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.workplace_types ?? ["ONSITE", "HYBRID", "REMOTE"]
                      ).map((wm) => (
                        <option key={wm} value={wm}>
                          {wm === "ONSITE"
                            ? "On-site"
                            : wm === "HYBRID"
                              ? "Hybrid"
                              : "Remote"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      City / Location{" "}
                      {workplaceType !== "REMOTE" ? "*" : "(Optional)"}
                    </label>
                    <input
                      type="text"
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      placeholder="e.g., Bengaluru, Noida, Mumbai"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>

                  {workplaceType === "REMOTE" && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700">
                        Remote Location Preference (Optional)
                      </label>
                      <input
                        type="text"
                        value={remoteRestriction}
                        onChange={(e) => setRemoteRestriction(e.target.value)}
                        placeholder="e.g., Pan India or Within Delhi NCR"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div className="animate-auth-enter mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Experience Level *
                    </label>
                    <select
                      value={experienceRange}
                      onChange={(e) =>
                        setExperienceRange(
                          e.target.value as EmployerExperienceRange
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.experience_ranges ?? [
                          "FRESHER",
                          "0_1",
                          "1_3",
                          "3_5",
                          "5_10",
                          "10_PLUS",
                        ]
                      ).map((er) => (
                        <option key={er} value={er}>
                          {er === "FRESHER"
                            ? "Fresher (0 Yrs)"
                            : er === "10_PLUS"
                              ? "10+ Years"
                              : `${er.replace("_", " – ")} Years`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Minimum Pay (LPA)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={salaryMinLpa}
                      onChange={(e) => setSalaryMinLpa(e.target.value)}
                      placeholder="e.g., 10"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Maximum Pay (LPA)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={salaryMaxLpa}
                      onChange={(e) => setSalaryMaxLpa(e.target.value)}
                      placeholder="e.g., 18"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Key Skills (Used to Rank Applicants &amp; Match Fit)
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      placeholder="Type a skill and press Enter (e.g., Python, React, SQL)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={addSkill}
                      className="min-h-10 w-full cursor-pointer rounded-xl bg-[#041E42] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                    >
                      Add Skill
                    </button>
                  </div>
                  {skills.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {skills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <span>{sk}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSkills(skills.filter((item) => item !== sk))
                            }
                            aria-label={`Remove ${sk}`}
                            className="cursor-pointer text-white/75 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Education Qualification
                    </label>
                    <input
                      type="text"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g., B.Tech / B.E / MBA"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Preferred Joining Time
                    </label>
                    <select
                      value={maxNoticePeriod}
                      onChange={(e) => setMaxNoticePeriod(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      {(
                        opts?.max_notice_periods ?? [
                          "IMMEDIATE",
                          "UP_TO_15_DAYS",
                          "UP_TO_30_DAYS",
                          "UP_TO_60_DAYS",
                          "ANY",
                        ]
                      ).map((np) => (
                        <option key={np} value={np}>
                          {np.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Work Week &amp; Shift
                    </label>
                    <select
                      value={`${workingDays}|${workShift}`}
                      onChange={(e) => {
                        const [d, s] = e.target.value.split("|");
                        setWorkingDays(d);
                        setWorkShift(s);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    >
                      <option value="FIVE_DAYS|DAY">5 Days · Day Shift</option>
                      <option value="FIVE_DAYS|ROTATIONAL">
                        5 Days · Rotational
                      </option>
                      <option value="SIX_DAYS|DAY">6 Days · Day Shift</option>
                      <option value="FIVE_DAYS|NIGHT">5 Days · Night Shift</option>
                    </select>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#041E42] sm:text-sm">
                  <input
                    type="checkbox"
                    checked={travelRequired}
                    onChange={(e) => setTravelRequired(e.target.checked)}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Role involves travel</span>
                </label>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Benefits &amp; Perks
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={perkInput}
                      onChange={(e) => setPerkInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addPerk();
                        }
                      }}
                      placeholder="Add a benefit (e.g., Health Insurance, PF, Bonus)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={addPerk}
                      className="min-h-10 w-full cursor-pointer rounded-xl border border-[#C69749] bg-[#FBF7F0] px-5 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:w-auto sm:text-sm"
                    >
                      Add Perk
                    </button>
                  </div>
                  {perks.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {perks.map((pk) => (
                        <span
                          key={pk}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69749]/60 bg-[#FBF7F0] px-3 py-1 text-xs font-medium text-[#041E42]"
                        >
                          <span>{pk}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPerks(perks.filter((item) => item !== pk))
                            }
                            aria-label={`Remove ${pk}`}
                            className="cursor-pointer text-slate-500 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="animate-auth-enter mt-5 space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Application Deadline (Optional)
                  </label>
                  <input
                    type="date"
                    value={applicationDeadline}
                    onChange={(e) => setApplicationDeadline(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:max-w-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Role Description * (At least 20 characters)
                  </label>
                  <textarea
                    rows={8}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Share what the person in this role will work on day to day, key skills needed, and what makes your team a great place to join..."
                    className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-xs leading-relaxed text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5 text-xs text-slate-600 sm:text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      Once submitted, your role goes through a quick review
                      before appearing to job seekers.
                    </span>
                  </div>

                  {activeDraftId && (
                    <button
                      type="button"
                      onClick={() =>
                        setPopupEditJob({
                          ...(buildPublishPayload() as unknown as EmployerJobItem),
                          id: activeDraftId,
                          slug: "",
                          status: "DRAFT",
                          hiring_account_type: isAgency
                            ? "RECRUITMENT_AGENCY"
                            : "DIRECT_EMPLOYER",
                          public_hiring_display: hiringDisplayLabel,
                          views_count: 0,
                          applications_count: 0,
                          created_at: new Date().toISOString(),
                          updated_at: new Date().toISOString(),
                        })
                      }
                      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit in Modal</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Adaptive Stepper & Action Bar */}
            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setStepNotice(null);
                      setStep((s) => (s - 1) as 1 | 2 | 3);
                    }}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-slate-50 sm:text-sm"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => draftMutation.mutate()}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] disabled:opacity-50 sm:text-sm"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Draft</span>
                </button>
              </div>

              <div className="w-full sm:w-auto">
                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4 text-[#C69749]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => publishMutation.mutate()}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-7 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 disabled:opacity-50 sm:w-auto sm:text-sm"
                  >
                    {publishMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 text-[#C69749]" />
                    )}
                    <span>Submit Role</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <JobPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />

      <JobEditorModal
        isOpen={Boolean(popupEditJob)}
        editingJob={popupEditJob}
        accountType={isAgency ? "RECRUITMENT_AGENCY" : "DIRECT_EMPLOYER"}
        organisationName={orgName}
        onClose={() => setPopupEditJob(null)}
        onSaved={(toastPayload) => {
          setToast(toastPayload);
          queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
          queryClient.invalidateQueries({ queryKey: ["employer-drafts-jobs"] });
          queryClient.invalidateQueries({
            queryKey: ["shell-employer-draft-jobs"],
          });
          queryClient.invalidateQueries({
            queryKey: ["navbar-employer-draft-jobs"],
          });
        }}
      />
    </EmployerShell>
  );
}