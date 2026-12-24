# Everything except the music goes into three sprites (sfx mono, voice mono, stand stereo) with one index; a click at the head of each file lets the game find the exact offset after decoding
import pickle, json, os, soundfile as sf, sys; from base import *
O='/home/claude/volley/game/assets/snd/'; os.makedirs(O,exist_ok=True); IDX={}
def tight(x,th): e=np.abs(x).max(1); n=np.where(e>th*e.max())[0][-1]+1; return fade(x[:n],.0004,min(.10,n/SR*.25))
FN={'voice':'voice2','sfx':'sfx2'}
def sprite(name,items,ch,br,sr=44100,cut=None): # items: name -> (audio, loop?)
    P=[np.zeros((int(.35*SR),2),np.float32)]; P[0][int(.05*SR):int(.05*SR)+44]=.95; t=.35; ix={}
    for k,(x,loop) in items.items():
        if loop: m=int(.18*SR); q=np.concatenate([x[-m:],x,x[:m]]); ix[k]=[round(t+m/SR,5),round(len(x)/SR,5),1]
        else: q=x; ix[k]=[round(t,5),round(len(x)/SR,4)]
        n=int(np.ceil((len(q)/SR+.05)*20)/20*SR); z=np.zeros((n,2),np.float32); z[:len(q)]=q; P.append(z); t+=n/SR
    y=np.concatenate(P); w=f'/tmp/snd/out/{name}.wav'; sf.write(w,np.clip(y if ch==2 else y.mean(1),-1,1),SR,subtype='PCM_16'); os.system(f'ffmpeg -loglevel error -y -i {w} -ar {sr} {"-joint_stereo 1" if ch==2 else "-ac 1"} -c:a libmp3lame -b:a {br}k {O}{FN.get(name,name)}.mp3'); IDX[name]=ix; print(name,len(ix),'items',round(t,1),'s',round(os.path.getsize(O+FN.get(name,name)+'.mp3')/1024),'KB',flush=True)
L=lambda n: pickle.load(open(f'/tmp/snd/{n}.pkl','rb')); wav=lambda n: sf.read(f'/tmp/snd/out/{n}.wav',dtype='float32',always_2d=True)[0]
sfx=L('sfx')
if 'clap_0' not in sfx: # two palms meeting: a few dry claps on top of each other, tuned down
    from crowd import CLP; r_=np.random.default_rng(4); h_=hall(1.1,.012,5000,7)
    for i in (0,1):
        z=np.zeros((int(.75*SR),2),np.float32)
        for q in range(3): c=CLP[r_.integers(len(CLP))]; c=repitch(c,-3.5-2*q+r_.uniform(-.6,.6)); c=c[:int(.10*SR)]/(np.abs(c).max()+1e-9); n=int((.002*q)*SR); z[n:n+len(c)]+=(c if c.ndim==2 else np.stack([c,c],1))*(.9-.22*q)
        z=rev(z,h_,.16); sfx[f'clap_{i}']=z/np.abs(z).max()*.92
sprite('sfx',{k:(tight(v,.0075),0) for k,v in sfx.items()},1,96)
# players: acted lines (voices2.py) -> close microphone, a little hall, loudness by feeling
import glob; from voices import polish; from voices2 import F as FEEL; H_=hall(1.5,.014,5200,9); v={}
for f in sorted(glob.glob('/tmp/snd/v2/*.json')):
    m=json.load(open(f)); x,_=sf.read(f[:-5]+'.wav',dtype='float32'); y=polish(x); n=int(.45*SR); w=.10 if m['fe'] in('bitter','relief','cool') else .14; z=rev(np.concatenate([np.stack([y,y],1),np.zeros((n,2),np.float32)]),H_,w); z=z/np.abs(z).max()*.9*FEEL[m['fe']]['g']; v[m['k']]=(tight(z,.022),0)
print(len(v),'lines',round(sum(len(a) for a,_ in v.values())/SR,1),'s')
pa=L('pa'); [v.__setitem__('pa_'+k,(tight(x,.03),0)) for k,x in pa.items()]; sprite('voice',v,1,64,32000)
c=L('crowd'); ch=L('chant'); st={k:(tight(x,.012) if k not in('murmur','excite') else x,k in('murmur','excite')) for k,x in c.items()}; [st.__setitem__('ch_'+k,(x,1)) for k,x in ch.items()]; [st.__setitem__('j_'+k,(tight(wav('j_'+k),.006),0)) for k in ('win','lose','pt_us','pt_them')]; sprite('stand',st,2,96)
for k in ('m_base','m_band','m_lead','m_title'): IDX[k]=[.5,round((32 if k!='m_title' else 16)*4*60/172,6)]
json.dump(IDX,open(O+'index2.json','w'),separators=(',',':')); os.system(f'ls -la {O}; du -sh {O}')
