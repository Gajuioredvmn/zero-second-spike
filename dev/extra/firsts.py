# one sheet: the pose of every swift recording at chosen moments (front view above, side view below)
import sys, os, glob, numpy as np, cv2
sys.path.insert(0,'/home/claude/volley/tools'); from motionlib import *; from bvhlib import loadbvh
BONES=[(0,1,0),(1,2,0),(2,3,0),(3,4,0),(4,5,0),(3,6,1),(6,7,1),(7,8,1),(8,9,1),(9,10,1),(3,13,2),(13,14,2),(14,15,2),(15,16,2),(16,17,2),(0,20,1),(20,21,1),(21,22,1),(22,23,1),(0,24,2),(24,25,2),(25,26,2),(26,27,2)]
COL=[(40,40,40),(40,40,220),(220,90,30)]
items=[a.split('@') for a in sys.argv[2:]]; W,H,S=110,170,60; per=14; rows=int(np.ceil(len(items)/per)); img=np.full((rows*(2*H+18),per*W,3),255,np.uint8)
for k,(nm,t) in enumerate(items):
    m=loadbvh(f'/home/claude/volley/meshy/swift/{nm}.bvh'); P=m['P']; fps=m['fps']; toe=P[:,[23,27],1]; fl=np.percentile(toe.min(1),10); t=float(t); i=min(m['n']-1,int(round((t if t>=0 else (m['n']-1)/fps+t)*fps))); p=P[i]; r,c=divmod(k,per); hx,hz=p[0,0],p[0,2]
    # turn so that she faces +z
    f=qr(m['W'][i,0],np.array([0,0,1.])); a=np.arctan2(f[0],f[2]); ca,sa=np.cos(-a),np.sin(-a); q=p-np.array([hx,0,hz]); q=np.stack([q[:,0]*ca+q[:,2]*sa,q[:,1],-q[:,0]*sa+q[:,2]*ca],1)
    for v,ax in enumerate([0,2]):
        ox=c*W+W//2; oy=r*(2*H+18)+v*H+H-6; cv2.line(img,(c*W+4,oy),(c*W+W-4,oy),(190,190,190),1)
        for a_,b_,cl in BONES: cv2.line(img,(int(ox+q[a_,ax]*S),int(oy-(q[a_,1]-fl)*S)),(int(ox+q[b_,ax]*S),int(oy-(q[b_,1]-fl)*S)),COL[cl],2,cv2.LINE_AA)
        hd=q[5]+(q[5]-q[4])*.6; cv2.circle(img,(int(ox+hd[ax]*S),int(oy-(hd[1]-fl)*S)),6,(40,40,40),1,cv2.LINE_AA)
    cv2.putText(img,f'{nm}@{t:g}',(c*W+2,r*(2*H+18)+11),cv2.FONT_HERSHEY_SIMPLEX,.34,(0,0,0),1,cv2.LINE_AA)
cv2.imwrite(sys.argv[1],img,[cv2.IMWRITE_JPEG_QUALITY,86]); print(sys.argv[1],img.shape)
