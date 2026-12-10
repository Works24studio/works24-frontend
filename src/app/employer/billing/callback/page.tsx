"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { MasterFooter } from "@/components/shared/master-footer";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { platformBillingApi } from "@/lib/api/billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { VerifyOrderResponse } from "@/types/billing";

function BillingCallbackContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const companyId =
    activeCompanyId ??
    getActiveCompany()?.company_id ??
    platformUser?.active_company_id ??
    platformUser?.companies?.[0]?.company_id ??
    null;

  const orderId =
    searchParams.get("order_id") || searchParams.get("orderId") || "";

  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState<VerifyOrderResponse | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    let active = true;

    async function runVerify() {
      if (!orderId) {
        setErrorText("Missing Cashfree order_id in callback URL.");
        setVerifying(false);
        return;
      }

      setVerifying(true);
      setErrorText(null);

      try {
        let latest: VerifyOrderResponse | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          latest = await platformBillingApi.verifyOrder(orderId, companyId);
          if (latest.status === "PAID") break;
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 1200));
          }
        }

        if (!active) return;
        setResult(latest);
        queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
        queryClient.invalidateQueries({ queryKey: ["platform-billing-history"] });
        queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
      } catch (err) {
        if (!active) return;
        setErrorText(extractApiErrorMessage(err));
      } finally {
        if (active) setVerifying(false);
      }
    }

    runVerify();
    return () => {
      active = false;
    };
  }, [orderId, companyId, queryClient]);

  const handleDownloadInvoice = async () => {
    if (!result?.invoice_id || downloading) return;
    setDownloading(true);
    try {
      await platformBillingApi.downloadInvoicePdf(
        result.invoice_id,
        `${result.invoice_number || "Works24-Tax-Invoice"}.pdf`,
        companyId
      );
    } catch (err) {
      setToast({
        type: "error",
        title: "Download Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setDownloading(false);
    }
  };

  const isPaid = result?.status === "PAID";

  return (
    <div className="bg-w24-grid flex min-h-dvh flex-col text-[#041E42]">
      <Navbar />
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-14">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          {verifying ? (
            <div className="py-6">
              <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#041E42]" />
              <h1 className="mt-4 text-lg font-bold text-[#041E42]">
                Verifying Payment with Cashfree...
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Confirming order status, activating plan credits, and preparing your Tax Invoice.
              </p>
            </div>
          ) : errorText ? (
            <div>
              <XCircle className="mx-auto h-10 w-10 text-red-600" />
              <h1 className="mt-3 text-xl font-bold text-[#041E42]">
                Verification Issue
              </h1>
              <p className="mt-2 text-xs text-red-700 sm:text-sm">{errorText}</p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/employer/billing"
                  className="rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  Check Billing History
                </Link>
              </div>
            </div>
          ) : isPaid ? (
            <div>
              <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
              <span className="mt-3 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-bold text-emerald-700">
                PAYMENT CONFIRMED · PAID
              </span>
              <h1 className="mt-2 text-2xl font-bold text-[#041E42]">
                Subscription &amp; Credits Active
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                Payment ID: <strong className="font-mono">{result?.payment_code}</strong>
                {result?.invoice_number && (
                  <>
                    {" · "}Invoice:{" "}
                    <strong className="font-mono">{result.invoice_number}</strong>
                  </>
                )}
              </p>

              <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                {result?.invoice_id && (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadInvoice}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2.5 text-xs font-semibold text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42] disabled:opacity-50"
                  >
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>Download Tax Invoice PDF</span>
                  </button>
                )}

                <Link
                  href="/employer/home"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  <span>Go to Employer Dashboard</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <Clock className="mx-auto h-10 w-10 text-amber-600" />
              <h1 className="mt-3 text-xl font-bold text-[#041E42]">
                Payment Status: {result?.status || "PENDING"}
              </h1>
              <p className="mt-2 text-xs text-slate-600 sm:text-sm">
                Order <span className="font-mono font-semibold">{orderId}</span> has not settled as paid yet. If money was debited, your plan will activate automatically once Cashfree confirms settlement.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <Link
                  href="/employer/billing"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  <FileText className="h-4 w-4 text-[#C69749]" />
                  <span>View Billing History</span>
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Back to Plans</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <MasterFooter />
    </div>
  );
}

export default function EmployerBillingCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F7F9]">
          <Loader2 className="h-7 w-7 animate-spin text-[#041E42]" />
        </div>
      }
    >
      <BillingCallbackContent />
    </Suspense>
  );
}