# Does a take sound like a woman? Writes /opt/tts/gender.json: chance of a female voice, 0..1. usage: gender.py folder...
import sys,os,glob,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); torch.set_num_threads(2)
from transformers import Wav2Vec2ForSequenceClassification,Wav2Vec2FeatureExtractor; from scipy.signal import resample_poly
D='/opt/tts/m/gender'; M=Wav2Vec2ForSequenceClassification.from_pretrained(D).eval(); E=Wav2Vec2FeatureExtractor.from_pretrained(D); L={v.lower():int(k) for k,v in M.config.id2label.items()}; f_=L.get('female',0); print('labels',M.config.id2label,flush=True)
F='/opt/tts/gender.json'; J=json.load(open(F)) if os.path.exists(F) else {}; t=time.time(); n=0; only=os.environ.get('ONLY','')
for d in sys.argv[1:]:
    for f in sorted(glob.glob(f'/opt/tts/{d}/*.wav')):
        k=d+':'+os.path.basename(f)[:-4]
        if k in J or (only and only not in k): continue
        x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); m=np.abs(y); w=np.where(m>.03*m.max())[0]
        if len(w)<1600: J[k]=-1; continue
        y=y[max(0,w[0]-800):w[-1]+1200]; y=np.tile(y,int(np.ceil(16000/len(y)))) if len(y)<16000 else y # very short shouts are repeated so the model has something to hear
        with torch.no_grad(): p=torch.softmax(M(**E(y,sampling_rate=16000,return_tensors='pt')).logits,-1)[0]
        J[k]=round(float(p[f_]),4); n+=1
        if n%100==0: json.dump(J,open(F,'w')); print(n,round(time.time()-t),'s',flush=True)
json.dump(J,open(F,'w')); print('GENDERDONE',len(J),flush=True)
