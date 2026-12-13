#!/usr/bin/env bash
# Daily SQLite backup: an online, consistent copy via SQLite's backup API, kept 14 days.
# Optional: set BACKUP_S3_URI (e.g. s3://my-bucket/percy) and install the AWS CLI to also copy it to S3.
set -euo pipefail
cd /opt/percy
STAMP=$(date -u +%Y%m%d-%H%M)
docker compose exec -T app node -e "require('better-sqlite3')('/app/data/percy.db',{readonly:true}).backup('/app/data/backups/percy-$STAMP.db').then(()=>console.log('ok'))"
find data/backups -name 'percy-*.db' -mtime +14 -delete
if [ -n "${BACKUP_S3_URI:-}" ] && command -v aws >/dev/null; then aws s3 cp "data/backups/percy-$STAMP.db" "$BACKUP_S3_URI/"; fi
echo "backup percy-$STAMP.db done"
