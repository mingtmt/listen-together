# Spec: run the backend on Render free as a Docker service (phase 2)

Phase 2 of the hosting move. Phase 1 put the frontend on Cloudflare Workers. Cloudflare cannot host the NestJS + Socket.IO backend for free (Containers need Workers Paid; a Workers + D1 + Durable Objects rewrite would drop NestJS, Socket.IO and MongoDB), so the backend stays on Render free, now as a Docker image, and MongoDB stays on Atlas M0.

## Goal

Run the unchanged NestJS backend on Render's free plan from a Dockerfile, keep it awake so users never wait for a cold start, and keep everything free.

## Scope

- Docker image: reuse `deploy/backend.Dockerfile` from Dat Nguyen's `deploy/docker` branch (build context `backend/`). It is merged into `master` (#6); this work does not change it.
  - Reason: one Dockerfile for both docker compose and Render; the same image can later move to Cloudflare Containers ($5/month) without code changes.
- Backend: add `GET /health`, answering `200 {"status":"ok"}` without touching MongoDB. Used by the Render health check and the keep-alive pings.
- Render (dashboard, done by the user): a new free web service, runtime Docker, Dockerfile path `deploy/backend.Dockerfile`, build context `backend`, branch `master`, auto-deploy off, health check path `/health`, env `MONGODB_URI` (secret, same Atlas cluster). It runs next to the current Node service until the cutover.
  - Reason: a new service keeps a way back; same approach as phase 1.
- Deploys: GitHub Actions workflow `deploy-backend.yml` triggers the Render Deploy Hook on pushes to `master` that touch the backend image, or manually, and polls the Render API until the deploy is live or failed. Secrets `RENDER_DEPLOY_HOOK_URL` and `RENDER_API_KEY` sit in the GitHub environment `render`, limited to `master`.
  - Reason: collaborators can deploy and see the result in GitHub without a Render invite; auto-deploy is off so each push deploys once.
- Keep-alive: a separate Cloudflare Worker `listen-together-keepalive` in `keepalive/`, with only a cron trigger every 10 minutes that fetches `<backend>/health`. The backend URL is a plain `vars` entry in its `wrangler.jsonc` (public, not a secret). Deployed by Workers Builds (root directory `keepalive`, production branch `master`).
  - Reason: Render free sleeps after 15 minutes without inbound traffic; Cloudflare cron is free and on time; a separate Worker keeps the frontend Worker static-only.
- Cutover: set `VITE_BACKEND_URL` in the frontend Worker's build variables to the new service URL, retry the `master` build, verify, then delete the old Render service.
- Docs: `README.md` and `AGENTS.md` describe the backend deployment (Render Docker service, `/health`, keep-alive Worker); the QA playbook drops the cold-start workaround.

## Non-goals

- Changes to backend features, Socket.IO, MongoDB or the data.
- The docker compose setup and the frontend/nginx image (Dat's branch).
- Paid plans, custom domains, moving the database off Atlas M0.

## Edge cases

- Free instance hours: Render gives 750 hours per workspace per month; one service awake all month uses about 744. Keeping a second free service awake in the same workspace would exhaust the hours and suspend every free service until the next month. Only the new service is pinged; the old one sleeps until it is deleted.
- Render may restart a free service at any time, and every deploy restarts it. Socket.IO clients reconnect on their own; room state is in MongoDB and playback time comes back through the host sync. Users may see a short gap.
- The first request after a deploy still waits for the container to start (tens of seconds); the keep-alive only prevents idle spin-down.
- Render sets `PORT` for the container; `main.ts` already reads `process.env.PORT`.
- Atlas network access must allow the new service (today it allows the old Render service, which has no fixed IP, so the allowlist is likely already open). Check before the first deploy.
- The Dockerfile pins pnpm 10 through Corepack; the backend lockfile is format 9.0, which pnpm 10 reads. A lockfile written by a newer pnpm would break `--frozen-lockfile`.
- If the keep-alive Worker fails or is paused, the backend simply sleeps again: no data risk.

## Acceptance criteria

- AC-1: `pnpm build`, `pnpm lint` and `pnpm test` pass in `backend/`; `GET /health` returns 200 `{"status":"ok"}` and its handler has no database dependency. Check: a unit test for the controller, and curl `/health` on a local run (the app itself still needs MongoDB to start).
- AC-2: The image builds and serves the app. Check: `docker build -f deploy/backend.Dockerfile backend` succeeds, and the container started with a real `MONGODB_URI` answers `/health` and `GET /rooms` with 200. If Docker is not available locally, the Render build log stands in.
- AC-3: The new Render service deploys from `master` with runtime Docker and its health check passes. Check: Render deploy log and events.
- AC-4: The app works against the new service. Check: a frontend Worker Preview (or production after the cutover) with `VITE_BACKEND_URL` set to the new URL: log in, create a room, add a track, play/pause/seek sync between two browsers; REST and `socket.io` go to the new host.
- AC-5: The keep-alive runs every 10 minutes and keeps the backend awake. Check: the keep-alive Worker's logs show scheduled runs with status 200; after at least 30 minutes without users, the first `GET /rooms` answers in under 2 seconds.
- AC-6: Cutover done. Check: production bundle calls the new host (no old host, no `localhost`), the old Render service is deleted, and `README.md`/`AGENTS.md` describe the Render Docker service and the keep-alive Worker.
