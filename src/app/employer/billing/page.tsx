"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { platformBillingApi } from "@/lib/api/billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { VerifyOrderResponse } from "@/types/billing";

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function EmployerBillingContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const companyId =
    activeCompanyId ??
    getActiveCompany()?.company_id ??
    platformUser?.active_company_id ??
    platformUser?.companies?.[0]?.company_id ??
    null;

  const callbackOrderId = (
    searchParams.get("order_id") ||
    searchParams.get("orderId") ||
    ""
  ).trim();

  const [toast, setToast] = useState<SideToastState | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [callbackBanner, setCallbackBanner] = useState<{
    tone: "success" | "pending" | "error";
    title: string;
    detail: string;
    invoiceId?: string | null;
    invoiceNumber?: string | null;
  } | null>(null);

  const statusQuery = useQuery({
    queryKey: ["platform-billing-status", companyId],
    queryFn: () => platformBillingApi.getStatus(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
    retry: false,
  });

  const historyQuery = useQuery({
    queryKey: ["platform-billing-history", companyId],
    queryFn: () => platformBillingApi.getHistory(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
    retry: false,
  });

  const verifyOrderMutation = useMutation({
    mutationFn: async (targetOrderId: string) => {
      let latest: VerifyOrderResponse | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        latest = await platformBillingApi.verifyOrder(targetOrderId, companyId);
        if (latest.status === "PAID") break;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      }
      return latest;
    },
    onSuccess: (res, targetOrderId) => {
      queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-history"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });

      if (!res) return;
      if (res.status === "PAID") {
        setCallbackBanner({
          tone: "success",
          title: "Payment Verified & Subscription Active",
          detail: `Payment ${res.payment_code}${
            res.invoice_number ? ` · Tax Invoice ${res.invoice_number}` : ""
          } is now settled and reflected below.`,
          invoiceId: res.invoice_id,
          invoiceNumber: res.invoice_number,
        });
      } else {
        setCallbackBanner({
          tone: "pending",
          title: `Order ${targetOrderId}: ${res.status || "PENDING"}`,
          detail:
            res.gateway_order_status
              ? `Gateway status: ${res.gateway_order_status}. Refresh if Cashfree is still settling.`
              : "If your payment was just completed, refresh status in a few seconds.",
        });
      }
    },
    onError: (err, targetOrderId) => {
      setCallbackBanner({
        tone: "error",
        title: `Could Not Verify Order ${targetOrderId}`,
        detail: extractApiErrorMessage(err),
      });
    },
  });

  useEffect(() => {
    if (!companyId || !callbackOrderId) return;
    verifyOrderMutation.mutate(callbackOrderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, callbackOrderId]);

  const handleDownloadPdf = async (
    invoiceId: string,
    invoiceNumber: string | null
  ) => {
    if (!invoiceId || downloadingId) return;
    setDownloadingId(invoiceId);
    try {
      await platformBillingApi.downloadInvoicePdf(
        invoiceId,
        `${invoiceNumber || "Works24-Tax-Invoice"}.pdf`,
        companyId
      );
    } catch (err) {
      setToast({
        type: "error",
        title: "Download Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRefreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
    queryClient.invalidateQueries({ queryKey: ["platform-billing-history"] });
    if (callbackOrderId) {
      verifyOrderMutation.mutate(callbackOrderId);
    }
  };

  const status = statusQuery.data;
  const items = historyQuery.data?.items ?? [];
  const gst = status?.gst_profile;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1360px] space-y-6">
        {/* Callback Verification Banner when arriving with ?order_id=... */}
        {callbackOrderId && (
          <section
            className={`rounded-2xl border p-4 shadow-2xs sm:px-5 ${
              callbackBanner?.tone === "success"
                ? "border-emerald-300 bg-emerald-50/80 text-emerald-950"
                : callbackBanner?.tone === "error"
                  ? "border-red-300 bg-red-50/80 text-red-950"
                  : "border-[#C69749] bg-[#FBF7F0] text-[#041E42]"
            }`}
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                {verifyOrderMutation.isPending ? (
                  <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#041E42]" />
                ) : callbackBanner?.tone === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6F26]" />
                )}
                <div>
                  <p className="text-xs font-bold sm:text-sm">
                    {verifyOrderMutation.isPending
                      ? `Verifying Cashfree Order ${callbackOrderId}...`
                      : callbackBanner?.title || `Order ${callbackOrderId}`}
                  </p>
                  <p className="mt-0.5 text-xs opacity-90">
                    {verifyOrderMutation.isPending
                      ? "Syncing payment settlement, plan credits, and Tax Invoice..."
                      : callbackBanner?.detail}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {callbackBanner?.invoiceId && (
                  <button
                    type="button"
                    disabled={downloadingId === callbackBanner.invoiceId}
                    onClick={() =>
                      handleDownloadPdf(
                        callbackBanner.invoiceId!,
                        callbackBanner.invoiceNumber ?? null
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
                  >
                    {downloadingId === callbackBanner.invoiceId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#C69749]" />
                    )}
                    <span>Download Invoice PDF</span>
                  </button>
                )}
                <Link
                  href={`/employer/billing/callback?order_id=${encodeURIComponent(callbackOrderId)}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#041E42] hover:bg-slate-50"
                >
                  <span>Receipt View</span>
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <CreditCard className="h-3.5 w-3.5" />
              <span>Billing, Credits &amp; GST Invoices</span>
            </span>
            <h1 className="mt-2 text-xl font-bold text-[#041E42] sm:text-2xl">
              Subscription &amp; Billing History
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Track your active plan or ₹1 trial window, job &amp; resume credit
              balances, GSTIN status, and download official Tax Invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={
                statusQuery.isFetching ||
                historyQuery.isFetching ||
                verifyOrderMutation.isPending
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#041E42] hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#9A6F26] ${
                  statusQuery.isFetching || historyQuery.isFetching
                    ? "animate-spin"
                    : ""
                }`}
              />
              <span>Refresh</span>
            </button>

            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
            >
              <span>Upgrade / Change Plan</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          </div>
        </section>

        {/* Active Plan, Credits & GST Status Strip */}
        {statusQuery.isLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Current Plan
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    status?.entitlement_state === "ACTIVE" ||
                    status?.entitlement_state === "TRIAL_ACTIVE"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-red-50 text-red-700 ring-1 ring-red-200"
                  }`}
                >
                  {(status?.entitlement_state || "NO_PLAN").replaceAll("_", " ")}
                </span>
              </div>
              <p className="mt-2 text-lg font-bold text-[#041E42]">
                {status?.plan_name || "No Active Plan"}
              </p>
              {(status?.trial_ends_at || status?.current_period_end) && (
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Valid until{" "}
                  {new Date(
                    status.trial_ends_at || status.current_period_end!
                  ).toLocaleDateString("en-IN")}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#C69749]/50 bg-[#FBF7F0] p-5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9A6F26]">
                <Coins className="h-4 w-4" />
                <span>Available Credits</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-slate-600">Job Posts</p>
                  <p className="text-xl font-bold text-[#041E42]">
                    {status?.job_credits_balance ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-600">Resume Unlocks</p>
                  <p className="text-xl font-bold text-[#041E42]">
                    {status?.resume_credits_balance ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Building2 className="h-4 w-4 text-[#C69749]" />
                  <span>GST Profile</span>
                </span>
                {gst?.has_gst ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      gst.gst_verification_status === "VERIFIED"
                        ? "bg-emerald-50 text-emerald-700"
                        : gst.gst_verification_status === "REJECTED"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {gst.gst_verification_status === "VERIFIED" ? (
                      <ShieldCheck className="h-3 w-3" />
                    ) : gst.gst_verification_status === "REJECTED" ? (
                      <ShieldAlert className="h-3 w-3" />
                    ) : null}
                    <span>{gst.gst_verification_status.replaceAll("_", " ")}</span>
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    B2C / Unregistered
                  </span>
                )}
              </div>

              {gst?.has_gst ? (
                <>
                  <p className="mt-2 font-mono text-sm font-bold text-[#041E42]">
                    {gst.gstin}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {gst.legal_business_name}
                  </p>
                  {gst.rejection_reason && (
                    <p className="mt-1 text-[11px] font-medium text-red-700">
                      {gst.rejection_reason}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-xs text-slate-600">
                  Add a 15-character GSTIN during checkout to receive B2B Input
                  Tax Credit invoices.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Payment & Invoice Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#041E42]" />
              <h2 className="text-sm font-bold text-[#041E42] sm:text-base">
                Transactions &amp; Tax Invoices ({items.length})
              </h2>
            </div>
          </div>

          {historyQuery.isLoading ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-500">
                No payment transactions or invoices yet.
              </p>
              <Link
                href="/pricing"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
              >
                <span>Explore Plans</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
                    <th className="px-4 py-3">Payment / Invoice</th>
                    <th className="px-4 py-3">Plan &amp; Date</th>
                    <th className="px-4 py-3">Taxable + GST</th>
                    <th className="px-4 py-3">Total Paid</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Invoice PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row) => (
                    <tr key={row.payment_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-bold text-[#041E42]">
                          {row.payment_code}
                        </p>
                        {row.invoice_number ? (
                          <div className="mt-1 flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-slate-700">
                              {row.invoice_number}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                row.itc_eligible
                                  ? "bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/60"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {row.itc_eligible ? "B2B ITC" : "B2C"}
                            </span>
                          </div>
                        ) : (
                          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                            {row.cashfree_order_id}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800">
                          {row.plan_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.billing_cycle} ·{" "}
                          {new Date(
                            row.paid_at || row.created_at
                          ).toLocaleDateString("en-IN")}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-slate-700 tabular-nums">
                        <p>Taxable: {formatInr(row.taxable_amount_inr)}</p>
                        <p className="text-[11px] text-slate-500">
                          {row.igst_amount_inr > 0
                            ? `IGST 18%: ${formatInr(row.igst_amount_inr)}`
                            : `CGST 9%: ${formatInr(row.cgst_amount_inr)} + SGST 9%: ${formatInr(row.sgst_amount_inr)}`}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 font-bold text-[#041E42] tabular-nums">
                        {formatInr(row.total_amount_inr)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            row.status === "PAID"
                              ? "bg-emerald-50 text-emerald-700"
                              : row.status === "REFUNDED"
                                ? "bg-amber-50 text-amber-800"
                                : row.status === "FAILED"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {row.status}
                        </span>
                        {row.refund_reason && (
                          <p className="mt-1 text-[10px] text-amber-800">
                            {row.refund_reason}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        {row.invoice_id ? (
                          <button
                            type="button"
                            disabled={downloadingId === row.invoice_id}
                            onClick={() =>
                              handleDownloadPdf(
                                row.invoice_id!,
                                row.invoice_number
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#041E42] hover:bg-slate-100 disabled:opacity-50"
                          >
                            {downloadingId === row.invoice_id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5 text-[#C69749]" />
                            )}
                            <span>PDF</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </EmployerShell>
  );
}

export default function EmployerBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F7F9]">
          <Loader2 className="h-7 w-7 animate-spin text-[#041E42]" />
        </div>
      }
    >
      <EmployerBillingContent />
    </Suspense>
  );
}