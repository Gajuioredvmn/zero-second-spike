# Listens to every take: does it say the line, is it the same person, how does it feel, is it clean? writes /opt/tts/judge.json
import sys,glob,os,json; sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf, sherpa_onnx as so, onnxruntime as ort, difflib, warnings; warnings.filterwarnings('ignore')
from pypinyin import lazy_pinyin; from scipy.signal import resample_poly; from cast3 import LN
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=1,use_itn=False)
E=so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model='/opt/tts/m/camp.onnx',num_threads=1)); M=ort.InferenceSession('/opt/tts/m/dnsmos.onnx',providers=['CPUExecutionProvider'])
nz=lambda t:''.join(c for c in t if '\u4e00'<=c<='\u9fff'); from opencc import OpenCC; cc=OpenCC('t2s'); SAME={'lou':'le','luo':'le','lo':'le'}; py=lambda t:[SAME.get(a,a) for a in lazy_pinyin(cc.convert(nz(t)))]; T={a[0]:a for a in LN}; F='/opt/tts/judge.json'; J=json.load(open(F)) if os.path.exists(F) else {}
def f0(x,sr=16000):
    n=int(.04*sr); h=int(.01*sr); o=[]
    for i in range(0,len(x)-n,h):
        w=x[i:i+n]*np.hanning(n); e=(w*w).mean()
        if e<1e-5: o.append(0); continue
        s=np.fft.rfft(w,4*n); r=np.fft.irfft(np.abs(s)**2)[:n]; r/=r[0]+1e-9; a,b=int(sr/620),int(sr/120); k=a+int(np.argmax(r[a:b])); o.append(sr/k if r[k]>.42 else 0)
    return np.array(o)
for f in sorted(glob.glob('/opt/tts/takes/*.wav')):
    k=os.path.basename(f)[:-4]
    if k in J: continue
    id_=k.rsplit('_',1)[0]
    if id_ not in T: continue
    x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); m=np.abs(y); th=.03*m.max(); w=np.where(m>th)[0]
    if len(w)<800: J[k]=dict(ok=0); continue
    a,b=w[0],w[-1]; z=y[max(0,a-800):b+1600]; s=R.create_stream(); p=np.zeros(4800,np.float32); s.accept_waveform(16000,np.concatenate([p,z,p])); R.decode_stream(s); r=s.result; g=py(r.text); q=py(T[id_][3]); sim=difflib.SequenceMatcher(None,g,q).ratio()
    e=E.create_stream(); zz=np.tile(z,max(1,int(np.ceil(16000*1.6/len(z))))); e.accept_waveform(16000,zz); e.input_finished(); v=np.array(E.compute(e)); v/=np.linalg.norm(v); q9=np.tile(z,int(np.ceil(144160/len(z))))[:144160]; mos=M.run(None,{'input_1':q9[None].astype(np.float32)})[0][0]; h=f0(z); h=h[h>0]
    J[k]=dict(ok=round(sim,2),txt=r.text,emo=r.emotion.strip('<|>'),ev=r.event.strip('<|>'),mos=[round(float(c),2) for c in mos],dur=round((b-a)/16000,2),f0=[round(float(c)) for c in np.percentile(h,[10,50,90])] if len(h)>5 else [0,0,0],rms=round(float(np.sqrt((z**2).mean())),3),v=[round(float(c),4) for c in v])
json.dump(J,open(F,'w')); print(len(J))
