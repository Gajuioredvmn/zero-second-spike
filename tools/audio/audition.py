# Listens to a few candidate voices before the whole cast is recorded: two lines each, several takes. usage: audition.py out takes who,who..
import sys,os,time,torch,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
from cast3 import LN,direct; from opencc import OpenCC; from qwen_tts import Qwen3TTSModel; cc=OpenCC('t2s'); O=f'/opt/tts/{sys.argv[1]}/'; os.makedirs(O,exist_ok=True)
PICK=dict(ace=['mine_ace_0','ln_ace_1'],lefty=['good_lefty_0','ln_lefty_1'],tower=['mine_tower_0','ln_tower_1'],i_cannon=['ln_i_cannon_0'],i_wall=['ln_i_wall_0'],r1=['rblock_r1_0'],r3=['rgood_r3_0'],r4=['rblock_r4_0'],coach=['coachgo_coach_0','coachbad_coach_0'],coachb=['coachgo_coachb_1'])
D={a[0]:a for a in LN}; L=[(i,k) for k in range(int(sys.argv[2])) for w in sys.argv[3].split(',') for i in PICK[w]]; M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
for i in range(0,len(L),8):
    q=L[i:i+8]; t=time.time(); torch.manual_seed(31+i); w,sr=M.generate_voice_design(text=[cc.convert(D[a][3]) for a,_ in q],language=['Chinese']*len(q),instruct=[cc.convert(direct(*D[a][1:])) for a,_ in q],max_new_tokens=110)
    for (a,k),y in zip(q,w): sf.write(f'{O}{a}_{k}.wav',y,sr)
    print(i,len(L),round(time.time()-t,1),flush=True)
print('AUDDONE',flush=True)
