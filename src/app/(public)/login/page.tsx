"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setPlatformSession = useAuthStore((s) => s.setPlatformSession);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const isEmployerIntent = searchParams.get("role") === "employer";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await platformAuthApi.login(values);
      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
      });

      const redirectParam = searchParams.get("redirect");
      if (
        redirectParam &&
        redirectParam.startsWith("/") &&
        !redirectParam.startsWith("//")
      ) {
        router.push(redirectParam);
        return;
      }

      if (
        response.user.companies.length > 0 &&
        !response.user.global_roles.includes("CANDIDATE")
      ) {
        router.push("/employer/jobs");
      } else {
        router.push("/candidate/home");
      }
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="bg-w24-grid flex min-h-screen flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link href="/" className="flex justify-center">
          <Image
            src="/images/logo.png"
            alt="Works24"
            width={156}
            height={48}
            className="h-11 w-auto object-contain"
            priority
          />
        </Link>
        <h1 className="mt-6 text-center text-2xl font-extrabold tracking-tight text-[#041E42]">
          {isEmployerIntent ? "Employer & Agency Sign In" : "Sign in to Works24"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          {isEmployerIntent
            ? "Access your hiring workspace, client mandates & applicant pipeline"
            : "Access your career dashboard, CV sync & job applications"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl border border-slate-200/95 bg-white px-6 py-8 shadow-lg shadow-slate-900/5 sm:px-8">
          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                {isEmployerIntent ? "Work Email" : "Email Address"}
              </label>
              <input
                type="email"
                autoComplete="email"
                placeholder={isEmployerIntent ? "hr@company.com" : "you@example.com"}
                {...register("email")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] placeholder:text-slate-400 focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#C69749] hover:text-[#B28336]"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-[#041E42] placeholder:text-slate-400 focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-center text-xs font-medium text-slate-500">
              New to Works24? Register as:
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link
                href="/register/candidate"
                className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#041E42] transition hover:border-[#041E42]"
              >
                Job Seeker
              </Link>
              <Link
                href="/register/employer"
                className="flex items-center justify-center rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-2 text-xs font-semibold text-[#041E42] transition hover:border-[#C69749]"
              >
                Employer / Agency
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
          <span>Verified Indian recruitment &amp; career network</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F9]" />}>
      <LoginFormContent />
    </Suspense>
  );
}