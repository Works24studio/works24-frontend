"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { employerApi } from "@/lib/api/employer";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type {
  EmployerEmploymentType,
  EmployerExperienceRange,
  EmployerJobItem,
  EmployerJobPayload,
  EmployerWorkplaceType,
} from "@/types/employer-jobs";

interface JobEditorModalProps {
  isOpen: boolean;
  editingJob: EmployerJobItem | null;
  accountType: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  organisationName: string;
  initialClientId?: string | null;
  onClose: () => void;
  onSaved: (toast: SideToastState) => void;
}

const DEPARTMENTS = [
  "IT",
  "Sales",
  "HR",
  "Finance",
  "Operations",
  "Marketing",
  "Manufacturing",
  "Other",
];

const WORKFORCE_TRACKS = [
  "IT",
  "Sales",
  "Operations",
  "Finance",
  "HR",
  "Payroll",
  "Recruitment",
  "Other",
];

const EXPERIENCE_BANDS: { value: EmployerExperienceRange; label: string }[] = [
  { value: "FRESHER", label: "Fresher (0 Years)" },
  { value: "0_1", label: "0 – 1 Years" },
  { value: "1_3", label: "1 – 3 Years" },
  { value: "3_5", label: "3 – 5 Years" },
  { value: "5_10", label: "5 – 10 Years" },
  { value: "10_PLUS", label: "10+ Years" },
];

const NOTICE_PERIOD_OPTIONS = [
  { value: "IMMEDIATE", label: "Immediate Joiner" },
  { value: "UP_TO_15_DAYS", label: "Up to 15 Days" },
  { value: "UP_TO_30_DAYS", label: "Up to 30 Days" },
  { value: "UP_TO_60_DAYS", label: "Up to 60 Days" },
  { value: "ANY", label: "Any Notice Period" },
];

const STEP_META = [
  { id: 1 as const, short: "Role", full: "1. Role & Mandate" },
  { id: 2 as const, short: "Skills & Pay", full: "2. Skills & Pay" },
  { id: 3 as const, short: "Publish", full: "3. Description & Post" },
];

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] placeholder:text-slate-400 transition-colors focus:border-[#C69749] focus:ring-2 focus:ring-[#C69749]/20 focus:outline-none";

export function JobEditorModal({
  isOpen,
  editingJob,
  accountType,
  organisationName,
  initialClientId,
  onClose,
  onSaved,
}: JobEditorModalProps) {
  const queryClient = useQueryClient();
  const isAgency = accountType === "RECRUITMENT_AGENCY";

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [localError, setLocalError] = useState<string | null>(null);

  // Step 1: Role & Client Mandate
  const [clientCompanyId, setClientCompanyId] = useState<string>("");
  const [isClientConfidential, setIsClientConfidential] = useState(false);
  const [quickClientName, setQuickClientName] = useState("");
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

  // Step 2: Requirements & Pay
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

  useEffect(() => {
    setMounted(true);
  }, []);

  const clientsQuery = useQuery({
    queryKey: ["employer-clients-for-job-wizard"],
    queryFn: () => employerApi.listClients(),
    enabled: isOpen && isAgency,
  });

  const handleAnimatedClose = () => {
    setVisible(false);
    setTimeout(onClose, 220);
  };

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }

    setStep(1);
    setLocalError(null);

    if (editingJob) {
      setClientCompanyId(editingJob.client_company_id ?? "");
      setIsClientConfidential(Boolean(editingJob.is_client_confidential));
      setJobTitle(editingJob.job_title ?? "");
      setDepartment(editingJob.department || "IT");
      setWorkforceTrack(editingJob.workforce_track || "IT");
      setOpenings(String(editingJob.number_of_openings || 1));
      setEmploymentType(
        (editingJob.employment_type as EmployerEmploymentType) || "FULL_TIME"
      );
      setWorkplaceType(
        (editingJob.workplace_type as EmployerWorkplaceType) || "HYBRID"
      );
      setJobLocation(editingJob.job_location ?? "");
      setRemoteRestriction(editingJob.remote_location_restriction ?? "");
      setExperienceRange(
        (editingJob.experience_range as EmployerExperienceRange) || "1_3"
      );
      setSalaryMinLpa(
        editingJob.salary_min_lpa != null ? String(editingJob.salary_min_lpa) : ""
      );
      setSalaryMaxLpa(
        editingJob.salary_max_lpa != null ? String(editingJob.salary_max_lpa) : ""
      );
      setSkills(editingJob.target_skills ?? []);
      setQualification(editingJob.educational_qualification ?? "");
      setMaxNoticePeriod(editingJob.max_notice_period || "UP_TO_30_DAYS");
      setWorkingDays(editingJob.working_days || "FIVE_DAYS");
      setWorkShift(editingJob.work_shift || "DAY");
      setTravelRequired(Boolean(editingJob.travel_required));
      setPerks(editingJob.benefits_and_perks ?? []);
      setJobDescription(editingJob.job_description ?? "");
      setApplicationDeadline(editingJob.application_deadline ?? "");
    } else {
      setClientCompanyId(initialClientId ?? "");
      setIsClientConfidential(false);
      setQuickClientName("");
      setJobTitle("");
      setDepartment("IT");
      setWorkforceTrack("IT");
      setOpenings("1");
      setEmploymentType("FULL_TIME");
      setWorkplaceType("HYBRID");
      setJobLocation("");
      setRemoteRestriction("");
      setExperienceRange("1_3");
      setSalaryMinLpa("");
      setSalaryMaxLpa("");
      setSkills([]);
      setQualification("");
      setMaxNoticePeriod("UP_TO_30_DAYS");
      setWorkingDays("FIVE_DAYS");
      setWorkShift("DAY");
      setTravelRequired(false);
      setPerks(["Health Insurance", "PF & Gratuity"]);
      setJobDescription("");
      setApplicationDeadline("");
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingJob, initialClientId]);

  const quickAddClientMutation = useMutation({
    mutationFn: () =>
      employerApi.createClient({ client_name: quickClientName.trim() }),
    onSuccess: (created) => {
      setClientCompanyId(created.id);
      setQuickClientName("");
      setLocalError(null);
      queryClient.invalidateQueries({
        queryKey: ["employer-clients-for-job-wizard"],
      });
      queryClient.invalidateQueries({ queryKey: ["employer-clients"] });
    },
    onError: (err) => setLocalError(extractApiErrorMessage(err)),
  });

  const buildPayload = (): EmployerJobPayload => ({
    job_title: jobTitle.trim(),
    department,
    workforce_track: workforceTrack,
    number_of_openings: Math.max(1, Number(openings) || 1),
    employment_type: employmentType,
    workplace_type: workplaceType,
    job_location: jobLocation.trim() || null,
    remote_location_restriction: remoteRestriction.trim() || null,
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

  const draftMutation = useMutation({
    mutationFn: () =>
      editingJob
        ? employerJobsApi.updateDraft(editingJob.id, buildPayload())
        : employerJobsApi.createDraft(buildPayload()),
    onSuccess: (res) => {
      const savedJob = res.job;
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      onSaved({
        type: "success",
        title: "Job Draft Saved",
        message:
          res.message ||
          `"${savedJob.job_title || "Untitled Job"}" saved as draft.`,
      });
      handleAnimatedClose();
    },
    onError: (err) => setLocalError(extractApiErrorMessage(err)),
  });

  const publishMutation = useMutation({
    mutationFn: () => {
      if (isAgency && !clientCompanyId) {
        throw new Error(
          "Please select or add a client company before publishing."
        );
      }
      if (jobTitle.trim().length < 2) {
        throw new Error(
          "Please enter a clear job title (at least 2 characters)."
        );
      }
      if (
        (workplaceType === "ONSITE" || workplaceType === "HYBRID") &&
        !jobLocation.trim()
      ) {
        throw new Error(
          "Job location (city) is required for On-site and Hybrid roles."
        );
      }
      const minVal = salaryMinLpa ? Number(salaryMinLpa) : null;
      const maxVal = salaryMaxLpa ? Number(salaryMaxLpa) : null;
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        throw new Error(
          "Minimum salary (LPA) cannot exceed maximum salary (LPA)."
        );
      }
      if (jobDescription.trim().length < 20) {
        throw new Error(
          "Please provide a detailed job description (at least 20 characters)."
        );
      }
      return editingJob
        ? employerJobsApi.publishExistingJob(editingJob.id, buildPayload())
        : employerJobsApi.publishNewJob(buildPayload());
    },
    onSuccess: (res) => {
      const savedJob = res.job;
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      onSaved({
        type: "success",
        title:
          savedJob.status === "PUBLISHED"
            ? "Job Published Live"
            : "Submitted for Review",
        message:
          res.message ||
          `"${savedJob.job_title}" is now ${savedJob.status.replaceAll("_", " ").toLowerCase()}.`,
      });
      handleAnimatedClose();
    },
    onError: (err) => setLocalError(extractApiErrorMessage(err)),
  });

  if (!isOpen || !mounted) return null;

  const selectedClient = clientsQuery.data?.find(
    (c) => c.id === clientCompanyId
  );
  const publicDisplayPreview = isAgency
    ? isClientConfidential
      ? `Hiring through ${organisationName}`
      : selectedClient?.client_name || organisationName
    : organisationName;

  const validateAndGoToStep = (targetStep: 1 | 2 | 3) => {
    setLocalError(null);
    if (targetStep > 1 && jobTitle.trim().length < 2) {
      setStep(1);
      setLocalError("Please enter a job title before moving to the next step.");
      return;
    }
    if (targetStep > 2) {
      const minVal = salaryMinLpa ? Number(salaryMinLpa) : null;
      const maxVal = salaryMaxLpa ? Number(salaryMaxLpa) : null;
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        setStep(2);
        setLocalError(
          "Minimum salary (LPA) cannot be higher than maximum salary (LPA)."
        );
        return;
      }
    }
    setStep(targetStep);
  };

  const handleSaveDraft = () => {
    setLocalError(null);
    const hasContent =
      jobTitle.trim().length > 0 ||
      jobLocation.trim().length > 0 ||
      jobDescription.trim().length > 0 ||
      skills.length > 0 ||
      salaryMinLpa.trim().length > 0 ||
      salaryMaxLpa.trim().length > 0 ||
      qualification.trim().length > 0;

    if (!hasContent) {
      setLocalError(
        "Your job draft is empty. Please enter at least a job title or description before saving."
      );
      return;
    }
    draftMutation.mutate();
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (val && !skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setSkills([...skills, val]);
    }
    setSkillInput("");
  };

  const addPerk = () => {
    const val = perkInput.trim();
    if (val && !perks.some((p) => p.toLowerCase() === val.toLowerCase())) {
      setPerks([...perks, val]);
    }
    setPerkInput("");
  };

  const busy =
    draftMutation.isPending ||
    publishMutation.isPending ||
    quickAddClientMutation.isPending;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-editor-modal-title"
      onClick={handleAnimatedClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:items-center sm:p-4 lg:p-6 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white shadow-2xl shadow-[#041E42]/25 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-[0.98] opacity-0 sm:translate-y-3"
        }`}
      >
        {/* Mobile Sheet Pill */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Modal Header + Adaptive 3-Step Indicator */}
        <div className="border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749] shadow-[0_3px_0_0_#021126]">
                <Briefcase className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="job-editor-modal-title"
                  className="truncate text-base font-semibold text-[#041E42] sm:text-xl"
                >
                  {editingJob
                    ? `Edit: ${editingJob.job_title || "Job Posting"}`
                    : isAgency
                      ? "Post a Client Vacancy"
                      : "Post a New Job"}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <span>Candidate preview:</span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E8D5B5] bg-[#FBF7F0] px-2 py-0.5 font-medium text-[#9A6F26]">
                    {isAgency && isClientConfidential ? (
                      <EyeOff className="h-3 w-3 shrink-0" />
                    ) : (
                      <Eye className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">{publicDisplayPreview}</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAnimatedClose}
              aria-label="Close job editor"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Interactive 3-Step Switcher */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {STEP_META.map((s) => {
              const isActive = step === s.id;
              const isDone = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => validateAndGoToStep(s.id)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                      : isDone
                        ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26] hover:bg-[#F5ECD9]"
                        : "border-slate-200 bg-[#F6F7F9] text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {isDone && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#9A6F26]" />
                  )}
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.full}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {localError && (
            <div
              role="alert"
              className="animate-auth-enter flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{localError}</span>
            </div>
          )}

          {/* STEP 1: Role & Client Mandate */}
          {step === 1 && (
            <div className="animate-auth-enter space-y-4">
              {isAgency && (
                <div className="space-y-3 rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                      <Building2 className="h-4 w-4 text-[#9A6F26]" />
                      <span>Client Company Mandate</span>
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
                      className={INPUT_CLASS}
                    >
                      <option value="">Select client company (optional)</option>
                      {(clientsQuery.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.client_name} {c.city ? `(${c.city})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={quickClientName}
                      onChange={(e) => setQuickClientName(e.target.value)}
                      placeholder="Or quick-add new client company name..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] placeholder:text-slate-400 focus:border-[#C69749] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      disabled={
                        quickAddClientMutation.isPending ||
                        quickClientName.trim().length < 2
                      }
                      onClick={() => quickAddClientMutation.mutate()}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#041E42] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {quickAddClientMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                      <span>Add Client</span>
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs font-medium text-[#041E42]">
                    <input
                      type="checkbox"
                      checked={isClientConfidential}
                      onChange={(e) => setIsClientConfidential(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
                    />
                    <span>
                      Keep client name confidential (renders as{" "}
                      <strong className="font-semibold text-[#9A6F26]">
                        &ldquo;Hiring through {organisationName}&rdquo;
                      </strong>{" "}
                      to candidates)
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
                    placeholder="e.g., Operations Manager, Sales Executive, Senior Engineer"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Department *
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Functional Track *
                  </label>
                  <select
                    value={workforceTrack}
                    onChange={(e) => setWorkforceTrack(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {WORKFORCE_TRACKS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Number of Openings *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={openings}
                    onChange={(e) => setOpenings(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Employment Type *
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) =>
                      setEmploymentType(e.target.value as EmployerEmploymentType)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="FULL_TIME">Full-Time</option>
                    <option value="PART_TIME">Part-Time</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="INTERNSHIP">Internship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Workplace Type *
                  </label>
                  <select
                    value={workplaceType}
                    onChange={(e) =>
                      setWorkplaceType(e.target.value as EmployerWorkplaceType)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-site</option>
                    <option value="REMOTE">Remote</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Job Location (City)
                  </label>
                  <input
                    type="text"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g., Bengaluru, Noida, Mumbai"
                    className={INPUT_CLASS}
                  />
                </div>

                {workplaceType === "REMOTE" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Remote Location Restriction (Optional)
                    </label>
                    <input
                      type="text"
                      value={remoteRestriction}
                      onChange={(e) => setRemoteRestriction(e.target.value)}
                      placeholder="e.g., Pan India or Within NCR"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Skills, CTC & Requirements */}
          {step === 2 && (
            <div className="animate-auth-enter space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Experience Band *
                  </label>
                  <select
                    value={experienceRange}
                    onChange={(e) =>
                      setExperienceRange(
                        e.target.value as EmployerExperienceRange
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    {EXPERIENCE_BANDS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Min Salary (LPA)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={salaryMinLpa}
                    onChange={(e) => setSalaryMinLpa(e.target.value)}
                    placeholder="e.g., 12"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Max Salary (LPA)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={salaryMaxLpa}
                    onChange={(e) => setSalaryMaxLpa(e.target.value)}
                    placeholder="e.g., 20"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Target Skills */}
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target Skills (Used for Candidate Match &amp; Skill Gap Check)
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
                    placeholder="Add skill (e.g., Financial Modeling, Python, CRM)..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#041E42] placeholder:text-slate-400 focus:border-[#C69749] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="min-h-10 cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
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
                            setSkills(skills.filter((x) => x !== sk))
                          }
                          aria-label={`Remove ${sk}`}
                          className="cursor-pointer text-white/75 transition-colors hover:text-[#C69749]"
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
                    placeholder="e.g., Graduate / MBA / B.Tech"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Max Notice Period
                  </label>
                  <select
                    value={maxNoticePeriod}
                    onChange={(e) => setMaxNoticePeriod(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {NOTICE_PERIOD_OPTIONS.map((n) => (
                      <option key={n.value} value={n.value}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Work Shift &amp; Days
                  </label>
                  <select
                    value={`${workingDays}|${workShift}`}
                    onChange={(e) => {
                      const [d, s] = e.target.value.split("|");
                      setWorkingDays(d);
                      setWorkShift(s);
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="FIVE_DAYS|DAY">5 Days • Day Shift</option>
                    <option value="FIVE_DAYS|ROTATIONAL">
                      5 Days • Rotational
                    </option>
                    <option value="SIX_DAYS|DAY">6 Days • Day Shift</option>
                    <option value="FIVE_DAYS|NIGHT">5 Days • Night Shift</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#041E42]">
                <input
                  type="checkbox"
                  checked={travelRequired}
                  onChange={(e) => setTravelRequired(e.target.checked)}
                  className="h-4 w-4 accent-[#041E42]"
                />
                <span>Role involves periodic client or site travel</span>
              </label>

              {/* Benefits & Perks */}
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
                    placeholder="Add perk (e.g., ESOPs, Flexible Hours, Medical Cover)..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#041E42] placeholder:text-slate-400 focus:border-[#C69749] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addPerk}
                    className="min-h-10 cursor-pointer rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
                  >
                    Add Perk
                  </button>
                </div>
                {perks.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {perks.map((pk) => (
                      <span
                        key={pk}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-xs font-medium text-[#041E42]"
                      >
                        <span>{pk}</span>
                        <button
                          type="button"
                          onClick={() => setPerks(perks.filter((x) => x !== pk))}
                          aria-label={`Remove ${pk}`}
                          className="cursor-pointer text-slate-500 transition-colors hover:text-red-600"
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

          {/* STEP 3: Job Description & Deadline */}
          {step === 3 && (
            <div className="animate-auth-enter space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Application Deadline (Optional)
                </label>
                <input
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className={`${INPUT_CLASS} sm:max-w-xs`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Full Job Description &amp; Responsibilities *
                  </label>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {jobDescription.trim().length} chars
                  </span>
                </div>
                <textarea
                  rows={8}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Describe the role mission, day-to-day deliverables, domain or technical requirements, and what success looks like in the first 90 days..."
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#041E42] placeholder:text-slate-400 transition-colors focus:border-[#C69749] focus:ring-2 focus:ring-[#C69749]/20 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-4 text-xs text-slate-600">
                <p className="flex items-center gap-1.5 font-semibold text-[#041E42]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Ready to Submit</span>
                </p>
                <p className="mt-1 leading-relaxed">
                  Submitting sends the role for review and activation so
                  candidates across India can discover and apply.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Stepper & Consistent Action Buttons */}
        <div className="flex flex-col gap-2.5 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            {step > 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-[#F6F7F9] disabled:opacity-50 sm:text-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleSaveDraft}
              className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-50 sm:text-sm ${
                step === 1 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              {draftMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Draft</span>
            </button>
          </div>

          <div className="flex items-center">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => validateAndGoToStep((step + 1) as 2 | 3)}
                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-6 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
              >
                <span>Next Step</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => publishMutation.mutate()}
                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 disabled:opacity-50 sm:w-auto sm:text-sm"
              >
                {publishMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 text-[#C69749]" />
                )}
                <span>Submit &amp; Publish</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}