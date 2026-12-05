"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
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

interface GroupedNavSection {
  title: string;
  items: AdminNavItem[];
}

const NAV_SECTIONS: GroupedNavSection[] = [
  {
    title: "Overview",
    items: [
      {
        key: "dashboard",
        href: "/admin/dashboard",
        label: "Home",
        shortLabel: "Home",
      },
    ],
  },
  {
    title: "Approvals & Reviews",
    items: [
      {
        key: "verifications",
        href: "/admin/verifications",
        label: "Company Approvals",
        shortLabel: "Companies",
      },
      {
        key: "jobs",
        href: "/admin/jobs",
        label: "Job Reviews",
        shortLabel: "Jobs",
      },
    ],
  },
  {
    title: "People & Records",
    items: [
      {
        key: "users",
        href: "/admin/users",
        label: "Candidates & Users",
        shortLabel: "Users",
      },
      {
        key: "staff",
        href: "/admin/staff",
        label: "Team & Access",
        shortLabel: "Team",
      },
    ],
  },
  {
    title: "System & Logs",
    items: [
      {
        key: "audit-logs",
        href: "/admin/audit-logs",
        label: "Activity & Tasks",
        shortLabel: "Logs",
      },
    ],
  },
  {
    title: "Helpdesk",
    items: [
      {
        key: "support",
        href: "/admin/support",
        label: "Support Tickets",
        shortLabel: "Tickets",
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

const MOBILE_TAB_ITEMS = [
  ALL_NAV_ITEMS[0], // Home
  ALL_NAV_ITEMS[1], // Companies
  ALL_NAV_ITEMS[2], // Jobs
  ALL_NAV_ITEMS[3], // Users
  ALL_NAV_ITEMS[6], // Support Tickets
];

function getNavIcon(key: string) {
  switch (key) {
    case "dashboard":
      return LayoutDashboard;
    case "verifications":
      return ClipboardCheck;
    case "jobs":
      return ShieldCheck;
    case "users":
      return Users;
    case "staff":
      return UserCog;
    case "support":
      return Headphones;
    default:
      return FileSearch;
  }
}

function formatRoleLabel(role?: string): string {
  if (!role) return "Team Member";
  return role
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { adminUser, adminRefreshToken, clearAdminSession } = useAuthStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileDrawerOpen]);

  const activeNav =
    ALL_NAV_ITEMS.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? ALL_NAV_ITEMS[0];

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

  return (
    <AdminGuard>
      <div className="flex min-h-dvh overflow-x-clip bg-[#F4F6FA] text-[#041E42]">
        {/* DESKTOP DEEP-NAVY SIDEBAR */}
        <aside
          aria-label="Admin Navigation"
          className={`relative z-20 hidden shrink-0 flex-col border-r border-[#0E2B57] bg-[#031733] text-white transition-[width] duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] lg:flex ${
            collapsed ? "w-20" : "w-68"
          }`}
        >
          {/* Brand Header */}
          <div
            className={`flex h-16 items-center border-b border-[#0E2B57] transition-[padding] duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
                  Works24 Admin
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
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#14376B] bg-[#072248] text-slate-200 transition-[color,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C69749] hover:bg-[#0D3266] hover:text-white active:scale-95"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Clean Single-Level Navigation */}
          <nav className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
            <div className="space-y-4">
              {NAV_SECTIONS.slice(0, -1).map((section) => (
                <div key={section.title} className="space-y-1">
                  <div
                    className={`overflow-hidden transition-[opacity,max-height] duration-200 ease-out ${
                      collapsed
                        ? "max-h-0 opacity-0"
                        : "max-h-6 px-3 pb-1 opacity-100"
                    }`}
                  >
                    <p className="truncate text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                      {section.title}
                    </p>
                  </div>

                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const Icon = getNavIcon(item.key);
                      const active =
                        pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          title={collapsed ? item.label : undefined}
                          className={`group flex min-w-0 items-center rounded-xl text-xs font-semibold transition-[color,background-color,box-shadow,transform,padding] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            collapsed
                              ? "mx-auto h-10 w-10 justify-center px-0 py-0"
                              : "justify-between px-3 py-2.5"
                          } ${
                            active
                              ? "bg-[#0B2C5C] text-white shadow-[inset_3px_0_0_0_#C69749]"
                              : "text-slate-300 hover:translate-x-0.5 hover:bg-[#072248] hover:text-white"
                          }`}
                        >
                          <span
                            className={`flex min-w-0 items-center ${
                              collapsed ? "justify-center" : "gap-2.5"
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                active
                                  ? "scale-105 text-[#C69749]"
                                  : "text-slate-400 group-hover:scale-105 group-hover:text-[#C69749]"
                              }`}
                            />
                            <span
                              className={`truncate transition-[opacity,transform] duration-200 ease-out ${
                                collapsed
                                  ? "w-0 -translate-x-2 overflow-hidden opacity-0"
                                  : "translate-x-0 opacity-100"
                              }`}
                            >
                              {item.label}
                            </span>
                          </span>

                          {!collapsed && active && (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C69749] transition-transform duration-200" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Helpdesk Section */}
            <div className="mt-4 border-t border-[#0E2B57] pt-3">
              {NAV_SECTIONS.slice(-1).map((section) => (
                <div key={section.title} className="space-y-1">
                  <div
                    className={`overflow-hidden transition-[opacity,max-height] duration-200 ease-out ${
                      collapsed
                        ? "max-h-0 opacity-0"
                        : "max-h-6 px-3 pb-1 opacity-100"
                    }`}
                  >
                    <p className="truncate text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                      {section.title}
                    </p>
                  </div>

                  {section.items.map((item) => {
                    const Icon = getNavIcon(item.key);
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={`group flex min-w-0 items-center rounded-xl text-xs font-semibold transition-[color,background-color,box-shadow,transform,padding] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          collapsed
                            ? "mx-auto h-10 w-10 justify-center px-0 py-0"
                            : "justify-between px-3 py-2.5"
                        } ${
                          active
                            ? "bg-[#0B2C5C] text-white shadow-[inset_3px_0_0_0_#C69749]"
                            : "text-slate-300 hover:translate-x-0.5 hover:bg-[#072248] hover:text-white"
                        }`}
                      >
                        <span
                          className={`flex min-w-0 items-center ${
                            collapsed ? "justify-center" : "gap-2.5"
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              active
                                ? "scale-105 text-[#C69749]"
                                : "text-slate-400 group-hover:scale-105 group-hover:text-[#C69749]"
                            }`}
                          />
                          <span
                            className={`truncate transition-[opacity,transform] duration-200 ease-out ${
                              collapsed
                                ? "w-0 -translate-x-2 overflow-hidden opacity-0"
                                : "translate-x-0 opacity-100"
                            }`}
                          >
                            {item.label}
                          </span>
                        </span>

                        {!collapsed && active && (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C69749] transition-transform duration-200" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </nav>

          {/* Operator Profile Footer */}
          {adminUser && (
            <div className="border-t border-[#0E2B57] p-3">
              <div
                className={`flex items-center rounded-xl border border-[#14376B] bg-[#072248] transition-[padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  collapsed ? "justify-center p-2" : "gap-2.5 p-2.5"
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C69749] text-xs font-bold text-[#031733]">
                  {adminUser.email.slice(0, 2).toUpperCase()}
                </div>
                <div
                  className={`min-w-0 overflow-hidden transition-[opacity,transform,max-width] duration-200 ease-out ${
                    collapsed
                      ? "max-w-0 -translate-x-2 opacity-0"
                      : "max-w-44 flex-1 translate-x-0 opacity-100"
                  }`}
                >
                  <p className="truncate text-xs font-semibold text-white">
                    {roleDisplay}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {adminUser.email}
                  </p>
                </div>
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
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#031733] text-white transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#072248] active:scale-95 lg:hidden"
                >
                  <Menu className="h-4 w-4 text-[#C69749]" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400 sm:text-[11px]">
                    <span className="shrink-0">Works24 Admin</span>
                    <ChevronRight className="h-3 w-3 shrink-0" />
                    <span className="truncate text-[#9A6F26]">
                      {activeNav.label}
                    </span>
                  </div>
                  <h2 className="truncate text-sm font-semibold tracking-tight text-[#041E42] sm:text-base">
                    {activeNav.label}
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
                  className="h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 text-xs font-semibold text-[#9A6F26] transition-[color,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#C69749] hover:text-[#041E42] active:scale-95"
                >
                  My Account
                </button>

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-3 text-xs font-semibold text-white transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-red-700 active:scale-95 disabled:opacity-60"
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
            className={`fixed inset-0 z-50 flex bg-[#041E42]/60 transition-opacity duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex h-full w-76 max-w-[85vw] flex-col border-r border-[#0E2B57] bg-[#031733] text-white shadow-2xl transition-transform duration-320 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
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
                      Works24 Admin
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
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#14376B] bg-[#072248] text-slate-200 transition-[color,background-color,transform] duration-200 hover:bg-[#0D3266] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex flex-1 flex-col justify-between overflow-y-auto overscroll-contain px-3 py-4 pb-8 [webkit-overflow-scrolling:touch]">
                <div className="space-y-4">
                  {NAV_SECTIONS.slice(0, -1).map((section) => (
                    <div key={section.title} className="space-y-1">
                      <p className="px-3 pb-1 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                        {section.title}
                      </p>
                      <div className="space-y-1">
                        {section.items.map((item) => {
                          const Icon = getNavIcon(item.key);
                          const active =
                            pathname === item.href ||
                            pathname.startsWith(`${item.href}/`);

                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={closeMobileDrawer}
                              className={`flex min-w-0 items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-[color,background-color,box-shadow,transform] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                active
                                  ? "bg-[#0B2C5C] text-white shadow-[inset_3px_0_0_0_#C69749]"
                                  : "text-slate-300 hover:translate-x-0.5 hover:bg-[#072248] hover:text-white"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <Icon
                                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                    active
                                      ? "scale-105 text-[#C69749]"
                                      : "text-slate-400"
                                  }`}
                                />
                                <span className="truncate">{item.label}</span>
                              </span>
                              {active && (
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-[#0E2B57] pt-3">
                  {NAV_SECTIONS.slice(-1).map((section) => (
                    <div key={section.title} className="space-y-1">
                      <p className="px-3 pb-1 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                        {section.title}
                      </p>
                      {section.items.map((item) => {
                        const Icon = getNavIcon(item.key);
                        const active =
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileDrawer}
                            className={`flex min-w-0 items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-[color,background-color,box-shadow,transform] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              active
                                ? "bg-[#0B2C5C] text-white shadow-[inset_3px_0_0_0_#C69749]"
                                : "text-slate-300 hover:translate-x-0.5 hover:bg-[#072248] hover:text-white"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon
                                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                  active ? "text-[#C69749]" : "text-slate-400"
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {active && (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </nav>
            </div>
          </div>
        )}

        {/* MOBILE BOTTOM TAB BAR */}
        <nav
          aria-label="Quick Navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg lg:hidden"
        >
          {MOBILE_TAB_ITEMS.map((item) => {
            const Icon = getNavIcon(item.key);
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[10px] font-semibold transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? "bg-[#031733] text-white"
                    : "text-slate-600 hover:bg-[#F6F7F9] hover:text-[#041E42]"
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
          variant="modal"
          dismissible={true}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => setAuthModalOpen(false)}
        />
      </div>
    </AdminGuard>
  );
}