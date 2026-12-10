"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldX,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminBillingApi } from "@/lib/api/admin-billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import type {
  AdminGstVerificationItem,
  AdminPaymentItem,
} from "@/types/admin-billing";

type ActiveTab = "payments" | "gst";

const PAGE_SIZE = 50;

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminPaymentsAndGstPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("payments");

  // Payments Filters
  const [paySearchInput, setPaySearchInput] = useState("");
  const [paySearch, setPaySearch] = useState("");
  const [payStatus, setPayStatus] = useState<string>("");
  const [invoiceType, setInvoiceType] = useState<string>("");
  const [payOffset, setPayOffset] = useState(0);

  // GST Queue Filters
  const [gstSearchInput, setGstSearchInput] = useState("");
  const [gstSearch, setGstSearch] = useState("");
  const [gstStatus, setGstStatus] = useState<string>("PENDING_ADMIN_REVIEW");
  const [gstOffset, setGstOffset] = useState(0);

  // PDF Downloading tracker
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  // Refund Modal State
  const [refundTarget, setRefundTarget] = useState<AdminPaymentItem | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [revokeEntitlement, setRevokeEntitlement] = useState(true);

  // Reject GST Modal State
  const [rejectGstTarget, setRejectGstTarget] = useState<AdminGstVerificationItem | null>(null);
  const [gstRejectReason, setGstRejectReason] = useState("");
  const [autoRefundB2B, setAutoRefundB2B] = useState(true);

  // Debounced Searches
  useEffect(() => {
    const t = setTimeout(() => {
      setPaySearch(paySearchInput.trim());
      setPayOffset(0);
    }, 300);
    return () => clearTimeout(t);
  }, [paySearchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setGstSearch(gstSearchInput.trim());
      setGstOffset(0);
    }, 300);
    return () => clearTimeout(t);
  }, [gstSearchInput]);

  const summaryQuery = useQuery({
    queryKey: ["admin-billing-summary"],
    queryFn: () => adminBillingApi.getSummary(),
  });

  const paymentsQuery = useQuery({
    queryKey: ["admin-billing-payments", payStatus, invoiceType, paySearch, payOffset],
    queryFn: () =>
      adminBillingApi.listPayments({
        status: payStatus || undefined,
        invoice_type: invoiceType || undefined,
        q: paySearch || undefined,
        limit: PAGE_SIZE,
        offset: payOffset,
      }),
    enabled: activeTab === "payments",
  });

  const gstQuery = useQuery({
    queryKey: ["admin-billing-gst-verifications", gstStatus, gstSearch, gstOffset],
    queryFn: () =>
      adminBillingApi.listGstVerifications({
        status: gstStatus || undefined,
        q: gstSearch || undefined,
        limit: PAGE_SIZE,
        offset: gstOffset,
      }),
    enabled: activeTab === "gst",
  });

  const invalidateBilling = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-billing-summary"] });
    queryClient.invalidateQueries({ queryKey: ["admin-billing-payments"] });
    queryClient.invalidateQueries({ queryKey: ["admin-billing-gst-verifications"] });
    queryClient.invalidateQueries({ queryKey: ["admin-billing-subscriptions"] });
    queryClient.invalidateQueries({ queryKey: ["admin-billing-credits"] });
  };

  const resendInvoiceMutation = useMutation({
    mutationFn: (invoiceId: string) => adminBillingApi.resendInvoiceEmail(invoiceId),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Tax Invoice Resent",
        message: `${res.invoice_number} emailed to ${res.sent_to}.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Email Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const refundMutation = useMutation({
    mutationFn: ({
      paymentId,
      reason,
      revoke,
    }: {
      paymentId: string;
      reason: string;
      revoke: boolean;
    }) =>
      adminBillingApi.refundPayment(paymentId, {
        reason,
        revoke_subscription_and_credits: revoke,
      }),
    onSuccess: (res) => {
      invalidateBilling();
      setRefundTarget(null);
      setRefundReason("");
      setToast({
        type: "success",
        title: "Cashfree Refund Initiated",
        message: `${formatInr(res.refunded_amount_inr)} refunded (${res.refund_id}). Invoice marked voided.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Refund Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const reviewGstMutation = useMutation({
    mutationFn: ({
      companyId,
      decision,
      rejection_reason,
      auto_refund_paid_b2b_orders,
    }: {
      companyId: string;
      decision: "VERIFIED" | "REJECTED";
      rejection_reason?: string;
      auto_refund_paid_b2b_orders: boolean;
    }) =>
      adminBillingApi.reviewGstProfile(companyId, {
        decision,
        rejection_reason,
        auto_refund_paid_b2b_orders,
      }),
    onSuccess: (res) => {
      invalidateBilling();
      setRejectGstTarget(null);
      setGstRejectReason("");
      if (res.gst_verification_status === "VERIFIED") {
        setToast({
          type: "success",
          title: "GSTIN Approved",
          message: `GSTIN ${res.gstin} verified for B2B Section 16 ITC.`,
        });
      } else {
        setToast({
          type: "success",
          title: "GSTIN Rejected",
          message:
            res.refunded_payments.length > 0
              ? `GSTIN rejected and ${res.refunded_payments.length} B2B payment(s) automatically refunded via Cashfree.`
              : "GSTIN marked rejected and discrepancy notice emailed to the employer.",
        });
      }
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "GST Review Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const handleDownloadPdf = async (invoiceId: string, invoiceNumber: string | null) => {
    setDownloadingInvoiceId(invoiceId);
    try {
      await adminBillingApi.downloadInvoicePdf(
        invoiceId,
        `${invoiceNumber || "Works24-Invoice"}.pdf`
      );
    } catch (err) {
      setToast({
        type: "error",
        title: "Download Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const summary = summaryQuery.data;
  const payments = paymentsQuery.data?.items ?? [];
  const totalPayments = paymentsQuery.data?.total ?? 0;
  const gstItems = gstQuery.data?.items ?? [];
  const totalGst = gstQuery.data?.total ?? 0;

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <IndianRupee className="h-3.5 w-3.5" />
            <span>Revenue &amp; GST Compliance</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Payments, Tax Invoices &amp; GST Verification
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Audit Cashfree production orders, download or resend VAM B2B/B2C Tax Invoices, approve GSTIN submissions, and process idempotent refunds.
          </p>
        </section>

        {/* Executive Revenue KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Total Collected</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#041E42]">
              {formatInr(summary?.total_revenue_inr ?? 0)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {summary?.paid_orders_count ?? 0} paid orders
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">30-Day Revenue</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
              {formatInr(summary?.monthly_revenue_inr ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">GST Collected (18%)</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#041E42]">
              {formatInr(summary?.total_gst_collected_inr ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Total Refunded</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-red-700">
              {formatInr(summary?.total_refunded_inr ?? 0)}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-[#C69749]/50 bg-[#FBF7F0] p-4 shadow-2xs lg:col-span-1">
            <p className="text-xs font-medium text-[#9A6F26]">Pending GSTIN Reviews</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#041E42]">
              {summary?.pending_gst_verifications ?? 0}
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === "payments"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:bg-[#F6F7F9]"
            }`}
          >
            <FileText className="h-4 w-4 text-[#C69749]" />
            <span>Payments &amp; Tax Invoices</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("gst")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === "gst"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:bg-[#F6F7F9]"
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-[#C69749]" />
            <span>GST Verification Queue</span>
            {(summary?.pending_gst_verifications ?? 0) > 0 && (
              <span className="rounded-full bg-[#C69749] px-2 py-0.5 text-[10px] font-bold text-[#041E42]">
                {summary?.pending_gst_verifications}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: PAYMENTS & INVOICES */}
        {activeTab === "payments" && (
          <div className="space-y-4">
            {/* Filters Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={paySearchInput}
                  onChange={(e) => setPaySearchInput(e.target.value)}
                  placeholder="Search payment code, invoice no., GSTIN, order ID, company..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={payStatus}
                  onChange={(e) => {
                    setPayStatus(e.target.value);
                    setPayOffset(0);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700"
                >
                  <option value="">All Statuses</option>
                  <option value="PAID">Paid</option>
                  <option value="CREATED">Created / Pending</option>
                  <option value="FAILED">Failed</option>
                  <option value="REFUNDED">Refunded</option>
                </select>

                <select
                  value={invoiceType}
                  onChange={(e) => {
                    setInvoiceType(e.target.value);
                    setPayOffset(0);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium text-slate-700"
                >
                  <option value="">All Invoice Types</option>
                  <option value="B2B_TAX_INVOICE">B2B (ITC Eligible)</option>
                  <option value="B2C_TAX_INVOICE">B2C</option>
                </select>
              </div>
            </div>

            {/* Payments Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              {paymentsQuery.isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
                </div>
              ) : payments.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  No payment records match your current filters.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1080px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        <th className="px-4 py-3">Order &amp; Invoice</th>
                        <th className="px-4 py-3">Organisation &amp; Payer</th>
                        <th className="px-4 py-3">Plan &amp; Cycle</th>
                        <th className="px-4 py-3">Taxable + GST Breakup</th>
                        <th className="px-4 py-3">Total (INR)</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => {
                        const statusCls =
                          p.status === "PAID"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : p.status === "REFUNDED" || p.status === "REFUND_INITIATED"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : p.status === "FAILED"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-slate-200 bg-slate-100 text-slate-600";

                        return (
                          <tr key={p.payment_id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3.5">
                              <p className="font-mono font-bold text-[#041E42]">{p.payment_code}</p>
                              {p.invoice_number ? (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[11px] text-slate-700">
                                    {p.invoice_number}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      p.itc_eligible
                                        ? "bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/60"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {p.itc_eligible ? "B2B ITC" : "B2C"}
                                  </span>
                                  {p.invoice_status === "VOIDED_REFUNDED" && (
                                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                      VOIDED
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                  {p.cashfree_order_id}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-[#041E42]">{p.company_name}</p>
                              <p className="text-[11px] text-slate-500">
                                {p.initiated_by_email || p.company_email || "—"}
                              </p>
                              {p.buyer_gstin && (
                                <p className="mt-0.5 font-mono text-[10px] text-[#9A6F26]">
                                  GSTIN: {p.buyer_gstin}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-slate-800">{p.plan_name}</p>
                              <p className="text-[11px] text-slate-500">
                                {p.billing_cycle} ·{" "}
                                {new Date(p.paid_at || p.created_at).toLocaleDateString("en-IN")}
                              </p>
                            </td>

                            <td className="px-4 py-3.5 tabular-nums text-slate-700">
                              <p>Taxable: {formatInr(p.taxable_amount_inr)}</p>
                              {p.discount_amount_inr > 0 && (
                                <p className="text-[11px] text-emerald-700">
                                  Discount: -{formatInr(p.discount_amount_inr)}
                                </p>
                              )}
                              <p className="text-[11px] text-slate-500">
                                {p.igst_amount_inr > 0
                                  ? `IGST 18%: ${formatInr(p.igst_amount_inr)}`
                                  : `CGST 9%: ${formatInr(p.cgst_amount_inr)} + SGST 9%: ${formatInr(p.sgst_amount_inr)}`}
                              </p>
                            </td>

                            <td className="px-4 py-3.5 font-bold tabular-nums text-[#041E42]">
                              {formatInr(p.total_amount_inr)}
                            </td>

                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusCls}`}
                              >
                                {p.status}
                              </span>
                              {p.refund_id && (
                                <p className="mt-1 font-mono text-[10px] text-amber-800">
                                  {p.refund_id}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {p.invoice_id && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={downloadingInvoiceId === p.invoice_id}
                                      onClick={() =>
                                        handleDownloadPdf(p.invoice_id!, p.invoice_number)
                                      }
                                      title="Download Tax Invoice PDF"
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#041E42] hover:bg-slate-100 disabled:opacity-50"
                                    >
                                      {downloadingInvoiceId === p.invoice_id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Download className="h-3.5 w-3.5 text-[#C69749]" />
                                      )}
                                      <span>PDF</span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={resendInvoiceMutation.isPending}
                                      onClick={() => resendInvoiceMutation.mutate(p.invoice_id!)}
                                      title="Resend Invoice Email"
                                      className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                    >
                                      <Mail className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}

                                {p.status === "PAID" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRefundTarget(p);
                                      setRefundReason("");
                                      setRevokeEntitlement(true);
                                    }}
                                    title="Initiate Cashfree Refund"
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Refund</span>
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

              {/* Pagination */}
              {totalPayments > PAGE_SIZE && (
                <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
                  <span>
                    Showing {payOffset + 1}–{Math.min(payOffset + PAGE_SIZE, totalPayments)} of{" "}
                    {totalPayments}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={payOffset === 0}
                      onClick={() => setPayOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={payOffset + PAGE_SIZE >= totalPayments}
                      onClick={() => setPayOffset((prev) => prev + PAGE_SIZE)}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GST VERIFICATION QUEUE */}
        {activeTab === "gst" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={gstSearchInput}
                  onChange={(e) => setGstSearchInput(e.target.value)}
                  placeholder="Search 15-digit GSTIN, legal name, company, email..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  { value: "PENDING_ADMIN_REVIEW", label: "Pending Review" },
                  { value: "VERIFIED", label: "Verified" },
                  { value: "REJECTED", label: "Rejected" },
                  { value: "", label: "All GST Profiles" },
                ].map((opt) => (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => {
                      setGstStatus(opt.value);
                      setGstOffset(0);
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 font-semibold transition-colors ${
                      gstStatus === opt.value
                        ? "bg-[#041E42] text-white"
                        : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/70"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
              {gstQuery.isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
                </div>
              ) : gstItems.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No GSTIN profiles found in this queue.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {gstItems.map((item) => {
                    const badgeCls =
                      item.gst_verification_status === "VERIFIED"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : item.gst_verification_status === "REJECTED"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-amber-200 bg-amber-50 text-amber-800";

                    const fullAddress = [
                      item.address_line_1,
                      item.address_line_2,
                      item.city,
                      item.state ? `${item.state} (${item.state_code || "—"})` : null,
                      item.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <div
                        key={item.company_id}
                        className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
                      >
                        <div className="space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <Building2 className="h-4 w-4 text-[#041E42]" />
                            <span className="text-sm font-bold text-[#041E42]">
                              {item.legal_business_name || item.company_name}
                            </span>
                            <span className="rounded-md bg-[#041E42] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C69749]">
                              {item.gstin}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeCls}`}
                            >
                              {item.gst_verification_status.replaceAll("_", " ")}
                            </span>
                          </div>

                          <p className="text-slate-600">
                            <strong>Registered Address:</strong> {fullAddress || "—"}
                          </p>
                          <p className="text-slate-500">
                            Account: {item.company_name} ({item.company_email || "No email"})
                          </p>

                          {item.latest_paid_order && (
                            <p className="inline-flex items-center gap-2 rounded-lg bg-[#FBF7F0] px-2.5 py-1 text-[11px] font-medium text-[#9A6F26]">
                              <span>
                                Latest Paid B2B Order:{" "}
                                <strong className="font-mono">
                                  {item.latest_paid_order.payment_code}
                                </strong>
                              </span>
                              <span>·</span>
                              <span className="tabular-nums font-bold">
                                {formatInr(item.latest_paid_order.total_amount_inr)}
                              </span>
                              {item.latest_paid_order.invoice_number && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono">
                                    {item.latest_paid_order.invoice_number}
                                  </span>
                                </>
                              )}
                            </p>
                          )}

                          {item.rejection_reason && (
                            <p className="text-red-700">
                              <strong>Rejection Reason:</strong> {item.rejection_reason}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {item.gst_verification_status !== "VERIFIED" && (
                            <button
                              type="button"
                              disabled={reviewGstMutation.isPending}
                              onClick={() =>
                                reviewGstMutation.mutate({
                                  companyId: item.company_id,
                                  decision: "VERIFIED",
                                  auto_refund_paid_b2b_orders: false,
                                })
                              }
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve GSTIN</span>
                            </button>
                          )}

                          {item.gst_verification_status !== "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectGstTarget(item);
                                setGstRejectReason("");
                                setAutoRefundB2B(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <ShieldX className="h-3.5 w-3.5" />
                              <span>Reject &amp; Refund</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalGst > PAGE_SIZE && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600">
                  <span>
                    Showing {gstOffset + 1}–{Math.min(gstOffset + PAGE_SIZE, totalGst)} of{" "}
                    {totalGst}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={gstOffset === 0}
                      onClick={() => setGstOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={gstOffset + PAGE_SIZE >= totalGst}
                      onClick={() => setGstOffset((prev) => prev + PAGE_SIZE)}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Direct Cashfree Refund Confirmation Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-base font-bold">
                  Initiate Cashfree Refund — {refundTarget.payment_code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-red-900">
                <p>
                  <strong>Organisation:</strong> {refundTarget.company_name}
                </p>
                <p className="mt-0.5 tabular-nums">
                  <strong>Refund Amount:</strong> {formatInr(refundTarget.total_amount_inr)}
                </p>
                {refundTarget.invoice_number && (
                  <p className="mt-0.5">
                    <strong>Invoice:</strong> {refundTarget.invoice_number} (will be marked{" "}
                    <code>VOIDED_REFUNDED</code>)
                  </p>
                )}
              </div>

              <div>
                <label className="font-semibold text-[#041E42]">
                  Mandatory Refund Audit Reason *
                </label>
                <textarea
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Enter reason (minimum 5 characters)..."
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={revokeEntitlement}
                  onChange={(e) => setRevokeEntitlement(e.target.checked)}
                  className="h-4 w-4 accent-[#041E42]"
                />
                <span>Revoke linked subscription &amp; reverse allocated job/resume credits</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={refundReason.trim().length < 5 || refundMutation.isPending}
                  onClick={() =>
                    refundMutation.mutate({
                      paymentId: refundTarget.payment_id,
                      reason: refundReason.trim(),
                      revoke: revokeEntitlement,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {refundMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Confirm Refund ({formatInr(refundTarget.total_amount_inr)})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject GSTIN & Auto-Refund Modal */}
      {rejectGstTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-red-700">
                <ShieldX className="h-5 w-5" />
                <h3 className="text-base font-bold">
                  Reject GSTIN — {rejectGstTarget.gstin}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRejectGstTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <p className="text-slate-600">
                Organisation: <strong>{rejectGstTarget.company_name}</strong> (
                {rejectGstTarget.legal_business_name})
              </p>

              <div>
                <label className="font-semibold text-[#041E42]">
                  Discrepancy / Rejection Reason (Emailed to Employer) *
                </label>
                <textarea
                  rows={3}
                  value={gstRejectReason}
                  onChange={(e) => setGstRejectReason(e.target.value)}
                  placeholder="e.g. Legal business name and registered state do not match GST portal records."
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={autoRefundB2B}
                  onChange={(e) => setAutoRefundB2B(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#041E42]"
                />
                <span>
                  Automatically initiate Cashfree refund for paid B2B orders, void B2B Tax Invoices,
                  and revoke plan access until valid GST details are resubmitted.
                </span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRejectGstTarget(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={gstRejectReason.trim().length < 5 || reviewGstMutation.isPending}
                  onClick={() =>
                    reviewGstMutation.mutate({
                      companyId: rejectGstTarget.company_id,
                      decision: "REJECTED",
                      rejection_reason: gstRejectReason.trim(),
                      auto_refund_paid_b2b_orders: autoRefundB2B,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {reviewGstMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{autoRefundB2B ? "Reject & Auto-Refund" : "Reject GSTIN Only"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}