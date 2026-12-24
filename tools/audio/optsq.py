import tag, json; from opt2 import *
rs=np.random.default_rng(5)
def sq2(d,f0,f1,h,am,nz,burst,bw,seed=0): # stick-slip: a train of short pulses whose rate is the squeak pitch, through sole + floor resonances
    r=np.random.default_rng(seed); n=int(d*SR); u=np.linspace(0,1,n); j=np.cumsum(r.standard_normal(n)); j=j-np.linspace(j[0],j[-1],n); j/=np.abs(j).max()+1e-9; f=f0*(f1/f0)**(u**.8)*(1+.04*j); ph=np.cumsum(f)/SR; fr=ph%1; y=(np.exp(-fr*h)-np.mean(np.exp(-fr*h))); y=y*(1+am*r.standard_normal(n)); g=(1-burst)+burst*(.5+.5*np.sign(np.sin(2*np.pi*(28+20*r.random())*u*d*1.+r.random()*6))); e=np.minimum(1,u/.08)*np.minimum(1,(1-u)/.2); y=(y+nz*r.standard_normal(n))*e*g; y=np.repeat(y[:,None],2,1).astype(np.float32); y=peak(y,f0*1.02,8,bw); y=peak(y,f0*2.1,5,bw); return nm(flt(y,'bandpass',[700,10000]))
W={'Squeak':3,'Basketball bounce':1,'Creak':.5,'Rub':.5,'Shuffle':.5}; B={'Whistle':.6,'Whistling':.8,'Bird':1,'Squawk':.6,'Music':.6,'Meow':.8,'Animal':.5,'Bird vocalization, bird call, bird song':1,'Mouse':.3,'Beep, bleep':.8,'Buzzer':.6,'Synthesizer':.6,'Ringtone':.6,'Theremin':1}
def ev(p):
    b=buf(3.2); 
    for i,(t,a) in enumerate(((.2,1),(.55,.8),(1.3,1),(1.55,.7),(2.3,1))): put(b,sq2(p['d']*[1,.6,1.5,.8,1.2][i],p['f']*[1,1.2,.9,1.35,1.05][i],p['f']*[1,1.2,.9,1.35,1.05][i]*p['r']**[1,-1,1,1,-1][i],p['h'],p['am'],p['nz'],p['bu'],p['bw'],i),t,.5*a)
    x=rev(b,GY,p['wet']); d=dict(tag.tag(x,44100,'ced',70)); e=dict(tag.tag(x,44100,'zip',70)); f=lambda D:sum(w*D.get(k,0) for k,w in W.items())-sum(w*D.get(k,0) for k,w in B.items()); return .6*f(d)+.4*f(e),d
GY=hall(1.9,.012,5800,9); best=(-9,)
for i in range(170):
    q=dict(d=LG(.05,.3),f=LG(500,3000),r=LG(.6,1.8),h=LG(1.5,14),am=U(0,.9),nz=LG(.02,.6),bu=U(0,.9),bw=LG(.7,6),wet=LG(.08,.5)); p=q if i<70 else {a:(best[1][a]*.55+q[a]*.45 if rs.random()<.45 else best[1][a]) for a in q}
    s,d=ev(p)
    if s>best[0]: best=(s,p); print(i,round(s,2),[(a,round(b,2)) for a,b in sorted(d.items(),key=lambda z:-z[1])[:6]],flush=True)
print(json.dumps({k:round(v,4) for k,v in best[1].items()}))
