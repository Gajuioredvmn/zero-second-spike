# Real-ESRGAN anime 6B (x4) without torch: read the weights, build an ONNX graph, run on the CPU
import zipfile, pickle, numpy as np, onnx, os, cv2
from onnx import helper as H, TensorProto as TP, numpy_helper as NH
P='/tmp/sr/anime6b.pth'; O='/tmp/sr/anime6b.onnx'
def weights():
    z=zipfile.ZipFile(P); root=z.namelist()[0].split('/')[0]
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2': return lambda st,off,size,stride,*a:(st,off,size,stride)
            if n=='OrderedDict': import collections; return collections.OrderedDict
            if n.endswith('Storage'): return n
            raise pickle.UnpicklingError(m+'.'+n)
        def persistent_load(s,pid): return (pid[1],pid[2])
    d=U(z.open(root+'/data.pkl')).load(); d=d.get('params_ema') or d.get('params') or d; W={}
    for k,(st,off,size,stride) in d.items(): dt=np.float32 if 'Float' in st[0] else np.float16; a=np.frombuffer(z.read(f'{root}/data/{st[1]}'),dt); n=int(np.prod(size)); W[k]=a[off:off+n].reshape(size).astype(np.float32)
    return W
def build():
    W=weights(); N=[]; I=[]; c=[0]
    def nm(p='t'): c[0]+=1; return f'{p}{c[0]}'
    def conv(x,k): 
        for s in ('weight','bias'): I.append(NH.from_array(W[f'{k}.{s}'],f'{k}.{s}'))
        y=nm(); N.append(H.make_node('Conv',[x,f'{k}.weight',f'{k}.bias'],[y],kernel_shape=[3,3],pads=[1,1,1,1])); return y
    def op(t,*a,**kw): y=nm(); N.append(H.make_node(t,list(a),[y],**kw)); return y
    lr=lambda x: op('LeakyRelu',x,alpha=.2); I.append(NH.from_array(np.array(.2,np.float32),'k02')); I.append(NH.from_array(np.array([1,1,2,2],np.float32),'sc')); up=lambda x: op('Resize',x,'','sc',mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric')
    f=conv('x','conv_first'); y=f; nb=1+max(int(k.split('.')[1]) for k in W if k.startswith('body.'))
    for b in range(nb):
        r0=y
        for d in (1,2,3):
            r1=y; L=[y]
            for i in range(1,6):
                q=conv(L[0] if len(L)==1 else op('Concat',*L,axis=1),f'body.{b}.rdb{d}.conv{i}'); L.append(lr(q) if i<5 else q)
            y=op('Add',op('Mul',L[-1],'k02'),r1)
        y=op('Add',op('Mul',y,'k02'),r0)
    y=op('Add',f,conv(y,'conv_body')); y=lr(conv(up(y),'conv_up1')); y=lr(conv(up(y),'conv_up2')); y=conv(lr(conv(y,'conv_hr')),'conv_last'); N[-1].output[0]='out'
    g=H.make_graph(N,'g',[H.make_tensor_value_info('x',TP.FLOAT,[1,3,None,None])],[H.make_tensor_value_info('out',TP.FLOAT,[1,3,None,None])],I); m=H.make_model(g,opset_imports=[H.make_opsetid('',13)]); m.ir_version=8; onnx.save(m,O)
_s=None
def up4(bgr):
    global _s
    import onnxruntime as ort
    if not os.path.exists(O): build()
    if _s is None: _s=ort.InferenceSession(O,providers=['CPUExecutionProvider'])
    x=bgr[:,:,::-1].astype(np.float32).transpose(2,0,1)[None]/255; y=_s.run(None,{'x':x})[0][0]; return (np.clip(y,0,1)*255+.5).astype(np.uint8).transpose(1,2,0)[:,:,::-1].copy()
if __name__=='__main__':
    import sys,time; t=time.time(); im=cv2.imread(sys.argv[1]); a=[int(v) for v in sys.argv[3:7]] if len(sys.argv)>6 else None; im=im[a[1]:a[3],a[0]:a[2]] if a else im; y=up4(im); cv2.imwrite(sys.argv[2],y); print(im.shape,y.shape,round(time.time()-t,1),'s')
