"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Coins,
  History,
  Loader2,
  PlusCircle,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminBillingApi } from "@/lib/api/admin-billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { AdminCreditWalletItem } from "@/types/admin-billing";

const PAGE_SIZE = 50;

export default function AdminCreditsPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [activeTab, setActiveTab] = useState<"wallets" | "ledger">("wallets");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);

  // Adjust Credits Modal
  const [adjustTarget, setAdjustTarget] = useState<AdminCreditWalletItem | null>(null);
  const [creditType, setCreditType] = useState<"JOB_CREDIT" | "RESUME_CREDIT">("JOB_CREDIT");
  const [mode, setMode] = useState<"ADD" | "DEDUCT">("ADD");
  const [amount, setAmount] = useState("10");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const creditsQuery = useQuery({
    queryKey: ["admin-billing-credits", search, offset],
    queryFn: () =>
      adminBillingApi.listCredits({
        q: search || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const adjustMutation = useMutation({
    mutationFn: ({
      companyId,
      delta,
    }: {
      companyId: string;
      delta: number;
    }) =>
      adminBillingApi.adjustCompanyCredits(companyId, {
        credit_type: creditType,
        delta,
        reason: reason.trim(),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-billing-credits"] });
      setAdjustTarget(null);
      setReason("");
      setToast({
        type: "success",
        title: "Credits Adjusted",
        message: `Updated balances — Job Credits: ${res.job_credits_balance}, Resume Credits: ${res.resume_credits_balance}.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Adjustment Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const wallets = creditsQuery.data?.wallets ?? [];
  const ledger = creditsQuery.data?.recent_ledger ?? [];
  const totalWallets = creditsQuery.data?.total ?? 0;

  const currentBalanceForSelected = adjustTarget
    ? creditType === "JOB_CREDIT"
      ? adjustTarget.job_credits_balance
      : adjustTarget.resume_credits_balance
    : 0;
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0));
  const signedDelta = mode === "ADD" ? numericAmount : -numericAmount;
  const projectedBalance = currentBalanceForSelected + signedDelta;
  const invalidDeduction = numericAmount <= 0 || projectedBalance < 0;

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <Coins className="h-3.5 w-3.5" />
            <span>Credit Management</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Company Credit Wallets &amp; Audit Ledger
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Inspect live Job Posting and Resume Unlock credit balances across organisations and execute audited manual top-ups or deductions.
          </p>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("wallets")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                activeTab === "wallets"
                  ? "bg-[#041E42] text-white"
                  : "text-slate-600 hover:bg-[#F6F7F9]"
              }`}
            >
              <Wallet className="h-4 w-4 text-[#C69749]" />
              <span>Company Wallets ({totalWallets})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ledger")}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                activeTab === "ledger"
                  ? "bg-[#041E42] text-white"
                  : "text-slate-600 hover:bg-[#F6F7F9]"
              }`}
            >
              <History className="h-4 w-4 text-[#C69749]" />
              <span>Recent Credit Ledger ({ledger.length})</span>
            </button>
          </div>

          {activeTab === "wallets" && (
            <div className="relative w-full max-w-xs pr-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company or email..."
                className="w-full rounded-xl border border-slate-300 py-1.5 pl-9 pr-3 text-xs focus:border-[#041E42] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* TAB 1: WALLETS */}
        {activeTab === "wallets" && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            {creditsQuery.isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
              </div>
            ) : wallets.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No company wallets found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <th className="px-4 py-3">Organisation</th>
                      <th className="px-4 py-3">Job Post Credits</th>
                      <th className="px-4 py-3">Resume Unlock Credits</th>
                      <th className="px-4 py-3">Last Updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wallets.map((w) => (
                      <tr key={w.company_id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#041E42]">{w.company_name}</p>
                          <p className="text-[11px] text-slate-500">{w.company_email || "—"}</p>
                        </td>
                        <td className="px-4 py-3.5 text-sm font-bold tabular-nums text-[#041E42]">
                          {w.job_credits_balance.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-sm font-bold tabular-nums text-[#041E42]">
                          {w.resume_credits_balance.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {new Date(w.updated_at).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustTarget(w);
                              setCreditType("JOB_CREDIT");
                              setMode("ADD");
                              setAmount("10");
                              setReason("");
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                          >
                            <PlusCircle className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Adjust Credits</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalWallets > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
                <span>
                  Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, totalWallets)} of{" "}
                  {totalWallets}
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
                    disabled={offset + PAGE_SIZE >= totalWallets}
                    onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                    className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: IMMUTABLE CREDIT LEDGER */}
        {activeTab === "ledger" && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            {ledger.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No credit transactions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Organisation</th>
                      <th className="px-4 py-3">Credit Type</th>
                      <th className="px-4 py-3">Delta</th>
                      <th className="px-4 py-3">Balance After</th>
                      <th className="px-4 py-3">Reason &amp; Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {new Date(entry.created_at).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#041E42]">
                          {entry.company_name}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                            {entry.credit_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums">
                          {entry.delta > 0 ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <ArrowUpCircle className="h-3.5 w-3.5" />+{entry.delta}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700">
                              <ArrowDownCircle className="h-3.5 w-3.5" />
                              {entry.delta}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#041E42]">
                          {entry.balance_after}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <p>{entry.reason}</p>
                          {entry.reference_id && (
                            <p className="font-mono text-[10px] text-slate-400">
                              Ref: {entry.reference_id}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Adjust Credits Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#041E42]">Adjust Credits</h3>
                <p className="text-xs text-slate-500">{adjustTarget.company_name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCreditType("JOB_CREDIT")}
                  className={`cursor-pointer rounded-xl border p-2.5 text-left font-semibold ${
                    creditType === "JOB_CREDIT"
                      ? "border-[#041E42] bg-[#041E42] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <p>Job Credits</p>
                  <p className="mt-0.5 text-[11px] opacity-80">
                    Current: {adjustTarget.job_credits_balance}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCreditType("RESUME_CREDIT")}
                  className={`cursor-pointer rounded-xl border p-2.5 text-left font-semibold ${
                    creditType === "RESUME_CREDIT"
                      ? "border-[#041E42] bg-[#041E42] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <p>Resume Credits</p>
                  <p className="mt-0.5 text-[11px] opacity-80">
                    Current: {adjustTarget.resume_credits_balance}
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#041E42]">Operation</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as "ADD" | "DEDUCT")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="ADD">+ Add Credits</option>
                    <option value="DEDUCT">- Deduct Credits</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div
                className={`rounded-xl border px-3 py-2 font-medium tabular-nums ${
                  projectedBalance < 0
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-[#C69749]/40 bg-[#FBF7F0] text-[#041E42]"
                }`}
              >
                New Projected Balance: <strong>{projectedBalance}</strong>
                {projectedBalance < 0 && " (Cannot go below 0)"}
              </div>

              <div>
                <label className="font-semibold text-[#041E42]">Audit Reason *</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Goodwill top-up for enterprise onboarding"
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    invalidDeduction ||
                    reason.trim().length < 3 ||
                    adjustMutation.isPending
                  }
                  onClick={() =>
                    adjustMutation.mutate({
                      companyId: adjustTarget.company_id,
                      delta: signedDelta,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
                >
                  {adjustMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Apply Adjustment</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}