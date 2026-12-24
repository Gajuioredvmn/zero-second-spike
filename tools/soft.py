# Cleaner cloth: shading normals are evened out (no stray shadow specks) and the chest, where the number sits, moves as one piece.
import sys; src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np,glob,os; from scipy.sparse import coo_matrix,diags
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for f in sorted(glob.glob('/home/claude/volley/game/assets/*.json')):
    m=os.path.basename(f)[:-5]
    if m in('motion','faces'): continue
    j,h,r=ns['load'](f)
    if h.get('soft'): print(m,'done before'); continue
    P=r['q'][:,:3]*h['s']+np.array(h['lo']); n4=r['n'].astype(float); lab=r['n'][:,3].astype(int)&255; F=r['ix'].astype(int); part=lab>>1; nv=len(P)-(h.get('cap') or [0])[0]
    key=np.c_[np.round(P*5000).astype(np.int64),lab]; _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); nw=wi.max()+1; N=np.zeros((nw,3)); np.add.at(N,wi,n4[:,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; pw=np.zeros(nw,int); pw[wi]=part; pos=np.zeros((nw,3)); pos[wi]=P
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); a,b=wi[e[:,0]],wi[e[:,1]]; k=(a!=b)&(pw[a]==pw[b])&((lab[e[:,0]]&1)==(lab[e[:,1]]&1)); a,b=a[k],b[k]; A=coo_matrix((np.ones(2*len(a)),(np.r_[a,b],np.r_[b,a])),shape=(nw,nw)).tocsr(); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel(); M=diags(1/np.maximum(dg,1))@A; it={1:7,2:9,3:2,4:2}; cur=N.copy()
    for i in range(9):
        s=M@cur; w=np.array([.65 if i<it.get(p,0) else 0. for p in pw])[:,None]*(dg>0)[:,None]; cur=cur*(1-w)+s*w; cur/=np.linalg.norm(cur,axis=1,keepdims=True)+1e-9
    ch=np.isin(part,[1,2,3,4]); ch[nv:]=False; q=np.round(cur[wi]*126).astype(np.int8); r['n'][ch,:3]=q[ch]
    # chest
    J=r['j'].astype(int); W=r['w'].astype(float)/255; yn=h['j'][4][1]; jer=(part==1); k=ss(.05,.13,np.abs(P[:,0])); k=k+(1-k)*ss(yn-.075,yn-.03,P[:,1]); arm=np.isin(J,[6,7,13,14]); lost=(W*arm*(1-k[:,None])).sum(1)*jer; W=np.where(arm&jer[:,None],W*k[:,None],W); ho=(J==3)
    for i in np.flatnonzero(lost>1e-3):
        c=np.flatnonzero(J[i]==3); 
        if len(c): W[i,c[0]]+=lost[i]
        else: c=np.argmin(W[i]); W[i,c]+=lost[i]; J[i,c]=3
    W/=W.sum(1,keepdims=True); wq=np.floor(W*255+.5).astype(int); d=255-wq.sum(1); wq[np.arange(len(wq)),W.argmax(1)]+=d; r['j']=J.astype(np.uint8); r['w']=np.clip(wq,0,255).astype(np.uint8); h['soft']=1; ns['save'](f,j,h,r); print(m,'cloth',int(ch.sum()),'chest moved',int((lost>1e-3).sum()))
