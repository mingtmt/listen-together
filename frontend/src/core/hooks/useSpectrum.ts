import { useMemo } from 'react';
import {
  createSpectrumView,
  type SpectrumOptions,
} from '@/core/audio/spectrum';
import type { SpectrumFrame } from '@/types';

export type { SpectrumFrame, SpectrumOptions };

/**
 * Real audio spectrum without re-rendering React. Use inside an effect:
 *
 *   const spectrum = useSpectrum({ bins: 48 });
 *   useEffect(() => spectrum.subscribe((frame) => draw(frame)), [spectrum]);
 *
 * One shared rAF loop serves every subscriber; it only runs while there are
 * subscribers and the queue is playing (bars fall to zero, then it stops).
 * `frame.real === false` means no live audio (autoplay-blocked / loading): the
 * frame is then a gentle fake derived from the beat clock so visuals never look
 * dead. The arrays inside a frame are reused: do not keep references.
 * `getSpectrumFrame()` pulls the current frame (for your own rAF loop).
 */
export function useSpectrum({
  bins,
  minHz,
  maxHz,
  smoothing,
}: SpectrumOptions = {}) {
  return useMemo(() => {
    const view = createSpectrumView({ bins, minHz, maxHz, smoothing });
    return {
      subscribe: (cb: (frame: SpectrumFrame) => void) => view.subscribe(cb),
      getSpectrumFrame: () => view.get(),
    };
  }, [bins, minHz, maxHz, smoothing]);
}
