"""Puts the portraits of all players (dev/extra/faces31.js -> /tmp/pt_<key>.png) into one picture for the menus. The order is the one in js/faces.js."""
import cv2, numpy as np, re, os, sys
from pathlib import Path
folder = os.environ.get('PT_DIR', '/tmp')
R=str(Path(__file__).resolve().parents[1])+'/'; order=re.search(r"ORDER = '([^']+)'",open(R+'js/faces.js').read()).group(1).split(' '); W,H,C=200,240,8; rows=(len(order)+C-1)//C; A=np.zeros((rows*H,C*W,4),np.uint8)
for i,k in enumerate(order):
    im=cv2.imread(f'{folder}/pt_{k}.png',-1).astype(np.float32); a=im[:,:,3:]/255; pm=np.dstack([im[:,:,:3]*a,im[:,:,3]]); q=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA); al=np.maximum(q[:,:,3:]/255,1e-4); out=np.dstack([np.clip(q[:,:,:3]/al,0,255),q[:,:,3]]).astype(np.uint8); r,c=divmod(i,C); A[r*H:(r+1)*H,c*W:(c+1)*W]=out
out=R+'assets/faces.webp'; cv2.imwrite(out,A,[cv2.IMWRITE_WEBP_QUALITY,84]); print(len(order),A.shape,os.path.getsize(out)//1024,'KB')
