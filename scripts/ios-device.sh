#!/bin/bash
set -euo pipefail

# Build one device binary for both iPhone and iPad from the Capacitor project.
# A local development team and its profiles can be configured in Xcode.
cd "$(dirname "$0")/.."
if ! command -v xcodebuild >/dev/null; then
  echo "Se necesita un Mac con Xcode para compilar la app de iPhone y iPad." >&2
  exit 1
fi

options=()
if [[ -n "${FORZA_TEAM:-}" ]]; then
  options+=("DEVELOPMENT_TEAM=$FORZA_TEAM" CODE_SIGN_STYLE=Automatic)
  destination="dist/Forza-iOS.app"
else
  options+=(CODE_SIGNING_ALLOWED=NO)
  destination="dist/Forza-iOS-sin-firmar.app"
fi
if [[ -n "${FORZA_BUNDLE_ID:-}" ]]; then
  options+=("PRODUCT_BUNDLE_IDENTIFIER=$FORZA_BUNDLE_ID")
fi

xcodebuild -project ios/App/App.xcodeproj -scheme App \
  -configuration Release -destination 'generic/platform=iOS' \
  -derivedDataPath "$PWD/dist/xcode" "${options[@]}" build

ditto "dist/xcode/Build/Products/Release-iphoneos/App.app" "$destination"
echo "Aplicación de iPhone y iPad en $destination"
