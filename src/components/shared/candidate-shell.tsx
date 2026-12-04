"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  Briefcase,
  Eye,
  FileCheck2,
  Headphones,
  LayoutDashboard,
  UserCog,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { CandidateGuard } from "@/components/shared/route-guards";
import { SupportWidgetModal } from "@/components/shared/support-widget-modal";

const NAV_ITEMS = [
  { href: "/candidate/home", label: "Career Home", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/candidate/profile", label: "My Profile", shortLabel: "Profile", icon: UserCog },
  { href: "/candidate/cv-tools", label: "CV & 100-Pt Sync", shortLabel: "CV Sync", icon: FileCheck2 },
  { href: "/candidate/applications", label: "Applications", shortLabel: "Applied", icon: Briefcase },
  { href: "/candidate/saved-jobs", label: "Saved Jobs", shortLabel: "Saved", icon: Bookmark },
  { href: "/candidate/alerts", label: "Job Alerts", shortLabel: "Alerts", icon: Bell },
  { href: "/candidate/visibility", label: "Visibility", shortLabel: "Privacy", icon: Eye },
  { href: "/platform/support", label: "Help & Support", shortLabel: "Support", icon: Headphones },
];

export function CandidateShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <CandidateGuard>
      <div className="min-h-screen bg-[#F6F7F9] pb-20 text-[#041E42] lg:pb-10">
        <Navbar />

        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Desktop Left Navigation Rail */}
            <aside className="hidden lg:col-span-3 lg:block">
              <nav className="sticky top-6 space-y-1.5 rounded-2xl border border-slate-200/95 bg-white p-3 shadow-2xs">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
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
          aria-label="Candidate mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white px-1 py-2 shadow-lg lg:hidden"
        >
          {NAV_ITEMS.slice(0, 5).map((item) => {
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

        {/* Floating Support Bot & Pop-Up Helpdesk */}
        <SupportWidgetModal />
      </div>
    </CandidateGuard>
  );
}