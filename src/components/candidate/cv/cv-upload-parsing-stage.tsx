"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";

const READING_STEPS = [
  "Checking your resume file",
  "Reading your roles, skills & education",
  "Scoring your resume clarity & impact",
  "Matching your CV against your profile",
];

interface TargetJobOption {
  id: string;
  job_title: string;
  hiring_organisation_display: string;
}

interface CvUploadParsingStageProps {
  hasCv: boolean;
  filename?: string | null;
  uploadedAt?: string | null;
  isProcessing: boolean;
  isUploading: boolean;
  isViewingCv: boolean;
  isRemovingCv: boolean;
  selectedJobId: string;
  onSelectJobId: (jobId: string) => void;
  jobOptions: TargetJobOption[];
  onUploadFile: (file: File) => void;
  onViewCv: () => void;
  onRemoveCv: () => void;
  onRunPulse: (forceReparse: boolean) => void;
}

export function CvUploadParsingStage({
  hasCv,
  filename,
  uploadedAt,
  isProcessing,
  isUploading,
  isViewingCv,
  isRemovingCv,
  selectedJobId,
  onSelectJobId,
  jobOptions,
  onUploadFile,
  onViewCv,
  onRemoveCv,
  onRunPulse,
}: CvUploadParsingStageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  useEffect(() => {
    if (!isProcessing) {
      setActiveStepIdx(0);
      return;
    }
    const interval = setInterval(() => {
      setActiveStepIdx((prev) =>
        prev < READING_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 650);
    return () => clearInterval(interval);
  }, [isProcessing]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = "";
  };

  return (
    <section
      style={{ perspective: "1200px" }}
      className="animate-auth-enter relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]/80 hover:shadow-[0_14px_28px_-10px_rgba(4,30,66,0.14)] sm:p-6"
    >
      <div className="flex flex-col gap-3.5 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#041E42] text-xs font-semibold text-[#C69749]">
              1
            </span>
            <span className="text-xs font-medium tracking-wider text-[#9A6F26] uppercase">
              Step 1 · Your Resume
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-[#041E42] sm:text-xl">
            Resume &amp; Target Role Check
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Upload your latest PDF or Word resume, or pick a role to see how well it fits.
          </p>
        </div>

        <div className="w-full lg:w-80">
          <label className="block text-xs font-medium text-slate-600">
            Check against a specific role (optional)
          </label>
          <select
            value={selectedJobId}
            onChange={(e) => onSelectJobId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="">All Roles Matching My Profile</option>
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.job_title} — {job.hiring_organisation_display}
              </option>
            ))}
          </select>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFileChange}
        className="hidden"
      />

      {hasCv ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-[#F6F7F9]/75 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.3)]">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                  {filename || "Uploaded Resume"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {uploadedAt
                    ? `Uploaded on ${new Date(uploadedAt).toLocaleDateString(
                        "en-IN",
                        { day: "numeric", month: "short", year: "numeric" }
                      )}`
                    : "Saved safely in your account"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                disabled={isViewingCv}
                onClick={onViewCv}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 sm:text-sm"
              >
                {isViewingCv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>Preview</span>
              </button>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#041E42] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C69749] active:translate-y-0 sm:text-sm"
              >
                {isUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5 text-[#B28336]" />
                )}
                <span>Replace File</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onRunPulse(true)}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 disabled:opacity-60 sm:text-sm"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#C69749] ${
                    isProcessing ? "animate-spin" : ""
                  }`}
                />
                <span>{isProcessing ? "Checking..." : "Check Resume"}</span>
              </button>

              <button
                type="button"
                disabled={isRemovingCv}
                onClick={onRemoveCv}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 sm:text-sm"
              >
                {isRemovingCv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className="mt-4 cursor-pointer rounded-2xl border-2 border-dashed border-[#C69749] bg-[#FBF7F0]/45 p-7 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#041E42] hover:bg-[#FBF7F0]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.3)]">
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <UploadCloud className="h-6 w-6" />
            )}
          </div>
          <p className="mt-3 text-sm font-semibold text-[#041E42] sm:text-base">
            {isUploading
              ? "Uploading your resume..."
              : "Upload your resume (PDF or Word DOCX)"}
          </p>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            We will review how clearly recruiters can read it, suggest stronger bullet lines, and sync missing details to your profile.
          </p>
        </div>
      )}

      {/* Vertical Reading Progression While Uploading or Scanning */}
      {isProcessing && (
        <div className="animate-auth-enter mt-4 rounded-2xl border border-[#C69749] bg-[#FBF7F0]/80 p-4">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[#9A6F26]">
            <span>Reviewing Your Resume Step by Step</span>
            <span>
              Step {Math.min(activeStepIdx + 1, READING_STEPS.length)} of{" "}
              {READING_STEPS.length}
            </span>
          </div>
          <div className="space-y-2 border-l-2 border-[#C69749]/50 pl-4">
            {READING_STEPS.map((label, idx) => {
              const done = idx < activeStepIdx;
              const current = idx === activeStepIdx;
              return (
                <div
                  key={label}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition-all duration-300 ${
                    done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : current
                        ? "translate-x-1 border-[#041E42] bg-[#041E42] text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-400"
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : current ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#C69749]" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}