# mesh helpers: splitting along curves, implicit surfaces, simplification that keeps edges
from base import *; import subprocess,os,tempfile
from skimage.measure import marching_cubes
def mesh(P,I,**k): return dict(P=np.asarray(P,float),I=np.asarray(I,int),**k)
KEYS=('P','N','T','W','A')
def split(m,f,both=True): # insert vertices where the field f (per vertex) crosses zero, so that a line of edges runs exactly there
    P=m['P']; I=m['I']; s=f>0; mixed=(s[I].any(1))&(~s[I].all(1)); keep=I[~mixed]; new={}; ad={k:[] for k in KEYS if k in m}; ef=[]; n=len(P); out=[]
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:
            t=f[k[0]]/(f[k[0]]-f[k[1]]); t=min(max(t,.0),1.); 
            for q in ad: ad[q].append(m[q][k[0]]*(1-t)+m[q][k[1]]*t)
            new[k]=n+len(new)
        return new[k]
    for t in I[mixed]:
        a,b,c=t; q=s[t].sum()
        while not (s[a]!=s[b] and s[a]!=s[c]): a,b,c=b,c,a
        ab,ac=cut(a,b),cut(a,c); out+=[(a,ab,ac),(ab,b,c),(ab,c,ac)]
    r=dict(m)
    for q in ad: r[q]=np.concatenate([m[q],np.array(ad[q]).reshape(-1,*m[q].shape[1:])]) if ad[q] else m[q]
    r['I']=np.concatenate([keep,np.array(out,int).reshape(-1,3)]); r['f']=np.concatenate([f,np.zeros(len(new))]); return r
def cutaway(m,f): # keep the side where f<0
    r=split(m,f); g=r.pop('f'); k=(g[r['I']]<=1e-9).all(1); return prune(r,r['I'][k])
def prune(m,I):
    u,inv=np.unique(I,return_inverse=True); r=dict(m); r['I']=inv.reshape(-1,3)
    for q in KEYS:
        if q in m: r[q]=m[q][u]
    return r
def join(*ms):
    o=0; I=[]; 
    for m in ms: I.append(m['I']+o); o+=len(m['P'])
    return {**{q:np.concatenate([m[q] for m in ms]) for q in KEYS if all(q in m for m in ms)},'I':np.concatenate(I)}
def march(sdf,lo,hi,h,proj=3): # polygonise d=0 and pull the vertices exactly onto the surface
    ax=[np.arange(lo[k],hi[k]+h,h) for k in range(3)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1); d=np.concatenate([sdf(b.reshape(-1,3)).reshape(b.shape[:3]) for b in np.array_split(g,8,axis=0)]); v,t,_,_=marching_cubes(d,0.,spacing=(h,h,h)); v=v+np.array(lo); t=t[:,::-1]
    for _ in range(proj): n=grad(sdf,v); v=v-n*sdf(v)[:,None]*.9
    a=v[t]; vol=(np.cross(a[:,0],a[:,1])*a[:,2]).sum(); t=t if vol>0 else t[:,::-1]; return mesh(v,t)
def grad(sdf,p,e=1e-3):
    g=np.stack([sdf(p+np.eye(3)[k]*e)-sdf(p-np.eye(3)[k]*e) for k in range(3)],1)/(2*e); l=np.linalg.norm(g,axis=1,keepdims=True); return g/np.maximum(l,1e-6)**1
def border(I): # directed edges that belong to one triangle only
    e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); k=np.sort(e,1); _,i,c=np.unique(k,axis=0,return_index=True,return_counts=True); return e[i[c==1]]
def loops(I):
    e=border(I); nx={a:b for a,b in e}; L=[]; seen=set()
    for a in list(nx):
        if a in seen: continue
        l=[a]; seen.add(a); b=nx[a]
        while b!=a and b in nx and b not in seen: l.append(b); seen.add(b); b=nx[b]
        L.append(l)
    return L
def simplify(m,target,err=.004,lock=None,extra=None,ew=.25): # meshoptimizer keeps locked vertices and borders where they are
    d=tempfile.mkdtemp(); P=m['P'].astype(np.float32); N=m.get('N',np.zeros_like(P)).astype(np.float32); L=(np.zeros(len(P),np.uint8) if lock is None else lock.astype(np.uint8)); P.tofile(d+'/p'); N.tofile(d+'/n'); m['I'].astype(np.uint32).tofile(d+'/i'); E=np.zeros((len(P),0),np.float32) if extra is None else extra.astype(np.float32); A=np.concatenate([N,E],1).astype(np.float32); A.tofile(d+'/n'); na=A.shape[1]; aw=[.35]*3+[ew]*(na-3); L.tofile(d+'/l')
    js=f"""import {{MeshoptSimplifier as S}} from '/home/claude/volley/node_modules/meshoptimizer/meshopt_simplifier.js'; import fs from 'fs'; await S.ready; S.useExperimentalFeatures=true; const r=(n,T)=>{{const b=fs.readFileSync('{d}/'+n); return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}}; const p=r('p',Float32Array),n=r('n',Float32Array),i=r('i',Uint32Array),l=r('l',Uint8Array); const [o,e]=S.simplifyWithAttributes(i,p,3,n,{na},{aw},l,{int(target)*3},{err},['ErrorAbsolute']); fs.writeFileSync('{d}/o',Buffer.from(o.buffer,o.byteOffset,o.byteLength)); console.log(o.length/3,e);"""
    open(d+'/s.mjs','w').write(js); r=subprocess.run(['node',d+'/s.mjs'],capture_output=True,text=True)
    if r.returncode: print(r.stderr[-600:]); raise SystemExit
    I=np.fromfile(d+'/o',np.uint32).reshape(-1,3).astype(int); subprocess.run(['rm','-rf',d]); return prune(m,I)
def weld(m,eps=1e-5):
    k=np.round(m['P']/eps).astype(np.int64); _,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); r=dict(m)
    for q in KEYS:
        if q in m: r[q]=m[q][i]
    I=inv[m['I']]; r['I']=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,2]!=I[:,0])]; return r
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def interp(y,*t): x,v=zip(*t); from scipy.interpolate import PchipInterpolator as C; return C(x,v,extrapolate=False)(np.clip(y,x[0],x[-1]))

def refine(m,L,sdf,passes=2): # long triangles on flat cloth are cut up again, so light can bend smoothly over them
    P,I=m['P'],m['I']
    for _ in range(passes):
        e=np.sort(np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]),1); u,inv,cnt=np.unique(e,axis=0,return_inverse=True,return_counts=True); inv=inv.reshape(-1); l=np.linalg.norm(P[u[:,0]]-P[u[:,1]],axis=1); mk=l>L
        if not mk.any(): break
        q=(P[u[mk,0]]+P[u[mk,1]])/2; inn=cnt[mk]==2; g=grad(sdf,q[inn]); q[inn]-=g*sdf(q[inn])[:,None]; new=np.full(len(u),-1); new[mk]=len(P)+np.arange(mk.sum()); P=np.vstack([P,q]); M=new[inv].reshape(3,-1).T; O=[]
        for t,(a,b,c) in zip(I,M):
            x,y,z=t; k=(a>=0)*1+(b>=0)*2+(c>=0)*4
            if k==0: O.append((x,y,z))
            elif k==7: O+=[(x,a,c),(a,y,b),(c,b,z),(a,b,c)]
            elif k in(1,2,4):
                if k==2: x,y,z,a=y,z,x,b
                elif k==4: x,y,z,a=z,x,y,c
                O+=[(x,a,z),(a,y,z)]
            else:
                if k==3: pass
                elif k==6: x,y,z,a,b=y,z,x,b,c
                else: x,y,z,a,b=z,x,y,c,a
                O+=[(a,y,b)]+([(x,a,b),(x,b,z)] if np.linalg.norm(P[x]-P[b])<np.linalg.norm(P[a]-P[z]) else [(x,a,z),(a,b,z)])
        I=np.array(O)
    r=dict(P=P,I=I,N=grad(sdf,P)); return r
