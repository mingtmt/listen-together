# Plan: run the backend on Render free as a Docker service (phase 2)

Spec: `docs/specs/render-docker-backend.md`. Branch: `build/render-docker-backend` (steps 1-2), `chore/backend-cutover` (step 4).

Prerequisite (done): Dat's `deploy/docker` branch (`deploy/backend.Dockerfile`) is merged into `master` (#6, f52d821).

## Steps

- [x] **1. Health endpoint** (AC-1)
  - Files: `backend/src/health/health.controller.ts` (new, no injected services), `backend/src/app.module.ts` (register it), `backend/src/health/health.controller.spec.ts` (new unit test).
  - Check (build): `pnpm build`, `pnpm lint`, `pnpm test` in `backend/`; local `pnpm start:dev` answers `GET /health` with 200 `{"status":"ok"}`.
  - Commit: `feat(backend): add health endpoint`.

- [x] **2. Keep-alive Worker** (AC-5 setup)
  - Files: `keepalive/` (new package: `package.json` with pinned `wrangler` and `packageManager`, lockfile, `pnpm-workspace.yaml` `allowBuilds`, `tsconfig.json`, `wrangler.jsonc` with name `listen-together-keepalive`, cron `*/10 * * * *`, `vars.BACKEND_URL` = the current Render URL for now, `src/index.ts` with a `scheduled` handler that fetches `<BACKEND_URL>/health` and logs the status); `README.md` and `AGENTS.md` (keep-alive commands and Workers Builds settings: root `keepalive`, build none, deploy `npx wrangler deploy`).
  - Check (build): typecheck passes; `npx wrangler dev --test-scheduled` then `curl "http://localhost:8787/__scheduled?cron=*/10+*+*+*+*"` logs one fetch to `/health`; `npx wrangler deploy --dry-run` exits 0.
  - Commit: `build: add keep-alive worker for the render backend`.

- [ ] **3. Deploy the Docker service and verify** (AC-2, AC-3, AC-4), after the PR for steps 1-2 is merged
  - User, Render dashboard: new free web service, runtime Docker, branch `master`, Dockerfile path `deploy/backend.Dockerfile`, build context `backend`, health check `/health`, env `MONGODB_URI`, Auto-Deploy off; check Atlas network access first.
  - User, deploy workflow: create a Render API key; in GitHub create the environment `render` (deployment branches: `master`) with secrets `RENDER_DEPLOY_HOOK_URL` (service Deploy Hook) and `RENDER_API_KEY`; run **Actions → Deploy backend** and check it ends green with status `live`.
  - Check (review): Render build and deploy logs succeed with the health check passing; frontend run locally (`pnpm dev`) with `VITE_BACKEND_URL` = new URL: log in, create room, add track, play/pause/seek sync in two browsers, REST and `socket.io` go to the new host. Use `qa-` test data and delete it afterwards.

- [ ] **4. Cutover** (AC-5, AC-6)
  - Branch `chore/backend-cutover` from updated `master`. Files: `keepalive/wrangler.jsonc` (`BACKEND_URL` = new URL), `README.md` and `AGENTS.md` (backend deployment: Render Docker service, `/health`, keep-alive), `docs/qa/playbook.md` (drop the cold-start workaround).
  - User: set the frontend Worker build variable `VITE_BACKEND_URL` to the new URL, retry the `master` build, then after `BACKEND_URL` is switched to the new service, connect `keepalive/` to Workers Builds (root `keepalive`, build none, deploy `npx wrangler deploy`, Preview Builds off, production branch `master`) — done here rather than in step 3 because pinging the old service while the new one is tested can exceed Render's 750 free hours. Delete the old Render service once AC-6 passes.
  - Check (review): production bundle references only the new host; keep-alive logs show runs every 10 minutes with 200; after 30+ idle minutes `GET /rooms` answers in under 2 s.
  - Commit: `chore: point frontend and keep-alive at the docker backend`.

## Risks

- Render free may not honour `backend.Dockerfile.dockerignore`; harmless because the repo clone has no `node_modules` or `.env`.
- Docker is not running on this machine, so the image is first built on Render (step 3).
