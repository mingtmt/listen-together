# Listen Together

Web app where people join a room and listen to a shared YouTube playlist in sync.
Monorepo with three independent packages, each with its own `package.json` and lockfile:

- `backend/`: NestJS 11 + Mongoose (MongoDB) + Socket.IO gateway.
- `frontend/`: React 19 + Vite + TypeScript + Tailwind 4 + Zustand + TanStack Query + Web Audio (equalizer, spectrum) + Three.js; switchable UI themes; deployed to Cloudflare Workers static assets via `wrangler.jsonc`.
- `keepalive/`: standalone Cloudflare Worker (`listen-together-keepalive`) with a `*/10 * * * *` cron trigger that pings `<BACKEND_URL>/health` to keep the Render free backend awake.

## Commands

Package manager: pnpm. Run commands inside the package folder.

| | backend | frontend | keepalive |
|---|---|---|---|
| Install | `pnpm install` | `pnpm install` | `pnpm install` |
| Dev | `pnpm start:dev` (port 3000) | `pnpm dev` | — |
| Build / Typecheck | `pnpm build` | `pnpm build` (`tsc -b` + Vite) | `pnpm typecheck` |
| Lint | `pnpm lint` (runs `--fix`) | `pnpm lint` | — |
| Format | `pnpm format` | `pnpm format` | — |
| Test | `pnpm test`, `pnpm test:e2e` | none | — |
| Worker dev | — | `npx wrangler dev` (after `pnpm build`) | `npx wrangler dev --test-scheduled` |
| Deploy | — | `npx wrangler deploy` (`--dry-run` locally; `npx wrangler preview` for branch previews) | `npx wrangler deploy` (`--dry-run` locally) |

Cloudflare Workers Builds (frontend): root directory `frontend`, build `pnpm build`, deploy `npx wrangler deploy`, Enable Preview Builds on, Preview command `npx wrangler preview` (default), production branch `master`, build variable `VITE_BACKEND_URL`.
Cloudflare Workers Builds (keep-alive, connected at the backend cutover): root directory `keepalive`, build command none, deploy `npx wrangler deploy`, Preview Builds off, production branch `master`.
Backend deploy: GitHub Actions workflow `.github/workflows/deploy-backend.yml` (push to `master` touching the backend image, or manual run) calls the Render Deploy Hook and polls the Render API until the deploy is live or failed (`.github/scripts/render-deploy.sh`). Secrets `RENDER_DEPLOY_HOOK_URL` and `RENDER_API_KEY` live in the GitHub environment `render` (branch `master` only); Render Auto-Deploy is off.

`backend/src/health/health.controller.spec.ts` is the first unit test (run `pnpm test` in `backend/`); `backend/test/app.e2e-spec.ts` is the NestJS starter test. Before reporting a change done, at least run `build` and `lint` in every package you touched.

## Environment

- `backend/.env`: `MONGODB_URI` (required), `PORT` (default 3000), `YTDLP_PATH` (default `yt-dlp` on `PATH`), `YTDLP_COOKIES` (optional cookies file for YouTube bot checks). The backend needs the `yt-dlp` CLI; `deploy/backend.Dockerfile` installs the latest release.
- `frontend/.env`: `VITE_BACKEND_URL` (default `http://localhost:3000`), used by both REST and Socket.IO. Set it to `/` to serve app and backend through one tunnel with `pnpm preview` (proxy in `vite.config.ts`, allows `*.trycloudflare.com`).
- Never commit `.env` files.

## Architecture

- REST (`backend/src/room/room.controller.ts`): `POST /rooms`, `GET /rooms`, `GET /rooms/:id`. The backend generates `roomId`.
- Audio (`backend/src/audio/`): `GET /audio/:videoId` proxies the YouTube audio stream (resolved with yt-dlp, cached until the URL expires) with CORS and HTTP Range support; `GET /audio/:videoId/info` returns title and duration.
- Realtime (`backend/src/room/room.gateway.ts`): one Socket.IO room per `roomId`. Room state (playlist, `currentIdx`, `isPlaying`, `loopMode`, `isShuffle`) is persisted in MongoDB via `RoomService` (`room.schema.ts`).
- Playback time is not stored. On `requestSync` the server sends `applyRoomState` from the DB, then asks the first socket in the room (the "host") with `getSyncState`; the host answers `sendSyncState`, which is relayed as `applySyncState`.
- Frontend layers (path alias `@` → `frontend/src`):
  - `src/core/`: logic. `core/socket.ts` is the single Socket.IO connection; `core/player/` holds the one global `PlayerEngine` (one `<audio>` element + Web Audio graph from `core/audio/`, fed by the backend `/audio/:videoId` stream, mounted in `App.tsx`), socket listeners (`useRoomSocket.ts`) and emitting actions (`actions.ts`); `core/hooks/` is the API themes use (`useRoom`, `usePlayerControls`, `useAuth`, `useLibrary`, `usePlaylists`, `useTheme`, ...).
  - `src/stores/`: Zustand stores. `src/services/`: data access; auth, library and playlists live in localStorage only (async interfaces, meant to be swapped for REST later), rooms go through `src/api/` (axios) to the backend.
  - `src/themes/<id>/`: presentation only (`_basic`, `haru2000`, `soulquest`, `vinylnoir`). Read `src/themes/README.md` before touching a theme: no business logic, socket or storage access in themes; never mount a second player.
  - `src/experiences/`: lazy-loaded Room visuals (Three.js stage, chill view, beat FX); see `src/experiences/README.md`.
- When you add or rename a socket event, change `room.gateway.ts`, `core/player/useRoomSocket.ts` and `core/player/actions.ts` together.
- UI text is Vietnamese.

## Workflow rules

### Language

- Write everything that goes into the repo in English: code, identifiers, comments, commit messages, branch names, PR titles and descriptions, and all documents (`README.md`, this file, `docs/`, READMEs inside `src/`).
- Only user-facing UI text is Vietnamese.

### Branches

- Never commit to `master` directly. Before changing any file, check the current branch; if it is `master`, fetch and update it (`git fetch origin` then `git merge --ff-only origin/master`), then create a new branch from it.
- Use one branch per task. Do not mix unrelated changes on the same branch.
- Name branches `<type>/<short-kebab-description>`: lowercase, words joined with hyphens, at most about 5 words. Examples: `feat/room-chat`, `fix/seek-sync`, `docs/agent-setup`, `refactor/player-actions`.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.

### Commits

- Follow [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<optional scope>): <imperative summary>`.
- Summary: imperative mood, lowercase, no trailing period, at most 72 characters.
- Use the same types as branches. Scopes: `backend`, `frontend`, or a smaller area such as `themes`, `player` or `room`.
- Examples: `feat(frontend): add room chat panel`, `fix(backend): broadcast state after clear playlist`, `docs: add agent instructions`.
- Make each commit one logical change. Add a body when the reason is not obvious, explaining why rather than what.
- Older commits on `master` predate this convention; follow it for all new work.

### Pull requests

- Merge into `master` only through a pull request, and only after the user approves.
- Ask before pushing. PR title follows the commit convention.

### Other

- Specs, plans and review reports go in `docs/`.
- Follow each package's Prettier config (`.prettierrc`).

## Knowledge graph

If `graphify-out/graph.json` exists, use `graphify query "<question>"` for architecture questions before searching files. It is git-ignored; rebuild with `/graphify` (or `/graphify . --update` after changes).
