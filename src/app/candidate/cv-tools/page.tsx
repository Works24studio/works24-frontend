"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileCheck2, Loader2, X } from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { CvUploadCard } from "@/components/candidate/cv/cv-upload-card";
import { CvQualityScorecard } from "@/components/candidate/cv/cv-quality-scorecard";
import { CvSyncDiffStudio } from "@/components/candidate/cv/cv-sync-diff-studio";
import { CvProcessingBanner } from "@/components/candidate/cv/cv-processing-banner";
import { candidateApi } from "@/lib/api/candidate";
import { extractApiErrorMessage } from "@/lib/api/client";

export default function CandidateCvToolsPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [reviewPopupOpen, setReviewPopupOpen] = useState(false);
  const [popupAnimated, setPopupAnimated] = useState(false);

  useEffect(() => {
    if (!reviewPopupOpen) {
      setPopupAnimated(false);
      return;
    }
    const raf = requestAnimationFrame(() => setPopupAnimated(true));
    return () => cancelAnimationFrame(raf);
  }, [reviewPopupOpen]);

  const closeReviewPopup = () => {
    setPopupAnimated(false);
    setTimeout(() => setReviewPopupOpen(false), 200);
  };

  const profileQuery = useQuery({
    queryKey: ["candidate-profile-self"],
    queryFn: candidateApi.getMyProfile,
  });

  const hasCv = Boolean(profileQuery.data?.cv.has_cv);

  const qualityQuery = useQuery({
    queryKey: ["candidate-cv-quality"],
    queryFn: () => candidateApi.getCvQualityScore(false),
    enabled: hasCv,
  });

  const syncQuery = useQuery({
    queryKey: ["candidate-cv-sync"],
    queryFn: candidateApi.getCvSyncComparison,
    enabled: hasCv,
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => candidateApi.uploadCv(file),
    onSuccess: async (res) => {
      setToast({
        type: "success",
        title: "CV Uploaded",
        message: res.message || "CV uploaded and analyzed successfully.",
      });
      await queryClient.invalidateQueries({ queryKey: ["candidate-profile-self"] });
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ["candidate-cv-quality"] }),
        queryClient.refetchQueries({ queryKey: ["candidate-cv-sync"] }),
      ]);
      setReviewPopupOpen(true);
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Upload Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const previewMutation = useMutation({
    mutationFn: candidateApi.getCvViewUrl,
    onSuccess: (res) => {
      window.open(res.signed_url, "_blank", "noopener,noreferrer");
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Preview Error",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: candidateApi.removeCv,
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "CV Removed",
        message: res.message,
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-profile-self"] });
      queryClient.removeQueries({ queryKey: ["candidate-cv-quality"] });
      queryClient.removeQueries({ queryKey: ["candidate-cv-sync"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Removal Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const recheckMutation = useMutation({
    mutationFn: () => candidateApi.getCvQualityScore(true),
    onSuccess: () => {
      setToast({
        type: "success",
        title: "CV Re-Analyzed",
        message: "Quality score and 100-point profile match refreshed.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-cv-quality"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-cv-sync"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Analysis Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const applySyncMutation = useMutation({
    mutationFn: candidateApi.applyCvSyncChanges,
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Profile Synced",
        message: res.message || "Selected CV updates saved to your Works24 profile.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-profile-self"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-cv-sync"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Sync Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const popupSummary = syncQuery.data?.sync_report?.popup_summary;
  const qualitySummary = syncQuery.data?.quality_summary;

  const activeMode = uploadMutation.isPending
    ? "UPLOAD"
    : recheckMutation.isPending
      ? "REANALYZE"
      : applySyncMutation.isPending
        ? "SYNC"
        : null;

  return (
    <CandidateShell>
      {/* Smooth Slide-In Side Notification Pop-Up */}
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        <CvUploadCard
          hasCv={hasCv}
          filename={profileQuery.data?.cv.filename}
          uploadedAt={profileQuery.data?.cv.uploaded_at}
          isUploading={uploadMutation.isPending}
          isRemoving={removeMutation.isPending}
          isOpeningPreview={previewMutation.isPending}
          onUploadFile={(file) => uploadMutation.mutate(file)}
          onViewCv={() => previewMutation.mutate()}
          onRemoveCv={() => removeMutation.mutate()}
          onValidationError={(msg) =>
            setToast({ type: "error", title: "Invalid File", message: msg })
          }
        />

        {/* Animated Step-by-Step Progress Banner While Processing */}
        {activeMode && <CvProcessingBanner isActive={true} mode={activeMode} />}

        {hasCv && (
          <>
            <CvQualityScorecard
              quality={qualityQuery.data}
              isLoading={qualityQuery.isLoading}
              isRechecking={recheckMutation.isPending}
              onRecheck={() => recheckMutation.mutate()}
            />

            {syncQuery.isLoading ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#041E42]">
                      Running 100-Point CV &amp; Profile Comparison...
                    </p>
                    <p className="text-xs text-slate-500">
                      Comparing experience timelines, education &amp; skills side-by-side
                    </p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
                  ))}
                </div>
              </section>
            ) : (
              <CvSyncDiffStudio
                syncData={syncQuery.data}
                isLoading={false}
                isApplying={applySyncMutation.isPending}
                onAcceptAll={() =>
                  applySyncMutation.mutate({ accept_all_cv_updates: true })
                }
                onSaveSelected={(selectedPayload) =>
                  applySyncMutation.mutate({
                    accept_all_cv_updates: false,
                    ...selectedPayload,
                  })
                }
              />
            )}
          </>
        )}
      </div>

      {/* Smooth Animated Post-Upload CV Review Complete Pop-Up */}
      {reviewPopupOpen && popupSummary && (
        <div
          onClick={closeReviewPopup}
          className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-xs transition-opacity duration-200 sm:items-center ${
            popupAnimated ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-250 ease-out sm:rounded-2xl sm:p-6 ${
              popupAnimated
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 scale-95 opacity-0"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#041E42]">
                    {popupSummary.heading}
                  </h3>
                  <p className="text-xs font-bold text-[#C69749]">
                    {popupSummary.match_line}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeReviewPopup}
                className="cursor-pointer rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl bg-[#F6F7F9] p-4 text-xs text-slate-700">
              <p>
                <strong className="text-[#041E42]">Difference:</strong>{" "}
                {popupSummary.difference_line}
              </p>
              {qualitySummary?.headline_feedback && (
                <p>
                  <strong className="text-[#041E42]">CV Quality:</strong>{" "}
                  {qualitySummary.headline_feedback}
                </p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  closeReviewPopup();
                  document
                    .getElementById("sync-studio")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
              >
                Review Differences
              </button>
              <button
                type="button"
                onClick={closeReviewPopup}
                className="cursor-pointer rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </CandidateShell>
  );
}