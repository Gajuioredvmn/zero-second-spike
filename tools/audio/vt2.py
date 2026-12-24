import tag; from voices import *; import base
RM=base.hall(1.5,.012,5800,9)
for t,s in (('漂亮！',47),('來！',12),('上！',19),('快攻！',4),('好球！',50),('嘿！',50),('給我落地！',16)):
    for se,ti in ((3,3.6),(8,4),(11,4)):
        y=polish(shout(say(t,s,1.08),semi=se,wide=1.3,tilt=ti,formant=1.03 if se>6 else 1.01,sat=1.3,stretch=1.1)); z=np.stack([y,y],1); z=base.rev(np.concatenate([z,np.zeros((30000,2),np.float32)]),RM,.2); d=tag.tag(z,44100,'ced',60); D=dict(d); print(t,s,se,'shout %.2f yell %.2f scream %.2f speech %.2f sfx %.2f meow %.2f baby %.2f'%tuple(D.get(k,0) for k in('Shout','Yell','Screaming','Speech','Sound effect','Meow','Baby cry, infant cry')),d[:3],asr(y,44100),flush=True)
