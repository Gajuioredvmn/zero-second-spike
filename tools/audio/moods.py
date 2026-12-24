# Which feeling belongs to which line: S shouted, J joyful, B bitter, W warm
MOOD=dict(mine='S',reach='S',saved='J',setto='S',ask='S',hit='S',big='S',block='S',good='J',more='S',ready='S',tip='S',hold='S',win='J',bitter='B',ok='W',lose='B',rmine='S',rhit='S',rgood='J',rbad='B',rblock='S',coachgo='S',coachgood='J',coachbad='W')
LNM={'看到沒？這就是王牌！':'J','下一球，也給我！':'S','攔不住的！':'S','呵呵，騙到了！':'J','沒想到吧？':'J','太慢了，太慢了！':'J','一瞬間就沒囉！':'J','此路不通！':'S','想都別想！':'S','還沒落地！':'S','哈哈，我接到了！':'J','攔得住就來呀！':'S','哈哈，打雷囉！':'J'}
WANT=dict(S=('ANGRY','SURPRISED','FEARFUL'),J=('HAPPY','SURPRISED','ANGRY'),B=('SAD','DISGUSTED','ANGRY'),W=('HAPPY','NEUTRAL','EMO_UNKNOWN'))
def mood(a): return LNM.get(a[3],'W') if a[1]=='ln' else MOOD[a[1]]
