#!/bin/bash
# ball against bodies over several matches, added up. usage: bbstat.sh PORT LABEL  (env LATE SEEDS SIX)
cd /home/claude/volley; export PORT=$1; O=/tmp/bbstat_$2.txt; : > $O
for q in ${SEEDS:-7:iron 7:crown 9:bolt}; do IFS=: read s a <<< "$q"; AWAY=$a SEED=$s RALLIES=${RAL:-18} LIST=60 timeout 280 node dev/play.mjs /tmp/ballbody6.js 412 915 2>&1 | grep -E "rallies|^ +[0-9.]+cm|ERR" >> $O; done
python3 - $O <<'P'
import re,sys
from collections import defaultdict
C=defaultdict(list); ral=0
for l in open(sys.argv[1]):
    m=re.search(r'rallies (\d+)',l)
    if m: ral+=int(m[1]); continue
    m=re.match(r'\s+([\d.]+)cm (\S+) (\S+) (\S+ \S*) .*?frames (\d+)',l)
    if not m: print(l[:120]); continue
    d,part,who,act,fr=float(m[1]),m[2],m[3],m[4],int(m[5]); body=not re.search('hand|fore',part)
    C[(('BODY ' if body else 'hands'),act)].append((d,fr,part,who))
print('rallies',ral,'body',sum(len(v) for k,v in C.items() if k[0]=='BODY '),'deeper than 5 cm for more than 4 frames',sum(1 for k,v in C.items() if k[0]=='BODY ' for q in v if q[0]>5 and q[1]>4))
for k,v in sorted(C.items(),key=lambda q:-len(q[1])):
    if k[0]=='BODY ': print('  ',len(v),k[1],'| deepest',max(q[0] for q in v),'| longest',max(q[1] for q in v),'|',' '.join(f"{q[2]}:{q[0]}x{q[1]}" for q in sorted(v,reverse=True)[:5]))
P
