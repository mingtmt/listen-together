import { useMemo } from 'react';
import {
  CUSTOM_PRESET_ID,
  EQ_FREQS,
  EQ_LABELS,
  EQ_MAX_DB,
  EQ_MIN_DB,
  EQ_PRESETS,
} from '@/core/audio/eqPresets';
import { useEqStore } from '@/stores/useEqStore';

export interface EqBand {
  freq: number;
  label: string;
  /** dB, -12..+12 */
  gain: number;
}

/**
 * 10-band equalizer + preamp. A per-listener LOCAL preference (persisted, not
 * synced with the room). Changes are applied smoothly to the audio graph.
 * `presetId` is 'custom' after a band was changed by hand.
 */
export function useEqualizer() {
  const enabled = useEqStore((s) => s.enabled);
  const setEnabled = useEqStore((s) => s.setEnabled);
  const gains = useEqStore((s) => s.gains);
  const setBandGain = useEqStore((s) => s.setBandGain);
  const preamp = useEqStore((s) => s.preamp);
  const setPreamp = useEqStore((s) => s.setPreamp);
  const presetId = useEqStore((s) => s.presetId);
  const applyPreset = useEqStore((s) => s.applyPreset);
  const reset = useEqStore((s) => s.reset);

  const bands = useMemo<EqBand[]>(
    () =>
      EQ_FREQS.map((freq, i) => ({
        freq,
        label: EQ_LABELS[i],
        gain: gains[i] ?? 0,
      })),
    [gains]
  );

  return {
    enabled,
    setEnabled,
    bands,
    /** Sets one band (index 0..9) in dB; switches presetId to 'custom'. */
    setBandGain,
    /** dB, -12..+12 */
    preamp,
    setPreamp,
    presets: EQ_PRESETS,
    presetId,
    applyPreset,
    /** Flat bands + 0 dB preamp. */
    reset,
    /** Slider range in dB. */
    minDb: EQ_MIN_DB,
    maxDb: EQ_MAX_DB,
    customPresetId: CUSTOM_PRESET_ID,
  };
}
