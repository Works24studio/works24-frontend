"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface SideToastState {
  type: "success" | "error";
  title?: string;
  message: string;
}

interface SideToastProps {
  toast: SideToastState | null;
  onClose: () => void;
  durationMs?: number;
}

export function SideToast({
  toast,
  onClose,
  durationMs = 4500,
}: SideToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) {
      setVisible(false);
      return;
    }

    const raf = requestAnimationFrame(() => setVisible(true));
    const closeTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 220);
    }, durationMs);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(closeTimer);
    };
  }, [toast, durationMs, onClose]);

  if (!toast) return null;

  const isSuccess = toast.type === "success";

  const handleManualClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 left-4 z-50 flex justify-end sm:top-24 sm:right-6 sm:bottom-auto sm:left-auto sm:w-full sm:max-w-sm"
    >
      <div
        className={`w-full overflow-hidden rounded-2xl border shadow-2xl transition-all duration-250 ease-out ${
          visible
            ? "translate-y-0 opacity-100 sm:translate-x-0"
            : "translate-y-4 opacity-0 sm:translate-y-0 sm:translate-x-8"
        } ${
          isSuccess
            ? "border-[#041E42]/20 bg-[#041E42] text-white"
            : "border-red-700 bg-red-600 text-white"
        }`}
      >
        <div className="flex items-start gap-3 p-4">
          <div
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
              isSuccess ? "bg-[#C69749] text-[#041E42]" : "bg-white/15 text-white"
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold tracking-wide uppercase">
              {toast.title || (isSuccess ? "Saved Successfully" : "Action Failed")}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-white/90">
              {toast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={handleManualClose}
            aria-label="Close notification"
            className="shrink-0 cursor-pointer rounded-lg bg-white/10 p-1.5 text-white transition hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Subtle Bottom Accent Bar */}
        <div
          className={`h-1 w-full ${
            isSuccess ? "bg-[#C69749]" : "bg-white/40"
          }`}
        />
      </div>
    </div>
  );
}