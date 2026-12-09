import type { ComponentType, ReactNode } from 'react';

/** Cheap, eagerly-loaded theme description (no components, no CSS). */
export interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  /** Used by the theme picker swatches. */
  preview: { background: string; accent: string; fontFamily: string };
  /** Google Fonts css URL; injected by ThemeProvider. */
  fontsHref?: string;
}

export interface ThemePages {
  Login: ComponentType;
  Library: ComponentType;
  Playlists: ComponentType;
  PlaylistDetail: ComponentType;
  Rooms: ComponentType;
  Room: ComponentType;
  Settings: ComponentType;
}

/** THE THEME CONTRACT: default export of `src/themes/<id>/index.tsx`. */
export interface ThemeDefinition extends ThemeMeta {
  /** App shell (navigation + now-playing bar/widget). Not used for the Login page. */
  Layout: ComponentType<{ children: ReactNode }>;
  pages: ThemePages;
}
