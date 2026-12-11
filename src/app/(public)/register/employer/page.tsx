"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AuthChrome } from "@/components/shared/auth-chrome";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { platformAuthApi } from "@/lib/api/auth";
import { platformBillingApi } from "@/lib/api/billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { HiringAccountType } from "@/types/auth";
import type { BillingCycle } from "@/types/billing";

const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "rediffmail.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "yandex.com",
  "mail.com",
  "gmx.com",
]);

function isOfficialWorkEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2 || !parts[1]) return false;
  return !PERSONAL_EMAIL_DOMAINS.has(parts[1]);
}

function getSafeRelativeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return null;
}

const employerRegisterSchema = z.object({
  account_type: z.enum(["DIRECT_EMPLOYER", "RECRUITMENT_AGENCY"]),
  organisation_name: z
    .string()
    .min(2, "Organisation or agency name is required"),
  full_name: z.string().min(2, "Representative full name is required"),
  work_email: z
    .string()
    .email("Enter a valid official work email")
    .refine(
      (val) => isOfficialWorkEmail(val),
      "Please use your official company work email (Gmail, Yahoo, Outlook, etc. are not accepted)."
    ),
  phone: z
    .string()
    .regex(
      /^\+?[1-9]\d{9,13}$/,
      "Enter a valid mobile number (e.g. +919811122233)"
    ),
  password: z
    .string()
    .min(8, "Minimum 8 characters")
    .regex(/[A-Z]/, "Include at least 1 uppercase letter")
    .regex(/[a-z]/, "Include at least 1 lowercase letter")
    .regex(/[0-9]/, "Include at least 1 number")
    .regex(/[^A-Za-z0-9]/, "Include at least 1 special character"),
  is_authorized: z.boolean().refine((val) => val === true, {
    message: "Please confirm your hiring authorization before continuing",
  }),
});

type EmployerRegisterValues = z.infer<typeof employerRegisterSchema>;

function EmployerRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setPlatformSession = useAuthStore((s) => s.setPlatformSession);

  const safeRedirect = getSafeRelativeRedirect(searchParams.get("redirect"));
  const incomingPlan = searchParams.get("plan")?.trim().toUpperCase() || null;
  const rawCycle = searchParams.get("cycle")?.trim().toUpperCase();
  const incomingCycle: BillingCycle =
    rawCycle === "ANNUAL" || rawCycle === "TRIAL" ? rawCycle : "MONTHLY";

  const [showPassword, setShowPassword] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Post-registration onboarding plan prompt state (for direct signups)
  const [registeredCompanyId, setRegisteredCompanyId] = useState<string | null>(
    null
  );
  const [onboardingCycle, setOnboardingCycle] = useState<"MONTHLY" | "ANNUAL">(
    "MONTHLY"
  );
  const [activatingFree, setActivatingFree] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ["platform-billing-plans", registeredCompanyId],
    queryFn: () => platformBillingApi.getPlans(registeredCompanyId),
    enabled: Boolean(registeredCompanyId),
    staleTime: 60_000,
  });

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmployerRegisterValues>({
    resolver: zodResolver(employerRegisterSchema),
    defaultValues: {
      account_type: "DIRECT_EMPLOYER",
      phone: "+91",
      is_authorized: false,
    },
  });

  const selectedAccountType = watch("account_type");
  const currentWorkEmail = watch("work_email");
  const representativeName = watch("full_name");
  const isWorkEmailVerified =
    Boolean(verifiedEmail) &&
    verifiedEmail?.toLowerCase() === currentWorkEmail?.trim().toLowerCase();

  const handleAccountTypeSwitch = (nextType: HiringAccountType) => {
    if (nextType === selectedAccountType) return;
    setValue(
      "account_type",
      nextType === "RECRUITMENT_AGENCY" ? "RECRUITMENT_AGENCY" : "DIRECT_EMPLOYER"
    );
    setValue("is_authorized", false);
  };

  const handleOpenEmailOtp = async () => {
    const valid = await trigger(["work_email", "full_name"]);
    if (!valid) return;
    setServerError(null);
    setOtpModalOpen(true);
  };

  const handleActivateFreeAndContinue = async (companyId: string | null) => {
    setPlanError(null);
    setActivatingFree(true);
    try {
      await platformBillingApi.activateFreePlan(companyId);
      queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
      router.push("/employer/home");
    } catch (err) {
      setPlanError(extractApiErrorMessage(err));
      setActivatingFree(false);
    }
  };

  const onSubmit = async (values: EmployerRegisterValues) => {
    if (!isWorkEmailVerified) {
      setServerError(
        "Please verify your official work email with the 6-digit OTP code before creating an account."
      );
      return;
    }

    setServerError(null);
    try {
      const response = await platformAuthApi.registerEmployer({
        full_name: values.full_name.trim(),
        work_email: values.work_email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password,
        account_type: values.account_type,
        organisation_name: values.organisation_name.trim(),
        is_authorized: values.is_authorized,
      });

      const createdCompanyId =
        response.active_company_id ??
        response.user.active_company_id ??
        response.user.companies?.[0]?.company_id ??
        null;

      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
        primaryPortal: "EMPLOYER",
        activeCompanyId: createdCompanyId,
      });

      // Branch A: User arrived from /pricing with FREE plan -> activate directly without Cashfree
      if (incomingPlan === "FREE") {
        await handleActivateFreeAndContinue(createdCompanyId);
        return;
      }

      // Branch A2: User arrived from /pricing with paid/trial plan or safe redirect -> chain directly
      if (safeRedirect) {
        router.push(safeRedirect);
        return;
      }
      if (incomingPlan) {
        const targetCycle =
          incomingPlan === "TRIAL_1" ? "TRIAL" : incomingCycle;
        router.push(
          `/employer/checkout?plan=${encodeURIComponent(incomingPlan)}&cycle=${encodeURIComponent(targetCycle)}`
        );
        return;
      }

      // Branch B: Direct signup -> show Plan & 7-Day ₹1 Trial onboarding prompt
      setRegisteredCompanyId(createdCompanyId);
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  const loginHref = safeRedirect
    ? `/login?role=employer&redirect=${encodeURIComponent(safeRedirect)}`
    : "/login?role=employer";

  // Step 2: Post-Registration Plan & Trial Prompt Screen
  if (registeredCompanyId) {
    const trialPlan = plansQuery.data?.trial_plan ?? null;
    const paidPlans = (plansQuery.data?.plans ?? []).filter(
      (p) => p.code !== "FREE" && p.code !== "TRIAL_1"
    );

    return (
      <AuthChrome
        badge="Step 2 of 2 · Choose Hiring Plan"
        title="Activate Your Workspace"
        subtitle="Your employer account is ready. Start your 7-day ₹1 trial, pick a plan, or begin with 1 free job post."
        maxWidthClass="max-w-[680px]"
      >
        {planError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {planError}
          </div>
        )}

        {/* Recommended ₹1 Trial Card */}
        <div className="rounded-2xl border-2 border-[#C69749] bg-[#FBF7F0] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#C69749] uppercase">
              <Sparkles className="h-3 w-3" />
              <span>Recommended for New Teams</span>
            </span>
            <span className="text-lg font-bold text-[#041E42] tabular-nums">
              ₹{Number(trialPlan?.price_monthly_inr ?? 1)} / 7 Days
            </span>
          </div>
          <h2 className="mt-2 text-base font-bold text-[#041E42]">
            {trialPlan?.name || "7-Day Full Platform Trial"}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Includes {trialPlan?.job_post_credits ?? 3} job posting credits,{" "}
            {trialPlan?.resume_unlock_credits ?? 25} resume unlocks, and full AI
            Match Score ATS access.
          </p>
          <button
            type="button"
            onClick={() =>
              router.push("/employer/checkout?plan=TRIAL_1&cycle=TRIAL")
            }
            className="mt-3.5 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
          >
            <span>Start 7-Day Trial for ₹1</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </button>
        </div>

        {/* Paid Plans Strip */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#041E42] uppercase">
              Or Select a Full Plan
            </p>
            <div className="inline-flex rounded-lg border border-slate-200 bg-[#F6F7F9] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setOnboardingCycle("MONTHLY")}
                className={`cursor-pointer rounded-md px-2.5 py-1 ${
                  onboardingCycle === "MONTHLY"
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setOnboardingCycle("ANNUAL")}
                className={`cursor-pointer rounded-md px-2.5 py-1 ${
                  onboardingCycle === "ANNUAL"
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600"
                }`}
              >
                Annual (Save 25%)
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(paidPlans.length > 0
              ? paidPlans
              : [
                  {
                    code: "STARTER",
                    name: "Starter",
                    price_monthly_inr: 499,
                    price_annual_inr: 4488,
                    job_post_credits: 5,
                    resume_unlock_credits: 50,
                  },
                  {
                    code: "GROWTH",
                    name: "Growth",
                    price_monthly_inr: 1299,
                    price_annual_inr: 11688,
                    job_post_credits: 15,
                    resume_unlock_credits: 150,
                  },
                  {
                    code: "PRO",
                    name: "Pro",
                    price_monthly_inr: 2999,
                    price_annual_inr: 26988,
                    job_post_credits: 40,
                    resume_unlock_credits: 300,
                  },
                ]
            ).map((p) => {
              const displayAmt =
                onboardingCycle === "ANNUAL"
                  ? Math.round(Number(p.price_annual_inr) / 12)
                  : Number(p.price_monthly_inr);
              return (
                <div
                  key={p.code}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#041E42]">{p.name}</p>
                    <p className="mt-1 text-lg font-bold text-[#041E42] tabular-nums">
                      ₹{displayAmt.toLocaleString("en-IN")}
                      <span className="text-[11px] font-normal text-slate-500">
                        /mo
                      </span>
                    </p>
                    <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>{p.job_post_credits} job credits</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>{p.resume_unlock_credits} resume unlocks</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/employer/checkout?plan=${encodeURIComponent(p.code)}&cycle=${onboardingCycle}`
                      )
                    }
                    className="mt-3 w-full cursor-pointer rounded-lg border border-[#041E42] bg-white px-3 py-1.5 text-xs font-semibold text-[#041E42] transition-colors hover:bg-[#041E42] hover:text-white"
                  >
                    Select {p.name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Free Plan Activation + Explore Later */}
        <div className="mt-5 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={activatingFree}
            onClick={() => handleActivateFreeAndContinue(registeredCompanyId)}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-50"
          >
            {activatingFree && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Activate Free Plan (₹0 · 1 Job Credit)</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/employer/home")}
            className="cursor-pointer text-xs font-medium text-slate-500 hover:text-[#041E42] hover:underline"
          >
            Skip for now &amp; explore dashboard
          </button>
        </div>
      </AuthChrome>
    );
  }

  return (
    <AuthChrome
      badge="Employer & Agency Sign-Up"
      title="Create Hiring Account"
      subtitle={
        incomingPlan
          ? `Verify your work email to continue with ${incomingPlan === "TRIAL_1" ? "your 7-day ₹1 trial" : `the ${incomingPlan} plan`}.`
          : "Verify your official work email via OTP for instant employer access."
      }
      maxWidthClass="max-w-[560px]"
    >
      {serverError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-medium tracking-wider text-slate-700 uppercase">
            Account Type *
          </label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleAccountTypeSwitch("DIRECT_EMPLOYER")}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                selectedAccountType === "DIRECT_EMPLOYER"
                  ? "border-[#041E42] bg-[#041E42] text-white"
                  : "border-slate-200 bg-[#F6F7F9]/60 text-[#041E42] hover:border-[#C69749]"
              }`}
            >
              <Building2
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  selectedAccountType === "DIRECT_EMPLOYER"
                    ? "text-[#C69749]"
                    : "text-[#9A6F26]"
                }`}
              />
              <div>
                <div className="text-sm font-medium">Direct Employer</div>
                <div
                  className={`text-xs ${
                    selectedAccountType === "DIRECT_EMPLOYER"
                      ? "text-white/80"
                      : "text-slate-500"
                  }`}
                >
                  I’m hiring for my company.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleAccountTypeSwitch("RECRUITMENT_AGENCY")}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                selectedAccountType === "RECRUITMENT_AGENCY"
                  ? "border-[#041E42] bg-[#041E42] text-white"
                  : "border-slate-200 bg-[#F6F7F9]/60 text-[#041E42] hover:border-[#C69749]"
              }`}
            >
              <Users
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  selectedAccountType === "RECRUITMENT_AGENCY"
                    ? "text-[#C69749]"
                    : "text-[#9A6F26]"
                }`}
              />
              <div>
                <div className="text-sm font-medium">Recruitment Agency</div>
                <div
                  className={`text-xs ${
                    selectedAccountType === "RECRUITMENT_AGENCY"
                      ? "text-white/80"
                      : "text-slate-500"
                  }`}
                >
                  I’m hiring for clients.
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              {selectedAccountType === "RECRUITMENT_AGENCY"
                ? "Agency Name *"
                : "Company Name *"}
            </label>
            <input
              type="text"
              placeholder={
                selectedAccountType === "RECRUITMENT_AGENCY"
                  ? "Talent Partners"
                  : "Company Pvt Ltd"
              }
              {...register("organisation_name")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:ring-2 focus:ring-[#041E42]/15 focus:outline-none"
            />
            {errors.organisation_name && (
              <p className="mt-1 text-xs text-red-600">
                {errors.organisation_name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              Representative Name *
            </label>
            <input
              type="text"
              placeholder="Full Name"
              {...register("full_name")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:ring-2 focus:ring-[#041E42]/15 focus:outline-none"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs text-red-600">
                {errors.full_name.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
            Official Work Email *
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              placeholder="name@yourcompany.com"
              {...register("work_email")}
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:ring-2 focus:ring-[#041E42]/15 focus:outline-none"
            />
            {isWorkEmailVerified ? (
              <span className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={handleOpenEmailOtp}
                className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
              >
                <MailCheck className="h-4 w-4 text-[#B28336]" />
                Send OTP
              </button>
            )}
          </div>
          {errors.work_email && (
            <p className="mt-1 text-xs text-red-600">
              {errors.work_email.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              Mobile Number *
            </label>
            <input
              type="tel"
              placeholder="+919811122233"
              {...register("phone")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:ring-2 focus:ring-[#041E42]/15 focus:outline-none"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
              Password *
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="8+ chars, upper, lower, number & symbol"
                {...register("password")}
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 pr-10 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:ring-2 focus:ring-[#041E42]/15 focus:outline-none"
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
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700">
            <input
              type="checkbox"
              {...register("is_authorized")}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#041E42] focus:ring-[#041E42]"
            />
            <span>
              {selectedAccountType === "RECRUITMENT_AGENCY"
                ? "I represent this agency and will only post jobs I have permission to recruit for."
                : "I confirm that I’m authorised to hire for this company."}
            </span>
          </label>
          {errors.is_authorized && (
            <p className="mt-1.5 text-xs text-red-600">
              {errors.is_authorized.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || activatingFree || !isWorkEmailVerified}
          className="group flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {(isSubmitting || activatingFree) && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          <span>
            {isWorkEmailVerified
              ? "Create Employer Account"
              : "Verify Official Work Email to Continue"}
          </span>
          {isWorkEmailVerified && (
            <ArrowRight className="h-4 w-4 text-[#C69749] transition-transform duration-200 group-hover:translate-x-0.5" />
          )}
        </button>
      </form>

      <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs sm:flex-row">
        <span className="text-slate-500">Already have an account?</span>
        <Link
          href={loginHref}
          className="inline-flex items-center gap-1 rounded-xl border border-[#C69749] bg-white px-3.5 py-1.5 font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
        >
          Log In
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <OtpVerificationModal
        isOpen={otpModalOpen}
        email={currentWorkEmail?.trim() ?? ""}
        purpose="employer_work_email"
        recipientName={representativeName}
        autoSendOnOpen={true}
        onClose={() => setOtpModalOpen(false)}
        onVerified={() => {
          setVerifiedEmail(currentWorkEmail.trim().toLowerCase());
          setOtpModalOpen(false);
        }}
      />
    </AuthChrome>
  );
}

export default function EmployerRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F7F9]">
          <Loader2 className="h-7 w-7 animate-spin text-[#041E42]" />
        </div>
      }
    >
      <EmployerRegisterContent />
    </Suspense>
  );
}