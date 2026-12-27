// Hair grows here. A hair file holds the scalp, ties, buns and glasses as a mesh and every lock as one guide curve with its own width from root to tip. Each guide becomes
// a smooth, pointed lock, some with a few finer ones along their edges. The tool that draws the shadow of the fringe runs the same code.
export const NG = 17, GROUPS = 12;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const rng = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bytes = s => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < u.length; i++) u[i] = a.charCodeAt(i); return u; };
const reader = s => { const u = bytes(s); let o = 0; return (T, n) => { const a = new T(u.buffer.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; }; };
// cross-sections: across, up, and which way the surface looks there
const BROAD = [[-1, 0, -.86, .50], [-.55, .74, -.45, .89], [0, 1, 0, 1], [.55, .74, .45, .89], [1, 0, .86, .50], [0, -.40, 0, -1]], FINE = [[-1, 0, -.82, .55], [0, 1, 0, 1], [1, 0, .82, .55], [0, -.50, 0, -1]], THIN = [[-1, 0, -.8, .6], [0, 1, 0, 1], [1, 0, .8, .6]];

export function grow(file, style) {
  const h = file.h, take = reader(file.d), nv0 = h.nv, q0 = take(Uint16Array, nv0 * 4), n0 = take(Int8Array, nv0 * 4), uv0 = take(Uint16Array, nv0 * 2), j0 = take(Uint8Array, nv0 * 4), w0 = take(Uint8Array, nv0 * 4), x0 = take(Uint8Array, nv0 * 4), i0 = take(Uint16Array, h.nt * 3);
  const gt = reader(file.g), gq = gt(Uint16Array, h.ng * NG * 4), go = gt(Int8Array, h.ng * NG * 4), gp = gt(Float32Array, h.ng * 12), R = rng(h.seed * 7919 + 13);
  const P = [], N = [], T = [], UV = [], X = [], SW = [], BJ = [], BW = [], HI = [], LO = []; const count = () => P.length / 3;
  for (let i = 0; i < nv0; i++) { for (let k = 0; k < 3; k++) { P.push(h.lo[k] + q0[i * 4 + k] * h.s); N.push(n0[i * 4 + k] / 127); } const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], d = -ny, l = Math.hypot(-nx * d, -1 - ny * d, -nz * d) || 1; T.push(-nx * d / l, (-1 - ny * d) / l, -nz * d / l); UV.push(uv0[i * 2] / 65535, uv0[i * 2 + 1] / 65535); X.push(x0[i * 4], x0[i * 4 + 1], 255, x0[i * 4] === 7 ? 6 : x0[i * 4 + 3]); SW.push(0, 0); for (let k = 0; k < 4; k++) { BJ.push(j0[i * 4 + k]); BW.push(w0[i * 4 + k]); } }
  for (const i of i0) { HI.push(i); LO.push(i); }
  // hanging hair follows a little chain of bones, everything else the head
  const chains = h.ch.map(c => { const J = [...c.b.map(b => h.j[b - 28]), c.tip], d = [], cum = [0]; for (let i = 0; i < J.length - 1; i++) { d.push(Math.hypot(J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1], J[i + 1][2] - J[i][2])); cum.push(cum[i] + d[i]); } return { b: c.b, J, d, cum, soft: !!c.lim }; });
  const bone = (ci, x, y, z) => {
    if (ci < 0) { BJ.push(5, 0, 0, 0); BW.push(255, 0, 0, 0); return; } const { b, J, d, cum, soft } = chains[ci], n = b.length; let best = 0, bd = 9;
    for (let i = 0; i < d.length; i++) { const A = J[i], B = J[i + 1], bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], u = cl(((x - A[0]) * bx + (y - A[1]) * by + (z - A[2]) * bz) / (d[i] * d[i]), i ? 0 : -1.5, 1), v = cl(u, 0, 1), q = Math.hypot(x - A[0] - bx * v, y - A[1] - by * v, z - A[2] - bz * v); if (q < bd) { bd = q; best = cum[i] + u * d[i]; } }
    const f = cl(best / cum[n] * n, -1, n - .5), head = soft ? 1 - sm(-.9, .8, f) : 1 - sm(-.12, .12, f), L = [[5, head]]; for (let i = 0; i < n; i++) { const lo = i - .35, v = (i ? sm(lo - .001, lo + .7, f) : 1) - (i < n - 1 ? sm(lo + 1, lo + 1.7, f) : 0); L.push([b[i], cl(v, 0, 1) * (1 - head)]); }
    L.sort((a, c) => c[1] - a[1]); let s = 0; for (let k = 0; k < 4; k++) s += L[k] ? L[k][1] : 0; let r = 255; const o = []; for (let k = 0; k < 4; k++) { const g = L[k] ? Math.floor(L[k][1] / s * 255 + .5) : 0; o.push(g); r -= g; } o[0] += r; for (let k = 0; k < 4; k++) { BJ.push(L[k] ? L[k][0] : 0); BW.push(o[k]); }
  };
  // a ring of points is swept along rows {p: position, o: up, w: half width, h: height, v: how far along the hair, m: how much it swings}
  const sweep = (sec, rows, o) => {
    const m = sec.length, b0 = count(), n = rows.length; for (let i = 0; i < n; i++) {
      const r = rows[i], a = rows[Math.max(0, i - 1)].p, b = rows[Math.min(n - 1, i + 1)].p; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let [ox, oy, oz] = r.o; const d = ox * tx + oy * ty + oz * tz; ox -= tx * d; oy -= ty * d; oz -= tz * d; l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; const sx = ty * oz - tz * oy, sy = tz * ox - tx * oz, sz = tx * oy - ty * ox;
      for (const [u, v, nu, nv] of sec) { const x = r.p[0] + sx * u * r.w + ox * v * r.h, y = r.p[1] + sy * u * r.w + oy * v * r.h, z = r.p[2] + sz * u * r.w + oz * v * r.h, sg = nv < 0 ? -1 : 1, k = o.shade; let a_ = sx * nu + ox * nv, b_ = sy * nu + oy * nv, c_ = sz * nu + oz * nv; l = Math.hypot(a_, b_, c_); a_ = a_ / l * (1 - k) + ox * k * sg; b_ = b_ / l * (1 - k) + oy * k * sg; c_ = c_ / l * (1 - k) + oz * k * sg; l = Math.hypot(a_, b_, c_) || 1; P.push(x, y, z); N.push(a_ / l, b_ / l, c_ / l); T.push(tx, ty, tz); UV.push((u + 1) / 2, r.v); X.push(o.part, o.jit * 255, nv < 0 ? 80 : 255, o.st * 255); SW.push(r.m, o.grp); bone(o.ch, x, y, z); }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) { const a = b0 + i * m + k, b = b0 + i * m + (k + 1) % m; o.to.push(a, b, a + m, b, b + m, a + m); }
    if (o.cap) for (let k = 1; k < m - 1; k++) o.to.push(b0, b0 + k + 1, b0 + k); if (rows[n - 1].w > .0009) for (let k = 1; k < m - 1; k++) o.to.push(b0 + (n - 1) * m, b0 + (n - 1) * m + k, b0 + (n - 1) * m + k + 1);
  };
  const G_ = Array.from({ length: GROUPS }, () => ({ w: 0, L: 0, r: [0, 0, 0], t: [0, 0, 0] }));
  const splits = [], bangs = [], flights = [], wisps = [];
  for (let g = 0; g < h.ng; g++) {
    const K = [], U = [], W_ = [], H_ = []; for (let i = 0; i < NG; i++) { const k = (g * NG + i) * 4, w = gq[k + 3] / 65535 * .08; K.push([h.lo[0] + gq[k] * h.s, h.lo[1] + gq[k + 1] * h.s, h.lo[2] + gq[k + 2] * h.s]); U.push([go[k], go[k + 1], go[k + 2]]); W_.push(w); H_.push(w * Math.max(0, go[k + 3]) / 60); }
    const [shade, jit, st, part, ch, va, vb, kids, sway, dye] = gp.subarray(g * 12, g * 12 + 12); let L = 0, wm = 0; const cum = [0]; for (let i = 1; i < NG; i++) { L += Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1], K[i][2] - K[i - 1][2]); cum.push(L); wm = Math.max(wm, W_[i]); }
    const at = t => { const x = cl(t, 0, 1) * (NG - 1), i = Math.min(NG - 2, Math.floor(x)), u = x - i, p1 = K[i], p2 = K[i + 1], p0 = K[i - 1] || p1.map((v, k) => 2 * v - p2[k]), p3 = K[i + 2] || p2.map((v, k) => 2 * v - p1[k]), o = [0, 0, 0], d = [0, 0, 0]; for (let k = 0; k < 3; k++) { const b = p2[k] - p0[k], c = 2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k], e = -p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]; o[k] = .5 * (2 * p1[k] + b * u + c * u * u + e * u * u * u); d[k] = .5 * (b + 2 * c * u + 3 * e * u * u); } let l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) { d[k] /= l; if (t > 1) o[k] += d[k] * (t - 1) * L; }
      const a = U[i], c = U[i + 1]; let ox = mix(a[0], c[0], u), oy = mix(a[1], c[1], u), oz = mix(a[2], c[2], u); l = ox * d[0] + oy * d[1] + oz * d[2]; ox -= d[0] * l; oy -= d[1] * l; oz -= d[2] * l; l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; return { p: o, t: d, o: [ox, oy, oz], s: [d[1] * oz - d[2] * oy, d[2] * ox - d[0] * oz, d[0] * oy - d[1] * ox], w: mix(W_[i], W_[i + 1], u), h: mix(H_[i], H_[i + 1], u), a: mix(cum[i], cum[i + 1], u) }; };
    const hair = part === 7 && st > .9, tp = K[NG - 1], az = Math.atan2(K[NG - 5][0], K[NG - 5][2] + .01), gi = Math.floor((az / Math.PI * .5 + .5) * GROUPS + .5) % GROUPS, back = sm(1.75, 2.35, Math.abs(az)), hold = 1 - back * (((Math.imul(g + 1, 2654435761) >>> 0) / 4294967296) < .55 ? .74 : .30), sw = ch < 0 && hair ? sway * (.86 + .28 * R()) * hold : 0, grp = ((Math.round((az / Math.PI * .5 + .5) * GROUPS * 5 + (R() - .5) * 4) % (GROUPS * 5)) + GROUPS * 5) % (GROUPS * 5) + 64 * dye, bend = a => sw * Math.pow(cl(a / Math.max(L, .05), 0, 1.1), 1.65) * cl(L / .17, .35, 1.7);
    if (sw > .05) { const q = G_[gi], k = wm * L; q.w += k; q.L += L * k; for (let c = 0; c < 3; c++) { q.r[c] += K[0][c] * k; q.t[c] += tp[c] * k; } }
    // Break the even cap into overlapping clumps. Shape the guide
    // before sweeping it so the silhouette, baby hairs, fringe bones
    // and distance mesh all follow the same curve.
    // A curtain can cross the brow and finish beside the ear. Classify
    // the whole guide so its outer edge never gets a second nape impulse.
    const bang=hair && ch<0 && tp[1]<1.68 && (
      (tp[2]>.072 && Math.abs(tp[0])<.095) ||
      (tp[1]>=1.515 && tp[2]>.020 && Math.abs(tp[0])<.125 &&
        K.some(([x,y,z],i)=>i>=7 && i<=12 && Math.abs(x)<.089 && y>=1.562 && y<1.699 && z>.079))
    );
    // Tuck the start of the bob beneath the part. The one authored
    // curl above it stays free, including when seen from below.
    if (style==='quick' && hair && ch<0 && tp[1]<1.70) {
      for (let i=0;i<NG;i++) {
        const [x,y,z]=K[i];
        const root=sm(1.693,1.745,y)*sm(.022,.061,z)*(1-sm(.048,.093,Math.abs(x)));
        // Keep the small lock that crosses the part on the same arc
        // as the longer layer below it, especially at low camera angles.
        const ridge=sm(1.692,1.733,y)*sm(.034,.063,z)*sm(1.64,1.674,tp[1]);
        K[i][1]-=.006*root+.015*ridge;
        H_[i]*=1-.42*root;
      }
    }
    // Turn the fine centre strands out into the existing parted
    // curtains instead of leaving two straight needles on the brow.
    if (style==='lefty' && bang && wm<.007 && Math.abs(tp[0])<.035) {
      const side=Math.sign(tp[0]);
      for (let i=1;i<NG;i++) {
        const u=i/(NG-1), fan=sm(.08,.82,u);
        K[i][0]+=side*(.021*fan-.019*sm(.68,1,u));
        K[i][1]-=(side>0?.012:.026)*sm(.54,1,u);
        K[i][2]-=.004*fan;
        W_[i]*=1+3.8*sm(.015,.51,u);
        H_[i]*=1+1.14*fan;
      }
    }
    // The long centre lock sweeps sideways as it clears the nose.
    if (style==='ace' && bang && wm>.025 && Math.abs(tp[0])<.025) {
      for (let i=1;i<NG;i++) {
        const u=i/(NG-1);
        K[i][0]-=.013*sm(.22,.73,u)*(1-sm(.73,1,u));
        W_[i]*=1-.28*sm(.45,1,u);
      }
    }
    // The blunt half-up fringe keeps its lower edge, but each clump
    // narrows and finishes at a slightly different height.
    if (style==='halfup' && bang && tp[1]>1.59 && tp[1]<1.62) {
      for (let i=1;i<NG;i++) {
        const end=sm(.78,1,i/(NG-1));
        K[i][1]+=(jit-.49)*.012*end;
        K[i][0]+=(jit-.35)*.012*end;
        W_[i]*=1-.50*end;
        H_[i]*=1-.45*end;
      }
    }
    const bob=!bang && hair && ch<0 && L>.14 && vb>.85 && tp[1]>1.434 && tp[1]<1.602
      && tp[2]<.094 && Math.hypot(tp[0],tp[2]+.01)>.062;
    // Let the outer layer fan into points. Keep the shadow layer
    // beside the ear. Both detail levels and the wisps on each lock
    // share a flight weight so that the hair moves in small groups.
    let flight=0;
    if(bob){
      const side=Math.sign(K[10][0])||1;
      const pitch=Math.sin(5*az+.52*h.seed)+.38*Math.sin(9*az-.9);
      const wind=sm(.29,1.32,pitch)*(.52+.48*jit);
      const nape=sm(-.02,.105,-tp[2]);
      const ear=sm(.04,.12,Math.abs(K[10][0]));
      const swept=1-sm(.008,.066,tp[2]);
      const layer=sm(.003,.019,-tp[2]-.086+ear*.055);
      flight=(.14+.86*swept)*(.51+.31*jit+.18*wind+.10*layer);
      for(let i=1;i<NG;i++){
        const u=i/(NG-1),end=sm(.68,1,u),sweep=sm(.30,1,u);
        const hook=sm(.47,.85,u)*(1.-sm(.85,1,u));
        K[i][0]+=side*ear*((.006+.006*jit)*hook+(.005+.014*wind)*end);
        K[i][1]+=.014*wind*sweep+(.024*jit-.012)*end+.006*pitch*hook;
        K[i][2]-=swept*((.006+.010*nape)*sweep+(.009+.038*wind+.021*jit)*end);
        // Fill out the sweep, leaving space between tapered tips.
        // Shape both axes so the turn also reads from the front.
        const fan=hook*(.29+.46*layer+.26*wind);
        W_[i]*=1+fan;
        H_[i]*=1+.71*fan;
        // Follow the authored part. The original guide supplies the cowlick.
        const crest=sm(.02,.26,u)*(1-sm(.26,.58,u));
        K[i][1]+=.002*crest*wind;
        K[i][2]-=.002*crest*wind;
      }
    }
    // Tied hair gets its motion from the chain. Keep the tie still,
    // fan out only the free ends, and leave the woven links alone.
    const tail=hair && ch>=0 && L>.13 && vb-va>.48 && wm>.004;
    if(tail){
      const side=Math.sign(tp[0]-K[1][0])||1;
      const wave=Math.min(.021,.08*L);
      // These straight ponytails converge to within millimetres of a
      // single point. Fan their tips in the direction each guide leaves
      // the tie, with a few shorter locks curling back towards the neck.
      const tight=style==='elegant'||style==='shadow'||style==='violet';
      const axis=h.ch[ch].tip;
      const angle=Math.atan2(K[8][0]-axis[0],K[8][2]-axis[2]);
      const spread=Math.min(.063,L*.145);
      const across=Math.sin(angle), depth=Math.cos(angle);
      for(let i=1;i<NG;i++){
        const u=i/(NG-1), hook=sm(.26,.78,u)*(1-sm(.78,1,u));
        K[i][0]+=side*wave*(.56*hook+(.84*jit-.40)*u*u);
        K[i][1]+=wave*(jit-.47)*u*u;
        K[i][2]+=wave*(.69*hook-(.34+.98*jit)*u*u);
        if(tight) {
          const loose=sm(.34,1,u), tip=sm(.60,1,u);
          const opening=spread*(.42*loose+.58*tip);
          K[i][0]+=across*opening*.79;
          K[i][1]+=opening*(.32*depth+.51*(jit-.5));
          K[i][2]+=opening*(depth*.83-.37+.24*across)+.012*hook;
          W_[i]*=1-.33*loose;
          H_[i]*=1-.30*loose;
        }
        W_[i]*=1+.26*hook;
        H_[i]*=1+.35*hook;
      }
    }
    const begin=count();
    const main = (nr, sec, to) => { const rows = []; for (let i = 0; i <= nr; i++) { const t = i / nr, q = at(t); rows.push({ p: q.p, o: q.o, w: q.w, h: q.h, v: mix(va, vb, t), m: bend(q.a) }); } sweep(sec, rows, { shade, part, jit, st, ch, to, cap: true, grp }); };
    const flowing=bob||tail;
    main(cl(Math.round(L / (flowing ? .013 : .0165)), L < .045 ? 3 : 6, flowing ? 26 : 22), wm > .010 ? BROAD : FINE, HI);
    main(cl(Math.round(L / .045), L < .045 ? 2 : 3, 8), FINE, LO);
    // Give the outer contour a few hooks and open ends. Use the widest
    // side guides, not random vertices. The wisp shares its parent's
    // spring and grows out of the lock. Reserve these for the close LOD.
    if (!bang && hair && ch<0 && L>.15 && wm>.006 && tp[1]<1.589 && tp[1]>1.422
        && Math.abs(tp[0])>.045 && tp[2]<.093) {
      const mid=at(.56).p, side=Math.sign(tp[0]);
      const radius=Math.hypot(mid[0],mid[2]+.010);
      if (radius>.085 && radius<.177 && side*mid[0]>.043) {
        const zone=(side>0?2:0)+(mid[2]>-.033?1:0);
        const score=side*mid[0]+wm*.33;
        if (!wisps[zone] || score>wisps[zone].score)
          wisps[zone]={score,side,jit,shade,at,bend,grp,va,vb,wm,flight};
      }
    }
    // Pick a few shorter wisps from the actual guides at the crown.
    // Their part, direction and colour follow this haircut, including short cuts.
    if (hair && ch<0 && L>.074 && wm>.005) {
      const start=K.findIndex(([x,y,z])=>y>1.732 && Math.hypot(x,z)<.092);
      if (start>=0 && start<6) {
        const a=start/16, b=Math.min(1,a+(.080+.018*jit)/L);
        const mid=at((a+b)*.5).p;
        if (mid[1]>1.716 && mid[2]>-.078)
          splits.push({at,a,b,jit,mid,shade,wm});
      }
    }
    for (let j = 0; j < kids; j++) { // finer locks that leave the edge of the big one
      const sd = kids === 1 ? (R() < .5 ? -1 : 1) : j % 2 ? 1 : -1, c0 = sd * (.35 + .45 * R()), cw = wm * (.16 + .20 * R()), t0 = .22 + .30 * R(), t1 = .84 + .26 * R(), out = sd * wm * (.25 + .70 * R()), up = .0012 + .0035 * R(), nr = cl(Math.round(L * (t1 - t0) / .02), 5, 12), rows = [], ji = cl(jit * .5 + R() * .5, 0, 1); for (let i = 0; i <= nr - (cw < .0022 ? 1 : 0); i++) { const u = i / nr, t = mix(t0, t1, u), q = at(t), f = u * u, lat = c0 * q.w + out * f, w = cw * (u < .4 ? .15 + .85 * sm(0, .4, u) : Math.pow(1 - Math.pow((u - .4) / .6, 1.4), .85)), lift = q.h * .55 + up * sm(0, .4, u); rows.push({ p: q.p.map((v, e) => v + q.s[e] * lat + q.o[e] * lift), o: q.o, w: Math.max(w, .0007), h: Math.max(w, .0007) * .5, v: mix(va, vb, Math.min(1, t)), m: bend(q.a) * (1 + .25 * R()) }); } if(!hair || (bob ? ji>.76 : ji>.60 || kids>1 && !j)) sweep(THIN, rows, { shade, part, jit: ji, st: 0, ch, to: HI, grp });
    }
    if(flight) flights.push([begin,count(),flight]);
    // One side per guide, including its fine strands and both LODs. Deciding
    // per vertex instead would split a wide lock that crosses the part.
    if (bang) {
      const spread=1-sm(.014,.105,Math.abs(tp[0]));
      bangs.push([begin,count(),(tp[0]<0?-1:1)*Math.max(1,Math.round(127*spread))]);
    }
  }
  for (const lock of wisps) {
    if (!lock) continue;
    const {side,jit,shade,at,bend,grp,va,vb,wm,flight}=lock;
    // Leave the two sides unequal, as if tucked back behind one ear.
    const tuck=side===(h.seed%2?1:-1);
    const t0=.25+.19*jit+(tuck ? .06 : 0), end=.82+.14*jit-(tuck ? .085 : 0);
    const rows=[];
    for(let k=0;k<=13;k++) {
      const u=k/13, t=mix(t0,end,u), q=at(t);
      const lift=sm(.02,.58,u), curl=u*u*(1-u)*6.75;
      const h=(.004+.014*jit)*curl*(tuck ? .60 : 1);
      const w=Math.min(tuck ? .0021 : .0033,.27*wm)*(.18+.82*sm(0,.30,u))*(1-u*u)+.00015;
      const p=q.p.slice();
      p[0]+=side*((q.h+.004)*lift+h+.009*u*u);
      p[1]+=h*.38-.008*lift;
      p[2]+=(.004-.016*jit)*lift;
      rows.push({p,o:q.o,w,h:w*.64,v:mix(va,vb,t),m:bend(q.a)*(1+.19*u)});
    }
    const begin=count();
    sweep(FINE,rows,{shade,part:7,jit,st:0,ch:-1,to:HI,grp});
    if(flight) flights.push([begin,count(),flight]);
  }
  // A lifted wisp comes out of the middle of its parent, not the scalp.
  // Use the same path and random seed at both detail levels.
  const selected=[];
  for (const {at,a,b,jit,mid,shade,wm} of splits.sort((x,y)=>y.mid[1]-x.mid[1])) {
    if (selected.some(p=>Math.hypot(p[0]-mid[0],p[2]-mid[2])<.037)) continue;
    selected.push(mid);
    const rows=[], start=HI.length;
    for (let i=0;i<=8;++i) {
      const u=i/8, q=at(mix(a,b,u));
      const w=Math.min(.007,wm*.58)*(.68+.35*Math.sin(u*Math.PI))*(1-u*u)+.0001;
      rows.push({p:q.p,o:q.o,w,h:w*.48,v:u,m:0});
    }
    sweep(FINE,rows,{shade,part:7,jit,st:1,ch:-1,to:HI,cap:true,grp:-1});
    for (let j=start;j<HI.length;j++) LO.push(HI[j]);
    if (selected.length>=11) break;
  }
  // hair under other hair is darker: how far a point lies below the outermost hair in its direction
  const nv = count(), NA = 64, NE = 32, M = new Float32Array(NA * NE), cx = 0, cy = 1.628, cz = -.010, bin = i => { const x = P[i * 3] - cx, y = P[i * 3 + 1] - cy, z = P[i * 3 + 2] - cz, r = Math.hypot(x, y, z) || 1e-6; return [(Math.atan2(x, z) / Math.PI * .5 + .5) * NA, (Math.asin(cl(y / r, -1, 1)) / Math.PI + .5) * NE, r]; };
  for (let i = 0; i < nv; i++) if (X[i * 4] === 7 && SW[i*2+1]>=0) { const [a, e, r] = bin(i), k = Math.min(NE - 1, Math.floor(e)) * NA + Math.floor(a) % NA; if (r < .185 && r > M[k]) M[k] = r; }
  const S = new Float32Array(NA * NE); for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let s = 0, n = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = M[cl(e + y, 0, NE - 1) * NA + (a + x + NA) % NA]; if (v) { s += v; n++; } } S[e * NA + a] = n ? s / n : 0; }
  const look = (a, e) => { a -= .5; e = cl(e - .5, 0, NE - 1.001); const i = Math.floor(a), j = Math.floor(e), u = a - i, v = e - j, g = (x, y) => S[cl(y, 0, NE - 1) * NA + ((x % NA) + NA) % NA]; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); };
  for (let i = 0; i < nv; i++) if (X[i * 4] === 7 && SW[i*2+1]>=0) { const [a, e, r] = bin(i), d = r > .185 ? 0 : look(a, e) - r; X[i * 4 + 2] *= 1 - .78 * sm(.004, .030, d); }
  const p = Float32Array.from(P), n = new Int8Array(nv * 4), t = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), x = new Uint8Array(nv * 4), j = Uint8Array.from(BJ), wt = Uint8Array.from(BW); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { n[i * 4 + k] = Math.round(N[i * 3 + k] * 127); t[i * 4 + k] = Math.round(T[i * 3 + k] * 127); } n[i * 4 + 3] = Math.round(cl(SW[i * 2] / 2, 0, 1) * 127); t[i * 4 + 3] = SW[i * 2 + 1]; uv[i * 2] = cl(UV[i * 2], 0, 1) * 65535; uv[i * 2 + 1] = cl(UV[i * 2 + 1], 0, 1) * 65535; for (let k = 0; k < 4; k++) x[i * 4 + k] = cl(X[i * 4 + k], 0, 255); }
  const sway = G_.map(g => g.w ? { L: g.L / g.w, r: g.r.map(v => v / g.w), t: g.t.map(v => v / g.w) } : null);
  const fringe=new Int8Array(nv), flight=new Int8Array(nv);
  for(const [start,end,w] of flights) flight.fill(Math.round(127*Math.min(1,w)),start,end);
  for (const [start,end,w] of bangs) fringe.fill(w,start,end);
  const T_ = nv > 65535 ? Uint32Array : Uint16Array; return { h: { ...h, nv, nt: HI.length / 3, nl: LO.length / 3 }, p, n, t, uv, j, w: wt, x, ix: T_.from(HI), lo: T_.from(LO), j2: j, w2: wt, sway, fringe, flight };
}
