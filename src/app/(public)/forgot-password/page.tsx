"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";

type Step = "REQUEST_OTP" | "VERIFY_OTP" | "RESET_PASSWORD" | "DONE";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("REQUEST_OTP");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await platformAuthApi.forgotPassword({
        email: email.trim().toLowerCase(),
      });
      setStep("VERIFY_OTP");
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await platformAuthApi.verifyForgotPasswordOtp({
        email: email.trim().toLowerCase(),
        code: otpCode,
      });
      setResetToken(res.reset_token);
      setStep("RESET_PASSWORD");
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await platformAuthApi.resetPassword({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setStep("DONE");
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-w24-grid flex min-h-screen flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-[#041E42]">
          Reset Your Password
        </h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          {step === "REQUEST_OTP" && "Enter your registered email to receive a 6-digit OTP"}
          {step === "VERIFY_OTP" && `Enter the 6-digit code sent to ${email}`}
          {step === "RESET_PASSWORD" && "Create a strong new password (valid for 10 mins)"}
          {step === "DONE" && "Your password has been updated securely"}
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl border border-slate-200/95 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {step === "REQUEST_OTP" && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Registered Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Send Reset OTP</span>
              </button>
            </form>
          )}

          {step === "VERIFY_OTP" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  6-Digit Verification OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center font-mono text-xl tracking-[0.4em] text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Verify OTP</span>
              </button>
            </form>
          )}

          {step === "RESET_PASSWORD" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="8+ chars, upper, lower, number & symbol"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          )}

          {step === "DONE" && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm text-slate-600">
                All active sessions across all devices have been signed out automatically.
              </p>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="w-full rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2E5C]"
              >
                Continue to Sign In
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#041E42]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}