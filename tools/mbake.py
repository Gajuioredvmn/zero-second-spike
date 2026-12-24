# Baking of motion sources into the game's compact clips: shared by every motion table.
# A source is a recording on its own skeleton (Meshy Text to Motion "swift": BVH). A clip is a window of one source, or of several put together,
# on the canonical T-pose skeleton, facing +z, root motion removed, hips height in leg lengths, jump height removed (the match logic owns the jump).
import sys, os, json, base64, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE); from motionlib import *; from bvhlib import loadbvh
G = 9.81; D2 = np.pi / 180
SW = os.path.join(ROOT, 'meshy', 'swift') + os.sep                                  # the recordings
GAME = os.path.join(ROOT, 'game') if os.path.isdir(os.path.join(ROOT, 'game', 'assets')) else ROOT   # in the repository the game is the root folder
MAIN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 20, 21, 22, 23, 24, 25, 26, 27]
SWAP = [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18, 19, 6, 7, 8, 9, 10, 11, 12, 24, 25, 26, 27, 20, 21, 22, 23]
UPPER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]

def gauss(x, s):
    if s <= 0: return x
    r = int(np.ceil(s * 3)); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); p = np.pad(x, ((r, r), (0, 0)), 'edge')
    a = 2 * x[:1] - x[1:r + 1][::-1] if len(x) > r else p[:r]; b = 2 * x[-1:] - x[-r - 1:-1][::-1] if len(x) > r else p[-r:]
    p = np.concatenate([a, x, b]); return np.stack([np.convolve(p[:, i], k, 'valid') for i in range(x.shape[1])], 1)
def sl(a, b, t):  # nlerp
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); return qn(a * (1 - t) + b * t)
def sample(X, i, quat):
    a = np.clip(np.floor(i).astype(int), 0, len(X) - 1); b = np.clip(a + 1, 0, len(X) - 1); f = (i - a)
    f = f.reshape((-1,) + (1,) * (X.ndim - 1)); return sl(X[a], X[b], f) if quat else X[a] * (1 - f) + X[b] * f

_cache = {}
def source(n):
    """A swift recording by name, with what the baker needs to know about its feet."""
    if n in _cache: return _cache[n]
    m = loadbvh(SW + n + '.bvh'); P = m['P']; toe = P[:, [23, 27], 1]; fl = np.percentile(toe.min(1), 10); on = toe < fl + .012
    ank = P[:, [22, 26], 1][on]; m['ank'] = .051; m['fl'] = .020; m['name'] = n; _cache[n] = m; return m
def mirror(m):
    """The same movement done the other way round (left and right exchanged)."""
    o = dict(m); W = m['W'][:, SWAP].copy(); W[..., 1] *= -1; W[..., 2] *= -1; P = m['P'][:, SWAP].copy(); P[..., 0] *= -1; mid = m['mid'].copy(); mid[:, 0] *= -1
    o.update(W=W, P=P, mid=mid, name=m.get('name', '') + '~'); return o
def cut(m, a, b):
    i0, i1 = int(round(a * m['fps'])), int(round(b * m['fps'])) + 1; o = dict(m); o.update(W=m['W'][i0:i1].copy(), P=m['P'][i0:i1].copy(), mid=m['mid'][i0:i1].copy(), n=i1 - i0); return o
def retime(m, pairs, fps=None):
    """pairs: [(new time, old time), ...] -> the same source played on a new clock."""
    fps = fps or m['fps']; A = np.array(pairs, float); T = A[-1, 0]; t = np.arange(int(round(T * fps)) + 1) / fps; ii = np.interp(t, A[:, 0], A[:, 1]) * m['fps']
    o = dict(m); o.update(W=sample(m['W'], ii, True), P=sample(m['P'], ii, False), mid=sample(m['mid'], ii, False), n=len(t), fps=fps); return o
def fkfix(m):
    """After rotations were changed, put the joints of arms, spine and head back where the rotations say (positions are only used for checks)."""
    P = m['P'].copy(); R = m['R']; W = m['W']
    for b in range(1, 28):
        if b in UPPER: P[:, b] = P[:, PAR[b]] + qr(W[:, PAR[b]], np.broadcast_to(_dirfix(m, b), (len(W), 3)))
    o = dict(m); o['P'] = P; return o
def _dirfix(m, b):  # the rest offset of bone b from its parent, in the canonical frame of the parent
    return m['R'][b] - m['R'][PAR[b]]
def compose(lo, up, w):
    """Legs and hips of one recording, everything above the hips of another (both already on the same clock). w: 0..1 per frame, how much of 'up' is taken."""
    n = min(lo['n'], up['n']); W = lo['W'][:n].copy(); w = np.broadcast_to(np.asarray(w, float), (n,)) if np.ndim(w) == 0 else np.asarray(w, float)[:n]
    for b in UPPER:
        rel = qm(qc(up['W'][:n, 0]), up['W'][:n, b]); own = qm(qc(lo['W'][:n, 0]), lo['W'][:n, b]); W[:, b] = qm(lo['W'][:n, 0], sl(own, rel, w[:, None]))
    o = dict(lo); o.update(W=W, P=lo['P'][:n].copy(), mid=lo['mid'][:n].copy(), n=n, name=lo.get('name', '') + '+' + up.get('name', '')); return o
def blend(a, b, w):
    """Two recordings on the same clock, mixed bone by bone (local rotations), hips position too."""
    n = min(a['n'], b['n']); w = np.asarray(w, float)[:n]; W = sl(a['W'][:n], b['W'][:n], w[:, None, None]); o = dict(a)
    o.update(W=W, P=a['P'][:n] * (1 - w[:, None, None]) + b['P'][:n] * w[:, None, None], mid=a['mid'][:n] * (1 - w[:, None]) + b['mid'][:n] * w[:, None], n=n); return o

def toe_height(q):
    """Height relative to the hip midpoint on the game's bind skeleton."""
    feet = []
    for thigh, side in ((20, 1), (24, -1)):
        leg = qm(q[:, 0], q[:, thigh])
        shin = qm(leg, q[:, thigh + 1])
        foot = qm(shin, q[:, thigh + 2])
        point = (qr(q[:, 0], np.array([side*.074, 0, 0])) +
                 qr(leg, np.array([0., -.3845, 0])) + qr(shin, np.array([0., -.4174, 0])) +
                 qr(foot, np.array([side*.014, -.078, .102])))
        feet.append(point[:, 1])
    return np.minimum(*feet)

def ease_joints(q, pos, legs):
    """Round fast changes in local rotation, preserving the lower toe's height."""
    joints = [7, 8, 9, 14, 15, 16]
    if legs:
        before = toe_height(q)
        joints += [20, 21, 22, 24, 25, 26]
    for b in joints:
        rot = q[:, b]
        # Adjacent quaternions must use the same hemisphere before averaging.
        sign = np.where((rot[1:] * rot[:-1]).sum(1) < 0, -1., 1.)
        rot[1:] *= np.cumprod(sign)[:, None]
        rot[:] = qn(gauss(rot, .92))
    if legs:
        pos[:, 1] += (before - toe_height(q)) / .802

def bake(name, c, m):
    """One clip. c: t (window in source time) or as+map (the clock of an earlier clip this one stands in for), turn, path, air, m (marks), fps, loop, cyc, floor, cu, ref, win, fist."""
    fps0 = m['fps']; W = m['W'].copy(); mid = m['mid'].copy(); P = m['P']; leg = m['leg']; N = len(W)
    if 'map' in c: A = np.array(c['map'], float); src_of = lambda t: np.interp(t, A[:, 0], A[:, 1])
    else: src_of = lambda t: np.asarray(t, float)
    toe = P[:, [23, 27]]; fl = m['fl'] if 'fl' in m else np.percentile(toe[:, :, 1].min(1), 10)
    if c.get('floor'):  # clips that go to the ground: lift the body where it would sink in
        low = np.min(np.stack([P[:, b, 1] - r for b, r in [(9, .045), (16, .045), (8, .045), (15, .045), (21, .055), (25, .055), (0, .115), (2, .115), (3, .13), (5, .075), (23, .02), (27, .02)]]), 0) - fl
        lift = np.maximum(0, -low); lift = gauss(lift[:, None], 2.0)[:, 0]; mid[:, 1] += lift; toe = toe + np.array([0, 1, 0]) * lift[:, None, None]
    H = (mid[:, 1] - fl - m.get('ank', .072 if m.get('fbx') else .095)) / leg; tt = np.arange(N) / fps0
    if 'air' in c:
        a, b = [float(src_of(x)) for x in c['air']]; u = tt - a; v = G * (b - a) / 2
        J = np.where((tt > a) & (tt < b), np.maximum(0, v * u - .5 * G * u * u) if 'ah' not in c else 4 * c['ah'] * (u / (b - a)) * (1 - u / (b - a)), 0); H = H - J / leg
    xz = mid[:, [0, 2]]; t0, t1 = c['t']; s0, s1 = float(src_of(t0)), float(src_of(t1))
    if c['path'] == 0: ref = xz[int(round(float(src_of(c['ref'])) * fps0))] if 'ref' in c else xz[int(s0 * fps0):int(s1 * fps0) + 1].mean(0); path = np.broadcast_to(ref, xz.shape)
    elif c['path'] >= 9:  # cycles: constant speed
        i0, i1 = int(round(s0 * fps0)), min(len(xz) - 1, int(round(s1 * fps0))); k = np.arange(len(xz)) - i0
        path = xz[i0] + (xz[i1] - xz[i0]) * (k / (i1 - i0))[:, None]; path = path + (xz - path)[i0:i1].mean(0)
    else: path = gauss(xz, c['path'] * fps0)
    tr = c.get('turn', 0) * D2; turn = axis((0, 1, 0), tr); W = qm(turn[None, None], W); R2 = lambda v: np.stack([v[:, 0] * np.cos(tr) + v[:, 1] * np.sin(tr), -v[:, 0] * np.sin(tr) + v[:, 1] * np.cos(tr)], 1)
    off = R2(xz - path) / leg; pos = np.stack([off[:, 0], H, off[:, 1]], 1); pth = R2(path - path[int(round(s0 * fps0))])
    th = toe[:, :, 1] - fl; vel = np.gradient(toe, axis=0) * fps0; sp = np.linalg.norm(vel[:, :, [0, 2]], axis=2); bs = 0
    if c.get('cyc'):
        d = (xz[int(round(s1 * fps0))] - xz[int(round(s0 * fps0))]); dist = np.linalg.norm(d); bs = dist / (s1 - s0); dirn = d / max(dist, 1e-6); rel = (vel[:, :, [0, 2]] @ dirn)  # a planted foot stands still on the floor
        con = (th < c.get('ch', .05)) & (np.abs(rel) < c.get('cv', .9))
    else: con = (th < .055) & (sp < 1.1)
    L = np.zeros_like(W); L[:, 0] = W[:, 0]
    for b in range(1, 28): L[:, b] = qm(qc(W[:, PAR[b]]), W[:, b])
    for b in (9, 16):  # wrists: keep a natural range
        q = np.where(L[:, b, 3:4] < 0, -L[:, b], L[:, b]); an = 2 * np.arctan2(np.linalg.norm(q[:, :3], axis=1), q[:, 3]); lim = np.radians(22); na = np.where(an > lim, lim + np.radians(20) * np.tanh((an - lim) / np.radians(45)), an)
        ax = q[:, :3] / np.maximum(1e-6, np.linalg.norm(q[:, :3], axis=1, keepdims=True)); L[:, b] = np.concatenate([ax * np.sin(na / 2)[:, None], np.cos(na / 2)[:, None]], 1)
    cur = np.zeros((N, 4)); cur[:] = c.get('cu', .35) * 78
    if c.get('fist'): cur = np.maximum(cur, c['fist'] * 78)
    fo = c.get('fps', 30); n = int(round((t1 - t0) * fo)) + (0 if c.get('cyc') else 1); tc = t0 + np.arange(n) / fo
    if c.get('cyc'): n = max(12, n); tc = t0 + np.arange(n) * (t1 - t0) / n; fo = n / (t1 - t0)
    ii = src_of(tc) * fps0
    LL = sample(L, ii, True); PP = sample(pos, ii, False); CC = sample(con.astype(float), ii, False) > .5; CU = sample(cur, ii, False); PT = sample(pth, ii, False)
    if c.get('cyc') and c.get('cf', 0) > 0:
        k = max(1, int(round(c['cf'] * fo))); jj = src_of(t1 + np.arange(k) * (t1 - t0) / n) * fps0; w = ((np.arange(k) + 1) / (k + 1)); w = (w * w * (3 - 2 * w))
        LL[:k] = sl(sample(L, jj, True), LL[:k], w[:, None, None]); PP[:k] = sample(pos, jj, False) * (1 - w[:, None]) + PP[:k] * w[:, None]
    if c.get('loop', 0) > 0:  # cross-fade the tail into the head so the loop has no seam
        k = int(round(c['loop'] * fo)); w = (np.arange(k) + 1) / (k + 1); w = w * w * (3 - 2 * w); NN = n - k
        for i in range(k): LL[NN + i] = sl(LL[NN + i][None], LL[i][None], w[i])[0]; PP[NN + i] = PP[NN + i] * (1 - w[i]) + PP[i] * w[i]; CU[NN + i] = CU[NN + i] * (1 - w[i]) + CU[i] * w[i]
        LL = np.concatenate([LL[k:NN], LL[NN:]]); PP = np.concatenate([PP[k:NN], PP[NN:]]); CU = np.concatenate([CU[k:NN], CU[NN:]]); CC = np.concatenate([CC[k:NN], CC[NN:]]); PT = PT[k:]; n = len(LL)
    if c.get('ease'):
        ease_joints(LL, PP, c['ease'] == 'jump')
    q = LL[:, MAIN]; q = np.where(q[..., 3:4] < 0, -q, q); Q = np.round(q[..., :3] * 32767).astype('<i2'); PQ = np.round(np.clip(PP, -3.9, 3.9) * 8192).astype('<i2'); CB = (CC[:, 0] * 1 + CC[:, 1] * 2).astype('u1'); CUb = np.clip(np.round(CU + 30), 0, 255).astype('u1')
    raw = Q.tobytes() + PQ.tobytes() + CUb.tobytes() + CB.tobytes(); raw += b'\0' * ((-len(raw)) % 4)
    loop = bool(c.get('loop', 0) > 0 or c.get('cyc')); head = dict(n=n, fps=round(fo, 4), loop=int(loop), m={k: round(v - t0, 4) for k, v in c.get('m', {}).items()})
    if bs: head['v'] = round(float(c.get('v', bs)), 3)
    if c.get('keeppath'): head['path'] = [[round(float(x), 2) for x in PT[i]] for i in range(0, n, 3)]
    info = f"{name:9s} n {n:3d} fps {fo:5.1f} floor {fl:.3f} H {PP[:, 1].min():.2f}..{PP[:, 1].max():.2f} off {np.abs(PP[:, [0, 2]]).max():.2f} contacts L{CC[:, 0].mean():.2f} R{CC[:, 1].mean():.2f} v {head.get('v')} {head['m']}"
    return raw, head, info

def legacy(path):
    """Clips of an earlier motion file, as raw bytes: name -> (raw, head)."""
    j = json.load(open(path)); blob = base64.b64decode(j['data']); nb = len(j['bones']); out = {}
    for k, h in j['clips'].items():
        ln = h['n'] * nb * 6 + h['n'] * 6 + h['n'] * 4 + h['n']; ln += (-ln) % 4; hd = {a: b for a, b in h.items() if a != 'o'}; out[k] = (blob[h['o']:h['o'] + ln], hd)
    return out
def write(clips, out=None):
    out = out or os.path.join(GAME, 'assets', 'motion.json'); blob = b''; head = {}
    for k, (raw, h) in clips.items(): head[k] = dict(o=len(blob), **h); blob += raw
    o = {'bones': MAIN, 'clips': head, 'data': base64.b64encode(blob).decode()}; json.dump(o, open(out, 'w'), separators=(',', ':')); return len(blob)

# ---------- putting recordings together ----------
def ss(a, b, x): x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def clock(m): return np.arange(m['n']) / m['fps']
def yawq(a): a = np.asarray(a, float); z = np.zeros_like(a); return np.stack([z, np.sin(a / 2), z, np.cos(a / 2)], -1)
def heading(m): f = qr(m['W'][:, 0], np.array([0, 0, 1.])); return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
def join(a, b, fade=.13):
    """a, then b: the last 'fade' seconds of a melt into the first of b, and b goes on from where a has got to."""
    fps = a['fps']; k = max(1, int(round(fade * fps))); na = a['n']; w = ss(0, 1, (np.arange(k) + .5) / k)
    va = (a['mid'][-1] - a['mid'][-1 - k]) / k; sh = a['mid'][na - k] + va * (k / 2) - b['mid'][k // 2]; sh[1] = 0; bm = b['mid'] + sh; bP = b['P'] + sh
    W = np.concatenate([a['W'][:na - k], sl(a['W'][na - k:], b['W'][:k], w[:, None, None]), b['W'][k:]]); mid = np.concatenate([a['mid'][:na - k], a['mid'][na - k:] * (1 - w[:, None]) + bm[:k] * w[:, None], bm[k:]])
    P = np.concatenate([a['P'][:na - k], a['P'][na - k:] * (1 - w[:, None, None]) + bP[:k] * w[:, None, None], bP[k:]]); o = dict(a); o.update(W=W, mid=mid, P=P, n=len(W), name=a.get('name', '') + '>' + b.get('name', '')); return o
def torso(lo, up, w, base=0., share=.35):
    """Legs of one recording, and above the hips another one that keeps its own turning of the trunk (a throw winds up with the whole body: part of that goes into the hips, the rest into the waist)."""
    n = min(lo['n'], up['n']); w = np.broadcast_to(np.asarray(w, float), (n,)).copy(); W = lo['W'][:n].copy(); hl = gauss(heading(lo)[:n, None], .25 * lo['fps'])[:, 0]; hu = heading(up)[:n] - base
    W[:, 0] = qm(yawq(share * hu * w), lo['W'][:n, 0])
    for b in UPPER:
        own = qm(qc(lo['W'][:n, 0]), lo['W'][:n, b]); world = qm(yawq(hl), up['W'][:n, b]); rel = qm(qc(W[:, 0]), world); W[:, b] = qm(W[:, 0], sl(own, rel, w[:, None]))
    o = dict(lo); o.update(W=W, P=lo['P'][:n].copy(), mid=lo['mid'][:n].copy(), n=n, name=lo.get('name', '') + '+' + up.get('name', '')); return o
ARM = dict(L=(7, 8, 9, [10, 11, 12], 1.), R=(14, 15, 16, [17, 18, 19], -1.))
def aim(m, side, g, upper, fore=None, hand=None):
    """Where g (0..1 per frame) says so, the upper arm points along 'upper' and the forearm along 'fore' (both seen by somebody who faces the way she is heading: x left, y up, z ahead).
    fore None: the elbow opens and the arm is straight. hand: which way the palm looks then."""
    a, f, h, fing, sx = ARM[side]; W = m['W'].copy(); hd = gauss(heading(m)[:, None], .25 * m['fps'])[:, 0]; Y = yawq(hd); u = np.asarray(upper, float); u /= np.linalg.norm(u); fo = u if fore is None else np.asarray(fore, float) / np.linalg.norm(fore); ax = np.array([sx, 0, 0.])
    for i in np.where(g > 1e-3)[0]:
        relh = qm(qc(W[i, f]), W[i, h]); relf = [qm(qc(W[i, h]), W[i, b]) for b in fing]
        dq = sl(np.array([0, 0, 0, 1.])[None], between(qr(W[i, a], ax), qr(Y[i], u))[None], g[i])[0]; W[i, a] = qm(dq, W[i, a]); W[i, f] = qm(dq, W[i, f])
        dq = sl(np.array([0, 0, 0, 1.])[None], between(qr(W[i, f], ax), qr(Y[i], fo))[None], g[i])[0]; W[i, f] = qm(dq, W[i, f]); W[i, h] = qm(W[i, f], relh)
        if hand is not None:  # the palm (canonical -y of the hand) turns toward 'hand' about the forearm
            fa = qr(W[i, f], ax); pn = qr(W[i, h], np.array([0, -1., 0])); tg = qr(Y[i], np.asarray(hand, float)); tg = tg - fa * (tg @ fa); pn2 = pn - fa * (pn @ fa)
            if np.linalg.norm(tg) > 1e-4 and np.linalg.norm(pn2) > 1e-4: W[i, h] = qm(sl(np.array([0, 0, 0, 1.])[None], between(pn2, tg)[None], g[i])[0], W[i, h])
        for b, r in zip(fing, relf): W[i, b] = qm(W[i, h], r)
    o = dict(m); o['W'] = W; return o
def bump(m, t0, t1, t2, t3=None):
    """0 before t0, 1 from t1 to t2, 0 after t3."""
    t = clock(m); return ss(t0, t1, t) * (1 - ss(t2, t3 if t3 is not None else t2 + 1e-3, t))
def events(m):
    """When the feet are off the floor (for setting the marks of a clip that was put together)."""
    P = m['P']; toe = P[:, [23, 27], 1] - m.get('fl', .02); air = toe.min(1) > .05; seg = []; s = None
    for i, a in enumerate(air):
        if a and s is None: s = i
        if not a and s is not None:
            if i - s > 2: seg.append((round(s / m['fps'], 3), round(i / m['fps'], 3)))
            s = None
    return seg
