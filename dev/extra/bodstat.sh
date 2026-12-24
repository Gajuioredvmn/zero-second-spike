#!/bin/bash
# bodies against bodies over several matches, added up. usage: bodstat.sh PORT LABEL
cd /home/claude/volley; export PORT=$1; O=/tmp/bodstat_$2.txt; : > $O
for q in ${SEEDS:-7:iron 7:crown 9:bolt}; do IFS=: read s a <<< "$q"; AWAY=$a SEED=$s RALLIES=${RAL:-20} LIST=30 timeout 290 node dev/play.mjs /tmp/bodybody6.js 412 915 2>&1 | grep -E "rallies|cm |ERR" >> $O; done
python3 - $O <<'P'
import re,sys
ral=0; A=[]; B=[]; after=False
for l in open(sys.argv[1]):
    m=re.search(r'rallies (\d+)',l)
    if m: ral+=int(m[1]); continue
    m=re.match(r'\s+([\d.]+)cm (\S+) (\S+) \| (.*?)\| roots ([\d.]+)m (\w* ?)([\d.]+)s',l)
    if not m: continue
    (B if m[6]=='' else A).append((float(m[1]),m[2],m[3],m[4].strip(),float(m[5]),float(m[7])))
print('rallies',ral,'| in play',len(A),'| after the point',len(B))
for q in sorted(A,reverse=True)[:14]: print('   ',q)
P
