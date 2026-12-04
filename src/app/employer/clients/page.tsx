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
  MapPin,
  Plus,
  Search,
  ShieldAlert,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { AddClientModal } from "@/components/employer/add-client-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

export default function EmployerClientsPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];
  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";

  const [searchQuery, setSearchQuery] = useState("");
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
        title: "Client Registered",
        message: `${created.client_name} has been added to your client registry.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-clients"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Unable to Add Client",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const clients = clientsQuery.data ?? [];

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {!isAgency ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs sm:p-12">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#C69749]" />
          <h1 className="mt-3 text-lg font-extrabold text-[#041E42]">
            Client Registry is for Recruitment Agencies
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
            Your active workspace is set to <strong>Direct Employer</strong>. If you recruit on behalf of client companies, switch your account type on your Hiring Profile.
          </p>
          <Link
            href="/employer/profile"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
          >
            Go to Hiring Profile
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
                Client Company Registry ({clients.length})
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Manage client companies you recruit for and control client confidentiality per vacancy
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] sm:w-auto"
            >
              <Plus className="h-4 w-4 text-[#C69749]" />
              <span>Add Client Company</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="rounded-2xl border border-slate-200/95 bg-white p-3.5 shadow-2xs sm:p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search registered client companies by name..."
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pr-4 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Client Cards Grid */}
          {clientsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          ) : clients.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
              <Building2 className="mx-auto h-10 w-10 text-slate-300" />
              <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
                {searchQuery
                  ? "No matching clients found"
                  : "No client companies registered yet"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Add a client company before posting vacancies on their behalf.
              </p>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Add First Client
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {clients.map((client) => (
                <article
                  key={client.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 hover:border-[#041E42]/45 sm:p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-base font-extrabold text-[#041E42]">
                        {client.client_name}
                      </h2>
                      {client.is_verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Client
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold text-[#041E42]">
                          <Clock className="h-3 w-3" />
                          Pending Review
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600">
                      {client.industry && <span>{client.industry}</span>}
                      {client.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                          {client.city}
                        </span>
                      )}
                      {client.website && (
                        <a
                          href={client.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#041E42] hover:text-[#C69749]"
                        >
                          <span>Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <span className="text-[11px] text-slate-400">
                      Added{" "}
                      {new Date(client.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>

                    <Link
                      href={`/employer/jobs/new?client_id=${client.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C69749] px-3.5 py-2 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336]"
                    >
                      <span>Post Vacancy</span>
                      <ArrowRight className="h-3.5 w-3.5" />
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