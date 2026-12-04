"use client";

import { Check, Minus, ShieldCheck } from "lucide-react";

const PERMISSION_ROWS = [
  {
    code: "ADMIN_SUPPORT_MANAGE",
    label: "Helpdesk Queue, Self-Claim, Public Replies & Internal Notes",
    agent: true,
    lead: true,
    superAdmin: true,
  },
  {
    code: "ADMIN_SUPPORT_ASSIGN",
    label: "Assign / Re-route Tickets Across Team & Escalate SLA",
    agent: false,
    lead: true,
    superAdmin: true,
  },
  {
    code: "ADMIN_USERS_MANAGE",
    label: "Inspect User 360° Dossiers, Candidates & CV Intelligence",
    agent: false,
    lead: true,
    superAdmin: true,
  },
  {
    code: "ADMIN_AUDIT_READ",
    label: "Explore Global Security & Operational Audit Logs",
    agent: false,
    lead: true,
    superAdmin: true,
  },
  {
    code: "ADMIN_COMPANIES_VERIFY",
    label: "Verify / Reject Direct Employers, Agencies & Jobs",
    agent: false,
    lead: false,
    superAdmin: true,
  },
  {
    code: "ADMIN_USER_STATUS_MANAGE",
    label: "Suspend / Reactivate Platform Accounts & Revoke Tokens",
    agent: false,
    lead: false,
    superAdmin: true,
  },
  {
    code: "ADMIN_STAFF_MANAGE",
    label: "Provision Staff, Update RBAC Roles & Trigger Workers",
    agent: false,
    lead: false,
    superAdmin: true,
  },
];

export function RbacMatrixTab() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#C69749]" />
          <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
            Works24 Admin Realm — Role &amp; Permission Governance Matrix
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Least-privilege access enforcement across internal support and
          governance staff.
        </p>
      </div>

      {/* Desktop Matrix Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-[#041E42] text-white">
              <th className="w-[46%] px-5 py-3.5 font-extrabold">
                Permission Scope
              </th>
              <th className="w-[18%] px-4 py-3.5 text-center font-extrabold">
                SUPPORT_AGENT
              </th>
              <th className="w-[18%] px-4 py-3.5 text-center font-extrabold">
                SUPPORT_LEAD
              </th>
              <th className="w-[18%] px-4 py-3.5 text-center font-extrabold text-[#C69749]">
                SUPER_ADMIN
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PERMISSION_ROWS.map((row) => (
              <tr key={row.code} className="hover:bg-[#F6F7F9]">
                <td className="px-5 py-3.5">
                  <p className="font-extrabold text-[#041E42]">{row.label}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {row.code}
                  </p>
                </td>
                {[row.agent, row.lead, row.superAdmin].map((allowed, idx) => (
                  <td key={idx} className="px-4 py-3.5 text-center">
                    {allowed ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <Minus className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Permission Cards */}
      <div className="space-y-2.5 lg:hidden">
        {PERMISSION_ROWS.map((row) => (
          <div
            key={row.code}
            className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs"
          >
            <p className="text-xs font-extrabold text-[#041E42]">{row.label}</p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-400">
              {row.code}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
              <span
                className={`rounded-lg px-2 py-1 ${
                  row.agent
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                Agent: {row.agent ? "Yes" : "No"}
              </span>
              <span
                className={`rounded-lg px-2 py-1 ${
                  row.lead
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                Lead: {row.lead ? "Yes" : "No"}
              </span>
              <span className="rounded-lg bg-[#041E42] px-2 py-1 text-[#C69749]">
                Super Admin: Yes
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}