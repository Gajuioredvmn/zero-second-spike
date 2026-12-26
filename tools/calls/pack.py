"""Make cue sheets and individually cacheable MP3 sprites from record.py.
Run in the same scratch directory, with ffmpeg on PATH.
"""
import sys
import hashlib
import json
import subprocess
from collections import defaultdict
from pathlib import Path
import numpy as np
import soundfile as sf
from record import root,script,tasks,cast
rate=8000
out=root/'assets/calls'
out.mkdir(exist_ok=True)

def prepare(path,group,sid):
    x,sr=sf.read(path)
    assert sr==rate and x.ndim==1 and np.isfinite(x).all() and abs(x).max()>.007,path
    # 10 ms energy, with a guard on either side for aspirated consonants.
    env=np.sqrt(np.mean(x[:len(x)//80*80].reshape(-1,80)**2,axis=1))
    hot=np.flatnonzero(env>env.max()*.045)
    x=x[max(0,80*(hot[0]-6)):80*(hot[-1]+9)]
    assert len(x)>1200,path
    # Calls ride above the crowd; voices at rest keep the original pace.
    pace=1 if group in ('rest','party','desk') else 1.045 if group in ('pressure','regret','remind','tactics') else 1.073
    if sid in (14,33,39,42,44):pace-=.016
    if sid in (1,6,7,13,27):pace+=.017
    x=np.interp(np.arange(0,len(x)-1,pace),np.arange(len(x)),x)
    x-=x.mean()
    x+=np.diff(x,prepend=0)*.32
    rms=np.sqrt(np.mean(x*x))
    x=.91*np.tanh(x*.18/max(.001,rms))
    x[:32]*=np.linspace(0,1,32)
    x[-104:]*=np.linspace(1,0,104)
    return x

def lips(x):
    # 60 ms mouth frames, energy and vowel opening driven by the final mix.
    frames=[]
    for i in range(0,len(x),480):
        a=x[i:i+480]
        amp=min(9,round(np.sqrt(np.mean(a*a))*37))
        spectrum=abs(np.fft.rfft(a*np.hanning(len(a)),512))
        low=spectrum[16:31].sum()
        mid=spectrum[31:59].sum()
        high=spectrum[85:165].sum()
        shape='_' if not amp else 'i' if high>low+mid else 'u' if low>mid*2 else 'o' if low>mid else 'e' if high>low else 'a'
        frames.append(shape+str(amp))
    return ''.join(frames)

def encode(base,lines):
    pilot=np.zeros(2000)
    pilot[400:440]=np.sin(np.arange(40)*.9)*.82
    chunks=[pilot]
    i=len(pilot)
    meta={}
    for k,path,group,sid in lines:
        x=prepare(path,group,sid)
        meta[k]=[i/rate,len(x)/rate,lips(x)]
        chunks.extend((x,np.zeros(720)))
        i+=len(x)+720
    track=np.concatenate(chunks)
    f=Path(str(base)+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','8000','-ac','1','-i','-',
      '-ar','16000','-c:a','libmp3lame','-b:a','32k','-write_xing','1',str(f)],input=track.astype('<f4').tobytes(),check=True)
    return f,meta

def actors():
    scriptbook=script()
    rows=defaultdict(list)
    for (key,k,i,t,_,sid,_,path) in tasks(scriptbook):
        rows[key].append(((k,i),path,k,sid))
    for key,lines in rows.items():
        if len(sys.argv)>1 and key not in sys.argv:continue
        if any(not f.exists() for _,f,_,_ in lines):
            print('Pending',key,flush=True)
            continue
        f,info=encode(out/key,lines)
        content=f.read_bytes()
        tag=key+'-'+hashlib.sha256(content).hexdigest()[:10]+'.mp3'
        f.replace(out/tag)
        grouped=defaultdict(list)
        for (k,i),span in info.items():
            grouped[k].append([scriptbook[key][k][i],*span])
        (out/(key+'.json')).write_text(json.dumps(dict(file=tag,rows=grouped),ensure_ascii=False,separators=(',',':'))+'\n')
        for old in out.glob(key+'-*.mp3'):
            if old.name!=tag: old.unlink()
        print(tag,len(info),len(content),flush=True)

def staff():
    snd=root/'assets/snd'
    index=json.loads((snd/'index8.json').read_text())
    index.update(txt={},lip={})
    assert sum('coach' in n or n.startswith('pa_') for t in ('voice','bench') for n in index[t])==91
    for key in ('i_libero','b_libero','c_libero'):
        index['bench']['pa_nm_'+key]=None
    for t,stem in [('voice','voice7'),('bench','bench4')]:
        L=[(k,Path('desk')/(k+'.wav'),'desk',None) for k in index[t] if 'coach' in k or k.startswith('pa_')]
        file,info=encode(snd/stem,L)
        index[t]={k:v[:2] for k,v in info.items()}
        index['lip'].update({k:v[2] for k,v in info.items()})
    (snd/'index10.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n')
if __name__=='__main__':
    if '--desk' in sys.argv:staff()
    else:actors()
