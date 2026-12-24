import sys,numpy as np; sys.path.insert(0,'tools'); from motionlib import *
for f in sys.argv[1:]:
    m=load(f'/tmp/mo_{f}.json'); P=m['P']; fl=np.percentile(np.minimum(P[:,23,1],P[:,27,1]),12); hy=(m['mid'][:,1]-fl)/m['leg']; tL=P[:,23,1]-fl; tR=P[:,27,1]-fl; aL=P[:,22,1]-fl; aR=P[:,26,1]-fl
    hL=P[:,9]; hR=P[:,16]; yaw=2*np.degrees(np.arctan2(m['W'][:,0,1],m['W'][:,0,3]))
    print(f'== {f} leg {m["leg"]:.3f} floor {fl:.3f} travel x {m["mid"][-1,0]-m["mid"][0,0]:.2f} z {m["mid"][-1,2]-m["mid"][0,2]:.2f}')
    st=int(sys.argv[0] and 1)
    for i in range(0,m['n'],1 if m['n']<65 else 2):
        print(f"{i/m['fps']:.2f} hip {hy[i]:.2f} x{m['mid'][i,0]:+.2f} z{m['mid'][i,2]:+.2f} yaw{yaw[i]:+4.0f} | toeL {tL[i]:.2f} toeR {tR[i]:.2f} | handL y{(hL[i,1]-fl):.2f} z{hL[i,2]-m['mid'][i,2]:+.2f} handR y{(hR[i,1]-fl):.2f} z{hR[i,2]-m['mid'][i,2]:+.2f} gap {np.linalg.norm(hL[i]-hR[i]):.2f}")
