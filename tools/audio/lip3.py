# Mouth shapes for a finished take: which vowel is sounding, and how loud, every 60 ms. Returns 'a7i5…'
import numpy as np; from pypinyin import pinyin, Style
from scipy.signal import resample_poly
MAP={'a':'a','ai':'ai','an':'an','ang':'an','ao':'ao','e':'e','ei':'ei','en':'en','eng':'en','er':'e','i':'i','ia':'ia','ian':'ien','iang':'ian','iao':'iao','ie':'ie','in':'in','ing':'in','iong':'uon','iou':'iou','iu':'iou','o':'o','ong':'on','ou':'ou','u':'u','ua':'ua','uai':'uai','uan':'uan','uang':'uan','ue':'ue','uei':'uei','ui':'uei','uen':'uen','un':'uen','uo':'uo','v':'u','ve':'ue','van':'uen','vn':'un','ê':'e'}
BIL=set('b p m f'.split())
def syl(t):
    o=[]
    for c in t:
        if not '\u4e00'<=c<='\u9fff': continue
        i=pinyin(c,style=Style.INITIALS,strict=False)[0][0]; f=pinyin(c,style=Style.FINALS,strict=False)[0][0].replace('ü','v'); o.append((i in BIL,MAP.get(f,'e')))
    return o
_R=None
def times(y16,text): # when does each spoken character start?
    global _R
    import sherpa_onnx as so
    if _R is None: D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; _R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=2,use_itn=False)
    s=_R.create_stream(); p=np.zeros(4800,np.float32); s.accept_waveform(16000,np.concatenate([p,y16,p])); _R.decode_stream(s); r=s.result; return [(a,max(0.,b-.3)) for a,b in zip(r.tokens,r.timestamps) if a.strip() and '\u4e00'<=a.strip()[0]<='\u9fff']
def lip(x,sr,text,hop=.06):
    from math import gcd; g=gcd(16000,sr); y=resample_poly(x,16000//g,sr//g).astype(np.float32); n=int(len(y)/16000/hop)+1; h=int(16000*hop); e=np.array([np.sqrt((y[i*h:(i+1)*h]**2).mean()+1e-12) if len(y[i*h:(i+1)*h]) else 0 for i in range(n)]); e/=e.max()+1e-9; S=syl(text); T=times(y,text); on=np.where(e>.12)[0]; a,b=(on[0]*hop,(on[-1]+1)*hop) if len(on) else (0,n*hop)
    if len(T)==len(S): st=[t for _,t in T]
    else: st=[a+(b-a)*i/len(S) for i in range(len(S))]
    st=[max(a,q) for q in st]+[b]; o=''
    for i in range(n):
        t=(i+.5)*hop; k=max([j for j in range(len(S)) if st[j]<=t] or [0]); u=(t-st[k])/max(.08,st[k+1]-st[k]); bil,v=S[k]; l=int(round(min(1,e[i]**.6)*9)) if a-.05<t<b+.02 else 0
        c='n' if bil and u<.16 else v[min(len(v)-1,int(max(0,(u-.12)/.88)*len(v)))]; o+=(c if l>0 else '_')+str(l)
    return o
if __name__=='__main__':
    import soundfile as sf,sys; x,sr=sf.read(sys.argv[1],dtype='float32'); print(lip(x,sr,sys.argv[2]))
