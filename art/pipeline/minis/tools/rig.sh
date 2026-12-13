#!/bin/bash
# rig.sh <name> [action ids csv]  : Meshy rig + moves for meshy/<name>r.task -> meshy/<name>-anim.glb (rig ~5 credits, 3 a move)
cd "$(dirname "$0")/.." ; N=$1; IDS=${2:-0,466,502,103,26,342,33,268,97,178}; A="Authorization: Bearer dummy"; C="Content-Type: application/json"
jq1(){ python3 -c "import sys,json;d=json.load(sys.stdin);print(d$1)"; }
RT=$(curl -s -X POST -H "$A" -H "$C" https://api.meshy.ai/openapi/v1/rigging -d "{\"input_task_id\":\"$(cat meshy/${N}r.task)\",\"height_meters\":1.85}" | jq1 "['result']"); echo $RT > meshy/$N-rig.task
for i in $(seq 1 30); do sleep 8; S=$(curl -s -H "$A" https://api.meshy.ai/openapi/v1/rigging/$RT | jq1 "['status']"); case "$S" in SUCC*|FAIL*) break;; esac; done; echo rig $S
ID=$(curl -s -X POST -H "$A" -H "$C" https://api.meshy.ai/openapi/v1/animations -d "{\"rig_task_id\":\"$RT\",\"action_ids\":[$IDS]}" | jq1 "['result']"); echo $ID > meshy/$N-anim.task
for i in $(seq 1 50); do sleep 10; J=$(curl -s -H "$A" https://api.meshy.ai/openapi/v1/animations/$ID); S=$(echo "$J" | jq1 "['status']"); case "$S" in SUCC*|FAIL*) break;; esac; done; echo anim $S
echo "$J" | python3 -c "
import sys,json,urllib.request
d=json.load(sys.stdin);urllib.request.urlretrieve(d['result']['animation_glb_url'],'meshy/$N-anim.glb')"
