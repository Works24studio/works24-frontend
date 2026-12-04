"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

interface CvUploadCardProps {
  hasCv: boolean;
  filename?: string | null;
  uploadedAt?: string | null;
  isUploading: boolean;
  isRemoving: boolean;
  isOpeningPreview: boolean;
  onUploadFile: (file: File) => void;
  onViewCv: () => void;
  onRemoveCv: () => void;
  onValidationError?: (message: string) => void;
}

export function CvUploadCard({
  hasCv,
  filename,
  uploadedAt,
  isUploading,
  isRemoving,
  isOpeningPreview,
  onUploadFile,
  onViewCv,
  onRemoveCv,
  onValidationError,
}: CvUploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const validateAndDispatch = (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
      onValidationError?.("Invalid file format. Please upload a PDF or DOCX resume.");
      return;
    }
    if (file.size === 0) {
      onValidationError?.("Selected file is empty.");
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      onValidationError?.("File exceeds the 5 MB limit. Please upload a smaller PDF or DOCX.");
      return;
    }
    onUploadFile(file);
  };

  return (
    <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-2.5 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#041E42] sm:text-xl">
            CV Tools &amp; 100-Point Profile Sync
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Upload a text-based PDF or DOCX (max 5 MB) to evaluate quality and sync your profile
          </p>
        </div>

        {hasCv && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Active CV on File
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) validateAndDispatch(file);
          e.target.value = "";
        }}
      />

      {!hasCv ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) validateAndDispatch(file);
          }}
          className={`mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all sm:p-8 ${
            dragActive
              ? "border-[#041E42] bg-[#FBF7F0]"
              : "border-slate-300 bg-[#F6F7F9]/70 hover:border-[#041E42]"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749]">
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <UploadCloud className="h-6 w-6" />
            )}
          </div>
          <p className="mt-3 text-sm font-extrabold text-[#041E42]">
            {isUploading ? "Uploading & analyzing your CV..." : "Drag & drop your CV here"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Strictly PDF or DOCX • Up to 5 MB • Private encrypted storage
          </p>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 w-full cursor-pointer rounded-xl bg-[#041E42] px-6 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0A2E5C] disabled:opacity-60 sm:w-auto"
          >
            Select PDF / DOCX File
          </button>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-[#041E42]">
                {filename || "Uploaded_Resume.pdf"}
              </p>
              <p className="text-xs text-slate-500">
                {uploadedAt
                  ? `Uploaded on ${new Date(uploadedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}`
                  : "Stored privately for applications"}
              </p>
            </div>
          </div>

          {/* Mobile-first 3-button grid -> Desktop inline solid buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center">
            <button
              type="button"
              disabled={isOpeningPreview}
              onClick={onViewCv}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] disabled:opacity-60 lg:w-auto"
            >
              {isOpeningPreview ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ExternalLink className="h-3.5 w-3.5 text-[#C69749]" />
              )}
              <span>View CV</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] disabled:opacity-60 lg:w-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isUploading ? "animate-spin" : ""}`} />
              <span>Replace CV</span>
            </button>

            <button
              type="button"
              disabled={isRemoving}
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-red-700 disabled:opacity-60 lg:w-auto"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove CV</span>
            </button>
          </div>
        </div>
      )}

      {/* Confirmed Removal Dialog with Solid Buttons */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-[#041E42]">
              Remove Uploaded CV?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Removing your CV permanently deletes the file from storage and clears your{" "}
              <strong className="text-[#041E42]">CV Quality Score</strong> and{" "}
              <strong className="text-[#041E42]">CV–Profile Match</strong> scores until you upload a new file.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
              >
                Keep CV
              </button>
              <button
                type="button"
                disabled={isRemoving}
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  onRemoveCv();
                }}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-red-700"
              >
                Yes, Remove CV
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}