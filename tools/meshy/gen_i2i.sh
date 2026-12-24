#!/bin/bash
# usage: gen_i2i.sh <name> <aspect> <promptfile> <ref1[,ref2]> : edit/variation image from references, then download
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1)
N=$1
ID=$(./m.sh image-to-image create --ai-model nano-banana-pro --aspect-ratio $2 --prompt "$(cat $3)" --reference-image-urls "$4" --async --project "$P" --stage $N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))")
echo "$N $ID" | tee -a $W/tasks_img.txt
case "$ID" in ERR*) exit 1;; esac
./m.sh image-to-image wait $ID --timeout 500 --project "$P" --stage $N --workspace $W >/dev/null 2>$W/$N.log
./m.sh download --task-json "$P/task_$ID.json" --kind image --output-dir $W/$N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print('$N',d['ok'],d.get('error'))"
