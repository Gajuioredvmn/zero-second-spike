# Every haircut in the league.
from pathlib import Path
from hair import *
def slerp(a,b,t): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); w=np.arccos(np.clip(a@b,-1,1)); return a if w<1e-4 else (np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.sin(w)
def onhead(d,off): p=C+d*ell(d); return p+nrm(p)*off
def comb(h,base,line,n=22,w=.021,skip=None,off=(.003,.0115),arc=None,seg=6): # hair drawn tight towards a hair tie
    b=np.array(base)-C
    for i in range(n):
        az=-180+360*(i+.5)/n
        if skip and skip(az): continue
        a=dirv(az,line(az)+1.5); pts=[onhead(slerp(a,b,t),off[0]+(off[1]-off[0])*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)]; h.lock(pts,w*(1+.12*h.rnd()),.0055,n=seg,peak=.25,start=.62,tip=.35,pw=2.4,shade=.45,vr=(0.,.48))
    nape(h)
def bangs(h,L_,w=.019,h_=.0062,n=7,W=None,**k): # list of (root az, root el, tip az, tip el, width factor, lift)
    for r in L_:
        a0,e0,a1,e1,*o=r; a1+=h.rnd(1.6); e1+=h.rnd(2.2); f=(o[0] if o else 1)*(1+h.rnd(.10)); up=o[1] if len(o)>1 else .021; m1=.30; m2=.68; ease=lambda t:t**1.25
        pts=[S(a0,e0,.0085),S(a0+(a1-a0)*ease(m1),e0+(e1-e0)*m1,up),S(a0+(a1-a0)*ease(m2),e0+(e1-e0)*m2,up*.86),S(a1,e1,o[2] if len(o)>2 else .0125)]; h.lock(pts,w*f,h_*f**.5,n=n,peak=.42,start=.50,pw=1.9,W=W,**k)
def side(h,sd,pts,w=.0135,bone=None,n=8,**k): # locks in front of the ears, one small bone each
    P=[np.array(p)*[sd,1,1] for p in pts]; W=h.bones([bone],[P[1].tolist()],P[-1],sway=1) if bone else None; h.lock(P,w,n=n,peak=.38,start=.55,W=W,**k); return W
def ring(h,az0,az1,cnt,path,w,**k): # hair falling all around the head: path(az)->points
    for i in range(cnt): az=az0+(az1-az0)*(i/(cnt-1) if cnt>1 else .5)+h.rnd((az1-az0)/cnt*.16); h.lock(path(az),w*(1+.16*h.rnd()),**k)
def polar(az,r,y,cz=-.012): a=np.radians(az); return np.array([np.sin(a)*r,y,cz+np.cos(a)*r*1.06])
def tail(h,path,ids,n=6,w=.027,spread=.022,wave=0.,tipspread=1.3,h_=None,seg=11,flip=0.,core=True): # a ponytail: a thick heart and locks around it
    path=np.array(path,float); k=len(ids); J_=spline(path,k); W=h.bones(ids,[p.tolist() for p in J_[:-1]],J_[-1]); T=path[-1]-path[0]
    h.vr=(.42,1.)
    if core: h.lock(path,w*1.25,w*.95,n=seg,peak=.30,start=.42,pw=2.2,W=W,shade=.35,out=lambda P,t:np.stack([P[:,0]*.4,np.zeros(len(P)),-np.ones(len(P))],1))
    for i in range(n):
        a=2*np.pi*(i+.5)/n+h.rnd(.25); q=path.copy(); m=len(path); u=np.linspace(0,1,m); T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); sx=np.cross(T,[0,0,1.]); sx/=np.linalg.norm(sx,axis=1,keepdims=True)+1e-9; sy=np.cross(sx,T); r=spread*np.sin(np.pi*np.clip(u*1.15,0,1))**.8*(1+(tipspread-1)*u)+.004; ph=h.rnd(3); wv=wave*np.sin(u*np.pi*2.6+ph)*u; q=q+sx*(np.cos(a)*r+wv)[:,None]+sy*(np.sin(a)*r+wv*.5)[:,None]; q[-1]+=(path[-1]-path[-2])*h.rnd(.35)+np.array([flip*np.cos(a),0,flip*np.sin(a)]); o=(sx*np.cos(a)+sy*np.sin(a)); h.lock(q,w*(1+.2*h.rnd()),w*.42,n=seg,peak=.40,start=.35,pw=1.6,W=W,out=lambda P,t,o=o:np.stack([np.interp(t,u,o[:,c]) for c in range(3)],1),shade=.40)
    h.vr=None
    return W
def nape(h): # short soft hair at the neck
    for a,e in ((128,-58),(142,-68),(155,-73),(168,-70),(180,-76),(192,-70),(205,-73),(218,-68),(232,-58)): h.lock([S(a,e+30,.010),S(a,e+14,.012),S(a+h.rnd(3),e+h.rnd(3),.007)],.0125,.005,n=4,peak=.35,start=.55,pw=1.5)
def tie(h,p,d,r=.0165,part=8,w=.006,W=None): # hair tie: a small ring
    d=np.array(d,float); d/=np.linalg.norm(d); a=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); th=np.arange(14)/14*2*np.pi; P=np.array(p)+np.outer(np.cos(th)*r,a)+np.outer(np.sin(th)*r,b); h.tube(P,w,close=True,m=6,part=part,out=lambda q:q-np.array(p),W=W)
def braid(h,path,ids,n=9,r=.017,front=False,part=7,r1=.6,**k): # two rows of plump, overlapping strands
    path=np.array(path,float); J_=spline(path,len(ids)); W=h.bones(ids,[p.tolist() for p in J_[:-1]],J_[-1],**({'front':1} if front else {})) if ids else None; Q=spline(path,n*2+3); T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)
    for i in range(n*2):
        s=1 if i%2 else -1; c=Q[i]; t=T[i]; o=nrm(Q[i:i+1])[0] if Q[i,1]>1.52 else np.array([Q[i,0]*.8,0,.5 if front else -1.]); o=o-t*(o@t); o/=np.linalg.norm(o); sd=np.cross(t,o); f=r*(1-(1-r1)*(i/(n*2))); L_=np.linalg.norm(Q[1]-Q[0])*2.6
        h.lock([c+sd*s*f*.95-t*L_*.15+o*f*.05,c+sd*s*f*.62+t*L_*.25+o*f*.62,c-sd*s*f*.05+t*L_*.62+o*f*.60,c-sd*s*f*.62+t*L_*.95+o*f*.10],f*.74,f*.74,n=4,peak=.42,start=.55,tip=.30,pw=2.2,W=W,out=o,part=part,shade=.30,st=.4,vr=(.40+.55*i/(n*2),.46+.55*i/(n*2)))
    e=Q[-3]; t=T[-3]; 
    for a in (-.5,0,.5): h.lock([e-t*.006,e+t*.022+np.array([a*.012,0,0]),e+t*.055+np.array([a*.022,0,0])],r*.55*r1/.6,n=4,peak=.35,start=.5,W=W,out=[0,0,1 if front else -1],vr=(.92,1.))
    return W,e,t
def wisps(h,L_,w=.0055): # a few single hairs
    for r in L_: a0,e0,a1,e1=r; h.lock([S(a0,e0,.012),S(a0*.6+a1*.4,e0*.55+e1*.45,.026),S(a1,e1,.019)],w,n=5,peak=.4)
def band(h,el,w=.0185,off=.0150,part=8,n=40): # sports headband; el(az) = height of its middle
    P=[S(a,el(abs(a if a<=180 else a-360)),off) for a in np.arange(n)/n*360]; h.tube(P,w,close=True,m=8,part=part,flat=.26,out=lambda q:nrm(q))
def bow(h,c,sz=1.,up=(0,.45),z=-.25,part=8):
    for s in (-1,1): d=np.array([s*.8,up[1],z*s*0-.05]); d/=np.linalg.norm(d); h.lock([c,c+d*.026*sz+[0,.008*sz,0],c+d*.050*sz+[0,.003,0],c+d*.034*sz+[0,-.012*sz,.004],c+[0,-.004,.003]],.0115*sz,.0045,n=8,peak=.5,start=.45,tip=.45,pw=2,part=part,shade=.2,st=0,out=[0,.2,-1 if c[2]<-.03 else 1]); h.lock([c,c+[s*.016*sz,-.018*sz,-.004],c+[s*.026*sz,-.046*sz,-.006],c+[s*.030*sz,-.075*sz,-.004]],.009*sz,.003,n=5,peak=.7,start=.4,tip=.8,part=part,shade=.2,st=0,out=[0,.2,-1 if c[2]<-.03 else 1])
def longside(sd,x=.100,z=.055,y1=1.42,flare=0.): return [S(sd*60,36,.012)*[sd*1. if 0 else 1,1,1] if 0 else S(62,36,.013),S(71,4,.016),(x+.004,1.552,z-.006),(x,1.495,z),(x-.004+flare*.4,(1.495+y1)/2,z+.004),(x-.006+flare,y1,z+.006)]
ST={}
def style(f): ST[f.__name__]=f; return f
@style
def ace(): # high side ponytail with a red ribbon, swept fringe
    h=Hair(1); h.cap(under(LINE_UP)); base=S(142,52,.013); comb(h,base,LINE_UP,24)
    bangs(h,[(24,68,-74,-24,.95),(22,67,-63,-21,1.05),(20,65,-49,-13,1.15),(18,63,-34,-12,1.2),(15,61,-19,-7,1.15),(13,59,-5,-11,1.05),(18,60,11,-7,.95),(24,62,27,-10,1.05),(27,64,43,-14,1.1),(30,66,57,-22,1.),(34,66,70,-27,.9)]); wisps(h,[(16,64,-26,-16),(26,64,36,-19)])
    for sd,b in ((1,32),(-1,33)): side(h,sd,longside(1,.0995,.056,1.445),.0125,b)
    p=[base,base+[.026,.036,-.024],base+[.056,.028,-.062],base+[.076,-.030,-.092],base+[.074,-.115,-.094],base+[.066,-.200,-.080],base+[.084,-.285,-.066]]; tail(h,p,[28,29,30,31],8,.024,.026,wave=.008,tipspread=.7,flip=.022,seg=12); tie(h,base+[.006,.007,-.006],[.7,.75,-.6],.0165,8,.0065); bow(h,base+np.array([.004,.012,.002]),1.15,(0,.5))
    return h
def bobpath(h,r=.121,y1=1.462,tuck=.026,y0=1.556): 
    def path(az): return [S(az,72,.010),S(az,40,.021),S(az,6,.025),polar(az,r+.004,y0),polar(az,r-.006,(y0+y1)/2),polar(az,r-tuck,y1+.006*h.rnd())]
    return path
@style
def setter(): # chin-length bob, swept fringe held by two clips
    h=Hair(2); h.cap(under(LINE_DOWN)); ring(h,64,296,17,bobpath(h),.0235,n=8,peak=.55,start=.42,pw=2.4,th=.009); ring(h,72,288,12,lambda az:[S(az,80,.012),S(az,52,.027),S(az,20,.030),polar(az,.128,1.565),polar(az,.119,1.500+h.rnd(.012))],.021,n=7,peak=.45,start=.4)
    bangs(h,[(27,72,-74,-20,1.1),(25,71,-62,-22,1.05),(23,69,-47,-16,1.15),(21,67,-32,-11,1.25),(18,65,-16,-8,1.2),(16,62,0,-11,1.1),(22,64,16,-7,1.05),(27,66,32,-12,1.1),(30,68,48,-17,1.05),(33,69,62,-24,1.)]); wisps(h,[(18,66,-8,-19)])
    for sd in (1,-1): h.lock([S(sd*50,54,.012),S(sd*66,20,.023),(sd*.112,1.575,.050),(sd*.108,1.512,.056),(sd*.092,1.456,.062)],.0175,n=8,peak=.5,pw=2.2)
    for e in (31,22): p=S(-52,e,.030); h.tube([p+[-.012,.006,-.010],p,p+[.012,-.006,.008]],.0030,n=3,m=5,part=8)
    return h
@style
def quick(): # curly short cut, tuft on top, bouncing ends
    h=Hair(3); h.cap(LINE_DOWN)
    def path(az): b=h.rnd(.006); f=.018+h.rnd(.008); return [S(az,70,.012),S(az,38,.027),S(az,8,.032),polar(az,.127,1.560+b),polar(az,.119,1.520+b),polar(az,.128+f,1.490+b)]
    ring(h,62,298,15,path,.024,n=9,peak=.45,start=.42,pw=1.5,th=.010); ring(h,74,286,11,lambda az:[S(az,78,.014),S(az,50,.032),S(az,18,.038),polar(az,.139,1.572),polar(az,.153+h.rnd(.008),1.534+h.rnd(.008))],.021,n=8,peak=.42,start=.4,th=.010)
    for sd in (1,-1): bangs(h,[(sd*5,62,sd*22,18,.75,.022,.020),(sd*4,65,sd*36,8,1.,.029,.024),(sd*7,66,sd*54,-6,1.15,.032,.024),(sd*9,68,sd*70,-24,1.15,.030,.028)]); h.lock([S(sd*42,48,.022),S(sd*68,14,.028),(sd*.114,1.572,.042),(sd*.104,1.530,.052),(sd*.122,1.498,.054)],.0165,n=8,peak=.42)
    bangs(h,[(3,60,-13,8,.55,.024),(6,60,9,-2,.45,.026)]); b=S(180,80,.011); tie(h,b+[0,.004,0],[0,1,-.2],.0125,8,.005)
    for i in range(8): a=i/8*2*np.pi+h.rnd(.3); d=np.array([np.cos(a),0,np.sin(a)*.9]); h.lock([b,b+[0,.024,0]+d*.010,b+[0,.046+h.rnd(.006),0]+d*.030,b+[0,.040,0]+d*.058],.0115,.007,n=5,peak=.4,start=.4,out=d+[0,.6,0],shade=.35)
    return h
@style
def lefty(): # long ash hair, curtain fringe, thick braid over one shoulder
    h=Hair(4); h.cap(LINE_DOWN)
    for sd in (1,-1): bangs(h,[(sd*3,62,sd*24,0,.95,.021,.018),(sd*3,66,sd*41,-15,1.15,.025,.020),(sd*4,69,sd*56,-28,1.2,.027,.022)]); h.lock([S(sd*10,72,.013),S(sd*56,34,.028),S(sd*76,-2,.030),(sd*.117,1.545,.034),(sd*.106,1.490,.046),(sd*.096,1.440,.056)],.0190,n=9,peak=.45)
    for i in range(13): az=66+(294-66)*i/12; e=-1 if az>180 or az>150 else 1; h.lock([S(az,74,.011),S(az,42,.022),S(az,8,.026),polar(az,.121,1.550),np.array([-.090+.05*np.cos(np.radians(az)),1.505,-.045]) if az>120 else polar(az,.110,1.490)],.0245,n=8,peak=.5,start=.42,tip=.25,pw=2.6)
    p=[(-.070,1.520,-.072),(-.106,1.478,-.028),(-.117,1.430,.028),(-.112,1.365,.078),(-.106,1.270,.118),(-.103,1.165,.124),(-.102,1.085,.118)]; W,e,t=braid(h,p,[28,29,30,31],10,.0235,front=True,r1=.62); tie(h,e+t*.002,t,.0100,8,.0045,W)
    return h
@style
def elegant(): # centre parting, smooth sides, long low ponytail
    h=Hair(5); h.cap(LINE_DOWN); nape=np.array([0,1.535,-.128])
    for sd in (1,-1):
        for e0,am,em,bm in ((74,46,40,.020),(66,42,27,.022),(58,41,13,.023),(50,43,1,.022)): h.lock([S(sd*3,e0,.010),S(sd*am*.5,(e0+em)*.5+3,bm*.8),S(sd*am,em,bm),S(sd*84,em-22,.026),S(sd*124,-30 if em<20 else em-42,.020),nape*[1,1,.93]+[sd*.012,0,0]],.0260,n=10,peak=.42,start=.42,tip=.35,pw=2.4)
        side(h,sd,[S(16,56,.014),S(50,10,.027),S(68,-10,.024),(.107,1.545,.052),(.100,1.485,.060),(.094,1.415,.066)],.0088,32 if sd>0 else 33,n=10)
    for i in range(9): az=112+(248-112)*i/8; h.lock([S(az,76,.010),S(az,40,.015),S(az,4,.017),nape*[1,1,.95]],.0265,n=7,peak=.4,start=.4,tip=.4,pw=2.4)
    p=[nape,nape+[0,-.014,-.026],nape+[0,-.070,-.044],nape+[0,-.170,-.050],nape+[0,-.285,-.046],nape+[0,-.390,-.052]]; tail(h,p,[28,29,30,31],6,.0245,.018,flip=.008,tipspread=.6,seg=12); tie(h,nape+[0,-.010,-.014],[0,-.6,-1],.0170,8,.0075); return h
@style
def tower(): # silver boyish crop with a long fringe to one side
    h=Hair(6); h.cap(under(LINE_DOWN),.0085)
    ring(h,66,294,16,lambda az:[S(az,74,.011),S(az,44,.024),S(az,10,.028),S(az,-16 if 70<abs((az+180)%360-180)<112 else -34,.024),S(az,-27 if 70<abs((az+180)%360-180)<112 else -52,.012)],.0215,n=7,peak=.45,start=.42,pw=1.8); ring(h,80,280,11,lambda az:[S(az,84,.013),S(az,58,.028),S(az,28,.035),S(az,4+h.rnd(5),.034)],.0195,n=6,peak=.45,start=.4)
    bangs(h,[(-34,72,-70,-20,1.,.022),(-32,70,-54,-14,1.,.022),(-30,68,-38,-4,1.05,.026),(-30,70,-20,-2,1.1,.029),(-28,71,-3,-9,1.2,.031),(-26,72,15,-15,1.25,.032),(-24,73,32,-22,1.25,.032),(-20,74,49,-28,1.2,.030),(-14,75,64,-33,1.05,.028)]); wisps(h,[(-28,70,6,-21),(-24,72,42,-34)]); h.lock([S(160,82,.012),S(150,86,.034),S(60,80,.046),S(30,72,.040)],.006,n=6); return h
@style
def libero(): # top bun, wide headband, loose little hairs
    h=Hair(7); h.cap(LINE_LOW); base=S(180,70,.012); comb(h,base,LINE_LOW,24); c=base+np.array([0,.036,-.014]); h.ball(c,(.046,.040,.046),sw=2.2)
    for i in range(7): a=i/7*2*np.pi; q=lambda b,r,y:c+np.array([np.cos(b)*r,y,np.sin(b)*r]); h.lock([q(a,.034,-.028),q(a+.55,.050,-.006),q(a+1.1,.046,.022),q(a+1.7,.024,.041)],.0125,.006,n=6,peak=.5,start=.4,tip=.2,out=lambda P,t:P-c,shade=.3)
    band(h,L((0,31),(40,24),(75,8),(100,-3),(140,-18),(180,-24)),.0195,.0145); tie(h,base+[0,.006,-.003],[0,1,-.35],.024,8,.0055)
    for sd,b in ((1,32),(-1,33)): side(h,sd,[S(57,16,.010),S(70,-10,.013),(.1035,1.545,.047),(.100,1.505,.052),(.106,1.468,.056)],.0085,b,n=7)
    for a0,a1,e in ((-12,-27,8),(4,-6,3),(18,27,9)): h.lock([S(a0,46,.008),S((a0+a1)/2,34,.030),S(a1,e,.018)],.0075,n=5,peak=.45)
    return h
@style
def goggle(): # straight fringe, low side bun, sports glasses
    h=Hair(8); h.cap(under(LINE_DOWN)); c=np.array([.072,1.508,-.088])
    for i in range(13): az=66+(294-66)*i/12; h.lock([S(az,76,.010),S(az,44,.019),S(az,8,.021),S(az*.72+45,-28,.016) if az<250 else S(az,-24,.016),c+[-.012,.012,.006]],.0245,n=8,peak=.45,start=.42,tip=.35,pw=2.4)
    h.ball(c,(.033,.033,.031),sw=2.4); 
    for i in range(6): a=i/6*2*np.pi; q=lambda b,r,y:c+np.array([np.cos(b)*r,y,np.sin(b)*r]); h.lock([q(a,.022,-.024),q(a+.6,.036,-.004),q(a+1.2,.033,.017),q(a+1.8,.016,.031)],.0095,.005,n=5,peak=.5,start=.4,tip=.2,out=lambda P,t:P-c,shade=.3)
    bangs(h,[(a*.6,64,a,-10-3*((i%3)==1)+2*((i%4)==0),1.12,.022) for i,a in enumerate((-60,-46,-33,-20,-7,6,19,32,45,59))],w=.0170,tip=.16)
    for sd in (1,-1): h.lock([S(sd*52,52,.012),S(sd*67,16,.022),(sd*.111,1.572,.046),(sd*.105,1.520,.052),(sd*.098,1.488,.054)],.0135,n=7,peak=.5)
    specs(h,.0370,.0262,.0030,True); return h
def specs(h,a,b,r,sport=False,strap=True): # frames that sit on the nose and follow the face
    E=np.array([.0465,1.5735]); fz=lambda x:.1235-5.5*x*x-(88*np.maximum(np.abs(x)-.07,0)**2)
    for sd in (1,-1):
        th=np.arange(22)/22*2*np.pi; n_=3.2 if sport else 2.3; X=E[0]+a*np.sign(np.cos(th))*np.abs(np.cos(th))**(2/n_); Y=E[1]+b*np.sign(np.sin(th))*np.abs(np.sin(th))**(2/n_)-(.10*(X-E[0]) if sport else 0); P=np.stack([X*sd,Y,fz(X)],1); h.tube(P,r,close=True,m=6,part=8,out=lambda q:np.stack([q[:,0]*2,np.zeros(len(q)),np.full(len(q),.1)],1))
        h.tube([(sd*(E[0]+a),1.578,float(fz(E[0]+a))),(sd*.1055,1.580,.042),(sd*(.1165 if sport else .1135),1.577,-.005),(sd*(.1130 if sport else .1075),1.570,-.045)]+([(sd*.082,1.572,-.113),(0,1.573,-.142)] if sport and strap else []),r*(1.5 if sport and strap else .95 if sport else .8),n=9 if sport and strap else 5,m=6,part=8,out=lambda q:nrm(q),flat=.6)
    h.tube([(-.0465+a,1.582,float(fz(.0465-a))),(0,1.588,.127),(.0465-a,1.582,float(fz(.0465-a)))],r*.95,n=4,m=6,part=8,out=[0,0,1.])
@style
def cannon(): # cornrows into two heavy braids
    h=Hair(9); h.cap(LINE_LOW,.0065)
    for sd in (1,-1):
        for k,(a0,e0) in enumerate(((7,36),(17,35),(28,30),(39,20),(50,3),(62,-15))):
            q=[S(sd*a0,e0,.004),S(sd*(a0+9),min(e0+26,74),.011),S(sd*(62+k*7),64-k*13,.0125),S(sd*(110+k*2),30-k*8,.012),S(sd*132,-8-k*3,.010),(sd*.082,1.532,-.066)]; Q=spline(q,17)
            for i in range(0,16,1): h.lock([Q[i],Q[i+1]*.5+(Q[min(i+2,17)])*.5],.0092*(1-.25*(i/16)),.0062,n=2,peak=.5,start=.72,tip=.72,shade=.45,st=0.,vr=(.02+.40*i/16,.05+.40*i/16)) if i%1==0 else 0
        p=[(sd*.080,1.530,-.066),(sd*.110,1.490,-.022),(sd*.120,1.436,.030),(sd*.113,1.362,.084),(sd*.106,1.260,.124),(sd*.103,1.170,.126)]; W,e,t=braid(h,p,[28,29,30,31] if sd>0 else [32,33,34,35],9,.0170,front=True,r1=.7); tie(h,e+t*.002,t,.0085,8,.0045,W)
    nape(h); return h
@style
def wall(): # shaved side, everything thrown to the other
    h=Hair(10); h.cap(LINE_DOWN,.0042); 
    ring(h,100,262,10,lambda az:[S(az,78,.010),S(az,52,.022),S(az,26,.024),S(az,2+h.rnd(5),.016)],.0225,n=6,peak=.45,start=.42,pw=1.8)
    for (a0,e0,a1,e1,f) in ((-38,66,-6,-3,.95),(-36,68,14,-10,1.1),(-34,70,32,-19,1.25),(-32,72,48,-29,1.3),(-30,74,62,-37,1.2),(-28,77,76,-34,1.2),(-30,80,92,-24,1.15)): h.lock([S(a0,e0,.008),S(a0*.70+a1*.30,e0*.80+e1*.20+6,.030),S(a0*.32+a1*.68,e0*.36+e1*.64,.036),S(a1,e1,.021)],.0215*f,.0085,n=8,peak=.45,start=.45,pw=1.6)
    bangs(h,[(-40,62,-26,6,.75,.024),(-42,64,-44,16,.6,.016)]); wisps(h,[(-34,68,24,-25)]); return h
@style
def violet(): # sword-straight high ponytail, blunt fringe, long side locks
    h=Hair(11); h.cap(under(LINE_UP)); base=S(180,54,.013); comb(h,base,LINE_UP,24)
    bangs(h,[(a*.55,62,a,-12-abs(a)*.05,1.12 if abs(a)<40 else 1,.021) for a in (-62,-50,-38,-25.5,-13,0,13,25.5,38,50,62)],w=.0165,tip=.42)
    for sd,b in ((1,32),(-1,33)): side(h,sd,longside(1,.1010,.057,1.375),.0165,b,n=10)
    p=[base,base+[0,.036,-.022],base+[0,.044,-.056],base+[0,.010,-.092],base+[0,-.080,-.108],base+[0,-.210,-.106],base+[0,-.345,-.094],base+[0,-.475,-.090]]; tail(h,p,[28,29,30,31],7,.0225,.024,flip=.008,tipspread=.45,seg=14); tie(h,base+[0,.010,-.007],[0,.85,-.55],.0175,8,.008); return h
@style
def wave(): # bouncy curls tied high, swept fringe
    h=Hair(12); h.cap(under(LINE_UP)); base=S(180,46,.013); comb(h,base,LINE_UP,22)
    bangs(h,[(-24,68,72,-26,.95),(-23,67,60,-20,1.05),(-21,65,45,-15,1.15),(-18,63,30,-9,1.2),(-15,61,15,-11,1.15),(-13,60,0,-6,1.05),(-20,61,-15,-10,1.),(-25,63,-31,-12,1.05),(-28,65,-47,-18,1.05),(-31,66,-62,-24,.95)]); wisps(h,[(-16,64,22,-18)])
    for sd,b in ((1,32),(-1,33)): side(h,sd,[S(62,36,.013),S(71,4,.018),(.111,1.553,.046),(.098,1.515,.058),(.112,1.475,.056),(.100,1.440,.064),(.110,1.405,.066)],.0125,b,n=12)
    for i in range(11): a=i/11*2*np.pi; r=.030+.006*h.rnd(); W=None; 
    p=[base,base+[0,.026,-.030],base+[0,.010,-.074],base+[0,-.060,-.098],base+[0,-.150,-.098],base+[0,-.235,-.086]]; tail(h,p,[28,29,30,31],11,.0195,.040,wave=.024,tipspread=.9,flip=.028,seg=15); tie(h,base+[0,.008,-.010],[0,.7,-.75],.0170,8,.0075); return h
@style
def giant(): # full wavy bob, one side over the brow
    h=Hair(13); h.cap(under(LINE_DOWN))
    def path(az): b=h.rnd(.006); return [S(az,72,.012),S(az,42,.030),S(az,10,.036),polar(az,.136,1.562+b),polar(az,.120,1.522+b),polar(az,.137,1.486+b),polar(az,.124+h.rnd(.010),1.452+b)]
    ring(h,62,298,16,path,.0245,n=11,peak=.5,start=.42,pw=1.8,th=.011); ring(h,74,286,11,lambda az:[S(az,80,.014),S(az,52,.036),S(az,20,.044),polar(az,.146,1.570),polar(az,.131,1.530),polar(az,.152,1.500+h.rnd(.010))],.0205,n=9,peak=.45,start=.4,th=.011)
    bangs(h,[(-30,70,-70,-26,1.1,.028),(-29,69,-56,-20,1.1,.028),(-28,68,-40,-8,1.05,.026),(-28,69,-22,0,1.05,.029),(-27,70,-4,-3,1.2,.034),(-26,71,15,-9,1.3,.037),(-24,72,34,-17,1.35,.037),(-20,73,52,-26,1.25,.035),(-14,74,68,-30,1.1,.032)],w=.0200); 
    for sd in (1,-1): h.lock([S(sd*50,52,.018),S(sd*68,16,.030),(sd*.118,1.572,.044),(sd*.104,1.530,.056),(sd*.118,1.492,.056),(sd*.104,1.458,.062)],.0170,n=10,peak=.48)
    return h
@style
def spark(): # a storm of spikes, dark at the roots
    h=Hair(14); h.cap(under(LINE_DOWN),.0085)
    def spike(az,el,ln,w,up=.30,back=-.25,sw=0.): p=S(az,el,.002); o=nrm(p); u=o*.80+np.array([sw,up,back]); u/=np.linalg.norm(u); m=p+o*ln*.42+u*ln*.10; h.lock([p-o*.004,p+o*ln*.24,m,m+u*ln*.34,m+u*ln*.62],w,w*.52,n=6,peak=.22,start=.80,pw=1.45,out=np.cross(u,np.cross(o,[h.rnd(.6),1,h.rnd(.6)])),shade=.55)
    for az,el,ln,w,up,bk,sw in ((-22,60,.105,.030,.50,.18,-.10),(18,64,.115,.031,.55,.15,.12),(-58,52,.110,.031,.45,-.05,-.20),(56,54,.112,.031,.45,-.05,.20),(-100,58,.115,.032,.40,-.30,-.10),(98,60,.115,.032,.42,-.30,.10),(180,72,.120,.033,.40,-.45,0),(150,44,.118,.033,.15,-.45,.10),(-150,44,.118,.033,.15,-.45,-.10),(-78,24,.100,.029,.10,-.25,-.25),(78,26,.100,.029,.12,-.25,.25),(-114,28,.108,.031,.02,-.35,-.15),(114,28,.108,.031,.02,-.35,.15),(180,24,.115,.033,-.08,-.45,0),(-146,10,.108,.031,-.18,-.35,-.10),(146,10,.108,.031,-.18,-.35,.10),(-92,0,.082,.026,-.22,-.25,-.18),(92,0,.082,.026,-.22,-.25,.18),(-118,-10,.088,.027,-.34,-.25,-.12),(118,-10,.088,.027,-.34,-.25,.12),(180,-12,.098,.030,-.38,-.30,0),(-150,-26,.080,.026,-.52,-.18,-.05),(150,-26,.080,.026,-.52,-.18,.05),(180,-38,.072,.024,-.62,-.10,0)): spike(az+h.rnd(3),el+h.rnd(3),ln*.80,w*1.32,up,bk,sw); spike(az+13*(1 if h.rnd()>0 else -1),el-9,ln*.62,w*1.05,up*.8,bk,sw+h.rnd(.1))
    for az,el,sw in ((-40,50,-.16),(-20,58,-.10),(-3,60,.02),(17,58,.10),(38,51,.16)): spike(az+h.rnd(3),el+h.rnd(2),.074+.010*abs(h.rnd()),.0235,.62,.16,sw)
    for a0,a1,e1,f,l in ((-38,-66,-24,1.1,.036),(-30,-50,-13,1.2,.042),(-19,-33,-3,1.05,.046),(-9,-19,-17,1.3,.046),(4,-3,-1,1.0,.050),(12,12,-14,1.3,.046),(24,29,-2,1.1,.046),(33,45,-17,1.25,.042),(42,64,-25,1.1,.036)): h.lock([S(a0*.8,70,.004),S(a0*.7+a1*.3,48,l),S(a1,17,l*.86),S(a1*1.05,e1,.017)],.0180*f,.0095,n=6,peak=.34,start=.50,pw=1.3)
    for sd in (1,-1): h.lock([S(sd*60,26,.010),(sd*.124,1.592,.044),(sd*.111,1.545,.052),(sd*.128,1.508,.048)],.0135,n=6,peak=.35)
    return h
@style
def shadow(): # long low ponytail, fringe that almost hides one eye
    h=Hair(15); h.cap(under(LINE_DOWN)); nape=np.array([.030,1.530,-.122])
    for i in range(13): az=70+(290-70)*i/12; h.lock([S(az,76,.010),S(az,42,.018),S(az,4,.020),S(180+(az-180)*.62,-28,.016),nape*[1,1,.94]],.0250,n=8,peak=.45,start=.42,tip=.4,pw=2.4)
    bangs(h,[(-20,69,-72,-24,1.05),(-19,68,-59,-25,1.1),(-17,66,-44,-24,1.2),(-15,65,-29,-26,1.25),(-13,64,-14,-14,1.1),(-11,63,1,-9,1.1),(-16,64,15,-4,1.),(-10,66,30,-12,1.1),(-6,67,45,-18,1.1),(-2,68,60,-25,1.05)]); wisps(h,[(-14,65,-22,-32)])
    for sd,b in ((1,32),(-1,33)): side(h,sd,longside(1,.1005,.056,1.415),.0145,b,n=10)
    p=[nape,nape+[.006,-.012,-.030],nape+[.014,-.066,-.050],nape+[.020,-.165,-.052],nape+[.022,-.285,-.046],nape+[.026,-.400,-.050]]; tail(h,p,[28,29,30,31],6,.0250,.021,wave=.007,flip=.012,tipspread=.55,seg=12); tie(h,nape+[.002,-.008,-.014],[.1,-.55,-1],.0175,8,.0070); return h
@style
def queen(): # crimson mane through a golden cuff, blades for a fringe
    h=Hair(16); h.cap(under(LINE_UP)); base=S(180,60,.013); comb(h,base,LINE_UP,26)
    bangs(h,[(-10,68,-74,-27,1.05,.026),(-9,67,-62,-33,1.15,.030),(-7,65,-48,-28,1.2,.032),(-5,64,-33,-11,1.05,.028),(-3,63,-16,3,.85,.026),(0,62,2,-15,1.0,.030),(3,63,19,4,.85,.026),(5,64,36,-13,1.1,.029),(7,66,51,-30,1.2,.032),(9,67,64,-34,1.15,.030),(10,68,75,-27,1.05,.026)],w=.0180)
    for sd,b in ((1,32),(-1,33)): side(h,sd,longside(1,.1015,.058,1.385,.006),.0150,b,n=10)
    d=np.array([0,.92,-.40]); d/=np.linalg.norm(d); q=[base-d*.004+0*d,base+d*.014,base+d*.032,base+d*.046]; h.tube(q,.0215,n=3,m=12,part=8,out=[0,.4,1.],taper=lambda x:1.12-.22*x)
    b2=base+d*.040; p=[b2,b2+[0,.036,-.028],b2+[0,.036,-.074],b2+[0,-.018,-.118],b2+[0,-.125,-.134],b2+[0,-.270,-.122],b2+[0,-.420,-.106],b2+[0,-.560,-.110]]; tail(h,p,[28,29,30,31],9,.0255,.032,wave=.010,flip=.016,tipspread=.7,seg=15); return h
@style
def halfup(): # long straight hair, the top half tied back
    h=Hair(17); h.cap(under(LINE_DOWN)); base=S(180,34,.020)
    bangs(h,[(22,69,-70,-25,1.05),(20,67,-54,-18,1.1),(18,65,-38,-9,1.15),(16,63,-22,-12,1.15),(14,61,-7,-6,1.05),(20,62,9,-11,1.),(24,64,25,-8,1.05),(27,66,41,-15,1.1),(31,67,58,-23,1.)])
    for i in range(11): az=84+(276-84)*i/10; h.lock([S(az,20,.012),S(az,-8,.020),polar(az,.119,1.530),polar(az,.121,1.455,-.020),polar(az,.119,1.375,-.026),polar(az,.110,1.300+h.rnd(.012),-.030)],.0260,n=8,peak=.55,start=.7,pw=2.2,W=None)
    for i in range(12): az=74+(286-74)*i/11; h.lock([S(az,8 if 100<az<260 else 0,.018),S(az*.6+72,28,.026),base],.0190,.007,n=6,peak=.3,start=.6,tip=.4,pw=2.2)
    for sd,b in ((1,32),(-1,33)): side(h,sd,longside(1,.1015,.055,1.330),.0165,b,n=10)
    p=[base,base+[0,-.004,-.028],base+[0,-.060,-.048],base+[0,-.150,-.050],base+[0,-.245,-.046]]; tail(h,p,[28,29,30],5,.0215,.018,flip=.010,tipspread=.6,seg=9); bow(h,base+np.array([0,.004,-.010]),1.25,(0,.35)); return h
@style
def shortpony(): # brush of a ponytail, thin band, flyaways
    h=Hair(18); h.cap(under(LINE_UP)); base=S(180,40,.013); comb(h,base,LINE_UP,22); band(h,L((0,40),(40,33),(75,14),(100,2),(140,-12),(180,-16)),.0095,.0135)
    bangs(h,[(a*.7,34,a*1.05,e,f,.026) for a,e,f in ((-58,-20,.9),(-44,-6,1.),(-30,-13,1.05),(-15,-3,.95),(0,-11,1.),(15,-4,1.05),(30,-14,1.),(45,-7,1.),(58,-21,.9))],w=.0155)
    for sd,b in ((1,32),(-1,33)): side(h,sd,[S(60,14,.012),S(70,-8,.015),(.1045,1.545,.048),(.100,1.500,.054),(.104,1.462,.056)],.0105,b,n=7)
    p=[base,base+[0,.012,-.030],base+[0,-.014,-.066],base+[0,-.066,-.086],base+[0,-.122,-.090]]; tail(h,p,[28,29,30],9,.0185,.030,wave=.004,flip=.034,tipspread=1.5,seg=9); tie(h,base+[0,.004,-.010],[0,.4,-1],.0155,8,.0065); return h
@style
def longwave(): # loose waves down to the ribs, small crown braid
    h=Hair(19); h.cap(LINE_DOWN)
    def path(az): c=-.018-.012; ph=h.rnd(1.); return [S(az,72,.012),S(az,40,.027),S(az,6,.031)]+[polar(az,.126-.004*k+.011*np.sin(k*1.75+ph),1.548-.052*k,-.016-.004*k) for k in range(6)]
    ring(h,86,274,13,path,.0265,n=13,peak=.6,start=.42,pw=2.0,th=.011)
    for sd,b in ((1,32),(-1,33)):
        bangs(h,[(sd*5,66,sd*28,-2,1.,.028,.020),(sd*5,68,sd*44,-16,1.15,.032,.024),(sd*6,70,sd*60,-26,1.2,.034,.028)]); side(h,sd,[S(40,56,.020),S(66,16,.032),(.118,1.556,.040),(.102,1.510,.056),(.117,1.462,.054),(.101,1.415,.066),(.116,1.365,.070),(.104,1.320,.078)],.0195,b,n=13)
        Q=spline([S(sd*14,60,.022),S(sd*58,38,.036),S(sd*100,28,.036),S(sd*150,24,.034),S(sd*178,24,.032)],14)
        for i in range(13): s=1 if i%2 else -1; o=nrm(Q[i:i+1])[0]; t=Q[i+1]-Q[i]; up=np.cross(o,t); up/=np.linalg.norm(up); h.lock([Q[i]+up*s*.007,Q[i]*.4+Q[i+1]*.6-up*s*.004+o*.004,Q[min(i+2,14)]-up*s*.006],.0072,.0065,n=3,peak=.45,start=.6,tip=.45,out=o,shade=.35,st=0,vr=(.1+.35*i/13,.14+.35*i/13))
    return h
@style
def twin(): # two springy bunches and a zig-zag fringe
    h=Hair(20); h.cap(under(LINE_UP)); B_=[S(116,14,.012),S(-116,14,.012)]
    for k,b in enumerate(B_):
        s=1 if k==0 else -1
        for i in range(13): az=s*(4+176*(i+.5)/13); a=dirv(az,LINE_UP(az)+1.5) if i%2 or 1 else 0; dst=b-C; h.lock([onhead(slerp(a,dst,t),.004+.008*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)],.0225,.0055,n=6,peak=.25,start=.62,tip=.35,pw=2.4,shade=.45,vr=(0.,.45))
        for i in range(5): h.lock([S(s*(2+i*2),64-14*i*0+(-i*9),.010),S(s*(50+i*6),50-i*11,.017),b],.0200,.006,n=7,peak=.35,start=.5,tip=.4,pw=2.2,shade=.45)
        p=[b,b+[s*.026,.012,-.006],b+[s*.056,-.012,-.008],b+[s*.066,-.085,-.004],b+[s*.054,-.165,.002],b+[s*.070,-.235,.006]]; tail(h,p,[28,29,30,31] if s>0 else [32,33,34,35],7,.0200,.026,wave=.009,flip=.020,tipspread=.7,seg=11); tie(h,b+[s*.008,.003,-.002],[s,.25,-.1],.0155,8,.0070)
    bangs(h,[(a*.6,60,a,e,1.05,.023) for a,e in ((-64,-24),(-51,-14),(-38,-18),(-26,-6),(-13,-13),(0,-4),(13,-13),(26,-6),(38,-18),(51,-14),(64,-24))],w=.0165); nape(h); return h
@style
def crop(): # sporty crop, swept up at the front
    h=Hair(21); h.cap(LINE_DOWN,.0060)
    ring(h,66,294,17,lambda az:[S(az,72,.010),S(az,40,.020),S(az,8,.020),S(az,-14 if 70<abs((az+180)%360-180)<112 else -38,.010)],.0200,n=6,peak=.42,start=.42,pw=1.7); ring(h,84,276,10,lambda az:[S(az,84,.014),S(az,60,.030),S(az,34,.032),S(az,12+h.rnd(5),.026)],.0200,n=6,peak=.42,start=.42,pw=1.6)
    for a0,a1,l,f in ((-54,-30,.030,1.),(-40,-16,.042,1.15),(-26,4,.050,1.25),(-11,26,.056,1.3),(5,50,.056,1.3),(20,78,.050,1.25),(35,100,.042,1.15),(50,112,.032,1.)): h.lock([S(a0,LINE_DOWN(a0)-1,.002),S(a0*.96+2,LINE_DOWN(a0)+13,l*.86),S(a0*.6+a1*.4,60,l),S(a1,70,l*.72),S(a1+20,58,l*.55)],.0215*f,.0110,n=8,peak=.32,start=.55,pw=1.35)
    for a0,a1,e1,w in ((-36,-27,14,.0065),(-27,-15,3,.0080),(-19,-6,9,.0060)): h.lock([S(a0,38,.010),S(a0*.4+a1*.6,27,.026),S(a1,(26+e1)/2,.024),S(a1+3,e1,.015)],w,n=6,peak=.4)
    return h
@style
def odango(): # two round buns and bouncy ends
    h=Hair(22); h.cap(under(LINE_UP)); B_=[S(118,46,.012),S(-118,46,.012)]
    for k,b in enumerate(B_):
        s=1 if k==0 else -1; n=nrm(b[None])[0]; c=b+n*.026; h.ball(c,(.037,.035,.037),sw=2.2)
        for i in range(13): az=s*(4+176*(i+.5)/13); a=dirv(az,LINE_UP(az)+1.5); h.lock([onhead(slerp(a,b-C,t),.004+.008*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)],.0225,.0055,n=6,peak=.25,start=.62,tip=.35,pw=2.4,shade=.45,vr=(0.,.45))
        for i in range(6): a=i/6*2*np.pi; u=np.cross(n,[0,0,1.]); u/=np.linalg.norm(u); v=np.cross(n,u); q=lambda t,r,y:c+(u*np.cos(t)+v*np.sin(t))*r+n*y; h.lock([q(a,.026,-.020),q(a+.6,.040,-.002),q(a+1.2,.036,.018),q(a+1.8,.017,.032)],.0100,.005,n=5,peak=.5,start=.4,tip=.2,out=lambda P,t:P-c,shade=.3)
        tie(h,b+n*.006,n,.021,8,.0060); h.lock([b-n*.002,b+n*.030+[s*.010,-.030,0],b+[s*.040,-.075,.004],b+[s*.030,-.120,.010]],.0095,n=7,peak=.4)
    bangs(h,[(a*.6,60,a,e,1.05,.024) for a,e in ((-62,-22),(-48,-17),(-34,-8),(-20,-13),(-6,-3),(8,-10),(21,-5),(35,-14),(49,-17),(62,-23))],w=.0175)
    for sd,b in ((1,32),(-1,33)): side(h,sd,[S(62,30,.013),S(71,2,.018),(.109,1.550,.050),(.101,1.505,.058),(.114,1.462,.060)],.0120,b,n=8)
    nape(h); return h
@style
def inkbob(): # asymmetric bob, one eye behind the fringe
    h=Hair(23); h.cap(under(LINE_DOWN)); 
    def path(az): lo=1.480 if az>180 else 1.445; a=(az-180)/116; y1=1.462+.026*a; return [S(az,72,.010),S(az,40,.020),S(az,6,.024),polar(az,.124,1.552),polar(az,.116,(1.552+y1)/2),polar(az,.104,y1)]
    ring(h,64,296,17,path,.0235,n=8,peak=.55,start=.42,pw=3.,th=.009,tip=.22)
    bangs(h,[(24,71,-72,-30,1.15,.026),(23,70,-60,-36,1.2,.028),(21,68,-46,-38,1.3,.029),(19,66,-31,-34,1.3,.028),(16,64,-16,-24,1.25,.026),(14,62,-2,-12,1.1,.023),(22,64,14,-6,1.,.021),(28,66,32,-11,1.05,.021),(32,68,50,-18,1.05,.021),(35,69,64,-25,1.,.021)])
    h.lock([S(52,54,.012),S(66,20,.022),(.112,1.572,.050),(.109,1.500,.058),(.100,1.432,.066)],.0175,n=8,peak=.55,pw=2.4); h.lock([S(-52,54,.012),S(-66,20,.022),(-.112,1.572,.050),(-.108,1.515,.056),(-.096,1.470,.060)],.0175,n=8,peak=.5,pw=2.2); return h
@style
def cloud(): # soft pale clouds of hair
    h=Hair(24); h.cap(under(LINE_DOWN)); 
    def path(az): ph=h.rnd(1.2); return [S(az,74,.014),S(az,44,.036),S(az,12,.044)]+[polar(az,.142+.013*np.sin(k*2.1+ph),1.560-.036*k,-.014) for k in range(5)]
    ring(h,64,296,15,path,.0270,n=13,peak=.55,start=.42,pw=1.6,th=.014); ring(h,76,284,10,lambda az:[S(az,82,.018),S(az,56,.044),S(az,26,.054),polar(az,.156,1.590),polar(az,.146,1.545),polar(az,.164,1.512+h.rnd(.01))],.0225,n=10,peak=.5,start=.4,th=.013)
    bangs(h,[(a*.5,64,a,e,1.1,.031,.018) for a,e in ((-62,-20),(-47,-9),(-32,-4),(-17,-9),(-3,-3),(12,-8),(27,-3),(43,-10),(60,-21))],w=.0205)
    for sd,b in ((1,32),(-1,33)): side(h,sd,[S(52,46,.022),S(68,12,.034),(.122,1.562,.042),(.106,1.518,.058),(.120,1.474,.058),(.104,1.432,.066)],.0180,b,n=11)
    return h
@style
def samurai(): # warrior's topknot, long strands left free
    h=Hair(25); h.cap(LINE_LOW); base=S(180,66,.013); comb(h,base,LINE_LOW,24)
    for sd,b in ((1,32),(-1,33)): bangs(h,[(sd*6,52,sd*34,-20,1.05,.027,.020),(sd*9,50,sd*50,-34,1.15,.026,.022)],w=.0135); side(h,sd,[S(44,34,.010),S(63,12,.017),(.104,1.560,.066),(.099,1.490,.068),(.103,1.425,.066)],.0115,b,n=9)
    wisps(h,[(-2,48,-13,2),(3,48,12,8)],.007); d=np.array([0,.95,-.32]); h.tube([base-d*.002,base+d*.016,base+d*.030],.0165,n=2,m=10,part=8,out=[0,.4,1.]); b2=base+d*.026
    p=[b2,b2+[0,.050,-.016],b2+[0,.066,-.058],b2+[0,.020,-.104],b2+[0,-.070,-.126],b2+[0,-.185,-.122],b2+[0,-.300,-.116]]; tail(h,p,[28,29,30,31],8,.0205,.028,wave=.006,flip=.024,tipspread=1.,seg=13); return h
@style
def slick(): # combed back hard, one strand has escaped
    h=Hair(26); h.cap(LINE_LOW,.0085); 
    fan=lambda a,*t:float(np.interp(abs(a),*zip(*t)))
    for i in range(25):
        a=-76+152*i/24; g=1 if a>=0 else -1; e0=LINE_LOW(a)+5; h.lock([S(a,e0,.004),S(a+g*fan(a,(0,0),(40,5),(76,12)),e0+fan(a,(0,22),(50,20),(76,12)),.015),S(g*fan(a,(0,0),(30,36),(56,82),(76,104)),fan(a,(0,80),(30,70),(48,50),(62,30),(76,10)),.017),S(g*(180-abs(a)*.80),fan(a,(0,50),(30,42),(50,24),(76,-8)),.017),S(g*(180-abs(a)*.62),fan(a,(0,8),(40,0),(76,-26)),.017),S(g*(180-abs(a)*.50),fan(a,(0,-34),(76,-44)),.020)],.0190,.0062,n=10,peak=.35,start=.55,pw=1.9,shade=.5)
    ring(h,128,232,7,lambda az:[S(az,6,.016),S(az,-22,.022),polar(az,.112,1.505),polar(az,.124,1.478)],.0195,n=6,peak=.4,start=.6,vr=(.62,1.)); bangs(h,[(-8,44,-20,-19,.75,.040,.022),(-5,44,-9,-8,.45,.036,.020)],w=.0125); return h
@style
def neat(): # long and level, tucked behind the ears, thin glasses
    h=Hair(27); h.cap(LINE_DOWN)
    for sd in (1,-1): bangs(h,[(sd*22,70,sd*8,16,.9,.024,.016) if sd>0 else (24,70,-18,8,1.05,.028,.018),(24,70,sd*46,8 if sd>0 else -4,1.1,.028,.020),(24,72,sd*66,-10 if sd>0 else -16,1.15,.027,.020)]); h.lock([S(24,74,.012),S(sd*62,34,.026),S(sd*88,0,.026),S(sd*112,-22,.022),(sd*.108,1.500,-.046),(sd*.104,1.430,-.050),(sd*.098,1.330,-.052)],.0215,n=10,peak=.5,start=.45)
    for i in range(11): az=104+(256-104)*i/10; h.lock([S(az,76,.010),S(az,40,.020),S(az,2,.023),polar(az,.120,1.520),polar(az,.121,1.430,-.022),polar(az,.116,1.300,-.028)],.0265,n=9,peak=.6,start=.42,tip=.3,pw=3.)
    specs(h,.0350,.0245,.0017); return h
@style
def tuck(): # short, tucked behind the ears, wide hairband
    h=Hair(28); h.cap(under(LINE_DOWN)); ring(h,96,264,13,bobpath(h,.118,1.480,.020),.0240,n=8,peak=.55,start=.42,pw=2.2)
    for sd in (1,-1): h.lock([S(sd*20,74,.012),S(sd*64,34,.022),S(sd*92,-2,.022),S(sd*116,-26,.020),(sd*.103,1.500,-.030),(sd*.112,1.476,-.010)],.0200,n=9,peak=.45); h.lock([S(sd*56,20,.010),S(sd*68,-6,.014),(sd*.103,1.548,.046),(sd*.099,1.512,.050)],.0080,n=5)
    bangs(h,[(a*.75,38,a,e,1.,.026) for a,e in ((-60,-18),(-47,-10),(-34,-4),(-21,-11),(-8,-2),(5,-9),(18,-3),(32,-12),(46,-8),(60,-19))],w=.0160); band(h,L((0,43),(40,40),(75,26),(100,8),(125,-24),(150,-44),(180,-50)),.0150,.0190); return h
@style
def ref(): # tidy short men's cut
    h=Hair(29); h.cap(LINE_DOWN,.0060); ring(h,78,282,13,lambda az:[S(az,72,.009),S(az,40,.015),S(az,8,.012),S(az,-12 if 70<abs((az+180)%360-180)<112 else -34,.006)],.0200,n=5,peak=.42,start=.42,pw=1.8)
    for a0,a1,e1 in ((26,-58,18),(24,-42,25),(22,-26,29),(20,-10,31),(24,6,32),(28,22,30),(32,38,25),(36,54,14)): h.lock([S(a0,62,.008),S(a0*.6+a1*.4,54,.030),S(a1,e1+12,.026),S(a1,e1,.009)],.0195,.0085,n=6,peak=.45,start=.45,pw=1.6)
    specs(h,.0345,.0225,.0016); return h
# how the fine locks behave on each head: curl = tips flick outward (-: turn in), side = they fan out, ln = how uneven the lengths are, fly = single stray hairs, k = how many
FLOW=dict(setter=dict(curl=-.10,side=.25,ln=.07,fly=.5),ace=dict(curl=.30,side=.45,ln=.12,fly=.7),quick=dict(curl=.62,side=.6,ln=.15,fly=.8),lefty=dict(curl=.18,side=.35,ln=.09,fly=.6),elegant=dict(curl=.04,side=.18,ln=.05,fly=.35),tower=dict(curl=.50,side=.6,ln=.15,fly=.8),libero=dict(curl=.30,side=.4,ln=.1,fly=.8),
 goggle=dict(curl=.12,side=.3,ln=.08,fly=.5),cannon=dict(curl=.2,side=.3,ln=.08,fly=.6),wall=dict(curl=.45,side=.5,ln=.12,fly=.6),violet=dict(curl=.0,side=.08,ln=.03,fly=.2),wave=dict(curl=.45,side=.55,ln=.14,fly=1.),giant=dict(curl=.38,side=.45,ln=.12,fly=.8),spark=dict(curl=.10,side=.9,ln=.20,fly=.6),shadow=dict(curl=.15,side=.3,ln=.08,fly=.5),
 queen=dict(curl=.40,side=.45,ln=.10,fly=.7),halfup=dict(curl=.10,side=.25,ln=.07,fly=.5),shortpony=dict(curl=.6,side=.7,ln=.16,fly=1.),longwave=dict(curl=.45,side=.5,ln=.10,fly=.8),twin=dict(curl=.55,side=.6,ln=.14,fly=.8),crop=dict(curl=.45,side=.5,ln=.13,fly=.6),odango=dict(curl=.5,side=.5,ln=.12,fly=.8),inkbob=dict(curl=-.04,side=.12,ln=.04,fly=.3),
 cloud=dict(curl=.25,side=.4,ln=.14,fly=1.),samurai=dict(curl=.35,side=.5,ln=.12,fly=.8),slick=dict(curl=.25,side=.35,ln=.10,fly=.8),neat=dict(curl=.06,side=.2,ln=.05,fly=.3),tuck=dict(curl=.22,side=.4,ln=.09,fly=.6),ref=dict(curl=.15,side=.3,ln=.08,fly=.3))
def save(h,name,order): # the cap, ties, buns and glasses as a mesh, all hair as guide curves
    import json,os
    m=h.done(); P=m['P']; n=len(P); G=np.concatenate([g['P'] for g in h.g]); A=np.concatenate([P,G]); lo=A.min(0); s=(A.max(0)-lo).max()/65535; Q=lambda p:np.c_[np.round((p-lo)/s),np.zeros(len(p))].astype(np.uint16); aj,aw=top4(m['W']); Nq=np.c_[np.round(m['N']*127),np.zeros(n)].astype(np.int8); uv=np.round(np.clip(m['uv'],0,1)*65535).astype(np.uint16); X=np.c_[m['part'],np.round(np.clip(m['line'],0,1)*255),np.zeros(n),np.round(np.clip(m['thick'],0,1)*255)].astype(np.uint8)
    O=np.concatenate([g['O'] for g in h.g]); q=np.array([g['q'] for g in h.g],np.float32); gw=np.concatenate([g['w'] for g in h.g]); gh=np.concatenate([g['h'] for g in h.g]); QG=Q(G); QG[:,3]=np.round(np.clip(gw/.08,0,1)*65535); OG=np.c_[np.round(O*127),np.round(np.clip(gh/np.maximum(gw,1e-6)*60,0,127))].astype(np.int8); hd=dict(nv=n,nt=len(m['I']),ng=len(h.g),lo=lo.round(6).tolist(),s=s,j=np.round(h.j,5).tolist(),ch=h.ch,shade=order.index(name) if name in order else -1,head=[0,1.628,-.010,.150],seed=h.seed)
    json.dump(dict(h=hd,d=b64(Q(P),Nq,uv,aj,aw,X,m['I'].astype(np.uint16)),g=b64(QG,OG,q)),open(OUT+'hair_'+name+'.json','w'),separators=(',',':')); print(name,'mesh',n,'guides',len(h.g),os.path.getsize(OUT+'hair_'+name+'.json')//1024,'KB')
if __name__=='__main__':
    names=[a for a in sys.argv[1:] if a in ST] or list(ST); order=list(ST)
    for n in names: save(ST[n](),n,order)
    if 'shade' in sys.argv or len(names)==len(order): # the shadow on the forehead comes from the hair as the game grows it
        import subprocess,shade as Sh; subprocess.run(['node',str(Path(__file__).with_name('grow.mjs')),'/tmp/grown']+names,check=True)
        for n in names: P=np.fromfile(f'/tmp/grown/{n}.p',np.float32).reshape(-1,3).astype(float); I=np.fromfile(f'/tmp/grown/{n}.i',np.uint32).reshape(-1,3).astype(int); pt=np.fromfile(f'/tmp/grown/{n}.x',np.uint8).reshape(-1,4)[:,0]; Sh.tile(dict(P=P,I=I,part=pt),n)
        Sh.atlas(order)
