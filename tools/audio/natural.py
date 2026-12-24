# How human does a take sound? (UTMOS22 strong, a listener model trained on thousands of human ratings.) writes /opt/tts/natural.json
import sys,os,glob,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); torch.set_num_threads(2)
sys.path.insert(0,'/opt/tts/m/utmos/SpeechMOS-1.2.0'); from speechmos.utmos22.strong.model import UTMOS22Strong
from scipy.signal import resample_poly
M=UTMOS22Strong(); M.load_state_dict(torch.load('/opt/tts/m/utmos/utmos.pt',map_location='cpu')); M.eval(); F='/opt/tts/natural.json'; J=json.load(open(F)) if os.path.exists(F) else {}; t=time.time(); n=0
for f in sorted(sum([glob.glob(f'/opt/tts/{d}/*.wav') for d in (sys.argv[1:] or ['takes','pa'])],[])):
    k=(f.split('/')[-2] if 'cmp' in f else f.split('/')[-2][0])+':'+os.path.basename(f)[:-4]
    if k in J: continue
    x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype(np.float32); m=np.abs(y); w=np.where(m>.03*m.max())[0]
    if len(w)<2400: J[k]=0; continue
    y=y[max(0,w[0]-1600):w[-1]+2400]; y=y/(np.abs(y).max()+1e-9)*.8; y=np.pad(y,(0,max(0,16000-len(y))))
    with torch.no_grad(): J[k]=round(float(M(torch.from_numpy(y)[None],16000)),3)
    n+=1
    if n%100==0: json.dump(J,open(F,'w')); print(n,round(time.time()-t),'s',flush=True)
json.dump(J,open(F,'w')); print('NATURALDONE',len(J),flush=True)
