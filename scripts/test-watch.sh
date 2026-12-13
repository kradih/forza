#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/.."
temp="$(mktemp -d)"
trap 'rm -r -- "$temp"' EXIT
swiftc -parse -target arm64_32-apple-watchos10.0 ios/App/Shared/*.swift ios/App/Watch/*.swift
swiftc -parse -target arm64-apple-ios16.0 ios/App/Shared/*.swift ios/App/App/*.swift
swiftc ios/App/Shared/Workout.swift ios/App/Watch/Exercise.swift ios/App/App/PhoneJournal.swift \
  tests/WatchTests.swift -o "$temp/WatchTests"
cp ios/App/Watch/Exercises.json "$temp/"
"$temp/WatchTests"
