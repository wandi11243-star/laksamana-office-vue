# VPS: pull-based redeploy of the production Office

Installed on the Dokploy VPS on 3 Dec 2026, after the provider started dropping
GitHub Actions' SSH to the VPS. GitHub only builds and pushes the image; the VPS
notices a new `:latest` digest on GHCR and asks Dokploy to redeploy.

| File | On the VPS |
|---|---|
| `office-autodeploy.sh` | `/usr/local/sbin/office-autodeploy.sh` (mode 755) |
| `office-autodeploy.service` | `/etc/systemd/system/office-autodeploy.service` |
| `office-autodeploy.timer` | `/etc/systemd/system/office-autodeploy.timer` (every 2 minutes) |

Install or update (as root on the VPS):

```bash
systemctl daemon-reload && systemctl enable --now office-autodeploy.timer
```

Log: `journalctl -t office-autodeploy`. State: `/var/lib/office-autodeploy/last` (the
last digest it triggered; the same digest is retried at most every 15 minutes).
The script reads GHCR with the registry login already in `/root/.docker/config.json`
and calls the Dokploy compose webhook on `127.0.0.1:3000`, so nothing needs to reach
the VPS from outside.
