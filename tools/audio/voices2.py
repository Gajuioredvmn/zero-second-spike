# Every player has her own voice, and every situation its own feeling. usage: voices2.py <part> <parts> [filter]
from emo import *; import sv, tag, json, zlib
CAST=dict(ace=31,setter=32,quick=39,lefty=15,elegant=45,tower=57,libero=48,i_cannon=38,i_wall=46,b_spark=54,b_wave=18,b_violet=33,c_queen=29,c_shadow=50,c_giant=25,r1=35,r2=51,r3=42,r4=24)
OWN=['ace','setter','quick','lefty','elegant','tower','libero']
# feeling -> parameter ranges, what the emotion listener should hear, loudness in the game
F=dict(
 joy=dict(semi=(2,6.5),wide=(1.3,2.0),a=(-.5,3),p=(1.5,6),pp=(.2,.65),z=(-3,4),tempo=(.92,1.2),energy=(1.2,5),breath=(0,.12),shake=(.05,.42),creak=(0,0),formant=(1.01,1.07),want=dict(HAPPY=1,SURPRISED=.35),g=1.),
 attack=dict(semi=(4,8),wide=(1.2,1.7),a=(2,5),p=(2,4),pp=(.15,.4),z=(-3,0),tempo=(.98,1.18),energy=(4,6.5),breath=(0,.05),shake=(0,.1),creak=(0,.14),formant=(.98,1.02),want=dict(ANGRY=1,SURPRISED=.5,HAPPY=.3),g=1.),
 hurry=dict(semi=(3,6),wide=(1.0,1.35),a=(-1,1),p=(1,3),pp=(.4,.7),z=(1.5,4),tempo=(1.12,1.38),energy=(3,5),breath=(.04,.14),shake=(0,.2),creak=(0,.05),formant=(1.0,1.02),want=dict(SURPRISED=1,FEARFUL=1,ANGRY=.9,HAPPY=.6),g=.95),
 relief=dict(semi=(0,3),wide=(1.2,1.6),a=(1.5,3.5),p=(1,2.5),pp=(.25,.45),z=(-4,-2),tempo=(.84,1.0),energy=(-1,1.5),breath=(.12,.32),shake=(0,.2),creak=(0,.08),formant=(1.0,1.02),want=dict(HAPPY=1,EMO_UNKNOWN=.3,SAD=.3),g=.78),
 bitter=dict(semi=(-3,1),wide=(1.0,1.5),a=(.5,2.5),p=(-.5,1),pp=(.3,.5),z=(-4.5,-2),tempo=(.78,.96),energy=(-2,1),breath=(.08,.28),shake=(0,.22),creak=(.04,.28),formant=(.98,1.0),want=dict(SAD=1,ANGRY=.6,DISGUSTED=.6),g=.72),
 warm=dict(semi=(1,4),wide=(1.3,1.7),a=(-.5,1),p=(1,3),pp=(.3,.6),z=(0,2.5),tempo=(.95,1.1),energy=(1.5,3.5),breath=(.03,.14),shake=(0,.15),creak=(0,0),formant=(1.0,1.02),want=dict(HAPPY=1,NEUTRAL=.25),g=.9),
 cool=dict(semi=(-1,1.8),wide=(1.0,1.4),a=(.5,2),p=(0,1),pp=(.3,.5),z=(-3,-1),tempo=(.88,1.0),energy=(0,2.2),breath=(.03,.14),shake=(0,.05),creak=(0,.12),formant=(.98,1.0),want=dict(NEUTRAL=.5,HAPPY=.7,DISGUSTED=.4),g=.85),
 play=dict(semi=(1.5,4.5),wide=(1.5,2.0),a=(-1,1),p=(2.5,5),pp=(.35,.6),z=(0,3),tempo=(.93,1.08),energy=(1,3.6),breath=(.02,.12),shake=(0,.35),creak=(0,0),formant=(1.01,1.06),want=dict(HAPPY=1,SURPRISED=.3),g=.9),
 call=dict(semi=(3,6.5),wide=(1.1,1.5),a=(-1,1.5),p=(1,3),pp=(.3,.6),z=(1,3.5),tempo=(.98,1.16),energy=(3,5),breath=(0,.08),shake=(0,.1),creak=(0,.04),formant=(1.0,1.02),want=dict(SURPRISED=.8,ANGRY=.7,HAPPY=.9),g=.95))
LN=[] # (name, who, feeling, text)
def add(k,who,fe,*T):
    for t in T: n=sum(1 for a in LN if a[0].rsplit('_',1)[0]==f'{k}_{who}'); LN.append((f'{k}_{who}_{n}',who,fe,t))
for w,T in dict(ace=['我來！','這球我的！'],setter=['我接，我接！','來了！'],quick=['我來我來！','我的！'],lefty=['我來。','交給我！'],elegant=['我接！','我來處理！'],tower=['我的！','我接！'],libero=['來了來了！','我的，別動！','交給我！']).items(): add('mine',w,'hurry',*T)
for w,T in dict(ace=['別想落地！'],setter=['拜託，要到！'],quick=['等一下，等一下！'],lefty=['快到了……！'],elegant=['還差一點！'],tower=['我搆得到！'],libero=['不會讓它落地的！','還來得及！']).items(): add('reach',w,'hurry',*T)
for w,T in dict(ace=['~還活著！'],setter=['好險，好險！'],quick=['嚇死我了！'],lefty=['~接到了。'],elegant=['還好，趕上了。'],tower=['~沒掉。'],libero=['嘿嘿，救到了！','~好險！']).items(): add('saved',w,'relief',*T)
add('setto','setter','call','陳颯！','小羽，上！','知夏！','蘇曼！','高凝！','給妳！','就是現在！')
for w,T in dict(ace=['給我！','托給我！'],quick=['快點快點！','我到了！'],lefty=['右邊！','給我。'],elegant=['這邊！','我在這！'],tower=['中間！']).items(): add('ask',w,'call',*T)
for w,T in dict(ace=['去吧！','接好了！'],setter=['嘿！'],quick=['嘿呀！','接招！'],lefty=['走！','看招！'],elegant=['嘿！','落地吧！'],tower=['下去吧！','下去！'],libero=['嘿！']).items(): add('hit',w,'attack',*T)
for w,T in dict(ace=['給我，落地！'],setter=['看這裡！'],quick=['零秒，扣殺！'],lefty=['彎過去！'],elegant=['斜的，才漂亮！'],tower=['全部，壓下去！']).items(): add('big',w,'attack',*T)
for w,T in dict(ace=['擋住！'],setter=['休想！'],quick=['別想過！'],lefty=['看穿了！'],elegant=['不行喔！'],tower=['下去！','別想過！']).items(): add('block',w,'attack',*T)
for w,T in dict(ace=['哈哈！得分了！','好耶！太爽了！'],setter=['好球，好球！','嘿嘿，太棒了！'],quick=['耶！太快了！','哈哈，漂亮！'],lefty=['呵，好球！','不錯嘛！'],elegant=['呵呵，漂亮！','太好了，太好了！'],tower=['很好！','就是這樣！'],libero=['耶！耶！得分了！','哇，好厲害！']).items(): add('good',w,'joy',*T)
for w,fe,T in [('ace','joy',['看到沒？這就是王牌！']),('ace','attack',['下一球，也給我！','攔不住的！']),('setter','play',['呵呵，騙到了！','沒想到吧？']),('quick','play',['太慢了，太慢了！','一瞬間就沒囉！']),('lefty','cool',['左手，很難猜吧？','繞過去了。']),('elegant','cool',['剛剛好，壓線。']),('elegant','play',['呵呵，漂亮吧？']),('tower','attack',['此路不通！','想都別想！']),('libero','attack',['還沒落地！']),('libero','joy',['哈哈，我接到了！']),('i_cannon','attack',['攔得住就來呀！']),('i_wall','cool',['想過我這關？']),('b_wave','cool',['風向，變了。']),('b_spark','play',['哈哈，打雷囉！']),('b_violet','cool',['看清楚了嗎？']),('c_shadow','cool',['看錯人囉。']),('c_queen','cool',['這一分，我收下了。']),('c_giant','cool',['太低了。'])]: add('ln',w,fe,*T)
for w,T in dict(ace=['可惡……！'],setter=['唉……被看穿了。'],quick=['啊……差一點。'],lefty=['大意了……'],elegant=['好可惜……'],tower=['抱歉……'],libero=['對不起……我沒接到。']).items(): add('bitter',w,'bitter',*T)
for w,T in dict(ace=['沒關係，下一球！','抬頭，還沒完！'],setter=['沒事沒事！'],quick=['追回來就好！'],lefty=['別在意。'],elegant=['深呼吸，再來。'],tower=['我會攔下來。'],libero=['下一球我一定救！']).items(): add('ok',w,'warm',*T)
add('more','ace','attack','再來一球！','一口氣拿下！'); add('more','setter','warm','保持下去！'); add('more','libero','joy','再一分，再一分！')
add('ready','ace','warm','來吧！'); add('ready','setter','warm','大家，準備！'); add('ready','libero','warm','後面交給我！'); add('ready','tower','cool','穩住。')
add('tip','libero','hurry','吊球！','前面，前面！'); add('tip','setter','hurry','快補！')
add('hold','ace','hurry','撐住！'); add('hold','setter','hurry','還沒完，還沒完！'); add('hold','libero','hurry','再撐一下！')
add('win','ace','joy','哈哈！我們贏了！'); add('win','quick','joy','耶！耶！贏了！'); add('lose','ace','bitter','我們……輸了。'); add('lose','libero','bitter','對不起，大家……')
for w,T in dict(r1=['我來！'],r2=['我的！'],r3=['交給我！']).items(): add('rmine',w,'hurry',*T)
for w,T in dict(r1=['去吧！'],r2=['嘿！'],r3=['接招！'],r4=['落地！']).items(): add('rhit',w,'attack',*T)
for w,T in dict(r1=['哈哈，好球！'],r2=['耶！得分了！'],r3=['嘿嘿，太好了！'],r4=['漂亮！']).items(): add('rgood',w,'joy',*T)
for w,T in dict(r1=['可惡……'],r2=['怎麼會……'],r4=['好可惜……']).items(): add('rbad',w,'bitter',*T)
for w,T in dict(r1=['擋下來！'],r4=['別想過！']).items(): add('rblock',w,'attack',*T)
SHOUT=('hit','rhit'); O='/tmp/snd/v2/'
def cl(x): d=dict(tag.tag(x,FS,'ced',30,1.)); return d.get('Speech',0)*.8+d.get('Shout',0)+d.get('Yell',0)+d.get('Children shouting',0)*.2+d.get('Female speech, woman speaking',0)-d.get('Speech synthesizer',0)-d.get('Sound effect',0)*.5-d.get('Groan',0)*.4-d.get('Quack',0)-d.get('Animal',0)-d.get('Baby cry, infant cry',0)-d.get('Meow',0)
def exhale(sid,sec=.62,r=None): # a real breath out: the mouth shape of "hu", but only air
    x=say('呼',sid,.9); f0,sp,ap=world(x); e=sp.sum(1); c=int(np.argmax(e)); n=int(sec/.005); u=np.linspace(0,1,n); i=np.clip(c-6+(u*14).astype(int),0,len(sp)-1); a=np.clip(u/.16,0,1)**1.4*np.clip((1-u)/.62,0,1)**1.1; s2=np.ascontiguousarray(sp[i]/e[c]*(a**2)[:,None]+1e-16); y=pw.synthesize(np.zeros(n),s2,np.ones_like(s2),FS,5.); return (y/(np.abs(y).max()+1e-9)*.34).astype(np.float32)
def take(k,who,fe,t,n=26,m=12):
    if fe in('joy','play'): n,m=44,22
    if t[0]=='~': J,x,q,T,s,g,w=take(k,who,fe,t[1:],n,m); b=exhale(CAST[who]); return J,np.concatenate([b,np.zeros(int(.05*FS),np.float32),x*.95]),q,T,s,g,w
    f=F[fe]; r=np.random.default_rng(zlib.crc32(k.encode())); sid=CAST[who]; keep=None; raws=[]; short=len(norm(t))<=2; base=f0med(say(t,sid,1.05)) or 230
    for sp in ((1.12,1.0) if fe in('hurry','attack') else (.95,1.05) if fe in('bitter','relief','cool') else (1.05,.97)): raws.append(say(t,sid,sp))
    if fe in('joy','attack','call','hurry') and '！' in t: raws.append(say(t.replace('！','！！'),sid,1.06))
    hi=max(0,12*np.log2(max(base,1)/250)) # already high voices are lifted less
    def mk(): u=lambda q: float(r.uniform(*q)); return dict(i=int(r.integers(len(raws))),semi=u(f['semi'])-hi*.8,wide=u(f['wide']),a=u(f['a']),p=u(f['p']),pp=u(f['pp']),z=u(f['z']),tempo=u(f['tempo']),energy=u(f['energy']),breath=u(f['breath']),shake=u(f['shake']),creak=u(f['creak']),formant=u(f['formant']))
    def near(b):
        q=dict(b); 
        for c in ('semi','wide','a','p','pp','z','tempo','energy','breath','shake','creak','formant'): lo,h=f[c]; s=(h-lo)*.18; d=hi*.8 if c=='semi' else 0; q[c]=float(np.clip(b[c]+r.normal(0,s) if s else b[c],lo-d,h-d))
        return q
    def go(q):
        end=.97 if fe in('bitter','relief') else 1.; x=act(raws[q['i']],semi=q['semi'],wide=q['wide'],curve=[(0,q['a']),(q['pp'],q['p']),(1,q['z'])],tempo=[(0,q['tempo']),(.6,q['tempo']),(1,q['tempo']*(.86 if fe in('bitter','relief','joy') else 1.))],energy=q['energy'],breath=q['breath'],shake=q['shake'],creak=q['creak'],formant=q['formant'],hold=(.10 if k.split('_')[0]=='good' and short else 0))
        T,e,v=sv.read(x); s=same(t,T); g=cl(x); w=sum(float(e.get(a,0))*b for a,b in f['want'].items()); neu=float(e['NEUTRAL']) if 'NEUTRAL' not in f['want'] else 0; sh=k.split('_')[0] in SHOUT; J=w*1.0-.35*neu+(0 if sh else (.9 if len(norm(t))>2 else .5)*s)+.8*g; return J,x,q,T,s,g,w
    R=[go(mk()) for _ in range(n)]; R.sort(key=lambda z:-z[0]); 
    for _ in range(m): R.append(go(near(R[int(r.integers(3))][2]))); R.sort(key=lambda z:-z[0])
    return R[0]
if __name__=='__main__':
    import soundfile as sf; part,parts=int(sys.argv[1]),int(sys.argv[2]); flt_=sys.argv[3] if len(sys.argv)>3 else ''; os.makedirs(O,exist_ok=True)
    for i,(k,who,fe,t) in enumerate(LN):
        if i%parts!=part or flt_ and not k.startswith(flt_): continue
        if os.path.exists(O+k+'.json') and not flt_: continue
        try: J,x,q,T,s,g,w=take(k,who,fe,t); sf.write(O+k+'.wav',x,FS); json.dump(dict(k=k,who=who,fe=fe,t=t,J=round(J,2),same=round(s,2),clean=round(g,2),feel=round(w,2),got=T,len=round(len(x)/FS,2),q={a:round(b,3) for a,b in q.items()}),open(O+k+'.json','w'),ensure_ascii=False); print(f'{k:18s} {fe:7s} {t}  J {J:.2f} feel {w:.2f} same {s:.2f} clean {g:.2f} {len(x)/FS:.2f}s  [{T}]',flush=True)
        except Exception as ex: print(k,'ERR',ex,flush=True)
    print('DONE',part)
