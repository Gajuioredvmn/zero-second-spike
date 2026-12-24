# Bake the generated motion clips into one compact file the game can play.
# Every clip ends up on a canonical T-pose skeleton, facing +z, root motion removed,
# hips height measured in leg lengths, jump height removed (the match logic owns the jump).
import sys, json, base64, struct, numpy as np
sys.path.insert(0,'tools'); from motionlib import *
G=9.81; D2=np.pi/180
# name: source, [t0,t1], turn (deg), path removal, air [take-off, landing] in source time, marks in source time, out fps, loop seconds of blend
C={
 'spike':   dict(src='spike',t=(0,2.35),turn=-40,path=.16,air=(1.02,1.755),m=dict(tk=1.02,arm=1.30,hit=1.515,ld=1.755)),
 'jserve':  dict(src='jserve',t=(0.10,2.75),turn=0,path=.16,air=(1.47,2.06),m=dict(rel=.80,tk=1.47,arm=1.62,hit=1.785,ld=2.06)),
 'sserve':  dict(src='sserve',t=(0,2.45),turn=-12,path=.20,m=dict(rel=.76,arm=1.26,hit=1.50)),
 'set':     dict(src='setball',t=(.45,1.75),turn=14,path=0,ref=1.12,air=(1.09,1.56),m=dict(hit=1.115,up=1.30,ld=1.56)),
 'pass':    dict(src='pass2',t=(.10,2.05),turn=-3,path=0,ref=1.12,m=dict(low=.95,hit=1.13,up=1.55)),
 'dive':    dict(src='dive',t=(.70,3.46),turn=-27,path=.10,floor=1,m=dict(go=1.17,hit=1.385,slide=2.0,push=2.62)),
 'block':   dict(src='block',t=(.45,2.05),turn=1,path=0,ref=1.33,air=(1.095,1.625),m=dict(low=.84,tk=1.095,top=1.35,ld=1.625)),
 'ready':   dict(src='ready',t=(0,3.96),turn=0,path=0,fps=15,loop=.45),
 'blkready':dict(src='blkready',t=(0,3.05),turn=0,path=0,fps=15,loop=.45),
 'shuffle': dict(src='shuffle',t=(.47,1.035),turn=0,path=9,loop=.0,cyc=1),
 'run':     dict(src='running_glb_url',t=(0.0333,.6667),turn=0,path=9,loop=0,cyc=1,cu=.55),
 'walk':    dict(src='walking_glb_url',t=(0.0333,1.0667),turn=0,path=9,loop=0,cyc=1,cu=.35),
 'sad':     dict(src='sad',t=(0,3.95),turn=0,path=0,fps=15),
 'joy':     dict(src='joy',t=(.25,3.45),turn=0,path=0,fist=.98),
 'cheer1':  dict(src='cheer1',t=(.1,6.3),turn=0,path=0,fps=20,cu=.75),
 'cheer2':  dict(src='cheer2',t=(.0333,1.5),turn=0,path=0,cu=.95,loop=.2),
 'cheer3':  dict(src='cheer3',t=(.35,9.6),turn=0,path=0,fps=20,cu=.7),
 'cheer4':  dict(src='cheer4',t=(.0333,1.86),turn=0,path=0,cu=.25,loop=.2),
 'idle1':   dict(src='idle1',t=(.0333,1.86),turn=14,path=0,fps=15,cu=.4,loop=.3),
 'idle2':   dict(src='idle2',t=(.0333,9.95),turn=0,path=0,fps=12,cu=.35,loop=.5),
 # second set: other ways to do the same job, and livelier players between rallies
 'slidehit':dict(src='spk2',t=(.95,3.2),turn=-53,path=.16,air=(1.82,2.57),ah=.93,m=dict(tk=1.82,arm=2.16,hit=2.265,ld=2.57)),
 'stepin':  dict(src='pass',t=(.25,2.55),turn=-4,path=0,ref=.5,m=dict(low=.85,hit=1.15,up=1.55)),
 'lunge':   dict(src='rcv',t=(1.95,5.1),turn=-28,path=0,ref=2.05,m=dict(go=2.05,low=2.55,hit=3.60,up=4.4)),
 'over2':   dict(src='rcv',t=(8.4,9.95),turn=36,path=.22,win=1,m=dict(hit=9.43,up=9.62)),
 'setj':    dict(src='sets',t=(1.45,3.15),turn=14,path=.18,air=(2.31,2.80),m=dict(low=1.9,tk=2.31,hit=2.53,ld=2.80)),
 'setb':    dict(src='sets',t=(3.05,4.55),turn=-37,path=.25,win=1,m=dict(hit=3.66,up=3.85)),
 'setlow':  dict(src='sets',t=(6.5,8.45),turn=-30,path=.3,m=dict(low=7.2,hit=7.78,up=8.05)),
 'slide':   dict(src='slide',t=(0,1.5333),turn=0,path=.10,floor=2,cu=.25,m=dict(go=.12,hit=.42,up=.95)),
 'roll':    dict(src='roll',t=(0,1.6667),turn=0,path=.10,floor=2,cu=.3,m=dict(go=.05,hit=.27,over=.75,up=1.2)),
 'sit':     dict(src='fallback',t=(.15,1.6),turn=0,path=.12,floor=2,cu=.2,m=dict(hit=.33,sit=.97)),
 'getup':   dict(src='getup',t=(.15,1.95),turn=0,path=.12,floor=2,cu=.25,m=dict(up=1.5)),
 'wag':     dict(src='wag',t=(.4,2.95),turn=0,path=0,fps=20,cu=.15),
 'thumb':   dict(src='thumb',t=(.4,3.35),turn=0,path=0,fps=20,cu=.9),
 'muscle':  dict(src='muscle',t=(0,1.9),turn=0,path=0,cu=.98),
 'hop':     dict(src='hop',t=(.25,2.15),turn=0,path=0,cu=.9),
 'heart':   dict(src='heart',t=(.3,5.0),turn=0,path=0,fps=20,cu=.35),
 'rally':   dict(src='rally',t=(.9,6.6),turn=0,path=0,fps=20,cu=.25),
 'breath':  dict(src='breath',t=(5.25,7.0),turn=0,path=0,ref=6.1,fps=15,cu=.3,loop=.35),
 'ouch':    dict(src='ouch',t=(.0333,3.7),turn=0,path=0,fps=15,cu=.3,loop=.2),
 'bounce':  dict(src='bounce',t=(.0333,6.3),turn=0,path=0,fps=20,cu=.7,loop=.25),
 'skip':    dict(src='skip',t=(0.0,1.4333),turn=0,path=9,loop=0,cyc=1,cu=.35),
 'excited': dict(src='excited',t=(.4,9.3),turn=0,path=0,fps=20,cu=.85),
}
MAIN=[0,1,2,3,4,5,6,7,8,9,13,14,15,16,20,21,22,23,24,25,26,27]
def gauss(x,s):
    if s<=0: return x
    r=int(np.ceil(s*3)); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); p=np.pad(x,((r,r),(0,0)),'edge') # keep end slope
    a=2*x[:1]-x[1:r+1][::-1] if len(x)>r else p[:r]; b=2*x[-1:]-x[-r-1:-1][::-1] if len(x)>r else p[-r:]
    p=np.concatenate([a,x,b]); return np.stack([np.convolve(p[:,i],k,'valid') for i in range(x.shape[1])],1)
def sl(a,b,t): # nlerp
    d=(a*b).sum(-1,keepdims=True); b=np.where(d<0,-b,b); return qn(a*(1-t)+b*t)
def sample(X,i,quat):
    a=np.clip(np.floor(i).astype(int),0,len(X)-1); b=np.clip(a+1,0,len(X)-1); f=(i-a)
    f=f.reshape((-1,)+(1,)*(X.ndim-1)); return sl(X[a],X[b],f) if quat else X[a]*(1-f)+X[b]*f
blob=b''; head={}
for name,c in C.items():
    m=load(f"/tmp/mo_{c['src']}.json"); fps0=m['fps']; W=m['W'].copy(); mid=m['mid'].copy(); P=m['P']; leg=m['leg']
    toe=P[:,[23,27]]; ank=P[:,[22,26]]; fl=np.percentile(toe[:,:,1].min(1),10)
    if c.get('win'): i0,i1=int(c['t'][0]*fps0),int(c['t'][1]*fps0)+1; fl=np.percentile(toe[i0:i1,:,1].min(1),12)
    if c.get('floor')==2: # library clips that go to the ground: only lift the body where it would sink in
        fl=np.percentile(toe.reshape(-1,3)[:,1],4); low=np.min(np.stack([P[:,b,1]-r for b,r in [(9,.035),(16,.035),(8,.04),(15,.04),(21,.05),(25,.05),(0,.105),(2,.10),(3,.11),(5,.075)]]),0)-fl; lift=np.maximum(0,-low); lift=gauss(lift[:,None],1.6)[:,0]; mid[:,1]+=lift; toe=toe+np.array([0,1,0])*lift[:,None,None]
    elif c.get('floor'): # dive: feet were the reference while running, body must stay above the floor when prone
        run=int(1.05*fps0); fl=np.percentile(toe[:run,:,1].min(1),20)
        low=np.min(np.stack([P[:,b,1]-r for b,r in [(9,.045),(16,.045),(8,.045),(15,.045),(21,.055),(25,.055),(0,.115),(2,.115),(3,.13),(5,.06),(23,.02),(27,.02)]]),0)-fl
        lift=np.maximum(0,-low); lift=gauss(lift[:,None],2.2)[:,0]; mid[:,1]+=lift; toe=toe+np.array([0,1,0])*lift[:,None,None]
    # hips height above the ankle's standing height, in leg lengths
    H=(mid[:,1]-fl-(.072 if m['fbx'] else .095))/leg; J=np.zeros(len(H)); tt=np.arange(len(H))/fps0
    if 'air' in c: a,b=c['air']; u=tt-a; v=G*(b-a)/2; J=np.where((tt>a)&(tt<b),np.maximum(0,v*u-.5*G*u*u) if 'ah' not in c else 4*c['ah']*(u/(b-a))*(1-u/(b-a)),0); H=H-J/leg
    xz=mid[:,[0,2]]
    if c['path']==0: ref=xz[int(round(c['ref']*fps0))] if 'ref' in c else xz.mean(0); path=np.broadcast_to(ref,xz.shape)
    elif c['path']>=9: # cycles: constant speed
        i0,i1=int(round(c['t'][0]*fps0)),min(len(xz)-1,int(round(c['t'][1]*fps0))); k=np.arange(len(xz))-i0; path=xz[i0]+(xz[i1]-xz[i0])*(k/(i1-i0))[:,None] if name=='shuffle' else np.zeros_like(xz); path=path+(xz-path)[i0:i1].mean(0)
    else: path=gauss(xz,c['path']*fps0)
    turn=axis((0,1,0),c['turn']*D2); W=qm(turn[None,None],W); R2=lambda v: np.stack([v[:,0]*np.cos(c['turn']*D2)+v[:,1]*np.sin(c['turn']*D2),-v[:,0]*np.sin(c['turn']*D2)+v[:,1]*np.cos(c['turn']*D2)],1)
    off=R2(xz-path)/leg; pos=np.stack([off[:,0],H,off[:,1]],1); pth=R2(path-path[0]) # metres travelled by the root, for stride information
    # foot contacts from the source: low and slow (or moving with the belt in cycles)
    th=toe[:,:,1]-fl; vel=np.gradient(toe,axis=0)*fps0; sp=np.linalg.norm(vel[:,:,[0,2]],axis=2)
    if name in('run','walk','skip'): con=th<(.045 if name=='run' else .05); con&=vel[:,:,2]<-.2; bs=-np.median(vel[con][:,2]) if con.any() else 0
    elif name=='shuffle': rv=vel[:,:,0]-np.gradient(mid[:,0])[:,None]*fps0; con=(th<.022)&(rv<-.7); bs=2.25
    else: con=(th<.055)&(sp<1.1); bs=0
    # local rotations
    L=np.zeros_like(W); L[:,0]=W[:,0]
    for b in range(1,28): L[:,b]=qm(qc(W[:,PAR[b]]),W[:,b])
    # wrists: the generator over-bends them, keep a natural range
    for b in (9,16):
        q=np.where(L[:,b,3:4]<0,-L[:,b],L[:,b]); an=2*np.arctan2(np.linalg.norm(q[:,:3],axis=1),q[:,3]); lim=np.radians(22); na=np.where(an>lim,lim+np.radians(20)*np.tanh((an-lim)/np.radians(45)),an); ax=q[:,:3]/np.maximum(1e-6,np.linalg.norm(q[:,:3],axis=1,keepdims=True)); L[:,b]=np.concatenate([ax*np.sin(na/2)[:,None],np.cos(na/2)[:,None]],1)
    # finger curl
    cur=np.zeros((len(W),4))
    if m['fbx']:
        for k,(b,s) in enumerate([(10,1),(11,1),(17,-1),(18,-1)]): d=qr(L[:,b],np.array([s,0,0.])); cur[:,k]=np.clip(np.degrees(np.arctan2(-d[:,1],s*d[:,0])),-25,110)
        cur=gauss(cur,1.5)
        if c.get('fist'): cur=np.maximum(cur,c['fist']*78)
    else: cur[:]=c.get('cu',.35)*78
    # resample
    fo=c.get('fps',30); t0,t1=c['t']; n=int(round((t1-t0)*fo))+(0 if c.get('cyc') else 1); ii=(t0+np.arange(n)/fo)*fps0
    if c.get('cyc'): n=max(12,n); ii=(t0+np.arange(n)*(t1-t0)/n)*fps0; fo=n/(t1-t0)
    LL=sample(L,ii,True); PP=sample(pos,ii,False); CC=sample(con.astype(float),ii,False)>.5; CU=sample(cur,ii,False); PT=sample(pth,ii,False)
    if c.get('loop',0)>0: # cross-fade the tail into the head so the loop has no seam
        k=int(round(c['loop']*fo)); w=(np.arange(k)+1)/(k+1); w=w*w*(3-2*w); N=n-k
        for i in range(k): LL[N+i]=sl(LL[N+i][None],LL[i][None],w[i])[0]; PP[N+i]=PP[N+i]*(1-w[i])+PP[i]*w[i]; CU[N+i]=CU[N+i]*(1-w[i])+CU[i]*w[i]
        LL=np.concatenate([LL[k:N],LL[N:]]); PP=np.concatenate([PP[k:N],PP[N:]]); CU=np.concatenate([CU[k:N],CU[N:]]); CC=np.concatenate([CC[k:N],CC[N:]]); PT=PT[k:]; n=len(LL)
    q=LL[:,MAIN]; q=np.where(q[...,3:4]<0,-q,q); Q=np.round(q[...,:3]*32767).astype('<i2'); PQ=np.round(np.clip(PP,-3.9,3.9)*8192).astype('<i2'); CB=(CC[:,0]*1+CC[:,1]*2).astype('u1'); CUb=np.clip(np.round(CU+30),0,255).astype('u1')
    raw=Q.tobytes()+PQ.tobytes()+CUb.tobytes()+CB.tobytes(); raw+=b'\0'*((-len(raw))%4)
    loop=bool(c.get('loop',0)>0 or c.get('cyc')); head[name]=dict(o=len(blob),n=n,fps=round(fo,4),loop=int(loop),m={k:round(v-t0,4) for k,v in c.get('m',{}).items()})
    if bs: head[name]['v']=round(float(bs),3)
    if name in('spike','jserve','slidehit','slide','roll'): head[name]['path']=[[round(float(x),2) for x in PT[i]] for i in range(0,n,3)]
    blob+=raw; print(f"{name:9s} n {n:3d} fps {fo:5.1f} floor {fl:.3f} H {PP[:,1].min():.2f}..{PP[:,1].max():.2f} off {np.abs(PP[:,[0,2]]).max():.2f} contacts L{CC[:,0].mean():.2f} R{CC[:,1].mean():.2f} v {head[name].get('v')} {head[name]['m']}")
out={'bones':MAIN,'clips':head,'data':base64.b64encode(blob).decode()}
json.dump(out,open('game/assets/motion.json','w'),separators=(',',':')); print('bytes',len(blob),'json',len(json.dumps(out)))
