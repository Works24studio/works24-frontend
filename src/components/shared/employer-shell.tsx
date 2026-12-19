"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  Headphones,
  Home,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { TrialExpiredLockModal } from "@/components/employer/trial-expired-lock-modal";
import { NotificationBellDrawer } from "@/components/shared/notification-bell-drawer";
import { EmployerGuard } from "@/components/shared/route-guards";
import { SupportWidgetModal } from "@/components/shared/support-widget-modal";
import { ReplayTourButton, TourProvider } from "@/components/shared/tour-provider";
import { platformAuthApi } from "@/lib/api/auth";
import { platformBillingApi } from "@/lib/api/billing";
import { apiRequest } from "@/lib/api/client";
import {
  hasUnsyncedLocalDraft,
  subscribeToDraftChanges,
} from "@/lib/utils/draft-storage";
import { useAuthStore } from "@/store/auth-store";

interface EmployerNavItem {
  href: string;
  label: string;
  shortLabel: string;
  section: "hiring" | "organization";
  agencyOnly?: boolean;
  icon: typeof LayoutDashboard;
  tourId?: string;
  badgeCount?: number;
}

const NAV_ITEMS: EmployerNavItem[] = [
  {
    href: "/employer/home",
    label: "Dashboard",
    shortLabel: "Home",
    section: "hiring",
    icon: LayoutDashboard,
  },
  {
    href: "/employer/jobs",
    label: "My Jobs & Drafts",
    shortLabel: "ATS",
    section: "hiring",
    icon: Kanban,
    tourId: "emp-nav-jobs",
  },
  {
    href: "/employer/drafts",
    label: "Saved Drafts",
    shortLabel: "Drafts",
    section: "hiring",
    icon: Edit3,
  },
  {
    href: "/employer/jobs/new",
    label: "Post New Job",
    shortLabel: "Post Job",
    section: "hiring",
    icon: PlusCircle,
  },
  {
    href: "/employer/applicants",
    label: "Candidate Applications",
    shortLabel: "Applicants",
    section: "hiring",
    icon: ClipboardList,
    tourId: "emp-nav-applicants",
  },
  {
    href: "/employer/reports",
    label: "Reports & Analytics",
    shortLabel: "Reports",
    section: "hiring",
    icon: FileSpreadsheet,
  },
  {
    href: "/employer/profile",
    label: "My Profile",
    shortLabel: "Profile",
    section: "organization",
    icon: Building2,
  },
  {
    href: "/employer/clients",
    label: "Clients Management",
    shortLabel: "Clients",
    section: "organization",
    agencyOnly: true,
    icon: Briefcase,
  },
  {
    href: "/employer/team",
    label: "Hiring Team",
    shortLabel: "Team",
    section: "organization",
    icon: Users,
    tourId: "emp-nav-team",
  },
  {
    href: "/employer/billing",
    label: "Billing & Invoices",
    shortLabel: "Billing",
    section: "organization",
    icon: CreditCard,
    tourId: "emp-nav-billing",
  },
  {
    href: "/pricing",
    label: "Plans & Pricing",
    shortLabel: "Plans",
    section: "organization",
    icon: Sparkles,
  },
  {
    href: "/platform/support",
    label: "Help & Support",
    shortLabel: "Support",
    section: "organization",
    icon: Headphones,
  },
];

function isEmployerNavActive(pathname: string, href: string): boolean {
  if (href === "/employer/jobs") {
    return (
      pathname === "/employer/jobs" ||
      (pathname.startsWith("/employer/jobs/") &&
        !pathname.startsWith("/employer/jobs/new"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function EmployerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [draftTick, setDraftTick] = useState(0);

  const {
    platformUser,
    platformRefreshToken,
    activeCompanyId,
    setActiveCompanyId,
    getActiveCompany,
    clearPlatformSession,
  } = useAuthStore();

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    return subscribeToDraftChanges(() => setDraftTick((t) => t + 1));
  }, []);

  const companies = platformUser?.companies ?? [];
  const activeCompany = getActiveCompany();
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";

  const billingStatusQuery = useQuery({
    queryKey: ["platform-billing-status", activeCompany?.company_id],
    queryFn: () => platformBillingApi.getStatus(activeCompany?.company_id),
    enabled:
      Boolean(platformUser && activeCompany?.company_id) &&
      pathname !== "/employer/billing",
    staleTime: 30_000,
    retry: false,
  });

  const isTrialOrPlanLocked = Boolean(
    billingStatusQuery.data?.is_locked && pathname !== "/employer/billing"
  );

  const showNoPlanBanner = Boolean(
    billingStatusQuery.data?.entitlement_state === "NO_PLAN" &&
      pathname !== "/employer/billing"
  );

  const { data: draftJobsMeta } = useQuery({
    queryKey: ["shell-employer-draft-jobs", activeCompany?.company_id],
    queryFn: () =>
      apiRequest<{ total: number }>(
        "/platform/employer/jobs?status=DRAFT&limit=1",
        { method: "GET" }
      ),
    enabled: Boolean(platformUser && activeCompany?.company_id),
    staleTime: 30_000,
  });

  const { data: profileMeta } = useQuery({
    queryKey: ["shell-employer-profile-status", activeCompany?.company_id],
    queryFn: () =>
      apiRequest<{ profile_status?: "DRAFT" | "ACTIVE" }>(
        "/platform/employer/profile",
        { method: "GET" }
      ),
    enabled: Boolean(platformUser && activeCompany?.company_id),
    staleTime: 30_000,
  });

  const totalDraftsCount = useMemo(() => {
    const jobCount = draftJobsMeta?.total ?? 0;
    const profCount = profileMeta?.profile_status === "DRAFT" ? 1 : 0;
    const localUnsynced =
      hasUnsyncedLocalDraft(
        "employer_profile",
        activeCompany?.company_id,
        platformUser?.email
      ) ||
      hasUnsyncedLocalDraft(
        "employer_job",
        activeCompany?.company_id,
        platformUser?.email
      )
        ? 1
        : 0;
    return (
      jobCount +
      profCount +
      (jobCount === 0 && profCount === 0 ? localUnsynced : 0)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    draftJobsMeta?.total,
    profileMeta?.profile_status,
    activeCompany?.company_id,
    platformUser?.email,
    draftTick,
  ]);

  const visibleNavItems = useMemo(() => {
    return NAV_ITEMS.filter((item) => !item.agencyOnly || isAgency).map(
      (item) =>
        item.href === "/employer/drafts"
          ? { ...item, badgeCount: totalDraftsCount }
          : item
    );
  }, [isAgency, totalDraftsCount]);

  const activeItem =
    visibleNavItems.find((item) => isEmployerNavActive(pathname, item.href)) ??
    visibleNavItems[0];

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
    const hiringLinks = visibleNavItems.filter((i) => i.section === "hiring");
    const orgLinks = visibleNavItems.filter((i) => i.section === "organization");

    const renderGroup = (title: string, items: EmployerNavItem[]) => (
      <div>
        {!isCollapsed && (
          <p className="mb-2 px-3 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            {title}
          </p>
        )}
        <div className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isEmployerNavActive(pathname, item.href);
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
          {!isCollapsed && activeCompany && (
            <div className="rounded-2xl border border-[#C69749]/40 bg-white/[0.07] p-3 shadow-inner">
              <div
                suppressHydrationWarning
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate text-xs font-semibold text-white">
                  {activeCompany.company_name}
                </span>
                <span className="shrink-0 rounded-md border border-[#C69749]/60 bg-[#C69749]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#E8D5B5]">
                  {isAgency ? "Agency" : "Employer"}
                </span>
              </div>

              {companies.length > 1 && (
                <select
                  aria-label="Switch hiring organisation"
                  value={activeCompanyId || activeCompany.company_id}
                  onChange={(e) => setActiveCompanyId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/15 bg-[#0A2E5C] px-2.5 py-1.5 text-xs text-white focus:border-[#C69749] focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.company_id} value={c.company_id}>
                      {c.company_name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {renderGroup("Hiring & ATS Pipeline", hiringLinks)}
          <div className="h-px bg-white/10" />
          {renderGroup("Workspace & Team", orgLinks)}
        </div>

        <div className="border-t border-white/10 pt-3 pb-12">
          {!isCollapsed && platformUser && (
            <div className="mb-2.5 rounded-xl bg-white/[0.07] px-3 py-2.5">
              <p className="truncate text-xs font-medium text-white">
                {platformUser.full_name ||
                  (isAgency ? "Agency Lead" : "Hiring Lead")}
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
    <EmployerGuard>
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
                    {activeCompany?.company_name
                      ? `${activeCompany.company_name} · ${isAgency ? "Agency" : "Employer"}`
                      : "Employer Portal"}
                  </p>
                  <h1 className="truncate text-base font-semibold text-[#041E42] sm:text-lg">
                    {activeItem.label}
                  </h1>
                </div>
              </div>

              <div
                style={{ perspective: "1000px" }}
                className="flex items-center gap-2"
              >
                <ReplayTourButton />

                <NotificationBellDrawer portal="EMPLOYER" />

                <Link
                  href="/employer/drafts"
                  className="hidden min-h-9 items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-1.5 text-xs font-semibold text-[#9A6F26] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#C69749] hover:text-[#041E42] sm:inline-flex"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Drafts</span>
                  {totalDraftsCount > 0 && (
                    <span className="rounded-full bg-[#041E42] px-1.5 py-0.2 text-[10px] font-bold text-[#C69749]">
                      {totalDraftsCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/employer/team"
                  className="hidden min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#041E42] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C69749] md:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Invite Team</span>
                </Link>

                <Link
                  href="/employer/jobs/new"
                  data-tour="emp-post-job-cta"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#041E42] px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:text-sm"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Post Job</span>
                </Link>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8">
              {showNoPlanBanner && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] px-4 py-3 text-xs text-[#041E42]">
                  <span>
                    <strong>Activate your workspace:</strong> Start your 7-day ₹1
                    trial or choose a plan to publish jobs and unlock candidate
                    profiles.
                  </span>
                  <div className="flex items-center gap-2">
                    {billingStatusQuery.data?.eligible_for_trial && (
                      <Link
                        href="/employer/checkout?plan=TRIAL_1&cycle=TRIAL"
                        className="rounded-lg bg-[#041E42] px-3 py-1.5 font-semibold text-white hover:bg-[#0A2E5C]"
                      >
                        Try for ₹1
                      </Link>
                    )}
                    <Link
                      href="/pricing"
                      className="rounded-lg border border-[#C69749] bg-white px-3 py-1.5 font-semibold text-[#9A6F26] hover:bg-white/80"
                    >
                      View Plans
                    </Link>
                  </div>
                </div>
              )}

              {children}
            </main>
          </div>

          <nav
            aria-label="Employer mobile navigation"
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white px-1 py-1.5 shadow-[0_-4px_16px_rgba(4,30,66,0.06)] lg:hidden"
          >
            {(
              [
                { href: "/employer/home", label: "Home", icon: LayoutDashboard },
                { href: "/employer/jobs", label: "ATS", icon: Kanban },
                { href: "/employer/drafts", label: "Drafts", icon: Edit3 },
                { href: "/employer/jobs/new", label: "Post", icon: PlusCircle },
                {
                  href: "/employer/reports",
                  label: "Reports",
                  icon: FileSpreadsheet,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = isEmployerNavActive(pathname, tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-all duration-150 ${
                    active
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-[#C69749]" : "text-slate-500"
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </Link>
              );
            })}
          </nav>

          <TrialExpiredLockModal
            open={isTrialOrPlanLocked}
            message={billingStatusQuery.data?.lock_message}
            planName={billingStatusQuery.data?.plan_name}
            expiredAt={
              billingStatusQuery.data?.trial_ends_at ||
              billingStatusQuery.data?.current_period_end
            }
            onLogout={handleLogout}
          />

          <SupportWidgetModal />
        </div>
      </TourProvider>
    </EmployerGuard>
  );
}