import { useCallback } from 'react';
import { themeList } from '@/themes';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/useAuthStore';
import { resolveThemeId, useThemeStore } from '@/stores/useThemeStore';

/** Active theme id for the current user (or the last used theme before login). */
export function useThemeId() {
  const userName = useAuthStore((s) => s.user?.name);
  return useThemeStore((s) => resolveThemeId(s, userName));
}

export function useTheme() {
  const themeId = useThemeId();
  const userName = useAuthStore((s) => s.user?.name);
  const setThemeInStore = useThemeStore((s) => s.setTheme);

  const setTheme = useCallback(
    (id: string) => {
      setThemeInStore(id, userName);
      // Saved on the server too so the theme follows the user to other devices.
      if (userName) {
        authService.setTheme(id).catch((err) => {
          console.warn('Could not save theme preference', err);
        });
      }
    },
    [setThemeInStore, userName]
  );

  return {
    /** All registered themes (metadata only), for the picker. */
    themes: themeList,
    themeId,
    /** Metadata of the active theme. */
    theme: themeList.find((t) => t.id === themeId) ?? themeList[0],
    /** Switches theme instantly; saved per user. Music keeps playing. */
    setTheme,
  };
}
