#!/usr/bin/env bash
# One-time bootstrap for the private Judge0 VM (Ubuntu 22.04, x86_64, t3.small or t3.medium).
# Run as the ubuntu user with sudo. Judge0 CE 1.13.1 needs cgroup v1, so this switches the kernel
# to the legacy hierarchy and asks for a reboot.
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

# 2 GB swap: Judge0 server, workers, Postgres and Redis on 2 GB RAM get tight during compiles.
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo "/swapfile none swap sw 0 0" | sudo tee -a /etc/fstab
fi

sudo mkdir -p /opt/judge0 && sudo chown -R "$USER:$USER" /opt/judge0

echo "Now put docker-compose.yml (infra/docker-compose.judge0-vm.yml) and judge0.conf (from infra/judge0.conf.example) in /opt/judge0."
if [ "${NEED_REBOOT:-0}" = 1 ]; then echo "cgroup v1 enabled: reboot now (sudo reboot), then check: stat -fc %T /sys/fs/cgroup  (should print tmpfs)"; fi
