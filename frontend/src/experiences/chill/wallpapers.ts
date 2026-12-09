import type { WallpaperFactory } from './draw';
import { aurora, lofiRoom, rainWindow } from './wallpapersA';
import { fireplace, neonCity, oceanSunset, sakura } from './wallpapersB';

export type { WallpaperFrame, WallpaperRuntime, WallpaperFactory } from './draw';

/** wallpaper id -> procedural renderer (ids match catalogue.ts). */
export const WALLPAPER_FACTORIES: Record<string, WallpaperFactory> = {
  'rain-window': rainWindow,
  'lofi-room': lofiRoom,
  aurora,
  'ocean-sunset': oceanSunset,
  fireplace,
  sakura,
  'neon-city': neonCity,
};
