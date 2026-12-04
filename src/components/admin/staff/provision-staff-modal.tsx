"use client";

import { useEffect, useState } from "react";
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
    summary: "Claim unassigned tickets, reply publicly, post internal notes & resolve.",
  },
  {
    role: "SUPPORT_LEAD",
    title: "Support Lead",
    summary: "All Agent powers + assign/escalate team tickets, inspect User 360° & Audit Logs.",
  },
  {
    role: "SUPER_ADMIN",
    title: "Super Admin",
    summary: "Unrestricted CRM, Staff RBAC provisioning, Org/Job moderation & system workers.",
  },
];

export function ProvisionStaffModal({
  isOpen,
  onClose,
  onToast,
}: ProvisionStaffModalProps) {
  const queryClient = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleName, setRoleName] =
    useState<InternalStaffRoleName>("SUPPORT_AGENT");

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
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

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Provision Internal Staff"
      onClick={handleClose}
      className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0"
        }`}
      >
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
                Provision Admin Staff
              </h3>
              <p className="text-[11px] text-slate-500">
                works24-admin Realm Access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded-xl bg-slate-900 p-2 text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div>
            <label className="block text-xs font-extrabold text-[#041E42]">
              Corporate Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="specialist@works24.in"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#041E42]">
              Temporary Password (Min 8 chars)
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="StrongPassword@123"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-[#041E42]"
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
            <label className="block text-xs font-extrabold text-[#041E42]">
              Assign RBAC Role
            </label>
            {ROLE_OPTIONS.map((opt) => {
              const active = roleName === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => setRoleName(opt.role)}
                  className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-sm"
                      : "border-slate-200 bg-[#F6F7F9] text-[#041E42] hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">{opt.title}</span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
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
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] py-3 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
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
    </div>
  );
}