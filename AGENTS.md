# Listen Together

Web app where people join a room and listen to a shared YouTube playlist in sync.
Monorepo with two independent packages, each with its own `package.json` and lockfile:

- `backend/`: NestJS 11 + Mongoose (MongoDB) + Socket.IO gateway.
- `frontend/`: React 19 + Vite + TypeScript + Tailwind 4 + Zustand + TanStack Query + react-youtube + Three.js; switchable UI themes; configured for Vercel (`vercel.json` SPA rewrite).

## Commands

Package manager: pnpm. Run commands inside the package folder.

| | backend | frontend |
|---|---|---|
| Install | `pnpm install` | `pnpm install` |
| Dev | `pnpm start:dev` (port 3000) | `pnpm dev` |
| Build | `pnpm build` | `pnpm build` (`tsc -b` + Vite) |
| Lint | `pnpm lint` (runs `--fix`) | `pnpm lint` |
| Format | `pnpm format` | `pnpm format` |
| Test | `pnpm test`, `pnpm test:e2e` | none |

There are no unit tests yet; `backend/test/app.e2e-spec.ts` is the NestJS starter test. Before reporting a change done, at least run `build` and `lint` in every package you touched.

## Environment

- `backend/.env`: `MONGODB_URI` (required), `PORT` (default 3000).
- `frontend/.env`: `VITE_BACKEND_URL` (default `http://localhost:3000`), used by both REST and Socket.IO. Set it to `/` to serve app and backend through one tunnel with `pnpm preview` (proxy in `vite.config.ts`, allows `*.trycloudflare.com`).
- Never commit `.env` files.

## Architecture

- REST (`backend/src/room/room.controller.ts`): `POST /rooms`, `GET /rooms`, `GET /rooms/:id`. The backend generates `roomId`.
- Realtime (`backend/src/room/room.gateway.ts`): one Socket.IO room per `roomId`. Room state (playlist, `currentIdx`, `isPlaying`, `loopMode`, `isShuffle`) is persisted in MongoDB via `RoomService` (`room.schema.ts`).
- Playback time is not stored. On `requestSync` the server sends `applyRoomState` from the DB, then asks the first socket in the room (the "host") with `getSyncState`; the host answers `sendSyncState`, which is relayed as `applySyncState`.
- Frontend layers (path alias `@` → `frontend/src`):
  - `src/core/`: logic. `core/socket.ts` is the single Socket.IO connection; `core/player/` holds the one global `PlayerEngine` (hidden YouTube iframe mounted in `App.tsx`), socket listeners (`useRoomSocket.ts`) and emitting actions (`actions.ts`); `core/hooks/` is the API themes use (`useRoom`, `usePlayerControls`, `useAuth`, `useLibrary`, `usePlaylists`, `useTheme`, ...).
  - `src/stores/`: Zustand stores. `src/services/`: data access; auth, library and playlists live in localStorage only (async interfaces, meant to be swapped for REST later), rooms go through `src/api/` (axios) to the backend.
  - `src/themes/<id>/`: presentation only (`_basic`, `haru2000`, `soulquest`, `vinylnoir`). Read `src/themes/README.md` before touching a theme: no business logic, socket or storage access in themes; never mount a second player.
  - `src/experiences/`: lazy-loaded Room visuals (Three.js stage, chill view, beat FX); see `src/experiences/README.md`.
- When you add or rename a socket event, change `room.gateway.ts`, `core/player/useRoomSocket.ts` and `core/player/actions.ts` together.
- UI text is Vietnamese.

## Workflow

- Talk to the user in Vietnamese. Write code, comments, commits, branch names and repo documents in English.
- Default branch is `master`. Build each feature or fix on its own branch: `<type>/<short-kebab-description>`, e.g. `fix/seek-sync`.
- Commits follow Conventional Commits: `<type>(<optional scope>): <imperative summary>`, lowercase, no trailing period, at most 72 characters. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`. Scopes: `backend`, `frontend`.
- Merge into `master` through a pull request, only after the user approves. Ask before pushing.
- Specs, plans and review reports go in `docs/`.
- Follow each package's Prettier config (`.prettierrc`).

## Knowledge graph

If `graphify-out/graph.json` exists, use `graphify query "<question>"` for architecture questions before searching files. It is git-ignored; rebuild with `/graphify` (or `/graphify . --update` after changes).
