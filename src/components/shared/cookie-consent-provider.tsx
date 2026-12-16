"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CookieConsentBanner } from "@/components/shared/cookie-consent-banner";
import { CookiePreferencesModal } from "@/components/shared/cookie-preferences-modal";
import {
  DEFAULT_CONSENT_CATEGORIES,
  readStoredConsent,
  writeStoredConsent,
  type CookieConsentCategories,
} from "@/lib/utils/cookie-consent";

interface CookieConsentContextValue {
  hydrated: boolean;
  hasDecided: boolean;
  consent: CookieConsentCategories;
  isModalOpen: boolean;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (
    next: Omit<CookieConsentCategories, "necessary">
  ) => void;
  openPreferences: () => void;
  closePreferences: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(
  null
);

export function CookieConsentProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [hasDecided, setHasDecided] = useState(false);
  const [consent, setConsent] = useState<CookieConsentCategories>(
    DEFAULT_CONSENT_CATEGORIES
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const stored = readStoredConsent();
    if (stored && stored.decided) {
      setConsent(stored.categories);
      setHasDecided(true);
    }
    setHydrated(true);
  }, []);

  const acceptAll = useCallback(() => {
    const saved = writeStoredConsent({
      functional: true,
      analytics: true,
      marketing: true,
    });
    setConsent(saved.categories);
    setHasDecided(true);
    setIsModalOpen(false);
  }, []);

  const rejectNonEssential = useCallback(() => {
    const saved = writeStoredConsent({
      functional: false,
      analytics: false,
      marketing: false,
    });
    setConsent(saved.categories);
    setHasDecided(true);
    setIsModalOpen(false);
  }, []);

  const savePreferences = useCallback(
    (next: Omit<CookieConsentCategories, "necessary">) => {
      const saved = writeStoredConsent(next);
      setConsent(saved.categories);
      setHasDecided(true);
      setIsModalOpen(false);
    },
    []
  );

  const openPreferences = useCallback(() => setIsModalOpen(true), []);
  const closePreferences = useCallback(() => setIsModalOpen(false), []);

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      hydrated,
      hasDecided,
      consent,
      isModalOpen,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      openPreferences,
      closePreferences,
    }),
    [
      hydrated,
      hasDecided,
      consent,
      isModalOpen,
      acceptAll,
      rejectNonEssential,
      savePreferences,
      openPreferences,
      closePreferences,
    ]
  );

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <CookieConsentBanner />
      </Suspense>
      <CookiePreferencesModal />
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error(
      "useCookieConsent must be used within a CookieConsentProvider"
    );
  }
  return ctx;
}