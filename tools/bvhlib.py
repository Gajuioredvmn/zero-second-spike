# Reads a BVH file (Meshy "swift" motions, SOMA skeleton, centimetres, Z-Y-X channels) into the same form as motionlib.load
import numpy as np
from motionlib import BN,PAR,CAN,NEXT,qm,qc,qn,qr,between
SOMA=['Hips','Spine1','Spine2','Chest','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftHandMiddle1','LeftHandMiddle2','LeftHandThumb2','RightShoulder','RightArm','RightForeArm','RightHand','RightHandMiddle1','RightHandMiddle2','RightHandThumb2','LeftLeg','LeftShin','LeftFoot','LeftToeBase','RightLeg','RightShin','RightFoot','RightToeBase']
def parse(f):
    names=[];par=[];off=[];ch=[];st=[];L=open(f).read().split('\n');i=0;cur=-1
    while not L[i].startswith('MOTION'):
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT','End'): names.append(t[1] if t[0]!='End' else names[cur]+'_e');par.append(st[-1] if st else -1);off.append(None);ch.append([]);cur=len(names)-1
        elif t and t[0]=='{': st.append(cur)
        elif t and t[0]=='}': st.pop()
        elif t and t[0]=='OFFSET': off[cur]=[float(x) for x in t[1:4]]
        elif t and t[0]=='CHANNELS': ch[cur]=t[2:]
        i+=1
    n=int(L[i+1].split()[1]);dt=float(L[i+2].split()[-1]);X=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n]]);return names,par,np.array(off,float),ch,X,dt
def world(f):
    N,PA,O,C,X,dt=parse(f);n=len(X);Q=np.zeros((n,len(N),4));P=np.zeros((n,len(N),3));k=0
    for j in range(len(N)):
        lp=np.broadcast_to(O[j],(n,3)).copy();lq=np.zeros((n,4));lq[:,3]=1
        for c in C[j]:
            v=X[:,k];k+=1;a='XYZ'.index(c[0])
            if c.endswith('position'): lp[:,a]=v
            else: r=np.zeros((n,4));r[:,a]=np.sin(np.radians(v)/2);r[:,3]=np.cos(np.radians(v)/2);lq=qm(lq,r)
        if PA[j]<0: Q[:,j]=lq;P[:,j]=lp
        else: Q[:,j]=qm(Q[:,PA[j]],lq);P[:,j]=P[:,PA[j]]+qr(Q[:,PA[j]],lp)
    R=np.zeros((len(N),3))
    for j in range(len(N)): R[j]=O[j]+(R[PA[j]] if PA[j]>=0 else 0)
    return N,Q,P*.01,R*.01,1/dt
def loadbvh(f):
    N,Q,P0,R0,fps=world(f);n=len(Q);ix=[N.index(x) for x in SOMA];W=qn(Q[:,ix]);P=P0[:,ix];R=R0[ix]
    for b,nm in enumerate(BN):
        if nm in CAN: src=R[BN.index(NEXT[nm])]-R[b];W[:,b]=qm(W[:,b],between(np.array(CAN[nm],float),src)[None])
    L=lambda a,b: np.linalg.norm(R[BN.index(a)]-R[BN.index(b)])
    leg=L('thighL','shinL')+L('shinL','footL');mid=(P[:,20]+P[:,24])/2
    return dict(W=W,mid=mid,leg=leg,fps=fps,n=n,P=P,R=R,has=np.ones(28,bool),fbx=False,dur=(n-1)/fps)
