import { apiRequest } from "@/lib/api/client";
import type {
  AdminAnnouncementCreatePayload,
  AdminAnnouncementItem,
  NotificationFeedResponse,
  SystemBannerItem,
} from "@/types/notifications";

export const notificationsApi = {
  getFeed: (params?: {
    category?: string;
    unreadOnly?: boolean;
    portal?: "CANDIDATE" | "EMPLOYER" | "ADMIN";
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== "ALL") {
      sp.set("category", params.category);
    }
    if (params?.unreadOnly) sp.set("unread_only", "true");
    if (params?.portal) sp.set("portal", params.portal);
    if (params?.limit) sp.set("limit", String(params.limit));
    const qs = sp.toString();

    return apiRequest<NotificationFeedResponse>(
      `/platform/notifications${qs ? `?${qs}` : ""}`,
      { method: "GET", realm: "platform" }
    );
  },

  getUnreadCount: (portal?: "CANDIDATE" | "EMPLOYER" | "ADMIN") => {
    const qs = portal ? `?portal=${portal}` : "";
    return apiRequest<{ unread_count: number }>(
      `/platform/notifications/unread-count${qs}`,
      { method: "GET", realm: "platform" }
    );
  },

  markRead: (
    payload: {
      notification_id?: string;
      announcement_id?: string;
      dismiss_banner?: boolean;
      mark_all?: boolean;
    },
    portal?: "CANDIDATE" | "EMPLOYER" | "ADMIN"
  ) => {
    const qs = portal ? `?portal=${portal}` : "";
    return apiRequest<{ status: string; unread_count: number }>(
      `/platform/notifications/mark-read${qs}`,
      { method: "POST", body: payload, realm: "platform" }
    );
  },

  clearAll: (portal?: "CANDIDATE" | "EMPLOYER" | "ADMIN") => {
    const qs = portal ? `?portal=${portal}` : "";
    return apiRequest<{
      status: string;
      deleted_count: number;
      unread_count: number;
    }>(`/platform/notifications/clear-all${qs}`, {
      method: "DELETE",
      realm: "platform",
    });
  },

  getActiveBanners: (
    portal?: "CANDIDATE" | "EMPLOYER" | "ADMIN",
    isAuthenticated = false
  ) => {
    const qs = portal ? `?portal=${portal}` : "";
    return apiRequest<{ items: SystemBannerItem[] }>(
      `/platform/notifications/banners${qs}`,
      {
        method: "GET",
        realm: "platform",
        skipAuth: !isAuthenticated,
      }
    );
  },
};

export const adminAnnouncementsApi = {
  list: (activeOnly = false) =>
    apiRequest<{ items: AdminAnnouncementItem[] }>(
      `/admin/announcements${activeOnly ? "?active_only=true" : ""}`,
      { method: "GET", realm: "admin" }
    ),

  create: (payload: AdminAnnouncementCreatePayload) =>
    apiRequest<AdminAnnouncementItem>("/admin/announcements", {
      method: "POST",
      body: payload,
      realm: "admin",
    }),

  update: (
    id: string,
    payload: Partial<AdminAnnouncementCreatePayload>
  ) =>
    apiRequest<AdminAnnouncementItem>(`/admin/announcements/${id}`, {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),

  remove: (id: string) =>
    apiRequest<{ status: string; id: string }>(`/admin/announcements/${id}`, {
      method: "DELETE",
      realm: "admin",
    }),
};