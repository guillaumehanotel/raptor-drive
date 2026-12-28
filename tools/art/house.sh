#!/bin/bash
# Pictures of one house of the quarter, joined in one sheet: bench-results/house-<id>[-<hour>]/sheet.png
#   tools/art/house.sh bakery 15.75 '{"front":[[1.2,1.9,13],[0,2.9,0]],"near":[[-1,1.6,4],[-2,1.6,0]]}'
# Each view: eye then point looked at, in the frame of the house (x along the street, y up, z toward the street).
cd "$(dirname "$0")/../.."
id=$1; hour=${2:-15.75}; dir=bench-results/house-$id-$hour
export HOUSE=$id HOUR=$hour; [ -n "$3" ] && export VIEWS=$3
rm -f "$dir"/*.png; W=${W:-1300} H=${H:-760} timeout 110 node tools/lab-shots.mjs "$dir" "$PWD/tools/art/house.mjs" 2>&1 | grep -v '^(node\|^Support\|trace-warn\|png$'
node tools/art/mosaic.mjs "$dir/sheet.png" 2 950 $(ls -tr "$dir"/*.png | grep -v sheet)
