"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";
import { apiRequest, extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountLabel?: string;
}

export function DeleteAccountModal({
  isOpen,
  onClose,
  accountLabel,
}: DeleteAccountModalProps) {
  const router = useRouter();
  const { platformUser, clearPlatformSession } = useAuthStore();

  const [password, setPassword] = useState("");
  const [confirmationText, setConfirmationText] = useState("");
  const [reason, setReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ deleted: boolean; message: string }>(
        "/platform/auth/account",
        {
          method: "DELETE",
          realm: "platform",
          body: {
            password,
            confirmation_text: confirmationText.trim(),
            reason: reason.trim() || null,
          },
        }
      ),
    onSuccess: () => {
      clearPlatformSession();
      onClose();
      router.replace("/");
    },
    onError: (err) => {
      setErrorMsg(extractApiErrorMessage(err));
    },
  });

  if (!isOpen) return null;

  const canSubmit =
    password.length >= 1 &&
    confirmationText.trim().toUpperCase() === "DELETE" &&
    !deleteMutation.isPending;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="self-delete-account-title"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/65 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-auth-enter w-full max-w-md rounded-3xl border border-red-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="self-delete-account-title"
                className="text-lg font-bold text-[#041E42]"
              >
                Delete Works24 Account
              </h2>
              <p className="text-xs text-slate-500">
                {accountLabel || platformUser?.email || "Permanent Removal"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50/90 p-3.5 text-xs leading-relaxed text-red-800">
          <p className="font-semibold">
            This action is permanent and cannot be undone:
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>Your login credentials and active sessions are erased immediately.</li>
            <li>Your profile, uploaded resume, and application history are permanently removed.</li>
            <li>If you are the sole administrator of a company workspace, its job listings will also be removed.</li>
          </ul>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#041E42]">
              Current Password *
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setErrorMsg(null);
                setPassword(e.target.value);
              }}
              placeholder="Enter your password to verify identity"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs text-[#041E42] focus:border-red-600 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#041E42]">
              Type <strong>DELETE</strong> to confirm *
            </label>
            <input
              type="text"
              value={confirmationText}
              onChange={(e) => {
                setErrorMsg(null);
                setConfirmationText(e.target.value);
              }}
              placeholder="DELETE"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs font-semibold tracking-wider text-[#041E42] uppercase focus:border-red-600 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Reason for leaving (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Found a job / No longer hiring"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#041E42] transition-colors hover:bg-slate-50 sm:text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => deleteMutation.mutate()}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50 sm:text-sm"
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            <span>Delete Account</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}