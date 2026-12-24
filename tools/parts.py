import sys,numpy as np; sys.path.insert(0,'/home/claude/volley/tools')
from glb import Glb
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
for n in sys.argv[1:]:
    m=Glb(f'/home/claude/volley/meshy/{n}_rig.glb').load(); P=m['POSITION']; F=m['idx']; print('==',n,'v',len(P),'t',len(F),'img',m['img'].size)
    J={k:np.linalg.inv(b)[:3,3] for k,b in zip(m['names'],m['ibm'])}
    print({k:[round(float(x),3) for x in v] for k,v in J.items() if k.startswith(('Hips','Spine','neck','Head','Left','head'))})
    q=np.round(P*20000).astype(np.int64); u,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel(); W=inv[F]; e=np.concatenate([W[:,[0,1]],W[:,[1,2]]]); c,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(u),len(u))),directed=False)
    im=np.asarray(m['img']); uv=m['TEXCOORD_0']; H,Wd=im.shape[:2]; px=im[np.clip((uv[:,1]%1*H).astype(int),0,H-1),np.clip((uv[:,0]%1*Wd).astype(int),0,Wd-1)]
    vl=l[inv]; tl=vl[F[:,0]]; print('components',c)
    for k in np.argsort(-np.bincount(tl,minlength=c))[:22]:
        s=vl==k; print(' ',k,'tris',int((tl==k).sum()),'y',P[s,1].min().round(3),P[s,1].max().round(3),'x',P[s,0].min().round(3),P[s,0].max().round(3),'z',P[s,2].min().round(3),P[s,2].max().round(3),'col',np.median(px[s],axis=0).astype(int))
