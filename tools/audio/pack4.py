# Adds the later lines (cast4) to the voices: picks the best take of every new line, builds
#   voice6.mp3  = everything that voice5 had + the shouts of the finishing moves, plays for two, friendship, the rival captains
#   bench1.mp3  = lines that are only needed once substitutes, time-outs or practice are open (loaded on demand)
# and writes index7.json. usage: pack4.py [pick]   (pick = only show the choice)
import sys,json,os; sys.path.insert(0,'/home/claude/volley/tools/audio'); import numpy as np, soundfile as sf
import pack3 as P3; from pack3 import *; import cast4
J4=json.load(open('/opt/tts/judge4.json')); G=json.load(open('/opt/tts/gender.json')); N=json.load(open('/opt/tts/natural.json')); NEW='/opt/tts/new/'; LIKE=cast4.LIKE
fe=lambda k:G.get('new:'+k,0); like=lambda w:LIKE.get(w,w)
takes={a[0]:[k for k in (f'{a[0]}_m{i}' for i in range(8)) if k in J4 and J4[k].get('v')] for a in cast4.LN}
def score4(a,k):
    d=J4[k]; m=cast4.mood(a); w=like(a[2]); n=sum('\u4e00'<=c<='\u9fff' for c in a[3]); r=n/max(.15,d['dur']); lo,hi={'S':(2.4,8.5),'J':(2.2,8.),'B':(1.2,5.2),'W':(2.,7.)}[m]
    s=(N.get('n:'+k,2.5)-3.)*1.0+(d['mos'][0]-3.2)*.25+(float(np.dot(d['v'],cen[w]))-.6)*1.3
    s+=.45 if d['emo'] in WANT[m][:1] else .20 if d['emo'] in WANT[m][1:2] else -.35 if d['emo'] in BAD[m] else 0; s-=max(0,lo-r)*.35+max(0,r-hi)*.25; s-=3.5*max(0,.93-d['ok'])
    if m in 'SJ' and d['f0'][1]: s+=.35*np.clip(np.log2(d['f0'][1]/F0[w])*1.6,-1,1)
    return s
# a woman first, then a take that says every syllable, then the best performance
def ok4(a):
    T=takes[a[0]]; return [k for k in T if J4[k]['ok']>=.93 and fe(k)>=.95] or [k for k in T if J4[k]['ok']>=.85 and fe(k)>=.9] or [k for k in T if fe(k)>=.9] or T
pick4={a[0]:max(ok4(a),key=lambda k:score4(a,k)) for a in cast4.LN if takes[a[0]]}
# The four rival stars whose first voices were so low that they could be taken for men were recorded again (recast4.py, judged by evallow.py): these takes win.
LOW='/opt/tts/low/'; JL=json.load(open(LOW+'eval.json')) if os.path.exists(LOW+'eval.json') else {}; low={}
def lowscore(n,k,shout):
    d=JL[k]; r=len([c for c in d['txt'] if '\u4e00'<=c<='\u9fff'])/max(.2,d['dur']); s=(d['nat'] or 2.5)-3-3.5*max(0,.95-d['ok'])-max(0,r-(8.5 if shout else 7))*.25-max(0,2.2-r)*.35
    s-=max(0,210-d['f0'])*.012+(9 if (d['fem'] or 0)<.95 else 0)+max(0,d['vt']-16.2)*.4; return s+(.45*min(1,max(0,(d['f0']-230)/150)) if shout else 0) # a clear woman's pitch; a shout may be higher
for k in JL:
    n=k.rsplit('_n',1)[0]
    if k.startswith('ref_') or '_n' not in k: continue
    q=(lowscore(n,k,not n.startswith('ln_')),k); m='sp_ace_0' if n.startswith('sp_ace_') else n
    if m not in low or q>low[m]: low[m]=q
low={n:k for n,(s,k) in low.items()}
# lines that belong to features that are not open yet
later=lambda a: a[2] in LIKE or a[1] in('time','sub','prac')
def sprite(v,name):
    P=[np.zeros((int(.35*SR),2),np.float32)]; P[0][int(.05*SR):int(.05*SR)+44]=.95; t=.35; ix={}
    for k,q in v.items(): ix[k]=[round(t,5),round(len(q)/SR,4)]; n=int(np.ceil((len(q)/SR+.05)*20)/20*SR); z=np.zeros((n,2),np.float32); z[:len(q)]=q; P.append(z); t+=n/SR
    y=np.concatenate(P).mean(1); os.makedirs('/tmp/snd/out',exist_ok=True); w=f'/tmp/snd/out/{name}.wav'; sf.write(w,np.clip(y,-1,1),SR,subtype='PCM_16'); os.system(f'ffmpeg -loglevel error -y -i {w} -ar 24000 -ac 1 -c:a libmp3lame -b:a 72k {OUT}{name}.mp3'); print(name,len(ix),'items',round(t,1),'s',os.path.getsize(OUT+name+'.mp3')//1024,'KB'); return ix
if __name__=='__main__':
    for n,k in sorted(low.items()): d=JL[k]; print('again',n.ljust(18),k[-2:],'ok',d['ok'],'pitch',d['f0'],'tract',d['vt'],'female',d['fem'],'natural',d['nat'],d['emo'][:8],d['dur'],'s',d['txt'])
    for a in cast4.LN:
        if a[0] in low: continue
        k=pick4.get(a[0]); 
        if not k: print('MISSING',a[0]); continue
        d=J4[k]; bad=(fe(k)<.9)*'NOT-A-WOMAN? '+(d['ok']<.85)*'SYLLABLES? '+(float(np.dot(d['v'],cen[like(a[2])]))<.35)*'OTHER-VOICE? '
        if bad or 'all' in sys.argv: print(a[0].ljust(18),a[3],'|',d['txt'],'| take',k[-2:],'ok',d['ok'],'female',fe(k),'same voice',round(float(np.dot(d['v'],cen[like(a[2])])),2),'natural',N.get('n:'+k),'pitch',d['f0'][1],'dur',d['dur'],d['emo'][:9],bad,'| all female:',[fe(q) for q in takes[a[0]]],'ok',[J4[q]['ok'] for q in takes[a[0]]])
    if 'pick' in sys.argv: sys.exit()
    v={}; LIP={}
    for a in LN:
        k=pick[a[0]]; x,sr=sf.read(LOW+low[a[0]]+'.wav' if a[0] in low else O+k+'.wav',dtype='float32'); v[a[0]]=clean(x,sr,LOUD[mood(a)]*(.92 if a[2][0]=='r' else 1)); LIP[a[0]]=lip(v[a[0]][:,0],SR,a[3])
    if os.path.exists('/opt/tts/pa.json'):
        for k,f in json.load(open('/opt/tts/pa.json')).items(): x,sr=sf.read(f,dtype='float32'); v['pa_'+k]=clean(x,sr,.95,.09)
    b={}
    for a in cast4.LN:
        k=pick4.get(a[0])
        if not k: continue
        x,sr=sf.read(LOW+low[a[0]]+'.wav' if a[0] in low else NEW+k+'.wav',dtype='float32'); q=clean(x,sr,LOUD[cast4.mood(a)]); (b if later(a) else v)[a[0]]=q; LIP[a[0]]=lip(q[:,0],SR,a[3])
    I=json.load(open(OUT+'index6.json')); old=set(I['voice']); I['voice']=sprite(v,'voice6'); I['bench']=sprite(b,'bench1'); I['lip']=LIP; assert old<=set(I['voice']),old-set(I['voice']); json.dump(I,open(OUT+'index7.json','w'),separators=(',',':'))
