# Stick-figure sheets of a motion source, to see what it does and when.
# usage: sticks.py <name|path.bvh|path.json> [t0 t1 step] -> /tmp/mv/<name>.jpg ; prints a few measured curves
import sys, os, numpy as np, cv2
sys.path.insert(0,'/home/claude/volley/tools'); from motionlib import *; from bvhlib import loadbvh
def get(n):
    if os.path.exists(n): return loadbvh(n) if n.endswith('.bvh') else load(n)
    b=f'/home/claude/volley/meshy/swift/{n}.bvh'
    if os.path.exists(b): return loadbvh(b)
    return load(f'/tmp/mo_{n}.json')
BONES=[(0,1,0),(1,2,0),(2,3,0),(3,4,0),(4,5,0),(3,6,1),(6,7,1),(7,8,1),(8,9,1),(9,10,1),(3,13,2),(13,14,2),(14,15,2),(15,16,2),(16,17,2),(0,20,1),(20,21,1),(21,22,1),(22,23,1),(0,24,2),(24,25,2),(25,26,2),(26,27,2)]
COL=[(40,40,40),(40,40,220),(220,90,30)] # body, left = red, right = blue (BGR)
def sheet(name,t0=None,t1=None,step=.1,out=None):
    m=get(name); P=m['P']; fps=m['fps']; n=m['n']; T=(n-1)/fps; t0=0 if t0 is None else t0; t1=T if t1 is None else min(T,t1)
    toe=P[:,[23,27],1]; fl=np.percentile(toe.min(1),10); ts=np.arange(t0,t1+1e-6,step); W,H,S=120,180,62; per=16; rows=int(np.ceil(len(ts)/per))
    img=np.full((rows*(2*H+16)+150,per*W,3),255,np.uint8)
    for k,t in enumerate(ts):
        i=min(n-1,int(round(t*fps))); p=P[i]; r,c=divmod(k,per); hx,hz=p[0,0],p[0,2]
        for v,(ax,sg) in enumerate([(2,1),(0,1)]): # side view (z to the right), front view (x to the right: her left is on our right, seen from behind... we look from the front: mirror)
            ox=c*W+W//2; oy=r*(2*H+16)+v*H+H-8
            cv2.line(img,(c*W+4,oy),(c*W+W-4,oy),(190,190,190),1)
            for a,b,cl in BONES:
                pa=(int(ox+sg*(p[a,ax]-(hz if ax==2 else hx))*S),int(oy-(p[a,1]-fl)*S)); pb=(int(ox+sg*(p[b,ax]-(hz if ax==2 else hx))*S),int(oy-(p[b,1]-fl)*S)); cv2.line(img,pa,pb,COL[cl],2,cv2.LINE_AA)
            hd=p[5]+ (p[5]-p[4])*.6; cv2.circle(img,(int(ox+sg*(hd[ax]-(hz if ax==2 else hx))*S),int(oy-(hd[1]-fl)*S)),6,(40,40,40),1,cv2.LINE_AA)
            # facing arrow in the side view
        cv2.putText(img,f'{t:.2f}',(c*W+3,r*(2*H+16)+12),cv2.FONT_HERSHEY_SIMPLEX,.38,(0,0,0),1,cv2.LINE_AA)
    # curves
    y0=rows*(2*H+16)+140; x0=30; wpx=per*W-50; tt=np.arange(n)/fps
    def cur(v,col,th=1,sc=45):
        pts=np.stack([x0+tt/T*wpx,y0-(v-fl)*sc],1).astype(np.int32); cv2.polylines(img,[pts],False,col,th,cv2.LINE_AA)
    cv2.line(img,(x0,y0),(x0+wpx,y0),(150,150,150),1)
    for s in np.arange(0,T+1e-6,.5): x=int(x0+s/T*wpx); cv2.line(img,(x,y0),(x,y0-125),(225,225,225),1); cv2.putText(img,f'{s:.1f}',(x-8,y0+10),cv2.FONT_HERSHEY_SIMPLEX,.33,(0,0,0),1,cv2.LINE_AA)
    cur(P[:,0,1],(40,40,40),2); cur(P[:,9,1],(40,40,220),1); cur(P[:,16,1],(220,90,30),1); cur(P[:,23,1],(120,120,255),1); cur(P[:,27,1],(255,170,120),1)
    cv2.putText(img,f'{name}  {T:.2f}s  fps {fps:.0f}  black=hips red=L hand/toe blue=R hand/toe   side view (top) faces +z=right; front view (bottom)',(x0,y0-128),cv2.FONT_HERSHEY_SIMPLEX,.4,(0,0,0),1,cv2.LINE_AA)
    out=out or f'/tmp/mv/{os.path.basename(name).split(".")[0]}.jpg'; cv2.imwrite(out,img,[cv2.IMWRITE_JPEG_QUALITY,85]); return m,fl,out
def facts(name):
    m=get(name); P=m['P']; fps=m['fps']; n=m['n']; toe=P[:,[23,27],1]; fl=np.percentile(toe.min(1),10); tt=np.arange(n)/fps
    hip=P[:,0,1]-fl; air=(toe.min(1)-fl)>.06; seg=[]; s=None
    for i,a in enumerate(air):
        if a and s is None: s=i
        if not a and s is not None:
            if i-s>3: seg.append((round(s/fps,2),round(i/fps,2)))
            s=None
    if s is not None: seg.append((round(s/fps,2),round((n-1)/fps,2)))
    # facing: direction of the hips' x axis rotated
    f=qr(m['W'][:,0],np.array([0,0,1.])); yaw=np.degrees(np.arctan2(f[:,0],f[:,2]))
    hs=[P[:,9],P[:,16]]; sp=[np.linalg.norm(np.gradient(h,axis=0),axis=1)*fps for h in hs]
    print(f"{name}: {(n-1)/fps:.2f}s floor {fl:.3f} hip {hip.min():.2f}..{hip.max():.2f} (start {hip[0]:.2f}) air {seg} yaw start {yaw[0]:.0f} end {yaw[-1]:.0f} range {yaw.min():.0f}..{yaw.max():.0f}")
    print(f"   travel x {P[-1,0,0]-P[0,0,0]:+.2f} z {P[-1,0,2]-P[0,0,2]:+.2f}; hand top L {hs[0][:,1].max()-fl:.2f}@{tt[hs[0][:,1].argmax()]:.2f} R {hs[1][:,1].max()-fl:.2f}@{tt[hs[1][:,1].argmax()]:.2f}; hand fastest L {sp[0].max():.1f}m/s@{tt[sp[0].argmax()]:.2f} R {sp[1].max():.1f}m/s@{tt[sp[1].argmax()]:.2f}; hand lowest L {hs[0][:,1].min()-fl:.2f}@{tt[hs[0][:,1].argmin()]:.2f} R {hs[1][:,1].min()-fl:.2f}@{tt[hs[1][:,1].argmin()]:.2f}")
    return m
if __name__=='__main__':
    a=sys.argv[1:]; nm=a[0]; r=[float(x) for x in a[1:4]]
    facts(nm); m,fl,o=sheet(nm,*(r+[None,None,.1][len(r):])); print(o)

def compact(names,step=.2,out='/tmp/mv/c.jpg',W=92,H=132,S=47,width=1900,rng=None):
    rows=[]
    for name in names:
        m=get(name); P=m['P']; fps=m['fps']; n=m['n']; T=(n-1)/fps; toe=P[:,[23,27],1]; fl=np.percentile(toe.min(1),10)
        a,b=(rng or {}).get(name,(0,T)); ts=np.arange(a,min(T,b)+1e-6,step); per=width//W
        for r0 in range(0,len(ts),per):
            seg=ts[r0:r0+per]; img=np.full((2*H+14,width,3),255,np.uint8)
            for c,t in enumerate(seg):
                i=min(n-1,int(round(t*fps))); p=P[i]; hx,hz=p[0,0],p[0,2]
                for v,ax in enumerate([2,0]):
                    ox=c*W+W//2; oy=14+v*H+H-6; cv2.line(img,(c*W+3,oy),(c*W+W-3,oy),(195,195,195),1)
                    for a_,b_,cl in BONES:
                        pa=(int(ox+(p[a_,ax]-(hz if ax==2 else hx))*S),int(oy-(p[a_,1]-fl)*S)); pb=(int(ox+(p[b_,ax]-(hz if ax==2 else hx))*S),int(oy-(p[b_,1]-fl)*S)); cv2.line(img,pa,pb,COL[cl],2,cv2.LINE_AA)
                    hd=p[5]+(p[5]-p[4])*.6; cv2.circle(img,(int(ox+(hd[ax]-(hz if ax==2 else hx))*S),int(oy-(hd[1]-fl)*S)),5,(40,40,40),1,cv2.LINE_AA)
                cv2.putText(img,f'{t:.1f}',(c*W+2,11),cv2.FONT_HERSHEY_SIMPLEX,.36,(0,0,0),1,cv2.LINE_AA)
            cv2.putText(img,f'{os.path.basename(name)} {T:.1f}s',(width-170,11),cv2.FONT_HERSHEY_SIMPLEX,.4,(0,0,200),1,cv2.LINE_AA); rows.append(img)
    cv2.imwrite(out,np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,82]); return out
