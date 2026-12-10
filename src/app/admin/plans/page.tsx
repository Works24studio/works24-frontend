"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Coins,
  Edit3,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminBillingApi } from "@/lib/api/admin-billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { AdminBillingPlan, AdminPlanCreatePayload } from "@/types/admin-billing";

interface PlanFormState {
  code: string;
  name: string;
  tagline: string;
  price_monthly_inr: string;
  price_annual_inr: string;
  trial_days: string;
  job_post_credits: string;
  resume_unlock_credits: string;
  validity_days: string;
  features_text: string;
  is_popular: boolean;
  is_active: boolean;
  sort_order: string;
}

const EMPTY_FORM: PlanFormState = {
  code: "",
  name: "",
  tagline: "",
  price_monthly_inr: "1499",
  price_annual_inr: "14990",
  trial_days: "0",
  job_post_credits: "5",
  resume_unlock_credits: "50",
  validity_days: "30",
  features_text: "",
  is_popular: false,
  is_active: true,
  sort_order: "5",
};

function formatInr(val: number): string {
  return `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export default function AdminPlansPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminBillingPlan | null>(null);
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);

  const plansQuery = useQuery({
    queryKey: ["admin-billing-plans"],
    queryFn: () => adminBillingApi.listPlans(),
  });

  const summaryQuery = useQuery({
    queryKey: ["admin-billing-summary"],
    queryFn: () => adminBillingApi.getSummary(),
  });

  const savePlanMutation = useMutation({
    mutationFn: async () => {
      const features = form.features_text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const basePayload = {
        name: form.name.trim(),
        tagline: form.tagline.trim() || null,
        price_monthly_inr: Number(form.price_monthly_inr) || 0,
        price_annual_inr: Number(form.price_annual_inr) || 0,
        trial_days: Number(form.trial_days) || 0,
        job_post_credits: Number(form.job_post_credits) || 0,
        resume_unlock_credits: Number(form.resume_unlock_credits) || 0,
        validity_days: Number(form.validity_days) || 30,
        features_json: features,
        is_popular: form.is_popular,
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 1,
      };

      if (editingPlan) {
        return adminBillingApi.updatePlan(editingPlan.id, basePayload);
      }
      const createPayload: AdminPlanCreatePayload = {
        code: form.code.trim().toUpperCase(),
        ...basePayload,
      };
      return adminBillingApi.createPlan(createPayload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-billing-plans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-billing-summary"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
      setModalOpen(false);
      setEditingPlan(null);
      setToast({
        type: "success",
        title: editingPlan ? "Plan Updated" : "Plan Created",
        message: `${res.name} (${res.code}) saved successfully.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Save Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (plan: AdminBillingPlan) =>
      adminBillingApi.updatePlan(plan.id, { is_active: !plan.is_active }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-billing-plans"] });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-plans"] });
      setToast({
        type: "success",
        title: res.is_active ? "Plan Activated" : "Plan Deactivated",
        message: `${res.name} is now ${res.is_active ? "visible at checkout" : "hidden from new checkouts"}.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Toggle Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const openCreateModal = () => {
    setEditingPlan(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (plan: AdminBillingPlan) => {
    setEditingPlan(plan);
    setForm({
      code: plan.code,
      name: plan.name,
      tagline: plan.tagline ?? "",
      price_monthly_inr: String(plan.price_monthly_inr),
      price_annual_inr: String(plan.price_annual_inr),
      trial_days: String(plan.trial_days),
      job_post_credits: String(plan.job_post_credits),
      resume_unlock_credits: String(plan.resume_unlock_credits),
      validity_days: String(plan.validity_days),
      features_text: (plan.features_json || []).join("\n"),
      is_popular: plan.is_popular,
      is_active: plan.is_active,
      sort_order: String(plan.sort_order),
    });
    setModalOpen(true);
  };

  const plans = plansQuery.data?.items ?? [];
  const summary = summaryQuery.data;

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <Layers className="h-3.5 w-3.5" />
              <span>Business &amp; Revenue</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Plans &amp; Pricing Matrix
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Manage the 7-day ₹1 trial and Works24 paid subscription tiers, credit allocations, and GST-exclusive base rates.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>Create New Plan</span>
          </button>
        </section>

        {/* KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Configured Plans</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">
              {plans.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {plans.filter((p) => p.is_active).length} active at checkout
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Active Paid Subscribers</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">
              {summary?.active_paid_subscriptions ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-700">
              30-day revenue: {formatInr(summary?.monthly_revenue_inr ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#C69749]/40 bg-[#FBF7F0] p-4 shadow-2xs">
            <p className="text-xs font-medium text-[#9A6F26]">Active ₹1 Trials</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">
              {summary?.active_trials_count ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {summary?.expired_trials_count ?? 0} expired awaiting upgrade
            </p>
          </div>
        </div>

        {/* Plans Grid */}
        {plansQuery.isLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200/90 bg-white py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => {
              const isTrial = plan.code === "TRIAL_1" || plan.trial_days > 0;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] ${
                    isTrial
                      ? "border-[#C69749] bg-[#FBF7F0]"
                      : plan.is_popular
                        ? "border-[#041E42] bg-white ring-1 ring-[#041E42]/10"
                        : "border-slate-200/90 bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#041E42] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C69749]">
                            {plan.code}
                          </span>
                          {plan.is_popular && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#C69749]/20 px-2 py-0.5 text-[10px] font-semibold text-[#9A6F26]">
                              <Sparkles className="h-3 w-3" />
                              Popular
                            </span>
                          )}
                          {!plan.is_active && (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 text-lg font-bold text-[#041E42]">
                          {plan.name}
                        </h2>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        <Users className="h-3 w-3 text-[#C69749]" />
                        {plan.active_subscribers}
                      </span>
                    </div>

                    {plan.tagline && (
                      <p className="mt-1 text-xs text-slate-600">{plan.tagline}</p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-white/80 p-3">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          {isTrial ? "Trial Fee (+18% GST)" : "Monthly (+18% GST)"}
                        </p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums text-[#041E42]">
                          {formatInr(plan.price_monthly_inr)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          {isTrial ? "Trial Window" : "Annual (+18% GST)"}
                        </p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums text-[#041E42]">
                          {isTrial ? `${plan.trial_days} Days` : formatInr(plan.price_annual_inr)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-[#041E42]">
                        <Coins className="h-3.5 w-3.5 text-[#C69749]" />
                        {plan.job_post_credits} Job Credits
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-[#041E42]">
                        {plan.resume_unlock_credits} Resume Unlocks
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                        {plan.validity_days}d validity
                      </span>
                    </div>

                    <ul className="mt-4 space-y-1.5 text-xs text-slate-700">
                      {(plan.features_json || []).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4">
                    <button
                      type="button"
                      disabled={toggleActiveMutation.isPending}
                      onClick={() => toggleActiveMutation.mutate(plan)}
                      className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        plan.is_active
                          ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          : "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {plan.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(plan)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Edit Plan</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#041E42]">
                  {editingPlan ? `Edit Plan — ${editingPlan.code}` : "Create Billing Plan"}
                </h2>
                <p className="text-xs text-slate-500">
                  Base prices are GST-exclusive; 18% GST (CGST/SGST or IGST) is calculated automatically at checkout.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              className="mt-4 space-y-4 text-xs"
              onSubmit={(e) => {
                e.preventDefault();
                savePlanMutation.mutate();
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-[#041E42]">Plan Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingPlan)}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. GROWTH_PLUS"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono uppercase disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Display Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Growth Pro"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#041E42]">Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="Short positioning statement shown on pricing cards"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <label className="font-semibold text-[#041E42]">Monthly Price (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price_monthly_inr}
                    onChange={(e) => setForm({ ...form, price_monthly_inr: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Annual Price (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price_annual_inr}
                    onChange={(e) => setForm({ ...form, price_annual_inr: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Validity (Days)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.validity_days}
                    onChange={(e) => setForm({ ...form, validity_days: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Job Post Credits</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.job_post_credits}
                    onChange={(e) => setForm({ ...form, job_post_credits: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Resume Unlock Credits</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.resume_unlock_credits}
                    onChange={(e) => setForm({ ...form, resume_unlock_credits: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Trial Days (0 = Paid)</label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={form.trial_days}
                    onChange={(e) => setForm({ ...form, trial_days: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#041E42]">
                  Plan Features (one bullet per line)
                </label>
                <textarea
                  rows={4}
                  value={form.features_text}
                  onChange={(e) => setForm({ ...form, features_text: e.target.value })}
                  placeholder={"20 active job postings\n250 resume unlocks\nB2B GST Tax Invoice"}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_popular}
                    onChange={(e) => setForm({ ...form, is_popular: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#041E42]"
                  />
                  <span>Highlight as Popular</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#041E42]"
                  />
                  <span>Active on Pricing Page</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-600">Sort Order:</span>
                  <input
                    type="number"
                    min="0"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savePlanMutation.isPending}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-5 py-2 font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
                >
                  {savePlanMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingPlan ? "Save Changes" : "Create Plan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}