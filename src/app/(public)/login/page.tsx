"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import { AuthChrome } from "@/components/shared/auth-chrome";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { CompanyWorkspaceItem, PlatformTokenResponse } from "@/types/auth";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setPlatformSession, setActiveCompanyId } = useAuthStore();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [workspaceChoices, setWorkspaceChoices] = useState<
    CompanyWorkspaceItem[] | null
  >(null);
  const [pendingNextRoute, setPendingNextRoute] = useState<string>("/employer/jobs");

  const isEmployerIntent = searchParams.get("role") === "employer";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const resolveDestination = (response: PlatformTokenResponse): string => {
    const redirectParam = searchParams.get("redirect");
    if (
      redirectParam &&
      redirectParam.startsWith("/") &&
      !redirectParam.startsWith("//")
    ) {
      return redirectParam;
    }
    if (response.next_route && response.next_route.startsWith("/")) {
      return response.next_route;
    }
    if (response.user.next_route && response.user.next_route.startsWith("/")) {
      return response.user.next_route;
    }
    if (
      response.user.primary_portal === "EMPLOYER" ||
      (response.user.companies.length > 0 &&
        !response.user.global_roles.includes("CANDIDATE"))
    ) {
      return "/employer/jobs";
    }
    return "/candidate/home";
  };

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

      const destination = resolveDestination(response);

      if (
        response.user.companies.length > 1 &&
        destination.startsWith("/employer")
      ) {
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

  return (
    <AuthChrome
      badge={isEmployerIntent ? "Employer & Agency Portal" : "Works24 Account"}
      title={isEmployerIntent ? "Employer & Agency Sign In" : "Sign in to Works24"}
      subtitle={
        isEmployerIntent
          ? "Manage your hiring workspace, client mandates, and applicant pipeline"
          : "Access your career dashboard, CV sync, and verified applications"
      }
    >
      {workspaceChoices ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#C69749] bg-[#FBF7F0] p-3.5">
            <p className="text-xs font-medium tracking-wider text-[#9A6F26] uppercase">
              Select Active Hiring Workspace
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Choose which organization workspace you want to open:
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
                  <p className="truncate text-sm font-medium text-[#041E42]">
                    {ws.company_name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {ws.account_type === "RECRUITMENT_AGENCY"
                      ? "Recruitment Agency"
                      : "Direct Employer"}{" "}
                    · {ws.roles.join(", ")}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors group-hover:bg-[#FBF7F0]">
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
                {isEmployerIntent ? "Work Email" : "Email Address"}
              </label>
              <input
                type="email"
                autoComplete="email"
                placeholder={
                  isEmployerIntent ? "hr@company.com" : "you@example.com"
                }
                {...register("email")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors placeholder:text-slate-400 focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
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
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 pr-11 text-sm text-[#041E42] transition-colors placeholder:text-slate-400 focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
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
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200/80 pt-5">
            <div className="flex items-center justify-center gap-1.5 text-xs font-medium tracking-wider text-[#041E42] uppercase">
              <UserPlus className="h-3.5 w-3.5 text-[#B28336]" />
              <span>New Registrations</span>
            </div>
            <p className="mt-1 text-center text-xs text-slate-500">
              Create a Works24 account as a job seeker or hiring team
            </p>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/register/candidate"
                className="group flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
              >
                <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                <span>Job Seeker</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/register/employer"
                className="group flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
              >
                <Building2 className="h-3.5 w-3.5 text-[#B28336]" />
                <span>Employer / Agency</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </>
      )}
    </AuthChrome>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#F6F7F9]" />}>
      <LoginFormContent />
    </Suspense>
  );
}