import { useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { useRoomStore } from '@/stores/useRoomStore';
import {
  authService,
  MIN_PASSCODE_LENGTH,
  type NameStatus,
} from '@/services/authService';
import { errorMessage, ServiceError } from '@/services/errors';

/**
 * Auth state + actions. After a successful `login` the route guard redirects
 * to the originally requested URL (or /library) by itself.
 */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const loginAction = useAuthStore((s) => s.login);
  const logoutAction = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Epoch ms when the name's lock ends (set after a LOCKED error), else null. */
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);

  return {
    user,
    isAuthenticated: !!user,
    isPending,
    /** Vietnamese message of the last failed login, or null. */
    error,
    lockedUntil,
    minPasscodeLength: MIN_PASSCODE_LENGTH,

    /** Logs in, or registers when the name is new. Resolves `true` on success; failures set `error`. */
    login: async (name: string, passcode: string): Promise<boolean> => {
      setIsPending(true);
      setError(null);
      setLockedUntil(null);
      try {
        await loginAction(name, passcode);
        return true;
      } catch (err) {
        setError(errorMessage(err, 'Không thể đăng nhập'));
        if (err instanceof ServiceError && err.code === 'LOCKED') {
          setLockedUntil(err.lockedUntil ?? null);
        }
        return false;
      } finally {
        setIsPending(false);
      }
    },

    /** Whether `name` is registered and/or locked (to adapt the login form). */
    checkName: (name: string): Promise<NameStatus> => authService.status(name),

    logout: () => {
      useRoomStore.getState().resetRoom();
      navigate('/login', { replace: true });
      logoutAction();
    },
  };
}

/** "59 phút 12 giây" style remaining time for a lock. */
export function formatRemaining(lockedUntil: number, now = Date.now()) {
  const total = Math.max(0, Math.ceil((lockedUntil - now) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m} phút ${s} giây` : `${s} giây`;
}

const subscribeSecond = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};

/** Live remaining-lock text ("59 phút 12 giây"), or null once expired / not locked. */
export function useLockCountdown(lockedUntil: number | null) {
  return useSyncExternalStore(subscribeSecond, () =>
    lockedUntil && lockedUntil > Date.now()
      ? formatRemaining(lockedUntil)
      : null
  );
}
