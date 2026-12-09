import { useEffect, type ReactNode } from 'react';
import { themeList } from '@/themes';
import { useThemeId } from './hooks/useTheme';

/**
 * Sets `<html data-theme="<id>">` (themes scope their CSS under it) and makes
 * sure every theme's Google Fonts stylesheet is present (font files are only
 * downloaded once a font is actually used, so the picker can preview them).
 */
export default function ThemeProvider({ children }: { children: ReactNode }) {
  const themeId = useThemeId();

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  useEffect(() => {
    for (const { id, fontsHref } of themeList) {
      const linkId = `theme-fonts-${id}`;
      if (!fontsHref || document.getElementById(linkId)) continue;
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = fontsHref;
      document.head.appendChild(link);
    }
  }, []);

  return children;
}
