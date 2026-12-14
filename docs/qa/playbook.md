# QA playbook

How to verify this repo on a Windows machine. No keys, passwords or real data here.

## Tooling

- Use `corepack pnpm <cmd>` inside the package folder; the version comes from `packageManager` in `package.json`.
- Never run `wrangler login`, `wrangler deploy` without `--dry-run`, or `wrangler versions upload` / `wrangler preview` during QA.

## Clean-install check (what Workers Builds does)

1. `git worktree add --detach <temp>/wt HEAD`
2. In `<temp>/wt/frontend`: `corepack pnpm install --frozen-lockfile`, then `VITE_BACKEND_URL=https://backend.example.invalid corepack pnpm build` (Git Bash syntax).
3. `git status --short` must stay empty.
4. Cleanup: `git worktree remove` fails with "Filename too long" on Windows. Use PowerShell `cmd /c 'rd /s /q "\\?\<full path>\wt"'`, then `git worktree prune`.

## Local Worker

- `npx wrangler dev --port 8799 --ip 127.0.0.1` after the build (default port is 8787).
- Stopping the shell task leaves `node`, `workerd` and `esbuild` running. Find them by the run-folder path in `Win32_Process.CommandLine` and stop them by id.
- The first request right after a file in `dist/` is removed can return 500 until wrangler reloads.
- Locally, a missing path returns `index.html` with 200 for any request. A deployed Worker does that only for navigation requests (see the smoke test section below).

## Backend image without Docker

- In a clean worktree, delete `backend/test` (the Dockerfile ignores it), then run `corepack pnpm@10 install --frozen-lockfile`, `pnpm build`, `pnpm prune --prod` with stdin from `/dev/null` and `CI` unset.
- Use Node 22 as the image does: prepend `<fnm dir>/node-versions/v22*/installation` to `PATH` in Git Bash (`fnm exec` cannot start `corepack` on Windows).
- Without MongoDB, `node dist/main` never listens. A dummy `MONGODB_URI=mongodb://127.0.0.1:1/none` still proves that production modules resolve; probe `/health` by mounting only the compiled `HealthController`.
- `pnpm lint` runs `--fix` and rewrites some committed files, so lint in a worktree.

## Keep-alive Worker

- `npx wrangler dev --test-scheduled --port 8787`, then `curl "http://localhost:8787/__scheduled?cron=*/10+*+*+*+*"`. With the default config this sends one real `GET /health` to the Render backend.
- Failure path: add `--var BACKEND_URL:http://127.0.0.1:1`.

## Browser

- `playwright-cli -s=<name> open --headed <url>`, run from the temp folder so `.playwright-cli/` snapshots land there.
- `backend.example.invalid` makes every API call fail with `ERR_NAME_NOT_RESOLVED`; login cannot succeed.
- To render protected routes, set a fake session in the throwaway browser: `localstorage-set lt:session '{"state":{"user":{"name":"qa","preferences":{}},"token":"fake"},"version":1}'`.
- Stale-chunk simulation: open a room, move `dist/assets/StageView-*.js` away, click "Sân khấu", then check `#root` children.

## Smoke test on a deployed URL

- It uses the real backend and database: prefix accounts, rooms and playlists with `qa-cf-` and list them in the report. Rooms and accounts have no delete endpoint, so reuse them.
- The keep-alive Worker keeps the Render backend awake. If the first request hangs, a deploy is probably still starting the container or the Worker's cron is not running: check `<backend>/health` and the Worker logs.
- Check deep links in a browser, or with `curl -I -H "Sec-Fetch-Mode: navigate"`. Deployed Workers serve the SPA fallback only to navigation requests, so plain `curl -I` gets 404 there, while `wrangler dev` answers 200.
- Sync check: use two browser sessions with two accounts (host and listener). Read `currentTime` and `paused` from the `video` element inside the `youtube.com/embed` frame, and compare `Date.now()` of both samples.
- Seek by clicking a position on the "Tiến trình bài hát" slider.
- Pass a script file to `playwright-cli run-code --filename=<file>.js` for anything longer than one line.
- Socket.IO traffic: listen with `page.on('websocket', ...)` before reloading.
