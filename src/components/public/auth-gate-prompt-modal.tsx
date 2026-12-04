"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Bookmark,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

export type AuthGateIntent = "apply" | "save" | "skill_gap" | "ai_match";

interface AuthGatePromptModalProps {
  isOpen: boolean;
  intent: AuthGateIntent;
  jobTitle?: string;
  redirectPath?: string;
  onClose: () => void;
}

const INTENT_COPY: Record<
  AuthGateIntent,
  { badge: string; heading: string; description: string; icon: "apply" | "save" | "gap" }
> = {
  apply: {
    badge: "1-Click Job Application",
    heading: "Sign in to apply for this role",
    description:
      "Your candidate profile and active resume power instant job applications and live application stage tracking.",
    icon: "apply",
  },
  save: {
    badge: "Saved Roles",
    heading: "Sign in to bookmark this job",
    description:
      "Save roles to your shortlist and revisit matching openings anytime from your candidate workspace.",
    icon: "save",
  },
  skill_gap: {
    badge: "Live Skill Gap Check",
    heading: "Sign in to compare your skills",
    description:
      "See which required skills you already match and which skills to add for this role.",
    icon: "gap",
  },
  ai_match: {
    badge: "AI Profile Match",
    heading: "Sign in for personalized AI fit scores",
    description:
      "Rank open roles by your skills, experience, work mode, and compensation expectations.",
    icon: "gap",
  },
};

export function AuthGatePromptModal({
  isOpen,
  intent,
  jobTitle,
  redirectPath = "/jobs",
  onClose,
}: AuthGatePromptModalProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen) return null;

  const meta = INTENT_COPY[intent];
  const encodedNext = encodeURIComponent(redirectPath);
  const loginHref = `/login?intent=${intent}&next=${encodedNext}`;
  const registerHref = `/register?intent=${intent}&next=${encodedNext}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meta.heading}
      onClick={onClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-200 sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md overflow-hidden rounded-t-3xl border border-white/85 bg-white p-5 shadow-2xl transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl sm:p-6 ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-96 opacity-0"
        }`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749]">
              {meta.icon === "apply" && <Briefcase className="h-5 w-5" />}
              {meta.icon === "save" && <Bookmark className="h-5 w-5" />}
              {meta.icon === "gap" && <Sparkles className="h-5 w-5" />}
            </div>
            <div>
              <span className="inline-block rounded-lg bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#9A6F26] uppercase">
                {meta.badge}
              </span>
              <h3 className="mt-1 text-base font-extrabold text-[#041E42] sm:text-lg">
                {meta.heading}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in prompt"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {jobTitle && (
          <div className="mt-3.5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
            <span className="font-bold text-slate-500">Selected Role: </span>
            <span className="font-extrabold text-[#041E42]">{jobTitle}</span>
          </div>
        )}

        <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
          {meta.description}
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FBF7F0] px-3.5 py-2.5 text-[11px] font-bold text-[#041E42]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#C69749]" />
          <span>
            You can keep browsing public jobs anytime—signing in simply unlocks
            personalized actions.
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={loginHref}
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-3 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:text-sm"
          >
            <span>Sign In</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </Link>

          <Link
            href={registerHref}
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#C69749] px-4 py-3 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] sm:text-sm"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}