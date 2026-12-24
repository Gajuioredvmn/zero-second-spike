#!/bin/bash
# usage: gen_img.sh <name> <promptfile> [aspect] [pose]
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1)
N=$1; A=${3:-3:4}; POSE=${4:-t-pose}
ARGS=(--ai-model nano-banana-pro --aspect-ratio $A --prompt "$(cat $2)")
[ "$POSE" != none ] && ARGS+=(--pose-mode $POSE)
ID=$(./m.sh text-to-image create "${ARGS[@]}" --async --project "$P" --stage $N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))")
echo "$N $ID" | tee -a $W/tasks_img.txt
case "$ID" in ERR*) exit 1;; esac
./m.sh text-to-image wait $ID --timeout 500 --project "$P" --stage $N --workspace $W >/dev/null 2>$W/$N.log
./m.sh download --task-json "$P/task_$ID.json" --kind image --output-dir $W/$N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['ok'],[f.get('path') for f in d['result']['downloads']['files']] if d['result'] else d['error'])"
