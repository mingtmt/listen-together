import { useEffect, useState } from 'react';
import {
  getBeatSnapshot,
  subscribeBeat,
  subscribeFrame,
  tapTempo,
} from '@/core/beat/beatClock';
import { usePlayerStore } from '@/stores/usePlayerStore';

export { getBeatSnapshot, subscribeBeat, subscribeFrame, tapTempo };

/**
 * Simulated beat (BPM based; YouTube audio can't be analysed).
 *
 * By default the component re-renders once per beat, so `phase`/`energy` are
 * the values at the moment of the beat (phase ~ 0, energy ~ 1). Pass
 * `{ continuous: true }` to re-render every animation frame instead. For heavy
 * effects (canvas/WebGL) don't re-render: use `subscribeFrame` / `subscribeBeat`
 * inside an effect, or read `getBeatSnapshot()` inside your own rAF loop.
 */
export function useBeat({ continuous = false }: { continuous?: boolean } = {}) {
  const bpm = usePlayerStore((s) => s.bpm);
  const setBpm = usePlayerStore((s) => s.setBpm);
  const [snapshot, setSnapshot] = useState(getBeatSnapshot);

  useEffect(
    () => (continuous ? subscribeFrame : subscribeBeat)(setSnapshot),
    [continuous]
  );

  return {
    beat: snapshot.beat,
    phase: snapshot.phase,
    energy: snapshot.energy,
    playing: snapshot.playing,
    bpm,
    setBpm,
    tapTempo,
    /** cb(snapshot) once per beat. Returns unsubscribe. */
    subscribe: subscribeBeat,
    /** cb(snapshot) every animation frame. Returns unsubscribe. */
    subscribeFrame,
  };
}
