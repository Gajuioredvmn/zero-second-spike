#!/bin/bash
# pictures of the cases one can really see: the ball inside a body for 7 frames or more. usage: longs.sh "seed:rival ..." 
cd /home/claude/volley; export PORT=${PORT:-8123}; rm -f /tmp/lg_*; n=0; for q in $1; do IFS=: read s a <<< "$q"; rm -f /tmp/bb_*; SHOT=LONG MAX=5 AWAY=$a SEED=$s RALLIES=${RAL:-25} timeout 290 node dev/play.mjs /tmp/ballbody7.js 412 915 2>&1 | grep -E "picture|rallies|ERR" | cut -c1-300; for i in 0 1 2 3 4; do [ -f /tmp/bb_${i}_0.jpg ] && { for k in 0 1 2; do mv /tmp/bb_${i}_$k.jpg /tmp/lg_${n}_$k.jpg; done; n=$((n+1)); }; done; done
python3 - <<'P'
import cv2,numpy as np,glob
R=[]
for i in range(20):
    L=[cv2.imread(f'/tmp/lg_{i}_{k}.jpg') if __import__('os').path.exists(f'/tmp/lg_{i}_{k}.jpg') else None for k in range(3)]
    if any(x is None for x in L): break
    r=cv2.resize(np.hstack(L),(840,280)); cv2.putText(r,str(i),(8,30),0,1,(0,0,255),3); R.append(r)
if len(R)%2: R.append(np.full_like(R[0],255)) if R else 0
if R: cv2.imwrite('/tmp/longs.jpg',np.vstack([np.hstack(R[i:i+2]) for i in range(0,len(R),2)]),[1,85])
print('pictures',len(R))
P
