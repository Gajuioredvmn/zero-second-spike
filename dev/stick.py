import json,sys,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fs=sys.argv[2:]; fig,ax=plt.subplots(len(fs)*2,1,figsize=(20,4.4*len(fs)*2),dpi=70,squeeze=False)
for k,f in enumerate(fs):
    d=json.load(open(f)); P=np.array([[b[:3] for b in fr] for fr in d['fr']]); h=np.ptp(P[0][:,1]); P=P/h*1.7; P[:,:,1]-=P[:,:,1].min(); n=len(P)
    for v in (0,1):
        a=ax[k*2+v,0]; idx=np.linspace(0,n-1,22).astype(int)
        for i,t in enumerate(idx):
            for b,p in enumerate(d['par']):
                if p>=0:
                    A,B=P[t][b],P[t][p]; nm=d['names'][b].lower(); c='r' if 'right' in nm or nm.startswith('r') else 'b' if 'left' in nm or nm.startswith('l') else 'k'; q=2 if v==0 else 0; c0=P[t][0]; a.plot([i*1.05+(A[q]-c0[q]),i*1.05+(B[q]-c0[q])],[A[1],B[1]],c=c,lw=2)
            a.text(i*1.05,-.12,f'{t/d["fps"]:.2f}',ha='center',fontsize=9)
        a.set_aspect('equal'); a.axis('off'); a.set_title(f+(' side (z)' if v==0 else ' front (x)'))
plt.tight_layout(); plt.savefig(sys.argv[1])
