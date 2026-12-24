# The last lines (cast5): picks the best take of each, then builds bench2.mp3 (everything of bench1 + these) and index8.json. Run natural.py new5 and gender.py new5 first. usage: pack5.py [pick]
import sys,os,json,glob,re,difflib; sys.argv0=sys.argv[:]; sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf, sherpa_onnx as so
from pypinyin import lazy_pinyin; from scipy.signal import resample_poly; import cast5; from woman import look
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=1,use_itn=False); nz=lambda t:''.join(c for c in t if '\u4e00'<=c<='\u9fff')
N=json.load(open('/opt/tts/natural.json')); G=json.load(open('/opt/tts/gender.json')); T={a[0]:a[3] for a in cast5.LN}; T.update({'pa_'+k:t for k,t in cast5.PA.items()}); BEST={}
from opencc import OpenCC; cc=OpenCC('t2s'); py=lambda t:lazy_pinyin(cc.convert(nz(t)))
for n,t in T.items():
    C=[]
    for f in sorted(glob.glob(f'/opt/tts/new5/{n}_t[0-9].wav')):
        k=os.path.basename(f)[:-4]; x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); m=np.abs(y); w=np.where(m>.03*m.max())[0]; y=y[max(0,w[0]-800):w[-1]+1600]; p=np.zeros(4800,np.float32); s=R.create_stream(); s.accept_waveform(16000,np.concatenate([p,y,p])); R.decode_stream(s); r=s.result; ok=difflib.SequenceMatcher(None,py(r.text),py(t)).ratio(); d=(w[-1]-w[0])/16000; rate=len(nz(t))/max(.2,d); fe=G.get('new5:'+k,0); na=N.get('n:'+k,2.5)
        C.append((ok*3+na*.5-max(0,2.4-rate)*.5-max(0,rate-7.5)*.4-(3 if fe<.9 else 0),k,round(ok,2),fe,na,round(d,2),r.text,look(f)['f0']))
    C.sort(reverse=True); BEST[n]=C[0]; print(n.ljust(16),t,'|',C[0][6],'| ok',C[0][2],'female',C[0][3],'natural',C[0][4],'pitch',C[0][7],C[0][5],'s take',C[0][1][-1],'| others ok',[c[2] for c in C[1:]])
if 'pick' in sys.argv0: sys.exit()
sys.argv=['pack4.py']; import pack4 as P; from pack4 import *; b={}; LIP={}
for a in cast4.LN:
    k=pick4.get(a[0])
    if not k or not later(a): continue
    x,sr=sf.read(LOW+low[a[0]]+'.wav' if a[0] in low else NEW+k+'.wav',dtype='float32'); b[a[0]]=clean(x,sr,LOUD[cast4.mood(a)])
for n,t in T.items():
    x,sr=sf.read(f'/opt/tts/new5/{BEST[n][1]}.wav',dtype='float32'); q=clean(x,sr,.95,.09) if n.startswith('pa_') else clean(x,sr,LOUD[cast5.MOOD.get(t,'S')]); b[n]=q
    if not n.startswith('pa_'): LIP[n]=lip(q[:,0],SR,t)
I=json.load(open(OUT+'index7.json')); old=set(I['bench']); I['bench']=sprite(b,'bench2'); I['lip'].update(LIP); assert old<=set(I['bench']),old-set(I['bench']); json.dump(I,open(OUT+'index8.json','w'),separators=(',',':')); print('index8 written',len(I['bench']))
