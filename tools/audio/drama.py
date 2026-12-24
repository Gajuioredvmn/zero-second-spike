# Sounds for the signature moments, from recorded bass drums, gong and cymbals: the wall that rises, the brush stamps, the soul spike, the quick. -> assets/snd/drama.mp3 + "drama" in index5.json
import json,os; src=open('/home/claude/volley/tools/audio/sfx.py').read().split('\n'); exec('\n'.join(src[:32])) # shared tools and sample lists only
O_='/home/claude/volley/game/assets/snd/'; D={}
BDS=C+'Bass Drum 2/'; cres=nm(load(BDS+'bassdrum_cresc_short.wav')); cres=cres[np.where(np.abs(cres).max(1)>.02)[0][0]:]; big=lambda s=0,d=1.6: smp(OD[-1],s,d,.9); g=lambda s,d,r=.9: smp(GONG[0],s,d,r)
def low(f0,f1,sec): t=np.arange(int(sec*SR))/SR; f=f0*(f1/f0)**(t/sec); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,t/.004)*np.exp(-3.2*t/sec); return np.repeat(y[:,None],2,1).astype(np.float32)
# the wall rises: a door of iron falls shut, and something very large keeps standing there
for k,s in (('wall_0',0),('wall_1',2)):
    b=buf(2.6); n=int(.42*SR); pk=int(np.argmax(np.abs(cres).max(1))); put(b,cres[max(0,pk-n):pk],0,.55); put(b,big(-5+s),.40,1.); put(b,smp(BD[0],-7+s,.8,.5),.40,.8); put(b,g(-12+s,2.0,1.2),.41,.55); put(b,smp(CYS[0],-9,.5,.3),.40,.28); put(b,low(70,38,1.5),.40,.75); put(b,noise(1.6,60,260,.25,.8),.45,.16); D[k]=fin(b,.22,.16,.92,30)
# brush stamps: one heavy drum, one wooden clap, each a step higher; the fourth opens up
for i,s in enumerate((-3,-1,1,4)):
    b=buf(2.0 if i==3 else .9); put(b,big(s-1,.8 if i<3 else 1.5),0,1.); put(b,smp(SLAP[i%len(SLAP)],-4+s,.16),0,.42); put(b,smp(TH[i%len(TH)],s-2,.4,.2),0,.55)
    if i==3: put(b,g(-3,1.7,1.1),.01,.42); put(b,smp(CYS[0],-2,.9,.6),.0,.26)
    D[f'stamp_{i+1}']=fin(b,.16,.14,.90,38)
# the soul spike lands: everything at once, after a breath of nothing
b=buf(3.2); put(b,big(-6,2.2),0,1.); put(b,smp(BD[-1],-5,1.2,.7),0,.9); put(b,g(-8,2.6,1.6),.004,.62); put(b,smp(CY[0],-3,2.2,1.4),.002,.40); put(b,low(92,30,2.0),0,.95); put(b,smp(SLAP[0],-5,.2),0,.6); D['soul']=fin(drive(nm(b),1.6),.26,.18,.96,28)
# faster than the eye: air torn from left to right, then two hits almost on top of each other
b=buf(1.1); z=sweep(.20,900,7200,1.3,.6,lambda t:t**1.6*(1-t)**.25); put(b,z,0,.9); put(b,smp(CYS[0],5,.22,.15)[::-1],.0,.30); put(b,smp(FDS[0],3,.2),.185,.7); put(b,smp(SOLO[-1],-3,.09),.185,.5); D['zero']=fin(b,.12,.12,.86,120)
# the shadows break apart
b=buf(1.8); put(b,smp(CY[0],4,1.2,.9),0,.6); put(b,big(-2,.9),0,.8); r_=np.random.default_rng(5)
for i in range(26): put(b,smp(GL[int(r_.integers(len(GL)))],float(r_.uniform(5,17)),.10,.08),float(abs(r_.normal(0,.16))),float(.05+.10*r_.random()),float(r_.uniform(-1,1)))
D['shatter']=fin(b,.18,.14,.88,60)
P=[np.zeros((int(.35*SR),2),np.float32)]; P[0][int(.05*SR):int(.05*SR)+44]=.95; t=.35; ix={}
for k,x in D.items(): e=np.abs(x).max(1); m=np.where(e>.006*e.max())[0][-1]+1; x=fade(x[:m],.0004,min(.3,m/SR*.3)); ix[k]=[round(t,5),round(len(x)/SR,4)]; n=int(np.ceil((len(x)/SR+.05)*20)/20*SR); z=np.zeros((n,2),np.float32); z[:len(x)]=x; P.append(z); t+=n/SR
y=np.concatenate(P).mean(1); sf.write('/tmp/snd/out/drama.wav',np.clip(y,-1,1),SR,subtype='PCM_16'); os.system(f'ffmpeg -loglevel error -y -i /tmp/snd/out/drama.wav -ar 44100 -ac 1 -c:a libmp3lame -b:a 96k {O_}drama.mp3'); J=json.load(open(O_+'index5.json')); J['drama']=ix; json.dump(J,open(O_+'index4.json','w'),separators=(',',':')); print({k:v[1] for k,v in ix.items()},round(t,1),'s',os.path.getsize(O_+'drama.mp3')//1024,'KB')
