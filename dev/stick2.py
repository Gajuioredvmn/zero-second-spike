# usage: stick2.py out.png file[:t0:t1] ...   (only main bones, larger figures)
import json,sys,numpy as np,cairocffi as C
import re
def load(f):
    d=json.load(open(f)); names=d['names']; keep=[]
    seen=set()
    for i,n in enumerate(names):
        par=d['par'][i]
        if n in seen and len(names)>400: continue
        seen.add(n)
        if re.search(r'Index|Pinky|Ring|Thumb|Middle[23]|Jaw|Eye|End',n): continue
        keep.append(i)
    P=np.array([[fr[i][:3] for i in keep] for fr in d['fr']])
    par=[]
    for i in keep:
        p=d['par'][i]
        while p>=0 and p not in keep: p=d['par'][p]
        par.append(keep.index(p) if p>=0 else -1)
    return d,P,par,[names[i] for i in keep]
rows=sys.argv[2:]; W=1500; H=250; cols=15
s=C.ImageSurface(C.FORMAT_RGB24,W,H*len(rows)*2); c=C.Context(s); c.set_source_rgb(1,1,1); c.paint()
for r,a in enumerate(rows):
    f,*t=a.split(':'); d,P,par,nm=load(f); fps=d['fps']; h=1.7/ (np.ptp(P[0][:,1]) if np.ptp(P[0][:,1])>0 else 1)
    hd=[i for i,n in enumerate(nm) if n.lower() in('head',)][0]
    # height scale from bone lengths
    P=P*(1.0 if len(d['names'])>400 and np.ptp(P[0][:,1])<3 else 1.0)
    sc=1.0
    ext=np.ptp(P[:,:,1]); 
    if ext>5: P=P/100
    gy=np.percentile(P[:,:,1].min(1),20)
    P[:,:,1]-=gy
    t0=float(t[0]) if t else 0; t1=float(t[1]) if len(t)>1 else d['dur']
    idx=np.linspace(t0*fps,min(len(P)-1,t1*fps),cols).astype(int)
    for v in (0,1):
        oy=H*(r*2+v+1)-26
        for k,i in enumerate(idx):
            ox=W/cols*(k+.5); q=2 if v==0 else 0; c0=P[i][0]; S=88
            for b,p in enumerate(par):
                if p<0: continue
                n=nm[b].lower(); col=(.9,.15,.2) if ('right' in n or n.startswith('r_')) else (.1,.35,.95) if ('left' in n or n.startswith('l_')) else (.1,.1,.1)
                A,B=P[i][b],P[i][p]; c.set_source_rgb(*col); c.set_line_width(3.2); c.set_line_cap(1)
                sg=-1 if v==1 else 1
                c.move_to(ox+sg*(A[q]-c0[q])*S,oy-A[1]*S); c.line_to(ox+sg*(B[q]-c0[q])*S,oy-B[1]*S); c.stroke()
            c.set_source_rgb(.2,.2,.2); c.set_font_size(12); c.move_to(ox-14,oy+20); c.show_text('%.2f'%(i/fps))
        c.set_source_rgb(0,0,0); c.set_font_size(14); c.move_to(4,oy-H+44); c.show_text(f.split('mo_')[-1]+(' side' if v==0 else ' front(viewer)'))
        c.set_source_rgb(.8,.8,.8); c.set_line_width(1); c.move_to(0,oy); c.line_to(W,oy); c.stroke()
s.write_to_png(sys.argv[1])
