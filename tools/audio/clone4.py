# The new lines, spoken by the voices that are already there. usage: clone4.py first last batch
import sys,os,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
import cast4; from cast3 import LN as OLD; from opencc import OpenCC; cc=OpenCC('t2s'); O='/opt/tts/takes/'; R=json.load(open('/opt/tts/refs2.json')); T={a[0]:a for a in OLD}
from qwen_tts import Qwen3TTSModel; a,b,B=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); P={}
def pr(w,m):
    k=R[cast4.LIKE.get(w,w)][m]
    if k not in P:
        x,sr=sf.read(O+k+'.wav',dtype='float32'); h=np.where(np.abs(x)>.02*np.abs(x).max())[0]; x=x[max(0,h[0]-1200):h[-1]+2400]; P[k]=M.create_voice_clone_prompt(ref_audio=(x,sr),ref_text=cc.convert(T[k.rsplit('_',1)[0]][3]),x_vector_only_mode=False)[0]
    return P[k]
for k in range(a,b+1):
    L=[x for x in cast4.LN if not os.path.exists(f'/opt/tts/new/{x[0]}_m{k}.wav')]; L.sort(key=lambda x:len(x[3]))
    for i in range(0,len(L),B):
        q=L[i:i+B]; t=time.time(); torch.manual_seed(9000+1000*k+i)
        try: w,sr=M.generate_voice_clone(text=[cc.convert(x[3]) for x in q],language=['Chinese']*len(q),voice_clone_prompt=[pr(x[2],cast4.mood(x)) for x in q],max_new_tokens=90)
        except Exception as e: print('ERR',repr(e)[:300],flush=True); continue
        for x,y in zip(q,w): sf.write(f'/opt/tts/new/{x[0]}_m{k}.wav',y,sr)
        print('c',k,i,len(L),round(time.time()-t,1),'s',round(sum(len(y) for y in w)/sr,1),'s audio',flush=True)
print('DONE',flush=True)
