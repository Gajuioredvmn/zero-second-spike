# The stands: every cheer, sigh and chant is a pile of separate voices (100 speakers) plus recorded hand claps, in one hall
from say import *; from base import *; import tag, sys, soundfile as sf
R=np.random.default_rng(77); HALL=hall(2.1,.02,4800,12); WOM=[int(k) for k in range(3,58)]; MEN=[int(k) for k in range(58,103)]
CLP=[load(f) for f in sorted(glob.glob(S+'VCSL/Idiophones/Struck Idiophones/Claps/SoloClap*.wav'))]; CLR=[load(f) for f in sorted(glob.glob(S+'VCSL/Idiophones/Struck Idiophones/Claps/Clap_rr*.wav'))]
_w={}
def vowel(txt,sid):
    k=(txt,sid)
    if k not in _w:
        x=say(txt,sid,.9); f0,sp,ap=world(x); v=f0>0; e=np.where(v,sp.sum(1),0); c=np.convolve(e,np.ones(9)/9,'same'); k0=int(np.argmax(c)); _w[k]=(f0,sp,ap,k0,float(np.exp(np.log(f0[v]).mean())) if v.sum()>3 else 200.)
    return _w[k]
def cheer(txt,sid,dur,peak_semi,shape,tilt=4.,seed=0): # shape: list of (u, semitones) control points
    f0,sp,ap,k0,med=vowel(txt,sid); r=np.random.default_rng(seed); m=int(dur/.005); on=min(k0,int(.10/.005)); 
    idx=np.concatenate([np.arange(k0-on,k0),np.clip(k0+np.round(5*np.sin(np.arange(max(1,m-on))*r.uniform(.05,.12)+r.random()*6)+2*np.sin(np.arange(max(1,m-on))*.37)).astype(int),0,len(f0)-1)])[:m]; m=len(idx)
    u=np.linspace(0,1,m); c=np.interp(u,[a for a,_ in shape],[b for _,b in shape]); wob=np.cumsum(r.standard_normal(m)); wob=(wob-np.linspace(wob[0],wob[-1],m)); wob=wob/(np.abs(wob).max()+1e-9)*.6; f=med*2**((peak_semi+c+wob+.18*np.sin(2*np.pi*r.uniform(4.5,6.5)*np.arange(m)*.005))/12)
    F=np.linspace(0,FS/2,sp.shape[1]); o=np.clip(np.log2(np.maximum(F,1)/900),-1.6,2.1); S_=np.maximum(sp[idx]*10**(tilt*o/10),1e-16); A=np.clip(ap[idx]+.04,1e-4,.999); y=pw.synthesize(f.astype(np.float64),np.ascontiguousarray(S_),np.ascontiguousarray(A),FS,5.); n=len(y); t=np.linspace(0,1,n); e=np.minimum(1,t*dur/.07)*np.minimum(1,(1-t)/.28)**1.2; y=y/(np.abs(y).max()+1e-9)*e; y=np.tanh(y*1.4); return resample_poly(y,147,80).astype(np.float32)
def pl(B,y,t,g,pan,far): # far: 0 near .. 1 back row
    if far>.01: y=flt(y[:,None],'lowpass',9000*(1-far*.72),1)[:,0]
    put(B,np.repeat(y[:,None],2,1),t,g*(1-.55*far),pan)
def claps(B,n,t0,t1,rate=(3.4,5.2),g=.10,sync=None):
    for i in range(n):
        x=CLP[R.integers(len(CLP))]; x=repitch(x,R.uniform(-5,4)); x=x[:int(.12*SR)]/(np.abs(x).max()+1e-9); x=flt(x,'lowpass',R.uniform(2500,9000),1); p=R.uniform(-1,1); v=g*R.uniform(.25,1.); hz=R.uniform(*rate); t=t0+R.uniform(0,.5)*(1/hz)*3; end=t1-R.uniform(0,(t1-t0)*.45)
        while t<end: put(B,x,t,v*R.uniform(.7,1.),p); t+=1/hz*(1+R.normal(0,.05))
def mixdown(B,wet=.55,pre=None,rt=None):
    y=rev(B,HALL,wet); y=flt(y,'highpass',140); y=peak(y,2600,2.,.7); return y
def crowd(n,dur,words,semi,shape,spread=.35,tilt=4.,men=.42,at=0.):
    B=np.zeros((int((dur+spread*2+2.4)*SR),2),np.float32)
    for i in range(n):
        m=R.random()<men; sid=int(R.choice(MEN if m else WOM)); w=words[R.integers(len(words))]; d=dur*R.uniform(.45,1.05); y=cheer(w,sid,max(.35,d),R.uniform(*semi)+(3 if m else 0),shape,tilt,int(R.integers(1e9))); pl(B,y,at+abs(R.normal(0,spread)),.16*R.uniform(.35,1.),R.uniform(-1,1),R.random()**.7)
    return B
def norm_(x,pk=.9): return x/np.abs(x).max()*pk
def trim(x,th=.004): m=np.abs(x).max(1); i=np.where(m>th*m.max())[0][-1]; return fade(x[:i],.002,.35)
OUT={}
YE=['耶！','呀！','哇！']; HI=(9,16); SH=[(0,-6),(.10,0),(.55,-1),(1,-7)]
def go(k):
    if k=='cheer_big': B=crowd(110,2.3,YE,HI,SH,.20,men=.3); claps(B,80,.25,3.4,g=.12); x=mixdown(B,.32)
    if k=='cheer_mid': B=crowd(64,1.5,YE,(8,14),SH,.18,men=.35); claps(B,44,.2,2.3,g=.11); x=mixdown(B,.32)
    if k=='cheer_long':
        B=np.zeros((int(8.5*SR),2),np.float32)
        for t,n,d,sm in ((0,100,2.2,HI),(1.35,80,1.9,(8,15)),(2.6,70,1.9,(8,14)),(3.9,46,1.6,(7,13))): q=crowd(n,d,YE,sm,SH,.24,men=.33); put(B,q,t,1.)
        claps(B,120,.3,6.2,g=.12); x=mixdown(B,.34)
    if k=='ooh': B=crowd(64,1.0,['喔！','哇！'],(6,12),[(0,-5),(.45,1),(.7,2),(1,-3)],.09,3.,men=.4); x=mixdown(B,.32)
    if k=='gasp': B=crowd(55,.55,['啊！','呀！'],(9,15),[(0,-3),(.25,2),(1,-1)],.05,3.5,men=.25); x=mixdown(B,.32)
    if k=='aww': B=crowd(64,1.35,['啊！','唉！','哎！'],(4,10),[(0,1),(.2,1),(1,-9)],.14,2.,men=.4); x=mixdown(B,.34)
    if k=='applause': B=np.zeros((int(6.4*SR),2),np.float32); claps(B,170,.0,4.6,g=.18); x=mixdown(B,.45)
    if k in('murmur','excite'): # circular loops
        T_=['今天的比賽真的很精彩，妳有看到剛剛那一球嗎。','她跳得好高，怎麼有辦法打到那個位置。','下一局應該會更激烈，我覺得主場比較有機會。','等一下要不要去買飲料，順便去一下洗手間。','那個舉球員很厲害，每次都騙過對方的攔網。','加油加油，再得一分就追平了。','我們上次來看的時候，也是打到最後一分。','攔網要再早一點起跳，不然來不及。','剛剛那顆是界內還是界外，我這邊看不清楚。','左邊那個發球好強，球速很快。']; D=11.0 if k=='murmur' else 9.0; B=np.zeros((int((D+6)*SR),2),np.float32)
        for i in range(70 if k=='murmur' else 36):
            m=R.random()<.45; sid=int(R.choice(MEN if m else WOM)); y=say(T_[R.integers(len(T_))],sid,float(np.round(R.uniform(.95,1.2),1))); y=resample_poly(y,147,80).astype(np.float32); y=y/np.abs(y).max(); pl(B,y,R.uniform(0,D),.10*R.uniform(.3,1.),R.uniform(-1,1),.35+.65*R.random())
        if k=='excite':
            for j in range(14):
                t=j*D/14+R.uniform(-.2,.2)
                for i in range(18): m=R.random()<.35; sid=int(R.choice(MEN if m else WOM)); y=cheer(YE[R.integers(3)],sid,R.uniform(.6,1.7),R.uniform(8,15)+(3 if m else 0),SH,4.,int(R.integers(1e9))); pl(B,y,max(0,t+abs(R.normal(0,.2))),.13*R.uniform(.3,1.),R.uniform(-1,1),R.random()**.6)
            claps(B,60,0,D+1.5,g=.10)
        y=rev(B,HALL,.75 if k=='murmur' else .36); n=int(D*SR); z=y[:n].copy(); t=y[n:]; z[:min(n,len(t))]+=t[:n]; x=flt(np.concatenate([z[-8000:],z]),'highpass',130)[8000:]; x=norm_(x,.8); OUT[k]=x; return x
    x=norm_(trim(x)); OUT[k]=x; return x
if __name__=='__main__':
    import pickle
    if os.path.exists('/tmp/snd/crowd.pkl'): OUT.update(pickle.load(open('/tmp/snd/crowd.pkl','rb')))
    for k in (sys.argv[1:] or ('cheer_mid','cheer_big','ooh','aww','gasp','applause','murmur','excite','cheer_long')):
        x=go(k); print(k,round(len(x)/SR,2),tag.tag(x,44100,'ced',6),flush=True); sf.write(f'/tmp/snd/out/c_{k}.wav',x,SR); pickle.dump(OUT,open('/tmp/snd/crowd.pkl','wb'))
