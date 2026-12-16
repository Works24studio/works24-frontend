import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";
import type { ApiErrorPayload, PortalRealm } from "@/types/auth";

export { TOKEN_STORAGE_KEYS };

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

export class ApiClientError extends Error {
  status: number;
  code?: string;
  raw?: ApiErrorPayload;

  constructor(
    message: string,
    status: number,
    code?: string,
    raw?: ApiErrorPayload
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.raw = raw;
  }
}

export function isBillingPaymentRequiredError(
  error: unknown
): error is ApiClientError {
  return error instanceof ApiClientError && error.status === 402;
}

export function extractApiErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return "Network error. Please check your connection and try again.";
}

function parseBackendError(
  payload: ApiErrorPayload | null,
  fallback: string
): {
  message: string;
  code?: string;
} {
  if (!payload) return { message: fallback };
  if (typeof payload.detail === "string") {
    return { message: payload.detail, code: payload.code };
  }
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    const first = payload.detail[0];
    const field = first.loc?.[first.loc.length - 1];
    return {
      message: field ? `${String(field)}: ${first.msg}` : first.msg,
      code: payload.code ?? "VALIDATION_ERROR",
    };
  }
  if (payload.message) return { message: payload.message, code: payload.code };
  return { message: fallback, code: payload.code };
}

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return false;
    const base64 = parts[1].replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return Date.now() >= payload.exp * 1000 - 15_000;
  } catch {
    return false;
  }
}

function resolvePersistedCompanyId(): string | null {
  const store = useAuthStore.getState();
  const direct =
    store.activeCompanyId ??
    store.getActiveCompany()?.company_id ??
    store.platformUser?.active_company_id ??
    store.platformUser?.companies?.[0]?.company_id;
  if (direct) return direct;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("w24_master_auth_state");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          state?: {
            activeCompanyId?: string | null;
            platformUser?: {
              active_company_id?: string | null;
              companies?: Array<{ company_id: string }>;
            };
          };
        };
        return (
          parsed.state?.activeCompanyId ??
          parsed.state?.platformUser?.active_company_id ??
          parsed.state?.platformUser?.companies?.[0]?.company_id ??
          null
        );
      }
    } catch {
      return null;
    }
  }
  return null;
}

let platformRefreshPromise: Promise<string | null> | null = null;
let adminRefreshPromise: Promise<string | null> | null = null;

async function refreshRealmToken(realm: PortalRealm): Promise<string | null> {
  const store = useAuthStore.getState();

  if (realm === "admin") {
    const refreshToken =
      store.adminRefreshToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.ADMIN_REFRESH)
        : null);
    if (!refreshToken) return null;

    if (!adminRefreshPromise) {
      adminRefreshPromise = (async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/admin/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          if (!res.ok) {
            store.clearAdminSession();
            return null;
          }
          const data = await res.json();
          store.updateAdminTokens(data.access_token, data.refresh_token);
          return data.access_token as string;
        } catch {
          store.clearAdminSession();
          return null;
        } finally {
          adminRefreshPromise = null;
        }
      })();
    }
    return adminRefreshPromise;
  }

  const refreshToken =
    store.platformRefreshToken ||
    (typeof window !== "undefined"
      ? localStorage.getItem(TOKEN_STORAGE_KEYS.PLATFORM_REFRESH)
      : null);
  if (!refreshToken) return null;

  if (!platformRefreshPromise) {
    platformRefreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/platform/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (!res.ok) {
          store.clearPlatformSession();
          return null;
        }
        const data = await res.json();
        store.updatePlatformTokens(data.access_token, data.refresh_token);
        return data.access_token as string;
      } catch {
        store.clearPlatformSession();
        return null;
      } finally {
        platformRefreshPromise = null;
      }
    })();
  }
  return platformRefreshPromise;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  realm?: PortalRealm;
  skipAuth?: boolean;
  redirectGuestOn401?: boolean;
  companyIdOverride?: string;
}

export interface BlobResponse {
  blob: Blob;
  headers: Headers;
}

async function executeAuthenticatedFetch(
  endpoint: string,
  options: RequestOptions = {}
): Promise<Response> {
  const {
    body,
    realm = endpoint.startsWith("/admin") ? "admin" : "platform",
    skipAuth = false,
    redirectGuestOn401 = false,
    companyIdOverride,
    headers: customHeaders,
    ...rest
  } = options;

  const store = useAuthStore.getState();

  const isAuthEndpoint =
    endpoint.includes("/auth/login") ||
    endpoint.includes("/auth/refresh") ||
    endpoint.includes("/auth/register") ||
    endpoint.includes("/auth/otp") ||
    endpoint.includes("/auth/forgot-password") ||
    endpoint.includes("/auth/reset-password");

  const getStoredAccessToken = (): string | null => {
    if (realm === "admin") {
      return (
        store.adminAccessToken ||
        (typeof window !== "undefined"
          ? localStorage.getItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS)
          : null)
      );
    }
    return (
      store.platformAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS)
        : null)
    );
  };

  let preflightToken: string | undefined;
  if (!skipAuth && !isAuthEndpoint) {
    const existingToken = getStoredAccessToken();
    if (existingToken && isJwtExpired(existingToken)) {
      const refreshed = await refreshRealmToken(realm);
      if (refreshed) {
        preflightToken = refreshed;
      }
    }
  }

  const buildHeaders = (overrideAccessToken?: string): Headers => {
    const headers = new Headers(customHeaders);

    if (body instanceof FormData) {
      headers.delete("Content-Type");
    } else if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (!skipAuth) {
      const token = overrideAccessToken ?? getStoredAccessToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    if (
      realm === "platform" &&
      (endpoint.startsWith("/platform/employer") ||
        endpoint.startsWith("/platform/billing") ||
        Boolean(companyIdOverride))
    ) {
      const companyId = companyIdOverride ?? resolvePersistedCompanyId();
      if (companyId && !headers.has("X-Company-ID")) {
        headers.set("X-Company-ID", companyId);
      }
    }

    return headers;
  };

  const serializedBody =
    body === undefined
      ? undefined
      : body instanceof FormData
        ? body
        : JSON.stringify(body);

  let response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: buildHeaders(preflightToken),
    body: serializedBody,
  });

  if (response.status === 401 && !skipAuth && !isAuthEndpoint) {
    const newAccessToken = await refreshRealmToken(realm);

    if (newAccessToken) {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...rest,
        headers: buildHeaders(newAccessToken),
        body: serializedBody,
      });
    } else if (typeof window !== "undefined") {
      if (realm === "admin") {
        window.location.href = "/admin/login";
      } else if (redirectGuestOn401) {
        const returnUrl = encodeURIComponent(
          window.location.pathname + window.location.search
        );
        window.location.href = `/login?redirect=${returnUrl}`;
      }
    }
  }

  if (!response.ok) {
    let errorPayload: ApiErrorPayload | null = null;
    try {
      errorPayload = await response.json();
    } catch {
      errorPayload = null;
    }

    const parsed = parseBackendError(
      errorPayload,
      `Request failed with status ${response.status}`
    );

    if (parsed.code === "ACCOUNT_SUSPENDED" && !isAuthEndpoint) {
      if (realm === "admin") {
        store.clearAdminSession();
      } else {
        store.clearPlatformSession();
      }
    }

    throw new ApiClientError(
      parsed.message,
      response.status,
      parsed.code,
      errorPayload ?? undefined
    );
  }

  return response;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const response = await executeAuthenticatedFetch(endpoint, options);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function apiBlobRequest(
  endpoint: string,
  options: RequestOptions = {}
): Promise<BlobResponse> {
  const response = await executeAuthenticatedFetch(endpoint, options);
  const blob = await response.blob();
  return { blob, headers: response.headers };
}