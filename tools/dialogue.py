"""Assemble *reviewed* studio dialogue into short, indexed speech sprites.

Usage: python3 tools/dialogue.py source-folder reviewed.json
The source folder stays private: <key>.wav and <key>.json with timed
transcripts. reviewed.json maps each approved player key to excluded
row numbers. Excluded takes are never bundled or played.
"""
import sys, json, subprocess, pathlib, re
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from scipy.io.wavfile import read, write
from math import gcd
from tempfile import TemporaryDirectory
from hashlib import sha256

out=pathlib.Path("assets/lines")
out.mkdir(exist_ok=True,parents=True)
src=pathlib.Path(sys.argv[1])
approved=json.load(open(sys.argv[2]))
rate=24000
hop=rate//100
def load(path):
    sr,x=read(path)
    typ=x.dtype
    x=x.astype("float32")
    if typ.kind=='i':x/=float(np.iinfo(typ).max)
    if x.ndim==2:x=np.mean(x,axis=1)
    g=gcd(sr,rate)
    if sr!=rate:x=resample_poly(x,rate//g,sr//g)
    return sosfilt(butter(2,76,btype="highpass",fs=rate,output="sos"),x)

def env(y):
    return np.sqrt(np.mean(y[:len(y)//hop*hop].reshape(-1,hop)**2,axis=1))

def split(x,rows,exclude):
    peak=env(x)
    smooth=np.convolve(peak,np.hanning(12)/5.5,'same')
    cuts=[0]
    for i,row in enumerate(rows[:-1]):
        mid=50*(row["end"]+rows[i+1]["start"])
        idx=np.arange(max(cuts[-1]+3,int(mid-44)),min(len(smooth),int(mid+45)))
        cost=smooth[idx]+.00022*((idx-mid)/18)**2
        cuts.append(int(idx[np.argmin(cost)]))
    cuts.append(len(peak))
    data=[]
    track=[]
    t=0
    for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
        track.append(None)
        if i in exclude:continue
        seg=peak[a:b]
        gate=max(.0014,np.quantile(seg,.90)*.029)
        active=np.flatnonzero(seg>gate)
        if len(active)<9:
            print("silent",key,i)
            continue
        lo=max(a,a+int(active[0])-8)
        hi=min(b,a+int(active[-1])+17)
        y=x[lo*hop:hi*hop].copy()
        rms=np.sqrt(np.mean(seg[active]**2))
        y*=min(.93/(np.max(np.abs(y))+.00001),.099/rms,5)
        y[:rate//100]*=np.linspace(0,1,rate//100)
        y[-rate//40:]*=np.linspace(1,0,rate//40)
        if max(smooth[a],smooth[b-1])>.0023:print("check edge",key,i)
        if len(y)<(rows[i]["end"]-rows[i]["start"])*rate*.55:print("check length",key,i)
        # independent cue seeking, plus a low-rate mouth envelope for the rigs
        mouth=env(y)
        fill=len(mouth)%5
        if fill:mouth=np.pad(mouth,(0,5-fill))
        code=''.join(format(int(v),'x') for v in np.clip(np.sqrt(mouth.reshape(-1,5).max(axis=1))*36,0,15))
        track[-1]=[t,hi-lo,code]
        data.extend((y,np.zeros(16*hop)))
        t+=hi-lo+16
    return np.concatenate(data),track

db={}
for key,exclude in approved.items():
    assert re.fullmatch('[a-z_]+',key)
    rows=json.loads((src/(key+".json")).read_text())["rows"]
    x=load(src/(key+".wav"))
    y,track=split(x,rows,exclude)
    dest=out/(key+'.mp3')
    with TemporaryDirectory() as root:
        wav=pathlib.Path(root)/"cut.wav"
        write(wav,rate,(32767*np.clip(y,-1,1)).astype("int16"))
        temp=pathlib.Path(root)/"render.mp3"
        subprocess.run(["ffmpeg","-loglevel","error","-n","-i",str(wav),"-map_metadata","-1","-codec:a","libmp3lame","-q:a","2",str(temp)],check=True)
        decoded=subprocess.check_output(["ffmpeg","-loglevel","error","-i",str(temp),"-f","s16le","-"])
        assert abs(len(decoded)//2-len(y))<hop,key
        blob=temp.read_bytes()
        if not dest.exists() or dest.read_bytes()!=blob:dest.write_bytes(blob)
        db[key]=[sha256(blob).hexdigest()[:9],track]
def write_json():
    (out/'index.json').write_text(json.dumps(db,ensure_ascii=False,separators=(',',':'))+'\n')
write_json()
print(len(db),'speakers,',sum(sum(bool(i) for i in x[1]) for x in db.values()),'cues')
