"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Check, Sparkles, X } from "lucide-react";
import { platformBillingApi } from "@/lib/api/billing";
import { useAuthStore } from "@/store/auth-store";
import type { BillingPlanItem } from "@/types/billing";

type BrandFilterKey = "ALL" | "WORKS24" | "OTHERS";

interface BrandComparisonRow {
  id: string;
  platform: string;
  badge?: string;
  startingPlan: string;
  jobPosts: string;
  validity: string;
  costPerJob: string;
  aiMatching: string;
  aiIncluded: boolean;
  highlighted?: boolean;
}

const DEFAULT_WORKS24_ROWS: BrandComparisonRow[] = [
  {
    id: "works24-free",
    platform: "Works24 (Free)",
    badge: "Best Value",
    startingPlan: "₹0 / mo",
    jobPosts: "3 posts",
    validity: "30 days",
    costPerJob: "₹0.00",
    aiMatching: "Up to 25 apps (Core)",
    aiIncluded: true,
    highlighted: true,
  },
  {
    id: "works24-starter",
    platform: "Works24 (Starter)",
    badge: "Best Value",
    startingPlan: "₹499 / mo",
    jobPosts: "5 posts",
    validity: "30 days",
    costPerJob: "₹99.80",
    aiMatching: "Basic AI + 50 Unlocks",
    aiIncluded: true,
    highlighted: true,
  },
  {
    id: "works24-growth",
    platform: "Works24 (Growth)",
    badge: "Popular",
    startingPlan: "₹1,299 / mo",
    jobPosts: "15 posts",
    validity: "30 days",
    costPerJob: "₹86.60",
    aiMatching: "100-Pt AI + 150 Unlocks",
    aiIncluded: true,
    highlighted: true,
  },
  {
    id: "works24-pro",
    platform: "Works24 (Pro)",
    badge: "Best Value",
    startingPlan: "₹2,999 / mo",
    jobPosts: "40 posts",
    validity: "30 days",
    costPerJob: "₹74.98",
    aiMatching: "300 Unlocks + Auto-Invite",
    aiIncluded: true,
    highlighted: true,
  },
];

const COMPETITOR_ROWS: BrandComparisonRow[] = [
  {
    id: "naukri",
    platform: "Naukri.com",
    startingPlan: "₹3,500 – ₹6,000",
    jobPosts: "2 – 5 posts",
    validity: "30 days",
    costPerJob: "₹1,200 – ₹1,750",
    aiMatching: "Paid Add-on",
    aiIncluded: false,
  },
  {
    id: "apna",
    platform: "Apna",
    startingPlan: "₹699 – ₹1,949",
    jobPosts: "1 – 3 posts",
    validity: "15 days",
    costPerJob: "₹649 – ₹699",
    aiMatching: "Limited",
    aiIncluded: true,
  },
  {
    id: "workindia",
    platform: "WorkIndia",
    startingPlan: "₹2,350",
    jobPosts: "1 active at a time",
    validity: "30 days",
    costPerJob: "₹2,350",
    aiMatching: "Limited",
    aiIncluded: true,
  },
  {
    id: "internshala",
    platform: "Internshala",
    startingPlan: "₹2,999",
    jobPosts: "1 premium post",
    validity: "Varies",
    costPerJob: "₹2,999",
    aiMatching: "Basic",
    aiIncluded: true,
  },
  {
    id: "linkedin",
    platform: "LinkedIn",
    startingPlan: "~₹500 – ₹1,500 / day",
    jobPosts: "1 promoted job",
    validity: "Ongoing",
    costPerJob: "₹15 – ₹80 / click",
    aiMatching: "Pay per click / view",
    aiIncluded: false,
  },
  {
    id: "indeed",
    platform: "Indeed",
    startingPlan: "~₹400 – ₹1,200 / day",
    jobPosts: "1 sponsored job",
    validity: "Ongoing",
    costPerJob: "₹10 – ₹50 / click",
    aiMatching: "Pay per click / view",
    aiIncluded: false,
  },
  {
    id: "foundit",
    platform: "Foundit (Monster)",
    startingPlan: "₹2,499 – ₹5,000",
    jobPosts: "1 – 3 posts",
    validity: "30 days",
    costPerJob: "₹1,666 – ₹2,499",
    aiMatching: "Paid Add-on",
    aiIncluded: false,
  },
  {
    id: "shine",
    platform: "Shine.com",
    startingPlan: "₹2,000 – ₹4,500",
    jobPosts: "1 – 5 posts",
    validity: "30 days",
    costPerJob: "₹900 – ₹2,000",
    aiMatching: "Paid Add-on",
    aiIncluded: false,
  },
  {
    id: "quikrjobs",
    platform: "QuikrJobs",
    startingPlan: "₹1,499 – ₹2,999",
    jobPosts: "1 – 3 posts",
    validity: "15 – 30 days",
    costPerJob: "₹999 – ₹1,499",
    aiMatching: "Basic Only",
    aiIncluded: false,
  },
  {
    id: "hirect",
    platform: "Hirect",
    startingPlan: "₹2,999 – ₹4,999",
    jobPosts: "3 – 5 posts",
    validity: "30 days",
    costPerJob: "₹999 – ₹1,000",
    aiMatching: "Direct Chat Only",
    aiIncluded: true,
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  })}`;
}

function mapPlanToComparisonRow(
  plan: BillingPlanItem
): BrandComparisonRow | null {
  const code = plan.code.toUpperCase();
  if (code === "TRIAL_1" || plan.trial_days > 0) return null;

  const monthlyPrice = Number(plan.price_monthly_inr) || 0;
  const posts = Math.max(1, Number(plan.job_post_credits) || 1);
  const unlocks = Number(plan.resume_unlock_credits) || 0;
  const validity = Math.max(1, Number(plan.validity_days) || 30);
  const costPerJob =
    monthlyPrice <= 0 ? "₹0.00" : formatInr(monthlyPrice / posts);

  let aiMatching = "Core Hiring Tools";
  if (code.includes("PRO") || unlocks >= 250) {
    aiMatching = `${unlocks} Unlocks + Auto-Invite`;
  } else if (code.includes("GROWTH") || unlocks >= 100) {
    aiMatching = `100-Pt AI + ${unlocks} Unlocks`;
  } else if (code.includes("STARTER") || unlocks > 0) {
    aiMatching = `Basic AI + ${unlocks} Unlocks`;
  } else if (monthlyPrice <= 0) {
    aiMatching = "Up to 25 apps (Core)";
  }

  return {
    id: `works24-${code.toLowerCase()}`,
    platform: `Works24 (${plan.name})`,
    badge: plan.is_popular ? "Popular" : "Best Value",
    startingPlan: `${formatInr(monthlyPrice)} / mo`,
    jobPosts: `${posts} ${posts === 1 ? "post" : "posts"}`,
    validity: `${validity} ${validity === 1 ? "day" : "days"}`,
    costPerJob,
    aiMatching,
    aiIncluded: true,
    highlighted: true,
  };
}

export function PricingBrandComparison() {
  const [filter, setFilter] = useState<BrandFilterKey>("ALL");
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const resolvedCompanyId =
    activeCompanyId ??
    getActiveCompany()?.company_id ??
    platformUser?.active_company_id ??
    platformUser?.companies?.[0]?.company_id ??
    null;

  const plansQuery = useQuery({
    queryKey: ["platform-billing-plans", resolvedCompanyId],
    queryFn: () => platformBillingApi.getPlans(resolvedCompanyId),
    staleTime: 60_000,
    retry: 1,
  });

  const works24Rows = useMemo(() => {
    const livePlans = plansQuery.data?.plans ?? [];
    if (livePlans.length === 0) return DEFAULT_WORKS24_ROWS;
    const mapped = livePlans
      .map(mapPlanToComparisonRow)
      .filter((row): row is BrandComparisonRow => row !== null);
    return mapped.length > 0 ? mapped : DEFAULT_WORKS24_ROWS;
  }, [plansQuery.data?.plans]);

  const allRows = useMemo(
    () => [...works24Rows, ...COMPETITOR_ROWS],
    [works24Rows]
  );

  const visibleRows = allRows.filter((row) => {
    if (filter === "WORKS24") return Boolean(row.highlighted);
    if (filter === "OTHERS") return !row.highlighted;
    return true;
  });

  return (
    <section
      id="compare-brands"
      aria-labelledby="compare-brands-heading"
      className="mx-auto w-full max-w-[1380px] px-4 pt-2 pb-16 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
            <Award className="h-3.5 w-3.5" />
            <span>Transparent Benchmark</span>
          </span>
          <h2
            id="compare-brands-heading"
            className="mt-2.5 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-3xl"
          >
            Compare Top Hiring Brands
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
            See how Works24 compares against India&apos;s top 10 hiring
            platforms on effective cost per job, validity, and included hiring
            tools.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 sm:self-auto">
          {(
            [
              { key: "ALL", label: "All Portals" },
              { key: "WORKS24", label: "Works24 Plans" },
              { key: "OTHERS", label: "Other Brands" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                filter === tab.key
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_28px_-14px_rgba(4,30,66,0.1)] md:block">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th className="py-3.5 pr-4 pl-5">Platform</th>
              <th className="px-3.5 py-3.5">Starting Plan</th>
              <th className="px-3.5 py-3.5">Job Posts</th>
              <th className="px-3.5 py-3.5">Validity</th>
              <th className="px-3.5 py-3.5">Cost Per Job</th>
              <th className="py-3.5 pr-5 pl-3.5">
                AI Matching &amp; Unlocks
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {visibleRows.map((row) => (
              <tr
                key={row.id}
                className={`transition-colors ${
                  row.highlighted
                    ? "bg-[#FBF7F0]/75 hover:bg-[#FBF7F0]"
                    : "bg-white hover:bg-slate-50/80"
                }`}
              >
                <td className="py-3.5 pr-4 pl-5 font-semibold whitespace-nowrap text-[#041E42]">
                  <div className="inline-flex items-center gap-2">
                    <span>{row.platform}</span>
                    {row.badge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#C69749] uppercase">
                        <span>{row.badge}</span>
                      </span>
                    )}
                  </div>
                </td>

                <td
                  className={`px-3.5 py-3.5 whitespace-nowrap tabular-nums ${
                    row.highlighted
                      ? "font-semibold text-[#9A6F26]"
                      : "text-slate-700"
                  }`}
                >
                  {row.startingPlan}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                  {row.jobPosts}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap text-slate-700">
                  {row.validity}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap tabular-nums">
                  {row.highlighted ? (
                    <span className="inline-flex rounded-full border border-[#C69749] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#9A6F26]">
                      {row.costPerJob}
                    </span>
                  ) : (
                    <span className="text-slate-700">{row.costPerJob}</span>
                  )}
                </td>

                <td
                  className={`py-3.5 pr-5 pl-3.5 whitespace-nowrap ${
                    row.highlighted
                      ? "font-semibold text-[#041E42]"
                      : "text-slate-600"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {row.aiIncluded ? (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                        <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                      </span>
                    ) : (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                        <X className="h-2.5 w-2.5 stroke-[2.75]" />
                      </span>
                    )}
                    <span>{row.aiMatching}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:hidden">
        {visibleRows.map((row) => (
          <article
            key={row.id}
            className={`rounded-2xl border p-4 shadow-2xs ${
              row.highlighted
                ? "border-[#C69749] bg-[#FBF7F0]/75"
                : "border-slate-200/90 bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#041E42]">
                {row.platform}
              </h3>
              {row.badge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#C69749] uppercase">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>{row.badge}</span>
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/70 bg-white p-3 text-xs">
              <div>
                <p className="text-[10px] font-medium text-slate-500 uppercase">
                  Starting Plan
                </p>
                <p
                  className={`mt-0.5 font-semibold tabular-nums ${
                    row.highlighted ? "text-[#9A6F26]" : "text-[#041E42]"
                  }`}
                >
                  {row.startingPlan}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-medium text-slate-500 uppercase">
                  Cost Per Job
                </p>
                <p
                  className={`mt-0.5 font-semibold tabular-nums ${
                    row.highlighted ? "text-emerald-700" : "text-[#041E42]"
                  }`}
                >
                  {row.costPerJob}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-medium text-slate-500 uppercase">
                  Posts &amp; Validity
                </p>
                <p className="mt-0.5 text-slate-700">
                  {row.jobPosts} · {row.validity}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-medium text-slate-500 uppercase">
                  AI &amp; Unlocks
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-medium text-[#041E42]">
                  {row.aiIncluded ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  )}
                  <span>{row.aiMatching}</span>
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}