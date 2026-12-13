#!/bin/sh
# opt2.sh <name> <triangles> <texture px>: meshy/<name>.glb -> public/plunge/world/<name>.glb
# (thinned in Blender, which keeps silhouettes better than gltf-transform simplify; texture resized, webp)
cd "$(dirname "$0")/../../.." && python3 art/pipeline/minis/tools/thin.py art/pipeline/world/meshy/$1.glb /tmp/w-$1.glb $2 >/dev/null 2>&1 && npx gltf-transform resize /tmp/w-$1.glb /tmp/w-$1.glb --width $3 --height $3 >/dev/null 2>&1 && npx gltf-transform webp /tmp/w-$1.glb public/plunge/world/$1.glb --quality 80 >/dev/null 2>&1 && echo "$1 $(ls -la public/plunge/world/$1.glb | awk '{print $5}') bytes"
