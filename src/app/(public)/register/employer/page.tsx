"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Users,
} from "lucide-react";
import { AuthChrome } from "@/components/shared/auth-chrome";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { HiringAccountType } from "@/types/auth";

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

export default function EmployerRegisterPage() {
  const router = useRouter();
  const setPlatformSession = useAuthStore((s) => s.setPlatformSession);

  const [showPassword, setShowPassword] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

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
      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
        primaryPortal: "EMPLOYER",
        activeCompanyId: response.active_company_id,
      });
      router.push(response.next_route || "/employer/jobs");
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  return (
    <AuthChrome
      badge="Employer & Agency Sign-Up"
      title="Create Hiring Account"
      subtitle="Verify your official work email via OTP for instant employer access."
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 pr-10 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
          disabled={isSubmitting || !isWorkEmailVerified}
          className="group flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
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
          href="/login?role=employer"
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