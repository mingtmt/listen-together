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

The frontend is configured for Vercel (`frontend/vercel.json` rewrites every path to the SPA). Set `VITE_BACKEND_URL` to the deployed backend URL.

To share a local setup through one Cloudflare quick tunnel: run the backend on port 3000, build the frontend with `VITE_BACKEND_URL=/`, run `pnpm preview` (it proxies `/socket.io` and `/rooms` to the backend), and point the tunnel at the preview port.

## Contributing

See [AGENTS.md](AGENTS.md) for commands, architecture and commit conventions.
