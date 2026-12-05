"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ClipboardCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminAuthModal } from "@/components/admin/admin-auth-modal";

export default function AdminLoginPage() {
  const router = useRouter();

  const handleLoginSuccess = (nextRoute?: string) => {
    router.replace(nextRoute || "/admin/dashboard");
  };

  return (
    <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip bg-gradient-to-br from-[#031630] via-[#041E42] to-[#0B336B] text-white">
      {/* Ambient Liquid Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#C69749]/15 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 border-b border-white/10 bg-white/[0.04] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl bg-white px-3 py-1.5 shadow-2xs transition-transform duration-150 hover:scale-[1.01]"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={128}
              height={32}
              className="h-6 w-auto object-contain"
              priority
            />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-[#C69749]/70 hover:bg-white/15 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#C69749]" />
            <span>Platform Home</span>
          </Link>
        </div>
      </header>

      {/* Split CRM Workspace + Sign-In Card */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-12">
        {/* Left CRM Context Panel */}
        <section className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C69749]/50 bg-[#C69749]/15 px-3.5 py-1 text-xs font-medium text-[#F3D9A4]">
            
            <span>Works24 Operations &amp; Governance CRM</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
              Command centre for trust, moderation, and support.
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-base">
              An isolated, role-scoped workspace for Works24 administrators, moderators, and support specialists to review organisations, moderate job listings, and resolve tickets.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
              <ClipboardCheck className="h-5 w-5 text-[#C69749]" />
              <p className="mt-2.5 text-xs font-semibold text-white sm:text-sm">
                Org &amp; Job Review
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Verify hiring entities and moderate live vacancies.
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
              <Users className="h-5 w-5 text-[#C69749]" />
              <p className="mt-2.5 text-xs font-semibold text-white sm:text-sm">
                Users 360° &amp; RBAC
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Inspect accounts, roles, and access permissions.
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
              <Activity className="h-5 w-5 text-[#C69749]" />
              <p className="mt-2.5 text-xs font-semibold text-white sm:text-sm">
                Support &amp; Audit Logs
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Track support queues and immutable audit trails.
              </p>
            </div>
          </div>
        </section>

        {/* Right Inline Sign-In Card */}
        <section className="flex w-full justify-center lg:col-span-5 lg:justify-end">
          <AdminAuthModal
            isOpen={true}
            variant="inline"
            dismissible={false}
            onSuccess={handleLoginSuccess}
          />
        </section>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/15 px-4 py-3.5 text-center text-xs text-slate-300">
        Protected staff realm · Token rotation &amp; audit logging active
      </footer>
    </main>
  );
}