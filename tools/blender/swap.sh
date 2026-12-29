#!/bin/sh
# Bake to a side folder and put glb and textures in public/models together at the end, so the running game never sees a mix.
# usage: tools/blender/swap.sh quick exterior            one quick run
#        tools/blender/swap.sh full exterior front tower  final quality, group by group (the chip is freed in between); name EVERY group
cd "$(dirname "$0")/../.." || exit 1
mode=$1; s=$2; shift 2; D="$PWD/.cache/stage-$s-$$"; mkdir -p "$D" || exit 1; export YONAKA_OUT="$D"
if [ "$mode" = quick ]; then tools/blender/run.sh "$s" --quick; else tools/blender/run.sh "$s" --prepare && for g in "$@"; do tools/blender/run.sh bake_one "$s" "$g" || break; sleep 1; done; fi
n=$(ls "$D"/*.webp 2>/dev/null | wc -l); [ -f "$D/$s.glb" ] || { echo "SWAP no glb, nothing replaced"; exit 1; }
if [ "$mode" = full ] && [ "$n" -ne $(( $# * 2 )) ]; then echo "SWAP $n textures for $# groups, nothing replaced, see $D"; exit 1; fi
mv -f "$D"/* public/models/ && rmdir "$D" && echo "SWAP $s done: $n textures"
