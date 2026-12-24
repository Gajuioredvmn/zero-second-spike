#!/bin/bash
# the whole list of checks on one version. usage: all6.sh PORT
cd /home/claude/volley; export PORT=$1; L=/tmp/all6_$1.log; : > $L; F='agent-proxy|accounts\.|If a host|Allowed|Use the Read'
run(){ local n=$1 t=$2; shift 2; echo "== $n" >> $L; local s=$(date +%s); timeout $t "$@" 2>&1 | grep -vE "$F" | cut -c1-900 | tail -${TL:-6} >> $L; echo "   ($(( $(date +%s)-s )) s)" >> $L; }
run smoke 120 node dev/smoke.mjs http://localhost:$PORT/game/index.html
run boot 200 node /tmp/boottest.mjs $1 plain,gone,nogl
run words 120 node dev/play.mjs /tmp/wordchk.js 412 915
run voice 120 node dev/play.mjs /tmp/voicechk.js 412 915
run endtest 500 node dev/play.mjs dev/endtest.js 412 915
TOUCH=1 run album 200 node dev/play.mjs /tmp/albflow.js 412 915
run leave 200 node dev/play.mjs /tmp/leave.js 412 915
for k in serve dig set; do END=1 K=$k T=1 run drill_$k 300 node dev/play.mjs /tmp/drl.js 412 915; done
TL=14 run season 600 node dev/play.mjs /tmp/lgflow.js 412 915
N=2 run matches 900 node dev/play.mjs /tmp/fullrun.js 412 915
echo DONE >> $L
