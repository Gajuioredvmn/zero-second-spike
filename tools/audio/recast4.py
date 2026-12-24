# New voices for the four rival stars whose old voices were so low that they could be taken for men.
# usage: recast4.py design <first> <last>    reference sentences, one shouted and one calm, for each of the four
#        recast4.py clone <first> <last>     all their lines with the references named in /opt/tts/low/refs.json
import sys,os,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); torch.set_num_threads(2)
from qwen_tts import Qwen3TTSModel
O='/opt/tts/low/'
WHO=dict(b_wave='二十八岁的女生，声音清亮柔和、带着笑意，气定神闲，音调偏高，一听就是女生',b_violet='二十七岁的女生，声音清澈冷艳、高傲，音调偏高，一听就是女生',c_queen='二十七岁的女生，声音华丽明亮、有气场，像舞台剧女主角一样从容高傲，音调偏高，一听就是女生',c_shadow='二十四岁的女生，声音轻而清透，冷淡又带点神秘，音调偏高，一听就是女生')
REF=dict(S=('大家注意，又是快攻，看紧中间！这一球一定要拦下来！','比赛正激烈，她对着队友大声喊，有力、急促、咬字清楚。'),W=('刚才那一球打得不错，不过这一分，我就收下了。','她得分以后轻松地说，语气自然，带一点得意。'))
LINES=dict(b_wave=[('ln_b_wave_0','风向，变了。','W'),('sp_b_wave_0','随风斜击！','S')],b_violet=[('ln_b_violet_0','看清楚了吗？','W'),('sp_b_violet_0','紫电一闪！','S')],c_queen=[('ln_c_queen_0','这一分，我收下了。','W'),('sp_c_queen_0','女王的裁决！','S')],c_shadow=[('ln_c_shadow_0','看错人啰。','W'),('sp_c_shadow_0','无影托球！','S')])
CAP=dict(capQ='又是快攻！看紧中间！',capL='又往左边！靠过去！',capR='又往右边！靠过去！',capP='小心后排！',captip='小心吊球！',capside='她们老打同一边！',capdeep='后排退一步！',capfar='多吊几球！',capweak='打她们弱的那边！',capwho='发球找她！')
for w in ('b_wave','c_queen'): LINES[w]+=[(f'{k}_{w}_0',t,'S') for k,t in CAP.items()]
if __name__=='__main__':
    what,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
    if what=='design':
        m=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
        for k in range(a,b+1):
            q=[(w,s) for w in WHO for s in REF if not os.path.exists(f'{O}ref_{w}_{s}_{k}.wav')]; t=time.time()
            if not q: continue
            torch.manual_seed(500+37*k); W,sr=m.generate_voice_design(text=[REF[s][0] for w,s in q],language=['Chinese']*len(q),instruct=[WHO[w]+'。'+REF[s][1] for w,s in q],max_new_tokens=140)
            for (w,s),y in zip(q,W): sf.write(f'{O}ref_{w}_{s}_{k}.wav',y,sr)
            print('design',k,round(time.time()-t,1),'s',round(sum(len(y) for y in W)/sr,1),'s audio',flush=True)
    else:
        R=json.load(open(O+'refs.json')); M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); P={}
        def pr(f,txt):
            if f not in P: x,sr=sf.read(os.path.join(O,f),dtype='float32'); h=np.where(np.abs(x)>.02*np.abs(x).max())[0]; x=x[max(0,h[0]-1200):h[-1]+2400]; P[f]=M.create_voice_clone_prompt(ref_audio=(x,sr),ref_text=txt,x_vector_only_mode=False)[0]
            return P[f]
        for k in range(a,b+1):
            L=[(n,t,w,s) for w in R if w!='_more' for n,t,s in LINES.get(w,[])]+[tuple(x) for x in R.get('_more',[])]; L=[x for x in L if not os.path.exists(f'{O}{x[0]}_n{k}.wav')]; L.sort(key=lambda x:len(x[1]))
            for i in range(0,len(L),8):
                q=L[i:i+8]; t=time.time(); torch.manual_seed(7000+100*k+i); W,sr=M.generate_voice_clone(text=[x[1] for x in q],language=['Chinese']*len(q),voice_clone_prompt=[pr(*R[x[2]][os.environ.get('FROM') or x[3]]) for x in q],max_new_tokens=90)
                for x,y in zip(q,W): sf.write(f'{O}{x[0]}_n{k}.wav',y,sr)
                print('clone',k,i,len(L),round(time.time()-t,1),'s',round(sum(len(y) for y in W)/sr,1),'s audio',flush=True)
    print('RECASTDONE',flush=True)
