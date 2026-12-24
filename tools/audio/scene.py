import json, tag, sfx; from sfx import *; from opt import hitmix
O=json.load(open('/tmp/snd/opt_hit.json')); H={k:hitmix(p) for k,p in O.items()}
def scene(sp,bu,se,fl,sq=1.,st=1.,wet=.2):
    b=buf(9.); 
    for r0 in (0,4.2):
        put(b,bu,r0+.2,.62); put(b,se,r0+1.35,.4); put(b,OUT['jump_0'],r0+2.2,.6); put(b,sp,r0+2.65,1.); put(b,fl,r0+2.95,.9); put(b,OUT['bounce_0'],r0+3.6,.5); put(b,OUT['bounce_1'],r0+4.0,.35)
        for t,k in ((.0,0),(.6,1),(.9,3),(1.6,2),(2.0,4),(3.0,5)): put(b,OUT[f'squeak_{k}'],r0+t,.30*sq,R.uniform(-.6,.6))
        for i in range(14): put(b,OUT[f'step_{i%4}'],r0+.15+i*.21,.3*st,R.uniform(-.6,.6))
    return rev(b,GYM,wet)
def show(n,x): print(n,tag.tag(x,44100,'ced',7),'|',tag.tag(x,44100,'zip',5),flush=True)
show('old hits',scene(OUT['spike1_0'],OUT['bump_0'],OUT['set_1'],OUT['floor_0'])); show('opt hits',scene(H['spike'],H['bump'],OUT['set_1'],H['floor'])); show('opt, no squeak',scene(H['spike'],H['bump'],OUT['set_1'],H['floor'],0,1)); show('opt, no steps',scene(H['spike'],H['bump'],OUT['set_1'],H['floor'],1,0)); show('opt more wet',scene(H['spike'],H['bump'],OUT['set_1'],H['floor'],1,1,.5))
sf.write('/tmp/snd/out/scene.wav',scene(H['spike'],H['bump'],OUT['set_1'],H['floor']),SR)
