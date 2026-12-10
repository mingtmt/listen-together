# Plan: move the frontend to Cloudflare Workers (phase 1)

Spec: `docs/specs/cloudflare-frontend.md`. Branch: `build/cloudflare-frontend` (steps 1-3), `chore/remove-vercel` (step 4).

## Steps

- [x] **1. Wrangler config and local deploy check** (AC-1, AC-4 locally)
  - Files: `frontend/wrangler.jsonc` (new: name `listen-together`, assets dir `./dist`, SPA not-found handling, `workers_dev` on, `previews` block), `frontend/package.json` + `frontend/pnpm-lock.yaml` (pinned `wrangler` dev dependency), `.gitignore` (`.wrangler/`).
  - Prerequisite on this machine: pnpm (via Corepack) and `pnpm install` in `frontend/`.
  - Check (build): `pnpm build`, `pnpm lint`, `npx wrangler deploy --dry-run` exit 0; `npx wrangler dev` serves `/` and a deep link such as `/room/test` with HTTP 200 (locally; deployed Workers serve `index.html` only to navigation requests, see the spec edge cases).
  - Commit: `build(frontend): add wrangler config for cloudflare workers`.

- [x] **2. Deployment docs** (part of scope)
  - Files: `README.md` (Deployment: Cloudflare Workers Builds settings, preview builds, `VITE_BACKEND_URL` build variable; Vercel noted as being retired), `AGENTS.md` (deploy line, `wrangler` commands).
  - Check (build): the documented commands match `frontend/package.json` and `wrangler.jsonc`.
  - Commit: `docs: document cloudflare workers deployment`.

- [ ] **3. Connect Workers Builds and verify** (AC-2, AC-3, AC-5, AC-6)
  - User, in the Cloudflare dashboard: create the Worker from the GitHub repo with root directory `frontend`, build `pnpm build`, deploy `npx wrangler deploy`, Enable Preview Builds on, Preview command `npx wrangler preview` (default), production branch `master`, build variable `VITE_BACKEND_URL` = Render URL.
  - Push `build/cloudflare-frontend` first: its preview build checks AC-6 and the build settings before anything reaches production.
  - Open the PR; after the user merges it, the `master` build checks AC-2.
  - Check (review): on the production URL, network requests go to Render (AC-3), deep links load (AC-4), and login, create room, add track and play/pause/seek sync work across two browsers (AC-5).

- [x] **4. Retire Vercel** (AC-7), after step 3 passes and the user disconnects the Vercel project
  - Branch `chore/remove-vercel` from updated `master`. Files: delete `frontend/vercel.json`; drop remaining Vercel mentions in `README.md` and `AGENTS.md`.
  - Check (build): `grep -ri vercel` over the repo, excluding `docs/`, lockfiles and `graphify-out/`, returns nothing; `pnpm build` passes.
  - Commit: `chore(frontend): remove vercel config`.

## Risks

- pnpm is not installed on this machine yet; step 1 installs it via Corepack.
- Workers Builds must honour the `frontend` root directory and the pnpm lockfile; the preview build in step 3 surfaces this before production.
