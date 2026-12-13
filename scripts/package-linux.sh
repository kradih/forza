#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
# Avoid embedding the builder's home directory in Rust panic locations.
export RUSTFLAGS="${RUSTFLAGS:-} --remap-path-prefix=$HOME=/build --remap-path-prefix=$PWD=/build/forza"
npm run linux
archive="dist/forza-linux-$(uname -m).tar.gz"
tar --owner=0 --group=0 --numeric-owner --transform='s,^,forza/,' -czf "$archive" \
  dist/forza-linux public/icon.svg src-tauri/icons/icon.png scripts/forza.desktop scripts/install-omarchy.sh
(cd dist && sha256sum "$(basename "$archive")" > "$(basename "$archive").sha256")
