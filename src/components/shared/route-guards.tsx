"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Building2, Loader2, ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

function GuardSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9]">
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-[#041E42]" />
        <span>Verifying...</span>
      </div>
    </div>
  );
}

function buildReturnUrl(pathname: string): string {
  const search = typeof window !== "undefined" ? window.location.search : "";
  return encodeURIComponent(`${pathname}${search}`);
}

export function CandidateGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { platformAccessToken, platformUser } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const returnUrl = buildReturnUrl(pathname);

    if (!platformAccessToken || !platformUser) {
      router.replace(`/login?redirect=${returnUrl}`);
      return;
    }

    if (!platformUser.global_roles.includes("CANDIDATE")) {
      if (platformUser.companies.length > 0) {
        router.replace("/employer/jobs");
      } else {
        router.replace(`/login?redirect=${returnUrl}`);
      }
    }
  }, [hydrated, platformAccessToken, platformUser, pathname, router]);

  if (!hydrated || !platformAccessToken || !platformUser?.global_roles.includes("CANDIDATE")) {
    return <GuardSkeleton />;
  }

  return <>{children}</>;
}

export function EmployerGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { platformAccessToken, platformUser } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const returnUrl = buildReturnUrl(pathname);

    if (!platformAccessToken || !platformUser) {
      router.replace(`/login?redirect=${returnUrl}`);
    }
  }, [hydrated, platformAccessToken, platformUser, pathname, router]);

  if (!hydrated || !platformAccessToken || !platformUser) {
    return <GuardSkeleton />;
  }

  // MoM Item 20: Do NOT auto-redirect back to Employee page; display exact message + registration action
  if (platformUser.companies.length === 0) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#F6F7F9] px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-[#C69749]/60 bg-white p-6 text-center shadow-xl shadow-[#041E42]/10 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749] shadow-[0_4px_0_0_#021126]">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-xs font-bold tracking-wide text-[#9A6F26] uppercase">
            <Building2 className="h-3.5 w-3.5" />
            Employer Access Required
          </span>

          <h1 className="mt-3 text-xl font-extrabold text-[#041E42] sm:text-2xl">
            Employer Registration Needed
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed font-medium text-slate-700 sm:text-base">
            You are not registered as an Employer. Please complete Employer
            Registration to access this section.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/register/employer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all hover:-translate-y-0.5 hover:bg-[#0A2E5C]"
            >
              <span>Complete Employer Registration</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>

            {platformUser.global_roles.includes("CANDIDATE") && (
              <Link
                href="/candidate/home"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#041E42] transition-colors hover:bg-slate-50"
              >
                Return to Candidate Dashboard
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { adminAccessToken, adminUser } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!adminAccessToken || !adminUser) {
      router.replace("/admin/login");
    }
  }, [hydrated, adminAccessToken, adminUser, router]);

  if (!hydrated || !adminAccessToken || !adminUser) {
    return <GuardSkeleton />;
  }

  return <>{children}</>;
}

export function useGuestAuthGate() {
  const router = useRouter();
  const pathname = usePathname();
  const platformAccessToken = useAuthStore((s) => s.platformAccessToken);

  return (onAuthenticated: () => void, customRedirectPath?: string) => {
    if (platformAccessToken) {
      onAuthenticated();
      return;
    }
    const search = typeof window !== "undefined" ? window.location.search : "";
    const fallbackUrl = `${pathname}${search}`;
    const target = encodeURIComponent(customRedirectPath ?? fallbackUrl);
    router.push(`/login?redirect=${target}`);
  };
}