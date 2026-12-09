import type { User } from '@/types';
import { nameKey } from '@/utils';
import { ServiceError } from './errors';
import { readJson, writeJson } from './storage';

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

/**
 * Async on purpose: the localStorage implementation below can be swapped for a
 * REST implementation without touching stores/hooks/themes.
 */
export interface AuthService {
  /** Logs in; registers the name on first use. Throws ServiceError. */
  login(name: string, passcode: string): Promise<LoginResult>;
  status(name: string): Promise<NameStatus>;
}

interface StoredUser {
  name: string;
  hash: string;
  createdAt: string;
  failedAttempts: number;
  lockedUntil: number | null;
}

const USERS_KEY = 'lt:users';

const loadUsers = () => readJson<Record<string, StoredUser>>(USERS_KEY, {});

/** SHA-256(salt = name) as hex. Needs a secure context (https or localhost). */
async function hashPasscode(name: string, passcode: string) {
  const data = new TextEncoder().encode(`${nameKey(name)}:${passcode}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
}

const toUser = (u: StoredUser): User => ({
  name: u.name,
  createdAt: u.createdAt,
});

const localAuthService: AuthService = {
  async status(name) {
    const stored = loadUsers()[nameKey(name)];
    const lockedUntil =
      stored?.lockedUntil && stored.lockedUntil > Date.now()
        ? stored.lockedUntil
        : null;
    return { exists: !!stored, lockedUntil };
  },

  async login(rawName, passcode) {
    const name = rawName.trim();
    if (!name) throw new ServiceError('INVALID_NAME', 'Vui lòng nhập tên');

    const users = loadUsers();
    const key = nameKey(name);
    const stored = users[key];

    if (!stored) {
      if (passcode.length < MIN_PASSCODE_LENGTH) {
        throw new ServiceError(
          'PASSCODE_TOO_SHORT',
          `Mã bí mật cần ít nhất ${MIN_PASSCODE_LENGTH} ký tự`
        );
      }
      const created: StoredUser = {
        name,
        hash: await hashPasscode(name, passcode),
        createdAt: new Date().toISOString(),
        failedAttempts: 0,
        lockedUntil: null,
      };
      writeJson(USERS_KEY, { ...users, [key]: created });
      return { user: toUser(created), isNew: true };
    }

    if (stored.lockedUntil && stored.lockedUntil > Date.now()) {
      throw new ServiceError('LOCKED', 'Tên này đang bị khoá tạm thời', {
        lockedUntil: stored.lockedUntil,
      });
    }

    if ((await hashPasscode(name, passcode)) !== stored.hash) {
      const failedAttempts = stored.failedAttempts + 1;
      const locked = failedAttempts >= MAX_FAILED_ATTEMPTS;
      const lockedUntil = locked ? Date.now() + LOCK_DURATION_MS : null;
      writeJson(USERS_KEY, {
        ...users,
        [key]: {
          ...stored,
          failedAttempts: locked ? 0 : failedAttempts,
          lockedUntil,
        },
      });
      if (locked && lockedUntil) {
        throw new ServiceError(
          'LOCKED',
          'Nhập sai quá nhiều lần, tên này bị khoá 1 giờ',
          { lockedUntil }
        );
      }
      const attemptsLeft = MAX_FAILED_ATTEMPTS - failedAttempts;
      throw new ServiceError(
        'WRONG_PASSCODE',
        `Sai mã bí mật, còn ${attemptsLeft} lần thử`,
        { attemptsLeft }
      );
    }

    const ok: StoredUser = { ...stored, failedAttempts: 0, lockedUntil: null };
    writeJson(USERS_KEY, { ...users, [key]: ok });
    return { user: toUser(ok), isNew: false };
  },
};

export const authService: AuthService = localAuthService;
