#!/bin/bash
# usage: gen_lib.sh <name> <action id>   (library animation on the ace rig, 3 credits)
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1)
ID=$(./m.sh animate create --rig-task-id 01a29eb8-3aa7-70d5-99b3-e0374743a790 --action-id $2 --async --project "$P" --stage an-$1 --workspace $W 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))")
echo "$1 $2 $ID" | tee -a $W/tasks_lib.txt
case "$ID" in ERR*) exit 1;; esac
./m.sh animate wait $ID --timeout 600 --project "$P" --stage an-$1 --workspace $W 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);t=(d['result'] or {}).get('task') or {};print('$1',t.get('status'),t.get('consumed_credits'),d.get('error') or '')"
U=$(python3 -c "
import json,re; s=json.dumps(json.load(open('$P/task_$ID.json'))); m=re.search(r'\"animation_glb_url\": \"([^\"]+)\"',s); print(m[1] if m else '')")
curl -s -m 120 -o $W/motion/$1.glb "$U"; ls -la $W/motion/$1.glb | awk '{print $5,$9}'
