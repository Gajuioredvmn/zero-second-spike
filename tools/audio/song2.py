# Title theme (16 bars), victory / defeat endings and point stingers - same band, same tempo as the match song
from music import *
HL=hall(1.7,.018,6200,6); RM=hall(.7,.004,7500,5); lv=lambda x,d: x*db(d-rms(x[np.abs(x).max(1)>1e-4]) if (np.abs(x).max(1)>1e-4).any() else 0)
def clean(x): # sparkling clean guitar: light compression, chorus, room
    x=flt(x,'highpass',110); x=peak(x,2800,4,.8); x=shelf(x,6500,4); x=comp(x,-26,3,.004,.12); n=len(x); t=np.arange(n); y=x.copy()
    for c,ph in ((0,0),(1,2.1)):
        d=(.011+.0022*np.sin(2*np.pi*.62*t/SR+ph))*SR; p=np.maximum(0,t-d); i=p.astype(int); f=p-i; j=np.minimum(i+1,n-1); y[:,c]+=.6*(x[i,1-c]*(1-f)+x[j,1-c]*f)
    return y.astype(np.float32)
def note(s,src,m,at,L,g=1.,pan=0.,to='gt',rel=.05): put(s.tr(to),cut(get(src,m,rr(to+str(m))),L*S16,rel),at*S16+.004+hum(3),g,pan)
def gl_bank():
    nom={'C5':84,'G5':91,'C6':96,'G#6':104,'C7':108}; B={}
    for f in sorted(glob.glob(S+I+'Glockenspiel/glock_medium*.wav')) or sorted(glob.glob(S+I+'Glockenspiel/glock_loud*.wav')):
        q=re.search(r'_([A-G]#?\d)_',f)[1]; 
        if q in nom: B.setdefault(nom[q],[]).append(f)
    return B
GLK=gl_bank()
def glock(s,m,at,g=.5,pan=.2): x=repitch(load(GLK[min(GLK,key=lambda k:abs(k-m))][0]),m-min(GLK,key=lambda k:abs(k-m))); s.one(cut(norm(x),1.6,.6),at,g,pan,'glk',3)
TPROG='C D Bm Em C D G G C D Bm Em Am Bm C D'.split()
TMEL=("G5:4 F#5:2 G5:4 A5:2 B5:4 | A5:6 F#5:6 D5:4 | F#5:4 F#5:2 G5:4 F#5:2 D5:4 | E5:12 .:4 | G5:4 F#5:2 G5:4 B5:2 D6:4 | A5:6 F#5:6 A5:4 | B5:12 A5:4 | G5:12 .:4 |"
      "G5:4 F#5:2 G5:4 A5:2 B5:4 | A5:6 F#5:6 D5:4 | D6:6 B5:6 A5:2 F#5:2 | G5:6 E5:6 .:4 | C6:4 B5:2 A5:4 E5:2 A5:4 | D6:6 B5:6 F#5:4 | E6:8 D6:4 B5:4 | A5:12 .:4")
def title():
    s=Song(16)
    for b,ch in enumerate(TPROG):
        o=b*16; root,tri=CH[ch]; bs=BASS[ch]; low=N(root); low=low if low>=43 else low+12
        arp=[low,tri[1],tri[2],tri[3],tri[1]+12,tri[3],tri[2],tri[3]]
        for i,m in enumerate(arp): note(s,G['green'],m,o+i*2,6,.9 if i%4==0 else .62,-.45,'gt'); 
        for i,m in enumerate([tri[2],tri[3],tri[1]+12,tri[2]+12]): note(s,G['black'],m,o+i*4+2,5,.45,.5,'gt')
        x=norm(get(BS,bs,rr('bs'))); s.one(cut(x,S16*9.5,.1),o,.95,0,'bass',2); s.one(cut(norm(get(BS,bs+(7 if b%2 else 0),rr('bs'))),S16*5,.08),o+10,.7,0,'bass',2)
        for m in (tri[1]+12,tri[2]+12,tri[3]+12): x=norm(get(VLS,m,rr('vs'))); x=fade(x[int(.12*SR):int(.12*SR)+int(BAR*1.1*SR)],.16,.22); s.one(x,o,.22,-.3 if m%2 else .3,'str',8)
        s.drum('kick',o,.9); s.drum('kick',o+10,.7); 
        if b>=4: s.drum('snare',o+8,.62)
        for q in range(0,16,2): s.drum('hat',o+q,.62 if q%4==2 else .36,-.3,dur=.2)
        for q in ((8,) if b%4!=3 else (8,12,14)): [s.one(norm(load(CL[r.integers(len(CL))])),o+q+r.normal(0,.08),.30,r.uniform(-.7,.7),'clap',8) for _ in range(4)]
        for q,v in ((0,.8),(6,.5),(10,.55)): s.one(norm(load(TL[rr('tl')%len(TL)])),o+q,.42*v,.2,'perc'); 
        if b in (0,8): s.drum('ride',o,.7,.4)
        if b==15: [s.drum(d,o+q,.6,p) for q,d,p in ((10,'t1',-.3),(12,'t2',0),(14,'t3',.3),(15,'t4',.4))]
    ev,_=mel(TMEL)
    for t,l,m in ev: glock(s,m+12,t,.62 if l>3 else .5); 
    for t,l,m in ev[len(ev)//2:]: x=vibrato(norm(get(VLS,m,rr('v2')))[int(.1*SR):int((.1+l*S16+.25)*SR)],.12,5.4,.25); s.one(fade(x,.05,.18),t,.34,.1,'str',8)
    w=s.wrap; g=circ(clean,w('gt')); g=lv(rev(g,HL,.22,True),-21); b=w('bass'); m=b.mean(1,keepdims=True); b=lv(flt(np.repeat(m,2,1),'lowpass',900),-21.5)+lv(circ(lambda z:flt(flt(np.tanh(z/(np.abs(z).max()+1e-9)*4),'highpass',260),'lowpass',2600),np.repeat(m,2,1)),-33)
    k=w('kit'); k=shelf(peak(k,60,2),7000,5); k=lv(rev(k,RM,.2,True),-23.5); c=lv(rev(flt(w('clap'),'highpass',450),HL,.35,True),-30); p=lv(rev(w('perc'),HL,.3,True),-27); st=lv(rev(shelf(flt(w('str'),'highpass',190),7000,3),HL,.3,True),-25); gk=lv(rev(flt(w('glk'),'highpass',500),HL,.32,True),-26.5); y=g+b+k+c+p+st+gk; return y,dict(gt=g,bass=b,kit=k,str=st,glk=gk)
def plus(O,y):
    if isinstance(O,int): return y.copy()
    n=max(len(O),len(y)); z=np.zeros((n,2),np.float32); z[:len(O)]+=O; z[:len(y)]+=y; return z
def ending(win):
    s=Song(7)
    if win:
        seq=[('C',48,[55,60,64]),('D',50,[57,62,66]),('E',40,[56,59,64]),('E',40,[56,59,64]),('E',40,[56,59,64])]; M="G5:4 G5:2 A5:2 B5:4 D6:4 | A5:4 F#5:4 A5:4 D6:4 | E6:32 | E6:3"
        for b,(n,R0,tri) in enumerate(seq):
            o=b*16; L=16 if b<2 else 1.
            hits=range(0,16,2) if b<2 else ([0] if b==2 else [0] if b==4 else [])
            for q in hits:
                for c in ('green','black'):
                    for m in (R0,R0+7,R0+12): put(s.tr('g_'+c),cut(get(G[c],m,rr(c+str(m))),(1.95 if b<2 else 31 if b==2 else 2.6)*S16,.03),(o+q)*S16+.006+abs(hum(4)),1.)
                s.one(cut(norm(get(BS,R0-12,rr('bs'))),(1.8 if b<2 else 30 if b==2 else 2.6)*S16,.05),o+q,.9,0,'bass',2)
            if b in (0,1,2,4):
                for m in tri+[tri[0]+12]: 
                    d=(15 if b<2 else 30 if b==2 else 2.4)*S16; s.one(cut(norm(get(TBS if m<60 else TPS,m,rr('br'))),d,.10),o-.15,.34,r.uniform(-.4,.4),'brass',6); x=norm(get(VLS,m+12,rr('vs'))); s.one(fade(x[int(.1*SR):int(.1*SR)+int(d*SR)],.03,.1),o,.28,-.3,'str',6)
            if b<2: 
                for q in (0,8): s.drum('kick',o+q,1.)
                for q in ((4,12) if b==0 else (4,8,10,12,13,14,15)): s.drum('snare',o+q,1. if q in(4,12) else .8)
                for q in range(0,16,4): s.drum('loose',o+q,.9,-.3,dur=.4)
            if b==2: s.drum('cr1',o,1.,-.5); s.drum('cr2',o,1.,.5); s.drum('kick',o,1.); [s.drum('snare',o+q,.25+.7*q/32) for q in range(4,32)]; [s.one(norm(load(TL[q%len(TL)])),o+q,.2+.4*q/32,.2,'perc') for q in range(0,32)]
            if b==4: s.drum('cr1',o,1.,-.5); s.drum('china',o,.8,.4); s.drum('kick',o,1.); s.drum('snare',o,1.); s.one(norm(load(OD[-1])),o,.8,0,'perc')
        ev,_=mel(M)
        for t,l,m in ev:
            x=get(G['black'],m,rr('ld')); x=vibrato(x[:int((l*S16+.3)*SR)],.35 if l>8 else .1,5.6,.2,bend=.8); put(s.tr('lead'),cut(x,l*S16,.05),t*S16+.004,1.)
            for v in (-.3,.3): s.one(cut(repitch(norm(get(TPS if l>2.5 else TPT,m-12,rr('tp'))),r.normal(0,.05)),l*S16*.96,.08),t-.18,.45,v,'brass',6)
    else:
        seq=[('Em',40,[59,64,67]),('C',48,[60,64,67]),('Am',45,[57,60,64]),('C9',48,[55,62,64,67])]
        for b,(n,R0,tri) in enumerate(seq):
            o=b*20; [note(s,G['green'],m,o+i*2.5,22,.8-.07*i,-.3+.15*i,'gt',.4) for i,m in enumerate([R0,tri[0],tri[1],tri[2],tri[1]+12,tri[0]+12][:6])]
            for m in tri: x=norm(get(VLS if m>58 else VCS if VCS else VLS,m+(0 if m>58 else 0),rr('vs'))); s.one(fade(x[int(.12*SR):int(.12*SR)+int(21*S16*SR)],.25,.4),o,.26,r.uniform(-.4,.4),'str',8)
            s.one(cut(norm(get(BS,R0-12 if R0>40 else 40-12,0)),19*S16,.3),o,.55,0,'bass'); s.one(norm(load(TL[0])),o,.3,0,'perc')
        for t,l,m in mel("B4:5 G4:5 E4:10 | C5:5 G4:5 E4:10 | A4:5 C5:5 E5:10 | D5:5 E5:15")[0]: glock(s,m+12,t,.5)
    T=s.T; O=0
    if 'g_green' in T:
        for c,pn in (('green',0),('black',1)): y=lv(gate(T['g_'+c],amp(T['g_'+c],30,0),.02),-19); a=np.zeros_like(y); a[:,pn]=y[:,pn]; a[:,1-pn]=y[:,1-pn]*.12; O=plus(O,a)
    if 'lead' in T: O=plus(O,lv(rev(gate(T['lead'],amp(T['lead'],18,1.),.02),HL,.2),-19.5))
    if 'gt' in T: O=plus(O,lv(rev(clean(T['gt']),HL,.3),-20))
    if 'brass' in T: O=plus(O,lv(rev(peak(flt(T['brass'],'highpass',150),2600,3),HL,.26),-19.5))
    if 'str' in T: O=plus(O,lv(rev(flt(T['str'],'highpass',150),HL,.3),-23 if win else -21))
    if 'kit' in T: k=shelf(peak(T['kit'],62,3),8000,3.5); O=plus(O,lv(rev(comp(k,-20,3),RM,.18),-16.5))
    if 'bass' in T: O=plus(O,lv(flt(T['bass'],'lowpass',1400),-20.5 if win else -24))
    if 'perc' in T: O=plus(O,lv(rev(T['perc'],HL,.25),-22 if win else -27))
    if 'glk' in T: O=plus(O,lv(rev(flt(T['glk'],'highpass',500),HL,.35),-25))
    e=np.abs(O).max(1); n=np.where(e>.004*e.max())[0][-1]; return fade(O[:n],.0005,.8)
def stinger(us):
    s=Song(3); ns=((0,59,1.8),(2,62,1.8),(4,64,9)) if us else ((0,59,2.6),(3,58,2.6),(6,57,9))
    for t,m,l in ns:
        for c in ('green','black'): [put(s.tr('g_'+c),cut(get(G[c],q,rr(c+str(q))),l*S16,.05),t*S16+.005+abs(hum(3)),1.) for q in ((m-12-(0 if us else 0),m-5,m) if us else (m-12,m-6))]
        for v,q in ((-.3,m),(.3,m+12 if us else m),(0,m+7 if us else m+6)): s.one(cut(norm(get(TPS if (l>3 and q>=53) else TPT if q>=53 else TBS,q,rr('st'))),l*S16*.95,.1),t-.15,.4,v,'brass',5)
        s.drum('snare' if t<4 else 'cr1',t,1.); s.drum('kick',t,1.); s.one(norm(load(TL[0])),t,.5,.2,'perc')
    T=s.T; O=0
    for c,pn in (('green',0),('black',1)): y=lv(gate(T['g_'+c],amp(T['g_'+c],30,0),.02),-19); a=np.zeros_like(y); a[:,pn]=y[:,pn]; a[:,1-pn]=y[:,1-pn]*.12; O=plus(O,a)
    O=plus(O,lv(rev(peak(flt(T['brass'],'highpass',150),2600,3),HL,.26),-18.5)); O=plus(O,lv(rev(shelf(T['kit'],8000,3),RM,.2),-17.5)); O=plus(O,lv(T['perc'],-22)); e=np.abs(O).max(1); n=np.where(e>.01*e.max())[0][-1]; return fade(O[:min(n,int(2.0*SR))],.0005,.5)
if __name__=='__main__':
    import tag, sys
    if 'jingles' not in sys.argv: y,parts=title(); g=.62/np.abs(y).max() if np.abs(y).max()>.62 else 1; y=limiter(y*db(-17-rms(y)),.8); print('title',round(len(y)/SR,2),rms(y),tag.tag(y[SR*12:SR*22],SR,'ced',6)); export('m_title',y,1.,104)
    for k,v in dict(win=ending(True),lose=ending(False),pt_us=stinger(True),pt_them=stinger(False)).items(): v=limiter(v*db(-14.5-rms(v)),.86); print(k,round(len(v)/SR,2),round(float(rms(v)),1),tag.tag(v,SR,'ced',6)); save('j_'+k,v)
