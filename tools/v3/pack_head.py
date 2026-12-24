# writes assets/face.json : geometry + expression shapes of the shared head, and assets/ink.png (lashes, brows)
from head import *; import cv2
lineW=np.zeros(len(P)); 
sk=np.isin(pt,[PART['skin'],PART['ear'],PART['neck']]); lineW[sk]=1.
# no contour where the skin opens for the eyes and the mouth
def rim(sel):
    t=I[np.all(sel[I],1)]; e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); k=np.round(P,5); _,w=np.unique(k,axis=0,return_inverse=True); w=w.reshape(-1); ew=np.sort(w[e],1); u,c=np.unique(ew,axis=0,return_counts=True); b=np.unique(u[c==1]); return np.isin(w,b)&sel
rs=rim(pt==PART['skin']); front=rs&(P[:,2]>.045)&(np.abs(P[:,0])<.092)&(P[:,1]>1.49)&(P[:,1]<1.62); d=np.min(np.linalg.norm(P[:,None]-P[front][None],axis=2),1); lineW*=smooth(.004,.016,d)
lineW[(P[:,2]>.075)&(np.abs(P[:,0])<.034)&(np.abs(P[:,1]-1.508)<.020)]=0; lineW[(pt==PART['neck'])&(P[:,1]>1.50)]=0; lineW[(pt==PART['neck'])]*=.8; lineW[(pt==PART['ear'])&(np.abs(P[:,0])<.1035)]=0
import body as Bd, geo as Gg
nq=pt==PART['neck']; q=P[nq]; r=np.sqrt((q[:,0]/.074)**2+((q[:,2]+.008+.20*(q[:,1]-1.42))/.0665)**2); k=smooth(.74,.96,r)*smooth(1.475,1.455,q[:,1]); q0=q.copy()
def both(a): # the neck disappears under the collar of the players' jersey and under that of everybody else
    o=Bd.FIT; Bd.FIT=False; u=Bd.jersey_d(a,False); Bd.FIT=True; v=Bd.jersey_d(a,False); Bd.FIT=o; return np.maximum(u,v)
for _ in range(6): d=both(q); g=Gg.grad(both,q); q=q-g*((d+.0065+.05*np.clip(r-1.02,0,1))*k*.7)[:,None]
dl=q-q0; ll=np.linalg.norm(dl,axis=1,keepdims=True); q=q0+dl*np.minimum(1,.024/np.maximum(ll,1e-6)); P=P.copy(); P[nq]=q
Nn=normals(P,I); er=pt==PART['ear']
# the big fantasy-shaped ears become normal ones
sx=np.sign(P[:,0]); a=np.array([.098,1.556,-.004]); q=np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],1); 
def shrink(p):
    x=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],1)-a; f=smooth(-.002,.012,x[:,0])[:,None]; y=x*(1-f*np.array([.34,.16,.16])); y=y+a; y[:,0]*=np.where(p[:,0]<0,-1,1); return y
P2=P.copy(); P2[er]=shrink(P[er]); P=P2; Nn=normals(P,I)
R_=np.zeros(len(P)); R_[nq]=r; drop=(pt[I]==PART['neck']).all(1)&(R_[I]>.90).all(1); I=I[~drop]; print('hidden skin removed',drop.sum())
# order: skin first, then what lies in the openings, then the drawn lines
order=['skin','ear','scalp','neck','mouth','teeth','teethU','tongue','white','iris','line','lash','brow','extra']; tp=pt[I].max(1)
idx=[]; rng={}
for k in order: t=I[tp==PART[k]]; rng[k]=[sum(len(x) for x in idx)*3,len(t)*3]; idx.append(t)
idx=np.concatenate(idx).astype(np.uint16)
uv=T.copy(); L=P[:,0]>0
for k in ('line','lash','brow','extra'): m=pt==PART[k]; uv[m,0]=np.where(L[m],1-uv[m,0],uv[m,0])*2
m=pt==PART['iris']; u=np.where(L[m],1-uv[m,0],uv[m,0]); uv[m]=np.stack([.5+(u-.2437)/.1147*.25,.5-(uv[m,1]-.5)/.257*.25],1) # .25 = edge of the iris
uv[m,0]=np.where(L[m],1-uv[m,0],uv[m,0]) # x grows the same way in both eyes, so the light sits on the same side
lo=P.min(0); s=(P.max(0)-lo).max()/65535; Pq=np.round((P-lo)/s).astype(np.uint16); Pq=np.c_[Pq,np.zeros(len(P),np.uint16)]
Nq=np.c_[np.round(Nn*127),np.zeros(len(P))].astype(np.int8); uq=np.round(np.clip(uv,0,1)*65535).astype(np.uint16); aj,aw=top4(W); X=np.c_[pt,np.maximum(np.round(lineW*255),1),np.zeros(len(P)),np.zeros(len(P))].astype(np.uint8)
mor=[]; blobs=[]
for n,d in zip(names,D):
    if n.startswith('HA_') or n.startswith('ALL_'): continue
    d=d.copy(); nz=np.where(np.abs(d).max(1)>2e-5)[0]
    if len(nz)==0: continue
    nz=np.r_[nz[P[nz,0]>=0],nz[P[nz,0]<0]]; nl=int((P[nz,0]>=0).sum()); mx=np.abs(d[nz]).max(); mor.append(dict(n=n,c=len(nz),l=nl,s=float(mx/32767))); blobs+=[nz.astype(np.uint16),np.round(d[nz]/mx*32767).astype(np.int16)]
e=P[(pt==PART['iris'])&(P[:,0]>0)]; mm=0
hd=dict(nv=len(P),nt=len(idx),lo=lo.round(6).tolist(),s=s,rng=rng,morphs=mor,eye=((e.min(0)+e.max(0))/2).round(4).tolist(),mouth=[0,1.5095,.104])
json.dump(dict(h=hd,d=b64(Pq,Nq,uq,aj,aw,X,idx,*blobs)),open(OUT+'face.json','w'),separators=(',',':')); import os; print(os.path.getsize(OUT+'face.json')//1024,'KB',hd['eye'],[(x['n'],x['c']) for x in mor])
cv2.imwrite(OUT+'ink.png',np.load('/tmp/ink.npy')[:,:,[2,1,0,3]]); print(os.path.getsize(OUT+'ink.png')//1024,'KB')
