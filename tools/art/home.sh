#!/bin/bash
# Pictures of Pete's garage, joined in one sheet: tools/art/home.sh <out name> [hour] [views: names of the lab, or json] ; STATE=0|1|2, WEAR='{"paint":"brick","pieces":["rack"]}'
# Each run has its own new directory: nothing is ever overwritten.
cd "$(dirname "$0")/../.."
dir=bench-results/home-$1-$(date +%H%M%S); export HOUR=${2:-17}; [ -n "$3" ] && export VIEWS=$3
mkdir -p "$dir"; W=${W:-1600} H=${H:-900} timeout ${LIMIT:-150} node tools/lab-shots.mjs "$dir" "$PWD/tools/art/home.mjs" 2>&1 | grep -iv 'websocket\|vite\|^    at\|your current\|(browser)\|^(node\|^Support\|trace-warn\|png$'
node tools/art/mosaic.mjs "$dir/sheet.png" ${COLS:-2} ${WIDE:-950} $(ls -tr "$dir"/*.png)
node -e 'require("sharp")(process.argv[1]).jpeg({ quality: 88 }).toFile(process.argv[2])' "$dir/sheet.png" "$dir/sheet.jpg"; echo "$dir/sheet.jpg"
