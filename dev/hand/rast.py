# draws two hands (or any triangles) from several sides with a small z-buffer: python3 rast.py two.json out.jpg
import sys, json, numpy as np, cv2
def draw(V, I, col, R, size=380, scale=2300, c0=None):
    P = V @ R.T; c0 = P.mean(0) if c0 is None else c0 @ R.T; x = (P[:, 0] - c0[0]) * scale + size / 2; y = size / 2 - (P[:, 1] - c0[1]) * scale; z = P[:, 2]
    img = np.full((size, size, 3), 255, np.float32); zb = np.full((size, size), -1e9, np.float32); T = I.reshape(-1, 3)
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; lit = .55 + .45 * np.clip(n @ np.array([.3, .5, .81]), -1, 1) ** 1; lit = np.where(n[:, 2] < 0, .35, lit)
    for k, (a, b, c) in enumerate(T):
        xs = x[[a, b, c]]; ys = y[[a, b, c]]; x0, x1 = int(max(0, np.floor(xs.min()))), int(min(size - 1, np.ceil(xs.max()))); y0, y1 = int(max(0, np.floor(ys.min()))), int(min(size - 1, np.ceil(ys.max())))
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); d = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(d) < 1e-9: continue
        w0 = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / d; w1 = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / d; w2 = 1 - w0 - w1; m = (w0 >= -1e-3) & (w1 >= -1e-3) & (w2 >= -1e-3)
        if not m.any(): continue
        zz = w0 * z[a] + w1 * z[b] + w2 * z[c]; sub = zb[y0:y1 + 1, x0:x1 + 1]; m &= zz > sub; sub[m] = zz[m]; img[y0:y1 + 1, x0:x1 + 1][m] = np.array(col[k]) * lit[k]
    return img.astype(np.uint8)
def rot(yaw, pit):
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pit), np.sin(pit); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]); return Rx @ Ry
if __name__ == '__main__':
    J = json.load(open(sys.argv[1])); L = np.array(J['L']); R = np.array(J['R']); I = np.array(J['I']); X = np.array(J['X']); nl = len(L); V = np.concatenate([L, R]); II = np.concatenate([I, I.reshape(-1, 3)[:, ::-1].reshape(-1) + nl])  # the mirrored hand has its triangles the other way round
    tx = X[I.reshape(-1, 3)[:, 0]]; colL = [(150, 170, 250) if t != 12 else (200, 200, 255) for t in tx]; colR = [(250, 190, 150) if t != 12 else (255, 225, 205) for t in tx]; col = colL + colR
    views = [('top', 0, np.pi / 2), ('front', np.pi, 0), ('left', -np.pi / 2, 0), ('right', np.pi / 2, 0), ('below', 0, -np.pi / 2), ('back', 0, 0), ('3/4', -2.3, .5), ('3/4b', 2.3, .5)]
    ims = []
    for nm, yw, pt in views:
        im = draw(V, II, col, rot(yw, pt), c0=V.mean(0)); cv2.putText(im, nm, (6, 16), cv2.FONT_HERSHEY_SIMPLEX, .5, (0, 0, 0), 1, cv2.LINE_AA); ims.append(im)
    out = np.vstack([np.hstack(ims[:4]), np.hstack(ims[4:])]); cv2.imwrite(sys.argv[2], out, [cv2.IMWRITE_JPEG_QUALITY, 88]); print(sys.argv[2], out.shape)
