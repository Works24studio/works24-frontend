"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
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

export function SupportWidgetModal({
  companyId,
}: {
  companyId?: string | null;
}) {
  const { platformUser, platformAccessToken, activeCompanyId, activePortal } =
    useAuthStore();
  const queryClient = useQueryClient();
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  const [csatFeedback, setCsatFeedback] = useState("");
  const [showCsatPrompt, setShowCsatPrompt] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const openPopUp = (tab: WidgetTab = "quick") => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setActiveTab(tab);
    setOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
  };

  const closePopUp = () => {
    setVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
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
    enabled: Boolean(platformAccessToken),
    staleTime: 30_000,
  });

  const threadQuery = useQuery({
    queryKey: ["platform-ticket-thread", selectedTicketCode],
    queryFn: () => platformSupportApi.getTicketThread(selectedTicketCode!),
    enabled: open && Boolean(selectedTicketCode) && Boolean(platformAccessToken),
  });

  const resolvedCompanyId =
    companyId ?? (activePortal === "EMPLOYER" ? activeCompanyId : null);

  const createMutation = useMutation({
    mutationFn: () =>
      platformSupportApi.createTicket({
        category,
        priority,
        subject: subject.trim(),
        message: message.trim(),
        company_id: resolvedCompanyId || undefined,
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
      setErrorMsg(null);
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
        csat_feedback: csatFeedback.trim() || undefined,
      }),
    onSuccess: () => {
      setShowCsatPrompt(false);
      setCsatFeedback("");
      setErrorMsg(null);
      queryClient.invalidateQueries({
        queryKey: ["platform-ticket-thread", selectedTicketCode],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-my-tickets"] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  if (!mounted || !platformUser || !platformAccessToken) return null;

  const tickets = myTicketsQuery.data?.items ?? [];
  const activeCount = tickets.filter(
    (t) => t.status !== "CLOSED" && t.status !== "RESOLVED"
  ).length;
  const activeThread = threadQuery.data;

  return (
    <>
      {/* Floating Brand Support Launcher */}
      <button
        type="button"
        onClick={() => openPopUp("quick")}
        aria-label="Open Works24 Support Desk"
        className="fixed right-4 bottom-20 z-40 inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#C69749] bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(4,30,66,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0 lg:right-6 lg:bottom-6 lg:text-sm"
      >
        <Headphones className="h-4 w-4 shrink-0 text-[#C69749]" />
        <span>Support</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-[#C69749] px-1.5 py-0.2 text-[10px] font-bold text-[#041E42] tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      {/* Portal-Mounted Works24 Brand Pop-Up Modal */}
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
              className={`flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[80dvh] sm:w-[440px] sm:rounded-3xl ${
                visible
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-8 scale-[0.98] opacity-0"
              }`}
            >
              {/* Mobile Drag Handle */}
              <div className="flex shrink-0 justify-center bg-[#041E42] pt-2.5 pb-1 sm:hidden">
                <div className="h-1.5 w-10 rounded-full bg-white/30" />
              </div>

              {/* Midnight Navy & Champagne Gold Brand Header */}
              <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-white/10 bg-[#041E42] px-4 py-3.5 text-white">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C69749]/60 bg-[#0A2E5C] text-[#C69749]">
                    <Headphones className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold tracking-tight text-white">
                      Works24 Support Desk
                    </h3>
                    <p className="truncate text-[11px] text-[#E8D5B5]">
                      Specialist help &amp; ticket tracking
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    href="/platform/support"
                    onClick={closePopUp}
                    title="Open Full Support Center"
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#C69749]/60 bg-white/10 px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                  >
                    <span>Full View</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>

                  <button
                    type="button"
                    onClick={closePopUp}
                    aria-label="Close support"
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 3-Tab Switcher */}
              <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-200/80 bg-[#F6F7F9] p-1.5">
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
                        setErrorMsg(null);
                        setActiveTab(t.id);
                        if (t.id !== "tickets") setSelectedTicketCode(null);
                      }}
                      className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-semibold transition-all duration-150 ${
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

                {/* TAB 1: QUICK HELP TOPICS */}
                {activeTab === "quick" && (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0]/80 p-3.5 text-xs">
                      <p className="font-semibold text-[#041E42]">
                        Hi{" "}
                        {platformUser.full_name?.split(" ")[0] ||
                          platformUser.email.split("@")[0]}
                        , how can we help?
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        Choose a quick topic below to open a tracked ticket or
                        switch to Tickets to follow up on active conversations.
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
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 text-left text-xs font-semibold text-[#041E42] shadow-2xs transition-all duration-150 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                      >
                        <span className="truncate">{item.label}</span>
                        <span className="shrink-0 text-[#9A6F26]">&rarr;</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* TAB 2: NEW TICKET FORM */}
                {activeTab === "new" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createMutation.mutate();
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                          Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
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
                        <label className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                          Priority &amp; SLA
                        </label>
                        <select
                          value={priority}
                          onChange={(e) =>
                            setPriority(e.target.value as SupportTicketPriority)
                          }
                          className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                        >
                          <option value="LOW">Low (48h SLA)</option>
                          <option value="MEDIUM">Medium (24h SLA)</option>
                          <option value="HIGH">High (12h SLA)</option>
                          <option value="URGENT">Urgent (4h SLA)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={5}
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Brief summary of your query..."
                        className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                        Describe Your Issue *
                      </label>
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Include job titles, email addresses, or steps so our team can assist quickly..."
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3 text-xs leading-relaxed text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] disabled:opacity-50"
                    >
                      {createMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                      ) : (
                        <Send className="h-3.5 w-3.5 text-[#C69749]" />
                      )}
                      <span>Submit Support Ticket</span>
                    </button>
                  </form>
                )}

                {/* TAB 3A: TICKETS LIST */}
                {activeTab === "tickets" && !selectedTicketCode && (
                  <div className="space-y-2.5">
                    {myTicketsQuery.isLoading ? (
                      <div className="space-y-2">
                        <div className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]" />
                        <div className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]" />
                      </div>
                    ) : tickets.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-6 text-center text-xs text-slate-600">
                        <p className="font-semibold text-[#041E42]">
                          No support tickets yet
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Need assistance? Open a ticket and get a tracked ID.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab("new")}
                          className="mt-3 cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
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
                          className="w-full cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-2xs transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]/35"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#9A6F26]">
                              {t.ticket_code}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getTicketStatusBadge(
                                t.status
                              )}`}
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

                {/* TAB 3B: TICKET CONVERSATION THREAD */}
                {activeTab === "tickets" && selectedTicketCode && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTicketCode(null);
                        setShowCsatPrompt(false);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#041E42] hover:text-[#9A6F26]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>All Tickets</span>
                    </button>

                    {threadQuery.isLoading || !activeThread ? (
                      <div className="h-36 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                    ) : (
                      <>
                        <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#9A6F26]">
                              {activeThread.ticket_code}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getTicketStatusBadge(
                                activeThread.status
                              )}`}
                            >
                              {activeThread.status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#041E42]">
                            {activeThread.subject}
                          </p>
                        </div>

                        <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">
                          {activeThread.messages.map((m) => (
                            <div
                              key={m.message_id}
                              className={`rounded-2xl p-3 text-xs ${
                                m.sender_type === "USER"
                                  ? "ml-6 bg-[#041E42] text-white"
                                  : "mr-6 border border-slate-200 bg-[#F6F7F9] text-slate-800"
                              }`}
                            >
                              <p
                                className={`text-[10px] font-semibold ${
                                  m.sender_type === "USER"
                                    ? "text-[#E8D5B5]"
                                    : "text-slate-500"
                                }`}
                              >
                                {m.sender_label}
                              </p>
                              <p className="mt-1 whitespace-pre-line leading-relaxed">
                                {m.body}
                              </p>
                            </div>
                          ))}
                        </div>

                        {activeThread.status !== "CLOSED" ? (
                          <div className="space-y-2.5 pt-1">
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
                                placeholder="Type your reply..."
                                className="h-10 flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={
                                  replyMutation.isPending ||
                                  replyText.trim().length < 2
                                }
                                onClick={() => replyMutation.mutate()}
                                aria-label="Send reply"
                                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-50"
                              >
                                <Send className="h-3.5 w-3.5 text-[#C69749]" />
                              </button>
                            </div>

                            {activeThread.status === "RESOLVED" && (
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowCsatPrompt(true)}
                                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Close &amp; Rate</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reopenMutation.mutate()}
                                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 text-xs font-semibold text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Reopen</span>
                                </button>
                              </div>
                            )}

                            {showCsatPrompt && (
                              <div className="space-y-2.5 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-3">
                                <p className="text-xs font-semibold text-[#041E42]">
                                  Rate our support (1–5 stars):
                                </p>
                                <div className="flex gap-1.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => setCsatRating(star)}
                                      className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
                                        csatRating >= star
                                          ? "bg-[#C69749] text-[#041E42]"
                                          : "border border-slate-200 bg-white text-slate-400"
                                      }`}
                                    >
                                      <Star className="h-3.5 w-3.5" />
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={csatFeedback}
                                  onChange={(e) =>
                                    setCsatFeedback(e.target.value)
                                  }
                                  placeholder="Optional feedback..."
                                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={closeTicketMutation.isPending}
                                  onClick={() => closeTicketMutation.mutate()}
                                  className="h-9 w-full cursor-pointer rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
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
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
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