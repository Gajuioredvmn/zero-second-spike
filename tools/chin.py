# Tiny dark slivers along the jaw were filed under hair because a line was drawn there: they are skin.
import sys; src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np,glob,os
dry='dry' in sys.argv
for f in sorted(glob.glob('/home/claude/volley/game/assets/*.json')):
    m=os.path.basename(f)[:-5]
    if m in('motion','faces','referee'): continue
    j,h,r=ns['load'](f); P=r['q'][:,:3]*h['s']+np.array(h['lo']); lab=r['n'][:,3].astype(int)&255; F=r['ix'].astype(int); ex,ey,ez=h['eye']; my=h['mouth'][1]
    key=np.c_[np.round(P*4000).astype(np.int64),lab]; _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); pure=(lab[F]==1).all(1); Fh=F[pure]; fc=ns['comps'](Fh,wi,wi.max()+1); ar=np.linalg.norm(np.cross(P[Fh[:,1]]-P[Fh[:,0]],P[Fh[:,2]]-P[Fh[:,0]]),axis=1)/2*1e4; u,inv=np.unique(fc,return_inverse=True); A=np.bincount(inv,ar); hit=np.zeros(len(P),bool); n=0; rep=[]
    for i in range(len(u)):
        v=np.unique(Fh[inv==i]); c=P[v].mean(0)
        if A[i]<9 and abs(c[0])<.076 and c[1]<ey-.012 and c[1]>my-.085 and c[2]>ez-.115: hit[v]=True; n+=1; rep.append((round(float(A[i]),1),[round(float(x),3) for x in (c-np.array([0,ey,ez]))]))
    # single hair vertices sitting between skin triangles
    lone=np.zeros(len(P),bool); used=np.zeros(len(P),bool); used[np.unique(Fh)]=True; k=(lab==1)&~used&(np.abs(P[:,0])<.076)&(P[:,1]<ey-.012)&(P[:,1]>my-.085)&(P[:,2]>ez-.115); lone=k; hit|=lone
    if hit.any() and not dry:
        ch=np.argmin(np.linalg.norm(P-np.array([.03,ey-.035,ez-.03]),axis=1)+(lab!=0)*9); r['n'][hit,3]=0; r['uv'][hit]=r['uv'][ch]; ns['save'](f,j,h,r)
    print(m.ljust(8),'pieces',n,'lone',int(lone.sum()),rep[:6])
