import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Spectrum visualizer settings of "Góc chill".
 *
 * `ChillSettings` (src/types) only knows `wallpaperId` + `sfx` and lives in the
 * room store, which this module may not change, so these two extra fields are
 * persisted in a tiny store of their own (localStorage key `lt:chill-viz`),
 * independent from the room store: it never breaks the typed contract and the
 * choice also survives room changes. Pure zustand, safe to import eagerly.
 */
export type VizStyle = 'bars' | 'ring' | 'wave' | 'off';

export interface VizStyleMeta {
  id: VizStyle;
  name: string;
  emoji: string;
  description: string;
}

export const VIZ_STYLES: readonly VizStyleMeta[] = [
  {
    id: 'bars',
    name: 'Cột lofi',
    emoji: '📊',
    description: 'Cột mềm phát sáng ở đáy màn hình.',
  },
  {
    id: 'ring',
    name: 'Vòng tròn',
    emoji: '⭕',
    description: 'Vòng sóng nhạc quanh đĩa nhạc đang phát.',
  },
  {
    id: 'wave',
    name: 'Sóng dao động',
    emoji: '〰️',
    description: 'Đường dạng sóng như máy hiện sóng.',
  },
  {
    id: 'off',
    name: 'Tắt',
    emoji: '🚫',
    description: 'Không hiển thị hình ảnh hóa âm nhạc.',
  },
] as const;

export const DEFAULT_VIZ: VizStyle = 'bars';

interface ChillVizState {
  style: VizStyle;
  /** Wallpapers react subtly to the audio (rain, aurora, fire, wind, neon...). */
  reactive: boolean;
  setStyle: (style: VizStyle) => void;
  setReactive: (reactive: boolean) => void;
}

export const useChillViz = create<ChillVizState>()(
  persist(
    (set) => ({
      style: DEFAULT_VIZ,
      reactive: true,
      setStyle: (style) => set({ style }),
      setReactive: (reactive) => set({ reactive }),
    }),
    {
      name: 'lt:chill-viz',
      partialize: (s) => ({ style: s.style, reactive: s.reactive }),
      // Unknown / old values fall back to the defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ChillVizState>;
        const style = VIZ_STYLES.some((v) => v.id === p.style)
          ? (p.style as VizStyle)
          : current.style;
        return {
          ...current,
          style,
          reactive:
            typeof p.reactive === 'boolean' ? p.reactive : current.reactive,
        };
      },
    }
  )
);
