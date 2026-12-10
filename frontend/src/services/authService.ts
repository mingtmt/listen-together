import type { User } from '@/types';
import axiosClient from '@/api/axiosClient';
import { ServiceError } from './errors';

export const MIN_PASSCODE_LENGTH = 4;
export const MAX_FAILED_ATTEMPTS = 6;
export const LOCK_DURATION_MS = 60 * 60 * 1000;

export interface LoginResult {
  user: User;
  /** True when this login registered a new name. */
  isNew: boolean;
}

export interface NameStatus {
  exists: boolean;
  /** Epoch ms when the lock ends, or null when the name is not locked. */
  lockedUntil: number | null;
}

interface LoginResponse extends LoginResult {
  token: string;
}

/** REST implementation: the server hashes passcodes and enforces the lock. */
const restAuthService = {
  async status(name: string): Promise<NameStatus> {
    if (!name.trim()) return { exists: false, lockedUntil: null };
    try {
      return await axiosClient.get<NameStatus, NameStatus>('/auth/status', {
        params: { name: name.trim() },
      });
    } catch {
      // Only a hint for the login form; the login call reports real errors.
      return { exists: false, lockedUntil: null };
    }
  },

  async login(rawName: string, passcode: string): Promise<LoginResponse> {
    const name = rawName.trim();
    if (!name) throw new ServiceError('INVALID_NAME', 'Vui lòng nhập tên');
    return axiosClient.post<LoginResponse, LoginResponse>('/auth/login', {
      name,
      passcode,
    });
  },

  /** Ends the server session; failures are ignored (the token just expires). */
  async logout() {
    await axiosClient.post('/auth/logout').catch(() => undefined);
  },

  async setTheme(themeId: string): Promise<User> {
    return axiosClient.patch<User, User>('/me/preferences', { themeId });
  },
};

export const authService = restAuthService;
