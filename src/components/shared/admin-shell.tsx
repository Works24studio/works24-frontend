"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Coins,
  CreditCard,
  Database,
  FileSearch,
  FileText,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings2,
  ShieldCheck,
  Tag,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { AdminGuard } from "@/components/shared/route-guards";
import { AdminAuthModal } from "@/components/admin/admin-auth-modal";
import { adminAuthApi } from "@/lib/api/admin-auth";
import { useAuthStore } from "@/store/auth-store";

interface SubMenuItem {
  key: string;
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

interface MenuGroup {
  key: string;
  label: string;
  icon: typeof LayoutDashboard;
  href?: string; // Only for standalone single-link items like Dashboard
  children?: SubMenuItem[];
}

const ADMIN_MENU: MenuGroup[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin/dashboard",
  },
  {
    key: "reports",
    label: "Reports & Analytics",
    icon: BarChart3,
    href: "/admin/reports",
  },
  {
    key: "user-management",
    label: "User Management",
    icon: Users,
    children: [
      {
        key: "candidates",
        href: "/admin/users",
        label: "Candidates",
        shortLabel: "Candidates",
        icon: Users,
      },
      {
        key: "employers",
        href: "/admin/verifications?type=DIRECT_EMPLOYER",
        label: "Employers",
        shortLabel: "Employers",
        icon: Building2,
      },
      {
        key: "consultancies",
        href: "/admin/verifications?type=RECRUITMENT_AGENCY",
        label: "Consultancies",
        shortLabel: "Agencies",
        icon: Network,
      },
      {
        key: "company-verification",
        href: "/admin/verifications",
        label: "Company Verification",
        shortLabel: "Verify",
        icon: ShieldCheck,
      },
    ],
  },
  {
    key: "recruitment",
    label: "Recruitment",
    icon: Briefcase,
    children: [
      {
        key: "manage-jobs",
        href: "/admin/jobs",
        label: "Manage Jobs",
        shortLabel: "Jobs",
        icon: Briefcase,
      },
      {
        key: "job-approvals",
        href: "/admin/jobs?status=PENDING_REVIEW",
        label: "Job Approvals",
        shortLabel: "Approvals",
        icon: ClipboardCheck,
      },
      {
        key: "applications",
        href: "/admin/users?tab=applications",
        label: "Applications",
        shortLabel: "Apps",
        icon: FileText,
      },
      {
        key: "interviews",
        href: "/admin/users?tab=applications&stage=INTERVIEW_SCHEDULED",
        label: "Interviews",
        shortLabel: "Interviews",
        icon: Calendar,
      },
      {
        key: "resume-database",
        href: "/admin/users?tab=resumes",
        label: "Resume Database",
        shortLabel: "Resumes",
        icon: Database,
      },
    ],
  },
  {
    key: "business-revenue",
    label: "Business & Revenue",
    icon: Wallet,
    children: [
      {
        key: "plans-pricing",
        href: "/pricing",
        label: "Plans & Pricing",
        shortLabel: "Plans",
        icon: Package,
      },
      {
        key: "subscriptions",
        href: "/admin/dashboard#subscriptions",
        label: "Subscriptions",
        shortLabel: "Subs",
        icon: CreditCard,
      },
      {
        key: "payments-invoices",
        href: "/admin/dashboard#payments",
        label: "Payments & Invoices",
        shortLabel: "Invoices",
        icon: Receipt,
      },
      {
        key: "credit-management",
        href: "/admin/dashboard#credits",
        label: "Credit Management",
        shortLabel: "Credits",
        icon: Coins,
      },
      {
        key: "offers-coupons",
        href: "/admin/dashboard#coupons",
        label: "Offers & Coupons",
        shortLabel: "Offers",
        icon: Tag,
      },
    ],
  },
  {
    key: "administration",
    label: "Administration",
    icon: Settings2,
    children: [
      {
        key: "support",
        href: "/admin/support",
        label: "Support Tickets",
        shortLabel: "Tickets",
        icon: Headphones,
      },
      {
        key: "staff",
        href: "/admin/staff",
        label: "Team & Access",
        shortLabel: "Team",
        icon: UserCog,
      },
      {
        key: "audit-logs",
        href: "/admin/audit-logs",
        label: "Activity Logs",
        shortLabel: "Logs",
        icon: FileSearch,
      },
    ],
  },
];

const ALL_LEAF_ITEMS: Array<SubMenuItem & { parentKey?: string; parentLabel?: string }> =
  ADMIN_MENU.flatMap((group) =>
    group.children
      ? group.children.map((child) => ({
          ...child,
          parentKey: group.key,
          parentLabel: group.label,
        }))
      : group.href
        ? [
            {
              key: group.key,
              href: group.href,
              label: group.label,
              shortLabel: group.label,
              icon: group.icon,
            },
          ]
        : []
  );

const MOBILE_TAB_KEYS = [
  "dashboard",
  "candidates",
  "company-verification",
  "manage-jobs",
  "support",
];

const MOBILE_TAB_ITEMS = MOBILE_TAB_KEYS.map(
  (k) => ALL_LEAF_ITEMS.find((i) => i.key === k)!
).filter(Boolean);

function formatRoleLabel(role?: string): string {
  if (!role) return "Super Admin";
  return role
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { adminUser, adminRefreshToken, clearAdminSession } = useAuthStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Resolve ONE single active leaf item using specificity scoring (pathname + exact query params)
  const activeLeaf = useMemo(() => {
    let bestMatch: (typeof ALL_LEAF_ITEMS)[number] | null = null;
    let bestScore = -1;

    for (const item of ALL_LEAF_ITEMS) {
      if (item.href.includes("#")) continue;
      const [targetPath, targetQuery] = item.href.split("?");
      const pathMatches =
        pathname === targetPath || pathname.startsWith(`${targetPath}/`);
      if (!pathMatches) continue;

      if (targetQuery) {
        const expected = new URLSearchParams(targetQuery);
        let allMatched = true;
        let paramCount = 0;
        for (const [k, v] of expected.entries()) {
          paramCount += 1;
          if (searchParams.get(k) !== v) {
            allMatched = false;
            break;
          }
        }
        if (!allMatched) continue;
        const score = 100 + paramCount * 10;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = item;
        }
      } else {
        // Base path with no query params: valid only if no conflicting sub-route param is active
        const hasSubFilter =
          (targetPath === "/admin/users" &&
            (Boolean(searchParams.get("tab")) || Boolean(searchParams.get("stage")))) ||
          (targetPath === "/admin/verifications" && Boolean(searchParams.get("type"))) ||
          (targetPath === "/admin/jobs" && Boolean(searchParams.get("status")));

        if (!hasSubFilter && 50 > bestScore) {
          bestScore = 50;
          bestMatch = item;
        }
      }
    }

    return bestMatch ?? ALL_LEAF_ITEMS[0];
  }, [pathname, searchParams]);

  // Track which parent accordion menus are expanded
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (activeLeaf.parentKey) {
      initial[activeLeaf.parentKey] = true;
    } else {
      initial["user-management"] = true;
    }
    return initial;
  });

  // Automatically expand the parent group when navigating directly to a sub-menu route
  useEffect(() => {
    if (activeLeaf.parentKey) {
      setOpenGroups((prev) =>
        prev[activeLeaf.parentKey!] ? prev : { ...prev, [activeLeaf.parentKey!]: true }
      );
    }
  }, [activeLeaf.parentKey]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const toggleGroup = (groupKey: string) => {
    if (collapsed) {
      setCollapsed(false);
      setOpenGroups((prev) => ({ ...prev, [groupKey]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const openMobileDrawer = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setMobileDrawerOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setDrawerVisible(true));
    });
  };

  const closeMobileDrawer = () => {
    setDrawerVisible(false);
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setMobileDrawerOpen(false);
    }, 300);
  };

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileDrawerOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      if (adminRefreshToken) {
        await adminAuthApi.logout(adminRefreshToken);
      }
    } finally {
      clearAdminSession();
      setSigningOut(false);
      router.replace("/admin/login");
    }
  };

  const roleDisplay = formatRoleLabel(adminUser?.roles?.[0]);

  const renderMenuTree = (isMobile = false) => (
    <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-4">
      {ADMIN_MENU.map((group) => {
        const GroupIcon = group.icon;

        // Standalone top-level link (Dashboard)
        if (!group.children && group.href) {
          const isSelected = activeLeaf.key === group.key;
          return (
            <Link
              key={group.key}
              href={group.href}
              onClick={isMobile ? closeMobileDrawer : undefined}
              title={!isMobile && collapsed ? group.label : undefined}
              className={`group flex min-w-0 items-center rounded-xl text-xs font-semibold transition-all duration-150 ${
                !isMobile && collapsed
                  ? "mx-auto h-10 w-10 justify-center px-0"
                  : "justify-between px-3 py-2.5"
              } ${
                isSelected
                  ? "bg-[#0B2C5C] text-white shadow-[inset_3px_0_0_0_#C69749]"
                  : "text-slate-300 hover:bg-[#072248] hover:text-white"
              }`}
            >
              <span
                className={`flex min-w-0 items-center ${
                  !isMobile && collapsed ? "justify-center" : "gap-2.5"
                }`}
              >
                <GroupIcon
                  className={`h-4 w-4 shrink-0 ${
                    isSelected
                      ? "text-[#C69749]"
                      : "text-slate-400 group-hover:text-[#C69749]"
                  }`}
                />
                {(isMobile || !collapsed) && (
                  <span className="truncate">{group.label}</span>
                )}
              </span>
            </Link>
          );
        }

        // Collapsible Parent Menu with Sub-Menu Items
        const isExpanded = Boolean(openGroups[group.key]);
        const hasActiveChild = activeLeaf.parentKey === group.key;

        return (
          <div key={group.key} className="space-y-1">
            <button
              type="button"
              onClick={() => toggleGroup(group.key)}
              aria-expanded={isExpanded}
              title={!isMobile && collapsed ? group.label : undefined}
              className={`group flex w-full min-w-0 cursor-pointer items-center rounded-xl text-xs font-semibold transition-all duration-150 ${
                !isMobile && collapsed
                  ? "mx-auto h-10 w-10 justify-center px-0"
                  : "justify-between px-3 py-2.5"
              } ${
                hasActiveChild
                  ? "bg-[#072248] text-white"
                  : "text-slate-300 hover:bg-[#072248]/80 hover:text-white"
              }`}
            >
              <span
                className={`flex min-w-0 items-center ${
                  !isMobile && collapsed ? "justify-center" : "gap-2.5"
                }`}
              >
                <GroupIcon
                  className={`h-4 w-4 shrink-0 ${
                    hasActiveChild
                      ? "text-[#C69749]"
                      : "text-slate-400 group-hover:text-[#C69749]"
                  }`}
                />
                {(isMobile || !collapsed) && (
                  <span className="truncate">{group.label}</span>
                )}
              </span>

              {(isMobile || !collapsed) && (
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isExpanded ? "rotate-180 text-[#C69749]" : ""
                  }`}
                />
              )}
            </button>

            {(isMobile || !collapsed) && isExpanded && group.children && (
              <div className="ml-3.5 space-y-0.5 border-l border-[#163B70] pl-2.5">
                {group.children.map((sub) => {
                  const SubIcon = sub.icon;
                  const isSubActive = activeLeaf.key === sub.key;

                  return (
                    <Link
                      key={sub.key}
                      href={sub.href}
                      onClick={isMobile ? closeMobileDrawer : undefined}
                      className={`group flex min-w-0 items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-150 ${
                        isSubActive
                          ? "bg-[#0B2C5C] font-semibold text-white shadow-[inset_2.5px_0_0_0_#C69749]"
                          : "text-slate-300/90 hover:bg-[#072248] hover:text-white"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <SubIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSubActive
                              ? "text-[#C69749]"
                              : "text-slate-400 group-hover:text-[#C69749]"
                          }`}
                        />
                        <span className="truncate">{sub.label}</span>
                      </span>
                      {isSubActive && (
                        <ChevronRight className="h-3 w-3 shrink-0 text-[#C69749]" />
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <AdminGuard>
      <div className="flex min-h-dvh overflow-x-clip bg-[#F4F6FA] text-[#041E42]">
        {/* DESKTOP COMPACT ACCORDION SIDEBAR */}
        <aside
          aria-label="Super Admin Navigation"
          className={`relative z-20 hidden shrink-0 flex-col border-r border-[#0E2B57] bg-[#031733] text-white transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
            collapsed ? "w-20" : "w-66"
          }`}
        >
          {/* Brand Header */}
          <div
            className={`flex h-16 items-center border-b border-[#0E2B57] ${
              collapsed ? "justify-center px-2" : "justify-between px-4"
            }`}
          >
            <Link
              href="/admin/dashboard"
              className={`flex min-w-0 items-center rounded-xl focus:outline-none ${
                collapsed ? "w-0 overflow-hidden opacity-0" : "gap-2.5 opacity-100"
              } transition-[opacity,width] duration-200 ease-out`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#0A2752] text-[#C69749]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-white">
                  Works24 Super Admin
                </p>
                <p className="truncate text-[10px] font-medium tracking-wider text-[#C69749] uppercase">
                  Control Panel
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#14376B] bg-[#072248] text-slate-200 transition-colors hover:border-[#C69749] hover:bg-[#0D3266] hover:text-white"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {renderMenuTree(false)}

          {/* Operator Profile Footer */}
          {adminUser && (
            <div className="border-t border-[#0E2B57] p-3">
              <div
                className={`flex items-center rounded-xl border border-[#14376B] bg-[#072248] ${
                  collapsed ? "justify-center p-2" : "gap-2.5 p-2.5"
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C69749] text-xs font-bold text-[#031733]">
                  {adminUser.email.slice(0, 2).toUpperCase()}
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {roleDisplay}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {adminUser.email}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* TOP BAR + MAIN WORKSPACE */}
        <div className="flex min-w-0 flex-1 flex-col pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-8">
          <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white shadow-2xs">
            <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={openMobileDrawer}
                  aria-label="Open menu"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#031733] text-white lg:hidden"
                >
                  <Menu className="h-4 w-4 text-[#C69749]" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400 sm:text-[11px]">
                    <span className="shrink-0">Works24 Super Admin</span>
                    {activeLeaf.parentLabel && (
                      <>
                        <ChevronRight className="h-3 w-3 shrink-0" />
                        <span className="truncate">{activeLeaf.parentLabel}</span>
                      </>
                    )}
                    <ChevronRight className="h-3 w-3 shrink-0" />
                    <span className="truncate text-[#9A6F26]">
                      {activeLeaf.label}
                    </span>
                  </div>
                  <h2 className="truncate text-sm font-semibold tracking-tight text-[#041E42] sm:text-base">
                    {activeLeaf.label}
                  </h2>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {adminUser && (
                  <span className="hidden h-9 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] md:inline-flex">
                    {adminUser.email}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                >
                  My Account
                </button>

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {signingOut ? "Signing out..." : "Sign out"}
                  </span>
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-3 pt-4 sm:px-6 sm:pt-6 lg:px-8">
            {children}
          </main>
        </div>

        {/* MOBILE DEEP-NAVY DRAWER */}
        {mobileDrawerOpen && (
          <div
            onClick={closeMobileDrawer}
            className={`fixed inset-0 z-50 flex bg-[#041E42]/60 transition-opacity duration-300 lg:hidden ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex h-full w-76 max-w-[85vw] flex-col border-r border-[#0E2B57] bg-[#031733] text-white shadow-2xl transition-transform duration-300 ${
                drawerVisible ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#0E2B57] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#0A2752] text-[#C69749]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      Works24 Super Admin
                    </p>
                    <p className="truncate text-[11px] font-medium text-[#C69749]">
                      {roleDisplay}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeMobileDrawer}
                  aria-label="Close menu"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#14376B] bg-[#072248] text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderMenuTree(true)}
            </div>
          </div>
        )}

        {/* MOBILE BOTTOM TAB BAR */}
        <nav
          aria-label="Quick Navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg lg:hidden"
        >
          {MOBILE_TAB_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeLeaf.key === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[10px] font-semibold transition-all ${
                  active
                    ? "bg-[#031733] text-white"
                    : "text-slate-600 hover:bg-[#F6F7F9] hover:text-[#041E42]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#C69749]" : "text-slate-500"
                  }`}
                />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        <AdminAuthModal
          isOpen={authModalOpen}
          variant="modal"
          dismissible={true}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => setAuthModalOpen(false)}
        />
      </div>
    </AdminGuard>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#F4F6FA]" />}>
      <AdminShellInner>{children}</AdminShellInner>
    </Suspense>
  );
}