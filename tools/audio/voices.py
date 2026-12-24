# Player calls, announcer lines (raw TTS -> shout), checked by a speech recogniser
from say import *; import json, sys, soundfile as sf
from base import flt,peak,shelf,comp,db,rms,resample_poly
V=[21,4,16,50,19,12,51,47]            # eight different women, normal adult speaking pitch 224-253 Hz
L=dict( # key: [(text, semitone rise, width, stretch, hold)]
 mine=[('我來！',5,1.4,1.05,0),('來！',6,1.3,1.15,.05),('我的！',5,1.4,1.,0),('這球我來！',4,1.4,.95,0),('來！',7,1.5,1.25,.10)],
 save=[('救到了！',6,1.5,1.,0),('還沒完！',6,1.5,1.,0),('休想！',7,1.5,1.1,0),('別落地！',6,1.5,1.,0)],
 set=[('給妳！',5,1.4,1.05,0),('上！',7,1.4,1.2,.10),('交給妳！',5,1.4,1.,0),('打吧！',6,1.4,1.05,0),('就是現在！',5,1.4,.95,0)],
 quick=[('快攻！',6,1.4,.95,0),('走！',7,1.4,1.1,.05)],
 ask=[('給我！',6,1.5,1.05,0),('這邊！',6,1.4,1.05,0),('我在這！',5,1.4,1.,0),('托給我！',6,1.4,1.,0)],
 hit=[('喝！',8,1.4,1.1,.06),('哈！',8,1.4,1.1,.08),('嘿！',8,1.4,1.15,.08),('呀！',9,1.4,1.2,.12),('喝啊！',8,1.5,1.1,.10)],
 big=[('接招！',7,1.5,1.05,0),('給我落地！',7,1.5,1.,0),('看我的！',7,1.5,1.05,0),('這球收下了！',6,1.5,1.,0)],
 block=[('攔！',8,1.4,1.2,.10),('擋住！',7,1.5,1.05,0),('別想過！',7,1.5,1.,0)],
 good=[('漂亮！',7,1.6,1.1,.06),('好球！',7,1.6,1.15,.10),('太棒了！',6,1.6,1.05,.06),('做得好！',6,1.6,1.05,.04),('就是這樣！',6,1.5,1.,0),('耶！',9,1.4,1.3,.25)],
 more=[('再一球！',6,1.6,1.05,.05),('一口氣拿下！',5,1.5,1.,0),('下一球也要拿！',5,1.5,.97,0)],
 ok=[('沒關係！',5,1.5,1.05,0),('沒事沒事！',5,1.5,1.,0),('下一球！',5,1.5,1.05,0),('穩住！',5,1.4,1.1,0),('抬頭！',5,1.4,1.05,0)],
 serve=[('發球小心！',5,1.4,1.,0),('接好這球！',5,1.4,1.,0),('準備！',5,1.4,1.05,0)])
def polish(x,sr=FS): # -> 44.1k mono, close-mic call on a court
    y=np.stack([x,x],1); from math import gcd; y=resample_poly(y,147,80,axis=0).astype(np.float32); y=flt(y,'highpass',190); y=peak(y,2900,4,.8); y=peak(y,480,-2,.9); y=shelf(y,7000,2.5); y=comp(y,-20,3.5,.003,.06); m=y[:,0]; n=int(.004*44100); m[:n]*=np.linspace(0,1,n); k=int(.03*44100); m[-k:]*=np.linspace(1,0,k)**1.5; return m/np.abs(m).max()*.9
_asr=None
def asr(x,sr):
    global _asr
    if _asr is None:
        import sherpa_onnx as so; d='/tmp/snd/sherpa-onnx-paraformer-zh-small-2024-03-09/'; _asr=so.OfflineRecognizer.from_paraformer(paraformer=d+'model.int8.onnx',tokens=d+'tokens.txt',num_threads=2)
    s=_asr.create_stream(); p=np.zeros(int(sr*.25),np.float32); s.accept_waveform(sr,np.concatenate([p,x,p]).astype(np.float32)); _asr.decode_stream(s); return s.result.text
CAND=[21,4,16,50,19,12,47,28,38,24,3,32]
import unicodedata, difflib
S2T=str.maketrans('来过没给现这边讨刚块攻开给刚还别挡住过样气发备稳头关系调漂亮拦务对赢胜继续谢见应让从战两个们冲红线','來過沒給現這邊討剛塊攻開給剛還別擋住過樣氣發備穩頭關係調漂亮攔務對贏勝繼續謝見應讓從戰兩個們衝紅線')
def simi(a,b):
    f=lambda t:''.join(c for c in t.translate(S2T).replace('妳','你').replace('得','的') if '\u4e00'<=c<='\u9fff'); a,b=f(a),f(b); return difflib.SequenceMatcher(None,a,b).ratio() if b else 0
def make_line(t,s,k,se,w,st,h,r):
    raw=say(t,s,1.08); short=len(t)<=2; y=shout(raw,semi=(2.2 if short else 2.8)+r.uniform(-.5,.7)+(1.2 if k in('hit','block','good') else 0),wide=1.0+(w-1)*.8,tilt=3.6,stretch=(.86 if k=='hit' else 1.+(st-1)*.5),hold=(h*.6 if k=='good' and h else None),formant=1.01,sat=1.25); return polish(y)
if __name__=='__main__':
    import tag; sys.argv=['']; os.makedirs('/tmp/snd/v',exist_ok=True); [os.remove('/tmp/snd/v/'+f) for f in os.listdir('/tmp/snd/v')]; r=np.random.default_rng(5); keep={}
    GOOD=('Speech','Shout','Yell','Screaming','Female speech, woman speaking','Whoop'); BAD=('Sound effect','Cacophony','Speech synthesizer','Baby cry, infant cry','Bleat','Meow','Frog','Quack','Oink','Ringtone','Animal','Goat','Cat','Whimper','Fart','Groan')
    for k,A in L.items():
        for i,(t,se,w,st,h) in enumerate(A):
            R=[]
            for s in CAND:
                m=make_line(t,s,k,se,w,st,h,r); q=simi(asr(m,44100),t); d=dict(tag.tag(m,44100,'ced',15,1.)); g=sum(d.get(x,0) for x in GOOD)-sum(d.get(x,0) for x in BAD); R.append((q*1.4+g*.8,s,q,g,m))
            R.sort(key=lambda z:-z[0]); print(k,i,t,[(z[1],round(z[2],2),round(z[3],2),round(len(z[4])/44100,2)) for z in R[:3]],flush=True)
            for j,z in enumerate(R[:3]): fn=f'{k}_{i}_{j}'; sf.write(f'/tmp/snd/v/{fn}.wav',z[4],44100); keep[fn]=dict(t=t,s=z[1],q=round(z[2],2),g=round(z[3],2))
    json.dump(keep,open('/tmp/snd/v/keep.json','w'),ensure_ascii=False)
