"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type { InternalStaffRoleName } from "@/types/admin-support-crm";

interface ProvisionStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (t: SideToastState) => void;
}

const ROLE_OPTIONS: {
  role: InternalStaffRoleName;
  title: string;
  summary: string;
}[] = [
  {
    role: "SUPPORT_AGENT",
    title: "Support Agent",
    summary:
      "Claim unassigned tickets, reply publicly, post internal notes & resolve.",
  },
  {
    role: "SUPPORT_LEAD",
    title: "Support Lead",
    summary:
      "All Agent powers + assign/escalate team tickets, inspect User Profiles & Audit Logs.",
  },
  {
    role: "SUPER_ADMIN",
    title: "Super Admin",
    summary:
      "Unrestricted CRM, Staff RBAC provisioning, Org/Job moderation & system workers.",
  },
];

export function ProvisionStaffModal({
  isOpen,
  onClose,
  onToast,
}: ProvisionStaffModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleName, setRoleName] =
    useState<InternalStaffRoleName>("SUPPORT_AGENT");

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
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setRoleName("SUPPORT_AGENT");
      onClose();
    }, 220);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      adminSupportCrmApi.createStaff({
        email: email.trim().toLowerCase(),
        password,
        role_name: roleName,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["admin-internal-staff"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-support-team-dashboard"],
      });
      onToast({
        type: "success",
        title: "Staff Provisioned",
        message: `${created.email} created as ${created.roles[0]}.`,
      });
      handleClose();
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Provisioning Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Provision Internal Staff"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[88dvh] sm:rounded-3xl ${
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
              <UserPlus className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                Provision Admin Staff
              </h3>
              <p className="truncate text-[11px] text-slate-500">
                Works24 Admin Realm Access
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-5"
        >
          <div>
            <label className="block text-xs font-semibold text-[#041E42]">
              Corporate Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="specialist@works24.in"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#041E42]">
              Temporary Password (Min 8 chars)
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="StrongPassword@123"
                className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-10 pl-3.5 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-500 transition-colors hover:text-[#041E42]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#041E42]">
              Assign RBAC Role
            </label>
            {ROLE_OPTIONS.map((opt) => {
              const active = roleName === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => setRoleName(opt.role)}
                  className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition-all duration-150 ${
                    active
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-2xs"
                      : "border-slate-200 bg-[#F6F7F9] text-[#041E42] hover:border-[#C69749] hover:bg-[#FBF7F0]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{opt.title}</span>
                    <span
                      className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? "bg-[#C69749] text-[#041E42]"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      {opt.role}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      active ? "text-slate-200" : "text-slate-600"
                    }`}
                  >
                    {opt.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
          >
            {createMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-[#C69749]" />
            )}
            <span>Create Staff Account</span>
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}