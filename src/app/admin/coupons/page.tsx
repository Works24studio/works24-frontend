"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminBillingApi } from "@/lib/api/admin-billing";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { AdminCouponCreatePayload, AdminCouponItem } from "@/types/admin-billing";

interface CouponFormState {
  code: string;
  description: string;
  discount_type: "PERCENT" | "FLAT_INR";
  discount_value: string;
  max_discount_inr: string;
  min_order_inr: string;
  usage_limit: string;
  valid_until: string;
  show_at_checkout: boolean;
  is_active: boolean;
}

const EMPTY_COUPON: CouponFormState = {
  code: "",
  description: "",
  discount_type: "PERCENT",
  discount_value: "15",
  max_discount_inr: "1000",
  min_order_inr: "1000",
  usage_limit: "100",
  valid_until: "",
  show_at_checkout: true,
  is_active: true,
};

export default function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [includeDeleted, setIncludeDeleted] = useState(false);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCouponItem | null>(null);
  const [form, setForm] = useState<CouponFormState>(EMPTY_COUPON);

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<AdminCouponItem | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<AdminCouponItem | null>(null);

  const couponsQuery = useQuery({
    queryKey: ["admin-billing-coupons", includeDeleted],
    queryFn: () => adminBillingApi.listCoupons(includeDeleted),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-billing-coupons"] });
    queryClient.invalidateQueries({ queryKey: ["admin-billing-summary"] });
  };

  const saveCouponMutation = useMutation({
    mutationFn: async () => {
      const basePayload = {
        description: form.description.trim() || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        max_discount_inr: form.max_discount_inr.trim() ? Number(form.max_discount_inr) : null,
        min_order_inr: Number(form.min_order_inr) || 0,
        usage_limit: form.usage_limit.trim() ? Number(form.usage_limit) : null,
        valid_until: form.valid_until ? new Date(form.valid_until).toISOString() : null,
        show_at_checkout: form.show_at_checkout,
        is_active: form.is_active,
      };
      if (editingCoupon) {
        return adminBillingApi.updateCoupon(editingCoupon.id, basePayload);
      }
      const createPayload: AdminCouponCreatePayload = {
        code: form.code.trim().toUpperCase(),
        ...basePayload,
      };
      return adminBillingApi.createCoupon(createPayload);
    },
    onSuccess: (res) => {
      invalidateAll();
      setModalOpen(false);
      setEditingCoupon(null);
      setToast({
        type: "success",
        title: editingCoupon ? "Coupon Updated" : "Coupon Created",
        message: `Promo code ${res.code} saved (one-time per user & company enforced).`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Save Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const toggleCheckoutPromptMutation = useMutation({
    mutationFn: (coupon: AdminCouponItem) =>
      adminBillingApi.updateCoupon(coupon.id, {
        show_at_checkout: !coupon.show_at_checkout,
      }),
    onSuccess: (res) => {
      invalidateAll();
      setToast({
        type: "success",
        title: "Checkout Prompt Updated",
        message: `${res.code} will ${res.show_at_checkout ? "now be prompted" : "no longer be prompted"} at checkout.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const suspendMutation = useMutation({
    mutationFn: ({ coupon, suspend, reason }: { coupon: AdminCouponItem; suspend: boolean; reason?: string }) =>
      adminBillingApi.suspendCoupon(coupon.id, { suspend, reason }),
    onSuccess: (res) => {
      invalidateAll();
      setSuspendTarget(null);
      setSuspendReason("");
      setToast({
        type: "success",
        title: res.is_suspended ? "Coupon Suspended" : "Coupon Unsuspended",
        message: `${res.code} has been ${res.is_suspended ? "suspended from checkout immediately" : "restored"}.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (couponId: string) => adminBillingApi.deleteCoupon(couponId),
    onSuccess: (res) => {
      invalidateAll();
      setDeleteTarget(null);
      setToast({
        type: "success",
        title: res.delete_mode === "HARD_DELETED" ? "Coupon Permanently Deleted" : "Coupon Archived (Soft-Deleted)",
        message:
          res.delete_mode === "HARD_DELETED"
            ? `${res.code} had zero redemptions and was permanently removed.`
            : `${res.code} was soft-deleted to preserve historical GST invoice records.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Delete Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const openCreate = () => {
    setEditingCoupon(null);
    setForm(EMPTY_COUPON);
    setModalOpen(true);
  };

  const openEdit = (c: AdminCouponItem) => {
    setEditingCoupon(c);
    setForm({
      code: c.code,
      description: c.description ?? "",
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      max_discount_inr: c.max_discount_inr !== null ? String(c.max_discount_inr) : "",
      min_order_inr: String(c.min_order_inr),
      usage_limit: c.usage_limit !== null ? String(c.usage_limit) : "",
      valid_until: c.valid_until ? c.valid_until.slice(0, 16) : "",
      show_at_checkout: c.show_at_checkout,
      is_active: c.is_active,
    });
    setModalOpen(true);
  };

  const coupons = couponsQuery.data?.items ?? [];
  const activeCount = coupons.filter((c) => c.is_active && !c.is_suspended && !c.is_deleted).length;
  const promptedCount = coupons.filter((c) => c.show_at_checkout && c.is_active && !c.is_suspended && !c.is_deleted).length;
  const suspendedCount = coupons.filter((c) => c.is_suspended && !c.is_deleted).length;
  const totalRedemptions = coupons.reduce((sum, c) => sum + c.used_count, 0);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <Tag className="h-3.5 w-3.5" />
              <span>Offers &amp; Coupons</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Promo Coupons &amp; Checkout Offers
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Strictly limited to one-time redemption per user and organisation. Control checkout prompts, suspend active codes, or safely archive/delete coupons.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeDeleted}
                onChange={(e) => setIncludeDeleted(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#041E42]"
              />
              <span>Show Archived</span>
            </label>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
            >
              <Plus className="h-4 w-4 text-[#C69749]" />
              <span>Create Coupon</span>
            </button>
          </div>
        </section>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Active Coupons</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-[#C69749]/40 bg-[#FBF7F0] p-4 shadow-2xs">
            <p className="text-xs font-medium text-[#9A6F26]">Prompted at Checkout</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">{promptedCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Suspended</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700">{suspendedCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Total Redemptions</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#041E42]">{totalRedemptions}</p>
          </div>
        </div>

        {/* Coupons Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {couponsQuery.isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#041E42]" />
            </div>
          ) : coupons.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No promo coupons configured yet. Click &ldquo;Create Coupon&rdquo; to launch your first offer.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-3">Code &amp; Description</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Min Order</th>
                    <th className="px-4 py-3">Redemptions</th>
                    <th className="px-4 py-3">Checkout Prompt</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coupons.map((c) => {
                    const statusBadge = c.is_deleted
                      ? { label: "ARCHIVED", cls: "border-slate-300 bg-slate-100 text-slate-600" }
                      : c.is_suspended
                        ? { label: "SUSPENDED", cls: "border-amber-300 bg-amber-50 text-amber-800" }
                        : !c.is_active
                          ? { label: "INACTIVE", cls: "border-slate-200 bg-slate-50 text-slate-500" }
                          : { label: "ACTIVE", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" };

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[#041E42] px-2 py-0.5 font-mono text-xs font-bold text-[#C69749]">
                              {c.code}
                            </span>
                            {c.valid_until && (
                              <span className="text-[11px] text-slate-500">
                                Ends {new Date(c.valid_until).toLocaleDateString("en-IN")}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-slate-600">{c.description || "—"}</p>
                          {c.is_suspended && c.suspended_reason && (
                            <p className="mt-0.5 text-[11px] text-amber-700">
                              Suspended: {c.suspended_reason}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5 font-semibold tabular-nums text-[#041E42]">
                          {c.discount_type === "PERCENT"
                            ? `${c.discount_value}% OFF`
                            : `₹${c.discount_value.toLocaleString("en-IN")} FLAT`}
                          {c.max_discount_inr !== null && c.discount_type === "PERCENT" && (
                            <p className="text-[11px] font-normal text-slate-500">
                              Cap ₹{c.max_discount_inr.toLocaleString("en-IN")}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5 tabular-nums text-slate-700">
                          ₹{c.min_order_inr.toLocaleString("en-IN")}
                        </td>

                        <td className="px-4 py-3.5 tabular-nums text-slate-700">
                          <span className="font-semibold text-[#041E42]">{c.used_count}</span>
                          <span className="text-slate-400"> / {c.usage_limit ?? "∞"}</span>
                        </td>

                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            disabled={c.is_deleted || toggleCheckoutPromptMutation.isPending}
                            onClick={() => toggleCheckoutPromptMutation.mutate(c)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                              c.show_at_checkout
                                ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                : "border-slate-200 bg-slate-50 text-slate-500"
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{c.show_at_checkout ? "Prompted" : "Hidden"}</span>
                          </button>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge.cls}`}
                          >
                            {statusBadge.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          {!c.is_deleted && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(c)}
                                title="Edit Coupon"
                                className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>

                              {c.is_suspended ? (
                                <button
                                  type="button"
                                  disabled={suspendMutation.isPending}
                                  onClick={() =>
                                    suspendMutation.mutate({ coupon: c, suspend: false })
                                  }
                                  title="Unsuspend Coupon"
                                  className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSuspendTarget(c);
                                    setSuspendReason("");
                                  }}
                                  title="Suspend Coupon"
                                  className="cursor-pointer rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(c)}
                                title="Delete Coupon"
                                className="cursor-pointer rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#041E42]">
                  {editingCoupon ? `Edit Coupon — ${editingCoupon.code}` : "Create Promo Coupon"}
                </h2>
                <p className="text-xs text-slate-500">
                  Enforces strict one-time usage per user &amp; per company automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              className="mt-4 space-y-4 text-xs"
              onSubmit={(e) => {
                e.preventDefault();
                saveCouponMutation.mutate();
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-[#041E42]">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingCoupon)}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="WORKS24LAUNCH"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono uppercase disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Discount Type</label>
                  <select
                    value={form.discount_type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discount_type: e.target.value as "PERCENT" | "FLAT_INR",
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FLAT_INR">Flat INR (₹)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#041E42]">Offer Description (Shown at Checkout)</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Save 15% on your first annual or monthly plan"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <label className="font-semibold text-[#041E42]">
                    {form.discount_type === "PERCENT" ? "Discount (%)" : "Flat Discount (₹)"} *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={form.discount_type === "PERCENT" ? "100" : "100000"}
                    required
                    value={form.discount_value}
                    onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Max Cap (₹, Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={form.max_discount_inr}
                    onChange={(e) => setForm({ ...form, max_discount_inr: e.target.value })}
                    placeholder="No cap"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Min Order (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.min_order_inr}
                    onChange={(e) => setForm({ ...form, min_order_inr: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-[#041E42]">Global Usage Limit (Optional)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                    placeholder="Unlimited"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#041E42]">Expiry Date &amp; Time (Optional)</label>
                  <input
                    type="datetime-local"
                    value={form.valid_until}
                    onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.show_at_checkout}
                    onChange={(e) => setForm({ ...form, show_at_checkout: e.target.checked })}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Prompt users to apply at Checkout</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Active</span>
                </label>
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
                  disabled={saveCouponMutation.isPending}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-5 py-2 font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
                >
                  {saveCouponMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingCoupon ? "Save Changes" : "Create Coupon"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Suspend Coupon Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-base font-bold">Suspend Coupon {suspendTarget.code}</h3>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Suspending this coupon immediately hides it from checkout prompts and blocks new redemptions.
            </p>
            <textarea
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Enter mandatory suspension reason (min 3 characters)..."
              className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={suspendReason.trim().length < 3 || suspendMutation.isPending}
                onClick={() =>
                  suspendMutation.mutate({
                    coupon: suspendTarget,
                    suspend: true,
                    reason: suspendReason.trim(),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {suspendMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Suspend</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Coupon Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2 text-red-700">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-base font-bold">Delete Coupon {deleteTarget.code}</h3>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {deleteTarget.used_count > 0
                ? `This coupon has ${deleteTarget.used_count} redemption(s). It will be soft-deleted (archived) so historical GST invoices and payment audits remain intact.`
                : "This coupon has never been redeemed and will be permanently deleted."}
            </p>
            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{deleteTarget.used_count > 0 ? "Archive Coupon" : "Permanently Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}