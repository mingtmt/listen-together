# Spec: move the frontend to Cloudflare Workers (phase 1)

Phase 1 of moving all hosting to Cloudflare. Today: frontend on Vercel, backend on Render, database on MongoDB Atlas. This phase moves only the frontend; the backend and database are decided in phase 2 after a spike.

## Goal

Serve the frontend SPA from a Cloudflare Worker with static assets, deployed automatically from GitHub, then retire the Vercel deployment.

## Scope

- Add a Wrangler config in `frontend/` for a Worker named `listen-together` that serves `frontend/dist` as static assets with SPA fallback (no Worker script).
  - Reason: static assets with SPA fallback replace the `vercel.json` rewrite without custom code.
- Add `wrangler` as a pinned dev dependency of `frontend/` so local and CI deploys use the same version.
- Connect the GitHub repo to Workers Builds (dashboard, done by the user):
  - Root directory `frontend`, build `pnpm build`, deploy `npx wrangler deploy`.
  - Production branch `master`; enable Preview Builds so every other branch gets a Worker Preview with its own preview URL (Preview command `npx wrangler preview`, the default; configured via the `previews` block in `wrangler.jsonc`).
  - Build variable `VITE_BACKEND_URL` = the current Render backend URL, set in the dashboard, not in the repo.
    - Reason: phase 2 can change the backend URL without a commit.
- Public URL: `listen-together.<account>.workers.dev` (no custom domain).
- Run Cloudflare and Vercel in parallel until the ACs pass. Then the user disconnects the Vercel project and a separate small PR deletes `frontend/vercel.json`.
- Update `AGENTS.md` and `README.md` deployment notes (Cloudflare instead of Vercel, how preview builds work).

## Non-goals

- Backend and database hosting (phase 2), including any change to `VITE_BACKEND_URL` semantics or a same-origin setup.
- Custom domain.
- Code changes in `frontend/src` or `backend/`.
- Shutting down Render or Atlas.

## Edge cases

- Deep links and refresh on client routes (`/room/:id`, `/playlists/:id`, `/library`, `/login`) must return the SPA, not 404.
- `single-page-application` not-found handling serves `index.html` only to navigation requests (`Sec-Fetch-Mode: navigate`, sent by all current browsers). Other requests to unknown paths get 404: plain `curl`, link-preview bots, browsers older than Safari 16.4, and missing assets such as an old hashed JS file after a deploy. Accepted: real users are not affected, and a stale chunk fails either way. `wrangler dev` answers 200 locally, so check this on a deployed URL.
  - Follow-up if link previews of room links matter: add a small Worker script that falls back to `index.html` for every route.
- `VITE_BACKEND_URL` is inlined at build time: a missing variable makes the build fall back to `http://localhost:3000`. A deploy without it must be caught (AC-3).
- Preview builds use the same `VITE_BACKEND_URL`, so previews talk to the production backend. Acceptable for now.
- The Render backend sleeps on its free tier; the first request after idle is slow. Same as today; not a regression.
- CORS: the backend allows all origins (`app.enableCors()`), so the new origin needs no backend change.

## Acceptance criteria

- AC-1: `pnpm build` then `npx wrangler dev` (or `wrangler deploy --dry-run`) in `frontend/` succeeds and serves the app locally. Check: build and dry run exit 0.
- AC-2: A push to `master` triggers a Workers Builds production deploy that ends in success. Check: build log in the Cloudflare dashboard.
- AC-3: The production bundle points at Render. Check: open `https://listen-together.<account>.workers.dev`; the browser network tab shows API and `socket.io` requests going to the Render URL, none to `localhost`.
- AC-4: Opening `/room/<id>` and `/playlists/<id>` directly and refreshing loads the app (HTTP 200, app renders). Check: in the browser, or with `curl -I -H "Sec-Fetch-Mode: navigate"`.
- AC-5: Core flows work on the Cloudflare URL: log in, create a room, add a track, and play/pause/seek sync between two browsers. Check: manual test with two browsers.
- AC-6: A push to a non-`master` branch creates a Worker Preview with its own URL and does not change production. Check: Workers Builds log shows a `wrangler preview` deployment with a preview URL; the production URL still serves the previous version.
- AC-7: After AC-1 to AC-6 pass and the user disconnects Vercel, `frontend/vercel.json` is removed in a separate PR, and `AGENTS.md`/`README.md` no longer mention Vercel. Check: `grep -ri vercel` over the repo (excluding `docs/`, lockfiles and `graphify-out/`) returns nothing.
