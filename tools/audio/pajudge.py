# picks the better of the announcer's takes for every announcement -> /opt/tts/pa.json
import sys,os,json,glob,difflib,re; sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf, sherpa_onnx as so; from pypinyin import lazy_pinyin; from scipy.signal import resample_poly
src=open('/home/claude/volley/tools/audio/pa3.py').read(); ns={}; exec(src[src.index('PA=dict('):src.index("REF=")],ns); PA=ns['PA']; N=json.load(open('/opt/tts/natural.json')) if os.path.exists('/opt/tts/natural.json') else {}
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=1,use_itn=False); nz=lambda t:''.join(c for c in t if '\u4e00'<=c<='\u9fff'); O={}
for k,t in PA.items():
    best=None
    for f in sorted(glob.glob(f'/opt/tts/pa/{k}_[0-9].wav')):
        x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); p=np.zeros(4800,np.float32); s=R.create_stream(); s.accept_waveform(16000,np.concatenate([p,y,p])); R.decode_stream(s); r=s.result; g,q=lazy_pinyin(nz(r.text)),lazy_pinyin(nz(t)); ok=difflib.SequenceMatcher(None,g,q).ratio(); w=np.where(np.abs(x)>.03*np.abs(x).max())[0]; d=(w[-1]-w[0])/sr; n=len(nz(t)); rate=n/max(d,.1); sc=ok*3+N.get('p:'+os.path.basename(f)[:-4],2)*.4-max(0,2.6-rate)*.6-max(0,rate-7)*.4
        if best is None or sc>best[0]: best=(sc,f,ok,r.text,round(d,2))
    O[k]=best[1]; print(k,t,'->',best[3],round(best[2],2),best[4],'s',os.path.basename(best[1])[-5])
json.dump(O,open('/opt/tts/pa.json','w'))
