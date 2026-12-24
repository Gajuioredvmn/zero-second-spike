# tune the mix of each court sound against an audio tagger that has heard real gyms
import sys, tag, json; import sfx; from sfx import *
rs=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 1)
def ctx(x,dry=.0): b=buf(1.6); put(b,x,.25); return b
def sc(x,good,bad):
    d=dict(tag.tag(ctx(x),44100,'ced',60)); e=dict(tag.tag(ctx(x),44100,'zip',60)); f=lambda D:sum(w*D.get(k,0) for k,w in good.items())-sum(w*D.get(k,0) for k,w in bad.items()); return .5*f(d)+.5*f(e),d
HIT={'Slap, smack':3,'Whack, thwack':3,'Thump, thud':2,'Basketball bounce':3,'Bouncing':1.5,'Smash, crash':1,'Bang':.5,'Whip':.7,'Clapping':.2}; NO={'Music':.7,'Drum':.7,'Bass drum':.6,'Drum machine':.7,'Musical instrument':.6,'Percussion':.6,'Electronic music':.6,'Synthesizer':.6,'Snare drum':.4,'Drum kit':.5,'Sampler':.4,'Wood block':.5}
U=lambda a,b: float(rs.uniform(a,b)); LG=lambda a,b: float(np.exp(rs.uniform(np.log(a),np.log(b))))
def hitmix(p,dur=1.):
    b=buf(dur); put(b,smp(SLAP[0],p['sls'],.10),0,p['sl']); put(b,smp(SOLO[-1],p['cs'],.09),.0006,p['c1']); put(b,smp(SOLO[1],p['cs']-3,.10),.002,p['c2']); put(b,BALL(p['bk'],p['bf'],1.),.0004,p['ball']); put(b,cut(smp(FD[0],p['fs'],.2),p['fd'],.05),0,p['fg']); put(b,cut(smp(CAJ[0],p['js'],.2),p['jd'],.05),0,p['jg']); put(b,noise(.06,p['nl'],p['nh'],.0006,p['nd']),0,p['ng']); put(b,smp(KIK[-1],p['ks'],.2,.1),0,p['kg']); b=drive(nm(b),p['dr']); b=peak(b,p['pf'],p['pg'],.9); 
    if p['lp']<15000: b=flt(b,'lowpass',p['lp'])
    return fin(b,p['wet'],p['room'])
def rnd(kind):
    p=dict(sls=U(-9,2),sl=LG(.05,1.2),cs=U(-9,1),c1=LG(.05,1.2),c2=LG(.05,1.),bk=U(.5,1.4),bf=U(.75,1.25),ball=LG(.1,1.1),fs=U(-4,6),fd=U(.05,.2),fg=LG(.02,.7),js=U(-4,5),jd=U(.06,.2),jg=LG(.05,1.),nl=LG(200,2500),nh=LG(3500,12000),nd=LG(.005,.03),ng=LG(.03,.6),ks=U(-3,5),kg=LG(.02,.9),dr=U(1.2,4),pf=LG(700,3200),pg=U(-2,5),lp=20000.,wet=U(.05,.24),room=U(.05,.35))
    if kind=='bump': p.update(sl=LG(.02,.25),c1=LG(.02,.3),c2=LG(.02,.3),ball=LG(.3,1.1),ng=LG(.02,.2),lp=LG(2500,9000))
    if kind=='floor': p.update(kg=LG(.2,1.1),jg=LG(.3,1.1),bf=U(.7,1.),fd=U(.1,.24),jd=U(.1,.28),wet=U(.12,.3))
    return p
def mutate(p,q,k=.25): return {a:(p[a]*(1-k)+q[a]*k if rs.random()<.6 else p[a]) for a in p}
def run(kind,n=90):
    best=(-9,None,None)
    for i in range(n):
        q=rnd(kind); p=q if i<n*.55 or best[1] is None else mutate(best[1],q,.35); s,d=sc(hitmix(p),HIT,NO)
        if s>best[0]: best=(s,p,d)
    top=sorted(best[2].items(),key=lambda z:-z[1])[:7]; print(kind,round(best[0],2),[(a,round(b,2)) for a,b in top],flush=True); return {k:round(v,4) for k,v in best[1].items()}
if __name__=='__main__':
    out={k:run(k,int(sys.argv[1])) for k in ('spike','bump','floor','block')}; json.dump(out,open('/tmp/snd/opt_hit.json','w'))
