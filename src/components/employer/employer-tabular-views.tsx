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
      { key: "jobs", label: "Recent Jobs", count: jobs.length, show: true },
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
            Workspace Overview Table
          </h3>
          <p className="text-xs text-slate-500">
            Quick tabular view of your roles, hiring team, and client mandates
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
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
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
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100">
          {jobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-600 sm:text-sm">
              No job postings yet. Create your first role to start receiving
              applications.
            </div>
          ) : (
            <table className="w-full min-w-[720px] table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[28%] py-3 pr-3 pl-4 align-middle">
                    Role Title
                  </th>
                  <th className="w-[22%] px-3 py-3 align-middle">
                    Location &amp; Mode
                  </th>
                  <th className="w-[12%] px-3 py-3 text-center align-middle">
                    Applicants
                  </th>
                  <th className="w-[15%] px-3 py-3 align-middle">Status</th>
                  <th className="w-[23%] py-3 pr-4 pl-3 text-right align-middle">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {jobs.slice(0, 8).map((job) => (
                  <tr
                    key={job.id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-3 pl-4 align-middle">
                      <p className="truncate font-semibold text-[#041E42]">
                        {job.job_title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {job.public_hiring_display || job.department}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-middle text-slate-700">
                      <p className="truncate">
                        {job.job_location || "India"} ·{" "}
                        {job.workplace_type
      ? ` · ${job.workplace_type.replaceAll("_", " ")}`
      : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-center align-middle font-semibold text-[#041E42] tabular-nums">
                      {job.applications_count ?? 0}
                    </td>
                    <td className="px-3 py-3 align-middle">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          JOB_STATUS_BADGE[job.status] ||
                          "border-slate-200 bg-slate-100 text-slate-700"
                        }`}
                      >
                        {job.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 pr-4 pl-3 text-right align-middle">
                      <div className="inline-flex shrink-0 items-center justify-end gap-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditJob(job)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                        >
                          <Edit3 className="h-3.5 w-3.5 shrink-0" />
                          <span>Edit</span>
                        </button>
                        <Link
                          href={`/employer/jobs/${job.id}/applicants`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#041E42] px-3 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                        >
                          <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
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
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100">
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
            <table className="w-full min-w-[580px] table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[38%] py-3 pr-3 pl-4 align-middle">
                    Client Name
                  </th>
                  <th className="w-[24%] px-3 py-3 align-middle">Industry</th>
                  <th className="w-[18%] px-3 py-3 align-middle">City</th>
                  <th className="w-[20%] py-3 pr-4 pl-3 text-right align-middle">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-3 pl-4 align-middle font-semibold text-[#041E42]">
                      <span className="inline-flex max-w-full items-center gap-1.5">
                        <Building2 className="h-4 w-4 shrink-0 text-[#B28336]" />
                        <span className="truncate">{client.client_name}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle text-slate-600">
                      <span className="block truncate">
                        {client.industry || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle text-slate-600">
                      <span className="block truncate">
                        {client.city || "—"}
                      </span>
                    </td>
                    <td className="py-3 pr-4 pl-3 text-right align-middle">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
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
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100">
          {team.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-600 sm:text-sm">
              No additional team members listed yet.
            </div>
          ) : (
            <table className="w-full min-w-[600px] table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[34%] py-3 pr-3 pl-4 align-middle">
                    Member Email
                  </th>
                  <th className="w-[22%] px-3 py-3 align-middle">Job Title</th>
                  <th className="w-[24%] px-3 py-3 align-middle">Roles</th>
                  <th className="w-[20%] py-3 pr-4 pl-3 text-right align-middle">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {team.map((member) => (
                  <tr
                    key={member.membership_id}
                    className="transition-colors hover:bg-[#FBF7F0]/50"
                  >
                    <td className="py-3 pr-3 pl-4 align-middle font-semibold text-[#041E42]">
                      <span className="inline-flex max-w-full items-center gap-1.5">
                        <Users className="h-4 w-4 shrink-0 text-[#B28336]" />
                        <span className="truncate">{member.email}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle text-slate-600">
                      <span className="block truncate">
                        {member.job_title || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-middle text-xs font-medium text-[#041E42]">
                      <span className="block truncate">
                        {member.roles.join(", ") || "Member"}
                      </span>
                    </td>
                    <td className="py-3 pr-4 pl-3 text-right align-middle">
                      <span className="inline-flex whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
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