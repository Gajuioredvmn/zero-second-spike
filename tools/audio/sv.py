# SenseVoice read directly: probabilities for every emotion, plus the recognised syllables
import numpy as np, onnxruntime as ort, kaldi_native_fbank as knf, os
D='/tmp/snd/dl/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17/'; _s=None
def sess():
    global _s,NEG,INV,TOK,EMO,EVT
    if _s is None:
        o=ort.SessionOptions(); o.intra_op_num_threads=int(os.environ.get('SVT','1')); o.inter_op_num_threads=1; _s=ort.InferenceSession(D+'model.int8.onnx',o,providers=['CPUExecutionProvider']); m=_s.get_modelmeta().custom_metadata_map; NEG=np.array(list(map(float,m['neg_mean'].split(','))),np.float32); INV=np.array(list(map(float,m['inv_stddev'].split(','))),np.float32)
        T=[l.rstrip('\n').rsplit(' ',1) for l in open(D+'tokens.txt',encoding='utf8')]; TOK={int(b):a for a,b in T}; EMO={a.strip('<|>'):int(b) for a,b in T if a in('<|HAPPY|>','<|SAD|>','<|ANGRY|>','<|NEUTRAL|>','<|FEARFUL|>','<|DISGUSTED|>','<|SURPRISED|>','<|EMO_UNKNOWN|>')}; EVT={a.strip('<|>'):int(b) for a,b in T if a in('<|Speech|>','<|BGM|>','<|Applause|>','<|Laughter|>','<|Cry|>','<|Sneeze|>','<|Breath|>','<|Cough|>')}
    return _s
def feats(x,sr=24000):
    o=knf.FbankOptions(); o.frame_opts.samp_freq=16000; o.frame_opts.dither=0; o.frame_opts.window_type='hamming'; o.frame_opts.snip_edges=False; o.mel_opts.num_bins=80; f=knf.OnlineFbank(o)
    if sr!=16000: from scipy.signal import resample_poly; from math import gcd; g=gcd(sr,16000); x=resample_poly(x,16000//g,sr//g)
    p=np.zeros(4800,np.float32); f.accept_waveform(16000,(np.concatenate([p,x.astype(np.float32),p])*32768).tolist()); f.input_finished(); F=np.stack([f.get_frame(i) for i in range(f.num_frames_ready)]); n=len(F); F=np.concatenate([np.repeat(F[:1],3,0),F]); L=[]; i=0
    while i<n:
        q=F[i:i+7]; 
        if len(q)<7: q=np.concatenate([q,np.repeat(F[-1:],7-len(q),0)])
        L.append(q.reshape(-1)); i+=6
    return (np.stack(L)+NEG)*INV
def read(x,sr=24000):
    s=sess(); f=feats(x,sr).astype(np.float32); y=s.run(None,{'x':f[None],'x_length':np.array([len(f)],np.int32),'language':np.array([3],np.int32),'text_norm':np.array([15],np.int32)})[0][0]
    sm=lambda v:np.exp(v-v.max())/np.exp(v-v.max()).sum(); e=sm(y[1][list(EMO.values())]); ev=sm(y[2][list(EVT.values())]); ids=y[4:].argmax(1); t=''; last=-1
    for i in ids:
        if i!=last and i!=0: t+=TOK[int(i)]
        last=i
    return t.replace('▁',''),dict(zip(EMO,e.round(4))),dict(zip(EVT,ev.round(4)))
