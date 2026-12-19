"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Crown,
  Edit3,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldAlert,
  UserCheck,
  UserCircle2,
  Users,
  WandSparkles,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { NotificationBellDrawer } from "@/components/shared/notification-bell-drawer";
import { ProfileProgressRing } from "@/components/shared/profile-progress-ring";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";
import { ApiClientError, apiRequest } from "@/lib/api/client";
import type { HiringProfileResponse } from "@/types/employer";
import {
  hasUnsyncedLocalDraft,
  subscribeToDraftChanges,
} from "@/lib/utils/draft-storage";
import {
  clampProgress,
  computeEmployerCompletionPct,
  getProgressTone,
} from "@/lib/utils/profile-progress";

interface RoleNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon?: typeof WandSparkles;
  isPrimaryCta?: boolean;
  isAiMatch?: boolean;
  badgeCount?: number;
}

interface ShortcutItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

const CANDIDATE_BASE_NAV_ITEMS: RoleNavItem[] = [
  { href: "/candidate/home", label: "Dashboard", shortLabel: "Dashboard" },
  { href: "/jobs", label: "Browse Jobs", shortLabel: "Jobs" },
  {
    href: "/candidate/ai-match",
    label: "AI Match Jobs",
    shortLabel: "AI Match Jobs",
    icon: WandSparkles,
    isAiMatch: true,
  },
  { href: "/candidate/saved-jobs", label: "Saved Jobs", shortLabel: "Saved" },
  {
    href: "/candidate/applications",
    label: "My Applications",
    shortLabel: "Applied",
  },
  {
    href: "/candidate/drafts",
    label: "Drafts",
    shortLabel: "Drafts",
    icon: Edit3,
  },
  { href: "/candidate/cv-tools", label: "CV Tools", shortLabel: "CV Tools" },
];

const EMPLOYER_BASE_NAV_ITEMS: RoleNavItem[] = [
  { href: "/employer/home", label: "Dashboard", shortLabel: "Dashboard" },
  { href: "/employer/jobs", label: "My Jobs", shortLabel: "My Jobs" },
  {
    href: "/employer/drafts",
    label: "Drafts",
    shortLabel: "Drafts",
    icon: Edit3,
  },
  {
    href: "/employer/applicants",
    label: "Candidate Search",
    shortLabel: "Candidates",
  },
  { href: "/employer/team", label: "Hiring Team", shortLabel: "Team" },
  {
    href: "/employer/reports",
    label: "Reports",
    shortLabel: "Reports",
    icon: FileSpreadsheet,
  },
  {
    href: "/employer/jobs/new",
    label: "+ Post a Job",
    shortLabel: "+ Post a Job",
    isPrimaryCta: true,
  },
];

const CANDIDATE_BASE_SHORTCUTS: ShortcutItem[] = [
  { href: "/candidate/profile", label: "My Profile", icon: UserCircle2 },
  { href: "/candidate/home", label: "Dashboard", icon: LayoutDashboard },
  { href: "/candidate/drafts", label: "Saved Drafts", icon: Edit3 },
  { href: "/candidate/ai-match", label: "AI Match Jobs", icon: WandSparkles },
  { href: "/candidate/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { href: "/candidate/applications", label: "Applications", icon: FileText },
  { href: "/candidate/cv-tools", label: "CV Tools", icon: FileCheck2 },
  { href: "/candidate/visibility", label: "Privacy & Visibility", icon: Eye },
];

const EMPLOYER_BASE_SHORTCUTS: ShortcutItem[] = [
  { href: "/employer/profile", label: "Company Profile", icon: Building2 },
  { href: "/employer/home", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employer/drafts", label: "Saved Drafts", icon: Edit3 },
  { href: "/employer/jobs/new", label: "Post a Job", icon: PlusCircle },
  { href: "/employer/jobs", label: "My Jobs", icon: Briefcase },
  { href: "/employer/applicants", label: "Candidate Search", icon: Users },
  { href: "/employer/team", label: "Hiring Team", icon: UserCheck },
  { href: "/employer/reports", label: "Reports", icon: FileSpreadsheet },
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
  const [employerRegModalOpen, setEmployerRegModalOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);
  const [draftTick, setDraftTick] = useState(0);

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
    return subscribeToDraftChanges(() => setDraftTick((t) => t + 1));
  }, []);

  const isCandidate = Boolean(platformUser?.global_roles?.includes("CANDIDATE"));
  const hasEmployer = Boolean(platformUser?.companies?.length);

  const { data: candidateSnapshot } = useQuery({
    queryKey: ["navbar-candidate-profile", platformUser?.id],
    queryFn: () =>
      apiRequest<{
        completeness_score?: number;
        photo_url?: string | null;
        full_name?: string | null;
        profile_status?: "DRAFT" | "ACTIVE";
      }>("/platform/candidate/profile", { method: "GET" }),
    enabled: Boolean(platformUser && isCandidate),
    staleTime: 30_000,
  });

  const { data: employerSnapshot } = useQuery({
    queryKey: ["navbar-employer-profile", platformUser?.id, activeCompanyId],
    queryFn: () =>
      apiRequest<HiringProfileResponse>("/platform/employer/profile", {
        method: "GET",
      }),
    enabled: Boolean(platformUser && hasEmployer),
    staleTime: 30_000,
  });

  const { data: employerDraftJobs } = useQuery({
    queryKey: ["navbar-employer-draft-jobs", platformUser?.id, activeCompanyId],
    queryFn: () =>
      apiRequest<{ total: number }>(
        "/platform/employer/jobs?status=DRAFT&limit=1",
        { method: "GET" }
      ),
    enabled: Boolean(platformUser && hasEmployer),
    staleTime: 30_000,
  });

  const candidateDraftBadgeCount = useMemo(() => {
    if (!mounted || !platformUser) return 0;
    const serverDraft = candidateSnapshot?.profile_status === "DRAFT" ? 1 : 0;
    const localUnsynced = hasUnsyncedLocalDraft(
      "candidate_profile",
      platformUser.id,
      platformUser.email
    )
      ? 1
      : 0;
    return Math.max(serverDraft, localUnsynced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, platformUser, candidateSnapshot?.profile_status, draftTick]);

  const employerDraftBadgeCount = useMemo(() => {
    if (!mounted || !platformUser) return 0;
    const jobDrafts = employerDraftJobs?.total ?? 0;
    const profileDraft = employerSnapshot?.profile_status === "DRAFT" ? 1 : 0;
    const localUnsynced =
      hasUnsyncedLocalDraft(
        "employer_profile",
        activeCompanyId,
        platformUser.email
      ) ||
      hasUnsyncedLocalDraft(
        "employer_job",
        activeCompanyId,
        platformUser.email
      )
        ? 1
        : 0;
    return (
      jobDrafts +
      profileDraft +
      (jobDrafts === 0 && profileDraft === 0 ? localUnsynced : 0)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mounted,
    platformUser,
    activeCompanyId,
    employerDraftJobs?.total,
    employerSnapshot?.profile_status,
    draftTick,
  ]);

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

  const canSwitchRole = useMemo(() => {
    if (!platformUser) return false;
    if (activeMode === "CANDIDATE") return true;
    if (activeMode === "EMPLOYER") {
      if (platformUser.can_switch_to_candidate !== undefined) {
        return Boolean(platformUser.can_switch_to_candidate);
      }
      return isCandidate && !platformUser.is_company_recruiter;
    }
    return false;
  }, [platformUser, activeMode, isCandidate]);

  const roleNavItems = useMemo(() => {
    if (activeMode === "CANDIDATE") {
      return CANDIDATE_BASE_NAV_ITEMS.map((item) =>
        item.href === "/candidate/drafts"
          ? { ...item, badgeCount: candidateDraftBadgeCount }
          : item
      );
    }
    if (activeMode === "EMPLOYER") {
      return EMPLOYER_BASE_NAV_ITEMS.map((item) =>
        item.href === "/employer/drafts"
          ? { ...item, badgeCount: employerDraftBadgeCount }
          : item
      );
    }
    return [];
  }, [activeMode, candidateDraftBadgeCount, employerDraftBadgeCount]);

  const shortcuts = useMemo(() => {
    if (activeMode === "EMPLOYER") {
      return EMPLOYER_BASE_SHORTCUTS.map((sc) =>
        sc.href === "/employer/drafts"
          ? { ...sc, badgeCount: employerDraftBadgeCount }
          : sc
      );
    }
    return CANDIDATE_BASE_SHORTCUTS.map((sc) =>
      sc.href === "/candidate/drafts"
        ? { ...sc, badgeCount: candidateDraftBadgeCount }
        : sc
    );
  }, [activeMode, candidateDraftBadgeCount, employerDraftBadgeCount]);

  const closeAllMenus = () => {
    setAuthMenuOpen(false);
    setAccountMenuOpen(false);
  };

  const openMobileMenu = () => {
    if (drawerTimerRef.current) {
      clearTimeout(drawerTimerRef.current);
      drawerTimerRef.current = null;
    }
    closeAllMenus();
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
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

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
      if (
        err instanceof ApiClientError &&
        err.code === "EMPLOYER_REGISTRATION_REQUIRED"
      ) {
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
      return `group/aimatch inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-[13px] font-semibold text-white transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 2xl:gap-2 2xl:px-4 2xl:text-sm ${
        active
          ? "border-[#E5B869] bg-gradient-to-r from-[#6A1020] via-[#540B18] to-[#3E0610] shadow-[0_3px_0_0_#2A030A,0_0_0_2px_rgba(229,184,105,0.28)]"
          : "border-[#7E182B]/85 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] shadow-[0_3px_0_0_#2A030A] hover:border-[#E5B869] hover:from-[#6A1020] hover:via-[#540B18] hover:to-[#3E0610] hover:shadow-[0_6px_18px_-4px_rgba(88,13,26,0.5)]"
      }`;
    }

    if (isPrimaryCta) {
      return `inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] px-3 text-[13px] font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 2xl:px-4 2xl:text-sm ${
        active
          ? "bg-[#C69749] text-[#041E42] shadow-[0_3px_0_0_#7D591C]"
          : "bg-[#041E42] text-white shadow-[0_3px_0_0_#021126] hover:bg-[#0A2E5C]"
      }`;
    }

    return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-[13px] font-semibold transition-colors duration-200 2xl:px-3 2xl:text-sm ${
      active
        ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-2xs"
        : "text-[#041E42] hover:bg-white/90 hover:text-[#9A6F26]"
    }`;
  };

  const pricingBtnClass = (active: boolean, compact = false) =>
    `group/pricing inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border font-bold text-[#041E42] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 ${
      compact
        ? "h-10 px-3 text-xs sm:h-11 sm:px-3.5"
        : "h-11 gap-2 px-3.5 text-xs xl:px-4 2xl:text-sm"
    } ${
      active
        ? "border-[#041E42]/35 bg-gradient-to-r from-[#E8C077] via-[#D1A254] to-[#B58534] shadow-[0_3px_0_0_#7D591C,0_0_0_2px_rgba(198,151,73,0.45)]"
        : "border-[#E5C27D] bg-gradient-to-r from-[#DFB467] via-[#C69749] to-[#A97B2E] shadow-[0_3px_0_0_#7D591C] hover:border-[#F2D59B] hover:from-[#E8C077] hover:via-[#D1A254] hover:to-[#B58534] hover:shadow-[0_6px_18px_-4px_rgba(198,151,73,0.55)]"
    }`;

  const homeHref =
    activeMode === "CANDIDATE"
      ? "/candidate/home"
      : activeMode === "EMPLOYER"
        ? "/employer/home"
        : "/";

  const employerCompletionPct = useMemo(
    () => computeEmployerCompletionPct(employerSnapshot),
    [employerSnapshot]
  );

  const activeCompletionPct =
    activeMode === "EMPLOYER"
      ? employerCompletionPct
      : clampProgress(candidateSnapshot?.completeness_score);

  const activeProgressTone = useMemo(
    () => getProgressTone(activeCompletionPct),
    [activeCompletionPct]
  );

  const activeCompanyObj = useMemo(() => {
    if (!platformUser?.companies?.length) return null;
    return (
      platformUser.companies.find((c) => c.company_id === activeCompanyId) ??
      platformUser.companies[0]
    );
  }, [platformUser?.companies, activeCompanyId]);

  const displayName =
    activeMode === "EMPLOYER"
      ? employerSnapshot?.organisation_name ||
        activeCompanyObj?.company_name ||
        platformUser?.full_name ||
        "Employer"
      : candidateSnapshot?.full_name ||
        platformUser?.full_name ||
        platformUser?.email ||
        "Candidate";

  const avatarUrl =
    activeMode === "EMPLOYER"
      ? employerSnapshot?.logo_url
      : candidateSnapshot?.photo_url;

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "W2";

  const isFullComplete = activeCompletionPct >= 100;
  const pricingActive = isNavItemActive("/pricing");
  const bellPortal: "CANDIDATE" | "EMPLOYER" =
    activeMode === "EMPLOYER" ? "EMPLOYER" : "CANDIDATE";

  return (
    <>
      <header
        ref={navRef}
        className="relative z-40 w-full overflow-x-clip bg-transparent select-none"
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-18 sm:px-5 lg:h-20 lg:px-6 xl:gap-3 2xl:px-8">
          {/* Left: Brand Logo */}
          <Link
            href={homeHref}
            aria-label="Works24 Home"
            className="inline-flex h-10 shrink-0 items-center rounded-2xl border border-slate-200/90 bg-white px-2.5 py-1.5 shadow-[0_2px_0_0_rgba(4,30,66,0.06)] transition-colors duration-200 hover:border-[#C69749] sm:h-11 sm:px-3.5 lg:h-12 lg:px-4"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={180}
              height={50}
              quality={100}
              className="h-6.5 w-auto max-w-[116px] object-contain min-[380px]:h-7 min-[380px]:max-w-[136px] sm:h-8 sm:max-w-[160px] lg:h-9 lg:max-w-none"
              priority
            />
          </Link>

          {/* Center: Full Desktop Navigation (xl+ to prevent crowding on 1024px–1279px) */}
          {activeMode !== "GUEST" && (
            <nav
              key={activeMode}
              aria-label="Primary Navigation"
              className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex 2xl:gap-1.5"
            >
              {roleNavItems.map((item) => {
                const active = isNavItemActive(item.href);
                const Icon = item.icon;
                const alwaysFullLabel = item.isAiMatch || item.isPrimaryCta;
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
                        className={`h-4 w-4 shrink-0 ${
                          item.isAiMatch
                            ? "text-[#E5B869] animate-[wandFloat_2.6s_ease-in-out_infinite] motion-reduce:animate-none transition-transform duration-200 group-hover/aimatch:scale-115"
                            : "text-[#B28336]"
                        }`}
                      />
                    )}
                    {alwaysFullLabel ? (
                      <span>{item.label}</span>
                    ) : (
                      <>
                        <span className="hidden 2xl:inline">{item.label}</span>
                        <span className="2xl:hidden">{item.shortLabel}</span>
                      </>
                    )}
                    {typeof item.badgeCount === "number" &&
                      item.badgeCount > 0 && (
                        <span className="rounded-full bg-[#C69749] px-1.5 py-0.2 text-[10px] font-bold text-[#041E42] tabular-nums">
                          {item.badgeCount}
                        </span>
                      )}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right: Desktop Controls (xl+) */}
          <div className="hidden shrink-0 items-center gap-2 xl:flex 2xl:gap-2.5">
            <Link href="/pricing" className={pricingBtnClass(pricingActive)}>
              <Crown className="h-4 w-4 shrink-0 text-[#041E42] animate-[crownFloat_2.8s_ease-in-out_infinite] motion-reduce:animate-none transition-transform duration-200 group-hover/pricing:scale-115" />
              <span>Pricing Plans</span>
            </Link>

            {platformUser ? (
              <>
                <NotificationBellDrawer portal={bellPortal} />

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    aria-label="My Profile and Shortcuts"
                    className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl border px-2.5 text-xs font-semibold transition-colors duration-200 2xl:gap-2.5 2xl:px-3 2xl:text-sm ${
                      accountMenuOpen
                        ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42] shadow-sm"
                        : "border-slate-200/90 bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)] hover:border-[#C69749]"
                    }`}
                  >
                    <ProfileProgressRing
                      percentage={activeCompletionPct}
                      photoUrl={avatarUrl}
                      initials={initials}
                      altText={displayName}
                      size={34}
                      strokeWidth={3}
                    />

                    <span className="whitespace-nowrap">My Profile</span>

                    {activeCompletionPct > 0 && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums transition-colors duration-300 ${activeProgressTone.badgeClass}`}
                      >
                        {activeCompletionPct}%
                      </span>
                    )}

                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        accountMenuOpen ? "rotate-180 text-[#9A6F26]" : ""
                      }`}
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-84 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#C69749]/60 bg-white p-3.5 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.22)]"
                    >
                      <div className="rounded-xl border border-slate-100 bg-[#F6F7F9]/90 p-3">
                        <div className="flex items-center gap-3">
                          <ProfileProgressRing
                            percentage={activeCompletionPct}
                            photoUrl={avatarUrl}
                            initials={initials}
                            altText={displayName}
                            size={34}
                            strokeWidth={3}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#041E42]">
                              {displayName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {platformUser.email}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-slate-600">
                              {activeMode === "EMPLOYER"
                                ? "Hiring Profile"
                                : "Profile Completeness"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 tabular-nums ${activeProgressTone.textClass}`}
                            >
                              {isFullComplete && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              <span>{activeCompletionPct}%</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              style={{ width: `${activeCompletionPct}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${activeProgressTone.barClass}`}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="px-1 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                          Quick Shortcuts
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {shortcuts.map((sc) => {
                            const Icon = sc.icon;
                            const active = isNavItemActive(sc.href);
                            return (
                              <Link
                                key={sc.href}
                                href={sc.href}
                                onClick={closeAllMenus}
                                className={`flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                                  active
                                    ? "bg-[#041E42] text-white"
                                    : "bg-[#F6F7F9]/70 text-[#041E42] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <Icon
                                    className={`h-3.5 w-3.5 shrink-0 ${
                                      active ? "text-[#C69749]" : "text-[#B28336]"
                                    }`}
                                  />
                                  <span className="truncate">{sc.label}</span>
                                </span>
                                {typeof sc.badgeCount === "number" &&
                                  sc.badgeCount > 0 && (
                                    <span className="shrink-0 rounded-full bg-[#C69749] px-1.5 py-0.2 text-[10px] font-bold text-[#041E42]">
                                      {sc.badgeCount}
                                    </span>
                                  )}
                              </Link>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {canSwitchRole && (
                          <button
                            type="button"
                            onClick={handleRoleSwitch}
                            disabled={switchingRole}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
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
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                        >
                          <LogOut className="h-3.5 w-3.5 shrink-0" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAuthMenuOpen((prev) => !prev)}
                    aria-expanded={authMenuOpen}
                    aria-haspopup="menu"
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#C69749] bg-white px-4 text-sm font-semibold whitespace-nowrap text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-colors duration-200 hover:bg-[#FBF7F0] hover:text-[#041E42]"
                  >
                    <span>Log In / Sign Up</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#B28336] transition-transform duration-200 ${
                        authMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {authMenuOpen && (
                    <div
                      role="menu"
                      className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#C69749]/70 bg-white p-3 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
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
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-4.5 text-sm font-semibold whitespace-nowrap text-white shadow-[0_3px_0_0_#021126] transition-colors duration-200 hover:bg-[#0A2E5C]"
                >
                  <Briefcase className="h-4 w-4 shrink-0 text-[#C69749]" />
                  <span>Post a Job</span>
                </button>
              </>
            )}
          </div>

          {/* Right: Mobile & Tablet Controls (< xl) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 xl:hidden">
            {/* Show Pricing Plans pill in bar on tablet/small laptop (md–lg) */}
            <Link
              href="/pricing"
              className={`${pricingBtnClass(pricingActive, true)} hidden md:inline-flex`}
            >
              <Crown className="h-3.5 w-3.5 shrink-0 text-[#041E42] animate-[crownFloat_2.8s_ease-in-out_infinite] motion-reduce:animate-none sm:h-4 sm:w-4" />
              <span>Pricing Plans</span>
            </Link>

            {platformUser ? (
              <>
                <NotificationBellDrawer portal={bellPortal} />

                <button
                  type="button"
                  onClick={() =>
                    mobileOpen ? closeMobileMenu() : openMobileMenu()
                  }
                  aria-label="Open My Profile & Shortcuts"
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)] transition-colors hover:border-[#C69749] sm:h-11 sm:gap-2 sm:px-2.5"
                >
                  <ProfileProgressRing
                    percentage={activeCompletionPct}
                    photoUrl={avatarUrl}
                    initials={initials}
                    altText={displayName}
                    size={30}
                    strokeWidth={3}
                  />
                  <span className="hidden whitespace-nowrap font-semibold sm:inline">
                    My Profile
                  </span>
                  {activeCompletionPct > 0 && (
                    <span
                      className={`hidden rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors duration-300 min-[360px]:inline-block sm:text-[11px] ${activeProgressTone.badgeClass}`}
                    >
                      {activeCompletionPct}%
                    </span>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu();
                  setPostJobPromptOpen(true);
                }}
                className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold whitespace-nowrap text-white shadow-[0_2px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] sm:inline-flex sm:h-11"
              >
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                <span>Post a Job</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => (mobileOpen ? closeMobileMenu() : openMobileMenu())}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-transform duration-150 active:scale-95 sm:h-11 sm:w-11"
            >
              {mobileOpen ? (
                <X className="h-5 w-5 text-[#9A6F26]" />
              ) : (
                <Menu className="h-5 w-5 text-[#041E42]" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer (< xl) */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-16 bottom-0 z-50 sm:top-18 lg:top-20 xl:hidden">
            {/* Backdrop */}
            <div
              onClick={closeMobileMenu}
              className={`absolute inset-0 bg-[#041E42]/45 backdrop-blur-[2px] transition-opacity duration-240 ${
                mobileDrawerVisible ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Drawer Panel */}
            <div
              className={`relative mx-auto max-w-3xl px-3 pt-2 pb-4 transition-[opacity,transform] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-5 ${
                mobileDrawerVisible
                  ? "translate-y-0 opacity-100"
                  : "-translate-y-2 opacity-0"
              }`}
            >
              <div className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-2xl shadow-[#041E42]/18 sm:p-5">
                {platformUser && (
                  <div className="mb-4 rounded-xl border border-slate-100 bg-[#F6F7F9] p-3">
                    <div className="flex items-center gap-3">
                      <ProfileProgressRing
                        percentage={activeCompletionPct}
                        photoUrl={avatarUrl}
                        initials={initials}
                        altText={displayName}
                        size={38}
                        strokeWidth={3}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {platformUser.email}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums transition-colors duration-300 ${activeProgressTone.badgeClass}`}
                      >
                        {activeCompletionPct}%
                      </span>
                    </div>
                  </div>
                )}

                {activeMode !== "GUEST" && (
                  <>
                    {activeMode === "CANDIDATE" && (
                      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Link
                          href="/candidate/ai-match"
                          onClick={closeMobileMenu}
                          className="group/aimatch flex w-full items-center justify-center gap-2 rounded-xl border border-[#7E182B]/85 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] px-4 py-3 text-sm font-semibold text-white shadow-[0_3px_0_0_#2A030A]"
                        >
                          <WandSparkles className="h-4 w-4 shrink-0 text-[#E5B869] animate-[wandFloat_2.6s_ease-in-out_infinite] motion-reduce:animate-none" />
                          <span>AI Match Jobs</span>
                        </Link>

                        <Link
                          href="/jobs"
                          onClick={closeMobileMenu}
                          className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold ${
                            isNavItemActive("/jobs")
                              ? "bg-[#041E42] text-white"
                              : "border border-slate-200 bg-[#FBF7F0] text-[#041E42]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-[#B28336]" />
                            <span>Browse All Jobs</span>
                          </span>
                          <ArrowRight className="h-4 w-4 text-[#B28336]" />
                        </Link>
                      </div>
                    )}

                    <p className="px-1 pb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      All Shortcuts
                    </p>
                    <div className="mb-4 grid grid-cols-2 gap-1.5 border-b border-slate-100 pb-4 sm:grid-cols-3 md:grid-cols-4">
                      {shortcuts.map((sc) => {
                        const Icon = sc.icon;
                        const active = isNavItemActive(sc.href);
                        return (
                          <Link
                            key={sc.href}
                            href={sc.href}
                            onClick={closeMobileMenu}
                            className={`flex items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                              active
                                ? "bg-[#041E42] text-white"
                                : "bg-[#F6F7F9]/80 text-[#041E42] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <Icon
                                className={`h-4 w-4 shrink-0 ${
                                  active ? "text-[#C69749]" : "text-[#B28336]"
                                }`}
                              />
                              <span className="truncate">{sc.label}</span>
                            </span>
                            {typeof sc.badgeCount === "number" &&
                              sc.badgeCount > 0 && (
                                <span className="shrink-0 rounded-full bg-[#C69749] px-1.5 py-0.2 text-[10px] font-bold text-[#041E42]">
                                  {sc.badgeCount}
                                </span>
                              )}
                          </Link>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="space-y-2.5">
                  <Link
                    href="/pricing"
                    onClick={closeMobileMenu}
                    className={`${pricingBtnClass(pricingActive)} w-full justify-center md:hidden`}
                  >
                    <Crown className="h-4 w-4 shrink-0 text-[#041E42] animate-[crownFloat_2.8s_ease-in-out_infinite] motion-reduce:animate-none" />
                    <span>Pricing Plans</span>
                  </Link>

                  {platformUser ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                        className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm font-semibold text-red-700 ${
                          canSwitchRole ? "" : "sm:col-span-2"
                        }`}
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => {
                          closeMobileMenu();
                          setPostJobPromptOpen(true);
                        }}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-3 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] sm:hidden"
                      >
                        <Briefcase className="h-4 w-4 text-[#C69749]" />
                        <span>Post a Job</span>
                      </button>

                      <div className="rounded-xl border border-[#C69749]/70 bg-[#FBF7F0]/60 p-3">
                        <p className="text-xs font-semibold text-[#041E42]">
                          Log In / Sign Up
                        </p>
                        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <Link
                            href="/login"
                            onClick={closeMobileMenu}
                            className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-center text-xs font-semibold text-[#9A6F26]"
                          >
                            Candidate Log In
                          </Link>
                          <Link
                            href="/register/candidate"
                            onClick={closeMobileMenu}
                            className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-xs font-semibold text-[#041E42]"
                          >
                            Candidate Sign Up
                          </Link>
                          <Link
                            href="/login?role=employer"
                            onClick={closeMobileMenu}
                            className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-2.5 text-center text-xs font-semibold text-[#9A6F26]"
                          >
                            Employer Log In
                          </Link>
                          <Link
                            href="/register/employer"
                            onClick={closeMobileMenu}
                            className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-xs font-semibold text-[#041E42]"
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
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-colors duration-150 hover:bg-[#0A2E5C] sm:text-sm"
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
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-colors duration-150 hover:bg-[#0A2E5C]"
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