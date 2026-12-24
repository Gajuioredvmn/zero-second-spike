# Bake a clean 1024 atlas for one player: procedural uniform painted from 3D position, face and hair from the Meshy texture
import sys,json,pickle,base64,struct,os,numpy as np; sys.path.insert(0,'/home/claude/volley/tools')
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image, ImageDraw, ImageFont
from convert import *
CJK='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
if not os.path.exists('/tmp/anton.ttf'):
    from fontTools.ttLib import TTFont; f=TTFont('/home/claude/volley/node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'); f.flavor=None; f.save('/tmp/anton.ttf')
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
KIT={ # main, accent, dark line, shorts, short accent, sock, pad, shoe, sole
 'gale':dict(m='#fbfaf6',a='#ff3b1f',l='#2a2430',s='#1d2c63',sa='#ff3b1f',k='#fbfaf6',p='#23262f',h='#fbfaf6',o='#ff3b1f',num='#ff3b1f',nl='#1d2c63'),
 'iron':dict(m='#2b2d34',a='#ffc21a',l='#0e0f12',s='#1c1d22',sa='#ffc21a',k='#2b2d34',p='#17181c',h='#33353c',o='#ffc21a',num='#ffc21a',nl='#0e0f12'),
 'bolt':dict(m='#6a35e8',a='#d9ff3a',l='#1b0e44',s='#231453',sa='#d9ff3a',k='#fbfaf6',p='#231453',h='#fbfaf6',o='#d9ff3a',num='#ffffff',nl='#1b0e44'),
 'crown':dict(m='#a3132c',a='#ffd36b',l='#2b0610',s='#1d0c12',sa='#ffd36b',k='#1d0c12',p='#fbfaf6',h='#fbfaf6',o='#ffd36b',num='#ffd36b',nl='#2b0610'),
}
SMOOTHHEM=()
def inv_kit(k): # libero strip: main and accent swapped
    k=dict(k); k['m'],k['a']=k['a'],k['m']; k['num']=k['a']; return k
def raster(geo,R):
    UV=geo['UV']; F=geo['F']; tri=np.full((R,R),-1,np.int32); bc=np.zeros((R,R,3),np.float32); T=UV[F]*R
    for i in range(len(F)):
        a,b,c=T[i]; x0,x1=int(max(0,min(a[0],b[0],c[0])-1)),int(min(R-1,max(a[0],b[0],c[0])+1)); y0,y1=int(max(0,min(a[1],b[1],c[1])-1)),int(min(R-1,max(a[1],b[1],c[1])+1)); d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); w0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; w1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; w2=1-w0-w1; m=(w0>=-.02)&(w1>=-.02)&(w2>=-.02)
        yy,xx=Y[m].astype(int),X[m].astype(int); tri[yy,xx]=i; bc[yy,xx]=np.stack([w0[m],w1[m],w2[m]],-1)
    return tri,bc
def number_mask(txt,name,back):
    S=1024; im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im); f=ImageFont.truetype('/tmp/anton.ttf',560 if back else 430); b=d.textbbox((0,0),txt,font=f); d.text((S/2-(b[0]+b[2])/2,(S*.62 if back else S*.5)-(b[1]+b[3])/2),txt,font=f,fill=255)
    if back: g=ImageFont.truetype(CJK,190); b=d.textbbox((0,0),name,font=g); d.text((S/2-(b[0]+b[2])/2,S*.17-(b[1]+b[3])/2),name,font=g,fill=255)
    return np.asarray(im,np.float32)/255
def samp(M,u,v): S=M.shape[0]; return M[np.clip((v*S).astype(int),0,S-1),np.clip((u*S).astype(int),0,S-1)]*((u>=0)&(u<1)&(v>=0)&(v<1))

def paint(name,team,no,label,out,hairto=None,skinto=None,libero=False,res=1536,R=2048):
    from fixskin import load_fixed
    smp,info=INFO(name); geo,_=load_fixed(name); cache=f'/tmp/ras_{name}.npz'
    if os.path.exists(cache): z=np.load(cache); tri,bc=z['tri'],z['bc']
    else: tri,bc=raster(geo,R); np.savez(cache,tri=tri,bc=bc)
    m=tri>=0; ti=tri[m]; w=bc[m][:,:,None]; F=geo['F']; P=(geo['P'][F[ti]]*w).sum(1); N=(geo['N'][F[ti]]*w).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; pt=geo['part'][F[ti,0]]; K=KIT[team]; K=inv_kit(K) if libero else K; C={k:hexc(c) for k,c in K.items()}
    col=np.zeros((len(ti),3),np.float32); skin=info['skin'].astype(np.float32); sk2=hexc(skinto) if skinto else skin; ln=C['l']
    head=pt=='head'
    sh=smp['Sh']
    tk=f'/tmp/near_{name}.npz'
    if os.path.exists(tk): z=np.load(tk); hi,bi=z['hi'],z['bi']
    else:
        A=np.flatnonzero(sh); T=cKDTree(np.c_[smp['SP'][A],smp['SN'][A]*.012]); hi=A[T.query(np.c_[P[head],N[head]*.012],k=4,workers=-1)[1]]; bodyq=(pt=='leg'); Bk=np.flatnonzero(~sh); T=cKDTree(smp['SP'][Bk]); bi=Bk[T.query(P[bodyq],k=20,workers=-1)[1]]; np.savez(tk,hi=hi,bi=bi)
    # head: original detail, blotchy skin pulled to one clean tone
    hc=smp['SC'][hi].mean(1).astype(np.float32); L=lab(hc); sl=lab(skin); hl=lab(info['hair']); ds=np.linalg.norm((L-sl)*np.array([.8,1.2,1.2]),axis=1); k_=np.clip((17-ds)/9,0,1)[:,None]; hc2=hc*(1-k_)+skin*k_
    if name=='libero': kn=(np.abs(P[head][:,0])<.075)&(P[head][:,2]<geo['jp'][5][2]-.05)&(P[head][:,1]>1.515)&(P[head][:,1]<1.625)&(ds<30); hc2=np.where(kn[:,None],np.array([246,247,249],np.float32),hc2)
    if skinto: isk=np.clip((46-np.linalg.norm(L-sl,axis=1))/22,0,1)[:,None]; hc2=hc2*(1-isk)+(hc2*(sk2/skin))*isk
    if hairto: # recolour hair by brightness ramp
        hv=hexc(hairto); dh=np.linalg.norm((L-hl)*np.array([.45,1,1]),axis=1); dsk=np.linalg.norm((L-sl)*np.array([.45,1,1]),axis=1); eyes=(np.abs(P[head][:,0])<(.060 if name=='wave' else .075))&(N[head][:,2]>.35)&(np.abs(P[head][:,1]-info['eye'][1])<.030)&(P[head][:,2]>info['eye'][2]-.035); ih=np.clip((dsk*.8-dh)/12+.5,0,1)*(~eyes); lum=(L[:,0]-hl[0]); hh=lab(hv); sc=np.clip(1+lum/70,.55,1.9)[:,None]; hc2=hc2*(1-ih[:,None])+np.clip(hv*sc+np.clip(lum,0,60)[:,None]*1.1,0,255)*ih[:,None]
    # hair: one clean colour family instead of blotches
    hvp=(geo['hairv'][F[ti[head]]]*w[head][:,:,0]).sum(1)>.5; ph=P[head]; face_=(ph[:,2]>info['eye'][2]-.045)&(np.abs(ph[:,0])<.085)&(ph[:,1]<info['eye'][1]+.034)&(ph[:,1]>info['mouth'][1]-.06); Lq=lab(hc2); refh=lab(hexc(hairto)) if hairto else hl; nearh=np.linalg.norm((Lq-refh)*np.array([.4,1,1]),axis=1)<np.linalg.norm((Lq-lab(sk2))*np.array([.4,1,1]),axis=1); sel=hvp&~face_&(nearh|(Lq[:,0]<refh[0]))
    if sel.sum()>1000:
        hs=hc2[sel]; y_=hs@np.array([.3,.55,.15],np.float32)+1; ym=np.median(y_); base=np.median(hs,axis=0); rt=np.clip(y_/ym,.30,2.2)**.50; hc2[sel]=np.clip(.72*base*rt[:,None]+.28*hs*(rt*ym/y_)[:,None],0,255)
    fl_=hvp&~face_&~sel; ed_=hvp&~face_; hbase=np.median(hc2[sel],axis=0) if sel.sum()>1000 else refh*0+60; Lf=lab(hc2); hc2[fl_&(np.linalg.norm((Lf-refh)*np.array([.4,1,1]),axis=1)>14)&(np.linalg.norm((Lf-lab(sk2))*np.array([.35,1,1]),axis=1)<20)]=hbase*.93 # no skin-coloured flecks on hair
    if name!='setter': # locks beside the face: plain hair, no bits of eye, skin or lash on them
        sd=hvp&face_&(np.abs(ph[:,0])>.038); rl=np.clip(1+(Lf[:,0]-refh[0])/160,.84,1.12)[:,None]; far=(np.linalg.norm((Lf-refh)*np.array([.5,1,1]),axis=1)>26)[:,None]; hc2[sd]=(hbase*np.where(far,.97,rl))[sd]
    if name!='setter': # anything on the hair that is really the colour of skin
        Ls=lab(hc2); dsk_=np.linalg.norm((Ls-lab(sk2))*np.array([.4,1,1]),axis=1); dhr_=np.linalg.norm((Ls-refh)*np.array([.4,1,1]),axis=1); earz=(np.abs(ph[:,0])>.070)&(ph[:,2]<info['eye'][2]-.060)&(np.abs(ph[:,1]-info['eye'][1]+.012)<.036); fl2=hvp&~earz&(dsk_<34)&(dsk_<dhr_)&(np.linalg.norm(Ls-refh,axis=1)>16)&(ph[:,1]<info['eye'][1]+.05); hc2[fl2]=hbase*.95
    if name in ('ace','quick','lefty','elegant','wave','violet','shadow','giant','cannon','wall'): # pale specks
        Lg=lab(hc2); pale=hvp&~face_&(Lg[:,0]>refh[0]+62)&(np.hypot(Lg[:,1]-128,Lg[:,2]-128)<26)&(np.hypot(Lg[:,1]-refh[1],Lg[:,2]-refh[2])>6); hc2[pale]=hbase*1.04
    nk=~hvp&(ph[:,1]<info['mouth'][1]-.045)&~((ph[:,2]<geo['jp'][5][2]-.02)&(ph[:,1]>info['mouth'][1]-.02)); hc2[nk]=sk2 # clean neck
    col[head]=hc2; col[pt=='arm']=sk2
    # legs: classify by neighbourhood vote, then flat colours
    lg=pt=='leg'; bc_=smp['SC'][bi].astype(np.float32); ref=np.stack([lab(skin),lab([248,249,250]),lab([24,27,30]),lab([196,48,34]),lab([30,42,80])]); d=np.stack([np.linalg.norm(lab(bc_)-r,axis=2) for r in ref],2).argmin(2); vote=np.stack([(d==i).mean(1) for i in range(5)],1); cls=vote.argmax(1); y=P[lg][:,1]; top_=(cls==4)&(y>.70); cls=np.where((cls==4)|((cls==2)&(y<.36)),np.where(y<.36,1,2),cls); cls=np.where((cls==3)&(y>.10),np.where(y>.32,0,1),cls); cls=np.where((cls==1)&(y>.42),0,cls); cls=np.where((cls==2)&(y>.66),0,cls); py=y[(d==2).mean(1)>.8]; py=py[(py>.36)&(py<.66)]; a0,a1=np.percentile(py,[3,97]); cls=np.where((y>a0+.008)&(y<a1-.008),2,cls); cls=np.where((cls==2)&((y<a0-.010)|(y>a1+.010)),0,cls)
    # knee pads and socks end in one clean line, each leg at its own height
    pe=np.zeros(len(y),bool)
    for sg in (1,-1):
        q=P[lg][:,0]*sg>0; b0,b1=[np.percentile(y[q&(cls==2)],v) for v in (2.5,97.5)] if (q&(cls==2)).sum()>50 else (a0,a1); inp=(y>b0)&(y<b1); cls=np.where(q&inp,2,np.where(q&(cls==2),0,cls)); pe|=q&((np.abs(y-b0)<.0022)|(np.abs(y-b1)<.0022))
        so=q&(cls==1)&(y>.13); 
        if so.sum()>50: t1=np.percentile(y[so],96); cls=np.where(q&(y>.10)&(y<t1)&(y<b0),1,np.where(q&(cls==1)&(y>=t1),0,cls)); pe|=q&(np.abs(y-t1)<.0015)
    shoe=y<.118+.03*np.clip((P[lg][:,2]-geo['jp'][22][2])/.1,-1,.2); lc=np.where((cls==0)[:,None],sk2,np.where((cls==2)[:,None],C['p'],np.where((cls==3)[:,None],C['o'],np.where(shoe[:,None],C['h'],C['k'])))); lc=np.where(top_[:,None],C['s'],lc); sole=y<.021; lc=np.where(sole[:,None],C['o'],lc); lc=np.where(((y>.021)&(y<.026))[:,None],ln,lc)
    toe=shoe&(y>.03)&(np.abs(P[lg][:,0])>.02); side=np.abs(N[lg][:,0])>.62; zz=P[lg][:,2]-geo['jp'][22][2]; st=(np.abs((zz*.9+y*1.5)-.115)<.011)&side&(y>.03)&(y<.10); lc=np.where((st&(cls==1))[:,None],C['o'],lc); lc=np.where(pe[:,None],lc*.35+ln*.65,lc); col[lg]=lc
    # shorts
    s=pt=='shorts'; p=P[s]; hw=np.abs(p[:,0]).max(); ymin=p[:,1].min(); sc_=np.repeat(C['s'][None],len(p),0); zc=np.median(p[:,2]); ang=np.abs(np.arctan2(p[:,2]-zc,np.abs(p[:,0])-.03)); sp=(np.abs(p[:,0])>hw*.62)&(ang<.36); sc_[sp]=C['sa']; sc_[(p[:,1]<ymin+.010)]=C['sa']; edge=(np.abs(p[:,0])>hw*.62)&(np.abs(ang-.36)<.05); sc_[edge]=ln; col[s]=sc_
    # jersey
    j=pt=='jersey'; p=P[j]; nn=N[j]; a=np.abs(p[:,0]); yh=info['yh']; yt=p[:,1].max(); xs=a.max(); zc=np.median(p[(p[:,1]<yh+.2),2]); jc=np.repeat(C['m'][None],len(p),0); yarm=yt-.135; u=np.clip((yarm-p[:,1])/(yarm-yh),0,1); tor=(a<.19)
    ang=np.abs(np.arctan2(p[:,2]-zc,a+1e-6)); phi=np.radians(16+30*u**1.3); pan=(p[:,1]<yarm+.03)&(ang<phi)&tor&(a>.05); 
    def put(mask,c): jc[mask]=c
    X,Y,Z=p[:,0],p[:,1],p[:,2]; fr=nn[:,2]>0; t=(Y-yh)/(yt-yh)
    if team=='gale':
        put(pan,C['a']); put((p[:,1]<yarm+.03)&(np.abs(ang-phi)<.045)&tor&(a>.05),ln); wv=.13+.16*np.sin((X*(1 if 1 else -1)+.02)*7.5); s1=t-wv; put((np.abs(s1-.02)<.020)&tor&~pan,C['a']); put((np.abs(s1+.045)<.009)&tor&~pan,C['s']); put((np.abs(s1+.078)<.005)&tor&~pan,C['s'])
    elif team=='iron':
        put((np.abs(t-.735)<.045)&(a<.19)&(Y<yarm+.05),C['a']); put((np.abs(np.abs(t-.735)-.052)<.007)&(a<.19)&(Y<yarm+.05),ln); row=np.floor(t*26); br=((X*9+row*.5)%1<.05)|((t*26)%1<.10); put(br&(t<.30)&tor,C['a']*.55+C['m']*.45); put(pan&(t<.62),C['a'])
    elif team=='bolt':
        zg=np.abs(((X*7.2+.25)%1)-.5)*.34; s1=t-.38-zg; put((np.abs(s1)<.052)&tor,C['a']); put((np.abs(np.abs(s1)-.06)<.008)&tor,ln); put((np.abs(s1+.13)<.013)&tor,np.array([255,255,255],np.float32))
    else:
        ch=t-.52+np.abs(X)*1.5; put((np.abs(ch)<.030)&tor,C['a']); put((np.abs(ch+.075)<.014)&tor,C['a']); put(pan,C['s']); put((p[:,1]<yarm+.03)&(np.abs(ang-phi)<.05)&tor&(a>.05),C['a'])
    slv=a>.10; top=slv&(nn[:,1]>.45)&(np.abs(Z-geo['jp'][7][2])<.016); put(top,C['a']); put(slv&(nn[:,1]>.45)&(np.abs(np.abs(Z-geo['jp'][7][2])-.0185)<.0028),ln)
    # collar: ring hugging the neck opening
    neck=np.array([0,geo['jp'][4][2]+.004]); rr=np.hypot(X,Z-neck[1]); th=((np.arctan2(Z-neck[1],X)+np.pi)/(2*np.pi)*48).astype(int)%48; nearc=(Y>yt-.075)&(rr<.105); rm=np.full(48,9.); np.minimum.at(rm,th[nearc],rr[nearc]); rm=np.where(rm>1,np.median(rm[rm<1]) if (rm<1).any() else .06,rm); rm=np.convolve(np.r_[rm[-3:],rm,rm[:3]],np.ones(7)/7,'valid'); put(nearc&(rr<rm[th]+.017),C['a']); put(nearc&(np.abs(rr-rm[th]-.019)<.0022),ln)
    put(a>xs-.020,C['a']); put(np.abs(a-xs+.0225)<.0026,ln); put(tor&(np.abs(Y-yh-.013)<.0016),ln*.6+C['m']*.4)
    # number and name
    for back in (0,1):
        M=number_mask(str(no),label,back); h=.27 if back else .27; yc=yh+(yt-yh)*(.60 if back else .655); xc=0; uu=((X-xc)*(-1 if back else 1))/h+.5; vv=(yc-Y)/h+.5; face=(nn[:,2]<-.12) if back else (nn[:,2]>.12); ok=face&(a<.14); g=np.zeros(len(p),bool); mk=samp(M,uu,vv)>.5
        for dx in (-1,0,1):
            for dy in (-1,0,1): g|=samp(M,uu+dx*.016,vv+dy*.016)>.5
        put(ok&g,C['nl']); put(ok&mk,C['num'])
    crease=0; col[j]=jc
    img=np.zeros((R,R,3),np.float32); img[m]=col; idx=distance_transform_edt(~m,return_distances=False,return_indices=True); img=img[idx[0],idx[1]]; im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((res,res),Image.LANCZOS); im.save(out,quality=86,method=5) if out.endswith('.webp') else im.save(out); return im
_I={}
def INFO(name):
    if name not in _I: _,s,i=pickle.load(open(f'/tmp/cv_{name}.pkl','rb')); _I.clear(); _I[name]=(s,i)
    return _I[name]
def export(name):
    from fixskin import load_fixed
    info=INFO(name)[1]; geo,rep=load_fixed(name); print('  ',name,rep); geo=dict(geo); geo['F']=geo['F'][~geo['drop']]; P=geo['P']; W=geo['W']; o=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1); lo,hi=P.min(0),P.max(0); s=(hi-lo).max()/65535; Pq=np.round((P-lo)/s).astype(np.uint16); Nq=np.clip(np.round(geo['N']*127),-127,127).astype(np.int8); UVq=np.clip(np.round(geo['UV']*65535),0,65535).astype(np.uint16); hv=(geo['hairv']*1).astype(np.uint8); part=dict(head=0,jersey=1,shorts=2,arm=3,leg=4); pq=np.array([part[x] for x in geo['part']],np.uint8)
    # reorder for the vertex cache is left to the browser build step
    parts=[np.c_[Pq,np.zeros(len(P),np.uint16)].astype('<u2').tobytes(),np.c_[Nq,(hv+pq*2).astype(np.int8)].tobytes(),UVq.astype('<u2').tobytes(),o.astype(np.uint8).tobytes(),wq.astype(np.uint8).tobytes(),geo['F'].astype('<u2').tobytes()]
    hd=dict(n=name,nv=len(P),nt=len(geo['F']),lo=[round(float(x),5) for x in lo],s=float(s),j=[[round(float(c),4) for c in q] for q in geo['jp']],ch=geo['chains'],skin=[int(x) for x in info['skin']],hair=[int(x) for x in info['hair']],eye=info.get('eye'),mouth=info.get('mouth')); h=json.dumps(hd,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); d=struct.pack('<I',len(h))+h+b''.join(parts); open(f'{OUT}/{name}.bin','wb').write(d); return len(d)
if __name__=='__main__':
    n=sys.argv[1]; g,s_,i=pickle.load(open(f'/tmp/cv_{n}.pkl','rb')); i.setdefault('eye',[.035,1.56,.12]); i.setdefault('mouth',[0,1.5,.13]); pickle.dump((g,s_,i),open(f'/tmp/cv_{n}.pkl','wb'),protocol=4); print(export(n)//1024,'KB'); paint(n,sys.argv[2],sys.argv[3],sys.argv[4],sys.argv[5])
