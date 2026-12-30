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

# Match the hairline to the part. A low solid cap behind a brushed-back
# style would become a perfectly straight fringe when she turns her head.
def hairline(seed, base):
    line = {
        102: [(-39,18),(-4,30),(24,38),(47,8)],
        103: [(-40,6),(-16,30),(3,29),(37,20)],
        104: [(-38,7),(8,19),(29,39),(47,2)],
        105: [(-47,3),(-13,26),(0,35),(16,26),(47,4)],
        106: [(-40,19),(0,29),(33,23)],
        111: [(-18,15),(29,37),(49,5)],
        113: [(-39,2),(3,18),(36,6)],
        114: [(-39,14),(-16,35),(9,27),(43,14)],
        116: [(-33,4),(25,31),(48,10)],
        121: [(-42,12),(-21,36),(25,28),(47,5)],
        122: [(-36,22),(5,31),(36,19)],
        123: [(-39,16),(-15,35),(33,10)],
        124: [(-43,17),(-16,32),(16,34),(43,13)],
        126: [(-40,12),(12,24),(41,12)],
        131: [(-19,14),(31,31),(45,9)],
        132: [(-33,24),(-18,37),(39,9)],
        134: [(-44,10),(-15,31),(42,17)],
        135: [(-37,13),(1,32),(33,9)],
        136: [(-42,9),(13,36),(43,9)],
    }.get(seed)
    if not line: return under(base)
    x,y=zip(*[(-62,-11),*line,(62,-11)])
    return lambda a: base(a) if abs(a)>62 else min(base(a),float(np.interp(a,x,y)))

def fall(h, part, tips, widths, lift=.023, blunt=.04):
    """A fan with a real part, overlapping wedges and a designed cut line."""
    for i,((x,y), w) in enumerate(zip(tips,widths,strict=True)):
        root=.83*part+.17*x
        a=(i%3-1)*.001
        height=63+4*np.cos(np.radians(x-part))
        path=[S(root,height,.008),
              S(.92*root+.08*x,.74*height+.26*y,lift+.002+a),
              S(.58*root+.42*x,.42*height+.58*y,lift+.0005+a),
              S(.15*root+.85*x,.13*height+.87*y,lift*.82+a),
              S(x,y,.013+a)]
        h.lock(path,w/1000.,.006,n=9,peak=.55,start=.37,pw=2.2,tip=blunt)

def curtains(h, part, left, right, widths=(15,21,18,14), lift=.026):
    """Centre part or offset part. Leave some forehead in the middle."""
    for direction, tips in [(-1,left),(1,right)]:
        fall(h,part+direction*5,[(direction*x,y) for x,y in tips],widths,lift)

def forelock(h, x, width, height, reach, flick):
    """A loose comma at the crown or a pulled-up tuft, in millimetres."""
    p=S(x,49,.01)
    reach/=1000
    height/=1000
    for i in range(3):
        s=(i-1)*.008
        h.lock([p+[s,0,0],p+[s*.7,height*.81,-.004],
                p+[s*.4+reach*.55,height,-.022],p+[reach,height*.73,-.046],
                p+[reach*.98+s,height*.61+flick*(1+i*.2),-.061]],
               width*.001/(1+i*.36),.004,n=9,peak=.33,tip=.04)

def rails(h, sd, start=64):
    # Tight braids just above an undercut, secured behind the ear.
    for k in range(2):
        knot=[]
        for j in range(10):
            p=S(sd*(start+j*6),21+8*k-j*1.9,.013+.003*np.cos(np.pi*j))
            knot.append(p)
            h.ball(p,(.009,.007,.009),sw=1.45)
        h.tube(knot,.006,n=15,m=5,part=7)

def temple_layer(h, seed, base):
    # The hairline falls sooner at both temples. Cover it with a short
    # fixed layer underneath the animated locks, including the low LOD.
    line=hairline(seed,base)
    temple=L((0,47),(18,28),(28,12),(37,-3),(47,-11),(57,-18),(68,-23),(78,5),(180,90))
    if seed in [101,112,116,123,125,131]:
        temple=L((0,25),(17,11),(30,-3),(42,-10),(57,-19),(68,-24),(78,5),(180,90))
    h.cap(lambda a:min(line(a),temple(a)),.010,na=72,nr=9)
    for sd in [-1,1]:
        for k in [0,1]:
            h.lock([S(sd*(24+10*k),49,.007),S(sd*(25+16*k),32,.012),
                    S(sd*(28+16*k),9,.012),S(sd*(37+18*k),-8-12*k,.011)],
                   .020,.004,n=6,peak=.52,shade=.36,st=.68,kids=0,sway=0)

def pulled(seed, az, el):
    h = Hair(seed)
    base = S(az, el, .013)
    temple_layer(h,seed,LINE_UP)
    if abs(az)<135 and el<24:
        # The shortest path to a low side knot goes across the eyes for
        # the opposite temple. Route the comb behind the ear instead.
        opposite=lambda a: a*az<0 and abs(a)>22 and abs(a)<110
        comb(h,base,LINE_UP,25,w=.0215,skip=opposite)
        for a in [-180+360*(i+.5)/25 for i in range(25)]:
            if not opposite(a): continue
            bridge=S(np.sign(a)*143,55-.53*abs(a),0)-C
            root=S(a,LINE_UP(a)+1,0)-C
            p=[onhead(slerp(root,bridge,t),.004+.008*t) for t in np.linspace(0,1,5)]
            p.extend(onhead(slerp(bridge,base-C,t),.012) for t in [.22,.49,.78,.98])
            h.lock(p,.0215,.0055,n=10,peak=.30,start=.6,tip=.35,shade=.44,vr=(0.,.48))
    else:
        comb(h,base,LINE_UP,25,w=.0215)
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
    temple_layer(h,seed,LINE_UP)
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
    temple_layer(h,seed,LINE_DOWN)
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
# numbered paths in the same order as the 28 original guides
    # 路澄。斜齊切、左耳露出，另一邊髮片沿下顎。
    fall(h,-38,[(-62,-20),(-47,-9),(-34,-7),(-19,-5),(-4,-6),(11,-9),(26,-12),(43,-15),(56,-28)],
         [18,19,20,18,17,20,21,22,19],.023,.64)
    wisps(h,[(-34,51,51,-24),(-43,60,-46,-17)])
    temples(h,1.414,0,.018)
    clips(h,-1,-1)
    yield 't_chart',h

    h,b=pulled(102,151,53)
    plume(h,b,[(8,33,-28),(20,34,-71),(20,-18,-111),(14,-142,-120),(-15,-291,-104),(-6,-397,-126)],.026,.014,.025)
    # 徐海棠。高束，眉心留一道弧形的捲瀏海。
    bangs(h,[(-5,70,-66,-21,1.25),(-8,63,-48,-14),(-8,62,-31,4),(19,62,56,-14,1.25),(22,68,64,-19)])
    h.lock([S(19,57,.012),S(20,36,.021),S(10,15,.025),S(-3,3,.027),S(-15,1,.022),S(-21,7,.015)],.016,n=11,peak=.32)
    wisps(h,[(22,43,46,-8),(-23,44,-50,-18)])
    temples(h,1.457,1.477,.009,.007)
    yield 't_wake',h

    h,b=pulled(103,-145,11)
    bun(h,b,.043)
    # 田佳禾。鏡框上是一排短短、微彎的眉上瀏海。
    fall(h,-6,[(-52,-9),(-38,6),(-22,9),(-9,11),(6,11),(20,10),(33,7),(46,1),(57,-16)],
         [15,17,17,15,18,16,16,18,16],.019,.67)
    temples(h,1.499,1.483,.009)
    specs(h,.035,.025,.0023,False)
    yield 't_reef',h

    h,b=pulled(104,-149,25)
    plait(h,b,[(-18,6,-30),(-35,-29,-73),(-42,-106,-83),(-39,-234,-71),(-22,-342,-86)],.021,10)
    # 顧言希。大偏分、人字編髮、右耳髮夾。
    fall(h,32,[(-64,-22),(-51,-17),(-39,-13),(-26,-9),(-14,1),(-3,15),(46,-8),(62,-21)],
         [20,24,24,17,14,14,22,19],.028)
    wisps(h,[(34,54,-45,-21),(34,56,-6,7),(33,56,62,-28)])
    temples(h,1.44,1.488,.013)
    clips(h,1,1,1)
    yield 't_sail',h

    h=bob(105,1.416,.017,.009,-.009)
    # 周恬。從中分兩側向外翻，保留細長鬢髮。
    curtains(h,1,[(21,3),(39,-7),(51,-21),(65,-29)],[(23,7),(37,-11),(54,-23),(67,-32)])
    wisps(h,[(-4,46,-10,7),(8,58,25,-3)])
    temples(h,1.386,1.394,.016)
    yield 't_rill',h

    h,b=pulled(106,174,23)
    plume(h,b,[(2,9,-27),(-8,-10,-68),(12,-99,-90),(12,-174,-87),(-2,-235,-66)],.028,.006,.009)
    # 楊汐。髮帶之上的髮束逆梳上揚，下面只落兩束。
    bangs(h,[(-45,54,-66,-21),(-36,49,-58,-10),(-31,53,-39,6,.66),(35,54,61,-18),(33,42,51,-11),(-20,60,20,6,.76)])
    forelock(h,-21,16,32,38,-.015)
    wrap(h,31,.012)
    yield 't_bank',h

    h,roots=double(107,120,33)
    for b,s in zip(roots,(1,-1)):
        plume(h,b,[(22*s,22,-11),(50*s,16,-31),(65*s,-39,-53),(60*s,-110,-51),(72*s,-151,-57)],
              .020,.009,.016,(28,29,30) if s>0 else (31,34,35))
    # 孟小滿。兩邊短捲尾，中間寬長一束，兩側挑空。
    sweep(h,4,[-18,-14,-7,3,-6,-17,-8,5,-4,-16,-21],.019)
    wisps(h,[(22,61,2,-22),(-19,63,-20,-7)])
    temples(h,1.48,1.495,.009)
    yield 't_pearl',h

    # 節拍音響
    h,b=pulled(111,115,41)
    bun(h,b,.038)
    # 岑之音。髮髻與長瀏海分在兩邊，額前留兩縷碎髮。
    fall(h,30,[(-64,-29),(-52,-23),(-35,-14),(-19,-7),(-3,7),(11,18),(43,-7),(54,-15),(68,-24)],
         [14,19,20,22,20,11,16,19,14],.025)
    wisps(h,[(22,53,-48,-26),(35,49,-4,-9),(37,54,44,-6)])
    temples(h,1.414,1.485,.012)
    bow(h,b+[.023,.007,.012],.79)
    yield 'r_tempo',h

    h=bob(112,1.493,-.009,.006,.008,.119)
    # 葉真。蓬鬆外翹的耳下短髮，粗髮帶壓住捲碎髮。
    sweep(h,-28,[-28,-15,1,6,9,4,-9,-16,-9,-6,-20],.022)
    bangs(h,[(-22,55,35,-19,.91,.033),(-41,53,-34,-6,.54,.028)],w=.017)
    wrap(h,34,.013)
    temples(h,1.466,1.454,.015,.018)
    yield 'r_brass',h

    h,roots=double(113,138,54)
    for b in roots: bun(h,b,.032)
    # 殷巧。雙丸子和半月短瀏海，兩邊延伸到眼角外緣。
    fall(h,0,[(-61,-27),(-48,-14),(-36,-6),(-22,1),(-7,4),(7,4),(21,2),(36,-6),(48,-12),(60,-24)],
         [14,17,19,18,17,18,18,19,18,15],.022,.75)
    temples(h,1.448,1.441,.011,.006)
    yield 'r_sync',h

    h,b=pulled(114,150,-7)
    plait(h,b,[(0,-18,-39),(-5,-61,-55),(-7,-150,-64),(-3,-242,-72),(-3,-353,-77)],.021,11)
    # 柳可欣。長辮鬆綁一側，另外一側向耳後梳。
    curtains(h,-22,[(36,2),(41,-6),(53,-14),(62,-28)],[(6,-8),(28,-4),(53,-23),(66,-24)],(12,24,21,16),.021)
    wisps(h,[(-19,54,3,-14),(-27,47,-34,-15)])
    temples(h,1.422,1.383,.016)
    yield 'r_echo',h

    h,b=pulled(115,-137,35)
    plume(h,b,[(-24,36,-24),(-61,27,-57),(-90,-41,-78),(-77,-163,-61),(-93,-246,-83)],.024,.013,.027)
    # 蔡南星。馬尾扎一側，一綹短瀏海翹起來。
    sweep(h,49,[-21,-14,-9,-12,-7,-11,-4,7,1,-15,-29],.0185,True)
    forelock(h,27,6,50,-24,.002)
    clips(h,1,-1,3)
    temples(h,1.45,1.435,.010)
    yield 'r_swing',h

    h=bob(116,1.511,.024,.010,0,.117)
    # 胡安玲。整道髮片斜向左眼外側，右側耳上削短。
    fall(h,43,[(-61,-32),(-46,-28),(-34,-16),(-21,-9),(-6,-2),(14,9),(39,8),(55,-11)],
         [21,24,25,23,22,19,17,17],.029,.33)
    rails(h,1)
    temples(h,1.480,0,.015)
    yield 'r_bass',h

    h,b=pulled(117,155,65)
    plume(h,b,[(4,29,-22),(11,23,-79),(3,-33,-116),(-26,-107,-138),(-37,-161,-141)],.022,.006,.022)
    # 林檬。短層次飛翹，髮結露出。
    bangs(h,[(-18,62,-61,-19,1.12),(2,65,-38,-6,1.28),(10,65,-20,-9),(14,64,-5,-16,1.3),
             (-2,60,10,-10),(-12,64,22,2),(12,60,39,-5,1.1),(12,69,53,-11),(35,63,64,-18)],w=.020)
    wisps(h,[(-9,54,12,-15),(-5,59,-38,-10)])
    bow(h,b+[.0,.009,.01],.86)
    temples(h,1.48,1.475,.010)
    yield 'r_click',h

    # 青岳林業
    h,b=pulled(121,158,2)
    plume(h,b,[(0,3,-33),(-12,-40,-65),(-36,-143,-66),(-29,-248,-57),(-27,-341,-48)],.022,.002,.004)
    # 杜映竹。平整低馬尾和細框眼鏡，眉骨外側一束長髮。
    fall(h,-25,[(-60,-19),(-48,-12),(-41,7),(9,19),(25,9),(39,-9),(53,-19),(66,-23)],
         [17,16,13,15,21,21,17,19],.020)
    wisps(h,[(-22,49,22,-3),(-29,47,-42,-8)])
    temples(h,1.48,1.475,.009)
    specs(h,.037,.021,.00195,True)
    yield 'p_stem',h

    h,b=pulled(122,-173,56)
    bun(h,b,.046)
    # 沈初陽。露眉、額頭及寬髮帶。短碎髮沿耳朵垂下。
    bangs(h,[(-34,58,-61,-23),(-32,57,-46,-4,.7),(-13,53,-18,7,.51),(21,59,49,-8,.7),(36,68,66,-24)],w=.016)
    wisps(h,[(24,57,38,1),(-16,56,-6,6)])
    wrap(h,33,.017)
    temples(h,0,1.489,.007)
    yield 'p_ridge',h

    h=bob(123,1.421,.019,.031,.004,.119)
    # 翁如月。微捲中長髮，長短不等的八字瀏海。
    curtains(h,-16,[(34,-9),(51,-18),(62,-22),(70,-33)],[(9,5),(20,-7),(43,-19),(59,-26)],(16,23,20,16),.027)
    wisps(h,[(-15,65,16,-11),(-20,62,-53,-23)])
    clips(h,-1,1)
    temples(h,1.425,1.39,.011)
    yield 'p_ash',h

    h,b=pulled(124,158,34)
    plait(h,b,[(8,9,-42),(14,-22,-72),(8,-110,-94),(1,-262,-84),(-18,-371,-85)],.023,12)
    # 簡若松。緊貼頭皮的小辮，前額只有幾縷鬆髮。
    rails(h,1,52)
    rails(h,-1,52)
    bangs(h,[(-4,56,-59,-9),(-37,52,-61,-23),(11,55,58,-19,.8),(10,52,48,-7,.6)],w=.014)
    wisps(h,[(17,48,26,0),(-30,48,-43,-5)])
    temples(h,1.503,0,.008)
    yield 'p_peak',h

    h,roots=double(125,145,-4)
    for b,s in zip(roots,(1,-1)):
        plait(h,b,[(s*19,-4,-22),(s*24,-58,-37),(s*21,-145,-59),(s*23,-241,-65)],
              .017,7,(28,29,30) if s>0 else (31,34,35))
    # 秦青禾。雙麻花辮，平瀏海在中線留一道短缺口。
    fall(h,0,[(-57,-24),(-43,-16),(-30,-10),(-18,-10),(-4,-5),(9,-9),(21,-9),(34,-11),(49,-18),(60,-26)],
         [16,17,17,18,13,19,16,19,17,16],.018,.78)
    temples(h,1.491,1.489,.011)
    yield 'p_leaf',h

    h=bob(126,1.477,.009,-.012,-.013,.124)
    # 彭若川。髮帶下偏分，髮尾折進耳後。
    fall(h,15,[(-62,-21),(-42,-14),(-29,-12),(-16,-3),(-2,5),(18,-8),(35,-11),(50,-15),(66,-23)],
         [17,25,19,17,15,16,24,19,14],.022,.14)
    wisps(h,[(3,49,-26,-14),(13,55,8,-11)])
    wrap(h,44,.008)
    temples(h,1.438,1.461,.015,-.003)
    yield 'p_grove',h

    h,b=pulled(127,121,15)
    plume(h,b,[(26,7,-17),(45,-29,-41),(46,-97,-58),(61,-163,-42)],.021,.009,.015)
    # 高妙。側低馬尾配長短交替的碎瀏海。
    sweep(h,-38,[-26,-12,-8,-14,-6,-14,-10,-4,-14,-19],.019,True)
    forelock(h,-17,5,42,23,.001)
    temples(h,1.462,1.48,.012,.010)
    clips(h,1,1)
    yield 'p_moss',h

    # 極光光電
    h=bob(131,1.466,.025,.029)
    # 何星辰。長偏分、鏡框和下巴長度的直切髮。
    fall(h,29,[(-65,-24),(-48,-16),(-36,-7),(-18,-3),(1,8),(13,12),(49,-9),(65,-22)],
         [18,24,24,22,18,15,20,20],.023,.43)
    wisps(h,[(31,58,-22,-10)])
    temples(h,1.438,1.410,.019)
    specs(h,.034,.028,.0026,False)
    yield 'f_lens',h

    h,b=pulled(132,138,46)
    plume(h,b,[(14,14,-26),(38,8,-69),(51,-45,-104),(40,-169,-126),(47,-311,-115)],.026,.005,.012)
    # 梁明夏。馬尾從右側露出，額前髮束往反方向推。
    fall(h,-18,[(-59,-29),(-45,-18),(-37,4),(-4,14),(23,-4),(42,-15),(56,-22),(68,-30)],
         [19,21,15,14,21,24,20,16],.030)
    wisps(h,[(-28,50,-40,-20),(-19,59,22,-12)])
    temples(h,1.39,1.425,.012,.009)
    clips(h,-1,-1,1)
    yield 'f_dawn',h

    h=bob(133,1.506,.010,-.004,.006,.12)
    # 邱霽。圓弧耳上短髮與參差瀏海。
    sweep(h,-8,[-22,-18,-5,-10,1,-7,4,-8,-4,-15,-21],.019,True)
    wisps(h,[(-8,58,-2,-13),(4,54,-23,-14)])
    clips(h,1,1,2)
    temples(h,1.49,1.484,.012,.008)
    yield 'f_arc',h

    h,b=pulled(134,166,56)
    plume(h,b,[(-6,21,-27),(-14,2,-74),(-22,-113,-101),(-15,-272,-81),(-10,-409,-82)],.024,.001,.005)
    # 宋羽白。挑高束髮，髮帶壓住額頭中央。
    bangs(h,[(-31,60,-64,-24),(-24,62,-53,-10),(-26,55,-41,-5,.7),
             (10,64,22,-14,1.27,.023),(2,54,42,-5),(13,63,56,-13),(17,63,68,-22)],w=.017)
    wisps(h,[(17,49,14,-16)])
    wrap(h,31,.010)
    temples(h,1.485,1.438,.012)
    yield 'f_glint',h

    h,roots=double(135,137,10)
    for b,s in zip(roots,(1,-1)):
        plume(h,b,[(s*18,12,-24),(s*36,-11,-56),(s*49,-126,-73),(s*41,-259,-70),(s*47,-306,-57)],
              .017,.011,.018,(28,29,30) if s>0 else (31,34,35))
    # 江雨桐。低雙馬尾，前面是對開的波浪弧。
    curtains(h,1,[(11,-3),(26,-10),(51,-20),(64,-33)],[(12,2),(25,-12),(51,-21),(65,-34)],(14,23,20,15),.029)
    wisps(h,[(8,54,22,-18),(-11,61,-23,-12)])
    temples(h,1.438,1.429,.012)
    yield 'f_prism',h

    h,b=pulled(136,-117,4)
    bun(h,b,.04)
    # 石沐光。低髻，額頭左長右短。
    fall(h,19,[(-56,-29),(-43,-22),(-34,-12),(-17,5),(-7,15),(34,4),(52,-14),(66,-24)],
         [20,22,19,18,13,19,22,20],.022)
    wisps(h,[(17,52,-9,-5),(28,57,38,-15)])
    temples(h,1.413,1.466,.015)
    clips(h,1,-1,2)
    yield 'f_halo',h

    h,b=pulled(137,-128,36)
    plait(h,b,[(-12,20,-32),(-22,9,-71),(-28,-76,-89),(-50,-170,-94)],.017,6)
    # 唐心。小辮高高紮起，輕薄碎髮露出眉尾。
    sweep(h,1,[-26,-18,-12,5,0,-14,-9,-13,-2,-7,-21,-24],.018)
    forelock(h,2,7,43,-32,-.004)
    temples(h,1.469,1.487,.009)
    bow(h,b+[-.008,.014,.012],.8)
    yield 'f_lux',h

def bake():
    import shade
    names=[]
    for name,h in styles():
        names.append(name)
        for guide in h.g:
            assert np.isfinite(guide['P']).all() and np.isfinite(guide['O']).all(), name
            x,y,z=guide['P'].T
            # A long fringe can touch an eyebrow. A comb strand must
            # never wrap across the face below the lower eyelid.
            assert not np.any((abs(x)<.078)&(y<1.565)&(z>.069)), name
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
