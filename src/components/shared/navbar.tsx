"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Briefcase,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCheck,
  UserCircle2,
  WandSparkles,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";

interface RoleNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon?: typeof WandSparkles;
  isPrimaryCta?: boolean;
  isAiMatch?: boolean;
}

const CANDIDATE_NAV_ITEMS: RoleNavItem[] = [
  {
    href: "/candidate/home",
    label: "Dashboard",
    shortLabel: "Dashboard",
  },
  {
    href: "/jobs",
    label: "Browse Jobs",
    shortLabel: "Jobs",
  },
  {
    href: "/candidate/ai-match",
    label: "AI Match Jobs",
    shortLabel: "AI Match",
    icon: WandSparkles,
    isAiMatch: true,
  },
  {
    href: "/candidate/saved-jobs",
    label: "Saved Jobs",
    shortLabel: "Saved",
  },
  {
    href: "/candidate/applications",
    label: "My Applications",
    shortLabel: "Applied",
  },
  {
    href: "/candidate/alerts",
    label: "Job Alerts",
    shortLabel: "Alerts",
  },
  {
    href: "/candidate/profile",
    label: "My Profile",
    shortLabel: "Profile",
  },
  {
    href: "/candidate/cv-tools",
    label: "CV Tools",
    shortLabel: "CV Tools",
  },
];

const EMPLOYER_NAV_ITEMS: RoleNavItem[] = [
  {
    href: "/employer/home",
    label: "Dashboard",
    shortLabel: "Dashboard",
  },
  {
    href: "/employer/jobs",
    label: "My Jobs",
    shortLabel: "My Jobs",
  },
  {
    href: "/employer/applicants",
    label: "Candidate Search",
    shortLabel: "Candidates",
  },
  {
    href: "/employer/team",
    label: "Hiring Team",
    shortLabel: "Team",
  },
  {
    href: "/employer/profile",
    label: "Company Profile",
    shortLabel: "Company",
  },
  {
    href: "/employer/jobs/new",
    label: "+ Post a Job",
    shortLabel: "+ Post",
    isPrimaryCta: true,
  },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mounted, setMounted] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [postJobPromptOpen, setPostJobPromptOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);
  const [workspaceOverride, setWorkspaceOverride] = useState<
    "CANDIDATE" | "EMPLOYER" | null
  >(null);

  const { platformUser, platformRefreshToken, clearPlatformSession } =
    useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isCandidate = Boolean(
    platformUser?.global_roles?.includes("CANDIDATE")
  );
  const hasEmployer = Boolean(platformUser?.companies?.length);

  const activeMode: "GUEST" | "CANDIDATE" | "EMPLOYER" = useMemo(() => {
    if (!platformUser) return "GUEST";
    if (workspaceOverride) {
      if (workspaceOverride === "EMPLOYER" && hasEmployer) return "EMPLOYER";
      if (workspaceOverride === "CANDIDATE" && isCandidate) return "CANDIDATE";
    }
    if (pathname.startsWith("/employer") && hasEmployer) return "EMPLOYER";
    if (pathname.startsWith("/candidate") && isCandidate) return "CANDIDATE";
    if (hasEmployer && !isCandidate) return "EMPLOYER";
    if (isCandidate) return "CANDIDATE";
    if (hasEmployer) return "EMPLOYER";
    return "GUEST";
  }, [platformUser, workspaceOverride, hasEmployer, isCandidate, pathname]);

  const roleNavItems = useMemo(() => {
    if (activeMode === "CANDIDATE") return CANDIDATE_NAV_ITEMS;
    if (activeMode === "EMPLOYER") return EMPLOYER_NAV_ITEMS;
    return [];
  }, [activeMode]);

  const closeAllMenus = () => {
    setAuthMenuOpen(false);
    setAccountMenuOpen(false);
  };

  const openMobileMenu = () => {
    if (drawerTimerRef.current) {
      clearTimeout(drawerTimerRef.current);
      drawerTimerRef.current = null;
    }
    setMobileOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setMobileDrawerVisible(true));
    });
  };

  const closeMobileMenu = () => {
    setMobileDrawerVisible(false);
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    drawerTimerRef.current = setTimeout(() => {
      setMobileOpen(false);
    }, 240);
  };

  useEffect(() => {
    closeAllMenus();
    closeMobileMenu();
    setPostJobPromptOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        closeAllMenus();
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAllMenus();
        closeMobileMenu();
        setPostJobPromptOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isNavItemActive = (href: string) => {
    if (href === "/employer/jobs") {
      return (
        pathname === "/employer/jobs" ||
        (pathname.startsWith("/employer/jobs/") &&
          !pathname.startsWith("/employer/jobs/new"))
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    closeAllMenus();
    closeMobileMenu();
    setWorkspaceOverride(null);
    try {
      if (platformRefreshToken) {
        await platformAuthApi.logout(platformRefreshToken);
      }
    } finally {
      clearPlatformSession();
      router.push("/");
    }
  };

  const navLinkClass = (
    active: boolean,
    isPrimaryCta?: boolean,
    isAiMatch?: boolean
  ) => {
    if (isAiMatch) {
      return `group/aimatch relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-semibold text-white transition-[background-color,border-color,box-shadow,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:from-[#6D1121] hover:to-[#4B0814] active:translate-y-0 xl:px-4 xl:text-[15px] ${
        active
          ? "border-[#E5B869] bg-gradient-to-r from-[#6A1020] via-[#540B18] to-[#3E0610] shadow-[0_3px_0_0_#2A030A,0_0_0_2px_rgba(229,184,105,0.28)]"
          : "border-[#7E182B]/80 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] shadow-[0_2px_0_0_#240208] hover:border-[#C69749]/80 hover:shadow-[0_6px_16px_-4px_rgba(88,13,26,0.55)]"
      }`;
    }

    if (isPrimaryCta) {
      return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] px-3.5 py-2 text-sm font-semibold transition-[color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-4 xl:text-[15px] ${
        active
          ? "bg-[#C69749] text-[#041E42] shadow-[0_2px_0_0_#9A6F26]"
          : "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126] hover:bg-[#0A2E5C]"
      }`;
    }

    return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-3.5 xl:text-[15px] ${
      active
        ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.45)]"
        : "text-[#041E42] hover:bg-white/90 hover:text-[#9A6F26]"
    }`;
  };

  const homeHref =
    activeMode === "CANDIDATE"
      ? "/candidate/home"
      : activeMode === "EMPLOYER"
        ? "/employer/home"
        : "/";

  return (
    <>
      <header
        ref={navRef}
        className="relative z-40 w-full bg-transparent select-none"
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-24 sm:px-6 lg:px-8">
          {/* Left: Works24 Logo */}
          <Link
            href={homeHref}
            aria-label="Works24 Home"
            className="group inline-flex shrink-0 items-center rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-[0_3px_0_0_rgba(4,30,66,0.07)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] active:translate-y-0 sm:px-4 sm:py-2.5"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={208}
              height={58}
              className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02] sm:h-11 lg:h-12"
              priority
            />
          </Link>

          {/* Center: Empty when signed out; ordered role links when signed in */}
          {activeMode !== "GUEST" && (
            <nav
              key={activeMode}
              aria-label="Primary Navigation"
              className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both] hidden items-center gap-0.5 lg:flex xl:gap-1"
            >
              {roleNavItems.map((item) => {
                const active = isNavItemActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={`${item.href}-${item.label}`}
                    href={item.href}
                    title={item.label}
                    className={navLinkClass(
                      active,
                      item.isPrimaryCta,
                      item.isAiMatch
                    )}
                  >
                    {Icon && (
                      <Icon
                        className={`h-4 w-4 shrink-0 text-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                          item.isAiMatch
                            ? "group-hover/aimatch:translate-x-0.5 group-hover/aimatch:-translate-y-0.5 group-hover/aimatch:scale-115 group-hover/aimatch:-rotate-12"
                            : ""
                        }`}
                      />
                    )}
                    <span className="hidden 2xl:inline">{item.label}</span>
                    <span className="2xl:hidden">{item.shortLabel}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right: Account Menu / Guest Buttons (Desktop) */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {platformUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  className="inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-[#041E42] px-4 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0"
                >
                  <UserCircle2 className="h-4 w-4 shrink-0 text-[#C69749]" />
                  <span className="max-w-[165px] truncate">
                    {platformUser.full_name || platformUser.email}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#C69749] transition-transform duration-200 ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountMenuOpen && (
                  <div className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-68 rounded-2xl border border-[#C69749]/60 bg-white p-2.5 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#041E42]">
                        {platformUser.full_name || "Works24 Account"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {platformUser.email}
                      </p>
                    </div>

                    {isCandidate && hasEmployer && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode =
                            activeMode === "EMPLOYER"
                              ? "CANDIDATE"
                              : "EMPLOYER";
                          setWorkspaceOverride(nextMode);
                          closeAllMenus();
                          router.push(
                            nextMode === "EMPLOYER"
                              ? "/employer/home"
                              : "/candidate/home"
                          );
                        }}
                        className="mt-1.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-[#FBF7F0] px-3 py-2.5 text-left text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:text-sm"
                      >
                        <ArrowLeftRight className="h-4 w-4 shrink-0" />
                        <span>
                          Switch to{" "}
                          {activeMode === "EMPLOYER"
                            ? "Candidate View"
                            : "Employer View"}
                        </span>
                      </button>
                    )}

                    {activeMode === "CANDIDATE" && (
                      <Link
                        href="/candidate/home"
                        onClick={closeAllMenus}
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#F6F7F9]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#B28336]" />
                        <span>Dashboard</span>
                      </Link>
                    )}

                    {activeMode === "EMPLOYER" && (
                      <Link
                        href="/employer/home"
                        onClick={closeAllMenus}
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#F6F7F9]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#B28336]" />
                        <span>Dashboard</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAuthMenuOpen((prev) => !prev)}
                    aria-expanded={authMenuOpen}
                    aria-haspopup="menu"
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#C69749] bg-white px-4.5 text-sm font-semibold text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 xl:text-[15px]"
                  >
                    <span>Log In / Sign Up</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#B28336] transition-transform duration-200 ${
                        authMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {authMenuOpen && (
                    <div
                      role="menu"
                      className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-80 rounded-2xl border border-[#C69749]/70 bg-white p-3 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                    >
                      <div className="rounded-xl border border-slate-100 bg-[#F6F7F9]/75 p-2.5">
                        <div className="flex items-center gap-2 px-1">
                          <UserCheck className="h-4 w-4 text-[#9A6F26]" />
                          <p className="text-xs font-semibold text-[#041E42]">
                            Job Seekers
                          </p>
                        </div>
                        <p className="mt-0.5 px-1 text-[11px] text-slate-500">
                          Apply to verified roles &amp; check resume fit
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          <Link
                            href="/login"
                            onClick={closeAllMenus}
                            className="flex items-center justify-center rounded-lg border border-[#C69749] bg-white py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
                          >
                            Log In
                          </Link>
                          <Link
                            href="/register/candidate"
                            onClick={closeAllMenus}
                            className="flex items-center justify-center rounded-lg bg-[#041E42] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
                          >
                            Sign Up
                          </Link>
                        </div>
                      </div>

                      <div className="mt-2 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0]/75 p-2.5">
                        <div className="flex items-center gap-2 px-1">
                          <Building2 className="h-4 w-4 text-[#9A6F26]" />
                          <p className="text-xs font-semibold text-[#041E42]">
                            Employers &amp; Agencies
                          </p>
                        </div>
                        <p className="mt-0.5 px-1 text-[11px] text-slate-600">
                          Post openings, screen applicants &amp; schedule
                          interviews
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          <Link
                            href="/login?role=employer"
                            onClick={closeAllMenus}
                            className="flex items-center justify-center rounded-lg border border-[#C69749] bg-white py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#F5ECD9] hover:text-[#041E42]"
                          >
                            Log In
                          </Link>
                          <Link
                            href="/register/employer"
                            onClick={closeAllMenus}
                            className="flex items-center justify-center rounded-lg bg-[#041E42] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
                          >
                            Sign Up
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    closeAllMenus();
                    setPostJobPromptOpen(true);
                  }}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 xl:text-[15px]"
                >
                  <Briefcase className="h-4 w-4 text-[#C69749]" />
                  <span>Post a Job</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => (mobileOpen ? closeMobileMenu() : openMobileMenu())}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-transform duration-150 active:scale-95 lg:hidden"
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
          <div
            className={`mx-auto max-w-7xl px-4 pb-4 transition-[opacity,transform] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
              mobileDrawerVisible
                ? "translate-y-0 opacity-100"
                : "-translate-y-2 opacity-0"
            }`}
          >
            <div className="rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-xl shadow-[#041E42]/10">
              {activeMode !== "GUEST" && (
                <div className="mb-4 space-y-1.5 border-b border-slate-100 pb-4">
                  {roleNavItems.map((item) => {
                    const active = isNavItemActive(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={`${item.href}-${item.label}`}
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`group/aimatch flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold transition-all duration-200 ${
                          item.isAiMatch
                            ? "border border-[#7E182B]/80 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] text-white shadow-[0_2px_0_0_#240208]"
                            : item.isPrimaryCta
                              ? "border border-[#C69749] bg-[#041E42] text-white"
                              : active
                                ? "bg-[#041E42] text-white"
                                : "text-[#041E42] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {Icon && (
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                                item.isAiMatch
                                  ? "text-white group-hover/aimatch:translate-x-0.5 group-hover/aimatch:-translate-y-0.5 group-hover/aimatch:scale-115 group-hover/aimatch:-rotate-12"
                                  : "text-[#B28336]"
                              }`}
                            />
                          )}
                          <span>{item.label}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Mobile Account / Auth Footer */}
              <div className="space-y-3">
                {platformUser ? (
                  <div className="space-y-2.5">
                    <div className="px-1">
                      <p className="truncate text-sm font-medium text-slate-600">
                        {platformUser.email}
                      </p>
                    </div>

                    {isCandidate && hasEmployer && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode =
                            activeMode === "EMPLOYER"
                              ? "CANDIDATE"
                              : "EMPLOYER";
                          setWorkspaceOverride(nextMode);
                          closeMobileMenu();
                          router.push(
                            nextMode === "EMPLOYER"
                              ? "/employer/home"
                              : "/candidate/home"
                          );
                        }}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-3 text-sm font-semibold text-[#9A6F26]"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                        <span>
                          Switch to{" "}
                          {activeMode === "EMPLOYER"
                            ? "Candidate View"
                            : "Employer View"}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm font-semibold text-red-700"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeMobileMenu();
                        setPostJobPromptOpen(true);
                      }}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126]"
                    >
                      <Briefcase className="h-4 w-4 text-[#C69749]" />
                      <span>Post a Job</span>
                    </button>

                    <div className="rounded-xl border border-[#C69749]/70 bg-[#FBF7F0]/60 p-3">
                      <p className="text-xs font-semibold text-[#041E42]">
                        Log In / Sign Up
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <Link
                          href="/login"
                          onClick={closeMobileMenu}
                          className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-xs font-semibold text-[#9A6F26]"
                        >
                          Candidate Log In
                        </Link>
                        <Link
                          href="/register/candidate"
                          onClick={closeMobileMenu}
                          className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-[#041E42]"
                        >
                          Candidate Sign Up
                        </Link>
                        <Link
                          href="/login?role=employer"
                          onClick={closeMobileMenu}
                          className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-xs font-semibold text-[#9A6F26]"
                        >
                          Employer Log In
                        </Link>
                        <Link
                          href="/register/employer"
                          onClick={closeMobileMenu}
                          className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-[#041E42]"
                        >
                          Employer Sign Up
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {mounted &&
        postJobPromptOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-job-prompt-title"
            onClick={() => setPostJobPromptOpen(false)}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-auth-enter w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-[#041E42]/25 sm:rounded-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749] shadow-[0_3px_0_0_#021126]">
                  <Building2 className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setPostJobPromptOpen(false)}
                  aria-label="Close prompt"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:border-[#C69749] hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                id="post-job-prompt-title"
                className="mt-4 text-lg font-semibold text-[#041E42] sm:text-xl"
              >
                Hire on Works24
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Create a free employer or recruitment agency account to publish
                openings, review ranked candidates, and schedule interviews.
              </p>

              <div className="mt-5 space-y-2.5">
                <Link
                  href="/register/employer"
                  onClick={() => setPostJobPromptOpen(false)}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] sm:text-sm"
                >
                  <span>Create Employer / Agency Account</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </Link>

                <Link
                  href="/login?role=employer"
                  onClick={() => setPostJobPromptOpen(false)}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#C69749] bg-[#FBF7F0] px-5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#F5ECD9] hover:text-[#041E42] sm:text-sm"
                >
                  Already have a hiring account? Log In
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}