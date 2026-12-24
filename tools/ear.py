# Ears that poke through hair lying over them: tucked in under the hair. Runs once per model (flag in the header).
src=open('/home/claude/volley/tools/scraps.py').read().split('tot=0')[0]; import sys,numpy as np; ns={}; av=sys.argv; sys.argv=['x']; exec(src,ns); sys.argv=av
A='/home/claude/volley/game/assets/'
for m,sides in dict(setter=(1,)).items():
    j,h,r=ns['load'](A+m+'.json')
    if h.get('earin'): print(m,'done before'); continue
    lo=np.array(h['lo']); P=r['q'][:,:3]*h['s']+lo; lab=r['n'][:,3].astype(int)&255; ex,ey,ez=h['eye']; n=0
    for s in sides:
        k=(lab==0)&(P[:,0]*s>.064)&(P[:,2]<ez-.050)&(P[:,2]>ez-.150)&(P[:,1]>ey-.066)&(P[:,1]<ey+.034); P[k,0]=s*(.046+(P[k,0]*s-.064)*.05); n+=int(k.sum())
    r['q'][:,:3]=np.clip(np.round((P-lo)/h['s']),0,65535).astype(np.uint16); h['earin']=1; ns['save'](A+m+'.json',j,h,r); print(m,'ear vertices tucked in',n)
