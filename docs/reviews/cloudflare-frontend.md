# Review: build/cloudflare-frontend (ce5058e..5a37fa7). No blocker in code/config; fix finding 1 before dashboard setup.
## Findings
1. MEDIUM README.md:68, AGENTS.md:24: current docs call the field "Preview command" (not "Non-production branch deploy command"), default `npx wrangler preview`, behind "Enable Preview Builds".
   That default needs a `previews` block, which frontend/wrangler.jsonc lacks (AC-6 risk). Fix: document: enable Preview Builds, replace default with `npx wrangler versions upload`.
   Docs discourage Version URLs for branch testing; moving to Previews (`"previews": {}`) is the alternative. Not verified in the dashboard. developers.cloudflare.com/workers/ci-cd/builds/configuration/
2. MEDIUM (pre-existing, not a regression) frontend/src/experiences/index.ts:10-12, themes/index.ts:13-15: no error boundary, so a stale lazy chunk blanks the whole app (player included).
   Repro: open /room/test, move dist/assets/StageView-*.js away, click "Sân khấu" -> MIME "text/html" error, #root empty. Follow-up PR: in main.tsx reload once on `vite:preloadError` (checked: event fires).
3. LOW docs/specs/cloudflare-frontend.md:33, docs/plans/cloudflare-frontend.md:10: expect 404 for missing asset, step is ticked, actual is 200 index.html.
   Recommend ACCEPT and amend text: vercel.json rewrite does the same (by its config, not tested live), a 404 would still blank the app, and no config-only way keeps SPA fallback.
4. LOW (pre-existing, outside diff) AGENTS.md:41 says auth/library/playlists are localStorage only; the app calls the backend (/auth, /library, /playlists).
## Passed
- Fresh worktree: frozen install (pnpm 12.28.0, esbuild + workerd built, no ignored-builds error), build OK, no drift, URL inlined. Docs: packageManager overrides the image's pnpm 9.10.0.
- Browser: /, /room/test, /playlists/abc load + refresh render (logged out and fake session); only backend.example.invalid errors.
- wrangler.jsonc keys valid per docs; compatibility_date accepted locally. Root dir, build, deploy, build variable names match docs. AC-1 and AC-4 (local) met.
## Not checked
- AC-2, AC-3, AC-5, AC-6, AC-7: need the Cloudflare account, production or a backend. Workers Builds Linux image and pnpm 12 on it (docs do not name 12): first preview build will show.
## Local data changed
- Added docs/qa/playbook.md (uncommitted). Worktree, browser session/snapshots, wrangler dev removed/stopped. pnpm global cache got downloads.
## Re-review 5b86620
- PASS, no new findings. `"previews": {}` with top-level `assets` matches the wrangler 4.172.1 schema and the documented example (developers.cloudflare.com/workers/previews/configuration/); `wrangler dev` serves / and /room/test with 200.
- Removing `preview_urls` loses nothing for a new Worker: it follows `workers_dev: true`. If AC-6 logs "no active URLs", enable Preview URLs in the dashboard or re-add `preview_urls: true`. Preview URLs are public.
- README, AGENTS.md, spec, plan agree with each other and the field names; findings 1 and 3 fixed.
- Heads-up, not verified: `master` has no wrangler config until merge, so a first production build at connect time may fail.
- Not checked: real preview build and dashboard. Local: rebuilt git-ignored frontend/dist with the dummy URL; rebuild before any manual deploy.
