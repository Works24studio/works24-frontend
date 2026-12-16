"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Download,
  Edit3,
  Eye,
  Loader2,
  Save,
  UserCheck,
} from "lucide-react";
import { BetaLimitModal } from "@/components/candidate/cv-builder/beta-limit-modal";
import { CvEditorPanel } from "@/components/candidate/cv-builder/cv-editor-panel";
import { CvLivePreview } from "@/components/candidate/cv-builder/cv-line-preview";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { extractApiErrorMessage } from "@/lib/api/client";
import {
  cvBuilderApi,
  isCvBetaLimitReachedError,
} from "@/lib/api/cv-builder";
import {
  EMPTY_CV_DOCUMENT,
  type CvBuilderDocument,
} from "@/types/cv-builder";

export default function CandidateCvBuilderPage() {
  const [doc, setDoc] = useState<CvBuilderDocument>(EMPTY_CV_DOCUMENT);
  const [hydrated, setHydrated] = useState(false);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [usedCount, setUsedCount] = useState(0);
  const [maxLimit, setMaxLimit] = useState(3);
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const stateQuery = useQuery({
    queryKey: ["candidate-cv-builder-state"],
    queryFn: () => cvBuilderApi.getState(),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (stateQuery.data && !hydrated) {
      setDoc(stateQuery.data.draft);
      setUsedCount(stateQuery.data.pdf_generations_used);
      setMaxLimit(stateQuery.data.max_free_generations);
      setHydrated(true);
    }
  }, [stateQuery.data, hydrated]);

  const remainingCount = Math.max(0, maxLimit - usedCount);
  const isLimitReached = usedCount >= maxLimit;

  const prefillMutation = useMutation({
    mutationFn: () => cvBuilderApi.prefillFromProfile(),
    onSuccess: (prefilled) => {
      setDoc(prefilled);
      setToast({
        type: "success",
        title: "Pre-filled from Profile",
        message: "Your profile details have been loaded. You can edit any field freely.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Pre-fill Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const saveDraftMutation = useMutation({
    mutationFn: () => cvBuilderApi.saveDraft(doc),
    onSuccess: () => {
      setToast({
        type: "success",
        title: "Draft Saved",
        message: "Your CV progress is saved. Downloading PDF uses 1 beta credit.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Save Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const downloadPdfMutation = useMutation({
    mutationFn: () => cvBuilderApi.generateAndDownloadPdf(doc),
    onSuccess: (res) => {
      const nextUsed = res.used ?? usedCount + 1;
      const nextLimit = res.limit ?? maxLimit;
      const nextRemaining = res.remaining ?? Math.max(0, nextLimit - nextUsed);

      setUsedCount(nextUsed);
      setMaxLimit(nextLimit);

      setToast({
        type: "success",
        title: "ATS PDF Downloaded",
        message:
          nextRemaining > 0
            ? `${res.filename} saved. ${nextRemaining} of ${nextLimit} free beta downloads left.`
            : `${res.filename} saved. You have used all ${nextLimit} free beta downloads.`,
      });
    },
    onError: (err) => {
      if (isCvBetaLimitReachedError(err)) {
        setUsedCount(maxLimit);
        setLimitModalOpen(true);
        return;
      }
      setToast({
        type: "error",
        title: "PDF Generation Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const handleDownloadClick = () => {
    if (isLimitReached) {
      setLimitModalOpen(true);
      return;
    }
    downloadPdfMutation.mutate();
  };

  return (
    <CandidateShell>
      <div className="space-y-4">
        {/* Top Action Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-[#041E42] sm:text-xl">
                ATS CV Builder
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isLimitReached
                    ? "bg-slate-100 text-slate-600"
                    : remainingCount === 1
                      ? "bg-amber-50 text-amber-800 ring-1 ring-amber-300/60"
                      : "bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/45"
                }`}
              >
                {isLimitReached
                  ? `Free Beta · 0 of ${maxLimit} PDF downloads left`
                  : `Free Beta · ${remainingCount} of ${maxLimit} PDF downloads left`}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Type on the left and watch your clean, single-column ATS resume
              update live on the right. Every field is optional.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={prefillMutation.isPending}
              onClick={() => prefillMutation.mutate()}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] disabled:opacity-60"
            >
              {prefillMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
              <span>Pre-fill from Profile</span>
            </button>

            <button
              type="button"
              disabled={saveDraftMutation.isPending}
              onClick={() => saveDraftMutation.mutate()}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] disabled:opacity-60"
            >
              {saveDraftMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={downloadPdfMutation.isPending}
              onClick={handleDownloadClick}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
            >
              {downloadPdfMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C69749]" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[#C69749]" />
              )}
              <span>Download ATS PDF</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet View Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("edit")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mobileTab === "edit"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit CV</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mobileTab === "preview"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Live Preview</span>
          </button>
        </div>

        {/* Split-Screen Studio */}
        {stateQuery.isLoading && !hydrated ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
            </div>
            <div className="hidden lg:col-span-7 lg:block">
              <div className="h-[680px] animate-pulse rounded-2xl bg-slate-200/70" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Left: Manual Input Editor */}
            <div
              className={`lg:col-span-5 ${
                mobileTab === "edit" ? "block" : "hidden lg:block"
              }`}
            >
              <CvEditorPanel value={doc} onChange={setDoc} />
            </div>

            {/* Right: Sticky Live A4 Preview */}
            <div
              className={`lg:sticky lg:top-20 lg:col-span-7 ${
                mobileTab === "preview" ? "block" : "hidden lg:block"
              }`}
            >
              <CvLivePreview doc={doc} />
            </div>
          </div>
        )}
      </div>

      {/* Post-3-Tries Beta Limit Pop-Up */}
      <BetaLimitModal
        open={limitModalOpen}
        used={usedCount}
        limit={maxLimit}
        onClose={() => setLimitModalOpen(false)}
      />

      {/* Side Toast */}
      <SideToast toast={toast} onClose={() => setToast(null)} />
    </CandidateShell>
  );
}