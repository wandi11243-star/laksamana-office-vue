#!/usr/bin/env bash
# Triggers the Dokploy redeploy of the Office stack by SSHing to the VPS with the
# restricted deploy key (it can only run /usr/local/sbin/redeploy-office.sh).
#
# Needs DEPLOY_SSH_KEY and DEPLOY_SSH_KNOWN_HOSTS in the environment (GitHub secrets).
# Why retries: the VPS's sshd is under constant brute-force from the internet and drops
# legitimate connections in bursts (MaxStartups throttling), so a single try can fail
# even though the next one works.
set -u

if [ -z "${DEPLOY_SSH_KEY:-}" ] || [ -z "${DEPLOY_SSH_KNOWN_HOSTS:-}" ]; then
  echo "No deploy SSH key: image pushed, press Deploy in Dokploy."
  exit 0
fi

install -m 700 -d ~/.ssh
echo "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key && chmod 600 ~/.ssh/deploy_key
echo "$DEPLOY_SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts

for try in 1 2 3 4 5 6 7 8; do
  if timeout 45 ssh -i ~/.ssh/deploy_key -o IdentitiesOnly=yes -o BatchMode=yes \
    -o ConnectTimeout=15 -o StrictHostKeyChecking=yes \
    root@202.10.45.74 redeploy-office-production; then
    echo "Dokploy redeploy triggered (try $try)."
    exit 0
  fi
  echo "Try $try failed; retrying in 20s..."
  sleep 20
done

echo "Could not reach the VPS over SSH after 8 tries: press Deploy in Dokploy." >&2
exit 1
