import crowd as c; from crowd import *
import itertools
def ev(nm_,**o):
    c.R=np.random.default_rng(9); global R; W=o.get('words',['啊！','耶！','哇！','好！','喔！']); B=crowd(o.get('n',100),o.get('dur',2.3),W,o.get('semi',(4,9)),o.get('shape',[(0,-6),(.10,0),(.55,-1),(1,-7)]),o.get('sp',.22),o.get('tilt',4.),o.get('men',.42)); claps(B,o.get('cl',70),.25,3.4,g=o.get('cg',.12)); y=rev(B,hall(o.get('rt',2.1),.02,o.get('br',4800),12),o.get('wet',.55)); y=flt(y,'highpass',o.get('hp',140)); y=peak(y,2600,o.get('pk',2.),.7); 
    if o.get('noise'): e=np.abs(y).max(1); from scipy.ndimage import uniform_filter1d as uf; e=uf(e,4000)[:,None]; z=np.random.default_rng(1).standard_normal(y.shape).astype(np.float32); z=flt(flt(z,'highpass',500),'lowpass',5000); y=y+z*e*o['noise']
    x=norm_(trim(y)); d=dict(tag.tag(x,44100,'ced',60)); e=dict(tag.tag(x,44100,'zip',60)); print('%-34s'%nm_,'cheer %.2f/%.2f crowd %.2f/%.2f appl %.2f shout %.2f scream %.2f sfx %.2f echo %.2f'%(d.get('Cheering',0),e.get('Cheering',0),d.get('Crowd',0),e.get('Crowd',0),d.get('Applause',0),d.get('Shout',0)+d.get('Yell',0),d.get('Screaming',0),d.get('Sound effect',0),d.get('Echo',0)),flush=True); return x
if __name__=='__main__':
    H=dict(wet=.3,semi=(8,14)); T=lambda nm_,**k: ev(nm_,**{**H,**k})
    T('hi n200',n=200); T('hi tilt 7',tilt=7.); T('hi sustained',shape=[(0,-3),(.06,0),(.85,0),(1,-3)]); T('hi rise',shape=[(0,-7),(.35,0),(.8,1),(1,-4)]); T('hi dry .15',wet=.15); T('hi wet .5',wet=.5); T('hi br 7500',br=7500); T('hi noise .4',noise=.4); T('hi noclap',cl=1); T('hi women',men=.2); T('hi ye',words=['耶！','呀！','哇！'],n=120); T('hi spread .6',sp=.6)
