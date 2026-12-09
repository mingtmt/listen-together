import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const DEFAULT_BPM = 120;
export const MIN_BPM = 40;
export const MAX_BPM = 220;

interface PlayerState {
  /** Seconds. Published by PlayerEngine at ~4Hz. */
  currentTime: number;
  duration: number;
  /** Tempo used for the simulated beat (see useBeat). */
  bpm: number;
  setProgress: (currentTime: number, duration: number) => void;
  setBpm: (bpm: number) => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      currentTime: 0,
      duration: 0,
      bpm: DEFAULT_BPM,
      setProgress: (currentTime, duration) => set({ currentTime, duration }),
      setBpm: (bpm) =>
        set({
          bpm: Math.round(Math.min(Math.max(bpm, MIN_BPM), MAX_BPM)),
        }),
    }),
    { name: 'lt:player', partialize: (s) => ({ bpm: s.bpm }) }
  )
);
