#!/usr/bin/env bash
# One-time Percy setup on the hub VM (Amazon Linux 2023, arm64, t4g.small). Run as ec2-user with sudo.
# The hub already runs Caddy and other services: this only adds Docker if missing, /opt/percy and the
# backup cron. No cgroup change (that is only needed on the Judge0 VM).
set -euo pipefail

if ! command -v docker >/dev/null; then
  sudo dnf install -y docker
  sudo systemctl enable --now docker
  sudo usermod -aG docker "$USER"
fi
# AL2023's docker package has no compose plugin.
if ! docker compose version >/dev/null 2>&1 && ! sudo docker compose version >/dev/null 2>&1; then
  sudo mkdir -p /usr/local/lib/docker/cli-plugins
  sudo curl -fsSL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" -o /usr/local/lib/docker/cli-plugins/docker-compose
  sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
fi
# AL2023 ships without cron.
if ! command -v crontab >/dev/null; then
  sudo dnf install -y cronie
  sudo systemctl enable --now crond
fi

sudo mkdir -p /opt/percy/data/backups && sudo chown -R "$USER:$USER" /opt/percy
# The container runs as uid 1000 (node); make the data dir writable for it.
sudo chown -R 1000:1000 /opt/percy/data

# Daily SQLite backup at 03:30 IST (22:00 UTC).
( crontab -l 2>/dev/null | grep -v percy-backup ; echo "0 22 * * * /opt/percy/backup.sh >> /opt/percy/data/backups/backup.log 2>&1 # percy-backup" ) | crontab -

echo "Now put .env (from .env.example, JUDGE0_URL=http://<judge0-private-ip>:2358) in /opt/percy,"
echo "and add infra/Caddyfile's site block to the hub's Caddy. Log out and back in if you were just added to the docker group."
