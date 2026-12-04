"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { OtpVerificationModal } from "@/components/shared/otp-verification-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { HiringAccountType } from "@/types/employer";

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

export default function EmployerHiringProfilePage() {
  const queryClient = useQueryClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { platformUser, setPlatformUser, activeCompanyId } = useAuthStore();

  const profileQuery = useQuery({
    queryKey: ["employer-profile", activeCompanyId],
    queryFn: employerApi.getProfile,
  });

  const optionsQuery = useQuery({
    queryKey: ["employer-form-options"],
    queryFn: employerApi.getFormOptions,
  });

  const [hydrated, setHydrated] = useState(false);
  const [accountType, setAccountType] = useState<HiringAccountType>("DIRECT_EMPLOYER");

  // Your Details
  const [representativeName, setRepresentativeName] = useState("");
  const [representativeJobTitle, setRepresentativeJobTitle] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [verifiedEmailSnapshot, setVerifiedEmailSnapshot] = useState<string | null>(null);
  const [mobileNumber, setMobileNumber] = useState("");
  const [alternateContactNumber, setAlternateContactNumber] = useState("");

  // Organisation Details
  const [organisationName, setOrganisationName] = useState("");
  const [city, setCity] = useState("");
  const [industries, setIndustries] = useState<string[]>([]);
  const [companySize, setCompanySize] = useState("");
  const [recruitmentServices, setRecruitmentServices] = useState<string[]>([]);

  // Optional Online Presence
  const [website, setWebsite] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [about, setAbout] = useState("");

  // Optional Hiring Plans
  const [usualRoles, setUsualRoles] = useState<string[]>([]);
  const [roleInput, setRoleInput] = useState("");
  const [hiringLocations, setHiringLocations] = useState<string[]>([]);
  const [locationInput, setLocationInput] = useState("");
  const [plannedHires, setPlannedHires] = useState("");
  const [recruiterTeamSize, setRecruiterTeamSize] = useState("");

  // Authorisation & Terms
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  // Pop-ups & Modals
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [confirmLogoDeleteOpen, setConfirmLogoDeleteOpen] = useState(false);

  useEffect(() => {
    setHydrated(false);
  }, [activeCompanyId]);

  useEffect(() => {
    const p = profileQuery.data;
    if (!p || hydrated) return;

    setAccountType(p.account_type);
    setRepresentativeName(p.representative_name ?? platformUser?.full_name ?? "");
    setRepresentativeJobTitle(p.representative_job_title ?? "");
    const initialEmail = p.work_email ?? platformUser?.email ?? "";
    setWorkEmail(initialEmail);
    if (p.work_email_verified && initialEmail) {
      setVerifiedEmailSnapshot(initialEmail.toLowerCase());
    }
    setMobileNumber(p.mobile_number ?? platformUser?.phone ?? "+91");
    setAlternateContactNumber(p.alternate_contact_number ?? "");

    setOrganisationName(p.organisation_name ?? "");
    setCity(p.city ?? "");
    setIndustries(p.industries ?? []);
    setCompanySize(p.company_size ?? "");
    setRecruitmentServices(p.recruitment_services ?? []);

    setWebsite(p.website ?? "");
    setLinkedinUrl(p.linkedin_url ?? "");
    setAbout(p.about ?? "");

    setUsualRoles(p.usual_roles ?? []);
    setHiringLocations(p.hiring_locations ?? []);
    setPlannedHires(
      p.planned_hires !== null && p.planned_hires !== undefined
        ? String(p.planned_hires)
        : ""
    );
    setRecruiterTeamSize(p.recruiter_team_size ?? "");
    setIsAuthorized(Boolean(p.is_authorized));
    setHydrated(true);
  }, [profileQuery.data, hydrated, platformUser]);

  const isEmailVerified =
    Boolean(verifiedEmailSnapshot) &&
    verifiedEmailSnapshot === workEmail.trim().toLowerCase();

  // Switch Account Type Mutation (keeps shared details, resets authorisation checkbox)
  const switchTypeMutation = useMutation({
    mutationFn: (nextType: HiringAccountType) =>
      employerApi.switchAccountType(nextType),
    onSuccess: (updated) => {
      setAccountType(updated.account_type);
      setIsAuthorized(false);
      if (updated.account_type === "DIRECT_EMPLOYER") {
        setRecruitmentServices([]);
        setRecruiterTeamSize("");
        if (industries.length > 1) setIndustries(industries.slice(0, 1));
      } else {
        setCompanySize("");
        setPlannedHires("");
      }
      if (platformUser) {
        setPlatformUser({
          ...platformUser,
          companies: platformUser.companies.map((c) =>
            c.company_id === updated.id
              ? { ...c, account_type: updated.account_type }
              : c
          ),
        });
      }
      setToast({
        type: "success",
        title: "Account Type Switched",
        message: `Switched to ${
          updated.account_type === "RECRUITMENT_AGENCY"
            ? "Recruitment Agency"
            : "Direct Employer"
        }. Please confirm authorisation below.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Switch Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  // Logo Upload / Replace Mutation
  const logoUploadMutation = useMutation({
    mutationFn: (file: File) => employerApi.uploadLogo(file),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Logo Updated",
        message: res.message,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Logo Upload Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  // Logo Removal Mutation
  const logoRemoveMutation = useMutation({
    mutationFn: employerApi.removeLogo,
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Logo Removed",
        message: res.message,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Removal Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const buildPayload = () => ({
    account_type: accountType,
    representative_name: representativeName.trim(),
    representative_job_title: representativeJobTitle.trim(),
    work_email: workEmail.trim().toLowerCase(),
    mobile_number: mobileNumber.trim(),
    alternate_contact_number: alternateContactNumber.trim() || null,
    organisation_name: organisationName.trim(),
    city: city.trim(),
    industries,
    company_size: accountType === "DIRECT_EMPLOYER" ? companySize || null : null,
    recruitment_services:
      accountType === "RECRUITMENT_AGENCY" ? recruitmentServices : [],
    website: website.trim() || null,
    linkedin_url: linkedinUrl.trim() || null,
    about: about.trim() || null,
    usual_roles: usualRoles,
    hiring_locations: hiringLocations,
    planned_hires:
      accountType === "DIRECT_EMPLOYER" && plannedHires
        ? Number(plannedHires)
        : null,
    recruiter_team_size:
      accountType === "RECRUITMENT_AGENCY" && recruiterTeamSize
        ? recruiterTeamSize
        : null,
    is_authorized: isAuthorized,
    accepted_terms_and_privacy: acceptedTerms,
  });

  const draftMutation = useMutation({
    mutationFn: () => employerApi.saveDraft(buildPayload()),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: "Draft Saved",
        message: res.message || "Draft saved. You can finish your profile later.",
      });
      queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Draft Save Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const submitMutation = useMutation({
    mutationFn: () => employerApi.submitProfile(buildPayload()),
    onSuccess: (updated) => {
      if (platformUser) {
        setPlatformUser({
          ...platformUser,
          companies: platformUser.companies.map((c) =>
            c.company_id === updated.id
              ? {
                  ...c,
                  company_name: updated.organisation_name,
                  account_type: updated.account_type,
                }
              : c
          ),
        });
      }
      setToast({
        type: "success",
        title: "Hiring Profile Saved",
        message: `Your ${
          updated.account_type === "RECRUITMENT_AGENCY"
            ? "Recruitment Agency"
            : "Employer"
        } profile is active.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-profile"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Validation Error",
        message: extractApiErrorMessage(err),
      }),
  });

  const handleLogoFileChange = (file: File) => {
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".png") &&
      !lower.endsWith(".jpg") &&
      !lower.endsWith(".jpeg")
    ) {
      setToast({
        type: "error",
        title: "Invalid Logo Format",
        message: "Only PNG or JPG images are accepted.",
      });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setToast({
        type: "error",
        title: "Logo Too Large",
        message: "Organisation logo must be under 2 MB.",
      });
      return;
    }
    logoUploadMutation.mutate(file);
  };

  const toggleIndustry = (ind: string) => {
    if (accountType === "DIRECT_EMPLOYER") {
      setIndustries([ind]);
      return;
    }
    setIndustries((prev) =>
      prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
    );
  };

  const toggleService = (srv: string) => {
    setRecruitmentServices((prev) =>
      prev.includes(srv) ? prev.filter((x) => x !== srv) : [...prev, srv]
    );
  };

  const profile = profileQuery.data;
  const options = optionsQuery.data;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              Hiring Profile
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Use this form to hire for your company or recruit for clients. Fields marked * are required.
            </p>
          </div>

          {profile?.profile_status === "ACTIVE" && (
            <Link
              href="/employer/jobs/new"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] sm:w-auto"
            >
              <span>{profile.next_cta_label}</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          )}
        </div>

        {/* Admin Rejection Alert (if rejected) */}
        {profile?.verification_status === "REJECTED" && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-extrabold">Verification Feedback from Works24 Review Team</p>
              <p className="mt-1">
                {profile.rejection_reason ||
                  "Please verify your official company website, work email domain, and representative details, then resubmit."}
              </p>
            </div>
          </div>
        )}

        {profileQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : (
          <>
            {/* 1. Account Type Polymorphic Selector */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                  1. Account Type *
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  How are you hiring? Switching types preserves shared contact details and resets authorisation.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={switchTypeMutation.isPending}
                  onClick={() => {
                    if (accountType !== "DIRECT_EMPLOYER") {
                      switchTypeMutation.mutate("DIRECT_EMPLOYER");
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                    accountType === "DIRECT_EMPLOYER"
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-sm"
                      : "border-slate-200 bg-[#F6F7F9]/80 text-[#041E42] hover:border-[#041E42]"
                  }`}
                >
                  <Building2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      accountType === "DIRECT_EMPLOYER"
                        ? "text-[#C69749]"
                        : "text-[#041E42]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-extrabold">Direct Employer</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        accountType === "DIRECT_EMPLOYER"
                          ? "text-slate-200"
                          : "text-slate-600"
                      }`}
                    >
                      I&apos;m hiring for my own organisation.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={switchTypeMutation.isPending}
                  onClick={() => {
                    if (accountType !== "RECRUITMENT_AGENCY") {
                      switchTypeMutation.mutate("RECRUITMENT_AGENCY");
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                    accountType === "RECRUITMENT_AGENCY"
                      ? "border-[#041E42] bg-[#041E42] text-white shadow-sm"
                      : "border-slate-200 bg-[#F6F7F9]/80 text-[#041E42] hover:border-[#041E42]"
                  }`}
                >
                  <Users
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      accountType === "RECRUITMENT_AGENCY"
                        ? "text-[#C69749]"
                        : "text-[#041E42]"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-extrabold">Recruitment Agency</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        accountType === "RECRUITMENT_AGENCY"
                          ? "text-slate-200"
                          : "text-slate-600"
                      }`}
                    >
                      I&apos;m hiring on behalf of a client.
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* 2. Your Details (Private Representative Contact) */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                    2. Your Details
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Representative contact details stay private by default on public listings
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#F6F7F9] px-3 py-1 text-[11px] font-bold text-slate-600">
                  <Lock className="h-3 w-3 text-[#C69749]" />
                  <span>Private Contact</span>
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={representativeName}
                    onChange={(e) => setRepresentativeName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    value={representativeJobTitle}
                    onChange={(e) => setRepresentativeJobTitle(e.target.value)}
                    placeholder="Example: HR Manager or Recruitment Consultant"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Work Email *
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      placeholder="Enter your work email and verify it with a code"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                    {isEmailVerified ? (
                      <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOtpModalOpen(true)}
                        disabled={!workEmail.includes("@")}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
                      >
                        <MailCheck className="h-4 w-4 text-[#C69749]" />
                        <span>Verify Email</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+919811122233"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Alternate Contact Number
                  </label>
                  <input
                    type="tel"
                    value={alternateContactNumber}
                    onChange={(e) => setAlternateContactNumber(e.target.value)}
                    placeholder="Enter a backup number (optional)"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
              </div>
            </section>

            {/* 3. Organisation Details & Logo */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                  3.{" "}
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "Agency Details"
                    : "Organisation Details"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Logo, website, and LinkedIn page are optional — you can skip all three and still create your profile
                </p>
              </div>

              {/* Organisation Logo Uploader */}
              <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-xs font-extrabold text-[#041E42]">
                    {profile?.logo_url ? (
                      <Image
                        src={profile.logo_url}
                        alt={organisationName || "Organisation Logo"}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#041E42]">
                      {accountType === "RECRUITMENT_AGENCY"
                        ? "Agency Logo (Optional)"
                        : "Company Logo (Optional)"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      PNG or JPG up to 2 MB
                    </p>
                  </div>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoFileChange(file);
                    e.target.value = "";
                  }}
                />

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <button
                    type="button"
                    disabled={logoUploadMutation.isPending}
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
                  >
                    {logoUploadMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5 text-[#C69749]" />
                    )}
                    <span>{profile?.logo_url ? "Replace Logo" : "Upload Logo"}</span>
                  </button>

                  {profile?.logo_url && (
                    <button
                      type="button"
                      disabled={logoRemoveMutation.isPending}
                      onClick={() => setConfirmLogoDeleteOpen(true)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove Logo</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency Name *"
                      : "Company Name *"}
                  </label>
                  <input
                    type="text"
                    value={organisationName}
                    onChange={(e) => setOrganisationName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency City *"
                      : "Company City *"}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru, Noida, Mumbai"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                {/* Polymorphic Field: Company Size (Employer) vs Recruitment Services (Agency) */}
                {accountType === "DIRECT_EMPLOYER" ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Company Size *
                    </label>
                    <select
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      <option value="">Choose an employee range</option>
                      {(
                        options?.company_size_options ?? [
                          "1–10",
                          "11–50",
                          "51–200",
                          "201–500",
                          "501–1,000",
                          "1,001+",
                        ]
                      ).map((sz) => (
                        <option key={sz} value={sz}>
                          {sz} employees
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Recruitment Services * (Select one or more)
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(
                        options?.recruitment_service_options ?? [
                          "Permanent Hiring",
                          "Contract Staffing",
                          "Bulk Hiring",
                          "Executive Search",
                          "Other",
                        ]
                      ).map((srv) => {
                        const active = recruitmentServices.includes(srv);
                        return (
                          <button
                            key={srv}
                            type="button"
                            onClick={() => toggleService(srv)}
                            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                              active
                                ? "bg-[#041E42] text-white"
                                : "bg-slate-200/80 text-slate-800 hover:bg-slate-300"
                            }`}
                          >
                            {srv}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency Website"
                      : "Company Website"}
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://yourcompany.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Agency LinkedIn Page"
                      : "Company LinkedIn Page"}
                  </label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/company/yourcompany"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
              </div>

              {/* Industry Selection (Single for Direct Employer, Multi for Agency) */}
              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700">
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "Industries Served * (Select one or more)"
                    : "Main Industry * (Select one)"}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(options?.industry_options ?? []).map((ind) => {
                    const active = industries.includes(ind);
                    return (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => toggleIndustry(ind)}
                        className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                          active
                            ? "bg-[#041E42] text-white"
                            : "bg-slate-200/80 text-slate-800 hover:bg-slate-300"
                        }`}
                      >
                        {ind}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700">
                  {accountType === "RECRUITMENT_AGENCY"
                    ? "About the Agency"
                    : "About the Company"}
                </label>
                <textarea
                  rows={3}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Describe your company culture, hiring focus, or client specializations..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-[#041E42]"
                />
              </div>
            </section>

            {/* 4. Optional Hiring Details */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                  4. Hiring Details (Optional)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Helps Works24 calibrate candidate recommendations for your workspace
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "Roles You Recruit For"
                      : "Roles You Usually Hire For"}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = roleInput.trim();
                          if (val && !usualRoles.includes(val)) {
                            setUsualRoles([...usualRoles, val]);
                          }
                          setRoleInput("");
                        }
                      }}
                      placeholder="e.g., Backend Engineer"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#041E42]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = roleInput.trim();
                        if (val && !usualRoles.includes(val)) {
                          setUsualRoles([...usualRoles, val]);
                        }
                        setRoleInput("");
                      }}
                      className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {usualRoles.map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1 text-xs font-extrabold text-white"
                      >
                        {r}
                        <button
                          type="button"
                          onClick={() =>
                            setUsualRoles(usualRoles.filter((x) => x !== r))
                          }
                          className="cursor-pointer text-white/80 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Hiring Locations (including Remote)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = locationInput.trim();
                          if (val && !hiringLocations.includes(val)) {
                            setHiringLocations([...hiringLocations, val]);
                          }
                          setLocationInput("");
                        }
                      }}
                      placeholder="e.g., Bengaluru, Remote"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#041E42]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = locationInput.trim();
                        if (val && !hiringLocations.includes(val)) {
                          setHiringLocations([...hiringLocations, val]);
                        }
                        setLocationInput("");
                      }}
                      className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {hiringLocations.map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#C69749] px-3 py-1 text-xs font-extrabold text-[#041E42]"
                      >
                        {loc}
                        <button
                          type="button"
                          onClick={() =>
                            setHiringLocations(
                              hiringLocations.filter((x) => x !== loc)
                            )
                          }
                          className="cursor-pointer text-[#041E42]/80 hover:text-red-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {accountType === "DIRECT_EMPLOYER" ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Planned Number of Hires
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={plannedHires}
                      onChange={(e) => setPlannedHires(e.target.value)}
                      placeholder="e.g., 15"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Recruiter Team Size
                    </label>
                    <input
                      type="text"
                      value={recruiterTeamSize}
                      onChange={(e) => setRecruiterTeamSize(e.target.value)}
                      placeholder="e.g., 11–25 recruiters"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* 5. Hiring Authorisation & Solid Save Buttons */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="rounded-xl bg-[#F6F7F9] p-4">
                <label className="flex items-start gap-2.5 text-xs font-extrabold text-[#041E42]">
                  <input
                    type="checkbox"
                    checked={isAuthorized}
                    onChange={(e) => setIsAuthorized(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
                  />
                  <span>
                    {accountType === "RECRUITMENT_AGENCY"
                      ? "I represent this agency and will only post jobs I’m authorised to recruit for. *"
                      : "I confirm that I’m authorised to hire for this company. *"}
                  </span>
                </label>
              </div>

              <label className="mt-4 flex items-start gap-2.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42]"
                />
                <span>
                  I agree to Works24&apos;s{" "}
                  <Link
                    href="/terms"
                    className="font-bold text-[#041E42] underline"
                  >
                    Terms of Use
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-bold text-[#041E42] underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:flex sm:justify-end">
                <button
                  type="button"
                  disabled={draftMutation.isPending || submitMutation.isPending}
                  onClick={() => draftMutation.mutate()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C69749] px-6 py-3 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {draftMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Save as Draft</span>
                </button>

                <button
                  type="button"
                  disabled={draftMutation.isPending || submitMutation.isPending}
                  onClick={() => submitMutation.mutate()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-7 py-3 text-xs font-extrabold text-white shadow-md shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] disabled:opacity-60 sm:w-auto sm:text-sm"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 text-[#C69749]" />
                  )}
                  <span>
                    {profile?.profile_status === "ACTIVE"
                      ? "Save Profile"
                      : "Create Hiring Profile"}
                  </span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Work Email OTP Modal */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        email={workEmail.trim()}
        purpose="verify_email"
        recipientName={representativeName}
        autoSendOnOpen={true}
        onClose={() => setOtpModalOpen(false)}
        onVerified={() => {
          setVerifiedEmailSnapshot(workEmail.trim().toLowerCase());
          setOtpModalOpen(false);
          setToast({
            type: "success",
            title: "Work Email Verified",
            message: "Your official work email is verified.",
          });
        }}
      />

      {/* Confirmed Logo Deletion Dialog */}
      {confirmLogoDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-[#041E42]">
              Remove Organisation Logo?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Your company monogram will be shown on job listings until you upload a new PNG or JPG logo.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmLogoDeleteOpen(false)}
                className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                Keep Logo
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLogoDeleteOpen(false);
                  logoRemoveMutation.mutate();
                }}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-red-700"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </EmployerShell>
  );
}