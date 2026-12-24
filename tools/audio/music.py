# Match song: 172 bpm, E minor, 32-bar loop, rendered as synchronised stems from real instrument recordings (all CC0 / public domain)
from base import *
import sys
BPM=172; S16=60/BPM/4; BAR=16*S16; PRE=.5; POST=.6
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def N(s): return NN[s[0]]+(1 if '#' in s else -1 if 'b' in s[1:] else 0)+12*(int(s[-1])+1)
r=np.random.default_rng(11)
KG=S+'karoryfer.black-and-green-guitars/Samples/'
G={c:bank(glob.glob(KG+c+'/ord/*_f_*.wav')) for c in ('green','black')}; P={c:bank(glob.glob(KG+c+'/stac/*.wav')) for c in ('green','black')}
BS=bank(glob.glob(S+'karoryfer.growlybass/sustain/*_ff_*.wav')); V='VSCO-2-CE/'
VLS=bank(glob.glob(S+V+'Strings/Violin Section/susVib/*v2.wav')); VLP=bank(glob.glob(S+V+'Strings/Violin Section/Spic/*v2*.wav')); VAP=bank(glob.glob(S+V+'Strings/Viola Section/spic/*v2*.wav')); VCP=bank(glob.glob(S+V+'Strings/Cello Section/spic/*v2*.wav')); VCS=bank([f for f in glob.glob(S+V+'Strings/Cello Section/*us*ib/*.wav')])
TPS=bank(glob.glob(S+V+'Brass/Trumpet/sus*/*v3*.wav') or glob.glob(S+V+'Brass/Trumpet/sus*/*.wav')); TPT=bank(glob.glob(S+V+'Brass/Trumpet/stac/*v[23]*.wav')); TBS=bank(glob.glob(S+V+'Brass/Tenor Trombone/sus/*v3*.wav') or glob.glob(S+V+'Brass/Tenor Trombone/sus/*.wav')); TBT=bank(glob.glob(S+V+'Brass/Tenor Trombone/stac/*.wav'))
def dr(k,layer=-1):
    L={}
    for f in glob.glob(S+'SMDrums/**/*.wav',recursive=True):
        if k in f: L.setdefault(int(re.match(r'(\d+)',os.path.basename(f))[1]),[]).append(f)
    return [sorted(L[q]) for q in sorted(L)]
D={k:dr(q) for k,q in dict(kick='Kik_Stereo',snare='Snare65',t1='/Tom1/',t2='/Tom2/',t3='/Tom3/',t4='/Tom4/',cr1='Crash 16',cr2='Crash 17',china='China',hat='Hat Tight',loose='Hat, Loose',open='Hat, Open',ride='Ride 20 (',bell='Ride 20 Bell').items()}
C='VCSL/Membranophones/Struck Membranophones/'; I='VCSL/Idiophones/Struck Idiophones/'
OD=sorted(glob.glob(S+C+'Bass Drum 2/bassdrum_hit_f*.wav')); BD=sorted(glob.glob(S+C+'Bass Drum 1/*v7*.wav')); TL=sorted(glob.glob(S+C+'Tom 2/Mallet/*HitM_v3*.wav')); TH=sorted(glob.glob(S+C+'Tom 1/Mallet/*HitM_v3*.wav')); CL=sorted(glob.glob(S+I+'Claps/Clap_rr*.wav')); SC=sorted(glob.glob(S+I+'Claps/SoloClap*.wav'))
_rr={}
def rr(k): _rr[k]=_rr.get(k,-1)+1; return _rr[k]
def norm(x): m=np.abs(x).max(); return x/m if m>0 else x
def hum(ms=3): return r.normal(0,ms/1000)
class Song:
    def __init__(s,bars): s.n=int(round(bars*BAR*SR)); s.tail=int(5*SR); s.T={}
    def tr(s,k):
        if k not in s.T: s.T[k]=np.zeros((s.n+s.tail,2),np.float32)
        return s.T[k]
    def wrap(s,k): x=s.T[k]; y=x[:s.n].copy(); t=x[s.n:]; y[:len(t)]+=t[:s.n]; return y
    def drum(s,k,step,vel=1.,pan=0.,to='kit',dur=None,ms=2.5):
        L=D[k]; q=L[min(len(L)-1,max(0,int(round((len(L)-1)*min(1,vel)))))]; x=load(q[rr(k)%len(q)]); 
        if dur: x=cut(x,dur,.08)
        put(s.tr(to),x,step*S16+hum(ms)+.004,(.35+.65*vel),pan)
    def one(s,x,step,g=1.,pan=0.,to='perc',ms=4): put(s.tr(to),x,step*S16+hum(ms)+.005,g,pan)
def circ(f,x,pre=1.2): # run a non-linear / recursive stage on circular material
    k=min(len(x),int(pre*SR)); return f(np.concatenate([x[-k:],x]))[k:]
def gate(clean,x,th=.02,hold=.05):
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    m=np.abs(clean).max(1); e=maximum_filter1d(m,int(hold*SR)); g=np.clip((e/max(1e-6,np.percentile(e,95))-th)/th,0,1); return x*uniform_filter1d(g,int(.012*SR))[:,None]
def vibrato(x,depth=.28,rate=5.6,start=.18,bend=0.):
    n=len(x); t=np.arange(n)/SR; d=depth*np.clip((t-start)/.25,0,1)*np.sin(2*np.pi*rate*(t-start))-bend*np.exp(-t/.045); pos=np.cumsum(2**(d/12)); pos=pos[pos<n-2]; i=pos.astype(int); f=(pos-i)[:,None].astype(np.float32); return (x[i]*(1-f)+x[i+1]*f).astype(np.float32)
def mel(s): # "G5:3 F#5:1 .:2" -> (start, len, midi) in 16th steps
    out=[]; t=0
    for tok in s.replace('|',' ').split():
        if tok=='|': continue
        n,l=tok.split(':'); l=float(l); 
        if n!='.': out.append((t,l,N(n)))
        t+=l
    return out,t
CH={'Em':('E2',[52,55,59,64]),'C':('C3',[48,52,55,60]),'G':('G2',[50,55,59,62]),'D':('D3',[50,54,57,62]),'Am':('A2',[52,57,60,64]),'Bm':('B2',[54,59,62,66]),'B7':('B2',[51,57,59,66]),'B':('B2',[54,59,63,66])}
BASS={'Em':28,'C':36,'G':31,'D':38,'Am':33,'Bm':35,'B7':35,'B':35}
PROG='Em Em C D Em G Am B7  C D Em G C D B B7  C D Bm Em C D G B7 C D Bm Em Am Bm C D'.split()
CHOR=("G5:4 F#5:2 G5:4 A5:2 B5:4 | A5:6 F#5:6 D5:4 | F#5:4 F#5:2 G5:4 F#5:2 D5:4 | E5:10 .:2 D5:2 E5:2 |"
      "G5:4 F#5:2 G5:4 B5:2 D6:4 | A5:6 F#5:6 A5:4 | B5:8 A5:4 G5:4 | F#5:6 D#5:6 F#5:2 A5:2 |"
      "G5:4 F#5:2 G5:4 A5:2 B5:4 | A5:6 F#5:6 D5:4 | D6:6 B5:6 A5:2 F#5:2 | G5:6 E5:4 .:2 B5:4 |"
      "C6:4 B5:2 A5:4 E5:2 A5:2 B5:2 | D6:6 B5:4 F#5:2 B5:2 D6:2 | E6:8 D6:4 C6:4 | D6:10 .:2 B5:2 D6:2")
PREM="G4:6 E4:6 G4:4 | A4:6 F#4:6 A4:4 | B4:6 G4:6 B4:4 | D5:6 B4:6 D5:4 | E5:6 D5:6 C5:4 | D5:6 C5:6 A4:4 | B4:14 .:2 | D#5:8 F#5:4 A5:2 B5:2"
LICK={2:"E5:2 G5:2 A5:2 B5:3 A5:1 G5:2 E5:4",3:"F#5:3 A5:3 F#5:2 D5:4 .:4",6:"C5:2 E5:2 A5:3 G5:1 E5:2 C5:2 E5:4",7:"D#5:2 F#5:2 A5:2 B5:6 .:4"}
def song():
    s=Song(32)
    for b in range(32):
        o=b*16; sec=0 if b<8 else 1 if b<16 else 2; ch=PROG[b]; root,tri=CH[ch]; R=N(root); bs=BASS[ch]
        # --- base: cheer drums, claps, bass ---
        big=lambda st,v,p=0: (s.one(norm(load(OD[rr('od')%len(OD)]))[:int(1.2*SR)],o+st,.50*v,p),s.one(norm(load(BD[rr('bd')%len(BD)])),o+st,.55*v,p),s.one(norm(load(TL[rr('tl')%len(TL)])),o+st,.35*v,p))
        sm=lambda st,v,p=0: (s.one(norm(load(TL[rr('tl')%len(TL)])),o+st,.55*v,p-.3),s.one(norm(load(TH[rr('th')%len(TH)])),o+st,.35*v,p+.35))
        big(0,1); [sm(q,v) for q,v in ((3,.7),(6,.9),(10,.75),(12,.95))]
        if b%2: big(8,.7); [sm(q,.5) for q in (13,14,15)]
        else: sm(8,.5)
        if b%8==7: [sm(q,.45+.06*(q-8),(-1)**q*.4) for q in range(8,16)]
        clap=lambda st,v: [s.one(norm(load(CL[r.integers(len(CL))])),o+st+r.normal(0,.10),.30*v,r.uniform(-.8,.8),'clap',9) for _ in range(4)]+[s.one(norm(load(SC[r.integers(len(SC))])),o+st+r.normal(0,.12),.20*v,r.uniform(-1,1),'clap',12) for _ in range(5)]
        [clap(q,1.) for q in ((4,12) if b%2==0 else (4,8,10,12))]
        for q in range(0,16,2): # bass: driving eighths
            m=bs+(12 if (sec==2 and q in (6,14)) or (sec==0 and q==10) else 0); m=m-(0 if m<43 else 0); L=S16*(1.75 if sec!=1 else 1.9); x=cut(get(BS,m,rr('bs')),L,.03); s.one(norm(x),o+q,(.95 if q%8==0 else .74 if q%4==0 else .64),0,'bass',2)
        # --- band: drum kit and two rhythm guitars ---
        k={0:((0,6,10) if b%2==0 else (0,3,8,10)),1:(0,4,8,12),2:((0,6,8,14) if b%2==0 else (0,2,6,10))}[sec]
        for q in k: s.drum('kick',o+q,1. if q in (0,8) else .8)
        if sec==0 or sec==2:
            for q in (4,12): s.drum('snare',o+q,1.)
            if b%2: s.drum('snare',o+15,.25); s.drum('snare',o+7,.2)
        if sec==0:
            for q in range(0,16,2): s.drum('hat',o+q,.95 if q%4==0 else .6,-.35,dur=.25)
            if b%4==3: s.drum('open',o+14,.9,-.35,dur=.18)
        if sec==1:
            if b<14:
                for q in range(0,16,2): s.drum('t4' if q%4 else 't3',o+q,.55+.35*(q%8==0),.25 if q%4 else -.1)
                for q in (4,12): s.drum('snare',o+q,.85)
            else:
                for q in range(0,16,2 if b==14 else 1): s.drum('snare',o+q,.35+.6*((b-14)*16+q)/32,r.uniform(-.1,.1))
        if sec==2:
            for q in range(0,16,4): s.drum('loose',o+q,1.,-.35,dur=.5)
            for q in range(2,16,4): s.drum('loose',o+q,.6,-.35,dur=.3)
            if b%2==0: s.drum('ride',o+8,.8,.4)
        if b in (0,8,16,24): s.drum('cr1',o,1.,-.5); s.drum('kick',o,1.)
        if b in (4,16,20,28): s.drum('cr2',o,1.,.5)
        if b==31: [s.drum(d,o+q,.95,p) for q,d,p in ((8,'snare',0),(9,'snare',0),(10,'t1',-.4),(11,'t1',-.4),(12,'t2',-.1),(13,'t3',.2),(14,'t4',.45),(15,'t4',.45))]
        if b in (7,23): [s.drum(d,o+q,.9,p) for q,d,p in ((10,'t1',-.4),(12,'t2',-.1),(13,'t2',-.1),(14,'t4',.4),(15,'snare',0))]
        def power(q,L,v,pm=False):
            for c in ('green','black'):
                tn=hum(5)/S16; src=P[c] if pm else G[c]; notes=(R,R+7) if pm else (R,R+7,R+12)
                for m in notes: x=cut(get(src,m,rr(c+str(m))),L*S16*(.95 if not pm else 1.),.02); put(s.tr('g_'+c),x,(o+q+tn)*S16+.006,v*(1 if m==R else .8))
        if sec==0:
            for q in range(0,16,2): (power(q,3,1.) if q in (0,6,12) else power(q,1.5,.85,True))
        elif sec==1:
            if b<14: [power(q,l,1.) for q,l in ((0,6),(6,6),(12,4))]
            else: [power(q,1.9,.8+.2*(q%4==0)) for q in range(0,16,2)]
        else: [power(q,1.95,1. if q in (0,6,12) else .8) for q in range(0,16,2)]
        # --- lead: strings, brass, lead guitar ---
        if sec==0:
            arp=[tri[0],tri[2],tri[3],tri[2],tri[3]+(3 if ch=='Em' else 4),tri[3],tri[2],tri[3]]
            for i in range(16): m=arp[i%8]+12; s.one(norm(get(VLP,m,rr('vl')))[:int(.5*SR)],o+i,(.62 if i%4==0 else .42),-.35,'str',5); (i%2==0) and s.one(norm(get(VAP if i%4 else VCP,m-12-(12 if i%4==0 else 0),rr('va')))[:int(.6*SR)],o+i,.5,.35,'str',6)
            if b in (1,3,5,7):
                for q,l in ((8,2.2),(11,2.2),(14,2)): 
                    for m in tri[1:]+[tri[0]+12]: s.one(norm(get(TPT,m+(12 if m<60 else 0),rr('tp')))[:int(.35*SR)],o+q-.18,.30,-.2,'brass',5); s.one(norm(get(TBT,m-(12 if m>57 else 0),rr('tb')))[:int(.4*SR)],o+q-.18,.34,.3,'brass',6)
        if sec==1:
            sw=.35+.65*(b-8)/7
            for m in (tri[1]+12,tri[2]+12,tri[3]+12): x=norm(get(VLS,m,rr('vs'))); x=fade(x[int(.12*SR):int(.12*SR)+int(BAR*1.08*SR)],.09,.16); s.one(x,o,.32*sw,-.3,'str',8)
            for i in range(0,16,2): s.one(norm(get(VCP,tri[0]+(12 if i%4 else 0),rr('vc')))[:int(.5*SR)],o+i,.5*sw+.12,.35,'str',5)
        if sec==2:
            for m in (tri[2]+12,tri[3]+12,tri[1]+24): x=norm(get(VLS,m,rr('vs'))); x=fade(x[int(.10*SR):int(.10*SR)+int(BAR*1.04*SR)],.05,.12); s.one(x,o,.15,-.4,'str',8)
            for m in tri[:3]: x=norm(get(TBS,m,rr('tb'))); s.one(cut(x,BAR*.92,.12),o-.18,.20,.35,'brass',8)
            for i in range(16): 
                if i%4: s.one(norm(get(VLP,tri[(i*3)%4]+12+(12 if i%8>4 else 0),rr('vl')))[:int(.4*SR)],o+i,.40,.1,'str',5)
    def play_mel(txt,b0,oct_,lead=True,brass=False,gv=1.,bv=1.):
        ev,_=mel(txt)
        for i,(t,l,m) in enumerate(ev):
            at=b0*16+t; dur=l*S16
            if lead: x=get(G['green' if i%2 else 'black'],m+oct_,rr('ld')); x=vibrato(x[:int((dur+.3)*SR)],.30 if dur>.30 else .0,5.7,.14,bend=(1.0 if i==0 or dur>.6 else .35)); x=cut(x,dur*1.02,.018); put(s.tr('lead'),x,at*S16+.004+hum(3),gv)
            if brass:
                for v in range(2):
                    mm=m-12; src=TPT if dur<.25 else TPS; x=repitch(norm(get(src,mm+(v*2-1)*0,rr('tps'))),r.normal(0,.06)); x=cut(x,dur*.94,.05); s.one(x,at-.2+hum(6)/S16,.46*bv,-.25+.5*v,'brass',7)
                if dur>.3: x=cut(norm(get(TBS,m-24,rr('tbs'))),dur*.92,.08); s.one(x,at-.2,.26*bv,.1,'brass',7)
    for b,t in LICK.items(): play_mel(t,b,0,gv=.85)
    play_mel(PREM,8,0,lead=False,brass=True,bv=.9); play_mel(PREM,8,0,lead=True,gv=.6)
    play_mel(CHOR,16,0,brass=True)
    return s
def mix(s):
    RM=hall(.7,.004,7500,5); HL=hall(1.5,.018,6200,6); w=s.wrap; O={}
    lv=lambda x,d: x*db(d-rms(x))
    # drum kit
    k=w('kit'); k=peak(k,62,3,1.); k=peak(k,380,-4,.9); k=peak(k,3800,3,.9); k=shelf(k,9000,3.5); k=circ(lambda z:comp(z,-20,3.2,.004,.10),lv(k,-17)); sq=circ(lambda z:comp(z,-34,10,.001,.12,14),k); k=k+sq*.22; k=rev(k,RM,.16,True); k=shelf(k,6000,3.); k=peak(k,120,-2,.8); k=lv(k,-15.8)
    # rhythm guitars through the amp
    g=np.zeros_like(k)
    for c,p,t in (('green',-1,0.),('black',1,.6)):
        x=w('g_'+c); y=circ(lambda z:gate(z,amp(z,34,t)),x); y=lv(y,-20); a=np.zeros_like(y); a[:,0]=y[:,0]*(1. if p<0 else .10); a[:,1]=y[:,1]*(1. if p>0 else .10); d=int(.011*SR); z=np.roll(y,d,0); a[:,0]+=z[:,0]*(.16 if p>0 else 0); a[:,1]+=z[:,1]*(.16 if p<0 else 0); g+=a
    g=peak(g,250,-2.5,.8); g=rev(g,RM,.05,True); g=peak(g,4600,3.5,.8); g=lv(g,-17.6)
    # bass: clean low end + driven mids
    b=w('bass'); m=b.mean(1,keepdims=True); lo=flt(np.repeat(m,2,1),'lowpass',260); hi=circ(lambda z:flt(flt(np.tanh(z/(np.abs(z).max()+1e-9)*7),'highpass',230),'lowpass',3800),np.repeat(m,2,1)); b=lv(lo,-20)+lv(hi,-29); b=flt(b,'highpass',34); b=circ(lambda z:comp(z,-22,4,.008,.12),b); b=peak(b,125,-2,.8); b=lv(b,-18.8)
    # cheer percussion
    p=w('perc'); p=flt(p,'highpass',45); p=peak(p,95,2.5,1.); p=peak(p,300,-3,.8); p=shelf(p,3500,4); p=circ(lambda z:comp(z,-20,3,.004,.14),lv(p,-18)); p=rev(p,HL,.22,True); p=peak(p,125,-2.5,.8); p=shelf(p,2500,4); p=lv(p,-19.5); c=w('clap'); c=flt(c,'highpass',500); c=peak(c,1500,2,.8); c=rev(c,HL,.30,True); c=lv(c,-24)
    # lead guitar
    x=w('lead'); tr=np.abs(x).max(1); from scipy.ndimage import uniform_filter1d as uf; x=x*(1+1.6*np.clip(uf(tr,220)/(uf(tr,5200)+1e-4)-1.15,0,1.2))[:,None]; y=circ(lambda z:gate(z,amp(z,17,1.5),.03,.08),x); y=y+circ(lambda z:flt(z,'highpass',1800),x)*(np.sqrt((y**2).mean())/np.sqrt((x**2).mean()+1e-12))*.35; y=peak(y,2600,2.5,.8); y=lv(y,-19); dl=np.zeros_like(y)
    for i,(gg,pp) in enumerate(((.26,-.6),(.15,.6),(.08,-.3))): q=np.roll(flt(y,'lowpass',2800),int(S16*3*(i+1)*SR),0); dl[:,0]+=q[:,0]*gg*(1-pp)*.8; dl[:,1]+=q[:,1]*gg*(1+pp)*.8
    y=rev(y+dl,HL,.16,True); y=lv(y,-19.6)
    br=w('brass'); br=flt(br,'highpass',150); br=peak(br,2600,3,.8); br=shelf(br,6000,3); br=circ(lambda z:comp(z,-22,3,.006,.12),lv(br,-19)); br=rev(br,HL,.24,True); br=lv(br,-21.4)
    st=w('str'); st=flt(st,'highpass',180); st=peak(st,3000,2,.8); st=shelf(st,8000,3); st=circ(lambda z:comp(z,-24,2.5,.006,.14),lv(st,-20)); st=rev(st,HL,.26,True); st=lv(st,-23.2)
    O['base']=b+p+c; O['band']=k+g; O['lead']=y+br+st; O['_parts']=dict(kit=k,gtr=g,bass=b,perc=p,clap=c,lead=y,brass=br,str=st); return O
def export(name,x,g,br=112,mono=False):
    pre,post=int(PRE*SR),int(POST*SR); y=np.concatenate([x[-pre:],x,x[:post]])*g; save(name,y); os.makedirs('/home/claude/volley/game/assets/snd',exist_ok=True); out=f'/home/claude/volley/game/assets/snd/{name}.mp3'
    os.system(f"ffmpeg -loglevel error -y -i /tmp/snd/out/{name}.wav {'-ac 1' if mono else '-joint_stereo 1'} -c:a libmp3lame -b:a {br}k -cutoff 17000 {out}"); print(name,round(os.path.getsize(out)/1024),'KB')
if __name__=='__main__':
    s=song(); O=mix(s); full=O['base']+O['band']+O['lead']; pk=np.abs(full).max(); print('full rms',rms(full),'peak',pk); 
    # glue: one shared gain-reduction curve so the stems still add up to the limited master
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    m=np.abs(full).max(1); e=maximum_filter1d(m,int(.006*SR)*2+1); g=np.minimum(1,.80/np.maximum(e,1e-9)); g=uniform_filter1d(g,int(.006*SR)*2+1)[:,None]
    import pickle; pickle.dump(dict(g=g,parts=O['_parts']),open('/tmp/snd/parts.pkl','wb'))
    for k,br,mo in (('base',80,False),('band',112,False),('lead',96,False)): export('m_'+k,O[k]*g,1.,br,mo)
    save('m_full',np.concatenate([full*g,full*g][:1])); print('limited rms',rms(full*g),'bars',s.n/SR)
