import { meta as haru2000 } from './haru2000/meta';
import { meta as soulquest } from './soulquest/meta';
import { meta as suongsom } from './suongsom/meta';
import { meta as vinylnoir } from './vinylnoir/meta';
import type { ThemeDefinition, ThemeMeta } from './types';

interface ThemeEntry {
  meta: ThemeMeta;
  /** Dynamic import: each theme (JS + CSS) is its own chunk. */
  load: () => Promise<{ default: ThemeDefinition }>;
}

const entries: ThemeEntry[] = [
  { meta: haru2000, load: () => import('./haru2000') },
  { meta: soulquest, load: () => import('./soulquest') },
  { meta: vinylnoir, load: () => import('./vinylnoir') },
  { meta: suongsom, load: () => import('./suongsom') },
];

export const themeList: ThemeMeta[] = entries.map((e) => e.meta);

export const DEFAULT_THEME_ID = entries[0].meta.id;

export const isThemeId = (id: string | null | undefined): id is string =>
  entries.some((e) => e.meta.id === id);

const cache = new Map<string, Promise<ThemeDefinition>>();

/** Loads a theme once; the same promise is returned on every call (safe for `use()`). */
export function loadTheme(id: string): Promise<ThemeDefinition> {
  const entry = entries.find((e) => e.meta.id === id) ?? entries[0];
  let promise = cache.get(entry.meta.id);
  if (!promise) {
    promise = entry.load().then((m) => m.default);
    cache.set(entry.meta.id, promise);
  }
  return promise;
}
