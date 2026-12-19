"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminAnnouncementsApi } from "@/lib/api/notifications";
import { extractApiErrorMessage } from "@/lib/api/client";
import type {
  AnnouncementCategory,
  NotificationSeverity,
  TargetAudience,
} from "@/types/notifications";

export default function AdminAnnouncementsPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("NEW_FEATURE");
  const [severity, setSeverity] = useState<NotificationSeverity>("INFO");
  const [targetAudience, setTargetAudience] = useState<TargetAudience>("ALL");
  const [showTopBanner, setShowTopBanner] = useState(true);
  const [ctaLabel, setCtaLabel] = useState("");
  const [actionUrl, setActionUrl] = useState("");

  const listQuery = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: () => adminAnnouncementsApi.list(false),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminAnnouncementsApi.create({
        title: title.trim(),
        message: message.trim(),
        category,
        severity,
        target_audience: targetAudience,
        show_top_banner: showTopBanner,
        cta_label: ctaLabel.trim() || null,
        action_url: actionUrl.trim() || null,
        is_active: true,
      }),
    onSuccess: () => {
      setTitle("");
      setMessage("");
      setCtaLabel("");
      setActionUrl("");
      setToast({
        type: "success",
        title: "Announcement Published",
        message: "Users in the target audience will see this alert immediately.",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Publish Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminAnnouncementsApi.update(id, { is_active: isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminAnnouncementsApi.remove(id),
    onSuccess: () => {
      setToast({
        type: "success",
        title: "Announcement Removed",
        message: "The broadcast has been deleted.",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
    },
  });

  const items = listQuery.data?.items ?? [];

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        {/* Composer Card */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-[#041E42]">
                Publish System Alert or Announcement
              </h1>
              <p className="text-xs text-slate-500">
                Broadcast new features, platform updates, or maintenance notices
                to any user group.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., New Feature: Instant ATS CV Download in My Profile"
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-[#041E42]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700">
                Message *
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a concise update for users..."
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm text-[#041E42]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnnouncementCategory)
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#041E42]"
              >
                <option value="NEW_FEATURE">New Feature</option>
                <option value="SYSTEM_UPDATE">System Update</option>
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="PROMO">Promo / Offer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Audience
              </label>
              <select
                value={targetAudience}
                onChange={(e) =>
                  setTargetAudience(e.target.value as TargetAudience)
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#041E42]"
              >
                <option value="ALL">All Users (Everyone)</option>
                <option value="CANDIDATES">Job Seekers Only</option>
                <option value="EMPLOYERS">Employers Only</option>
                <option value="AGENCIES">Recruitment Agencies Only</option>
                <option value="GUESTS">Public Guests Only</option>
                <option value="ADMINS">Internal Admins Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as NotificationSeverity)
                }
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#041E42]"
              >
                <option value="INFO">Info (Navy / Gold)</option>
                <option value="SUCCESS">Success (Emerald)</option>
                <option value="WARNING">Warning (Amber)</option>
                <option value="URGENT">Urgent (High Priority)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                CTA Button Label (Optional)
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="e.g., Try Now"
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-[#041E42]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Action Link URL (Optional)
              </label>
              <input
                type="text"
                value={actionUrl}
                onChange={(e) => setActionUrl(e.target.value)}
                placeholder="e.g., /candidate/profile or /pricing"
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-[#041E42]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#041E42] sm:text-sm">
              <input
                type="checkbox"
                checked={showTopBanner}
                onChange={(e) => setShowTopBanner(e.target.checked)}
                className="h-4 w-4 accent-[#041E42]"
              />
              <span>Show as dismissible top banner across the site</span>
            </label>

            <button
              type="button"
              disabled={
                createMutation.isPending ||
                title.trim().length < 3 ||
                message.trim().length < 5
              }
              onClick={() => createMutation.mutate()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 text-[#C69749]" />
              )}
              <span>Publish Broadcast</span>
            </button>
          </div>
        </section>

        {/* Active & Past Broadcasts */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <h2 className="text-base font-semibold text-[#041E42]">
            All System Broadcasts ({items.length})
          </h2>

          <div className="mt-4 space-y-3">
            {listQuery.isLoading ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No broadcasts published yet.
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F6F7F9]/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {item.is_active ? "Live" : "Paused"}
                      </span>
                      <span className="rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-2 py-0.5 text-[10px] font-semibold text-[#9A6F26]">
                        {item.target_audience}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {item.category.replaceAll("_", " ")}
                      </span>
                      {item.show_top_banner && (
                        <span className="rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-[#C69749]">
                          Top Banner
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#041E42]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {item.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          id: item.id,
                          isActive: !item.is_active,
                        })
                      }
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-[#041E42] hover:border-[#C69749]"
                    >
                      {item.is_active ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Resume</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(item.id)}
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}