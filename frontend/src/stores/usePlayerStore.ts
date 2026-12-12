import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const DEFAULT_BPM = 120;
export const MIN_BPM = 40;
export const MAX_BPM = 220;

/** 'auto': beats come from real audio analysis when available. 'manual': always the BPM clock (setBpm / tapTempo). */
export type BpmSource = 'auto' | 'manual';

export interface TrackError {
  videoId: string;
  /** Vietnamese, ready to show. */
  message: string;
}

interface PlayerState {
  /** Seconds. Published by PlayerEngine at ~4Hz. */
  currentTime: number;
  duration: number;
  /** Tempo of the beat clock (detected tempo is written here in 'auto' mode). */
  bpm: number;
  bpmSource: BpmSource;
  /** Browser autoplay policy blocked audio: show a "tap to enable sound" prompt (see useAudioUnlock). */
  audioBlocked: boolean;
  /** Current track failed to load/play (cleared on the next track). */
  trackError: TrackError | null;
  setProgress: (currentTime: number, duration: number) => void;
  setBpm: (bpm: number) => void;
  setBpmSource: (source: BpmSource) => void;
  setAudioBlocked: (blocked: boolean) => void;
  setTrackError: (error: TrackError | null) => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      currentTime: 0,
      duration: 0,
      bpm: DEFAULT_BPM,
      bpmSource: 'auto',
      audioBlocked: false,
      trackError: null,
      setProgress: (currentTime, duration) => set({ currentTime, duration }),
      setBpm: (bpm) =>
        set({
          bpm: Math.round(Math.min(Math.max(bpm, MIN_BPM), MAX_BPM)),
        }),
      setBpmSource: (bpmSource) => set({ bpmSource }),
      setAudioBlocked: (audioBlocked) =>
        set((s) => (s.audioBlocked === audioBlocked ? s : { audioBlocked })),
      setTrackError: (trackError) => set({ trackError }),
    }),
    {
      name: 'lt:player',
      partialize: (s) => ({ bpm: s.bpm, bpmSource: s.bpmSource }),
    }
  )
);
