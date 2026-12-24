# The hall announcer: one designed voice, chosen by listening, then every announcement spoken by that same person. usage: pa3.py design | clone
import sys,os,time,json,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
from opencc import OpenCC; from qwen_tts import Qwen3TTSModel; cc=OpenCC('t2s'); O='/opt/tts/pa/'; os.makedirs(O,exist_ok=True)
PA=dict(start='比賽開始！',vs_iron='港灣颶風，對上，鐵壁鋼構！',vs_bolt='港灣颶風，對上，閃電宅配！',vs_crown='港灣颶風，對上，王座電機！',pt_gale='得分，港灣颶風！',pt_iron='得分，鐵壁鋼構！',pt_bolt='得分，閃電宅配！',pt_crown='得分，王座電機！',ace='發球得分！',stuff='攔網得分！',mp='賽末點！',win_gale='比賽結束，獲勝的是，港灣颶風！',win_iron='比賽結束，獲勝的是，鐵壁鋼構！',win_bolt='比賽結束，獲勝的是，閃電宅配！',win_crown='比賽結束，獲勝的是，王座電機！')
N={1:'一',2:'二',3:'三',4:'四',5:'五',6:'六',7:'七',8:'八',9:'九',10:'十',11:'十一',12:'十二',13:'十三',14:'十四',15:'十五',16:'十六',17:'十七',18:'十八',20:'二十'}
for q in 'setter:1林曜晴 ace:4陳颯 quick:7方小羽 lefty:9葉知夏 elegant:11蘇曼 tower:12高凝 i_goggle:3白芷 i_cannon:8馬若晨 i_wall:5石磊磊 i_violet:15何沐 i_wave:17鄭穗 i_giant:13卓玥 b_shadow:2江映雪 b_wave:14溫如玉 b_spark:10雷恩熙 b_violet:6凌霜 b_cannon:9簡若彤 b_wall:12秦嵐 c_shadow:16沈墨 c_queen:18趙凰 c_giant:20高雲朵 c_goggle:7裴知秋 c_violet:11封玄 c_spark:4莫子安'.split():
    k,r=q.split(':'); n=''.join(c for c in r if c.isdigit()); PA['nm_'+k]=f'{N[int(n)]}號，{r[len(n):]}！'
REF='比賽結束，獲勝的是，港灣颶風！恭喜她們！'
WHO=['體育館的現場播報員，三十歲左右的台灣女性，聲音明亮有舞台感，透過麥克風對著全場觀眾，興奮地大聲宣布，咬字清楚，尾音往上揚，像職業球賽開場介紹。','職業球賽的現場主持人，三十五歲的台灣男性，聲音渾厚有磁性、充滿爆發力，拿著麥克風對全場觀眾激動地宣布，尾音拉長上揚。']
if __name__=='__main__':
    if sys.argv[1]=='design':
        M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
        for s in range(2):
            torch.manual_seed(77+s); t=time.time(); L=[(w,i) for w in (0,1) for i in range(3)]; w,sr=M.generate_voice_design(text=[cc.convert(REF)]*6,language=['Chinese']*6,instruct=[cc.convert(WHO[a]) for a,_ in L],max_new_tokens=140)
            for (a,i),y in zip(L,w): sf.write(f'{O}ref{a}_{s*3+i}.wav',y,sr)
            print('design',s,round(time.time()-t,1),flush=True)
    else:
        ref=sys.argv[2]; M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); x,sr=sf.read(O+ref+'.wav',dtype='float32'); h=np.where(np.abs(x)>.02*np.abs(x).max())[0]; x=x[max(0,h[0]-1200):h[-1]+2400]; P=M.create_voice_clone_prompt(ref_audio=(x,sr),ref_text=cc.convert(REF),x_vector_only_mode=False)[0]
        for k in range(int(sys.argv[3])):
            L=[(n,t) for n,t in PA.items() if not os.path.exists(f'{O}{n}_{k}.wav')]; L.sort(key=lambda a:len(a[1]))
            for i in range(0,len(L),8):
                q=L[i:i+8]; t=time.time(); torch.manual_seed(900+100*k+i); w,sr=M.generate_voice_clone(text=[cc.convert(a[1]) for a in q],language=['Chinese']*len(q),voice_clone_prompt=[P]*len(q),max_new_tokens=110)
                for a,y in zip(q,w): sf.write(f'{O}{a[0]}_{k}.wav',y,sr)
                print('pa',k,i,len(L),round(time.time()-t,1),flush=True)
    print('PADONE',flush=True)
