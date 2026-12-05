"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Star,
  Ticket,
  X,
} from "lucide-react";
import { platformSupportApi } from "@/lib/api/admin-support-crm";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { SupportTicketPriority } from "@/types/admin-support-crm";

const QUICK_TOPICS = [
  {
    label: "Company Verification Status",
    category: "VERIFICATION_AND_TRUST",
    subject: "Checking organisation verification status",
  },
  {
    label: "Job Listing Review / Approval",
    category: "JOB_POSTING_AND_MODERATION",
    subject: "Help with job listing moderation & activation",
  },
  {
    label: "Resume Upload & Profile Score",
    category: "CV_AND_PROFILE_TOOLS",
    subject: "Assistance with resume check or profile score",
  },
  {
    label: "Login / Account Access",
    category: "ACCOUNT_AND_LOGIN",
    subject: "Account or workspace access query",
  },
];

type WidgetTab = "quick" | "new" | "tickets";

export function SupportWidgetModal({
  companyId,
}: {
  companyId?: string | null;
}) {
  const { platformUser, platformAccessToken } = useAuthStore();
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<WidgetTab>("quick");
  const [selectedTicketCode, setSelectedTicketCode] = useState<string | null>(
    null
  );

  // New ticket state
  const [category, setCategory] = useState("OTHER");
  const [priority, setPriority] = useState<SupportTicketPriority>("MEDIUM");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Thread reply & CSAT state
  const [replyText, setReplyText] = useState("");
  const [csatRating, setCsatRating] = useState<number>(5);
  const [showCsatPrompt, setShowCsatPrompt] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openPopUp = (tab: WidgetTab = "quick") => {
    setActiveTab(tab);
    setOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  };

  const closePopUp = () => {
    setVisible(false);
    setTimeout(() => {
      setOpen(false);
      setBannerMsg(null);
      setErrorMsg(null);
    }, 220);
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopUp();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const optionsQuery = useQuery({
    queryKey: ["platform-support-options"],
    queryFn: platformSupportApi.getOptions,
    enabled: open && Boolean(platformAccessToken),
    staleTime: 60_000,
  });

  const myTicketsQuery = useQuery({
    queryKey: ["platform-my-tickets"],
    queryFn: () => platformSupportApi.listMyTickets({ limit: 30 }),
    enabled: open && Boolean(platformAccessToken),
    staleTime: 20_000,
  });

  const threadQuery = useQuery({
    queryKey: ["platform-ticket-thread", selectedTicketCode],
    queryFn: () => platformSupportApi.getTicketThread(selectedTicketCode!),
    enabled: open && Boolean(selectedTicketCode) && Boolean(platformAccessToken),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.createTicket({
        category,
        priority,
        subject: subject.trim(),
        message: message.trim(),
        company_id: companyId || undefined,
      }),
    onSuccess: (res) => {
      setSubject("");
      setMessage("");
      setErrorMsg(null);
      setBannerMsg(res.message);
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
      setSelectedTicketCode(res.ticket.ticket_code);
      setActiveTab("tickets");
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const replyMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.replyToTicket(selectedTicketCode!, replyText.trim()),
    onSuccess: () => {
      setReplyText("");
      setErrorMsg(null);
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedTicketCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const reopenMutation = useMutation({
    mutationFn: () => platformSupportApi.reopenTicket(selectedTicketCode!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedTicketCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const closeTicketMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.closeTicket(selectedTicketCode!, {
        csat_rating: csatRating,
      }),
    onSuccess: () => {
      setShowCsatPrompt(false);
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedTicketCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  if (!mounted || !platformUser || !platformAccessToken) return null;

  const tickets = myTicketsQuery.data?.items ?? [];
  const activeThread = threadQuery.data;

  return (
    <>
      {/* Floating Support Launcher Button with Headphone Icon */}
      <button
        type="button"
        onClick={() => openPopUp("quick")}
        aria-label="Open Works24 Support Desk"
        className="fixed right-4 bottom-20 z-40 inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#C69749] bg-[#041E42] px-4 py-3 text-xs font-semibold text-white shadow-lg transition-all duration-200 hover:bg-[#0A2E5C] active:scale-95 lg:right-6 lg:bottom-6 lg:text-sm"
      >
        <Headphones className="h-4 w-4 shrink-0 text-[#C69749]" />
        <span>Support</span>
      </button>

      {/* Portal-Mounted Adaptive Pop-Up Modal */}
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Works24 Support Helpdesk"
            onClick={closePopUp}
            className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/60 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-end sm:justify-end sm:p-6 ${
              visible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[78dvh] sm:w-[420px] sm:rounded-3xl ${
                visible
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-8 scale-[0.98] opacity-0"
              }`}
            >
              <div className="flex shrink-0 justify-center bg-[#041E42] pt-2.5 pb-1 sm:hidden">
                <div className="h-1.5 w-10 rounded-full bg-white/30" />
              </div>

              {/* Header with Headphone Icon */}
              <div className="flex shrink-0 items-center justify-between gap-2 bg-[#041E42] px-4 py-3.5 text-white">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C69749] text-[#041E42]">
                    <Headphones className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">
                      Works24 Support Desk
                    </h3>
                    <p className="truncate text-[11px] text-slate-300">
                      Direct specialist help &amp; ticket tracking
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closePopUp}
                  aria-label="Close support"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 3-Tab Switcher */}
              <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-100 bg-[#F6F7F9] p-1.5">
                {[
                  { id: "quick" as const, label: "Quick Help", icon: HelpCircle },
                  {
                    id: "new" as const,
                    label: "New Ticket",
                    icon: MessageSquarePlus,
                  },
                  {
                    id: "tickets" as const,
                    label: `Tickets (${tickets.length})`,
                    icon: Ticket,
                  },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(t.id);
                        if (t.id !== "tickets") setSelectedTicketCode(null);
                      }}
                      className={`flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2 text-[11px] font-semibold transition ${
                        active
                          ? "bg-[#041E42] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-white hover:text-[#041E42]"
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? "text-[#C69749]" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Body */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 pb-6 [webkit-overflow-scrolling:touch]">
                {bannerMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{bannerMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                    {errorMsg}
                  </div>
                )}

                {activeTab === "quick" && (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-[#F6F7F9] p-3.5 text-xs text-slate-700">
                      <p className="font-semibold text-[#041E42]">
                        Hi {platformUser.email.split("@")[0]}, how can we help?
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Select a topic below to raise a tracked support ticket or
                        view active conversations.
                      </p>
                    </div>

                    {QUICK_TOPICS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setCategory(item.category);
                          setSubject(item.subject);
                          setActiveTab("new");
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-[#041E42] transition hover:border-[#C69749] hover:bg-[#FBF7F0]"
                      >
                        <span className="truncate">{item.label}</span>
                        <span className="shrink-0 text-[#B28336]">&rarr;</span>
                      </button>
                    ))}
                  </div>
                )}

                {activeTab === "new" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createMutation.mutate();
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                          Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 text-xs font-medium text-[#041E42]"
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
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                          Priority
                        </label>
                        <select
                          value={priority}
                          onChange={(e) =>
                            setPriority(e.target.value as SupportTicketPriority)
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 text-xs font-medium text-[#041E42]"
                        >
                          <option value="LOW">Low (48h SLA)</option>
                          <option value="MEDIUM">Medium (24h SLA)</option>
                          <option value="HIGH">High (12h SLA)</option>
                          <option value="URGENT">Urgent (4h SLA)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                        Subject
                      </label>
                      <input
                        type="text"
                        required
                        minLength={5}
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Brief summary of your query..."
                        className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 uppercase">
                        Describe Your Issue
                      </label>
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share details so our team can resolve this quickly..."
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
                    >
                      {createMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5 text-[#C69749]" />
                      )}
                      <span>Submit Support Ticket</span>
                    </button>
                  </form>
                )}

                {activeTab === "tickets" && !selectedTicketCode && (
                  <div className="space-y-2.5">
                    {myTicketsQuery.isLoading ? (
                      <div className="space-y-2">
                        <div className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]" />
                        <div className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]" />
                      </div>
                    ) : tickets.length === 0 ? (
                      <div className="rounded-2xl bg-[#F6F7F9] p-6 text-center text-xs text-slate-600">
                        <p className="font-semibold text-[#041E42]">
                          No support tickets yet
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab("new")}
                          className="mt-3 cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white"
                        >
                          Create First Ticket
                        </button>
                      </div>
                    ) : (
                      tickets.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTicketCode(t.ticket_code)}
                          className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-[#C69749]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#9A6F26]">
                              {t.ticket_code}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                t.status === "RESOLVED" || t.status === "CLOSED"
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-[#041E42] text-white"
                              }`}
                            >
                              {t.status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs font-semibold text-[#041E42]">
                            {t.subject}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {t.assigned_specialist}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {activeTab === "tickets" && selectedTicketCode && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTicketCode(null);
                        setShowCsatPrompt(false);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#041E42]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>All Tickets</span>
                    </button>

                    {threadQuery.isLoading || !activeThread ? (
                      <div className="h-36 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                    ) : (
                      <>
                        <div className="rounded-2xl bg-[#F6F7F9] p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#9A6F26]">
                              {activeThread.ticket_code}
                            </span>
                            <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              {activeThread.status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#041E42]">
                            {activeThread.subject}
                          </p>
                        </div>

                        <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                          {activeThread.messages.map((m) => (
                            <div
                              key={m.message_id}
                              className={`rounded-2xl p-3 text-xs ${
                                m.sender_type === "USER"
                                  ? "ml-6 bg-[#041E42] text-white"
                                  : "mr-6 border border-slate-200 bg-[#F6F7F9] text-slate-800"
                              }`}
                            >
                              <p className="text-[10px] font-semibold opacity-75">
                                {m.sender_label}
                              </p>
                              <p className="mt-1 whitespace-pre-line">{m.body}</p>
                            </div>
                          ))}
                        </div>

                        {activeThread.status !== "CLOSED" ? (
                          <div className="space-y-2 pt-1">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Type your reply..."
                                className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-[#041E42]"
                              />
                              <button
                                type="button"
                                disabled={
                                  replyMutation.isPending ||
                                  replyText.trim().length < 2
                                }
                                onClick={() => replyMutation.mutate()}
                                aria-label="Send reply"
                                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] text-white disabled:opacity-50"
                              >
                                <Send className="h-3.5 w-3.5 text-[#C69749]" />
                              </button>
                            </div>

                            {activeThread.status === "RESOLVED" && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowCsatPrompt(true)}
                                  className="flex-1 cursor-pointer rounded-xl bg-emerald-600 py-2 text-[11px] font-semibold text-white"
                                >
                                  Close &amp; Rate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reopenMutation.mutate()}
                                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#041E42] py-2 text-[11px] font-semibold text-white"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Reopen</span>
                                </button>
                              </div>
                            )}

                            {showCsatPrompt && (
                              <div className="space-y-2 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-3">
                                <p className="text-[11px] font-semibold text-[#041E42]">
                                  Rate our support (1–5 stars):
                                </p>
                                <div className="flex gap-1.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => setCsatRating(star)}
                                      className={`cursor-pointer rounded-lg p-1.5 ${
                                        csatRating >= star
                                          ? "bg-[#C69749] text-[#041E42]"
                                          : "bg-white text-slate-400"
                                      }`}
                                    >
                                      <Star className="h-3.5 w-3.5" />
                                    </button>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => closeTicketMutation.mutate()}
                                  className="w-full cursor-pointer rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white"
                                >
                                  Confirm Close
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => reopenMutation.mutate()}
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-semibold text-white"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reopen Ticket</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}