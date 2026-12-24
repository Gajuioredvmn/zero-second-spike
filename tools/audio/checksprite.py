# Listens to the finished sound files the way the game cuts them: right words at the right place, a woman's voice, no line much louder or softer than the rest. usage: checksprite.py
import sys,json,subprocess,difflib,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf, sherpa_onnx as so
from pypinyin import lazy_pinyin; from opencc import OpenCC; from scipy.signal import resample_poly; from woman import look; from cast3 import LN; import cast4
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; R=so.OfflineRecognizer.from_sense_voice(model=D+'model.int8.onnx',tokens=D+'tokens.txt',language='zh',num_threads=2,use_itn=False)
cc=OpenCC('t2s'); nz=lambda t:''.join(c for c in t if '\u4e00'<=c<='\u9fff'); SAME={'lou':'le','luo':'le','lo':'le'}; py=lambda t:[SAME.get(a,a) for a in lazy_pinyin(cc.convert(nz(t)))]; T={a[0]:a[3] for a in list(LN)+list(cast4.LN)}
S='/home/claude/volley/game/assets/snd/'; I=json.load(open(S+'index7.json')); bad=0; n=0; lev=[]; low=[]
for part,name in (('voice','voice6'),('bench','bench1')):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',S+name+'.mp3','-ar','16000','-ac','1','/tmp/snd/out/chk.wav'],check=True); x,sr=sf.read('/tmp/snd/out/chk.wav',dtype='float32'); c=np.where(np.abs(x[:int(.3*sr)])>.35)[0]; off=(c[0]/sr-.05) if len(c) else 0; print(name,'offset of the click',round(off*1000,1),'ms')
    for k,(a,d) in I[part].items():
        if k not in T: continue
        z=x[max(0,int((a+off)*sr)):int((a+off+d)*sr)]; n+=1; s=R.create_stream(); p=np.zeros(4800,np.float32); s.accept_waveform(16000,np.concatenate([p,z,p])); R.decode_stream(s); ok=difflib.SequenceMatcher(None,py(s.result.text),py(T[k])).ratio(); v=20*np.log10(np.sqrt((z[np.abs(z)>.05*np.abs(z).max()]**2).mean())+1e-9); lev.append((v,k)); sf.write('/tmp/snd/out/one.wav',z,16000); q=look('/tmp/snd/out/one.wav')
        if q['f0'] and q['f0']<200: low.append((q['f0'],k,T[k],q['vt']))
        if ok<.75: bad+=1; print('  words?',k,T[k],'->',s.result.text,round(ok,2))
print(n,'lines, doubtful words',bad); m=np.median([v for v,k in lev]); print('level: middle',round(m,1),'dB; softest',[(round(v-m,1),k) for v,k in sorted(lev)[:4]],'loudest',[(round(v-m,1),k) for v,k in sorted(lev)[-4:]]); print('pitch under 200 Hz:',sorted(low))
