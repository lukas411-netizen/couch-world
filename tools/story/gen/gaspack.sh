#!/bin/bash
# gaspack.sh : pack every finished gas station sculpt into public/story/props (1024 webp skin)
cd /home/user/couch-world
for pair in deer:deer coon:coon pump:pump tankerc:tanker counter:counter slush:slush capsule:capsule icec:ice dumpster:dumpster picnic:picnic payphonec:payphone shelf:shelf signc:sign; do s=${pair%%:*}; d=${pair##*:}
  if [ -s /home/user/story/gen/p-$s.glb ] && [ ! -s public/story/props/$d.glb ]; then npx gltf-transform resize /home/user/story/gen/p-$s.glb /tmp/$d-a.glb --width 1024 --height 1024 >/dev/null 2>&1 && npx gltf-transform webp /tmp/$d-a.glb public/story/props/$d.glb --quality 86 >/dev/null 2>&1; ls -la public/story/props/$d.glb; fi; done
