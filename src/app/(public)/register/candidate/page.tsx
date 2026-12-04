"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

const candidateRegisterSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{9,13}$/, "Enter a valid mobile number (e.g. +919876543210)"),
  password: z
    .string()
    .min(8, "Minimum 8 characters")
    .regex(/[A-Z]/, "Include at least 1 uppercase letter")
    .regex(/[a-z]/, "Include at least 1 lowercase letter")
    .regex(/[0-9]/, "Include at least 1 number")
    .regex(/[^A-Za-z0-9]/, "Include at least 1 special character"),
});

type CandidateRegisterValues = z.infer<typeof candidateRegisterSchema>;

export default function CandidateRegisterPage() {
  const router = useRouter();
  const { setPlatformSession, setPlatformUser, platformUser } = useAuthStore();

  const [serverError, setServerError] = useState<string | null>(null);
  const [otpOpen, setOtpOpen] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [registeredName, setRegisteredName] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CandidateRegisterValues>({
    resolver: zodResolver(candidateRegisterSchema),
    defaultValues: { phone: "+91" },
  });

  const onSubmit = async (values: CandidateRegisterValues) => {
    setServerError(null);
    try {
      const response = await platformAuthApi.registerCandidate(values);
      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
      });
      setRegisteredEmail(values.email);
      setRegisteredName(values.full_name);
      setOtpOpen(true);
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  const handleOtpComplete = () => {
    if (platformUser) {
      setPlatformUser({ ...platformUser, is_verified: true });
    }
    setOtpOpen(false);
    router.push("/candidate/home");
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
        <h1 className="mt-6 text-center text-2xl font-extrabold text-[#041E42]">
          Create Job Seeker Account
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          Build your verified profile, sync your CV, and apply across India
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl border border-slate-200/95 bg-white px-6 py-8 shadow-lg shadow-slate-900/5 sm:px-8">
          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                placeholder="Arjun Sharma"
                {...register("full_name")}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.full_name && (
                <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                placeholder="arjun@example.com"
                {...register("email")}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Mobile Number *
              </label>
              <input
                type="tel"
                placeholder="+919876543210"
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A2E5C] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Register &amp; Verify Email</span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#041E42] hover:text-[#C69749]">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <OtpVerificationModal
        isOpen={otpOpen}
        email={registeredEmail}
        purpose="verify_email"
        recipientName={registeredName}
        autoSendOnOpen={true}
        onClose={() => {
          setOtpOpen(false);
          router.push("/candidate/home");
        }}
        onVerified={handleOtpComplete}
      />
    </div>
  );
}