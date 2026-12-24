# Several descriptions of one voice, the same lines each time. usage: audition2.py out who takes ; prints nothing about quality, natural.py and gender.py judge the files
import sys,os,time,torch,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
import cast3; from cast3 import LN,direct; from opencc import OpenCC; from qwen_tts import Qwen3TTSModel; cc=OpenCC('t2s'); O=f'/opt/tts/{sys.argv[1]}/'; os.makedirs(O,exist_ok=True); who=sys.argv[2]
V=dict(a='二十四歲的台灣女生，清澈有力的年輕女聲，音調中等，從容自信、帥氣俐落，像隊裡最可靠的王牌，喊起來也不尖銳。',
 b='二十四歲的台灣女排王牌，帶一點點沙啞磁性的年輕女聲，音調中等偏低，帥氣、自信、有力量。',
 c='二十四歲的女生，清亮溫暖的年輕女聲，音調中高，熱血、爽朗，說話很有精神，聲音自然不做作。',
 d='二十五歲的女排隊長，清澈冷靜的女聲，音調中高，從容霸氣，語氣堅定。')
D=[a for a in LN if a[2]==who]; P=[a for a in D if a[0] in ('mine_ace_0','ln_ace_0','block_ace_0','ok_ace_1','good_ace_1','hit_ace_1')]; M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
for v,d in V.items():
    cast3.WHO[who]=d
    for k in range(int(sys.argv[3])):
        t=time.time(); torch.manual_seed(77+k); w,sr=M.generate_voice_design(text=[cc.convert(a[3]) for a in P],language=['Chinese']*len(P),instruct=[cc.convert(direct(*a[1:])) for a in P],max_new_tokens=110)
        for a,y in zip(P,w): sf.write(f'{O}{v}-{a[0]}_{k}.wav',y,sr)
        print(v,k,round(time.time()-t,1),flush=True)
print('AUD2DONE',flush=True)
