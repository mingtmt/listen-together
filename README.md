# Listen Together

Create a room, share the link, and listen to a YouTube playlist together. Play, pause, seek, track changes, loop and shuffle stay in sync for everyone in the room.

Also includes a personal library and playlists, switchable UI themes (`_basic`, `haru2000`, `soulquest`, `vinylnoir`) and animated room visuals. Login, library and playlists are stored in the browser (localStorage) for now; rooms are stored on the backend.

## Stack

- **Backend** (`backend/`): NestJS 11, MongoDB (Mongoose), Socket.IO
- **Frontend** (`frontend/`): React 19, Vite, TypeScript, Tailwind CSS 4, Zustand, TanStack Query, react-youtube, Three.js

## Getting started

Requirements: Node.js 20+, pnpm, and a MongoDB instance (local or Atlas).

### Backend

```bash
cd backend
pnpm install
```

Create `backend/.env`:

```env
MONGODB_URI=mongodb://localhost:27017/listen-together
PORT=3000
```

```bash
pnpm start:dev
```

### Frontend

```bash
cd frontend
pnpm install
```

Optionally create `frontend/.env` (defaults to `http://localhost:3000`):

```env
VITE_BACKEND_URL=http://localhost:3000
```

```bash
pnpm dev
```

Open the URL Vite prints, log in with a name and passcode, create a room in Rooms, and share the room link.

## How sync works

- The REST API (`/rooms`) creates and lists rooms.
- Each room is a Socket.IO room. Playlist and player state are stored in MongoDB and broadcast to everyone in the room.
- A client that joins late gets the stored room state, then the current playback position from the first client in the room.

## Deployment

The frontend deploys as a Cloudflare Worker with static assets (`frontend/wrangler.jsonc` serves `frontend/dist` with SPA fallback). Connect the repository to Cloudflare Workers Builds with:

- **Root directory**: `frontend`
- **Build command**: `pnpm build`
- **Deploy command**: `npx wrangler deploy`
- **Enable Preview Builds**: on
- **Preview command**: `npx wrangler preview` (default)
- **Production branch**: `master`
- **Build variable**: `VITE_BACKEND_URL` set to the deployed backend URL

Pushes to `master` deploy to production (`workers.dev`); every other branch publishes a Worker Preview with its own preview URL. To test locally with Wrangler, run `pnpm build` then `npx wrangler dev` inside `frontend/`.

To share a local setup through one Cloudflare quick tunnel: run the backend on port 3000, build the frontend with `VITE_BACKEND_URL=/`, run `pnpm preview` (it proxies `/socket.io` and `/rooms` to the backend), and point the tunnel at the preview port.

### Keep-alive Worker

`keepalive/` is a standalone Cloudflare Worker (`listen-together-keepalive`) with a cron trigger (`*/10 * * * *`) that fetches `<BACKEND_URL>/health` so the Render free backend stays awake. Connect it to Cloudflare Workers Builds at the backend cutover (once `BACKEND_URL` points to the new Render service) with:

- **Root directory**: `keepalive`
- **Build command**: _(none)_
- **Deploy command**: `npx wrangler deploy`
- **Enable Preview Builds**: off (`keepalive/wrangler.jsonc` has no `previews` block)
- **Production branch**: `master`

To test locally inside `keepalive/`: run `pnpm typecheck`, then `npx wrangler dev --test-scheduled` and trigger the cron with `curl "http://localhost:8787/__scheduled?cron=*/10+*+*+*+*"`.

## Contributing

See [AGENTS.md](AGENTS.md) for commands, architecture and commit conventions.
