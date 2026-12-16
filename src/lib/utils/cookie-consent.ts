export type CookieCategory =
  | "necessary"
  | "functional"
  | "analytics"
  | "marketing";

export interface CookieConsentCategories {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

export interface CookieConsentRecord {
  version: number;
  decided: boolean;
  updated_at: string;
  categories: CookieConsentCategories;
}

export const CONSENT_POLICY_VERSION = 1;
export const CONSENT_STORAGE_KEY = "w24_cookie_consent_v1";
export const CONSENT_COOKIE_NAME = "w24_consent";
const CONSENT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

export const DEFAULT_CONSENT_CATEGORIES: CookieConsentCategories = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

export function readStoredConsent(): CookieConsentRecord | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentRecord>;

    if (
      parsed.version !== CONSENT_POLICY_VERSION ||
      typeof parsed.decided !== "boolean" ||
      !parsed.categories
    ) {
      return null;
    }

    return {
      version: CONSENT_POLICY_VERSION,
      decided: parsed.decided,
      updated_at:
        typeof parsed.updated_at === "string"
          ? parsed.updated_at
          : new Date().toISOString(),
      categories: {
        necessary: true,
        functional: Boolean(parsed.categories.functional),
        analytics: Boolean(parsed.categories.analytics),
        marketing: Boolean(parsed.categories.marketing),
      },
    };
  } catch {
    return null;
  }
}

export function writeStoredConsent(
  categories: Omit<CookieConsentCategories, "necessary">
): CookieConsentRecord {
  const record: CookieConsentRecord = {
    version: CONSENT_POLICY_VERSION,
    decided: true,
    updated_at: new Date().toISOString(),
    categories: {
      necessary: true,
      functional: Boolean(categories.functional),
      analytics: Boolean(categories.analytics),
      marketing: Boolean(categories.marketing),
    },
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }

    const compactCookieValue = encodeURIComponent(
      JSON.stringify({
        v: record.version,
        f: record.categories.functional ? 1 : 0,
        a: record.categories.analytics ? 1 : 0,
        m: record.categories.marketing ? 1 : 0,
      })
    );
    const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${CONSENT_COOKIE_NAME}=${compactCookieValue}; Path=/; Max-Age=${CONSENT_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  }

  return record;
}

export function hasConsentFor(category: CookieCategory): boolean {
  if (category === "necessary") return true;
  const stored = readStoredConsent();
  if (!stored || !stored.decided) return false;
  return Boolean(stored.categories[category]);
}