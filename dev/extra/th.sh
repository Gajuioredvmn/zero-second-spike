#!/bin/bash
# usage: th.sh [ONLY] : takes the title scenes and makes one sheet per scene in /tmp/th/sheet_<scene>.jpg
cd /home/claude/volley; bash /tmp/up.sh >/dev/null; rm -f /tmp/th/*.jpg
ONLY=$1 U=${U:-1.2,3.2,5.0} timeout 280 node dev/play.mjs /tmp/titlehand.js 412 915 2>&1 | grep -v -E "agent|accounts|llow|README|If a host|Use the"
python3 - <<'PY'
import glob,os,cv2,numpy as np
sc=sorted(set('_'.join(os.path.basename(f).split('_')[:2]) for f in glob.glob('/tmp/th/*_page.jpg')))
for s in sc:
    rows=[]
    for f in sorted(glob.glob(f'/tmp/th/{s}_*_page.jpg')):
        u=os.path.basename(f).split('_')[2]; pg=cv2.imread(f); h=460; pg=cv2.resize(pg,(int(pg.shape[1]*h/pg.shape[0]),h),interpolation=cv2.INTER_AREA)
        hs=[cv2.imread(f'/tmp/th/{s}_{u}_h{k}.jpg') for k in range(4)]
        row=np.hstack([pg]+hs); cv2.putText(row,f'{s} u={u}',(6,18),cv2.FONT_HERSHEY_SIMPLEX,.5,(0,0,255),1,cv2.LINE_AA); rows.append(row)
    if rows: cv2.imwrite(f'/tmp/th/sheet_{s}.jpg',np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,86]); print('sheet',s,np.vstack(rows).shape)
PY
