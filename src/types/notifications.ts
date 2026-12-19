export type NotificationSource = "NOTIFICATION" | "ANNOUNCEMENT";

export type NotificationSeverity = "INFO" | "SUCCESS" | "WARNING" | "URGENT";

export type AnnouncementCategory =
  | "NEW_FEATURE"
  | "SYSTEM_UPDATE"
  | "ANNOUNCEMENT"
  | "MAINTENANCE"
  | "PROMO";

export type TargetAudience =
  | "ALL"
  | "CANDIDATES"
  | "EMPLOYERS"
  | "AGENCIES"
  | "ADMINS"
  | "GUESTS";

export interface NotificationFeedItem {
  id: string;
  source: NotificationSource;
  category: string;
  severity: NotificationSeverity;
  title: string;
  message: string;
  cta_label?: string | null;
  action_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationFeedResponse {
  unread_count: number;
  items: NotificationFeedItem[];
}

export interface SystemBannerItem {
  id: string;
  category: AnnouncementCategory | string;
  severity: NotificationSeverity;
  title: string;
  message: string;
  cta_label?: string | null;
  action_url?: string | null;
}

export interface AdminAnnouncementItem {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  severity: NotificationSeverity;
  target_audience: TargetAudience;
  show_top_banner: boolean;
  cta_label?: string | null;
  action_url?: string | null;
  is_active: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
  created_at: string;
}

export interface AdminAnnouncementCreatePayload {
  title: string;
  message: string;
  category: AnnouncementCategory;
  severity: NotificationSeverity;
  target_audience: TargetAudience;
  show_top_banner: boolean;
  cta_label?: string | null;
  action_url?: string | null;
  is_active: boolean;
  expires_at?: string | null;
}