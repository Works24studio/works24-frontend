"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownCircle, Loader2, RefreshCw } from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { CvUploadParsingStage } from "@/components/candidate/cv/cv-upload-parsing-stage";
import { PulseQualityStage } from "@/components/candidate/cv/pulse-quality-stage";
import { CvSyncDiffStage } from "@/components/candidate/cv/cv-sync-diff-studio";
import { candidateApi } from "@/lib/api/candidate";
import { cvToolsApi } from "@/lib/api/cv-tools";
import { candidateJobActionsApi } from "@/lib/api/jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { CvSyncApplyPayload } from "@/types/cv-tools";

export default function CandidateCvToolsPage() {
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState("");
  const [hasTriggeredPulse, setHasTriggeredPulse] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const profileQuery = useQuery({
    queryKey: ["candidate-profile-self"],
    queryFn: candidateApi.getMyProfile,
  });

  const matchedJobsQuery = useQuery({
    queryKey: ["candidate-ai-match-jobs-cv-tailor"],
    queryFn: () => candidateJobActionsApi.getAiMatchedJobs(10),
  });

  const hasCv = Boolean(profileQuery.data?.cv?.has_cv);
  const shouldFetchPulse =
    hasCv && (hasTriggeredPulse || profileQuery.data?.cv_quality_score != null);

  const qualityQuery = useQuery({
    queryKey: [
      "cv-pulse-quality",
      profileQuery.data?.cv?.filename,
      selectedJobId,
    ],
    queryFn: () =>
      cvToolsApi.getQualityScore({
        forceReparse: false,
        jobId: selectedJobId || null,
      }),
    enabled: shouldFetchPulse,
  });

  const syncQuery = useQuery({
    queryKey: ["cv-profile-sync", profileQuery.data?.cv?.filename],
    queryFn: cvToolsApi.getSyncComparison,
    enabled: shouldFetchPulse,
  });

  const refreshAllCvQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["candidate-profile-self"] });
    queryClient.invalidateQueries({ queryKey: ["navbar-candidate-profile"] });
    queryClient.invalidateQueries({
      queryKey: ["shell-candidate-profile-status"],
    });
    queryClient.invalidateQueries({ queryKey: ["cv-pulse-quality"] });
    queryClient.invalidateQueries({ queryKey: ["cv-profile-sync"] });
    queryClient.invalidateQueries({
      queryKey: ["candidate-engagement-summary"],
    });
  };

  const uploadMutation = useMutation({
    mutationFn: (file: File) => candidateApi.uploadCv(file),
    onSuccess: (res) => {
      setHasTriggeredPulse(true);
      setToast({
        type: "success",
        title: "Resume Uploaded",
        message: res.message || "Checking your resume now...",
      });
      refreshAllCvQueries();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Upload Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const viewCvMutation = useMutation({
    mutationFn: candidateApi.getCvViewUrl,
    onSuccess: (res) => {
      if (res.signed_url && typeof window !== "undefined") {
        window.open(res.signed_url, "_blank", "noopener,noreferrer");
      }
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Unable to Open Resume",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const removeCvMutation = useMutation({
    mutationFn: candidateApi.removeCv,
    onSuccess: (res) => {
      setHasTriggeredPulse(false);
      setToast({
        type: "success",
        title: "Resume Removed",
        message: res.message || "Your resume has been removed.",
      });
      refreshAllCvQueries();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Remove Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const rescanMutation = useMutation({
    mutationFn: () =>
      cvToolsApi.getQualityScore({
        forceReparse: true,
        jobId: selectedJobId || null,
      }),
    onSuccess: () => {
      setHasTriggeredPulse(true);
      setToast({
        type: "success",
        title: "Resume Checked",
        message: "Your score and profile comparison are up to date.",
      });
      refreshAllCvQueries();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Check Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const applySyncMutation = useMutation({
    mutationFn: (payload: CvSyncApplyPayload) =>
      cvToolsApi.applySyncUpdates(payload),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Profile Synced",
        message:
          res.message ||
          `Your profile is now ${res.completeness_score}% complete.`,
      });
      refreshAllCvQueries();
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Sync Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      await cvToolsApi.downloadPdfReport(
        selectedJobId || null,
        profileQuery.data?.full_name || "Candidate"
      );
      setToast({
        type: "success",
        title: "PDF Report Ready",
        message: "Your formatted resume report has been downloaded.",
      });
    } catch (err) {
      setToast({
        type: "error",
        title: "Download Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleQuickTopSync = () => {
    if (!hasCv) {
      setToast({
        type: "error",
        title: "No Resume Uploaded",
        message:
          "Please upload your PDF or DOCX resume first to sync with your profile.",
      });
      return;
    }
    setHasTriggeredPulse(true);
    if (syncQuery.data?.sync_report) {
      applySyncMutation.mutate({ accept_all_cv_updates: true });
    } else {
      qualityQuery.refetch();
      syncQuery.refetch();
      setTimeout(() => {
        document
          .getElementById("cv-sync-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 200);
    }
  };

  const isProcessing =
    uploadMutation.isPending ||
    rescanMutation.isPending ||
    qualityQuery.isFetching;

  const pulseUnlocked = Boolean(hasCv && qualityQuery.data?.is_readable);
  const syncUnlocked = Boolean(pulseUnlocked && syncQuery.data?.sync_report);

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {/* Top CV Sync Action Bar */}
      <div
        id="sync"
        className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div>
          <h1 className="text-lg font-bold text-[#041E42] sm:text-xl">
            Works24 Pulse &amp; CV–Profile Sync
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Analyze your resume across any industry and sync verified updates
            directly to your profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasCv || applySyncMutation.isPending || isProcessing}
            onClick={handleQuickTopSync}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-all hover:-translate-y-0.5 hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {applySyncMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
            ) : (
              <RefreshCw className="h-4 w-4 text-[#C69749]" />
            )}
            <span>Sync CV to Profile</span>
          </button>

          {syncUnlocked && (
            <a
              href="#cv-sync-section"
              className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
            >
              <ArrowDownCircle className="h-4 w-4" />
              <span>Review Comparison</span>
            </a>
          )}
        </div>
      </div>

      <div className="relative space-y-6 before:hidden before:sm:block before:sm:absolute before:sm:top-8 before:sm:bottom-8 before:sm:left-[35px] before:sm:w-0.5 before:sm:bg-gradient-to-b before:sm:from-[#041E42] before:sm:via-[#C69749] before:sm:to-slate-200">
        <CvUploadParsingStage
          hasCv={hasCv}
          filename={profileQuery.data?.cv?.filename}
          uploadedAt={profileQuery.data?.cv?.uploaded_at}
          isProcessing={isProcessing}
          isUploading={uploadMutation.isPending}
          isViewingCv={viewCvMutation.isPending}
          isRemovingCv={removeCvMutation.isPending}
          selectedJobId={selectedJobId}
          onSelectJobId={(id) => {
            setSelectedJobId(id);
            setHasTriggeredPulse(true);
          }}
          jobOptions={matchedJobsQuery.data?.items ?? []}
          onUploadFile={(file) => uploadMutation.mutate(file)}
          onViewCv={() => viewCvMutation.mutate()}
          onRemoveCv={() => removeCvMutation.mutate()}
          onRunPulse={(force) => {
            if (force) {
              rescanMutation.mutate();
            } else {
              setHasTriggeredPulse(true);
              qualityQuery.refetch();
              syncQuery.refetch();
            }
          }}
        />

        <PulseQualityStage
          unlocked={pulseUnlocked}
          quality={qualityQuery.data}
          isLoading={isProcessing}
          isDownloadingPdf={isDownloadingPdf}
          onForceReparse={() => rescanMutation.mutate()}
          onDownloadPdf={handleDownloadPdf}
        />

        <div id="cv-sync-section">
          <CvSyncDiffStage
            unlocked={syncUnlocked}
            syncData={syncQuery.data}
            isLoading={syncQuery.isFetching}
            isApplying={applySyncMutation.isPending}
            onApplySync={(payload: CvSyncApplyPayload) =>
              applySyncMutation.mutate(payload)
            }
          />
        </div>
      </div>
    </CandidateShell>
  );
}