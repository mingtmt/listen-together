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

`keepalive/` is a standalone Cloudflare Worker (`listen-together-keepalive`) with a cron trigger (`*/10 * * * *`) that fetches `<BACKEND_URL>/health` so the Render free backend stays awake. `BACKEND_URL` is a plain variable in `keepalive/wrangler.jsonc`; change it there if the Render service URL changes. Connect the Worker to Cloudflare Workers Builds with:

- **Root directory**: `keepalive`
- **Build command**: _(none)_
- **Deploy command**: `npx wrangler deploy`
- **Enable Preview Builds**: off (`keepalive/wrangler.jsonc` has no `previews` block)
- **Production branch**: `master`

To test locally inside `keepalive/`: run `pnpm typecheck`, then `npx wrangler dev --test-scheduled` and trigger the cron with `curl "http://localhost:8787/__scheduled?cron=*/10+*+*+*+*"`.

### Backend deploy (GitHub Actions)

The backend runs on Render free as a Docker web service: branch `master`, Dockerfile path `deploy/backend.Dockerfile`, build context `backend`, health check path `/health`, environment variable `MONGODB_URI`.

`.github/workflows/deploy-backend.yml` ("Deploy backend") deploys the backend to Render through the service's Deploy Hook, then polls the Render API until the deploy is `live` or has failed. The run turns green or red and its summary shows the deploy id, commit and duration. It runs on pushes to `master` that touch `backend/` or `deploy/backend.Dockerfile*`, and manually from **Actions → Deploy backend → Run workflow** by anyone with write access to this repository, without a Render account. Render always deploys the latest commit of `master`.

Setup (once, by the Render service owner):

1. Render service **Settings**: set **Auto-Deploy** to off (the workflow deploys instead, so each push deploys once) and copy the **Deploy Hook** URL.
2. Render **Account Settings → API Keys**: create an API key (used only to read the deploy status).
3. GitHub **Settings → Environments**: create the environment `render`, limit **Deployment branches** to `master`, and add the secrets `RENDER_DEPLOY_HOOK_URL` and `RENDER_API_KEY` there. Environment secrets are only given to jobs running on `master`, so a workflow on another branch cannot read them.

Both values are secrets: the hook URL lets anyone deploy, and the API key grants access to the whole Render account. Regenerate them in Render if they leak. Until they are set, pushes to `master` skip the deploy with a notice.

## Contributing

See [AGENTS.md](AGENTS.md) for commands, architecture and commit conventions.
