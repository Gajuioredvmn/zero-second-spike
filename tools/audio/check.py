import pickle; from music import *
d=pickle.load(open('/tmp/snd/parts.pkl','rb')); parts=d['parts']; full=sum(parts.values())*d['g']
fr=[31,62,125,250,500,1000,2000,4000,8000,16000]
def bands(x):
    m=x.mean(1); F=np.abs(np.fft.rfft(m))**2; f=np.fft.rfftfreq(len(m),1/SR); T=F.sum(); return [round(10*np.log10(F[(f>=c/1.414)&(f<c*1.414)].sum()/T+1e-9),1) for c in fr]
print('%-6s'%'Hz',fr); print('%-6s'%'full',bands(full))
for k,x in parts.items(): print('%-6s'%k,bands(x),'rms %.1f'%rms(x))
# tuning of every used bank note (cents)
def cents(B,lo,hi):
    o=[]
    for m in sorted(B):
        if lo<=m<=hi: x=load(B[m][0]); f0=440*2**((m-69)/12); y=x.mean(1)[int(.05*SR):int(.45*SR)]; 
        else: continue
        if len(y)<2000: continue
        y=y*np.hanning(len(y)); Z=1<<19; F=np.abs(np.fft.rfft(y,Z)); best=[]
        for h in (1,2,3): c=f0*h; a,b=int(c*2**(-70/1200)*Z/SR),int(c*2**(70/1200)*Z/SR)+1; i=a+np.argmax(F[a:b]); best.append((F[i],1200*np.log2(i*SR/Z/c)))
        o.append((m,round(max(best)[1])))
    return o
for n,B,a,b in (('green',G['green'],40,88),('black',G['black'],40,88),('bass',BS,25,50),('vlsus',VLS,50,90),('vlspic',VLP,50,90),('vcspic',VCP,36,70),('tpts',TPS,50,84),('tptst',TPT,50,84),('tbs',TBS,34,66),('tbst',TBT,34,66)): print(n,cents(B,a,b))
# attack latency: median delay from grid step to the strongest rise
from scipy.ndimage import uniform_filter1d
for k,x in parts.items():
    m=np.abs(x).max(1); e=uniform_filter1d(m,int(.004*SR)); de=np.maximum(0,np.diff(e,prepend=0)); de=uniform_filter1d(de,int(.004*SR)); L=int(S16*SR); n=len(de)//L; A=np.array([de[int(i*S16*SR):int(i*S16*SR)+L] for i in range(int(len(de)/(S16*SR))-1)]); print(k,'mean onset profile peak at %.1f ms'%(np.argmax(A.mean(0))/SR*1000))
