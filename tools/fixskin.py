# Repairs the skinning of a converted model so nothing tears or pokes through when the body moves:
#  1. hair never follows shoulders or chest, only the head and its own sway bones, with smooth transitions
#  2. where hair tips were fused to the neck or jersey, the surfaces are separated
#  3. shorts no longer hang on the jersey hem; sleeves and shorts sit clear of the skin underneath
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
import os, pickle
from convert import HAIR0, HEM0, NB, ss, lab
def load_fixed(name):
    # repaired geometry, cached next to the converted model
    src=f'/tmp/cv_{name}.pkl'; dst=f'/tmp/fx_{name}.pkl'
    if os.path.exists(dst) and os.path.getmtime(dst)>max(os.path.getmtime(src),os.path.getmtime(__file__)): return pickle.load(open(dst,'rb'))
    geo,smp,info=pickle.load(open(src,'rb')); geo,rep=fix(geo,smp,info); pickle.dump((geo,rep),open(dst,'wb'),protocol=4); return geo,rep
def comps(P,F,tag,mask):
    key=np.c_[np.round(P*5000).astype(np.int64),tag]; _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); f=wi[F]; n=wi.max()+1; e=np.concatenate([f[mask][:,[0,1]],f[mask][:,[1,2]]]); _,cl=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False); return cl[f[:,0]]
def fix(g,smp,info):
    P=g['P'].copy(); N=g['N'].copy(); W=g['W'].copy(); UV=g['UV'].copy(); F=g['F'].copy(); pt=np.asarray(g['part']).astype(str).copy(); hv=np.asarray(g['hairv']).astype(bool).copy(); jp=g['jp']; ch=g['chains']; ny=jp[4][1]; nz=jp[4][2]; hy=jp[5][1]; rep={}
    head=pt=='head'
    # --- eyes, brows and lips are painted on the face, however dark they are: only what stands clearly in front of the skin may be hair
    from scipy.interpolate import griddata
    ey,my=info['eye'][1],info['mouth'][1]; zone=head&(np.abs(P[:,0])<.068)&(P[:,1]>my-.034)&(P[:,1]<ey+.044)&(N[:,2]>.15)&(P[:,2]>jp[5][2]); sk=zone&~hv
    if sk.sum()>60 and (zone&hv).any():
        zq=np.flatnonzero(zone&hv); A2=P[sk][:,:2]; zz=griddata(A2,P[sk][:,2],P[zq][:,:2],'linear'); zn=griddata(A2,P[sk][:,2],P[zq][:,:2],'nearest'); zz=np.where(np.isnan(zz),zn,zz); dz=P[zq][:,2]-zz; lim=np.where(P[zq][:,1]<ey+.018,.0052,.0026); on=(dz<lim)&(dz>-.020); hv[zq[on]]=False; rep['eyes']=int(on.sum())
    # --- what is hair, what is cloth: decided by colour for everything around the collar and below
    hq=np.flatnonzero(head); q=cKDTree(np.c_[smp['SP'],smp['SN']*.02]).query(np.c_[P[hq],N[hq]*.02],k=12)[1]; vl=lab(np.median(smp['SC'][q],axis=1)); hl,sl=lab(info['hair']),lab(info['skin']); dh=np.full(len(P),99.); dk=np.full(len(P),99.); wt=np.array([.6,1,1]); dh[hq]=np.linalg.norm((vl-hl)*wt,axis=1); dk[hq]=np.linalg.norm((vl-sl)*wt,axis=1)
    r=np.hypot(P[:,0],P[:,2]-nz); low=head&(((P[:,1]<ny-.03)&(r>.115))|((P[:,1]<ny+.03)&(r>.098))|(P[:,1]<ny-.16)); hv|=low&(dh<30)&(dh<dk); cloth=low&~hv&(P[:,1]<ny+.02)
    bob=any(c.get('sway') for c in g['chains']); inner=head&(r<(.060 if bob or info['n']=='wave' else .088))&(P[:,1]>ny-.14)&(P[:,1]<ny+.047); rep['collar']=int((hv&inner).sum()); hv&=~inner
    neck=head&(r<.10)&(P[:,1]>ny-.12)&(P[:,1]<ny+.052); hf=hv[F].all(1)&(pt[F[:,0]]=='head'); fc=comps(P,F,hv.astype(int),hf)
    for c in np.unique(fc[hf]): # little pieces at the neck opening that only look like hair
        m=(fc==c)&hf; vs=np.unique(F[m]); 
        if m.sum()<300 and neck[vs].mean()>.8: hv[vs]=False; rep['collar']+=int(m.sum())
    cf=(cloth[F].sum(1)>=2)&(pt[F[:,0]]=='head'); 
    if cf.any(): # cloth that was filed under the head piece goes back to the jersey
        vs,lo=np.unique(F[cf],return_inverse=True); o=len(P); F[cf]=lo.reshape(-1,3)+o; P=np.r_[P,P[vs]]; N=np.r_[N,N[vs]]; UV=np.r_[UV,UV[vs]]; hv=np.r_[hv,np.zeros(len(vs),bool)]; jv=np.flatnonzero(pt=='jersey'); d,i=cKDTree(P[jv]).query(P[vs],k=4); w_=1/(d+1e-3)**2; w_/=w_.sum(1,keepdims=True); W=np.r_[W,(W[jv][i]*w_[:,:,None]).sum(1)]; pt=np.r_[pt,np.full(len(vs),'jersey')]; rep['cloth faces']=int(cf.sum())
    rep['reclassed']=int(low.sum())
    # welded graph
    key=np.round(P*5000).astype(np.int64); _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); nw=wi.max()+1
    hair=np.zeros(nw,bool); np.logical_or.at(hair,wi[hv],True)
    tail=[c for c in ch if not c.get('sway')]
    # --- hair weights
    h=np.flatnonzero(hv); body=[i for i in range(NB) if i<HAIR0 and i!=5 or i>=HEM0]
    if len(h):
        w=W[h]; bad=w[:,body].sum(1); w[:,body]=0
        if tail:
            v=P[h]; D=[]; Q=[]
            for c in tail:
                C=np.array([jp[b] for b in c['b']]+[c['tip']]); seg=np.linalg.norm(np.diff(C,axis=0),axis=1); cum=np.r_[0,np.cumsum(seg)]; best=np.full(len(v),9.); par=np.zeros(len(v))
                for a in range(len(seg)):
                    dv=C[a+1]-C[a]; t=np.clip(((v-C[a])@dv)/(dv@dv),0,1 if a<len(seg)-1 else 1.8); d=np.linalg.norm(v-(C[a]+t[:,None]*dv),axis=1); s=d<best; best[s]=d[s]; par[s]=cum[a]+t[s]*seg[a]
                # smooth hat functions between link centres
                mid=(cum[:-1]+cum[1:])/2; q=np.zeros((len(v),len(seg))); u=np.interp(par,mid,np.arange(len(seg))); i0=np.floor(u).astype(int); f=u-i0; i1=np.minimum(i0+1,len(seg)-1); f=f*f*(3-2*f); q[np.arange(len(v)),i0]+=1-f; q[np.arange(len(v)),i1]+=f; root=ss(0,.05,par); D.append(best); Q.append((q,root,c))
            D=np.stack(D,1); pr=np.exp(-((D-D.min(1,keepdims=True))/.035)**2); pr/=pr.sum(1,keepdims=True)
            free=w[:,HAIR0:HEM0].sum(1); must=bad>.25; free=np.where(must,np.maximum(free,ss(hy+.02,hy-.05,v[:,1])),free); free=np.clip(free,0,1); sw=[b for c in ch if c.get('sway') for b in c['b']]; keep=w[:,sw].sum(1) if sw else 0; fr=np.clip(free-keep,0,1); nwt=np.zeros_like(w); 
            if sw: nwt[:,sw]=w[:,sw]
            for k,(q,root,c) in enumerate(Q): nwt[:,c['b']]+=(fr*pr[:,k]*np.where(must,np.maximum(root,.6),1))[:,None]*q
            nwt[:,5]=np.clip(1-nwt.sum(1)+nwt[:,5],0,1); w=nwt
        else: w[:,5]=np.clip(1-w[:,HAIR0:HEM0].sum(1),0,1)
        w/=w.sum(1,keepdims=True); W[h]=w; rep['hair off body']=int((bad>.05).sum())
        # smooth over the hair surface
        E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=E[hv[E].all(1)]; e=wi[E]; e=e[e[:,0]!=e[:,1]]; cnt=np.zeros(nw); WW=np.zeros((nw,NB)); np.add.at(WW,wi[h],W[h]); np.add.at(cnt,wi[h],1); on=cnt>0; WW[on]/=cnt[on][:,None]
        A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nw,nw)).tocsr(); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel(); In=diags(1/np.maximum(dg,1))@A; ok=on&(dg>0)
        for _ in range(9): S=In@WW; WW[ok]=.45*WW[ok]+.55*S[ok]
        W[h]=WW[wi[h]]
    # --- separate surfaces: a face belongs to the hair or to the body, never to both
    mv=W[:,HAIR0:HEM0].sum(1); f_h=hv[F]; mix=(f_h.any(1)&~f_h.all(1))&((mv[F]*f_h).max(1)>.04); mf=np.flatnonzero(mix); side=f_h[mf].sum(1)>=2; new={}; 
    acc={}
    for fi,sd in zip(mf,side):
        tri=F[fi]; good=[a for a in tri if hv[a]==sd]; 
        for a in tri:
            if hv[a]!=sd: k=(wi[a],bool(sd)); s=acc.setdefault(k,[np.zeros(NB),0]); 
            else: continue
            for b in good: s[0]+=W[b]; s[1]+=1
    addP,addN,addW,addU,addpt,addh=[],[],[],[],[],[]; nv=len(P)
    for fi,sd in zip(mf,side):
        for c in range(3):
            a=F[fi,c]
            if hv[a]==sd: continue
            k=(a,bool(sd))
            if k not in new: s=acc[(wi[a],bool(sd))]; new[k]=nv+len(addP); addP.append(P[a]); addN.append(N[a]); addW.append(s[0]/s[1]); addU.append(UV[a]); addpt.append(pt[a]); addh.append(sd)
            F[fi,c]=new[k]
    if addP: P=np.r_[P,addP]; N=np.r_[N,addN]; W=np.r_[W,addW]; UV=np.r_[UV,addU]; pt=np.r_[pt,addpt]; hv=np.r_[hv,addh]
    rep['cut faces']=len(mf)
    # --- shorts: drop jersey-hem weights, borrow from shorts neighbours
    s=pt=='shorts'; hm=W[:,HEM0:].sum(1)>.01; b=np.flatnonzero(s&hm); gd=np.flatnonzero(s&~hm)
    if len(b) and len(gd): d,i=cKDTree(P[gd]).query(P[b],k=6); q=1/(d+1e-3)**2; q/=q.sum(1,keepdims=True); W[b]=(W[gd][i]*q[:,:,None]).sum(1)
    for lb in ('leg','arm','head'):
        s=(pt==lb)&~hv; W[s,HEM0:]=0
    W[pt!='jersey',HEM0:]=0; W[~hv,HAIR0:HEM0]=0; sm=W.sum(1); z=sm<.05; W[z,5 if 1 else 0]=0
    for i in np.flatnonzero(z): j=np.flatnonzero((pt==pt[i])&~z); W[i]=W[j[np.argmin(((P[j]-P[i])**2).sum(1))]]
    W/=W.sum(1,keepdims=True)
    # --- shoulder cloth: spread the bend over a wider band
    je=np.flatnonzero(pt=='jersey'); key=np.round(P*5000).astype(np.int64); _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); nw=wi.max()+1; jm=pt=='jersey'
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=E[jm[E].all(1)]; e=wi[E]; e=e[e[:,0]!=e[:,1]]; cnt=np.zeros(nw); WW=np.zeros((nw,NB)); np.add.at(WW,wi[je],W[je]); np.add.at(cnt,wi[je],1); on=cnt>0; WW[on]/=cnt[on][:,None]
    A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nw,nw)).tocsr(); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel(); In=diags(1/np.maximum(dg,1))@A; ok=on&(dg>0)
    for _ in range(7): S=In@WW; WW[ok]=.4*WW[ok]+.6*S[ok]
    yj=P[je,1]; k=ss(yj.min()+.14,yj.min()+.24,yj)[:,None]; W[je]=W[je]*(1-k)+WW[wi[je]]*k; W/=W.sum(1,keepdims=True)
    # --- skin under cloth steps back a little so it can never show through
    ys=P[pt=='shorts',1].min(); xs=np.abs(P[pt=='jersey',0]).max(); L=(pt=='leg'); P[L]-=N[L]*(.010*ss(ys-.002,ys+.030,P[L,1]))[:,None]; A_=(pt=='arm'); P[A_]-=N[A_]*(.010*ss(xs-.002,xs-.030,np.abs(P[A_,0])))[:,None]
    H=(pt=='head')&~hv; P[H]-=N[H]*(.008*ss(ny-.035,ny-.075,P[H,1]))[:,None]
    # --- loose scraps of hair are dropped from the mesh
    hf=hv[F].all(1)&(pt[F[:,0]]=='head'); fc=comps(P,F,hv.astype(int),hf); ar=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1)/2*1e4; drop=np.zeros(len(F),bool)
    for c in np.unique(fc[hf]):
        m=(fc==c)&hf
        if ar[m].sum()<13 and W[F[m]][:,:,HAIR0:HEM0].sum(2).mean()>.12 and m.sum()<45: drop|=m
    if info['n']=='wisp': # wispy strands: too thin to draw cleanly, keep only the solid mass of hair
        hi=np.flatnonzero(hf&~drop); c0=P[F[hi]].mean(1); T=cKDTree(c0); sup=np.array([ar[hi[q]].sum() for q in T.query_ball_point(c0,.030)]); hangs=c0[:,1]<jp[5][1]+.06; drop[hi[(sup<34)&hangs]]=True
        fc=comps(P,F,hv.astype(int),hf&~drop)
        for c in np.unique(fc[hf&~drop]):
            m=(fc==c)&hf&~drop
            if ar[m].sum()<45 and P[F[m]][:,:,1].mean()<jp[5][1]+.05: drop|=m
    rep['dropped']=int(drop.sum())
    g=dict(g); g.update(P=P,N=N,W=W,UV=UV,F=F,part=pt,hairv=hv,drop=drop); return g,rep
