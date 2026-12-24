import json, numpy as np
S=json.load(open('/tmp/slices2.json'))['S']; rows=[]
for ys in sorted(S,key=float):
    y=float(ys); q=np.array(S[ys]); q=q[np.abs(q[:,0])<(.17 if y>1.31 else .2)]
    # outline: farthest out per direction seen from the middle
    c0=(q[np.abs(q[:,0])<.03][:,1].max()+q[np.abs(q[:,0])<.03][:,1].min())/2; ang=np.arctan2(q[:,1]-c0,np.abs(q[:,0])); rad=np.hypot(q[:,0],q[:,1]-c0); O=[]
    for a in np.linspace(-np.pi/2,np.pi/2,37):
        m=np.abs(ang-a)<.06
        if m.any(): i=np.argmax(np.where(m,rad,-1)); O.append((abs(q[i,0]),q[i,1]))
    O=np.array(O); 
    if y>1.31: O=O[O[:,0]<.150]     # past that it is the sleeve
    best=(9,)
    for p in np.arange(1.8,4.6,.1):
        for A in np.arange(.095,.235,.0025):
            for c in np.arange(c0-.008,c0+.0081,.002):
                B=max(np.abs(O[:,1]-c)); F=((O[:,0]/A)**p+(np.abs(O[:,1]-c)/B)**p)**(1/p); r=np.hypot(O[:,0],O[:,1]-c); e=(1/F-1)*r     # >0: the model lies outside of the cloth
                cost=np.mean(np.where(e<0,(-e*3)**2,e**2))     # too thin counts three times as much as too thick
                if cost<best[0]: best=(cost,p,A,B,c,e.min()*1000,e.max()*1000)
    rows.append((y,best)); print(f'{y:.3f}  A {best[2]:.4f} B {best[3]:.4f} c {best[4]:+.4f} p {best[1]:.1f}   model minus cloth {best[5]:+.1f} .. {best[6]:+.1f} mm')
json.dump([[r[0],*[float(round(v,4)) for v in (r[1][2],r[1][3],r[1][4])],round(float(r[1][1]),1)] for r in rows],open('/tmp/trunk.json','w'))
