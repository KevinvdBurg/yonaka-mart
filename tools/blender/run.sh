#!/bin/sh
# Run a Blender scene script. Two at a time at most, never two of the same scene; the second only when the Mac has room.
# usage: tools/blender/run.sh oden [--quick] [other flags for the script]
cd "$(dirname "$0")/../.." || exit 1
s=$1; shift; key=$s; [ "$s" = bake_one ] && key=$1
room() { l=$(sysctl -n vm.loadavg | awk '{print int($2)}'); m=$(memory_pressure 2>/dev/null | awk '/free percentage/{print int($NF)}'); [ "$l" -lt 20 ] && [ "${m:-0}" -ge 25 ]; }
free() { rm -f "$1/pid" "$1/key"; rmdir "$1" 2>/dev/null; }
A=/tmp/yonaka-gpu.lock; B=/tmp/yonaka-gpu2.lock; LOCK=; n=0
while :; do
  for L in $A $B; do
    pid=$(cat $L/pid 2>/dev/null); [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null && free $L
    O=$B; [ $L = $B ] && O=$A && { [ -d $A ] && room || continue; }
    [ "$(cat $O/key 2>/dev/null)" = "$key" ] && continue
    if mkdir $L 2>/dev/null; then echo $$ > $L/pid; echo "$key" > $L/key; LOCK=$L; trap 'free $LOCK' EXIT; trap 'exit 130' INT TERM
      [ "$(cat $O/key 2>/dev/null)" = "$key" ] && [ $L = $B ] && { free $L; LOCK=; continue; }; break; fi
  done
  [ -n "$LOCK" ] && break
  n=$((n+1)); [ $n -gt 540 ] && echo "GPU busy for 9 minutes, gave up" && exit 3; sleep 1; done
set -o pipefail
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P "tools/blender/scenes/$s.py" -- "$@" 2>&1 | grep -E '^(BAKE|EXPORT|INFO)|Error|Traceback|File "|line [0-9]+|^\w*Exception' 
