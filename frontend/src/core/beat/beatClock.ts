import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import type { BeatSnapshot } from '@/types';

/**
 * Simulated beat clock. YouTube audio cannot be analysed, so beats come from a
 * BPM (usePlayerStore.bpm). Position advances only while the queue is playing
 * and resets when the track changes. The rAF loop runs only while something
 * is subscribed.
 */

type Listener = (snapshot: BeatSnapshot) => void;

const beatListeners = new Set<Listener>();
const frameListeners = new Set<Listener>();

let position = 0; // in beats
let lastBeat = -1;
let lastFrame = 0;
let raf = 0;

export function getBeatSnapshot(): BeatSnapshot {
  const { bpm } = usePlayerStore.getState();
  const { isPlaying, playlist } = useRoomStore.getState();
  const playing = isPlaying && playlist.length > 0;
  const beat = Math.floor(position);
  const phase = position - beat;
  const accent = beat % 4 === 0 ? 1 : 0.75;
  const energy = playing ? accent * (1 - phase) ** 2 : 0;
  return { beat, phase, bpm, energy, playing };
}

function tick(now: number) {
  const dt = Math.max(0, Math.min((now - lastFrame) / 1000, 0.25));
  lastFrame = now;

  const before = getBeatSnapshot();
  if (before.playing) position += (dt * before.bpm) / 60;

  const snapshot = getBeatSnapshot();
  if (snapshot.playing && snapshot.beat > lastBeat) {
    lastBeat = snapshot.beat;
    beatListeners.forEach((l) => l(snapshot));
  }
  frameListeners.forEach((l) => l(snapshot));

  raf = requestAnimationFrame(tick);
}

function subscribe(set: Set<Listener>, listener: Listener) {
  set.add(listener);
  if (!raf) {
    lastFrame = performance.now();
    raf = requestAnimationFrame(tick);
  }
  return () => {
    set.delete(listener);
    if (beatListeners.size + frameListeners.size === 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Called once per beat while playing. Returns an unsubscribe function. */
export const subscribeBeat = (listener: Listener) =>
  subscribe(beatListeners, listener);

/** Called on every animation frame (for canvas / WebGL). Returns an unsubscribe function. */
export const subscribeFrame = (listener: Listener) =>
  subscribe(frameListeners, listener);

const taps: number[] = [];

/** Call on each tap; sets the BPM from the recent tap intervals and aligns the beat to the tap. */
export function tapTempo() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
  taps.push(now);
  if (taps.length > 6) taps.shift();
  if (taps.length >= 2) {
    const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    usePlayerStore.getState().setBpm(60000 / avg);
  }
  position = Math.floor(position) + 1;
}

// A new track starts on beat 0.
useRoomStore.subscribe((state, prev) => {
  if (
    state.playlist[state.currentIdx]?.id !== prev.playlist[prev.currentIdx]?.id
  ) {
    position = 0;
    lastBeat = -1;
  }
});
