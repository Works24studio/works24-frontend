"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Lock, X } from "lucide-react";

interface BetaLimitModalProps {
  open: boolean;
  used: number;
  limit: number;
  onClose: () => void;
}

export function BetaLimitModal({
  open,
  used,
  limit,
  onClose,
}: BetaLimitModalProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-beta-limit-title"
      onClick={onClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-95 opacity-0"
        }`}
      >
        {/* Top Navy Header */}
        <div className="relative bg-[#041E42] px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C69749]/20 text-[#C69749] ring-1 ring-[#C69749]/40">
            <Lock className="h-5 w-5" />
          </div>

          <p className="text-[11px] font-semibold tracking-wider text-[#E5C17B] uppercase">
            Free Beta Trial Complete ({used} / {limit} Used)
          </p>
          <h3
            id="cv-beta-limit-title"
            className="mt-1 text-lg font-semibold text-white"
          >
            Your 3 Free Beta CV Downloads Are Done
          </h3>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          <p className="text-sm leading-relaxed text-slate-600">
            Thank you for testing the{" "}
            <strong className="font-semibold text-[#041E42]">
              Works24 ATS CV Builder (Free Beta)
            </strong>
            . You have used all {limit} free PDF downloads included in this beta
            phase.
          </p>

          <div className="rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] p-3.5 text-xs leading-relaxed text-[#041E42]">
            <p className="font-semibold text-[#9A6F26]">
              Stick with Works24 — more is coming soon
            </p>
            <ul className="mt-1.5 space-y-1 text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#9A6F26]" />
                <span>Your saved CV draft remains accessible anytime</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#9A6F26]" />
                <span>
                  Unlimited downloads &amp; additional ATS templates coming soon
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <Link
              href="/candidate/cv-tools"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
            >
              <FileCheck2 className="h-4 w-4 text-[#C69749]" />
              <span>Score CV in Pulse</span>
            </Link>
            <Link
              href="/candidate/home"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <span>Career Home</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}