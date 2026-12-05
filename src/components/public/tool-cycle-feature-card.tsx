"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  FileCheck2,
  GitCompareArrows,
  Lock,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

export interface ToolCycleItem {
  id: string;
  eyebrow: string;
  metric: string;
  title: string;
  summary: string;
  ctaLabel: string;
  href: string;
  icon: "sync" | "match" | "gap" | "alerts";
}

const DEFAULT_TOOLS: ToolCycleItem[] = [
  {
    id: "cv-sync",
    eyebrow: "RESUME CHECK",
    metric: "Side-by-Side Sync",
    title: "Resume & Profile Sync",
    summary:
      "Compare your uploaded resume with your profile and update missing details in one click.",
    ctaLabel: "Open Resume Sync",
    href: "/candidate/cv-tools",
    icon: "sync",
  },
  {
    id: "ai-match",
    eyebrow: "ROLE FIT",
    metric: "Matched to You",
    title: "Jobs Matched to You",
    summary:
      "See open roles ranked by your skills, years of experience, preferred city, and salary.",
    ctaLabel: "See Matched Jobs",
    href: "/candidate/ai-match",
    icon: "match",
  },
  {
    id: "skill-gap",
    eyebrow: "SKILL CHECK",
    metric: "Before You Apply",
    title: "Skill Readiness Check",
    summary:
      "Check which skills you already have and what a role expects before sending your application.",
    ctaLabel: "Go to Workspace",
    href: "/candidate/home",
    icon: "gap",
  },
  {
    id: "job-alerts",
    eyebrow: "JOB ALERTS",
    metric: "Daily & Weekly",
    title: "Instant Job Alerts",
    summary:
      "Get notified as soon as verified openings matching your role and city go live.",
    ctaLabel: "Set Job Alerts",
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
  intervalMs = 4500,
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

  const renderIcon = (kind: ToolCycleItem["icon"]) => {
    switch (kind) {
      case "sync":
        return <GitCompareArrows className="h-4 w-4 text-[#B28336]" />;
      case "match":
        return <CheckCircle2 className="h-4 w-4 text-[#B28336]" />;
      case "gap":
        return <FileCheck2 className="h-4 w-4 text-[#B28336]" />;
      case "alerts":
        return <BellRing className="h-4 w-4 text-[#B28336]" />;
    }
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
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="w-full"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {tools.slice(0, 4).map((tool, idx) => {
            const isHighlighted = idx === activeIdx;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  handleToolClick(tool);
                }}
                className={`group flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 sm:p-5 ${
                  isHighlighted
                    ? "border-[#C69749] shadow-[0_6px_20px_-6px_rgba(4,30,66,0.12)]"
                    : "border-slate-200/90 shadow-2xs hover:border-[#C69749]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[10px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                      {tool.eyebrow}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FBF7F0]">
                      {renderIcon(tool.icon)}
                    </span>
                  </div>

                  <p className="mt-2 truncate text-base font-semibold text-[#041E42]">
                    {tool.metric}
                  </p>

                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {tool.summary}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-[#041E42]">
                  <span className="truncate group-hover:text-[#9A6F26]">
                    {isLoggedIn ? tool.ctaLabel : tool.title}
                  </span>
                  {!isLoggedIn ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#B28336]" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#041E42]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {mounted &&
        loginPromptTool &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Sign in required"
            onClick={() => setLoginPromptTool(null)}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs sm:items-center sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                    <Lock className="h-3 w-3 text-[#B28336]" />
                    <span>Sign In Required</span>
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-[#041E42] sm:text-lg">
                    Sign in to use {loginPromptTool.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setLoginPromptTool(null)}
                  aria-label="Close sign in prompt"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-700 transition hover:bg-slate-200/70"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Log in with your job seeker account to open{" "}
                <strong className="text-[#041E42]">
                  {loginPromptTool.title}
                </strong>{" "}
                and manage your applications in one place.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={`/login?redirect=${redirectTarget}`}
                  onClick={() => setLoginPromptTool(null)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition hover:bg-[#0A2E5C] sm:text-sm"
                >
                  <span>Log In</span>
                  <ArrowRight className="h-4 w-4 text-[#C69749]" />
                </Link>

                <Link
                  href={`/register?redirect=${redirectTarget}`}
                  onClick={() => setLoginPromptTool(null)}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 text-xs font-semibold text-[#9A6F26] transition hover:bg-[#C69749] hover:text-[#041E42] sm:text-sm"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}