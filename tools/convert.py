# Meshy rig -> compact game mesh: decimate, re-atlas, repaint uniform, extra bones (fingers, hair, jersey hem)
import sys,json,os,numpy as np; sys.path.insert(0,'/home/claude/volley/tools')
import xatlas, fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from glb import Glb
OUT='/home/claude/volley/game/assets'; os.makedirs(OUT,exist_ok=True)
ST=1.13                                                    # arm stretch
B=dict(hips=0,spine=1,chest=2,upper=3,neck=4,head=5,clavL=6,armL=7,foreL=8,handL=9,fingL=10,fing2L=11,thumbL=12,clavR=13,armR=14,foreR=15,handR=16,fingR=17,fing2R=18,thumbR=19,thighL=20,shinL=21,footL=22,toeL=23,thighR=24,shinR=25,footR=26,toeR=27)
HAIR0,HEM0,NB=28,36,40
MAP={'Hips':0,'Spine02':1,'Spine01':2,'Spine':3,'neck':4,'Head':5,'head_end':5,'headfront':5,'LeftShoulder':6,'LeftArm':7,'LeftForeArm':8,'LeftHand':9,'RightShoulder':13,'RightArm':14,'RightForeArm':15,'RightHand':16,'LeftUpLeg':20,'LeftLeg':21,'LeftFoot':22,'LeftToeBase':23,'RightUpLeg':24,'RightLeg':25,'RightFoot':26,'RightToeBase':27}
# sway chains: joints from root to tip. kind tail = long chain, sway = loose lower edge of a bob
HAIR={
 'ace':[dict(j=[(.01,1.705,-.035),(.055,1.665,-.115),(.09,1.555,-.14),(.115,1.455,-.125),(.15,1.37,-.15)],r=.13)],
 'elegant':[dict(j=[(0,1.575,-.005),(-.025,1.45,-.085),(-.08,1.31,-.13),(-.14,1.17,-.175),(-.2,1.02,-.23)],r=.13)],
 'violet':[dict(j=[(0,1.70,-.02),(.04,1.69,-.095),(.06,1.51,-.145),(.09,1.32,-.155),(.11,1.10,-.16)],r=.13)],
 'queen':[dict(j=[(0,1.69,.03),(.03,1.69,-.055),(.06,1.51,-.085),(.09,1.32,-.115),(.12,1.08,-.13)],r=.14)],
 'shadow':[dict(j=[(.05,1.605,-.02),(.07,1.49,-.075),(0,1.33,-.10),(-.10,1.21,-.14),(-.24,1.0,-.22)],r=.13)],
 'lefty':[dict(j=[(-.085,1.47,.05),(-.09,1.38,.09),(-.09,1.28,.115),(-.085,1.14,.14)],r=.075,front=1),dict(sway=1,y0=1.60,y1=1.46,zmax=.05)],
 'cannon':[dict(j=[(.085,1.52,-.02),(.09,1.44,.03),(.085,1.33,.125)],r=.06,front=1),dict(j=[(-.085,1.52,-.02),(-.09,1.44,.03),(-.085,1.33,.125)],r=.06,front=1)],
 'wave':[dict(j=[(0,1.695,-.01),(.045,1.70,-.085),(.085,1.62,-.145),(.10,1.53,-.155),(.09,1.45,-.145)],r=.13)],
 'setter':[dict(sway=1,y0=1.62,y1=1.49)],'giant':[dict(sway=1,y0=1.62,y1=1.46)],'quick':[dict(sway=1,y0=1.60,y1=1.47)],
 'goggle':[],'tower':[],'wall':[],'spark':[],'libero':[] }
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lab(c):
    c=np.asarray(c,np.float64)/255; c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92); M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]); x=c@M.T/np.array([.9505,1,1.089]); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def stretch(P,xs):
    P=P.copy(); a=np.abs(P[:,0]); e=np.maximum(a-xs,0); P[:,0]=np.sign(P[:,0])*(np.minimum(a,xs)+e*ST); return P

def convert(n,tris=12500,res=1024):
    m=Glb(f'/home/claude/volley/meshy/{n}_rig.glb').load(); P0=m['POSITION'].astype(np.float64); F0=m['idx']; uv=m['TEXCOORD_0']; im=np.asarray(m['img']); H,W=im.shape[:2]
    J={MAP[k]:np.linalg.inv(b)[:3,3] for k,b in zip(m['names'],m['ibm']) if k not in('head_end','headfront')}
    xs=abs(J[7][0]); P=stretch(P0,xs)
    q=np.round(P*20000).astype(np.int64); u,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=P[first]; F=inv[F0]; ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); F=F[ok]; F0k=F0[ok]
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]]]); nc,cl=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),len(V))),directed=False); fc=cl[F[:,0]]
    # welded smooth normals
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V); [np.add.at(N,F[:,k],fn) for k in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    # weights on welded vertices
    WJ=np.zeros((len(V),NB)); jm=np.array([MAP[k] for k in m['names']]); ww=m['WEIGHTS_0'].astype(np.float64); jj=m['JOINTS_0']; 
    for k in range(4): np.add.at(WJ,(inv,jm[jj[:,k]]),ww[:,k])
    WJ/=WJ.sum(1,keepdims=True)
    # part of the body per component
    part={}
    for c in range(nc):
        s=cl==c; a=V[s]; mn,mx=a.min(0),a.max(0); ax=np.abs(a[:,0])
        if ax.min()>.14 and ax.max()>.45: part[c]='arm'
        elif mx[1]<1.5 and mn[1]>.88 and ax.max()>.2 and mx[1]>1.36: part[c]='jersey'
        elif mn[1]>.74 and mx[1]<1.12: part[c]='shorts'
        elif mx[1]<.95: part[c]='leg'
        elif mn[1]>1.18 or (ax.max()<.2 and mx[1]>1.5): part[c]='head'
        else: part[c]='mix'
    # colour samples of the original surface
    rng=np.random.default_rng(3); A=V[F]; area=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1); hd=np.array([part[c]=='head' for c in fc])|(np.array([part[c]=='mix' for c in fc])&(A[:,:,1].mean(1)>J[4][1]-.02)&(np.abs(A[:,:,0].mean(1))<.16)); wgt=area*np.where(hd,14,1.0); K=2600000; t=rng.choice(len(F),K,p=wgt/wgt.sum()); b=rng.dirichlet([1,1,1],K); SP=(A[t]*b[:,:,None]).sum(1); SN=(N[F][t]*b[:,:,None]).sum(1); SU=(uv[F0k][t]*b[:,:,None]).sum(1); fx=np.clip(SU[:,0]%1*W-.5,0,W-1.001); fy=np.clip(SU[:,1]%1*H-.5,0,H-1.001); x0,y0=fx.astype(int),fy.astype(int); dx,dy=(fx-x0)[:,None],(fy-y0)[:,None]; g=im.astype(np.float32); SC=(g[y0,x0]*(1-dx)+g[y0,x0+1]*dx)*(1-dy)+(g[y0+1,x0]*(1-dx)+g[y0+1,x0+1]*dx)*dy; Sc=fc[t]
    skin=np.median(SC[np.array([part[c]=='arm' for c in fc])[t]],axis=0); topm=hd[t]&(SP[:,1]>1.66)&(SN[:,1]>.2)
    if n=='libero': topm=hd[t]&(SP[:,1]>1.69)
    hair=np.median(SC[topm],axis=0); hl=lab(hair); sl=lab(skin)
    # decimate per component
    keep=dict(head=.60,arm=.56,jersey=.62,shorts=.55,leg=.42,mix=.60); VV,FF,CC=[],[],[]; o=0; tot=sum((fc==c).sum()*keep[part[c]] for c in range(nc)); k=min(1.25,tris/tot)
    for c in range(nc):
        f=F[fc==c]; ids,loc=np.unique(f,return_inverse=True); v=V[ids].astype(np.float32); f=loc.reshape(-1,3).astype(np.int64); r=min(1,keep[part[c]]*k)
        if len(f)>60 and r<.98: v,f=fs.simplify(v,f,target_reduction=float(1-r),agg=4)
        VV.append(np.asarray(v,np.float64)); FF.append(np.asarray(f)+o); CC.append(np.full(len(f),c)); o+=len(v)
    v=np.concatenate(VV); f=np.concatenate(FF); fcc=np.concatenate(CC); vc=np.zeros(len(v),int); vc[f.ravel()]=np.repeat(fcc,3)
    # carry normals and weights over from the original
    off=np.arange(nc)*10.0; T=cKDTree(np.c_[V,off[cl]]); d,i=T.query(np.c_[v,off[vc]],k=6); w=1/(d+1e-4)**2; w/=w.sum(1,keepdims=True); vn=(N[i]*w[:,:,None]).sum(1); vn/=np.linalg.norm(vn,axis=1,keepdims=True); vw=(WJ[i]*w[:,:,None]).sum(1)
    # label every face: fused pieces are split by position and colour
    ST_=cKDTree(np.c_[SP,SN*.012]); ctr=v[f].mean(1); cn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); cn/=np.linalg.norm(cn,axis=1,keepdims=True)+1e-12; nq=ST_.query(np.c_[ctr,cn*.012],k=10,workers=-1)[1]; cc=lab(SC[nq]); refs=[hl,sl,lab([248,249,250]),lab([200,52,38]),lab([30,42,80]),lab([24,27,30])]; dd=np.stack([np.linalg.norm(cc-r,axis=2) for r in refs],2).argmin(2); vt=np.stack([(dd==i).mean(1) for i in range(6)],1); kc=vt.argmax(1); ny=J[4][1]; fp=np.array([part[c] for c in fcc],dtype=object); mx=fp=='mix'; x_,y_=np.abs(ctr[:,0]),ctr[:,1]; wide={c:np.abs(v[vc==c,0]).max()>.2 for c in range(nc)}; wd=np.array([wide[c] for c in fcc]); hh={c:v[vc==c,1].max()>1.55 for c in range(nc) if (vc==c).any()}; hh=np.array([hh.get(c,False) for c in fcc]); navy=(kc==4)|((kc==5)&(y_>.7)&(y_<1.05))|((kc==0)&(y_<1.0)&(hl[0]<30))
    lab_=np.where(y_>ny+.05,'head',np.where((x_>.125)&(y_>1.12),np.where((kc==0)&hh,'head','jersey'),np.where(y_>1.07,np.where((kc==0)&hh,'head',np.where((kc==1)&(y_>ny-.085)&(x_<.105)&hh,'head','jersey')),np.where(y_>.80,np.where(navy,'shorts',np.where((kc==1)&(y_<.92),'leg',np.where(wd&(y_>.9),'jersey','leg'))),'leg')))); fp[mx]=lab_[mx]
    for c in set(fcc[mx]):
        if (kc[fcc==c]==0).mean()>.72: fp[fcc==c]='head'; mx[fcc==c]=False
    E=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); fi=np.tile(np.arange(len(f)),3); od=np.lexsort((E[:,1],E[:,0])); Eo,fo=E[od],fi[od]; sm=(Eo[1:]==Eo[:-1]).all(1); nb_=[[] for _ in range(len(f))]
    for a_,b_ in zip(fo[:-1][sm],fo[1:][sm]): nb_[a_].append(b_); nb_[b_].append(a_)
    for it in range(6):
        ch=0
        for a_ in np.flatnonzero(mx):
            if len(nb_[a_])>=2:
                l_=[fp[b_] for b_ in nb_[a_]]; b_=max(set(l_),key=l_.count)
                if b_!=fp[a_] and l_.count(b_)>=2: fp[a_]=b_; ch+=1
        if not ch: break
    pt=np.empty(len(v),dtype=object); pt[:]='leg'
    for lb in ('leg','head','shorts','arm','jersey'): pt[f[fp==lb].ravel()]=lb
    pt=pt.astype(str)
    # joints
    jp=np.zeros((NB,3)); 
    for a,b_ in J.items(): jp[a]=b_
    for a in (8,9,15,16): x=jp[a][0]; jp[a][0]=np.sign(x)*(xs+(abs(x)-xs)*ST)
    jp[0]=[0,jp[20][1]+.055,(jp[20][2]+jp[24][2])/2]
    for a in (1,2,3,4,5): jp[a][0]=0
    # hands: fingers and thumb
    for s,h,f1,f2,th in ((1,9,10,11,12),(-1,16,17,18,19)):
        hx=abs(jp[h][0]); hv=(v[:,0]*s>hx-.02)&(pt=='arm'); tip=np.abs(v[hv,0]).max(); L=tip-hx; pz=np.median(v[hv&(np.abs(v[:,0])>hx+.35*L),2]); py=np.median(v[hv,1])
        kx=hx+.50*L; k2=hx+.73*L; a=np.abs(v[:,0]); zz=v[:,2]-pz; thumb=hv&(zz>.030)&(a<hx+.74*L)&(a>hx+.10*L); tw=ss(.028,.046,zz)*thumb
        w1=ss(kx-.010,kx+.012,a)*hv*(1-tw); w2=ss(k2-.009,k2+.009,a)*hv*(1-tw); hw=np.zeros(len(v)); hw[hv]=ss(hx-.03,hx+.012,a[hv]); base=vw*(1-hw[:,None]); base[:,h]+=0; vw=np.where(hv[:,None],base,vw); vw[:,th]+=hw*tw; vw[:,f2]+=hw*w2; vw[:,f1]+=hw*(w1-w2).clip(0); vw[:,h]+=hw*(1-tw-np.maximum(w1,w2)).clip(0)
        jp[f1]=[s*kx,py,pz]; jp[f2]=[s*k2,py,pz]; jp[th]=[s*(hx+.22*L),py-.004,pz+.030]
    # hair class per vertex
    vcq=cKDTree(np.c_[SP,SN*.02]).query(np.c_[v,vn*.02],k=12)[1]; vcol=np.median(SC[vcq],axis=1); vl=lab(vcol); ishair=(pt=='head')&(np.linalg.norm(vl-hl,axis=1)<np.linalg.norm(vl-sl,axis=1)*1.05); chains=[]; nb=HAIR0
    for h in HAIR.get(n,[]):
        if h.get('sway'):
            t_=ss(h['y0'],h['y1'],v[:,1])*ishair*(np.abs(v[:,0])+np.abs(v[:,2]-jp[5][2])>.05)*.9
            if 'zmax' in h: t_=t_*ss(h['zmax']+.03,h['zmax']-.03,v[:,2])
            cz=jp[5][2]+.02; dr=np.stack([v[:,0],v[:,2]-cz],1); dr/=np.linalg.norm(dr,axis=1,keepdims=True)+1e-9; ids=[]
            for q_,(a_,b_) in enumerate(((.7,.7),(-.7,.7),(.7,-.7),(-.7,-.7))):
                w_=np.maximum(dr@np.array([a_,b_]),0)**2; ids.append(w_); jp[nb+q_]=[a_*.09,h['y0'],cz+b_*.09]
            ids=np.stack(ids,1); ids/=ids.sum(1,keepdims=True)+1e-9; vw*=(1-t_)[:,None]
            for q_ in range(4): vw[:,nb+q_]+=t_*ids[:,q_]
            for q_ in range(4): chains.append(dict(b=[nb+q_],tip=[float(jp[nb+q_][0]*1.15),float(h['y1']-.01),float(cz+(jp[nb+q_][2]-cz)*1.15)],sway=1))
            nb+=4; continue
        C=np.array(h['j'],float); seg=np.linalg.norm(np.diff(C,axis=0),axis=1); cum=np.r_[0,np.cumsum(seg)]; best=np.full(len(v),9.); par=np.zeros(len(v))
        for a_ in range(len(seg)):
            dv=C[a_+1]-C[a_]; tt=np.clip(((v-C[a_])@dv)/(dv@dv),0,1 if a_<len(seg)-1 else 1.6); dd=np.linalg.norm(v-(C[a_]+tt[:,None]*dv),axis=1); s=dd<best; best[s]=dd[s]; par[s]=(cum[a_]+tt[s]*seg[a_])
        hc=np.array([0,jp[5][1]+.115,jp[5][2]+.03]); el=np.sqrt(((v-hc)/np.array([.103,.135,.118]))**2@np.ones(3)); outw=ss(.96,1.10,el)
        if h.get('front'): outw=np.maximum(outw*ss(.012,.03,best*0+np.abs(v[:,0])),ss(1.49,1.45,v[:,1]))
        sel=ishair&(best<h['r']); 
        if 'zmax' in h: sel&=v[:,2]<h['zmax']+.04
        if 'zmin' in h: sel&=v[:,2]>h['zmin']
        for c in set(vc[sel]):
            q_=vc==c
            if (sel&q_&(outw>.5)).sum()>.55*q_.sum(): outw=np.where(q_,1.,outw); sel=sel|q_
        t_=sel*outw*ss(0.0,.045,par); nseg=len(seg); bw=np.zeros((len(v),nseg)); bl=.028
        for a_ in range(nseg): lo=ss(cum[a_]-bl,cum[a_]+bl,par) if a_ else np.ones(len(v)); hi=ss(cum[a_+1]-bl,cum[a_+1]+bl,par) if a_<nseg-1 else np.zeros(len(v)); bw[:,a_]=np.clip(lo-hi,0,1)
        bw/=bw.sum(1,keepdims=True)+1e-9; vw*=(1-t_)[:,None]
        for a_ in range(nseg): vw[:,nb+a_]+=t_*bw[:,a_]; jp[nb+a_]=C[a_]
        chains.append(dict(b=list(range(nb,nb+nseg)),tip=[float(x) for x in C[-1]],front=h.get('front',0))); nb+=nseg
    # jersey hem
    je=pt=='jersey'; yh=np.percentile(v[je,1],.6); zc=np.median(v[je&(v[:,1]<yh+.1),2]); t_=ss(yh+.17,yh+.01,v[:,1])*je*.8; dr=np.stack([v[:,0]/.15,(v[:,2]-zc)/.10],1); dr/=np.linalg.norm(dr,axis=1,keepdims=True)+1e-9; hw=np.stack([np.maximum(dr[:,1],0)**2,np.maximum(-dr[:,1],0)**2,np.maximum(dr[:,0],0)**2,np.maximum(-dr[:,0],0)**2],1); hw/=hw.sum(1,keepdims=True)+1e-9; vw*=(1-t_)[:,None]; vw[:,HEM0:HEM0+4]+=t_[:,None]*hw
    for q_,(a_,b_) in enumerate(((0,.09),(0,-.09),(.14,0),(-.14,0))): jp[HEM0+q_]=[a_,yh+.16,zc+b_]
    # new atlas
    sc=dict(head=1.0,jersey=.62,arm=.26,shorts=.32,leg=.30); at=xatlas.Atlas(); order=[]
    for c in range(nc):
      for lb in ('head','jersey','arm','shorts','leg'):
        ff=f[(fcc==c)&(fp==lb)]
        if len(ff)==0: continue
        ids,loc=np.unique(ff,return_inverse=True); at.add_mesh((v[ids]*sc[lb]*100).astype(np.float32),loc.reshape(-1,3).astype(np.uint32)); order.append((lb,ids))
    co=xatlas.ChartOptions(); co.max_iterations=2; co.normal_deviation_weight=1.2; po=xatlas.PackOptions(); po.resolution=res; po.padding=3; po.bilinear=True; po.create_image=False; at.generate(co,po)
    if at.atlas_count>1 or at.utilization is None: print('  atlas pages',at.atlas_count)
    vi,tr,uvn,o,vp=[],[],[],0,[]
    for a_,(c,ids) in enumerate(order): vm,ix,uu=at[a_]; vi.append(ids[vm]); tr.append(ix.astype(np.int64)+o); uvn.append(uu); o+=len(vm); vp+=[c]*len(vm)
    vi=np.concatenate(vi); tr=np.concatenate(tr); uvn=np.concatenate(uvn); info=dict(n=n,skin=skin,hair=hair,yh=yh)
    vp=np.array(vp); geo=dict(P=v[vi],N=vn[vi],W=vw[vi],UV=uvn,F=tr,part=vp,comp=vc[vi],jp=jp,chains=chains,hairv=ishair[vi]&(vp=='head')); ctr2=v[f].mean(1); oc=V[F].mean(1); near_=cKDTree(np.c_[ctr2,fcc*10.]).query(np.c_[oc,fc*10.])[1]; Sh=(fp[near_]=='head')[t]; smp=dict(SP=SP,SN=SN,SC=SC,Sh=Sh)
    print(n,{k:int((vp[tr[:,0]]==k).sum()) for k in set(vp)},'tris',len(tr),'verts',len(vi),'util',round(float(np.max(at.utilization)),2),'pages',at.atlas_count,'skin',skin.astype(int),'hair',hair.astype(int),'free hair',round(float((vw[:,HAIR0:HEM0].sum(1)>.3).mean()),3)); return geo,smp,info

if __name__=='__main__':
    import pickle
    for n in sys.argv[1:]:
        g,s,i=convert(n); pickle.dump((g,s,i),open(f'/tmp/cv_{n}.pkl','wb'),protocol=4)
