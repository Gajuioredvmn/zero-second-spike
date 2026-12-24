import tag, numpy as np, itertools
from say import *; from voices import polish
import base
RM=base.hall(1.1,.01,6000,4)
lines=[('漂亮！',19),('好球！',47),('快攻！',4),('給妳！',50),('我來！',47),('擋住！',16),('嘿！',50),('哈！',4),('上！',21),('再一球！',16)]
def score(P):
    d=dict(P); g=sum(d.get(k,0) for k in('Speech','Shout','Yell','Screaming','Female speech, woman speaking','Child speech, kid speaking','Children shouting','Whoop','Battle cry')); b=sum(d.get(k,0) for k in ('Sound effect','Cacophony','Speech synthesizer','Baby cry, infant cry','Bleat','Meow','Frog','Quack','Oink','Ringtone','Music','Animal','Goat','Cat','Whimper','Fart','Groan')); return g,b,d.get('Shout',0)+d.get('Yell',0)+d.get('Screaming',0)+d.get('Children shouting',0)
import soundfile as sf
def ev(name,f):
    G=B=S=0
    for t,s in lines:
        x=f(t,s); x=x+0; y=np.stack([x,x],1); y=base.rev(y,RM,.10)[:,0]; p=tag.tag(y,44100,'ced',15,1.); g,b,sh=score(p); G+=g;B+=b;S+=sh
    print(name,'good %.2f bad %.2f shout %.2f'%(G/len(lines),B/len(lines),S/len(lines)),flush=True)
ev('raw',lambda t,s: polish(say(t,s,1.12)))
for se,ti,w in ((0,0,1.),(3,0,1.3),(3,3,1.3),(5,3,1.4),(5,6,1.4),(7,3,1.4),(3,-2,1.3)):
    ev(f'semi {se} tilt {ti} wide {w}',lambda t,s: polish(shout(say(t,s,1.12),semi=se,wide=w,tilt=ti,formant=1.02)))
