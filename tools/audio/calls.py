# final player calls (best speakers found by voices.py), PA announcer and the stands' chants locked to the 172 bpm match song
from voices import *; import pickle, tag; from base import *; import base
R=np.random.default_rng(31)
def calls():
    K=json.load(open('/tmp/snd/v/keep.json')); out={}
    for fn,m in K.items():
        k,i,j=fn.split('_'); t,se,w,st,h=L[k][int(i)]
        if m['q']<.34 and len(t)>2: continue
        up={'hit':6.5,'block':6.,'good':6.,'big':5.5,'quick':5.5,'set':5.}.get(k,4.6)+R.uniform(-.5,.6); y=shout(say(t,m['s'],1.08),semi=up,wide=1.28,tilt=4.,stretch=.88 if k=='hit' else 1.04,hold=.07 if k=='good' and h else None,formant=1.015,sat=1.35); x=polish(y); z=np.stack([x,x],1); z=rev(np.concatenate([z,np.zeros((int(.8*SR),2),np.float32)]),hall(1.6,.014,5200,9),.13); e=np.abs(z).max(1); n=np.where(e>.004*e.max())[0][-1]; z=fade(z[:n],.001,.2); out[fn]=z/np.abs(z).max()*.9
    return out
PA=dict(start='比賽開始！',vs_iron='港灣颶風，對上，鐵壁鋼構！',vs_bolt='港灣颶風，對上，閃電宅配！',vs_crown='港灣颶風，對上，王座電機！',pt_gale='得分，港灣颶風！',pt_iron='得分，鐵壁鋼構！',pt_bolt='得分，閃電宅配！',pt_crown='得分，王座電機！',ace='發球得分！',stuff='攔網得分！',mp='賽末點！',win_gale='比賽結束，獲勝的是，港灣颶風！',win_iron='比賽結束，獲勝的是，鐵壁鋼構！',win_bolt='比賽結束，獲勝的是，閃電宅配！',win_crown='比賽結束，獲勝的是，王座電機！')
def pa(sid=98):
    out={}; H=hall(2.4,.035,3600,14)
    for k,t in PA.items():
        x=shout(say(t,sid,1.02),semi=2.2,wide=1.45,tilt=2.2,formant=1.,sat=1.3); y=np.stack([x,x],1); y=resample_poly(y,147,80,axis=0).astype(np.float32); y=flt(flt(y,'highpass',230),'lowpass',5600); y=peak(y,1900,5,.8); y=comp(y,-24,5,.004,.1,6); d=np.zeros((len(y)+int(2.4*SR),2),np.float32); d[:len(y)]+=y; n=int(.105*SR); d[n:n+len(y),1]+=y[:,1]*.35; n=int(.142*SR); d[n:n+len(y),0]+=y[:,0]*.28; z=rev(d,H,.34); e=np.abs(z).max(1); q=np.where(e>.006*e.max())[0][-1]; z=fade(z[:q],.002,.4); out[k]=z/np.abs(z).max()*.85; print(k,round(len(z)/SR,2),asr(out[k][:,0],SR),flush=True)
    return out
# --- chants: four bars, "XX / 加油 / clap clap clap-clap clap" ---
BEAT=60/172
def align(x,cuts): # move syllable starts onto the beat; cuts: [(src fraction, beats)]
    f0,sp,ap=world(x); n=len(f0); src=[0]; dst=[0]; 
    for a,b in cuts: src.append(a*n); dst.append(b*BEAT/.005)
    m=int(dst[-1]); i=np.clip(np.round(np.interp(np.arange(m),dst,src)).astype(int),0,n-1); return f0[i],sp[i],ap[i]
def chantv(txt,sid,beats,semi,seed):
    r=np.random.default_rng(seed); x=say(txt,sid,1.05); f0,sp,ap=align(x,[(.46,1.),(.97,beats-.18)]); v=f0>0
    if v.sum()<5: return None
    med=np.exp(np.log(f0[v]).mean()); up=2**((semi+r.uniform(-1.5,1.5))/12); f=np.where(v,med*up*(np.where(v,f0,med)/med)**.8,0); F=np.linspace(0,FS/2,sp.shape[1]); o=np.clip(np.log2(np.maximum(F,1)/900),-1.6,2.1); y=pw.synthesize(f,np.ascontiguousarray(np.maximum(sp*10**(4.2*o/10),1e-16)),np.ascontiguousarray(np.clip(ap+.03,1e-4,.999)),FS,5.); y=np.tanh(y/(np.abs(y).max()+1e-9)*1.5); return resample_poly(y,147,80).astype(np.float32)
def chant(name,n=64,men=.35,bars=4,seed=0):
    from crowd import CLP,CLR,WOM,MEN,pl,HALL
    r=np.random.default_rng(seed); D=bars*4*BEAT; B=np.zeros((int((D+4)*SR),2),np.float32); ppl=[(int(r.choice(MEN)) if r.random()<men else int(r.choice(WOM)),r.uniform(-1,1),r.random()**.7,r.normal(0,.022)) for _ in range(n)]
    for i,(s,p,far,lag) in enumerate(ppl):
        a=chantv(name+'！',s,2.,8 if s<58 else 10,i*7+seed); b=chantv('加油！',s,2.,8 if s<58 else 10,i*7+3+seed)
        for q in range(0,bars,2):
            for y,at in ((a,0),(b,2)):
                if y is not None: pl(B,y,(q*4+at)*BEAT+.02+lag+r.normal(0,.012),.16*r.uniform(.4,1.),p,far)
    for q in range(0,bars,2):
        for at in (4,5,6,6.5,7):
            for _ in range(46): x=CLP[r.integers(len(CLP))]; x=repitch(x,r.uniform(-5,3)); x=x[:int(.12*SR)]/(np.abs(x).max()+1e-9); put(B,x,(q*4+at)*BEAT+.02+r.normal(0,.016),.20*r.uniform(.4,1.),r.uniform(-1,1))
    y=rev(B,HALL,.30); m=int(round(D*SR)); z=y[:m].copy(); t=y[m:]; z[:min(m,len(t))]+=t[:m]; z=flt(np.concatenate([z[-9000:],z]),'highpass',170)[9000:]; z=peak(z,2400,2.5,.8); return z/np.abs(z).max()*.85
if __name__=='__main__':
    P='/tmp/snd/'; what=sys.argv[1:] or ['calls','pa','chant']
    if 'calls' in what: c=calls(); pickle.dump(c,open(P+'calls.pkl','wb')); print(len(c),'calls',round(sum(len(v) for v in c.values())/SR,1),'s')
    if 'pa' in what: pickle.dump(pa(),open(P+'pa.pkl','wb'))
    if 'chant' in what:
        O={}
        for k,nm in dict(gale='颶風',iron='鐵壁',bolt='閃電',crown='王座').items(): O[k]=chant(nm,64 if k=='gale' else 44,seed=len(nm)+ord(k[0])); print('chant',k,round(len(O[k])/SR,3),tag.tag(O[k],SR,'ced',6),asr(O[k][:int(2.9*SR),0],SR),flush=True)
        pickle.dump(O,open(P+'chant.pkl','wb'))
