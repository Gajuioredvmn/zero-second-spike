# Speaks every line with the designed voices. usage: gen3.py <first take> <last take> [batch] ; needs the /opt/tts environment
import sys,os,time,torch,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
from cast3 import LN,direct; from opencc import OpenCC; from qwen_tts import Qwen3TTSModel
cc=OpenCC('t2s'); O='/opt/tts/takes/'; a,b=int(sys.argv[1]),int(sys.argv[2]); B=int(sys.argv[3]) if len(sys.argv)>3 else 8; only=sys.argv[4] if len(sys.argv)>4 else ''
m=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
for k in range(a,b+1):
    L=[x for x in LN if (not only or only in x[0]) and not os.path.exists(f'{O}{x[0]}_{k}.wav')]; L.sort(key=lambda x:len(x[3]))
    for i in range(0,len(L),B):
        q=L[i:i+B]; t=time.time(); torch.manual_seed(1000*k+i)
        try: w,sr=m.generate_voice_design(text=[cc.convert(x[3]) for x in q],language=['Chinese']*len(q),instruct=[cc.convert(direct(*x[1:])) for x in q],max_new_tokens=110)
        except Exception as e: print('ERR',e,flush=True); continue
        for x,y in zip(q,w): sf.write(f'{O}{x[0]}_{k}.wav',y,sr)
        print(k,i,len(L),round(time.time()-t,1),'s',round(sum(len(y) for y in w)/sr,1),'s audio',flush=True)
print('DONE',flush=True)
