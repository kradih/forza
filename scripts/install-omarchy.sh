#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
data="${XDG_DATA_HOME:-$HOME/.local/share}"
install -Dm755 dist/forza-linux "$HOME/.local/bin/forza"
install -Dm644 public/icon.svg "$data/icons/hicolor/scalable/apps/forza.svg"
install -Dm644 src-tauri/icons/icon.png "$data/icons/hicolor/512x512/apps/forza.png"
install -Dm644 scripts/forza.desktop "$data/applications/forza.desktop"
if command -v update-desktop-database >/dev/null; then
  update-desktop-database "$data/applications"
fi
