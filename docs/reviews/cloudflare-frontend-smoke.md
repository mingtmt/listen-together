# Smoke test: Worker Preview, PR #4 (2026-12-10)
URL: https://build-cloudflare-frontend-listen-together.btminh-dev.workers.dev (branch alias; deployed commit not verifiable from outside, expected 67bd4c3)

## Verdict: FAIL on AC-4 as written (curl); the app works in a current browser

| Check | Result |
|---|---|
| 1. AC-3 REST and Socket.IO go to Render | PASS |
| 2. AC-4 deep links, browser | PASS |
| 2. AC-4 deep links, `curl -I` | FAIL (404) |
| 3. AC-5 register, room, track, sync | PASS |
| 4. Console errors | PASS (none) |

## Finding: deep links return 404 without `Sec-Fetch-Mode: navigate`
- `curl -I <url>/room/5081D4` -> 404, body "Not found". Same for /login, /playlists, /library. `/` is 200.
- With header `Sec-Fetch-Mode: navigate` -> 200 index.html. `Accept: text/html` or a Mozilla user agent alone -> 404.
- Affects link-preview bots (invite links) and browsers that do not send the header (e.g. Safari before 16.4). The vercel.json rewrite serves these, so it is a regression if production behaves the same.
- Local `wrangler dev` returned 200 to plain curl, so earlier local checks missed it. Cause not determined; production not checked.
- Also: a missing /assets/*.js without the header is 404, not the 200 that the spec edge case now describes.
- Recommendation: merging is low risk while Vercel runs in parallel. Run `curl -I` on a production deep link before disconnecting Vercel; if it is 404, fix first.

## Details
- AC-3: hosts seen: the workers.dev URL and listen-together-m69p.onrender.com (REST, polling, wss socket.io). No localhost. (YouTube/Google hosts filtered out; noembed.com used for track titles.)
- AC-4 browser: 200 + render on goto and reload for /room/5081D4, /playlists, /playlists/<id>; logged out, /login, /room/5081D4, /playlists/abc end on the login screen.
- AC-5 (host + listener, two browsers): play, pause, seek (paused and playing), next all followed. Offset about 0-0.1 s after play/seek; about 0.9 s after next, still there after pause.
- Console: no errors; only a Chrome WebGPU `powerPreference` warning.
- First registration attempt did not finish within 100 s (probably Render cold start); the retry succeeded.

## Data created in production (not deleted)
- Accounts: qa-cf-host, qa-cf-guest
- Room: qa-cf-room, id 5081D4, 2 tracks queued, paused; visible in the open-rooms list
- qa-cf-host library: "Big Buck Bunny" (aqz-KE-bpKQ), "Sintel" (eRsGyueVLvQ)
- qa-cf-host playlist: qa-cf-playlist, id aa835bb6-3c82-4c22-8345-dcd1cc37d9d1 (empty)

## Not checked
AC-2 and production URL, AC-6 build log, other themes, mobile, Safari/Firefox.

## Local changes
docs/qa/playbook.md updated (uncommitted). Browser sessions closed, snapshots and scripts removed.
