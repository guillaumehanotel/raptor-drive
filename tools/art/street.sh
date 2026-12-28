#!/bin/bash
# Pictures of the street, joined in one sheet: tools/art/street.sh <out name> [hour] ['<views json>']
cd "$(dirname "$0")/../.."
dir=bench-results/street-$1; export HOUR=${2:-15.75}; [ -n "$3" ] && export VIEWS=$3
rm -f "$dir"/*.png; W=${W:-1300} H=${H:-731} timeout 160 node tools/lab-shots.mjs "$dir" "$PWD/tools/art/street.mjs" 2>&1 | grep -v '^(node\|^Support\|trace-warn\|png$'
node tools/art/mosaic.mjs "$dir/sheet.png" ${COLS:-2} ${WIDE:-950} $(ls -tr "$dir"/*.png | grep -v sheet)
