# minimal glTF/VRM reader
import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Vrm:
    def __init__(s,path):
        d=open(path,'rb').read(); jl=struct.unpack('<I',d[12:16])[0]; s.j=json.loads(d[20:20+jl]); s.b=d[28+jl:]
    def acc(s,i):
        a=s.j['accessors'][i]; n=a['count']; c=NC[a['type']]; t=np.dtype(CT[a['componentType']])
        if 'bufferView' not in a: r=np.zeros((n,c),t)
        else:
            v=s.j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or t.itemsize*c
            if st==t.itemsize*c: r=np.frombuffer(s.b,t,n*c,o).reshape(n,c)
            else: r=np.stack([np.frombuffer(s.b,t,c,o+k*st) for k in range(n)])
        if 'sparse' in a:
            q=a['sparse']; m=q['count']; vi=s.j['bufferViews'][q['indices']['bufferView']]; it=np.dtype(CT[q['indices']['componentType']]); ii=np.frombuffer(s.b,it,m,vi.get('byteOffset',0)+q['indices'].get('byteOffset',0)); vv=s.j['bufferViews'][q['values']['bufferView']]; vs=np.frombuffer(s.b,t,m*c,vv.get('byteOffset',0)+q['values'].get('byteOffset',0)).reshape(m,c); r=r.copy(); r[ii]=vs
        return r
    def img(s,i):
        im=s.j['images'][i]; v=s.j['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); return im.get('name'),im.get('mimeType'),s.b[o:o+v['byteLength']]
