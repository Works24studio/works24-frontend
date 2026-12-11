"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Loader2,
  Receipt,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Tag,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { MasterFooter } from "@/components/shared/master-footer";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { platformBillingApi } from "@/lib/api/billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type {
  AvailableCouponPromptItem,
  BillingCycle,
  CheckoutQuoteResponse,
} from "@/types/billing";

declare global {
  interface Window {
    Cashfree?: (config: { mode: "sandbox" | "production" }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget?: "_self" | "_blank" | "_modal";
      }) => Promise<{ error?: { message?: string } }> | void;
    };
  }
}

const INDIAN_STATES: Array<{ code: string; name: string }> = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
];

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function toSafeRelativePath(path: string): string {
  if (path.startsWith("/") && !path.startsWith("//")) {
    return path;
  }
  return "/employer/checkout";
}

function loadCashfreeSdk(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Cashfree) {
      resolve(true);
      return;
    }
    const existing = document.getElementById(
      "cashfree-pg-sdk"
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = "cashfree-pg-sdk";
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const activeCompany = getActiveCompany();
  const companyId =
    activeCompanyId ??
    activeCompany?.company_id ??
    platformUser?.active_company_id ??
    platformUser?.companies?.[0]?.company_id ??
    null;

  const initialPlan = (searchParams.get("plan") || "GROWTH").toUpperCase();
  const rawCycle = (searchParams.get("cycle") || "MONTHLY").toUpperCase();
  const initialCycle: BillingCycle =
    rawCycle === "ANNUAL" || rawCycle === "TRIAL" ? rawCycle : "MONTHLY";

  const [planCode, setPlanCode] = useState<string>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialCycle);

  const [hasGst, setHasGst] = useState<boolean>(false);
  const [gstin, setGstin] = useState<string>("");
  const [legalBusinessName, setLegalBusinessName] = useState<string>(
    activeCompany?.company_name || ""
  );
  const [addressLine1, setAddressLine1] = useState<string>("");
  const [addressLine2, setAddressLine2] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [stateCode, setStateCode] = useState<string>("07");
  const [pincode, setPincode] = useState<string>("");

  const [couponInput, setCouponInput] = useState<string>("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  );
  const [couponBanner, setCouponBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    const qpPlan = searchParams.get("plan");
    const qpCycle = searchParams.get("cycle")?.toUpperCase();
    if (qpPlan) setPlanCode(qpPlan.toUpperCase());
    if (qpCycle === "MONTHLY" || qpCycle === "ANNUAL" || qpCycle === "TRIAL") {
      setBillingCycle(qpCycle);
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeCompany?.company_name && !legalBusinessName) {
      setLegalBusinessName(activeCompany.company_name);
    }
    const workspaceCity = (activeCompany as { city?: string } | null)?.city;
    if (workspaceCity && !city) {
      setCity(workspaceCity);
    }
  }, [activeCompany, legalBusinessName, city]);

  const plansQuery = useQuery({
    queryKey: ["platform-billing-plans", companyId],
    queryFn: () => platformBillingApi.getPlans(companyId),
    staleTime: 60_000,
  });

  const statusQuery = useQuery({
    queryKey: ["platform-billing-status", companyId],
    queryFn: () => platformBillingApi.getStatus(companyId),
    enabled: Boolean(companyId),
    retry: false,
  });

  const [hydratedGst, setHydratedGst] = useState(false);
  useEffect(() => {
    if (hydratedGst || !statusQuery.data?.gst_profile) return;
    const gp = statusQuery.data.gst_profile;
    if (gp.has_gst) {
      setHasGst(true);
      if (gp.gstin) setGstin(gp.gstin);
    }
    if (gp.legal_business_name) setLegalBusinessName(gp.legal_business_name);
    if (gp.address_line_1) setAddressLine1(gp.address_line_1);
    if (gp.address_line_2) setAddressLine2(gp.address_line_2);
    if (gp.city) setCity(gp.city);
    if (gp.state_code) setStateCode(gp.state_code);
    if (gp.pincode) setPincode(gp.pincode);
    setHydratedGst(true);
  }, [hydratedGst, statusQuery.data?.gst_profile]);

  const selectablePlans = useMemo(() => {
    const list = [...(plansQuery.data?.plans ?? [])];
    if (
      plansQuery.data?.trial_plan &&
      plansQuery.data.trial_plan.is_active &&
      plansQuery.data.eligible_for_trial
    ) {
      list.unshift(plansQuery.data.trial_plan);
    }
    return list;
  }, [plansQuery.data]);

  const isFreePlan = planCode.toUpperCase() === "FREE";
  const isTrialOrder =
    planCode.toUpperCase() === "TRIAL_1" || billingCycle === "TRIAL";

  const availableCouponsQuery = useQuery({
    queryKey: ["platform-checkout-coupons", companyId, planCode, billingCycle],
    queryFn: () =>
      platformBillingApi.getAvailableCoupons({
        plan_code: planCode,
        billing_cycle: isTrialOrder ? "TRIAL" : billingCycle,
        companyId,
      }),
    enabled: Boolean(companyId) && !isTrialOrder && !isFreePlan,
    retry: false,
  });

  const quoteQuery = useQuery({
    queryKey: [
      "platform-checkout-quote",
      companyId,
      planCode,
      isTrialOrder ? "TRIAL" : billingCycle,
      appliedCouponCode,
      stateCode,
      hasGst,
    ],
    queryFn: () =>
      platformBillingApi.calculateQuote(
        {
          plan_code: planCode,
          billing_cycle: isTrialOrder ? "TRIAL" : billingCycle,
          coupon_code: isTrialOrder || isFreePlan ? null : appliedCouponCode,
          buyer_state_code: stateCode,
          has_gst: hasGst,
        },
        companyId
      ),
    enabled: Boolean(companyId) && Boolean(planCode),
    retry: false,
  });

  const gstinLookupMutation = useMutation({
    mutationFn: () =>
      platformBillingApi.lookupGstin({
        gstin,
        company_name: legalBusinessName || activeCompany?.company_name,
        city: city || undefined,
      }),
    onSuccess: (res) => {
      setGstin(res.gstin);
      if (res.state_code) setStateCode(res.state_code);
      if (res.legal_business_name) setLegalBusinessName(res.legal_business_name);
      if (res.address_line_1 && !addressLine1.trim()) {
        setAddressLine1(res.address_line_1);
      }
      if (res.city && !city.trim()) setCity(res.city);
      if (res.pincode && !pincode.trim()) setPincode(res.pincode);
      setToast({
        type: "success",
        title: "GSTIN Parsed & State Matched",
        message: `State ${res.state} (${res.state_code}) applied for GST calculation.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "GSTIN Check Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const applyCouponMutation = useMutation({
    mutationFn: async (candidateCode: string) => {
      const normalized = candidateCode.trim().toUpperCase();
      if (!normalized) {
        throw new Error("Please enter a coupon code first.");
      }
      return platformBillingApi.validateCoupon(
        {
          plan_code: planCode,
          billing_cycle: isTrialOrder ? "TRIAL" : billingCycle,
          coupon_code: normalized,
          buyer_state_code: stateCode,
          has_gst: hasGst,
        },
        companyId
      );
    },
    onSuccess: (res) => {
      const code = res.coupon_code || couponInput.trim().toUpperCase();
      setAppliedCouponCode(code);
      setCouponInput(code);
      setCouponBanner({
        type: "success",
        text: `${code} applied — you save ${formatInr(res.discount_amount_inr)} on base amount.`,
      });
      quoteQuery.refetch();
    },
    onError: (err) => {
      setCouponBanner({
        type: "error",
        text: extractApiErrorMessage(err),
      });
    },
  });

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setCouponInput("");
    setCouponBanner(null);
  };

  const createOrderAndPayMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) {
        throw new Error("Please select or complete an employer workspace first.");
      }

      // Direct ₹0 Free plan activation — never send ₹0 orders to Cashfree PG
      if (isFreePlan) {
        const freeRes = await platformBillingApi.activateFreePlan(companyId);
        queryClient.invalidateQueries({ queryKey: ["platform-billing-status"] });
        queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
        queryClient.invalidateQueries({ queryKey: ["platform-billing-history"] });
        setToast({
          type: "success",
          title: "Free Plan Activated",
          message: freeRes.message,
        });
        router.push("/employer/billing");
        return null;
      }

      if (!addressLine1.trim() || !city.trim() || !pincode.trim()) {
        throw new Error(
          "Please fill in your billing address line 1, city, and pincode."
        );
      }
      if (hasGst && gstin.trim().length !== 15) {
        throw new Error(
          "Please enter a valid 15-character GSTIN for B2B billing."
        );
      }

      const selectedStateObj = INDIAN_STATES.find((s) => s.code === stateCode);

      const orderRes = await platformBillingApi.createOrder(
        {
          plan_code: planCode,
          billing_cycle: isTrialOrder ? "TRIAL" : billingCycle,
          coupon_code: isTrialOrder ? null : appliedCouponCode,
          gst_details: {
            has_gst: hasGst,
            gstin: hasGst ? gstin.trim().toUpperCase() : null,
            legal_business_name: (
              legalBusinessName ||
              activeCompany?.company_name ||
              "Works24 Customer"
            ).trim(),
            address_line_1: addressLine1.trim(),
            address_line_2: addressLine2.trim() || null,
            city: city.trim(),
            state: selectedStateObj?.name || "Delhi",
            state_code: stateCode,
            pincode: pincode.trim(),
          },
        },
        companyId
      );

      await loadCashfreeSdk();
      const cfMode =
        orderRes.cashfree_env.toUpperCase() === "SANDBOX"
          ? "sandbox"
          : "production";

      if (window.Cashfree && orderRes.payment_session_id) {
        const cashfree = window.Cashfree({ mode: cfMode });
        const result = await cashfree.checkout({
          paymentSessionId: orderRes.payment_session_id,
          redirectTarget: "_self",
        });
        if (
          result &&
          typeof result === "object" &&
          "error" in result &&
          result.error?.message
        ) {
          throw new Error(result.error.message);
        }
      } else {
        router.push(
          `/employer/billing/callback?order_id=${encodeURIComponent(orderRes.cashfree_order_id)}`
        );
      }

      return orderRes;
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: isFreePlan
          ? "Free Plan Activation Failed"
          : "Checkout Could Not Start",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const handlePromptApply = useCallback(
    (item: AvailableCouponPromptItem) => {
      if (!item.meets_min_order || applyCouponMutation.isPending) return;
      setCouponInput(item.code);
      applyCouponMutation.mutate(item.code);
    },
    [applyCouponMutation]
  );

  if (!platformUser) {
    const returnPath = toSafeRelativePath(
      `/employer/checkout?plan=${encodeURIComponent(planCode)}&cycle=${encodeURIComponent(billingCycle)}`
    );
    return (
      <div className="bg-w24-grid flex min-h-dvh flex-col text-[#041E42]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-16">
          <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#041E42]">
              Sign In to Continue Checkout
            </h1>
            <p className="mt-2 text-xs text-slate-600 sm:text-sm">
              Log in with your employer or agency account to configure GST
              details, apply promo coupons, and pay via Cashfree.
            </p>
            <Link
              href={`/login?redirect=${encodeURIComponent(returnPath)}`}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
            >
              Sign In to Employer Account
            </Link>
          </div>
        </main>
        <MasterFooter />
      </div>
    );
  }

  const quote: CheckoutQuoteResponse | undefined = quoteQuery.data;
  const availableCoupons = availableCouponsQuery.data?.items ?? [];
  const isBusy =
    quoteQuery.isLoading ||
    applyCouponMutation.isPending ||
    createOrderAndPayMutation.isPending;

  return (
    <div className="bg-w24-grid flex min-h-dvh flex-col text-[#041E42]">
      <Navbar />
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#041E42] hover:text-[#9A6F26]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Plans</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1 text-xs font-semibold text-[#9A6F26]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {isFreePlan
                ? "Direct Free Plan Activation · No Payment Required"
                : "Cashfree Production Checkout · 18% GST Ready"}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <h1 className="text-lg font-bold text-[#041E42] sm:text-xl">
                1. Confirm Plan &amp; Billing Cycle
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Workspace:{" "}
                <strong>
                  {activeCompany?.company_name || "Selected Employer Account"}
                </strong>
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#041E42]">
                    Select Plan
                  </label>
                  <select
                    value={planCode}
                    onChange={(e) => {
                      const nextCode = e.target.value;
                      setPlanCode(nextCode);
                      if (nextCode === "TRIAL_1") {
                        setBillingCycle("TRIAL");
                        handleRemoveCoupon();
                      } else if (nextCode === "FREE") {
                        setBillingCycle("MONTHLY");
                        handleRemoveCoupon();
                      } else if (billingCycle === "TRIAL") {
                        setBillingCycle("MONTHLY");
                      }
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-[#041E42]"
                  >
                    {selectablePlans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#041E42]">
                    Billing Cycle
                  </label>
                  <select
                    disabled={isTrialOrder || isFreePlan}
                    value={isTrialOrder ? "TRIAL" : billingCycle}
                    onChange={(e) =>
                      setBillingCycle(e.target.value as "MONTHLY" | "ANNUAL")
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-[#041E42] disabled:bg-slate-100"
                  >
                    {isTrialOrder && <option value="TRIAL">7-Day Trial</option>}
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
              </div>
            </section>

            {isFreePlan ? (
              <section className="rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0]/75 p-5 shadow-2xs sm:p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <h2 className="text-base font-bold text-[#041E42]">
                      No Payment or GST Details Needed for Free Tier
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Activating the Free plan immediately credits your workspace
                      with <strong>1 Job Posting Credit</strong> (3-day job
                      validity) with zero payment gateway charge. You can upgrade
                      to a paid plan or ₹1 trial at any time.
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[#C69749]" />
                    <h2 className="text-lg font-bold text-[#041E42]">
                      2. GST &amp; Billing Address
                    </h2>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-1.5 text-xs font-semibold text-[#9A6F26]">
                    <input
                      type="checkbox"
                      checked={hasGst}
                      onChange={(e) => setHasGst(e.target.checked)}
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Claim B2B Input Tax Credit (GSTIN)</span>
                  </label>
                </div>

                {hasGst && (
                  <div className="mt-4 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0]/70 p-4">
                    <label className="text-xs font-semibold text-[#041E42]">
                      15-Character GSTIN *
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        maxLength={15}
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        placeholder="e.g. 07AABCU9603R1ZM"
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs uppercase tracking-wider text-[#041E42]"
                      />
                      <button
                        type="button"
                        disabled={
                          gstin.trim().length !== 15 ||
                          gstinLookupMutation.isPending
                        }
                        onClick={() => gstinLookupMutation.mutate()}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
                      >
                        {gstinLookupMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <SearchCheck className="h-3.5 w-3.5 text-[#C69749]" />
                        )}
                        <span>Verify / Fill State</span>
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-600">
                      B2B GSTINs undergo compliance review; if a GSTIN is
                      rejected, associated paid B2B orders can be auto-refunded
                      via Cashfree.
                    </p>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-[#041E42]">
                      {hasGst
                        ? "Legal Business Name (as on GST)"
                        : "Billing / Recipient Name"}{" "}
                      *
                    </label>
                    <input
                      type="text"
                      value={legalBusinessName}
                      onChange={(e) => setLegalBusinessName(e.target.value)}
                      placeholder="Company or Recipient Legal Name"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[#041E42]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-semibold text-[#041E42]">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="Building, Street / Locality"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[#041E42]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-semibold text-[#041E42]">
                      Address Line 2 (Optional)
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Landmark / Floor / Suite"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[#041E42]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-[#041E42]">
                      City *
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. New Delhi"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[#041E42]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-[#041E42]">
                      State / Place of Supply *
                    </label>
                    <select
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#041E42]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-[#041E42]">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="110001"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums text-[#041E42]"
                    />
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="space-y-5 lg:col-span-5">
            {!isTrialOrder && !isFreePlan && (
              <section className="rounded-2xl border border-[#E8D5B5] bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-[#C69749]" />
                    <h2 className="text-sm font-bold text-[#041E42] sm:text-base">
                      Promo Coupons (1x Per User &amp; Company)
                    </h2>
                  </div>
                  {appliedCouponCode && (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="cursor-pointer text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {availableCoupons.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9A6F26]">
                      Available Offers Prompted for Your Order
                    </p>
                    <div className="space-y-2">
                      {availableCoupons.map((cp) => {
                        const isApplied = appliedCouponCode === cp.code;
                        return (
                          <div
                            key={cp.code}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                              isApplied
                                ? "border-[#041E42] bg-[#FBF7F0]"
                                : "border-slate-200 bg-[#F6F7F9]"
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#041E42] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C69749]">
                                  {cp.code}
                                </span>
                                {cp.meets_min_order &&
                                  cp.estimated_savings_inr > 0 && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                      <Sparkles className="h-2.5 w-2.5" />
                                      Save {formatInr(cp.estimated_savings_inr)}
                                    </span>
                                  )}
                              </div>
                              <p className="mt-1 text-[11px] text-slate-600">
                                {cp.description}
                              </p>
                              {!cp.meets_min_order && (
                                <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                                  Min order {formatInr(cp.min_order_inr)} required
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={
                                !cp.meets_min_order ||
                                isApplied ||
                                applyCouponMutation.isPending
                              }
                              onClick={() => handlePromptApply(cp)}
                              className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                isApplied
                                  ? "bg-emerald-600 text-white"
                                  : "bg-[#041E42] text-white hover:bg-[#0A2E5C]"
                              }`}
                            >
                              {isApplied ? "Applied" : "Apply"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Have a coupon code? Enter here"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs uppercase text-[#041E42]"
                  />
                  <button
                    type="button"
                    disabled={!couponInput.trim() || applyCouponMutation.isPending}
                    onClick={() => applyCouponMutation.mutate(couponInput)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#041E42] bg-white px-4 py-2 text-xs font-semibold text-[#041E42] hover:bg-[#FBF7F0] disabled:opacity-50"
                  >
                    {applyCouponMutation.isPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Apply</span>
                  </button>
                </div>

                {couponBanner && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                      couponBanner.type === "success"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {couponBanner.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{couponBanner.text}</span>
                  </div>
                )}
              </section>
            )}

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_8px_28px_-14px_rgba(4,30,66,0.14)] sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-[#041E42]" />
                  <h2 className="text-base font-bold text-[#041E42]">
                    Order Summary
                  </h2>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isFreePlan
                      ? "bg-emerald-50 text-emerald-700"
                      : hasGst
                        ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {isFreePlan
                    ? "FREE STARTER TIER"
                    : hasGst
                      ? "B2B TAX INVOICE"
                      : "B2C TAX INVOICE"}
                </span>
              </div>

              {quoteQuery.isLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-[#041E42]" />
                </div>
              ) : quote ? (
                <div className="mt-4 space-y-2.5 text-xs tabular-nums">
                  <div className="flex justify-between text-slate-700">
                    <span>
                      {quote.plan_name} ({quote.billing_cycle})
                    </span>
                    <span className="font-semibold text-[#041E42]">
                      {formatInr(quote.base_amount_inr)}
                    </span>
                  </div>

                  {quote.discount_amount_inr > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Coupon Discount ({quote.coupon_code})</span>
                      <span className="font-semibold">
                        -{formatInr(quote.discount_amount_inr)}
                      </span>
                    </div>
                  )}

                  {!isFreePlan && (
                    <>
                      <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-700">
                        <span>Taxable Value</span>
                        <span className="font-semibold text-[#041E42]">
                          {formatInr(quote.taxable_amount_inr)}
                        </span>
                      </div>

                      {quote.is_intra_state ? (
                        <>
                          <div className="flex justify-between text-slate-600">
                            <span>CGST (9% — Intra-State)</span>
                            <span>{formatInr(quote.cgst_amount_inr)}</span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>SGST (9% — Intra-State)</span>
                            <span>{formatInr(quote.sgst_amount_inr)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between text-slate-600">
                          <span>IGST (18% — Inter-State Supply)</span>
                          <span>{formatInr(quote.igst_amount_inr)}</span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 text-sm font-bold text-[#041E42]">
                    <span>Grand Total Payable</span>
                    <span className="text-xl text-[#041E42]">
                      {formatInr(quote.total_amount_inr)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">
                  Select a plan to view live GST breakdown.
                </p>
              )}

              <button
                type="button"
                disabled={!companyId || isBusy}
                onClick={() => createOrderAndPayMutation.mutate()}
                className="mt-5 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_0_0_#021126] transition-all hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createOrderAndPayMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                ) : (
                  <CreditCard className="h-4 w-4 text-[#C69749]" />
                )}
                <span>
                  {createOrderAndPayMutation.isPending
                    ? isFreePlan
                      ? "Activating Free Plan..."
                      : "Connecting to Cashfree..."
                    : isFreePlan
                      ? "Activate Free Plan (₹0)"
                      : quote
                        ? `Pay ${formatInr(quote.total_amount_inr)} via Cashfree`
                        : "Proceed to Cashfree Payment"}
                </span>
              </button>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <FileCheck2 className="h-3.5 w-3.5 text-[#9A6F26]" />
                <span>
                  {isFreePlan
                    ? "Instant activation with 1 Job Posting Credit"
                    : "PDF Tax Invoice auto-generated & emailed upon payment"}
                </span>
              </div>
            </section>
          </div>
        </div>
      </main>

      <MasterFooter />
    </div>
  );
}

export default function EmployerCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F7F9]">
          <Loader2 className="h-7 w-7 animate-spin text-[#041E42]" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}