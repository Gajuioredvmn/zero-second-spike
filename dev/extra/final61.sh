#!/bin/bash
F=/tmp/final61.log; : > $F
echo "== bodies 8124" >> $F; /tmp/bodstat.sh 8124 f >> $F 2>&1
echo "== ball 8124" >> $F; PORT=8124 /tmp/longs.sh "7:iron 7:crown 9:bolt 21:iron" 2>&1 | grep -vE "agent|accounts|llow|README|If a host" >> $F
bash /tmp/all6.sh 8124; echo "== all6 8124 done" >> $F
bash /tmp/all6.sh 8123; echo "== all6 8123 done" >> $F
echo FINISHED >> $F
