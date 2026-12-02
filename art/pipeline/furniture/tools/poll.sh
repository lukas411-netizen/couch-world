#!/bin/bash
# poll.sh id name: wait for a Meshy text-to-3d task, then download its glb and thumbnail
id=$1; n=$2
for i in $(seq 1 120); do
  j=$(curl -s https://api.meshy.ai/openapi/v2/text-to-3d/$id)
  s=$(echo "$j" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['status'],d.get('progress'))")
  case "$s" in SUCCEEDED*) break;; FAILED*|CANCELED*) echo "$n $s"; echo "$j" > $n.err; exit 1;; esac
  sleep 10
done
echo "$j" > $n.json
u=$(echo "$j" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['model_urls']['glb'])"); t=$(echo "$j" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('thumbnail_url',''))")
curl -s -o $n.glb "$u"; [ -n "$t" ] && curl -s -o $n.png "$t"; ls -la $n.glb; echo "$n done"
