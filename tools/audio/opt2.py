# second pass: tune hits, shoes and room together, judged on a whole simulated rally
import sys, tag, json; from sfx import *
rs=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 2)
U=lambda a,b: float(rs.uniform(a,b)); LG=lambda a,b: float(np.exp(rs.uniform(np.log(a),np.log(b))))
def pulse(tc): n=int(tc*SR); y=np.sin(np.pi*np.arange(n)/n)**1.5; y=np.concatenate([y,-.35*np.sin(np.pi*np.arange(2*n)/(2*n))]); return np.repeat(y[:,None],2,1).astype(np.float32)
def ballhit(f,k,tc,sl,sf,sd,cl,cs,lo=.6,g=2.,wood=0.,seed=0):
    r=np.random.default_rng(seed); b=buf(.6); fr=np.array([1.,1.53,2.05,2.72,3.4,4.3])*f; put(b,modes(fr,np.array([1.,.7,.5,.34,.22,.14]),np.array([.085,.07,.055,.045,.035,.028])*k,.4,.8),0,.8); put(b,flt(pulse(tc),'lowpass',900),0,lo)
    n=int(.12*SR); t=np.arange(n)/SR; z=r.standard_normal((n,2)); z=flt(flt(z,'highpass',sf*.55),'lowpass',min(16000,sf*2.4)); z=nm(z)*(np.minimum(1,t/.0005)*np.exp(-t/sd))[:,None]; put(b,z.astype(np.float32),0,sl); put(b,smp(SOLO[-1],cs,.08),.0003,cl)
    if wood: put(b,modes([78,131,214,365],[1.,.65,.4,.2],[.22,.15,.10,.06],.5,1.2),0,wood)
    return drive(nm(b),g)
def sq(d,f0,f1,h,am,nz,seed=0):
    r=np.random.default_rng(seed); n=int(d*SR); u=np.linspace(0,1,n); j=np.cumsum(r.standard_normal(n)); j=j-np.linspace(j[0],j[-1],n); j/=np.abs(j).max()+1e-9; f=f0*(f1/f0)**u*(1+.03*j); ph=2*np.pi*np.cumsum(f)/SR; y=sum(np.sin(ph*k+k)/k**h for k in range(1,7)); y=y*(1+am*r.standard_normal(n)); e=np.minimum(1,u/.12)*np.minimum(1,(1-u)/.25); y=(y+nz*r.standard_normal(n))*e; y=np.repeat(y[:,None],2,1).astype(np.float32); return nm(flt(y,'bandpass',[900,9500]))
P0=dict(f=U,)
def rnd(): return dict(f=LG(130,330),k=LG(.5,1.8),tc=LG(.003,.012),sl=LG(.1,1.2),sf=LG(1000,3800),sd=LG(.004,.025),cl=LG(.05,1.),cs=U(-9,3),lo=LG(.2,1.),g=U(1.2,3.5),bsl=LG(.05,.5),bf=U(.75,1.05),wood=LG(.2,1.2),rt=U(1.,2.8),br=LG(2500,8000),wet=LG(.08,.7),sqg=LG(.08,.8),sqf=LG(1200,2900),sqd=LG(.06,.22),sqh=U(.7,2.),sqam=U(0,.8),sqnz=LG(.05,.8),stg=LG(.05,.5),hiss=LG(.0005,.01))
def parts(p):
    D={}; 
    for i in range(3): D[f'sp{i}']=ballhit(p['f']*(1+.05*(i-1)),p['k'],p['tc'],p['sl'],p['sf'],p['sd'],p['cl'],p['cs'],p['lo'],p['g'],0,i); D[f'bu{i}']=ballhit(p['f']*p['bf']*(1+.05*(i-1)),p['k'],p['tc']*1.5,p['bsl'],p['sf']*.7,p['sd'],p['cl']*.2,p['cs']-3,p['lo'],1.6,0,i+5); D[f'fl{i}']=ballhit(p['f']*.95,p['k'],p['tc'],p['sl']*.7,p['sf']*.8,p['sd'],p['cl']*.5,p['cs']-3,p['lo'],2.2,p['wood'],i+9)
    for i in range(6): D[f'sq{i}']=sq(p['sqd']*[1,1.4,.7,1.8,1.1,.9][i],p['sqf']*[1,1.2,.85,1.05,1.35,.75][i],p['sqf']*[1,1.2,.85,1.05,1.35,.75][i]*[1.3,.85,1.2,1.45,.8,1.15][i],p['sqh'],p['sqam'],p['sqnz'],i)
    return D
def scene(p,D):
    b=buf(6.5); r=np.random.default_rng(4)
    put(b,D['bu0'],.2,.5); put(b,D['bu1'],1.25,.22); put(b,D['sp0'],2.3,1.); put(b,D['fl0'],2.62,.9); [put(b,D['fl1'],2.62+a,g) for a,g in ((.62,.5),(1.12,.34),(1.52,.24),(1.84,.17),(2.1,.12))]; put(b,D['bu2'],5.,.55); put(b,D['sp2'],6.,.9)
    for t,k in ((.0,0),(.55,1),(.95,3),(1.7,2),(2.0,4),(3.3,5),(4.6,1),(5.4,0)): put(b,D[f'sq{k}'],t,p['sqg'],r.uniform(-.6,.6))
    for i in range(22): put(b,OUT[f'step_{i%4}'],.1+i*.27+r.uniform(-.05,.05),p['stg'],r.uniform(-.6,.6))
    b=b+r.standard_normal(b.shape).astype(np.float32)*p['hiss']; return rev(b,hall(p['rt'],.012,p['br'],9),p['wet'])
GOOD={'Basketball bounce':4,'Bouncing':2,'Squeak':2.5,'Slap, smack':2,'Whack, thwack':2,'Thump, thud':1,'Run':.5,'Walk, footsteps':.3}; BAD={'Music':1.,'Drum':1,'Knock':.6,'Door':.7,'Wood block':.8,'Percussion':.6,'Musical instrument':.6,'Drum machine':.8,'Slam':.3,'Hammer':.5,'Synthesizer':.6,'Whistle':.6,'Whistling':.6,'Bird':.8,'Squawk':.6,'Electronic music':.6,'Video game music':.8,'Bass drum':.5,'Snare drum':.5,'Tap':.2,'Typing':.4}
def sc(x): 
    d=dict(tag.tag(x,44100,'ced',80)); e=dict(tag.tag(x,44100,'zip',80)); f=lambda D:sum(w*D.get(k,0) for k,w in GOOD.items())-sum(w*D.get(k,0) for k,w in BAD.items()); return .5*(f(d)+f(e)),d,e
if __name__=='__main__':
    best=(-9,)
    N=int(sys.argv[1])
    for i in range(N):
        q=rnd(); p=q
        if i>N*.4 and rs.random()<.9: k=.5 if i<N*.7 else .25; p={a:(best[1][a]*(1-k)+q[a]*k if rs.random()<.4 else best[1][a]) for a in q}
        s,d,e=sc(scene(p,parts(p)))
        if s>best[0]: best=(s,p,d,e); print(i,round(s,2),[(a,round(b,2)) for a,b in sorted(d.items(),key=lambda z:-z[1])[:5]],[(a,round(b,2)) for a,b in sorted(e.items(),key=lambda z:-z[1])[:4]],flush=True)
    json.dump({k:round(v,5) for k,v in best[1].items()},open('/tmp/snd/opt_scene.json','w')); print(json.dumps({k:round(v,4) for k,v in best[1].items()}))
