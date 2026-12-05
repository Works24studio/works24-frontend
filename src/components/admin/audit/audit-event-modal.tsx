"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Clock,
  Copy,
  Globe,
  Layers,
  ShieldCheck,
  X,
} from "lucide-react";
import type { SystemAuditLogItem } from "@/types/admin-support-crm";

interface AuditEventModalProps {
  event: SystemAuditLogItem | null;
  onClose: () => void;
}

export function AuditEventModal({ event, onClose }: AuditEventModalProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!event) {
      setVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setCopiedField(null);
      onClose();
    }, 220);
  };

  const copyText = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  if (!mounted || !event) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Audit Event Details"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[82dvh] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0"
        }`}
      >
        {/* Mobile Sheet Handle */}
        <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                Audit Event Record
              </h3>
              <p className="truncate font-mono text-[11px] text-slate-500">
                {event.action}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close audit modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#041E42] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Details Body */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 pb-8 text-xs [webkit-overflow-scrolling:touch] sm:p-5 sm:pb-6">
          <div className="rounded-2xl bg-[#F6F7F9] p-3.5">
            <p className="text-[10px] font-semibold text-slate-500 uppercase">
              Action Code
            </p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-[#041E42]">
              {event.action}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 uppercase">
                <Layers className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                <span>Resource Type</span>
              </p>
              <p className="mt-1 font-semibold text-[#041E42]">
                {event.resource_type}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 uppercase">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                <span>Recorded Timestamp</span>
              </p>
              <p className="mt-1 font-semibold text-[#041E42]">
                {new Date(event.created_at).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {[
            { key: "id", label: "Audit Log Entry ID", value: event.id },
            {
              key: "actor",
              label: "Actor User ID",
              value: event.actor_user_id || "SYSTEM_AUTOMATED_WORKER",
            },
            {
              key: "resource",
              label: "Target Resource ID",
              value: event.resource_id || "N/A",
            },
          ].map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                  {row.label}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#041E42]">
                  {row.value}
                </p>
              </div>
              {row.value !== "N/A" &&
                row.value !== "SYSTEM_AUTOMATED_WORKER" && (
                  <button
                    type="button"
                    onClick={() => copyText(row.key, row.value)}
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#041E42] px-3 text-[11px] font-medium text-white transition hover:bg-[#0A2E5C]"
                  >
                    {copiedField === row.key ? (
                      <>
                        <Check className="h-3 w-3 text-[#C69749]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#C69749]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
            </div>
          ))}

          {event.ip_address && (
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#F6F7F9] p-3">
              <Globe className="h-4 w-4 shrink-0 text-[#B28336]" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">
                  Origin IP Address
                </p>
                <p className="truncate font-mono text-xs font-semibold text-[#041E42]">
                  {event.ip_address}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}