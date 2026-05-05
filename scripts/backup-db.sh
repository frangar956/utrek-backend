#!/bin/bash
# ============================================================================
# UshuaiaTrek - Database Backup Script
# Usage: ./scripts/backup-db.sh
# Requires: pg_dump, gzip
# ============================================================================

set -euo pipefail

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
DATABASE_URL="${DATABASE_URL:?DATABASE_URL environment variable is required}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/utrek_backup_${TIMESTAMP}.sql.gz"

# Create backup directory
mkdir -p "${BACKUP_DIR}"

echo "Starting database backup..."
echo "Timestamp: ${TIMESTAMP}"

# Run backup
pg_dump "${DATABASE_URL}" \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  | gzip > "${BACKUP_FILE}"

BACKUP_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
echo "Backup created: ${BACKUP_FILE} (${BACKUP_SIZE})"

# Clean up old backups
if [ "${RETENTION_DAYS}" -gt 0 ]; then
  echo "Removing backups older than ${RETENTION_DAYS} days..."
  find "${BACKUP_DIR}" -name "utrek_backup_*.sql.gz" -mtime "+${RETENTION_DAYS}" -delete
  echo "Cleanup complete"
fi

echo "Backup complete"
