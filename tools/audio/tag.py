# listen by proxy: AudioSet tagger, used to check that effects sound like what they are meant to be
import sherpa_onnx as so, sys, soundfile as sf, numpy as np, glob
from scipy.signal import resample_poly
def tagger(kind='ced',k=6):
    if kind=='ced': d='/tmp/snd/sherpa-onnx-ced-base-audio-tagging-2024-04-19/'; m=so.AudioTaggingModelConfig(ced=d+'model.int8.onnx',num_threads=2)
    else: d='/tmp/snd/sherpa-onnx-zipformer-audio-tagging-2024-04-09/'; m=so.AudioTaggingModelConfig(zipformer=so.OfflineZipformerAudioTaggingModelConfig(model=d+'model.int8.onnx'),num_threads=2)
    return so.AudioTagging(so.AudioTaggingConfig(model=m,labels=d+'class_labels_indices.csv',top_k=k))
_t={}
def tag(x,sr=44100,kind='ced',k=6,minlen=0):
    if kind not in _t: _t[kind]=tagger(kind,k)
    x=np.asarray(x,np.float32); x=x.mean(1) if x.ndim>1 else x; x=resample_poly(x,160,441).astype(np.float32) if sr==44100 else x
    if minlen and len(x)<minlen*16000: x=np.pad(x,(0,int(minlen*16000)-len(x)))
    s=_t[kind].create_stream(); s.accept_waveform(16000,x); return [(e.name,round(e.prob,2)) for e in _t[kind].compute(s,top_k=k)]
if __name__=='__main__':
    for f in sys.argv[1:]:
        x,sr=sf.read(f,dtype='float32'); print(f.split('/')[-1]); print('   ced',tag(x,sr)); print('   zip',tag(x,sr,'zip'))
