# The soft-edged shadow a fringe throws on the forehead, stored as a distance field per haircut
from baked_head import np, OUT; import baked_head as HD, cv2, os
W_,H_=128,184; X0,X1,Y0,Y1=-.105,.105,1.455,1.755; SPR=.012
LG=np.array([.20,.86,.47]); LG/=np.linalg.norm(LG); U=np.cross([0,0,1.],LG); U/=np.linalg.norm(U); V_=np.cross(LG,U); G=.0012
def raster(P,I,uv,w,shape,fill=-9.,take=np.maximum):
    Z=np.full(shape,fill,np.float32)
    for t in I:
        a=uv[t]; x0,y0=np.floor(a.min(0)).astype(int); x1,y1=np.ceil(a.max(0)).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,shape[1]-1),min(y1,shape[0]-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); (ax,ay),(bx,by),(cx,cy)=a; d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9: continue
        l0=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))/d; l1=((cy-ay)*(X-cx)+(ax-cx)*(Y-cy))/d; l2=1-l0-l1; m=(l0>=-1e-3)&(l1>=-1e-3)&(l2>=-1e-3); z=l0*w[t[0]]+l1*w[t[1]]+l2*w[t[2]]; s=Z[y0:y1+1,x0:x1+1]; s[m]=take(s[m],z[m])
    return Z
_f=None
def face():
    global _f
    if _f is None:
        P=HD.P; I=HD.I[np.all((HD.pt==0)[HD.I],1)]; uv=np.stack([(P[:,0]-X0)/(X1-X0)*W_,(Y1-P[:,1])/(Y1-Y0)*H_],1); _f=raster(P,I,uv,P[:,2],(H_,W_))
        bad=_f<-1; q=_f.copy(); q[bad]=np.nan
        for y in range(H_):
            r=q[y]; ok=~np.isnan(r)
            if ok.sum()>1: q[y]=np.interp(np.arange(W_),np.where(ok)[0],r[ok])
        _f=np.nan_to_num(q,nan=.0)
    return _f
def tile(m,name):
    P=m['P']; z=face(); X,Y=np.meshgrid(X0+(np.arange(W_)+.5)/W_*(X1-X0),Y1-(np.arange(H_)+.5)/H_*(Y1-Y0)); F=np.stack([X,Y,z],-1).reshape(-1,3); n=420; o=np.array([0,1.60,.03]); uv=np.stack([(P-o)@U,(P-o)@V_],1)/G/1.+n/2; c=P[m['I']].mean(1); I=m['I'][(P[m['I']][:,:,2]>.0).any(1)&(c[:,1]>1.560)&((m['part'][m['I']][:,0]==7)|(c[:,1]>1.63))]; Z=raster(P,I,uv,(P-o)@LG,(n,n)); q=np.stack([(F-o)@U,(F-o)@V_],1)/G+n/2; i=np.clip(q.round().astype(int),0,n-1); hz=Z[i[:,1],i[:,0]]; w=(F-o)@LG; s=((hz>w+.002)&(hz<w+.075)).reshape(H_,W_)&(Y>1.532); s=cv2.medianBlur(s.astype(np.uint8)*255,5); b=cv2.GaussianBlur(cv2.resize(s,(W_*4,H_*4),interpolation=cv2.INTER_CUBIC),(0,0),6.5)>118; q,lb,sz,_=cv2.connectedComponentsWithStats(b.astype(np.uint8)); b=b&np.isin(lb,[k for k in range(1,q) if sz[k,4]>2600])
    from scipy.ndimage import distance_transform_edt as edt
    px=(X1-X0)/(W_*4); d=(edt(b)-edt(~b))*px if b.any() else np.full(b.shape,-1.); d=cv2.resize(d.astype(np.float32),(W_,H_),interpolation=cv2.INTER_AREA); np.save(f'/tmp/hs_{name}.npy',np.clip(127.5+d/SPR*127.5,0,255).astype(np.uint8))
def atlas(names, output='hairshade2.png'):
    A=np.zeros((H_*6,W_*6),np.uint8)
    for i,n in enumerate(names):
        f=f'/tmp/hs_{n}.npy'
        if os.path.exists(f): r,c=divmod(i,6); A[r*H_:(r+1)*H_,c*W_:(c+1)*W_]=np.load(f)
    cv2.imwrite(OUT+output,A); print('shade',A.shape,os.path.getsize(OUT+output)//1024,'KB')
