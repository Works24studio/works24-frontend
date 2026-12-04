"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  UserCheck,
  UserCircle2,
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { platformAuthApi } from "@/lib/api/auth";

export function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    platformUser,
    platformRefreshToken,
    clearPlatformSession,
  } = useAuthStore();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isCandidate = Boolean(
    platformUser?.global_roles?.includes("CANDIDATE")
  );
  const hasEmployer = Boolean(platformUser?.companies?.length);

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      if (platformRefreshToken) {
        await platformAuthApi.logout(platformRefreshToken);
      }
    } finally {
      clearPlatformSession();
      router.push("/");
    }
  };

  return (
    <header className="relative z-30 w-full bg-transparent">
      <div className="mx-auto flex h-24 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: High-Visibility Works24 Logo */}
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-xl py-1 transition-transform duration-150 hover:scale-[1.02] focus:outline-none"
          aria-label="Works24 Home"
        >
          <Image
            src="/images/logo.png"
            alt="Works24"
            width={190}
            height={58}
            className="h-11 w-auto object-contain drop-shadow-[0_1px_2px_rgba(4,30,66,0.12)] sm:h-14"
            priority
          />
        </Link>

        {/* Centre: Intentionally Empty */}
        <div className="flex-1" />

        {/* Right: Solid Login / Register Dropdown */}
        <div className="relative" ref={dropdownRef}>
          {platformUser ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#041E42] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#041E42]/15 transition hover:bg-[#0A2E5C] sm:text-sm"
              >
                <UserCircle2 className="h-4 w-4 text-[#C69749]" />
                <span className="max-w-[130px] truncate sm:max-w-[170px]">
                  {platformUser.full_name || platformUser.email}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#C69749] transition-transform duration-150 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-64 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-xs font-bold text-[#041E42]">
                      {platformUser.full_name || "Works24 Account"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {platformUser.email}
                    </p>
                  </div>

                  {isCandidate && (
                    <Link
                      href="/candidate/home"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-[#041E42] transition hover:bg-slate-100"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#C69749]" />
                      <span>Job Seeker Dashboard</span>
                    </Link>
                  )}

                  {hasEmployer && (
                    <Link
                      href="/employer/jobs"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-[#041E42] transition hover:bg-slate-100"
                    >
                      <Briefcase className="h-4 w-4 text-[#C69749]" />
                      <span>Employer Workspace</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-3 text-xs font-bold tracking-wide text-white shadow-md shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] active:scale-[0.99] sm:px-6 sm:text-sm"
              >
                <span>Login / Register</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#C69749] transition-transform duration-150 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-3 w-80 origin-top-right rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl shadow-slate-900/15"
                >
                  {/* Option 1: Job Seeker */}
                  <div className="rounded-xl bg-slate-50/70 p-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-white">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-extrabold text-[#041E42]">
                          Job Seeker
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                          Search verified roles, sync CV &amp; track applications
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <Link
                            href="/login"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center rounded-lg bg-[#041E42] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#0A2E5C]"
                          >
                            Login
                          </Link>
                          <Link
                            href="/register/candidate"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center rounded-lg bg-[#C69749] px-3 py-2 text-xs font-bold text-[#041E42] shadow-2xs transition hover:bg-[#B28336]"
                          >
                            Register
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="my-2 h-px bg-slate-100" />

                  {/* Option 2: Employer / Recruitment Agency */}
                  <div className="rounded-xl bg-[#FBF7F0] p-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C69749] text-[#041E42]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-extrabold text-[#041E42]">
                          Employer
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                          Post jobs &amp; hire verified talent across India
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <Link
                            href="/login?role=employer"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center rounded-lg bg-[#041E42] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#0A2E5C]"
                          >
                            Login
                          </Link>
                          <Link
                            href="/register/employer"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-center rounded-lg bg-[#C69749] px-3 py-2 text-xs font-bold text-[#041E42] shadow-2xs transition hover:bg-[#B28336]"
                          >
                            Register
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}