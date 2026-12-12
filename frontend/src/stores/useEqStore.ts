import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CUSTOM_PRESET_ID,
  EQ_MAX_DB,
  EQ_MIN_DB,
  EQ_PRESETS,
} from '@/core/audio/eqPresets';

const BANDS = 10;
const clampDb = (db: number) =>
  Number.isFinite(db) ? Math.min(Math.max(db, EQ_MIN_DB), EQ_MAX_DB) : 0;

interface EqState {
  enabled: boolean;
  /** dB, -12..+12 */
  preamp: number;
  /** 10 gains in dB, -12..+12 */
  gains: number[];
  /** A preset id from EQ_PRESETS, or 'custom' once a band was changed by hand. */
  presetId: string;

  setEnabled: (enabled: boolean) => void;
  setPreamp: (db: number) => void;
  setBandGain: (index: number, db: number) => void;
  applyPreset: (id: string) => void;
  /** Flat bands, 0 dB preamp (keeps `enabled`). */
  reset: () => void;
}

const flat = () => new Array<number>(BANDS).fill(0);

/**
 * Equalizer settings: a per-listener LOCAL preference (never synced through the
 * room). Persisted in localStorage; applied by core/audio/audioEngine.
 */
export const useEqStore = create<EqState>()(
  persist(
    (set) => ({
      enabled: true,
      preamp: 0,
      gains: flat(),
      presetId: 'flat',

      setEnabled: (enabled) => set({ enabled }),
      setPreamp: (db) => set({ preamp: clampDb(db) }),
      setBandGain: (index, db) =>
        set((s) => {
          if (index < 0 || index >= BANDS) return s;
          const gains = s.gains.slice();
          gains[index] = clampDb(db);
          return { gains, presetId: CUSTOM_PRESET_ID };
        }),
      applyPreset: (id) => {
        const preset = EQ_PRESETS.find((p) => p.id === id);
        if (preset) set({ gains: preset.gains.slice(), presetId: preset.id });
      },
      reset: () => set({ gains: flat(), preamp: 0, presetId: 'flat' }),
    }),
    {
      name: 'lt:eq',
      partialize: (s) => ({
        enabled: s.enabled,
        preamp: s.preamp,
        gains: s.gains,
        presetId: s.presetId,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<EqState>;
        const gains =
          Array.isArray(p.gains) && p.gains.length === BANDS
            ? p.gains.map((g) => clampDb(Number(g)))
            : current.gains;
        return {
          ...current,
          enabled: typeof p.enabled === 'boolean' ? p.enabled : current.enabled,
          preamp: clampDb(Number(p.preamp ?? 0)),
          gains,
          presetId: typeof p.presetId === 'string' ? p.presetId : 'flat',
        };
      },
    }
  )
);
