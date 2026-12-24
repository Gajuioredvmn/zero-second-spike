# usage: headview.py <rig.glb> <out.jpg> : head from front, back, left, right with a ruler
import sys; sys.path.insert(0,'/home/claude/volley/tools'); import numpy as np, cv2
from glb import Glb
m=Glb(sys.argv[1]).load(); P=m['POSITION'].astype(float); F=m['idx']; uv=m['TEXCOORD_0']; im=np.asarray(m['img']).astype(np.uint8); H,W=im.shape[:2]
def view(ax,sgn,depth,ds,x0,x1,y0,y1,S=1300):
    w=int((x1-x0)*S); h=int((y1-y0)*S); Z=np.full((h,w),-9.); I=np.full((h,w,3),235,np.uint8); T=P[F]
    for t,u in zip(T,uv[F]):
        if t[:,1].max()<y0: continue
        a=np.c_[(sgn*t[:,ax]-x0)*S,(y1-t[:,1])*S]; mn=np.maximum(np.floor(a.min(0)).astype(int),0); mx=np.minimum(np.ceil(a.max(0)).astype(int),[w-1,h-1])
        if (mx<mn).any(): continue
        X,Y=np.meshgrid(np.arange(mn[0],mx[0]+1),np.arange(mn[1],mx[1]+1)); d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
        if abs(d)<1e-9: continue
        l0=((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Y-a[2,1]))/d; l1=((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Y-a[2,1]))/d; l2=1-l0-l1; k=(l0>=0)&(l1>=0)&(l2>=0); z=ds*(l0*t[0,depth]+l1*t[1,depth]+l2*t[2,depth]); s=np.s_[mn[1]:mx[1]+1,mn[0]:mx[0]+1]; q=k&(z>Z[s])
        if not q.any(): continue
        us=np.clip((l0*u[0,0]+l1*u[1,0]+l2*u[2,0])%1*W,0,W-1).astype(int); vs=np.clip((l0*u[0,1]+l1*u[1,1]+l2*u[2,1])%1*H,0,H-1).astype(int); Z[s][q]=z[q]; I[s][q]=im[vs,us][q][:,:3]
    I=I.copy()
    for v in np.arange(np.ceil(y0*20)/20,y1,.05): y=int((y1-v)*S); cv2.line(I,(0,y),(w,y),(150,150,255),1); cv2.putText(I,f'{v:.2f}',(2,y-2),0,.45,(255,0,0),1)
    for v in np.arange(np.ceil(x0*20)/20,x1,.05): x=int((v-x0)*S); cv2.line(I,(x,0),(x,h),(255,180,180),1); cv2.putText(I,f'{sgn*v:.2f}',(x+1,h-6),0,.42,(0,0,255),1)
    return I
V=[view(0,1,2,1,-.2,.22,1.36,1.80),view(0,-1,2,-1,-.22,.2,1.36,1.80),view(2,1,0,-1,-.24,.18,1.36,1.80),view(2,-1,0,1,-.18,.24,1.36,1.80)]; h=min(x.shape[0] for x in V); w=min(x.shape[1] for x in V); cv2.imwrite(sys.argv[2],np.hstack([x[:h,:w,::-1] for x in V]))
