# cast5, spoken by the coach and the announcer who are already there. usage: clone5.py takes
import sys,os,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
import cast5; from cast3 import LN as OLD; from opencc import OpenCC; cc=OpenCC('t2s'); O='/opt/tts/takes/'; R=json.load(open('/opt/tts/refs2.json')); T={a[0]:a for a in OLD}; N='/opt/tts/new5/'; os.makedirs(N,exist_ok=True)
from qwen_tts import Qwen3TTSModel; M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); P={}
def pr(f,txt):
    if f not in P:
        x,sr=sf.read(f,dtype='float32'); h=np.where(np.abs(x)>.02*np.abs(x).max())[0]; x=x[max(0,h[0]-1200):h[-1]+2400]; P[f]=M.create_voice_clone_prompt(ref_audio=(x,sr),ref_text=cc.convert(txt),x_vector_only_mode=False)[0]
    return P[f]
def ref(a):
    if a[1]=='pa': return pr('/opt/tts/pa/win_gale_0.wav','比賽結束，獲勝的是，港灣颶風！')
    k=R['coach'][cast5.mood(a)]; return pr(O+k+'.wav',T[k.rsplit('_',1)[0]][3])
ALL=cast5.LN+[('pa_'+k,'pa','pa',t) for k,t in cast5.PA.items()]
for k in range(int(sys.argv[1])):
    L=[x for x in ALL if not os.path.exists(f'{N}{x[0]}_t{k}.wav')]; L.sort(key=lambda x:(x[1]=='pa',len(x[3])))
    for i in range(0,len(L),7):
        q=L[i:i+7]; t=time.time(); torch.manual_seed(31000+1000*k+i)
        try: w,sr=M.generate_voice_clone(text=[cc.convert(x[3]) for x in q],language=['Chinese']*len(q),voice_clone_prompt=[ref(x) for x in q],max_new_tokens=110)
        except Exception as e: print('ERR',repr(e)[:300],flush=True); continue
        for x,y in zip(q,w): sf.write(f'{N}{x[0]}_t{k}.wav',y,sr)
        print('c',k,i,len(L),round(time.time()-t,1),'s',round(sum(len(y) for y in w)/sr,1),'s audio',flush=True)
print('DONE',flush=True)
