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
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldAlert,
  UserCheck,
  UserCircle2,
  WandSparkles,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";
import { ApiClientError } from "@/lib/api/client";
import { apiRequest } from "@/lib/api/client";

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
    href: "/candidate/cv-tools",
    label: "CV Tools",
    shortLabel: "CV Tools",
  },
  {
    href: "/candidate/reports",
    label: "Reports",
    shortLabel: "Reports",
    icon: FileSpreadsheet,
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
    href: "/employer/reports",
    label: "Reports",
    shortLabel: "Reports",
    icon: FileSpreadsheet,
  },
  {
    href: "/employer/jobs/new",
    label: "+ Post a Job",
    shortLabel: "+ Post",
    isPrimaryCta: true,
  },
];

function ProfileCompletionRing({
  percentage,
  photoUrl,
  initials,
}: {
  percentage: number;
  photoUrl?: string | null;
  initials: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const size = 34;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <span className="relative inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center">
      {/* MoM Item 7 & 16: Hide circular progress bar if progress is 0% */}
      {clamped > 0 && (
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#C69749"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        </svg>
      )}
      {photoUrl ? (
        <img
          src={photoUrl}
          alt="Profile"
          className="h-6 w-6 rounded-full object-cover"
        />
      ) : (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#041E42] text-[10px] font-bold text-[#C69749]">
          {initials}
        </span>
      )}
    </span>
  );
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mounted, setMounted] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [postJobPromptOpen, setPostJobPromptOpen] = useState(false);
  const [employerRegModalOpen, setEmployerRegModalOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);

  const {
    platformUser,
    platformRefreshToken,
    activePortal,
    activeCompanyId,
    setPlatformSession,
    setActivePortal,
    clearPlatformSession,
  } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isCandidate = Boolean(platformUser?.global_roles?.includes("CANDIDATE"));
  const hasEmployer = Boolean(platformUser?.companies?.length);

  // Live candidate profile completion & photo for Top-Bar Circular Progress Ring (MoM #7 & #16)
  const { data: candidateSnapshot } = useQuery({
    queryKey: ["navbar-candidate-profile", platformUser?.id],
    queryFn: () =>
      apiRequest<{
        completeness_score?: number;
        photo_url?: string | null;
        full_name?: string | null;
      }>("/platform/candidate/profile", { method: "GET" }),
    enabled: Boolean(platformUser && isCandidate),
    staleTime: 30_000,
  });

  const activeMode: "GUEST" | "CANDIDATE" | "EMPLOYER" = useMemo(() => {
    if (!platformUser) return "GUEST";
    if (pathname.startsWith("/employer") && hasEmployer) return "EMPLOYER";
    if (pathname.startsWith("/candidate") && isCandidate) return "CANDIDATE";
    if (activePortal === "EMPLOYER" && hasEmployer) return "EMPLOYER";
    if (activePortal === "CANDIDATE" && isCandidate) return "CANDIDATE";
    if (hasEmployer && !isCandidate) return "EMPLOYER";
    if (isCandidate) return "CANDIDATE";
    if (hasEmployer) return "EMPLOYER";
    return "GUEST";
  }, [platformUser, pathname, activePortal, hasEmployer, isCandidate]);

  // MoM Item 18 & 19: Determine if Role Switch button should be displayed
  const canSwitchRole = useMemo(() => {
    if (!platformUser) return false;
    if (activeMode === "CANDIDATE") {
      // Candidates can always click Role Switch (if not registered as Employer, opens MoM #20 modal)
      return true;
    }
    if (activeMode === "EMPLOYER") {
      // Recruiters registered via company email are restricted unless explicitly eligible
      if (platformUser.can_switch_to_candidate !== undefined) {
        return Boolean(platformUser.can_switch_to_candidate);
      }
      return isCandidate && !platformUser.is_company_recruiter;
    }
    return false;
  }, [platformUser, activeMode, isCandidate]);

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
        setEmployerRegModalOpen(false);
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

  const handleRoleSwitch = async () => {
    if (!platformUser || switchingRole) return;
    closeAllMenus();
    closeMobileMenu();

    const targetRole = activeMode === "EMPLOYER" ? "CANDIDATE" : "EMPLOYER";

    // MoM Item 20: If Employee is not registered as an Employer, show exact prompt instead of redirecting
    if (targetRole === "EMPLOYER" && !hasEmployer) {
      setEmployerRegModalOpen(true);
      return;
    }

    setSwitchingRole(true);
    try {
      const res = await platformAuthApi.switchRole({
        target_role: targetRole,
        company_id: targetRole === "EMPLOYER" ? activeCompanyId : null,
      });
      setPlatformSession({
        accessToken: res.access_token,
        refreshToken: res.refresh_token,
        user: res.user,
        primaryPortal: targetRole,
        activeCompanyId: res.active_company_id ?? activeCompanyId,
      });
      router.push(
        res.next_route ||
          (targetRole === "EMPLOYER" ? "/employer/home" : "/candidate/home")
      );
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "EMPLOYER_REGISTRATION_REQUIRED") {
        setEmployerRegModalOpen(true);
      } else {
        setActivePortal(targetRole);
        router.push(
          targetRole === "EMPLOYER" ? "/employer/home" : "/candidate/home"
        );
      }
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleLogout = async () => {
    closeAllMenus();
    closeMobileMenu();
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
      return `group/aimatch relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-sm font-semibold text-white transition-[background-color,border-color,box-shadow,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:from-[#6D1121] hover:to-[#4B0814] active:translate-y-0 xl:px-3.5 xl:text-[14px] ${
        active
          ? "border-[#E5B869] bg-gradient-to-r from-[#6A1020] via-[#540B18] to-[#3E0610] shadow-[0_3px_0_0_#2A030A,0_0_0_2px_rgba(229,184,105,0.28)]"
          : "border-[#7E182B]/80 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] shadow-[0_2px_0_0_#240208] hover:border-[#C69749]/80 hover:shadow-[0_6px_16px_-4px_rgba(88,13,26,0.55)]"
      }`;
    }

    if (isPrimaryCta) {
      return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] px-3.5 py-2 text-sm font-semibold transition-[color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-4 xl:text-[14px] ${
        active
          ? "bg-[#C69749] text-[#041E42] shadow-[0_2px_0_0_#9A6F26]"
          : "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126] hover:bg-[#0A2E5C]"
      }`;
    }

    return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-3 xl:text-[14px] ${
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

  const completionPct = candidateSnapshot?.completeness_score ?? 0;
  const displayName =
    candidateSnapshot?.full_name ||
    platformUser?.full_name ||
    platformUser?.email ||
    "User";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const myProfileHref =
    activeMode === "EMPLOYER" ? "/employer/profile" : "/candidate/profile";

  return (
    <>
      <header
        ref={navRef}
        className="relative z-40 w-full bg-transparent select-none"
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-2.5 px-4 sm:h-24 sm:px-6 lg:px-8">
          {/* Left: Upgraded Larger & Crisper Works24 Logo (MoM #13) */}
          <Link
            href={homeHref}
            aria-label="Works24 Home"
            className="group inline-flex shrink-0 items-center rounded-2xl border border-slate-200/90 bg-white px-4 py-2 shadow-[0_3px_0_0_rgba(4,30,66,0.08)] transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] active:translate-y-0 sm:px-4.5 sm:py-2.5"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={236}
              height={66}
              quality={100}
              className="h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02] sm:h-12 lg:h-14"
              priority
            />
          </Link>

          {/* Center: Role Navigation Links */}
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
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                          item.isAiMatch
                            ? "text-white group-hover/aimatch:translate-x-0.5 group-hover/aimatch:-translate-y-0.5 group-hover/aimatch:scale-115 group-hover/aimatch:-rotate-12"
                            : "text-[#B28336]"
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

          {/* Right: Top Profile Button + Role Switch + Account Menu / Public Pricing & Auth (Desktop) */}
          <div className="hidden items-center gap-2 lg:flex">
            {platformUser ? (
              <>
                {/* MoM #18 & #19: Direct Role Switch Button */}
                {canSwitchRole && (
                  <button
                    type="button"
                    onClick={handleRoleSwitch}
                    disabled={switchingRole}
                    title={
                      activeMode === "EMPLOYER"
                        ? "Switch to Candidate Mode"
                        : "Switch to Employer Mode"
                    }
                    className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 text-xs font-bold text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#C69749] hover:text-[#041E42] disabled:opacity-60 xl:text-sm"
                  >
                    <ArrowLeftRight className="h-4 w-4 shrink-0" />
                    <span>
                      {activeMode === "EMPLOYER"
                        ? "Employee Mode"
                        : "Employer Mode"}
                    </span>
                  </button>
                )}

                {/* MoM #7 & #16: Top My Profile Button with Circular Progress Indicator (hidden at 0%) */}
                <Link
                  href={myProfileHref}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all hover:-translate-y-0.5 xl:text-sm ${
                    isNavItemActive(myProfileHref)
                      ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42] shadow-[0_2px_0_0_rgba(198,151,73,0.45)]"
                      : "border-slate-200 bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)] hover:border-[#C69749]"
                  }`}
                >
                  <ProfileCompletionRing
                    percentage={activeMode === "CANDIDATE" ? completionPct : 0}
                    photoUrl={
                      activeMode === "CANDIDATE"
                        ? candidateSnapshot?.photo_url
                        : null
                    }
                    initials={initials}
                  />
                  <span>My Profile</span>
                  {activeMode === "CANDIDATE" && completionPct > 0 && (
                    <span className="rounded-md bg-[#041E42] px-1.5 py-0.5 text-[11px] font-extrabold text-[#C69749]">
                      {completionPct}%
                    </span>
                  )}
                </Link>

                {/* Account Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-label="Account Menu"
                    className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0"
                  >
                    <UserCircle2 className="h-4 w-4 shrink-0 text-[#C69749]" />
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
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {platformUser.email}
                        </p>
                      </div>

                      <Link
                        href={myProfileHref}
                        onClick={closeAllMenus}
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#F6F7F9]"
                      >
                        <UserCircle2 className="h-4 w-4 text-[#B28336]" />
                        <span>My Profile</span>
                      </Link>

                      <Link
                        href={
                          activeMode === "EMPLOYER"
                            ? "/employer/home"
                            : "/candidate/home"
                        }
                        onClick={closeAllMenus}
                        className="mt-0.5 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#F6F7F9]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#B28336]" />
                        <span>Dashboard</span>
                      </Link>

                      {canSwitchRole && (
                        <button
                          type="button"
                          onClick={handleRoleSwitch}
                          className="mt-1.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-[#FBF7F0] px-3 py-2.5 text-left text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:text-sm"
                        >
                          <ArrowLeftRight className="h-4 w-4 shrink-0" />
                          <span>
                            Switch to{" "}
                            {activeMode === "EMPLOYER"
                              ? "Employee View"
                              : "Employer View"}
                          </span>
                        </button>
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
              </>
            ) : (
              <>
                {/* MoM #14: Public Pricing Plans Button Visible Before Login */}
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)] transition-[color,border-color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#9A6F26] active:translate-y-0 xl:text-[15px]"
                >
                  <CreditCard className="h-4 w-4 text-[#B28336]" />
                  <span>Pricing Plans</span>
                </Link>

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

          {/* Mobile Controls: Top Profile Ring + Menu Trigger */}
          <div className="flex items-center gap-2 lg:hidden">
            {platformUser && (
              <Link
                href={myProfileHref}
                aria-label="My Profile"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)]"
              >
                <ProfileCompletionRing
                  percentage={activeMode === "CANDIDATE" ? completionPct : 0}
                  photoUrl={
                    activeMode === "CANDIDATE"
                      ? candidateSnapshot?.photo_url
                      : null
                  }
                  initials={initials}
                />
                {activeMode === "CANDIDATE" && completionPct > 0 && (
                  <span className="text-[11px] font-extrabold text-[#9A6F26]">
                    {completionPct}%
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() => (mobileOpen ? closeMobileMenu() : openMobileMenu())}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-transform duration-150 active:scale-95"
            >
              {mobileOpen ? (
                <X className="h-5 w-5 text-[#9A6F26]" />
              ) : (
                <Menu className="h-5 w-5 text-[#041E42]" />
              )}
            </button>
          </div>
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
                  <Link
                    href={myProfileHref}
                    onClick={closeMobileMenu}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold transition-all duration-200 ${
                      isNavItemActive(myProfileHref)
                        ? "bg-[#041E42] text-white"
                        : "text-[#041E42] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <UserCircle2 className="h-4 w-4 text-[#B28336]" />
                      <span>My Profile</span>
                    </span>
                    {activeMode === "CANDIDATE" && completionPct > 0 && (
                      <span className="rounded-md bg-[#FBF7F0] px-2 py-0.5 text-xs font-extrabold text-[#9A6F26]">
                        {completionPct}%
                      </span>
                    )}
                  </Link>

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

                    {canSwitchRole && (
                      <button
                        type="button"
                        onClick={handleRoleSwitch}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-3 text-sm font-semibold text-[#9A6F26]"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                        <span>
                          Switch to{" "}
                          {activeMode === "EMPLOYER"
                            ? "Employee Mode"
                            : "Employer Mode"}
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
                    <Link
                      href="/pricing"
                      onClick={closeMobileMenu}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-3 text-sm font-semibold text-[#9A6F26]"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Pricing Plans</span>
                    </Link>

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

      {/* Post a Job Guest Modal */}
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

      {/* MoM Item 20: Employer Registration Validation Modal (No Auto-Redirect to Employee Page) */}
      {mounted &&
        employerRegModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="employer-reg-required-title"
            onClick={() => setEmployerRegModalOpen(false)}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-auth-enter w-full max-w-md rounded-t-3xl border border-[#C69749]/70 bg-white p-5 shadow-2xl shadow-[#041E42]/25 sm:rounded-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749] shadow-[0_3px_0_0_#021126]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setEmployerRegModalOpen(false)}
                  aria-label="Close modal"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:border-[#C69749] hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                id="employer-reg-required-title"
                className="mt-4 text-lg font-bold text-[#041E42] sm:text-xl"
              >
                Employer Registration Required
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                You are not registered as an Employer. Please complete Employer
                Registration to access this section.
              </p>

              <div className="mt-5 space-y-2.5">
                <Link
                  href="/register/employer"
                  onClick={() => setEmployerRegModalOpen(false)}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C]"
                >
                  <span>Complete Employer Registration</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </Link>

                <button
                  type="button"
                  onClick={() => setEmployerRegModalOpen(false)}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Stay in Employee Mode
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}