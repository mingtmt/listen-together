import { useEffect, useMemo, useRef } from 'react';
import { useRoomExperience, useSpectrum } from '@/core/hooks';
import { subscribeBeat } from '@/core/beat/beatClock';
import { useRoomStore } from '@/stores/useRoomStore';
import type { ExperienceProps } from '../types';
import { resolvePalette, rgba } from '../shared/color';
import { isLowPower, useReducedMotion } from '../shared/hooks';
import { BeatFxEngine } from './engine';

/**
 * JIZURA-style random beat effects overlay. Absolutely positioned over its
 * parent, never intercepts pointer events. Effects are chosen on each beat with
 * a seeded RNG (track + bar + beat); intensity follows `stage.fxIntensity`.
 * Real audio drives the rest: bass onsets -> zoom / shake / ring, treble spikes
 * -> chroma / glitch, loudness -> a breathing vignette.
 */
export default function BeatFxLayer({
  accent = '#f43f5e',
  palette,
  className = '',
}: ExperienceProps) {
  const { stage } = useRoomExperience();
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const breathRef = useRef<HTMLDivElement>(null);
  const spectrum = useSpectrum({ bins: 4 });
  const engineRef = useRef<BeatFxEngine | null>(null);
  const pal = useMemo(() => resolvePalette(accent, palette), [accent, palette]);

  const optsRef = useRef({
    palette: pal,
    intensity: stage.fxIntensity,
    reduced,
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const filterEl = filterRef.current;
    if (!root || !canvas || !filterEl) return;
    const engine = new BeatFxEngine(
      root,
      canvas,
      filterEl,
      () => {
        const s = useRoomStore.getState();
        const item = s.playlist[s.currentIdx];
        return { id: item?.id ?? '', title: item?.title ?? '' };
      },
      { ...optsRef.current, lowPower: isLowPower() },
      breathRef.current
    );
    engineRef.current = engine;
    const off = subscribeBeat((snap) => engine.onBeat(snap));
    const offAudio = spectrum.subscribe((frame) =>
      engine.onAudio(frame, performance.now())
    );
    return () => {
      off();
      offAudio();
      engine.dispose();
      engineRef.current = null;
    };
  }, [spectrum]);

  useEffect(() => {
    optsRef.current = { palette: pal, intensity: stage.fxIntensity, reduced };
    engineRef.current?.setOptions({
      palette: pal,
      intensity: stage.fxIntensity,
      reduced,
    });
  }, [pal, stage.fxIntensity, reduced]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      data-beat-fx=''
      className={`pointer-events-none absolute inset-0 z-30 overflow-hidden ${className}`}
      style={{
        transform:
          'translate3d(var(--fx-shake-x,0px),var(--fx-shake-y,0px),0) scale(var(--fx-zoom,1))',
        willChange: 'transform',
      }}
    >
      <div ref={filterRef} className='absolute inset-0' />
      <div
        ref={breathRef}
        className='absolute inset-0'
        style={{
          opacity: 0,
          willChange: 'opacity, transform',
          background: `radial-gradient(ellipse at 50% 50%, transparent 52%, rgba(0,0,0,.55) 100%), radial-gradient(ellipse at 50% 50%, transparent 60%, ${rgba(pal[0], 0.2)} 100%)`,
        }}
      />
      <canvas ref={canvasRef} className='absolute inset-0 size-full' />
    </div>
  );
}
