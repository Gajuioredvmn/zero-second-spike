import tag, json; from sfx import *
rs=np.random.default_rng(3); U=lambda a,b: float(rs.uniform(a,b)); LG=lambda a,b: float(np.exp(rs.uniform(np.log(a),np.log(b))))
def wh(p,d,v=0):
    n=int(d*SR); t=np.arange(n)/SR; r=np.random.default_rng(v); e=np.minimum(1,t/p['a'])*np.minimum(1,np.maximum(0,d-t)/p['rl']); w=np.cumsum(r.standard_normal(n)); w=w/np.abs(w).max(); rate=p['pr']*(1+.12*np.sin(2*np.pi*1.7*t+v)+.15*w); pea=(.5+.5*np.sin(2*np.pi*np.cumsum(rate)/SR))**p['pp']; bend=1-.05*np.exp(-t/.02)-.03*np.maximum(0,(t-(d-.06))/.06); y=0
    for f,a in ((1.,.8),(p['s'],p['g2']),(p['s']**2,.3*p['g2']),(2.,p['h']),(1+p['s'],p['h']*.8)): y=y+a*np.sin(2*np.pi*np.cumsum(p['f']*f*bend*(1+p['fm']*(pea-.5)))/SR)
    y=y*((1-p['am'])+p['am']*pea)*e; nz=r.standard_normal(n)*e*(.4+.6*pea); y=np.repeat(y[:,None],2,1).astype(np.float32); z=np.repeat(nz[:,None],2,1).astype(np.float32); z=peak(flt(z,'bandpass',[p['f']*.7,p['f']*1.6]),p['f'],8,2.); y=nm(y)+nm(z)*p['nz']; return fin(np.concatenate([flt(y,'bandpass',[1200,10000]),buf(.9)]),p['wet'],.12,hp=1000)
if __name__=='__main__':
    best=(-9,)
    for i in range(130):
        q=dict(a=LG(.004,.05),rl=LG(.02,.1),pr=U(18,60),pp=LG(.4,2.),s=U(1.01,1.14),g2=U(.0,1.),h=LG(.02,.4),f=LG(2100,3900),fm=LG(.002,.06),am=U(.1,.95),nz=LG(.05,1.),wet=LG(.08,.4)); p=q if i<55 else {a:(best[1][a]*.55+q[a]*.45 if rs.random()<.45 else best[1][a]) for a in q}
        b=buf(3.4); put(b,wh(p,.35),.2); put(b,wh(p,.95,1),1.4); d=dict(tag.tag(b,44100,'ced',70)); e=dict(tag.tag(b,44100,'zip',70)); W=dict(Whistle=2.); B={'Buzzer':1.,'Fire alarm':1.,'Insect':1,'Cricket':1,'Frog':.6,'Bird':.8,'Alarm':.8,'Smoke detector, smoke alarm':1,'Beep, bleep':.8,'Whistling':.2,'Steam whistle':.4}
        f=lambda D:sum(w*D.get(k,0) for k,w in W.items())-sum(w*D.get(k,0) for k,w in B.items()); s=.6*f(d)+.4*f(e)
        if s>best[0]: best=(s,p,d)
    print(round(best[0],2),[(a,round(b,2)) for a,b in sorted(best[2].items(),key=lambda z:-z[1])[:6]]); print(json.dumps({k:round(v,4) for k,v in best[1].items()}))
