#!/bin/bash
# Pictures of Les Balcons, joined in one sheet: tools/art/cliff.sh <out name> [hour] ['<views json>']
# VIEWS: '["arrival","bridge"]' (places of the lab), or '{"name":[[x,y,z],[x,y,z]]}' in the frame of the town. BASE: a server already running.
cd "$(dirname "$0")/../.."
dir=bench-results/cliff-$1; export HOUR=${2:-17.5}; [ -n "$3" ] && export VIEWS=$3
mkdir -p "$dir"; touch "$dir/.start"
W=${W:-1672} H=${H:-941} timeout 170 node tools/lab-shots.mjs "$dir" "$PWD/tools/art/cliff.mjs" 2>&1 | grep -v '^(node\|^Support\|trace-warn\|png$'
# Only the pictures of this run.
node tools/art/mosaic.mjs "$dir/sheet.png" ${COLS:-2} ${WIDE:-950} $(find "$dir" -name '*.png' -newer "$dir/.start" ! -name sheet.png -printf '%T@ %p\n' | sort -n | cut -d' ' -f2)
