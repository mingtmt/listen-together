import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sessionBridge } from '@/api/session';
import { authService, type LoginResult } from '@/services/authService';
import { importLegacyData } from '@/services/legacyImport';
import type { User } from '@/types';
import { useThemeStore } from './useThemeStore';

interface AuthState {
  /** Persisted session. null = logged out. */
  user: User | null;
  /** Bearer token of the server session. */
  token: string | null;
  /** Throws ServiceError (WRONG_PASSCODE, LOCKED, ...). */
  login: (name: string, passcode: string) => Promise<LoginResult>;
  logout: () => void;
}

/** Applies the theme saved on the server to this device. */
function applyServerTheme(user: User) {
  const themeId = user.preferences?.themeId;
  if (themeId) useThemeStore.getState().setTheme(themeId, user.name);
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      login: async (name, passcode) => {
        const { token, user, isNew } = await authService.login(name, passcode);
        // Token first: the import below and SessionSync need it.
        set({ token });
        await importLegacyData(user.name);
        applyServerTheme(user);
        set({ user });
        return { user, isNew };
      },
      logout: () => {
        if (get().token) void authService.logout();
        set({ user: null, token: null });
      },
    }),
    {
      name: 'lt:session',
      version: 1,
      // Sessions from the localStorage-only version have no server token.
      migrate: () => ({ user: null, token: null }),
      partialize: (s) => ({ user: s.user, token: s.token }),
    }
  )
);

sessionBridge.register({
  getToken: () => useAuthStore.getState().token,
  onUnauthorized: () => {
    if (useAuthStore.getState().user) {
      useAuthStore.setState({ user: null, token: null });
    }
  },
});
