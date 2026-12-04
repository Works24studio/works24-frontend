"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

function GuardSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9]">
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-[#041E42]" />
        <span>Verifying session...</span>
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
      return;
    }

    if (platformUser.companies.length === 0) {
      router.replace("/register/employer");
    }
  }, [hydrated, platformAccessToken, platformUser, pathname, router]);

  if (!hydrated || !platformAccessToken || !platformUser?.companies.length) {
    return <GuardSkeleton />;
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