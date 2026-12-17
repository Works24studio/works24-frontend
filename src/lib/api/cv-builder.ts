import {
  ApiClientError,
  apiBlobRequest,
  apiRequest,
} from "@/lib/api/client";
import type {
  CreateCvDocumentResponse,
  CreateOtherPersonProfileResponse,
  CvBuilderDocument,
  CvCompareResponse,
  CvExportPdfResult,
  CvWorkspaceResponse,
} from "@/types/cv-builder";
import type { CvQualityScoreResponse } from "@/types/cv-tools";

function parseHeaderInt(headers: Headers, key: string): number | null {
  const raw = headers.get(key);
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isInsufficientCoinsError(
  error: unknown
): error is ApiClientError {
  return (
    error instanceof ApiClientError &&
    error.status === 402 &&
    error.code === "INSUFFICIENT_COINS"
  );
}

export const cvBuilderApi = {
  getWorkspace: () =>
    apiRequest<CvWorkspaceResponse>("/platform/cv-builder/workspace", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  createOtherPersonProfile: (payload: {
    display_name: string;
    permission_confirmed: boolean;
  }) =>
    apiRequest<CreateOtherPersonProfileResponse>(
      "/platform/cv-builder/profiles",
      {
        method: "POST",
        body: payload,
        realm: "platform",
      }
    ),

  createOrDuplicateDocument: (payload: {
    person_profile_id: string;
    title: string;
    template_key?: string;
    source_document_id?: string | null;
  }) =>
    apiRequest<CreateCvDocumentResponse>("/platform/cv-builder/documents", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  prefillFromProfile: () =>
    apiRequest<CvBuilderDocument>("/platform/cv-builder/prefill-from-profile", {
      method: "GET",
      realm: "platform",
    }),

  checkDraftQuality: (docId: string, payload: CvBuilderDocument) =>
    apiRequest<CvQualityScoreResponse>(
      `/platform/cv-builder/documents/${encodeURIComponent(docId)}/quality-check`,
      {
        method: "POST",
        body: payload,
        realm: "platform",
      }
    ),

  compareWithExisting: (docId: string) =>
    apiRequest<CvCompareResponse>(
      `/platform/cv-builder/documents/${encodeURIComponent(docId)}/compare`,
      {
        method: "GET",
        realm: "platform",
      }
    ),

  exportPdf: async (
    docId: string,
    payload: CvBuilderDocument
  ): Promise<CvExportPdfResult> => {
    const { blob, headers } = await apiBlobRequest(
      `/platform/cv-builder/documents/${encodeURIComponent(docId)}/export-pdf`,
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
      coinBalance: parseHeaderInt(headers, "x-coin-balance"),
      coinCharged: headers.get("x-coin-charged") === "1",
    };
  },
};