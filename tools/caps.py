# A drawn eye must sit on one smooth surface: a thin cap over each sculpted eye socket, level with the face around it.
import sys,pickle; src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
import numpy as np,cv2
MS=['ace','setter','quick','lefty','elegant','tower','libero','goggle','cannon','wall','violet','wave','giant','shadow','spark','queen']; only=[a for a in sys.argv[1:]]
for m in MS:
    if only and m not in only: continue
    f=f'/home/claude/volley/game/assets/{m}.json'; j,h,r=ns['load'](f)
    if h.get('cap'): # take the old caps off again
        k=h['cap']; nv=len(r['q'])-k[0]; r['ix']=r['ix'][:len(r['ix'])-k[1]]
        for a in('q','n','uv','j','w'): r[a]=r[a][:nv]
    d=pickle.load(open(f'/tmp/w_{m}.pkl','rb')); Z=d['Z'].astype(np.float32); ZF=d['ZF'].astype(np.float32); K=d['K']; ex,ey,_=d['info']['eye']; ez_=_; x0,y0,B=d['box']; Q=768/.264; P=r['q'][:,:3]*h['s']+np.array(h['lo']); lab=r['n'][:,3].astype(int)&255
    cheek=np.argmin(np.linalg.norm(P-np.array([.03,ey-.035,_-.03]),axis=1)+(lab!=0)*9); uv=r['uv'][cheek]; yy,xx=np.mgrid[0:768,0:768].astype(np.float32); nadd=tadd=0; ri,ro,ry=(.0325,{'ace':.0345,'spark':.0360}.get(m,.0400),.0275) if m!='goggle' else (.030,.030,.022); note=[]; sunk=0
    # small loose bits of hair (sculpted lashes) right at the eye
    F_=r['ix'].astype(int); _,wi=np.unique(np.c_[np.round(P*4000).astype(np.int64),lab],axis=0,return_inverse=True); wi=wi.ravel(); Fh=F_[(lab[F_]==1).all(1)]; fc=ns['comps'](Fh,wi,wi.max()+1); ar=np.linalg.norm(np.cross(P[Fh[:,1]]-P[Fh[:,0]],P[Fh[:,2]]-P[Fh[:,0]]),axis=1)/2*1e4; u_,in_=np.unique(fc,return_inverse=True); A_=np.bincount(in_,ar); small=np.zeros(len(P),bool); inh=np.zeros(len(P),bool); inh[np.unique(Fh)]=True
    for i in np.flatnonzero(A_<16): small[np.unique(Fh[in_==i])]=True
    small|=(lab==1)&~inh
    # loose sculpted parts around the eyes (lashes, lids, eyeballs): folded away, the drawing replaces them
    gone=0
    if m!='goggle':
        _,wq=np.unique(np.round(P*4000).astype(np.int64),axis=0,return_inverse=True); wq=wq.ravel(); Fa=F_[(lab[F_]<2).all(1)]; fa=ns['comps'](Fa,wq,wq.max()+1); aa=np.linalg.norm(np.cross(P[Fa[:,1]]-P[Fa[:,0]],P[Fa[:,2]]-P[Fa[:,0]]),axis=1)/2*1e4; ua,ia=np.unique(fa,return_inverse=True); Aa=np.bincount(ia,aa)
        for i in np.flatnonzero(Aa<17):
            v=np.unique(Fa[ia==i]); c_=P[v].mean(0); dx_=abs(c_[0])-ex; ev_=np.hypot(dx_/(.040 if dx_>0 else .0325),(c_[1]-ey)/.0275); mxv=np.hypot(np.maximum(np.abs(P[v][:,0])-ex,0)/.040,(P[v][:,1]-ey)/.0275).max()
            if ev_<1.25 and mxv<2.2 and c_[2]>ez_-.10: q_=c_.copy(); q_[0]*=.7; q_[2]-=.035; r['q'][v,:3]=np.clip(np.round((q_-np.array(h['lo']))/h['s']),0,65535).astype(np.uint16); P[v]=q_; gone+=len(v)
    for s in(1,-1):
        cx,cy=(s*ex-x0)*Q,(y0+B-ey)*Q; rx=np.where((xx-cx)*s>0,ro,ri); e=np.sqrt(((xx-cx)/(rx*Q))**2+((yy-cy)/(ry*Q))**2); RX=ro; ins=e<1.; ring=(e>=1.)&(e<1.22)&(ZF>-.02)
        # throw out ring samples that are not the skin around the eye (hair, far side of a gap)
        z=ZF[ring]; A=np.c_[xx[ring],yy[ring],(xx[ring]-cx)**2,np.ones(ring.sum())]; ok=np.ones(len(z),bool)
        for _i in range(6): c=np.linalg.lstsq(A[ok],z[ok],rcond=None)[0]; res=z-A@c; ok=np.abs(res)<max(.004,2.2*np.std(res[ok]))
        good=np.zeros_like(ring); good[ring]=ok; quad=c[0]*xx+c[1]*yy+c[2]*(xx-cx)**2+c[3]
        # membrane: solve on a coarse grid from the ring inwards
        g=np.where(good,ZF,0).astype(np.float32); w=good.astype(np.float32); H=np.where(good,ZF,quad).astype(np.float32); X0,X1,Y0,Y1=int(cx-RX*Q*1.3),int(cx+RX*Q*1.3),int(cy-ry*Q*1.3),int(cy+ry*Q*1.3); X0,Y0=max(X0,0),max(Y0,0); X1,Y1=min(X1,767),min(Y1,767); h_=H[Y0:Y1,X0:X1].copy(); fx=(good|(e>=1.))[Y0:Y1,X0:X1]; base=h_.copy()
        for _i in range(900): b=cv2.blur(h_,(5,5)); h_=np.where(fx,base,b)
        M=.5*h_+.5*np.where(fx,base,quad[Y0:Y1,X0:X1]); zz=Z[Y0:Y1,X0:X1]; ii=ins[Y0:Y1,X0:X1]; ee=e[Y0:Y1,X0:X1]
        near=(zz-M<.0075)&ii&(zz>-.02); top=np.where(near,np.maximum(M,zz+.0006),M); 
        for _i in range(3): top=np.maximum(cv2.GaussianBlur(top,(0,0),7),np.where(near,zz+.0005,-9)) if _i<2 else cv2.GaussianBlur(top,(0,0),5)
        edge=np.clip((ee-.80)/.20,0,1); edge=edge*edge*(3-2*edge); top=top*(1-edge)+(base+.0005)*edge; gy,gx=np.gradient(cv2.GaussianBlur(top,(0,0),6)); gx*=Q; gy*=-Q
        if m!='goggle':
            px=(P[:,0]-x0)*Q; py=(y0+B-P[:,1])*Q; rv=np.where((px-cx)*s>0,ro,ri); ev=np.sqrt(((px-cx)/(rv*Q))**2+((py-cy)/(ry*Q))**2); iu=np.clip(np.round(px)-X0,0,X1-X0-1).astype(int); iv=np.clip(np.round(py)-Y0,0,Y1-Y0-1).astype(int); cz=top[iv,iu]; lim=np.where((lab==1)&~small,.009,.035); hitv=(lab<2)&(ev<.985)&(P[:,2]>cz-.0025)&(P[:,2]<cz+lim)&(np.abs(P[:,2]-cz)<.04)
            nz_=np.round((cz[hitv]-.0030-h['lo'][2])/h['s']); r['q'][np.flatnonzero(hitv),2]=np.clip(nz_,0,65535).astype(np.uint16); sunk+=int(hitv.sum())
        n=22; R=[0,.22,.42,.60,.76,.90,1.0]; V=[]; N=[]
        for k,q in enumerate(R):
            for a in (range(n) if k else [0]):
                t=a*2*np.pi/n; rr=ro if np.cos(t)*s>0 else ri; x,y=cx+np.cos(t)*q*rr*Q*.995,cy-np.sin(t)*q*ry*Q*.995; u=int(np.clip(round(x)-X0,0,X1-X0-1)); v=int(np.clip(round(y)-Y0,0,Y1-Y0-1)); V.append((x/Q+x0,y0+B-y/Q,top[v,u])); nn=np.array([-gx[v,u],-gy[v,u],1.]); nn=nn*np.array([.75,.75,1.]); N.append(nn/np.linalg.norm(nn))
        V=np.array(V); N=np.array(N); base_i=len(r['q']); T=[]
        for a in range(n): T.append((0,1+a,1+(a+1)%n))
        for k in range(1,len(R)-1):
            for a in range(n): p,q_=1+(k-1)*n+a,1+(k-1)*n+(a+1)%n; T+=[(p,p+n,q_+n),(p,q_+n,q_)]
        T=np.array(T); nv=len(V); q=np.zeros((nv,4),np.uint16); q[:,:3]=np.clip(np.round((V-np.array(h['lo']))/h['s']),0,65535); nb=np.zeros((nv,4),np.int8); nb[:,:3]=np.round(N*126); jj=np.zeros((nv,4),np.uint8); jj[:,0]=5; ww=np.zeros((nv,4),np.uint8); ww[:,0]=255
        r['q']=np.r_[r['q'],q]; r['n']=np.r_[r['n'],nb]; r['uv']=np.r_[r['uv'],np.repeat((uv if m=='goggle' else np.array([65535,65535],np.uint16))[None],nv,0)]; r['j']=np.r_[r['j'],jj]; r['w']=np.r_[r['w'],ww]; r['ix']=np.r_[r['ix'],(T+base_i).astype(np.uint16)]; nadd+=nv; tadd+=len(T); note.append((round(float(top[ii].mean()),3),int(ok.sum()),round(float((top-zz)[ii&(zz>-.02)].min()),4)))
    h['nv']=len(r['q']); h['cap']=[nadd,tadd]; ns['save'](f,j,h,r); print(m,'verts',h['nv'],'tris',len(r['ix']),note,'sunk',sunk,'folded',gone,flush=True)
