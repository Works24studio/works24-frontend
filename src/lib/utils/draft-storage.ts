"use client";

export type DraftKind =
  | "candidate_profile"
  | "employer_profile"
  | "employer_job";

export interface StoredDraftEnvelope<T = Record<string, unknown>> {
  kind: DraftKind;
  scopeKey: string;
  userEmail?: string | null;
  title: string;
  updatedAt: string;
  syncedToServer: boolean;
  data: T;
}

const STORAGE_PREFIX = "w24_saved_draft_v1";
const DRAFT_EVENT = "w24:draft-updated";

function notifyDraftChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DRAFT_EVENT));
  }
}

export function subscribeToDraftChanges(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(DRAFT_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(DRAFT_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function saveLocalDraft<T>(params: {
  kind: DraftKind;
  scopeId?: string | null;
  userEmail?: string | null;
  title: string;
  syncedToServer: boolean;
  data: T;
}): void {
  if (typeof window === "undefined") return;
  const scopeKey = params.scopeId?.trim() || "active_session";
  const envelope: StoredDraftEnvelope<T> = {
    kind: params.kind,
    scopeKey,
    userEmail: params.userEmail?.toLowerCase() ?? null,
    title: params.title,
    updatedAt: new Date().toISOString(),
    syncedToServer: params.syncedToServer,
    data: params.data,
  };

  try {
    const serialized = JSON.stringify(envelope);
    localStorage.setItem(`${STORAGE_PREFIX}:${params.kind}:${scopeKey}`, serialized);
    // Keep a fallback recovery slot so data survives even if auth state is cleared on 401
    localStorage.setItem(`${STORAGE_PREFIX}:recovery:${params.kind}`, serialized);
    notifyDraftChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalDraft<T>(
  kind: DraftKind,
  scopeId?: string | null,
  userEmail?: string | null
): StoredDraftEnvelope<T> | null {
  if (typeof window === "undefined") return null;

  try {
    if (scopeId) {
      const scopedRaw = localStorage.getItem(`${STORAGE_PREFIX}:${kind}:${scopeId}`);
      if (scopedRaw) {
        return JSON.parse(scopedRaw) as StoredDraftEnvelope<T>;
      }
    }

    const recoveryRaw = localStorage.getItem(`${STORAGE_PREFIX}:recovery:${kind}`);
    if (recoveryRaw) {
      const parsed = JSON.parse(recoveryRaw) as StoredDraftEnvelope<T>;
      if (
        !userEmail ||
        !parsed.userEmail ||
        parsed.userEmail === userEmail.toLowerCase()
      ) {
        return parsed;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function clearLocalDraft(kind: DraftKind, scopeId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (scopeId) {
      localStorage.removeItem(`${STORAGE_PREFIX}:${kind}:${scopeId}`);
    }
    localStorage.removeItem(`${STORAGE_PREFIX}:recovery:${kind}`);
    notifyDraftChange();
  } catch {
    // Ignore
  }
}

export function hasUnsyncedLocalDraft(
  kind: DraftKind,
  scopeId?: string | null,
  userEmail?: string | null
): boolean {
  const draft = loadLocalDraft(kind, scopeId, userEmail);
  return Boolean(draft && !draft.syncedToServer);
}