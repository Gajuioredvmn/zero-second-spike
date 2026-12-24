# Bits of a long ponytail that were taken for jersey cloth: give them back to the hair (bones and colour of the nearest strand)
import sys,glob,os; sys.path.insert(0,'/home/claude/volley/tools'); src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np; from scipy.spatial import cKDTree
for f in sorted(glob.glob('/home/claude/volley/game/assets/*.json')):
    m=os.path.basename(f)[:-5]
    if m in('motion','faces','referee'): continue
    j,h,r=ns['load'](f); P=r['q'][:,:3]*h['s']+np.array(h['lo']); lab=r['n'][:,3].astype(int)&255; F=r['ix'].astype(int)
    _,wi=np.unique(np.c_[np.round(P*4000).astype(np.int64),lab],axis=0,return_inverse=True); wi=wi.ravel(); fc=ns['comps'](F,wi,wi.max()+1); ar=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1)/2*1e4; u,inv=np.unique(fc,return_inverse=True); A=np.bincount(inv,ar); H=np.flatnonzero((lab==1)); T=cKDTree(P[H]); done=0
    for l in (2,4):
        C=[i for i in range(len(u)) if lab[F[np.flatnonzero(inv==i)[0],0]]==l]; big=max(C,key=lambda i:A[i]); B=cKDTree(P[np.unique(F[inv==big])])
        for i in C:
            if i==big or A[i]>200: continue
            v=np.unique(F[inv==i]); d=B.query(P[v])[0]
            if d.min()<.08: continue
            near=H[T.query(P[v])[1]]; r['n'][v,3]=1; r['j'][v]=r['j'][near]; r['w'][v]=r['w'][near]; r['uv'][v]=r['uv'][near]; done+=len(v)
    if done: ns['save'](f,j,h,r); print(m,'given back to the hair:',done,'vertices')
