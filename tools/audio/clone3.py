# One person, one voice: the best performances of each designed voice become references, and every line is spoken again by that same voice in the same mood.
import sys,os,json,time,torch,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/home/claude/volley/tools/audio'); torch.set_num_threads(2)
from cast3 import LN; from opencc import OpenCC; cc=OpenCC('t2s'); J=json.load(open('/opt/tts/judge.json')); T={a[0]:a for a in LN}; O='/opt/tts/takes/'
from moods import MOOD,LNM,WANT,mood
def refs():
    by={}
    for k,d in J.items():
        i=k.rsplit('_',1)[0]
        if d.get('v') and d['ok']>=.92 and .5<d['dur']<4.2 and not k.rsplit('_',1)[1].startswith('c'): by.setdefault(T[i][2],[]).append((k,d,mood(T[i])))
    R={}
    for w,L in by.items():
        V=np.array([d['v'] for _,d,_ in L]); S=V@V.T; q=np.array([min(d['mos'][0],3.8)/3.8 for _,d,_ in L]); dens=np.sort(S,1)[:,-max(3,len(L)//4):].mean(1); a=int(np.argmax(dens*.8+q*.2)); sim=S[a]; R[w]={'anchor':L[a][0]}
        for m in 'SJBW':
            c=[(sim[i]+.10*(d['emo'] in WANT[m][:1])+.05*(d['emo'] in WANT[m][1:])+.10*q[i]+.05*min(d['dur'],2.)/2-(.3 if mm!=m else 0),L[i][0]) for i,(k,d,mm) in enumerate(L)]; R[w][m]=max(c)[1]
    return R
def refs2(): # a reference of her own for every mood: the happiest laugh, the saddest sigh, the calmest word, the fiercest shout
    N=json.load(open('/opt/tts/natural.json')); by={}
    for k,d in J.items():
        i,q=k.rsplit('_',1)
        if d.get('v') and d['ok']>=.92 and .45<d['dur']<4.2 and i in T: by.setdefault(T[i][2],[]).append((k,d,mood(T[i]),q[0]=='c'))
    R={}
    for w,L in by.items():
        c=np.median(np.array([d['v'] for _,d,_,cl in L if cl] or [d['v'] for _,d,_,_ in L]),0); c/=np.linalg.norm(c); R[w]={}
        for m in 'SJBW':
            sc=[(.9*max(0,float(np.dot(d['v'],c)))+(.45 if d['emo'] in WANT[m][:1] else .18 if d['emo'] in WANT[m][1:2] else 0)+.30*(N.get('t:'+k,2.)-2.5)+.05*min(d['dur'],2.)-(.35 if mm!=m else 0)-(.05 if cl else 0),k) for k,d,mm,cl in L]; R[w][m]=max(sc)[1]
    return R
if __name__=='__main__':
    from qwen_tts import Qwen3TTSModel; two=len(sys.argv)>4; TAG='m' if two else 'c'; R=refs2() if two else refs(); json.dump(R,open('/opt/tts/refs2.json' if two else '/opt/tts/refs.json','w'),indent=1,ensure_ascii=False); a,b,B=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
    M=Qwen3TTSModel.from_pretrained('/opt/tts/models/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa'); P={}
    def pr(w,m):
        k=R[w][m]
        if k not in P:
            x,sr=sf.read(O+k+'.wav',dtype='float32'); h=np.where(np.abs(x)>.02*np.abs(x).max())[0]; x=x[max(0,h[0]-1200):h[-1]+2400]; P[k]=M.create_voice_clone_prompt(ref_audio=(x,sr),ref_text=cc.convert(T[k.rsplit('_',1)[0]][3]),x_vector_only_mode=False)[0]
        return P[k]
    for k in range(a,b+1):
        L=[x for x in LN if not os.path.exists(f'{O}{x[0]}_{TAG}{k}.wav')]; L.sort(key=lambda x:len(x[3]))
        for i in range(0,len(L),B):
            q=L[i:i+B]; t=time.time(); torch.manual_seed(5000+1000*k+i)
            try: w,sr=M.generate_voice_clone(text=[cc.convert(x[3]) for x in q],language=['Chinese']*len(q),voice_clone_prompt=[pr(x[2],mood(x)) for x in q],max_new_tokens=90)
            except Exception as e: print('ERR',repr(e)[:300],flush=True); continue
            for x,y in zip(q,w): sf.write(f'{O}{x[0]}_{TAG}{k}.wav',y,sr)
            print('c',k,i,len(L),round(time.time()-t,1),'s',round(sum(len(y) for y in w)/sr,1),'s audio',flush=True)
    print('DONE',flush=True)
