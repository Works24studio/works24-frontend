"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Settings } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import {
  adminPlatformOpsApi,
  type PlatformSettingsPayload,
} from "@/lib/api/admin-platform-ops";
import { extractApiErrorMessage } from "@/lib/api/client";

export default function AdminPlatformSettingsPage() {
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(false);
  const [form, setForm] = useState<PlatformSettingsPayload>({
    auto_approve_verified_employer_jobs: false,
    min_ai_match_badge_score: 70,
    support_sla_hours: 24,
    max_cv_upload_mb: 5,
    candidate_registration_open: true,
    employer_registration_open: true,
    require_work_email_otp: true,
    maintenance_banner_message: "",
  });
  const [toast, setToast] = useState<SideToastState | null>(null);

  const settingsQuery = useQuery({
    queryKey: ["admin-platform-settings"],
    queryFn: adminPlatformOpsApi.getPlatformSettings,
  });

  useEffect(() => {
    if (settingsQuery.data && !hydrated) {
      setForm(settingsQuery.data);
      setHydrated(true);
    }
  }, [settingsQuery.data, hydrated]);

  const saveMutation = useMutation({
    mutationFn: () => adminPlatformOpsApi.updatePlatformSettings(form),
    onSuccess: (updated) => {
      setForm(updated);
      queryClient.invalidateQueries({ queryKey: ["admin-platform-settings"] });
      setToast({
        type: "success",
        title: "Settings Saved",
        message: "Platform configuration has been updated.",
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Save Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <Settings className="h-3.5 w-3.5" />
            <span>Administration</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Platform Settings
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Configure job approval defaults, AI match thresholds, support SLA
            windows, and registration controls.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Registration & Verification */}
          <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <h2 className="text-base font-semibold text-[#041E42]">
              Registration &amp; Moderation Controls
            </h2>

            <label className="flex cursor-pointer items-start gap-3 text-xs text-[#041E42] sm:text-sm">
              <input
                type="checkbox"
                checked={form.candidate_registration_open}
                onChange={(e) =>
                  setForm({
                    ...form,
                    candidate_registration_open: e.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
              />
              <span>Allow new Candidate registrations</span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs text-[#041E42] sm:text-sm">
              <input
                type="checkbox"
                checked={form.employer_registration_open}
                onChange={(e) =>
                  setForm({
                    ...form,
                    employer_registration_open: e.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
              />
              <span>Allow new Employer &amp; Consultancy registrations</span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs text-[#041E42] sm:text-sm">
              <input
                type="checkbox"
                checked={form.require_work_email_otp}
                onChange={(e) =>
                  setForm({ ...form, require_work_email_otp: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
              />
              <span>Require official work email OTP for Employer accounts</span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs text-[#041E42] sm:text-sm">
              <input
                type="checkbox"
                checked={form.auto_approve_verified_employer_jobs}
                onChange={(e) =>
                  setForm({
                    ...form,
                    auto_approve_verified_employer_jobs: e.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
              />
              <span>
                Auto-publish jobs posted by already verified employers
              </span>
            </label>
          </section>

          {/* Thresholds & SLA */}
          <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <h2 className="text-base font-semibold text-[#041E42]">
              Thresholds, Limits &amp; SLA
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Strong AI Match (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.min_ai_match_badge_score}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      min_ai_match_badge_score: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-semibold text-[#041E42]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Support SLA (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={form.support_sla_hours}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      support_sla_hours: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-semibold text-[#041E42]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Max Resume Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={form.max_cv_upload_mb}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      max_cv_upload_mb: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-semibold text-[#041E42]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Optional System Announcement Banner
              </label>
              <input
                type="text"
                value={form.maintenance_banner_message}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maintenance_banner_message: e.target.value,
                  })
                }
                placeholder="Leave blank when no platform notice is active..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                ) : (
                  <Save className="h-4 w-4 text-[#C69749]" />
                )}
                <span>Save Platform Settings</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}