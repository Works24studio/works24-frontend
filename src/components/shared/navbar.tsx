"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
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
  type LucideIcon,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";

interface RoleNavItem {
  href: string;
  label: string;
  shortLabel: string;
  section: string;
  agencyOnly?: boolean;
}

interface ToolItem {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

const CANDIDATE_NAV_ITEMS: RoleNavItem[] = [
  {
    href: "/candidate/home",
    label: "Dashboard",
    shortLabel: "Home",
    section: "workspace",
  },
  {
    href: "/candidate/profile",
    label: "My Profile",
    shortLabel: "Profile",
    section: "workspace",
  },
  {
    href: "/candidate/cv-tools",
    label: "CV Tools",
    shortLabel: "CV Pulse",
    section: "workspace",
  },
  {
    href: "/candidate/applications",
    label: "My Applications",
    shortLabel: "Applied",
    section: "workspace",
  },
  {
    href: "/jobs",
    label: "Browse Jobs",
    shortLabel: "Jobs",
    section: "discovery",
  },
  {
    href: "/candidate/saved-jobs",
    label: "Saved Jobs",
    shortLabel: "Saved",
    section: "discovery",
  },
  {
    href: "/candidate/alerts",
    label: "Job Alerts",
    shortLabel: "Job Alerts",
    section: "discovery",
  },
];

const EMPLOYER_NAV_ITEMS: RoleNavItem[] = [
  {
    href: "/employer/home",
    label: "Dashboard",
    shortLabel: "Home",
    section: "hiring",
  },
  {
    href: "/employer/jobs",
    label: "My Jobs",
    shortLabel: "ATS",
    section: "hiring",
  },
  {
    href: "/employer/jobs/new",
    label: "Post New Job",
    shortLabel: "Post Job",
    section: "hiring",
  },
  {
    href: "/employer/profile",
    label: "My Profile",
    shortLabel: "Profile",
    section: "organization",
  },
  {
    href: "/employer/clients",
    label: "Clients Management",
    shortLabel: "Clients",
    section: "organization",
    agencyOnly: true,
  },
  {
    href: "/employer/team",
    label: "Hiring Team",
    shortLabel: "Team",
    section: "organization",
  },
];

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
    label: "Bullet Rewrites",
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
    label: "Matched Jobs",
    description: "Ranked roles scored by skills, tenure & fit",
    href: "/jobs?tab=matched",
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
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [toolsOpen, setToolsOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [registerMenuOpen, setRegisterMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [workspaceOverride, setWorkspaceOverride] = useState<
    "CANDIDATE" | "EMPLOYER" | null
  >(null);

  const { platformUser, platformRefreshToken, clearPlatformSession } =
    useAuthStore();

  const isCandidate = Boolean(
    platformUser?.global_roles?.includes("CANDIDATE")
  );
  const hasEmployer = Boolean(platformUser?.companies?.length);
  const isAgency = Boolean(
    platformUser?.companies?.some(
      (c) =>
        (c as { account_type?: string }).account_type === "RECRUITMENT_AGENCY"
    )
  );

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
    if (activeMode === "EMPLOYER") {
      return EMPLOYER_NAV_ITEMS.filter((item) => !item.agencyOnly || isAgency);
    }
    return [];
  }, [activeMode, isAgency]);

  const closeAllMenus = () => {
    setToolsOpen(false);
    setLoginMenuOpen(false);
    setRegisterMenuOpen(false);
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

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:px-4 xl:text-[15px] ${
      active
        ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.45)]"
        : "text-[#041E42] hover:bg-white/90 hover:text-[#9A6F26]"
    }`;

  const homeHref =
    activeMode === "CANDIDATE"
      ? "/candidate/home"
      : activeMode === "EMPLOYER"
        ? "/employer/home"
        : "/";

  return (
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

        {/* Center: Dynamic Role-Switched Navigation without Icons (Desktop) */}
        <nav
          key={activeMode}
          aria-label="Primary Navigation"
          className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both] hidden items-center gap-1 lg:flex xl:gap-1.5"
        >
          {activeMode !== "GUEST" ? (
            roleNavItems.map((item, idx) => {
              const active = isNavItemActive(item.href);
              const prevSection =
                idx > 0 ? roleNavItems[idx - 1].section : item.section;
              const showSectionDivider = idx > 0 && prevSection !== item.section;

              return (
                <div key={item.href} className="flex items-center">
                  {showSectionDivider && (
                    <span
                      aria-hidden="true"
                      className="mx-1.5 h-5 w-px bg-slate-300/80"
                    />
                  )}
                  <Link
                    href={item.href}
                    title={item.label}
                    className={navLinkClass(active)}
                  >
                    <span className="hidden xl:inline">{item.label}</span>
                    <span className="xl:hidden">{item.shortLabel}</span>
                  </Link>
                </div>
              );
            })
          ) : (
            <>
              <Link
                href="/candidate/cv-tools"
                className={navLinkClass(
                  pathname.startsWith("/candidate/cv-tools")
                )}
              >
                CV Tools
              </Link>

              <Link
                href="/about"
                className={navLinkClass(pathname === "/about")}
              >
                About Us
              </Link>

              {/* Guest Tools Dropdown */}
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 xl:text-[15px] ${
                    toolsOpen
                      ? "border border-[#C69749] bg-white text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.45)]"
                      : "text-[#041E42] hover:bg-white/90 hover:text-[#9A6F26]"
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
                    className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute left-1/2 mt-3 w-[390px] -translate-x-1/2 rounded-2xl border border-[#C69749]/70 bg-white p-2.5 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                  >
                    <div className="mb-1.5 flex items-center justify-between px-3 py-1.5">
                      <span className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
                        Works24 Career &amp; Match Tools
                      </span>
                      <span className="text-xs text-slate-400">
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
                                <p className="text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26]">
                                  {tool.label}
                                </p>
                                <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9A6F26]" />
                              </div>
                              <p className="mt-0.5 text-xs leading-snug text-slate-500">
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
                className={navLinkClass(pathname.startsWith("/jobs"))}
              >
                Find Jobs
              </Link>

              <Link
                href="/register/employer"
                className={navLinkClass(pathname.startsWith("/employer"))}
              >
                Post a Job
              </Link>
            </>
          )}
        </nav>

        {/* Right: Account Menu / Auth Actions (Desktop) */}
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
                          activeMode === "EMPLOYER" ? "CANDIDATE" : "EMPLOYER";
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
              {/* Log In Dropdown */}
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
                  className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4.5 text-sm font-semibold text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.4)] transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 xl:text-[15px]"
                >
                  <span>Log In</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#B28336] transition-transform duration-200 ${
                      loginMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {loginMenuOpen && (
                  <div
                    role="menu"
                    className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-68 rounded-2xl border border-[#C69749]/70 bg-white p-2 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                  >
                    <Link
                      href="/login"
                      onClick={closeAllMenus}
                      className="group flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26]">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26]">
                          Candidate Login
                        </p>
                        <p className="text-xs text-slate-500">
                          Job seeker sign in
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/login?role=employer"
                      onClick={closeAllMenus}
                      className="group mt-1 flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26]">
                          Employer Login
                        </p>
                        <p className="text-xs text-slate-500">
                          Employer &amp; agency sign in
                        </p>
                      </div>
                    </Link>
                  </div>
                )}
              </div>

              {/* Sign Up Dropdown */}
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
                  className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4.5 text-sm font-semibold text-white shadow-[0_3px_0_0_#021126] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 xl:text-[15px]"
                >
                  <span>Sign Up</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#C69749] transition-transform duration-200 ${
                      registerMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {registerMenuOpen && (
                  <div
                    role="menu"
                    className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 mt-2.5 w-68 rounded-2xl border border-[#C69749]/70 bg-white p-2 shadow-[0_18px_38px_-12px_rgba(4,30,66,0.2)]"
                  >
                    <Link
                      href="/register/candidate"
                      onClick={closeAllMenus}
                      className="group flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26]">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26]">
                          Candidate Register
                        </p>
                        <p className="text-xs text-slate-500">
                          Create job seeker account
                        </p>
                      </div>
                    </Link>

                    <Link
                      href="/register/employer"
                      onClick={closeAllMenus}
                      className="group mt-1 flex items-center gap-3 rounded-xl p-2.5 transition-all duration-150 hover:translate-x-0.5 hover:bg-[#FBF7F0]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-white text-[#9A6F26]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26]">
                          Employer Register
                        </p>
                        <p className="text-xs text-slate-500">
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

      {/* Smooth Mobile Drawer without Nav Icons */}
      {mobileOpen && (
        <div
          className={`mx-auto max-w-7xl px-4 pb-4 transition-[opacity,transform] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
            mobileDrawerVisible
              ? "translate-y-0 opacity-100"
              : "-translate-y-2 opacity-0"
          }`}
        >
          <div className="rounded-2xl border border-[#C69749]/60 bg-white p-4 shadow-xl shadow-[#041E42]/10">
            {activeMode !== "GUEST" ? (
              <div className="space-y-1">
                {roleNavItems.map((item) => {
                  const active = isNavItemActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobileMenu}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold transition-colors ${
                        active
                          ? "bg-[#041E42] text-white"
                          : "text-[#041E42] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                      }`}
                    >
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col space-y-1">
                <Link
                  href="/candidate/cv-tools"
                  onClick={closeMobileMenu}
                  className="rounded-xl px-3.5 py-3 text-base font-semibold text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                >
                  CV Tools
                </Link>

                <Link
                  href="/about"
                  onClick={closeMobileMenu}
                  className="rounded-xl px-3.5 py-3 text-base font-semibold text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                >
                  About Us
                </Link>

                <div>
                  <button
                    type="button"
                    onClick={() => setMobileToolsOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-3 text-base font-semibold text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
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
                          onClick={closeMobileMenu}
                          className="block rounded-lg px-3 py-2 text-sm font-medium text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                        >
                          {tool.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href="/jobs"
                  onClick={closeMobileMenu}
                  className="rounded-xl px-3.5 py-3 text-base font-semibold text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                >
                  Find Jobs
                </Link>

                <Link
                  href="/register/employer"
                  onClick={closeMobileMenu}
                  className="rounded-xl px-3.5 py-3 text-base font-semibold text-[#041E42] transition-colors hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                >
                  Post a Job
                </Link>
              </div>
            )}

            {/* Mobile Account / Auth Footer */}
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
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
                          activeMode === "EMPLOYER" ? "CANDIDATE" : "EMPLOYER";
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
                <>
                  <div>
                    <p className="mb-1.5 px-1 text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
                      Log In
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={closeMobileMenu}
                        className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-3 text-sm font-semibold text-[#9A6F26]"
                      >
                        Candidate Login
                      </Link>
                      <Link
                        href="/login?role=employer"
                        onClick={closeMobileMenu}
                        className="flex items-center justify-center rounded-xl border border-[#C69749] bg-white px-3 py-3 text-sm font-semibold text-[#9A6F26]"
                      >
                        Employer Login
                      </Link>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 px-1 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                      Sign Up
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/register/candidate"
                        onClick={closeMobileMenu}
                        className="flex items-center justify-center rounded-xl bg-[#041E42] px-3 py-3 text-sm font-semibold text-white"
                      >
                        Candidate Register
                      </Link>
                      <Link
                        href="/register/employer"
                        onClick={closeMobileMenu}
                        className="flex items-center justify-center rounded-xl bg-[#041E42] px-3 py-3 text-sm font-semibold text-white"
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