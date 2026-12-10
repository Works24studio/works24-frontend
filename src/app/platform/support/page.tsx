"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Star,
  Ticket,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { EmployerShell } from "@/components/shared/employer-shell";
import { Navbar } from "@/components/shared/navbar";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { platformSupportApi } from "@/lib/api/admin-support-crm";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type {
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/types/admin-support-crm";

function getTicketStatusBadge(status: string): string {
  switch (status) {
    case "RESOLVED":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "CLOSED":
      return "border-slate-200 bg-slate-100 text-slate-600";
    case "WAITING_ON_USER":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "IN_PROGRESS":
      return "border-sky-200 bg-sky-50 text-sky-800";
    default:
      return "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]";
  }
}

export default function PlatformSupportCenterPage() {
  const queryClient = useQueryClient();
  const { platformUser, activePortal, activeCompanyId } = useAuthStore();

  const [toast, setToast] = useState<SideToastState | null>(null);
  const [statusFilter, setStatusFilter] = useState<SupportTicketStatus | "ALL">(
    "ALL"
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  // Create Ticket Form
  const [category, setCategory] = useState("OTHER");
  const [priority, setPriority] = useState<SupportTicketPriority>("MEDIUM");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  // Thread Reply & CSAT
  const [replyText, setReplyText] = useState("");
  const [csatRating, setCsatRating] = useState<number>(5);
  const [csatFeedback, setCsatFeedback] = useState("");
  const [showCsatBox, setShowCsatBox] = useState(false);

  const isEmployerWorkspace =
    activePortal === "EMPLOYER" && Boolean(platformUser?.companies?.length);
  const isCandidateWorkspace = Boolean(
    platformUser?.global_roles?.includes("CANDIDATE")
  );

  const optionsQuery = useQuery({
    queryKey: ["platform-support-options"],
    queryFn: platformSupportApi.getOptions,
  });

  const ticketsQuery = useQuery({
    queryKey: ["platform-my-tickets", statusFilter],
    queryFn: () =>
      platformSupportApi.listMyTickets({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        limit: 50,
      }),
  });

  const threadQuery = useQuery({
    queryKey: ["platform-ticket-thread", selectedCode],
    queryFn: () => platformSupportApi.getTicketThread(selectedCode!),
    enabled: Boolean(selectedCode),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.createTicket({
        category,
        priority,
        subject: subject.trim(),
        message: message.trim(),
        company_id: isEmployerWorkspace ? activeCompanyId || undefined : undefined,
      }),
    onSuccess: (res) => {
      setSubject("");
      setMessage("");
      setShowNewForm(false);
      setSelectedCode(res.ticket.ticket_code);
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
      setToast({
        type: "success",
        title: `Ticket ${res.ticket.ticket_code} Created`,
        message: res.message,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Create Ticket",
        message: extractApiErrorMessage(err),
      }),
  });

  const replyMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.replyToTicket(selectedCode!, replyText.trim()),
    onSuccess: () => {
      setReplyText("");
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
      setToast({
        type: "success",
        title: "Reply Sent",
        message: "Our support team has been notified.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Reply Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const reopenMutation = useMutation({
    mutationFn: () => platformSupportApi.reopenTicket(selectedCode!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
      setToast({
        type: "success",
        title: "Ticket Reopened",
        message: `${selectedCode} is back in the active queue.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Reopen Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const closeMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.closeTicket(selectedCode!, {
        csat_rating: csatRating,
        csat_feedback: csatFeedback.trim() || undefined,
      }),
    onSuccess: () => {
      setShowCsatBox(false);
      setCsatFeedback("");
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
      setToast({
        type: "success",
        title: "Ticket Closed",
        message: "Thank you for rating your support experience.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Close Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const tickets = ticketsQuery.data?.items ?? [];
  const activeThread = threadQuery.data;

  const content = (
    <div className="space-y-5">
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {/* Top Executive Brand Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#C69749]/60 bg-[#041E42] text-[#C69749]">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              Works24 Specialist Desk
            </span>
            <h1 className="mt-1 text-lg font-semibold text-[#041E42] sm:text-xl">
              Help &amp; Support Center
            </h1>
            <p className="truncate text-xs text-slate-500 sm:text-sm">
              {platformUser?.email} · Track tickets &amp; chat with Works24
              specialists
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowNewForm((s) => !s);
            setSelectedCode(null);
          }}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] sm:text-sm"
        >
          <MessageSquarePlus className="h-4 w-4 text-[#C69749]" />
          <span>{showNewForm ? "Back to Tickets" : "New Support Ticket"}</span>
        </button>
      </section>

      {/* NEW TICKET COMPOSER */}
      {showNewForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6"
        >
          <div className="border-b border-slate-100 pb-3.5">
            <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
              Raise a New Support Request
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Our support specialists respond within your selected priority SLA
              window.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
              >
                {(
                  optionsQuery.data?.categories ?? [
                    "ACCOUNT_AND_LOGIN",
                    "CV_AND_PROFILE_TOOLS",
                    "JOB_POSTING_AND_MODERATION",
                    "APPLICATIONS_AND_ATS",
                    "VERIFICATION_AND_TRUST",
                    "BILLING_AND_PLANS",
                    "BUG_REPORT",
                    "OTHER",
                  ]
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Priority &amp; Response SLA *
              </label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as SupportTicketPriority)
                }
                className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="LOW">Low (48 Hours)</option>
                <option value="MEDIUM">Medium (24 Hours)</option>
                <option value="HIGH">High (12 Hours)</option>
                <option value="URGENT">Urgent (4 Hours)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Subject *
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Summarize your issue..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Detailed Description *
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include job titles, email addresses, or steps so we can help right away..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3.5 text-xs leading-relaxed text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="h-10 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
              ) : (
                <Send className="h-3.5 w-3.5 text-[#C69749]" />
              )}
              <span>Submit Ticket</span>
            </button>
          </div>
        </form>
      )}

      {/* SPLIT WORKSPACE: TICKET LIST + CONVERSATION THREAD */}
      {!showNewForm && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column: Ticket List */}
          <div
            className={`space-y-3 lg:col-span-5 ${
              selectedCode ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
              <span className="flex items-center gap-2 text-xs font-semibold text-[#041E42]">
                <Ticket className="h-4 w-4 text-[#B28336]" />
                <span>My Tickets ({tickets.length})</span>
              </span>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as SupportTicketStatus | "ALL")
                }
                className="h-9 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="WAITING_ON_USER">Waiting on You</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            {ticketsQuery.isLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs">
                <p className="text-sm font-semibold text-[#041E42]">
                  No tickets found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Click &ldquo;New Support Ticket&rdquo; above to start a
                  conversation with our team.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {tickets.map((t) => {
                  const active = selectedCode === t.ticket_code;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedCode(t.ticket_code);
                        setShowCsatBox(false);
                      }}
                      className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all duration-150 ${
                        active
                          ? "border-[#041E42] bg-[#041E42] text-white shadow-[0_3px_0_0_#021126]"
                          : "border-slate-200/90 bg-white text-[#041E42] shadow-2xs hover:border-[#C69749] hover:bg-[#FBF7F0]/35"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            active ? "text-[#C69749]" : "text-[#9A6F26]"
                          }`}
                        >
                          {t.ticket_code}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            active
                              ? "border-[#C69749]/50 bg-white/10 text-white"
                              : getTicketStatusBadge(t.status)
                          }`}
                        >
                          {t.status.replaceAll("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-sm font-semibold">
                        {t.subject}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {t.assigned_specialist}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Live Thread Conversation */}
          <div
            className={`lg:col-span-7 ${
              selectedCode ? "block" : "hidden lg:block"
            }`}
          >
            {!selectedCode ? (
              <div className="flex h-84 flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C69749]/60 bg-[#FBF7F0] text-[#9A6F26]">
                  <Headphones className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#041E42]">
                  Select a ticket to view conversation
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  All replies from Works24 Support appear here in real time.
                </p>
              </div>
            ) : threadQuery.isLoading || !activeThread ? (
              <div className="h-84 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ) : (
              <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
                <button
                  type="button"
                  onClick={() => setSelectedCode(null)}
                  className="mb-3 inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#041E42] hover:text-[#9A6F26] lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4 text-[#B28336]" />
                  <span>Back to My Tickets</span>
                </button>

                <div className="border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#9A6F26]">
                      {activeThread.ticket_code} ·{" "}
                      {activeThread.category.replaceAll("_", " ")}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getTicketStatusBadge(
                        activeThread.status
                      )}`}
                    >
                      {activeThread.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-[#041E42] sm:text-lg">
                    {activeThread.subject}
                  </h2>
                </div>

                {/* Messages */}
                <div className="my-4 max-h-96 space-y-3 overflow-y-auto pr-1">
                  {activeThread.messages.map((m) => (
                    <div
                      key={m.message_id}
                      className={`rounded-2xl p-4 text-xs sm:text-sm ${
                        m.sender_type === "USER"
                          ? "ml-6 bg-[#041E42] text-white sm:ml-10"
                          : "mr-6 border border-slate-200 bg-[#F6F7F9] text-slate-800 sm:mr-10"
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between gap-2 text-[11px] font-semibold ${
                          m.sender_type === "USER"
                            ? "text-[#E8D5B5]"
                            : "text-slate-500"
                        }`}
                      >
                        <span>{m.sender_label}</span>
                        <span className="tabular-nums">
                          {new Date(m.created_at).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-line leading-relaxed">
                        {m.body}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Reply / Reopen / Close Footer */}
                {activeThread.status !== "CLOSED" ? (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !replyMutation.isPending &&
                            replyText.trim().length >= 2
                          ) {
                            e.preventDefault();
                            replyMutation.mutate();
                          }
                        }}
                        placeholder="Write a message to Works24 Support..."
                        className="h-10 flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={
                          replyMutation.isPending || replyText.trim().length < 2
                        }
                        onClick={() => replyMutation.mutate()}
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
                      >
                        <Send className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Send</span>
                      </button>
                    </div>

                    {activeThread.status === "RESOLVED" && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setShowCsatBox((s) => !s)}
                          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Accept Resolution &amp; Close</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => reopenMutation.mutate()}
                          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reopen Ticket</span>
                        </button>
                      </div>
                    )}

                    {showCsatBox && (
                      <div className="space-y-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-4">
                        <p className="text-xs font-semibold text-[#041E42]">
                          Rate your support experience:
                        </p>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setCsatRating(star)}
                              className={`cursor-pointer rounded-xl p-2 transition-colors ${
                                csatRating >= star
                                  ? "bg-[#C69749] text-[#041E42]"
                                  : "border border-slate-200 bg-white text-slate-400"
                              }`}
                            >
                              <Star className="h-4 w-4" />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={csatFeedback}
                          onChange={(e) => setCsatFeedback(e.target.value)}
                          placeholder="Optional feedback..."
                          className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={closeMutation.isPending}
                          onClick={() => closeMutation.mutate()}
                          className="h-10 w-full cursor-pointer rounded-xl bg-emerald-600 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          Submit Rating &amp; Close Ticket
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => reopenMutation.mutate()}
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reopen Closed Ticket</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (isEmployerWorkspace) {
    return <EmployerShell>{content}</EmployerShell>;
  }

  if (isCandidateWorkspace) {
    return <CandidateShell>{content}</CandidateShell>;
  }

  return (
    <div className="min-h-dvh bg-[#F4F6FA] pb-16 text-[#041E42]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">{content}</main>
    </div>
  );
}