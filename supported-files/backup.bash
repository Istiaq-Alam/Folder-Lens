#!/usr/bin/env bash
# Folder Lens backup demo
set -euo pipefail

SOURCE_DIR="${1:-$HOME/projects}"
BACKUP_ROOT="${BACKUP_ROOT:-$HOME/backups/folder-lens}"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
KEEP_DAYS="${KEEP_DAYS:-14}"

ensure_dirs() {
  mkdir -p "$BACKUP_ROOT"
  echo "Backup root: $BACKUP_ROOT"
}

create_archive() {
  ensure_dirs
  local name="demonstration-$STAMP"
  local target="$BACKUP_ROOT/$name.tar.gz"
  echo "Archiving $SOURCE_DIR"
  tar -czf "$target" --exclude=node_modules --exclude=.git "$SOURCE_DIR"
  echo "Wrote $target"
  echo "$target"
}

prune_old() {
  echo "Removing archives older than $KEEP_DAYS days"
  find "$BACKUP_ROOT" -name 'demonstration-*.tar.gz' -mtime "+$KEEP_DAYS" -delete
}

verify_archive() {
  local archive="$1"
  if [ -f "$archive" ]; then
    echo "Archive verified: $archive"
    return 0
  fi
  echo "Archive missing: $archive" >&2
  return 1
}

main() {
  if [ ! -d "$SOURCE_DIR" ]; then
    echo "No such directory: $SOURCE_DIR" >&2
    return 1
  fi
  local archive
  archive="$(create_archive)"
  verify_archive "$archive"
  prune_old
  echo "Backup complete"
}

main "$@"
