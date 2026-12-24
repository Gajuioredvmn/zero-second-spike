# Strands of hair from eight public-domain (CC0) sample avatars, fitted to our head and stored as simple guide curves: a library of well-cut fringes, sides and backs to build haircuts from.
import sys; sys.path.insert(0,'/home/claude/volley/tools'); from vrm import Vrm; import numpy as np, os
SRC=dict(shino='Sendagaya_Shino',female='HairSample_Female',male='HairSample_Male',fumi='Sakurada_Fumiriya',shibu='Sendagaya_Shibu',vita='Vita',victoria='Victoria_Rubin')
F='/tmp/strands.npz'
def faceP(V): # the skin of the face: same number of points in every avatar
    m=[m for m in V.j['meshes'] if 'Face' in m['name']][0]; best=None
    for p in m['primitives']:
        n=V.j['materials'][p['material']]['name']
        if 'SKIN' in n.upper() or 'Face_00' in n: 
            I=V.acc(p['indices'])[:,0].astype(int); u=np.unique(I); P=V.acc(p['attributes']['POSITION'])[u].astype(float)*[-1,1,-1]
            if best is None or len(P)>len(best): best=P
    return best
def rings(P,T): # one strand: (points, across, up, half width, half height) from root to tip
    v=np.round(T[:,1],4); out=[]
    for l in np.unique(v):
        q=P[v==l]; u=T[v==l,0]; q=np.unique(np.round(q,6),axis=0)
        out.append(q)
    return out
HS=1.13; HC=1.383 # the same placement as our own head has, see head.py
def Hd(p): return np.stack([p[...,0]*HS,1.468+(p[...,1]-HC)*HS,p[...,2]*HS],-1)
def extract(name,ref,say=True):
    V=Vrm(f'/tmp/vr/{SRC[name]}.vrm'); f=faceP(V); err=9
    if len(f)==len(ref): a=ref-ref.mean(0); b=f-f.mean(0); s=(a*b).sum()/(b*b).sum(); t=ref.mean(0)-s*f.mean(0); err=np.linalg.norm(f*s+t-ref,axis=1).mean()
    if err>.004: lo,hi=ref.min(0),ref.max(0); l2,h2=f.min(0),f.max(0); s=((hi-lo)[0]/(h2-l2)[0]+(hi-lo)[1]/(h2-l2)[1])/2; t=(lo+hi)/2-s*(l2+h2)/2; t[2]=hi[2]-s*h2[2]
    ms=[m for m in V.j['meshes'] if m['name'].startswith('Hair')][0]; S=[]
    for p in ms['primitives']:
        I=V.acc(p['indices'])[:,0].astype(int); u,inv=np.unique(I,return_inverse=True); P=Hd(V.acc(p['attributes']['POSITION'])[u].astype(float)*[-1,1,-1]*s+t); T=V.acc(p['attributes']['TEXCOORD_0'])[u].astype(float); R=rings(P,T); C_=[];S_=[];O_=[];w_=[];h_=[]
        for q in R:
            if len(q)<2: C_.append(q[0]); S_.append(S_[-1] if S_ else np.array([1.,0,0])); O_.append(O_[-1] if O_ else np.array([0,0,1.])); w_.append(0.); h_.append(0.); continue
            D=np.linalg.norm(q[:,None]-q[None],axis=2); a,b=np.unravel_index(D.argmax(),D.shape); sd=q[b]-q[a]; w=np.linalg.norm(sd); 
            if w<1e-6: C_.append(q.mean(0)); S_.append(S_[-1] if S_ else np.array([1.,0,0])); O_.append(O_[-1] if O_ else np.array([0,0,1.])); w_.append(0.); h_.append(0.); continue
            sd=sd/w; c=(q[a]+q[b])/2; r=[k for k in range(len(q)) if k not in (a,b)]; o=np.zeros(3); hh=.2*w
            if r: e=q[r]-c; e=e-np.outer(e@sd,sd); l=np.linalg.norm(e,axis=1); k=l.argmax(); o=e[k]/(l[k]+1e-9); hh=l[k]
            S_.append(sd); O_.append(o); C_.append(c); w_.append(w/2); h_.append(hh)
        C_,S_,O_,w_,h_=map(np.array,(C_,S_,O_,w_,h_)); T_=np.gradient(C_,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9
        O2=np.cross(S_,T_); O2/=np.linalg.norm(O2,axis=1,keepdims=True)+1e-9
        for i in range(1,len(O2)): # one side of the lock stays the outer side
            if O2[i]@O2[i-1]<0: O2[i]*=-1
        out=C_-np.array([0,1.60,-.015]); out[:,1]*=np.clip((C_[:,1]-1.55)/.10,0,1); 
        if (O2*out).sum(1)[:max(3,len(O2)*2//3)].mean()<0: O2*=-1
        S.append(dict(P=C_,O=O2,w=w_,h=h_,mat=V.j['materials'][p['material']]['name'][-2:]))
    if say: print(name,'strands',len(S),'scale %.3f'%s,'face fit mm %.1f'%(err*1000))
    return S
def resample(s,n=17):
    P=s['P']; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; keep=np.r_[True,np.diff(d)>1e-6]; d=d[keep]; u=np.linspace(0,d[-1],n); g=lambda a:np.stack([np.interp(u,d,a[keep][:,k]) for k in range(a.shape[1])],1); O=g(s['O']); O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9; return dict(P=g(P),O=O,w=np.interp(u,d,s['w'][keep]),h=np.interp(u,d,s['h'][keep]),L=d[-1],mat=s['mat'])
def library(names=None):
    ref=faceP(Vrm('/tmp/vr/Sendagaya_Shino.vrm')); return {n:[resample(x) for x in extract(n,ref)] for n in (names or SRC)}
if __name__=='__main__':
    L=library(); import pickle; pickle.dump(L,open('/tmp/strands.pkl','wb'))
    for n,S in L.items(): print(n,len(S),'half widths mm',np.round(np.percentile([x['w'].max()*1000 for x in S],[5,50,95]),1),'lengths cm',np.round(np.percentile([x['L']*100 for x in S],[5,50,95]),1),'height/width',np.round(np.median([x['h'].max()/x['w'].max() for x in S]),2),{m:sum(x['mat']==m for x in S) for m in set(x['mat'] for x in S)})
