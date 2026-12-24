#!/bin/bash
# usage: gen_motion.sh <name> <mode> <seconds> <prompt>
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1); mkdir -p $W/motion
N=$1
ID=$(./m.sh text-to-motion create --prompt "$4" --mode $2 --duration $3 --async --project "$P" --stage mo-$N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))")
echo "$N $2 $ID" | tee -a $W/tasks_motion.txt
case "$ID" in ERR*) exit 1;; esac
./m.sh text-to-motion wait $ID --timeout 600 --project "$P" --stage mo-$N --workspace $W 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);t=(d['result'] or {}).get('task') or {};print('$N',t.get('status'),t.get('consumed_credits'),d.get('error') or '')"
./m.sh download --task-json "$P/task_$ID.json" --kind motion --output-dir $W/motion/$N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print('$N',d['ok'],[f.get('path') for f in d['result']['downloads']['files']] if d['result'] else d['error'])"
