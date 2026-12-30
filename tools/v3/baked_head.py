"""Fit new hair to the same packed avatar used by the client.
No external copy of the original intermediate mesh is needed.
"""
import base64
import json
from pathlib import Path
import numpy as np

OUT = str(Path(__file__).resolve().parents[2] / 'assets') + '/'
data = json.loads(Path(OUT, 'face.json').read_text())
h = data['h']
nv = h['nv']
buf = base64.b64decode(data['d'])
P = np.frombuffer(buf, '<u2', nv*4).reshape(nv, 4)[:, :3] * h['s'] + h['lo']
pt = np.frombuffer(buf, 'u1', nv*4, 24*nv).reshape(nv, 4)[:, 0]
I = np.frombuffer(buf, '<u2', h['nt']*3, 28*nv).reshape(-1, 3)
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def top4(W):
    i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w=w/(w.sum(1,keepdims=True)+1e-12); q=np.floor(w*255+.5).astype(int); q[:,0]+=255-q.sum(1); return i.astype(np.uint8),q.astype(np.uint8)
def b64(*arrs): return base64.b64encode(b''.join(a.tobytes()+b'\0'*(-a.nbytes%4) for a in arrs)).decode()
