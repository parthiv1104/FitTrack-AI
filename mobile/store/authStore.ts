import { create } from "zustand";

import { authApi } from "../services/api";
import { tokenStorage } from "../services/storage";
import { AuthUser, OnboardingPayload } from "../types/auth";

interface AuthState {
  user: AuthUser | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, fullName: string, password: string) => Promise<AuthUser>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,
  isAuthenticated: false,

  hydrate: async () => {
    try {
      const access = await tokenStorage.getAccessToken();
      if (!access) {
        set({ user: null, isAuthenticated: false, isHydrated: true });
        return;
      }
      const user = await authApi.getMe();
      set({ user, isAuthenticated: true, isHydrated: true });
    } catch {
      await tokenStorage.clearTokens();
      set({ user: null, isAuthenticated: false, isHydrated: true });
    }
  },

  login: async (email, password) => {
    const data = await authApi.login({ email, password });
    await tokenStorage.saveTokens(data.access, data.refresh);
    set({ user: data.user, isAuthenticated: true });
    return data.user;
  },

  register: async (email, fullName, password) => {
    const data = await authApi.register({ email, full_name: fullName, password });
    await tokenStorage.saveTokens(data.access, data.refresh);
    set({ user: data.user, isAuthenticated: true });
    return data.user;
  },

  completeOnboarding: async (payload) => {
    const user = await authApi.submitOnboarding(payload);
    set({ user, isAuthenticated: true });
    return user;
  },

  refreshUser: async () => {
    const user = await authApi.getMe();
    set({ user, isAuthenticated: true });
  },

  logout: async () => {
    try {
      const refresh = await tokenStorage.getRefreshToken();
      if (refresh) {
        await authApi.logout(refresh);
      }
    } catch {
      // Clear local session even if server logout fails offline
    } finally {
      await tokenStorage.clearTokens();
      set({ user: null, isAuthenticated: false });
    }
  },
}));
