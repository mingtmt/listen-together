import { lazy } from 'react';

export type { ExperienceProps, StageMember, StageViewProps } from './types';

/*
 * Lazy so heavy experience code (3D, audio...) is only downloaded when a room
 * actually uses it. Consumers must render them inside <Suspense>.
 * Each file must keep a default export of a component taking ExperienceProps.
 */
export const StageView = lazy(() => import('./StageView'));
export const ChillView = lazy(() => import('./ChillView'));
export const BeatFxLayer = lazy(() => import('./BeatFxLayer'));

/*
 * Lightweight metadata (no heavy code): lets themes list the wallpapers,
 * ambient sounds and beat effects without loading the lazy chunks.
 */
export {
  WALLPAPERS,
  SFX,
  DEFAULT_WALLPAPER_ID,
  type WallpaperMeta,
  type SfxMeta,
} from './chill/catalogue';
export { BEAT_FX, type BeatFxMeta } from './fx/catalogue';
export {
  VIZ_STYLES,
  DEFAULT_VIZ,
  useChillViz,
  type VizStyle,
  type VizStyleMeta,
} from './chill/vizStore';
