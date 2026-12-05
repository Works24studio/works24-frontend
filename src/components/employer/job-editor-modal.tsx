"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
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

  const clientsQuery = useQuery({
    queryKey: ["employer-clients-for-job-wizard"],
    queryFn: () => employerApi.listClients(),
    enabled: isOpen && isAgency,
  });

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

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingJob, initialClientId]);

  const handleAnimatedClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  const quickAddClientMutation = useMutation({
    mutationFn: () =>
      employerApi.createClient({ client_name: quickClientName.trim() }),
    onSuccess: (created) => {
      setClientCompanyId(created.id);
      setQuickClientName("");
      queryClient.invalidateQueries({ queryKey: ["employer-clients-for-job-wizard"] });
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
      const minVal = salaryMinLpa ? Number(salaryMinLpa) : null;
      const maxVal = salaryMaxLpa ? Number(salaryMaxLpa) : null;
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        throw new Error("Minimum salary (LPA) cannot exceed maximum salary (LPA).");
      }
      if (jobTitle.trim().length < 2) {
        throw new Error("Please enter a clear job title (at least 2 characters).");
      }
      if (jobDescription.trim().length < 20) {
        throw new Error("Please provide a detailed job description (at least 20 characters).");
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

  if (!isOpen) return null;

  const selectedClient = clientsQuery.data?.find((c) => c.id === clientCompanyId);
  const publicDisplayPreview = isAgency
    ? isClientConfidential
      ? `Hiring through ${organisationName}`
      : selectedClient?.client_name || organisationName
    : organisationName;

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

  const busy =
    draftMutation.isPending ||
    publishMutation.isPending ||
    quickAddClientMutation.isPending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingJob ? "Edit Job Posting" : "Post a Job"}
      onClick={handleAnimatedClose}
      className={`fixed inset-0 z-50 flex items-end justify-end bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200 md:items-stretch ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 flex max-h-[93dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-250 ease-out md:h-full md:max-h-full md:max-w-3xl md:rounded-none md:rounded-l-3xl ${
          visible
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        {/* Mobile Drag Pill */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Top Header + 3-Step Indicator */}
        <div className="border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#041E42] sm:text-xl">
                  {editingJob
                    ? `Edit: ${editingJob.job_title}`
                    : isAgency
                      ? "Post a Client Vacancy"
                      : "Post a New Job"}
                </h2>
                <p className="text-xs text-slate-500">
                  Public candidate card preview:{" "}
                  <strong className="text-[#041E42]">{publicDisplayPreview}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAnimatedClose}
              aria-label="Close job editor"
              className="cursor-pointer rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Step Bar */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { id: 1 as const, label: "1. Role & Mandate" },
              { id: 2 as const, label: "2. Skills & Pay" },
              { id: 3 as const, label: "3. Description & Post" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`cursor-pointer rounded-xl px-2.5 py-2 text-[11px] font-extrabold transition sm:text-xs ${
                  step === s.id
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "bg-[#F6F7F9] text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Step Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {localError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
              {localError}
            </div>
          )}

          {/* STEP 1: Role & Client Mandate */}
          {step === 1 && (
            <div className="space-y-4">
              {isAgency && (
                <div className="space-y-3 rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#041E42]">
                      <Building2 className="h-4 w-4 text-[#C69749]" />
                      <span>Client Company Mandate</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
                      Agency Workflow
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Select Registered Client
                    </label>
                    <select
                      value={clientCompanyId}
                      onChange={(e) => setClientCompanyId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                    />
                    <button
                      type="button"
                      disabled={quickAddClientMutation.isPending || quickClientName.trim().length < 2}
                      onClick={() => quickAddClientMutation.mutate()}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Add Client</span>
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-extrabold text-[#041E42]">
                    <input
                      type="checkbox"
                      checked={isClientConfidential}
                      onChange={(e) => setIsClientConfidential(e.target.checked)}
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>
                      Keep client name confidential (show &ldquo;Hiring through {organisationName}&rdquo;)
                    </span>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g., Senior Backend Engineer (Python / FastAPI)"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Department *
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Workforce Track *
                  </label>
                  <select
                    value={workforceTrack}
                    onChange={(e) => setWorkforceTrack(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    {WORKFORCE_TRACKS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Number of Openings *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={openings}
                    onChange={(e) => setOpenings(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Employment Type *
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) =>
                      setEmploymentType(e.target.value as EmployerEmploymentType)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    <option value="FULL_TIME">Full-Time</option>
                    <option value="PART_TIME">Part-Time</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="INTERNSHIP">Internship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Workplace Type *
                  </label>
                  <select
                    value={workplaceType}
                    onChange={(e) =>
                      setWorkplaceType(e.target.value as EmployerWorkplaceType)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-site</option>
                    <option value="REMOTE">Remote</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Job Location (City)
                  </label>
                  <input
                    type="text"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g., Bengaluru, Noida, Mumbai"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                {workplaceType === "REMOTE" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Remote Location Restriction (Optional)
                    </label>
                    <input
                      type="text"
                      value={remoteRestriction}
                      onChange={(e) => setRemoteRestriction(e.target.value)}
                      placeholder="e.g., Pan India or Within NCR"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Skills, CTC & Requirements */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Experience Band *
                  </label>
                  <select
                    value={experienceRange}
                    onChange={(e) =>
                      setExperienceRange(e.target.value as EmployerExperienceRange)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    {EXPERIENCE_BANDS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Min Salary (LPA)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={salaryMinLpa}
                    onChange={(e) => setSalaryMinLpa(e.target.value)}
                    placeholder="e.g., 12"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Max Salary (LPA)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={salaryMaxLpa}
                    onChange={(e) => setSalaryMaxLpa(e.target.value)}
                    placeholder="e.g., 20"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
              </div>

              {/* Target Skills */}
              <div>
                <label className="block text-xs font-bold text-slate-700">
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
                    placeholder="Add skill (e.g., Python, PostgreSQL, Power BI)..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#041E42]"
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white"
                  >
                    Add Skill
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {skills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((x) => x !== sk))}
                        className="cursor-pointer text-white/75 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Education Qualification
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g., B.Tech / B.E / MCA"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Max Notice Period
                  </label>
                  <select
                    value={maxNoticePeriod}
                    onChange={(e) => setMaxNoticePeriod(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    {NOTICE_PERIOD_OPTIONS.map((n) => (
                      <option key={n.value} value={n.value}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Work Shift &amp; Days
                  </label>
                  <select
                    value={`${workingDays}|${workShift}`}
                    onChange={(e) => {
                      const [d, s] = e.target.value.split("|");
                      setWorkingDays(d);
                      setWorkShift(s);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  >
                    <option value="FIVE_DAYS|DAY">5 Days • Day Shift</option>
                    <option value="FIVE_DAYS|ROTATIONAL">5 Days • Rotational</option>
                    <option value="SIX_DAYS|DAY">6 Days • Day Shift</option>
                    <option value="FIVE_DAYS|NIGHT">5 Days • Night Shift</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#041E42]">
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
                <label className="block text-xs font-bold text-slate-700">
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
                    placeholder="Add perk (e.g., ESOPs, Flexible Hours, Laptop Allowance)..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#041E42]"
                  />
                  <button
                    type="button"
                    onClick={addPerk}
                    className="cursor-pointer rounded-xl bg-[#C69749] px-4 py-2 text-xs font-extrabold text-[#041E42]"
                  >
                    Add Perk
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {perks.map((pk) => (
                    <span
                      key={pk}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-xs font-bold text-[#041E42]"
                    >
                      <span>{pk}</span>
                      <button
                        type="button"
                        onClick={() => setPerks(perks.filter((x) => x !== pk))}
                        className="cursor-pointer text-slate-500 hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Job Description & Deadline */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Application Deadline (Optional)
                </label>
                <input
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:max-w-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Full Job Description &amp; Responsibilities *
                </label>
                <textarea
                  rows={8}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Describe the role mission, day-to-day deliverables, technical or domain requirements, and what success looks like in the first 90 days..."
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-[#F6F7F9] p-4 text-xs text-slate-600">
                <p className="flex items-center gap-1.5 font-extrabold text-[#041E42]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Ready to Submit</span>
                </p>
                <p className="mt-1">
                  Submitting sends the role for review/activation so candidates across India can discover and apply.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Stepper & Solid Action Buttons */}
        <div className="flex flex-col gap-2.5 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => draftMutation.mutate()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] disabled:opacity-50"
            >
              {draftMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Draft</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
              >
                <span>Next Step</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => publishMutation.mutate()}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:w-auto"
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
    </div>
  );
}