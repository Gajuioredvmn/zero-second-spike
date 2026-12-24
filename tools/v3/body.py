# The body: loose jersey and shorts, arms, legs, knee pads, socks, sneakers, all with smooth regular surfaces. One body for everybody, colours come later.
from geo import *
BP=dict(skin=0,jersey=1,shorts=2,pad=3,sock=4,shoe=5,sole=6,hair=7,acc=8,acc2=9,inner=10,collar=11,lace=12)
H=dict(shL=40,shR=41,elL=42,elR=43,hipL=44,hipR=45,knL=46,knR=47,twL=48,twR=49); NB=50
def chain(t,a,h,b,W,k=1.): # a -> half joint -> b
    t=np.clip(t,0,1); W[:,a]+=k*np.clip(1-2*t,0,1); W[:,h]+=k*(1-np.abs(2*t-1)); W[:,b]+=k*np.clip(2*t-1,0,1); return W
# ---- where cloth and trunk belong ----
def trunk(P,cloth=True):
    x,y,z=P.T; ax=np.abs(x); W=np.zeros((len(P),NB)); lv=[(0,None),(1,(1.045,1.155)),(2,(1.16,1.27)),(3,(1.275,1.385))]; s=[np.ones(len(P))]+[smooth(a,b,y) for _,(a,b) in lv[1:]]+[np.zeros(len(P))]
    for i in range(4): W[:,i]=s[i]*(1-s[i+1]) if i<3 else s[3]
    return W
def arms(P,W): # shoulder: from the trunk over a half joint to the arm
    x,y,z=P.T; ax=np.abs(x); t=smooth(.100,.200,ax+.30*np.clip(y-1.39,-.10,.03))*smooth(1.235,1.335,y+.45*np.clip(ax-.165,0,.05)); cl=.55*smooth(.074,.155,ax)*smooth(1.30,1.40,y)*(1-t)
    for s,c,a,h in ((1,B['clavL'],B['armL'],H['shL']),(-1,B['clavR'],B['armR'],H['shR'])):
        m=(x*s>0); tt=np.where(m,t,0); k=1-np.clip(2*tt,0,1); w0=W.copy(); base=W*k[:,None]; W[m]=base[m]; cc=np.where(m,cl,0); W[m]*=(1-cc[m])[:,None]; W[m,c]+=(cc*k)[m]; W[m,h]+=(1-np.abs(2*tt-1))[m]; W[m,a]+=np.clip(2*tt-1,0,1)[m]
    return W
# ---- sweeps: arms and legs ----
def sweep(cen,axes,n,rings,cols=None):
    """rings: list of stations; cen(s)->xyz; axes(s)->(u,v,[ru+,ru-,rv+,rv-])"""
    P=[];N=[];T=[]; th=np.arange(n)/n*2*np.pi
    for i,s in enumerate(rings):
        c=np.array(cen(s)); u,v,r=axes(s); u=np.array(u,float); v=np.array(v,float); cu,sv=np.cos(th),np.sin(th); a=np.where(cu>0,r[0],r[1]); b=np.where(sv>0,r[2],r[3]); q=1/np.sqrt((cu/a)**2+(sv/b)**2); P.append(c+np.outer(q*cu,u)+np.outer(q*sv,v)); T.append(np.stack([np.arange(n)/n,np.full(n,i/len(rings))],1))
    P=np.concatenate(P); I=[]
    for i in range(len(rings)-1):
        for k in range(n): a=i*n+k; b=i*n+(k+1)%n; I+=[(a,b,a+n),(b,b+n,a+n)]
    return mesh(P,I,T=np.concatenate(T))
LEG=dict(y=[.07,.10,.15,.22,.30,.38,.44,.49,.528,.56,.62,.72,.82,.90],F=[.034,.033,.030,.034,.038,.041,.043,.047,.0535,.054,.064,.075,.079,.080],B=[.036,.036,.034,.042,.055,.063,.056,.047,.046,.052,.064,.079,.090,.095],O=[.030,.029,.029,.036,.045,.051,.049,.045,.047,.050,.060,.073,.082,.086],I=[.030,.030,.029,.035,.044,.050,.049,.046,.048,.051,.060,.069,.071,.070])
def legR(y): return [float(interp(np.array([y]),*zip(LEG['y'],LEG[k]))[0]) for k in 'OIFB']
def legC(y): return [float(interp(np.array([y]),(.0,.100),(.112,.100),(.33,.0935),(.528,.089),(.72,.082),(.912,.074))[0]),y,float(interp(np.array([y]),(.0,-.020),(.112,-.020),(.22,-.016),(.38,-.008),(.528,.004),(.70,.002),(.912,0))[0])]
SOCK=.262; PAD=(.462,.598)
def leg():
    ys=[]; 
    def add(y,ex=0.,k=0): ys.append((y,ex,k))
    for y in np.arange(.84,.63,-.035): add(y)
    add(.625); add(PAD[1]+.0015,0,0); add(PAD[1],.0030,1); add(PAD[1]-.004,.0066,1)
    for y in (.580,.562,.545,.528,.511,.495,.480): add(y,.0074+.0056*np.exp(-((y-.530)/.036)**2),1)
    add(PAD[0]+.004,.0066,1); add(PAD[0],.0030,1); add(PAD[0]-.0015,0,0)
    for y in (.430,.405,.380,.352,.322,.292): add(y)
    add(SOCK+.0015); add(SOCK,.0022,2); add(SOCK-.003,.0042,2); add(SOCK-.022,.0040,2)
    for y in (.215,.185,.155,.13,.11,.085,.066): add(y,.0032,2)
    def ax(s):
        y,ex,k=s; r=legR(y); fr=.0055*np.exp(-((y-.530)/.045)**2) if k==1 else 0; return (1,0,0),(0,0,1),[r[0]+ex,r[1]+ex,r[2]+ex+fr,r[3]+ex*.55]
    n=20; m=sweep(lambda s:legC(s[0]),ax,n,ys); k=np.repeat([s[2] for s in ys],n); m['part']=np.select([k==1,k==2],[BP['pad'],BP['sock']],BP['skin']); x,y,z=m['P'].T; W=np.zeros((len(x),NB)); hip=smooth(1.00,.835,y); chain(hip,0,H['hipL'],B['thighL'],W); kn=smooth(.612,.444,y); W[:,:]*=(1-np.clip(2*kn,0,1))[:,None]; W[:,H['knL']]+=1-np.abs(2*kn-1); W[:,B['shinL']]+=np.clip(2*kn-1,0,1); an=smooth(.150,.070,y); W*=(1-an)[:,None]; W[:,B['footL']]+=an; m['W']=W
    # triangles that join two materials belong to the raised one, so the colour edge is the edge of the pad
    return m
def hand():
    m=prim('Body',2); c=m['P'][m['I']].mean(1); m=sub(m,c[:,0]>0); w=m['W']; W=np.zeros((len(w),NB)); W[:,:28]=w; W[:,H['twL']]+=W[:,B['foreL']]; W[:,B['foreL']]=0; m=dict(P=m['P'],I=m['I'],W=W); m=weld(m,1e-5); a=VJ['J_Bip_L_Hand']; S=1.10; p=(m['P']-a)*S; p[:,1]*=1.02; p[:,2]*=.965; m['P']=p+J[B['handL']]; return m
def armR(x):
    if FIT: return [float(interp(np.array([x]),*zip((.10,.143,.20,.27,.32,.352,.40,.46,.52,.57),r))[0]) for r in ((.050,.046,.0400,.0370,.0338,.0322,.0342,.0305,.0248,.0213),(.050,.046,.0390,.0368,.0328,.0312,.0318,.0280,.0225,.0193),(.048,.045,.0375,.0342,.0318,.0312,.0335,.0300,.0258,.0246),(.048,.045,.0390,.0342,.0318,.0318,.0320,.0284,.0246,.0236))]
    return [float(interp(np.array([x]),*t)[0]) for t in ([(.10,.054),(.143,.050),(.20,.0435),(.27,.0405),(.32,.0365),(.352,.0345),(.40,.0375),(.46,.034),(.52,.027),(.57,.0225)],[(.10,.054),(.143,.050),(.20,.0425),(.27,.0405),(.32,.0355),(.352,.0335),(.40,.0350),(.46,.031),(.52,.0245),(.57,.0205)],[(.10,.052),(.143,.049),(.20,.0405),(.27,.0375),(.32,.0345),(.352,.0335),(.40,.0365),(.46,.033),(.52,.028),(.57,.026)],[(.10,.052),(.143,.049),(.20,.0425),(.27,.0375),(.32,.0345),(.352,.0345),(.40,.0350),(.46,.031),(.52,.0265),(.57,.025)])]
def arm(h): # ends in the ring of the hand, vertex for vertex
    L=max(loops(h['I']),key=len); R=h['P'][L]; c=R.mean(0); x1=R[:,0].min(); n=len(L); a=np.arctan2(R[:,1]-c[1],R[:,2]-c[2]); 
    xs=[.135,.165,.190,.208,.224,.240,.264,.292,.314,.333,.352,.371,.392,.418,.448,.478,.505]; xs=[x for x in xs if x<x1-.018]; P=[]; base=J[B['foreL']]
    for x in xs:
        r=armR(x); r=[v*(1-.17*float(smooth(.240,.208,np.array([x]))[0])) for v in r] if FIT else r; cy=float(interp(np.array([x]),(.10,1.391),(.143,1.390),(.352,1.382),(.562,1.382))[0]); cz=float(interp(np.array([x]),(.10,-.008),(.143,-.008),(.352,-.010),(.562,.000))[0]); sa,ca=np.sin(a),np.cos(a); ry=np.where(sa>0,r[0],r[1]); rz=np.where(ca>0,r[2],r[3]); q=1/np.sqrt((sa/ry)**2+(ca/rz)**2); t=smooth(.44,x1,np.array([x]))[0]*.5; e=np.stack([np.full(n,x),cy+q*sa,cz+q*ca],1); hr=R.copy(); hr[:,0]=x+(R[:,0]-x1)*t; e=e*(1-t)+hr*t; e[:,0]=x; P.append(e)
    k=len(xs); I=[]
    for i in range(k-1):
        for j in range(n): p=i*n+j; q=i*n+(j+1)%n; I+=[(p,p+n,q),(q,p+n,q+n)]
    P=np.concatenate(P); m=mesh(P,I); o=len(P); Pn=np.concatenate([P,h['P']]); I2=[]
    for j in range(n): p=(k-1)*n+j; q=(k-1)*n+(j+1)%n; u=o+L[j]; v=o+L[(j+1)%n]; I2+=[(p,u,q),(q,u,v)]
    x=P[:,0]; W=np.zeros((o,NB)); sh=smooth(.092,.196,x); el=smooth(.290,.414,x); tw=smooth(.400,.560,x); W[:,B['clavL']]+=np.clip(1-2*sh,0,1); W[:,H['shL']]+=1-np.abs(2*sh-1); W[:,B['armL']]+=np.clip(2*sh-1,0,1); W*=(1-np.clip(2*el,0,1))[:,None]; W[:,H['elL']]+=1-np.abs(2*el-1); f=np.clip(2*el-1,0,1); W[:,B['foreL']]+=f*(1-tw); W[:,H['twL']]+=f*tw
    I=np.concatenate([np.array(I),np.array(I2)]); full=dict(P=Pn,I=np.concatenate([I,h['I']+o]),W=np.concatenate([W,h['W']])); a_=full['P'][full['I'][0]]; fn=np.cross(a_[1]-a_[0],a_[2]-a_[0]); ctr=np.array([a_[0][0],1.386,-.009]); 
    nA=len(I); 
    if (fn*(a_.mean(0)-ctr)).sum()<0: full['I'][:nA]=full['I'][:nA][:,::-1]
    full['part']=np.zeros(len(Pn),int); return full
# ---- jersey ----
CUFF=.272; CUFF_F=.236 # players wear short cap sleeves; for the others the sleeve ends in the middle of the upper arm, far away from the bending elbow
def sleeve_d(p,wide=0.): # a tube around the arm: the arm's own shape plus a finger of air, a little more below, where cloth hangs
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6)
    if FIT: up=interp(ax,(.10,.0400),(.143,.0395),(.18,.0410),(.215,.0418),(.26,.0415)); dn=interp(ax,(.10,.0520),(.143,.0515),(.18,.0490),(.215,.0465),(.26,.0465)); rz=interp(ax,(.10,.0500),(.143,.0490),(.18,.0462),(.215,.0436),(.26,.0430)); cy=interp(ax,(.10,1.384),(.143,1.386),(.20,1.388),(.352,1.382)); ry=np.where(y>cy,up,dn)+wide; rz=rz+wide; e=np.sqrt(((y-cy)/ry)**2+((z+.009)/rz)**2); return np.maximum((e-1)*np.minimum(ry,rz),(.060-ax))
    up=interp(ax,(.10,.050),(.143,.0495),(.20,.0520),(.235,.0510),(.29,.0490)); dn=interp(ax,(.10,.058),(.143,.0575),(.20,.0550),(.235,.0550),(.29,.0560)); rz=interp(ax,(.10,.0555),(.143,.0555),(.20,.0520),(.235,.0510),(.29,.0520)); cy=interp(ax,(.10,1.391),(.143,1.390),(.352,1.382)); ry=np.where(y>cy,up,dn)+wide; rz=rz+wide; e=np.sqrt(((y-cy)/ry)**2+((z+.009)/rz)**2); return np.maximum((e-1)*np.minimum(ry,rz),(.060-ax))
FIT=False; TRIM=False
AY=[(.80,.179),(.862,.1750),(.92,.1610),(.98,.1430),(1.04,.1290),(1.085,.1245),(1.13,.1270),(1.19,.1350),(1.26,.1430),(1.32,.1425),(1.38,.1335),(1.43,.110),(1.47,.082)]
BY=[(.80,.137),(.862,.1340),(.92,.1235),(.98,.1085),(1.04,.0970),(1.085,.0935),(1.13,.0960),(1.19,.1030),(1.26,.1090),(1.32,.1040),(1.38,.0880),(1.43,.070),(1.47,.055)]
CZ=[(.80,-.005),(.92,-.004),(1.04,.0),(1.085,.002),(1.13,.004),(1.19,.009),(1.255,.0135),(1.30,.0095),(1.36,.0),(1.42,-.012)]
def jersey_d(p,fold=True):
    if FIT or TRIM: return jersey_f(p,fold)
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6); a=interp(y,(.80,.181),(.86,.177),(.93,.168),(1.05,.151),(1.16,.149),(1.26,.153),(1.33,.154),(1.39,.147),(1.43,.122),(1.47,.088)); b=interp(y,(.80,.138),(.86,.134),(.93,.125),(1.05,.109),(1.16,.110),(1.25,.115),(1.32,.109),(1.38,.091),(1.43,.072),(1.47,.055)); cz=interp(y,(.80,.0),(1.05,.0),(1.24,.007),(1.33,.002),(1.42,-.012))
    n=2.4; q=((ax/a)**n+(np.abs(z-cz)/b)**n)**(1/n); tr=(q-1)*np.minimum(a,b)*1.02
    top=(y-(1.453-.175*np.clip(ax-.045,0,1)-.55*np.clip(z-.01,0,1)**1.0*.6-.35*np.clip(-z-.03,0,1)))*.93; tr=-smin(-tr,-top,.030)
    k=.014+.030*smooth(1.41,1.34,y); d=smin(tr,sleeve_d(p),k) # soft under the arm, but no padding on top of the shoulder
    if fold: # soft folds: from the armpit across the chest, over the hips, on the sleeve
        f=0; k=np.exp(-(((ax-.134)/.040)**2)-(((y-1.255)/.080)**2)); f+=.0036*k*np.sin((y*1.0-ax*1.15)*120)
        k=smooth(1.13,.99,y)*smooth(.86,.93,y)*smooth(.06,.15,ax); f+=.0032*k*np.sin(y*78+np.sign(z)*1.1+ax*18)
        k=np.exp(-(((ax-.215)/.030)**2))*smooth(1.42,1.35,y); f+=.0014*k*np.sin(ax*150+y*40); d=d+f
    return d
def jersey_f(p,fold=True):
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6); a=interp(y,*AY)+(.004 if TRIM else 0); b=interp(y,*BY)+(.003 if TRIM else 0); cz=interp(y,*CZ); n=interp(y,(.86,2.4),(1.085,2.12),(1.26,2.3),(1.43,2.4)); q=((ax/a)**n+(np.abs(z-cz)/b)**n)**(1/n); tr=(q-1)*np.minimum(a,b)*1.02
    top=(y-(1.457-.33*np.clip(ax-.045,0,1)-.55*np.clip(z-.01,0,1)*.6-.35*np.clip(-z-.03,0,1)))*.93; tr=-smin(-tr,-top,.030)
    k=.014+.026*smooth(1.41,1.34,y); d=smin(tr,sleeve_d(p),k)
    if fold: # cloth pulls from the armpit toward the chest, gathers a little above the hip and lies flat at the waist
        f=0; k=np.exp(-(((ax-.128)/.036)**2)-(((y-1.265)/.070)**2)); f+=.0032*k*np.sin((y*1.0-ax*1.15)*120)
        k=smooth(1.09,1.00,y)*smooth(.885,.94,y)*smooth(.05,.13,ax); f+=.0030*k*np.sin(y*86+np.sign(z)*1.1+ax*22)
        k=np.exp(-(((ax-.212)/.030)**2))*smooth(1.42,1.35,y); f+=.0012*k*np.sin(ax*150+y*40); d=d+f
    return d
def neckhole(p): x,y,z=p.T; return np.minimum(1-np.sqrt((x/.074)**2+((z+.008+.20*(y-1.42))/.0665)**2),(y-1.30)*12) # >0 inside the opening
def cuff(p): return np.abs(p[:,0])+.10*(p[:,1]-1.39)-(CUFF_F if FIT else CUFF)
HEM=.862
def hem(p): return (HEM+.010*np.cos(np.arctan2(p[:,0],p[:,2])*2)*0-p[:,1])
def turnin(m,L,depth,back,P2N,steps=2,off=.0065,plug=None): # cloth has an inside: fold the edge back in; the lining has its own edge, so its colour never runs into the outside
    n=len(L); base=m['P'][L]; nn=P2N(base); o=len(m['P']); add=[base.copy()]
    for i in range(1,steps+1): add.append(base-nn*(off*.45 if i==1 else off)+back*(0 if i==1 else depth*(i-1)/(steps-1)))
    if plug is not None: add.append(plug(add[-1])); steps+=1
    I=[]
    for i in range(steps):
        for j in range(n): a,b=o+i*n+j,o+i*n+(j+1)%n; c,d=a+n,b+n; I+=[(a,c,b),(b,c,d)]+([(a,b,c),(b,d,c)] if i==0 else [])
    r=dict(m); r['P']=np.concatenate([m['P']]+add); I=np.array(I); r['I']=np.concatenate([m['I'],I]); r['inn']=np.concatenate([m.get('inn',np.zeros(len(m['P']),int)),np.ones(n*(steps+1),int)]); return r
def jersey(tris=3000):
    m=march(jersey_d,(-.40,.82,-.17),(.40,1.50,.17),.0065); m=cutaway(m,neckhole(m['P'])); m=cutaway(m,cuff(m['P'])); m=cutaway(m,hem(m['P']))
    # edge lines for the ribbed trims
    def nk(p): return -.0125-neckhole(p)*.070
    m=split(m,neckhole(m['P'])*.070+.0125); m.pop('f'); m=split(m,cuff(m['P'])+.016); m.pop('f'); m=split(m,.878-m['P'][:,1]); m.pop('f'); m=weld(m,2e-4)
    P=m['P']; m['N']=grad(jersey_d,P); on=(np.abs(neckhole(P)*.070+.0125)<2e-4)|(np.abs(cuff(P)+.016)<2e-4)|(np.abs(.878-P[:,1])<2e-4); bd=np.zeros(len(P),bool); bd[np.unique(border(m['I']))]=True
    W=arms(P,trunk(P))
    # judge flatness with the arms hanging down, that is how the shirt is mostly seen
    Q=P.copy(); 
    for sd,h_,a_ in ((1,H['shL'],B['armL']),(-1,H['shR'],B['armR'])):
        for an,b_ in ((.62,h_),(1.24,a_)): c,s_=np.cos(-an*sd),np.sin(-an*sd); o=J[a_]; d=P-o; r=np.stack([d[:,0]*c-d[:,1]*s_,d[:,0]*s_+d[:,1]*c,d[:,2]],1)+o; Q+=(r-P)*W[:,b_][:,None]
    m['A']=m['P']; m['P']=Q; m=simplify(m,tris,.0035); m['P']=m.pop('A'); return refine(m,.030,jersey_d)
# ---- shorts ----
SH=.686
def shorts_d(p,fold=True):
    if FIT: # fitted shorts to the middle of the thigh
        x,y,z=p.T; ax=np.sqrt(x*x+1e-6); t=np.clip((.90-y)/.22,0,1.2); cx=.079+.009*t; rx=np.where(ax>cx,.0862+.0035*t,cx-.0045); rz=.0965+.004*t; tk=1-.20*smooth(.856,.900,y); rx=np.where(ax>cx,rx*tk,rx); rz=rz*tk; cz=-.004+.004*t; e=np.sqrt(((ax-cx)/rx)**2+((z-cz)/rz)**2); leg=(e-1)*rx; a=interp(y,(.80,.166),(.856,.1645),(.880,.152),(.905,.142),(.95,.135)); b=interp(y,(.80,.121),(.856,.1215),(.880,.111),(.905,.102),(.95,.098)); q=((ax/a)**2.3+(np.abs(z+.004)/b)**2.3)**(1/2.3); pel=np.maximum((q-1)*b,.795-y); d=smin(leg,pel,.030)
        if fold: k=smooth(.84,.79,y)*smooth(.69,.74,y); d=d+.0026*k*np.sin(ax*62+np.sign(z)*(y-.75)*45+z*30)
        return d
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6); t=np.clip((.90-y)/.22,0,1.2); cx=.079+.012*t; rx=np.where(ax>cx,.0855+.013*t,cx-.0045); rz=.0985+.010*t; e=np.sqrt(((ax-cx)/rx)**2+((z-.002)/rz)**2); leg=(e-1)*rx; a=interp(y,(.80,.166),(.88,.168),(.95,.160)); b=interp(y,(.80,.118),(.88,.122),(.95,.116)); q=((ax/a)**2.4+(np.abs(z)/b)**2.4)**(1/2.4); pel=np.maximum((q-1)*b,.795-y); d=smin(leg,pel,.030)
    if fold: k=smooth(.84,.79,y)*smooth(.68,.73,y); d=d+.0032*k*np.sin(ax*62+np.sign(z)*(y-.75)*45+z*30)
    return d
def shorts(tris=700):
    m=march(shorts_d,(-.24,.64,-.17),(.24,.95,.17),.0065); m=cutaway(m,(.700 if FIT else SH)+.02*np.clip(np.abs(m['P'][:,0])-.09,-.1,.1)-m['P'][:,1]); m=cutaway(m,m['P'][:,1]-(.884 if FIT else .905)); m=weld(m,2e-4); m['N']=grad(shorts_d,m['P']); return simplify(m,tris,.004)
def shorts_w(P):
    x,y,z=P.T; W=np.zeros((len(P),NB)); t=smooth(.985,.80,y+.25*np.clip(.05-np.abs(x),0,.05)); s=smooth(-.020,.020,x)
    for sd,h,b in ((s,H['hipL'],B['thighL']),(1-s,H['hipR'],B['thighR'])): W[:,0]+=sd*np.clip(1-2*t,0,1); W[:,h]+=sd*(1-np.abs(2*t-1)); W[:,b]+=sd*np.clip(2*t-1,0,1)
    return W
# ---- sneaker (left foot) ----
AN=np.array([.100,.112,-.020]); YAW=np.radians(7.5)
def foot_local(p): q=p-np.array([.100,0,-.020]); c,s=np.cos(YAW),np.sin(YAW); return np.stack([q[:,0]*c-q[:,2]*s,q[:,1],q[:,0]*s+q[:,2]*c],1)
def foot_world(q): c,s=np.cos(YAW),np.sin(YAW); return np.stack([q[:,0]*c+q[:,2]*s,q[:,1],-q[:,0]*s+q[:,2]*c],1)+np.array([.100,0,-.020])
def sole_d(q):
    x,y,z=q.T; w=interp(z,(-.075,.020),(-.055,.0345),(-.02,.0355),(.03,.034),(.09,.0465),(.135,.0465),(.170,.036),(.192,.016)); cx=interp(z,(-.075,0),(.03,-.004),(.10,.002),(.192,-.008)); up=.020*np.clip((z-.115)/.075,0,1)**2+.004*np.clip((-.045-z)/.03,0,1); h=interp(z,(-.075,.034),(.0,.028),(.10,.024),(.192,.026)); d2=np.abs(x-cx)-w; end=np.maximum(z-.192,-.075-z); a=np.maximum(d2,end); b=np.maximum(y-up-h,up-y); r=.007; return np.sqrt(np.maximum(a+r,0)**2+np.maximum(b+r,0)**2)+np.minimum(np.maximum(a+r,b+r),0)-r
def upper_d(q):
    x,y,z=q.T; w=interp(z,(-.072,.018),(-.058,.0300),(-.02,.0320),(.03,.0315),(.09,.0425),(.130,.0415),(.162,.031),(.184,.012)); cx=interp(z,(-.075,0),(.03,-.004),(.10,.002),(.192,-.008)); top=interp(z,(-.072,.106),(-.045,.112),(-.012,.108),(.020,.103),(.055,.084),(.100,.066),(.140,.058),(.170,.046),(.184,.028)); by=.012; hh=(top-by)/2; cy=by+hh; n=2.7; e=((np.abs(x-cx)/w)**n+(np.abs(y-cy)/hh)**n)**(1/n); d=(e-1)*np.minimum(w,hh); d=np.maximum(d,np.maximum(z-.182,-.070-z)); 
    tg=np.sqrt(((x-cx)/.019)**2+((z-(.030-.35*(y-.10)))/.0085)**2); tg=np.maximum((tg-1)*.0085,np.maximum(y-.133,.08-y)); return smin(d,tg,.006)
def shoe(tu=620,ts=300):
    up=march(upper_d,(-.07,-.01,-.10),(.07,.15,.21),.0042); hole=lambda q:1-np.sqrt((q[:,0]/.0265)**2+((q[:,2]+.016)/.0375)**2); f=np.minimum(hole(up['P'])*.03,(up['P'][:,1]-.085)); up=cutaway(up,f); up=cutaway(up,.018-up['P'][:,1]); up=weld(up,2e-4); up['N']=grad(upper_d,up['P']); up=simplify(up,tu,.0022); so=march(sole_d,(-.07,-.012,-.10),(.07,.07,.21),.0042); so=weld(so,2e-4); so['N']=grad(sole_d,so['P']); so=simplify(so,ts,.0022)
    for m,k in ((up,'shoe'),(so,'sole')): m['L']=m['P'].copy(); n=foot_world(m['P']+m['N'])-foot_world(m['P']); m['N']=n; m['P']=foot_world(m['P']); m['part']=np.full(len(m['P']),BP[k]); W=np.zeros((len(m['P']),NB)); t=smooth(.045,.125,m['L'][:,2]); W[:,B['footL']]=1-t; W[:,B['toeL']]=t; m['W']=W
    return up,so
def mirror(m):
    r={k:(v.copy() if hasattr(v,'copy') else v) for k,v in m.items()}; r['P']=m['P']*[-1,1,1]; r['I']=m['I'][:,::-1]
    if 'N' in m: r['N']=m['N']*[-1,1,1]
    sw=np.arange(NB); 
    for a,b in [(B[k+'L'],B[k+'R']) for k in ('clav','arm','fore','hand','fing','fing2','thumb','thigh','shin','foot','toe')]+[(H[k+'L'],H[k+'R']) for k in ('sh','el','hip','kn','tw')]: sw[a],sw[b]=b,a
    r['W']=m['W'][:,sw]; return r
# ---- trousers and training jacket for everybody who is not playing ----
def trousers_d(p):
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6); cx=interp(y,(.0,.101),(.112,.101),(.33,.0945),(.528,.090),(.72,.086),(.95,.080)); cz=interp(y,(.0,-.022),(.112,-.022),(.22,-.016),(.38,-.004),(.528,.004),(.70,.002),(.95,0)); r=interp(y,(.0,.0640),(.10,.0625),(.16,.0655),(.30,.0690),(.45,.0720),(.55,.0750),(.72,.0880),(.90,.0960)); rx=np.where(ax>cx,r,np.minimum(r,cx-.0045)); rz=r*1.12; e=np.sqrt(((ax-cx)/rx)**2+((z-cz)/rz)**2); leg=(e-1)*rx; a=interp(y,(.80,.168),(.88,.170),(.95,.160)); b=interp(y,(.80,.120),(.88,.124),(.95,.116)); q=((ax/a)**2.4+(np.abs(z)/b)**2.4)**(1/2.4); pel=np.maximum((q-1)*b,.790-y); d=smin(leg,pel,.030); k=smooth(.10,.13,y)*smooth(.30,.18,y); f=.0036*k*np.sin(y*170+ax*20); k=np.exp(-((y-.52)/.05)**2); f+=.0028*k*np.sin(y*120+np.sign(z)); return d+f
def trousers(tris=1500):
    m=march(trousers_d,(-.24,.04,-.17),(.24,.95,.17),.0065); m=cutaway(m,.078-m['P'][:,1]); m=cutaway(m,m['P'][:,1]-.905); m=weld(m,2e-4); m['N']=grad(trousers_d,m['P']); return simplify(m,tris,.004)
def trousers_w(P):
    W=shorts_w(P); x,y,z=P.T; kn=smooth(.612,.444,y); s=x>0
    for sd,h,b in ((s,H['knL'],B['shinL']),(~s,H['knR'],B['shinR'])): k=np.where(sd,kn,0); W*=(1-np.clip(2*k,0,1))[:,None]; W[:,h]+=1-np.abs(2*k-1); W[:,b]+=np.clip(2*k-1,0,1)
    an=smooth(.135,.060,y)*.7
    for sd,b in ((s,B['footL']),(~s,B['footR'])): k=np.where(sd,an,0); W*=(1-k)[:,None]; W[:,b]+=k
    return W/W.sum(1,keepdims=True)
def jacket_d(p):
    x,y,z=p.T; ax=np.sqrt(x*x+1e-6); d=jersey_d(np.stack([np.where(ax<.27,ax,.27),y,z],1),True) if 0 else None; a=interp(y,(.78,.186),(.84,.182),(.87,.175),(.93,.168),(1.05,.144),(1.10,.141),(1.16,.143),(1.26,.153),(1.33,.151),(1.39,.140),(1.43,.115),(1.47,.086)); b=interp(y,(.78,.140),(.84,.137),(.87,.130),(.93,.126),(1.05,.109),(1.10,.107),(1.16,.110),(1.25,.119),(1.32,.112),(1.38,.094),(1.43,.074),(1.47,.057)); cz=interp(y,(.78,-.003),(1.05,.0),(1.16,.006),(1.25,.012),(1.33,.004),(1.42,-.012)); n=2.5; q=((ax/a)**n+(np.abs(z-cz)/b)**n)**(1/n); tr=(q-1)*np.minimum(a,b)*1.02; top=(y-(1.460-.285*np.clip(ax-.045,0,1)-.55*np.clip(z-.01,0,1)*.6-.35*np.clip(-z-.03,0,1)))*.93; tr=-smin(-tr,-top,.030)
    u=np.clip((ax-.11)/.43,0,1.05); tp=interp(u,(0,1.433),(.15,1.432),(.35,1.431),(.6,1.424),(.93,1.417),(1.05,1.413)); bt=interp(u,(0,1.332),(.3,1.324),(.55,1.334),(.80,1.336),(.90,1.334),(.955,1.350),(1.05,1.352)); cy=(tp+bt)/2; ry=(tp-bt)/2; rz=interp(u,(0,.0560),(.4,.055),(.75,.048),(.91,.046),(.955,.0385),(1.05,.038)); e=np.sqrt(((y-cy)/ry)**2+((z+.007)/rz)**2); sl=np.maximum((e-1)*np.minimum(ry,rz),.06-ax); d=smin(tr,sl,.016+.032*smooth(1.41,1.34,y))
    f=.0042*np.exp(-(((ax-.150)/.045)**2)-(((y-1.255)/.085)**2))*np.sin((y-ax*1.15)*120)+.0036*smooth(1.13,.99,y)*smooth(.87,.93,y)*smooth(.06,.15,ax)*np.sin(y*78+np.sign(z)*1.1+ax*18)+.0030*np.exp(-(((ax-.352)/.05)**2))*np.sin(ax*150+y*30)+.0026*np.exp(-(((ax-.485)/.03)**2))*np.sin(ax*190); return d+f
JH=.838; JC=.532
def jacket(tris=3000):
    m=march(jacket_d,(-.62,.79,-.17),(.62,1.50,.17),.0070); m=cutaway(m,neckhole(m['P'])); m=cutaway(m,np.abs(m['P'][:,0])-JC); m=cutaway(m,JH-m['P'][:,1]); m=weld(m,2e-4); P=m['P']; m['N']=grad(jacket_d,P); W=arms_long(P,arms(P,trunk(P))); m=posed_simplify(m,W,tris); return refine(m,.032,jacket_d)
def arms_long(P,W): # elbow and forearm turn for long sleeves
    ax=np.abs(P[:,0]); el=smooth(.290,.414,ax); tw=smooth(.400,.560,ax)
    for s,a,h,f,t in ((1,B['armL'],H['elL'],B['foreL'],H['twL']),(-1,B['armR'],H['elR'],B['foreR'],H['twR'])):
        m=P[:,0]*s>0; e=np.where(m,el,0); W=W*(1-np.clip(2*e,0,1))[:,None]; W[:,h]+=1-np.abs(2*e-1); g=np.clip(2*e-1,0,1); W[:,f]+=g*(1-tw); W[:,t]+=g*tw
    return W
def posed_simplify(m,W,tris):
    P=m['P']; Q=P.copy()
    for sd,h_,a_ in ((1,H['shL'],[B['armL'],H['elL'],B['foreL'],H['twL']]),(-1,H['shR'],[B['armR'],H['elR'],B['foreR'],H['twR']])):
        for an,bs in ((.62,[h_]),(1.24,a_)): c,s_=np.cos(-an*sd),np.sin(-an*sd); o=J[B['armL'] if sd>0 else B['armR']]; d=P-o; r=np.stack([d[:,0]*c-d[:,1]*s_,d[:,0]*s_+d[:,1]*c,d[:,2]],1)+o; Q+=(r-P)*W[:,bs].sum(1)[:,None]
    m['A']=m['P']; m['P']=Q; m=simplify(m,tris,.0035); m['P']=m.pop('A'); return m
# ---- everything together ----
HF=.88
def hemw(P,W): # the skirt of the jersey swings on four small bones and rides up on the thighs
    if FIT: # it lies on the hips, so it goes wherever the shorts below it go
        x,y,z=P.T; th=np.arctan2(x,z); w=np.stack([np.clip(np.cos(th-a),0,1)**1.3 for a in (0,np.pi,np.pi/2,-np.pi/2)],1); w/=w.sum(1,keepdims=True); f=HF*smooth(.965,.872,y); h=smooth(1.02,.865,y)*(1-f)*.75; W=W*(1-h-f)[:,None]+shorts_w(P)*f[:,None]; W[:,36:40]+=w*h[:,None]; return W
    x,y,z=P.T; k=smooth(1.02,.865,y); th=np.arctan2(x,z); w=np.stack([np.clip(np.cos(th-a),0,1)**1.3 for a in (0,np.pi,np.pi/2,-np.pi/2)],1); w/=w.sum(1,keepdims=True); f=.42*smooth(.97,.865,y)*smooth(-.03,.07,z); s=smooth(-.07,.07,x); h=k*(1-f)*.85; W=W*(1-h-f)[:,None]; W[:,36:40]+=w*h[:,None]; W[:,H['hipL']]+=f*s; W[:,H['hipR']]+=f*(1-s); return W
def build(wear='kit'):
    global FIT,TRIM; FIT=wear=='kit'; TRIM=wear=='polo'
    out=[]
    def add(m,part,line=1.,back=0.,thick=0.,inner=None):
        n=len(m['P']); pt=m.get('part'); pt=np.full(n,BP[part]) if pt is None else pt.copy()
        if inner is not None: pt[inner>0]=BP['inner']
        f=lambda v:np.broadcast_to(v,(n,)).astype(float).copy(); back=f(back)*(1 if inner is None else 1.*(inner==0)); line=f(line)*(1 if inner is None else np.where(inner>0,0.,1.)); out.append(dict(P=m['P'],I=m['I'],N=m['N'],W=m['W'],part=pt,line=f(line),back=f(back),thick=f(thick)))
    h=hand(); a=arm(h); a['N']=normals(a['P'],a['I']); x=a['P'][:,0]; a=prune({**a,'A':np.stack([x],1)},a['I'][(a['P'][a['I']][:,:,0]>.19).any(1)]) if 0 else a
    keep=a['P'][:,0]>(.500 if wear=='track' else .204 if FIT else .222); a_=dict(P=a['P'],I=a['I'],N=a['N'],W=a['W'],A=np.stack([a['part']],1)); a_=prune(a_,a['I'][keep[a['I']].all(1)]); x=a_['P'][:,0]; lw=np.where(x>.60,.62,.9); bk=.003*smooth(*((.254,.229) if FIT else (.290,.265)),x) if wear!='track' else .010*smooth(.560,.535,x)
    for s in (0,1): m=a_ if s==0 else mirror(a_); add(m,'skin',lw,bk,smooth(.60,.50,x)*.55)
    l=leg(); l['N']=normals(l['P'],l['I'])
    if wear!='kit': k=l['P'][:,1]<.16; l=prune({q:l[q] for q in ('P','N','W','I')}|{'A':l['part'][:,None]},l['I'][k[l['I']].all(1)]); l['part']=l.pop('A')[:,0]
    y=l['P'][:,1]
    for s in (0,1): add(l if s==0 else mirror(l),'skin',np.where(l['part']==BP['pad'],1.,.95),.022*smooth(.66,.72,y)+(.012*smooth(.73,.79,y) if FIT else 0),.6*smooth(.10,.25,y))
    jd=jacket_d if wear=='track' else jersey_d; j=jacket() if wear=='track' else jersey(); L=loops(j['I']); P2N=lambda q:grad(jd,q); W0=None
    for lp in L:
        c=j['P'][lp].mean(0); arm_=abs(c[0])>.05; back=np.array([0,-.030,0]) if not arm_ and c[1]>1.2 else np.array([0,.045,0]) if not arm_ else np.array([-np.sign(c[0])*(.036 if wear!='track' else .05),0,0]); sp=3; pl=(lambda q,c=c:np.stack([q[:,0],1.387+(q[:,1]-1.387)*.62,-.008+(q[:,2]+.008)*.62],1)) if arm_ and wear!='track' else None; j=turnin({k:v for k,v in j.items() if k in('P','I','inn')}|{'N':j['N']},lp,1.,back,P2N,sp,.0045 if arm_ and wear!='track' else .0065,pl); j['N']=np.concatenate([j['N'],-np.repeat(P2N(j['P'][lp])[None],sp+1+(pl is not None),0).reshape(-1,3)]) if len(j['N'])<len(j['P']) else j['N']
    W=trunk(j['P']); W=arms(j['P'],W); W=arms_long(j['P'],W) if wear=='track' else W; W=hemw(j['P'],W); j['W']=W; add(j,'jersey',1.,0.,.35,j['inn'])
    # skin from the collar to the neck: it hangs on the collar, so there is never a gap to look into
    lp=[l for l in L if abs(j['P'][l].mean(0)[0])<.05 and j['P'][l].mean(0)[1]>1.3][0]; e=j['P'][lp]; en=grad(jd,e); n=len(lp); R=[]; WW=[]; ax_=np.array([0,1.47,-.020])
    for t in np.linspace(0,1,5):
        d=e-ax_; d[:,1]=0; d/=np.linalg.norm(d,axis=1,keepdims=True); q=ax_+d*np.stack([np.full(n,.0345),np.ones(n),np.where(d[:,2]<0,.0265,.036)],1); q[:,1]=1.470-.020*np.clip(d[:,2],0,1)+.004*np.clip(-d[:,2],0,1); a=e-en*.0036; p_=a*(1-t)+q*t; p_[:,1]-=.027*np.sin(np.pi*t)*(.45+.55*np.clip(np.abs(d[:,0]),0,1)); R.append(p_); w=j['W'][lp]*(1-t); w[:,4]+=.97*t**2.2; w[:,3]+=t-.97*t**2.2; WW.append(w)
    I_=[(r*n+k,(r+1)*n+k,r*n+(k+1)%n) for r in range(4) for k in range(n)]+[(r*n+(k+1)%n,(r+1)*n+k,(r+1)*n+(k+1)%n) for r in range(4) for k in range(n)]; P_=np.concatenate(R); I_=np.array(I_); nn=normals(P_,I_); 
    if nn[:,1].mean()<0: I_=I_[:,::-1]; nn=-nn
    add(dict(P=P_,I=I_,N=nn,W=np.concatenate(WW)),'skin',np.repeat([.012,.85,.9,.85,.6],n) if FIT else 0.,.034); add(dict(P=P_,I=I_[:,::-1],N=nn,W=np.concatenate(WW)),'skin',0.,.034)
    if wear=='track': # stand-up collar
        c=e-ax_; c[:,1]=0; c/=np.linalg.norm(c,axis=1,keepdims=True); R=[];NN=[]
        for t,o in ((0,.0015),(.5,.0035),(1,.0030),(1,-.0010),(.5,-.0005),(0,-.0035)): q=e*(1-t*.42)+(ax_+c*np.array([.052,1,.054])+np.array([0,.012,0]))*t*.42; q=q+c*o; q[:,1]=e[:,1]+t*.030-.004*(1-t)-.010*t*np.clip(c[:,2],0,1); R.append(q); NN.append(c*(1 if o>0 or t==1 and o==.0030 else -1)+np.array([0,.6 if t==1 else .1,0]))
        I_=np.array([(r*n+k,(r+1)*n+k,r*n+(k+1)%n) for r in range(5) for k in range(n)]+[(r*n+(k+1)%n,(r+1)*n+k,(r+1)*n+(k+1)%n) for r in range(5) for k in range(n)]); P_=np.concatenate(R); fn=normals(P_,I_); NN=np.concatenate(NN); NN/=np.linalg.norm(NN,axis=1,keepdims=True)
        if (fn[:n]*c).sum()<0: I_=I_[:,::-1]
        w=j['W'][lp].copy(); w=w*.75; w[:,4]+=.25; add(dict(P=P_,I=I_,N=NN,W=np.tile(w,(6,1))),'collar',.8)
    s_=shorts() if wear=='kit' else trousers(); L=loops(s_['I']); sd_=shorts_d if wear=='kit' else trousers_d; P2N=lambda q:grad(sd_,q); s_['inn']=np.zeros(len(s_['P']),int)
    for lp in L:
        c=s_['P'][lp].mean(0)
        if c[1]>.8: continue
        s_=turnin(s_,lp,1.,np.array([0,.075 if wear=='kit' else .02,0]),P2N,4); s_['N']=np.concatenate([s_['N'],-np.repeat(P2N(s_['P'][lp])[None],5,0).reshape(-1,3)])
    s_['W']=shorts_w(s_['P']) if wear=='kit' else trousers_w(s_['P']); add(s_,'shorts',1.,.026*smooth(.76,.848,s_['P'][:,1]) if FIT else .016*smooth(.72,.80,s_['P'][:,1]),.5,s_['inn'])
    for m in shoe():
        for s in (0,1): add(m if s==0 else mirror(m),'shoe' if m['part'][0]==BP['shoe'] else 'sole',1.)
    o=0; I=[]
    for m in out: I.append(m['I']+o); o+=len(m['P'])
    c=lambda k:np.concatenate([m[k] for m in out]); return dict(P=c('P'),N=c('N'),W=c('W'),part=c('part'),line=c('line'),back=c('back'),thick=c('thick'),I=np.concatenate(I))
def calm(m,it=9,keep=.25): # neighbours share their normals and their bones, so folds that come from bending never cut the light into splinters
    P,I,N,W,part=m['P'],m['I'],m['N'],m['W'],m['part']; cloth=np.isin(part,[BP[k] for k in ('jersey','shorts','collar')]); key=np.concatenate([np.round(P,5),part[:,None]*10.],1); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.reshape(-1); n=inv.max()+1
    from scipy.sparse import coo_matrix,diags; e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); e=e[cloth[e].all(1)]; a,b=inv[e[:,0]],inv[e[:,1]]; A=coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,a])),shape=(n,n)).tocsr(); A.data[:]=1; d=np.asarray(A.sum(1)).ravel(); M=diags(1/np.maximum(d,1))@A; on=d>0
    cnt=np.bincount(inv,minlength=n).astype(float); g=lambda X:np.stack([np.bincount(inv,X[:,k],minlength=n) for k in range(X.shape[1])],1)/cnt[:,None]; Nn=g(N); Ww=g(W); N0=Nn.copy()
    for i in range(it): Nn[on]=(.45*Nn+.55*(M@Nn))[on]; Ww[on]=(.45*Ww+.55*(M@Ww))[on]
    Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; Nn=keep*N0+(1-keep)*Nn; Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; N2=N.copy(); W2=W.copy(); N2[cloth]=Nn[inv][cloth]; W2[cloth]=Ww[inv][cloth]; m['N']=N2; m['W2']=W2/W2.sum(1,keepdims=True); return m
def pack(m,name,extra={},lod=.34,keep=()):
    P=m['P']; n=len(P); lo=P.min(0); s=(P.max(0)-lo).max()/65535; Pq=np.c_[np.round((P-lo)/s),np.zeros(n)].astype(np.uint16); Nq=np.c_[np.round(m['N']/np.maximum(np.linalg.norm(m['N'],axis=1,keepdims=True),1e-6)*127),np.zeros(n)].astype(np.int8); aj,aw=top4(m['W']); X=np.c_[m['part'],np.round(np.clip(m['line'],0,1)*255),np.round(np.clip(m['back'],0,.06)/.06*255),np.round(np.clip(m['thick'],0,1)*255)].astype(np.uint8); uv=np.round(np.clip(m.get('uv',np.zeros((n,2))),0,1)*65535).astype(np.uint16)
    w=weld(dict(P=P,I=m['I']+0),1e-4) if 0 else None; fix=np.isin(np.round(m['part'][m['I'][:,0]]),keep); I_=m['I'][~fix]; low=simplify(dict(P=P,I=I_,N=m['N'],A=np.arange(n)[:,None]),len(I_)*lod,.012); lowI=np.vstack([low['A'][:,0].astype(int)[low['I']],m['I'][fix]]) # thin frames of glasses stay as they are
    hd=dict(nv=n,nt=len(m['I']),nl=len(lowI),lo=lo.round(6).tolist(),s=s,**extra); two=top4(m['W2']) if 'W2' in m else (); hd['s2']=int(len(two)>0); json.dump(dict(h=hd,d=b64(Pq,Nq,uv,aj,aw,X,m['I'].astype(np.uint16),lowI.astype(np.uint16),*two)),open(OUT+name+'.json','w'),separators=(',',':')); import os; print(name,n,'verts',len(m['I']),'tris',len(lowI),'low',os.path.getsize(OUT+name+'.json')//1024,'KB')
if __name__=='__main__':
    JJ=np.vstack([J,np.zeros((8,3)),[[0,1.131,.095],[0,1.131,-.095],[.150,1.131,0],[-.150,1.131,0]]])
    import sys
    for w,n_ in (('kit','body'),('polo','body_polo'),('track','body_track'))[:1 if 'kit' in sys.argv else 3]: pack(calm(build(w)),n_,dict(j=JJ.round(5).tolist()))
