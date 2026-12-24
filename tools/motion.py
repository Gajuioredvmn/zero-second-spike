# Bake the motion clips into one compact file the game can play: assets/motion.json
# Sources: Meshy Text to Motion in mode "swift" (meshy/swift/*.bvh). Where one recording does not hold the whole movement, several are put together
# (an approach run, a jump, the wind-up and whip of an overhand throw), and the hitting arm is aimed at the two moments that matter: cocked, and at the ball.
# Every clip keeps the clock and the marks the game has always used for it, so the left number of each pair below is that clock, the right one the recording's time.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mbake import *
S = source; M = mirror
def on(m, pairs): return retime(m, pairs)
COCK = ((-.80, .22, -.56), (.22, .90, -.38)); TOP = (-.10, .95, .30); PALM = (0, -.35, .94)
def swing(m, c0, c1, c2, h0, h1, h2, h3, top=TOP):
    """The hitting arm (right; left-handers are mirrored by the game): cocked from c1 to c2, straight at the ball from h1 to h2."""
    m = aim(m, 'R', bump(m, c0, c1, c2, h1 - .045), *COCK); return aim(m, 'R', bump(m, h0, h1, h2, h3), top, None, PALM)
def build():
    C = {}; throw = M(S('sserve4'))                                   # wind-up .30-.75, whip .83-1.07, follow-through to 1.45
    # ----- attack: three steps and a jump off both feet -----
    legs = join(cut(S('spike5'), .5667, 1.4667), cut(S('spike4'), .4667, 1.90), .1333)                               # take-off 1.073, landing 1.543 on its own clock
    lo = on(legs, [(0, .053), (1.02, 1.073), (1.755, 1.543), (2.35, 2.14)]); th = on(throw, [(0, 0), (.60, .20), (1.02, .45), (1.30, .75), (1.515, 1.07), (1.755, 1.40), (2.35, 1.80)])
    t = clock(lo); sp = swing(torso(lo, th, ss(1.06, 1.24, t) * (1 - ss(1.74, 2.02, t))), 1.10, 1.28, 1.32, 1.34, 1.515, 1.53, 1.70)
    C['spike'] = (dict(t=(0, 2.35), path=.16, air=(1.02, 1.755), ah=.27, keeppath=1, m=dict(tk=1.02, arm=1.30, hit=1.515, ld=1.755)), sp)
    # ----- the same swing out of a running jump off one foot -----
    lo = on(S('spike5'), [(.95, .683), (1.82, 1.553), (2.57, 2.06), (3.2, 2.69)]); th = on(throw, [(.95, 0), (1.5, .25), (1.82, .45), (2.16, .75), (2.265, 1.07), (2.57, 1.40), (3.2, 1.9)])
    t = clock(lo); sh = swing(torso(lo, th, ss(1.84, 2.06, t) * (1 - ss(2.56, 2.8, t))), 1.90, 2.13, 2.18, 2.19, 2.265, 2.28, 2.45)
    C['slidehit'] = (dict(t=(.95, 3.2), path=.16, air=(1.82, 2.57), ah=.31, keeppath=1, m=dict(tk=1.82, arm=2.16, hit=2.265, ld=2.57)), sh)
    # ----- jump serve: she stands, throws the ball up, two steps, jump -----
    legs = join(join(cut(S('spike4'), 0, .30), cut(S('spike5'), .9333, 1.4667), .1667), cut(S('spike4'), .4667, 1.90), .1333)   # take-off .873, landing 1.343
    lo = on(legs, [(.10, 0), (.80, .17), (1.47, .873), (2.06, 1.343), (2.75, 2.033)]); th = on(throw, [(.10, 0), (.80, .20), (1.47, .45), (1.62, .75), (1.785, 1.07), (2.06, 1.40), (2.75, 1.8)])
    t = clock(lo); js = swing(torso(lo, th, ss(1.38, 1.56, t) * (1 - ss(2.05, 2.30, t))), 1.45, 1.60, 1.64, 1.66, 1.785, 1.80, 1.96)
    C['jserve'] = (dict(t=(.10, 2.75), path=.16, air=(1.47, 2.06), ah=.27, keeppath=1, m=dict(rel=.80, tk=1.47, arm=1.62, hit=1.785, ld=2.06)), js)
    # ----- standing serve: the throw itself -----
    sv = swing(on(throw, [(0, 0), (.76, .40), (1.26, .75), (1.50, 1.07), (2.45, 2.02)]), .95, 1.22, 1.28, 1.30, 1.50, 1.52, 1.70, (-.10, .93, .36))
    C['sserve'] = (dict(t=(0, 2.45), path=.20, m=dict(rel=.76, arm=1.26, hit=1.50)), sv)
    # ----- setting -----
    C['set'] = (dict(t=(.45, 1.75), path=0, ref=1.12, m=dict(hit=1.115, up=1.30, ld=1.56)), on(S('set'), [(.45, .08), (1.115, .75), (1.30, .94), (1.56, 1.17), (1.75, 1.36)]))
    lo = on(S('setj'), [(1.45, .28), (1.9, .73), (2.31, .97), (2.80, 1.43), (3.15, 1.78)]); up = on(S('setj'), [(1.45, .28), (1.9, .66), (2.31, .86), (2.53, .96), (2.72, 1.13), (2.80, 1.25), (3.15, 1.70)])
    C['setj'] = (dict(t=(1.45, 3.15), path=.18, air=(2.31, 2.80), m=dict(low=1.9, tk=2.31, hit=2.53, ld=2.80)), compose(lo, up, 1.))
    C['setb'] = (dict(t=(3.05, 4.55), path=0, ref=3.66, m=dict(hit=3.66, up=3.85)), on(S('setb'), [(3.05, .72), (3.66, 1.33), (3.85, 1.52), (4.55, 2.2)]))
    lo = on(S('setlow'), [(6.5, .75), (7.2, 1.45), (7.78, 1.90), (8.05, 2.15), (8.45, 2.55)]); up = on(S('set'), [(6.5, .20), (7.2, .55), (7.78, .76), (8.05, .95), (8.45, 1.05)])
    C['setlow'] = (dict(t=(6.5, 8.45), path=0, ref=7.78, m=dict(low=7.2, hit=7.78, up=8.05)), compose(lo, up, 1.))
    # ----- passing: down into the knees with straight arms, and up through the ball -----
    ps = join(cut(S('pass3'), 0, .4667), cut(S('pass3'), 1.60, 2.9), .1)                                           # second part: recording time - 1.2
    C['pass'] = (dict(t=(.10, 2.05), path=0, ref=1.12, m=dict(low=.95, hit=1.13, up=1.55)), on(ps, [(.10, 0), (.60, .10), (.95, .44), (1.13, .60), (1.55, 1.0), (2.05, 1.5)]))
    C['stepin'] = (dict(t=(.25, 2.55), path=0, ref=.5, m=dict(low=.85, hit=1.15, up=1.55)), on(M(ps), [(.25, 0), (.85, .40), (1.15, .55), (1.55, .95), (2.55, 1.5)]))
    C['lunge'] = (dict(t=(1.95, 5.1), path=0, ref=2.05, m=dict(go=2.05, low=2.55, hit=3.60, up=4.4)), on(S('pass3'), [(1.95, .15), (2.05, .22), (2.55, .80), (3.60, 1.15), (4.4, 1.95), (5.1, 2.65)]))
    C['over2'] = (dict(t=(8.4, 9.95), path=0, ref=9.43, m=dict(hit=9.43, up=9.62)), on(S('over2'), [(8.4, .2), (9.43, 1.23), (9.62, 1.42), (9.95, 1.75)]))
    # ----- block -----
    C['block'] = (dict(t=(.45, 2.05), path=0, ref=1.33, air=(1.095, 1.625), m=dict(low=.84, tk=1.095, top=1.35, ld=1.625)), on(S('block2'), [(.45, 1.41), (.84, 1.80), (1.095, 2.03), (1.35, 2.27), (1.625, 2.55), (2.05, 2.97)]))
    # ----- on the floor -----
    C['dive'] = (dict(t=(.70, 3.46), path=.10, floor=1, m=dict(go=1.17, hit=1.385, slide=2.0, push=2.62)), on(S('dive3'), [(.70, .37), (1.17, .84), (1.385, 1.055), (2.0, 1.40), (2.62, 1.45), (3.46, .61)]))
    C['slide'] = (dict(t=(0, 1.5333), path=.10, floor=2, keeppath=1, cu=.25, m=dict(go=.12, hit=.42, up=.95)), on(S('dive3'), [(0, .62), (.12, .74), (.42, 1.06), (.762, 1.38), (.95, 1.20), (1.5333, .62)]))
    C['roll'] = (dict(t=(0, 1.6667), path=.10, floor=2, keeppath=1, cu=.3, m=dict(go=.05, hit=.27, over=.75, up=1.2)), on(S('roll'), [(0, .55), (.05, .60), (.27, .85), (.75, 1.25), (1.2, 1.85), (1.6667, 2.30)]))
    C['sit'] = (dict(t=(.15, 1.6), path=.12, floor=2, cu=.2, m=dict(hit=.33, sit=.97)), on(S('sit'), [(.15, .57), (.33, .75), (.97, 1.45), (1.6, 2.1)]))
    C['getup'] = (dict(t=(.15, 1.95), path=.12, floor=2, cu=.25, m=dict(up=1.5)), on(S('getup'), [(.15, 1.05), (1.5, 2.62), (1.95, 2.95)]))
    # ----- waiting and moving -----
    C['ready'] = (dict(t=(.2, 3.9), path=0, fps=15, loop=.45), S('ready'))
    C['blkready'] = (dict(t=(.3, 3.35), path=0, fps=15, loop=.45), S('blkready'))
    C['run'] = (dict(t=(2.474, 3.074), path=9, cyc=1, cf=.10, cu=.55), S('run'))
    C['walk'] = (dict(t=(1.843, 2.843), path=9, cyc=1, cf=.12), S('walk'))
    C['skip'] = (dict(t=(1.757, 2.690), path=9, cyc=1, cf=.12), S('skip'))
    C['shuffle'] = (dict(t=(2.0, 3.1), path=9, cyc=1, cf=.12), M(S('shuffle')))
    return C

# ---------- between the rallies: standing, bouncing, cheering ----------
# No recording of a cheer was made with "swift": these eighteen are stand-ins put together from what there is. Each keeps the length, the frame rate and the key moments
# of the clip whose name it carries (the game plays some of them from and to fixed times), but they are plainer than a recorded cheer: see GAPS.md.
ST = lambda: S('block2')                                             # she simply stands for the first 1.4 s of this recording, then jumps: knees 1.80, off 2.07, top 2.27, down 2.53
def stand(T, a=.10, b=1.30): return on(ST(), [(0, a), (T / 2, b), (T, a)])            # forth and back, slowly: breathing
def bob(T, per, deep=1.68, top=1.45):                                # the knees give and stretch (the first part of the crouch), again and again
    P = []; t = 0
    while t < T - 1e-6: P += [(t, top), (min(T, t + per / 2), deep)]; t += per
    return on(ST(), P + [(T + 1e-3, top)] if P[-1][0] < T else P)
def piece(src, pairs): m = on(S(src) if isinstance(src, str) else src, pairs); return m
def seq(parts, fade=.28):
    m = parts[0]
    for q in parts[1:]: m = join(m, q, fade)
    return m
def jump2(lead, low, off, top, down, end):                           # the block jump on a new clock (seconds from the start of the piece)
    return on(ST(), [(0, 1.80 - min(lead, .45) / .45 * .45), (low, 1.80), (off, 2.07), (top, 2.27), (down, 2.53), (end, 2.97)])
def both(m, g, upper, fore=None, hand=None):                         # the same for both arms (the left one mirrored)
    mx = lambda v: None if v is None else (-v[0], v[1], v[2]); m = aim(m, 'R', g, upper, fore, hand); return aim(m, 'L', g, mx(upper), mx(fore), mx(hand))
FISTS = ((-.28, -.80, .42), (.12, .80, .58)); VEE = ((-.56, .80, .12), None); UP1 = ((-.13, .98, .12), None); BICEPS = ((-.97, .16, .02), (.28, .95, .08))
REST = ((-.17, -.98, .05), (-.06, -.97, .22)); KNEES = ((-.10, -.97, .22), (-.05, -.99, .10)); RING = ((-.50, .86, .06), (.55, .83, .06)); FWD = ((-.14, .06, .98), None); WAG = ((-.30, -.52, .78), (.06, .90, .42)); HEAD = ((-.62, .70, .32), (.70, .56, -.36))
def emotes():
    C = {}
    def put(name, D, m, fps=30, **k): C[name] = (dict(t=(0, D), path=0, fps=fps, **k), m)
    put('idle2', 9.9167, stand(9.9167 + .1), 12, cu=.35, loop=.5)
    put('idle1', 1.8267, on(S('setj'), [(0, .02), (.9133, .45), (1.9, .02)]), 15, cu=.4, loop=.3)
    m = on(S('ready'), [(0, .60), (.875, 1.30), (1.8, .60)]); put('breath', 1.75, both(m, np.ones(m['n']), *KNEES, (0, 0, -1)), 15, cu=.3, loop=.35)                # bent over, hands on her knees
    put('bounce', 6.2667, bob(6.4, 1.0444, 1.66), 20, cu=.7, loop=.25)
    m = bob(1.6, .7333, 1.72); t = clock(m); put('cheer2', 1.4667, both(m, .78 + .22 * np.cos(t * 2 * np.pi / .7333), *FISTS), 30, cu=.95, loop=.2)
    m = on(ST(), [(0, 1.45), (.20, 1.74), (.50, 1.42), (1.10, 1.50), (1.9, 1.45)]); put('cheer4', 1.8267, both(m, bump(m, .16, .50, .82, 1.15), *VEE), 30, cu=.25, loop=.2)   # both feet stay on the floor (the game plays this one with planted feet): a dip, and both arms go up
    m = on(ST(), [(0, 1.35), (.45, 1.80), (.72, 2.07), (.90, 2.27), (1.10, 2.53), (1.5, 2.90), (1.9, 2.97)]); put('hop', 1.9, both(m, bump(m, 1.14, 1.50, 9, 9.1), *REST), 30, cu=.9, air=(.67, 1.13), ah=.14)   # 29 cm high, top at .90: that is the moment two players slap hands
    m = on(ST(), [(0, 1.25), (.55, 1.80), (1.55, 1.86), (1.97, 2.07), (2.16, 2.27), (2.42, 2.53), (3.2, 2.97)]); put('joy', 3.2, both(m, bump(m, .20, .55, 1.62, 1.92), *FISTS), 30, fist=.98)
    # arms up and a jump, arms up again, a second jump with one arm
    m = seq([bob(1.1, 1.1, 1.62), jump2(.3, .30, .56, .78, 1.02, 1.5), bob(2.0, 1.0, 1.64), on(S('block3'), [(0, .25), (.30, .57), (.58, .87), (.80, 1.07), (1.04, 1.33), (1.9, 2.2)])], .3); t = clock(m)
    put('cheer1', 6.2, both(m, bump(m, .25, .75, 1.05, 1.3) + bump(m, 2.75, 3.15, 4.2, 4.55), *VEE), 20, cu=.75)
    # four jumps, each with other arms
    m = seq([stand(1.5, .2, .9), jump2(.3, .28, .54, .76, 1.0, 1.6), on(S('spike4'), [(0, .15), (.35, .50), (.62, .80), (.80, .97), (1.0, 1.17), (1.7, 1.9)]), jump2(.3, .28, .54, .76, 1.0, 1.6), on(S('block3'), [(0, .25), (.30, .57), (.58, .87), (.80, 1.07), (1.04, 1.33), (1.7, 2.1)]), jump2(.3, .28, .54, .76, 1.0, 1.7), stand(1.3, .3, .8)], .3)
    put('cheer3', 9.25, m, 20, cu=.7)
    # fists, a jump, then one arm straight up from 3.4 to 4.5 (she calls for the ball with exactly that part), a jump with the other arm, and down
    m = seq([bob(1.4, .7, 1.66), jump2(.3, .28, .54, .76, 1.0, 1.45), bob(2.9, .9667, 1.60), on(S('block3'), [(0, .25), (.30, .57), (.58, .87), (.80, 1.07), (1.04, 1.33), (1.8, 2.2)]), bob(2.3, 1.15, 1.60)], .3); t = clock(m)
    m = both(m, bump(m, .10, .40, 1.15, 1.45), *FISTS); put('excited', 8.9, aim(m, 'R', bump(m, 3.10, 3.42, 4.50, 4.90), *UP1, (0, 0, 1)), 20, cu=.85)
    m = bob(5.9, .9833, 1.60); m = both(m, bump(m, 1.0, 1.3, 2.9, 3.3) * (.8 + .2 * np.cos(clock(m) * 2 * np.pi / .49)), *FISTS); put('rally', 5.7, both(m, bump(m, 3.45, 3.84, 4.85, 5.3), *VEE), 20, cu=.25)
    m = stand(4.8); put('heart', 4.7, both(m, bump(m, .35, .80, 4.0, 4.45), *RING, (0, -1, .2)), 20, cu=.35)
    m = on(ST(), [(0, 1.30), (.45, 1.52), (1.5, 1.50), (1.9, 1.32)]); put('muscle', 1.9, both(m, bump(m, .22, .62, 1.46, 1.82), *BICEPS, (0, 0, -1)), 30, cu=.98)
    m = stand(3.0); put('thumb', 2.95, aim(m, 'R', bump(m, .30, .62, 2.25, 2.7), *FWD, (1, 0, 0)), 20, cu=.9)
    m = stand(2.6); put('wag', 2.55, aim(m, 'R', bump(m, .22, .5, 2.0, 2.35), *WAG, (0, 0, 1)), 20, cu=.15)
    m = stand(3.8, .1, .9); put('ouch', 3.6667, both(m, np.ones(m['n']), *HEAD, (0, -1, 0)), 15, cu=.3, loop=.2)
    m = seq([on(ST(), [(0, .2), (.5, .6)]), on(S('ready'), [(0, .5), (3.0, 2.6)]), on(ST(), [(0, .6), (1.2, 1.3)])], .42); put('sad', 3.95, both(m, bump(m, .25, .7, 2.85, 3.3), *KNEES, (0, 0, -1)), 15)
    return C
if __name__ == '__main__':
    # usage: motion.py [out.json]   (default: assets/motion.json of the game)
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(GAME, 'assets', 'motion.json'); clips = {}; C = build(); C.update(emotes())
    for k, (c, src) in C.items(): raw, head, info = bake(k, c, src); clips[k] = (raw, head); print(info)
    print('bytes', write(clips, out), 'clips', len(clips))
