"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  Eye,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

interface JobPreviewModalProps {
  preview: {
    job_title: string;
    hiring_organisation_display: string;
    is_client_confidential: boolean;
    department: string;
    workforce_track: string;
    number_of_openings: number;
    employment_type: string;
    workplace_type: string;
    job_location?: string | null;
    remote_location_restriction?: string | null;
    experience_range: string;
    target_skills: string[];
    educational_qualification?: string | null;
    max_notice_period?: string | null;
    salary_min_lpa?: number | null;
    salary_max_lpa?: number | null;
    working_days?: string | null;
    work_shift?: string | null;
    benefits_and_perks: string[];
    application_deadline?: string | null;
    job_description: string;
  } | null;
  onClose: () => void;
}

export function JobPreviewModal({ preview, onClose }: JobPreviewModalProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!preview) {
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
  }, [preview]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  if (!preview) return null;

  const ctcLabel =
    preview.salary_min_lpa != null && preview.salary_max_lpa != null
      ? `₹${preview.salary_min_lpa} – ${preview.salary_max_lpa} LPA`
      : preview.salary_min_lpa != null
        ? `From ₹${preview.salary_min_lpa} LPA`
        : preview.salary_max_lpa != null
          ? `Up to ₹${preview.salary_max_lpa} LPA`
          : "Not Disclosed";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Candidate Job Card Preview"
      onClick={handleClose}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs transition-opacity duration-200 sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition-all duration-250 ease-out sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#041E42]">
                Candidate Listing Preview
              </h3>
              <p className="text-xs text-slate-500">
                How job seekers see this vacancy once approved
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close preview"
            className="cursor-pointer rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-lg font-extrabold text-[#041E42]">
                {preview.job_title}
              </h4>
              {preview.is_client_confidential && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF7F0] border border-[#E8D5B5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#041E42]">
                  <ShieldCheck className="h-3 w-3 text-[#C69749]" />
                  Confidential Mandate
                </span>
              )}
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 sm:text-sm">
              <Building2 className="h-4 w-4 text-[#C69749]" />
              <span>{preview.hiring_organisation_display}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:grid-cols-4">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Experience
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                {preview.experience_range.replace("_", "–")} Yrs
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Salary (CTC)
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                <IndianRupee className="h-3.5 w-3.5 text-[#C69749]" />
                {ctcLabel}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Location
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                {preview.job_location || "India"} ({preview.workplace_type})
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Openings
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                <Users className="h-3.5 w-3.5 text-[#C69749]" />
                {preview.number_of_openings}
              </p>
            </div>
          </div>

          {preview.target_skills.length > 0 && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Target Skills
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preview.target_skills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-bold text-white"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Job Description
            </p>
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
              {preview.job_description}
            </p>
          </div>

          {preview.benefits_and_perks.length > 0 && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Benefits &amp; Perks
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preview.benefits_and_perks.map((perk) => (
                  <span
                    key={perk}
                    className="rounded-lg bg-[#FBF7F0] border border-[#E8D5B5] px-2.5 py-1 text-xs font-bold text-[#041E42]"
                  >
                    {perk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {preview.application_deadline && (
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-[#C69749]" />
              <span>Application Deadline: {preview.application_deadline}</span>
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleClose}
            className="w-full cursor-pointer rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}