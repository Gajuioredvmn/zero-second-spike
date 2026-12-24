# Finds (and with "write" removes) tiny pieces of geometry that float free of the body in the finished meshes.
import json,base64,struct,sys,glob,os
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
W='write' in sys.argv; names=[a for a in sys.argv[1:] if a!='write'] or None
def load(f):
    j=json.load(open(f)); b=base64.b64decode(j['mesh']); hl=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+hl].decode()); o=4+hl; nv,nt=h['nv'],h['nt']; r={}
    for k,t,n,c in (('q','<u2',nv,4),('n','i1',nv,4),('uv','<u2',nv,2),('j','u1',nv,4),('w','u1',nv,4),('ix','<u2',nt,3)): sz=n*c*np.dtype(t).itemsize; r[k]=np.frombuffer(b[o:o+sz],t).reshape(n,c).copy(); o+=sz
    r['lod']=np.frombuffer(b[o:o+h['nl']*6],'<u2').reshape(-1,3).copy() if h.get('nl') else None; return j,h,r
def save(f,j,h,r):
    h=dict(h); h['nt']=len(r['ix']); 
    if r['lod'] is not None: h['nl']=len(r['lod'])
    hb=json.dumps(h,separators=(',',':')).encode(); 
    while (len(hb)+4)%4: hb+=b' '
    b=struct.pack('<I',len(hb))+hb+b''.join(r[k].tobytes() for k in ('q','n','uv','j','w','ix'))+(r['lod'].tobytes() if r['lod'] is not None else b''); j['mesh']=base64.b64encode(b).decode(); json.dump(j,open(f,'w'),separators=(',',':'))
def comps(F,wi,n):
    f=wi[F]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]); c,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False); return l[f[:,0]]
tot=0
for f in sorted(glob.glob('game/assets/*.json')):
    m=os.path.basename(f)[:-5]
    if m in('motion','faces') or (names and m not in names): continue
    j,h,r=load(f); P=r['q'][:,:3]*h['s']+np.array(h['lo']); part=(r['n'][:,3].astype(int)&255)>>1; hair=r['n'][:,3]&1; _,wi=np.unique(np.round(P*4000).astype(np.int64),axis=0,return_inverse=True); wi=wi.ravel(); n=wi.max()+1
    F=r['ix'].astype(int); fc=comps(F,wi,n); ar=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1)/2*1e4; u,inv=np.unique(fc,return_inverse=True); A=np.bincount(inv,ar); big=[i for i in range(len(u)) if A[i]>60]; drop=np.zeros(len(F),bool); out=[]
    bt=cKDTree(P[np.unique(F[np.isin(inv,big)])])
    for i in range(len(u)):
        if i in big: continue
        t=np.where(inv==i)[0]; v=np.unique(F[t]); d=bt.query(P[v])[0]; far=np.median(d)*100; mx=d.max()*100; dg=np.linalg.norm(P[v].max(0)-P[v].min(0))*100
        rm=(A[i]<14 and far>.9) or A[i]<.6 or (A[i]<30 and far>1.8)
        out.append((round(A[i],1),len(t),round(far,2),round(mx,2),round(dg,1),np.bincount(part[v]).argmax(),int(hair[v].mean()>.5),[round(float(x),2) for x in P[v].mean(0)],'DROP' if rm else '')); drop[t]|=rm
    out.sort(key=lambda a:-a[0]); print(m,'tris',len(F),'pieces',len(u),'dropped tris',drop.sum()); 
    for o in out[:14]: print('   area %s cm2 tris %d dist %s/%s size %s part %d hair %d at %s %s'%o)
    if W and drop.any():
        kill=set(map(tuple,np.sort(wi[F[drop]],1))); bad=np.unique(wi[F[drop]]); r['ix']=r['ix'][~drop]
        if r['lod'] is not None: L=r['lod'].astype(int); lc=comps(L,wi,n); r['lod']=r['lod'][~np.isin(wi[L],bad).all(1)]
        save(f,j,h,r); tot+=1
print('written',tot)
