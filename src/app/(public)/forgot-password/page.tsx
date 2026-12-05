"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { AuthChrome } from "@/components/shared/auth-chrome";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";

type Step = "REQUEST_OTP" | "VERIFY_OTP" | "RESET_PASSWORD" | "DONE";

const STEP_INDEX: Record<Step, number> = {
  REQUEST_OTP: 1,
  VERIFY_OTP: 2,
  RESET_PASSWORD: 3,
  DONE: 3,
};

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
      await platformAuthApi.forgotPassword(email.trim().toLowerCase());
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
    <AuthChrome
      badge="Account Recovery"
      title="Reset Your Password"
      subtitle={
        step === "REQUEST_OTP"
          ? "Enter your registered email to receive a 6-digit verification code"
          : step === "VERIFY_OTP"
            ? `Enter the 6-digit code sent to ${email}`
            : step === "RESET_PASSWORD"
              ? "Choose a strong new password (token valid for 10 minutes)"
              : "Your password has been updated securely"
      }
    >
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1 rounded-full transition-colors duration-300 ${
              STEP_INDEX[step] >= idx ? "bg-[#041E42]" : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {step === "REQUEST_OTP" && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              Registered Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="group flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Send Reset OTP</span>
            <ArrowRight className="h-4 w-4 text-[#C69749] transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </form>
      )}

      {step === "VERIFY_OTP" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-4 py-3 text-center font-mono text-2xl font-medium tracking-[0.45em] text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading || otpCode.length !== 6}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Verify OTP</span>
          </button>
        </form>
      )}

      {step === "RESET_PASSWORD" && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, upper, lower, number & symbol"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>
      )}

      {step === "DONE" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            Active sessions across devices have been signed out for your security.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C]"
          >
            <span>Continue to Sign In</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </button>
        </div>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </div>
    </AuthChrome>
  );
}