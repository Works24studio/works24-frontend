"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileSearch,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { AdminGuard } from "@/components/shared/route-guards";
import { AdminAuthModal } from "@/components/admin/admin-auth-modal";
import { adminAuthApi } from "@/lib/api/admin-auth";
import { useAuthStore } from "@/store/auth-store";
import type { AdminNavItem } from "@/types/admin-crm";

interface AdminSubNavItem {
  label: string;
  href: string;
}

interface ExtendedNavItem extends AdminNavItem {
  subItems?: AdminSubNavItem[];
}

interface GroupedNavSection {
  title: string;
  items: ExtendedNavItem[];
}

const NAV_SECTIONS: GroupedNavSection[] = [
  {
    title: "CRM Operations",
    items: [
      {
        key: "dashboard",
        href: "/admin/dashboard",
        label: "Command Dashboard",
        shortLabel: "Home",
      },
      {
        key: "support",
        href: "/admin/support",
        label: "Support & Team View",
        shortLabel: "Tickets",
        subItems: [
          { label: "All Tickets", href: "/admin/support?view=all" },
          { label: "My Queue", href: "/admin/support?view=my_queue" },
          { label: "Unassigned Pool", href: "/admin/support?view=unassigned" },
          { label: "SLA Breached", href: "/admin/support?view=sla_breached" },
        ],
      },
      {
        key: "verifications",
        href: "/admin/verifications",
        label: "Org & Client Verification",
        shortLabel: "Verify",
      },
      {
        key: "jobs",
        href: "/admin/jobs",
        label: "Job Moderation Queue",
        shortLabel: "Jobs",
      },
    ],
  },
  {
    title: "Governance & RBAC",
    items: [
      {
        key: "users",
        href: "/admin/users",
        label: "Users 360° Directory",
        shortLabel: "Users",
        subItems: [
          {
            label: "Candidates & Resumes",
            href: "/admin/users?tab=candidates",
          },
          {
            label: "CV Intelligence & AI Sync",
            href: "/admin/users?tab=cv-intelligence",
          },
          {
            label: "All Platform Accounts",
            href: "/admin/users?tab=all-users",
          },
        ],
      },
      {
        key: "staff",
        href: "/admin/staff",
        label: "Staff & Role RBAC",
        shortLabel: "Staff",
        subItems: [
          { label: "Staff Directory", href: "/admin/staff?subtab=directory" },
          { label: "RBAC Permission Matrix", href: "/admin/staff?subtab=matrix" },
        ],
      },
      {
        key: "audit-logs",
        href: "/admin/audit-logs",
        label: "Global Audit Logs",
        shortLabel: "Audit",
        subItems: [
          { label: "Audit Log Explorer", href: "/admin/audit-logs?subtab=audit" },
          {
            label: "Background Workers",
            href: "/admin/audit-logs?subtab=workers",
          },
        ],
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

function getNavIcon(key: string) {
  switch (key) {
    case "dashboard":
      return LayoutDashboard;
    case "support":
      return Headphones;
    case "verifications":
      return ClipboardCheck;
    case "jobs":
      return ShieldCheck;
    case "users":
      return Users;
    case "staff":
      return UserCog;
    default:
      return FileSearch;
  }
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminUser, adminRefreshToken, clearAdminSession } = useAuthStore();

  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => {
      cancelAnimationFrame(raf);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const match = ALL_NAV_ITEMS.find(
      (item) =>
        item.subItems &&
        (pathname === item.href || pathname.startsWith(`${item.href}/`))
    );
    if (match) {
      setExpandedKeys((prev) => ({ ...prev, [match.key]: true }));
    }
  }, [pathname]);

  const toggleSubMenu = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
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
    }, 320);
  };

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileDrawerOpen]);

  const activeNav =
    ALL_NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? ALL_NAV_ITEMS[0];

  const handleSignOut = async () => {
    try {
      if (adminRefreshToken) {
        await adminAuthApi.logout(adminRefreshToken);
      }
    } finally {
      clearAdminSession();
      router.replace("/admin/login");
    }
  };

  return (
    <AdminGuard>
      <div className="relative flex min-h-dvh overflow-x-clip bg-[#F4F6FA] text-[#041E42]">
        {/* Soft Ambient Liquid Glow */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#041E42]/[0.05] blur-3xl" />
          <div className="absolute right-0 -bottom-32 h-96 w-96 rounded-full bg-[#C69749]/[0.11] blur-3xl" />
        </div>

        {/* DESKTOP SOFT LIQUID CORPORATE SIDEBAR */}
        <aside
          aria-label="Corporate CRM Sidebar"
          className={`relative z-20 hidden shrink-0 flex-col border-r border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-xl transition-[width] duration-350 ease-[cubic-bezier(0.25,0.8,0.25,1)] will-change-[width] lg:flex ${
            collapsed ? "w-20" : "w-72"
          }`}
        >
          <div
            className={`flex h-18 items-center border-b border-slate-200/75 transition-all duration-300 ${
              collapsed ? "justify-center px-2" : "justify-between px-4"
            }`}
          >
            {!collapsed && (
              <Link
                href="/admin/dashboard"
                className="flex min-w-0 items-center gap-3 transition-all duration-300 ease-out focus:outline-none"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749] shadow-md shadow-[#041E42]/15">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold tracking-tight text-[#041E42]">
                    Works24 CRM
                  </p>
                  <p className="truncate text-[10px] font-extrabold tracking-widest text-[#C69749] uppercase">
                    Enterprise Suite
                  </p>
                </div>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-[#F6F7F9] text-[#041E42] transition-all duration-250 ease-out hover:scale-105 hover:bg-[#041E42] hover:text-white active:scale-95"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 text-[#041E42] transition-transform duration-200 group-hover:text-white" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {NAV_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-1.5">
                <div
                  className={`overflow-hidden transition-all duration-250 ease-out ${
                    collapsed
                      ? "max-h-0 opacity-0"
                      : "max-h-6 px-3 opacity-100"
                  }`}
                >
                  <p className="truncate text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">
                    {section.title}
                  </p>
                </div>

                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = getNavIcon(item.key);
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    const hasSub = Boolean(item.subItems?.length);
                    const isExpanded = Boolean(expandedKeys[item.key]);

                    return (
                      <div key={item.href} className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Link
                            href={item.href}
                            title={collapsed ? item.label : undefined}
                            className={`group relative flex min-w-0 flex-1 items-center rounded-2xl text-xs font-extrabold transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${
                              collapsed
                                ? "mx-auto h-11 w-11 justify-center"
                                : "justify-between px-3.5 py-2.5"
                            } ${
                              active
                                ? "bg-[#041E42] text-white shadow-md shadow-[#041E42]/20"
                                : "text-slate-700 hover:bg-slate-100/90 hover:text-[#041E42]"
                            }`}
                          >
                            <span
                              className={`absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#C69749] transition-all duration-300 ease-out ${
                                active && !collapsed
                                  ? "scale-y-100 opacity-100"
                                  : "scale-y-0 opacity-0"
                              }`}
                            />

                            <span
                              className={`flex min-w-0 items-center ${
                                collapsed ? "justify-center" : "gap-3"
                              }`}
                            >
                              <Icon
                                className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${
                                  active
                                    ? "scale-105 text-[#C69749]"
                                    : "text-slate-400 group-hover:translate-x-0.5 group-hover:text-[#041E42]"
                                }`}
                              />
                              <span
                                className={`truncate transition-all duration-250 ease-out ${
                                  collapsed
                                    ? "max-w-0 -translate-x-2 overflow-hidden opacity-0"
                                    : "max-w-40 translate-x-0 opacity-100"
                                }`}
                              >
                                {item.label}
                              </span>
                            </span>

                            {!collapsed && !hasSub && active && (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            )}
                          </Link>

                          {!collapsed && hasSub && (
                            <button
                              type="button"
                              onClick={() => toggleSubMenu(item.key)}
                              aria-label={`Toggle ${item.label} sub-menu`}
                              className="flex h-9 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-[#041E42]"
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180 text-[#041E42]" : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {!collapsed && hasSub && isExpanded && (
                          <div className="ml-6 space-y-0.5 border-l-2 border-slate-200/80 pl-3">
                            {item.subItems!.map((sub) => (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                className="block rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-[#FBF7F0] hover:text-[#041E42]"
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {adminUser && (
            <div className="border-t border-slate-200/75 p-3">
              <div
                className={`flex items-center rounded-2xl bg-[#F6F7F9] transition-all duration-300 ${
                  collapsed ? "justify-center p-2" : "gap-3 p-2.5"
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C69749] text-xs font-extrabold text-[#041E42] shadow-2xs">
                  {adminUser.email.slice(0, 2).toUpperCase()}
                </div>
                <div
                  className={`min-w-0 flex-1 overflow-hidden transition-all duration-250 ease-out ${
                    collapsed
                      ? "max-w-0 -translate-x-2 opacity-0"
                      : "max-w-44 translate-x-0 opacity-100"
                  }`}
                >
                  <p className="truncate text-xs font-extrabold text-[#041E42]">
                    {adminUser.roles[0] || "ADMIN_STAFF"}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {adminUser.email}
                  </p>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* TOP BAR + CANVAS COLUMN */}
        <div className="relative z-10 flex min-w-0 flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8">
          <header className="sticky top-0 z-30 border-b border-white/80 bg-white/85 shadow-2xs backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-18 sm:gap-3 sm:px-6 lg:px-8">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={openMobileDrawer}
                  aria-label="Open navigation menu"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] text-white transition-all duration-200 active:scale-95 hover:bg-[#0A2E5C] lg:hidden"
                >
                  <Menu className="h-4 w-4 text-[#C69749]" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 sm:text-[11px]">
                    <span className="shrink-0">Works24 CRM</span>
                    <ChevronRight className="h-3 w-3 shrink-0" />
                    <span className="truncate text-[#C69749]">
                      {activeNav.label}
                    </span>
                  </div>
                  <h2 className="truncate text-xs font-extrabold tracking-tight text-[#041E42] sm:text-base">
                    {activeNav.label}
                  </h2>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {adminUser && (
                  <span className="hidden rounded-xl bg-[#F6F7F9] px-3 py-2 text-xs font-extrabold text-[#041E42] md:inline-flex">
                    {adminUser.email}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="shrink-0 cursor-pointer rounded-xl bg-[#C69749] px-2.5 py-2 text-[11px] font-extrabold text-[#041E42] shadow-2xs transition-all duration-200 hover:bg-[#B28336] active:scale-98 sm:px-3.5 sm:text-xs"
                >
                  Auth Modal
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign Out"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-2.5 py-2 text-[11px] font-extrabold text-white transition-all duration-200 hover:bg-red-700 active:scale-98 sm:px-3.5 sm:text-xs"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            </div>
          </header>

          <main
            className={`mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-3 pt-4 transition-all duration-350 ease-[cubic-bezier(0.25,0.8,0.25,1)] sm:px-6 sm:pt-6 lg:px-8 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
          >
            {children}
          </main>
        </div>

        {/* MOBILE SMOOTH LIQUID SLIDE-OVER DRAWER WITH SUB-MENUS */}
        {mobileDrawerOpen && (
          <div
            onClick={closeMobileDrawer}
            className={`fixed inset-0 z-50 flex bg-[#041E42]/60 backdrop-blur-xs transition-opacity duration-320 ease-out will-change-opacity lg:hidden ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex h-full w-80 max-w-[85vw] flex-col rounded-r-3xl border-r border-white/70 bg-white/95 shadow-2xl backdrop-blur-xl transition-transform duration-320 ease-[cubic-bezier(0.25,0.8,0.25,1)] will-change-transform ${
                drawerVisible ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#041E42]">
                      Works24 CRM
                    </p>
                    <p className="truncate text-[10px] font-extrabold text-[#C69749] uppercase">
                      {adminUser?.roles[0] || "Admin Realm"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeMobileDrawer}
                  aria-label="Close menu"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-900 text-white transition-all duration-200 active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4 [webkit-overflow-scrolling:touch]">
                {NAV_SECTIONS.map((section) => (
                  <div key={section.title} className="space-y-1.5">
                    <p className="px-3 text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">
                      {section.title}
                    </p>
                    <div className="space-y-1">
                      {section.items.map((item) => {
                        const Icon = getNavIcon(item.key);
                        const active =
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                        const hasSub = Boolean(item.subItems?.length);
                        const isExpanded = Boolean(expandedKeys[item.key]);

                        return (
                          <div key={item.href} className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Link
                                href={item.href}
                                onClick={closeMobileDrawer}
                                className={`group flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold transition-all duration-250 ease-out ${
                                  active
                                    ? "bg-[#041E42] text-white shadow-sm"
                                    : "text-slate-700 hover:bg-slate-100"
                                }`}
                              >
                                <Icon
                                  className={`h-4 w-4 shrink-0 ${
                                    active ? "text-[#C69749]" : "text-slate-400"
                                  }`}
                                />
                                <span className="truncate">{item.label}</span>
                              </Link>

                              {hasSub && (
                                <button
                                  type="button"
                                  onClick={() => toggleSubMenu(item.key)}
                                  aria-label={`Toggle ${item.label} sub-menu`}
                                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
                                >
                                  <ChevronDown
                                    className={`h-4 w-4 transition-transform duration-200 ${
                                      isExpanded
                                        ? "rotate-180 text-[#041E42]"
                                        : ""
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {hasSub && isExpanded && (
                              <div className="ml-6 space-y-1 border-l-2 border-slate-200/80 pl-3">
                                {item.subItems!.map((sub) => (
                                  <Link
                                    key={sub.href}
                                    href={sub.href}
                                    onClick={closeMobileDrawer}
                                    className="block rounded-xl px-2.5 py-2 text-[11px] font-bold text-slate-600 transition hover:bg-[#FBF7F0] hover:text-[#041E42]"
                                  >
                                    {sub.label}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MOBILE APP BOTTOM TAB BAR */}
        <nav
          aria-label="Mobile CRM Quick Tabs"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200/90 bg-white/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl lg:hidden"
        >
          {ALL_NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = getNavIcon(item.key);
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[10px] font-extrabold transition-all duration-250 ease-out ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    active ? "scale-105 text-[#C69749]" : "text-slate-500"
                  }`}
                />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        <AdminAuthModal
          isOpen={authModalOpen}
          dismissible={true}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => setAuthModalOpen(false)}
        />
      </div>
    </AdminGuard>
  );
}
