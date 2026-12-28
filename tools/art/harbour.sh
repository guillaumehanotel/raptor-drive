#!/bin/bash
# Pictures of Port-à-Sec, joined in one sheet: tools/art/harbour.sh <out name> [hour] [views: names of the lab, or json]
cd "$(dirname "$0")/../.."
dir=bench-results/harbour-$1; export HOUR=${2:-19.15}; [ -n "$3" ] && export VIEWS=$3
mkdir -p "$dir"; rm -f "$dir"/*.png "$dir"/*.jpg; W=${W:-1600} H=${H:-900} timeout ${LIMIT:-150} node tools/lab-shots.mjs "$dir" "$PWD/tools/art/harbour.mjs" 2>&1 | grep -iv 'websocket\|vite\|^    at\|your current\|(browser)\|^(node\|^Support\|trace-warn\|png$\|unpack\|too many errors\|INVALID_OPERATION'
node tools/art/mosaic.mjs "$dir/sheet.png" ${COLS:-2} ${WIDE:-950} $(ls -tr "$dir"/*.png)
node -e 'require("sharp")(process.argv[1]).jpeg({ quality: 88 }).toFile(process.argv[2])' "$dir/sheet.png" "$dir/sheet.jpg"; rm "$dir/sheet.png"
