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

## Audio reactivity (real spectrum)
All experiences read the live audio of the Web Audio graph through `useSpectrum` (`getSpectrumFrame()` /
`subscribe`, no React state per frame) and the beat clock (`real` beats = onset detection). When the
audio is not live (autoplay blocked, loading, manual BPM) `frame.real === false` is a gentle fake derived
from the beat clock, so every visual keeps moving softly. Reduced motion lowers every amplitude.

## StageView ("Sân khấu")
- three.js WebGL (no react-three-fiber). Own chunk, loaded only in stage mode.
- LED wall with the current thumbnail + scrolling title (ticker along the top), truss, 12 moving beams
  (+ reflections), lasers, haze, confetti, a crowd of ~72 avatars. The current user is in front with an
  initials badge. Optional `members?: { name: string }[]` adds named avatars (max 12).
- Spectrum (32 bands, 20 on mobile):
  - 3D LED columns along the front of the platform (instanced, mirrored: bass in the middle, highs on the
    edges, 64 / 40 columns, palette gradient, segment look in the shader) with falling peak caps;
  - the same bands as LED rows on the wall texture (a 32x1 `DataTexture` read by the wall shader, in the band
    under the cover / title);
  - floor grid glow follows the bass (a brightness wave runs outwards) and a little the mids.
- Lights: beam intensity = beat punch + mid + the band of "its" column; beam colors drift to white with the
  treble; sweep speed follows the mids; flares grow with the treble. Lasers flash on every (real) beat
  (downbeats stronger) even when the bar-level gate is closed. Haze density / size / flow follow the level.
  Confetti fires on strong bass hits (seeded per track + hit index; with the fake fallback it keeps the old
  downbeat trigger). Crowd jump height follows the bass; the camera FOV kicks on bass hits.
- Camera: slow orbit; on a (seeded) downbeat it may hard-cut to another angle (unchanged). Overlay (top right):
  `stage.fxIntensity` slider, camera auto / fixed (drag to rotate in fixed), fullscreen.
- Renders only while playing and the tab / element is visible (fades out ~2 s after pause then stops).
  DPR capped (1.75 desktop, 1.25 touch), adaptive pixel ratio, fewer lights / crowd / bars on mobile.
  Falls back to a CSS-only view without WebGL2.

## ChillView ("Góc chill")
- 7 procedural canvas wallpapers (`WALLPAPERS`), persisted with `setChill({ wallpaperId })`.
- 9 synthesized Web Audio ambiences (`SFX`), persisted with `setChillSfx(id, volume)`.
  Audio starts after the first user gesture (a hint chip is shown if volumes were saved);
  the `AudioContext` is closed on unmount. Thunder also flashes the screen (not with reduced motion).
- Spectrum visualizer (tab "Phổ nhạc" of the panel), style persisted: `bars` (soft glowing lofi bars along
  the bottom), `ring` (radial bars around the spinning disc of the now-playing card), `wave` (oscilloscope
  of the waveform with auto gain), `off`. Metadata: `VIZ_STYLES`.
  `ChillSettings` (src/types) has no field for it and cannot change here, so the style and the
  "wallpaper reacts to the music" switch live in their own persisted zustand store
  (`useChillViz`, localStorage key `lt:chill-viz`) instead of being smuggled through `setChill` with a cast.
- Wallpapers receive `frame.audio` (`level`, `bass`, `mid`, `treble`, 16 `bins`, smoothed): rain speed /
  alpha and bokeh brightness follow the level, the laptop on the lofi desk shows the real spectrum,
  aurora time runs faster with the mids, ocean swell follows the bass, fire flickers / spawns more with the
  bass, sakura wind gusts with the treble, neon signs / windows flicker on the beat (smooth, no flicker with
  reduced motion).
- LIVE badge, clock, now-playing card, collapsible panel (wallpaper thumbnails, mixer, visualizer), usable
  on phones.

## BeatFxLayer
- Seeded (track + bar + beat) so every client sees the same effect choices; strength follows
  `stage.fxIntensity` (0 disables it), the beat energy and the loudness. Effects: see `BEAT_FX`.
- Real audio: strong bass onsets fire ring / zoom punch / shake, treble spikes fire chroma / glitch (picked
  with an RNG seeded by track + hit index, with per-effect cooldowns), and recent bass / treble hits bias the
  weights of the beat-grid picks. The loudness drives a "breathing" vignette (CSS opacity / scale only).
  Nothing audio-triggered happens when `frame.real` is false.
- Flash-class effects are limited to 3 / s and soft (never pure white, low alpha); audio hits go through the
  same limiter. `prefers-reduced-motion`: only gentle pulses (rings, vignette, light leak, fading words)
  and a halved breathing vignette.
- The layer's own transform is driven by CSS variables `--fx-shake-x`, `--fx-shake-y`,
  `--fx-zoom`, `--fx-hue` (set on the layer root, `[data-beat-fx]`).

## Metadata exports (eager, tiny)
`WALLPAPERS`, `SFX`, `DEFAULT_WALLPAPER_ID`, `BEAT_FX`, `VIZ_STYLES`, `DEFAULT_VIZ`, the `useChillViz` store
(`style`, `setStyle`, `reactive`, `setReactive`; pure zustand) plus the types `WallpaperMeta`, `SfxMeta`,
`BeatFxMeta`, `VizStyle`, `VizStyleMeta`, `StageViewProps`, `StageMember`.

## Layout
`stage/` (scene, shaders, textures, view), `chill/` (wallpapers, synth, sfx engine, spectrum visualizers,
viz store, panel, view),
`fx/` (effects catalogue, engine, layer), `shared/` (seeded RNG, color, hooks). The top-level
`StageView.tsx`, `ChillView.tsx`, `BeatFxLayer.tsx` only re-export the default components.
