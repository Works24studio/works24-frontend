"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Download,
  Edit3,
  Eye,
  FileText,
  Gauge,
  GitCompareArrows,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { CoinPackModal } from "@/components/candidate/cv-builder/coin-pack-modal";
import { CvEditorPanel } from "@/components/candidate/cv-builder/cv-editor-panel";
import { CvLivePreview } from "@/components/candidate/cv-builder/cv-line-preview";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { extractApiErrorMessage } from "@/lib/api/client";
import { coinsApi } from "@/lib/api/coins";
import { cvBuilderApi, isInsufficientCoinsError } from "@/lib/api/cv-builder";
import {
  EMPTY_CV_DOCUMENT,
  type CvBuilderDocument,
  type CvCompareResponse,
  type CvPersonProfileItem,
} from "@/types/cv-builder";
import type { CvQualityScoreResponse } from "@/types/cv-tools";

type BuilderView = "HUB" | "SELF" | "OTHER";

function CvBuilderSkeleton() {
  return (
    <CandidateShell>
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      </div>
    </CandidateShell>
  );
}

function CvBuilderWorkspace() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [view, setView] = useState<BuilderView>("HUB");
  const [doc, setDoc] = useState<CvBuilderDocument>(EMPTY_CV_DOCUMENT);
  const [activeProfile, setActiveProfile] =
    useState<CvPersonProfileItem | null>(null);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [coinBalance, setCoinBalance] = useState(0);

  const [coinModalOpen, setCoinModalOpen] = useState(false);
  const [newPersonOpen, setNewPersonOpen] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [permissionChecked, setPermissionChecked] = useState(false);

  const [qualityResult, setQualityResult] =
    useState<CvQualityScoreResponse | null>(null);
  const [compareResult, setCompareResult] = useState<CvCompareResponse | null>(
    null
  );
  const [toast, setToast] = useState<SideToastState | null>(null);

  const workspaceQuery = useQuery({
    queryKey: ["candidate-cv-workspace"],
    queryFn: cvBuilderApi.getWorkspace,
    staleTime: 20_000,
  });

  const returningOrderId = searchParams.get("coin_order_id");
  const returningDocId = searchParams.get("doc_id");

  const selfProfile = useMemo(
    () =>
      workspaceQuery.data?.profiles.find((p) => p.profile_scope === "SELF") ??
      null,
    [workspaceQuery.data]
  );

  const otherProfiles = useMemo(
    () =>
      workspaceQuery.data?.profiles.filter(
        (p) => p.profile_scope === "OTHER_PERSON"
      ) ?? [],
    [workspaceQuery.data]
  );

  // Sync coin balance from workspace query
  useEffect(() => {
    if (workspaceQuery.data) {
      setCoinBalance(workspaceQuery.data.coin_balance);
    }
  }, [workspaceQuery.data]);

  // Verify returning Cashfree coin purchase and jump straight back to the saved CV
  useEffect(() => {
    if (!returningOrderId) return;
    coinsApi
      .verifyOrder(returningOrderId)
      .then((res) => {
        setCoinBalance(res.balance);
        queryClient.invalidateQueries({ queryKey: ["candidate-coin-packs"] });
        queryClient.invalidateQueries({ queryKey: ["candidate-cv-workspace"] });
        if (res.status === "PAID") {
          setToast({
            type: "success",
            title: "Coins Added",
            message: `${res.coins_credited} Works24 Coin(s) credited. Balance: ${res.balance}.`,
          });
        }
      })
      .catch(() => {});
  }, [returningOrderId, queryClient]);

  // If returning from payment with a doc_id, open that exact profile screen
  useEffect(() => {
    if (!returningDocId || !workspaceQuery.data) return;
    const targetProfile = workspaceQuery.data.profiles.find((p) =>
      p.documents.some((d) => d.id === returningDocId)
    );
    if (!targetProfile) return;
    setActiveProfile(targetProfile);
    setActiveDocId(returningDocId);
    setView(targetProfile.profile_scope === "OTHER_PERSON" ? "OTHER" : "SELF");
  }, [returningDocId, workspaceQuery.data]);

  const openSelfScreen = (docId?: string) => {
    if (selfProfile) {
      setActiveProfile(selfProfile);
      setActiveDocId(docId ?? selfProfile.documents[0]?.id ?? null);
    } else {
      setActiveProfile(null);
      setActiveDocId(null);
    }
    setQualityResult(null);
    setCompareResult(null);
    setMobileTab("edit");
    setView("SELF");
  };

  const openOtherPersonScreen = (
    profile: CvPersonProfileItem,
    docId?: string
  ) => {
    setActiveProfile(profile);
    setActiveDocId(docId ?? profile.documents[0]?.id ?? null);
    setQualityResult(null);
    setCompareResult(null);
    setMobileTab("edit");
    setView("OTHER");
  };

  const handleBackToHub = () => {
    setQualityResult(null);
    setCompareResult(null);
    setView("HUB");
    queryClient.invalidateQueries({ queryKey: ["candidate-cv-workspace"] });
  };

  const ensureDocumentId = async (
    profileId: string,
    title: string
  ): Promise<string> => {
    if (activeDocId) return activeDocId;
    const created = await cvBuilderApi.createOrDuplicateDocument({
      person_profile_id: profileId,
      title,
    });
    setActiveDocId(created.id);
    queryClient.invalidateQueries({ queryKey: ["candidate-cv-workspace"] });
    return created.id;
  };

  const prefillMutation = useMutation({
    mutationFn: cvBuilderApi.prefillFromProfile,
    onSuccess: (prefilled) => {
      setDoc(prefilled);
      setToast({
        type: "success",
        title: "Profile Data Connected",
        message: "Loaded your Works24 profile details into the editor.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Load Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const createOtherPersonMutation = useMutation({
    mutationFn: () =>
      cvBuilderApi.createOtherPersonProfile({
        display_name: newPersonName.trim(),
        permission_confirmed: permissionChecked,
      }),
    onSuccess: async (created) => {
      setNewPersonOpen(false);
      setNewPersonName("");
      setPermissionChecked(false);
      const docRes = await cvBuilderApi.createOrDuplicateDocument({
        person_profile_id: created.id,
        title: `${created.display_name} - CV`,
      });
      setActiveProfile({
        id: created.id,
        profile_scope: "OTHER_PERSON",
        display_name: created.display_name,
        permission_confirmed: true,
        is_unlocked: false,
        documents: [],
      });
      setActiveDocId(docRes.id);
      setDoc(EMPTY_CV_DOCUMENT);
      setQualityResult(null);
      setCompareResult(null);
      setMobileTab("edit");
      setView("OTHER");
      queryClient.invalidateQueries({ queryKey: ["candidate-cv-workspace"] });
      setToast({
        type: "success",
        title: "Profile Created",
        message: `Drafting & previewing for ${created.display_name} is free. First PDF download uses 1 coin.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Create Profile",
        message: extractApiErrorMessage(err),
      }),
  });

  const qualityMutation = useMutation({
    mutationFn: async () => {
      if (!activeProfile) throw new Error("Workspace still loading.");
      const id = await ensureDocumentId(
        activeProfile.id,
        activeProfile.profile_scope === "SELF"
          ? "My CV"
          : `${activeProfile.display_name} - CV`
      );
      return cvBuilderApi.checkDraftQuality(id, doc);
    },
    onSuccess: (report) => {
      setQualityResult(report);
      setCompareResult(null);
      setToast({
        type: "success",
        title: "CV Quality Checked",
        message: `Score: ${report.overall_score_100}/100`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Quality Check Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const compareMutation = useMutation({
    mutationFn: async () => {
      if (!activeProfile) throw new Error("Workspace still loading.");
      const id = await ensureDocumentId(activeProfile.id, "My CV");
      return cvBuilderApi.compareWithExisting(id);
    },
    onSuccess: (diff) => {
      setCompareResult(diff);
      setQualityResult(null);
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Comparison Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const exportPdfMutation = useMutation({
    mutationFn: async () => {
      if (!activeProfile) throw new Error("Workspace still loading.");
      const id = await ensureDocumentId(
        activeProfile.id,
        activeProfile.profile_scope === "SELF"
          ? "My CV"
          : `${activeProfile.display_name} - CV`
      );
      return cvBuilderApi.exportPdf(id, doc);
    },
    onSuccess: (res) => {
      if (res.coinBalance !== null) setCoinBalance(res.coinBalance);
      if (res.coinCharged && activeProfile) {
        setActiveProfile({ ...activeProfile, is_unlocked: true });
      }
      queryClient.invalidateQueries({ queryKey: ["candidate-coin-packs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-cv-workspace"] });
      setToast({
        type: "success",
        title: "PDF Downloaded",
        message: res.coinCharged
          ? `${res.filename} unlocked using 1 coin. Future updates & downloads for this person are free.`
          : `${res.filename} downloaded for free.`,
      });
    },
    onError: (err) => {
      if (isInsufficientCoinsError(err)) {
        setCoinModalOpen(true);
        return;
      }
      setToast({
        type: "error",
        title: "Download Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const isSelfView = view === "SELF";
  const isUnlocked =
    isSelfView || Boolean(activeProfile?.is_unlocked);

  return (
    <CandidateShell>
      {/* ================================================================= */}
      {/* SCREEN 1: DESIGN YOUR CV HUB (CHOOSE MY CV OR SOMEONE ELSE)       */}
      {/* ================================================================= */}
      {view === "HUB" && (
        <div className="space-y-5">
          {/* Hub Header */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold text-[#041E42] sm:text-2xl">
                Design Your CV
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Your CV. Always free. Building a CV for someone else? Use one
                Works24 Coin per person and get unlimited updates and downloads.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCoinModalOpen(true)}
              className="inline-flex h-10 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
            >
              <Coins className="h-4 w-4" />
              <span className="tabular-nums">
                {coinBalance} Coin{coinBalance === 1 ? "" : "s"}
              </span>
              <span className="rounded-md bg-[#041E42] px-1.5 py-0.5 text-[10px] font-semibold text-[#C69749]">
                Buy
              </span>
            </button>
          </div>

          {/* Two Separate Mode Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Card A: My CV */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-colors hover:border-[#C69749]/70">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                    Always Free
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-[#041E42]">
                  My CV
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Connected to your Works24 profile. Create role-specific
                  versions, check your 100-point CV Quality Score, compare
                  against your existing CV, and download PDFs anytime for free.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={workspaceQuery.isLoading}
                  onClick={() => openSelfScreen()}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
                >
                  <span>Open My CV Designer</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </button>
              </div>
            </div>

            {/* Card B: Create for Someone Else */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#C69749]/50 bg-[#FBF7F0]/40 p-5 shadow-2xs transition-colors hover:border-[#C69749]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/50">
                    <Users className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-[#FBF7F0] px-2.5 py-1 text-[11px] font-semibold text-[#9A6F26] ring-1 ring-[#C69749]/50">
                    1 Coin / Person
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-[#041E42]">
                  Create for Someone Else
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Start a separate, private CV profile for a friend or family
                  member. Drafting and previewing are free—1 Works24 Coin unlocks
                  unlimited edits, versions, and downloads for that person.
                </p>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setNewPersonOpen(true)}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-4 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:text-sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>Start Someone Else&apos;s CV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Saved "Other Person" Profiles List */}
          {otherProfiles.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#041E42]">
                  CVs Created for Others ({otherProfiles.length})
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
                  Private to your account
                </span>
              </div>

              <div className="mt-3 divide-y divide-slate-100">
                {otherProfiles.map((person) => (
                  <div
                    key={person.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#041E42]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {person.display_name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>
                            {person.documents.length} saved version
                            {person.documents.length === 1 ? "" : "s"}
                          </span>
                          {person.is_unlocked ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Unlocked · Free downloads
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <Lock className="h-3 w-3" />
                              1 Coin on first PDF
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openOtherPersonScreen(person)}
                      className="inline-flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN 2 & 3: DEDICATED EDITOR (MY CV OR SOMEONE ELSE'S CV)       */}
      {/* ================================================================= */}
      {view !== "HUB" && (
        <div className="space-y-4">
          {/* Aligned 2-Row Editor Header with Back Button */}
          <header className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            {/* Row 1: Back Button + Screen Title + Status Pill + Coin Balance */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={handleBackToHub}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-base font-semibold text-[#041E42] sm:text-lg">
                      {isSelfView
                        ? "My CV Designer"
                        : `${activeProfile?.display_name ?? "Other Person"} — CV Designer`}
                    </h1>
                    <span
                      className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${
                        isUnlocked
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70"
                      }`}
                    >
                      {isSelfView
                        ? "Always Free"
                        : isUnlocked
                          ? "Unlocked · Free"
                          : "1 Coin on first PDF"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isSelfView
                      ? "Tied to your Works24 profile. Edits and PDF downloads are free."
                      : "Private to your account and excluded from your job applications and matching."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCoinModalOpen(true)}
                className="inline-flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749]/70 bg-[#FBF7F0] px-3 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
              >
                <Coins className="h-3.5 w-3.5" />
                <span className="tabular-nums">
                  {coinBalance} Coin{coinBalance === 1 ? "" : "s"}
                </span>
              </button>
            </div>

            {/* Row 2: Uniform-Height Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-50/60 px-4 py-2.5 sm:px-5">
              {isSelfView && (
                <button
                  type="button"
                  disabled={prefillMutation.isPending}
                  onClick={() => prefillMutation.mutate()}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3 text-xs font-semibold whitespace-nowrap text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] disabled:opacity-60"
                >
                  {prefillMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>Load My Profile</span>
                </button>
              )}

              <button
                type="button"
                disabled={qualityMutation.isPending}
                onClick={() => qualityMutation.mutate()}
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold whitespace-nowrap text-[#041E42] transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                {qualityMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <Gauge className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                )}
                <span>Check Quality</span>
              </button>

              {isSelfView && (
                <button
                  type="button"
                  disabled={compareMutation.isPending}
                  onClick={() => compareMutation.mutate()}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold whitespace-nowrap text-[#041E42] transition-colors hover:bg-slate-100 disabled:opacity-60"
                >
                  {compareMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <GitCompareArrows className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                  )}
                  <span>Compare CV</span>
                </button>
              )}

              <button
                type="button"
                disabled={exportPdfMutation.isPending}
                onClick={() => exportPdfMutation.mutate()}
                className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-[#0A2E5C] disabled:opacity-60 sm:ml-auto sm:w-auto"
              >
                {exportPdfMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#C69749]" />
                ) : (
                  <Download className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                )}
                <span>
                  {isUnlocked ? "Download PDF" : "Unlock & Download (1 Coin)"}
                </span>
              </button>
            </div>
          </header>

          {/* Inline Quality Score Banner */}
          {qualityResult && (
            <div className="rounded-2xl border border-[#C69749]/50 bg-[#FBF7F0] px-4 py-3.5 sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#041E42]">
                  Works24 CV Quality Score:{" "}
                  <span className="tabular-nums">
                    {qualityResult.overall_score_100}/100
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setQualityResult(null)}
                  aria-label="Dismiss quality score"
                  className="cursor-pointer rounded-lg p-1 text-[#9A6F26] transition-colors hover:bg-[#C69749]/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {qualityResult.headline_feedback}
              </p>
            </div>
          )}

          {/* Inline Existing CV vs New CV Comparison Banner */}
          {compareResult && (
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#041E42]">
                  Existing CV vs. New CV Comparison
                </p>
                <button
                  type="button"
                  onClick={() => setCompareResult(null)}
                  aria-label="Dismiss comparison"
                  className="cursor-pointer rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-700">
                <span>
                  Existing:{" "}
                  <strong className="tabular-nums">
                    {compareResult.existing_score_100 ?? "N/A"}
                  </strong>
                </span>
                <span>
                  New Draft:{" "}
                  <strong className="tabular-nums">
                    {compareResult.new_score_100}/100
                  </strong>
                </span>
                {compareResult.score_delta !== null && (
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    Delta: {compareResult.score_delta >= 0 ? "+" : ""}
                    {compareResult.score_delta} pts
                  </span>
                )}
                {compareResult.skills_added.length > 0 && (
                  <span>
                    Added skills:{" "}
                    {compareResult.skills_added.slice(0, 5).join(", ")}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Mobile / Tablet Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("edit")}
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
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
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mobileTab === "preview"
                  ? "bg-[#041E42] text-white"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Live Preview</span>
            </button>
          </div>

          {/* Split-Screen Editor + Live A4 Preview */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <div
              className={`min-w-0 lg:col-span-5 ${
                mobileTab === "edit" ? "block" : "hidden lg:block"
              }`}
            >
              <CvEditorPanel value={doc} onChange={setDoc} />
            </div>
            <div
              className={`min-w-0 lg:sticky lg:top-20 lg:col-span-7 ${
                mobileTab === "preview" ? "block" : "hidden lg:block"
              }`}
            >
              <CvLivePreview doc={doc} />
            </div>
          </div>
        </div>
      )}

      {/* Create for Someone Else Modal */}
      {newPersonOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#041E42]">
                  Create CV for Someone Else
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Kept private and excluded from your job applications and
                  matching.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewPersonOpen(false)}
                aria-label="Close modal"
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#041E42]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              placeholder="Person's full name"
              className="mt-4 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
            />
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permissionChecked}
                onChange={(e) => setPermissionChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#041E42]"
              />
              <span>
                I confirm I have permission to use this person&apos;s details.
              </span>
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewPersonOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  !newPersonName.trim() ||
                  !permissionChecked ||
                  createOtherPersonMutation.isPending
                }
                onClick={() => createOtherPersonMutation.mutate()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50"
              >
                {createOtherPersonMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5 text-[#C69749]" />
                )}
                <span>Create &amp; Open Designer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CoinPackModal
        open={coinModalOpen}
        returnDocumentId={activeDocId}
        personName={activeProfile?.display_name}
        onClose={() => setCoinModalOpen(false)}
        onError={(msg) =>
          setToast({ type: "error", title: "Checkout Error", message: msg })
        }
      />

      <SideToast toast={toast} onClose={() => setToast(null)} />
    </CandidateShell>
  );
}

export default function CandidateCvBuilderPage() {
  return (
    <Suspense fallback={<CvBuilderSkeleton />}>
      <CvBuilderWorkspace />
    </Suspense>
  );
}