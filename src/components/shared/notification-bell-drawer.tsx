"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CheckCheck,
  CheckCircle2,
  CreditCard,
  Headphones,
  Info,
  Megaphone,
  Orbit,
  Sparkles,
  Trash2,
} from "lucide-react";
import { notificationsApi } from "@/lib/api/notifications";
import { useAuthStore } from "@/store/auth-store";
import type { NotificationFeedItem } from "@/types/notifications";

interface NotificationBellDrawerProps {
  portal?: "CANDIDATE" | "EMPLOYER";
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getCategoryIcon(item: NotificationFeedItem) {
  if (item.severity === "URGENT" || item.severity === "WARNING") {
    return <AlertTriangle className="h-4 w-4 text-amber-600" />;
  }
  switch (item.category) {
    case "JOB":
    case "ATS":
      return <Briefcase className="h-4 w-4 text-[#041E42]" />;
    case "BILLING":
      return <CreditCard className="h-4 w-4 text-emerald-600" />;
    case "SUPPORT":
      return <Headphones className="h-4 w-4 text-sky-600" />;
    case "NEW_FEATURE":
      return <Orbit className="h-4 w-4 text-[#9A6F26]" />;
    case "ANNOUNCEMENT":
    case "SYSTEM_UPDATE":
      return <Megaphone className="h-4 w-4 text-[#9A6F26]" />;
    default:
      return item.severity === "SUCCESS" ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
      ) : (
        <Info className="h-4 w-4 text-slate-500" />
      );
  }
}

export function NotificationBellDrawer({
  portal,
}: NotificationBellDrawerProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { platformUser } = useAuthStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<"ALL" | "UNREAD">("ALL");

  const unreadQuery = useQuery({
    queryKey: ["platform-notifications-unread", platformUser?.id, portal],
    queryFn: () => notificationsApi.getUnreadCount(portal),
    enabled: Boolean(platformUser),
    refetchInterval: 45_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  });

  const feedQuery = useQuery({
    queryKey: ["platform-notifications", platformUser?.id, portal, filterTab],
    queryFn: () =>
      notificationsApi.getFeed({
        portal,
        unreadOnly: filterTab === "UNREAD",
        limit: 30,
      }),
    enabled: Boolean(platformUser && open),
    staleTime: 10_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (payload: {
      notification_id?: string;
      announcement_id?: string;
      mark_all?: boolean;
    }) => notificationsApi.markRead(payload, portal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-notifications-unread"],
      });
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: () => notificationsApi.clearAll(portal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-notifications-unread"],
      });
      queryClient.invalidateQueries({ queryKey: ["system-active-banners"] });
    },
  });

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  if (!platformUser) return null;

  const unreadCount = unreadQuery.data?.unread_count ?? 0;
  const items = feedQuery.data?.items ?? [];

  const handleItemClick = (item: NotificationFeedItem) => {
    if (!item.is_read) {
      if (item.source === "ANNOUNCEMENT") {
        markReadMutation.mutate({ announcement_id: item.id });
      } else {
        markReadMutation.mutate({ notification_id: item.id });
      }
    }
    setOpen(false);
    if (item.action_url) {
      router.push(item.action_url);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open notifications"
        aria-expanded={open}
        className={`relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
          open
            ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
            : "border-slate-200 bg-white text-[#041E42] hover:border-[#C69749] hover:bg-[#FBF7F0]"
        }`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums shadow-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute right-0 z-50 mt-2 w-88 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#C69749]/60 bg-white shadow-[0_18px_40px_-12px_rgba(4,30,66,0.24)] sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#F6F7F9]/90 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-[#041E42]">
                Alerts &amp; Updates
              </h3>
              {unreadCount > 0 && (
                <span className="shrink-0 rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-bold text-[#C69749] tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={
                    markReadMutation.isPending || clearAllMutation.isPending
                  }
                  onClick={() => markReadMutation.mutate({ mark_all: true })}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#9A6F26] hover:text-[#041E42] disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}

              {(items.length > 0 || unreadCount > 0) && (
                <button
                  type="button"
                  disabled={
                    clearAllMutation.isPending || markReadMutation.isPending
                  }
                  onClick={() => clearAllMutation.mutate()}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {clearAllMutation.isPending ? "Clearing..." : "Clear all"}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 border-b border-slate-100 px-3 py-2">
            {(["ALL", "UNREAD"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterTab(tab)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  filterTab === tab
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab === "ALL" ? "All Alerts" : "Unread"}
              </button>
            ))}
          </div>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {feedQuery.isLoading ? (
              <div className="space-y-2 p-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-[#041E42]">
                  You&apos;re all caught up
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  New job matches, application updates, and platform
                  announcements will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={`${item.source}-${item.id}`}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FBF7F0]/70 ${
                    item.is_read ? "bg-white" : "bg-[#FBF7F0]/45"
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white">
                    {getCategoryIcon(item)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#041E42]">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                  </div>
                  {!item.is_read && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#C69749]" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}