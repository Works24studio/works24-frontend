"use client";

import { useEffect, useState } from "react";
import { Loader2, Mail, ShieldCheck, UserPlus, Users, X } from "lucide-react";

interface InviteTeamModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    full_name: string;
    email: string;
    job_title: string;
    role_name: "EMPLOYER_ADMIN" | "RECRUITER";
  }) => void;
}

export function InviteTeamModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: InviteTeamModalProps) {
  const [visible, setVisible] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [roleName, setRoleName] = useState<"EMPLOYER_ADMIN" | "RECRUITER">(
    "RECRUITER"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }
    setFullName("");
    setEmail("");
    setJobTitle("");
    setRoleName("RECRUITER");
    setErrorMsg(null);
    const raf = requestAnimationFrame(() => setVisible(true));

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleAnimatedClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2 || !email.includes("@") || jobTitle.trim().length < 2) {
      setErrorMsg("Please fill in full name, official work email, and job title.");
      return;
    }
    setErrorMsg(null);
    onSubmit({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      job_title: jobTitle.trim(),
      role_name: roleName,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Invite Team Member"
      onClick={handleAnimatedClose}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs transition-opacity duration-200 sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-250 ease-out sm:rounded-2xl sm:p-6 ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0"
        }`}
      >
        {/* Mobile Drag Pill */}
        <div className="mb-2 flex justify-center sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#041E42]">
                Add Recruiter or Admin
              </h2>
              <p className="text-xs text-slate-500">
                Grant workspace access to post jobs and review candidates
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-xl bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Rohan Kapoor"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Technical Recruiter"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Work Email *
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@company.com"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-9 text-sm text-[#041E42]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Workspace Role *
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRoleName("RECRUITER")}
                className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                  roleName === "RECRUITER"
                    ? "border-[#041E42] bg-[#041E42] text-white"
                    : "border-slate-200 bg-[#F6F7F9] text-[#041E42]"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <Users
                    className={`h-4 w-4 ${
                      roleName === "RECRUITER" ? "text-[#C69749]" : "text-[#041E42]"
                    }`}
                  />
                  <span>Recruiter</span>
                </div>
                <p
                  className={`mt-1 text-[11px] ${
                    roleName === "RECRUITER" ? "text-slate-200" : "text-slate-600"
                  }`}
                >
                  Post jobs, manage clients &amp; move applicants in ATS
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRoleName("EMPLOYER_ADMIN")}
                className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                  roleName === "EMPLOYER_ADMIN"
                    ? "border-[#041E42] bg-[#041E42] text-white"
                    : "border-slate-200 bg-[#F6F7F9] text-[#041E42]"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <ShieldCheck
                    className={`h-4 w-4 ${
                      roleName === "EMPLOYER_ADMIN"
                        ? "text-[#C69749]"
                        : "text-[#041E42]"
                    }`}
                  />
                  <span>Employer Admin</span>
                </div>
                <p
                  className={`mt-1 text-[11px] ${
                    roleName === "EMPLOYER_ADMIN"
                      ? "text-slate-200"
                      : "text-slate-600"
                  }`}
                >
                  Full access including company profile &amp; team invites
                </p>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={handleAnimatedClose}
              className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0A2E5C] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Send Invite</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}