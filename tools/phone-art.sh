#!/usr/bin/env bash
# Regenerate size variants of the existing sheets. Full art stays in the gallery.
set -euo pipefail
for spec in "emblems 512" "items 512" "people 660" "faces 360"; do
  read -r sheet width <<< "$spec"
  convert "$sheet.webp" -resize "${width}x" -quality 82 "thumb-$sheet.webp"
done
