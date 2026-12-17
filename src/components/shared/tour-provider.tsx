"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Compass, X } from "lucide-react";
import { apiRequest } from "@/lib/api/client";
import {
  findTourForRoute,
  type TourDefinition,
  type TourStep,
} from "@/lib/tours/registry";
import type { TourStateMap, TourStatus } from "@/types/auth";

interface TourContextValue {
  activeTour: TourDefinition | null;
  startTour: (tourId?: string) => void;
  hasTourForCurrentPage: boolean;
}

const TourContext = createContext<TourContextValue>({
  activeTour: null,
  startTour: () => {},
  hasTourForCurrentPage: false,
});

export function useWorks24Tour() {
  return useContext(TourContext);
}

interface TourProviderProps {
  realm: "platform" | "admin";
  toursEnabled?: boolean;
  tourStates?: TourStateMap;
  children: React.ReactNode;
}

const STORAGE_PREFIX = "w24_tour_";

export function TourProvider({
  realm,
  toursEnabled = true,
  tourStates = {},
  children,
}: TourProviderProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [activeTour, setActiveTour] = useState<TourDefinition | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [localStates, setLocalStates] = useState<TourStateMap>(tourStates);
  const [localEnabled, setLocalEnabled] = useState(toursEnabled);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setLocalStates(tourStates);
  }, [tourStates]);

  useEffect(() => {
    setLocalEnabled(toursEnabled);
  }, [toursEnabled]);

  const routeTour = useMemo(
    () => findTourForRoute(pathname, realm),
    [pathname, realm]
  );

  const persistTourStatus = useCallback(
    async (tourId: string, status: TourStatus, lastStep: number) => {
      setLocalStates((prev) => ({
        ...prev,
        [tourId]: { status, last_step: lastStep, updated_at: new Date().toISOString() },
      }));
      if (typeof window !== "undefined") {
        localStorage.setItem(`${STORAGE_PREFIX}${realm}_${tourId}`, status);
      }
      const endpoint =
        realm === "admin"
          ? `/admin/auth/tours/${encodeURIComponent(tourId)}`
          : `/platform/auth/tours/${encodeURIComponent(tourId)}`;
      try {
        await apiRequest(endpoint, {
          method: "PATCH",
          body: { status, last_step: lastStep },
          realm,
        });
      } catch {
        // local state + localStorage keep UX smooth even if offline
      }
    },
    [realm]
  );

  const disableAllTours = useCallback(async () => {
    setLocalEnabled(false);
    setActiveTour(null);
    if (typeof window !== "undefined") {
      localStorage.setItem(`${STORAGE_PREFIX}${realm}_enabled`, "false");
    }
    const endpoint =
      realm === "admin"
        ? "/admin/auth/tours-preferences"
        : "/platform/auth/tours-preferences";
    try {
      await apiRequest(endpoint, {
        method: "PATCH",
        body: { tours_enabled: false },
        realm,
      });
    } catch {
      // ignore network failure
    }
  }, [realm]);

  // Auto-launch tour once per route when enabled and not yet completed/skipped
  useEffect(() => {
    if (!mounted || !routeTour || !localEnabled || activeTour) return;
    const localDisabled =
      typeof window !== "undefined" &&
      localStorage.getItem(`${STORAGE_PREFIX}${realm}_enabled`) === "false";
    if (localDisabled) return;

    const localDone =
      typeof window !== "undefined"
        ? localStorage.getItem(`${STORAGE_PREFIX}${realm}_${routeTour.id}`)
        : null;
    const serverStatus = localStates[routeTour.id]?.status;

    if (
      localDone === "COMPLETED" ||
      localDone === "SKIPPED" ||
      serverStatus === "COMPLETED" ||
      serverStatus === "SKIPPED"
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setActiveTour(routeTour);
      setStepIndex(0);
    }, 600);
    return () => clearTimeout(timer);
  }, [mounted, routeTour, localEnabled, localStates, activeTour, realm]);

  const currentStep: TourStep | null =
    activeTour?.steps[stepIndex] ?? null;

  // Measure target element & auto-scroll
  useEffect(() => {
    if (!activeTour || !currentStep) {
      setTargetRect(null);
      return;
    }

    const updateRect = () => {
      const el = document.querySelector(currentStep.target) as HTMLElement | null;
      if (!el) {
        setTargetRect(null);
        return;
      }
      setTargetRect(el.getBoundingClientRect());
    };

    const el = document.querySelector(currentStep.target) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    }
    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [activeTour, currentStep]);

  const closeAndMark = useCallback(
    (status: "COMPLETED" | "SKIPPED") => {
      if (!activeTour) return;
      const tourId = activeTour.id;
      const idx = stepIndex;
      setActiveTour(null);
      void persistTourStatus(tourId, status, idx);
    },
    [activeTour, stepIndex, persistTourStatus]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (!activeTour) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAndMark("SKIPPED");
      if (e.key === "ArrowRight") {
        if (stepIndex < activeTour.steps.length - 1) setStepIndex((i) => i + 1);
        else closeAndMark("COMPLETED");
      }
      if (e.key === "ArrowLeft" && stepIndex > 0) setStepIndex((i) => i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTour, stepIndex, closeAndMark]);

  const startTour = useCallback(() => {
    if (!routeTour) return;
    setActiveTour(routeTour);
    setStepIndex(0);
  }, [routeTour]);

  const popoverStyle = useMemo<React.CSSProperties>(() => {
    if (!targetRect || typeof window === "undefined") {
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    }
    const width = 320;
    const pad = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = targetRect.bottom + pad;
    let left = targetRect.left;

    if (currentStep?.placement === "right" && targetRect.right + width + pad < vw) {
      top = Math.min(Math.max(16, targetRect.top), vh - 220);
      left = targetRect.right + pad;
    } else if (top + 200 > vh) {
      top = Math.max(16, targetRect.top - 190);
    }
    left = Math.min(Math.max(16, left), vw - width - 16);
    return { top, left, width };
  }, [targetRect, currentStep?.placement]);

  return (
    <TourContext.Provider
      value={{ activeTour, startTour, hasTourForCurrentPage: Boolean(routeTour) }}
    >
      {children}

      {mounted &&
        activeTour &&
        currentStep &&
        createPortal(
          <div className="fixed inset-0 z-[130]" role="dialog" aria-modal="true">
            {/* Dark Backdrop */}
            <div
              className="fixed inset-0 bg-[#041E42]/55 backdrop-blur-[1px]"
              onClick={() => closeAndMark("SKIPPED")}
            />

            {/* Spotlight Cutout Ring */}
            {targetRect && (
              <div
                style={{
                  top: Math.max(4, targetRect.top - 6),
                  left: Math.max(4, targetRect.left - 6),
                  width: targetRect.width + 12,
                  height: targetRect.height + 12,
                }}
                className="pointer-events-none fixed rounded-xl border-2 border-[#C69749] bg-transparent shadow-[0_0_0_9999px_rgba(4,30,66,0.45)] transition-all duration-250"
              />
            )}

            {/* Popover Card */}
            <div
              style={popoverStyle}
              className="fixed z-[131] w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#C69749] bg-white p-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                  <Compass className="h-3.5 w-3.5" />
                  <span>
                    Step {stepIndex + 1} of {activeTour.steps.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => closeAndMark("SKIPPED")}
                  aria-label="Close tour"
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#041E42]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <h3 className="mt-2 text-base font-semibold text-[#041E42]">
                {currentStep.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {currentStep.description}
              </p>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => closeAndMark("SKIPPED")}
                    className="cursor-pointer font-medium text-slate-500 hover:text-[#041E42]"
                  >
                    Skip tour
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={disableAllTours}
                    className="cursor-pointer font-medium text-slate-500 hover:text-red-600"
                  >
                    Skip all
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIndex((i) => i - 1)}
                      className="inline-flex h-8 cursor-pointer items-center gap-0.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-[#041E42] hover:bg-slate-50"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (stepIndex < activeTour.steps.length - 1) {
                        setStepIndex((i) => i + 1);
                      } else {
                        closeAndMark("COMPLETED");
                      }
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-0.5 rounded-lg bg-[#041E42] px-3 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    <span>
                      {stepIndex < activeTour.steps.length - 1 ? "Next" : "Done"}
                    </span>
                    {stepIndex < activeTour.steps.length - 1 && (
                      <ChevronRight className="h-3.5 w-3.5 text-[#C69749]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </TourContext.Provider>
  );
}

export function ReplayTourButton() {
  const { startTour, hasTourForCurrentPage } = useWorks24Tour();
  if (!hasTourForCurrentPage) return null;
  return (
    <button
      type="button"
      onClick={() => startTour()}
      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]"
    >
      <Compass className="h-3.5 w-3.5 text-[#B28336]" />
      <span className="hidden sm:inline">Tour</span>
    </button>
  );
}