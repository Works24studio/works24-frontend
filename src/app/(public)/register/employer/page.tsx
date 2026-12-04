"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, CheckCircle2, Loader2, MailCheck, Users } from "lucide-react";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { HiringAccountType } from "@/types/auth";

const employerRegisterSchema = z.object({
  account_type: z.enum(["DIRECT_EMPLOYER", "RECRUITMENT_AGENCY"]),
  organisation_name: z.string().min(2, "Organisation or agency name is required"),
  full_name: z.string().min(2, "Representative full name is required"),
  work_email: z.string().email("Enter a valid official work email"),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{9,13}$/, "Enter a valid mobile number (e.g. +919811122233)"),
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
    setValue("account_type", nextType);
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
        "Please verify your work email with the 6-digit code before creating an account."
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
      });
      router.push("/employer/profile");
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="bg-w24-grid flex min-h-screen flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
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
        <h1 className="mt-5 text-center text-2xl font-extrabold text-[#041E42]">
          Create Employer or Agency Account
        </h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          Post verified jobs, manage client mandates, and hire across India
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="rounded-2xl border border-slate-200/95 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8">
          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Account Type *
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleAccountTypeSwitch("DIRECT_EMPLOYER")}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    selectedAccountType === "DIRECT_EMPLOYER"
                      ? "border-[#041E42] bg-[#041E42]/[0.03] ring-1 ring-[#041E42]"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <Building2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      selectedAccountType === "DIRECT_EMPLOYER"
                        ? "text-[#041E42]"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-[#041E42]">
                      Direct Employer
                    </div>
                    <div className="text-xs text-slate-500">
                      Hiring directly for your own company
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleAccountTypeSwitch("RECRUITMENT_AGENCY")}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    selectedAccountType === "RECRUITMENT_AGENCY"
                      ? "border-[#041E42] bg-[#FBF7F0] ring-1 ring-[#041E42]"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <Users
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      selectedAccountType === "RECRUITMENT_AGENCY"
                        ? "text-[#C69749]"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-[#041E42]">
                      Recruitment Agency
                    </div>
                    <div className="text-xs text-slate-500">
                      Recruiting on behalf of client companies
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                {selectedAccountType === "RECRUITMENT_AGENCY"
                  ? "Recruitment Agency Name *"
                  : "Company Name *"}
              </label>
              <input
                type="text"
                placeholder={
                  selectedAccountType === "RECRUITMENT_AGENCY"
                    ? "Apex Talent Partners Pvt Ltd"
                    : "Acme Technologies India Pvt Ltd"
                }
                {...register("organisation_name")}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.organisation_name && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.organisation_name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Representative Full Name *
              </label>
              <input
                type="text"
                placeholder="Ananya Verma"
                {...register("full_name")}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.full_name && (
                <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Official Work Email *
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="email"
                  placeholder="ananya@company.com"
                  {...register("work_email")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
                {isWorkEmailVerified ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenEmailOtp}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0A2E5C]"
                  >
                    <MailCheck className="h-4 w-4 text-[#C69749]" />
                    Verify Email
                  </button>
                )}
              </div>
              {errors.work_email && (
                <p className="mt-1 text-xs text-red-600">{errors.work_email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  placeholder="+919811122233"
                  {...register("phone")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Password *
                </label>
                <input
                  type="password"
                  placeholder="8+ chars, upper, lower, number & symbol"
                  {...register("password")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#F6F7F9] p-3.5">
              <label className="flex items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  {...register("is_authorized")}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#041E42] focus:ring-[#041E42]"
                />
                <span>
                  {selectedAccountType === "RECRUITMENT_AGENCY"
                    ? "I represent this agency and will only post jobs I’m authorised to recruit for."
                    : "I confirm that I’m authorised to hire for this company."}
                </span>
              </label>
              {errors.is_authorized && (
                <p className="mt-1.5 text-xs text-red-600">
                  {errors.is_authorized.message}
                </p>
              )}
            </div>

            <p className="text-center text-[11px] text-slate-500">
              By creating an account, you agree to Works24&apos;s{" "}
              <Link href="/terms" className="font-semibold text-[#041E42] underline">
                Terms of Use
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-[#041E42] underline">
                Privacy Policy
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={isSubmitting || !isWorkEmailVerified}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isWorkEmailVerified
                  ? "Create Employer Account"
                  : "Verify Work Email to Continue"}
              </span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already registered?{" "}
            <Link
              href="/login?role=employer"
              className="font-semibold text-[#041E42] hover:text-[#C69749]"
            >
              Sign in to workspace
            </Link>
          </p>
        </div>
      </div>

      <OtpVerificationModal
        isOpen={otpModalOpen}
        email={currentWorkEmail?.trim() ?? ""}
        purpose="verify_email"
        recipientName={representativeName}
        autoSendOnOpen={true}
        onClose={() => setOtpModalOpen(false)}
        onVerified={() => {
          setVerifiedEmail(currentWorkEmail.trim().toLowerCase());
          setOtpModalOpen(false);
        }}
      />
    </div>
  );
}