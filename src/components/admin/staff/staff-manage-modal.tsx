"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { SideToastState } from "@/components/shared/side-toast";
import type {
  InternalStaffMember,
  InternalStaffRoleName,
} from "@/types/admin-support-crm";

interface StaffManageModalProps {
  staff: InternalStaffMember | null;
  onClose: () => void;
  onToast: (t: SideToastState) => void;
}

export function StaffManageModal({
  staff,
  onClose,
  onToast,
}: StaffManageModalProps) {
  const queryClient = useQueryClient();
  const { adminUser } = useAuthStore();

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tab, setTab] = useState<"role" | "access">("role");
  const [selectedRole, setSelectedRole] =
    useState<InternalStaffRoleName>("SUPPORT_AGENT");
  const [statusReason, setStatusReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!staff) {
      setVisible(false);
      return;
    }
    setSelectedRole(staff.roles[0] ?? "SUPPORT_AGENT");
    setTab("role");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setStatusReason("");
      onClose();
    }, 220);
  };

  const roleMutation = useMutation({
    mutationFn: () =>
      adminSupportCrmApi.updateStaffRole(staff!.user_id, selectedRole),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-internal-staff"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: "Staff Role Updated",
        message: `${updated.email} is now ${updated.roles[0]}.`,
      });
      handleClose();
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Role Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const statusMutation = useMutation({
    mutationFn: (account_status: "ACTIVE" | "SUSPENDED") =>
      adminUsersGovernanceApi.updateUserAccountStatus(staff!.user_id, {
        account_status,
        reason: statusReason.trim(),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-internal-staff"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: "Staff Status Updated",
        message: `${res.email} set to ${res.account_status}.`,
      });
      handleClose();
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Status Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const revokeMutation = useMutation({
    mutationFn: () =>
      adminUsersGovernanceApi.revokeUserSessions(staff!.user_id),
    onSuccess: (res) =>
      onToast({
        type: "success",
        title: "Admin Sessions Revoked",
        message: res.message,
      }),
    onError: (err) =>
      onToast({
        type: "error",
        title: "Session Revoke Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  if (!mounted || !staff) return null;

  const isSelf = adminUser?.id === staff.user_id;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage Staff RBAC"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0"
        }`}
      >
        <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <UserCog className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#041E42]">
                {staff.email}
              </h3>
              <p className="truncate text-[11px] font-medium text-slate-500">
                Current: {staff.roles[0]} · {staff.account_status}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-slate-100 bg-[#F6F7F9] p-2">
          <button
            type="button"
            onClick={() => setTab("role")}
            className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
              tab === "role"
                ? "bg-[#041E42] text-white shadow-2xs"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            Role &amp; RBAC
          </button>
          <button
            type="button"
            onClick={() => setTab("access")}
            className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
              tab === "access"
                ? "bg-[#041E42] text-white shadow-2xs"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            Access &amp; Sessions
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] text-xs sm:p-5">
          {tab === "role" && (
            <div className="space-y-3">
              {(
                [
                  "SUPPORT_AGENT",
                  "SUPPORT_LEAD",
                  "SUPER_ADMIN",
                ] as InternalStaffRoleName[]
              ).map((r) => {
                const active = selectedRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRole(r)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#041E42] bg-[#041E42] text-white"
                        : "border-slate-200 bg-[#F6F7F9] text-[#041E42] hover:border-[#C69749]"
                    }`}
                  >
                    <span className="font-semibold">
                      {r.replaceAll("_", " ")}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? "bg-[#C69749] text-[#041E42]"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      {active ? "Selected" : "Select"}
                    </span>
                  </button>
                );
              })}

              {isSelf && selectedRole !== "SUPER_ADMIN" && (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 font-medium text-red-700">
                  Self-demotion is blocked: you cannot remove your own
                  SUPER_ADMIN role.
                </p>
              )}

              <button
                type="button"
                disabled={
                  roleMutation.isPending ||
                  selectedRole === staff.roles[0] ||
                  (isSelf && selectedRole !== "SUPER_ADMIN")
                }
                onClick={() => roleMutation.mutate()}
                className="mt-2 flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 font-semibold text-white transition hover:bg-[#0A2E5C] active:scale-[0.98] disabled:opacity-50"
              >
                {roleMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-[#C69749]" />
                )}
                <span>Apply RBAC Role</span>
              </button>
            </div>
          )}

          {tab === "access" && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5">
                <p className="font-semibold text-[#041E42]">
                  Suspend or Reactivate Staff Access
                </p>
                <input
                  type="text"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="Audit reason (min 8 characters)..."
                  className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={
                      statusMutation.isPending ||
                      statusReason.trim().length < 8
                    }
                    onClick={() => statusMutation.mutate("ACTIVE")}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Activate</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      isSelf ||
                      statusMutation.isPending ||
                      statusReason.trim().length < 8
                    }
                    onClick={() => statusMutation.mutate("SUSPENDED")}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1 rounded-xl bg-red-600 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Suspend</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={revokeMutation.isPending}
                onClick={() => revokeMutation.mutate()}
                className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
              >
                {revokeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                ) : (
                  <LogOut className="h-4 w-4 text-[#C69749]" />
                )}
                <span>Force Revoke All Active Sessions</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}