#!/bin/bash
# props.sh : pack every finished p-*.glb into public/story/props (1024 webp skin)
cd /home/user/couch-world; mkdir -p public/story/props
for pair in gary:gary truck:truck fridge:fridge tv:tv bunk:bunk table:table bikes:bikes bench:bench freezer2c:freezer couch2c:couch; do s=${pair%%:*}; d=${pair##*:}
  if [ -s /home/user/story/gen/p-$s.glb ] && [ ! -s public/story/props/$d.glb ]; then npx gltf-transform resize /home/user/story/gen/p-$s.glb /tmp/$d-a.glb --width 1024 --height 1024 >/dev/null 2>&1 && npx gltf-transform webp /tmp/$d-a.glb public/story/props/$d.glb --quality 86 >/dev/null 2>&1; ls -la public/story/props/$d.glb; fi; done
