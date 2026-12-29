#!/bin/sh
# Full-quality bake: lay out once, then bake each group from that saved file. The chip is freed between groups.
# usage: tools/blender/full.sh exterior front tower props ground far lanterns laundry
cd "$(dirname "$0")/../.." || exit 1; s=$1; shift
tools/blender/run.sh "$s" --prepare || exit 1
for g in "$@"; do tools/blender/run.sh bake_one "$s" "$g" || exit 1; sleep 2; done
