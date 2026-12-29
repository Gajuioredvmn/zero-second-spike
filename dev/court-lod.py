"""Bake two index buffers for the existing court rig. No runtime dependencies.

Run in the repository root with NumPy and meshoptimizer 0.22 (C API)
    python3 dev/court-lod.py /path/to/libmeshoptimizer.so
The original vertices, four weights, print coordinates, high index list and
all 31 sculpted shapes stay in place. Re-running reads the high mesh.
"""
from pathlib import Path
import base64
import ctypes as C
import json
import sys
import numpy as np


def library(path):
    lib=C.CDLL(str(Path(path).resolve()))
    simplify=lib.meshopt_simplifyWithAttributes
    ptr=C.c_void_p
    z=C.c_size_t
    simplify.argtypes=[ptr,ptr,z,ptr,z,z,ptr,z,ptr,z,ptr,z,C.c_float,C.c_uint,ptr]
    simplify.restype=z
    reorder=lib.meshopt_optimizeVertexCache
    reorder.argtypes=[ptr,ptr,z,z]
    reorder.restype=None
    return simplify,reorder


def bake(src,lib):
    h=src['h']
    data=base64.b64decode(src['d'])
    n=h['nv']
    assert n<65536 and not h.get('s2')
    def field(dtype,offset):
        return np.frombuffer(data,dtype,n*4,n*offset).reshape(n,4)
    p=(field('<u2',0)[:,:3]*h['s']+h['lo']).astype('f4')
    normal=field('i1',8)[:,:3].astype('f4')/127
    joints=field('u1',16)
    weights=field('u1',20)
    part=field('u1',24)[:,0]
    hi=np.frombuffer(data,'<u2',h['nt']*3,n*28).reshape(-1,3)
    assert not np.ptp(part[hi],axis=1).any()
    tags=part[hi[:,0]]
    # Every area is simplified separately so a cuff can't get stitched
    # to skin, nor an inner fold to the outside of the shirt.
    simplify,reorder=lib
    X,Y,Z=p.T
    # Preserve seams at the wrist, collar, and arm openings, as well as
    # the curvature and spacing of the front under overhead strokes.
    lock=((part==20)&((np.abs(X)>.535)|((np.abs(X)<.135)&(Y>1.42)))) | (
        (part>=28)&(part<=30)&(Y>1.18)&(Y<1.405)&(Z>.047)&(np.abs(X)<.146))
    locks=lock.astype('u1')
    def layer(floor):
        pieces=[]
        ratios={20:.067,21:.052,24:.12,25:.115,26:.15,28:.085,29:.09,30:.055,31:.105,32:.10,33:.08} if floor else {
                20:.24,21:.215,24:.40,25:.42,26:.39,28:.41,29:.55,30:.265,31:.39,32:.39,33:.37}
        for tag in np.unique(tags):
            original=hi[tags==tag].astype('u4').reshape(-1)
            # Include the actual bones of this part as attributes.
            # Preserve gradients through bent knees, shoulders and elbows.
            ids=np.unique(joints[part==tag][weights[part==tag]>0])
            skin=np.zeros((n,len(ids)),dtype='f4')
            for col,b in enumerate(ids):
                skin[:,col]=np.where(joints==b,weights,0).sum(axis=1)/255
            attrs=np.ascontiguousarray(np.column_stack([skin,normal]),dtype='f4')
            scales=np.array([.042 if floor else .105]*len(ids)+[.001 if floor else .006]*3,dtype='f4')
            out=np.empty_like(original)
            # Absolute metre units. Lock open borders on the visible
            # surface. The projected outline has no visible inside.
            target=int(len(original)//3*ratios[tag])*3
            err=C.c_float()
            length=simplify(out.ctypes.data,original.ctypes.data,len(original),p.ctypes.data,n,12,
                attrs.ctypes.data,attrs.strides[0],scales.ctypes.data,len(scales),
                None if floor else locks.ctypes.data,target,.045 if floor else .011,4 if floor else 5,C.byref(err))
            assert length and length%3==0 and out[:length].max()<n
            reordered=np.empty(length,dtype='u4')
            reorder(reordered.ctypes.data,out.ctypes.data,length,n)
            pieces.append(reordered.astype('<u2'))
            print('floor' if floor else 'court',tag,len(original)//3,length//3,round(err.value,5))
        return np.concatenate(pieces)
    low=layer(False)
    shadow=layer(True)
    h['nl']=len(low)//3
    h['shadow']=base64.b64encode(shadow.tobytes()).decode('ascii')
    src['d']=base64.b64encode(data[:n*28+6*h['nt']]+low.tobytes()).decode('ascii')
    print('near',h['nt'],'far',h['nl'],'shadow',len(shadow)//3)


if __name__=='__main__':
    path=Path('assets/court-kit.json')
    src=json.loads(path.read_text())
    bake(src,library(sys.argv[1]))
    path.write_text(json.dumps(src,separators=(',',':')))
