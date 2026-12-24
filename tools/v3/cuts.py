# Every haircut in the league, put together from well-cut strands (strands.py) and hand-drawn ponytails, braids and buns.
import pickle,os,copy
from styles import *
if not os.path.exists('/tmp/strands.pkl'): import strands as _S; pickle.dump(_S.library(),open('/tmp/strands.pkl','wb'))
LIB=pickle.load(open('/tmp/strands.pkl','rb')); R_=lambda a,b:list(range(a,b+1)); NG_=17
SETS=dict(shinoF=('shino',R_(0,11)),shinoS=('shino',R_(12,18)),shinoB=('shino',R_(19,45)),shibuF=('shibu',[24]+R_(34,39)),shibuS=('shibu',R_(20,23)+R_(25,30)+[45]),shibuB=('shibu',R_(0,19)+[43,44]),shibuU=('shibu',[31,32,33]),femF=('female',R_(6,13)),femS=('female',R_(14,21)),femR=('female',R_(22,35)),femL=('female',R_(36,49)),femTL=('female',R_(50,53)+R_(58,61)),femTR=('female',R_(54,57)+R_(62,65)),vitaF=('vita',R_(22,41)),vitaT=('vita',R_(42,50)+R_(53,55)),vitaB=('vita',R_(0,21)+R_(57,63)),vicF=('victoria',R_(15,24)),vicS=('victoria',R_(11,14)),vicL=('victoria',R_(25,41)),vicB=('victoria',R_(0,10)),vicP=('victoria',R_(42,52)+[58,59]),maleF=('male',R_(0,22)),maleT=('male',R_(24,38)),maleB=('male',R_(39,66)),maleA=('male',[23]),fumiF=('fumi',R_(0,13)+[23,24,55]+R_(75,81)),fumiT=('fumi',R_(14,22)+R_(25,40)+R_(50,54)+[56,57,58]),fumiU=('fumi',R_(41,49)),fumiX=('fumi',[82]))
def lib(k,only=None,skip=()):
    n,i=SETS[k]; i=[j for q,j in enumerate(i) if (only is None or q in only) and q not in skip]; return [copy.deepcopy(LIB[n][j]) for j in i]
T17=np.linspace(0,1,NG_)
def L_(s): return float(np.linalg.norm(np.diff(s['P'],axis=0),axis=1).sum())
def mirror_(S):
    for s in S: s['P']=s['P']*[-1,1,1]; s['O']=s['O']*[-1,1,1]
    return S
def re_(s,t): # the same strand sampled anew at t (0..1 along it)
    g=lambda a:np.stack([np.interp(t,T17,a[:,k]) for k in range(a.shape[1])],1); return dict(s,P=g(s['P']),O=g(s['O']),w=np.interp(t,T17,s['w']),h=np.interp(t,T17,s['h']))
def cut(S,to=None,y=None,rag=0.,pt=.42,rng=None): # shorter hair with new pointed ends; to = part of the length that stays, y = height of the tips
    r=rng or np.random.default_rng(5); o=[]
    for s in S:
        e=1. if to is None else to
        if y is not None:
            yy=y+r.uniform(-rag,rag); b=np.where(s['P'][:,1]<yy)[0]; e=min(e,(T17[b[0]] if len(b) else 1.))
        else: e*=1+r.uniform(-rag,rag)
        if e>=.999: o.append(s); continue
        q=re_(s,T17*e); wm=q['w'].copy(); k=np.clip((1-T17)/pt,0,1)**.8; q['w']=np.minimum(wm,wm.max()*1.0)*np.where(T17>1-pt,k,1); q['h']=q['h']*np.where(T17>1-pt,k**.8,1); o.append(q)
    return o
def longer(S,k): # goes on in the direction of the tip
    for s in S:
        P=s['P']; d=P[-1]-P[-4]; d/=np.linalg.norm(d); d=d*.5+np.array([0,-1,0])*.5; d/=np.linalg.norm(d); e=(k-1)*L_(s); a=np.clip((T17-.55)/.45,0,1)**1.4; s['P']=P+np.outer(a*e,d); s['w']=np.interp(np.clip(T17*1.0,0,1)**1.12,T17,s['w'])
    return S
def flick(S,a,st=.62,up=.0,rnd=.3,rng=None): # tips turn outward (+) or inward (-)
    r=rng or np.random.default_rng(3)
    for s in S:
        t=np.clip((T17-st)/(1-st),0,1); l=min(L_(s),.22); o=s['P'][-3]-np.array([0,s['P'][-3][1],-.012]); o/=np.linalg.norm(o)+1e-9; f=a*(1+r.uniform(-rnd,rnd)); s['P']=s['P']+np.outer(t**2*l*.34*f,o)+np.outer(t**2.2*l*up*f,[0,1,0])
    return S
def wavy_(S,amp,n=1.6,st=.25,out=.6,rng=None): # soft waves that grow toward the tips; neighbours move together
    r=rng or np.random.default_rng(4)
    for s in S:
        T=np.gradient(s['P'],axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; Sd=np.cross(T,s['O']); az=np.arctan2(s['P'][10][0],s['P'][10][2]+.01); ph=az*1.7+r.uniform(-.5,.5); g=np.clip((T17-st)/(1-st),0,1)**.7; l=L_(s); a=amp*min(1.3,l/.30); w=np.sin(T17*2*np.pi*n*(l/.40)+ph); s['P']=s['P']+Sd*(a*g*w)[:,None]+s['O']*(a*out*g*np.cos(T17*2*np.pi*n*(l/.40)+ph))[:,None]
    return S
def vol(S,d,y0=1.50,y1=1.72): # stands off the head by d more
    for s in S: n=nrm(s['P']); k=smooth(y0,y0+.06,s['P'][:,1])*(1-.4*smooth(y1,y1+.05,s['P'][:,1]))*smooth(0,.25,T17); s['P']=s['P']+n*(k*d)[:,None]
    return S
def thin(S,f,h=1.):
    for s in S: s['w']=s['w']*f; s['h']=s['h']*h
    return S
def turn(S,deg):
    a=np.radians(deg); c,q=np.cos(a),np.sin(a); M=np.array([[c,0,q],[0,1,0],[-q,0,c]])
    for s in S: s['P']=(s['P']-C)@M.T+C; s['O']=s['O']@M.T
    return S
def out_(S,off=.0035): # nothing may lie inside the skull
    for s in S:
        d=s['P']-C; l=np.linalg.norm(d,axis=1); e=ell(d)+off+s['h']*.15; k=(l<e)&(s['P'][:,1]>1.50); s['P'][k]=C+d[k]/l[k][:,None]*e[k][:,None]
    return S
def put_(h,S,kids=0,sway=1.,ch=-1,vr=(0.,1.),dye=0,shade=.45,jit=None):
    for s in out_(S):
        k=kids if not callable(kids) else kids(s); h.strand(s['P'],s['O'],s['w'],np.minimum(s['h'],s['w']*1.1),shade=shade,kids=int(k),sway=sway,ch=ch,vr=vr,dye=dye,jit=jit)
def chain(h,ids,pts,**k): # a chain of bones through these points
    return h.bones(ids,[list(map(float,p)) for p in pts[:-1]],pts[-1],**k).ch
kd=lambda s:1 if s['w'].max()>.011 else 0
def pull(h,base,line,n=22,w=.0235,arc=.0115,hh=.0052,vr=(0.,.42)): # hair combed smoothly towards a tie: soft points along the hairline
    b=np.array(base)-C; Z=[]; k=max(10,n//2)
    for i in range(k): Z.append((-72+144*(i+.5)/k,.50,w))
    k=n-k//3
    for i in range(k): az=72+216*(i+.5)/k; Z.append((az,.16,w*.92))
    for az,st,ww in Z:
        a=dirv(az,line(az)+1.2*h.rnd()); pts=[onhead(slerp(a,b,t),.0030+(arc-.0030)*np.sin(min(1,t*1.5)*np.pi/2)) for t in np.linspace(0,.985,7)]; h.lock(pts,ww*(1+.10*h.rnd()),hh,n=8,peak=.42,start=st,tip=.42,pw=1.6,shade=.30,kids=0,vr=vr)
def pony(h,base,path,ids,w=.029,r=.021,n=7,wavy=0.,tips=1.,curl=0.,kids=1,vr=(.30,1.),sp=1.1,thick=1.): # a ponytail: full in the middle, ending in a few soft points
    P=spline(np.array(path,float),32); k=len(ids); J_=spline(np.array(path,float),k); ch=chain(h,ids,J_); u=np.linspace(0,1,33); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); sx=A3(1,0,0)-T*T[:,:1]; sx/=np.linalg.norm(sx,axis=1,keepdims=True)+1e-9; sy=np.cross(sx,T); L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); g=lambda a,t:np.stack([np.interp(t,u,a[:,c]) for c in range(3)],1)
    def one(ang,rad,ww,e,hh,kd_,jit=None):
        t=T17*e; c=g(P,t); X=g(sx,t); Y=g(sy,t); prof=np.sin(np.pi*np.clip(t*.92+.06,0,1))**.75*thick; tw=ang+sp*.25*t; rr=rad*prof; q=c+X*(np.cos(tw)*rr)[:,None]+Y*(np.sin(tw)*rr)[:,None]; o=X*np.cos(tw)[:,None]+Y*np.sin(tw)[:,None]
        if wavy: ph=ang*.8; q=q+X*(wavy*t*np.sin(t*2*np.pi*L/.24+ph))[:,None]+Y*(wavy*.6*t*np.cos(t*2*np.pi*L/.24+ph))[:,None]
        if curl: q=q+o*(curl*np.clip((T17-.66)/.34,0,1)**2)[:,None]
        wd=ww*np.where(T17<.22,.42+.58*smooth(0,.22,T17),np.where(T17<.62,1,np.clip((1-(T17-.62)/.38),0,1)**.80)); h.strand(q,o,wd,wd*hh,shade=.34,kids=kd_,ch=ch,vr=vr,jit=jit)
    one(0,0,w*1.05,.97,.95,0)
    for i in range(n): one(2*np.pi*(i+.5)/n+.2*h.rnd(),r,w*(1+.12*h.rnd()),1-.16*tips*h.r.uniform(0,1),.52,kids)
    return ch
def wrap(h,p,d,r=.0165,part=7,w=.0062,ch=None): tie(h,p,d,r,part,w) # a tie, or a strand wound around it
def curtain(h,x0=.0,part=0.,w=.0175,L=1.,drop=0.,lift=.026,only=(1,-1),kids=1,n=3): # fringe parted in the middle, falling along the cheekbones
    for sd in only:
        for i,(am,em,a1,e1,f,ln) in enumerate(((24,34,40,-14,1.,1.),(32,26,55,-26,1.05,1.),(40,30,66,-38,.95,1.))[:n]):
            e1=e1*L-drop; p=[S(part+sd*(2+i*1.5),70-i*1.5,.010),S(part+sd*am*.62,52-i*4,lift),S(part*.4+sd*(am+8),em-8,lift*1.02),S(sd*(a1+4),(em+e1)/2-6,lift*.80),S(sd*a1,e1,lift*.60),S(sd*(a1+7),e1-9,lift*.86)]; h.lock(p,w*f,w*f*.42,n=12,peak=.50,start=.50,tip=0.,pw=1.5,kids=kids,sway=1.,shade=.45)
def strands_(h,L,w=.0085,sway=1.1,ch=-1,kids=0): # free strands given by points
    for p in L: h.lock([np.array(q,float) for q in p],w,w*.45,n=12,peak=.36,start=.55,tip=0.,pw=1.35,kids=kids,sway=sway,shade=.42,W=None if ch<0 else type('W',(),{'ch':ch})) 
A3=lambda *p:np.array(p,float)
FR=((13,46),(30,38),(46,18),(58,-4),(68,-26)); BK=((38,76),(70,55),(92,28),(104,0),(112,-28))
def parted(h,pt=0.,n=7,w=.0205,lift=(.024,.013),ends=None,sides=(1,-1),e0=41.,e1=84.,start=.26,tip=0.,pw=1.7,kids=1,sway=.5,vr=(0.,1.),low=None): # hair that falls to both sides of a parting line running from the forehead to the crown
    for sd in sides:
        for i in range(n):
            t=i/(n-1); fl=[(a*(1-t)+c*t,b*(1-t)+d*t) for (a,b),(c,d) in zip(FR,BK)]; am=fl[-1][0]; L0=lift[0]*(1-t)+lift[1]*t; pts=[S(pt-sd*1.5,e0+(e1-e0)*t**.92,-.0015)]
            for (a,e),f in zip(fl,(.80,1.,1.,.92,.80)): g=a/am; pts.append(S(pt+(sd*am-pt)*g,e+h.rnd(1.),L0*f))
            if low is not None: pts=pts[:-1]+[S(pt+(sd*am-pt),low,L0*.7)]
            if ends: pts=pts+ends(sd,t)
            h.lock(pts,w*(1+.10*h.rnd()),w*.36,n=14,peak=.30,start=start,tip=tip,pw=pw,kids=kids,sway=sway,vr=vr,shade=.42)
LINE_SOFT=L((0,33),(20,31),(36,22),(50,4),(60,-9),(74,-22),(96,-28),(112,-34),(134,-53),(158,-63),(180,-61)); LINE_SOFTUP=L((0,33),(20,31),(35,23),(47,7),(57,-9),(70,-25),(84,-31),(100,-15),(116,-31),(132,-51),(156,-63),(180,-60)) # a lower forehead for hair worn open in front
B8=(((1,54,.007),(6,50,.020),(13,36,.026),(21,18,.026),(30,3,.021),(38,-9,.015),(47,-15,.018)),((1.5,60,.007),(10,55,.022),(21,38,.029),(33,16,.029),(44,-4,.023),(54,-19,.017),(66,-26,.022)),((2,66,.007),(15,60,.022),(31,40,.029),(47,14,.029),(59,-10,.022),(68,-29,.017),(81,-39,.024)))
def bangs8(h,pt=0.,w=.0180,L=0.,lift=1.,k=(0,1,2),sides=(1,-1),out=1.,kids=1,air=2,S_=0.): # curtain bangs: up at the parting, out and down along the cheekbones, tips turned outward
    for sd in sides:
        for j in k:
            q=B8[j]; m=len(q)-1; pts=[S(pt*(1-i/m)+sd*a,e-L*(i/m)**2,o*(1 if i==0 else lift)+(0 if i<m else .008*(out-1))+S_*np.sin(i*2.1)*(i/m)) for i,(a,e,o) in enumerate(q)]; ww=w*(.88,1.,1.05)[j]; h.lock(pts,ww*(1+.06*h.rnd()),ww*.42,n=16,peak=.46,start=.42,tip=0.,pw=1.5,kids=kids,sway=1.,shade=.45)
    for i in range(air): sd=1 if i%2 else -1; a=sd*(5+4*i); h.lock([S(pt,56,.007),S(pt+a*.25,50,.020),S(pt+a*.6,32,.025),S(pt+a,12,.021),S(pt+a*1.15,0-3*i,.014)],.0046,.0021,n=12,peak=.45,start=.5,tip=0.,pw=1.4,kids=1,sway=1.1)
SWEEP=(((44,-.001),(15,42,.014),(6,28,.023),(-3,13,.024),(-11,1,.019),(-18,-7,.014)),((49,-.001),(12,47,.017),(-2,31,.027),(-15,12,.028),(-27,-4,.021),(-37,-15,.015)),((55,-.001),(7,52,.019),(-11,35,.030),(-28,12,.031),(-42,-9,.024),(-53,-26,.017)),((62,-.001),(1,57,.019),(-22,39,.030),(-43,14,.030),(-58,-11,.023),(-69,-34,.018)),((70,-.001),(-8,62,.017),(-37,42,.026),(-60,13,.025),(-73,-13,.020),(-83,-36,.017)))
SWEEP2=(((46,-.001),(25,43,.016),(29,28,.024),(35,11,.023),(42,-6,.018),(48,-18,.014)),((53,-.001),(32,48,.018),(45,31,.026),(57,7,.025),(66,-15,.019),(73,-36,.016)),((62,-.001),(38,54,.016),(57,36,.024),(71,9,.023),(80,-15,.018),(88,-36,.015)))
def sweep_(h,pt=22.,w=.0195,sgn=1,L=0.,curl=0.,kids=1,sway=1.,ends=None): # a long fringe that falls to one side from a side parting
    for j,q in enumerate(SWEEP+SWEEP2):
        big=j<5; pts=[S(sgn*pt,q[0][0],q[0][1])]+[S(sgn*(a+(pt-22)*(1-(i+1)/5)),e-L*((i+1)/5)**2,o+curl*np.sin((i+1)*1.9)*((i+1)/5)) for i,(a,e,o) in enumerate(q[1:])]; ww=w*((.72,.95,1.05,1.05,1.)[j] if big else (.80,.95,.95)[j-5]); h.lock(pts,ww,ww*.42,n=16,peak=.45,start=.24,tip=0.,pw=1.55,kids=kids,sway=sway,shade=.45)
def babyhair(h,line,n=9,a=52,ln=.020,rng=3.): # tiny hairs along the forehead
    for i in range(n): az=-a+2*a*(i+.5)/n+h.rnd(rng); e=line(az); sg=1 if az>0 else -1; h.lock([S(az,e+1,.002),S(az+sg*4,e-1,.009),S(az+sg*9,e-5-2*abs(h.rnd()),.007)],.0030,.0014,n=5,peak=.3,start=.6,tip=0,pw=1.3,kids=0,sway=.6)
CUTS={}
def cutstyle(f): CUTS[f.__name__]=f; return f
def bun(h,c,r,up,n=8,ball=True,turnsz=.80,w=.0155,loose=0,flat=.86): # a bun: thick strands wound around a soft ball, ends tucked in or sticking out
    c=A3(*c); up=A3(*up); up/=np.linalg.norm(up); a=np.cross(up,[0,0,1.] if abs(up[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(up,a); q=lambda an,rr,y:c+(a*np.cos(an)+b*np.sin(an))*rr*r+up*y*r*flat
    if ball: h.ball(c,(r*.86,r*.80,r*.86),sw=2.)
    for i in range(n):
        t=i/n*2*np.pi+h.rnd(.12); k=turnsz; pts=[q(t,.66,-.86),q(t+.45*k,.96,-.44),q(t+1.05*k,1.06,.04),q(t+1.70*k,.90,.52),q(t+2.35*k,.52,.86),q(t+2.9*k,.18,.96)]; h.lock(pts,w*(1+.14*h.rnd()),w*.62,n=9,peak=.45,start=.50,tip=.35,pw=2.,out=lambda P,t:P-c,shade=.30,sway=0,kids=1,vr=(.45,.95))
    for i in range(loose): t=h.r.uniform(0,6.28); d=(a*np.cos(t)+b*np.sin(t)); o=c+d*r*.88+up*r*.30; h.lock([o,o+d*r*.30+up*r*.30,o+d*r*.68+up*r*(.34+.2*h.rnd())],.0068,.0036,n=6,peak=.3,start=.5,tip=0.,pw=1.4,out=lambda P,t:P-c,sway=0,kids=0,vr=(.7,1.))
def specs2(h,shape,a,b,r,**k): specs(h,a,b,r,**k)
def clip_(h,az,el,ln=.030,ang=0.,off=.0315,r=.0034,part=8): # a small metal hair clip
    p=S(az,el,off); n=nrm(p[None])[0]; t=np.cross(n,[0,1.,0]); t/=np.linalg.norm(t); u=np.cross(t,n); d=t*np.cos(np.radians(ang))+u*np.sin(np.radians(ang)); h.tube([p-d*ln/2-n*.004,p-d*ln*.25,p+d*ln*.25,p+d*ln/2-n*.004],r,n=4,m=6,part=part,flat=.55,out=lambda q:nrm(q))
def band2(h,el,w,off,part=8,n=44,arc=180): # a band whose distance from the head changes on its way round
    if arc>=180: P=[S(a,el(abs(a if a<=180 else a-360)),off(a if a<=180 else a-360)) for a in np.arange(n)/n*360]; h.tube(P,w,close=True,m=8,part=part,flat=.26,out=lambda q:nrm(q))
    else: P=[S(a,el(a),off(a)) for a in np.linspace(-arc,arc,n)]; h.tube(P,w,n=n*2,m=8,part=part,flat=.42,out=lambda q:nrm(q))
def plait(h,path,n=15,r=.0085,vr=(.05,.45),taper=.8): # a thin braid lying on the hair
    Q=spline(path,n+1); T=np.gradient(Q,axis=0); l=np.linalg.norm(T,axis=1); T/=l[:,None]
    for i in range(n):
        s=1 if i%2 else -1; o=nrm(Q[i:i+1])[0]; t=T[i]; up=np.cross(o,t); up/=np.linalg.norm(up); f=r*(1-(1-taper)*i/n)*min(1.,.45+.55*i/(n*.35)); L_=l[i]; h.lock([Q[i]-t*L_*.5+up*s*f*1.05,Q[i]+t*L_*.25+up*s*f*.95+o*f*.62,Q[i]+t*L_*1.05-up*s*f*.10+o*f*.72,Q[i]+t*L_*1.75-up*s*f*.90+o*f*.12],f*.86,f*.74,n=6,peak=.45,start=.5,tip=.30,pw=2.,out=o,shade=.28,sway=0,kids=0,st=.95,vr=(vr[0]+(vr[1]-vr[0])*i/n,vr[0]+(vr[1]-vr[0])*(i+1)/n))
def ribbon(h,p,l=1.,part=8,sp=.020): # a thin ribbon with two loose ends
    for s in (-1,1): h.lock([p,p+A3(s*sp*.6,.004,-.010)*l,p+A3(s*sp*1.35,-.030,-.018)*l,p+A3(s*sp*1.7,-.075,-.012)*l],.0062*l,.0020,n=6,peak=.7,start=.5,tip=.75,part=part,shade=.2,st=0,out=[0,.2,-1])
    for s in (-1,1): h.lock([p,p+A3(s*.018,.012,-.006)*l,p+A3(s*.036,.008,-.008)*l,p+A3(s*.022,-.004,-.004)*l,p],.0060*l,.0026,n=8,peak=.5,start=.5,tip=.5,pw=2,part=part,shade=.2,st=0,out=[0,.2,-1])
def himelock(h,sd,y=1.497,w=.0125,x=.103,z=.050,sway=1.,n=5): # the straight, cheek-length side hair of a hime cut: level ends, a few strands
    for i in range(n):
        t=i/(n-1); zz=z+.010-.050*t; yy=y+.003*h.rnd(); h.lock([S(sd*(42+16*t),62-4*t,.008),S(sd*(60+18*t),24-6*t,.0235),(sd*(x+.010+.003*t),1.580,zz-.002),(sd*(x+.007+.003*t),1.540,zz+.002),(sd*(x+.001+.004*t),yy,zz+.004)],w*(1+.10*h.rnd()),w*.46,n=12,peak=.55,start=.45,tip=.52,pw=4.,sway=sway,kids=1)
def temple(h,sd,y=1.47,w=.0105,x=.101,z=.058,curl=.012,sway=1.15,kids=1): h.lock([S(sd*50,34,.010),S(sd*66,8,.016),(sd*(x+.004),1.556,z-.004),(sd*x,1.516,z+.006),(sd*(x-.002+curl),y,z+.010)],w,w*.45,n=12,peak=.40,start=.45,tip=0.,pw=1.35,sway=sway,kids=kids)
def loosebraid(h,path,ids,n=9,r=.021,front=False,r1=.62,part=7,**k): return braid(h,path,ids,n,r,front,part,r1,**k)
def long3(h,back,left,right,y=1.30): # three little chains carry long loose hair: the back and one side each
    b=chain(h,[28,29,30],[(0,1.555,-.118),(0,1.475,-.130),(0,1.395,-.136),(0,y,-.138)],lim=.30,kk=1.6); l=chain(h,[32,33],[(.112,1.555,-.040),(.112,1.465,-.052),(.106,y+.02,-.060)],lim=.32,kk=1.6); r=chain(h,[34,35],[(-.112,1.555,-.040),(-.112,1.465,-.052),(-.106,y+.02,-.060)],lim=.32,kk=1.6)
    for S_,c in ((back,b),(left,l),(right,r)):
        if S_: put_(h,S_,kids=kd,sway=0,ch=c)
def split3(S,x=.066): # which chain a strand hangs on
    B,L_1,R_1=[],[],[]
    for s in S: q=s['P'][11]; (L_1 if q[0]>x else R_1 if q[0]<-x else B).append(s)
    return B,L_1,R_1
@cutstyle
def ace(): # high ponytail, tousled fringe, thin red ribbon
    h=Hair(1); h.cap(under(LINE_UP),.005); base=S(180,50,.012); pull(h,base,LINE_UP,24,arc=.0140); put_(h,lib('femF'),kids=1); put_(h,cut(lib('femS'),y=1.480,rag=.018),kids=kd)
    p=[base,base+[0,.022,-.024],base+[0,.020,-.058],base+[0,-.018,-.090],base+[0,-.100,-.108],base+[0,-.195,-.110],base+[0,-.290,-.118]]; pony(h,base,p,[28,29,30,31],w=.0275,r=.029,n=10,curl=.020,wavy=.006); wrap(h,base+[0,.007,-.006],[0,.7,-.7]); ribbon(h,base+A3(0,.010,-.016),1.05); return h
@cutstyle
def setter(): # asymmetrical bob, two small gold clips
    h=Hair(2); h.cap(under(LINE_DOWN),.004); put_(h,lib('shibuB'),kids=kd); put_(h,lib('shibuF'),kids=1); put_(h,lib('shibuS'),kids=kd); put_(h,lib('shibuU'),kids=0); clip_(h,52,34,.034,18); clip_(h,54,25,.034,18); return h
@cutstyle
def quick(): # fluffy short bob with a tuft that will not lie down
    h=Hair(3); h.cap(under(LINE_DOWN),.004); put_(h,cut(lib('vitaB'),y=1.505,rag=.012),kids=1); put_(h,lib('vitaT'),kids=1); put_(h,lib('vitaF'),kids=1); put_(h,lib('maleA'),kids=0,sway=1.6); return h
@cutstyle
def lefty(): # curtain bangs and a loose braid over one shoulder
    h=Hair(4); h.cap(LINE_SOFT,.004); g=A3(-.074,1.512,-.074); parted(h,0,7,.0210,(.020,.016),ends=lambda sd,t:[S(180-sd*(52-18*t),-34,.018),g+A3(sd*.008,.006,.004)],tip=.35,pw=2.2,sway=.15,vr=(0.,.5),e0=36)
    for i in range(9): az=112+(248-112)*(i+.5)/9; h.lock([S(az*.3+126,86,.006),S(az,56,.016),S(az,18,.019),S(180+(az-180)*.80,-26,.018),g+A3(.010*np.cos(i),.006,.004)],.0245,.0075,n=12,peak=.42,start=.40,tip=.35,pw=2.2,sway=.12,vr=(0.,.5),kids=1)
    bangs8(h,0,.0185); temple(h,1,1.462,.0090); temple(h,-1,1.480,.0080)
    p=[g,(-.104,1.468,-.034),(-.116,1.420,.024),(-.112,1.356,.076),(-.106,1.268,.114),(-.103,1.175,.122),(-.102,1.105,.117)]; W,e,t=loosebraid(h,p,[28,29,30,31],9,.0250,front=True,r1=.66); tie(h,e+t*.002,t,.0100,8,.0042,W); return h
@cutstyle
def elegant(): # sleek low ponytail, long curtain bangs
    h=Hair(5); h.cap(LINE_SOFT,.004); g=S(180,-36,.010); pt=9; parted(h,pt,8,.0225,(.016,.012),ends=lambda sd,t:[S(sd*(142+14*t),-34,.016),g+A3(sd*.012,.004,.004)],tip=.35,pw=2.3,sway=.1,vr=(0.,.42),e0=38)
    for i in range(9): az=112+(248-112)*i/8; h.lock([S(az*.4+108,86,.006),S(az,48,.013),S(az,8,.015),g],.0265,.0080,n=10,peak=.42,start=.42,tip=.40,pw=2.3,sway=.08,vr=(0.,.42),kids=1)
    for q,w in ((((46,-.001),(5,45,.017),(-3,30,.026),(-12,12,.026),(-21,-5,.020),(-28,-18,.014)),.0160),(((53,-.001),(1,50,.019),(-13,34,.029),(-27,13,.029),(-39,-8,.022),(-48,-25,.016)),.0190),(((62,-.001),(-5,57,.018),(-26,39,.028),(-45,13,.028),(-58,-12,.021),(-68,-36,.018)),.0200),(((47,-.001),(12,45,.016),(18,30,.024),(26,12,.024),(34,-6,.018),(41,-20,.014)),.0160),(((55,-.001),(18,51,.018),(32,34,.027),(46,11,.026),(57,-12,.020),(65,-34,.017)),.0190)): h.lock([S(pt,*q[0])]+[S(*a) for a in q[1:]],w,w*.42,n=16,peak=.45,start=.24,tip=0.,pw=1.55,kids=1,sway=1.,shade=.45)
    for sd,y in ((1,1.440),(-1,1.425)): h.lock([S(sd*54,30,.010),S(sd*68,4,.018),(sd*.107,1.552,.050),(sd*.102,1.500,.058),(sd*.101,y,.066)],.0135,.0060,n=14,peak=.42,start=.42,tip=0.,pw=1.5,sway=1.1,kids=2)
    p=[g,g+[0,-.010,-.022],g+[0,-.062,-.040],g+[0,-.160,-.046],g+[0,-.270,-.042],g+[0,-.370,-.046]]; pony(h,g,p,[28,29,30,31],w=.0265,r=.017,n=7,tips=.8); wrap(h,g+[0,-.008,-.012],[0,-.6,-1],.0160,7,.0072); return h
@cutstyle
def tower(): # short, tousled, boyish
    h=Hair(6); h.cap(under(LINE_DOWN),.004); put_(h,lib('maleB'),kids=0); put_(h,lib('maleT'),kids=1); put_(h,lib('maleF'),kids=1); return h
@cutstyle
def libero(): # messy bun, airy fringe, wide headband
    h=Hair(7); h.cap(under(LINE_UP),.005); base=S(180,66,.012); pull(h,base,LINE_UP,24,arc=.0150); c=base+A3(0,.034,-.014); bun(h,c,.046,(0,.95,-.3),9,loose=7); tie(h,base+[0,.004,-.003],[0,1,-.35],.024,7,.006)
    put_(h,thin(lib('vicF'),.62),kids=1); put_(h,flick(cut(lib('femS'),y=1.500,rag=.014),.5),kids=0); band2(h,L((0,45),(40,36),(75,13),(100,-1),(140,-18),(180,-24)),.0150,L((0,.0300),(45,.0280),(80,.0215),(110,.0195),(180,.0195))); return h
@cutstyle
def goggle(): # low bun, straight fringe, sports glasses
    h=Hair(8); h.cap(under(LINE_DOWN),.004); g=S(180,-30,.012)
    for i in range(19): az=46+(314-46)*(i+.5)/19; h.lock([S(az*.4+108,84,.006),S(az,54,.016),S(az,16,.020),S(180+(az-180)*.72,-22,.018),g+A3(.012*np.sin(np.radians(az)),.006,.006)],.0245,.0075,n=12,peak=.42,start=.42,tip=.38,pw=2.3,sway=.15,vr=(0.,.5),kids=1)
    bun(h,g+A3(0,-.004,-.022),.036,(0,.15,-1),8,loose=4,w=.0125); put_(h,lib('vicF'),kids=1); put_(h,cut(lib('vicS'),y=1.486,rag=.008),kids=1); specs(h,.0360,.0250,.0021,True,False); return h
@cutstyle
def cannon(): # two braids that start at the forehead and run tight along the head
    h=Hair(9); h.cap(LINE_LOW,.0060); LL=LINE_LOW
    for sd in (1,-1):
        R0=[S(sd*17,33,.004),S(sd*18,48,.0095),S(sd*24,64,.0115),S(sd*52,76,.0115),S(sd*108,62,.0115),S(sd*132,34,.0115),S(sd*140,4,.0110),S(sd*142,-20,.0105),(sd*.080,1.530,-.072)]; Q=spline(R0,27)
        for i in range(25): # the plait itself
            s_=1 if i%2 else -1; o=nrm(Q[i:i+1])[0]; t=Q[i+1]-Q[i]; l=np.linalg.norm(t); t=t/l; up=np.cross(o,t); f=.0078+.0030*min(1,i/9); h.lock([Q[i]-t*l*.55+up*s_*f*1.10,Q[i]+t*l*.35+up*s_*f*.92+o*f*.52,Q[i]+t*l*1.25-up*s_*f*.12+o*f*.60,Q[i]+t*l*1.95-up*s_*f*.86],f*.86,f*.62,n=7,peak=.45,start=.5,tip=.30,pw=2.,out=o,shade=.26,sway=0,kids=0,vr=(.05+.35*i/25,.09+.35*i/25))
        def hit(az,e): # hair runs from the hairline to the nearest part of the plait, slanting back
            p0=S(az,e,.0028); d=np.linalg.norm(Q-p0,axis=1); j=min(len(Q)-2,int(d.argmin())+2); return p0,Q[j]
        for az in list(np.linspace(2,16,3))+list(np.linspace(21,70,8))+list(np.linspace(78,150,9)):
            p0,p1=hit(sd*az,LL(az)+1.); a=p0-C; b=p1-C; h.lock([onhead(slerp(a,b,t),.0030+.0060*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)],.0135*(1+.1*h.rnd()),.0040,n=8,peak=.45,start=.22,tip=.45,pw=1.7,shade=.35,sway=0,kids=0,vr=(0.,.35))
        for az in np.linspace(152,176,3): p0,p1=hit(sd*az,LL(az)+1.); a=p0-C; b=p1-C; h.lock([onhead(slerp(a,b,t),.0030+.0060*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)],.0150,.0040,n=8,peak=.45,start=.22,tip=.45,pw=1.7,shade=.35,sway=0,kids=0,vr=(0.,.35))
        for e in (10,34,56,74): p0=S(sd*176,e,.0045); d=np.linalg.norm(Q-p0,axis=1); p1=Q[min(len(Q)-2,int(d.argmin())+2)]; h.lock([onhead(slerp(p0-C,p1-C,t),.0045+.005*np.sin(min(1,t*1.6)*np.pi/2)) for t in np.linspace(0,.96,6)],.0190,.0045,n=8,peak=.45,start=.35,tip=.45,pw=1.7,shade=.35,sway=0,kids=0,vr=(0.,.35))
        p=[(sd*.080,1.530,-.072),(sd*.108,1.490,-.026),(sd*.119,1.436,.028),(sd*.113,1.362,.082),(sd*.106,1.268,.120),(sd*.103,1.185,.124)]; W,e,t=loosebraid(h,p,[28,29,30,31] if sd>0 else [32,33,34,35],8,.0190,front=True,r1=.70); tie(h,e+t*.002,t,.0088,8,.0042,W)
        h.lock([S(sd*50,14,.004),S(sd*60,2,.016),S(sd*66,-14,.018),S(sd*68,-32,.017)],.0050,.0024,n=10,peak=.35,start=.5,tip=0,pw=1.3,sway=1.1,kids=1); h.lock([S(sd*30,27,.003),S(sd*35,18,.013),S(sd*42,6,.014)],.0036,.0018,n=8,peak=.35,start=.5,tip=0,pw=1.3,sway=1.1,kids=0)
    nape(h); return h
@cutstyle
def wall(): # two-block cut, one amber strand across
    h=Hair(10); h.cap(under(LINE_DOWN),.004); put_(h,lib('fumiU'),kids=0); put_(h,lib('fumiT'),kids=1); F_=lib('fumiF'); put_(h,[x for i,x in enumerate(F_) if i not in (16,)],kids=1); put_(h,[F_[16]],kids=1,dye=1); return h
@cutstyle
def halfup(): # long and straight, two thin braids meet under a ribbon
    h=Hair(17); h.cap(under(LINE_DOWN),.004); B,L1,R1=split3(cut(lib('shinoB'),y=1.300,rag=.018)); long3(h,B,L1,R1,1.300); put_(h,lib('shinoF'),kids=1); put_(h,cut(lib('shinoS'),y=1.440,rag=.012),kids=1); g=S(180,22,.034)
    for sd in (1,-1): plait(h,[S(sd*46,42,.0115),S(sd*64,33,.0165),S(sd*90,26,.0215),S(sd*118,22,.0260),S(sd*150,21,.0315),g+A3(sd*.003,0,.002)],16,.0084)
    p=[g,g+[0,-.010,-.016],g+[0,-.055,-.026],g+[0,-.115,-.026],g+[0,-.170,-.022]]; pony(h,g,p,[31],w=.0120,r=.008,n=4); ribbon(h,g+A3(0,.002,-.010),1.25); return h
@cutstyle
def wave(): # wavy ponytail, curtain bangs with a curl
    h=Hair(12); h.cap(LINE_SOFTUP,.005); base=S(180,34,.012); pull(h,base,LINE_SOFTUP,24,arc=.0165); bangs8(h,4,.0185,L=3,out=1.6,air=3)
    for sd in (1,-1): h.lock([S(sd*46,30,.010),S(sd*64,8,.022),(sd*.112,1.562,.044),(sd*.100,1.524,.056),(sd*.112,1.484,.056),(sd*.101,1.450,.064)],.0110,.0050,n=14,peak=.40,start=.45,tip=0.,pw=1.4,sway=1.1,kids=1)
    p=[base,base+[0,.014,-.028],base+[0,-.002,-.066],base+[0,-.060,-.092],base+[0,-.150,-.096],base+[0,-.245,-.084]]; pony(h,base,p,[28,29,30,31],w=.0260,r=.030,n=10,wavy=.020,curl=.024); wrap(h,base+[0,.005,-.010],[0,.5,-.9],.0165,8,.0070); return h
@cutstyle
def giant(): # wavy lob, side parting
    h=Hair(13); h.cap(under(LINE_DOWN),.004); X=wavy_(vol(cut(lib('shinoB'),y=1.415,rag=.016),.006),.010,1.7); put_(h,X,kids=1,sway=.8); put_(h,wavy_(cut(mirror_(lib('shinoS')),y=1.435,rag=.012),.008,1.6),kids=1); put_(h,mirror_(lib('shinoF',skip=(0,1))),kids=1); return h
@cutstyle
def shortpony(): # short ponytail, tousled fringe
    h=Hair(18); h.cap(under(LINE_UP),.005); base=S(180,30,.012); pull(h,base,LINE_UP,22,arc=.0140); put_(h,lib('maleF',only=(0,3,5,11,12,13,14,15,16,17,19,20,21,22)),kids=1)
    for sd in (1,-1): temple(h,sd,1.482,.0095)
    p=[base,base+[0,.012,-.028],base+[0,-.010,-.060],base+[0,-.060,-.080],base+[0,-.120,-.084]]; pony(h,base,p,[28,29,30],w=.0225,r=.022,n=9,curl=.034,tips=1.6); tie(h,base+[0,.004,-.010],[0,.4,-1],.0150,8,.0060); return h
@cutstyle
def shadow(): # hime cut with a long low ponytail
    h=Hair(15); h.cap(under(LINE_DOWN),.004); g=S(180,-34,.010)
    for i in range(17): az=62+(298-62)*(i+.5)/17; h.lock([S(az*.4+108,84,.006),S(az,54,.015),S(az,14,.019),S(180+(az-180)*.66,-24,.017),g+A3(.010*np.sin(np.radians(az)),.004,.004)],.0250,.0075,n=12,peak=.42,start=.42,tip=.40,pw=2.3,sway=.1,vr=(0.,.42),kids=1)
    put_(h,lib('vicF'),kids=1); himelock(h,1); himelock(h,-1)
    p=[g,g+[0,-.010,-.022],g+[0,-.064,-.040],g+[0,-.170,-.046],g+[0,-.295,-.042],g+[0,-.410,-.046]]; pony(h,g,p,[28,29,30,31],w=.0255,r=.016,n=7,tips=.5); tie(h,g+[0,-.008,-.012],[0,-.6,-1],.0165,8,.0070); return h
@cutstyle
def longwave(): # long loose waves from a side parting
    h=Hair(19); h.cap(LINE_SOFT,.004); B,L1,R1=split3(wavy_(vol(thin(cut(lib('shinoB'),y=1.290,rag=.02),1.12),.004),.013,1.7)); long3(h,B,L1,R1,1.290); sweep_(h,-20,.0200,-1,L=3)
    parted(h,-20,8,.0215,(.020,.018),ends=lambda sd,t:[A3(sd*(.116+.006*t),1.548,.034-.050*t),A3(sd*(.106+.006*t),1.505,.046-.056*t)],sway=.8,kids=1,low=-14,e0=40)
    for sd in (1,-1):
        for k,(z,y,w) in enumerate(((.050,1.418,.0200),(.026,1.400,.0215),(.004,1.390,.0200))): h.lock([S(sd*(50+14*k),44,.012),S(sd*(64+14*k),12,.024),(sd*(.118+.002*k),1.562,z-.006),(sd*(.104+.004*k),1.520,z+.006),(sd*(.120+.002*k),1.474,z+.002),(sd*(.106+.004*k),y+.020,z+.012),(sd*(.112+.004*k),y-.014,z+.012)],w,w*.42,n=16,peak=.50,start=.40,tip=0.,pw=1.6,sway=.9,kids=1)
    return h
@cutstyle
def spark(): # wolf cut: choppy crown, long flicked ends at the neck, dark roots
    h=Hair(14); h.cap(under(LINE_DOWN),.004); put_(h,flick(thin(longer(lib('maleB'),1.30),1.12),.55,.55,.02),kids=1,sway=1.1); put_(h,flick(vol(lib('maleT'),.004),.20,.5,.05),kids=1); put_(h,mirror_(lib('maleF')),kids=1); 
    for sd in (1,-1): temple(h,sd,1.470,.0110,curl=.018)
    return h
@cutstyle
def violet(): # sword-straight high ponytail, blunt fringe, cheek-length side locks
    h=Hair(11); h.cap(under(LINE_UP),.005); base=S(180,56,.012); pull(h,base,LINE_UP,24,arc=.0115); put_(h,lib('vicF'),kids=1)
    for sd in (1,-1): himelock(h,sd,1.474,.0115,n=4)
    p=[base,base+[0,.024,-.022],base+[0,.024,-.054],base+[0,-.012,-.088],base+[0,-.100,-.106],base+[0,-.220,-.106],base+[0,-.350,-.098],base+[0,-.465,-.096]]; pony(h,base,p,[28,29,30,31],w=.0270,r=.030,n=10,tips=.35); tie(h,base+[0,.010,-.007],[0,.85,-.55],.0170,8,.0090); return h
@cutstyle
def twin(): # twin tails
    h=Hair(20); h.cap(under(LINE_UP),.005); put_(h,lib('femR')+lib('femL'),kids=1,sway=0,vr=(0.,.42)); 
    for k,(n,ids) in enumerate((('femTL',[28,29,30,31]),('femTR',[32,33,34,35]))):
        S_=lib(n); c=np.mean([s['P'] for s in S_],0); ch=chain(h,ids,[c[0],c[4],c[8],c[12],c[16]]); put_(h,S_,kids=1,sway=0,ch=ch,vr=(.30,1.)); d=c[2]-c[0]; tie(h,c[0]+d*.10,d,.0150,8,.0070)
    put_(h,lib('femF'),kids=1); put_(h,cut(lib('femS'),y=1.468,rag=.014),kids=kd); nape(h); return h
@cutstyle
def crop(): # swept to one side, shaved and dyed underneath
    h=Hair(21); h.cap(under(LINE_DOWN),.004); put_(h,mirror_(lib('fumiU')),kids=0,dye=1); put_(h,mirror_(lib('fumiT')),kids=1); put_(h,mirror_(lib('maleF')),kids=1); return h
@cutstyle
def odango(): # two round buns and an airy fringe
    h=Hair(22); h.cap(under(LINE_UP),.0095)
    for s in (1,-1):
        b=S(s*122,44,.012); n=nrm(b[None])[0]; dst=b-C
        for i in range(12): az=s*(3+177*(i+.5)/12); a=dirv(az,LINE_UP(az)+1.0); h.lock([onhead(slerp(a,dst,t),.0032+.0100*np.sin(min(1,t*1.5)*np.pi/2)) for t in np.linspace(0,.985,7)],.0235*(1+.1*h.rnd()),.0052,n=8,peak=.45,start=.80,tip=.42,pw=1.6,shade=.30,kids=0,sway=0,vr=(0.,.42))
        c=b+n*.026; bun(h,c,.037,n,8,loose=0,w=.0135); tie(h,b+n*.004,n,.0205,8,.0055)
    put_(h,lib('vitaF'),kids=1); put_(h,flick(cut(lib('femS'),y=1.492,rag=.012),.6),kids=0); nape(h); return h
@cutstyle
def inkbob(): # sharp bob, longer towards the face, bright underneath
    h=Hair(23); h.cap(under(LINE_DOWN),.004); put_(h,mirror_(lib('shibuB')),kids=kd); put_(h,mirror_(lib('shinoF')),kids=1); S_=mirror_(lib('shibuS')); put_(h,S_[:-3],kids=1); put_(h,S_[-3:],kids=1,dye=1); return h
@cutstyle
def queen(): # flowing high ponytail in big curls, golden cuff, a fringe like blades
    h=Hair(16); h.cap(under(LINE_UP),.005); base=S(180,60,.012); pull(h,base,LINE_UP,26,arc=.0150); put_(h,mirror_(lib('fumiF',skip=(7,8,9,10,11,12,13))),kids=1)
    for sd in (1,-1): h.lock([S(sd*44,40,.012),S(sd*63,12,.024),(sd*.114,1.560,.046),(sd*.101,1.515,.060),(sd*.113,1.462,.060),(sd*.101,1.415,.068)],.0135,.0058,n=15,peak=.42,start=.45,tip=0.,pw=1.4,sway=1.05,kids=2)
    d=A3(0,.92,-.40); d/=np.linalg.norm(d); h.tube([base-d*.004,base+d*.014,base+d*.030,base+d*.042],.0205,n=3,m=14,part=8,out=[0,.4,1.],taper=lambda x:1.10-.20*x)
    b2=base+d*.036; p=[b2,b2+[0,.018,-.026],b2+[0,.008,-.066],b2+[0,-.044,-.100],b2+[0,-.145,-.116],b2+[0,-.270,-.112],b2+[0,-.400,-.104],b2+[0,-.515,-.110]]; pony(h,b2,p,[28,29,30,31],w=.0290,r=.042,n=12,wavy=.022,curl=.030,sp=1.2); return h
@cutstyle
def cloud(): # long pale waves, soft fringe
    h=Hair(24); h.cap(under(LINE_DOWN),.004); B,L1,R1=split3(wavy_(vol(cut(lib('shinoB')+lib('vicB'),y=1.310,rag=.02),.008),.013,1.7)); long3(h,B,L1,R1,1.310); put_(h,vol(lib('vitaF'),.003),kids=1); put_(h,wavy_(cut(lib('shinoS'),y=1.440,rag=.012),.008,1.6),kids=1); return h
@cutstyle
def neat(): # long and level, curtain bangs, thin glasses
    h=Hair(27); h.cap(LINE_SOFT,.004); B,L1,R1=split3(cut(lib('shinoB'),y=1.330,rag=.004,pt=.12)); long3(h,B,L1,R1,1.330); bangs8(h,-5,.0185,air=3)
    parted(h,-5,7,.0225,(.019,.016),ends=lambda sd,t:[A3(sd*(.112+.004*t),1.540,.030-.050*t),A3(sd*(.108+.006*t),1.490,.032-.056*t),A3(sd*(.103+.008*t),1.438,.036-.062*t)],sway=.7,kids=1,low=-14,tip=.10,pw=2.6,e0=36)
    specs(h,.0350,.0245,.0017); return h
@cutstyle
def samurai(): # warrior's ponytail, long strands left free
    h=Hair(25); h.cap(LINE_SOFTUP,.005); base=S(180,58,.012); pull(h,base,LINE_SOFTUP,26,arc=.0140)
    for sd in (1,-1):
        for q,w in ((((2,48,.007),(6,46,.020),(12,32,.026),(19,14,.025),(25,-3,.018),(29,-14,.013)),.0115),(((3,54,.007),(11,50,.022),(22,34,.028),(33,12,.027),(43,-10,.019),(49,-27,.015)),.0150),(((4,60,.007),(17,54,.022),(34,34,.028),(49,8,.026),(60,-18,.019),(67,-40,.016)),.0155)): h.lock([S(sd*a,e,o) for a,e,o in q],w,w*.44,n=14,peak=.45,start=.45,tip=0.,pw=1.5,sway=1.,kids=1)
        h.lock([S(sd*42,30,.008),S(sd*62,8,.018),(sd*.106,1.552,.058),(sd*.099,1.480,.066),(sd*.101,1.405,.070)],.0120,.0050,n=14,peak=.42,start=.45,tip=0.,pw=1.5,sway=1.05,kids=2)
    for q,w in ((((2,50,.007),(-1,47,.022),(-5,28,.029),(-6,8,.023),(-2,-8,.015),(3,-18,.013)),.0100),(((-1,50,.007),(5,46,.020),(7,30,.025),(4,16,.020),(0,6,.014)),.0060)): h.lock([S(*a) for a in q],w,w*.46,n=12,peak=.4,start=.45,tip=0.,pw=1.4,sway=1.1,kids=1)
    d=A3(0,.95,-.32); h.tube([base-d*.002,base+d*.014,base+d*.026],.0160,n=2,m=12,part=8,out=[0,.4,1.]); b2=base+d*.022; p=[b2,b2+[0,.020,-.020],b2+[0,.018,-.056],b2+[0,-.022,-.092],b2+[0,-.100,-.110],b2+[0,-.200,-.110],b2+[0,-.295,-.112]]; pony(h,b2,p,[28,29,30,31],w=.0250,r=.032,n=10,curl=.026,tips=1.5,wavy=.004); return h
@cutstyle
def slick(): # short, side-parted, a long strand curving over the brow
    h=Hair(26); h.cap(LINE_SOFT,.004); put_(h,lib('fumiU'),kids=0); put_(h,lib('fumiT'),kids=1); pt=18; parted(h,pt,7,.0200,(.020,.014),sway=.7,kids=1,e0=40)
    for q,w in ((((44,-.001),(13,43,.022),(2,32,.034),(-9,16,.034),(-18,0,.026),(-21,-12,.018),(-16,-20,.014)),.0165),(((50,-.001),(8,49,.024),(-8,36,.037),(-24,16,.037),(-37,-3,.028),(-45,-18,.019),(-44,-28,.016)),.0200),(((57,-.001),(2,55,.025),(-20,40,.037),(-41,17,.036),(-56,-6,.027),(-66,-24,.019)),.0210),(((65,-.001),(-6,61,.023),(-35,44,.033),(-59,18,.031),(-74,-6,.024),(-84,-22,.018)),.0205),(((46,-.001),(25,44,.020),(33,31,.028),(41,14,.027),(48,-3,.021),(53,-16,.016)),.0165),(((53,-.001),(31,49,.022),(45,34,.030),(57,13,.028),(67,-7,.021),(74,-22,.017)),.0190),(((62,-.001),(38,55,.020),(58,38,.027),(73,14,.025),(83,-6,.019),(91,-18,.016)),.0190)): h.lock([S(pt,*q[0])]+[S(*a) for a in q[1:]],w,w*.46,n=16,peak=.46,start=.24,tip=0.,pw=1.55,sway=1.,kids=1)
    return h
@cutstyle
def tuck(): # soft bob with a hairband
    h=Hair(28); h.cap(under(LINE_DOWN),.004); put_(h,cut(lib('vitaB'),y=1.488,rag=.006),kids=1); put_(h,lib('shibuF'),kids=1); put_(h,cut(lib('vicS'),y=1.484,rag=.008),kids=1); band2(h,L((0,64),(40,58),(70,38),(84,20),(94,6)),.0085,L((0,.0215),(40,.0235),(66,.0255),(84,.0150),(94,.0020)),arc=94); return h
@cutstyle
def ref(): # tidy short men's cut
    h=Hair(29); h.cap(under(LINE_DOWN),.004); put_(h,cut(lib('fumiU'),to=.8),kids=0); put_(h,vol(lib('fumiT'),-.005),kids=0,sway=.4)
    for a0,a1,e1 in ((26,-58,12),(24,-42,20),(22,-26,25),(20,-10,27),(24,6,28),(28,22,26),(32,38,20),(36,54,8)): h.lock([S(a0,66,.008),S(a0*.6+a1*.4,54,.028),S(a1,e1+12,.026),S(a1,e1,.011)],.0190,.0085,n=8,peak=.45,start=.45,pw=1.6,tip=0.,sway=.4,kids=1)
    specs(h,.0345,.0225,.0016); return h
@cutstyle
def halfbun(): # soft waves to the shoulders, the top half wound into a small bun
    h=Hair(30); h.cap(LINE_SOFT,.004); X=flick(wavy_(vol(thin(cut(lib('shinoB')+lib('vicB'),y=1.424,rag=.016,pt=.30),1.16),.006),.017,1.9,st=.18),.34,.60); put_(h,X,kids=1,sway=.8); b=S(180,62,.030); n=nrm(b[None])[0]; dst=b-C
    for i in range(15): # the upper layer runs back into the bun, over the hair that hangs down
        az=34+(326-34)*(i+.5)/15; f=abs((az if az<180 else 360-az)); e0=30 if f<70 else 22 if f<110 else 16; a=dirv(az,e0+1.5*h.rnd()); h.lock([onhead(slerp(a,dst,t),.0150+.0150*np.sin(min(1,t*1.5)*np.pi/2)) for t in np.linspace(0,.985,7)],.0245*(1+.1*h.rnd()),.0060,n=9,peak=.42,start=.30,tip=.42,pw=1.7,shade=.32,kids=0,sway=0,vr=(0.,.42))
    c=b+n*.022; bun(h,c,.036,(0,.92,-.40),8,loose=4,w=.0132); tie(h,b+n*.002,n,.0190,8,.0058)
    bangs8(h,8,.0180,L=2,out=1.3,air=3)
    for sd,y in ((1,1.458),(-1,1.446)): h.lock([S(sd*48,28,.012),S(sd*64,6,.022),(sd*.116,1.560,.044),(sd*.100,1.522,.056),(sd*.118,1.488,.054),(sd*.102,y,.066)],.0150,.0066,n=14,peak=.40,start=.45,tip=0.,pw=1.4,sway=1.1,kids=1)
    return h
@cutstyle
def braidtail(): # high ponytail plaited all the way down, open forehead, two long strands at the temples
    h=Hair(31); h.cap(LINE_SOFTUP,.005); base=S(180,57,.012); pull(h,base,LINE_SOFTUP,26,arc=.0130); d=A3(0,.90,-.44); d/=np.linalg.norm(d); h.tube([base-d*.004,base+d*.010,base+d*.024],.0185,n=3,m=14,part=8,out=[0,.4,1.])
    b2=base+d*.022; p=[b2,b2+[0,.016,-.026],b2+[0,.002,-.062],b2+[0,-.058,-.090],b2+[0,-.150,-.098],b2+[0,-.250,-.094],b2+[0,-.345,-.098]]; W,e,t=loosebraid(h,p,[28,29,30,31],11,.0290,r1=.52); tie(h,e+t*.002,t,.0112,8,.0050,W)
    for sd,q,w in ((1,((46,-.001),(5,45,.019),(14,34,.030),(23,17,.031),(31,0,.025),(37,-14,.018),(40,-24,.014)),.0165),(1,((53,-.001),(11,51,.020),(27,38,.031),(42,17,.031),(54,-5,.024),(61,-24,.018),(65,-38,.016)),.0175),(-1,((46,-.001),(-12,44,.018),(-24,31,.028),(-36,12,.028),(-46,-6,.022),(-53,-20,.017)),.0155),(-1,((54,-.001),(-18,51,.019),(-42,37,.029),(-60,14,.028),(-71,-8,.022),(-78,-26,.017)),.0160)): h.lock([S(-4,*q[0])]+[S(*a) for a in q[1:]],w,w*.44,n=16,peak=.45,start=.24,tip=0.,pw=1.5,kids=1,sway=1.,shade=.45)
    for sd,y in ((1,1.432),(-1,1.446)): h.lock([S(sd*52,30,.010),S(sd*66,6,.018),(sd*.107,1.552,.052),(sd*.101,1.496,.060),(sd*.102,y,.068)],.0125,.0056,n=14,peak=.42,start=.42,tip=0.,pw=1.5,sway=1.1,kids=2)
    nape(h); return h
@cutstyle
def sidetail(): # everything swept into one bouncy tail at the side, held by two candy balls
    h=Hair(32); h.cap(under(LINE_UP),.005); base=S(-110,43,.012); n=nrm(base[None])[0]; pull(h,base,LINE_UP,26,arc=.0150); put_(h,mirror_(lib('vitaF')),kids=1); put_(h,flick(cut(lib('femS'),y=1.486,rag=.014),.5),kids=1)
    p=[base,base+n*.024+A3(0,.014,0),base+n*.052+A3(0,.008,-.002),base+n*.076+A3(0,-.030,.000),base+n*.080+A3(.002,-.092,.006),base+n*.078+A3(-.004,-.160,.018),base+n*.090+A3(-.004,-.222,.030)]; ch=pony(h,base,p,[28,29,30,31],w=.0250,r=.029,n=10,wavy=.016,curl=.036,tips=1.2); t=n+A3(0,.45,0); t/=np.linalg.norm(t); tie(h,base+n*.012+A3(0,.004,0),t,.0160,8,.0056)
    for q in (A3(.006,.010,.030),A3(.010,.030,.012)): h.ball(base+n*.018+q,.0165,part=8,nu=14,nv=9)
    nape(h); return h
ORDER=list(ST)+[n for n in CUTS if n not in ST]
if __name__=='__main__':
    ST.update(CUTS); names=[a for a in sys.argv[1:] if a in ST] or list(ST); miss=[n for n in ORDER if n not in CUTS]; print('old cuts left:',miss) if miss else 0
    for n in names: save(ST[n](),n,ORDER)
    if 'shade' in sys.argv or len(names)==len(ORDER): # the shadow on the forehead comes from the hair as the game grows it
        import subprocess,shade as Sh; subprocess.run(['node','/home/claude/volley/tools/v3/grow.mjs','/tmp/grown']+names,check=True)
        for n in names: P=np.fromfile(f'/tmp/grown/{n}.p',np.float32).reshape(-1,3).astype(float); I=np.fromfile(f'/tmp/grown/{n}.i',np.uint32).reshape(-1,3).astype(int); pt=np.fromfile(f'/tmp/grown/{n}.x',np.uint8).reshape(-1,4)[:,0]; Sh.tile(dict(P=P,I=I,part=pt),n)
        Sh.atlas(ORDER)
