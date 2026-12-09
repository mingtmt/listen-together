# Hướng dẫn viết theme (Theme authors guide)

A theme is a complete UI skin: layout, pages and styling. **Themes contain only presentation; all logic lives in core** (`@/core/hooks`, `@/stores`, `@/services`).

## Rules

- Work ONLY inside your own folder `src/themes/<id>/` (plus `src/experiences/` if you are the experiences agent). Never edit `src/core`, `src/stores`, `src/services`, `src/themes/index.ts`, `src/themes/types.ts` or other themes.
- No business logic, no direct `socket` / `fetch` / localStorage use: call hooks.
- UI language is Vietnamese.
- Must be responsive: phone (<640px), tablet (<1024px), desktop. Prefer Tailwind responsive utilities; use `useBreakpoint()` only when the layout structure differs.
- Never mount a second player. The global `PlayerEngine` (hidden YouTube iframe) lives at the app root, so music keeps playing across pages and theme switches. Use `usePlayerControls()`.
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
| `useBeat({ continuous? })` | `{ beat, phase, energy, playing, bpm, setBpm, tapTempo, subscribe(cb), subscribeFrame(cb) }`. Simulated beat from a BPM (YouTube audio can't be analysed). Re-renders per beat (per frame with `continuous: true`). |
| `useTheme()` | `{ themes: ThemeMeta[], themeId, theme, setTheme(id) }` (saved per user) |
| `useBreakpoint()` | `'mobile' \| 'tablet' \| 'desktop'` |
| `formatTime(sec)` | `"3:05"` / `"1:02:05"` |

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
