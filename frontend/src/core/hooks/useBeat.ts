import { useEffect, useState } from 'react';
import {
  getBeatSnapshot,
  setManualBpm,
  subscribeBeat,
  subscribeFrame,
  tapTempo,
} from '@/core/beat/beatClock';
import { usePlayerStore } from '@/stores/usePlayerStore';

export { getBeatSnapshot, subscribeBeat, subscribeFrame, tapTempo };

/**
 * Beat of the music. With live audio and `bpmSource === 'auto'` (default) the
 * beats come from real onset detection on the audio and `energy` follows the
 * real loudness (`real: true`); otherwise (autoplay-blocked, loading, or the
 * user set a manual tempo) it is simulated from the BPM.
 *
 * By default the component re-renders once per beat, so `phase`/`energy` are
 * the values at the moment of the beat (phase ~ 0, energy ~ 1). Pass
 * `{ continuous: true }` to re-render every animation frame instead. For heavy
 * effects (canvas/WebGL) don't re-render: use `subscribeFrame` / `subscribeBeat`
 * inside an effect, or read `getBeatSnapshot()` inside your own rAF loop.
 *
 * `setBpm` / `tapTempo` switch to manual tempo (`bpmSource: 'manual'`);
 * `setBpmSource('auto')` goes back to audio detection.
 */
export function useBeat({ continuous = false }: { continuous?: boolean } = {}) {
  const bpm = usePlayerStore((s) => s.bpm);
  const bpmSource = usePlayerStore((s) => s.bpmSource);
  const setBpmSource = usePlayerStore((s) => s.setBpmSource);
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
    setBpm: setManualBpm,
    tapTempo,
    /** cb(snapshot) once per beat. Returns unsubscribe. */
    subscribe: subscribeBeat,
    /** cb(snapshot) every animation frame. Returns unsubscribe. */
    subscribeFrame,
    /** 'auto': detected from the audio when possible. 'manual': BPM set by setBpm / tapTempo. */
    bpmSource,
    setBpmSource,
    /** True when the current snapshot is driven by real audio analysis. */
    real: snapshot.real,
  };
}
