"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  Building2,
  ChevronDown,
  FileSearch,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  Radar,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserCircle2,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";

interface ToolItem {
  label: string;
  description: string;
  href: string;
  icon: typeof Activity;
}

const WORKS24_TOOLS: ToolItem[] = [
  {
    label: "Works24 Pulse Score",
    description: "7-pillar resume & career readiness score (0–100)",
    href: "/candidate/cv-tools",
    icon: Activity,
  },
  {
    label: "100-Pt CV–Profile Sync",
    description: "Side-by-side CV vs. profile diff & selective sync",
    href: "/candidate/cv-tools?tab=sync",
    icon: GitCompare,
  },
  {
    label: "AI Bullet Rewrites",
    description: "Quantified role & project bullet upgrades",
    href: "/candidate/cv-tools?tab=rewrites",
    icon: Sparkles,
  },
  {
    label: "Skill Gap Check",
    description: "Compare your skills against live job requirements",
    href: "/jobs",
    icon: FileSearch,
  },
  {
    label: "AI Match Jobs",
    description: "Ranked roles scored by skills, tenure & fit",
    href: "/jobs?tab=ai-match",
    icon: Radar,
  },
  {
    label: "Custom Job Alerts",
    description: "Automated alerts & instant matching previews",
    href: "/candidate/alerts",
    icon: SlidersHorizontal,
  },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);

  const [toolsOpen, setToolsOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [registerMenuOpen, setRegisterMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const {
    platformUser,
    platformRefreshToken,
    clearPlatformSession,
  } = useAuthStore();

  const closeAllMenus = () => {
    setToolsOpen(false);
    setLoginMenuOpen(false);
    setRegisterMenuOpen(false);
    setAccountMenuOpen(false);
  };

  useEffect(() => {
    closeAllMenus();
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        closeAllMenus();
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAllMenus();
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isCandidate = Boolean(
    platformUser?.global_roles?.includes("CANDIDATE")
  );
  const hasEmployer = Boolean(platformUser?.companies?.length);

  const handleLogout = async () => {
    closeAllMenus();
    setMobileOpen(false);
    try {
      if (platformRefreshToken) {
        await platformAuthApi.logout(platformRefreshToken);
      }
    } finally {
      clearPlatformSession();
      router.push("/");
    }
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 ${
      active
        ? "border border-[#C69749] bg-white/85 text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.45)]"
        : "text-[#041E42] hover:bg-white/75 hover:text-[#9A6F26]"
    }`;

  return (
    <header
      ref={navRef}
      className="relative z-40 w-full bg-transparent select-none"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:h-24 sm:px-6 lg:px-8">
        {/* Left: High-Visibility Works24 Logo */}
        <Link
          href="/"
          aria-label="Works24 Home"
          className="group inline-flex shrink-0 items-center rounded-2xl border border-slate-200/80 bg-white/95 px-3.5 py-2 shadow-[0_3px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-[0_6px_14px_-4px_rgba(4,30,66,0.16)] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(4,30,66,0.12)] sm:px-4"
        >
          <Image
            src="/images/logo.png"
            alt="Works24"
            width={184}
            height={52}
            className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02] sm:h-11"
            priority
          />
        </Link>

        {/* Center: Primary Navigation + Tools Submenu (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 lg:flex xl:gap-1.5"
        >
          <Link
            href="/candidate/cv-tools"
            className={navLinkClass(pathname.startsWith("/candidate/cv-tools"))}
          >
            Works 24 Pulse
          </Link>

          <Link
            href="/about"
            className={navLinkClass(pathname === "/about")}
          >
            About
          </Link>

          {/* Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setToolsOpen((prev) => !prev);
                setLoginMenuOpen(false);
                setRegisterMenuOpen(false);
              }}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 ${
                toolsOpen
                  ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_3px_0_0_rgba(198,151,73,0.5)]"
                  : "text-[#041E42] hover:bg-white/75 hover:text-[#9A6F26]"
              }`}
            >
              <span>Tools</span>
              <ChevronDown
                className={`h-4 w-4 text-[#B28336] transition-transform duration-200 ${
                  toolsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {toolsOpen && (
              <div
                role="menu"
                className="animate-auth-enter absolute left-1/2 mt-3 w-[380px] -translate-x-1/2 rounded-2xl border border-[#C69749]/70 bg-white p-2.5 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
              >
                <div className="mb-1.5 flex items-center justify-between px-3 py-1.5">
                  <span className="text-[11px] font-medium tracking-wider text-[#9A6F26] uppercase">
                    Works24 Career &amp; Match Tools
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {WORKS24_TOOLS.length} tools
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-1">
                  {WORKS24_TOOLS.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <Link
                        key={tool.label}
                        href={tool.href}
                        onClick={closeAllMenus}
                        className="group flex items-start gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                      >
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)] transition-colors group-hover:border-[#C69749] group-hover:text-[#041E42]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#041E42] group-hover:text-[#9A6F26]">
                              {tool.label}
                            </p>
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9A6F26]" />
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                            {tool.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/jobs"
            className={navLinkClass(
              pathname.startsWith("/jobs") || pathname.startsWith("/candidate")
            )}
          >
            For Candidates
          </Link>

          <Link
            href="/register/employer"
            className={navLinkClass(pathname.startsWith("/employer"))}
          >
            For Companies
          </Link>
        </nav>

        {/* Right: Login & Register Buttons with Sub-Click Menus (Desktop) */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {platformUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white shadow-[0_4px_0_0_#021126] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 active:shadow-[0_1px_0_0_#021126]"
              >
                <UserCircle2 className="h-4 w-4 text-[#C69749]" />
                <span className="max-w-[140px] truncate">
                  {platformUser.full_name || platformUser.email}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#C69749] transition-transform duration-200 ${
                    accountMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {accountMenuOpen && (
                <div className="animate-auth-enter absolute right-0 mt-2.5 w-64 rounded-2xl border border-[#C69749]/60 bg-white p-2 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-medium text-[#041E42]">
                      {platformUser.full_name || "Works24 Account"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {platformUser.email}
                    </p>
                  </div>

                  {isCandidate && (
                    <Link
                      href="/candidate/home"
                      onClick={closeAllMenus}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#B28336]" />
                      <span>Candidate Dashboard</span>
                    </Link>
                  )}

                  {hasEmployer && (
                    <Link
                      href="/employer/jobs"
                      onClick={closeAllMenus}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                    >
                      <Briefcase className="h-4 w-4 text-[#B28336]" />
                      <span>Employer Workspace</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Login Button -> Candidate Login / Employer Login */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMenuOpen((prev) => !prev);
                    setRegisterMenuOpen(false);
                    setToolsOpen(false);
                  }}
                  aria-expanded={loginMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white/95 px-4 py-2.5 text-sm font-medium text-[#9A6F26] shadow-[0_3px_0_0_rgba(198,151,73,0.45)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(198,151,73,0.35)]"
                >
                  <span>Login</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#B28336] transition-transform duration-200 ${
                      loginMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {loginMenuOpen && (
                  <div
                    role="menu"
                    className="animate-auth-enter absolute right-0 mt-2.5 w-64 rounded-2xl border border-[#C69749]/70 bg-white p-2 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                  >
                    <Link
                      href="/login"
                      onClick={closeAllMenus}
                      className="group flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)]">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#041E42] group-hover:text-[#9A6F26]">
                          Candidate Login
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Job seeker portal sign in
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/login?role=employer"
                      onClick={closeAllMenus}
                      className="group mt-1 flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#041E42] group-hover:text-[#9A6F26]">
                          Employer Login
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Employer &amp; agency sign in
                        </p>
                      </div>
                    </Link>
                  </div>
                )}
              </div>

              {/* Register Button -> Candidate Register / Employer Register */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setRegisterMenuOpen((prev) => !prev);
                    setLoginMenuOpen(false);
                    setToolsOpen(false);
                  }}
                  aria-expanded={registerMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-sm font-medium text-white shadow-[0_4px_0_0_#021126] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 active:shadow-[0_1px_0_0_#021126]"
                >
                  <span>Register</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#C69749] transition-transform duration-200 ${
                      registerMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {registerMenuOpen && (
                  <div
                    role="menu"
                    className="animate-auth-enter absolute right-0 mt-2.5 w-64 rounded-2xl border border-[#C69749]/70 bg-white p-2 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                  >
                    <Link
                      href="/register/candidate"
                      onClick={closeAllMenus}
                      className="group flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)]">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#041E42] group-hover:text-[#9A6F26]">
                          Candidate Register
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Create job seeker account
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/register/employer"
                      onClick={closeAllMenus}
                      className="group mt-1 flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.25)]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#041E42] group-hover:text-[#9A6F26]">
                          Employer Register
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Create employer or agency account
                        </p>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-white/95 text-[#041E42] shadow-[0_3px_0_0_rgba(198,151,73,0.4)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5 text-[#9A6F26]" />
          ) : (
            <Menu className="h-5 w-5 text-[#041E42]" />
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-auth-enter mx-auto max-w-7xl px-4 pb-4 lg:hidden">
          <div className="rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-xl shadow-[#041E42]/10">
            <div className="flex flex-col space-y-1">
              <Link
                href="/candidate/cv-tools"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
              >
                Works 24 Pulse
              </Link>

              <Link
                href="/about"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
              >
                About
              </Link>

              {/* Mobile Tools Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen((prev) => !prev)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                >
                  <span>Tools</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#B28336] transition-transform duration-200 ${
                      mobileToolsOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {mobileToolsOpen && (
                  <div className="mt-1 ml-2 space-y-1 border-l border-[#C69749]/50 pl-3">
                    {WORKS24_TOOLS.map((tool) => (
                      <Link
                        key={tool.label}
                        href={tool.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                      >
                        {tool.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/jobs"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
              >
                For Candidates
              </Link>

              <Link
                href="/register/employer"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
              >
                For Companies
              </Link>
            </div>

            {/* Mobile Auth Sub-Actions */}
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {platformUser ? (
                <div className="space-y-2">
                  <p className="px-1 text-xs font-medium text-slate-500">
                    Signed in as {platformUser.email}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {isCandidate && (
                      <Link
                        href="/candidate/home"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl bg-[#041E42] px-3 py-2.5 text-xs font-medium text-white"
                      >
                        Candidate Hub
                      </Link>
                    )}
                    {hasEmployer && (
                      <Link
                        href="/employer/jobs"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-xs font-medium text-[#9A6F26]"
                      >
                        Employer Hub
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <p className="mb-1.5 px-1 text-[11px] font-medium tracking-wider text-[#9A6F26] uppercase">
                      Login
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-xs font-medium text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.35)]"
                      >
                        Candidate Login
                      </Link>
                      <Link
                        href="/login?role=employer"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-xs font-medium text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.35)]"
                      >
                        Employer Login
                      </Link>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 px-1 text-[11px] font-medium tracking-wider text-slate-600 uppercase">
                      Register
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/register/candidate"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl bg-[#041E42] px-3 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126]"
                      >
                        Candidate Register
                      </Link>
                      <Link
                        href="/register/employer"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-center rounded-xl bg-[#041E42] px-3 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126]"
                      >
                        Employer Register
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}