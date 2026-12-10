#!/usr/bin/env bash
# Trigger a Render deploy through the service's Deploy Hook, then poll the
# Render API until the deploy is live or has failed, and write a job summary.
#
# Env:
#   RENDER_DEPLOY_HOOK_URL  Deploy Hook URL (https://api.render.com/deploy/srv-...?key=...)
#   RENDER_API_KEY          Render API key, used only to read the deploy status
#   TIMEOUT_SECONDS         Give up after this long (default 1500)
#   POLL_SECONDS            Delay between status checks (default 15)
set -euo pipefail

timeout="${TIMEOUT_SECONDS:-1500}"
poll="${POLL_SECONDS:-15}"
api="https://api.render.com/v1"
summary="${GITHUB_STEP_SUMMARY:-/dev/stderr}"

if [ -z "${RENDER_DEPLOY_HOOK_URL:-}" ] || [ -z "${RENDER_API_KEY:-}" ]; then
  # A push to master before the Render service is set up should not fail.
  if [ "${GITHUB_EVENT_NAME:-}" = "push" ]; then
    echo "::notice::RENDER_DEPLOY_HOOK_URL or RENDER_API_KEY is not set; skipping the deploy."
    exit 0
  fi
  echo "::error::Set the secrets RENDER_DEPLOY_HOOK_URL and RENDER_API_KEY first."
  exit 1
fi

service_id=$(sed -nE 's#^.*/deploy/(srv-[A-Za-z0-9]+).*$#\1#p' <<<"$RENDER_DEPLOY_HOOK_URL")
if [ -z "$service_id" ]; then
  echo "::error::Cannot read the service id from RENDER_DEPLOY_HOOK_URL."
  exit 1
fi

render_get() {
  curl --fail-with-body --silent --show-error --retry 3 \
    -H "Authorization: Bearer $RENDER_API_KEY" \
    -H "Accept: application/json" \
    "$api$1"
}

# No --retry here: a retried POST could start a second deploy.
response=$(curl --fail-with-body --silent --show-error -X POST "$RENDER_DEPLOY_HOOK_URL")
deploy_id=$(jq -r '.deploy.id // empty' <<<"$response" 2>/dev/null || true)
if [ -z "$deploy_id" ]; then
  # The hook answered without a deploy id: take the newest deploy instead.
  sleep 5
  deploy_id=$(render_get "/services/$service_id/deploys?limit=1" | jq -r '.[0].deploy.id // empty')
fi
if [ -z "$deploy_id" ]; then
  echo "::error::Deploy triggered, but its id could not be found."
  exit 1
fi
echo "Triggered deploy $deploy_id of $service_id"

start=$SECONDS
status=""
deploy="{}"
while :; do
  deploy=$(render_get "/services/$service_id/deploys/$deploy_id")
  current=$(jq -r '.status' <<<"$deploy")
  if [ "$current" != "$status" ]; then
    status=$current
    echo "$(date -u +%H:%M:%S) $status"
  fi
  case "$status" in
    live | build_failed | update_failed | pre_deploy_failed | canceled | deactivated) break ;;
  esac
  if ((SECONDS - start >= timeout)); then
    status="timed out after ${timeout}s"
    break
  fi
  sleep "$poll"
done

commit=$(jq -r '(.commit.id // "unknown") | .[0:7]' <<<"$deploy")
message=$(jq -r '(.commit.message // "") | split("\n")[0] | gsub("\\|"; "\\|")' <<<"$deploy")
{
  echo "### Render deploy: $status"
  echo
  echo "| | |"
  echo "|---|---|"
  echo "| Deploy | \`$deploy_id\` |"
  echo "| Commit | \`$commit\` $message |"
  echo "| Duration | $((SECONDS - start))s |"
  echo "| Logs (Render account needed) | https://dashboard.render.com/web/$service_id/deploys/$deploy_id |"
} >>"$summary"

if [ "$status" != "live" ]; then
  echo "::error::Render deploy $deploy_id ended with status: $status"
  exit 1
fi
echo "Deploy $deploy_id is live (commit $commit)."
