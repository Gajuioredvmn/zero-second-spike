import sys, tag, soundfile as sf, numpy as np
from base import *
x,_=sf.read(sys.argv[1],dtype='float32',always_2d=True); segs=[tuple(map(float,a.split('-'))) for a in sys.argv[2:]] or [(i,i+5) for i in range(0,int(len(x)/SR)-4,5)]
fr=[63,125,250,500,1000,2000,4000,8000]
for a,b in segs:
    y=x[int(a*SR):int(b*SR)]; m=y.mean(1); F=np.abs(np.fft.rfft(m))**2; f=np.fft.rfftfreq(len(m),1/SR); T=F.sum()+1e-12; print('%5.1f-%5.1f rms %.1f pk %.2f'%(a,b,rms(y),np.abs(y).max()),[int(round(10*np.log10(F[(f>=c/1.414)&(f<c*1.414)].sum()/T+1e-9))) for c in fr],tag.tag(y,SR,'ced',6))
