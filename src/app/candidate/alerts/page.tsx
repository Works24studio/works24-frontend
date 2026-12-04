"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Eye,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import {
  candidateEngagementApi,
  type CustomJobAlertItem,
} from "@/lib/api/candidate-engagement";
import { extractApiErrorMessage } from "@/lib/api/client";

export default function CandidateJobAlertsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [previewAlertId, setPreviewAlertId] = useState<string | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const [alertName, setAlertName] = useState("");
  const [keywordsText, setKeywordsText] = useState("");
  const [citiesText, setCitiesText] = useState("");
  const [workModes, setWorkModes] = useState<
    Array<"REMOTE" | "HYBRID" | "ONSITE">
  >([]);
  const [minCtc, setMinCtc] = useState("");
  const [frequency, setFrequency] = useState<"DAILY" | "WEEKLY">("DAILY");

  useEffect(() => {
    if (!previewAlertId) {
      setDrawerVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setDrawerVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [previewAlertId]);

  const closePreviewDrawer = () => {
    setDrawerVisible(false);
    setTimeout(() => setPreviewAlertId(null), 200);
  };

  const alertsQuery = useQuery({
    queryKey: ["candidate-job-alerts"],
    queryFn: candidateEngagementApi.listAlerts,
  });

  const previewQuery = useQuery({
    queryKey: ["candidate-alert-preview", previewAlertId],
    queryFn: () => candidateEngagementApi.previewAlertJobs(previewAlertId!),
    enabled: Boolean(previewAlertId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      candidateEngagementApi.createAlert({
        alert_name: alertName.trim(),
        keywords: keywordsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        skills: [],
        preferred_cities: citiesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        work_modes: workModes,
        min_ctc_lpa: minCtc ? Number(minCtc) : null,
        frequency,
      }),
    onSuccess: () => {
      setCreateOpen(false);
      setAlertName("");
      setKeywordsText("");
      setCitiesText("");
      setWorkModes([]);
      setMinCtc("");
      setToast({
        type: "success",
        title: "Job Alert Created",
        message: "You will receive matching job digests on schedule.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-job-alerts"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Unable to Create Alert",
        message: extractApiErrorMessage(err),
      }),
  });

  const togglePauseMutation = useMutation({
    mutationFn: (alert: CustomJobAlertItem) =>
      candidateEngagementApi.updateAlert(alert.id, {
        frequency: alert.frequency === "PAUSED" ? "DAILY" : "PAUSED",
      }),
    onSuccess: (updated) => {
      setToast({
        type: "success",
        title: updated.frequency === "PAUSED" ? "Alert Paused" : "Alert Resumed",
        message: `"${updated.alert_name}" is now ${updated.frequency.toLowerCase()}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-job-alerts"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (alertId: string) => candidateEngagementApi.deleteAlert(alertId),
    onSuccess: () => {
      setToast({
        type: "success",
        title: "Alert Deleted",
        message: "Custom job alert removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-job-alerts"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
  });

  const alerts = alertsQuery.data?.items ?? [];

  const toggleWorkMode = (mode: "REMOTE" | "HYBRID" | "ONSITE") => {
    setWorkModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              Custom Job Alerts ({alerts.length} / 5)
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Receive instant email digests when matching roles are published
            </p>
          </div>

          <button
            type="button"
            disabled={alerts.length >= 5}
            onClick={() => setCreateOpen(true)}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:w-auto"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>Create Job Alert</span>
          </button>
        </div>

        {/* Create Alert Form Card */}
        {createOpen && (
          <div className="rounded-2xl border-2 border-[#041E42] bg-white p-4 shadow-md transition-all duration-200 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <h2 className="text-base font-extrabold text-[#041E42]">
                New Custom Job Alert
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Alert Name *
                </label>
                <input
                  type="text"
                  value={alertName}
                  onChange={(e) => setAlertName(e.target.value)}
                  placeholder="e.g., Remote Python Backend Roles"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Role Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="e.g., Backend Engineer, FastAPI, Python"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Preferred Cities (comma-separated)
                </label>
                <input
                  type="text"
                  value={citiesText}
                  onChange={(e) => setCitiesText(e.target.value)}
                  placeholder="e.g., Bengaluru, Noida, Pune"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Min CTC (LPA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minCtc}
                    onChange={(e) => setMinCtc(e.target.value)}
                    placeholder="e.g., 12"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(e.target.value as "DAILY" | "WEEKLY")
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#041E42]"
                  >
                    <option value="DAILY">Daily Digest</option>
                    <option value="WEEKLY">Weekly Digest</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700">
                Work Modes
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["REMOTE", "HYBRID", "ONSITE"] as const).map((m) => {
                  const active = workModes.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleWorkMode(m)}
                      className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                        active
                          ? "bg-[#041E42] text-white"
                          : "bg-slate-200/80 text-slate-800 hover:bg-slate-300"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  createMutation.isPending || alertName.trim().length < 2
                }
                onClick={() => createMutation.mutate()}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
              >
                {createMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Save Alert</span>
              </button>
            </div>
          </div>
        )}

        {/* Saved Alerts List */}
        {alertsQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No job alerts configured yet
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Set up to 5 tailored alerts by role keyword, city, and minimum salary.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((al) => (
              <div
                key={al.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#041E42]">
                      {al.alert_name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        al.frequency === "PAUSED"
                          ? "bg-slate-600 text-white"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {al.frequency}
                    </span>
                    <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-[11px] font-extrabold text-[#C69749]">
                      {al.current_matching_jobs_count} matching jobs
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-600">
                    {[
                      al.keywords.length
                        ? `Keywords: ${al.keywords.join(", ")}`
                        : null,
                      al.preferred_cities.length
                        ? `Cities: ${al.preferred_cities.join(", ")}`
                        : null,
                      al.min_ctc_lpa ? `Min ₹${al.min_ctc_lpa} LPA` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "All newly published roles"}
                  </p>
                </div>

                {/* Adaptive Mobile Grid -> Desktop Solid Buttons */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center">
                  <button
                    type="button"
                    onClick={() => setPreviewAlertId(al.id)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-3.5 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] lg:w-auto"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>See Matching Jobs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePauseMutation.mutate(al)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900 lg:w-auto"
                  >
                    {al.frequency === "PAUSED" ? (
                      <>
                        <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(al.id)}
                    aria-label="Delete alert"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-red-700 lg:w-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="lg:hidden">Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smooth Animated "See Matching Jobs Now" Drawer */}
      {previewAlertId && (
        <div
          onClick={closePreviewDrawer}
          className={`fixed inset-0 z-50 flex items-end justify-end bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200 md:items-stretch ${
            drawerVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[88dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-250 ease-out md:h-full md:max-h-full md:max-w-2xl md:rounded-none md:rounded-l-3xl ${
              drawerVisible
                ? "translate-y-0 md:translate-x-0"
                : "translate-y-full md:translate-y-0 md:translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-base font-extrabold text-[#041E42]">
                  {previewQuery.data?.alert.alert_name || "Matching Jobs"}
                </h3>
                <p className="text-xs text-slate-500">
                  Live roles matching this alert&apos;s criteria
                </p>
              </div>
              <button
                type="button"
                onClick={closePreviewDrawer}
                className="cursor-pointer rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
              {previewQuery.isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-20 animate-pulse rounded-2xl bg-slate-100"
                    />
                  ))}
                </div>
              ) : previewQuery.data?.matching_jobs.length ? (
                previewQuery.data.matching_jobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => {
                      closePreviewDrawer();
                      setSelectedJobId(job.id);
                    }}
                    className="cursor-pointer rounded-2xl border border-slate-200 p-4 transition hover:border-[#041E42]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#041E42]">
                        {job.job_title}
                      </p>
                      {job.ai_match_score !== undefined && (
                        <span className="shrink-0 rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-extrabold text-[#C69749]">
                          {job.ai_match_score}% Fit
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {job.hiring_organisation_display} •{" "}
                      {job.job_location || "India"}
                    </p>
                  </div>
                ))
              ) : (
                <p className="py-12 text-center text-xs font-semibold text-slate-500">
                  No currently published roles match this alert yet. We&apos;ll
                  email you as soon as new ones go live.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <JobDetailModal
        jobId={selectedJobId}
        onClose={() => setSelectedJobId(null)}
        onSelectJob={(id) => setSelectedJobId(id)}
      />
    </CandidateShell>
  );
}