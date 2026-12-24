# Judges everything in /opt/tts/low: right words, same person, a woman's pitch and throat, how natural. writes /opt/tts/low/eval.json ; run natural.py low and gender.py low first
import sys,glob,os,json,re,difflib,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf, sherpa_onnx as so
from pypinyin import lazy_pinyin; from scipy.signal import resample_poly; from opencc import OpenCC; from woman import look; import importlib.util
src=open('/home/claude/volley/tools/audio/recast4.py').read(); ns={}; exec('\n'.join(l for l in src.split('\n')[5:] if not l.startswith('from qwen')).split("if __name__")[0],ns); REF,LINES=ns['REF'],ns['LINES']
R0=json.load(open('/opt/tts/low/refs.json')) if os.path.exists('/opt/tts/low/refs.json') else {}; TXT={n:t for L in LINES.values() for n,t,s in L}; TXT.update({x[0]:x[1] for x in R0.get('_more',[])})
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=1,use_itn=False)
E=so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model='/opt/tts/m/camp.onnx',num_threads=1)); cc=OpenCC('t2s'); nz=lambda t:''.join(c for c in t if '\u4e00'<=c<='\u9fff'); SAME={'lou':'le','luo':'le','lo':'le'}; py=lambda t:[SAME.get(a,a) for a in lazy_pinyin(cc.convert(nz(t)))]
N=json.load(open('/opt/tts/natural.json')); G=json.load(open('/opt/tts/gender.json')); F='/opt/tts/low/eval.json'; J=json.load(open(F)) if os.path.exists(F) else {}
for f in sorted(glob.glob('/opt/tts/low/*.wav')):
    k=os.path.basename(f)[:-4]
    if k not in J:
        t=REF[re.match(r'ref_.*_(S|W)_\d+$',k).group(1)][0] if k.startswith('ref_') else TXT.get(re.sub(r'_n\d+$','',k),''); x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); m=np.abs(y); w=np.where(m>.03*m.max())[0]
        if len(w)<800: continue
        a,b=w[0],w[-1]; z=y[max(0,a-800):b+1600]; s=R.create_stream(); p=np.zeros(4800,np.float32); s.accept_waveform(16000,np.concatenate([p,z,p])); R.decode_stream(s); r=s.result
        e=E.create_stream(); zz=np.tile(z,max(1,int(np.ceil(16000*1.6/len(z))))); e.accept_waveform(16000,zz); e.input_finished(); v=np.array(E.compute(e)); v/=np.linalg.norm(v); d=look(f)
        J[k]=dict(ok=round(difflib.SequenceMatcher(None,py(r.text),py(t)).ratio(),2),txt=r.text,emo=r.emotion.strip('<|>'),dur=round((b-a)/16000,2),f0=d['f0'],lo=d['lo'],vt=d['vt'],v=[round(float(c),4) for c in v])
    J[k]['nat']=N.get('l:'+k); J[k]['fem']=G.get('low:'+k)
json.dump(J,open(F,'w'))
for k,d in J.items(): print(k.ljust(24),'ok',d['ok'],'pitch',d['f0'],'low',d['lo'],'tract',d['vt'],'female',d['fem'],'natural',d['nat'],d['emo'][:8],d['dur'],'s',d['txt'][:26])
