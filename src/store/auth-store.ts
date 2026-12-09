import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  AdminUser,
  CompanyWorkspaceItem,
  PlatformPortal,
  PlatformUser,
} from "@/types/auth";

export const TOKEN_STORAGE_KEYS = {
  PLATFORM_ACCESS: "w24_platform_access",
  PLATFORM_REFRESH: "w24_platform_refresh",
  ADMIN_ACCESS: "w24_admin_access",
  ADMIN_REFRESH: "w24_admin_refresh",
} as const;

interface AuthState {
  platformAccessToken: string | null;
  platformRefreshToken: string | null;
  platformUser: PlatformUser | null;
  activePortal: PlatformPortal;
  activeCompanyId: string | null;

  adminAccessToken: string | null;
  adminRefreshToken: string | null;
  adminUser: AdminUser | null;

  setPlatformSession: (params: {
    accessToken: string;
    refreshToken: string;
    user: PlatformUser;
    primaryPortal?: PlatformPortal;
    activeCompanyId?: string | null;
  }) => void;
  updatePlatformTokens: (accessToken: string, refreshToken: string) => void;
  setPlatformUser: (user: PlatformUser) => void;
  setActivePortal: (portal: PlatformPortal) => void;
  setActiveCompanyId: (companyId: string | null) => void;
  setActiveCompany: (companyId: string | null) => void;
  clearPlatformSession: () => void;

  setAdminSession: (params: {
    accessToken: string;
    refreshToken: string;
    admin: AdminUser;
  }) => void;
  updateAdminTokens: (accessToken: string, refreshToken: string) => void;
  clearAdminSession: () => void;

  getActiveCompany: () => CompanyWorkspaceItem | null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      platformAccessToken: null,
      platformRefreshToken: null,
      platformUser: null,
      activePortal: "CANDIDATE",
      activeCompanyId: null,

      adminAccessToken: null,
      adminRefreshToken: null,
      adminUser: null,

      setPlatformSession: ({
        accessToken,
        refreshToken,
        user,
        primaryPortal,
        activeCompanyId,
      }) => {
        if (typeof window !== "undefined") {
          localStorage.setItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS, accessToken);
          localStorage.setItem(TOKEN_STORAGE_KEYS.PLATFORM_REFRESH, refreshToken);
        }
        const companies = user.companies ?? [];
        const resolvedPortal: PlatformPortal =
          primaryPortal ??
          user.primary_portal ??
          (companies.length > 0 ? "EMPLOYER" : "CANDIDATE");

        const candidateCompanyId =
          activeCompanyId ?? user.active_company_id ?? get().activeCompanyId;
        const stillValid = companies.some((c) => c.company_id === candidateCompanyId);

        set({
          platformAccessToken: accessToken,
          platformRefreshToken: refreshToken,
          platformUser: { ...user, companies },
          activePortal: resolvedPortal,
          activeCompanyId: stillValid
            ? candidateCompanyId
            : companies[0]?.company_id ?? null,
        });
      },

      updatePlatformTokens: (accessToken, refreshToken) => {
        if (typeof window !== "undefined") {
          localStorage.setItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS, accessToken);
          localStorage.setItem(TOKEN_STORAGE_KEYS.PLATFORM_REFRESH, refreshToken);
        }
        set({
          platformAccessToken: accessToken,
          platformRefreshToken: refreshToken,
        });
      },

      setPlatformUser: (user) => {
        const companies = user.companies ?? [];
        const currentActive = get().activeCompanyId;
        const stillValid = companies.some((c) => c.company_id === currentActive);
        set({
          platformUser: { ...user, companies },
          activeCompanyId: stillValid
            ? currentActive
            : user.active_company_id ?? companies[0]?.company_id ?? null,
        });
      },

      setActivePortal: (portal) => {
        set({ activePortal: portal });
      },

      setActiveCompanyId: (companyId) => {
        if (!companyId) {
          set({ activeCompanyId: null });
          return;
        }
        const companies = get().platformUser?.companies ?? [];
        if (companies.some((c) => c.company_id === companyId)) {
          set({ activeCompanyId: companyId });
        }
      },

      setActiveCompany: (companyId) => {
        get().setActiveCompanyId(companyId);
      },

      clearPlatformSession: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS);
          localStorage.removeItem(TOKEN_STORAGE_KEYS.PLATFORM_REFRESH);
        }
        set({
          platformAccessToken: null,
          platformRefreshToken: null,
          platformUser: null,
          activePortal: "CANDIDATE",
          activeCompanyId: null,
        });
      },

      setAdminSession: ({ accessToken, refreshToken, admin }) => {
        if (typeof window !== "undefined") {
          localStorage.setItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS, accessToken);
          localStorage.setItem(TOKEN_STORAGE_KEYS.ADMIN_REFRESH, refreshToken);
        }
        set({
          adminAccessToken: accessToken,
          adminRefreshToken: refreshToken,
          adminUser: admin,
        });
      },

      updateAdminTokens: (accessToken, refreshToken) => {
        if (typeof window !== "undefined") {
          localStorage.setItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS, accessToken);
          localStorage.setItem(TOKEN_STORAGE_KEYS.ADMIN_REFRESH, refreshToken);
        }
        set({
          adminAccessToken: accessToken,
          adminRefreshToken: refreshToken,
        });
      },

      clearAdminSession: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS);
          localStorage.removeItem(TOKEN_STORAGE_KEYS.ADMIN_REFRESH);
        }
        set({
          adminAccessToken: null,
          adminRefreshToken: null,
          adminUser: null,
        });
      },

      getActiveCompany: () => {
        const { platformUser, activeCompanyId } = get();
        if (!platformUser?.companies?.length) return null;
        return (
          platformUser.companies.find((c) => c.company_id === activeCompanyId) ??
          platformUser.companies[0]
        );
      },
    }),
    {
      name: "w24_master_auth_state",
      storage: createJSONStorage(() => localStorage),
    }
  )
);