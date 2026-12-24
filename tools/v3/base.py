# Shared tools for the clean characters: the skeleton everybody uses, and the public-domain (CC0) sample avatar the heads and hands start from.
import sys; sys.path.insert(0,'/home/claude/volley/tools'); from vrm import Vrm; import numpy as np, json, base64, struct
OUT='/home/claude/volley/game/assets/'
J=np.array([[0,.965,0],[0,1.10,.002],[0,1.215,.002],[0,1.33,-.004],[0,1.4235,-.018],[0,1.506,-.008],
 [.026,1.398,-.010],[.143,1.390,-.008],[.352,1.382,-.010],[.562,1.382,.002],[.639,1.384,.010],[.680,1.384,.010],[.602,1.372,.050],
 [-.026,1.398,-.010],[-.143,1.390,-.008],[-.352,1.382,-.010],[-.562,1.382,.002],[-.639,1.384,.010],[-.680,1.384,.010],[-.602,1.372,.050],
 [.074,.912,.0],[.089,.528,.012],[.100,.112,-.020],[.114,.034,.082],[-.074,.912,.0],[-.089,.528,.012],[-.100,.112,-.020],[-.114,.034,.082]],float)
B=dict(hips=0,spine=1,chest=2,upper=3,neck=4,head=5,clavL=6,armL=7,foreL=8,handL=9,fingL=10,fing2L=11,thumbL=12,clavR=13,armR=14,foreR=15,handR=16,fingR=17,fing2R=18,thumbR=19,thighL=20,shinL=21,footL=22,toeL=23,thighR=24,shinR=25,footR=26,toeR=27)
V=Vrm('/tmp/vr/Sendagaya_Shino.vrm'); N=V.j['nodes']; _par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
def _wp(i):
    t=np.zeros(3)
    while i is not None: t+=np.array(N[i].get('translation',[0,0,0])); i=_par.get(i)
    return t*[-1,1,-1]
VJ={n['name']:_wp(i) for i,n in enumerate(N)}
def bone_of(n): # avatar bone name -> our bone
    if not n.startswith('J_'): return 5
    s=n.split('_'); sd=s[2]; k=s[3] if len(s)>3 else ''
    if s[1]=='Adj' or k=='Head': return 5
    if s[1]=='Sec': return 2
    if sd=='C': return {'Hips':0,'Spine':1,'Chest':2,'UpperChest':3,'Neck':4}[k]
    f={'Shoulder':'clav','UpperArm':'arm','LowerArm':'fore','Hand':'hand','UpperLeg':'thigh','LowerLeg':'shin','Foot':'foot','ToeBase':'toe'}.get(k)
    if not f: f='thumb' if k.startswith('Thumb') else 'fing' if k.endswith('1') else 'fing2'
    return B[f+sd]
def prim(mesh,k):
    ms=[m for m in V.j['meshes'] if m['name'].startswith(mesh)][0]; mi=V.j['meshes'].index(ms); p=ms['primitives'][k]; a=p['attributes']; sk=V.j['skins'][[n for n in N if n.get('mesh')==mi][0]['skin']]['joints']
    I=V.acc(p['indices'])[:,0].astype(int); u,inv=np.unique(I,return_inverse=True); P=V.acc(a['POSITION'])[u].astype(float)*[-1,1,-1]; Nn=V.acc(a['NORMAL'])[u].astype(float)*[-1,1,-1]; T=V.acc(a['TEXCOORD_0'])[u].astype(float)
    jb=np.array([bone_of(N[j]['name']) for j in sk]); Jn=V.acc(a['JOINTS_0'])[u]; W=V.acc(a['WEIGHTS_0'])[u].astype(float); w=np.zeros((len(u),28)); 
    for c in range(4): np.add.at(w,(np.arange(len(u)),jb[Jn[:,c]]),W[:,c])
    w/=w.sum(1,keepdims=True)+1e-9
    M=[V.acc(t['POSITION'])[u].astype(float)*[-1,1,-1] for t in p.get('targets',[])]
    return dict(P=P,N=Nn,T=T,W=w,I=inv.reshape(-1,3),M=M,name=V.j['materials'][p['material']]['name'])
def normals(P,I,key=None): # smooth normals; vertices at the same place share one normal
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); k=np.round(P if key is None else key,5); _,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.reshape(-1); acc=np.zeros((inv.max()+1,3))
    for c in range(3):
        a=P[I[:,(c+1)%3]]-P[I[:,c]]; b=P[I[:,(c+2)%3]]-P[I[:,c]]; an=np.arccos(np.clip((a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-12),-1,1)); np.add.at(acc,inv[I[:,c]],fn/(np.linalg.norm(fn,axis=1,keepdims=True)+1e-12)*an[:,None])
    n=acc[inv]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def sub(m,tri): # keep some triangles
    u,inv=np.unique(m['I'][tri],return_inverse=True); return dict(P=m['P'][u],N=m['N'][u],T=m['T'][u],W=m['W'][u],I=inv.reshape(-1,3),M=[x[u] for x in m['M']],name=m['name'])
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def top4(W):
    i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w=w/(w.sum(1,keepdims=True)+1e-12); q=np.floor(w*255+.5).astype(int); q[:,0]+=255-q.sum(1); return i.astype(np.uint8),q.astype(np.uint8)
def b64(*arrs): return base64.b64encode(b''.join(a.tobytes()+b'\0'*(-a.nbytes%4) for a in arrs)).decode()
