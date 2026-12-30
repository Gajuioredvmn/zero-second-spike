# Hair is built the way it is drawn: a cap on the skull and separate, pointed locks that follow the head and then hang free.
from baked_head import np, smooth, top4, b64, OUT
import baked_head as HD
import sys
C=np.array([0,1.628,-.010]); RX,RT,RB,RF,RK=.108,.1195,.145,.1245,.1255
def ell0(d): d=d/np.linalg.norm(d,axis=-1,keepdims=True); x,y,z=np.moveaxis(d,-1,0); return 1/np.sqrt((x/RX)**2+(y/np.where(y>0,RT,RB))**2+(z/np.where(z>0,RF,RK))**2)
# the real skull, measured with rays, so that no bit of skin looks out between the locks
def _skull():
    f='/tmp/league_skull.npy'; import os
    if os.path.exists(f): return np.load(f)
    m=np.isin(HD.pt,[0,2]); I=HD.I[m[HD.I].all(1)]; A=HD.P[I]; az=np.radians(np.arange(-180,180,4)); el=np.radians(np.arange(-90,91,4)); R=np.zeros((len(el),len(az)))
    e1=A[:,1]-A[:,0]; e2=A[:,2]-A[:,0]; tv=C-A[:,0]; q=np.cross(tv,e1)
    for i,e in enumerate(el):
        for j,a in enumerate(az): d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); h=np.cross(d,e2); det=(e1*h).sum(1); ok=np.abs(det)>1e-12; u=np.where(ok,(tv*h).sum(1)/np.where(ok,det,1),-1); v=np.where(ok,(q@d)/np.where(ok,det,1),-1); t=np.where(ok,(e2*q).sum(1)/np.where(ok,det,1),-1); g=(u>=-.001)&(v>=-.001)&(u+v<=1.001)&(t>0); R[i,j]=t[g].max() if g.any() else 0
    from scipy.ndimage import gaussian_filter,maximum_filter
    E=np.array([[float(ell0(np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]))) for a in az] for e in el]); X=np.where(el[:,None]>np.radians(-32),np.maximum(R-E,-.004),0); X=np.maximum(gaussian_filter(maximum_filter(X,size=(2,2),mode=('nearest','wrap')),(1.,1.),mode=('nearest','wrap')),X*.8); np.save(f,X); print('skull beyond the ellipsoid: up to %.1f mm'%(X.max()*1000)); return X
_X=None
def ell(d):
    global _X
    if _X is None: _X=_skull()
    d=d/np.linalg.norm(d,axis=-1,keepdims=True); x,y,z=np.moveaxis(d,-1,0); el=(np.degrees(np.arcsin(np.clip(y,-1,1)))+90)/4; az=((np.degrees(np.arctan2(x,z))+180)/4)%90; i=np.clip(np.floor(el).astype(int),0,44); j=np.floor(az).astype(int)%90; u=el-i; v=az-np.floor(az); k=(j+1)%90; return ell0(d)+(_X[i,j]*(1-u)*(1-v)+_X[i+1,j]*u*(1-v)+_X[i,k]*(1-u)*v+_X[i+1,k]*u*v)
def nrm(p): q=p-C; x,y,z=np.moveaxis(q,-1,0); n=np.stack([x/RX**2,y/np.where(y>0,RT,RB)**2,z/np.where(z>0,RF,RK)**2],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
def dirv(az,el): a,e=np.radians(az),np.radians(el); return np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)])
def S(az,el,off=.008): d=dirv(az,el); p=C+d*ell(d); return p+nrm(p)*off
def spline(P,n):
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1))+1e-6)]; Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); t=np.r_[d[0]-(d[1]-d[0]),d,d[-1]+(d[-1]-d[-2])]; u=np.linspace(0,d[-1],n+1); out=[]
    for s in u:
        i=min(max(np.searchsorted(d,s,'right')-1,0),len(P)-2); p0,p1,p2,p3=Q[i:i+4]; t0,t1,t2,t3=t[i:i+4]; A1=(t1-s)/(t1-t0)*p0+(s-t0)/(t1-t0)*p1; A2=(t2-s)/(t2-t1)*p1+(s-t1)/(t2-t1)*p2; A3=(t3-s)/(t3-t2)*p2+(s-t2)/(t3-t2)*p3; B1=(t2-s)/(t2-t0)*A1+(s-t0)/(t2-t0)*A2; B2=(t3-s)/(t3-t1)*A2+(s-t1)/(t3-t1)*A3; out.append((t2-s)/(t2-t1)*B1+(s-t1)/(t2-t1)*B2)
    return np.array(out)
SEC=np.array([(-1,-.05),(-.62,.62),(0,1.),(.62,.62),(1,-.05),(0,-.45)]); SN=np.array([(-.9,.35),(-.55,.85),(0,1),(.55,.85),(.9,.35),(0,-1)])
GUIDE=True; NG=17
class Hair:
    def __init__(s,seed=1): s.g=[]; s.vr=None; s.seed=seed; s.flow={}; s.parts=[]; s.r=np.random.default_rng(seed); s.ch=[]; s.j=[[0,0,0]]*8; s.shell=True
    def rnd(s,a=1.): return s.r.uniform(-a,a)
    def raw(s,P,N,I,uv,W=None,part=7,jit=.5,st=1.,back=0.): 
        n=len(P); w=np.zeros((n,NB_)); 
        if W is None: w[:,5]=1
        else: w=W
        s.parts.append(dict(P=np.asarray(P),N=np.asarray(N),I=np.asarray(I),uv=np.asarray(uv),W=w,part=np.full(n,part),line=np.full(n,jit),back=np.full(n,back),thick=np.full(n,st)))
    def lock(s,pts,w,th=None,n=7,peak=.35,start=.5,tip=0.,pw=1.7,out=None,roll=0.,part=7,W=None,shade=.62,st=1.,jit=None,vr=None,kids=None,sway=0.,dye=0):
        P=spline(pts,n); h=w*.34 if th is None else th; t=np.linspace(0,1,n+1); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
        O=nrm(P); hv=P-np.array([0,0,-.02]); hv[:,1]=0; hv/=np.linalg.norm(hv,axis=1,keepdims=True)+1e-9; k=smooth(1.60,1.50,P[:,1])[:,None]; O=O*(1-k)+hv*k
        if out is not None: O=out(P,t) if callable(out) else np.broadcast_to(np.array(out,float),P.shape).copy()
        O=O-T*(O*T).sum(1,keepdims=True); O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9; Sd=np.cross(T,O); 
        if np.ndim(roll) or roll: a=np.radians(roll if np.ndim(roll) else np.full(n+1,roll))*1.; ca,sa=np.cos(a)[:,None],np.sin(a)[:,None]; O,Sd=O*ca+Sd*sa,Sd*ca-O*sa
        if GUIDE:
            tg=np.linspace(0,1,NG); Pg=spline(pts,NG-1); Og=np.stack([np.interp(tg,t,O[:,c]) for c in range(3)],1); f=np.where(tg<peak,start+(1-start)*smooth(0,peak,tg),tip+(1-tip)*(1-np.clip((tg-peak)/(1-peak),0,1)**pw)); f=np.maximum(f,.02); hr=st>.9 and part==7
            s.strand(Pg,Og,w*f,h*f**.75,shade=shade,jit=.5+s.rnd(.5) if jit is None else jit,st=st,part=part,ch=-1 if W is None else W.ch,vr=vr or s.vr or (0.,1.),kids=(kids if kids is not None else (0 if w<.009 else 1 if w<.014 else 2)) if hr else 0,sway=sway,dye=dye); return
        f=np.where(t<peak,start+(1-start)*smooth(0,peak,t),tip+(1-tip)*(1-np.clip((t-peak)/(1-peak),0,1)**pw)); f=np.maximum(f,.02)
        V=P[:,None]+Sd[:,None]*(SEC[:,0]*w)[None,:,None]*f[:,None,None]+O[:,None]*(SEC[:,1]*h)[None,:,None]*(f**.75)[:,None,None]; m=len(SEC); Nn=Sd[:,None]*SN[None,:,0:1]+O[:,None]*SN[None,:,1:2]; Nn/=np.linalg.norm(Nn,axis=2,keepdims=True); Os=O[:,None]; Nn=Nn*(1-shade)+Os*shade*np.where(SN[None,:,1:2]<0,-1,1); Nn/=np.linalg.norm(Nn,axis=2,keepdims=True)
        I=[]; 
        for i in range(n):
            for k_ in range(m): a=i*m+k_; b=i*m+(k_+1)%m; I+=[(a,b,a+m),(b,b+m,a+m)]
        for k_ in range(1,m-1): I.append((0,k_+1,k_)); 
        if tip>.03:
            for k_ in range(1,m-1): I.append((n*m,n*m+k_,n*m+k_+1))
        uv=np.stack([np.tile((SEC[:,0]+1)/2,n+1),np.repeat(t,m)],1); ww=None if W is None else np.repeat(W(P,t),m,0); V=V.reshape(-1,3); I=np.array(I); a=V[I]; 
        if (np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*Nn.reshape(-1,3)[I].mean(1)).sum()<0: I=I[:,::-1]
        s.raw(V,Nn.reshape(-1,3),I,uv,ww,part,.5+s.rnd(.5) if jit is None else jit,st)
    def strand(s,P,O,w,h,shade=.45,jit=None,st=1.,part=7,ch=-1,vr=(0.,1.),kids=0,sway=1.,dye=0): # a lock given point by point
        O=O/(np.linalg.norm(O,axis=1,keepdims=True)+1e-9); s.g.append(dict(P=np.asarray(P,float),O=O,w=np.asarray(w,float),h=np.asarray(h,float),q=[shade,.5+s.rnd(.5) if jit is None else jit,st,part,ch,*vr,kids,sway,dye,0,0]))
    def cap(s,line,off=.0085,na=64,nr=7,top=90.,st=1.): # line(az)-> elevation where the hair starts
        off=off*.58; P=[];uv=[]; az=np.linspace(-180,180,na+1)
        for i,a in enumerate(az):
            e1=line(a)
            for k in range(nr+1): t=k/nr; e=top+(e1-top)*t; P.append(S(a,e,off*(1-.55*smooth(.82,1,t)))); uv.append((i/na,t*.62))
        P=np.array(P); I=[]
        for i in range(na):
            for k in range(nr): a=i*(nr+1)+k; b=a+nr+1; I+=[(a,a+1,b),(b,a+1,b+1)]
        N=nrm(P); I=np.array(I); a=P[I]; I=I[::1] if (np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*N[I].mean(1)).sum()>0 else I[:,::-1]; s.raw(P,N,I,uv,None,7,.5,0.); 
    def tube(s,pts,r,n=10,m=8,part=8,W=None,close=False,flat=1.,out=None,taper=None):
        P=spline(pts,n) if not close else np.asarray(pts,float); n=len(P)-1; T=np.gradient(P,axis=0) if not close else (np.roll(P,-1,0)-np.roll(P,1,0)); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; O=nrm(P) if out is None else (out(P) if callable(out) else np.broadcast_to(np.array(out,float),P.shape).copy()); O=O-T*(O*T).sum(1,keepdims=True); O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9; Sd=np.cross(T,O); th=np.arange(m)/m*2*np.pi; rr=np.full(len(P),r) if taper is None else r*np.array([taper(x) for x in np.linspace(0,1,len(P))]); V=P[:,None]+(Sd[:,None]*np.cos(th)[None,:,None]+O[:,None]*(np.sin(th)*flat)[None,:,None])*rr[:,None,None]; Nn=Sd[:,None]*np.cos(th)[None,:,None]*flat+O[:,None]*np.sin(th)[None,:,None]; Nn/=np.linalg.norm(Nn,axis=2,keepdims=True); I=[]; L=len(P)
        for i in range(L if close else L-1):
            for k in range(m): a=i*m+k; b=i*m+(k+1)%m; c=((i+1)%L)*m; I+=[(a,b,c+k),(b,c+(k+1)%m,c+k)]
        V=V.reshape(-1,3); Nn=Nn.reshape(-1,3); I=np.array(I); a=V[I]; I=I if (np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*Nn[I].mean(1)).sum()>0 else I[:,::-1]; s.raw(V,Nn,I,np.tile([.5,.2],(len(V),1)),None if W is None else np.repeat(W(P,np.linspace(0,1,L)),m,0),part,.5,0.)
    def ball(s,c,r,part=7,nu=14,nv=9,W=None,sw=0.): # a bun: a slightly swirled ball
        c=np.array(c,float); r=np.array(r,float)*np.ones(3); P=[];uv=[]
        for i in range(nv+1):
            v=np.pi*i/nv
            for k in range(nu+1): u=2*np.pi*k/nu+sw*v; d=np.array([np.sin(v)*np.cos(u),np.cos(v),np.sin(v)*np.sin(u)]); P.append(c+d*r); uv.append((k*2.%1 if k%2 else .5,i/nv*.4))
        P=np.array(P); N=(P-c)/r**2; N/=np.linalg.norm(N,axis=1,keepdims=True); I=[]
        for i in range(nv):
            for k in range(nu): a=i*(nu+1)+k; b=a+nu+1; I+=[(a,a+1,b),(b,a+1,b+1)]
        I=np.array(I); a=P[I]; I=I if (np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*N[I].mean(1)).sum()>0 else I[:,::-1]; s.raw(P,N,I,uv,None if W is None else W(P,None),part,.5,0.)
    # hanging hair follows a little chain of bones
    def bones(s,ids,pts,tip,**k): 
        for b,p in zip(ids,pts): s.j=list(s.j); s.j[b-28]=list(map(float,p))
        s.ch.append(dict(b=ids,tip=[float(x) for x in tip],**k)); joints=np.array(pts+[tip],float)
        def W(P,t):
            w=np.zeros((len(P),NB_)); d=np.linalg.norm(np.diff(joints,axis=0),axis=1); cum=np.r_[0,np.cumsum(d)]; best=np.zeros(len(P)); bd=np.full(len(P),9.)
            for i in range(len(d)): a,b=joints[i],joints[i+1]; u=np.clip(((P-a)@(b-a))/(d[i]**2),-1.5 if i==0 else 0,1); q=np.linalg.norm(P-(a+np.outer(np.clip(u,0,1),b-a)),axis=1); m=q<bd; bd[m]=q[m]; best[m]=(cum[i]+u*d[i])[m]
            x=np.clip(best/cum[-1]*len(ids),-1,len(ids)-.5); head=smooth(.12,-.12,x); w[:,5]+=head
            for i,b in enumerate(ids): lo=i-.35; v=(smooth(lo-.001,lo+.7,x) if i else 1)-(smooth(lo+1,lo+1.7,x) if i<len(ids)-1 else 0); w[:,b]+=np.clip(v,0,1)*(1-head)
            return w/w.sum(1,keepdims=True)
        W.ch=len(s.ch)-1; return W
    def done(s):
        o=0; I=[]
        for m in s.parts: I.append(m['I']+o); o+=len(m['P'])
        c=lambda k:np.concatenate([m[k] for m in s.parts]); return dict(P=c('P'),N=c('N'),W=c('W'),part=c('part'),line=c('line'),back=c('back'),thick=c('thick'),uv=c('uv'),I=np.concatenate(I))
NB_=50
def L(*t): x,v=zip(*t); return lambda a:float(np.interp(abs(a),x,v))
LINE_DOWN=L((0,40),(22,37),(38,26),(50,6),(60,-8),(74,-22),(96,-28),(112,-34),(134,-53),(158,-63),(180,-61)); LINE_UP=L((0,37),(20,35),(34,27),(47,8),(57,-9),(70,-25),(84,-31),(100,-15),(116,-31),(132,-51),(156,-63),(180,-60))
LINE_LOW=L((0,30),(16,29),(30,23),(43,8),(55,-8),(69,-25),(84,-31),(100,-15),(116,-31),(132,-51),(156,-63),(180,-60))
LINE_B=L((0,16),(26,15),(38,9),(50,-3),(60,-13),(70,-25),(180,90))
def under(line): return lambda a:min(line(a),LINE_B(a)) # below a fringe the scalp is hair all the way down
