import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_THEME_ID, isThemeId } from '@/themes';
import { nameKey } from '@/utils';

interface ThemeState {
  /** Theme used before login / by users without a preference. */
  lastThemeId: string;
  /** nameKey(user) -> theme id */
  perUser: Record<string, string>;
  /** Saves the choice for `userName` (when logged in) and as the last used theme. */
  setTheme: (id: string, userName?: string | null) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      lastThemeId: DEFAULT_THEME_ID,
      perUser: {},
      setTheme: (id, userName) => {
        if (!isThemeId(id)) return;
        set((s) => ({
          lastThemeId: id,
          perUser: userName
            ? { ...s.perUser, [nameKey(userName)]: id }
            : s.perUser,
        }));
      },
    }),
    { name: 'lt:theme' }
  )
);

/** Resolves the active theme id for a user (or the anonymous visitor). */
export function resolveThemeId(
  state: Pick<ThemeState, 'lastThemeId' | 'perUser'>,
  userName?: string | null
) {
  const id =
    (userName && state.perUser[nameKey(userName)]) || state.lastThemeId;
  return isThemeId(id) ? id : DEFAULT_THEME_ID;
}
