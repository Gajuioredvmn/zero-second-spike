# Court sounds, built from recorded hits (claps, slapstick, cajon, frame drum, toms, bass drums, cymbals) plus modelled ball ring, shoes and whistle
from base import *
C=S+'VCSL/Membranophones/Struck Membranophones/'; I=S+'VCSL/Idiophones/Struck Idiophones/'
g1=lambda p: sorted(glob.glob(p))
SOLO=g1(I+'Claps/SoloClap*.wav'); SLAP=g1(I+'Slapstick/slapstick_rr*.wav'); CAJ=g1(I+'Cajon/*fff*.wav'); CAJP=g1(I+'Cajon/*hit1_f_*.wav')+g1(I+'Cajon/*hit3_p_*.wav'); FD=g1(C+'Frame Drum/HDrumL_HitMuted_v3*.wav'); FDS=g1(C+'Frame Drum/HDrumS_Hit*.wav'); TH=g1(C+'Tom 1/Mallet/*HitM_v3*.wav'); TL=g1(C+'Tom 2/Mallet/*HitM_v3*.wav'); BD=g1(C+'Bass Drum 1/*v7*.wav'); OD=g1(C+'Bass Drum 2/bassdrum_hit_f*.wav'); CY=g1(I+'Clash Cymbals 1/*crash1_f*.wav'); CYS=g1(I+'Clash Cymbals 1/*short*.wav'); WB=g1(I+'Woodblock/*_f_*.wav')+g1(I+'Woodblock/*vl2*.wav'); GL=g1(I+'Glockenspiel/glock_loud*.wav'); GONG=g1(I+'Gong 1/gong_fff.wav'); SUS=g1(I+'Suspended Cymbal 1/*.wav'); KIK=g1(S+'SMDrums/**/Kik_Stereo/**/*.wav') or sorted(glob.glob(S+'SMDrums/**/Kik_Stereo/**/*.wav',recursive=True)); CR=[f for f in sorted(glob.glob(S+'SMDrums/**/*.wav',recursive=True)) if 'Crash 16' in f or 'Crash 17' in f]
R=np.random.default_rng(21)
def nm(x): return x/(np.abs(x).max()+1e-9)
def buf(sec): return np.zeros((int(sec*SR),2),np.float32)
def smp(f,semi=0,dur=None,rel=.04): x=repitch(nm(load(f)),semi); return cut(x,dur,rel) if dur else x
def modes(fr,am,t60,dur=.4,drop=0.): # ball / wood resonances
    t=np.arange(int(dur*SR))/SR; y=sum(a*np.sin(2*np.pi*(f*t+(f*drop*.02)*(1-np.exp(-t/.02)))+R.random()*.6)*np.exp(-6.9*t/d) for f,a,d in zip(fr,am,t60)); y*=np.minimum(1,t/.0006); return np.repeat(y[:,None],2,1).astype(np.float32)
def noise(dur,lo=None,hi=None,a=.001,d=.05,sh=1.): 
    n=int(dur*SR); t=np.arange(n)/SR; x=R.standard_normal((n,2)).astype(np.float32); 
    if lo: x=flt(x,'highpass',lo)
    if hi: x=flt(x,'lowpass',hi)
    return x*(np.minimum(1,t/a)*np.exp(-(np.maximum(0,t-a)/d)**sh))[:,None].astype(np.float32)
def sweep(dur,f0,f1,q=1.4,curve=1.,env=None): # moving band of noise
    n=int(dur*SR); x=R.standard_normal(n); N=1024; H=256; W=np.hanning(N); fr=np.fft.rfftfreq(N,1/SR); y=np.zeros(n+N); 
    for i in range(0,n-N,H): u=(i/(n-N))**curve; fc=f0*(f1/f0)**u; X=np.fft.rfft(x[i:i+N]*W); X*=np.exp(-.5*(np.log2(np.maximum(fr,1)/fc)*q*1.6)**2); y[i:i+N]+=np.fft.irfft(X)*W
    y=y[:n]; y/=np.abs(y).max()+1e-9; t=np.linspace(0,1,n); e=env(t) if env else np.sin(np.pi*t)**1.5; return np.repeat((y*e)[:,None],2,1).astype(np.float32)
def drive(x,g): return np.tanh(x*g)/np.tanh(g)
GYM=hall(1.9,.012,5800,9); ROOM=hall(.45,.006,7000,10)
def fin(x,wet=.10,room=.12,pk=.92,hp=45): x=flt(x,'highpass',hp); x=rev(np.concatenate([x,buf(.7)]),ROOM,room); x=rev(x,GYM,wet); return tail(nm(x)*pk)
def tail(x,th=.0018): m=np.abs(x).max(1); i=np.where(m>th*m.max())[0]; e=min(len(x),i[-1]+400); return fade(x[:e],.0004,min(.12,e/SR*.3))
PB={"spike": {"f": 219.164, "k": 0.4452, "tc": 0.0096, "sl": 1.0082, "sf": 2476.0183, "sd": 0.0059, "cl": 0.845, "cs": -6.283, "lo": 0.8267, "g": 3.9484, "wood": 0.5825, "wet": 0.3484}, "bump": {"f": 286.784, "k": 0.9691, "tc": 0.004, "sl": 0.1065, "sf": 1712.6866, "sd": 0.0093, "cl": 0.0282, "cs": -3.0343, "lo": 0.9837, "g": 2.3781, "wood": 0.4231, "wet": 0.3518}, "floor": {"f": 326.04, "k": 0.7037, "tc": 0.0109, "sl": 1.083, "sf": 2059.308, "sd": 0.0069, "cl": 0.7061, "cs": -4.4959, "lo": 0.573, "g": 2.6394, "wood": 0.5973, "wet": 0.3729}}
def pulse(tc): n=int(tc*SR); y=np.sin(np.pi*np.arange(n)/n)**1.5; y=np.concatenate([y,-.35*np.sin(np.pi*np.arange(2*n)/(2*n))]); return np.repeat(y[:,None],2,1).astype(np.float32)
def ballhit(kind,i=1,f=None,hard=1.,g=None): # contact pulse + shell modes + leather slap
    p=PB[kind]; r=np.random.default_rng(i*7+len(kind)); b=buf(.7); fr=np.array([1.,1.53,2.05,2.72,3.4,4.3])*p['f']*(f or 1.)*(1+.05*(i%3-1)); put(b,modes(fr,np.array([1.,.7,.5,.34,.22,.14]),np.array([.085,.07,.055,.045,.035,.028])*p['k'],.4,.8),0,.8); put(b,flt(pulse(p['tc']),'lowpass',900),0,p['lo'])
    n=int(.12*SR); t=np.arange(n)/SR; z=r.standard_normal((n,2)); z=flt(flt(z,'highpass',p['sf']*.55),'lowpass',min(16000,p['sf']*2.4)); z=nm(z)*(np.minimum(1,t/.0005)*np.exp(-t/p['sd']))[:,None]; put(b,z.astype(np.float32),0,p['sl']*hard); put(b,smp(SOLO[-1 if i%2 else 1],p['cs']+(i%3-1)*.8,.08),.0003,p['cl']*hard)
    if kind=='floor': put(b,modes([78,131,214,365],[1.,.65,.4,.2],[.22,.15,.10,.06],.5,1.2),0,p['wood'])
    return drive(nm(b),g or p['g'])
SQ=dict(d=.07,f=1325,r=1.40,h=6.26,am=.627,nz=.046,bu=.4825,bw=4.79)
def squeak(i): # stick-slip: pulses whose rate is the squeak pitch, ringing the sole and the varnished floor
    p=SQ; r=np.random.default_rng(40+i); d=p['d']*[1,.62,1.5,.85,1.9,1.15,.7,1.3][i]; f0=p['f']*[1,1.2,.9,1.35,1.05,.82,1.5,1.12][i]; f1=f0*p['r']**[1,-1,1,1,-1,.6,-.7,1.2][i]; n=int(d*SR); u=np.linspace(0,1,n); j=np.cumsum(r.standard_normal(n)); j=j-np.linspace(j[0],j[-1],n); j/=np.abs(j).max()+1e-9; f=f0*(f1/f0)**(u**.8)*(1+.04*j); ph=(np.cumsum(f)/SR)%1; y=np.exp(-ph*p['h']); y=(y-y.mean())*(1+p['am']*r.standard_normal(n)); g=(1-p['bu'])+p['bu']*(.5+.5*np.sign(np.sin(2*np.pi*(28+20*r.random())*u*d+r.random()*6))); e=np.minimum(1,u/.08)*np.minimum(1,(1-u)/.2); y=(y+p['nz']*r.standard_normal(n))*e*g; y=np.repeat(y[:,None],2,1).astype(np.float32); y=peak(y,f0*1.02,8,p['bw']); y=peak(y,f0*2.1,5,p['bw']); return nm(flt(y,'bandpass',[700,10000]))
import subprocess
def ext(k): 
    w=f'/tmp/snd/ext/{k}.wav'
    if not os.path.exists(w): subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'/tmp/snd/ext/soundfx/soundfx.d/{k}.mp3','-ar','44100','-ac','2',w])
    return w
PU=[ext(k) for k in ('punch1','punch2','punch3')]
BALL=lambda k=1.,f=1.,dr=.6: modes([188*f,372*f,565*f,842*f,1210*f],[1.,.55,.42,.25,.14],[.10*k,.075*k,.06*k,.045*k,.03*k],.35,dr)
OUT={}
def reg(name,x,g=1.): OUT[name]=(x*g).astype(np.float32)
KIT='/tmp/snd/ext/n/sfx-brain-kit/package/audio/'
def kit(n): f=glob.glob(KIT+'*/'+n+'.wav')[0]; x=nm(load(f)); return x
def air(x,k=.35): # these are 22 kHz recordings: give them back a little sparkle
    e=np.abs(x).max(1); from scipy.ndimage import uniform_filter1d as uf; e=uf(e,400)[:,None]; return x+flt(R.standard_normal(x.shape).astype(np.float32),'highpass',7000)*e*k
def spike(tier,v):
    b=buf(1.6); put(b,ballhit('spike',v,1.+.03*tier,1.+.12*tier),0,1.); put(b,smp(PU[0],-3+(v-1)*.8,.5,.2),0,[.30,.5,.7][tier]); put(b,smp(PU[1],(v-1)*.9,.25,.1),0,.35)
    if tier>0: put(b,smp(BD[v%2],-2,.45,.2),0,.55); put(b,smp(KIK[-1],0,.3,.1),0,.6); put(b,smp(SLAP[v%3],-6,.09),.0004,.35)
    if tier>1: put(b,smp(OD[0],4,.9,.5),0,.8); put(b,smp(CYS[v%len(CYS)],-2,.6,.3),.004,.14); t=np.arange(int(.7*SR))/SR; sub=np.sin(2*np.pi*(38*t+30*.10*(1-np.exp(-t/.10))))*np.exp(-t/.20); put(b,np.repeat(sub[:,None],2,1).astype(np.float32),0,.7)
    b=drive(nm(b),2.2+.8*tier); b=peak(b,2100,2.5,.9); return fin(b,.20+.05*tier,.14)
for t in range(3):
    for v in range(3): reg(f'spike{t}_{v}',spike(t,v),[.82,.95,1.][t])
for v in range(4): # forearm pass: a dull, round knock
    b=buf(.6); put(b,ballhit('bump',v,.80+.02*v,.8),0,1.); put(b,smp(PU[1],-2+v*.7,.16,.08),0,.28); reg(f'bump_{v}',fin(flt(nm(b),'lowpass',4600),.16,.12),.60)
for v in range(3): # hard dig
    b=buf(.8); put(b,ballhit('bump',v,.86+.03*v,1.6,3.),0,1.); put(b,smp(PU[0],-1+v*.8,.3,.1),0,.45); put(b,smp(PU[1],v,.2,.1),0,.4); put(b,smp(KIK[-2],0,.22,.1),0,.4); reg(f'dig_{v}',fin(drive(nm(b),2.),.20,.14),.86)
for v in range(4): # fingertip set: light and quick
    b=buf(.4); f=1.32+.05*v; put(b,modes([265*f,540*f,890*f,1420*f],[.9,.6,.35,.2],[.055,.045,.035,.022],.2,.3),0,.9); put(b,noise(.03,900,6500,.002,.007),0,.18); put(b,noise(.03,900,5200,.002,.006),.007,.10); reg(f'set_{v}',fin(b,.05,.12,hp=140),.36)
for v in range(3): # block: two hands, then the net shakes
    b=buf(1.); put(b,ballhit('spike',v,.95),0,.9); put(b,ballhit('spike',v+1,.88,.7),.011+.003*v,.6); put(b,smp(PU[0],-1+v*.6,.4,.15),0,.6); put(b,smp(BD[v%2],0,.4,.2),0,.45); n=noise(.35,900,5200,.01,.10); n*= (1+.7*np.sin(2*np.pi*23*np.arange(len(n))/SR))[:,None]; put(b,n,.02,.10); reg(f'block_{v}',fin(drive(nm(b),2.4),.22,.14),.95)
b=buf(2.2); put(b,OUT['block_0'],0,1.); put(b,smp(OD[-1],2,1.4,.8),0,.9); put(b,smp(KIK[-1],-1,.3,.1),0,.9); put(b,smp(CYS[0],-3,.9,.5),.006,.22); put(b,OUT['block_2'],.10,.35); reg('stuff',fin(drive(nm(b),2.2),.16,.1),1.)
for v in range(3): # the ball slams into the floor
    b=buf(1.2); put(b,ballhit('floor',v,.72,1.1),0,1.); put(b,modes([72+4*v,118,190],[1.,.6,.35],[.24,.17,.11],.6,1.4),0,.6); put(b,smp(PU[0],-4+v*.6,.5,.2),0,.55); put(b,smp(BD[v%2],-3,.5,.25),0,.55); reg(f'floor_{v}',fin(drive(nm(b),2.2),.26,.16),.95)
for v in range(3): b=buf(.7); put(b,ballhit('floor',v,.70+.04*v,.45,1.4),0,1.); reg(f'bounce_{v}',fin(flt(nm(b),'lowpass',5200),.22,.14),.50)
for v in range(2): # net cord
    b=buf(.9); n=int(.42*SR); t=np.arange(n)/SR; x=sweep(.42,2600,900,1.1); x*=(.6+.4*np.sin(2*np.pi*(31-9*v)*t))[:,None]; put(b,x,0,.8); put(b,modes([1720,2510,3380],[.3,.2,.12],[.25,.18,.12],.4),.012,.12); put(b,modes([96,150],[.5,.3],[.12,.08],.3),0,.35); reg(f'net_{v}',fin(b,.10,.12,hp=80),.6)
for v in range(8): reg(f'squeak_{v}',fin(np.concatenate([squeak(v),buf(.3)]),.12,.10,hp=500),.30)
for v in range(4): b=buf(.3); put(b,modes([84+7*v,142,230],[1.,.5,.25],[.09,.06,.04],.2,.8),0,.8); put(b,noise(.05,300,2600,.002,.012),0,.35); put(b,smp(CAJP[v%len(CAJP)],-2,.09),0,.35); reg(f'step_{v}',fin(b,.10,.16),.30)
for v in range(2): b=buf(.6); put(b,OUT[f'step_{v}'],0,1.3); put(b,OUT[f'step_{v+1}'],.055,1.6); put(b,smp(CAJ[v],-2,.18),.055,.65); put(b,OUT[f'squeak_{v*2}'],.02,.7); reg(f'jump_{v}',fin(b,.10,.1),.62)
for v in range(2): b=buf(.6); put(b,smp(CAJ[v],-4,.2),0,.7); put(b,modes([72,120],[1.,.5],[.16,.1],.3,.7),0,.8); put(b,OUT[f'step_{v}'],.035,1.2); reg(f'land_{v}',fin(b,.10,.14),.50)
reg('dive',fin((lambda b:(put(b,smp(CAJ[0],-5,.24),0,.8),put(b,modes([66,108,170],[1.,.6,.3],[.2,.14,.1],.4,.6),0,.8),put(b,air(kit('swish-hard')),.02,.35),put(b,OUT['squeak_3'],.10,.6),b)[-1])(buf(1.)),.12,.14),.70)
reg('whoosh_0',fin(air(kit('whoosh-fast-hard')),.06,.05,hp=90),.50); reg('whoosh_1',fin(air(kit('whoosh-medium-medium')),.06,.05,hp=90),.50); reg('whoosh_2',fin(air(kit('whoosh-medium-hard')),.08,.05,hp=70),.62); reg('swish_0',fin(air(kit('swish-medium')),.05,.05,hp=200),.34); reg('swish_1',fin(air(kit('swish-hard')),.05,.05,hp=200),.38)
WH=dict(a=.0201,rl=.0398,pr=28.67,pp=.545,s=1.0338,g2=.19,h=.179,f=2642.,fm=.0149,am=.62,nz=.08,wet=.155)
def whistle(d,v=0): # pea whistle: close tones chopped by the rolling pea, breath on top
    p=WH; n=int(d*SR); t=np.arange(n)/SR; r=np.random.default_rng(v); e=np.minimum(1,t/p['a'])*np.minimum(1,np.maximum(0,d-t)/p['rl']); w=np.cumsum(r.standard_normal(n)); w=w/np.abs(w).max(); rate=p['pr']*(1+.12*np.sin(2*np.pi*1.7*t+v)+.15*w); pea=(.5+.5*np.sin(2*np.pi*np.cumsum(rate)/SR))**p['pp']; bend=1-.05*np.exp(-t/.02)-.03*np.maximum(0,(t-(d-.06))/.06); y=0
    for f,a in ((1.,.8),(p['s'],p['g2']),(p['s']**2,.3*p['g2']),(2.,p['h']),(1+p['s'],p['h']*.8)): y=y+a*np.sin(2*np.pi*np.cumsum(p['f']*f*bend*(1+p['fm']*(pea-.5)))/SR)
    y=y*((1-p['am'])+p['am']*pea)*e; nz=r.standard_normal(n)*e*(.4+.6*pea); y=np.repeat(y[:,None],2,1).astype(np.float32); z=np.repeat(nz[:,None],2,1).astype(np.float32); z=peak(flt(z,'bandpass',[p['f']*.7,p['f']*1.6]),p['f'],8,2.); y=nm(y)+nm(z)*p['nz']; return fin(np.concatenate([flt(y,'bandpass',[1200,10000]),buf(.9)]),p['wet'],.12,hp=1000)
reg('whistle_s',whistle(.34),.55); reg('whistle_l',whistle(.95,1),.58); b=buf(2.6); put(b,whistle(.24),0); put(b,whistle(.24,2),.34); put(b,whistle(1.0,1),.68); reg('whistle_e',tail(nm(b)*.92),.60)
# timing feedback: real glockenspiel
def gl(m,dur=1.1): 
    fs=[f for f in GL if '_C6_' in f or '_G#6_' in f or '_C7_' in f or '_C5_' in f]; nom={'C5':84,'C6':96,'G#6':104,'C7':108}; f=min(fs,key=lambda q:abs(nom[re.search(r'loud_([A-G]#?\d)',q)[1]]-m)); return cut(repitch(nm(load(f)),m-nom[re.search(r'loud_([A-G]#?\d)',f)[1]]),dur,.4)
def chime(ns,gap=.045,g=.8,extra=None): b=buf(2.); [put(b,gl(m),i*gap,g*(1-.08*i),(-.4+.8*i/max(1,len(ns)-1)) if len(ns)>1 else 0) for i,m in enumerate(ns)]; extra and extra(b); return fin(b,.16,.05,hp=350)
reg('perfect',chime([88,95,100],.040,.8,lambda b:(put(b,modes([1318.5,2637,3951],[.5,.35,.2],[.5,.4,.3],.8),0,.35),put(b,noise(.25,6000,14000,.004,.07),0,.05))),.58); reg('good',chime([88,91],.045,.6),.36); reg('okay',fin((lambda b:(put(b,smp(WB[0],0,.12),0,.8),b)[-1])(buf(.4)),.06,.1),.30); reg('bad',fin((lambda b:(put(b,smp(WB[0],-9,.16),0,.8),put(b,smp(WB[0],-12,.18),.09,.7),b)[-1])(buf(.6)),.06,.1),.34)
for i,ns in enumerate(([76,83],[79,86],[83,90,95])): # recv, set, jump: the chain climbs
    b=buf(1.6); [put(b,gl(m+12,.9),0,.55) for m in ns]; put(b,smp(TH[0],i*2-1,.5,.2),0,.7); put(b,smp(SOLO[-1],0,.1),0,.4); put(b,noise(.3,4000,12000,.05,.08),0,.05*(i+1)); reg(f'chain_{i+1}',fin(b,.14,.1),.50+.08*i)
def rv(x): return x[::-1].copy()
cr=smp(CR[-1],-2,1.0,.4)
b=buf(1.5); x=air(kit('riser-1s-strong'),.25); put(b,x,0,.9); put(b,fade(rv(cr),.05,.004),max(0,len(x)/SR-len(cr)/SR),.4); reg('riser',fin(b,.10,.05,hp=70),.62)
b=buf(1.8); t=np.arange(int(1.3*SR))/SR; f=150*np.exp(-t/.16)+34; dn=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.42); put(b,np.repeat(dn[:,None],2,1).astype(np.float32),0,.85); put(b,air(kit('faller-1s-strong'),.2),0,.8); reg('slowin',fin(b,.14,.05),.72)
b=buf(.9); x=air(kit('reverse-whoosh-short-strong')); put(b,x,0,.9); put(b,fade(rv(cut(smp(CR[-1],2),.42,.2)),.05,.002),max(0,len(x)/SR-.42),.4); reg('slowout',fin(b,.05,.05,hp=90),.46)
b=buf(.6); put(b,smp(KIK[-3],-5,.18,.1),0,.8); put(b,modes([52,88],[1.,.35],[.16,.1],.3,.9),0,1.); put(b,smp(KIK[-3],-7,.18,.1),.17,.55); put(b,modes([46,78],[1.,.3],[.16,.1],.3,.9),.17,.7); reg('heart',fin(flt(b,'lowpass',420),.05,.05,hp=30),.95)
b=buf(3.4); put(b,smp(OD[-1],-1,2.6,1.5),0,1.); put(b,smp(BD[0],-5,.8,.4),0,.9); put(b,smp(KIK[-1],-3,.4,.2),0,.9); put(b,smp(CR[-1],-3,2.4,1.5),.004,.34); put(b,smp(CY[0],-5,2.4,1.5),.004,.22); put(b,smp(GONG[0],-3,2.6,1.6),0,.22); t=np.arange(int(1.6*SR))/SR; put(b,np.repeat((np.sin(2*np.pi*(31*t+6*(1-np.exp(-t/.13))))*np.exp(-t/.45))[:,None],2,1).astype(np.float32),0,1.); reg('boom',fin(drive(nm(b),2.2),.22,.1,hp=28),1.)
b=buf(1.4); [put(b,smp(TL[i%2],-2+i*.55,.4,.2),i*.0872,.25+.075*i,(-1)**i*.35) for i in range(11)]; put(b,OUT['riser'],0,.9); put(b,sweep(1.0,180,1900,1.2,1.,lambda t:t**1.5),0,.45); reg('charge',fin(b,.12,.05),.85)
b=buf(.5); put(b,smp(WB[-1],5,.1),0,.8); put(b,gl(96,.35),0,.3); reg('tap',fin(b,.03,.06,hp=250),.36); b=buf(1.4); [put(b,smp(SOLO[(i*2)%len(SOLO)],i-2,.12),.0+.004*i,.5,(-1)**i*.5) for i in range(4)]; put(b,smp(TH[1],2,.5,.2),0,.9); [put(b,gl(m,.9),.02+.05*i,.45) for i,m in enumerate((88,91,95))]; reg('go',fin(b,.12,.1),.70)
b=buf(1.0); put(b,smp(TH[1],4,.4,.2),0,.7); put(b,OUT['whoosh_0'],0,.9); put(b,smp(SOLO[-1],-2,.1),.06,.6); reg('card',fin(b,.10,.1),.60)
if __name__=='__main__':
    import pickle,sys; pickle.dump(OUT,open('/tmp/snd/sfx.pkl','wb')); print(len(OUT),'sounds',round(sum(len(v) for v in OUT.values())/SR,1),'s')
    import tag
    for k in ('spike0_0','spike1_1','spike2_0','bump_0','dig_0','set_1','block_0','stuff','floor_0','bounce_0','net_0','squeak_0','squeak_3','step_1','jump_0','dive','whoosh_1','swish_0','slowout','whistle_s','whistle_l','perfect','good','chain_2','riser','slowin','heart','boom','charge','tap','go'): x=OUT[k]; print('%-10s %.2fs'%(k,len(x)/SR),tag.tag(x,44100,'ced',5,1.2))
