"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { CompanyWorkspaceItem } from "@/types/auth";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginSkeleton() {
  return (
    <div className="grid min-h-dvh w-full grid-cols-1 bg-[#F6F7F9] lg:grid-cols-12">
      <div className="hidden bg-[#041E42] p-10 lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <div className="h-9 w-24 animate-pulse rounded-xl bg-white/15" />
        <div className="mx-auto w-full max-w-lg space-y-4">
          <div className="mx-auto h-8 w-72 animate-pulse rounded-lg bg-white/15" />
          <div className="mx-auto h-4 w-80 animate-pulse rounded bg-white/10" />
          <div className="mt-6 h-64 w-full animate-pulse rounded-2xl bg-white/10" />
        </div>
        <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
      </div>

      <div className="flex min-h-dvh flex-col justify-between p-6 lg:col-span-6 lg:p-12">
        <div className="ml-auto h-11 w-32 animate-pulse rounded-2xl bg-white" />
        <div className="mx-auto w-full max-w-[420px] space-y-4">
          <div className="mx-auto h-7 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-72 w-full animate-pulse rounded-2xl bg-white" />
        </div>
        <div className="mx-auto h-3.5 w-44 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setPlatformSession, setActiveCompanyId } = useAuthStore();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [workspaceChoices, setWorkspaceChoices] = useState<
    CompanyWorkspaceItem[] | null
  >(null);
  const [pendingNextRoute, setPendingNextRoute] = useState<string>("/");

  const isEmployerIntent = searchParams.get("role") === "employer";

  const rawRedirect = searchParams.get("redirect");
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const resolveDestination = (): string => safeRedirect ?? "/";

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await platformAuthApi.login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
      });

      const activeId =
        response.active_company_id ?? response.user.active_company_id;
      if (activeId) {
        setActiveCompanyId(activeId);
      }

      const destination = resolveDestination();

      if (response.user.companies.length > 1) {
        setWorkspaceChoices(response.user.companies);
        setPendingNextRoute(destination);
        return;
      }

      router.push(destination);
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  const handleSelectWorkspace = (companyId: string) => {
    setActiveCompanyId(companyId);
    router.push(pendingNextRoute);
  };

  const togglePortalHref = isEmployerIntent
    ? safeRedirect
      ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
      : "/login"
    : safeRedirect
      ? `/login?role=employer&redirect=${encodeURIComponent(safeRedirect)}`
      : "/login?role=employer";

  const employerRegisterHref = safeRedirect
    ? `/register/employer?redirect=${encodeURIComponent(safeRedirect)}`
    : "/register/employer";

  const graphicSrc = isEmployerIntent
    ? "/images/employer-signin-preview.png"
    : "/images/candidate-signin-preview.png";
  const graphicAlt = isEmployerIntent
    ? "Employer hiring dashboard preview"
    : "Job seeker dashboard preview";

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 bg-[#F6F7F9] text-[#041E42] lg:grid-cols-12">
      {/* LEFT SIDE: Midnight Navy Grid Canvas + Soft Light Glow Behind Graphic */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#041E42] p-8 text-white lg:col-span-6 lg:flex xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Ambient Light Wash Behind Showcase */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(198,151,73,0.22)_0%,rgba(56,189,248,0.08)_45%,transparent_72%)] blur-2xl"
        />

        {/* Top Back to Home Button */}
        <div className="relative z-10 flex items-center">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#041E42] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#FBF7F0]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#9A6F26] transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center Headline + Direct Graphic with Backlight Aura */}
        <div
          key={isEmployerIntent ? "employer-view" : "candidate-view"}
          className="animate-[fadeSlideUp_260ms_cubic-bezier(0.22,1,0.36,1)_both] relative z-10 mx-auto my-auto flex w-full max-w-xl flex-col items-center text-center"
        >
          <h2 className="text-3xl leading-tight font-semibold tracking-tight text-white xl:text-[36px]">
            {isEmployerIntent ? (
              <>
                Hire the right people with{" "}
                <span className="text-[#C69749]">Works24</span>
              </>
            ) : (
              <>
                Find your next role with{" "}
                <span className="text-[#C69749]">Works24</span>
              </>
            )}
          </h2>

          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-300">
            {isEmployerIntent
              ? "Post jobs, review applicants, and schedule interviews in one place."
              : "Check your resume score, match your skills, and track every application."}
          </p>

          <div className="relative mt-8 w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(198,151,73,0.28)_0%,rgba(251,247,240,0.08)_55%,transparent_78%)] blur-xl"
            />
            <Image
              src={graphicSrc}
              alt={graphicAlt}
              width={1040}
              height={610}
              className="h-auto w-full rounded-2xl object-contain drop-shadow-[0_20px_36px_rgba(0,0,0,0.45)]"
              priority
            />
          </div>
        </div>

        {/* Left Footer: Owned by VAM CAPITAL ADVISORS PVT LTD */}
        <footer className="relative z-10 text-xs text-slate-300">
          <span>Owned by </span>
          <a
            href="https://www.vamcapital.in"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 font-semibold text-[#C69749] transition-colors hover:text-[#FBF7F0]"
          >
            <span>VAM CAPITAL ADVISORS PVT LTD</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </footer>
      </aside>

      {/* RIGHT SIDE: Clean Light Grid Canvas + Sign-In Form */}
      <main className="bg-w24-grid relative flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-8 sm:py-7 lg:col-span-6 lg:px-12">
        {/* Top Row */}
        <header className="mx-auto flex w-full max-w-[420px] items-center justify-between lg:justify-end">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#9A6F26] transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Home</span>
          </Link>

          <Link
            href="/"
            aria-label="Works24 Home"
            className="inline-flex items-center rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-[0_3px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={168}
              height={48}
              className="h-9 w-auto object-contain sm:h-10"
              priority
            />
          </Link>
        </header>

        {/* Centered Form */}
        <div className="animate-[fadeSlideUp_260ms_cubic-bezier(0.22,1,0.36,1)_both] mx-auto my-auto w-full max-w-[420px] py-6">
          <div className="mb-5 text-center">
            <span className="inline-flex items-center rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
              {isEmployerIntent ? "Employer Access" : "Job Seeker Access"}
            </span>

            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-[28px]">
              {isEmployerIntent ? "Sign in as Employer" : "Sign in as Job Seeker"}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {isEmployerIntent
                ? "Log in to post jobs and review applicants."
                : "Log in to find jobs, update your CV, and track applications."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/95 bg-white p-5 shadow-[0_12px_32px_-12px_rgba(4,30,66,0.1)] sm:p-7">
            {workspaceChoices ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#C69749] bg-[#FBF7F0] p-3.5">
                  <p className="text-xs font-semibold text-[#9A6F26] uppercase">
                    Choose a Company
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Select which company workspace you want to open:
                  </p>
                </div>

                <div className="space-y-2.5">
                  {workspaceChoices.map((ws) => (
                    <button
                      key={ws.company_id}
                      type="button"
                      onClick={() => handleSelectWorkspace(ws.company_id)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {ws.company_name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ws.account_type === "RECRUITMENT_AGENCY"
                            ? "Recruitment Agency"
                            : "Direct Employer"}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-white">
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {serverError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <span>{serverError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold tracking-wider text-slate-700 uppercase">
                      {isEmployerIntent ? "Work Email" : "Email Address"}
                    </label>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder={
                        isEmployerIntent ? "hr@company.com" : "you@example.com"
                      }
                      {...register("email")}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/75 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors placeholder:text-slate-400 focus:border-[#C69749] focus:bg-white focus:ring-2 focus:ring-[#C69749]/20 focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-semibold tracking-wider text-slate-700 uppercase">
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[#9A6F26] transition-colors hover:text-[#041E42]"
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
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/75 px-3.5 py-2.5 pr-11 text-sm text-[#041E42] transition-colors placeholder:text-slate-400 focus:border-[#C69749] focus:bg-white focus:ring-2 focus:ring-[#C69749]/20 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-slate-400 transition-colors hover:text-[#041E42]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Log In</span>
                  </button>
                </form>

                {/* Role Switcher */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    {isEmployerIntent
                      ? "Looking for a job?"
                      : "Are you an Employer?"}
                  </span>
                  <Link
                    href={togglePortalHref}
                    className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                  >
                    <span>
                      {isEmployerIntent
                        ? "Job Seeker Login"
                        : "Employer Login"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#9A6F26] transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>

                {/* New Registrations */}
                <div className="mt-4 rounded-xl border border-slate-100 bg-[#F6F7F9]/75 p-3">
                  <p className="text-center text-[11px] font-medium text-slate-500">
                    New here? Create an account
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Link
                      href="/register/candidate"
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#041E42]"
                    >
                      <Briefcase className="h-3.5 w-3.5 text-[#9A6F26]" />
                      <span>Job Seeker</span>
                    </Link>

                    <Link
                      href={employerRegisterHref}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2.5 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-white"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Employer</span>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Form Footer: Jobs & Hiring Across India */}
        <footer className="mx-auto w-full max-w-[420px] text-center text-xs font-medium text-slate-500">
          Jobs &amp; Hiring Across India
        </footer>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginFormContent />
    </Suspense>
  );
}