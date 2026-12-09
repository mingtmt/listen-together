# Room experiences

Three lazy-loaded components for the Room page. Each takes `ExperienceProps`
(`accent?`, `palette?`, `className?`), reads player / room / beat state by itself
(`@/core/hooks`) and must be rendered inside `<Suspense>`.

```tsx
import { Suspense } from 'react';
import { StageView, ChillView, BeatFxLayer } from '@/experiences';

<div className='relative min-h-[420px]'>
  <Suspense fallback={null}>
    {mode === 'stage' && (
      <StageView accent='#ff4fa3' palette={['#ff4fa3', '#ffe4f3']} members={[{ name: 'Lan' }]} />
    )}
    {mode === 'chill' && <ChillView accent='#ff4fa3' />}
    {fx && <BeatFxLayer accent='#ff4fa3' />}  {/* absolute inset-0, pointer-events-none */}
  </Suspense>
</div>
```

The parent decides the size: `StageView` / `ChillView` fill 100% width and height
(`min-h-[420px]`, `rounded-xl`, `overflow-hidden`), so give the container a height.
`BeatFxLayer` is an overlay: put it in a `relative` parent, over the content.

## StageView ("Sân khấu")
- three.js WebGL (no react-three-fiber). Own chunk (~590 kB, ~150 kB gzip), loaded only in stage mode.
- LED wall with the current thumbnail + scrolling title, truss, 12 moving beams (+ reflections), lasers,
  haze, confetti, a crowd of ~72 avatars. The current user is in front with an initials badge.
  Optional `members?: { name: string }[]` adds named avatars (max 12) to the crowd.
- Camera: slow orbit; on a (seeded) downbeat it may hard-cut to another angle. Overlay (top right):
  `stage.fxIntensity` slider, camera auto / fixed (drag to rotate in fixed), fullscreen.
- Renders only while playing and the tab / element is visible (fades out ~2 s after pause then stops).
  DPR capped (1.75 desktop, 1.25 touch), adaptive pixel ratio, fewer lights / crowd on mobile.
  Falls back to a CSS-only view without WebGL2.

## ChillView ("Góc chill")
- 7 procedural canvas wallpapers (`WALLPAPERS`), persisted with `setChill({ wallpaperId })`.
- 9 synthesized Web Audio ambiences (`SFX`), persisted with `setChillSfx(id, volume)`.
  Audio starts after the first user gesture (a hint chip is shown if volumes were saved);
  the `AudioContext` is closed on unmount. Thunder also flashes the screen (not with reduced motion).
- LIVE badge, clock, now-playing card, BPM-driven visualizer bars, collapsible
  panel (wallpaper thumbnails + mixer), usable on phones.

## BeatFxLayer
- Seeded (track + bar + beat) so every client sees the same effects; strength follows
  `stage.fxIntensity` (0 disables it) and the beat energy. Effects: see `BEAT_FX`.
- Flash-class effects are limited to 3 / s and soft (never pure white, low alpha).
  `prefers-reduced-motion`: only gentle pulses (rings, vignette, light leak, fading words).
- The layer's own transform is driven by CSS variables `--fx-shake-x`, `--fx-shake-y`,
  `--fx-zoom`, `--fx-hue` (set on the layer root, `[data-beat-fx]`).

## Metadata exports (eager, tiny)
`WALLPAPERS`, `SFX`, `DEFAULT_WALLPAPER_ID`, `BEAT_FX` plus the types `WallpaperMeta`, `SfxMeta`,
`BeatFxMeta`, `StageViewProps`, `StageMember`.

## Layout
`stage/` (scene, shaders, textures, view), `chill/` (wallpapers, synth, sfx engine, panel, view),
`fx/` (effects catalogue, engine, layer), `shared/` (seeded RNG, color, hooks). The top-level
`StageView.tsx`, `ChillView.tsx`, `BeatFxLayer.tsx` only re-export the default components.
