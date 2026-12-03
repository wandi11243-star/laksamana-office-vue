#!/bin/sh
# Pull-based deploy of the production Office (Dec 2026). GitHub Actions only builds
# and pushes ghcr.io/wandi11243-star/laksamana-office-vue:latest; this script, run by
# office-autodeploy.timer, notices a new digest and asks Dokploy to redeploy. No
# inbound connection from GitHub is needed (the provider dropped GitHub's SSH on
# 3 Dec 2026). The SSH trigger in tools/redeploy-vps.sh stays as a fast path.
set -u
IMG=ghcr.io/wandi11243-star/laksamana-office-vue:latest
HOOK=http://127.0.0.1:3000/api/deploy/compose/aS1yY4g2Nm5KF-yqbV0uR
STATE=/var/lib/office-autodeploy
mkdir -p "$STATE"
exec 9>"$STATE/lock"
flock -n 9 || exit 0

remote=$(timeout 60 docker buildx imagetools inspect "$IMG" --format '{{.Manifest.Digest}}' 2>/dev/null) || { logger -t office-autodeploy "cannot read $IMG from GHCR"; exit 0; }
case "$remote" in sha256:*) ;; *) logger -t office-autodeploy "unexpected digest: $remote"; exit 0 ;; esac
local=$(docker image inspect "$IMG" --format '{{range .RepoDigests}}{{println .}}{{end}}' 2>/dev/null | sed -n 's/.*@//p')
echo "$local" | grep -qx "$remote" && exit 0

# Same digest triggered less than 15 minutes ago: Dokploy is still on it, or it failed;
# retry at most every 15 minutes instead of every run.
if [ -f "$STATE/last" ] && [ "$(cat "$STATE/last")" = "$remote" ] && [ -n "$(find "$STATE/last" -mmin -15)" ]; then
  exit 0
fi
if curl -fsS -m 60 -X POST "$HOOK" >/dev/null; then
  echo "$remote" > "$STATE/last"
  logger -t office-autodeploy "new image $remote: Dokploy redeploy triggered"
else
  logger -t office-autodeploy "new image $remote: Dokploy redeploy call failed"
fi
