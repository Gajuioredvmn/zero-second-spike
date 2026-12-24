# Shared helpers: load a dumped motion, express it on a canonical skeleton
# (T-pose, arms along +-x, legs straight down, every rest rotation = identity).
import json, numpy as np
BN=['hips','spine','chest','upper','neck','head','clavL','armL','foreL','handL','fingL','fing2L','thumbL','clavR','armR','foreR','handR','fingR','fing2R','thumbR','thighL','shinL','footL','toeL','thighR','shinR','footR','toeR']
PAR=[-1,0,1,2,3,4,3,6,7,8,9,10,9,3,13,14,15,16,17,16,0,20,21,22,0,24,25,26]
FBX=['Pelvis','Spine1','Spine2','Spine3','Neck','Head','L_Collar','L_Shoulder','L_Elbow','L_Wrist','L_Middle1','L_Middle2','L_Thumb2','R_Collar','R_Shoulder','R_Elbow','R_Wrist','R_Middle1','R_Middle2','R_Thumb2','L_Hip','L_Knee','L_Ankle','L_Foot','R_Hip','R_Knee','R_Ankle','R_Foot']
GLB=['Hips','Spine02','Spine01','Spine','neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand',None,None,None,'RightShoulder','RightArm','RightForeArm','RightHand',None,None,None,'LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
def qm(a,b):
    x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2],-1)
def qc(a): return a*np.array([-1,-1,-1,1.])
def qn(a): return a/np.linalg.norm(a,axis=-1,keepdims=True)
def qr(q,v): # rotate
    u=q[...,:3]; w=q[...,3:4]; t=2*np.cross(u,np.broadcast_to(v,u.shape)); return v+w*t+np.cross(u,t)
def between(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); d=a@b; return qn(np.array([*c,1+d]))
def axis(ax,ang): ax=np.array(ax,float); s=np.sin(ang/2); return np.array([*(ax*s),np.cos(ang/2)])
CAN={'armL':(1,0,0),'foreL':(1,0,0),'armR':(-1,0,0),'foreR':(-1,0,0),'thighL':(0,-1,0),'shinL':(0,-1,0),'thighR':(0,-1,0),'shinR':(0,-1,0)}
NEXT={'armL':'foreL','foreL':'handL','armR':'foreR','foreR':'handR','thighL':'shinL','shinL':'footL','thighR':'shinR','shinR':'footR'}
def load(f):
    d=json.load(open(f)); fbx='Pelvis' in d['names']; M=FBX if fbx else GLB; first={}
    for i,n in enumerate(d['names']): first.setdefault(n,i)
    F=np.array([[b for b in fr] for fr in d['fr']]); u=.01 if fbx else 1.
    n=len(F); W=np.zeros((n,28,4)); W[...,3]=1; P=np.zeros((n,28,3)); R=np.zeros((28,3)); has=np.zeros(28,bool)
    for b,nm in enumerate(M):
        if nm is None: continue
        i=first[nm]; has[b]=True; P[:,b]=F[:,i,:3]*u; R[b]=np.array(d['rest'][i]['p'])*u; r=np.array(d['rest'][i]['q'],float); W[:,b]=qn(qm(F[:,i,3:],qc(qn(r))[None]))
    for b,nm in enumerate(BN): # canonical limb directions
        if nm in CAN:
            src=R[BN.index(NEXT[nm])]-R[b]; W[:,b]=qm(W[:,b],between(np.array(CAN[nm],float),src)[None])
    for b in range(28): # bones without data follow their parent
        if not has[b]: W[:,b]=W[:,PAR[b]]
    L=lambda a,b: np.linalg.norm(R[BN.index(a)]-R[BN.index(b)])
    leg=L('thighL','shinL')+L('shinL','footL'); mid=(P[:,20]+P[:,24])/2; ank=(R[22,1]+R[26,1])/2; toe=R[23]-R[22]
    # floor: lowest toe/ankle over the clip in the source
    return dict(W=W,mid=mid,leg=leg,fps=d['fps'],n=n,P=P,R=R,has=has,fbx=fbx,dur=d['dur'])
