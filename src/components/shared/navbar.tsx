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
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";
import { ApiClientError, apiRequest } from "@/lib/api/client";
import type { HiringProfileResponse } from "@/types/employer";
import {
  hasUnsyncedLocalDraft,
  subscribeToDraftChanges,
} from "@/lib/utils/draft-storage";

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
    shortLabel: "AI Match Jobs",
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
    href: "/candidate/drafts",
    label: "Drafts",
    shortLabel: "Drafts",
    icon: Edit3,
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

const EMPLOYER_BASE_NAV_ITEMS: RoleNavItem[] = [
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
  { href: "/candidate/reports", label: "Reports", icon: FileSpreadsheet },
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

interface ProgressTone {
  stroke: string;
  barClass: string;
  badgeClass: string;
  textClass: string;
}

function getProgressTone(percentage: number): ProgressTone {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  if (clamped >= 100) {
    return {
      stroke: "#16A34A",
      barClass: "bg-emerald-600",
      badgeClass: "bg-emerald-600 text-white",
      textClass: "text-emerald-700",
    };
  }
  if (clamped >= 70) {
    return {
      stroke: "#C69749",
      barClass: "bg-[#C69749]",
      badgeClass: "bg-[#041E42] text-[#C69749]",
      textClass: "text-[#9A6F26]",
    };
  }
  if (clamped >= 40) {
    return {
      stroke: "#F59E0B",
      barClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      textClass: "text-amber-700",
    };
  }
  if (clamped > 0) {
    return {
      stroke: "#EF4444",
      barClass: "bg-red-500",
      badgeClass: "bg-red-50 text-red-700 ring-1 ring-red-200",
      textClass: "text-red-700",
    };
  }
  return {
    stroke: "#CBD5E1",
    barClass: "bg-slate-300",
    badgeClass: "bg-slate-100 text-slate-600",
    textClass: "text-slate-500",
  };
}

function computeEmployerCompletionPct(
  profile?: Partial<HiringProfileResponse> | null
): number {
  if (!profile) return 0;

  let score = 0;

  // Required core fields (70 pts)
  if (profile.representative_name?.trim()) score += 8;
  if (profile.representative_job_title?.trim()) score += 7;
  if (profile.work_email?.trim()) score += 10;
  if (profile.mobile_number?.trim()) score += 8;
  if (profile.organisation_name?.trim()) score += 10;
  if (profile.city?.trim()) score += 7;
  if (profile.industries && profile.industries.length > 0) score += 7;
  if (profile.account_type === "RECRUITMENT_AGENCY") {
    if (profile.recruitment_services && profile.recruitment_services.length > 0) {
      score += 8;
    }
  } else {
    if (profile.company_size?.trim()) score += 8;
  }
  if (profile.is_authorized) score += 5;

  // Optional enrichment fields (30 pts)
  if (profile.logo_url?.trim()) score += 10;
  if (profile.about?.trim()) score += 8;
  if (profile.website?.trim()) score += 6;
  if (profile.linkedin_url?.trim()) score += 6;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function ProfileCompletionRing({
  percentage,
  photoUrl,
  initials,
  altText,
}: {
  percentage: number;
  photoUrl?: string | null;
  initials: string;
  altText: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const size = 34;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = getProgressTone(clamped);

  return (
    <span className="relative inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center">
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
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        )}
      </svg>

      {photoUrl && !imgFailed ? (
        <img
          src={photoUrl}
          alt={altText}
          onError={() => setImgFailed(true)}
          className="h-6 w-6 rounded-full border border-slate-100 bg-white object-cover"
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

  // Live candidate profile completion & draft status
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

  // Live employer profile & draft jobs count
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
        {
          method: "GET",
        }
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
      return `group/aimatch inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 text-[13px] font-semibold text-white transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-4 xl:text-sm ${
        active
          ? "border-[#E5B869] bg-gradient-to-r from-[#6A1020] via-[#540B18] to-[#3E0610] shadow-[0_3px_0_0_#2A030A,0_0_0_2px_rgba(229,184,105,0.28)]"
          : "border-[#7E182B]/85 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] shadow-[0_3px_0_0_#2A030A] hover:border-[#E5B869] hover:from-[#6A1020] hover:via-[#540B18] hover:to-[#3E0610] hover:shadow-[0_6px_18px_-4px_rgba(88,13,26,0.5)]"
      }`;
    }

    if (isPrimaryCta) {
      return `inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] px-3.5 text-[13px] font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 xl:px-4 xl:text-sm ${
        active
          ? "bg-[#C69749] text-[#041E42] shadow-[0_3px_0_0_#7D591C]"
          : "bg-[#041E42] text-white shadow-[0_3px_0_0_#021126] hover:bg-[#0A2E5C]"
      }`;
    }

    return `inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-[13px] font-semibold transition-colors duration-200 xl:px-2.5 xl:text-sm ${
      active
        ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-2xs"
        : "text-[#041E42] hover:bg-white/90 hover:text-[#9A6F26]"
    }`;
  };

  const pricingBtnClass = (active: boolean) =>
    `group/pricing inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-xs font-bold text-[#041E42] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:text-sm ${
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
      : Math.max(
          0,
          Math.min(100, Math.round(candidateSnapshot?.completeness_score ?? 0))
        );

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

  return (
    <>
      <header
        ref={navRef}
        className="relative z-40 w-full bg-transparent select-none"
      >
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-2 px-4 sm:h-20 sm:px-6 lg:px-8">
          {/* Left: Works24 Brand Logo */}
          <Link
            href={homeHref}
            aria-label="Works24 Home"
            className="inline-flex h-11 shrink-0 items-center rounded-2xl border border-slate-200/90 bg-white px-3.5 py-1.5 shadow-[0_2px_0_0_rgba(4,30,66,0.06)] transition-colors duration-200 hover:border-[#C69749] sm:h-12 sm:px-4"
          >
            <Image
              src="/images/logo.png"
              alt="Works24"
              width={180}
              height={50}
              quality={100}
              className="h-8 w-auto object-contain sm:h-9"
              priority
            />
          </Link>

          {/* Center: Role Navigation Links (AI Match Jobs always renders as a full button) */}
          {activeMode !== "GUEST" && (
            <nav
              key={activeMode}
              aria-label="Primary Navigation"
              className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex xl:gap-1"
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

          {/* Right: Gold Pricing Plans + My Profile (Logged In) OR Gold Pricing Plans + Guest Controls */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            {/* Gold Pricing Plans Full Button — Always visible (both Logged In & Guest) */}
            <Link href="/pricing" className={pricingBtnClass(pricingActive)}>
              <Crown className="h-4 w-4 shrink-0 text-[#041E42] animate-[crownFloat_2.8s_ease-in-out_infinite] motion-reduce:animate-none transition-transform duration-200 group-hover/pricing:scale-115" />
              <span>Pricing Plans</span>
            </Link>

            {platformUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="My Profile and Shortcuts"
                  className={`inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 text-xs font-semibold transition-colors duration-200 xl:text-sm ${
                    accountMenuOpen
                      ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42] shadow-sm"
                      : "border-slate-200/90 bg-white text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)] hover:border-[#C69749]"
                  }`}
                >
                  <ProfileCompletionRing
                    percentage={activeCompletionPct}
                    photoUrl={avatarUrl}
                    initials={initials}
                    altText={displayName}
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
                        <ProfileCompletionRing
                          percentage={activeCompletionPct}
                          photoUrl={avatarUrl}
                          initials={initials}
                          altText={displayName}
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
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-4.5 text-sm font-semibold whitespace-nowrap text-white shadow-[0_3px_0_0_#021126] transition-colors duration-200 hover:bg-[#0A2E5C]"
                >
                  <Briefcase className="h-4 w-4 shrink-0 text-[#C69749]" />
                  <span>Post a Job</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            {platformUser && (
              <button
                type="button"
                onClick={() =>
                  mobileOpen ? closeMobileMenu() : openMobileMenu()
                }
                aria-label="Open My Profile & Shortcuts"
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-[#041E42] shadow-[0_2px_0_0_rgba(4,30,66,0.06)]"
              >
                <ProfileCompletionRing
                  percentage={activeCompletionPct}
                  photoUrl={avatarUrl}
                  initials={initials}
                  altText={displayName}
                />
                {activeCompletionPct > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums transition-colors duration-300 ${activeProgressTone.badgeClass}`}
                  >
                    {activeCompletionPct}%
                  </span>
                )}
              </button>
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

        {/* Mobile & Tablet Drawer */}
        {mobileOpen && (
          <div
            className={`mx-auto max-w-7xl px-4 pb-4 transition-[opacity,transform] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
              mobileDrawerVisible
                ? "translate-y-0 opacity-100"
                : "-translate-y-2 opacity-0"
            }`}
          >
            <div className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-xl shadow-[#041E42]/10">
              {platformUser && (
                <div className="mb-4 rounded-xl border border-slate-100 bg-[#F6F7F9] p-3">
                  <div className="flex items-center gap-3">
                    <ProfileCompletionRing
                      percentage={activeCompletionPct}
                      photoUrl={avatarUrl}
                      initials={initials}
                      altText={displayName}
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
                    <div className="mb-3 space-y-2">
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
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                          isNavItemActive("/jobs")
                            ? "bg-[#041E42] text-white"
                            : "bg-[#FBF7F0] text-[#041E42]"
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

                  <p className="px-1 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    All Shortcuts
                  </p>
                  <div className="mb-4 grid grid-cols-2 gap-1.5 border-b border-slate-100 pb-4">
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
                {/* Gold Pricing Plans Full Button — Mobile Drawer (Logged In & Guest) */}
                <Link
                  href="/pricing"
                  onClick={closeMobileMenu}
                  className={`${pricingBtnClass(pricingActive)} w-full justify-center`}
                >
                  <Crown className="h-4 w-4 shrink-0 text-[#041E42] animate-[crownFloat_2.8s_ease-in-out_infinite] motion-reduce:animate-none" />
                  <span>Pricing Plans</span>
                </Link>

                {platformUser ? (
                  <>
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
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      suppressHydrationWarning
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

      {/* Employer Registration Validation Modal */}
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