"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, Building2, Edit3, Users } from "lucide-react";
import type { EmployerJobItem } from "@/types/employer-jobs";
import type { AgencyClientItem, EmployerTeamMember } from "@/types/employer";

type TabKey = "jobs" | "clients" | "team";

interface EmployerTabularViewsProps {
  isAgency: boolean;
  jobs: EmployerJobItem[];
  clients: AgencyClientItem[];
  team: EmployerTeamMember[];
  onEditJob: (job: EmployerJobItem) => void;
}

const JOB_STATUS_BADGE: Record<string, string> = {
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  PENDING_REVIEW: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  DRAFT: "border-slate-200 bg-slate-100 text-slate-700",
  PAUSED: "border-amber-200 bg-amber-50 text-amber-800",
  CLOSED: "border-slate-200 bg-slate-100 text-slate-500",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  EXPIRED: "border-slate-200 bg-slate-100 text-slate-500",
};

export function EmployerTabularViews({
  isAgency,
  jobs,
  clients,
  team,
  onEditJob,
}: EmployerTabularViewsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("jobs");

  const tabs: Array<{ key: TabKey; label: string; count: number; show: boolean }> =
    [
      { key: "jobs", label: "Recent Vacancies", count: jobs.length, show: true },
      {
        key: "clients",
        label: "Client Companies",
        count: clients.length,
        show: isAgency,
      },
      { key: "team", label: "Hiring Team", count: team.length, show: true },
    ];

  return (
    <section className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
            Workspace Directory Table
          </h3>
          <p className="text-xs text-slate-500">
            Quick tabular overview of your vacancies, team, and client mandates
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {tabs
            .filter((t) => t.show)
            .map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  activeTab === t.key
                    ? "bg-[#041E42] text-white"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    activeTab === t.key
                      ? "bg-white/15 text-[#C69749]"
                      : "bg-white text-slate-600"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
        </div>
      </div>

      {/* Tab 1: Jobs Table */}
      {activeTab === "jobs" && (
        <div className="mt-4 overflow-x-auto">
          {jobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-600 sm:text-sm">
              No job postings yet. Create your first vacancy to start receiving applications.
            </div>
          ) : (
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Role Title</th>
                  <th className="px-3 py-2.5">Location &amp; Mode</th>
                  <th className="px-3 py-2.5">Applicants</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.slice(0, 8).map((job) => (
                  <tr
                    key={job.id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#041E42]">
                        {job.job_title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {job.public_hiring_display || job.department}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      {job.job_location || "India"} · {job.workplace_type}
                    </td>
                    <td className="px-3 py-3 font-medium text-[#041E42]">
                      {job.applications_count ?? 0}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          JOB_STATUS_BADGE[job.status] ||
                          "border-slate-200 bg-slate-100 text-slate-700"
                        }`}
                      >
                        {job.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEditJob(job)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <Link
                          href={`/employer/jobs/${job.id}/applicants`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                        >
                          <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Applicants</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 2: Agency Clients Table */}
      {activeTab === "clients" && isAgency && (
        <div className="mt-4 overflow-x-auto">
          {clients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-600 sm:text-sm">
              No client companies registered yet. Add client mandates in{" "}
              <Link
                href="/employer/clients"
                className="font-semibold text-[#9A6F26] underline"
              >
                Agency Clients
              </Link>
              .
            </div>
          ) : (
            <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Client Name</th>
                  <th className="px-3 py-2.5">Industry</th>
                  <th className="px-3 py-2.5">City</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-4 font-semibold text-[#041E42]">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-[#B28336]" />
                        <span>{client.client_name}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {client.industry || "—"}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {client.city || "—"}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          client.is_verified
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        }`}
                      >
                        {client.is_verified ? "Verified" : "Pending Check"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: Team Table */}
      {activeTab === "team" && (
        <div className="mt-4 overflow-x-auto">
          {team.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-600 sm:text-sm">
              No additional team members listed yet.
            </div>
          ) : (
            <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Member Email</th>
                  <th className="px-3 py-2.5">Job Title</th>
                  <th className="px-3 py-2.5">Roles</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {team.map((member) => (
                  <tr
                    key={member.membership_id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-4 font-semibold text-[#041E42]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-[#B28336]" />
                        <span>{member.email}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {member.job_title || "—"}
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-[#041E42]">
                      {member.roles.join(", ") || "Member"}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                        {member.membership_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}