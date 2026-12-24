# Stick-figure sheets of baked clips (what the game will really play), old and new one above the other, at the same moments.
# usage: mview.py <new.json> <old.json|-> <clip> [clip...]  -> /tmp/mv/b_<clip>.jpg
import sys, json, base64, numpy as np, cv2
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from motionlib import *; os.makedirs('/tmp/mv', exist_ok=True)
J = np.array([[0,.965,0],[0,1.10,.002],[0,1.215,.002],[0,1.33,-.004],[0,1.4235,-.018],[0,1.506,-.008],
 [.026,1.398,-.010],[.143,1.390,-.008],[.352,1.382,-.010],[.562,1.382,.002],[.639,1.384,.010],[.680,1.384,.010],[.602,1.372,.050],
 [-.026,1.398,-.010],[-.143,1.390,-.008],[-.352,1.382,-.010],[-.562,1.382,.002],[-.639,1.384,.010],[-.680,1.384,.010],[-.602,1.372,.050],
 [.074,.912,.0],[.089,.528,.012],[.100,.112,-.020],[.114,.034,.082],[-.074,.912,.0],[-.089,.528,.012],[-.100,.112,-.020],[-.114,.034,.082]], float)
OFF = np.zeros((28, 3))
for b in range(1, 28):
    d = J[b] - J[PAR[b]]; n = np.linalg.norm(d)
    if b in (8, 9): d = np.array([n, 0, 0])
    if b in (15, 16): d = np.array([-n, 0, 0])
    if b in (21, 22, 25, 26): d = np.array([0, -n, 0])
    OFF[b] = d
LEG = np.linalg.norm(J[21] - J[20]) + np.linalg.norm(J[22] - J[21]); ANK = J[22, 1]; MID = (J[20] + J[24]) / 2 - J[0]
def load(path):
    j = json.load(open(path)); u = base64.b64decode(j['data']); main = j['bones']; nb = len(main); out = {}
    for k, h in j['clips'].items():
        n = h['n']; o = h['o']; q = np.frombuffer(u, '<i2', n * nb * 3, o).reshape(n, nb, 3) / 32767; o += n * nb * 6; p = np.frombuffer(u, '<i2', n * 3, o).reshape(n, 3) / 8192; o += n * 6; c = np.frombuffer(u, 'u1', n * 4, o).reshape(n, 4); o += n * 4; f = np.frombuffer(u, 'u1', n, o)
        Q = np.zeros((n, 28, 4)); Q[..., 3] = 1; Q[:, main, :3] = q; Q[:, main, 3] = np.sqrt(np.maximum(0, 1 - (q ** 2).sum(-1))); out[k] = dict(Q=Q, p=p, c=c, f=f, **h)
    return out
def joints(cl, t):
    """World positions of the 28 joints at clip time t (seconds)."""
    n = cl['n']; i = t * cl['fps']; i = i % n if cl['loop'] else min(max(i, 0), n - 1); a = int(np.floor(i)); b = (a + 1) % n if cl['loop'] else min(a + 1, n - 1); f = i - a
    q = cl['Q'][a] * (1 - f) + np.where((cl['Q'][a] * cl['Q'][b]).sum(-1, keepdims=True) < 0, -1, 1) * cl['Q'][b] * f; q /= np.linalg.norm(q, axis=-1, keepdims=True); p = cl['p'][a] * (1 - f) + cl['p'][b] * f
    W = np.zeros((28, 4)); P = np.zeros((28, 3)); W[0] = q[0]; P[0] = np.array([p[0] * LEG, ANK + p[1] * LEG, p[2] * LEG]) - qr(q[0], MID)
    for b_ in range(1, 28): W[b_] = qm(W[PAR[b_]], q[b_]); P[b_] = P[PAR[b_]] + qr(W[PAR[b_]], OFF[b_])
    return P, int(cl['f'][a])
BONES = [(0,1,0),(1,2,0),(2,3,0),(3,4,0),(4,5,0),(3,6,1),(6,7,1),(7,8,1),(8,9,1),(9,10,1),(3,13,2),(13,14,2),(14,15,2),(15,16,2),(16,17,2),(0,20,1),(20,21,1),(21,22,1),(22,23,1),(0,24,2),(24,25,2),(25,26,2),(26,27,2)]
COL = [(40,40,40),(40,40,220),(220,90,30)]
def row(cl, ts, W=86, H=128, S=46, label=''):
    img = np.full((2 * H + 14, W * len(ts), 3), 255, np.uint8); marks = {round(v, 3): k for k, v in (cl.get('m') or {}).items()}
    for c, t in enumerate(ts):
        p, con = joints(cl, t)
        for v, ax in enumerate([2, 0]):
            ox = c * W + W // 2; oy = 14 + v * H + H - 6; cv2.line(img, (c * W + 3, oy), (c * W + W - 3, oy), (195, 195, 195), 1)
            for a_, b_, k in BONES: cv2.line(img, (int(ox + p[a_, ax] * S), int(oy - p[a_, 1] * S)), (int(ox + p[b_, ax] * S), int(oy - p[b_, 1] * S)), COL[k], 2, cv2.LINE_AA)
            hd = p[5] + (p[5] - p[4]) * .9; cv2.circle(img, (int(ox + hd[ax] * S), int(oy - hd[1] * S)), 5, (40, 40, 40), 1, cv2.LINE_AA)
            if v == 0:
                for s_, b_ in ((1, 23), (2, 27)):
                    if con & s_: cv2.circle(img, (int(ox + p[b_, 2] * S), oy + 3), 2, COL[s_], -1)
        mk = [k for tm, k in marks.items() if abs(tm - t) < 1e-3]; cv2.putText(img, f'{t:.2f}' + (' ' + mk[0] if mk else ''), (c * W + 2, 11), cv2.FONT_HERSHEY_SIMPLEX, .36, (0, 0, 200) if mk else (0, 0, 0), 1, cv2.LINE_AA)
    cv2.putText(img, label, (4, 2 * H + 10), cv2.FONT_HERSHEY_SIMPLEX, .4, (0, 120, 0), 1, cv2.LINE_AA); return img
def times(cl, step):
    T = cl['n'] / cl['fps'] if cl['loop'] else (cl['n'] - 1) / cl['fps']; ts = set(np.round(np.arange(0, T + 1e-6, step), 3).tolist()); ts |= {round(v, 3) for v in (cl.get('m') or {}).values() if 0 <= v <= T}; return sorted(ts)
if __name__ == '__main__':
    new = load(sys.argv[1]); old = load(sys.argv[2]) if sys.argv[2] != '-' else {}
    for k in sys.argv[3:]:
        step = float(k.split('@')[1]) if '@' in k else .1; k = k.split('@')[0]; rows = []
        ref = old.get(k) or new[k]; ts = times(ref, step)
        if k in old: rows.append(row(old[k], ts, label=f'{k} OLD  n {old[k]["n"]} fps {old[k]["fps"]}'))
        if k in new: rows.append(row(new[k], ts if k in old else times(new[k], step), label=f'{k} NEW  n {new[k]["n"]} fps {new[k]["fps"]}'))
        w = max(r.shape[1] for r in rows); rows = [np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0)), constant_values=255) for r in rows]; cv2.imwrite(f'/tmp/mv/b_{k}.jpg', np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 84]); print(f'/tmp/mv/b_{k}.jpg', np.vstack(rows).shape)
