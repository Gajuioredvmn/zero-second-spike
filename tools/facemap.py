# Crisp faces: the original 2D portrait (upscaled x4) is lined up with the front view of each 3D head and
# saved as a small projection map, so close-ups show clean drawn eyes instead of atlas fragments.
import sys,pickle,os,json,numpy as np,cv2; sys.path.insert(0,'/home/claude/volley/tools')
from fixskin import load_fixed
import sr
A='/home/claude/volley/game/assets/'; SRC=dict(ace='ace2',wave='wave2',giant='giant2'); BOX=.264; RES=768; Q=RES/BOX # metres covered by the map (square), its size, px per metre
def lab(c): return cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
def front(name,tex,x0,x1,y0,y1): # orthographic front view of the bind pose: colour, depth, what is in front
    geo,_=load_fixed(name); P,F,UV,pt,hv=geo['P'],geo['F'][~geo['drop']],geo['UV'],geo['part'],geo['hairv']; w,h=int(round((x1-x0)*Q)),int(round((y1-y0)*Q)); Z=np.full((h,w),-9.,np.float32); ZF=Z.copy(); C=np.full((h,w,3),200,np.uint8); K=np.zeros((h,w),np.uint8); NZ=np.zeros((h,w),np.float32); T=P[F]; keep=np.flatnonzero((T[:,:,1].max(1)>y0)&(T[:,:,1].min(1)<y1)&(T[:,:,0].max(1)>x0)&(T[:,:,0].min(1)<x1)); H,W=tex.shape[:2]
    for i in keep:
        t=T[i]; f=F[i]; a=np.c_[(t[:,0]-x0)*Q,(y1-t[:,1])*Q]; mn=np.maximum(np.floor(a.min(0)).astype(int),0); mx=np.minimum(np.ceil(a.max(0)).astype(int),[w-1,h-1])
        if (mx<mn).any(): continue
        X,Y=np.meshgrid(np.arange(mn[0],mx[0]+1),np.arange(mn[1],mx[1]+1)); d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
        if abs(d)<1e-9: continue
        l0=((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Y-a[2,1]))/d; l1=((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Y-a[2,1]))/d; l2=1-l0-l1; k=(l0>=-.01)&(l1>=-.01)&(l2>=-.01); z=l0*t[0,2]+l1*t[1,2]+l2*t[2,2]; s=np.s_[mn[1]:mx[1]+1,mn[0]:mx[0]+1]; hair=hv[f[0]]; face=(pt[f[0]]=='head') and not hair
        n=geo['N'][f]; nz=l0*n[0,2]+l1*n[1,2]+l2*n[2,2]
        if face: q=k&(z>ZF[s]); ZF[s][q]=z[q]; NZ[s][q]=nz[q]
        q=k&(z>Z[s]); 
        if not q.any(): continue
        u=UV[f]; us=np.clip((l0*u[0,0]+l1*u[1,0]+l2*u[2,0])*W,0,W-1).astype(int); vs=np.clip((l0*u[0,1]+l1*u[1,1]+l2*u[2,1])*H,0,H-1).astype(int); Z[s][q]=z[q]; C[s][q]=tex[vs,us][q]; K[s][q]=1 if face else 2 if hair else 3
    return C,Z,ZF,K,NZ
_c={}
def portrait(name): # head part of the concept picture, x4
    if name in _c: return _c[name]
    p=f'/tmp/sr/{name}.png'; im=cv2.imread(f'/home/claude/volley/meshy/{SRC.get(name,name)}/image_0.png'); bg=np.median(np.r_[im[:6].reshape(-1,3),im[:,:6].reshape(-1,3)],0); m=(np.abs(im.astype(int)-bg).sum(2)>48).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); m=l==1+np.argmax(st[1:,4]); ys=np.flatnonzero(m.any(1)); y0,y1=ys[0],ys[-1]; H=y1-y0; hh=int(H*.215); foot=m[int(y0+H*.55):int(y0+H*.62)]; cx=int(np.median(np.where(foot)[1])); s=int(hh*.70); a=(max(0,y0-6),y0+hh,cx-s,cx+s)
    if not os.path.exists(p): cv2.imwrite(p,sr.up4(im[a[0]:a[1],a[2]:a[3]]))
    _c[name]=(cv2.imread(p),(y0-a[0])*4,(cx-a[2])*4,H*4,bg); return _c[name]
def align(name,tex,dbg=False):
    geo,_=load_fixed(name); info=pickle.load(open(f'/tmp/cv_{name}.pkl','rb'))[2]; P=geo['P']; H=P[:,1].max()-P[:,1].min(); ex,ey,_z=info['eye']; my=info['mouth'][1]; cy=(ey+my)/2+.034; x0,x1,y0,y1=-BOX/2,BOX/2,cy-BOX/2,cy+BOX/2; C,Z,ZF,K,NZ=front(name,tex,x0,x1,y0,y1); im,ty,tx,hp,bg=portrait(name); s=hp/H; top=P[:,1].max(); n=C.shape[0]
    M=np.array([[s/Q,0,tx+x0*s],[0,s/Q,ty+(top-y1)*s]],np.float32) # view pixel -> portrait pixel
    g1=cv2.cvtColor(C,cv2.COLOR_BGR2GRAY).astype(np.float32); g2=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32); msk=((K==1)|(K==2)).astype(np.uint8)*255; best=(-1,M)
    # coarse search first: heads can sit a little higher or lower than plain proportion says
    small=cv2.resize(g1,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); mk=cv2.resize(msk,small.shape[::-1])>127
    for ds in (.90,.95,1.,1.05,1.10):
        for dy in range(-60,61,10):
            for dx in range(-40,41,10):
                m=np.array([[M[0,0]*ds,0,tx+dx+x0*s*ds],[0,M[1,1]*ds,0]],np.float32); yc=ty+(top-(y0+y1)/2)*s+dy; m[1,2]=yc-m[1,1]*n/2; mm=m.copy(); mm[:,:2]*=4; w=cv2.warpAffine(g2,mm,small.shape[::-1],flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE); a=small[mk]-small[mk].mean(); b=w[mk]-w[mk].mean(); c=float((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-9))
                if c>best[0]: best=(c,m)
    M=best[1]; c0=best[0]; r0=M.copy()
    for stp,rg in ((4,8),(2,4)): # finer steps around the best fit
        base=M.copy()
        for ds in ((-.03,-.015,0,.015,.03) if stp==4 else (-.01,0,.01)):
            for dy in range(-rg,rg+1,stp):
                for dx in range(-rg,rg+1,stp):
                    m=base.copy(); c_=np.array([n/2,n/2]); q=base[:,:2]@c_+base[:,2]; m[:,:2]*=1+ds; m[:,2]=q-m[:,:2]@c_+np.array([dx,dy]); mm=m.copy(); mm[:,:2]*=4; w=cv2.warpAffine(g2,mm,small.shape[::-1],flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE); a=small[mk]-small[mk].mean(); b=w[mk]-w[mk].mean(); c=float((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-9))
                    if c>best[0]: best=(c,m)
        M=best[1]
    c1=best[0]; w=cv2.warpAffine(im,M,(n,n),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    # small local corrections (smooth flow, two passes), so eyes and mouth land exactly where the sculpted ones are
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); yy,xx=np.mgrid[0:n,0:n].astype(np.float32); X,Y=xx.copy(),yy.copy(); w2=w; wt=cv2.erode(((K==1)|(np.abs(Z-ZF)<.012)).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32); den=cv2.GaussianBlur(wt,(0,0),20)+1e-3; mxf=0
    for it in range(1):
        fl=d.calc(cv2.GaussianBlur(g1,(0,0),3).astype(np.uint8),cv2.GaussianBlur(cv2.cvtColor(w2,cv2.COLOR_BGR2GRAY),(0,0),3),None); fl=np.dstack([cv2.GaussianBlur(np.clip(fl[:,:,i],-9,9)*wt,(0,0),20)/den for i in (0,1)]); X,Y=cv2.remap(X,xx+fl[:,:,0],yy+fl[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),cv2.remap(Y,xx+fl[:,:,0],yy+fl[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); mxf=max(mxf,float(np.hypot(X-xx,Y-yy)[wt>0].max())); mapx=M[0,0]*X+M[0,1]*Y+M[0,2]; mapy=M[1,0]*X+M[1,1]*Y+M[1,2]; w2=cv2.remap(im,mapx.astype(np.float32),mapy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    fl=np.array([mxf])
    print(name,'coarse %.3f fine %.3f shift max %.1f px'%(c0,c1,np.abs(fl).max()),flush=True); return dict(C=C,Z=Z,ZF=ZF,K=K,NZ=NZ,w=w2,w0=w,box=(x0,y0,BOX),info=info)
def hx(h): return np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32)
EYES=dict(violet_iron='#8a5a34',wave_iron='#5c6f86',giant_iron='#7a4c2c',libero_iron='#3f7fc4',shadow_bolt='#23a08f',wall_bolt='#a87a2a',cannon_bolt='#b0502e',libero_bolt='#4fa35a',goggle_crown='#8a5fc0',violet_crown='#8fa9c8',spark_crown='#c2453f',libero_crown='#4668dc')
IRIS=dict(violet=[(271,388,30,31),(498,388,28,31)],wave=[(279,402,34,37),(495,407,33,40)],giant=[(267,393,34,38),(501,393,33,38)],libero=[(268,409,34,41),(498.5,407,35,41)],shadow=[(271,391,34.5,31),(507,392,34,29)],wall=[(273,395,27,29),(495.5,396,26,31)],cannon=[(271.5,384,31.5,34),(500,384,33,35)],goggle=[(265,388.5,35.5,40),(504,390,34,42)],spark=[(249,408,45,34),(510.5,412,41.5,35)])
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def compose(name,team,hairto,skinto,d=None):
    tex=cv2.imread(A+f'{name}_{team}.webp'); d=d or align(name,tex); w,K,Z,ZF,NZ=d['w'].astype(np.float32),d['K'],d['Z'],d['ZF'],d['NZ']; n=w.shape[0]; x0,y0,B=d['box']; info=d['info']; ex,ey,_z=info['eye']; my=info['mouth'][1]; yy,xx=np.mgrid[0:n,0:n]; X=x0+(xx+.5)/Q; Y=y0+B-(yy+.5)/Q
    L=lab(w); ck=(np.abs(X)<.05)&(Y<ey-.018)&(Y>my+.010)&(K==1); sc=np.median(w[ck],0); sl=lab(sc[None,None])[0,0]; skT=hx(skinto) if skinto else np.array(info['skin'],np.float32)[::-1]
    hz=cv2.erode((K==2).astype(np.uint8),np.ones((9,9),np.uint8))>0; hz&=(np.abs(X)>.03)|(Y>ey+.045); q=w[hz]; lum=q@np.array([.15,.55,.3]); hb=np.median(q[(lum>np.percentile(lum,30))&(lum<np.percentile(lum,85))],0); hl=lab(hb[None,None])[0,0]; tg=d['C'][hz].astype(np.float32); hT=hx(hairto) if hairto else np.median(tg,0)
    wt=np.array([.45,1,1]); dh=np.linalg.norm((L-hl)*wt,axis=2); dk=np.linalg.norm((L-sl)*wt,axis=2); eye=((np.abs(X)-ex)/.0335)**2+((Y-ey+.001)/.0245)**2<1; mouth=(X/.036)**2+((Y-my)/.021)**2<1; glasses=(name=='goggle')&(np.abs(X)<.092)&(np.abs(Y-ey)<.030)
    keep=eye|mouth|glasses
    out=w.copy()
    # skin: one clean tone, the soft blush stays
    isk=np.clip((52-np.linalg.norm(L-sl,axis=2))/22,0,1)*(~(eye&(L[:,:,0]<sl[0]*.72))); isk=np.where(mouth,isk*np.clip((24-np.linalg.norm(L-sl,axis=2))/12,0,1),isk); m=(isk>.5).astype(np.float32); cz=np.zeros_like(m) if name in('libero','referee') else cv2.GaussianBlur(((np.abs(X)>.010)&(np.abs(X)<.078)&(Y<ey-(.0192 if name=='ace' else .0222))&(Y>my+.012)&(K==1)&(np.linalg.norm(L-sl,axis=2)<400)).astype(np.float32),(0,0),2.2); isk=np.maximum(isk,np.clip(cz*1.6,0,1)); m=m*(1-(cz>.3)*(np.linalg.norm(L-sl,axis=2)>17)); den=cv2.GaussianBlur(m,(0,0),9)+1e-3; low=cv2.GaussianBlur(w*m[:,:,None],(0,0),9)/den[:,:,None]; r=skT/np.maximum(sc,1); flat=(skT+(w-low)*.9*r*(1-np.clip(cz*1.6,0,1))[:,:,None]+(low-sc)*r*np.array([.80,.80,.45])); out=out*(1-isk[:,:,None])+flat*isk[:,:,None]
    if skinto: lp=mouth&(isk<.5)&(L[:,:,1]>sl[1]+3); out[lp]=np.clip(out[lp]*(.45+.55*r),0,255)
    # hair and brows: same family as the rest of the head, with the drawn lights and lines
    ih=np.clip((dk*.85-dh)/12+.5,0,1)*(~keep); ih=np.where(L[:,:,0]<hl[0]*.55,np.maximum(ih,(~keep)*(dk>30)),ih); Yl=(w@np.array([.15,.55,.3]))/max(1.,float(hb@np.array([.15,.55,.3]))); g=np.clip(Yl,.12,2.4)**(.85 if hb.mean()>70 else .6); hc=hT*g[:,:,None]; hi=np.clip((Yl-1.25)/.9,0,1)[:,:,None]; hc=hc*(1-hi*.55)+(np.minimum(hT*1.35+48,250))*hi*.55; ih=ih*(1-np.clip(cz*1.6,0,1)); ih=ih*(1-np.clip((.052-np.abs(X))/.006,0,1)*np.clip((ey-.0145-Y)/.004,0,1)*np.clip((Y-my+.034)/.006,0,1)); ih=cv2.GaussianBlur(ih.astype(np.float32),(0,0),.8)[:,:,None]; out=out*(1-ih)+np.clip(hc,0,255)*ih
    # eye colour
    key=f'{name}_{team}'
    if key in EYES: # the drawn iris keeps its own light, pupil and lines; only its colour family changes
        c=hx(EYES[key])
        for cx,cy,rx,ry in IRIS[name]:
            r=np.hypot((xx-cx)/rx,(yy-cy)/ry); m=np.clip((1.0-r)*min(rx,ry)/1.6+.5,0,1); V=w.max(2)/255.; S=1-w.min(2)/np.maximum(w.max(2),1.); ins=(r<.92)&(yy>cy)&(V>.12)&~((S<.14)&(V>.72)); ref=np.percentile(V[ins],70); keepw=np.clip((.26-S)/.14,0,1)*np.clip((V-.70)/.14,0,1); g=np.clip(V/max(ref,.05),0,1.45)
            col=c*np.minimum(g,1.)[:,:,None]+(255-c)*np.clip(g-1,0,.45)[:,:,None]*.9; m=m*(1-np.clip((30-np.linalg.norm(L-sl,axis=2))/8,0,1)) # never on the skin around the eye
            if name=='spark': r2=np.hypot((xx-cx)/(rx*1.35),(yy-cy)/(ry*1.45)); hm=np.clip((L[:,:,2]-128-18)/16,0,1)*np.clip((134-L[:,:,1])/8,0,1)*(r2<1); hm=cv2.GaussianBlur(cv2.dilate(hm.astype(np.float32),np.ones((3,3),np.uint8)),(0,0),.7); m=hm
            m=(m*(1-keepw))[:,:,None]; out=out*(1-m)+col*m
    if name=='spark': # a clean sticking plaster on the cheek; teeth without cracks
        def seg(cx,cy,ang,hl,hw): # signed distance (metres) to a rounded box
            c_,s_=np.cos(ang),np.sin(ang); u=(X-cx)*c_+(Y-cy)*s_; v=-(X-cx)*s_+(Y-cy)*c_; r_=hw*.55; dx=np.abs(u)-hl+r_; dy=np.abs(v)-hw+r_; return np.hypot(np.maximum(dx,0),np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0)-r_
        sm_=cv2.GaussianBlur(cv2.medianBlur(np.clip(out,0,255).astype(np.uint8),41).astype(np.float32),(0,0),5); wz=np.clip((.0245-np.hypot(X+.0480,(Y-(ey-.0370))/.92))*Q*.16+.5,0,1)[:,:,None]*(np.abs(X)<.0672)[:,:,None]*((Y<ey-.0225)&(X<-.0262))[:,:,None]; out=out*(1-wz)+sm_*wz
        tz=(np.abs(X)<.032)&(np.abs(Y-my)<.020); wt_=(tz&(out.min(2)>205)).astype(np.uint8); nl_,cl_,st_,_c=cv2.connectedComponentsWithStats(wt_); big=1+np.argmax(st_[1:,4]); ct,_h=cv2.findContours((cl_==big).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); inner=np.zeros(tz.shape,np.uint8); cv2.drawContours(inner,ct,-1,1,-1); inner=cv2.morphologyEx(inner,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); core=cv2.erode(inner,np.ones((3,3),np.uint8)); wtone=np.median(out[(cl_==big)],0); cm=cv2.GaussianBlur(core.astype(np.float32),(0,0),.8)[:,:,None]; out=out*(1-cm)+wtone*cm
        xs=X[0]; ln=[]; 
        for c_ in range(tz.shape[1]):
            rr=np.flatnonzero(core[:,c_]); 
            if len(rr)>4: ln.append((c_,rr.min()+.56*(rr.max()-rr.min())))
        ln=np.array(ln); k_=np.polyfit(ln[:,0],ln[:,1],2); lx=np.arange(ln[0,0]+7,ln[-1,0]-7); ly=np.polyval(k_,lx); lay=np.zeros(tz.shape,np.uint8); cv2.polylines(lay,[np.stack([lx*16,ly*16],1).round().astype(np.int32)],False,255,1,cv2.LINE_AA,4); la=(lay/255.*.55)[:,:,None]; out=out*(1-la)+np.array([150,140,150],np.float32)*la # one fine line between the rows of teeth
        d1=seg(-.0425,ey-.0372,np.radians(38),.0108,.0044); d2=seg(-.0425,ey-.0372,np.radians(38),.0036,.0044); cov=lambda d,w=0.: np.clip((w-d)*Q+.5,0,1)[:,:,None]
        ink=np.array([70,62,84],np.float32); out=out*(1-cov(d1,.0007))+ink*cov(d1,.0007); out=out*(1-cov(d1,-.0002))+np.array([176,214,246],np.float32)*cov(d1,-.0002); pad=cov(np.maximum(d2,d1),-.0002); out=out*(1-pad)+np.array([150,190,228],np.float32)*pad
    if name=='elegant': # her beauty mark, clear of the eye
        wi_=np.clip((.0048-np.hypot(X-.0535,(Y-(ey-.0195))))*Q*.5+.5,0,1)[:,:,None]; sm_=cv2.GaussianBlur(cv2.medianBlur(np.clip(out,0,255).astype(np.uint8),31).astype(np.float32),(0,0),3); out=out*(1-wi_)+sm_*wi_
        mk_=np.clip((.00185-np.hypot(X-.0555,(Y-(ey-.0385))))*Q+.5,0,1)[:,:,None]; out=out*(1-mk_)+np.array([38,30,34],np.float32)*mk_
    # where hair hangs in front of the brow or temple the skin behind it is unknown: that part is simply hair, seen only from the side
    zz=np.where(Z>-5,Z,_z-.2); z1=_z+.075; z0=z1-.255; a=np.clip((zz-z0)/(z1-z0),0,1); bg=Z<-5; idx=cv2.dilate((~bg).astype(np.uint8),np.ones((3,3),np.uint8))
    ed=np.minimum(np.minimum(xx,n-1-xx),np.minimum(yy,n-1-yy)); 
    if bg.any(): # bleed colours outward so filtering at the outline never picks up the grey page
        lbl=cv2.distanceTransformWithLabels(bg.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1]; src=np.zeros(lbl.max()+1,int); fg=np.flatnonzero(~bg.ravel()); src[lbl.ravel()[fg]]=fg; out=out.reshape(-1,3)[src[lbl.ravel()]].reshape(n,n,3); a=a.ravel()[src[lbl.ravel()]].reshape(n,n)
    # chin: below it the plain neck shows
    col=np.abs(X)<.006; zc=np.array([ZF[i][col[i]].max() for i in range(n)]); zm=zc[np.argmin(np.abs(Y[:,0]-my))]; r_=np.flatnonzero((zc<zm-.026)&(Y[:,0]<my)); chin=float(Y[r_[0],0]) if len(r_) else my-.036
    st=RES//4; dz=cv2.resize((a*255).astype(np.float32),(st,st),interpolation=cv2.INTER_AREA); el=np.clip(out,0,255).astype(np.float32); zv=(K==1).astype(np.float32); zd=cv2.GaussianBlur(zv,(0,0),14)+1e-3; zs=cv2.GaussianBlur(np.where(K==1,Z,0).astype(np.float32),(0,0),14)/zd; hk=cv2.dilate(((K==2)&(Z-zs>.0065)).astype(np.uint8),np.ones((3,3),np.uint8))>0; hk|=(K==2)&(np.abs(X)>ex+.023)&(dh<dk*.9); hk&=(name in('setter','ace','shadow','wave','violet','wall'))|(np.abs(X)>ex+.031); nc_,lb_,st_,_c_=cv2.connectedComponentsWithStats(hk.astype(np.uint8)); hk&=(st_[:,4]>900)[lb_]; M_=(((np.abs(X)-ex-.001)/.042)**2+((Y-ey-.001)/.0275)**2<1)&(Y<ey+.0225)&~hk; bw=M_&(Y>ey+.012)&(L[:,:,0]<sl[0]*.80)&(((np.abs(X)-ex)/.034)**2+((Y-ey)/.0215)**2>1); M_&=~bw # the same face with the eyes taken out, for closed lids
    if name=='queen': rd=cv2.dilate(((L[:,:,1]>sl[1]+10)&(L[:,:,0]<sl[0]*.72)&(Y>ey+.006)).astype(np.uint8),np.ones((5,5),np.uint8))>0; M_&=~rd # her red brows reach down to the lids
    ok=(~cv2.dilate(M_.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&(isk>.6)&(K==1)).astype(np.float32); d2=cv2.GaussianBlur(ok,(0,0),24)+1e-4; fill=cv2.GaussianBlur(el*ok[:,:,None],(0,0),24)/d2[:,:,None]; fill=np.where((d2>.02)[:,:,None],fill,skT); d3=cv2.GaussianBlur(ok,(0,0),9)+1e-4; f3=cv2.GaussianBlur(el*ok[:,:,None],(0,0),9)/d3[:,:,None]; q3=np.clip((d3-.05)/.35,0,1)[:,:,None]; fill=cv2.GaussianBlur((fill*(1-q3)+f3*q3).astype(np.float32),(0,0),4); mk_=cv2.GaussianBlur(M_.astype(np.float32),(0,0),2.0)[:,:,None]; el=el*(1-mk_)+fill*mk_; eb=(round(ey-.0285,5),.055); iy0,iy1=int(round((y0+B-(eb[0]+eb[1]))*Q)),int(round((y0+B-eb[0])*Q)); ix0,ix1=int(round((-.1-x0)*Q)),int(round((.1-x0)*Q)); band=cv2.resize(el[iy0:iy1,ix0:ix1],(568,160),interpolation=cv2.INTER_AREA)
    sheet=np.zeros((RES+st,RES,3),np.float32); sheet[:RES]=np.clip(out,0,255); sheet[RES:]=out[-1:].mean(1,keepdims=True); sheet[RES:,:st]=dz[:,:,None]; sheet[RES:,st:st+8]=dz[:,-1:,None]; sheet[RES:,200:]=skT; sheet[RES+8:RES+168,200:768]=band; rgba=sheet.round().astype(np.uint8); return rgba,dict(b=[round(x0,5),round(y0,5),B,round(chin,4)],z=[round(z0,5),round(z1-z0,5)],skin=[int(v) for v in skT[::-1]],e=eb)
if __name__=='__main__':
    from PIL import Image; import re; src=open('/home/claude/volley/tools/build_all.py').read(); ns={}; exec(src[src.index('SHEETS=['):src.index("PAINT=")],ns); only=sys.argv[1:]; mp=A+'faces.json'; J=json.load(open(mp)) if os.path.exists(mp) else {}; ca={}
    for m,t,no,nm,h,sk,lib in ns['SHEETS']:
        if only and m not in only: continue
        if m not in ca: ca.clear(); ca[m]=align(m,cv2.imread(A+f'{m}_{t}.webp'))
        d=dict(ca[m]); 
        if t!='gale': d['C']=front(m,cv2.imread(A+f'{m}_{t}.webp'),-BOX/2,BOX/2,d['box'][1],d['box'][1]+BOX)[0]
        im,i=compose(m,t,h or None,sk or None,d); f=A+f'f_{m}_{t}.webp'; Image.fromarray(im[:,:,::-1]).save(f,quality=88,method=5); J[f'{m}_{t}']=i; print(m,t,os.path.getsize(f)//1024,'KB chin',i['b'][3],i['skin'],flush=True)
    json.dump(J,open(mp,'w'),separators=(',',':'))
