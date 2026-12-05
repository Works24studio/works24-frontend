"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface AuthChromeProps {
  badge?: string;
  title: string;
  subtitle: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footerText?: string;
}

export function AuthChrome({
  badge,
  title,
  subtitle,
  maxWidthClass = "max-w-[460px]",
  children,
  footerText = "Verified Indian recruitment & career network · works24.in",
}: AuthChromeProps) {
  return (
    <div className="bg-w24-grid relative flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-6 sm:py-7">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <Link
          href="/"
          className="group inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-colors duration-200 hover:bg-[#FBF7F0] hover:text-[#041E42] sm:px-4 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-[#B28336] transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>Home</span>
        </Link>

        <Link
          href="/"
          aria-label="Works24 Home"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200/90 bg-white px-3.5 py-1.5 shadow-2xs transition-colors duration-200 hover:border-[#C69749] sm:h-12 sm:px-4"
        >
          <Image
            src="/images/logo.png"
            alt="Works24"
            width={148}
            height={44}
            className="h-7 w-auto object-contain sm:h-8"
            priority
          />
        </Link>
      </header>

      <main
        className={`animate-auth-enter mx-auto my-auto w-full ${maxWidthClass} py-6`}
      >
        <div className="mb-5 text-center sm:mb-6">
          {badge && (
            <span className="mb-2.5 inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-1 text-[11px] font-medium tracking-wider text-[#9A6F26] uppercase">
              {badge}
            </span>
          )}
          <h1 className="text-2xl font-semibold tracking-tight text-[#041E42] sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
            {subtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-md shadow-[#041E42]/[0.04] sm:p-8">
          {children}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl items-center justify-center gap-1.5 pt-2 text-center text-[11px] text-slate-500 sm:text-xs">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
        <span>{footerText}</span>
      </footer>
    </div>
  );
}