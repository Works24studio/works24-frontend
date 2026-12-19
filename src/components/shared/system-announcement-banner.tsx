"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Megaphone, OrbitIcon, Sparkles, X } from "lucide-react";
import { notificationsApi } from "@/lib/api/notifications";
import { useAuthStore } from "@/store/auth-store";
import type { SystemBannerItem } from "@/types/notifications";

const GUEST_DISMISS_KEY = "w24_dismissed_banners";

function getGuestDismissedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(GUEST_DISMISS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function SystemAnnouncementBanner() {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { platformUser, activePortal } = useAuthStore();

  const [mounted, setMounted] = useState(false);
  const [locallyDismissed, setLocallyDismissed] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
    setLocallyDismissed(getGuestDismissedIds());
  }, []);

  // Skip on isolated admin login screen
  const isAdminRoute = pathname.startsWith("/admin");

  const portalHint: "CANDIDATE" | "EMPLOYER" | undefined = pathname.startsWith(
    "/employer"
  )
    ? "EMPLOYER"
    : pathname.startsWith("/candidate")
      ? "CANDIDATE"
      : activePortal === "EMPLOYER"
        ? "EMPLOYER"
        : activePortal === "CANDIDATE"
          ? "CANDIDATE"
          : undefined;

  const { data } = useQuery({
    queryKey: ["system-active-banners", platformUser?.id ?? "guest", portalHint],
    queryFn: () =>
      notificationsApi.getActiveBanners(portalHint, Boolean(platformUser)),
    enabled: mounted && !isAdminRoute,
    staleTime: 60_000,
    retry: false,
  });

  const dismissMutation = useMutation({
    mutationFn: (announcementId: string) =>
      notificationsApi.markRead(
        { announcement_id: announcementId, dismiss_banner: true },
        portalHint
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-active-banners"] });
      queryClient.invalidateQueries({ queryKey: ["platform-notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-notifications-unread"],
      });
    },
  });

  if (!mounted || isAdminRoute) return null;

  const activeBanner: SystemBannerItem | undefined = (data?.items ?? []).find(
    (b) => !locallyDismissed.includes(b.id)
  );

  if (!activeBanner) return null;

  const handleDismiss = () => {
    const next = [...locallyDismissed, activeBanner.id];
    setLocallyDismissed(next);
    try {
      window.sessionStorage.setItem(GUEST_DISMISS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    if (platformUser) {
      dismissMutation.mutate(activeBanner.id);
    }
  };

  const isUrgent =
    activeBanner.severity === "URGENT" || activeBanner.severity === "WARNING";

  return (
    <div
      role="region"
      aria-label="System Announcement"
      className={`relative z-50 w-full border-b px-3 py-2 text-xs sm:px-6 ${
        isUrgent
          ? "border-amber-400/50 bg-amber-950 text-amber-50"
          : "border-[#C69749]/40 bg-[#041E42] text-white"
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
              isUrgent
                ? "bg-amber-400 text-amber-950"
                : "bg-[#C69749] text-[#041E42]"
            }`}
          >
            {isUrgent ? (
              <AlertTriangle className="h-3 w-3" />
            ) : activeBanner.category === "NEW_FEATURE" ? (
              <OrbitIcon className="h-3 w-3" />
            ) : (
              <Megaphone className="h-3 w-3" />
            )}
            <span>{activeBanner.category.replaceAll("_", " ")}</span>
          </span>

          <p className="truncate text-xs sm:text-[13px]">
            <strong className="font-semibold">{activeBanner.title}:</strong>{" "}
            <span className="text-slate-200">{activeBanner.message}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {activeBanner.action_url && (
            <Link
              href={activeBanner.action_url}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-[#C69749] px-2.5 text-[11px] font-bold text-[#041E42] transition-colors hover:bg-[#DFB467]"
            >
              <span>{activeBanner.cta_label || "View"}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss announcement"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}