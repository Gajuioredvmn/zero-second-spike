# Under the jersey the shorts belong to the hips and sit a little tighter, so they never come through the shirt when the legs swing.
import sys; src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np,glob,os
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for f in sorted(glob.glob('/home/claude/volley/game/assets/*.json')):
    m=os.path.basename(f)[:-5]
    if m in('motion','faces','referee'): continue
    j,h,r=ns['load'](f)
    if h.get('waist'): print(m,'done before'); continue
    P=r['q'][:,:3]*h['s']+np.array(h['lo']); lab=(r['n'][:,3].astype(int)&255)>>1; J=r['j'].astype(int); W=r['w'].astype(float)/255; N=r['n'][:,:3]/127.; hem=P[lab==1,1].min(); sh=lab==2; k=ss(hem-.035,hem+.030,P[:,1])*sh
    th=np.isin(J,[20,21,24,25]); lost=(W*th*k[:,None]).sum(1); W=np.where(th,W*(1-k[:,None]),W)
    for i in np.flatnonzero(lost>1e-4):
        c=np.flatnonzero(J[i]==0)
        if len(c): W[i,c[0]]+=lost[i]
        else: c=int(np.argmin(W[i])); J[i,c]=0; W[i,c]=lost[i]
    W/=W.sum(1,keepdims=True); wq=np.floor(W*255+.5).astype(int); wq[np.arange(len(wq)),W.argmax(1)]+=255-wq.sum(1); r['j']=J.astype(np.uint8); r['w']=np.clip(wq,0,255).astype(np.uint8)
    # tighter: toward the body's own axis at that height
    s=ss(hem+.002,hem+.030,P[:,1])*sh; ax=np.array([0.,h['j'][0][2]]); D=np.c_[P[:,0]-ax[0],P[:,2]-ax[1]]; L=np.linalg.norm(D,axis=1,keepdims=True)+1e-9; P[:,[0,2]]-=D/L*(.017*s)[:,None]; q=r['q'].astype(np.int64); q[:,:3]=np.clip(np.round((P-np.array(h['lo']))/h['s']),0,65535); r['q']=q.astype(np.uint16); h['waist']=1; ns['save'](f,j,h,r); print(m,'shorts vertices tightened',int((s>.05).sum()),'freed from the thighs',int((lost>1e-3).sum()))
