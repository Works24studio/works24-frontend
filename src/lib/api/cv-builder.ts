import {
  ApiClientError,
  apiBlobRequest,
  apiRequest,
} from "@/lib/api/client";
import type {
  CvBuilderDocument,
  CvBuilderDraftSaveResponse,
  CvBuilderStateResponse,
  CvPdfDownloadResult,
} from "@/types/cv-builder";

function parseHeaderInt(headers: Headers, key: string): number | null {
  const raw = headers.get(key);
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isCvBetaLimitReachedError(
  error: unknown
): error is ApiClientError {
  return (
    error instanceof ApiClientError &&
    error.status === 403 &&
    error.code === "CV_GENERATOR_BETA_LIMIT_REACHED"
  );
}

export const cvBuilderApi = {
  getState: () =>
    apiRequest<CvBuilderStateResponse>("/platform/cv-builder/state", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  prefillFromProfile: () =>
    apiRequest<CvBuilderDocument>("/platform/cv-builder/prefill-from-profile", {
      method: "GET",
      realm: "platform",
    }),

  saveDraft: (payload: CvBuilderDocument) =>
    apiRequest<CvBuilderDraftSaveResponse>("/platform/cv-builder/draft", {
      method: "PUT",
      body: payload,
      realm: "platform",
    }),

  generateAndDownloadPdf: async (
    payload: CvBuilderDocument
  ): Promise<CvPdfDownloadResult> => {
    const { blob, headers } = await apiBlobRequest(
      "/platform/cv-builder/generate-pdf",
      {
        method: "POST",
        body: payload,
        realm: "platform",
      }
    );

    const disposition = headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || "Works24_ATS_CV.pdf";

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    return {
      filename,
      used: parseHeaderInt(headers, "x-cv-generations-used"),
      limit: parseHeaderInt(headers, "x-cv-generations-limit"),
      remaining: parseHeaderInt(headers, "x-cv-generations-remaining"),
    };
  },
};