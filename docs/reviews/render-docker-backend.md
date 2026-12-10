# Review: build/render-docker-backend (ab25d0d..48363d4), 2026-12-10

## Verdict: PASS to merge; fix finding 1 before connecting the keep-alive to Workers Builds

| Check | Result |
|---|---|
| 1. Dockerfile steps replayed (Node 22.23.4, pnpm 10.34.9) | PASS |
| 2. keepalive install, typecheck, dry run, scheduled run | PASS |
| 2. handler cannot throw out of `scheduled()` | FAIL only when BACKEND_URL is missing (finding 3) |
| 3. backend build, lint, test, HealthController | PASS |
| 4. README / AGENTS vs code and plan | PASS with findings 2, 4 |

## Findings
1. MEDIUM docs/plans/render-docker-backend.md step 3 + keepalive/wrangler.jsonc:11: step 3 connects the keep-alive while BACKEND_URL still names the OLD service, so the old one stays awake and the new one is not pinged. The spec says the opposite. Old awake all month (~744 h) plus the new service in testing can pass 750 h and suspend every free service. Fix: connect Workers Builds in step 4, after BACKEND_URL is the new URL.
2. LOW README.md "Keep-alive Worker", AGENTS.md:26, plan step 3: nothing says to turn Preview Builds off. New Workers default to `npx wrangler preview`, which needs a `previews` block that keepalive/wrangler.jsonc lacks, so branch builds would likely fail (not verified in the dashboard).
3. LOW keepalive/src/index.ts:13: the URL is built outside `try`. Without BACKEND_URL, `scheduled()` rejects with "Cannot read properties of undefined (reading 'replace')" (reproduced). Fix: move it inside `try`. An unreachable backend is caught and logged.
4. LOW README.md: the new `### Keep-alive Worker` heading now also covers the quick-tunnel paragraph that follows. Move the subsection below that paragraph.

## Evidence
- Image: frozen install, build, prune exit 0; dist/main.js and dist/health/health.controller.js exist and AppModule registers it. After prune, AppModule loads and starts up to the Mongo connection (no missing module); mounted alone, GET /health -> 200 {"status":"ok"}. Nothing the image misses; only the @nestjs/core postinstall is skipped.
- keepalive: one fetch logged, `url=https://listen-together-m69p.onrender.com/health status=404` (expected until /health is deployed there).
- Backend: 2/2 tests; lint 0 errors, 3 old warnings. The spec mounts the controller alone, so it would not catch a missing registration in AppModule (checked by hand).
- Old, outside diff: `pnpm lint --fix` rewrites 4 untouched files under src/room.

## Not checked
docker build and container (AC-2), real MongoDB (so no `start:dev` /health), e2e test, Render and Cloudflare dashboards.

## Local changes
docs/qa/playbook.md updated (uncommitted). Dev servers stopped, worktree and temp files removed.

## Re-review 0dfb9e3
Verdict: PASS, all four findings resolved, no new findings.
1. Resolved: the keep-alive connect step moved from plan step 3 to step 4, after BACKEND_URL names the new service; README and AGENTS.md agree.
2. Resolved: Preview Builds off in README, AGENTS.md and the plan.
3. Resolved: typecheck exit 0; with BACKEND_URL absent or empty, `scheduled()` logs "BACKEND_URL is not configured" and the run completes; the default config still fetches /health (404 until deployed).
4. Resolved: the quick-tunnel paragraph is above the Keep-alive heading.
Not checked: dashboards, docker build. docs/qa/playbook.md stays uncommitted; dev servers stopped.
