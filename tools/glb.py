# Minimal GLB reader for the Meshy rigs
import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        d=open(f,'rb').read(); L=struct.unpack('<I',d[12:16])[0]; s.j=json.loads(d[20:20+L]); s.b=d[20+L+8:]
    def acc(s,i):
        a=s.j['accessors'][i]; bv=s.j['bufferViews'][a['bufferView']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0); t=CT[a['componentType']]; n=NC[a['type']]; st=bv.get('byteStride') or 0; sz=np.dtype(t).itemsize*n
        if st and st!=sz:
            raw=np.frombuffer(s.b,np.uint8,count=st*(a['count']-1)+sz,offset=o); idx=np.arange(a['count'])[:,None]*st+np.arange(sz)[None]; r=raw[idx].copy().view(t).reshape(a['count'],n)
        else: r=np.frombuffer(s.b,t,count=a['count']*n,offset=o).reshape(a['count'],n)
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
        return r[:,0] if n==1 else r
    def load(s):
        p=s.j['meshes'][0]['primitives'][0]; A=p['attributes']; o={k:s.acc(v) for k,v in A.items()}; o['idx']=s.acc(p['indices']).reshape(-1,3).astype(np.int64)
        sk=s.j['skins'][0]; o['names']=[s.j['nodes'][n]['name'] for n in sk['joints']]; o['ibm']=s.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
        im=s.j['images'][0]; bv=s.j['bufferViews'][im['bufferView']]; o['img']=Image.open(io.BytesIO(s.b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB'); return o
