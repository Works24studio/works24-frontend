"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthChrome } from "@/components/shared/auth-chrome";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { platformAuthApi } from "@/lib/api/auth";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

const candidateRegisterSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z
    .string()
    .regex(
      /^\+?[1-9]\d{9,13}$/,
      "Enter a valid mobile number (e.g. +919876543210)"
    ),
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

  const [showPassword, setShowPassword] = useState(false);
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
      const response = await platformAuthApi.registerCandidate({
        full_name: values.full_name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password,
      });
      setPlatformSession({
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        user: response.user,
      });
      setRegisteredEmail(values.email.trim().toLowerCase());
      setRegisteredName(values.full_name.trim());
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
    <AuthChrome
      badge="Job Seeker Registration"
      title="Create Job Seeker Account"
      subtitle="Build your profile, sync your CV, and apply to roles across India"
    >
      {serverError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
            Full Name *
          </label>
          <input
            type="text"
            autoComplete="name"
            placeholder="Arjun Sharma"
            {...register("full_name")}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
          />
          {errors.full_name && (
            <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
            Email Address *
          </label>
          <input
            type="email"
            autoComplete="email"
            placeholder="arjun@example.com"
            {...register("email")}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium tracking-wider text-slate-700 uppercase">
            Mobile Number *
          </label>
          <input
            type="tel"
            autoComplete="tel"
            placeholder="+919876543210"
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
              autoComplete="new-password"
              placeholder="8+ chars, upper, lower, number & symbol"
              {...register("password")}
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9]/60 px-3.5 py-2.5 pr-11 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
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
          className="group mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A2E5C] active:scale-[0.99] disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Register &amp; Verify Email</span>
          <ArrowRight className="h-4 w-4 text-[#C69749] transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </form>

      <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs sm:flex-row">
        <span className="text-slate-500">Already have an account?</span>
        <Link
          href="/login"
          className="inline-flex items-center gap-1 rounded-xl border border-[#C69749] bg-white px-3.5 py-1.5 font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
        >
          Sign In
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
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
    </AuthChrome>
  );
}