"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

export type BillingCycle = "MONTHLY" | "ANNUAL";

export interface PricingTier {
  id: "starter" | "growth" | "pro";
  name: string;
  eyebrow: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  monthlyPosts: number;
  annualMonthlyPosts: number;
  popular?: boolean;
  ctaVariant: "outline" | "gold" | "navy";
  features: Array<{
    text: string;
    boldPrefix?: string;
  }>;
}

const PRICING_TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 499,
    annualMonthlyPriceInr: 374,
    monthlyPosts: 5,
    annualMonthlyPosts: 5,
    ctaVariant: "outline",
    features: [
      { boldPrefix: "5 job postings", text: " per month" },
      { boldPrefix: "7-day validity", text: " per job" },
      { text: "Employer dashboard access" },
      { text: "Unlimited incoming applications" },
      { text: "Basic AI candidate matching" },
      { text: "Candidate shortlisting" },
      { text: "Application management" },
      { text: "Company profile" },
      { text: "Email notifications" },
      { text: "No long-term commitment" },
    ],
  },
  {
    id: "growth",
    name: "Growth",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 1299,
    annualMonthlyPriceInr: 974,
    monthlyPosts: 15,
    annualMonthlyPosts: 15,
    popular: true,
    ctaVariant: "gold",
    features: [
      { boldPrefix: "15 job postings", text: " per month" },
      { boldPrefix: "15-day validity", text: " per job" },
      { text: "Full 100-Point AI Match Score" },
      { text: "100 Direct WhatsApp & Call unlocks" },
      { text: "Priority search placement" },
      { text: "Instant candidate alerts" },
      { text: "Unlimited incoming applications" },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 2999,
    annualMonthlyPriceInr: 2249,
    monthlyPosts: 40,
    annualMonthlyPosts: 40,
    ctaVariant: "navy",
    features: [
      { boldPrefix: "40 job postings", text: " per month" },
      { boldPrefix: "30-day validity", text: " per job" },
      { text: "300 CV Database contact unlocks" },
      { text: "AI Auto-Invite top 50 candidates/job" },
      { text: "Verified Employer badge" },
      { text: "Up to 3 HR logins & CSV export" },
      { text: "Unlimited incoming applications" },
    ],
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function PricingPlansSection() {
  const router = useRouter();
  const { platformUser } = useAuthStore();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const lowestEffectiveCost = useMemo(() => {
    const rates = PRICING_TIERS.map((tier) => {
      const price =
        billingCycle === "ANNUAL"
          ? tier.annualMonthlyPriceInr
          : tier.monthlyPriceInr;
      const posts =
        billingCycle === "ANNUAL" ? tier.annualMonthlyPosts : tier.monthlyPosts;
      return posts > 0 ? price / posts : price;
    });
    return Math.min(...rates).toFixed(2);
  }, [billingCycle]);

  const handleSelectPlan = (tier: PricingTier) => {
    setSelectedPlanId(tier.id);
    const hasEmployer = Boolean(platformUser?.companies?.length);
    const query = `?plan=${tier.id}&billing=${billingCycle.toLowerCase()}`;

    if (platformUser && hasEmployer) {
      router.push(`/employer/jobs/new${query}`);
      return;
    }

    router.push(`/register/employer${query}`);
  };

  return (
    <section
      id="plans"
      aria-labelledby="pricing-hero-heading"
      className="mx-auto w-full max-w-6xl px-4 pt-6 pb-14 sm:px-6 sm:pt-10 sm:pb-16 lg:px-8"
    >
      {/* Hero Title & Subtitle */}
      <div className="mx-auto max-w-2xl text-center">
        <h1
          id="pricing-hero-heading"
          className="text-3xl font-semibold tracking-tight text-[#041E42] sm:text-5xl"
        >
          Simple Hiring Plans
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Start from{" "}
          <span className="font-semibold text-[#9A6F26] tabular-nums">
            ₹{lowestEffectiveCost}
          </span>{" "}
          per job. Unlimited incoming applications and AI candidate matching
          included.
        </p>

        {/* Monthly / Annual Toggle Switch */}
        <div className="mt-6 inline-flex items-center rounded-full border border-slate-200/90 bg-[#F6F7F9] p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            aria-pressed={billingCycle === "MONTHLY"}
            className={`cursor-pointer rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
              billingCycle === "MONTHLY"
                ? "bg-white text-[#041E42] shadow-xs ring-1 ring-slate-200/80"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            Monthly
          </button>

          <button
            type="button"
            onClick={() => setBillingCycle("ANNUAL")}
            aria-pressed={billingCycle === "ANNUAL"}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-5 sm:text-sm ${
              billingCycle === "ANNUAL"
                ? "bg-white text-[#041E42] shadow-xs ring-1 ring-slate-200/80"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <span>Annual</span>
            <span className="rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6F26]">
              Save 25%
            </span>
          </button>
        </div>
      </div>

      {/* 3-Column Pricing Cards Grid */}
      <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3 lg:gap-7">
        {PRICING_TIERS.map((tier) => {
          const isPopular = Boolean(tier.popular);
          const isSelected = selectedPlanId === tier.id;
          const displayPrice =
            billingCycle === "ANNUAL"
              ? tier.annualMonthlyPriceInr
              : tier.monthlyPriceInr;
          const postsCount =
            billingCycle === "ANNUAL"
              ? tier.annualMonthlyPosts
              : tier.monthlyPosts;
          const effectivePerJob = (displayPrice / postsCount).toFixed(2);

          return (
            <article
              key={tier.id}
              className={`relative flex h-full flex-col justify-between rounded-3xl bg-white p-6 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 sm:p-7 ${
                isPopular
                  ? "border-2 border-[#C69749] shadow-[0_14px_34px_-12px_rgba(4,30,66,0.14)]"
                  : "border border-slate-200/90 shadow-[0_6px_24px_-12px_rgba(4,30,66,0.08)] hover:border-[#C69749]"
              } ${isSelected ? "ring-2 ring-[#041E42]/20" : ""}`}
            >
              {/* Top Popular Pill on Growth Plan */}
              {isPopular && (
                <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full bg-[#041E42] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#C69749] uppercase shadow-xs">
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

                <h2 className="mt-1.5 text-2xl font-semibold text-[#041E42]">
                  {tier.name}
                </h2>

                {/* Price Readout */}
                <div className="mt-4 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-4xl font-semibold tracking-tight text-[#041E42] sm:text-[42px]">
                    {formatInr(displayPrice)}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    / month
                  </span>
                </div>

                {/* Effective Cost Per Job Chip */}
                <div className="mt-3">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                      isPopular
                        ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    ₹{effectivePerJob} effective cost per job
                  </span>
                </div>

                <hr className="my-5 border-slate-100" />

                {/* Feature Checklist */}
                <ul className="space-y-3 text-xs text-slate-700 sm:text-sm">
                  {tier.features.map((feat) => (
                    <li
                      key={`${tier.id}-${feat.boldPrefix ?? ""}-${feat.text}`}
                      className="flex items-start gap-2.5 leading-snug"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                        <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                      </span>
                      <span>
                        {feat.boldPrefix && (
                          <strong className="font-semibold text-[#041E42]">
                            {feat.boldPrefix}
                          </strong>
                        )}
                        {feat.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Plan CTA Button */}
              <div className="mt-7 pt-2">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(tier)}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] ${
                    tier.ctaVariant === "gold"
                      ? "bg-[#C69749] text-[#041E42] shadow-[0_3px_0_0_#9A6F26] hover:-translate-y-0.5 hover:bg-[#B28336] hover:text-white"
                      : tier.ctaVariant === "navy"
                        ? "bg-[#041E42] text-white shadow-[0_3px_0_0_#021126] hover:-translate-y-0.5 hover:bg-[#0A2E5C]"
                        : "border border-[#C69749] bg-white text-[#041E42] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                  }`}
                >
                  Select {tier.name}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}




