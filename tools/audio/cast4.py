# New lines for the systems that came later: finishing moves, plays for two, team spirit, what a rival captain shouts, time-outs, substitutes, practice.
from cast3 import WHO
LN=[]; LIKE=dict(xia='r3',han='r1',tang='r2') # the three new team-mates speak with these voices
def add(k,who,*T):
    for t in T: n=sum(1 for a in LN if a[0].rsplit('_',1)[0]==f'{k}_{who}'); LN.append((f'{k}_{who}_{n}',k,who,t))
for w,t in dict(ace='破牆，重砲！',quick='零秒快攻！',lefty='左手，魔彈！',elegant='月弧，斜殺！',tower='銀色高牆！',setter='二次強襲！',libero='貼地飛燕！',xia='海風，飄起來！',han='斷崖！',tang='上當囉！',i_cannon='怒濤，重擊！',i_wall='鋼鐵，天幕！',b_wave='隨風斜擊！',b_spark='落雷快攻！',b_violet='紫電一閃！',c_queen='女王的裁決！',c_giant='雲端高牆！',c_shadow='無影托球！').items(): add('sp',w,t)
for w,T in dict(setter=['一起上！','換個打法！'],quick=['看這邊，看這邊！'],ace=['後面交給我！'],lefty=['我繞過去！'],elegant=['我從中間切！'],tower=['我來當誘餌！'],xia=['我也來！'],han=['我先跳！'],tang=['變變變！']).items(): add('co',w,*T)
for w,t in dict(ace='下一球也傳給我吧！',setter='我們越來越合拍了！',quick='我們是最強搭檔！',lefty='你的球，很好打。',elegant='跟你搭，真舒服。',tower='謝謝你的球。',libero='後面放心交給我！',xia='這一球傳得真漂亮！',han='再來一球。',tang='嘿嘿，我們超有默契！').items(): add('bo',w,t)
for w in ('i_cannon','b_wave','c_queen'):
    for k,t in dict(capQ='又是快攻！看緊中間！',capL='又往左邊！靠過去！',capR='又往右邊！靠過去！',capP='小心後排！',captip='小心吊球！',capside='她們老打同一邊！',capdeep='後排退一步！',capfar='多吊幾球！',capweak='打她們弱的那邊！',capwho='發球找她！').items(): add(k,w,t)
add('time','coach','暫停！過來！','深呼吸，一球一球打！','她們看穿快攻了，打兩邊！','攔網的手再早一點！','很好，就這樣打下去！','換人！'); add('time','coachb','暫停！')
for w,t in dict(ace='換我上！',quick='輪到我了！',lefty='我來收拾。',elegant='讓我來吧！',tower='我上場了。',setter='交給我來傳！',xia='換我發球！',han='我來守網。',tang='嘿嘿，我上場囉！').items(): add('sub',w,t)
B=dict(xia=dict(mine=['我接到了！'],reach=['拜託，再近一點！'],saved=['呼，好險。'],ask=['這裡，傳給我！'],hit=['嘿呀！'],big=['飛過去吧！'],block=['擋住了！'],good=['哇，進了！','太開心了！'],bitter=['差一點點……'],ok=['沒關係，笑一個！']),
 han=dict(mine=['我的。'],reach=['別掉！'],saved=['救到了。'],ask=['給我。'],hit=['喝！'],big=['落地！'],block=['下去！'],good=['好。再來。','哼，漂亮。'],bitter=['可惡。'],ok=['下一球。']),
 tang=dict(mine=['我來我來！'],reach=['等等我呀！'],saved=['耶，接到了！'],ask=['我在這裡！'],hit=['看招！'],big=['大驚喜！'],block=['抓到你了！'],good=['哈哈，騙到了！','甜不甜？'],bitter=['哎唷，失敗了。'],ok=['別難過，吃顆糖！']))
for w,K in B.items():
    for k,T in K.items(): add(k,w,*T)
add('prac','coach','準備好了嗎？開始！','漂亮！再來！','再快一點！','時間到！')
MOOD=dict(sp='S',co='S',bo='J',time='S',sub='J',prac='S',mine='S',reach='S',saved='J',ask='S',hit='S',big='S',block='S',good='J',bitter='B',ok='W')
CALM={'你的球，很好打。':'W','跟你搭，真舒服。':'W','謝謝你的球。':'W','再來一球。':'W','深呼吸，一球一球打！':'W','很好，就這樣打下去！':'J','漂亮！再來！':'J','我來收拾。':'W','我上場了。':'W','我來守網。':'W'}
def mood(a): return CALM.get(a[3]) or ('S' if a[1].startswith('cap') else MOOD[a[1]])
if __name__=='__main__': print(len(LN),'lines',sum(len(a[3]) for a in LN),'characters')
