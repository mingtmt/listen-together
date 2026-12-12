# Hướng dẫn viết theme (Theme authors guide)

A theme is a complete UI skin: layout, pages and styling. **Themes contain only presentation; all logic lives in core** (`@/core/hooks`, `@/stores`, `@/services`).

## Rules

- Work ONLY inside your own folder `src/themes/<id>/` (plus `src/experiences/` if you are the experiences agent). Never edit `src/core`, `src/stores`, `src/services`, `src/themes/index.ts`, `src/themes/types.ts` or other themes.
- No business logic, no direct `socket` / `fetch` / localStorage use: call hooks.
- UI language is Vietnamese.
- Must be responsive: phone (<640px), tablet (<1024px), desktop. Prefer Tailwind responsive utilities; use `useBreakpoint()` only when the layout structure differs.
- Never mount a second player. The global `PlayerEngine` (one `<audio>` element + Web Audio graph with equalizer and analyser, fed by the backend `/audio/:videoId` stream) lives at the app root, so music keeps playing across pages and theme switches. Use `usePlayerControls()`.
- `/login` is rendered WITHOUT your `Layout`; every other route is rendered inside it.

## Folder layout

```
src/themes/<id>/
  meta.ts      export const meta: ThemeMeta   (tiny, eagerly loaded; no CSS/components imports)
  index.tsx    export default ThemeDefinition ({ ...meta, Layout, pages })
  *.css        imported from index.tsx or components (code-split with the theme)
```

`_basic/` is a plain, complete reference implementation: read it to see how every hook is used. The placeholder `index.tsx` files spread `basicComponents` from it; replace that with your own `Layout` and `pages`.

## Contract (`src/themes/types.ts`)

```ts
interface ThemeMeta {
  id: string; name: string; description: string;
  preview: { background: string; accent: string; fontFamily: string }; // picker swatch
  fontsHref?: string; // Google Fonts css URL, injected by ThemeProvider (for all themes)
}
interface ThemeDefinition extends ThemeMeta {
  Layout: React.ComponentType<{ children: React.ReactNode }>; // shell + navigation + now-playing bar
  pages: { Login; Library; Playlists; PlaylistDetail; Rooms; Room; Settings: React.ComponentType };
}
```

Routes: `/login`, `/library`, `/playlists`, `/playlists/:id`, `/rooms`, `/room/:id` (read the id with `useParams()` and pass it to `useRoom`), `/settings` (must include a theme picker built with `useTheme()`). Use `react-router-dom` `Link` / `NavLink` for navigation.

## CSS scoping (mandatory)

`ThemeProvider` sets `document.documentElement.dataset.theme = '<id>'`. Theme CSS stays in the document after switching, so **every selector must be scoped** under `[data-theme='<id>']`, including `body`/`html`-level styles (`[data-theme='<id>'] body` or style your own root wrapper), `@keyframes` names (prefix them with the id), CSS variables and `@font-face`. Tailwind utility classes are global and safe to use. Do not edit `src/index.css`.

## Fonts

Set `fontsHref` (Google Fonts `css2?...&display=swap` URL) in `meta.ts`; use the families through your scoped CSS. The picker previews other themes with `preview.fontFamily`, so it must name a font from your `fontsHref`.

## Hooks (`import { ... } from '@/core/hooks'`)

| Hook | Returns |
| --- | --- |
| `useAuth()` | `{ user, isAuthenticated, isPending, error: string\|null, lockedUntil: number\|null, minPasscodeLength, login(name, passcode): Promise<boolean>, checkName(name): Promise<{exists, lockedUntil}>, logout() }`. After a successful login the router redirects by itself (to the originally requested URL, e.g. a room invite). |
| `useLockCountdown(lockedUntil)` | live text like `"59 phút 12 giây"` or `null` once expired. `formatRemaining(ms)` also exported. |
| `useLibrary(filter?: {text?, tag?, mood?, favoriteOnly?})` | `{ tracks, filtered, allTags, allMoods, isLoading, getTrack(id), previewUrl(url): Promise<TrackPreview>, saveTrack(preview, metadata?): Promise<LibraryTrack>, updateTrack(id, patch), toggleFavorite(id), removeTrack(id) }`. `previewUrl` throws `ServiceError('INVALID_URL')`; `preview.duplicate` is set when already saved; `saveTrack` throws `ServiceError('DUPLICATE')`. Helpers: `trackTitle(track)` (= customTitle \|\| title), `filterTracks`. |
| `usePlaylists()` | `{ playlists, isLoading, getPlaylist(id), tracksOf(id): LibraryTrack[], create({name, description?, cover?}), update(id, {name?, description?, cover?}), remove(id), addTrack(playlistId, trackId), removeTrack(playlistId, trackId), moveTrack(playlistId, from, to) }` |
| `useRooms()` | `{ rooms, isLoading, isError, refetch, createRoom(name) (creates, becomes owner, navigates), isCreating, createError: string\|null, joinRoom(code) (navigates), isMine(roomId) }` |
| `useRoom(roomId)` | Call ONCE in the Room page. Joins on mount, leaves on unmount. `{ roomId, roomName, roomOwner, isConnected, isOwner, canControl, memberCount: number\|null, mode, setMode, chill, setChill, setChillSfx, stage, setStage, loadPlaylist(playlistId): Promise<void>, addTrack(track): Promise<void> }` |
| `useRoomExperience()` | `{ mode, setMode, chill, setChill, setChillSfx(id, volume), stage, setStage }` (client-side state; reusable outside the room hook) |
| `usePlayerControls()` | `{ nowPlaying: QueueItem\|null, queue: QueueItem[], currentIdx, isPlaying, progress (0..100), currentTime, duration, volume (0..100), muted, loopMode ('none'\|'all'\|'one'), isShuffle, isInRoom, canControl, togglePlay, next, prev, seek(sec), seekPercent(0..100), forward10, rewind10, setVolume(0..100), toggleMute, toggleLoop, toggleShuffle, playIndex(i), removeIndex(i), clearQueue, playTracks(tracks), addTracks(tracks) }`. `QueueItem = { id (videoId), title, artist, thumbnail, track: LibraryTrack\|null }`. Room listeners have `canControl === false`: disable control buttons (volume/mute always work). |
| `useBeat({ continuous? })` | `{ beat, phase, energy, playing, bpm, setBpm, tapTempo, subscribe(cb), subscribeFrame(cb), bpmSource: 'auto'\|'manual', setBpmSource(src), real }`. With live audio and `bpmSource === 'auto'` (default) beats come from real onset detection (low-frequency spectral flux), `bpm` is the detected tempo and `energy` follows the real loudness (`real: true`). When there is no live audio (autoplay-blocked, loading) or the user set a tempo, it is simulated from the BPM. `setBpm`/`tapTempo` switch to `'manual'`; offer `setBpmSource('auto')` to go back. Re-renders per beat (per frame with `continuous: true`). |
| `useEqualizer()` | `{ enabled, setEnabled(b), bands: {freq, label, gain}[10], setBandGain(i, db), preamp, setPreamp(db), presets: {id, label, gains}[], presetId ('custom' after a manual band change), applyPreset(id), reset(), minDb, maxDb }`. Gains/preamp are -12..+12 dB. Local per-listener preference (persisted, never synced). Changes are applied smoothly; a soft limiter prevents clipping when boosting. |
| `useSpectrum({ bins?, minHz?, maxHz?, smoothing? })` | `{ subscribe(cb: (frame: SpectrumFrame) => void): () => void, getSpectrumFrame(): SpectrumFrame }`. `SpectrumFrame = { bins: Float32Array (0..1, `bins` log-spaced bands, default 32, 30Hz-16kHz), waveform?: Float32Array (128 pts, -1..1), bass, mid, treble, level (0..1), playing, real }`. Does NOT re-render React: subscribe inside an effect and draw to a canvas / set CSS variables. One shared loop runs only while there are subscribers and playback is active. When `real` is false (no live audio) the frame is a gentle fake derived from the beat clock, so visuals never look dead. The arrays are reused between frames: copy to keep. |
| `useAudioUnlock()` | `{ audioBlocked: boolean, unlockAudio(): Promise<boolean> }`. See "Audio unlock" below. |
| `useTheme()` | `{ themes: ThemeMeta[], themeId, theme, setTheme(id) }` (saved per user) |
| `useBreakpoint()` | `'mobile' \| 'tablet' \| 'desktop'` |
| `formatTime(sec)` | `"3:05"` / `"1:02:05"` |

`usePlayerControls()` additionally returns `trackError: string\|null` (Vietnamese message when the current track fails to load; the controlling client auto-skips after ~2.5s), `audioBlocked` and `unlockAudio` (same as `useAudioUnlock`).

Also exported: `thumbnailUrl(videoId)`, `ServiceError` (`.code`, `.message` in Vietnamese), constants `MOOD_SUGGESTIONS`, `PLAYLIST_COLORS`, `PLAYLIST_EMOJIS`. Types live in `@/types`.

## Embedding experiences in the Room page

```tsx
import { Suspense } from 'react';
import { StageView, ChillView, BeatFxLayer } from '@/experiences';

const { mode } = room; // from useRoom()
<div className='relative'>
  <Suspense fallback={null}>
    {mode === 'stage' && <StageView accent='#ff4fa3' palette={['#ff4fa3', '#ffe4f3']} />}
    {mode === 'chill' && <ChillView accent='#ff4fa3' />}
    {optionalFx && <BeatFxLayer accent='#ff4fa3' />}   {/* absolute inset-0, pointer-events-none */}
  </Suspense>
</div>
```

Props (all optional): `{ accent?: string; palette?: string[]; className?: string }`. They are lazy components: always wrap in `<Suspense>`. Provide a mode switcher (classic / stage / chill) with `room.setMode`, and for stage mode a BPM control (`useBeat().setBpm`, `tapTempo`). Chill sound/wallpaper pickers are owned by the experiences, not the theme.

## Audio unlock (mandatory)

Browsers block sound until the user interacts with the page, e.g. when a listener opens a room link that is already playing. When that happens `audioBlocked` becomes `true`. Every theme MUST render a visible prompt in the Room page (and ideally in `Layout`, so it shows on any page) while `audioBlocked` is true, whose click calls `unlockAudio()`:

```tsx
const { audioBlocked, unlockAudio } = useAudioUnlock();
{audioBlocked && <button onClick={() => void unlockAudio()}>Bấm để bật âm thanh</button>}
```

`unlockAudio()` resumes the AudioContext, starts playback if the room is playing and asks the room for the current time (re-sync). Any click / key / touch anywhere also unlocks automatically, so the prompt disappears by itself. While blocked, `useSpectrum` frames have `real: false` and `useBeat().real` is false (fallback visuals).

## Equalizer and spectrum placement

- Equalizer: a panel in `Settings` (always) and a collapsible panel / popover on the Room page (e.g. a button near the now-playing controls). Needs: on/off toggle, preset `<select>`, preamp slider, 10 band sliders (-12..+12 dB, vertical on desktop is fine; horizontal list is OK on phones), reset. `_basic/EqPanel.tsx` is the reference.
- Spectrum: the Room page hero (behind or under the cover art), the now-playing bar (small, 12-16 bins) and stage/chill backdrops. Use `useSpectrum` inside a canvas effect and unsubscribe on cleanup (`_basic/SpectrumBars.tsx`). Use `bass`/`mid`/`treble`/`level` for cheap CSS-variable driven glows. Dim or hide it when `frame.real` is false if a fake animation would look wrong in your theme.
- Show `trackError` somewhere visible (toast / banner) in the Room page and now-playing bar.
- Tempo: the stage BPM control should offer an "auto/manual" toggle (`bpmSource` / `setBpmSource`) next to BPM and Tap.
