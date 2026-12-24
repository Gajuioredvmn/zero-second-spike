# Some sculpted heads have a gap between eyeball and lid that one can look through; a small skin plate behind each eye closes it.
import sys,pickle; src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np
for m in ('quick','libero','giant','shadow','cannon','spark'):
    f=f'/home/claude/volley/game/assets/{m}.json'; j,h,r=ns['load'](f)
    if h.get('pl'): print(m,'has plates'); continue
    d=pickle.load(open(f'/tmp/w_{m}.pkl','rb')); Z=d['Z']; ex,ey,_=d['info']['eye']; x0,y0,B=d['box']; Q=768/.264; P=r['q'][:,:3]*h['s']+np.array(h['lo']); lab=r['n'][:,3].astype(int)&255
    cheek=np.argmin(np.linalg.norm(P-np.array([.03,ey-.035,_-.03]),axis=1)+(lab!=0)*9); uv=r['uv'][cheek]
    for s in(1,-1):
        pts=[]; 
        for dx in np.arange(-.012,.0121,.003):
            for dy in np.arange(-.012,.0121,.003):
                x=s*(ex+dx); z=Z[int((y0+B-(ey+dy))*Q),int((x-x0)*Q)]
                if z>_-.075: pts.append((s*dx,dy,z))
        pts=np.array(pts); A=np.c_[pts[:,:2],np.ones(len(pts))]; c=np.linalg.lstsq(A,pts[:,2],rcond=None)[0]; n=16; a=np.arange(n)*2*np.pi/n; X=np.r_[0,np.cos(a)*.025]; Y=np.r_[0,np.sin(a)*.026]; zz=c[0]*X+c[1]*Y*0+c[2]-.0085; V=np.c_[s*ex+X,ey+Y,zz]; base=len(r['q'])
        q=np.zeros((n+1,4),np.uint16); q[:,:3]=np.clip(np.round((V-np.array(h['lo']))/h['s']),0,65535); nn=np.zeros((n+1,4),np.int8); nn[:,2]=126; jj=np.zeros((n+1,4),np.uint8); jj[:,0]=5; ww=np.zeros((n+1,4),np.uint8); ww[:,0]=255
        r['q']=np.r_[r['q'],q]; r['n']=np.r_[r['n'],nn]; r['uv']=np.r_[r['uv'],np.repeat(uv[None],n+1,0)]; r['j']=np.r_[r['j'],jj]; r['w']=np.r_[r['w'],ww]; r['ix']=np.r_[r['ix'],np.array([[base,base+1+i,base+1+(i+1)%n] for i in range(n)],np.uint16)]; print(m,s,'plane',c.round(3),'pts',len(pts))
    h['nv']=len(r['q']); h['pl']=1; assert h['nv']<65535; ns['save'](f,j,h,r)
