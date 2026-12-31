// Company mascots by the side of the court: a little typhoon, a brick wall, a parcel and a rice cooker. They bounce, dance, cheer and despair with their team.
import * as THREE from './vendor/three.module.min.js';
import { shared } from './figure.js';
import { Builder, GL, groundShade } from './props.js';
import { byTeam, was } from './config.js';

const E = (x, y, z, o) => new THREE.Euler(x, y, z, o), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
class Parts extends Builder { constructor() { super(); this.g = []; this.k = 0; } add(...a) { super.add(...a); while (this.g.length < this.p.length / 3) this.g.push(this.k); return this; } on(k) { this.k = k; return this; }
  geo() { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aG', this.g, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; } }
// limbs hang from these points: left arm, right arm, left leg, right leg, top piece
const limb = (b, P, arm, hand, leg, shoe, R = .085) => { for (const [k, s] of [[1, 1], [2, -1]]) { const p = P[k]; b.on(k); b.rod([p[0], p[1], p[2]], [p[0] + s * .20, p[1] - .22, p[2] + .03], R, arm, 12, R * .92); b.ball(p[0], p[1], p[2], R, arm, 1, 1, 1, null, 12); b.ball(p[0] + s * .235, p[1] - .265, p[2] + .035, .125, hand, 1, 1, .92, null, 14); b.ball(p[0] + s * .165, p[1] - .235, p[2] + .12, .052, hand, 1, 1, 1, null, 10); } for (const [k, s] of [[3, 1], [4, -1]]) { const p = P[k]; b.on(k); b.rod([p[0], p[1], p[2]], [p[0], .13, p[2]], .105, leg, 14, .10); b.ball(p[0] + s * .01, .085, p[2] + .055, .155, shoe, .88, .56, 1.25, null, 16); b.rbox(p[0] + s * .01, .020, p[2] + .055, .27, .04, .38, .018, '#ffffff'); } b.on(0); };
const KIND = byTeam({
  gale: { P: [[0, .80, 0], [.43, .98, .05], [-.43, .98, .05], [.19, .42, 0], [-.19, .42, 0], [0, 1.38, 0]], face: [0, 1.02, .62, .56], fz: (x, y) => .47 * Math.sqrt(Math.max(.04, 1 - (x / .56) ** 2 - ((y - .92) / .58) ** 2)) + .012, make(b) {
    const W = '#ffffff', C = '#ff5a3c', N = '#22336f'; b.ball(0, .92, 0, .5, W, 1.10, 1.12, .94, null, 30); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3; if (Math.cos(a - 1.571) > .75) continue; b.ball(Math.cos(a) * .43, .70 + .05 * Math.sin(i * 2.4), Math.sin(a) * .36, .21, i % 2 ? '#eaf6fc' : W, 1, .92, 1, null, 14); }
    const g = new THREE.TorusGeometry(.415, .066, 10, 40); g.rotateX(Math.PI / 2); b.add(g, new THREE.Matrix4().makeScale(1, .9, .90).setPosition(0, .545, 0), N); b.ball(0, .53, .40, .085, C, 1.1, .9, .7); for (const s of [-1, 1]) b.rbox(s * .095, .455, .405, .085, .15, .035, .016, C, E(-.12, 0, s * .75)); limb(b, this.P, W, W, N, C); b.on(5); const pts = []; for (let i = 0; i <= 34; i++) { const t = i / 34, a = t * 8.2; pts.push(new THREE.Vector3(Math.cos(a) * .235 * (1 - t * .78), 1.36 + t * .30, Math.sin(a) * .235 * (1 - t * .78))); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .062, 10), new THREE.Matrix4(), C); b.ball(pts[34].x, 1.675, pts[34].z, .078, C); b.ball(pts[0].x, pts[0].y, pts[0].z, .066, C); } },
  iron: { P: [[0, .80, 0], [.50, 1.02, .02], [-.50, 1.02, .02], [.23, .42, 0], [-.23, .42, 0], [0, 1.50, 0]], face: [0, 1.10, .70, .50], fz: () => .292, make(b) {
    const Y = '#ffc21a', D = '#4b515f'; b.rbox(0, .94, 0, .86, 1.02, .50, .03, '#2d3038'); const rows = 5, h = 1.04 / rows; for (let r = 0; r < rows; r++) { const off = r % 2, n = off ? 3 : 2, y = .44 + h * (r + .5), xs = off ? [[-.355, .19], [0, .46], [.355, .19]] : [[-.2325, .435], [.2325, .435]]; for (const [i, [x, w]] of xs.entries()) b.rbox(x, y, 0, w, h - .028, .56, .028, (r * 3 + i) % 7 === 1 ? Y : (r + i) % 2 ? '#6a7181' : '#5c6372'); } b.box(0, 1.10, .2815, .0, .0, .0, D); limb(b, this.P, D, Y, D, Y, .095);
    b.on(5); b.ball(0, 1.46, 0, .40, Y, 1.04, .72, .86, null, 26); b.cyl(0, 1.462, .03, .47, .035, Y, .45, 30); for (const x of [-.13, 0, .13]) b.rbox(x, 1.62 - Math.abs(x) * .35, 0, .050, .28, .62, .022, '#ffd75e'); b.rbox(0, 1.56, .335, .17, .11, .03, .012, '#2d3038', E(-.45, 0, 0)); } },
  bolt: { P: [[0, .80, 0], [.47, .98, .02], [-.47, .98, .02], [.20, .42, 0], [-.20, .42, 0], [0, 1.42, 0]], face: [0, 1.08, .66, .50], fz: () => .362, make(b) {
    const K = '#e6b982', V = '#6d3bea', L = '#d9ff3a'; b.rbox(0, .95, 0, .88, .94, .70, .035, K); b.rbox(0, 1.405, 0, .17, .05, .715, .015, V); b.rbox(0, .95, -.345, .17, .955, .03, .012, V); b.rbox(0, .56, 0, .895, .10, .715, .02, V); b.rbox(0, .675, .350, .30, .17, .016, .006, '#ffffff'); for (const [x, w] of [[-.10, .012], [-.075, .022], [-.045, .010], [-.02, .020]]) b.box(x, .675, .3595, w, .11, .002, '#2a1a2a'); b.box(.075, .70, .3595, .10, .018, .002, '#6d3bea'); b.box(.075, .665, .3595, .10, .018, .002, '#c9bcf0'); for (const s of [-1, 1]) { const g = new THREE.Shape(); g.moveTo(.02, .11); g.lineTo(-.06, -.015); g.lineTo(-.005, -.015); g.lineTo(-.03, -.11); g.lineTo(.065, .025); g.lineTo(.008, .025); g.lineTo(.055, .11); const e = new THREE.ExtrudeGeometry(g, { depth: .015, bevelEnabled: false }); b.add(e, new THREE.Matrix4().makeRotationY(s * Math.PI / 2).setPosition(s * .442, .98, 0), V); } limb(b, this.P, V, '#ffffff', V, L); for (const [k, s] of [[3, 1], [4, -1]]) { b.on(k); for (const i of [0, 1]) b.ball(s * (.36 + i * .05), .16 + i * .06, -.02 - i * .03, .09, '#ffffff', .35, .55, 1.1, E(.5, 0, 0)); }
    b.on(5); for (const s of [-1, 1]) b.rbox(s * .40, 1.52, 0, .035, .25, .62, .012, '#d9a86c', E(0, 0, -s * .75)); const z = new THREE.Shape(); z.moveTo(.05, .42); z.lineTo(-.17, .02); z.lineTo(-.02, .02); z.lineTo(-.08, -.10); z.lineTo(.18, .20); z.lineTo(.03, .20); z.lineTo(.15, .42); b.add(new THREE.ExtrudeGeometry(z, { depth: .06, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), new THREE.Matrix4().setPosition(0, 1.47, -.03), L); } },
  // A harbour seal with a sailor hat.
  tide: { P:[[0,.80,0],[.47,.92,.03],[-.47,.92,.03],[.19,.42,0],[-.19,.42,0],[0,1.43,0]],
    face:[0,1.02,.65,.52], fz:(x,y)=>.46*Math.sqrt(Math.max(.04,1-(x/.55)**2-((y-.93)/.58)**2))+.014,
    make(b){
      const teal='#087881',cream='#fff9de';
      b.ball(0,.93,0,1,cream,.55,.58,.46,null,30);
      b.cyl(0,.59,0,.47,.095,teal,.45,26);
      b.rbox(0,.51,.43,.19,.22,.07,.028,'#ff7b59',E(.12,0,.72));
      limb(b,this.P,cream,cream,teal,'#58d7b5');
      b.on(5);
      b.cyl(0,1.46,0,.34,.22,teal,.41,28);
      b.cyl(0,1.56,0,.374,.059,cream,.374,28);
      b.ball(0,1.52,.322,.065,'#ffc733',1,1,.52);
    }},
  // A portable speaker with a dancing pair of headphones.
  beat: { P:[[0,.80,0],[.49,.9,0],[-.49,.9,0],[.22,.4,0],[-.22,.4,0],[0,1.36,-.05]],
    face:[0,1.04,.78,.53],fz:()=>.345,
    make(b){
      const red='#fa5e29',ink='#451a35',w='#fff0be';
      b.rbox(0,.91,0,.94,1.03,.58,.11,red);
      b.rbox(0,1.04,.296,.84,.585,.09,.045,w);
      for(const i of [-1,1]){
        b.ball(.26*i,.575,.28,.121,ink,1,1,.27);
        b.ball(.26*i,.575,.316,.061,'#ffb628',1,1,.26);
      }
      limb(b,this.P,ink,red,ink,w);
      b.on(5);
      const band=new THREE.TorusGeometry(.53,.047,8,30,Math.PI);
      b.add(band,new THREE.Matrix4().setPosition(0,1.09,-.027),ink);
      for(const i of [-1,1])b.rbox(.533*i,1.11,0,.13,.29,.32,.055,ink);
    }},
  // A little forester with leaves on its cap.
  pine: { P:[[0,.8,0],[.45,.93,0],[-.45,.93,0],[.2,.4,0],[-.2,.4,0],[0,1.32,0]],
    face:[0,.94,.68,.53],fz:(x,y)=>Math.sqrt(Math.max(.02,.47*.47-x*x))+.012,
    make(b){
      const green='#1c6742',light='#76bf53',wood='#ffcf83';
      b.cyl(0,.88,0,.47,.94,wood,.47,30);
      b.cyl(0,.51,0,.49,.22,green,.49,28);
      limb(b,this.P,wood,green,wood,green);
      b.on(5);
      b.ball(0,1.34,0,.54,green,1,.46,1,null,26);
      b.cyl(0,1.31,.14,.48,.045,light,.45,26);
      for(const i of [-1,1]) b.ball(.116*i,1.64,.02,.18,light,.55,1,.46,E(0,0,-i*.88));
    }},
  // A blue camera and its tilting flash.
  flare: { P:[[0,.8,0],[.51,.92,0],[-.51,.92,0],[.2,.46,0],[-.2,.46,0],[0,1.39,0]],
    face:[0,.99,.70,.57], fz:()=>.419,
    make(b){
      const blue='#2557bc',w='#e1f8ff',pink='#ff98c1';
      b.rbox(0,.93,0,1.04,.96,.56,.105,blue);
      b.cyl(0,.99,.315,.422,.13,pink,.42,32,E(1.571,0,0));
      b.cyl(0,.99,.388,.377,.052,w,.377,32,E(1.571,0,0));
      b.rbox(-.365,1.404,0,.144,.075,.22,.028,pink);
      limb(b,this.P,blue,w,blue,pink);
      b.on(5);
      b.rbox(0,1.48,0,.45,.26,.27,.06,'#202e69');
      b.rbox(0,1.50,.145,.36,.153,.045,.018,w);
    }},
  crown: { P: [[0, .80, 0], [.48, .96, .03], [-.48, .96, .03], [.20, .40, 0], [-.20, .40, 0], [0, 1.18, -.42]], face: [0, .86, .70, .48], fz: (x, y) => .49 * Math.sqrt(Math.max(.05, 1 - (x / .56) ** 2)) * (1 - .10 * ((y - .86) / .3) ** 2) + .012, make(b) {
    const Rr = '#c5304a', G = '#ffd36b', I = '#fff6e6'; const pr = [[0, .36], [.36, .36], [.47, .42], [.53, .58], [.545, .80], [.535, 1.02], [.50, 1.14], [0, 1.15]].map(p => new THREE.Vector2(...p)), L = new THREE.LatheGeometry(pr, 36); b.add(L, new THREE.Matrix4().makeScale(1, 1, .92), I); b.cyl(0, 1.135, 0, .528, .06, G, .515, 36); b.cyl(0, .435, 0, .478, .05, Rr, .492, 36); b.ball(0, 1.13, 0, .45, '#ffffff', 1, .20, .90, null, 22); for (let i = 0; i < 16; i++) b.ball(Math.sin(i * 2.4) * .33 * Math.sqrt(i / 16), 1.205 - .05 * (i / 16), Math.cos(i * 2.4) * .30 * Math.sqrt(i / 16), .045, '#ffffff', 1.3, .7, .9, null, 8); b.rbox(0, .50, .455, .26, .11, .05, .02, '#5a0b1b', E(.12, 0, 0)); for (const x of [-.07, 0, .07]) b.ball(x, .50, .485, .020, x ? G : '#7be0a0'); limb(b, this.P, Rr, G, Rr, G);
    b.on(5); const q = [[.50, 1.17], [.49, 1.25], [.40, 1.36], [.22, 1.43], [0, 1.45]].map(p => new THREE.Vector2(...p)); b.add(new THREE.LatheGeometry(q, 36), new THREE.Matrix4().makeScale(1, 1, .92), Rr); b.cyl(0, 1.172, 0, .505, .014, I, .505, 36); b.cyl(0, 1.475, 0, .205, .10, G, .235, 28); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.cyl(Math.sin(a) * .215, 1.585, Math.cos(a) * .215, .062, .15, G, .004, 8); b.ball(Math.sin(a) * .222, 1.672, Math.cos(a) * .222, .030, i % 2 ? '#ffffff' : '#ff6a7e'); } } },
});
// faces are drawn once: calm, joy, shock, tears
function faces(id) {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 288; const g = c.getContext('2d'); const D = id === 'iron' ? '#15161b' : '#2a1a2a'; for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 384 + 192, 144); g.lineCap = 'round'; g.lineJoin = 'round'; if (id === 'iron') { g.fillStyle = '#f3e4c8'; g.beginPath(); g.roundRect(-170, -112, 340, 226, 54); g.fill(); } for (const s of [-1, 1]) { const x = s * 78; g.fillStyle = 'rgba(255,120,130,.55)'; g.beginPath(); g.ellipse(s * 134, 34, 30, 18, 0, 0, 7); g.fill(); g.strokeStyle = D; g.fillStyle = D; g.lineWidth = 15; if (i === 1) { g.beginPath(); g.moveTo(x - 32, 0); g.quadraticCurveTo(x, -52, x + 32, 0); g.stroke(); } else if (i === 3) { g.beginPath(); g.moveTo(x - 30, -18); g.quadraticCurveTo(x, 14, x + 30, -18); g.stroke(); g.fillStyle = '#7fd0f7'; for (const [dx, h] of [[-12, 86], [14, 66]]) { g.beginPath(); g.roundRect(x + dx - 9, 4, 18, h, 9); g.fill(); } } else { const r = i === 2 ? [25, 34] : [27, 40]; g.fillStyle = i === 2 ? '#ffffff' : D; g.beginPath(); g.ellipse(x, -14, r[0], r[1], 0, 0, 7); g.fill(); if (i === 2) { g.lineWidth = 9; g.stroke(); g.fillStyle = D; g.beginPath(); g.arc(x, -12, 9, 0, 7); g.fill(); } else { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 8, -30, 10, 13, 0, 0, 7); g.ellipse(x + 9, 6, 5, 6, 0, 0, 7); g.fill(); } } if (id === 'iron') { g.strokeStyle = D; g.lineWidth = 19; g.beginPath(); const t = i === 3 || i === 2 ? -s * 14 : s * 12; g.moveTo(x - 34, -78 - t * (s > 0 ? 1 : 1)); g.lineTo(x + 34, -78 + t); g.stroke(); } }
    g.strokeStyle = D; g.lineWidth = 12; if (i === 0) { g.beginPath(); g.moveTo(-26, 34); g.quadraticCurveTo(-13, 54, 0, 36); g.quadraticCurveTo(13, 54, 26, 34); g.stroke(); } else if (i === 1) { g.fillStyle = '#a3213a'; g.beginPath(); g.moveTo(-46, 24); g.quadraticCurveTo(0, 38, 46, 24); g.quadraticCurveTo(38, 92, 0, 92); g.quadraticCurveTo(-38, 92, -46, 24); g.fill(); g.lineWidth = 9; g.stroke(); g.fillStyle = '#ff8896'; g.beginPath(); g.ellipse(0, 78, 24, 13, 0, 0, 7); g.fill(); } else if (i === 2) { g.fillStyle = '#a3213a'; g.beginPath(); g.ellipse(0, 58, 18, 24, 0, 0, 7); g.fill(); g.lineWidth = 9; g.stroke(); } else { g.beginPath(); g.moveTo(-34, 68); g.quadraticCurveTo(-17, 40, 0, 58); g.quadraticCurveTo(17, 76, 34, 52); g.stroke(); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}
const VS = o => `attribute vec3 color; attribute float aG; uniform mat4 uM[6]; varying vec3 vN,vW,vC; varying vec2 vU; void main(){ mat4 M=uM[int(aG+.5)]; vec4 w=M*vec4(position,1.); vN=normalize(mat3(M)*normal); ${o} vW=w.xyz; vC=color; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const steamV = 'attribute float aK; uniform float uTime,uS; uniform vec3 uAt; varying float vA; varying vec2 vU; void main(){ float t=fract(uTime*.9+aK*.37); vU=position.xy*2.; vA=(1.-t)*smoothstep(0.,.15,t)*uS; vec3 c=uAt+vec3(sin(aK*9.+t*3.)*.16,t*.75,cos(aK*7.+t*2.)*.12); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*(.18+.42*t); gl_Position=vA>.01?projectionMatrix*v:vec4(2.,2.,2.,1.); }';

export class Mascot {
  constructor(id, x, z, yaw, side) {
    const K = this.K = KIND[id]; this.id = id; this.x = x; this.z = z; this.yaw = yaw; this.side = side; const b = new Parts(); K.make(b); this.M = K.P.map(() => new THREE.Matrix4()); const geo = b.geo(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); this.u = { ...shared, uM: { value: this.M } };
    const body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS(''), fragmentShader: `precision highp float; varying vec3 vN,vW,vC; uniform vec3 uLight; uniform float uInk,uDim; ${GL} void main(){ vec3 n=normalize(vN); float l=dot(n,uLight), w=fwidth(l)+.01, k=smoothstep(.10-w,.10+w,l); vec3 c=mix(vC*vec3(.87,.865,.945),vC,k); vec3 V=normalize(cameraPosition-vW); c=mix(c,min(c+.16,vec3(1.)),smoothstep(.70,.74,1.-max(dot(n,V),0.))*k); c=air(c,vW); c=focus(c,uDim); float q=dot(vC,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.42,.46,q)),uInk); gl_FragColor=vec4(c,1.); }` })), line = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, vertexShader: VS('w.xyz+=vN*clamp(length(cameraPosition-w.xyz)*.0016,.006,.018);'), fragmentShader: 'void main(){ gl_FragColor=vec4(.20,.12,.18,1.); }' }));
    // the face lies on the curve of the body
    const [fx, fy, fw, fh] = K.face, f = new THREE.PlaneGeometry(fw, fh, 14, 10), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + fx, Y = p.getY(i) + fy; p.setXYZ(i, X, Y, K.fz(X, Y)); } f.computeVertexNormals(); f.setAttribute('aG', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1)); f.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); this.fu = { ...this.u, uMap: { value: faces(id) }, uF: { value: 0 }, uB: { value: 1 } };
    const face = new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: this.fu, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: VS(''), fragmentShader: `precision highp float; varying vec3 vN,vW; varying vec2 vU; uniform sampler2D uMap; uniform float uF,uB,uInk,uDim; ${GL} void main(){ vec2 q=vU; if(uB<.99){ float y=(q.y-.55)/max(uB,.08)+.55; if(q.y>.40&&q.y<.72) q.y=clamp(y,.02,.98); } vec4 t=texture2D(uMap,vec2((uF+clamp(q.x,.004,.996))/4.,q.y)); if(t.a<.02) discard; vec3 c=t.rgb; c=air(c,vW); c=focus(c,uDim); c=mix(c,vec3(smoothstep(.42,.46,dot(t.rgb,vec3(.3,.55,.15)))),uInk); gl_FragColor=vec4(c,t.a); }` })); face.renderOrder = 3; this.sh = groundShade([[0, 0, .30, .24, .24, .34]]); this.g = new THREE.Group(); this.g.add(body, line, face, this.sh); for (const m of [body, line, face]) m.frustumCulled = false;
    if (id === 'crown') { const s = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); s.index = q.index; s.setAttribute('position', q.attributes.position); s.setAttribute('aK', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 9 }, (_, i) => i), 1)); s.instanceCount = 9; this.su = { ...shared, uS: { value: 0 }, uAt: { value: new THREE.Vector3() } }; const m = new THREE.Mesh(s, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: steamV, fragmentShader: 'precision highp float; varying float vA; varying vec2 vU; void main(){ float d=length(vU); gl_FragColor=vec4(1.,1.,1.,smoothstep(1.,.75,d)*vA*.85); }' })); m.frustumCulled = false; m.renderOrder = 6; this.g.add(m); }
    this.t = Math.random() * 9; this.st = 'idle'; this.s0 = 0; this.a = { y: 0, sq: 1, ry: 0, rz: 0, rx: 0, l: [0, 0], f: [0, 0], g: [0, 0], top: 0, x: 0 }; this.blink = 2; this.want = 'idle'; this.root = new THREE.Matrix4(); this.m1 = new THREE.Matrix4(); this.m2 = new THREE.Matrix4(); this.e = E(0, 0, 0); this.spin = 0;
  }
  go(s, wait = 0) { this.nextS = s; this.wait = wait; }
  react(e) { if (e.type === 'point') { const w = e.win === this.side; this.go(w ? (e.over || e.special || e.rally > 5 ? 'party' : 'joy') : 'cry', w ? .15 : .30); } else if (e.type === 'newRally' || e.type === 'serveReady') this.go('idle'); else if (e.type === 'serve') this.go('beat'); else if (e.type === 'jump') this.go(e.p.team === this.side ? 'hope' : 'fear'); else if (e.type === 'recv') this.go('beat', .1); }
  update(dt) {
    this.t += dt; if (this.nextS && (this.wait -= dt) <= 0) { if (this.nextS !== this.st) { this.st = this.nextS; this.s0 = this.t; } this.nextS = null; } const t = this.t - this.s0, T = this.t, a = this.a, s = this.st, S = Math.sin, k = r => 1 - Math.exp(-dt * r); let y = 0, sq = 1, rz = 0, rx = 0, ry = 0, x = 0, al = [.12, .12], af = [0, 0], lg = [0, 0], top = 0, face = 0;
    if (s === 'idle') { const b = S(T * 3.1); sq = 1 + b * .018; rz = S(T * 1.55) * .05; al = [.18 + b * .06, .18 + b * .06]; const w = (T % 9) / 9; if (w < .28) { al[1] = 2.45 + S(T * 11) * .32; rz += .06; } } // waves to the stands now and then
    else if (s === 'beat') { const f = T * 2.3, b = Math.abs(S(f * Math.PI)); y = b * .07; sq = .94 + b * .10; rz = S(f * Math.PI * .5) * .09; al = [.95 + S(f * Math.PI) * .25, .95 + S(f * Math.PI) * .25]; af = [1.05, 1.05]; lg = [S(f * Math.PI * .5) * .25, -S(f * Math.PI * .5) * .25]; }
    else if (s === 'hope') { sq = .90; al = [1.0, 1.0]; af = [1.1, 1.1]; rz = S(T * 22) * .015; face = 1; } else if (s === 'fear') { sq = .92; al = [2.0, 2.0]; af = [.7, .7]; rz = S(T * 26) * .02; face = 2; }
    else if (s === 'joy' || s === 'party') { const f = t * 1.75, h = Math.abs(S(f * Math.PI)), n = Math.floor(f); y = h * (s === 'party' ? .42 : .30); sq = .84 + h * .26; al = [2.5 + S(t * 15) * .25, 2.5 - S(t * 15) * .25]; lg = [h * .5, -h * .5]; ry = s === 'party' && t < 6 ? t * 3.6 * (n % 4 < 2 ? 1 : 1) : 0; rz = S(f * Math.PI) * .10; top = h * .9; face = 1; if (t > (s === 'party' ? 6 : 3.4)) { ry = 0; y *= .5; al = [1.6 + S(t * 9) * .7, 1.6 + S(t * 9) * .7]; } }
    else if (s === 'cry') { const d = Math.min(1, t / .35); if (t < .7) { face = 2; sq = 1.06; al = [1.9, 1.9]; } else { face = 3; rx = .22 * d; sq = .90 + S(T * 7) * .012; rz = S(T * 6.2) * .055; al = t < 3.2 ? [1.75, 1.75] : [.10, .10]; af = t < 3.2 ? [1.45, 1.45] : [0, 0]; } if (t > 5) { face = 0; } }
    const q = k(16), q2 = k(22); a.y += (y - a.y) * q2; a.sq += (sq - a.sq) * q; a.rz += (rz - a.rz) * q; a.rx += (rx - a.rx) * q; this.spin = ry ? ry : this.spin % 6.2832 > .1 ? Math.min(6.2832, this.spin % 6.2832 + dt * 7) : 0; a.top += (top - a.top) * q2; for (const i of [0, 1]) { a.l[i] += (al[i] - a.l[i]) * q; a.f[i] += (af[i] - a.f[i]) * q; a.g[i] += (lg[i] - a.g[i]) * q; }
    if ((this.blink -= dt) < -.13) this.blink = 1.5 + Math.random() * 3; this.fu.uF.value = face; this.fu.uB.value = face === 0 && this.blink < 0 ? .1 : 1;
    // feet stay on the floor while the body squashes; each part turns about its own joint
    const P = this.K.P, R = this.root.makeRotationFromEuler(this.e.set(0, this.yaw + this.spin, 0)).setPosition(this.x, 0, this.z), sx = 1 / Math.sqrt(a.sq), m1 = this.m1, m2 = this.m2, B = this.M[0]; B.copy(R).multiply(m1.makeTranslation(0, a.y + .38, 0)).multiply(m1.makeRotationFromEuler(this.e.set(a.rx, 0, a.rz))).multiply(m1.makeScale(sx, a.sq, sx)).multiply(m1.makeTranslation(0, -.38, 0));
    for (const [i, sd] of [[1, 1], [2, -1]]) { const p = P[i], j = i - 1; this.M[i].copy(B).multiply(m1.makeTranslation(p[0], p[1], p[2])).multiply(m1.makeRotationFromEuler(this.e.set(-a.f[j] * .55, sd * -a.f[j] * .9, sd * a.l[j], 'YXZ'))).multiply(m2.makeTranslation(-p[0], -p[1], -p[2])); this.e.order = 'XYZ'; }
    for (const i of [3, 4]) { const p = P[i], j = i - 3; this.M[i].copy(R).multiply(m1.makeTranslation(p[0], p[1] + a.y * .92, p[2])).multiply(m1.makeRotationFromEuler(this.e.set(a.g[j], 0, 0))).multiply(m2.makeTranslation(-p[0], -p[1], -p[2])); }
    { const p = P[5]; this.M[5].copy(B).multiply(m1.makeTranslation(p[0], p[1], p[2])).multiply(m1.makeRotationFromEuler(was(this.id) === 'crown' ? this.e.set(-a.top * .75, 0, 0) : was(this.id) === 'gale' ? this.e.set(0, this.t * (1.2 + a.top * 5) % 6.2832, 0) : this.e.set(S(T * 9) * a.top * .12, 0, S(T * 7) * a.top * .12))).multiply(m2.makeTranslation(-p[0], -p[1], -p[2])); }
    if (this.su) { this.su.uS.value += ((s === 'joy' || s === 'party' ? 1 : 0) - this.su.uS.value) * k(4); this.su.uAt.value.set(this.x, 1.25 + a.y, this.z); } this.sh.position.set(this.x, 0, this.z);
  }
}
