"use client";

import { useEffect, useState } from "react";
import { Building2, Globe, Loader2, MapPin, X } from "lucide-react";

const INDUSTRY_OPTIONS = [
  "IT & Software",
  "Banking & Financial Services",
  "Manufacturing",
  "Retail & E-commerce",
  "Healthcare",
  "Education",
  "Logistics & Supply Chain",
  "Real Estate & Construction",
  "Hospitality",
  "Consulting & Professional Services",
  "Other",
];

interface AddClientModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    client_name: string;
    industry?: string;
    city?: string;
    website?: string;
  }) => void;
}

export function AddClientModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: AddClientModalProps) {
  const [visible, setVisible] = useState(false);
  const [clientName, setClientName] = useState("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }
    setClientName("");
    setIndustry("");
    setCity("");
    setWebsite("");
    setValidationError(null);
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

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (clientName.trim().length < 2) {
      setValidationError("Enter the client company's official name (minimum 2 characters).");
      return;
    }
    setValidationError(null);
    onSubmit({
      client_name: clientName.trim(),
      industry: industry || undefined,
      city: city.trim() || undefined,
      website: website.trim() || undefined,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Register Client Company"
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
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#041E42]">
                Add Client Company
              </h2>
              <p className="text-xs text-slate-500">
                Register an organisation you are authorised to recruit for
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

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
          {validationError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
              {validationError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Client Company Name *
            </label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g., Horizon FinTech India Pvt Ltd"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Client Industry
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
              >
                <option value="">Select industry</option>
                {INDUSTRY_OPTIONS.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Headquarters / City
              </label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-9 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Client Official Website (Helps speed up Admin verification)
            </label>
            <div className="relative mt-1.5">
              <Globe className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://clientcompany.com"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-9 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
              />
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
              <span>Register Client</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}