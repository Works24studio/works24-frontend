"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Unlock,
  Wallet,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminCoinsApi } from "@/lib/api/admin-coins";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { AdminCoinWalletItem } from "@/types/admin-coins";

type ActiveTab = "orders" | "wallets" | "ledger";

const ORDER_STATUS_BADGE: Record<string, string> = {
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CREATED: "border-amber-200 bg-amber-50 text-amber-800",
  FAILED: "border-red-200 bg-red-50 text-red-700",
};

export default function AdminCoinsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>("orders");
  const [orderStatus, setOrderStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [adjustTarget, setAdjustTarget] = useState<AdminCoinWalletItem | null>(
    null
  );
  const [adjustDelta, setAdjustDelta] = useState("1");
  const [adjustReason, setAdjustReason] = useState("");
  const [toast, setToast] = useState<SideToastState | null>(null);

  const summaryQuery = useQuery({
    queryKey: ["admin-coins-summary"],
    queryFn: adminCoinsApi.getSummary,
  });

  const ordersQuery = useQuery({
    queryKey: ["admin-coins-orders", orderStatus, searchQuery],
    queryFn: () =>
      adminCoinsApi.listOrders({
        status: orderStatus,
        q: searchQuery,
        limit: 100,
      }),
    enabled: activeTab === "orders",
  });

  const walletsQuery = useQuery({
    queryKey: ["admin-coins-wallets", searchQuery],
    queryFn: () =>
      adminCoinsApi.listWallets({
        q: searchQuery,
        limit: 100,
      }),
    enabled: activeTab === "wallets" || activeTab === "ledger",
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-coins-summary"] });
    queryClient.invalidateQueries({ queryKey: ["admin-coins-orders"] });
    queryClient.invalidateQueries({ queryKey: ["admin-coins-wallets"] });
  };

  const adjustMutation = useMutation({
    mutationFn: () => {
      if (!adjustTarget) throw new Error("No wallet selected.");
      const delta = Number.parseInt(adjustDelta, 10);
      if (Number.isNaN(delta) || delta === 0) {
        throw new Error("Enter a non-zero integer coin adjustment.");
      }
      return adminCoinsApi.adjustWallet(adjustTarget.user_id, {
        coins_delta: delta,
        reason: adjustReason.trim(),
      });
    },
    onSuccess: (res) => {
      setAdjustTarget(null);
      setAdjustDelta("1");
      setAdjustReason("");
      refreshAll();
      setToast({
        type: "success",
        title: "Wallet Updated",
        message: `New balance: ${res.balance_after} coin(s). Audit log recorded.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Adjustment Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const summary = summaryQuery.data;

  return (
    <AdminShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#041E42] text-[#C69749]">
                <Coins className="h-4 w-4" />
              </span>
              <h1 className="text-lg font-semibold text-[#041E42] sm:text-xl">
                Candidate Coins Governance
              </h1>
            </div>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Track Cashfree coin pack purchases, wallet balances, unlocked
              third-party CV profiles, and audited manual adjustments.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Data</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-medium tracking-wider text-slate-500 uppercase">
              Coin Revenue (INR)
            </p>
            <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
              ₹{(summary?.total_revenue_inr ?? 0).toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {summary?.paid_orders_count ?? 0} paid orders
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-medium tracking-wider text-slate-500 uppercase">
              Coins Sold
            </p>
            <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
              {summary?.total_coins_sold ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {summary?.active_wallets ?? 0} active wallets
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-medium tracking-wider text-slate-500 uppercase">
              Coins Spent
            </p>
            <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
              {summary?.total_coins_spent ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              On CV profile unlocks
            </p>
          </div>

          <div className="rounded-2xl border border-[#C69749]/50 bg-[#FBF7F0] p-4 shadow-2xs">
            <p className="text-[11px] font-medium tracking-wider text-[#9A6F26] uppercase">
              Profiles Unlocked
            </p>
            <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
              {summary?.unlocked_other_profiles ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[#9A6F26]">
              Private third-party CVs
            </p>
          </div>
        </div>

        {/* Tab Bar + Search */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "orders", label: "Coin Orders", icon: Coins },
                { id: "wallets", label: "Wallets & Adjust", icon: Wallet },
                { id: "ledger", label: "Recent Ledger", icon: Unlock },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#041E42]"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? "text-[#C69749]" : ""}`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "orders" && (
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="CREATED">Created / Pending</option>
                <option value="FAILED">Failed</option>
              </select>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search email or order ID..."
                className="h-9 w-56 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Tab 1: Orders Table */}
        {activeTab === "orders" && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Pack</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Loading coin orders...
                    </td>
                  </tr>
                ) : (ordersQuery.data?.items?.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No coin orders found.
                    </td>
                  </tr>
                ) : (
                  ordersQuery.data?.items.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#041E42]">
                        {o.cashfree_order_id}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {o.user_email}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#041E42]">
                        {o.pack_code} ({o.coins_count})
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#041E42] tabular-nums">
                        ₹{o.amount_inr.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            ORDER_STATUS_BADGE[o.payment_status] ||
                            "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {o.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
                        {new Date(o.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Wallets Table */}
        {activeTab === "wallets" && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Candidate Email</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {walletsQuery.isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      Loading wallets...
                    </td>
                  </tr>
                ) : (walletsQuery.data?.wallets?.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      No candidate wallets found.
                    </td>
                  </tr>
                ) : (
                  walletsQuery.data?.wallets.map((w) => (
                    <tr key={w.user_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-[#041E42]">
                        {w.user_email}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#9A6F26] tabular-nums">
                        {w.balance} Coin{w.balance === 1 ? "" : "s"}
                      </td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
                        {new Date(w.updated_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustTarget(w);
                            setAdjustDelta("1");
                            setAdjustReason("");
                          }}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 text-[11px] font-semibold text-[#9A6F26] hover:bg-[#FBF7F0]"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          <span>Adjust</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Recent Coin Ledger */}
        {activeTab === "ledger" && (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 shadow-2xs">
            {(walletsQuery.data?.recent_transactions?.length ?? 0) === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No coin ledger entries yet.
              </p>
            ) : (
              walletsQuery.data?.recent_transactions.map((tx) => {
                const isCredit = tx.coins_delta > 0;
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isCredit
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#041E42]">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {tx.user_email} · {tx.tx_type}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p
                        className={`font-semibold ${
                          isCredit ? "text-emerald-700" : "text-[#041E42]"
                        }`}
                      >
                        {isCredit ? "+" : ""}
                        {tx.coins_delta}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Bal: {tx.balance_after}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Audited Manual Adjust Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#041E42]">
                  Adjust Candidate Coins
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {adjustTarget.user_email} · Current Balance:{" "}
                  <strong className="tabular-nums">
                    {adjustTarget.balance}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#041E42]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-[#041E42]">
                  Coins Delta (use negative to deduct)
                </label>
                <input
                  type="number"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#041E42]">
                  Reason (required for audit log, min 5 chars)
                </label>
                <textarea
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  rows={3}
                  placeholder="e.g., Goodwill credit for payment support ticket #..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  adjustReason.trim().length < 5 || adjustMutation.isPending
                }
                onClick={() => adjustMutation.mutate()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
              >
                {adjustMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C69749]" />
                )}
                <span>Apply Adjustment</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SideToast toast={toast} onClose={() => setToast(null)} />
    </AdminShell>
  );
}