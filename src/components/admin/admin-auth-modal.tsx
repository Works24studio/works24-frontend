"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { adminAuthApi } from "@/lib/api/admin-auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

type AuthStep =
  | "login"
  | "forgot_email"
  | "forgot_otp"
  | "reset_password"
  | "reset_done";

interface AdminAuthModalProps {
  isOpen?: boolean;
  variant?: "modal" | "inline";
  dismissible?: boolean;
  onClose?: () => void;
  onSuccess?: (nextRoute?: string) => void;
}

export function AdminAuthModal({
  isOpen = true,
  variant = "modal",
  dismissible = true,
  onClose,
  onSuccess,
}: AdminAuthModalProps) {
  const router = useRouter();
  const { setAdminSession } = useAuthStore();

  const [step, setStep] = useState<AuthStep>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isInline = variant === "inline";

  useEffect(() => {
    if (!isOpen) return;
    setStep("login");
    setPassword("");
    setShowPassword(false);
    setOtpCode("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setSubmitting(false);
    setErrorMsg(null);
    setInfoMsg(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isInline || !dismissible || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isInline, dismissible, onClose, submitting]);

  if (!isOpen) return null;

  const goToStep = (nextStep: AuthStep) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setStep(nextStep);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg("Please enter your work email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.login({
        email: cleanEmail,
        password,
      });

      setAdminSession({
        accessToken: res.access_token,
        refreshToken: res.refresh_token,
        admin: {
          id: res.admin.id,
          email: res.admin.email,
          account_status:
            res.admin.account_status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
          roles: res.admin.roles,
          permissions: res.admin.permissions,
          created_at: res.admin.created_at,
        },
      });

      const targetRoute =
        res.next_route || res.admin.next_route || "/admin/dashboard";
      setPassword("");
      onSuccess?.(targetRoute);
      if (!onSuccess) {
        router.replace(targetRoute);
      }
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg("Please enter your work email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.forgotPassword({ email: cleanEmail });
      setInfoMsg(
        res.message ||
          "If this email belongs to an active team account, we've sent a 6-digit code."
      );
      setStep("forgot_otp");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanCode = otpCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg("Enter the 6-digit code from your email.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.verifyForgotPasswordOtp({
        email: email.trim().toLowerCase(),
        code: cleanCode,
      });
      setResetToken(res.reset_token);
      setInfoMsg(
        res.message || "Code verified. You can set a new password now."
      );
      setStep("reset_password");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (newPassword.length < 8) {
      setErrorMsg("Use at least 8 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Both passwords need to match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAuthApi.resetPassword({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setOtpCode("");
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setInfoMsg(
        res.message ||
          "Your password is updated. Sign in with your new password."
      );
      setStep("reset_done");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const titleByStep: Record<AuthStep, string> = {
    login: "Sign in to CRM",
    forgot_email: "Forgot your password?",
    forgot_otp: "Check your inbox",
    reset_password: "Create a new password",
    reset_done: "Password updated",
  };

  const subtitleByStep: Record<AuthStep, string> = {
    login: "Use your authorized team account to access the workspace.",
    forgot_email: "Enter your work email and we'll send a 6-digit code.",
    forgot_otp: `Enter the 6-digit code sent to ${email.trim() || "your email"}.`,
    reset_password: "Pick a strong new password for your team account.",
    reset_done: "Your password is ready. Sign in below to continue.",
  };

  const cardBody = (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`w-full max-w-md border border-slate-200/90 bg-white text-[#041E42] shadow-xl transition-all duration-200 ${
        isInline
          ? "rounded-3xl p-5 sm:p-7"
          : "rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      }`}
    >
      {/* Top Brand & Close Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={104}
              height={30}
              className="h-6 w-auto object-contain"
            />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-medium text-[#9A6F26]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#B28336]" />
            <span>Team CRM</span>
          </span>
        </div>

        {!isInline && dismissible && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-xl border border-slate-200 bg-[#F6F7F9] p-2 text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Heading & Description */}
      <div className="mt-4">
        <h2
          id="admin-auth-title"
          className="text-xl font-semibold text-[#041E42] sm:text-2xl"
        >
          {titleByStep[step]}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          {subtitleByStep[step]}
        </p>
      </div>

      {/* Error / Info Messages */}
      {errorMsg && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && !errorMsg && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C69749]/60 bg-[#FBF7F0] px-3.5 py-2.5 text-xs font-medium text-[#041E42] sm:text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336]" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Step 1: Sign In */}
      {step === "login" && (
        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-auth-email"
              className="block text-xs font-medium text-slate-700 sm:text-sm"
            >
              Work email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@works24.in"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-3.5 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-auth-password"
                className="block text-xs font-medium text-slate-700 sm:text-sm"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => goToStep("forgot_email")}
                className="cursor-pointer text-xs font-medium text-[#9A6F26] hover:text-[#041E42] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-10 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-2.5 right-2.5 cursor-pointer rounded-lg p-1 text-slate-500 hover:text-[#041E42]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
            )}
            <span>{submitting ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>
      )}

      {/* Step 2: Request Reset Code */}
      {step === "forgot_email" && (
        <form onSubmit={handleSendCode} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-reset-email"
              className="block text-xs font-medium text-slate-700 sm:text-sm"
            >
              Work email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@works24.in"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-3.5 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
            )}
            <span>{submitting ? "Sending..." : "Send code"}</span>
          </button>

          <button
            type="button"
            onClick={() => goToStep("login")}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to sign in</span>
          </button>
        </form>
      )}

      {/* Step 3: Verify 6-Digit Code */}
      {step === "forgot_otp" && (
        <form onSubmit={handleVerifyCode} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-reset-otp"
              className="block text-xs font-medium text-slate-700 sm:text-sm"
            >
              6-digit code
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                pattern="\d{6}"
                required
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="123456"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-3.5 pl-10 text-base font-semibold tracking-[0.3em] text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || otpCode.length !== 6}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
            )}
            <span>{submitting ? "Checking..." : "Verify code"}</span>
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => goToStep("forgot_email")}
              className="cursor-pointer font-medium text-slate-600 hover:text-[#041E42]"
            >
              Use another email
            </button>
            <button
              type="button"
              onClick={() => goToStep("login")}
              className="cursor-pointer font-medium text-[#9A6F26] hover:text-[#041E42]"
            >
              Back to sign in
            </button>
          </div>
        </form>
      )}

      {/* Step 4: Set New Password */}
      {step === "reset_password" && (
        <form onSubmit={handleSaveNewPassword} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-new-password"
              className="block text-xs font-medium text-slate-700 sm:text-sm"
            >
              New password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-new-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-10 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? "Hide password" : "Show password"}
                className="absolute top-2.5 right-2.5 cursor-pointer rounded-lg p-1 text-slate-500 hover:text-[#041E42]"
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-confirm-password"
              className="block text-xs font-medium text-slate-700 sm:text-sm"
            >
              Confirm new password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="admin-confirm-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Type it again"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/70 py-2.5 pr-3.5 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
            )}
            <span>{submitting ? "Saving..." : "Save password"}</span>
          </button>
        </form>
      )}

      {/* Step 5: Done */}
      {step === "reset_done" && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => goToStep("login")}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C]"
          >
            <span>Back to sign in</span>
          </button>
        </div>
      )}
    </div>
  );

  if (isInline) {
    return cardBody;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      onClick={() => {
        if (dismissible && onClose && !submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#041E42]/55 p-0 transition-opacity duration-200 sm:items-center sm:p-5"
    >
      {cardBody}
    </div>
  );
}