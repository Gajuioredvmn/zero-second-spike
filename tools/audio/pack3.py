# Chooses the best performance of every line, cleans it gently, puts it into one sprite with an index and mouth shapes.
import json,os,glob,sys,numpy as np,soundfile as sf; sys.path.insert(0,'/home/claude/volley/tools/audio'); from base import *; from cast3 import LN; from moods import mood,WANT; from lip3 import lip; from scipy.signal import resample_poly
J=json.load(open('/opt/tts/judge.json')); N=json.load(open('/opt/tts/natural.json')); OUT='/home/claude/volley/game/assets/snd/'; NAME='voice5'; INDEX='index5.json'; O='/opt/tts/takes/'; G=json.load(open('/opt/tts/gender.json')); fem=lambda k:G.get('takes:'+k,0) # a women's league: every line has to sound like a woman
by={}
for a in LN:
    by[a[0]]=[k for k in (f'{a[0]}_{i}' for i in list(range(8))+[f'c{j}' for j in range(8)]+[f'm{j}' for j in range(8)]) if k in J and J[k].get('v')]
cen={}
for w in {a[2] for a in LN}:
    al=[(k,J[k]) for a in LN if a[2]==w for k in by[a[0]] if fem(k)>=.9] or [(k,J[k]) for a in LN if a[2]==w for k in by[a[0]]]; V=np.array([d['v'] for k,d in al if k.rsplit('_',1)[1][0] in 'cm' and d['ok']>.9] or [d['v'] for k,d in al]); c=np.median(V,0); cen[w]=c/np.linalg.norm(c)
F0={w:np.median([J[k]['f0'][1] for a in LN if a[2]==w for k in by[a[0]] if J[k]['f0'][1]>0]) for w in cen}
BAD=dict(S=('SAD','DISGUSTED'),J=('SAD','DISGUSTED','FEARFUL'),B=('HAPPY',),W=('SAD','DISGUSTED','FEARFUL'))
def score(a,k):
    d=J[k]; m=mood(a); n=sum('\u4e00'<=c<='\u9fff' for c in a[3]); r=n/max(.15,d['dur']); lo,hi={'S':(2.4,8.5),'J':(2.2,8.),'B':(1.2,5.2),'W':(2.,7.)}[m]; s=(N.get('t:'+k,2.5)-3.)*1.0+(d['mos'][0]-3.2)*.25+(float(np.dot(d['v'],cen[a[2]]))-.6)*1.3
    s+=.45 if d['emo'] in WANT[m][:1] else .20 if d['emo'] in WANT[m][1:2] else -.35 if d['emo'] in BAD[m] else 0; s-=max(0,lo-r)*.35+max(0,r-hi)*.25; s-=3.5*max(0,.93-d['ok'])
    if m in 'SJ' and d['f0'][1]: s+=.35*np.clip(np.log2(d['f0'][1]/F0[a[2]])*1.6,-1,1)
    return s
clear=lambda a:[k for k in by[a[0]] if J[k]['ok']>=.93 and fem(k)>=.95] or [k for k in by[a[0]] if J[k]['ok']>=.85 and fem(k)>=.9] or [k for k in by[a[0]] if fem(k)>=.9] or by[a[0]] # a woman first, then a take that says every syllable always comes before one that does not
pick={a[0]:max(clear(a),key=lambda k:score(a,k)) for a in LN if by[a[0]]}
H=hall(.9,.010,5200,9)
LOUD=dict(S=.98,J=.94,B=.66,W=.80)
def clean(x,sr,g,wet=.035):
    m=np.abs(x); e=np.convolve(m,np.ones(int(sr*.012))/int(sr*.012),'same'); w=np.where(e>.022*e.max())[0]; a=max(0,w[0]-int(.018*sr)); b=min(len(x),w[-1]+int(.09*sr)); x=x[a:b].copy(); n=int(.006*sr); x[:n]*=np.linspace(0,1,n); k=int(.07*sr); x[-k:]*=np.linspace(1,0,k)**1.6
    y=resample_poly(x,147,80).astype(np.float32) if sr==24000 else x; z=np.stack([y,y],1); z=flt(z,'highpass',95); z=shelf(z,6500,1.5); rms=np.sqrt((z[np.abs(z[:,0])>.05*np.abs(z).max(),0]**2).mean()); z=z/rms*.20*g; z=np.tanh(z*1.15)/1.15; q=np.concatenate([z,np.zeros((int(.35*SR),2),np.float32)]); q=rev(q,H,wet); p=np.abs(q).max(); q*=min(1,.93/p); e=np.abs(q).max(1); n=np.where(e>.010)[0][-1]+1; q=q[:n]; k=int(.05*SR); q[-k:]*=np.linspace(1,0,k)[:,None]; return q.astype(np.float32)
if __name__=='__main__':
    v={}; LIP={}; rep=[]
    for a in LN:
        if a[0] not in pick: print('MISSING',a[0]); continue
        k=pick[a[0]]; x,sr=sf.read(O+k+'.wav',dtype='float32'); v[a[0]]=clean(x,sr,LOUD[mood(a)]*(.92 if a[2][0]=='r' else 1)); LIP[a[0]]=lip(v[a[0]][:,0],SR,a[3]); d=J[k]; rep.append((a[0],a[3],k.rsplit('_',1)[1],d['ok'],N.get('t:'+k),d['emo'],d['dur'],d['f0'][1],fem(k),a[2]))
    if os.path.exists('/opt/tts/pa.json'):
        for k,f in json.load(open('/opt/tts/pa.json')).items(): x,sr=sf.read(f,dtype='float32'); v['pa_'+k]=clean(x,sr,.95,.09)
    P=[np.zeros((int(.35*SR),2),np.float32)]; P[0][int(.05*SR):int(.05*SR)+44]=.95; t=.35; ix={}
    for k,q in v.items(): ix[k]=[round(t,5),round(len(q)/SR,4)]; n=int(np.ceil((len(q)/SR+.05)*20)/20*SR); z=np.zeros((n,2),np.float32); z[:len(q)]=q; P.append(z); t+=n/SR
    y=np.concatenate(P).mean(1); sf.write('/tmp/snd/out/voice3.wav',np.clip(y,-1,1),SR,subtype='PCM_16'); os.system(f'ffmpeg -loglevel error -y -i /tmp/snd/out/voice3.wav -ar 24000 -ac 1 -c:a libmp3lame -b:a 72k {OUT}{NAME}.mp3')
    I=json.load(open(OUT+(INDEX if os.path.exists(OUT+INDEX) else 'index4.json'))); I['voice']=ix; I['lip']=LIP; json.dump(I,open(OUT+INDEX,'w'),separators=(',',':')); print(len(ix),'items',round(t,1),'s',os.path.getsize(OUT+NAME+'.mp3')//1024,'KB'); json.dump(rep,open('/tmp/voicerep.json','w'),ensure_ascii=False)
    c=sum(r[2][0] in 'cm' for r in rep); print('cloned',c,'designed',len(rep)-c,'mean naturalness',round(np.mean([r[4] or 0 for r in rep]),2),'syllables right',np.mean([r[3]>.9 for r in rep]))
    low=[r for r in rep if r[8]<.9]; print('women',sum(r[8]>=.9 for r in rep),'of',len(rep),'| not sure:',[(r[0],r[1],r[8]) for r in low]); by_={}
    for r in rep: by_.setdefault(r[9],[]).append(r)
    for w,L in by_.items(): print(w.ljust(10),len(L),'lines, female',round(min(r[8] for r in L),3),'to 1, pitch',int(np.median([r[7] for r in L if r[7]] or [0])),'Hz, naturalness',round(np.mean([r[4] or 0 for r in L]),2),'syllables',round(np.mean([r[3] for r in L]),2))
