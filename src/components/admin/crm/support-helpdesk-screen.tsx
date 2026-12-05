"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Headphones,
  Loader2,
  Lock,
  Search,
  Send,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { SideToastState } from "@/components/shared/side-toast";
import type {
  SupportQueueView,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/types/admin-support-crm";

interface SupportHelpdeskScreenProps {
  onToast: (t: SideToastState) => void;
}

type TicketModalTab = "thread" | "assign" | "requester";

export function SupportHelpdeskScreen({ onToast }: SupportHelpdeskScreenProps) {
  const queryClient = useQueryClient();
  const { adminUser } = useAuthStore();

  const [mounted, setMounted] = useState(false);

  // Queue filters
  const [queueView, setQueueView] = useState<SupportQueueView>("all");
  const [statusFilter, setStatusFilter] = useState<SupportTicketStatus | "ALL">(
    "ALL"
  );
  const [priorityFilter, setPriorityFilter] = useState<
    SupportTicketPriority | "ALL"
  >("ALL");
  const [search, setSearch] = useState("");
  const [showWorkload, setShowWorkload] = useState(false);

  // Ticket Resolution Modal state
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTab, setModalTab] = useState<TicketModalTab>("thread");

  // Composer & Assign state
  const [replyBody, setReplyBody] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [markResolvedOnSend, setMarkResolvedOnSend] = useState(false);
  const [targetAssigneeId, setTargetAssigneeId] = useState<string>("");
  const [targetPriority, setTargetPriority] = useState<string>("");
  const [targetStatus, setTargetStatus] = useState<string>("");
  const [statusReason, setStatusReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!activeTicketId) {
      setModalVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTicketModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTicketId]);

  const openTicketModal = (
    ticketId: string,
    defaultTab: TicketModalTab = "thread"
  ) => {
    setActiveTicketId(ticketId);
    setModalTab(defaultTab);
    setReplyBody("");
    setIsInternalNote(false);
    setMarkResolvedOnSend(false);
    setStatusReason("");
  };

  const closeTicketModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setActiveTicketId(null);
      setTargetAssigneeId("");
      setTargetPriority("");
      setTargetStatus("");
    }, 220);
  };

  // Queries
  const dashboardQuery = useQuery({
    queryKey: ["admin-support-team-dashboard"],
    queryFn: adminSupportCrmApi.getTeamDashboard,
    staleTime: 25_000,
    refetchInterval: 45_000,
  });

  const ticketsQuery = useQuery({
    queryKey: [
      "admin-support-tickets",
      queueView,
      statusFilter,
      priorityFilter,
      search,
    ],
    queryFn: () =>
      adminSupportCrmApi.listTickets({
        queue_view: queueView,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        priority: priorityFilter === "ALL" ? undefined : priorityFilter,
        q: search || undefined,
        limit: 50,
      }),
    staleTime: 20_000,
    refetchInterval: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["admin-support-ticket-detail", activeTicketId],
    queryFn: () => adminSupportCrmApi.getTicketDetail(activeTicketId!),
    enabled: Boolean(activeTicketId),
  });

  const requesterDossierQuery = useQuery({
    queryKey: [
      "admin-user-dossier",
      detailQuery.data?.requester.user_id ?? "none",
    ],
    queryFn: () =>
      adminGovernanceApi.getUserDossier(detailQuery.data!.requester.user_id),
    enabled:
      Boolean(detailQuery.data?.requester.user_id) && modalTab === "requester",
  });

  // Mutations
  const sendMessageMutation = useMutation({
    mutationFn: () =>
      adminSupportCrmApi.postStaffMessage(activeTicketId!, {
        message: replyBody.trim(),
        is_internal_note: isInternalNote,
        mark_resolved: isInternalNote ? false : markResolvedOnSend,
      }),
    onSuccess: (updated) => {
      setReplyBody("");
      setMarkResolvedOnSend(false);
      queryClient.invalidateQueries({
        queryKey: ["admin-support-ticket-detail", updated.id],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: isInternalNote ? "Internal Note Saved" : "Reply Sent to User",
        message: isInternalNote
          ? `Private note added to ${updated.ticket_code}.`
          : `Response sent on ${updated.ticket_code} (${updated.status}).`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Message Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const assignMutation = useMutation({
    mutationFn: (payload: {
      ticketId: string;
      assigned_to_user_id?: string | null;
      priority?: SupportTicketPriority | null;
    }) =>
      adminSupportCrmApi.assignOrEscalateTicket(payload.ticketId, {
        assigned_to_user_id: payload.assigned_to_user_id,
        priority: payload.priority,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-support-ticket-detail", updated.id],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: "Ticket Updated",
        message: `${updated.ticket_code} assignment / priority saved.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Assignment Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const statusMutation = useMutation({
    mutationFn: () =>
      adminSupportCrmApi.updateTicketStatus(activeTicketId!, {
        status: targetStatus as SupportTicketStatus,
        internal_reason: statusReason.trim() || undefined,
      }),
    onSuccess: (updated) => {
      setStatusReason("");
      queryClient.invalidateQueries({
        queryKey: ["admin-support-ticket-detail", updated.id],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: "Status Changed",
        message: `${updated.ticket_code} set to ${updated.status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Status Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const kpis = dashboardQuery.data?.kpis;
  const workload = dashboardQuery.data?.team_workload ?? [];
  const tickets = ticketsQuery.data?.items ?? [];
  const activeTicket = detailQuery.data;

  const canAssignOthers = Boolean(
    adminUser?.permissions.includes("ADMIN_SUPPORT_ASSIGN") ||
      adminUser?.roles.includes("SUPER_ADMIN") ||
      adminUser?.roles.includes("SUPPORT_LEAD")
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Live Helpdesk KPIs Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: "Unassigned",
            value: kpis?.unassigned_count ?? 0,
            view: "unassigned" as const,
            accent: "text-[#9A6F26]",
          },
          {
            label: "Open",
            value: kpis?.open_count ?? 0,
            view: "all" as const,
            accent: "text-[#041E42]",
          },
          {
            label: "In Progress",
            value: kpis?.in_progress_count ?? 0,
            view: "my_queue" as const,
            accent: "text-[#041E42]",
          },
          {
            label: "SLA Breached",
            value: kpis?.sla_breached_count ?? 0,
            view: "sla_breached" as const,
            accent: "text-red-600",
          },
          {
            label: "Resolved Today",
            value: kpis?.resolved_today_count ?? 0,
            view: "all" as const,
            accent: "text-emerald-700",
          },
          {
            label: "Avg CSAT",
            value: kpis?.average_csat != null ? `${kpis.average_csat}/5` : "—",
            view: "all" as const,
            accent: "text-[#9A6F26]",
          },
        ].map((item) => {
          const isSelected = queueView === item.view && item.view !== "all";
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setQueueView(item.view)}
              className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 sm:p-4 ${
                isSelected
                  ? "border-[#041E42] bg-[#041E42] text-white shadow-sm"
                  : "border-slate-200/90 bg-white text-[#041E42] shadow-[0_3px_0_0_rgba(4,30,66,0.05)] hover:border-[#C69749]"
              }`}
            >
              <p
                className={`text-[10px] font-semibold tracking-wider uppercase ${
                  isSelected ? "text-slate-200" : "text-slate-500"
                }`}
              >
                {item.label}
              </p>
              <p
                className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${
                  isSelected ? "text-[#C69749]" : item.accent
                }`}
              >
                {item.value}
              </p>
            </button>
          );
        })}
      </section>

      {/* Solid Queue Views + Team Workload Toggle */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {[
            { id: "all" as const, label: "All Tickets" },
            { id: "my_queue" as const, label: "My Queue" },
            { id: "unassigned" as const, label: "Unassigned Pool" },
            { id: "sla_breached" as const, label: "SLA Breached" },
          ].map((tab) => {
            const active = queueView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQueueView(tab.id)}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowWorkload((w) => !w)}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 text-xs font-semibold text-[#9A6F26] transition-all hover:bg-[#C69749] hover:text-[#041E42]"
        >
          <Users className="h-3.5 w-3.5 shrink-0" />
          <span>
            {showWorkload
              ? "Hide Team Workload"
              : `Team Workload (${workload.length})`}
          </span>
        </button>
      </div>

      {/* Collapsible Agent Workload Cards */}
      {showWorkload && (
        <div className="animate-[fadeSlideUp_200ms_cubic-bezier(0.22,1,0.36,1)_both] grid grid-cols-1 gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-4 sm:grid-cols-2 lg:grid-cols-3">
          {workload.map((agent) => (
            <div
              key={agent.staff_user_id}
              className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-[#041E42]">
                  {agent.email}
                </p>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-[#C69749]">
                  {agent.roles[0] || "STAFF"}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600 tabular-nums">
                <span>Active: {agent.active_tickets}</span>
                <span className="text-emerald-700">
                  Resolved: {agent.resolved_tickets}
                </span>
                {agent.sla_breached_tickets > 0 && (
                  <span className="font-semibold text-red-600">
                    Breached: {agent.sla_breached_tickets}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Aligned Search & Status/Priority Filter Row */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search TKT-2026-..., subject, or requester email..."
            className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as SupportTicketStatus | "ALL")
          }
          className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="WAITING_ON_USER">Waiting on User</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as SupportTicketPriority | "ALL")
          }
          className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      {/* Ticket Queue List */}
      {ticketsQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Headphones className="mx-auto h-9 w-9 text-[#B28336]" />
          <p className="mt-2.5 text-sm font-semibold text-[#041E42]">
            No support tickets match the selected filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
            <table className="w-full min-w-[1020px] table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[14%] py-3.5 pr-3 pl-5">Ticket ID</th>
                  <th className="w-[25%] px-3 py-3.5">Subject &amp; Category</th>
                  <th className="w-[20%] px-3 py-3.5">Requester</th>
                  <th className="w-[14%] px-3 py-3.5">Priority &amp; SLA</th>
                  <th className="w-[15%] px-3 py-3.5">Assignee</th>
                  <th className="w-[12%] py-3.5 pr-5 pl-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    className="align-middle transition-colors hover:bg-[#FBF7F0]/45"
                  >
                    <td className="py-3.5 pr-3 pl-5">
                      <p className="whitespace-nowrap font-semibold text-[#041E42]">
                        {t.ticket_code}
                      </p>
                      <span
                        className={`mt-1 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          t.status === "RESOLVED" || t.status === "CLOSED"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-[#F6F7F9] text-[#041E42] border border-slate-200"
                        }`}
                      >
                        {t.status.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <p className="truncate text-sm font-semibold text-[#041E42]">
                        {t.subject}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {t.category.replaceAll("_", " ")}
                      </p>
                    </td>

                    <td className="px-3 py-3.5">
                      <p className="truncate font-medium text-slate-800">
                        {t.requester.email || "—"}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {t.requester.persona}
                        {t.requester.company_name
                          ? ` · ${t.requester.company_name}`
                          : ""}
                      </p>
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex whitespace-nowrap items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          t.priority === "URGENT"
                            ? "bg-red-600 text-white"
                            : t.priority === "HIGH"
                              ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                              : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {t.priority}
                      </span>
                      {t.is_sla_breached && (
                        <p className="mt-1 inline-flex items-center gap-0.5 whitespace-nowrap text-[10px] font-semibold text-red-600">
                          <AlertTriangle className="h-3 w-3" />
                          <span>SLA Breached</span>
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-slate-700">
                      {t.assignee ? (
                        <span className="block truncate font-medium">
                          {t.assignee.email}
                        </span>
                      ) : (
                        <span className="whitespace-nowrap font-semibold text-[#9A6F26]">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 pr-5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!t.assignee && adminUser && (
                          <button
                            type="button"
                            disabled={assignMutation.isPending}
                            onClick={() =>
                              assignMutation.mutate({
                                ticketId: t.id,
                                assigned_to_user_id: adminUser.id,
                              })
                            }
                            className="cursor-pointer whitespace-nowrap rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#9A6F26] transition hover:bg-[#C69749] hover:text-[#041E42]"
                          >
                            Claim
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openTicketModal(t.id, "thread")}
                          className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-[#041E42] px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#0A2E5C]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Solve</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Adaptive Cards */}
          <div className="space-y-3 lg:hidden">
            {tickets.map((t) => (
              <article
                key={t.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all hover:border-[#C69749]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#9A6F26]">
                        {t.ticket_code}
                      </span>
                      <span className="rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {t.priority}
                      </span>
                      {t.is_sla_breached && (
                        <span className="text-[10px] font-semibold text-red-600">
                          SLA Breached
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-[#041E42]">
                      {t.subject}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {t.requester.email} · {t.status.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  {!t.assignee && adminUser && (
                    <button
                      type="button"
                      onClick={() =>
                        assignMutation.mutate({
                          ticketId: t.id,
                          assigned_to_user_id: adminUser.id,
                        })
                      }
                      className="cursor-pointer whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-semibold text-[#9A6F26]"
                    >
                      Claim
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openTicketModal(t.id, "thread")}
                    className="flex-1 cursor-pointer rounded-xl bg-[#041E42] py-2 text-xs font-medium text-white"
                  >
                    Open &amp; Resolve
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* PORTAL-MOUNTED 3-TAB TICKET RESOLUTION MODAL */}
      {mounted &&
        activeTicketId &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Resolve Support Ticket"
            onClick={closeTicketModal}
            className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
              modalVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[82dvh] sm:rounded-3xl ${
                modalVisible
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-8 scale-[0.98] opacity-0"
              }`}
            >
              <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
                <div className="h-1.5 w-10 rounded-full bg-slate-300" />
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <Headphones className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#9A6F26]">
                        {activeTicket?.ticket_code || "Loading..."}
                      </span>
                      {activeTicket && (
                        <span className="rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-white">
                          {activeTicket.status}
                        </span>
                      )}
                    </div>
                    <h3 className="truncate text-sm font-semibold text-[#041E42]">
                      {activeTicket?.subject || "Loading Ticket..."}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeTicketModal}
                  aria-label="Close ticket modal"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 3-Tab Switcher */}
              <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-slate-100 bg-[#F6F7F9] p-2">
                {[
                  { id: "thread" as const, label: "Thread & Reply" },
                  { id: "assign" as const, label: "Assign & SLA" },
                  { id: "requester" as const, label: "Requester Info" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setModalTab(t.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-xl py-2 text-xs font-semibold transition-all ${
                      modalTab === t.id
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:bg-white hover:text-[#041E42]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-5">
                {detailQuery.isLoading || !activeTicket ? (
                  <div className="space-y-3">
                    <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                    <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                  </div>
                ) : (
                  <div
                    key={modalTab}
                    className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] space-y-4"
                  >
                    {modalTab === "thread" && (
                      <>
                        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                          {activeTicket.messages.map((m) => (
                            <div
                              key={m.message_id}
                              className={`rounded-2xl p-3 text-xs ${
                                m.is_internal_note
                                  ? "border border-[#C69749] bg-[#FBF7F0] text-[#041E42]"
                                  : m.sender_type === "SUPPORT_STAFF"
                                    ? "ml-6 bg-[#041E42] text-white"
                                    : "mr-6 border border-slate-200 bg-[#F6F7F9] text-slate-800"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold opacity-80">
                                <span className="flex items-center gap-1">
                                  {m.is_internal_note && (
                                    <Lock className="h-3 w-3 text-[#B28336]" />
                                  )}
                                  {m.is_internal_note
                                    ? "Internal Team Note (Hidden from User)"
                                    : m.sender_type === "USER"
                                      ? activeTicket.requester.email ||
                                        "Requester"
                                      : "Support Specialist"}
                                </span>
                                <span>
                                  {new Date(m.created_at).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}
                                </span>
                              </div>
                              <p className="mt-1.5 whitespace-pre-line leading-relaxed">
                                {m.body}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F6F7F9]/75 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => setIsInternalNote(false)}
                                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                  !isInternalNote
                                    ? "bg-[#041E42] text-white"
                                    : "border border-slate-200 bg-white text-slate-600"
                                }`}
                              >
                                Public Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsInternalNote(true);
                                  setMarkResolvedOnSend(false);
                                }}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                  isInternalNote
                                    ? "bg-[#C69749] text-[#041E42]"
                                    : "border border-slate-200 bg-white text-slate-600"
                                }`}
                              >
                                <Lock className="h-3 w-3" />
                                <span>Internal Note</span>
                              </button>
                            </div>

                            {!isInternalNote && (
                              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                <input
                                  type="checkbox"
                                  checked={markResolvedOnSend}
                                  onChange={(e) =>
                                    setMarkResolvedOnSend(e.target.checked)
                                  }
                                  className="h-3.5 w-3.5 accent-emerald-600"
                                />
                                <span>Resolve on Send</span>
                              </label>
                            )}
                          </div>

                          <textarea
                            rows={2}
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder={
                              isInternalNote
                                ? "Write a private handoff note for support staff..."
                                : "Write a public reply (triggers email alert to user)..."
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none"
                          />

                          <button
                            type="button"
                            disabled={
                              sendMessageMutation.isPending ||
                              replyBody.trim().length < 2
                            }
                            onClick={() => sendMessageMutation.mutate()}
                            className={`flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition active:scale-[0.98] disabled:opacity-50 ${
                              isInternalNote
                                ? "bg-[#C69749] text-[#041E42] hover:bg-[#B28336]"
                                : markResolvedOnSend
                                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                  : "bg-[#041E42] text-white hover:bg-[#0A2E5C]"
                            }`}
                          >
                            {sendMessageMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isInternalNote
                                ? "Post Private Team Note"
                                : markResolvedOnSend
                                  ? "Send Reply & Mark Resolved"
                                  : "Send Public Reply"}
                            </span>
                          </button>
                        </div>
                      </>
                    )}

                    {modalTab === "assign" && (
                      <div className="space-y-4">
                        <div className="space-y-2.5 rounded-2xl bg-[#F6F7F9] p-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                            <UserPlus className="h-4 w-4 text-[#B28336]" />
                            <span>Assignment &amp; Priority Escalation</span>
                          </p>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                                Assign Specialist
                              </label>
                              <select
                                value={
                                  targetAssigneeId ||
                                  activeTicket.assignee?.user_id ||
                                  ""
                                }
                                onChange={(e) =>
                                  setTargetAssigneeId(e.target.value)
                                }
                                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-[#041E42]"
                              >
                                <option value="">Keep Current Assignee</option>
                                {adminUser && (
                                  <option value={adminUser.id}>
                                    Assign to Me ({adminUser.email})
                                  </option>
                                )}
                                {canAssignOthers &&
                                  workload.map((st) => (
                                    <option
                                      key={st.staff_user_id}
                                      value={st.staff_user_id}
                                    >
                                      {st.email} ({st.roles[0]})
                                    </option>
                                  ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                                Priority Level
                              </label>
                              <select
                                value={targetPriority || activeTicket.priority}
                                onChange={(e) =>
                                  setTargetPriority(e.target.value)
                                }
                                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-[#041E42]"
                              >
                                <option value="LOW">LOW (48h)</option>
                                <option value="MEDIUM">MEDIUM (24h)</option>
                                <option value="HIGH">HIGH (12h)</option>
                                <option value="URGENT">URGENT (4h)</option>
                              </select>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={assignMutation.isPending}
                            onClick={() =>
                              assignMutation.mutate({
                                ticketId: activeTicket.id,
                                assigned_to_user_id:
                                  targetAssigneeId || undefined,
                                priority:
                                  (targetPriority as SupportTicketPriority) ||
                                  undefined,
                              })
                            }
                            className="min-h-10 w-full cursor-pointer rounded-xl bg-[#041E42] py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                          >
                            Save Assignment / Priority
                          </button>
                        </div>

                        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            <span>Lifecycle Status Override</span>
                          </p>

                          <select
                            value={targetStatus || activeTicket.status}
                            onChange={(e) => setTargetStatus(e.target.value)}
                            className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42]"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="WAITING_ON_USER">
                              WAITING_ON_USER
                            </option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>

                          <input
                            type="text"
                            value={statusReason}
                            onChange={(e) => setStatusReason(e.target.value)}
                            placeholder="Optional internal audit note..."
                            className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs text-[#041E42]"
                          />

                          <button
                            type="button"
                            disabled={
                              statusMutation.isPending ||
                              !targetStatus ||
                              targetStatus === activeTicket.status
                            }
                            onClick={() => statusMutation.mutate()}
                            className="min-h-10 w-full cursor-pointer rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Update Ticket Status
                          </button>
                        </div>
                      </div>
                    )}

                    {modalTab === "requester" && (
                      <div className="space-y-3">
                        <div className="rounded-2xl bg-[#F6F7F9] p-3.5 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-[#041E42]">
                            <UserCheck className="h-4 w-4 text-[#B28336]" />
                            <span>{activeTicket.requester.email}</span>
                          </p>
                          <p className="mt-1 text-slate-600">
                            Persona: {activeTicket.requester.persona}
                            {activeTicket.requester.company_name
                              ? ` · ${activeTicket.requester.company_name}`
                              : ""}
                          </p>
                          {activeTicket.related_resource_type !== "NONE" && (
                            <p className="mt-1 font-semibold text-[#9A6F26]">
                              Linked {activeTicket.related_resource_type}:{" "}
                              {activeTicket.related_resource_id}
                            </p>
                          )}
                        </div>

                        {requesterDossierQuery.isLoading ? (
                          <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                        ) : (
                          requesterDossierQuery.data?.candidate_context && (
                            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 p-3 text-xs">
                              <div>
                                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                  Name
                                </p>
                                <p className="mt-0.5 truncate font-semibold text-[#041E42]">
                                  {
                                    requesterDossierQuery.data
                                      .candidate_context.full_name
                                  }
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                  Profile %
                                </p>
                                <p className="mt-0.5 font-semibold text-[#041E42] tabular-nums">
                                  {
                                    requesterDossierQuery.data
                                      .candidate_context.completeness_score
                                  }
                                  %
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                  Applications
                                </p>
                                <p className="mt-0.5 font-semibold text-[#041E42] tabular-nums">
                                  {
                                    requesterDossierQuery.data
                                      .candidate_context.total_applications
                                  }
                                </p>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}