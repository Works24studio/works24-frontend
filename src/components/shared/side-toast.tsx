"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

export type SideToastVariant = "success" | "error" | "warning" | "info";

export interface SideToastState {
  type: SideToastVariant;
  title?: string;
  message: string;
  durationMs?: number;
}

interface SideToastProps {
  toast: SideToastState | null;
  onClose: () => void;
  durationMs?: number;
}

const VARIANT_CONFIG: Record<
  SideToastVariant,
  {
    defaultTitle: string;
    cardBorder: string;
    iconBox: string;
    titleColor: string;
    progressBar: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    defaultTitle: "Saved",
    cardBorder: "border-[#C69749]",
    iconBox: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
    titleColor: "text-[#041E42]",
    progressBar: "bg-[#B28336]",
    Icon: CheckCircle2,
  },
  error: {
    defaultTitle: "Action Needed",
    cardBorder: "border-red-300",
    iconBox: "border-red-200 bg-red-50 text-red-700",
    titleColor: "text-red-800",
    progressBar: "bg-red-600",
    Icon: AlertCircle,
  },
  warning: {
    defaultTitle: "Heads Up",
    cardBorder: "border-amber-300",
    iconBox: "border-amber-200 bg-amber-50 text-amber-800",
    titleColor: "text-[#041E42]",
    progressBar: "bg-amber-500",
    Icon: AlertTriangle,
  },
  info: {
    defaultTitle: "Update",
    cardBorder: "border-[#041E42]/30",
    iconBox: "border-slate-200 bg-[#F6F7F9] text-[#041E42]",
    titleColor: "text-[#041E42]",
    progressBar: "bg-[#041E42]",
    Icon: Info,
  },
};

function computeAdaptiveDuration(
  message: string,
  explicitDuration?: number,
  defaultDuration = 4500
): number {
  if (typeof explicitDuration === "number") return explicitDuration;
  const extraForLength = Math.min(3500, Math.max(0, message.length - 75) * 35);
  return defaultDuration + extraForLength;
}

export function SideToast({
  toast,
  onClose,
  durationMs = 4500,
}: SideToastProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalMs = toast
    ? computeAdaptiveDuration(toast.message, toast.durationMs, durationMs)
    : durationMs;

  useEffect(() => {
    if (!toast) {
      setVisible(false);
      setPaused(false);
      setProgress(100);
      return;
    }

    setProgress(100);
    const enterRaf = requestAnimationFrame(() => setVisible(true));
    const barRaf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setProgress(0));
    });

    return () => {
      cancelAnimationFrame(enterRaf);
      cancelAnimationFrame(barRaf);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, [toast, totalMs]);

  useEffect(() => {
    if (!toast || paused) return;

    const dismissTimer = setTimeout(() => {
      setVisible(false);
      closeTimeoutRef.current = setTimeout(() => {
        onCloseRef.current();
      }, 220);
    }, totalMs);

    return () => {
      clearTimeout(dismissTimer);
    };
  }, [toast, paused, totalMs]);

  if (!mounted || !toast) return null;

  const config = VARIANT_CONFIG[toast.type] ?? VARIANT_CONFIG.info;
  const { Icon } = config;

  const handleManualClose = () => {
    setVisible(false);
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      onCloseRef.current();
    }, 200);
  };

  return createPortal(
    <div
      role="status"
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      className="pointer-events-none fixed right-4 bottom-20 left-4 z-[120] flex justify-end sm:top-20 sm:right-6 sm:bottom-auto sm:left-auto sm:w-full sm:max-w-sm"
    >
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className={`pointer-events-auto w-full overflow-hidden rounded-2xl border bg-white text-[#041E42] shadow-[0_14px_30px_-10px_rgba(4,30,66,0.22)] transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          config.cardBorder
        } ${
          visible
            ? "translate-y-0 opacity-100 sm:translate-x-0"
            : "translate-y-4 opacity-0 sm:translate-y-0 sm:translate-x-8"
        }`}
      >
        <div className="flex items-start gap-3 p-4">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${config.iconBox}`}
          >
            <Icon className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <p className={`text-sm font-semibold ${config.titleColor}`}>
              {toast.title || config.defaultTitle}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
              {toast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={handleManualClose}
            aria-label="Dismiss notification"
            className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="h-1 w-full bg-slate-100">
          <div
            style={{
              width: paused ? undefined : `${progress}%`,
              transitionDuration: paused ? "150ms" : `${totalMs}ms`,
            }}
            className={`h-full transition-[width] ease-linear ${config.progressBar}`}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}