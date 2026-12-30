"""Additional club hairstyles. Run python3 tools/v3/league_hair.py from the root.
The front sweeps, elastic, ears and turn of each cut are in head bind space.
Page 0 of the shadow map belongs to the founding teams and officials.
"""
from pathlib import Path
import subprocess
import tempfile
from styles import (np, Hair, S, L, C, LINE_DOWN, LINE_UP, under, comb, bangs,
                    side, braid, nape, nrm, tie, tail, ring, band, polar, specs,
                    slerp, onhead, save, wisps, bow)

# Each row is the path of the comb across the forehead, then the successive
# lengths (degrees above the equator). The swept and the open centre parts
# have different roots. The tiny hairs at a part must cross the larger locks.
def sweep(h, part, contour, width=.018, sheer=False):
    az = np.linspace(-67, 67, len(contour))
    front = []
    for a, y in zip(az, contour):
        root = part*.71 + a*.34
        crown = 64 + 5*np.cos(np.radians(a-part))
        front.append((root, crown, a, y, 1.08, .021+h.rnd(.002)))
    bangs(h, front, w=width, tip=.12 if sheer else .02)
    k = int(np.argmin(np.abs(az-part)))
    wisps(h, [(part, 64, az[k]+5, contour[k]-5),
              (part*.75, 58, az[2]+4, contour[2]-3)], .0045)

def temples(h, left, right, width=.012, flare=0):
    for sd, y, b in ((1, left, 32),(-1, right, 33)):
        if not y: continue
        side(h, sd, [S(55, 45, .012), S(67, 12, .018), (.108,1.56,.046),
                     (.104, (y+1.56)/2, .054), (.096+flare, y, .06)],
             width, b, n=8)

def clips(h, sd, slope=1, count=2):
    for k in range(count):
        p = S(sd*(54+2*k), 23-6*k, .029)
        a = np.array([sd*.011, slope*.006, -.013])
        h.tube([p-a, p, p+a], .0025, n=4, m=6, part=8)

def wrap(h, y=38, w=.009):
    band(h, L((0,y),(38,y-6),(78,10),(106,-3),(145,-22),(180,-26)), w, .021)

def pulled(seed, az, el):
    h = Hair(seed)
    base = S(az, el, .013)
    h.cap(under(LINE_UP))
    comb(h, base, LINE_UP, 25, w=.0215)
    return h, base

def plume(h, b, path, width=.024, wave=0, flip=.012, ids=(28,29,30,31)):
    p = [b]+[b+np.array(v)/1000 for v in path]
    tail(h, p, list(ids), 8, width, width*.97, wave=wave, tipspread=.8, flip=flip, seg=13)
    tie(h, b+.25*(p[1]-b), p[1]-b, width*.72, w=.006)

def plait(h, b, path, width=.017, sections=9, ids=(28,29,30,31)):
    p = [b]+[b+np.array(v)/1000 for v in path]
    W, end, d = braid(h,p,list(ids),n=sections,r=width)
    # A soft core under the overlapping lobes keeps an unbroken volume
    # from the first elastic to the second during bends and on the far LOD.
    h.lock(p[:-1]+[end],width*.88,width*.8,n=16,peak=.22,start=.82,tip=.46,
           pw=1.45,W=W,shade=.4,st=.55,vr=(.4,.94))
    tie(h,b+.18*(p[1]-b),p[1]-b,width*1.1,w=.005)
    tie(h,end,d,width*.7,w=.004,W=W)

def bun(h,b,size):
    v=nrm(b)
    center=b+v*size*.65
    h.ball(center,(size,size*.92,size),sw=2.15)
    tie(h,b+.005*v,v,size*.68,w=.006)
    for i in range(9):
        a=i*2*np.pi/9
        def coil(k,r,y):
            return center+size*np.array([r*np.cos(a+k),y,r*np.sin(a+k)])
        h.lock([coil(0,.60,-.68),coil(.54,1.13,-.22),coil(1.06,1.,.51),coil(1.66,.44,1.)],
               size*.30, size*.15, n=7, peak=.42, tip=.18, out=lambda p,t:p-center)

def double(seed, az, el):
    h=Hair(seed)
    h.cap(under(LINE_UP))
    roots=[S(s*az,el,.012) for s in [1,-1]]
    for sd,b in zip((1,-1),roots):
        for i in range(14):
            a=sd*(2+177*(i+.5)/14)
            d=dir_from_rim(a)
            h.lock([onhead(slerp(d,b-C,t),.004+.009*np.sin(min(1,t*1.6)*np.pi/2))
                    for t in np.linspace(0,.965,7)],.022,.006,n=7,peak=.28,start=.64,tip=.35,pw=2.4)
        for j in range(4):
            h.lock([S(sd*(3+j*2),69-j*11,.011),S(sd*(54+j*5),54-j*11,.018),b],.021,.006,n=8,tip=.24)
    nape(h)
    return h, roots

def dir_from_rim(a):
    return S(a,LINE_UP(a)+1,0)-C

def bob(seed, length, tuck, bias=0, curl=0, width=.123):
    h=Hair(seed)
    h.cap(under(LINE_DOWN))
    def path(a):
        end=length+bias*np.sin(np.radians(a))+.007*h.rnd()
        arc=4*np.sin(np.radians(a*3))
        return [S(a,73,.011),S(a,40,.021),S(a,6,.024),
                polar(a+arc,width+.004,1.565),
                polar(a,width-.004+curl,(1.565+end)/2),
                polar(a+arc,width-tuck,end)]
    ring(h,62,298,19,path,.023,n=10,peak=.49,start=.50,pw=2.35,th=.009)
    ring(h,71,289,13,lambda a:[S(a,78,.012),S(a,44,.026),S(a,20,.029),
                              polar(a,width+.009,1.585),polar(a+6,width+.003,1.53+h.rnd(.012))],
         .019,n=7,peak=.43,start=.4)
    return h

def styles():
    # 碧潮海運
    h=bob(101,1.477,.024,-.018)
    sweep(h,-32,[-20,-15,-7,0,-4,-10,-7,-12,-18,-23])
    temples(h,1.435,1.482,.014)
    clips(h,-1,-1)
    yield 't_chart',h

    h,b=pulled(102,166,51)
    plume(h,b,[(8,33,-28),(20,34,-71),(20,-18,-111),(14,-142,-120),(-15,-291,-104),(-6,-397,-126)],.026,.014,.025)
    sweep(h,24,[-22,-16,-10,-13,-6,-11,-2,-6,-14,-17,-20])
    temples(h,1.407,1.448,.011,.012)
    yield 't_wake',h

    h,b=pulled(103,-155,16)
    bun(h,b,.043)
    sweep(h,-14,[-25,-12,-5,2,8,2,-3,-13,-23],.020)
    temples(h,1.499,1.483,.009)
    specs(h,.037,.025,.0024,True)
    yield 't_reef',h

    h,b=pulled(104,-149,25)
    plait(h,b,[(-18,6,-30),(-35,-29,-73),(-42,-106,-83),(-39,-234,-71),(-22,-342,-86)],.021,10)
    sweep(h,41,[-19,-21,-13,-10,-4,-7,2,3,-15,-24])
    temples(h,1.44,1.488,.013)
    clips(h,1,1,1)
    yield 't_sail',h

    h=bob(105,1.416,.017,.009,-.009)
    sweep(h,0,[-23,-17,-12,-9,-5,5,-6,-12,-14,-21,-26],.017,True)
    temples(h,1.386,1.394,.016)
    yield 't_rill',h

    h,b=pulled(106,174,23)
    plume(h,b,[(2,9,-27),(-8,-10,-68),(12,-99,-90),(12,-174,-87),(-2,-235,-66)],.028,.006,.009)
    sweep(h,-42,[-23,-17,-7,-9,-10,-13,-8,-15,-17,-24])
    wrap(h,43,.008)
    yield 't_bank',h

    h,roots=double(107,123,30)
    for b,s in zip(roots,(1,-1)):
        plume(h,b,[(22*s,22,-11),(50*s,16,-31),(65*s,-39,-53),(60*s,-110,-51),(72*s,-151,-57)],
              .020,.009,.016,(28,29,30) if s>0 else (31,34,35))
    sweep(h,-6,[-25,-14,-16,-4,-13,-7,-8,-14,-6,-13,-21],.0175)
    temples(h,1.48,1.495,.009)
    yield 't_pearl',h

    # 節拍音響
    h,b=pulled(111,126,38)
    bun(h,b,.038)
    sweep(h,32,[-22,-14,-16,-6,-10,-12,-8,-6,-11,-17,-18],.018,True)
    temples(h,1.414,1.485,.012)
    bow(h,b+[.023,.007,.012],.79)
    yield 'r_tempo',h

    h=bob(112,1.493,-.009,.006,.008,.119)
    sweep(h,-33,[-21,-12,0,-5,-14,-11,-7,-14,-21],.021)
    wrap(h,39,.011)
    temples(h,1.466,1.454,.015,.018)
    yield 'r_brass',h

    h,roots=double(113,138,54)
    for b in roots: bun(h,b,.032)
    sweep(h,0,[-21,-17,-9,-12,-4,-14,-6,-10,-9,-17,-21],.017)
    temples(h,1.448,1.441,.011,.006)
    yield 'r_sync',h

    h,b=pulled(114,180,-8)
    plait(h,b,[(0,-18,-39),(-5,-61,-55),(-7,-150,-64),(-3,-242,-72),(-3,-353,-77)],.021,11)
    sweep(h,-9,[-19,-16,-6,1,6,7,-4,-9,-18,-26])
    temples(h,1.391,1.383,.013)
    yield 'r_echo',h

    h,b=pulled(115,-137,35)
    plume(h,b,[(-24,36,-24),(-61,27,-57),(-90,-41,-78),(-77,-163,-61),(-93,-246,-83)],.024,.013,.027)
    sweep(h,12,[-25,-17,-8,-13,-8,-12,-3,-8,-13,-21])
    clips(h,1,-1,3)
    temples(h,1.45,1.435,.010)
    yield 'r_swing',h

    h=bob(116,1.511,.024,.010,0,.117)
    sweep(h,50,[-28,-18,-12,-13,-9,-5,-1,2,-15,-18])
    temples(h,1.480,0,.015)
    yield 'r_bass',h

    h,b=pulled(117,180,63)
    plume(h,b,[(4,29,-22),(11,23,-79),(3,-33,-116),(-26,-107,-138),(-37,-161,-141)],.022,.006,.022)
    sweep(h,2,[-19,-15,-3,-11,-12,-8,-9,-14,-4,-16,-21],.017)
    bow(h,b+[.0,.009,.01],.86)
    temples(h,1.48,1.475,.010)
    yield 'r_click',h

    # 青岳林業
    h,b=pulled(121,174,5)
    plume(h,b,[(0,3,-33),(-12,-40,-65),(-36,-143,-66),(-29,-248,-57),(-27,-341,-48)],.022,.002,.004)
    sweep(h,-34,[-22,-13,-3,-1,-6,-9,-6,-13,-22],.021)
    temples(h,1.48,1.475,.009)
    specs(h,.037,.026,.0022,True)
    yield 'p_stem',h

    h,b=pulled(122,-173,56)
    bun(h,b,.046)
    sweep(h,18,[-21,-14,-6,-5,3,1,-6,-10,-19,-24])
    wrap(h,36,.014)
    temples(h,1.49,1.445,.008)
    yield 'p_ridge',h

    h=bob(123,1.421,.019,.031,.004,.119)
    sweep(h,-27,[-20,-15,-7,4,-6,-14,-8,-11,-15,-22])
    clips(h,-1,1)
    temples(h,1.425,1.39,.011)
    yield 'p_ash',h

    h,b=pulled(124,168,34)
    plait(h,b,[(8,9,-42),(14,-22,-72),(8,-110,-94),(1,-262,-84),(-18,-371,-85)],.023,12)
    sweep(h,31,[-21,-13,-7,-5,-12,-6,1,-4,-18,-21])
    temples(h,1.455,1.505,.013)
    yield 'p_peak',h

    h,roots=double(125,145,-4)
    for b,s in zip(roots,(1,-1)):
        plait(h,b,[(s*19,-4,-22),(s*24,-58,-37),(s*21,-145,-59),(s*23,-241,-65)],
              .017,7,(28,29,30) if s>0 else (31,34,35))
    sweep(h,5,[-18,-14,-9,-6,-13,-10,-11,-7,-12,-15,-26],.017,True)
    temples(h,1.491,1.489,.011)
    yield 'p_leaf',h

    h=bob(126,1.477,.009,-.012,-.013,.124)
    sweep(h,35,[-22,-18,-14,-9,-10,-6,1,-2,-12,-21])
    wrap(h,44,.008)
    temples(h,1.438,1.461,.015,-.003)
    yield 'p_grove',h

    h,b=pulled(127,137,14)
    plume(h,b,[(26,7,-17),(45,-29,-41),(46,-97,-58),(61,-163,-42)],.021,.009,.015)
    sweep(h,-24,[-23,-14,-5,-11,-8,-12,-9,-12,-20,-24])
    temples(h,1.462,1.48,.012,.010)
    clips(h,1,1)
    yield 'p_moss',h

    # 極光光電
    h=bob(131,1.466,.025,.029)
    sweep(h,44,[-23,-18,-12,-6,-10,-7,-11,-3,-11,-18,-22],.017)
    temples(h,1.47,1.393,.014)
    specs(h,.037,.025,.0024,True)
    yield 'f_lens',h

    h,b=pulled(132,152,47)
    plume(h,b,[(14,14,-26),(38,8,-69),(51,-45,-104),(40,-169,-126),(47,-311,-115)],.026,.005,.012)
    sweep(h,-17,[-27,-18,-7,3,0,-6,-9,-13,-17,-24])
    temples(h,1.39,1.425,.012,.009)
    clips(h,-1,-1,1)
    yield 'f_dawn',h

    h=bob(133,1.506,.010,-.004,.006,.12)
    sweep(h,-2,[-26,-14,-9,-14,-7,1,-5,-13,-8,-11,-24],.017)
    clips(h,1,1,2)
    temples(h,1.49,1.484,.012,.008)
    yield 'f_arc',h

    h,b=pulled(134,179,42)
    plume(h,b,[(-6,21,-27),(-14,2,-74),(-22,-113,-101),(-15,-272,-81),(-10,-409,-82)],.024,.001,.005)
    sweep(h,-44,[-20,-11,-7,0,-9,-4,-13,-18,-25],.022)
    wrap(h,41,.012)
    temples(h,1.465,1.451,.009)
    yield 'f_glint',h

    h,roots=double(135,151,16)
    for b,s in zip(roots,(1,-1)):
        plume(h,b,[(s*18,12,-24),(s*36,-11,-56),(s*49,-126,-73),(s*41,-259,-70),(s*47,-306,-57)],
              .017,.011,.018,(28,29,30) if s>0 else (31,34,35))
    sweep(h,-11,[-21,-15,-11,-7,-12,-3,-6,-9,-19,-24],.0185)
    temples(h,1.438,1.429,.012)
    yield 'f_prism',h

    h,b=pulled(136,-138,6)
    bun(h,b,.04)
    sweep(h,23,[-22,-14,-13,-10,-4,2,-3,-7,-12,-18,-24],.0175)
    temples(h,1.413,1.466,.015)
    clips(h,1,-1,2)
    yield 'f_halo',h

    h,b=pulled(137,-164,37)
    plait(h,b,[(-12,20,-32),(-22,9,-71),(-28,-76,-89),(-50,-170,-94)],.017,6)
    sweep(h,17,[-22,-14,-5,-13,-8,-14,-6,-9,-13,-18,-24],.0175)
    temples(h,1.48,1.489,.012)
    bow(h,b+[-.008,.014,.012],.8)
    yield 'f_lux',h

def bake():
    import shade
    names=[]
    for name,h in styles():
        names.append(name)
        assert all(np.isfinite(g['P']).all() and np.isfinite(g['O']).all() for g in h.g)
        assert len({j for chain in h.ch for j in chain['b']}) == sum(len(chain['b']) for chain in h.ch)
        for chain in h.ch:
            if len(chain['b'])>1:
                chain.update(back=1,kk=1.18)
        save(h,name,[None]*36+names)
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(['node',Path(__file__).with_name('grow.mjs'),folder,*names],check=True)
        for name in names:
            def read(suffix, kind, n):
                return np.fromfile(Path(folder,name+suffix),kind).reshape(-1,n)
            shade.tile(dict(P=read('.p','f4',3).astype(float), I=read('.i','u4',3).astype(int),
                            part=read('.x','u1',4)[:,0]),name)
        shade.atlas(names,'hairshade3.png')

if __name__=='__main__':
    bake()
