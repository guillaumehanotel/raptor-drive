#!/usr/bin/env bash
# Rebuild the fuel site from WSL with the Windows Blender, in the background.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
BLENDER="${BLENDER:-/mnt/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$BLENDER" -b --factory-startup -P "$(wslpath -w "$HERE/${1:-build_fuel.py}")" 2>&1 | grep -vE '^(Read|Info|Fra:|$)' | tail -n "${TAIL:-40}"
