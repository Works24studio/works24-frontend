"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { adminAuthApi } from "@/lib/api/admin-auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";

type AuthViewMode = "LOGIN" | "FORGOT_EMAIL" | "FORGOT_OTP" | "RESET_PASSWORD";

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
  dismissible?: boolean;
}

export function AdminAuthModal({
  isOpen,
  onClose,
  onSuccess,
  dismissible = true,
}: AdminAuthModalProps) {
  const setAdminSession = useAuthStore((s) => s.setAdminSession);

  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<AuthViewMode>("LOGIN");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  // Login & Recovery states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setMounted(false);
      return;
    }
    setErrorMsg(null);
    const raf = requestAnimationFrame(() => setMounted(true));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissible && onClose) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, dismissible]);

  const handleClose = () => {
    if (!dismissible || !onClose) return;
    setMounted(false);
    setTimeout(onClose, 220);
  };

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await adminAuthApi.login({
        email: email.trim().toLowerCase(),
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
      setToast({
        type: "success",
        title: "CRM Session Active",
        message: `Signed in as ${res.admin.email}`,
      });
      onSuccess?.();
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await adminAuthApi.forgotPassword(email.trim().toLowerCase());
      setToast({
        type: "success",
        title: "Verification Code Sent",
        message: res.message,
      });
      setView("FORGOT_OTP");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await adminAuthApi.verifyResetOtp({
        email: email.trim().toLowerCase(),
        code: otpCode.trim(),
      });
      setResetToken(res.reset_token);
      setToast({
        type: "success",
        title: "Code Verified",
        message: res.message,
      });
      setView("RESET_PASSWORD");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await adminAuthApi.resetPassword({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtpCode("");
      setToast({
        type: "success",
        title: "Password Updated",
        message: res.message,
      });
      setView("LOGIN");
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Works24 CRM Staff Authentication"
      className={`fixed inset-0 z-50 flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-md transition-opacity duration-250 sm:items-center sm:p-5 ${
        mounted ? "opacity-100" : "opacity-0"
      }`}
    >
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {/* Liquid Ambient Glow Behind Glass Card */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 h-72 w-72 animate-pulse rounded-full bg-[#C69749]/20 blur-3xl" />
        <div className="absolute right-0 -bottom-24 h-80 w-80 animate-pulse rounded-full bg-sky-400/15 blur-3xl" />
      </div>

      {/* Mobile App Sheet -> Desktop Glass CRM Modal */}
      <div
        className={`relative z-10 w-full max-w-md overflow-hidden rounded-t-3xl border border-white/60 bg-white/92 shadow-2xl shadow-[#041E42]/30 backdrop-blur-xl transition-all duration-300 ease-out sm:rounded-3xl ${
          mounted
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-10 scale-95 opacity-0"
        }`}
      >
        {/* Top Liquid Gold/Navy Accent Ribbon */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#041E42] via-[#C69749] to-[#041E42]" />

        {/* Mobile App Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        <div className="p-5 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749] shadow-md shadow-[#041E42]/20">
                {view === "LOGIN" ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : (
                  <KeyRound className="h-5 w-5" />
                )}
              </div>
              <div>
                <span className="inline-block rounded-md bg-[#041E42] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#C69749] uppercase">
                  Works24 CRM
                </span>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#041E42] sm:text-xl">
                  {view === "LOGIN" && "Staff & Admin Sign In"}
                  {view === "FORGOT_EMAIL" && "Reset Staff Password"}
                  {view === "FORGOT_OTP" && "Verify 6-Digit Code"}
                  {view === "RESET_PASSWORD" && "Create New Password"}
                </h2>
              </div>
            </div>

            {dismissible && onClose && (
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close authentication modal"
                className="cursor-pointer rounded-xl bg-slate-900 p-2 text-white transition hover:bg-[#041E42]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-2xl border border-red-300 bg-red-600 px-4 py-3 text-xs font-bold text-white shadow-sm">
              {errorMsg}
            </div>
          )}

          {/* VIEW 1: LOGIN */}
          {view === "LOGIN" && (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Staff Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@works24.in"
                  className="mt-1.5 w-full rounded-xl border border-slate-300/90 bg-white/90 px-3.5 py-2.5 text-sm font-medium text-[#041E42] transition focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C69749]/40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setView("FORGOT_EMAIL");
                    }}
                    className="cursor-pointer text-xs font-extrabold text-[#C69749] transition hover:text-[#041E42]"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300/90 bg-white/90 py-2.5 pr-11 pl-3.5 text-sm font-medium text-[#041E42] transition focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C69749]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-1.5 right-2 flex cursor-pointer items-center rounded-lg bg-slate-100 px-2.5 text-slate-700 transition hover:bg-slate-200"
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
                disabled={loading}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] active:scale-[0.99] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />}
                <span>{loading ? "Authenticating..." : "Enter CRM Workspace"}</span>
              </button>
            </form>
          )}

          {/* VIEW 2: FORGOT PASSWORD — REQUEST OTP */}
          {view === "FORGOT_EMAIL" && (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-slate-600">
                Enter your registered Admin or Support Staff email to receive a 6-digit recovery OTP.
              </p>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Registered Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="support.lead@works24.in"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setView("LOGIN");
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Login</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Send Reset OTP</span>
                </button>
              </div>
            </form>
          )}

          {/* VIEW 3: VERIFY 6-DIGIT OTP */}
          {view === "FORGOT_OTP" && (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <p className="text-xs text-slate-600">
                Enter the 6-digit OTP sent to{" "}
                <strong className="text-[#041E42]">{email}</strong>.
              </p>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  6-Digit OTP Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="^\d{6}$"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-lg font-extrabold tracking-[0.35em] text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setView("FORGOT_EMAIL")}
                  className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  Change Email
                </button>
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Verify Code</span>
                </button>
              </div>
            </form>
          )}

          {/* VIEW 4: SET NEW PASSWORD */}
          {view === "RESET_PASSWORD" && (
            <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
              <div className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>OTP verified — valid for 10 minutes</span>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, upper, lower, digit & symbol"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />}
                <span>Update Password &amp; Sign In</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}