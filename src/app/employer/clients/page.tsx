"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  LayoutGrid,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  Table2,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { AddClientModal } from "@/components/employer/add-client-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

type ViewMode = "cards" | "table";
type VerifyFilter = "ALL" | "VERIFIED" | "PENDING";

export default function EmployerClientsPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const activeCompany =
    getActiveCompany() ??
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";

  const [searchQuery, setSearchQuery] = useState("");
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const clientsQuery = useQuery({
    queryKey: ["employer-clients", activeCompanyId, searchQuery],
    queryFn: () => employerApi.listClients(searchQuery),
    enabled: Boolean(isAgency),
  });

  const createClientMutation = useMutation({
    mutationFn: employerApi.createClient,
    onSuccess: (created) => {
      setAddModalOpen(false);
      setToast({
        type: "success",
        title: "Client Company Added",
        message: `${created.client_name} is now available for client job mandates.`,
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-clients", activeCompanyId],
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Could Not Add Client",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const allClients = clientsQuery.data ?? [];
  const filteredClients = allClients.filter((client) => {
    if (verifyFilter === "VERIFIED") return Boolean(client.is_verified);
    if (verifyFilter === "PENDING") return !client.is_verified;
    return true;
  });

  const verifiedCount = allClients.filter((c) => c.is_verified).length;
  const pendingCount = allClients.filter((c) => !c.is_verified).length;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {!isAgency ? (
        <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-12">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#B28336]" />
          <h1 className="mt-3 text-lg font-semibold text-[#041E42] sm:text-xl">
            Client Registry Is for Recruitment Agencies
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
            Your active workspace is set to{" "}
            <strong className="font-semibold text-[#041E42]">
              Direct Employer
            </strong>
            . If you recruit on behalf of client companies, switch your account type on your Hiring Profile.
          </p>
          <Link
            href="/employer/profile"
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C] sm:text-sm"
          >
            <span>Go to Hiring Profile</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top Adaptive Header */}
          <div
            style={{ perspective: "1200px" }}
            className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6"
          >
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                {activeCompany?.company_name || "Agency Workspace"}
              </span>
              <h1 className="mt-1.5 text-xl font-semibold text-[#041E42] sm:text-2xl">
                Client Company Registry ({allClients.length})
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Manage client companies you recruit for and launch vacancies for any registered mandate.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
            >
              <Plus className="h-4 w-4 text-[#C69749]" />
              <span>Add Client Company</span>
            </button>
          </div>

          {/* Summary KPI Strip */}
          <section
            style={{ perspective: "1200px" }}
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
          >
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Registered Clients
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
                {allClients.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Available in job posting
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Verified Clients
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-emerald-700 sm:text-3xl">
                {verifiedCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Confirmed client mandates
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Pending Verification
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] sm:text-3xl">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Awaiting review check
              </p>
            </div>
          </section>

          {/* Filter, Search & View Mode Bar */}
          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
                {(
                  [
                    { key: "ALL", label: "All Clients" },
                    { key: "VERIFIED", label: "Verified" },
                    { key: "PENDING", label: "Pending Review" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setVerifyFilter(tab.key)}
                    className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      verifyFilter === tab.key
                        ? "bg-[#041E42] text-white"
                        : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex self-start rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 sm:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    viewMode === "cards"
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    viewMode === "table"
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Table</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search client companies by name..."
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pr-4 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-[#F6F7F9]/80 px-3.5 py-2 text-xs text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B28336]" />
              <span>
                Note: Click &ldquo;Post Vacancy&rdquo; on any client to pre-select them in the job wizard. You can also mark a client name confidential per job post.
              </span>
            </div>
          </div>

          {/* Client Cards Grid / Table View */}
          {clientsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
              <Building2 className="mx-auto h-10 w-10 text-[#B28336]" />
              <h2 className="mt-3 text-base font-semibold text-[#041E42] sm:text-lg">
                {searchQuery || verifyFilter !== "ALL"
                  ? "No matching client companies"
                  : "No client companies registered yet"}
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Add a client company to post vacancies on their behalf.
              </p>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C] sm:text-sm"
              >
                <Plus className="h-4 w-4 text-[#C69749]" />
                <span>Add First Client</span>
              </button>
            </div>
          ) : viewMode === "table" ? (
            <div className="animate-auth-enter overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_0_0_rgba(4,30,66,0.06)]">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                    <th className="py-3.5 pr-4 pl-5">Client Company</th>
                    <th className="px-3 py-3.5">Industry &amp; City</th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="py-3.5 pr-5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-[#FBF7F0]/55"
                    >
                      <td className="py-3.5 pr-4 pl-5">
                        <p className="font-semibold text-[#041E42]">
                          {client.client_name}
                        </p>
                        {client.website && (
                          <a
                            href={client.website}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] hover:text-[#041E42]"
                          >
                            <span>Website</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-600 sm:text-sm">
                        <span>{client.industry || "General"}</span>
                        {client.city && <span> · {client.city}</span>}
                      </td>
                      <td className="px-3 py-3.5">
                        {client.is_verified ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-medium text-[#9A6F26]">
                            <Clock className="h-3.5 w-3.5 text-[#B28336]" />
                            <span>Pending Review</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <Link
                          href={`/employer/jobs/new?client_id=${client.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                        >
                          <span>Post Vacancy</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              style={{ perspective: "1200px" }}
              className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
            >
              {filteredClients.map((client, idx) => (
                <article
                  key={client.id}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="animate-auth-enter flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_14px_28px_-12px_rgba(4,30,66,0.15)]"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="line-clamp-1 text-base font-semibold text-[#041E42] sm:text-lg">
                        {client.client_name}
                      </h2>
                      {client.is_verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                          <Clock className="h-3 w-3 text-[#B28336]" />
                          <span>Pending Review</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-600 sm:text-sm">
                      {client.industry && (
                        <span className="font-medium text-[#041E42]">
                          {client.industry}
                        </span>
                      )}
                      {client.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>{client.city}</span>
                        </span>
                      )}
                      {client.website && (
                        <a
                          href={client.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#9A6F26] hover:text-[#041E42]"
                        >
                          <span>Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <span className="text-xs text-slate-400">
                      Added{" "}
                      {new Date(client.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>

                    <Link
                      href={`/employer/jobs/new?client_id=${client.id}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white shadow-[0_2px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C]"
                    >
                      <span>Post Vacancy</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <AddClientModal
        isOpen={addModalOpen}
        isSubmitting={createClientMutation.isPending}
        onClose={() => setAddModalOpen(false)}
        onSubmit={(payload) => createClientMutation.mutate(payload)}
      />
    </EmployerShell>
  );
}