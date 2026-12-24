#!/bin/bash
# usage: gen_3d.sh <name> <image_task_id> [polycount] : textured low-poly model, then auto-rig, then download both
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1)
N=$1; IMG=$2; POLY=${3:-12000}
sub() { python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))"; }
ID=$(./m.sh image-to-3d create --input-task-id $IMG --model-type smart-topology --target-polycount $POLY --should-texture true --enable-pbr false --texture-resolution 2k --pose-mode t-pose --target-formats glb --async --project "$P" --stage $N-model --workspace $W | sub)
echo "$N model $ID" | tee -a $W/tasks_3d.txt
case "$ID" in ERR*) exit 1;; esac
./m.sh image-to-3d wait $ID --timeout 900 --project "$P" --stage $N-model --workspace $W 2>$W/$N-model.log | python3 -c "import sys,json;d=json.load(sys.stdin);t=(d['result'] or {}).get('task') or {};print('model',d['ok'],t.get('status'),t.get('consumed_credits'),d.get('error'))"
./m.sh download --task-json "$P/task_$ID.json" --model-format glb --output $W/$N.glb --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print('dl',d['ok'],d.get('error'))"
RID=$(./m.sh rigging create --input-task-id $ID --height-meters 1.76 --async --project "$P" --stage $N-rig --workspace $W | sub)
echo "$N rig $RID" | tee -a $W/tasks_3d.txt
case "$RID" in ERR*) exit 1;; esac
./m.sh rigging wait $RID --timeout 900 --project "$P" --stage $N-rig --workspace $W 2>$W/$N-rig.log | python3 -c "import sys,json;d=json.load(sys.stdin);t=(d['result'] or {}).get('task') or {};print('rig',d['ok'],t.get('status'),t.get('consumed_credits'),d.get('error'))"
./m.sh download --task-json "$P/task_$RID.json" --asset result.rigged_character_glb_url --output $W/${N}_rig.glb --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print('dl rig',d['ok'],d.get('error'))"
