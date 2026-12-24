# Acted voices: our own synthetic speakers perform a line (pitch curve, tempo, breath, loudness), an expressive model re-speaks it in that manner,
# and three listeners (speech recogniser, emotion recogniser, sound tagger) choose the best take.
import sys; sys.path.insert(0,'/home/claude/volley/tools/audio'); import warnings; warnings.filterwarnings('ignore')
from say import *; import sherpa_onnx as so, time, re, json, difflib
Z='/tmp/snd/dl/sherpa-onnx-zipvoice-distill-int8-zh-en-emilia/'; _z=None
def zip_():
    global _z
    if _z is None:
        c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(zipvoice=so.OfflineTtsZipvoiceModelConfig(tokens=Z+'tokens.txt',encoder=Z+'encoder.int8.onnx',decoder=Z+'decoder.int8.onnx',vocoder='/tmp/snd/dl/vocos_24khz.onnx',data_dir=Z+'espeak-ng-data',lexicon=Z+'lexicon.txt'),num_threads=2)); _z=so.OfflineTts(c)
    return _z
def respeak(txt,ptxt,px,speed=1.,steps=6,seed=None):
    a=zip_().generate(txt,ptxt,px.astype(np.float32).tolist(),FS,speed=speed,num_steps=steps); x=np.array(a.samples,np.float32); sr=a.sample_rate
    if sr!=FS: from scipy.signal import resample_poly; from math import gcd; g=gcd(sr,FS); x=resample_poly(x,FS//g,sr//g).astype(np.float32)
    m=np.abs(x); i=np.where(m>.02*m.max())[0]; return x[max(0,i[0]-240):i[-1]+1200] if len(i) else x
_s=None
def feel(x,sr=FS): # -> text, emotion, event
    global _s
    if _s is None: d='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; _s=so.OfflineRecognizer.from_sense_voice(model=d+'model.int8.onnx',tokens=d+'tokens.txt',language='zh',num_threads=2,use_itn=False)
    s=_s.create_stream(); p=np.zeros(int(sr*.3),np.float32); s.accept_waveform(sr,np.concatenate([p,x.astype(np.float32),p])); _s.decode_stream(s); r=s.result; return r.text,getattr(r,'emotion',''),getattr(r,'event','')
S2T=None
def norm(t): return ''.join(c for c in t if '\u4e00'<=c<='\u9fff')
from pypinyin import lazy_pinyin
def same(a,b): # how close it sounds, compared by syllables
    p,q=lazy_pinyin(norm(a)),lazy_pinyin(norm(b)); return difflib.SequenceMatcher(None,p,q).ratio() if q else 0.
_w={}
def wcache(x):
    k=(len(x),float(x[len(x)//2]),float(x[len(x)//3]))
    if k not in _w:
        if len(_w)>12: _w.clear()
        _w[k]=world(x)
    return _w[k]
# --- acting: everything a voice does when it means it ---
def act(x,semi=0.,wide=1.,curve=None,tempo=1.,energy=0.,breath=0.,creak=0.,shake=0.,formant=1.,hold=0.,accent=None):
    """curve: [(0..1, semitones)] added pitch line; tempo: list of (0..1, speed) or a number; energy: brighter/tenser voice in dB per octave; accent: (0..1 place, semitones)"""
    f0,sp,ap=wcache(x); v=f0>0; n=len(f0)
    if v.sum()<5: return x
    med=np.exp(np.log(f0[v]).mean()); u=np.linspace(0,1,n); st=np.zeros(n)
    if curve: a,b=zip(*curve); st+=np.interp(u,a,b)
    if accent: st+=accent[1]*np.exp(-((u-accent[0])/.10)**2)
    g=np.where(v,med*(np.where(v,f0,med)/med)**wide*2**((semi+st)/12),0)
    if isinstance(tempo,(int,float)): tempo=[(0,tempo),(1,tempo)]
    a,b=zip(*tempo); sp_=np.interp(u,a,b); t=np.cumsum(1/sp_); t=np.concatenate([[0],t]); m=int(t[-1]); idx=np.clip(np.interp(np.arange(m),t,np.arange(n+1)),0,n-1)
    if hold: e=np.convolve(np.where(v,sp.sum(1),0),np.ones(9)/9,'same'); k=int(np.argmax(e)); j=int(np.argmin(np.abs(idx-k))); h=int(hold/.005); w=k+2.5*np.sin(np.arange(h)*.21)+1.5*np.sin(np.arange(h)*.57); idx=np.concatenate([idx[:j],np.clip(w,0,n-1),idx[j:]]); m=len(idx)
    i0=np.floor(idx).astype(int); i1=np.minimum(i0+1,n-1); w=(idx-i0)[:,None]; vv=v[np.round(idx).astype(int)]; lg=np.where(g>0,np.log(np.maximum(g,1)),np.nan); 
    gg=np.interp(np.arange(n),np.where(v)[0],np.log(g[v])); g2=np.where(vv,np.exp(gg[i0]*(1-w[:,0])+gg[i1]*w[:,0]),0); s2=np.exp(np.log(sp[i0]+1e-16)*(1-w)+np.log(sp[i1]+1e-16)*w); a2=ap[i0]*(1-w)+ap[i1]*w; tt=np.arange(m)*.005; r=np.random.default_rng(m)
    if shake: g2=np.where(g2>0,g2*2**(shake*np.sin(2*np.pi*(6.3*tt+.15*np.sin(2*np.pi*1.3*tt)))/12),0)
    g2=np.where(g2>0,g2*(1+.005*r.standard_normal(m)),0)
    F=np.linspace(0,FS/2,s2.shape[1])
    if formant!=1: src=np.clip(F/formant,0,FS/2)/(FS/2)*(len(F)-1); q=src.astype(int); q1=np.minimum(q+1,len(F)-1); f=src-q; s2=s2[:,q]*(1-f)+s2[:,q1]*f
    o=np.clip(np.log2(np.maximum(F,1)/900),-1.6,2.1); s2=s2*10**(energy*o/10)
    if breath: hi=np.clip((F-1200)/2500,0,1); a2=np.clip(a2+breath*hi+breath*.25,1e-4,.999)
    if creak: k=(np.sin(2*np.pi*np.cumsum(np.where(g2>0,g2,100))*.005/2)>0); s2=s2*np.where(k,1,1-creak)[:,None]
    y=pw.synthesize(g2,np.ascontiguousarray(np.maximum(s2,1e-16)),np.ascontiguousarray(a2),FS,5.); return (y/(np.abs(y).max()+1e-9)).astype(np.float32)
