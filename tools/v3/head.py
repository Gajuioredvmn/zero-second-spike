# The head: smooth face with real eye openings, eyeballs, lashes, brows, an inside of the mouth, and all its expression shapes.
from base import *
S=1.13; CH=1.383
def Hd(p): return np.stack([p[:,0]*S,1.468+(p[:,1]-CH)*S,p[:,2]*S],1)
def Tr(p): # the avatar's upper chest, widened to our shoulders
    return np.stack([p[:,0]*1.24,1.390+(p[:,1]-1.3005)*1.0,p[:,2]*1.16-.002],1)
def place(p): t=smooth(1.305,1.385,p[:,1])[:,None]; return Tr(p)*(1-t)+Hd(p)*t
PART=dict(skin=0,ear=1,scalp=2,neck=3,mouth=4,white=5,iris=6,line=7,lash=8,brow=9,extra=10,teeth=11,tongue=12,teethU=13)
names=[t.replace('Face.M_F00_000_00_Fcl_','').replace('EyeExtra_01.M_F00_000_00_','X_') for t in ([m for m in V.j['meshes'] if 'Face' in m['name']][0]['primitives'][0]['extras']['targetNames'])]
G=[]
def put(m,part,mv): 
    m['part']=np.full(len(m['P']),PART[part]); P0=mv(m['P']); m['D']=[mv(m['P']+d)-P0 for d in m['M']] if m['M'] else [np.zeros_like(P0)]*len(names); m['Q']=P0; G.append(m)
face=prim('Face',7); put(face,'skin',place)
ear=prim('Face',8); put(ear,'ear',place)
body=prim('Body',0); c=body['P'][body['I']].mean(1); r=np.hypot(c[:,0],c[:,2]); nk=sub(body,(c[:,1]>1.262)&(np.abs(c[:,0])<.115)); nk['M']=[]; put(nk,'neck',place)
sc=prim('Body',3); sc['M']=[]; put(sc,'scalp',place)
import cv2
n_,_,b_=V.img(0); mt=cv2.imdecode(np.frombuffer(b_,np.uint8),1)
mo=prim('Face',0); put(mo,'mouth',place); uv=mo['T'][mo['I']].mean(1); px=mt[np.clip((uv[:,1]*512).astype(int),0,511),np.clip((uv[:,0]*512).astype(int),0,511)]
tooth=(uv[:,0]<.5)&(uv[:,1]<.5)
# the tongue is a piece of its own
_k=np.unique(np.round(mo['P'],6),axis=0,return_inverse=True)[1].reshape(-1); par=np.arange(_k.max()+1)
def fnd(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for t in _k[mo['I']]:
    r=fnd(t[0]); par[fnd(t[1])]=r; par[fnd(t[2])]=r
cp=np.array([fnd(x) for x in _k])[mo['I'][:,0]]; pieces=[(c,(cp==c).sum(),mo['P'][mo['I'][cp==c]].reshape(-1,3).min(0).round(3),mo['P'][mo['I'][cp==c]].reshape(-1,3).max(0).round(3),uv[cp==c].min(0).round(2),uv[cp==c].max(0).round(2)) for c in np.unique(cp)]
tid=[c for c,n,lo,hi,u0,u1 in pieces if u0[0]>.48 and u1[1]<.52]; tong=np.isin(cp,tid)
if __name__=='__main__': print(pieces,tid)
G.pop() # every material gets its own vertices, otherwise the borders between them blend into something else
up=np.isin(cp,[c for c,n,lo,hi,u0,u1 in pieces if u1[0]<.5 and u1[1]<.25])
for t,k in ((~tooth&~tong,'mouth'),(tooth&~up,'teeth'),(tooth&up,'teethU'),(tong,'tongue')): put(sub(prim('Face',0),t),k,place)
for k,n in ((1,'white'),(5,'iris'),(2,'line'),(3,'lash'),(4,'brow'),(9,'extra')): put(prim('Face',k),n,place)
P=np.concatenate([m['Q'] for m in G]); T=np.concatenate([m['T'] for m in G]); W=np.concatenate([m['W'] for m in G]); pt=np.concatenate([m['part'] for m in G]); o=np.cumsum([0]+[len(m['P']) for m in G]); I=np.concatenate([m['I']+o[i] for i,m in enumerate(G)]); D=[np.concatenate([m['D'][k] for m in G]) for k in range(len(names))]
if __name__=='__main__':
    print('verts',len(P),'tris',len(I),{k:int((pt==i).sum()) for k,i in PART.items()})
    for k,i in PART.items():
        q=P[pt==i]; print(k,np.round(q.min(0),3),np.round(q.max(0),3)) if len(q) else None
    e=P[(pt==PART['iris'])&(P[:,0]>0)]; print('eye',e.mean(0),'mouth',P[(pt==PART['mouth'])].mean(0))
