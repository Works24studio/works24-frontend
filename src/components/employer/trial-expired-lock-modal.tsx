"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, FileText, LogOut } from "lucide-react";

interface TrialExpiredLockModalProps {
  open: boolean;
  message?: string | null;
  planName?: string | null;
  expiredAt?: string | null;
  onLogout?: () => void;
}

const DEFAULT_LOCK_MESSAGE =
  "Sorry, your 7-day ₹1 trial has ended. Please complete payment or choose a plan to continue using Works24 services.";

export function TrialExpiredLockModal({
  open,
  message,
  planName,
  expiredAt,
  onLogout,
}: TrialExpiredLockModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trial-lock-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#041E42]/80 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#C69749] bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <span className="inline-flex items-center rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6F26]">
              Subscription Action Required
            </span>
            <h2
              id="trial-lock-title"
              className="mt-1.5 text-lg font-bold text-[#041E42] sm:text-xl"
            >
              Workspace Access Locked
            </h2>
          </div>
        </div>

        <p className="mt-4 rounded-xl border border-red-200/80 bg-red-50/60 p-3.5 text-xs leading-relaxed font-medium text-red-950 sm:text-sm">
          {message?.trim() || DEFAULT_LOCK_MESSAGE}
        </p>

        {(planName || expiredAt) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3.5 py-2.5 text-xs text-slate-600">
            {planName && (
              <span>
                Last Plan: <strong className="text-[#041E42]">{planName}</strong>
              </span>
            )}
            {expiredAt && (
              <span className="tabular-nums">
                Ended on:{" "}
                <strong className="text-[#041E42]">
                  {new Date(expiredAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </strong>
              </span>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/pricing"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
          >
            <span>Choose a Plan &amp; Pay Now</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </Link>

          <Link
            href="/employer/billing"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-[#041E42] transition-colors hover:bg-slate-50 sm:text-sm"
          >
            <FileText className="h-4 w-4 text-[#9A6F26]" />
            <span>Billing &amp; Invoices</span>
          </Link>
        </div>

        {onLogout && (
          <div className="mt-4 flex justify-center border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out of this account</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}