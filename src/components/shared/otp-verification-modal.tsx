"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail, RefreshCw, X } from "lucide-react";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { OtpPurpose } from "@/types/auth";

interface OtpVerificationModalProps {
  isOpen: boolean;
  email: string;
  purpose: OtpPurpose;
  recipientName?: string;
  autoSendOnOpen?: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export function OtpVerificationModal({
  isOpen,
  email,
  purpose,
  recipientName,
  autoSendOnOpen = false,
  onClose,
  onVerified,
}: OtpVerificationModalProps) {
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCode("");
    setError(null);
    if (autoSendOnOpen && email) {
      handleSendOtp();
    } else {
      setCooldown(60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isOpen) return null;

  const handleSendOtp = async () => {
    setSending(true);
    setError(null);
    try {
      await platformAuthApi.sendOtp({
        email,
        purpose,
        recipient_name: recipientName || "there",
      });
      setCooldown(60);
      setInfoMessage(`6-digit verification code sent to ${email}`);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setVerifying(true);
    setError(null);
    try {
      const res = await platformAuthApi.verifyOtp({ email, code, purpose });
      if (res.verified) {
        onVerified();
      }
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF7F0] text-[#C69749]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#041E42]">
                Verify Your Email Address
              </h3>
              <p className="text-xs text-slate-500">{email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleVerify} className="mt-5 space-y-4">
          {infoMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Enter 6-Digit OTP
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center font-mono text-xl tracking-[0.4em] text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={verifying || code.length !== 6}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Verify Code</span>
          </button>

          <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
            <span>Expires in 10 minutes</span>
            <button
              type="button"
              disabled={cooldown > 0 || sending}
              onClick={handleSendOtp}
              className="inline-flex items-center gap-1 font-semibold text-[#041E42] hover:text-[#C69749] disabled:cursor-not-allowed disabled:text-slate-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${sending ? "animate-spin" : ""}`} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}