"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Bookmark,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Coins,
  Edit3,
  Eye,
  FileCheck2,
  FilePenLine,
  FileSpreadsheet,
  Headphones,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  OrbitIcon,
  Search,
  UserCog,
  X,
} from "lucide-react";
import { NotificationBellDrawer } from "@/components/shared/notification-bell-drawer";
import { CandidateGuard } from "@/components/shared/route-guards";
import { SupportWidgetModal } from "@/components/shared/support-widget-modal";
import { ReplayTourButton, TourProvider } from "@/components/shared/tour-provider";
import { platformAuthApi } from "@/lib/api/auth";
import { apiRequest } from "@/lib/api/client";
import {
  hasUnsyncedLocalDraft,
  subscribeToDraftChanges,
} from "@/lib/utils/draft-storage";
import { useAuthStore } from "@/store/auth-store";

interface CandidateNavItem {
  href: string;
  label: string;
  shortLabel: string;
  section: "workspace" | "discovery";
  icon: typeof LayoutDashboard;
  tourId?: string;
  badgeCount?: number;
}

const BASE_NAV_ITEMS: CandidateNavItem[] = [
  {
    href: "/candidate/home",
    label: "Dashboard",
    shortLabel: "Home",
    section: "workspace",
    icon: LayoutDashboard,
    tourId: "cand-nav-dashboard",
  },
  {
    href: "/candidate/profile",
    label: "My Profile",
    shortLabel: "Profile",
    section: "workspace",
    icon: UserCog,
    tourId: "cand-nav-profile",
  },
  {
    href: "/candidate/drafts",
    label: "Saved Drafts",
    shortLabel: "Drafts",
    section: "workspace",
    icon: Edit3,
  },
  {
    href: "/candidate/cv-tools",
    label: "CV Tools & Sync",
    shortLabel: "CV Sync",
    section: "workspace",
    icon: FileCheck2,
    tourId: "cand-nav-cv-tools",
  },
  {
    href: "/candidate/cv-builder",
    label: "Design Your CV",
    shortLabel: "Design CV",
    section: "workspace",
    icon: FilePenLine,
    tourId: "cand-nav-cv-builder",
  },
  {
    href: "/candidate/applications",
    label: "My Applications",
    shortLabel: "Applied",
    section: "workspace",
    icon: Briefcase,
  },
  {
    href: "/candidate/reports",
    label: "Reports & Analytics",
    shortLabel: "Reports",
    section: "workspace",
    icon: FileSpreadsheet,
  },
  {
    href: "/jobs",
    label: "Browse Jobs",
    shortLabel: "Jobs",
    section: "discovery",
    icon: Search,
  },
  {
    href: "/candidate/ai-match",
    label: "AI Match Jobs",
    shortLabel: "AI Jobs",
    section: "discovery",
    icon: OrbitIcon,
    tourId: "cand-nav-ai-match",
  },
  {
    href: "/candidate/saved-jobs",
    label: "Saved Jobs",
    shortLabel: "Saved",
    section: "discovery",
    icon: Bookmark,
  },
  {
    href: "/candidate/alerts",
    label: "Job Alerts",
    shortLabel: "Job Alerts",
    section: "discovery",
    icon: Bell,
  },
  {
    href: "/candidate/visibility",
    label: "Privacy Settings",
    shortLabel: "Privacy",
    section: "discovery",
    icon: Eye,
  },
  {
    href: "/platform/support",
    label: "Help & Support",
    shortLabel: "Help",
    section: "discovery",
    icon: Headphones,
  },
];

function isCandidateNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function CandidateShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [draftTick, setDraftTick] = useState(0);

  const { platformUser, platformRefreshToken, clearPlatformSession } =
    useAuthStore();

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    return subscribeToDraftChanges(() => setDraftTick((t) => t + 1));
  }, []);

  const { data: profileMeta } = useQuery({
    queryKey: ["shell-candidate-profile-status", platformUser?.id],
    queryFn: () =>
      apiRequest<{ profile_status?: "DRAFT" | "ACTIVE" }>(
        "/platform/candidate/profile",
        { method: "GET" }
      ),
    enabled: Boolean(platformUser),
    staleTime: 30_000,
  });

  const { data: coinData } = useQuery({
    queryKey: ["candidate-coin-packs"],
    queryFn: () =>
      apiRequest<{ balance: number }>("/platform/coins/packs", {
        method: "GET",
      }),
    enabled: Boolean(platformUser),
    staleTime: 30_000,
  });

  const draftBadgeCount = useMemo(() => {
    const serverDraft = profileMeta?.profile_status === "DRAFT" ? 1 : 0;
    const localUnsynced = hasUnsyncedLocalDraft(
      "candidate_profile",
      platformUser?.id,
      platformUser?.email
    )
      ? 1
      : 0;
    return Math.max(serverDraft, localUnsynced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    profileMeta?.profile_status,
    platformUser?.id,
    platformUser?.email,
    draftTick,
  ]);

  const navItems = useMemo(
    () =>
      BASE_NAV_ITEMS.map((item) =>
        item.href === "/candidate/drafts"
          ? { ...item, badgeCount: draftBadgeCount }
          : item
      ),
    [draftBadgeCount]
  );

  const activeItem =
    navItems.find((item) => isCandidateNavActive(pathname, item.href)) ??
    navItems[0];

  const handleLogout = async () => {
    setMobileDrawerOpen(false);
    try {
      if (platformRefreshToken) {
        await platformAuthApi.logout(platformRefreshToken);
      }
    } finally {
      clearPlatformSession();
      router.push("/");
    }
  };

  const renderSidebarLinks = (isCollapsed: boolean, isMobile = false) => {
    const workspaceLinks = navItems.filter((i) => i.section === "workspace");
    const discoveryLinks = navItems.filter((i) => i.section === "discovery");

    const renderGroup = (title: string, items: CandidateNavItem[]) => (
      <div>
        {!isCollapsed && (
          <p className="mb-2 px-3 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            {title}
          </p>
        )}
        <div className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isCandidateNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-tour={!isMobile ? item.tourId : undefined}
                title={isCollapsed ? item.label : undefined}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isCollapsed ? "justify-center" : ""
                } ${
                  active
                    ? "bg-white text-[#041E42] shadow-[0_3px_0_0_rgba(198,151,73,0.45)]"
                    : "text-slate-200 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      active
                        ? "text-[#B28336]"
                        : "text-slate-300 group-hover:text-[#C69749]"
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>

                {!isCollapsed &&
                  typeof item.badgeCount === "number" &&
                  item.badgeCount > 0 && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-[#041E42] text-[#C69749]"
                          : "bg-[#C69749] text-[#041E42]"
                      }`}
                    >
                      {item.badgeCount}
                    </span>
                  )}
              </Link>
            );
          })}
        </div>
      </div>
    );

    return (
      <div className="flex flex-1 flex-col justify-between gap-6 overflow-y-auto px-3 py-4">
        <div className="space-y-6">
          {renderGroup("My Account", workspaceLinks)}
          <div className="h-px bg-white/10" />
          {renderGroup("Discovery & Settings", discoveryLinks)}
        </div>

        <div className="border-t border-white/10 pt-3">
          {!isCollapsed && platformUser && (
            <div className="mb-2.5 rounded-xl bg-white/[0.07] px-3 py-2.5">
              <p className="truncate text-xs font-medium text-white">
                {platformUser.full_name || "Job Seeker"}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {platformUser.email}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-red-400/50 hover:bg-red-500/15 hover:text-white ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 text-[#C69749]" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <CandidateGuard>
      <TourProvider
        realm="platform"
        toursEnabled={platformUser?.tours_enabled ?? true}
        tourStates={platformUser?.onboarding_tours ?? {}}
      >
        <div className="flex min-h-dvh w-full bg-[#F4F6FA] text-[#041E42]">
          <aside
            className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-[#041E42] text-white transition-[width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
              collapsed ? "w-[78px]" : "w-64"
            }`}
          >
            <div
              className={`flex h-16 items-center border-b border-white/10 px-3 ${
                collapsed ? "justify-center" : "justify-between gap-2"
              }`}
            >
              {!collapsed && (
                <div className="flex min-w-0 items-center gap-2">
                  <Link
                    href="/"
                    className="inline-flex h-9 shrink-0 items-center rounded-xl bg-white px-2.5 py-1.5 shadow-2xs transition-transform duration-150 hover:scale-[1.01]"
                  >
                    <Image
                      src="/images/logo.png"
                      alt="Works24"
                      width={152}
                      height={42}
                      className="h-6.5 w-auto object-contain"
                      priority
                    />
                  </Link>
                  <Link
                    href="/"
                    title="Main Home Page"
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[#C69749]/60 bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                  >
                    <Home className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Home</span>
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4 text-[#C69749]" />
                ) : (
                  <ChevronLeft className="h-4 w-4 text-[#C69749]" />
                )}
              </button>
            </div>

            {renderSidebarLinks(collapsed, false)}
          </aside>

          {mobileDrawerOpen && (
            <div
              suppressHydrationWarning
              className="fixed inset-0 z-50 flex lg:hidden"
            >
              <div
                onClick={() => setMobileDrawerOpen(false)}
                className="fixed inset-0 bg-[#041E42]/55 backdrop-blur-xs transition-opacity"
              />
              <div className="animate-auth-enter relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-[#041E42] text-white shadow-2xl">
                <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link
                      href="/"
                      className="inline-flex h-9 shrink-0 items-center rounded-xl bg-white px-2.5 py-1.5"
                    >
                      <Image
                        src="/images/logo.png"
                        alt="Works24"
                        width={152}
                        height={42}
                        className="h-6.5 w-auto object-contain"
                      />
                    </Link>
                    <Link
                      href="/"
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-[#C69749]/60 bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                    >
                      <Home className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Home</span>
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {renderSidebarLinks(false, true)}
              </div>
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-8">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open menu"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-[#041E42] lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="min-w-0">
                  <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                    Job Seeker Account
                  </p>
                  <h1 className="truncate text-base font-semibold text-[#041E42] sm:text-lg">
                    {activeItem.label}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ReplayTourButton />

                <NotificationBellDrawer portal="CANDIDATE" />

                <Link
                  href="/candidate/cv-builder"
                  data-tour="cand-coins-badge"
                  title="Works24 Coins Balance"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span className="font-bold tabular-nums">
                    {coinData?.balance ?? 0}
                  </span>
                  <span className="hidden sm:inline">Coins</span>
                </Link>

                <Link
                  href="/candidate/drafts"
                  className="hidden min-h-9 items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:inline-flex"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Drafts</span>
                  {draftBadgeCount > 0 && (
                    <span className="rounded-full bg-[#041E42] px-1.5 py-0.2 text-[10px] font-bold text-[#C69749]">
                      {draftBadgeCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/jobs"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] sm:text-sm"
                >
                  <Search className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Explore Jobs</span>
                </Link>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8">
              {children}
            </main>
          </div>

          <nav
            aria-label="Candidate mobile navigation"
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white px-1 py-1.5 shadow-[0_-4px_16px_rgba(4,30,66,0.06)] lg:hidden"
          >
            {[
              navItems[0], // Dashboard
              navItems[1], // My Profile
              navItems[3], // CV Tools & Sync
              navItems[4], // Design Your CV
              navItems[5], // My Applications
            ].map((item) => {
              const Icon = item.icon;
              const active = isCandidateNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-[#C69749]" : "text-slate-500"
                    }`}
                  />
                  <span className="truncate">{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>

          <SupportWidgetModal />
        </div>
      </TourProvider>
    </CandidateGuard>
  );
}