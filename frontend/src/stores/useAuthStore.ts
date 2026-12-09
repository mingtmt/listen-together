import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService, type LoginResult } from '@/services/authService';
import type { User } from '@/types';

interface AuthState {
  /** Persisted session. null = logged out. */
  user: User | null;
  /** Throws ServiceError (WRONG_PASSCODE, LOCKED, ...). */
  login: (name: string, passcode: string) => Promise<LoginResult>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: async (name, passcode) => {
        const result = await authService.login(name, passcode);
        set({ user: result.user });
        return result;
      },
      logout: () => set({ user: null }),
    }),
    { name: 'lt:session' }
  )
);
