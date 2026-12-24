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
    # The new recording turns a full circle in flight. Keep the approach only.
    approach = on(S('league_spike'), [(0,.22), (.62,.89), (1.02,1.32), (2.35,2.9)])
    sp = blend(sp, approach, .53 * bump(sp, 0,.19,.63,.99))
    C['spike'] = (dict(t=(0, 2.35), path=.16, air=(1.02, 1.755), ah=.27, keeppath=1, m=dict(tk=1.02, arm=1.30, hit=1.515, ld=1.755)), sp)
    # ----- the same swing out of a running jump off one foot -----
    lo = on(S('spike5'), [(.95, .683), (1.82, 1.553), (2.57, 2.06), (3.2, 2.69)]); th = on(throw, [(.95, 0), (1.5, .25), (1.82, .45), (2.16, .75), (2.265, 1.07), (2.57, 1.40), (3.2, 1.9)])
    t = clock(lo); sh = swing(torso(lo, th, ss(1.84, 2.06, t) * (1 - ss(2.56, 2.8, t))), 1.90, 2.13, 2.18, 2.19, 2.265, 2.28, 2.45)
    # Use the running wind-up, not the generated split kick.
    runup = on(S('league_slidehit'), [(.95,.21), (1.64,1.01), (1.82,1.25), (3.2,2.9)])
    sh = blend(sh, runup, .46 * bump(sh,.95,1.12,1.58,1.81))
    C['slidehit'] = (dict(t=(.95, 3.2), path=.16, air=(1.82, 2.57), ah=.31, keeppath=1, m=dict(tk=1.82, arm=2.16, hit=2.265, ld=2.57)), sh)
    # ----- jump serve: she stands, throws the ball up, two steps, jump -----
    legs = join(join(cut(S('spike4'), 0, .30), cut(S('spike5'), .9333, 1.4667), .1667), cut(S('spike4'), .4667, 1.90), .1333)   # take-off .873, landing 1.343
    lo = on(legs, [(.10, 0), (.80, .17), (1.47, .873), (2.06, 1.343), (2.75, 2.033)]); th = on(throw, [(.10, 0), (.80, .20), (1.47, .45), (1.62, .75), (1.785, 1.07), (2.06, 1.40), (2.75, 1.8)])
    t = clock(lo); js = swing(torso(lo, th, ss(1.38, 1.56, t) * (1 - ss(2.05, 2.30, t))), 1.45, 1.60, 1.64, 1.66, 1.785, 1.80, 1.96)
    approach = on(S('league_jserve'), [(.10,.12), (.8,.73), (1.47,1.58), (1.785,1.88), (2.75,2.92)])
    # Keep the ball release and two-foot takeoff locked to the simulation.
    js = blend(js, approach, .72 * bump(js,.12,.46,1.18,1.47))
    C['jserve'] = (dict(t=(.10, 2.75), path=.16, air=(1.47, 2.06), ah=.27, keeppath=1, m=dict(rel=.80, tk=1.47, arm=1.62, hit=1.785, ld=2.06)), js)
    # ----- standing serve: the throw itself -----
    sv = swing(on(throw, [(0, 0), (.76, .40), (1.26, .75), (1.50, 1.07), (2.45, 2.02)]), .95, 1.22, 1.28, 1.30, 1.50, 1.52, 1.70, (-.10, .93, .36))
    # This recording strikes left-handed. Mirror it before applying the game's handedness.
    serve = on(M(S('league_sserve')), [(0,0), (.76,.74), (1.26,1.07), (1.50,1.27), (1.90,1.65), (2.45,2.8)])
    sv = swing(blend(sv, serve, .75 * bump(sv,.08,.5,1.92,2.45)), .95,1.22,1.28,1.30,1.50,1.52,1.7, (-.10,.93,.36))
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
    # Transfer only the feet and weight shift; pass3 has the straight elbows.
    def legs_of(key, pairs, weight):
        cfg, base = C[key]
        steps = on(S('league_' + key), pairs)
        lo = blend(base, steps, np.full(base['n'], weight))
        C[key] = (cfg, compose(lo, base, 1.))
    legs_of('stepin', [(.25,.10), (.85,.6), (1.15,.9), (1.55,1.33), (2.55,2.42)], .73)
    legs_of('lunge', [(1.95,.2),(2.55,.66),(3.6,1.28),(4.4,1.63),(5.1,1.94)], .42)
    cfg, base = C['over2']
    raised = on(S('league_over2'), [(8.4,.02),(9.03,.29),(9.43,.63),(9.62,.78),(9.95,1.14)])
    C['over2'] = (cfg, blend(base, raised, .82 * bump(base,8.4,8.9,9.71,9.95)))
    # ----- block -----
    C['block'] = (dict(t=(.45, 2.05), path=0, ref=1.33, air=(1.095, 1.625), m=dict(low=.84, tk=1.095, top=1.35, ld=1.625)), on(S('block2'), [(.45, 1.41), (.84, 1.80), (1.095, 2.03), (1.35, 2.27), (1.625, 2.55), (2.05, 2.97)]))
    # ----- on the floor -----
    C['dive'] = (dict(t=(.70, 3.46), path=.10, floor=1, m=dict(go=1.17, hit=1.385, slide=2.0, push=2.62)), on(S('dive3'), [(.70, .37), (1.17, .84), (1.385, 1.055), (2.0, 1.40), (2.62, 1.45), (3.46, 1.45)]))
    cfg, prone = C['dive']
    rise = on(S('league_dive'), [(.70,0),(2.0,.87),(2.62,1.75),(3.06,2.68),(3.46,3.25)])
    # Align the two local origins before blending to avoid a backward slide.
    shift = (prone['mid'] - rise['mid'])[int(2.3 * rise['fps'])] * [1,0,1]
    rise['mid'] += shift
    rise['P'] += shift
    C['dive'] = (cfg, blend(prone, rise, ss(2.,2.66,clock(prone))))
    C['slide'] = (dict(t=(0, 1.5333), path=.10, floor=2, keeppath=1, cu=.25, m=dict(go=.12, hit=.42, up=.95)), on(S('dive3'), [(0, .62), (.12, .74), (.42, 1.06), (.762, 1.38), (.95, 1.20), (1.5333, .62)]))
    cfg, reach = C['slide']
    knee = on(S('league_slide'), [(0,.31),(.12,.47),(.42,.89),(.95,1.22),(1.5333,1.91)])
    # Keep the reaching shoulder ahead of the ball at .42, use the new knee plant underneath.
    C['slide'] = (cfg, compose(knee, reach, bump(knee,0,.20,.5,.93)))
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
def both(m, g, upper, fore=None, hand=None):                         # the same for both arms (the left one mirrored)
    mx = lambda v: None if v is None else (-v[0], v[1], v[2]); m = aim(m, 'R', g, upper, fore, hand); return aim(m, 'L', g, mx(upper), mx(fore), mx(hand))
FISTS = ((-.28, -.80, .42), (.12, .80, .58)); VEE = ((-.56, .80, .12), None); UP1 = ((-.13, .98, .12), None); BICEPS = ((-.97, .16, .02), (.28, .95, .08))
REST = ((-.17, -.98, .05), (-.06, -.97, .22)); KNEES = ((-.10, -.97, .22), (-.05, -.99, .10)); RING = ((-.50, .86, .06), (.55, .83, .06)); FWD = ((-.14, .06, .98), None); WAG = ((-.30, -.52, .78), (.06, .90, .42)); HEAD = ((-.62, .70, .32), (.70, .56, -.36))
# League recordings. The game owns the clocks and all hand contacts.
def league(name, end, *marks, mirror_arm=False):
    m = S('league_' + name)
    if mirror_arm: m = M(m)
    return on(m, [(0, 0), *marks, (end, m['dur'])])

def jumps(m, beats):
    """Keep the recorded upper body. Sample takeoff and landing from block2,
    correcting the height relative to the lower toe for each flight."""
    t = clock(m)
    for off, apex, down, h in beats:
        lead = min(.25, (down - off) * .48)
        a, b = off - lead, down + lead
        large = h >= .20
        dip = 1.80 if large else 1.62
        legs = on(S('block2'), [(0, 1.35), (a, 1.42), (off - lead * .62, dip),
                   (off, 2.07), (apex, 2.27), (down, 2.53), (down + lead * .58, 2.69), (b, 2.95), (t[-1], 3.0)])
        # Replace the recorded flight arc, never add a second jump to it.
        phase = np.where(t < apex, (t - apex) / (apex - off), (t - apex) / (down - apex))
        lift = (h - .045) * np.maximum(0, 1 - phase**2) + .020 - legs['P'][:, [23, 27], 1].min(1)
        legs['mid'][:, 1] += lift
        legs['P'][:, :, 1] += lift[:, None]
        m = blend(m, compose(legs, m, 1.), bump(m, a, off - .055, down + .055, b))
    return m

def emotes():
    C = {}
    def put(name, D, m, fps=30, **k): C[name] = (dict(t=(0, D), path=0, fps=fps, **k), m)
    put('idle2', 9.9167, league('idle2', 9.9167), 12, cu=.35, loop=.5)
    put('idle1', 1.8267, league('idle1', 1.8267), 15, cu=.4, loop=.3)
    put('breath', 1.75, league('breath', 1.75), 15, cu=.25, loop=.35)
    put('bounce', 6.2667, league('bounce', 6.2667), 20, cu=.28, loop=.25)
    # Start after the hands have come together. The palm targets in anim.js
    # keep the claps synchronized even on players with longer forearms.
    m = on(S('league_cheer2'), [(0, .63), (1.5, 1.93)])
    put('cheer2', 1.4667, m, 30, cu=.06, loop=.2)
    m = league('cheer4', 1.8267, (.4, .57), (.8, .97), (1.42, 1.54))
    put('cheer4', 1.8267, m, 30, cu=.12, loop=.2)
    m = league('hop', 1.9, (.46, .4), (.90, .87), (1.3, 1.44))
    put('hop', 1.9, jumps(m, [(.68, .90, 1.14, .28)]), cu=.08)
    m = league('joy', 3.2, (.77, .49), (1.63, .57), (2.13, .83), (2.39, 1.76))
    crouch = on(S('block2'), [(0,1.32),(.77,1.81),(1.55,1.74),(1.97,2.07),(3.2,2.97)])
    m = blend(m, compose(crouch, m, 1.), bump(m,.10,.63,1.56,1.95))
    m = both(m, bump(m, .2, .55, 1.62, 1.93), *FISTS)
    m = both(m, bump(m, 1.76, 2.04, 2.34, 2.7), *VEE)
    put('joy', 3.2, jumps(m, [(1.97, 2.13, 2.33, .13)]), fist=.98)
    m = league('cheer1', 6.2, (.44, 1.19), (2.78, 3.65), (4.8, 4.87))
    # Suppress extra random hops after the six timed beats.
    m = compose(on(S('league_idle2'), [(0,0),(6.2,6.2)]), m, 1.)
    m = both(m, bump(m, .18, .48, 2.78, 3.4) * .8, *VEE)
    m = aim(m, 'R', bump(m, 2.7, 3.1, 4.8, 5.35), *UP1)
    put('cheer1', 6.2, jumps(m, [(p-.13, p, p+.13, .08) for p in np.arange(6)*.39+.62]), 20, cu=.25)
    m = league('cheer3', 9.25, (.72, 1.10), (1.5, 2.4), (4.62, 6.97))
    put('cheer3', 9.25, jumps(m, [(.47,.72,.97,.30), (1.27,1.50,1.73,.26), (4.37,4.62,4.87,.30)]), 20, cu=.55)
    m = league('excited', 8.9, (3.42, 3.6), (4.50, 4.92))
    m = aim(m, 'R', bump(m, 3.10, 3.42, 4.50, 4.90), *UP1, (0, 0, 1))
    put('excited', 8.9, jumps(m, [(p-.17, p, p+.17, h) for p,h in zip(
        np.arange(7)*.48+.56, [.12,.16,.13,.19,.11,.15,.18])]), 20, cu=.12)
    m = league('rally', 5.7, (3.12, .32), (3.84, .83), (4.85, 3.45))
    m = both(m, bump(m, 3.32, 3.84, 4.85, 5.42) * .68, *VEE)
    put('rally', 5.7, m, 20, cu=.1)
    m = league('heart', 4.7, (.8, .96), (4., 3.55))
    put('heart', 4.7, both(m, bump(m, .40, .8, 4., 4.42), (-.74,.66,.06), (.90,.43,.04), (0,-1,.2)), 20, cu=.12)
    m = league('muscle', 1.9, (.64, .83), (1.44, 1.37))
    put('muscle', 1.9, both(m, bump(m, .24,.64,1.44,1.82), *BICEPS, (0,0,-1)), cu=.98)
    m = league('thumb', 2.95, (.5,.60), (2.25,1.52), mirror_arm=True)
    put('thumb', 2.95, aim(m, 'R', bump(m,.24,.5,2.25,2.68), *FWD, (1,0,0)), 20, cu=.18)
    m = league('wag', 2.55, (.5,.65), (2.,2.2))
    put('wag', 2.55, aim(m, 'R', bump(m,.22,.5,2.,2.35), *WAG, (0,0,1)), 20, cu=.15)
    m = on(S('league_ouch'), [(0,.66), (3.67,2.90)])
    put('ouch', 3.6667, both(m, np.ones(m['n']), *HEAD, (0,-1,0)), 15, cu=.28, loop=.2)
    m = league('sad', 3.95, (.62,.64), (2.77,2.85))
    put('sad', 3.95, both(m, bump(m,.2,.62,2.77,3.45), *KNEES, (0,0,-1)), 15, cu=.3)
    for name in ('hop','joy','cheer1','cheer3','excited'):
        C[name][0]['ease'] = 'jump'
    for name in ('muscle','thumb','wag','heart','rally'):
        C[name][0]['ease'] = 'arms'
    return C
if __name__ == '__main__':
    # usage: motion.py [out.json]   (default: assets/motion.json of the game)
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(GAME, 'assets', 'motion.json'); clips = {}; C = build(); C.update(emotes())
    for k, (c, src) in C.items(): raw, head, info = bake(k, c, src); clips[k] = (raw, head); print(info)
    print('bytes', write(clips, out), 'clips', len(clips))
