"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  Headphones,
  PlusCircle,
  Users,
  UserSquare2,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { EmployerGuard } from "@/components/shared/route-guards";
import { SupportWidgetModal } from "@/components/shared/support-widget-modal";
import { useAuthStore } from "@/store/auth-store";

export function EmployerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, setActiveCompanyId } = useAuthStore();

  const companies = platformUser?.companies ?? [];
  const activeCompany =
    companies.find((c) => c.company_id === activeCompanyId) ?? companies[0];
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";

  const navItems = [
    {
      href: "/employer/jobs",
      label: "Manage Jobs",
      shortLabel: "Jobs",
      icon: Briefcase,
    },
    {
      href: "/employer/jobs/new",
      label: isAgency ? "Post Client Vacancy" : "Post a Job",
      shortLabel: "Post Job",
      icon: PlusCircle,
    },
    ...(isAgency
      ? [
          {
            href: "/employer/clients",
            label: "Client Registry",
            shortLabel: "Clients",
            icon: UserSquare2,
          },
        ]
      : []),
    {
      href: "/employer/profile",
      label: "Hiring Profile",
      shortLabel: "Profile",
      icon: Building2,
    },
    {
      href: "/employer/team",
      label: "Recruiter Team",
      shortLabel: "Team",
      icon: Users,
    },
    {
      href: "/platform/support",
      label: "Help & Support",
      shortLabel: "Support",
      icon: Headphones,
    },
  ];

  const handleWorkspaceSwitch = (nextCompanyId: string) => {
    setActiveCompanyId(nextCompanyId);
    queryClient.invalidateQueries({ queryKey: ["employer-"] });
    queryClient.invalidateQueries();
  };

  return (
    <EmployerGuard>
      <div className="min-h-screen bg-[#F6F7F9] pb-20 text-[#041E42] lg:pb-10">
        <Navbar />

        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          {/* Workspace Context Strip */}
          {activeCompany && (
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/95 bg-white px-4 py-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-extrabold text-[#C69749]">
                  {isAgency ? "RECRUITMENT AGENCY" : "DIRECT EMPLOYER"}
                </span>
                <span className="text-sm font-extrabold text-[#041E42]">
                  {activeCompany.company_name}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    activeCompany.verification_status === "VERIFIED"
                      ? "bg-emerald-600 text-white"
                      : activeCompany.verification_status === "REJECTED"
                        ? "bg-red-600 text-white"
                        : "bg-amber-500 text-[#041E42]"
                  }`}
                >
                  {activeCompany.verification_status}
                </span>
              </div>

              {companies.length > 1 && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="workspace-switcher"
                    className="text-xs font-bold text-slate-500"
                  >
                    Workspace:
                  </label>
                  <select
                    id="workspace-switcher"
                    value={activeCompany.company_id}
                    onChange={(e) => handleWorkspaceSwitch(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-1.5 text-xs font-extrabold text-[#041E42] focus:border-[#041E42] focus:outline-none"
                  >
                    {companies.map((comp) => (
                      <option key={comp.company_id} value={comp.company_id}>
                        {comp.company_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:col-span-3 lg:block">
              <nav className="sticky top-6 space-y-1.5 rounded-2xl border border-slate-200/95 bg-white p-3 shadow-2xs">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/employer/jobs" &&
                      pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition ${
                        active
                          ? "bg-[#041E42] text-white shadow-2xs"
                          : "text-slate-700 hover:bg-slate-100 hover:text-[#041E42]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#C69749]" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>

            {/* Main Workspace Content */}
            <main className="lg:col-span-9">{children}</main>
          </div>
        </div>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Employer mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white px-1 py-2 shadow-lg lg:hidden"
        >
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold transition ${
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
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* Floating Support Bot & Pop-Up Helpdesk (Scoped to Active Company) */}
        <SupportWidgetModal companyId={activeCompany?.company_id} />
      </div>
    </EmployerGuard>
  );
}