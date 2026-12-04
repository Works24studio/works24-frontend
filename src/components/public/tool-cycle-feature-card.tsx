"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  ChartBar,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  GitCompareArrows,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

export interface ToolCycleItem {
  id: string;
  badge: string;
  title: string;
  summary: string;
  ctaLabel: string;
  href: string;
  icon: "sync" | "match" | "gap" | "alerts";
}

const DEFAULT_TOOLS: ToolCycleItem[] = [
  {
    id: "cv-sync",
    badge: "0–100 Auditable Diff",
    title: "100-Point CV & Profile Sync",
    summary:
      "Compare your uploaded CV against your Works24 profile side-by-side and selectively apply updates.",
    ctaLabel: "Open CV Sync",
    href: "/candidate/cv-tools",
    icon: "sync",
  },
  {
    id: "ai-match",
    badge: "Weighted Fit Score",
    title: "AI Profile Job Matching",
    summary:
      "Rank open roles by skills, experience, location/work mode, and CTC fit with clear explanations.",
    ctaLabel: "Open AI Match",
    href: "/candidate/ai-match",
    icon: "match",
  },
  {
    id: "skill-gap",
    badge: "Role Readiness",
    title: "Live Skill Gap Check",
    summary:
      "See which skills you already have and which skills a role asks for before you hit apply.",
    ctaLabel: "Candidate Home",
    href: "/candidate/home",
    icon: "gap",
  },
  {
    id: "job-alerts",
    badge: "Daily & Weekly",
    title: "Smart Job Alerts",
    summary:
      "Get notified when roles matching your preferred titles, city, and work mode go live.",
    ctaLabel: "Open Alerts",
    href: "/candidate/alerts",
    icon: "alerts",
  },
];

interface ToolFeatureCycleCardProps {
  tools?: ToolCycleItem[];
  intervalMs?: number;
}

export function ToolFeatureCycleCard({
  tools = DEFAULT_TOOLS,
  intervalMs = 4200,
}: ToolFeatureCycleCardProps) {
  const router = useRouter();
  const { platformAccessToken, platformUser } = useAuthStore();
  const isLoggedIn = Boolean(platformAccessToken && platformUser);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loginPromptTool, setLoginPromptTool] = useState<ToolCycleItem | null>(
    null
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (paused || loginPromptTool || tools.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % tools.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, loginPromptTool, tools.length, intervalMs]);

  const current = tools[activeIdx] ?? tools[0];

  const renderIcon = (kind: ToolCycleItem["icon"]) => {
    switch (kind) {
      case "sync":
        return <GitCompareArrows className="h-4 w-4 text-[#C69749]" />;
      case "match":
        return <ChartBar className="h-4 w-4 text-[#C69749]" />;
      case "gap":
        return <FileCheck2 className="h-4 w-4 text-[#C69749]" />;
      case "alerts":
        return <BellRing className="h-4 w-4 text-[#C69749]" />;
    }
  };

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + tools.length) % tools.length);
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % tools.length);
  };

  const handleToolClick = (tool: ToolCycleItem) => {
    if (isLoggedIn) {
      router.push(tool.href || "/candidate/home");
      return;
    }
    setLoginPromptTool(tool);
  };

  const redirectTarget = encodeURIComponent("/candidate/home");

  return (
    <>
      <aside
        aria-label="Platform Tool Feature Switcher"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="flex h-full flex-col justify-between rounded-3xl border border-slate-200/90 bg-white/95 p-4 text-left shadow-[0_10px_30px_-12px_rgba(4,30,66,0.12)] backdrop-blur-md transition-all duration-300 sm:p-5"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF7F0] px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#9A6F26] uppercase">
              {!isLoggedIn && <Lock className="h-3 w-3 text-[#C69749]" />}
              <span>{isLoggedIn ? "Member Tools" : "Login Required"}</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous tool feature"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-[#041E42] transition hover:border-[#041E42] hover:bg-[#041E42] hover:text-white active:scale-95"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next tool feature"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-[#041E42] transition hover:border-[#041E42] hover:bg-[#041E42] hover:text-white active:scale-95"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            key={current.id}
            className="mt-3.5 animate-[fadeIn_320ms_cubic-bezier(0.22,1,0.36,1)]"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#041E42] shadow-xs">
                {renderIcon(current.icon)}
              </div>
              <span className="truncate text-[11px] font-bold text-slate-500">
                {current.badge}
              </span>
            </div>

            <h2 className="mt-3 text-sm font-extrabold tracking-tight text-[#041E42] sm:text-base">
              {current.title}
            </h2>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {current.summary}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Select tool feature"
          >
            {tools.map((t, idx) => {
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={t.title}
                  onClick={() => setActiveIdx(idx)}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                    isCurrent
                      ? "w-6 bg-[#041E42]"
                      : "w-2 bg-slate-200 hover:bg-[#C69749]"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleToolClick(current)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-[#041E42] underline-offset-4 transition hover:text-[#9A6F26] hover:underline"
          >
            <span>{isLoggedIn ? current.ctaLabel : "Login to Access"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </aside>

      {mounted &&
        loginPromptTool &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Login Required for Tool"
            onClick={() => setLoginPromptTool(null)}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl border border-white/85 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#9A6F26] uppercase">
                    <Lock className="h-3 w-3 text-[#C69749]" />
                    <span>Account Required</span>
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold text-[#041E42] sm:text-lg">
                    Log in to use {loginPromptTool.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setLoginPromptTool(null)}
                  aria-label="Close login prompt"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Sign in with your candidate account to unlock{" "}
                <strong className="text-[#041E42]">
                  {loginPromptTool.title}
                </strong>{" "}
                and go directly to your Candidate Home workspace.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={`/login?redirect=${redirectTarget}`}
                  onClick={() => setLoginPromptTool(null)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-3 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:text-sm"
                >
                  <span>Log In</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </Link>

                <Link
                  href={`/register?redirect=${redirectTarget}`}
                  onClick={() => setLoginPromptTool(null)}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#C69749] px-4 py-3 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] sm:text-sm"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}