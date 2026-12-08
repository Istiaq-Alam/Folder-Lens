#!/usr/bin/env bash
# Folder Lens shell demo — safe to read, not to run on production.
set -euo pipefail

APP_NAME="folder-lens"
BUILD_DIR="dist"
RELEASE_DIR="releases"
VERSION="${1:-1.0.0}"
TARGET="production"

log() {
  printf '[%s] %s\n' "$(date +%H:%M:%S)" "$*"
}

clean() {
  log "Cleaning $BUILD_DIR"
  rm -rf "$BUILD_DIR"
  mkdir -p "$BUILD_DIR"
}

build_assets() {
  clean
  log "Copying assets for $APP_NAME $VERSION"
  cp preview.html "$BUILD_DIR/index.html"
  mkdir -p "$BUILD_DIR/assets"
  cp theme.css "$BUILD_DIR/assets/theme.css"
  cp app.js "$BUILD_DIR/assets/app.js"
  find "$BUILD_DIR" -type f -print
}

package_release() {
  build_assets
  mkdir -p "$RELEASE_DIR"
  tar -czf "$RELEASE_DIR/$APP_NAME-$VERSION.tar.gz" -C "$BUILD_DIR" .
  log "Created $RELEASE_DIR/$APP_NAME-$VERSION.tar.gz"
}

publish_release() {
  if [ "$TARGET" != "production" ]; then
    log "Skipping publish for $TARGET"
    return 0
  fi
  package_release
  rsync -av "$RELEASE_DIR/" "deploy@example.com:/srv/$APP_NAME/"
  log "Published $VERSION"
}

show_help() {
  echo "Usage: bash deploy.sh [version]"
  echo "  version   Release version (default: 1.0.0)"
}

main() {
  if [ "${1:-}" = "--help" ]; then
    show_help
    return 0
  fi
  log "Starting $APP_NAME $VERSION"
  publish_release
  log "Done"
}

main "$@"
