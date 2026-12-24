import tag, json, sys; from opt2 import *
rs=np.random.default_rng(8); GY=hall(1.9,.012,5800,9)
W={'Slap, smack':3,'Whack, thwack':3,'Thump, thud':1.2,'Basketball bounce':3,'Smash, crash':.6,'Bouncing':1.5,'Hands':.6}
B={'Music':1,'Drum':1,'Knock':.8,'Wood block':1,'Door':.8,'Percussion':.8,'Hammer':.6,'Gunshot, gunfire':.7,'Explosion':.4,'Tap':.5,'Bass drum':.6,'Snare drum':.8,'Drum machine':1,'Fireworks':.6,'Firecracker':.6,'Machine gun':.8,'Musical instrument':.7,'Clip-clop':1,'Horse':.6}
def mk(p,kind,i): return ballhit(p['f']*(1+.05*(i-1)),p['k'],p['tc'],p['sl'],p['sf'],p['sd'],p['cl'],p['cs'],p['lo'],p['g'],p['wood'] if kind=='floor' else 0,i)
def ev(p,kind):
    b=buf(3.6); 
    for i,(t,a) in enumerate(((.25,1),(1.25,.85),(2.45,1))): put(b,mk(p,kind,i),t,.8*a)
    x=rev(b,GY,p['wet']); d=dict(tag.tag(x,44100,'ced',90)); e=dict(tag.tag(x,44100,'zip',90)); f=lambda D:sum(w*D.get(k,0) for k,w in W.items())-sum(w*D.get(k,0) for k,w in B.items()); return .6*f(d)+.4*f(e),d
out={}
for kind,N in (('spike',150),('bump',110),('floor',110)):
    best=(-9,)
    for i in range(N):
        q=dict(f=LG(110,420),k=LG(.4,2.),tc=LG(.002,.014),sl=LG(.05,1.4),sf=LG(800,4500),sd=LG(.003,.04),cl=LG(.03,1.4),cs=U(-12,4),lo=LG(.1,1.4),g=U(1.1,4.5),wood=LG(.2,1.4),wet=LG(.06,.5))
        if kind=='bump': q.update(sl=LG(.02,.4),cl=LG(.02,.35),f=LG(110,300))
        p=q if i<N*.4 else {a:(best[1][a]*.55+q[a]*.45 if rs.random()<.45 else best[1][a]) for a in q}; s,d=ev(p,kind)
        if s>best[0]: best=(s,p,d)
    print(kind,round(best[0],2),[(a,round(b,2)) for a,b in sorted(best[2].items(),key=lambda z:-z[1])[:8]],flush=True); out[kind]={k:round(v,4) for k,v in best[1].items()}
json.dump(out,open('/tmp/snd/opt_ball.json','w')); print(json.dumps(out))
