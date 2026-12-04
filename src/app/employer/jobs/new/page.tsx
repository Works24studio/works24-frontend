"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Save,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobPreviewModal } from "@/components/employer/job-preview-modal";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type {
  EmployerEmploymentType,
  EmployerExperienceRange,
  EmployerJobItem,
  EmployerJobPayload,
  EmployerWorkplaceType,
} from "@/types/employer-jobs";

function JobWizardSkeleton() {
  return (
    <div className="space-y-6 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="space-y-2">
          <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-3.5 w-72 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-200" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="h-10 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((f) => (
          <div key={f} className="space-y-2">
            <div className="h-3.5 w-28 animate-pulse rounded bg-slate-200" />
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
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";
  const orgName = activeCompany?.company_name ?? "Works24 Partner";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [popupEditJob, setPopupEditJob] = useState<EmployerJobItem | null>(null);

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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const preselectClient = params.get("client_id");
    if (preselectClient) setClientCompanyId(preselectClient);
  }, []);

  const optionsQuery = useQuery({
    queryKey: ["employer-job-form-options"],
    queryFn: employerJobsApi.getFormOptions,
  });

  const clientsQuery = useQuery({
    queryKey: ["employer-clients-list", activeCompanyId],
    queryFn: employerJobsApi.listClientCompanies,
    enabled: Boolean(isAgency),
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
      setToast({
        type: "success",
        title: "Client Added",
        message: `${created.client_name} selected for this vacancy.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-clients-list"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Client Creation Failed",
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

  const validateBeforePreviewOrPublish = (): string | null => {
    if (isAgency && !clientCompanyId) {
      return "Select a registered client company or add one above before previewing/publishing.";
    }
    if (jobTitle.trim().length < 2) {
      return "Enter a job title (at least 2 characters).";
    }
    if (
      (workplaceType === "ONSITE" || workplaceType === "HYBRID") &&
      !jobLocation.trim()
    ) {
      return "Job location (city) is required for On-site and Hybrid roles.";
    }
    const minSal = salaryMinLpa ? Number(salaryMinLpa) : null;
    const maxSal = salaryMaxLpa ? Number(salaryMaxLpa) : null;
    if (minSal !== null && maxSal !== null && minSal > maxSal) {
      return "Minimum salary (LPA) cannot exceed maximum salary (LPA).";
    }
    if (jobDescription.trim().length < 20) {
      return "Write at least 20 characters in the Job Description.";
    }
    return null;
  };

  const previewMutation = useMutation({
    mutationFn: () => {
      const err = validateBeforePreviewOrPublish();
      if (err) throw new Error(err);
      return employerJobsApi.previewJob(buildPublishPayload());
    },
    onSuccess: (res) => setPreviewData(res.preview),
    onError: (err) =>
      setToast({
        type: "error",
        title: "Cannot Preview Yet",
        message: extractApiErrorMessage(err),
      }),
  });

  const draftMutation = useMutation({
    mutationFn: () => {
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
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      setToast({
        type: "success",
        title: "Draft Saved",
        message: res.message || "Job draft saved.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Draft Save Failed",
        message: extractApiErrorMessage(err),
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
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      setToast({
        type: "success",
        title: "Submitted for Review",
        message: res.message || "Job submitted for Super Admin review and activation.",
      });
      setTimeout(() => {
        router.push("/employer/jobs");
      }, 650);
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Publish Failed",
        message: extractApiErrorMessage(err),
      }),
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
    addClientMutation.isPending;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <Link
              href="/employer/jobs"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#041E42]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Recruiter Dashboard</span>
            </Link>
            <h1 className="mt-2 text-xl font-extrabold text-[#041E42] sm:text-2xl">
              {isAgency ? "Post a Client Vacancy" : "Post a New Job"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Candidate card display:{" "}
              <strong className="text-[#041E42]">{hiringDisplayLabel}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => previewMutation.mutate()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] disabled:opacity-50"
            >
              {previewMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>Preview Pop-Up</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => draftMutation.mutate()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900 disabled:opacity-50"
            >
              {draftMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 text-[#C69749]" />
              )}
              <span>Save Draft</span>
            </button>
          </div>
        </div>

        {optionsQuery.isLoading ? (
          <JobWizardSkeleton />
        ) : (
          <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-200 sm:p-6">
            {/* 3-Step Navigation Bar */}
            <div className="grid grid-cols-3 gap-2 border-b border-slate-100 pb-5">
              {[
                { id: 1 as const, label: "1. Role & Client" },
                { id: 2 as const, label: "2. Skills & Pay" },
                { id: 3 as const, label: "3. JD & Submit" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`cursor-pointer rounded-xl px-2.5 py-2.5 text-xs font-extrabold transition ${
                    step === s.id
                      ? "bg-[#041E42] text-white shadow-sm"
                      : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/80"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* STEP 1: Role & Client Mandate */}
            {step === 1 && (
              <div className="mt-5 space-y-5">
                {isAgency && (
                  <div className="space-y-3 rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#041E42] sm:text-sm">
                        <Building2 className="h-4 w-4 text-[#C69749]" />
                        <span>Client Company Mandate *</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
                        Recruitment Agency
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Choose Registered Client Company
                      </label>
                      <select
                        value={clientCompanyId}
                        onChange={(e) => setClientCompanyId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                      >
                        <option value="">Select client company...</option>
                        {(clientsQuery.data?.items ?? []).map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.client_name}
                            {client.client_city ? ` • ${client.client_city}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quick-Add Client Inline */}
                    <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                      <input
                        type="text"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="New client company name"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                      />
                      <input
                        type="text"
                        value={newClientCity}
                        onChange={(e) => setNewClientCity(e.target.value)}
                        placeholder="Client city (optional)"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={
                          addClientMutation.isPending ||
                          newClientName.trim().length < 2
                        }
                        onClick={() => addClientMutation.mutate()}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
                      >
                        {addClientMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5 text-[#C69749]" />
                        )}
                        <span>+ Add Client</span>
                      </button>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs font-extrabold text-[#041E42] sm:items-center">
                      <input
                        type="checkbox"
                        checked={isClientConfidential}
                        onChange={(e) => setIsClientConfidential(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                      />
                      <span>
                        Keep client name confidential (candidates will see &ldquo;Hiring through {orgName}&rdquo;)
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
                      placeholder="e.g., Full Stack Developer (Next.js & FastAPI)"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Department *
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      {(
                        opts?.departments ?? [
                          "IT",
                          "Sales",
                          "HR",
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
                    <label className="block text-xs font-bold text-slate-700">
                      Workforce Track *
                    </label>
                    <select
                      value={workforceTrack}
                      onChange={(e) => setWorkforceTrack(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      {(
                        opts?.workforce_tracks ?? [
                          "IT",
                          "Sales",
                          "Operations",
                          "Finance",
                          "HR",
                          "Payroll",
                          "Recruitment",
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
                    <label className="block text-xs font-bold text-slate-700">
                      Number of Openings *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={openings}
                      onChange={(e) => setOpenings(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                    <label className="block text-xs font-bold text-slate-700">
                      Workplace Mode *
                    </label>
                    <select
                      value={workplaceType}
                      onChange={(e) =>
                        setWorkplaceType(e.target.value as EmployerWorkplaceType)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      {(opts?.workplace_types ?? ["ONSITE", "HYBRID", "REMOTE"]).map(
                        (wm) => (
                          <option key={wm} value={wm}>
                            {wm === "ONSITE" ? "On-site" : wm === "HYBRID" ? "Hybrid" : "Remote"}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Job Location{" "}
                      {workplaceType !== "REMOTE" ? "*" : "(Optional for Remote)"}
                    </label>
                    <input
                      type="text"
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      placeholder="e.g., Bengaluru, Noida, Mumbai"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: Candidate Requirements & CTC */}
            {step === 2 && (
              <div className="mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Experience Band *
                    </label>
                    <select
                      value={experienceRange}
                      onChange={(e) =>
                        setExperienceRange(
                          e.target.value as EmployerExperienceRange
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                    <label className="block text-xs font-bold text-slate-700">
                      Min Salary (LPA)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={salaryMinLpa}
                      onChange={(e) => setSalaryMinLpa(e.target.value)}
                      placeholder="e.g., 10"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                      placeholder="e.g., 18"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                </div>

                {/* Target Skills */}
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Target Skills (Powers AI Match &amp; Skill Gap Check)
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
                      placeholder="Add skill (e.g., React, TypeScript, SQL)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                    <button
                      type="button"
                      onClick={addSkill}
                      className="w-full cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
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
                          onClick={() =>
                            setSkills(skills.filter((item) => item !== sk))
                          }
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
                      placeholder="e.g., B.Tech / B.E / MBA"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Max Notice Period
                    </label>
                    <select
                      value={maxNoticePeriod}
                      onChange={(e) => setMaxNoticePeriod(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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
                    <label className="block text-xs font-bold text-slate-700">
                      Schedule &amp; Shift
                    </label>
                    <select
                      value={`${workingDays}|${workShift}`}
                      onChange={(e) => {
                        const [d, s] = e.target.value.split("|");
                        setWorkingDays(d);
                        setWorkShift(s);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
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

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#041E42]">
                  <input
                    type="checkbox"
                    checked={travelRequired}
                    onChange={(e) => setTravelRequired(e.target.checked)}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Travel required for this role</span>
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
                      placeholder="Add perk (e.g., Health Insurance, Performance Bonus)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                    <button
                      type="button"
                      onClick={addPerk}
                      className="w-full cursor-pointer rounded-xl bg-[#C69749] px-5 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] sm:w-auto"
                    >
                      Add Perk
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {perks.map((pk) => (
                      <span
                        key={pk}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FBF7F0] border border-[#E8D5B5] px-3 py-1 text-xs font-bold text-[#041E42]"
                      >
                        <span>{pk}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPerks(perks.filter((item) => item !== pk))
                          }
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

            {/* STEP 3: Job Description, Deadline & Publish */}
            {step === 3 && (
              <div className="mt-5 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Application Deadline (Optional)
                  </label>
                  <input
                    type="date"
                    value={applicationDeadline}
                    onChange={(e) => setApplicationDeadline(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:max-w-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Job Description * (Minimum 20 characters)
                  </label>
                  <textarea
                    rows={8}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Write a clear, structured job description including role responsibilities, required qualifications, and team overview..."
                    className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#041E42] focus:border-[#041E42] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5 text-xs text-slate-600">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      Submitted roles enter the moderation queue for quality check and live candidate activation.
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
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#C69749] px-3.5 py-2 text-xs font-extrabold text-[#041E42]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Open in Edit Pop-Up</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Sticky / Bottom Stepper & Solid Action Buttons */}
            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                {step > 1 && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => draftMutation.mutate()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save as Draft</span>
                </button>
              </div>

              <div>
                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-6 py-3 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => publishMutation.mutate()}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-7 py-3 text-xs font-extrabold text-white shadow-md shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:w-auto sm:text-sm"
                  >
                    {publishMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 text-[#C69749]" />
                    )}
                    <span>Submit for Review</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pop-Up Candidate Preview Modal */}
      <JobPreviewModal
        preview={previewData}
        onClose={() => setPreviewData(null)}
      />

      {/* Pop-Up Edit Modal */}
      <JobEditorModal
        isOpen={Boolean(popupEditJob)}
        editingJob={popupEditJob}
        accountType={isAgency ? "RECRUITMENT_AGENCY" : "DIRECT_EMPLOYER"}
        organisationName={orgName}
        onClose={() => setPopupEditJob(null)}
        onSaved={(toastPayload) => setToast(toastPayload)}
      />
    </EmployerShell>
  );
}