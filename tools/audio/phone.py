# The loud sounds again, for the small loudspeaker of a phone. It plays nothing below about 300 Hz, so a drum, a boom or a heartbeat that lives at 50 Hz is simply gone there.
# Every heavy sound gets a second body one to three octaves higher (a struck skin that falls in pitch, wood, a rough edge), set to a loudness that is measured in the band a phone can play.
# -> assets/snd/sfx3.mp3, drama2.mp3 and index6.json
import json,os,sys,pickle,re; src=open('/home/claude/volley/tools/audio/sfx.py').read().split('\n'); exec('\n'.join(src[:62]).split("for t in range(3):")[0]) # shared tools and sample lists only
O_='/home/claude/volley/game/assets/snd/'; OUT=pickle.load(open('/tmp/snd/sfx.pkl','rb')); IX=json.load(open(O_+'index5.json')); dw=sf.read('/tmp/snd/out/drama.wav',dtype='float32')[0]; DR={k:np.repeat(dw[int(a*SR):int((a+d)*SR)][:,None],2,1) for k,(a,d) in IX['drama'].items()}
W=int(.05*SR)
def loud(x,phone=True): y=x.mean(1) if x.ndim>1 else x; y=sosfilt(butter(4,300/(SR/2),'high',output='sos'),y) if phone else y; y=np.pad(y,(0,W)); return 10*np.log10(np.convolve(y.astype(np.float64)**2,np.ones(W)/W,'valid')[::60].max()+1e-9)
def punch(f0,f1,tau,dec,dr=2.,att=.0008,dur=None): # a struck skin: starts high, falls to its note, dies away
    n=int((dur or dec*6)*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t/tau); y=np.sin(2*np.pi*np.cumsum(f)/SR)+.42*np.sin(2*np.pi*np.cumsum(f*1.59)/SR)*np.exp(-t/(dec*.5))+.22*np.sin(2*np.pi*np.cumsum(f*2.3)/SR)*np.exp(-t/(dec*.32)); y=np.tanh(y*np.exp(-t/dec)*dr)/np.tanh(dr)*np.minimum(1,t/att); return np.repeat(y[:,None],2,1).astype(np.float32)
def band(x,a,b): return flt(flt(x,'highpass',a),'lowpass',b)
def rumble(lo,hi,dec,dur,seed=1): r=np.random.default_rng(seed); n=int(dur*SR); t=np.arange(n)/SR; z=r.standard_normal((n,2)).astype(np.float32); z=band(z,lo,hi); return nm(z)*(np.minimum(1,t/.004)*np.exp(-t/dec))[:,None].astype(np.float32)
def marry(x,mid,target,hall_=.0,ceil=.97): # the old sound keeps its place; the new body is turned up until a phone hears the wanted loudness
    n=max(len(x),len(mid)); a=np.zeros((n,2),np.float32); a[:len(x)]=x; b=np.zeros((n,2),np.float32); b[:len(mid)]=mid
    if hall_: b=rev(np.concatenate([b,buf(.6)]),GYM,hall_); a=np.concatenate([a,np.zeros((len(b)-len(a),2),np.float32)])
    lo,hi=0.,6.
    f=lambda g:limiter(np.tanh((a*.92+b*g)*1.05)/np.tanh(1.05),ceil)
    for _ in range(22):
        g=(lo+hi)/2
        if loud(f(g))<target: lo=g
        else: hi=g
    y=f((lo+hi)/2); return tail(y,.004),(lo+hi)/2
NEW={}; REP=[]
AW=dict(spike0=.14,spike1=.18,spike2=.30,dig=.15,block=.17,floor=.26,bump=.12,set=.10,step=.07,stuff=.34,boom=.55,heart=.40,jump=.12,land=.10,dive=.30,slowin=.35,wall=.50,stamp=.28,soul=.75,shatter=.40); LATE=dict(wall=.40,heart=.17,jump=.055)
KT=lambda n,s=0,d=None,r=.06: smp(glob.glob(KIT+'*/'+n+'.wav')[0],s,d,r)
CN=[ext('cannon1'),ext('cannon2')]
def up(x,a=300,b=9000): return flt(flt(x,'highpass',a,3),'lowpass',b) # what is left of a recording on the phone
def own(x,g=1.): y=up(x,240); return comp(nm(y),-26,3.,.002,.05)*g # its own upper half, evened out
def do(src,k,mid,target,h=.0,self=.8):
    x=src[k]; n=max(len(x),len(mid)); m=np.zeros((n,2),np.float32); m[:len(mid)]=nm(up(mid,220)); q=own(x); m[:len(q)]+=nm(q)*self; away=AW.get(re.sub(r'_\d$','',k),.35); t=np.arange(len(m))/SR; q0=float(LATE.get(re.sub(r'_\d$','',k),0)); env=lambda n:np.exp(-np.maximum(0,np.arange(n)/SR-q0-.045)*2.3/away)[:,None].astype(np.float32); y,g=marry(x*env(len(x))**.7,nm(m*env(len(m))),target,h); y=tail(y*env(len(y))**.35,.004); y=y*(10**((target-loud(y))/20) if loud(y)<target-.3 and np.abs(y).max()*10**((target-loud(y))/20)<.99 else 1); NEW[k]=y; REP.append((k,loud(x),loud(y),loud(x,False),loud(y,False),g,len(y)/SR))
def mix_(d,*L): # (recording, second, loudness)
    b=buf(d); [put(b,nm(x),t,g) for x,t,g in L]; return b
IH=lambda s,d=.28: KT('impact-heavy-hard',s,d); IM=lambda s,d=.17: KT('impact-medium-firm',s,d); IL=lambda s,d=.1: KT('impact-light-firm',s,d); P1=lambda s,d=.4: smp(PU[0],s,d,.15); P2=lambda s,d=.25: smp(PU[1],s,d,.08); SLP=lambda i,s,d=.10: smp(SLAP[i%len(SLAP)],s,d); FDm=lambda i,s,d=.3: smp(FD[i%len(FD)],s,d,.1); FSm=lambda i,s,d=.4: smp(FDS[i%len(FDS)],s,d,.15)
for v in range(3): # spikes: weak, strong, thunder. Each step has to be heard as a step
    do(OUT,f'spike0_{v}',mix_(.6,(P1(1+v,.22),0,.8),(P2(v,.2),0,.7),(SLP(v,-3,.06),0,.5)),-16.,.05)
    do(OUT,f'spike1_{v}',mix_(.9,(P1(-1+v,.4),0,1.),(IH(1+v),0,.7),(P2(-1+v),0,.7),(SLP(v,-4,.08),0,.55)),-12.,.08)
    do(OUT,f'spike2_{v}',mix_(1.5,(P1(-3+v,.5),0,1.),(IH(-2+v),0,.9),(smp(CN[1],1+v,.8,.5),0,.75),(smp(BD[v%2],7,.4,.2),0,.6),(SLP(v,-6,.10),0,.6)),-8.6,.12)
    do(OUT,f'dig_{v}',mix_(.7,(P2(-2+v),0,1.),(IM(-2+v),0,.8),(P1(-4+v,.25),0,.5)),-13.,.07)
    do(OUT,f'block_{v}',mix_(.8,(P1(1+v,.3),0,1.),(P1(3+v,.25),.012,.7),(IH(2+v),0,.6),(SLP(v,-3,.08),0,.6)),-12.,.08)
    do(OUT,f'floor_{v}',mix_(1.1,(IH(-5+v,.3),0,1.),(IM(-6+v),0,.8),(P2(-6+v,.3),0,.8),(smp(BD[v%2],6,.5,.3),0,.7),(smp(CN[1],-3+v,.5,.35),0,.35)),-9.8,.14)
for v in range(4):
    do(OUT,f'bump_{v}',mix_(.4,(IL(-5+v),0,.6),(P2(-1+v,.15),0,.6)),-19.5,.06,1.); do(OUT,f'set_{v}',mix_(.4,(KT('impact-light-hard',-2+v),0,.6)),-19.5,.08,1.); do(OUT,f'step_{v}',mix_(.3,(IL(-7+1.5*v),0,.8),(P2(-5+v,.12),0,.5)),-23.5,.06)
do(OUT,'stuff',mix_(1.7,(P1(-4,.5),0,1.),(IH(-3),0,.9),(smp(CN[0],1,1.1,.8),0,.7),(smp(GONG[0],7,1.1,.8),0,.35),(SLP(0,-6),0,.7)),-8.,.14)
do(OUT,'boom',mix_(2.6,(smp(CN[0],-3,2.,1.2),0,1.),(IH(-7,.4),0,.7),(KT('cinematic-thunder-big',-4,2.4,1.2),0,.45),(smp(BD[0],5,.9,.5),0,.6)),-10.,.14)
h=lambda s,g: flt(mix_(.3,(FDm(0,s-5),0,1.),(P2(s-8,.22),0,.8),(FSm(0,s-9,.2),0,.35)),'lowpass',820)*g
b=buf(.7); put(b,h(0,1.),0); put(b,h(1.5,.62),.17); do(OUT,'heart',b,-17.,.05,.3)
for v in range(2): do(OUT,f'jump_{v}',mix_(.6,(IL(-6+v),0,.5),(IH(-4+2*v),.055,1.),(P2(-5+v),.055,.6)),-15.5,.12); do(OUT,f'land_{v}',mix_(.5,(KT('impact-heavy-soft',-2+v),0,.7),(IM(-7+v),0,.8)),-21.,.10)
do(OUT,'dive',mix_(1.,(IH(-6),0,1.),(P2(-6),.0,.7),(KT('foley-fabric-slide',-3),.04,.5)),-15.5,.12,1.)
do(OUT,'slowin',mix_(1.7,(smp(CN[0],-6,1.4,1.),0,.8),(IH(-8,.4),0,.8)),-25.,.06)
# signature moments
for k,s in (('wall_0',0),('wall_1',-3)): do(DR,k,mix_(1.7,(IH(-8+s,.4),.40,1.),(smp(CN[1],-6+s,1.1,.8),.40,.9),(smp(GONG[0],1+s,1.6,1.1),.40,.55),(KT('cinematic-metal-big',5+s,1.2,.8),.40,.5)),-12.,.14)
for i,s in enumerate((-3,-1,1,4)): do(DR,f'stamp_{i+1}',mix_(1.3,(FSm(0,s-3),0,1.),(smp(TH[0],s,.4,.25),0,.7),(IH(s-4),0,.7),(SLP(i,-4+s),0,.6),*([(smp(CN[1],-1,.8,.6),0,.6)] if i==3 else [])),-14. if i<3 else -10.,.16)
do(DR,'soul',mix_(2.8,(smp(CN[0],-2,2.1,1.3),0,1.),(KT('cinematic-thunder-massive',-2,2.6,1.4),0,.6),(IH(-6,.4),0,.8),(P1(-6,.5),0,.7),(smp(GONG[0],5,2.,1.4),0,.35),(SLP(0,-6),0,.6)),-7.4,.18)
do(DR,'shatter',mix_(1.4,(smp(CN[1],3,.6,.4),0,.8),(smp(CY[0],4,.9,.6),0,.4)),-13.,.16,1.)
for r in REP: print('%-9s phone %6.1f -> %6.1f   all %6.1f -> %6.1f   gain %.2f  %.2fs'%r)
if __name__=='__main__' and len(sys.argv)>1:
    ix=json.loads(json.dumps(IX))
    def sprite(name,items,out):
        P=[np.zeros((int(.35*SR),2),np.float32)]; P[0][int(.05*SR):int(.05*SR)+44]=.95; t=.35; q={}
        for k,x in items.items(): e=np.abs(x).max(1); m=np.where(e>.006*e.max())[0][-1]+1; x=fade(x[:m],.0004,min(.25,m/SR*.25)); q[k]=[round(t,5),round(len(x)/SR,4)]; n=int(np.ceil((len(x)/SR+.05)*20)/20*SR); z=np.zeros((n,2),np.float32); z[:len(x)]=x; P.append(z); t+=n/SR
        y=np.concatenate(P).mean(1); sf.write(f'/tmp/snd/ph/{out}.wav',np.clip(y,-1,1),SR,subtype='PCM_16'); os.system(f'ffmpeg -loglevel error -y -i /tmp/snd/ph/{out}.wav -ar 44100 -ac 1 -c:a libmp3lame -b:a 96k {O_}{out}.mp3'); ix[name]=q; print(name,len(q),'items',round(t,1),'s',os.path.getsize(O_+out+'.mp3')//1024,'KB')
    sprite('sfx',{k:NEW.get(k,v) for k,v in OUT.items()},'sfx3'); sprite('drama',{k:NEW.get(k,v) for k,v in DR.items()},'drama2'); json.dump(ix,open(O_+'index6.json','w'),separators=(',',':'))
