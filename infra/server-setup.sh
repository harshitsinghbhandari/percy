#!/usr/bin/env bash
# One-time bootstrap for the EC2 box (Ubuntu 22.04, t3.medium). Run as the ubuntu user with sudo.
# Judge0 CE 1.13.1 needs cgroup v1, so this switches the kernel to the legacy hierarchy and asks for a reboot.
set -euo pipefail

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

# cgroup v1 for Judge0's isolate sandbox.
if ! grep -q "systemd.unified_cgroup_hierarchy=0" /etc/default/grub; then
  sudo sed -i 's/^GRUB_CMDLINE_LINUX="\(.*\)"/GRUB_CMDLINE_LINUX="\1 systemd.unified_cgroup_hierarchy=0 SYSTEMD_CGROUP_ENABLE_LEGACY_FORCE=1"/' /etc/default/grub
  sudo update-grub
  NEED_REBOOT=1
fi

# 2 GB swap: Judge0 + the app on 4 GB RAM gets tight during compiles.
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo "/swapfile none swap sw 0 0" | sudo tee -a /etc/fstab
fi

sudo mkdir -p /opt/percy/data/backups && sudo chown -R "$USER:$USER" /opt/percy
# The container runs as uid 1000 (node); make the data dir writable for it.
sudo chown -R 1000:1000 /opt/percy/data

# Daily SQLite backup at 03:30 IST (22:00 UTC).
( crontab -l 2>/dev/null | grep -v percy-backup ; echo "0 22 * * * /opt/percy/backup.sh >> /opt/percy/data/backups/backup.log 2>&1 # percy-backup" ) | crontab -

echo "Now put .env and judge0.conf in /opt/percy (see .env.example and judge0.conf.example)."
if [ "${NEED_REBOOT:-0}" = 1 ]; then echo "cgroup v1 enabled: reboot now (sudo reboot), then check: stat -fc %T /sys/fs/cgroup  (should print tmpfs)"; fi
