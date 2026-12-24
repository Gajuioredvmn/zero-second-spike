# Lashes, eye lines and brows as distance fields: they stay razor sharp however close the camera gets. R eye line, G lashes, B brow, A squeezed eye
from base import *; import cv2
from scipy.ndimage import distance_transform_edt as edt
def alpha(i): n,_,b=V.img(i); a=cv2.imdecode(np.frombuffer(b,np.uint8),-1); print(n,a.shape); return a[:,:,3].astype(np.float32)/255
W,H,SP=512,256,14.
def field(a,box): # box in the source (x0,y0,x1,y1) -> W x H distance field, SP texels of spread
    x0,y0,x1,y1=box; k=4; c=cv2.resize(a[y0:y1,x0:x1],(W*k,H*k),interpolation=cv2.INTER_CUBIC); m=c>.5; d=(edt(m)-edt(~m))/k; d=cv2.resize(d.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA); return np.clip(127.5+d/SP*127.5,0,255).astype(np.uint8)
L=alpha(5); E=alpha(7); Bw=alpha(8); X=alpha(14)
# the avatar's left eye (x>0 for us) uses one half of the sheets, the other half is its mirror picture
im=np.dstack([field(L,(0,0,512,256)),field(E,(0,0,512,256)),field(Bw,(0,0,512,256)),field(X,(0,0,256,256))])
np.save('/tmp/ink.npy',im); cv2.imwrite('/tmp/ink_r.png',np.vstack([im[:,:,k] for k in range(4)]))
