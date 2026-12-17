"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Sparkles, X } from "lucide-react";
import { platformBillingApi } from "@/lib/api/billing";
import { useAuthStore } from "@/store/auth-store";
import type { BillingCycle, BillingPlanItem } from "@/types/billing";

export type PricingCycleToggle = "MONTHLY" | "ANNUAL";

export type PlanTierId = "free" | "starter" | "growth" | "pro";

export interface PlanFeatureItem {
  label: string;
  included: boolean;
}

export interface PricingTier {
  id: PlanTierId;
  backendCode: string;
  name: string;
  eyebrow: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  monthlySubtitle: string;
  annualSubtitle: string;
  monthlyPosts: number;
  annualPosts: number;
  ctaLabel: string;
  popular?: boolean;
  ctaVariant: "outline" | "gold" | "navy";
  features: PlanFeatureItem[];
}

const ALL_PLAN_FEATURES: Record<PlanTierId, PlanFeatureItem[]> = {
  free: [
    { label: "3 job postings per month", included: true },
    { label: "3-day validity per job", included: true },
    { label: "Up to 25 incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: false },
    { label: "Candidate shortlisting", included: false },
    { label: "Application management", included: false },
    { label: "Full 100-Point AI Match Score", included: false },
    { label: "100 Direct WhatsApp & Call unlocks", included: false },
    { label: "Priority search placement", included: false },
    { label: "Instant candidate alerts", included: false },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  starter: [
    { label: "5 job postings per month", included: true },
    { label: "7-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: false },
    { label: "100 Direct WhatsApp & Call unlocks", included: false },
    { label: "Priority search placement", included: false },
    { label: "Instant candidate alerts", included: false },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  growth: [
    { label: "15 job postings per month", included: true },
    { label: "15-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: true },
    { label: "100 Direct WhatsApp & Call unlocks", included: true },
    { label: "Priority search placement", included: true },
    { label: "Instant candidate alerts", included: true },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  pro: [
    { label: "40 job postings per month", included: true },
    { label: "30-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: true },
    { label: "100 Direct WhatsApp & Call unlocks", included: true },
    { label: "Priority search placement", included: true },
    { label: "Instant candidate alerts", included: true },
    { label: "300 CV Database contact unlocks", included: true },
    { label: "AI Auto-Invite top 50 candidates/job", included: true },
    { label: "Verified Employer badge", included: true },
    { label: "Up to 3 HR logins & CSV export", included: true },
  ],
};

const DEFAULT_PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    backendCode: "FREE",
    name: "Free",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 0,
    annualMonthlyPriceInr: 0,
    monthlySubtitle: "Free forever • 3 jobs",
    annualSubtitle: "Free forever • 3 jobs",
    monthlyPosts: 3,
    annualPosts: 3,
    ctaLabel: "Start Free",
    ctaVariant: "outline",
    features: ALL_PLAN_FEATURES.free,
  },
  {
    id: "starter",
    backendCode: "STARTER",
    name: "Starter",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 499,
    annualMonthlyPriceInr: 374,
    monthlySubtitle: "₹99.80 effective cost per job",
    annualSubtitle: "₹74.80 effective cost per job",
    monthlyPosts: 5,
    annualPosts: 5,
    ctaLabel: "Select Starter",
    ctaVariant: "outline",
    features: ALL_PLAN_FEATURES.starter,
  },
  {
    id: "growth",
    backendCode: "GROWTH",
    name: "Growth",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 1299,
    annualMonthlyPriceInr: 974,
    monthlySubtitle: "₹86.60 effective cost per job",
    annualSubtitle: "₹64.93 effective cost per job",
    monthlyPosts: 15,
    annualPosts: 15,
    ctaLabel: "Select Growth",
    popular: true,
    ctaVariant: "gold",
    features: ALL_PLAN_FEATURES.growth,
  },
  {
    id: "pro",
    backendCode: "PRO",
    name: "Pro",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 2999,
    annualMonthlyPriceInr: 2249,
    monthlySubtitle: "₹74.98 effective cost per job",
    annualSubtitle: "₹56.23 effective cost per job",
    monthlyPosts: 40,
    annualPosts: 40,
    ctaLabel: "Select Pro",
    ctaVariant: "navy",
    features: ALL_PLAN_FEATURES.pro,
  },
];

function resolveTierVisualMeta(plan: BillingPlanItem): {
  id: PlanTierId;
  ctaVariant: PricingTier["ctaVariant"];
  popular: boolean;
} {
  const code = plan.code.toUpperCase();
  if (
    code.includes("PRO") ||
    code.includes("SCALE") ||
    code.includes("ENTERPRISE")
  ) {
    return {
      id: "pro",
      ctaVariant: "navy",
      popular: plan.is_popular,
    };
  }
  if (code.includes("GROWTH")) {
    return {
      id: "growth",
      ctaVariant: "gold",
      popular: plan.is_popular || true,
    };
  }
  if (Number(plan.price_monthly_inr) <= 0 || code === "FREE") {
    return {
      id: "free",
      ctaVariant: "outline",
      popular: plan.is_popular,
    };
  }
  return {
    id: "starter",
    ctaVariant: "outline",
    popular: plan.is_popular,
  };
}

function mapLivePlanToTier(plan: BillingPlanItem): PricingTier | null {
  const code = plan.code.toUpperCase();
  if (code === "TRIAL_1" || plan.trial_days > 0) return null;

  const meta = resolveTierVisualMeta(plan);
  const monthlyPrice = Number(plan.price_monthly_inr) || 0;
  const annualTotal = Number(plan.price_annual_inr) || 0;
  const annualMonthly =
    monthlyPrice <= 0
      ? 0
      : annualTotal > 0
        ? Math.round((annualTotal / 12) * 100) / 100
        : monthlyPrice;

  const posts = Math.max(1, Number(plan.job_post_credits) || 1);
  const monthlyCostPerJob = (monthlyPrice / posts).toFixed(2);
  const annualCostPerJob = (annualMonthly / posts).toFixed(2);
  const freeLabel = `Free forever • ${posts} ${posts === 1 ? "job" : "jobs"}`;

  const features: PlanFeatureItem[] =
    Array.isArray(plan.features_json) && plan.features_json.length > 0
      ? plan.features_json.map((label) => ({ label, included: true }))
      : ALL_PLAN_FEATURES[meta.id];

  return {
    id: meta.id,
    backendCode: code,
    name: plan.name,
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: monthlyPrice,
    annualMonthlyPriceInr: annualMonthly,
    monthlySubtitle:
      monthlyPrice <= 0
        ? plan.tagline || freeLabel
        : `₹${monthlyCostPerJob} effective cost per job`,
    annualSubtitle:
      annualMonthly <= 0
        ? plan.tagline || freeLabel
        : `₹${annualCostPerJob} effective cost per job`,
    monthlyPosts: posts,
    annualPosts: posts,
    ctaLabel: monthlyPrice <= 0 ? "Start Free" : `Select ${plan.name}`,
    popular: meta.popular,
    ctaVariant: meta.ctaVariant,
    features,
  };
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  })}`;
}

export function PricingPlansSection() {
  const router = useRouter();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const [billingCycle, setBillingCycle] =
    useState<PricingCycleToggle>("MONTHLY");
  const [selectedPlanCode, setSelectedPlanCode] = useState<string | null>(null);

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

  const pricingTiers = useMemo(() => {
    const livePlans = plansQuery.data?.plans ?? [];
    if (livePlans.length === 0) return DEFAULT_PRICING_TIERS;
    const mapped = livePlans
      .map(mapLivePlanToTier)
      .filter((item): item is PricingTier => item !== null);
    return mapped.length > 0 ? mapped : DEFAULT_PRICING_TIERS;
  }, [plansQuery.data?.plans]);

  const trialPlan = plansQuery.data?.trial_plan ?? null;
  const eligibleForTrial = plansQuery.data?.eligible_for_trial ?? false;

  const freePlanPosts = useMemo(() => {
    const freeTier = pricingTiers.find(
      (t) => t.backendCode === "FREE" || t.monthlyPriceInr <= 0
    );
    if (!freeTier) return null;
    return billingCycle === "ANNUAL"
      ? freeTier.annualPosts
      : freeTier.monthlyPosts;
  }, [billingCycle, pricingTiers]);

  const lowestPaidCost = useMemo(() => {
    const paidRates = pricingTiers
      .filter((t) => t.monthlyPriceInr > 0)
      .map((tier) => {
        const price =
          billingCycle === "ANNUAL"
            ? tier.annualMonthlyPriceInr
            : tier.monthlyPriceInr;
        const posts =
          billingCycle === "ANNUAL" ? tier.annualPosts : tier.monthlyPosts;
        return posts > 0 ? price / posts : price;
      });
    if (paidRates.length === 0) return "74.98";
    return Math.min(...paidRates).toFixed(2);
  }, [billingCycle, pricingTiers]);

  const handleSelectPlan = (planCode: string, cycle: BillingCycle) => {
    const cleanCode = planCode.trim().toUpperCase();
    setSelectedPlanCode(cleanCode);
    const hasEmployer = Boolean(platformUser?.companies?.length);
    const checkoutUrl = `/employer/checkout?plan=${encodeURIComponent(
      cleanCode
    )}&cycle=${encodeURIComponent(cycle)}`;
    const registerTrialUrl = `/register/employer?plan=${encodeURIComponent(
      cleanCode
    )}&cycle=${encodeURIComponent(cycle)}&redirect=${encodeURIComponent(
      checkoutUrl
    )}`;

    if (cycle === "TRIAL" || cleanCode === "TRIAL_1") {
      if (!platformUser || !hasEmployer) {
        router.push(registerTrialUrl);
        return;
      }
      router.push(checkoutUrl);
      return;
    }

    if (!platformUser) {
      router.push(`/login?redirect=${encodeURIComponent(checkoutUrl)}`);
      return;
    }

    if (!hasEmployer) {
      router.push(
        `/register/employer?redirect=${encodeURIComponent(checkoutUrl)}`
      );
      return;
    }

    router.push(checkoutUrl);
  };

  return (
    <section
      id="plans"
      aria-labelledby="pricing-hero-heading"
      className="mx-auto w-full max-w-[1380px] px-4 pt-6 pb-14 sm:px-6 sm:pt-10 sm:pb-16 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749]/70 bg-[#FBF7F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
          <span>Works24 Employer Plans</span>
        </span>

        <h1
          id="pricing-hero-heading"
          className="mt-3 text-3xl font-semibold tracking-tight text-[#041E42] sm:text-5xl"
        >
          Simple Hiring Plans
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          {freePlanPosts ? (
            <>
              Start free with{" "}
              <span className="font-semibold text-[#041E42] tabular-nums">
                {freePlanPosts} job {freePlanPosts === 1 ? "post" : "posts"}
              </span>{" "}
              or scale with paid plans from{" "}
            </>
          ) : (
            <>Scale with paid plans from </>
          )}
          <span className="font-semibold text-[#9A6F26] tabular-nums">
            ₹{lowestPaidCost}
          </span>{" "}
          effective cost per job.
        </p>

        <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            aria-pressed={billingCycle === "MONTHLY"}
            className={`cursor-pointer rounded-lg px-5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
              billingCycle === "MONTHLY"
                ? "bg-[#041E42] text-white shadow-2xs"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            Monthly
          </button>

          <button
            type="button"
            onClick={() => setBillingCycle("ANNUAL")}
            aria-pressed={billingCycle === "ANNUAL"}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 sm:px-5 sm:text-sm ${
              billingCycle === "ANNUAL"
                ? "bg-[#041E42] text-white shadow-2xs"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <span>Annual</span>
            <span className="rounded-md border border-[#C69749]/70 bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6F26]">
              Save 25%
            </span>
          </button>
        </div>
      </div>

      {trialPlan && trialPlan.is_active && eligibleForTrial && (
        <div className="mt-8 flex flex-col justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] px-5 py-3.5 shadow-2xs sm:flex-row sm:items-center">
          <p className="text-xs text-[#041E42] sm:text-sm">
            <strong className="font-semibold">{trialPlan.name}</strong> —{" "}
            <span className="font-bold tabular-nums">
              {formatInr(Number(trialPlan.price_monthly_inr) || 1)}
            </span>{" "}
            for {trialPlan.trial_days || 7} days ({trialPlan.job_post_credits}{" "}
            job credits, {trialPlan.resume_unlock_credits} resume unlocks)
          </p>
          <button
            type="button"
            onClick={() => handleSelectPlan(trialPlan.code, "TRIAL")}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
          >
            <span>
              Try for {formatInr(Number(trialPlan.price_monthly_inr) || 1)}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
          </button>
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {pricingTiers.map((tier) => {
          const isPopular = Boolean(tier.popular);
          const isSelected = selectedPlanCode === tier.backendCode;
          const displayPrice =
            billingCycle === "ANNUAL"
              ? tier.annualMonthlyPriceInr
              : tier.monthlyPriceInr;
          const subtitleText =
            billingCycle === "ANNUAL"
              ? tier.annualSubtitle
              : tier.monthlySubtitle;

          return (
            <article
              key={tier.backendCode}
              className={`relative flex h-full flex-col justify-between rounded-2xl bg-white p-5 transition-all duration-200 sm:p-6 ${
                isPopular
                  ? "border-2 border-[#C69749] shadow-[0_12px_28px_-10px_rgba(4,30,66,0.18)]"
                  : "border border-slate-200/90 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] hover:border-[#C69749]"
              } ${isSelected ? "ring-2 ring-[#041E42]/20" : ""}`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 right-5 inline-flex items-center gap-1 rounded-full bg-[#041E42] px-3 py-1 text-[10px] font-bold tracking-wider text-[#C69749] uppercase shadow-xs">
                  <Sparkles className="h-3 w-3" />
                  <span>Popular</span>
                </div>
              )}

              <div>
                <p
                  className={`text-[11px] font-semibold tracking-wider uppercase ${
                    isPopular ? "text-[#9A6F26]" : "text-slate-500"
                  }`}
                >
                  {tier.eyebrow}
                </p>

                <h2 className="mt-1 text-2xl font-bold text-[#041E42]">
                  {tier.name}
                </h2>

                <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-4xl font-bold tracking-tight text-[#041E42]">
                    {formatInr(displayPrice)}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    / month
                  </span>
                </div>

                <div className="mt-2.5">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                      isPopular
                        ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "border border-slate-200 bg-[#F6F7F9] text-[#041E42]"
                    }`}
                  >
                    {subtitleText}
                  </span>
                </div>

                <hr className="my-4 border-slate-100" />

                <ul className="space-y-2.5 text-xs sm:text-[13px]">
                  {tier.features.map((feat) => (
                    <li
                      key={`${tier.backendCode}-${feat.label}`}
                      className="flex items-start gap-2.5 leading-snug"
                    >
                      {feat.included ? (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                        </span>
                      ) : (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                          <X className="h-2.5 w-2.5 stroke-[2.75]" />
                        </span>
                      )}
                      <span
                        className={
                          feat.included
                            ? "font-medium text-slate-700"
                            : "text-slate-400"
                        }
                      >
                        {feat.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSelectPlan(tier.backendCode, billingCycle)
                  }
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.99] ${
                    tier.ctaVariant === "gold"
                      ? "bg-[#C69749] text-[#041E42] shadow-[0_3px_0_0_#9A6F26] hover:bg-[#B28336] hover:text-white"
                      : tier.ctaVariant === "navy"
                        ? "bg-[#041E42] text-white shadow-[0_3px_0_0_#021126] hover:bg-[#0A2E5C]"
                        : "border border-[#041E42] bg-white text-[#041E42] hover:border-[#C69749] hover:bg-[#FBF7F0]"
                  }`}
                >
                  {tier.ctaLabel}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}