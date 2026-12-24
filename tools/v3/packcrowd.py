# packs the photographed spectators tightly into one sheet: assets/crowd.webp + crowd.json (rectangles in metres and pixels)
import cv2,numpy as np,json,os,sys; PPM,SRC=110,360; F=SRC/PPM; NP=16; NJ=10; X0,Y1,YC=-.95,2.42,.30; T=[]
for i in range(NP):
    for j in range(NJ):
        for s in range(3):
            a=cv2.imread(f'/tmp/crowd/{i}_{j}_{s}.png',-1).astype(np.float32); al=a[:,:,3:]/255; p=np.concatenate([a[:,:,:3]*al,al*255],2); h,w=p.shape[:2]; p=cv2.resize(p,(int(round(w/F)),int(round(h/F))),interpolation=cv2.INTER_AREA); p=p[:int(round((Y1-YC)*PPM))]; m=p[:,:,3]>6; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]; y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1; q=p[y0:y1,x0:x1]; T.append(dict(k=(i,j,s),im=q,x=X0+x0/PPM,y=Y1-y1/PPM,w=(x1-x0)/PPM,h=(y1-y0)/PPM))
W=2048; pad=2; T.sort(key=lambda t:-t['im'].shape[0]); sky=np.zeros(W,int); H=0
for t in T: # skyline packing
    h,w=t['im'].shape[:2]; w+=pad; h+=pad; best=None; c=np.lib.stride_tricks.sliding_window_view(sky,w).max(1); x=int(np.argmin(c)); t['u'],t['v']=x,int(c[x]); sky[x:x+w]=c[x]+h
H=int(np.ceil(sky.max()/64)*64); print('sheet',W,H,'fill',round(sum(t['im'].shape[0]*t['im'].shape[1] for t in T)/(W*H),2)); A=np.zeros((H,W,4),np.float32)
for t in T: h,w=t['im'].shape[:2]; A[t['v']:t['v']+h,t['u']:t['u']+w]=t['im']
al=A[:,:,3:]/255; rgb=np.where(al>.003,A[:,:,:3]/np.maximum(al,.003),0); # spread colour into the empty pixels so that edges do not darken
acc=A[:,:,:3].copy(); wt=al.copy(); fill=rgb.copy(); 
for s in (1,2,4): b=cv2.GaussianBlur(acc,(0,0),s); bw=cv2.GaussianBlur(wt,(0,0),s)[:,:,None]; f=b/np.maximum(bw,1e-4); m=(al[:,:,0]<.02)&(bw[:,:,0]>1e-3); fill[m]=np.where((fill[m]==0).all(1,keepdims=True),f[m],fill[m])
O=np.dstack([np.clip(np.where(al>.02,rgb,fill),0,255),A[:,:,3]]).astype(np.uint8); out='/home/claude/volley/game/assets/'; cv2.imwrite(out+'crowd.webp',O,[cv2.IMWRITE_WEBP_QUALITY,88]); R=[None]*(NP*NJ*3)
for t in T: i,j,s=t['k']; h,w=t['im'].shape[:2]; R[(i*NJ+j)*3+s]=[t['u'],t['v'],w,h,round(t['x']*PPM),round(t['y']*PPM)]
json.dump(dict(w=W,h=H,ppm=PPM,np=NP,nj=NJ,r=[v for r in R for v in r]),open(out+'crowd.json','w'),separators=(',',':')); print(os.path.getsize(out+'crowd.webp')//1024,'KB',os.path.getsize(out+'crowd.json')//1024,'KB')
