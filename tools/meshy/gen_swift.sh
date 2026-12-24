#!/bin/bash
# usage: gen_swift.sh <name> <seconds> <prompt>   -> meshy/swift/<name>.bvh  (Text to Motion, mode swift: 3 credits)
cd /home/claude/volley; W=/home/claude/volley/meshy; P=$(ls -d $W/meshy_output/*/ | head -1); mkdir -p $W/swift $W/swift_dl
N=$1
ID=$(./m.sh text-to-motion create --prompt "$3" --mode swift --duration $2 --async --project "$P" --stage sw-$N --workspace $W | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['result']['task_id'] if d['ok'] else 'ERR '+str(d['error']))")
echo "$N	$2	$ID	$3" >> $W/tasks_swift.txt
case "$ID" in ERR*) echo "$N $ID"; exit 1;; esac
./m.sh text-to-motion wait $ID --timeout 600 --project "$P" --stage sw-$N --workspace $W 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);t=(d['result'] or {}).get('task') or {};print('$N',t.get('status'),t.get('consumed_credits'),d.get('error') or '')"
rm -rf $W/swift_dl/$N; ./m.sh download --task-json "$P/task_$ID.json" --kind motion --output-dir $W/swift_dl/$N --workspace $W > /dev/null 2>&1
F=$(ls $W/swift_dl/$N/*.bvh 2>/dev/null | head -1); [ -n "$F" ] && cp "$F" $W/swift/$N.bvh && echo "$N ok $(grep -m1 Frames: $W/swift/$N.bvh)" || echo "$N NO FILE"
