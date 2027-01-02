"""Pack only reviewed, player-owned calls. No TTS credentials or voice handles."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfilt

here = Path(__file__).resolve().parent
assets = here.parents[1] / 'assets'
rate = 24000
selection = json.loads((here/'selections.json').read_text())
labels = {'regret':'bitter', 'remind':'ok'}


def decode(src):
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(src),'-ac','1',
                                   '-ar',str(rate),'-f','f32le','-'])
    return np.frombuffer(raw, dtype='<f4')


def archive(key, ids, _):
    base = assets/'calls'
    book = json.loads((base/(key+'.json')).read_text())
    x = decode(base/book['file'])
    delta = np.argmax(abs(x[:7200]) > .35) - round(rate*.05)
    assert abs(delta) < rate*.03, key
    for idx in ids:
        group, n = idx.split(':')
        text, t, seconds, _ = book['rows'][group][int(n)]
        a = round(t*rate) + delta
        yield labels.get(group,group), text, x[a:a+round(seconds*rate)]


def studio(key, ids, base):
    book = json.loads((base/(key+'.json')).read_text())
    hz, x = wavfile.read(base/(key+'.wav'))
    assert book['k']==key and hz==48000 and len(x)==hz*24 and x.dtype==np.int16
    mono = resample_poly(x.mean(axis=1)/32768, 1, 2)
    for i in ids:
        group, text, start, end = book['rows'][i]
        assert 2*i <= start < end <= 2*(i+1)
        # The director's marks are approximate. Use the actual spoken extent
        # inside each slot, preserving consonants and end breaths.
        yield group, text, mono[2*i*rate:2*(i+1)*rate]


def prepare(x):
    x = sosfilt(butter(2,74,btype='highpass',fs=rate,output='sos'),x)
    env = np.sqrt(np.mean(x[:len(x)//240*240].reshape(-1,240)**2,axis=1))
    active = np.flatnonzero(env > .044*env.max())
    assert len(active)>12 and np.isfinite(x).all()
    start = max(0,active[0]-5)
    # Low-level air at the head of a few longer takes.
    if env[0]>.035*env.max() and active[-1]>80:
        start = max(0,np.flatnonzero(env>.11*env.max())[0]-12)
    x = x[start*240:(active[-1]+9)*240]
    rms = np.sqrt(np.mean(env[env>env.max()*.10]**2))
    x *= min(.89/max(abs(x)),.134/rms)
    x[:144] *= np.linspace(0,1,144)
    x[-384:] *= np.linspace(1,0,384)
    return x.astype('<f4')


def reasons(g,t):
    if g!='bitter':
        return None
    if any(q in t for q in ['沒接','接穩','球漏','沒追','跑快','沒跟','沒趕','站近']):
        return 'late dive slip'
    if '用力' in t or '偏了' in t:
        return 'out set slip block'
    if '沒過' in t:
        return 'net stuffed'
    if '滑' in t:
        return 'slip set'
    if any(q in t for q in ['太早','搶快','早了','急','再等']):
        return 'timing swing set net out stuffed block'
    if any(q in t for q in ['慢','晚','遲','沒看','看錯']):
        return 'late dive swing slip set block'
    return None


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


def pack(src,out):
    out.mkdir(parents=True,exist_ok=True)
    banks = defaultdict(list)
    book = {'banks':{},'players':{}}
    for kind, source in [('archive',archive),('studio',studio)]:
        for i,(k,ids) in enumerate(selection[kind].items()):
            assert k not in book['players'] and ids and len(ids)==len(set(ids)), k
            group = 's'+str((i-28)//3) if k.startswith('s_') else k.split('_')[0]
            bank = 'court-'+group
            book['players'][k] = {'bank':bank,'rows':[]}
            for g,tx,x in source(k,ids,src):
                banks[bank].append((k,g,tx,prepare(x)))
    for bank,clips in banks.items():
        pilot = np.zeros(rate//4,dtype='<f4')
        pilot[1200:1240] = np.sin(np.arange(40)*.9)*.82
        gap = np.zeros(round(.135*rate),dtype='<f4')
        samples = np.concatenate([pilot]+[v for *_,x in clips for v in [x,gap]])
        f = out/(bank+'.mp3')
        subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(rate),'-ac',
                        '1','-i','-','-c:a','libmp3lame','-b:a','96k',str(f)],
                       input=samples.tobytes(),check=True)
        tag = bank+'-'+hashlib.sha256(f.read_bytes()).hexdigest()[:10]
        f.rename(out/(tag+'.mp3'))
        book['banks'][bank] = tag
        decoded = decode(out/(tag+'.mp3'))
        assert len(samples)==len(decoded) and abs(decoded).max()<1
        assert abs(np.argmax(abs(decoded)>.35)-1200)<4
        a=len(pilot)
        for k,g,tx,x in clips:
            y=decoded[a:a+len(x)]
            assert np.corrcoef(y,x)[0,1]>.97 and len(y)>.22*rate,(k,tx)
            lip=lips(resample_poly(y,1,3))
            row=[g,round(a/rate,6),round(len(x)/rate,6),lip]
            allow=reasons(g,tx)
            if allow:
                row.append(allow)
            book['players'][k]['rows'].append(row)
            a+=len(x)+len(gap)
        print(tag,len(clips),round(len(samples)/rate,1))
    assert len(book['players'])==59
    (out/'roster1.json').write_text(json.dumps(book,separators=(',',':'))+'\n')


if __name__=='__main__':
    pack(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else assets/'snd')
