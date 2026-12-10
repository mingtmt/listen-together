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
- A missing path returns `index.html` with 200. A plain `curl` and a browser module request may differ in headers, so confirm asset behaviour in the browser too.

## Browser

- `playwright-cli -s=<name> open --headed <url>`, run from the temp folder so `.playwright-cli/` snapshots land there.
- `backend.example.invalid` makes every API call fail with `ERR_NAME_NOT_RESOLVED`; login cannot succeed.
- To render protected routes, set a fake session in the throwaway browser: `localstorage-set lt:session '{"state":{"user":{"name":"qa","preferences":{}},"token":"fake"},"version":1}'`.
- Stale-chunk simulation: open a room, move `dist/assets/StageView-*.js` away, click "Sân khấu", then check `#root` children.
