"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Mail,
  Search,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminBillingApi } from "@/lib/api/admin-billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import type {
  AdminSubscriptionActionPayload,
  AdminSubscriptionItem,
} from "@/types/admin-billing";

const PAGE_SIZE = 50;

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active Paid" },
  { value: "TRIAL_ACTIVE", label: "Trial Active" },
  { value: "TRIAL_EXPIRED", label: "Trial Expired" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function AdminSubscriptionsPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);

  const [statusFilter, setStatusFilter] = useState("");
  const [trialOnly, setTrialOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);

  // Action Modal State
  const [actionTarget, setActionTarget] = useState<{
    sub: AdminSubscriptionItem;
    action: AdminSubscriptionActionPayload["action"];
  } | null>(null);
  const [extendDays, setExtendDays] = useState("7");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const summaryQuery = useQuery({
    queryKey: ["admin-billing-summary"],
    queryFn: () => adminBillingApi.getSummary(),
  });

  const subsQuery = useQuery({
    queryKey: ["admin-billing-subscriptions", statusFilter, trialOnly, search, offset],
    queryFn: () =>
      adminBillingApi.listSubscriptions({
        status: statusFilter || undefined,
        is_trial: trialOnly ? true : undefined,
        q: search || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const actionMutation = useMutation({
    mutationFn: ({
      subId,
      payload,
    }: {
      subId: string;
      payload: AdminSubscriptionActionPayload;
    }) => adminBillingApi.actionSubscription(subId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-billing-subscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-billing-summary"] });
      setActionTarget(null);
      setReason("");
      setToast({
        type: "success",
        title: "Subscription Updated",
        message:
          vars.payload.action === "SEND_REMINDER"
            ? res.email_sent
              ? "Payment reminder email dispatched to the organisation."
              : "Reminder logged (organisation has no work email configured)."
            : `Subscription status is now ${res.status}. Employer cache invalidated immediately.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const subs = subsQuery.data?.items ?? [];
  const total = subsQuery.data?.total ?? 0;
  const summary = summaryQuery.data;

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Subscriptions &amp; Trial Governance</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Company Subscriptions &amp; 7-Day ₹1 Trials
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Monitor active plans, expired trial locks, send payment reminder emails, and apply audited extensions or cancellations with instant Redis cache sync.
          </p>
        </section>

        {/* KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Active Paid Subscriptions</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {summary?.active_paid_subscriptions ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-[#C69749]/40 bg-[#FBF7F0] p-4 shadow-2xs">
            <p className="text-xs font-medium text-[#9A6F26]">Active ₹1 Trials</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">
              {summary?.active_trials_count ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-red-200/80 bg-red-50/40 p-4 shadow-2xs">
            <p className="text-xs font-medium text-red-700">Expired / Locked Trials</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-red-700">
              {summary?.expired_trials_count ?? 0}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {STATUS_TABS.map((t) => (
              <button
                key={t.value || "all"}
                type="button"
                onClick={() => {
                  setStatusFilter(t.value);
                  setOffset(0);
                }}
                className={`cursor-pointer rounded-xl px-3 py-1.5 font-semibold transition-colors ${
                  statusFilter === t.value
                    ? "bg-[#041E42] text-white"
                    : "bg-[#F6F7F9] text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={trialOnly}
                onChange={(e) => {
                  setTrialOnly(e.target.checked);
                  setOffset(0);
                }}
                className="h-3.5 w-3.5 accent-[#041E42]"
              />
              <span>₹1 Trials Only</span>
            </label>

            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company, email, plan..."
                className="w-full rounded-xl border border-slate-300 py-1.5 pl-9 pr-3 text-xs focus:border-[#041E42] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {subsQuery.isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
            </div>
          ) : subs.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No subscriptions match the selected filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-3">Organisation</th>
                    <th className="px-4 py-3">Plan &amp; Cycle</th>
                    <th className="px-4 py-3">Period / Trial End</th>
                    <th className="px-4 py-3">Reminders</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subs.map((s) => {
                    const statusCls =
                      s.status === "ACTIVE"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : s.status === "TRIAL_ACTIVE"
                          ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                          : s.status === "TRIAL_EXPIRED"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-slate-200 bg-slate-100 text-slate-600";

                    const endDate = new Date(s.trial_ends_at || s.current_period_end);

                    return (
                      <tr key={s.subscription_id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#041E42]">{s.company_name}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.company_email || s.initiated_by_email || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-800">{s.plan_name}</span>
                            {s.is_trial && (
                              <span className="rounded bg-[#041E42] px-1.5 py-0.5 text-[10px] font-bold text-[#C69749]">
                                ₹1 TRIAL
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">{s.billing_cycle}</p>
                        </td>

                        <td className="px-4 py-3.5 tabular-nums text-slate-700">
                          <p className="inline-flex items-center gap-1 font-medium">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            <span>{endDate.toLocaleDateString("en-IN")}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Started{" "}
                            {new Date(s.current_period_start).toLocaleDateString("en-IN")}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 tabular-nums text-slate-600">
                          <span className="font-semibold text-[#041E42]">{s.reminder_count}</span>{" "}
                          sent
                          {s.last_reminder_sent_at && (
                            <p className="text-[10px] text-slate-400">
                              Last:{" "}
                              {new Date(s.last_reminder_sent_at).toLocaleDateString("en-IN")}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusCls}`}
                          >
                            {s.status.replaceAll("_", " ")}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActionTarget({ sub: s, action: "EXTEND_DAYS" });
                                setExtendDays("7");
                                setReason("");
                              }}
                              title="Extend Days"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#041E42] hover:bg-slate-100"
                            >
                              <CalendarPlus className="h-3.5 w-3.5 text-[#C69749]" />
                              <span>Extend</span>
                            </button>

                            <button
                              type="button"
                              disabled={actionMutation.isPending}
                              onClick={() =>
                                actionMutation.mutate({
                                  subId: s.subscription_id,
                                  payload: {
                                    action: "SEND_REMINDER",
                                    reason: "Manual payment reminder sent by Super Admin",
                                  },
                                })
                              }
                              title="Send Payment Reminder Email"
                              className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>

                            {s.status !== "ACTIVE" && s.status !== "TRIAL_ACTIVE" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setActionTarget({ sub: s, action: "ACTIVATE" });
                                  setExtendDays("30");
                                  setReason("");
                                }}
                                title="Reactivate Subscription"
                                className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setActionTarget({ sub: s, action: "CANCEL" });
                                  setReason("");
                                }}
                                title="Cancel / Lock Access"
                                className="cursor-pointer rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {total > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={offset === 0}
                  onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                  className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={offset + PAGE_SIZE >= total}
                  onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                  className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subscription Override Modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#041E42]">
                {actionTarget.action === "EXTEND_DAYS"
                  ? "Extend Subscription Period"
                  : actionTarget.action === "ACTIVATE"
                    ? "Activate Subscription"
                    : "Cancel & Lock Subscription"}
              </h3>
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <p className="text-slate-600">
                Organisation: <strong>{actionTarget.sub.company_name}</strong> (
                {actionTarget.sub.plan_name})
              </p>

              {(actionTarget.action === "EXTEND_DAYS" || actionTarget.action === "ACTIVATE") && (
                <div>
                  <label className="font-semibold text-[#041E42]">Days to Add (1–365)</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={extendDays}
                    onChange={(e) => setExtendDays(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="font-semibold text-[#041E42]">Audit Reason *</label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason (minimum 3 characters)..."
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActionTarget(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reason.trim().length < 3 || actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      subId: actionTarget.sub.subscription_id,
                      payload: {
                        action: actionTarget.action,
                        extend_days:
                          actionTarget.action === "EXTEND_DAYS" || actionTarget.action === "ACTIVATE"
                            ? Math.max(1, Number(extendDays) || 7)
                            : undefined,
                        reason: reason.trim(),
                      },
                    })
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-semibold text-white disabled:opacity-50 ${
                    actionTarget.action === "CANCEL"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-[#041E42] hover:bg-[#0A2E5C]"
                  }`}
                >
                  {actionMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Confirm Action</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}