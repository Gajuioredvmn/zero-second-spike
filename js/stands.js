// The stands: seats, aisles, a crowd of real figures (photographed from the same characters that play), flags, banners and the light boards round the court.
import * as THREE from './vendor/three.module.min.js';
import { FanRows } from './supporter.js';
import { shared } from './figure.js';

const col = c => new THREE.Color(c), FONT = '"Vb",sans-serif';
export const ROWS = 7, X0 = 11.4, Z0 = 17.2, DX = .84, DY = .50, Y0 = .56, rowY = i => Y0 + i * DY, FAR = X0 + ROWS * DX, FARZ = Z0 + ROWS * DX, AISLE = [-10.6, -3.6, 3.6, 10.6], AISLEZ = [-4.6, 4.6], TOP = rowY(ROWS);
// Cantilevered upper bowl. These runs also drive the instanced seats,
// so every spectator has a real tread underneath them.
export const DECKS=[];
for(const side of [-1,1]){
  DECKS.push({side,edge:14.48,along:0,width:36,rows:3,sidewall:true,first:8});
  DECKS.push({side,edge:18.45,along:0,width:30,rows:3,sidewall:false,first:8});
  DECKS.push({side,edge:15.45,along:0,width:32,rows:4,sidewall:true});
  for(const along of [-12.7,12.7])
    DECKS.push({side,edge:20.25,along,width:7.4,rows:2,sidewall:false});
}
export const deckHeight=i=>6.46+i*.52;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const AIR = `vec3 air(vec3 c,vec3 w){ float d=length(cameraPosition-w); return mix(c,vec3(.80,.905,.955),smoothstep(8.,37.,d)*.48); } vec3 focus(vec3 c,float k){ float l=dot(c,vec3(.3,.55,.15)); return mix(c,mix(vec3(l),vec3(1.),.62)*vec3(.93,.985,1.),k); }`;
let CR = null, CD = null; export const crowdNow = () => CD; export const loadCrowd = () => CR = CR || Promise.all([fetch('assets/crowd.json').then(r => r.json()), new Promise((a, b) => new THREE.TextureLoader().load('assets/crowd.webp', t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; a(t); }, null, b))]).then(([j, t]) => { const n = j.np * j.nj * 3, d = new Float32Array(n * 2 * 4); for (let i = 0; i < n; i++) { const [u, v, w, h, x, y] = j.r.slice(i * 6, i * 6 + 6); d.set([u / j.w, v / j.h, w / j.w, h / j.h], i * 4); d.set([x / j.ppm, y / j.ppm, w / j.ppm, h / j.ppm], (n + i) * 4); } const q = new THREE.DataTexture(d, n, 2, THREE.RGBAFormat, THREE.FloatType); q.needsUpdate = true; return CD = { j, t, q }; });

// One clock for the stands and the mix. The four recordings have two
// eight-beat phrases apiece. Keep the same club until the next phrase.
export class Supporters {
  constructor(away) {
    this.away=away;
    this.call=new THREE.Vector4();
    this.reaction=new THREE.Vector4(0,10,-1,0);
    this.beat=0;
    this.age=10;
    this.quiet=false;
    this.power=0;
    this.winner=-1;
    this.pan=0;
  }
  event(e,m) {
    switch(e.type) {
      case 'newRally':
        this.next=e.serving;
        this.quiet=false;
        this.phrase=null;
        this.age=10;
        this.power=0;
        break;
      case 'serveReady':
        this.next=e.p.team;
        break;
      case 'recv':
      case 'set':
        // A save breaks the hush, even if the same team attacks again.
        this.next=e.p.team;
        this.quiet=false;
        break;
      case 'jump': {
        // Ordinary spikes already have a short dip on contact. Save the
        // sustained hush for the opening attack, a rally or a big swing.
        const [a,b]=m.score;
        const close=Math.max(a,b)>=m.opt.target-2 && Math.abs(a-b)<=1;
        this.quiet=m.matchPoint()>=0 || (e.opt!=='SV' &&
          (close || m.cross>=4 || (a+b===0 && e.grade==='p') ||
           m.hit?.aiSpecial || m.hit?.zero || (!e.p.team && m.ready())));
        break;
      }
      case 'attack':
      case 'serve':
        this.quiet=!!(this.quiet || e.special || e.charge>=.9 || e.zero ||
          m.matchPoint()>=0 || (e.kind==='spike' && e.speed>=28));
        break;
      case 'block':
        if(e.result==='stuff')this.quiet=true;
        break;
      case 'floor':
        this.landX=e.pos.x;
        break;
      case 'point':
        this.power=e.over ? 1 : this.quiet || e.special || e.rally>=5 ? .9 : .56;
        this.quiet=false;
        this.winner=e.win;
        this.origin=Math.sign(this.landX || 0) || (e.win ? 1 : -1);
        this.landX=0;
        this.age=0;
        break;
    }
  }
  frame(dt,m,beat,camera) {
    this.beat=beat ?? (this.beat+dt*172/60);
    const n=Math.floor(this.beat/8);
    if(n!==this.phrase){
      this.phrase=n;
      this.team=this.next ?? m.serving;
      this.bank=n%2===0 ? -1 : 1;
    }
    // Project both banks onto the current lens's horizontal axis. Dampen
    // the pan as the broadcast camera moves round the net.
    const right=camera.matrixWorld.elements;
    this.pan+=(this.bank*.73*right[0]+(this.team ? -.24 : .24)*right[8]-this.pan)*(1-Math.exp(-dt*9));
    const active=!this.quiet && !m.over && m.state!=='point' && m.state!=='timeout';
    const wait=m.state==='serveWait' || m.state==='preServe';
    const volume=active ? (wait ? 1 : m.state==='toss' ? .24 : .56) : 0;
    this.call.set(this.team,this.bank,this.beat-8*n,volume);
    this.age=Math.min(10,this.age+dt);
    this.reaction.set(this.quiet ? 1 : 0,this.age,this.winner,this.power);
    return this;
  }
}

export class Stands {
  constructor(g, home, away, crowd, host=home) { this.hostSide=host===away?1:0; this.support=new Supporters(away.id); this.g = g; this.home = home; this.away = away; this.C = crowd; this.chant = [.2, .2]; this.run = 0; this.rw = -1; this.mood = { cheer: this.chant, sad: [0, 0], tense: 0, wave: 0, flash: 0 }; this.seats(); this.people(); this.flags(); this.boards(); }
  // Retain visiting sections around their flags and behind their baseline.
  // Both side galleries and the middle of the upper tiers are home seats.
  section([x,,z,,row]){
    if(row>=ROWS || Math.abs(z)<6.3 || (Math.abs(x)<4 && row>=3))return this.hostSide;
    return z>0?0:1;
  }
  // every place in the house: [x, y, z, facing, row, along]
  places() {
    if (this.P) return this.P; const P = []; for (let i = 0; i < ROWS; i++) { const y = rowY(i), off = X0 + i * DX, zf = Z0 + i * DX; for (const s of [-1, 1]) for (let z = -15.9; z <= 15.91; z += .60) if (AISLE.every(a => Math.abs(z - a) > .72)) P.push([s * off, y, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, i, z]); const m = 9.9 + i * .78; for (const s of [-1, 1]) for (let x = -Math.floor(m / .6) * .6; x <= m + .01; x += .60) if (AISLEZ.every(a => Math.abs(x - a) > .72)) P.push([x, y, s * zf, s > 0 ? Math.PI : 0, i, x]); }
    for(const {side,edge,along,width,rows,sidewall,first=0} of DECKS){
      for(let i=0;i<rows;i++)for(let a=.5-width*.5;a<width*.5-.35;a+=.61){
        const x=along+a, z=side*(edge+DX*(i+.5));
        if((sidewall || first) && (sidewall?AISLE:AISLEZ).some(t=>Math.abs(t-x)<.62))continue;
        P.push([sidewall?z:x,deckHeight(first+i),sidewall?x:z,
          sidewall?-side*Math.PI/2:side>0?Math.PI:0,ROWS+first+i,x]);
      }
    }
    return this.P = P;
  }
  seats() {
    const P = this.places(), g = new THREE.InstancedBufferGeometry(), p = [], n = [], ix = []; const box = (x, y, z, w, h, d, tilt = 0) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateX(tilt); b.translate(x, y, z); const o = p.length / 3; p.push(...b.attributes.position.array); n.push(...b.attributes.normal.array); for (const k of b.index.array) ix.push(o + k); }; box(0, .42, .02, .50, .055, .42); box(0, .66, -.24, .50, .40, .045, -.12); box(0, .20, -.05, .06, .42, .20);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); const a = new Float32Array(P.length * 4), c = new Float32Array(P.length * 3), H = [col('#ff7a5e'), col('#ff8f74')], A = [col(this.away.id === 'iron' ? '#ffcf52' : this.away.col.main).lerp(col('#fff'), .22), col(this.away.id === 'iron' ? '#ffd970' : this.away.col.main).lerp(col('#fff'), .34)]; P.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); const s = this.section(q) ? A : H, k = s[(q[4] + Math.round(q[5] / .6)) & 1]; c.set([k.r, k.g, k.b], i * 3); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = P.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: 'attribute vec4 iP; attribute vec3 iC; varying vec3 vC,vN,vW; void main(){ float c=cos(iP.w),s=sin(iP.w); vec3 p=position; vec3 w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iP.xyz; vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c); vC=iC; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `precision highp float; varying vec3 vC,vN,vW; uniform vec3 uLight; uniform float uInk,uDim; ${AIR} void main(){ float l=dot(normalize(vN),uLight); vec3 c=vC*mix(vec3(.86,.88,.96),vec3(1.),smoothstep(-.05,.30,l)); c=air(c,vW); c=focus(c,uDim); c=mix(c,vec3(.95),uInk); gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; this.g.add(m);
  }
  people() {
    const { j, t, q } = this.C, P = this.places().filter(() => rnd() < .90), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); b.translate(.5, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); const a = new Float32Array(P.length * 4), c = new Float32Array(P.length * 4); let last = -1; P.forEach((s, i) => { let k; do { k = Math.floor(rnd() * j.np); } while (k === last); last = k; const side = rnd()<.12 ? 2 : this.section(s); a.set([s[0], s[1], s[2] + 0, s[3]], i * 4); c.set([rnd(), side, k, rnd()], i * 4); }); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = P.length; this.count = P.length;
    const H = this.home, A = this.away, iron = A.id === 'iron'; const u = this.u = { ...shared, uMap: { value: t }, uQ: { value: q }, uN: { value: new THREE.Vector2(j.nj, j.np * j.nj * 3) }, uCheer: { value: new THREE.Vector3(.2, .2, .2) }, uSad: { value: new THREE.Vector3() }, uTense: { value: 0 }, uWave: { value: new THREE.Vector2(0, 0) }, uHA: { value: col('#ff5236') }, uHB: { value: col('#ffffff') }, uAA: { value: col(iron ? '#ffc21a' : A.col.main) }, uAB: { value: col(iron ? '#2b2d34' : A.col.acc) } };
    u.uCall={value:this.support.call};
    u.uBreak={value:this.support.reaction};
    u.uOrigin={value:0};
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, alphaToCoverage: true, side: THREE.DoubleSide,
      vertexShader: `precision highp float; precision highp sampler2D; attribute vec4 iA,iB; uniform sampler2D uQ; uniform vec2 uN,uWave; uniform vec3 uCheer,uSad; uniform float uTime,uTense,uOrigin; uniform vec4 uCall,uBreak; varying vec2 vU; varying vec3 vW; varying vec4 vI;
        float h1(float n){ return fract(sin(n*78.233)*43758.5453); }
        void main(){
          if(iA.y<1.4){gl_Position=vec4(2.,2.,2.,1.);return;}
          float r=iB.x, side=iB.y, t=uTime; float lv=side<.5?uCheer.x:side<1.5?uCheer.y:max(uCheer.x,uCheer.y)*.72, sd=side<.5?uSad.x:side<1.5?uSad.y:0.;
          float along=(abs(iA.x)>11.?iA.z:iA.x+30.)*.115; float wv=uWave.x*smoothstep(.62,1.,sin(along-uWave.y)); lv=max(lv,wv);
          float beat=floor(t*(4.2+r*.8)+r*9.), slow=floor(t*.42+r*31.), k=h1(slow+r*57.); float pose, hop=0.; float two=mod(beat,2.);
          if(sd>.15+.75*iB.w) pose=8.; else if(lv>.36+.60*r){ float it=step(.42,iB.w); two=mod(floor(t*(2.1+r*.7)+r*9.),2.); pose=it>.5?6.+two:4.+two; hop=abs(sin((t*(2.1+r*.7)+r*9.)*3.14159))*(.05+.10*lv); }
          else if(lv>.14+.42*iB.w) pose=2.+two; else if(uTense>.18+.8*r) pose=k>.86?9.:1.; else pose=k>.90?9.:k>.80?2.+two:k>.62?1.:0.;
          // Match the two shouts and the answering claps in the team recording.
          // Aisles divide the bank. Each row has its own small propagation delay.
          float bank=sign(iA.x), row=iA.y*.036, lag=row+.14*iB.w+.045*r;
          float lead=1.-step(.5,abs(bank-uCall.y));
          float voice=1.-step(.5,abs(side-uCall.x));
          float phase=uCall.z-.24*lag;
          float chant=uCall.w*voice;
          float answer=smoothstep(3.7,4.1,phase);
          float calling=chant*mix(lead,1.-lead,answer);
          float accent=max(0.,sin(phase*3.14159+1.15-r*.38));
          float hit=uBreak.y-lag-.18*step(.5,abs(bank-uOrigin));
          float win=1.-step(.5,abs(side-uBreak.z));
          float big=step(.8,uBreak.w);
          float ovation=smoothstep(.11,.57,hit)*(1.-smoothstep(1.06+big*.8,2.1+big*1.5,hit));
          float part=side>1.5 ? mix(.28,.91,big) : mix(.0,.31*big,1.-win)+win;
          float rise=ovation*part*min(1.,uBreak.w*1.43);
          float waiting=uBreak.x;
          lv*=1.-waiting;
          if(waiting>.5){
            pose=r<.82?1.:9.;
            hop=0.;
          }else if(uBreak.y<.68 || ovation>.01){
            // Lean, stand, then throw both arms up in staggered banks.
            hop=0.;
            if(hit<.105)pose=1.;
            else if(rise>.10+.76*r){
              pose=rise>.66 && iB.w>.21 ? 6.+two : 4.+two;
              hop=max(0.,sin((hit-.14)*(10.+r*3.)))*rise*.145;
            }else if(win>.5 || side>1.5)pose=2.+two;
            else pose=8.;
          }else if(calling>.13+.36*r){
            pose=answer>.5 ? 2.+mod(floor(phase*2.+r*.27),2.) :
              (iB.w>.55 ? 6. : 4.)+step(.48,accent);
            hop=answer>.5 ? 0. : .085*accent*calling;
            lv=max(lv,calling);
          }else if(chant>.16 && sd<.16){
            pose=r<.57 ? 2.+mod(floor(phase*2.+r*.4),2.) : 1.;
            hop=0.;
          }
          // Under the overhang, jump with arms at shoulder height.
          if(iA.y>2.99 && iA.y<4. && pose>=6. && pose<8.)pose-=2.;
          vec2 d=cameraPosition.xz-iA.xz; float dl=max(length(d),.01); d/=dl; float f=iA.w; float an=atan(d.x*cos(f)-d.y*sin(f),d.x*sin(f)+d.y*cos(f)); float aa=abs(an), sv=aa<.31?0.:aa<.93?1.:2.; float id=(iB.z*uN.x+pose)*3.+sv; vec4 uvr=texelFetch(uQ,ivec2(int(id+.5),0),0), ps=texelFetch(uQ,ivec2(int(id+.5),1),0);
          float mir=an<0.?-1.:1.; if(sv<.5) mir=h1(r*13.)>.5?1.:-1.; vec2 e=vec2(ps.x+position.x*ps.z,ps.y+position.y*ps.w); float sway=sin(t*1.7+r*40.)*.012;
          float yell=max(rise,smoothstep(.34,.98,lv)*(1.-sd));
          if(uBreak.y<.68 || ovation>.01){
            float lift=smoothstep(.02+.76*r,.32+.76*r,rise);
            if(pose>=4. && pose<8.)e.y-=.36*(1.-lift);
            else if(win>.5 || side>1.5)e.y+=.16*lift;
          }
          sway*=1.-waiting*.85;
          float surge=sin(t*(8.+1.8*r)+r*18.+.29*iA.y);
          sway+=yell*.047*surge;
          hop+=yell*(.025+.045*iB.w)*max(0.,surge);
          e.x+=sway*e.y; e.x*=mir; vec3 rt=vec3(d.y,0.,-d.x); vec3 w=iA.xyz+rt*e.x+vec3(0.,e.y+hop,0.); w.xz+=d*.05; float up=step(3.5,pose)*step(pose,7.5); w.xz+=vec2(sin(f),cos(f))*(.04+up*.27); vU=vec2(uvr.x+position.x*uvr.z,uvr.y+(1.-position.y)*uvr.w); vW=w; vI=vec4(side,r,iB.z,iB.w); gl_Position=dl<2.4?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; varying vec4 vI; uniform sampler2D uMap; uniform vec3 uHA,uHB,uAA,uAB; uniform float uInk,uDim; ${AIR}
        vec3 pal(float r){ return r<.2?vec3(.98,.98,.97):r<.4?vec3(.62,.82,.93):r<.55?vec3(1.,.85,.48):r<.7?vec3(.74,.90,.76):r<.85?vec3(1.,.72,.74):vec3(.80,.76,.95); }
        void main(){
          // Only the spectator atlas loses fine detail with depth. Keep the
          // ball, outlines, net, timing indicators and faces on court sharp.
          float farSeat=smoothstep(10.,33.,length(cameraPosition-vW));
          vec4 t=texture2D(uMap,vU,.72*farSeat);
          float a=(t.a-.45)/max(fwidth(t.a),.0001)+.5; if(a<.02) discard; vec3 c=t.rgb; float k1=smoothstep(.16,.40,min(c.r,c.b)-c.g), k2=smoothstep(.16,.40,c.g-max(c.r,c.b)); float fan=vI.x<1.5?step(vI.w,.84):0.; vec3 A=vI.x<.5?uHA:uAA, B=vI.x<.5?uHB:uAB; vec3 m1=mix(pal(vI.y),A,fan), m2=vI.x<1.5?B:vec3(1.); float v1=max(c.r,c.b), v2=c.g; vec3 s=vec3(.74,.71,.86); c=mix(c,mix(m1*s,m1,smoothstep(.78,.92,v1))*smoothstep(.0,.55,v1),k1); c=mix(c,mix(m2*s,m2,smoothstep(.72,.90,v2))*smoothstep(.0,.55,v2),k2);
          float roof=smoothstep(14.5,16.6,abs(vW.x))*(1.-smoothstep(3.8,5.3,vW.y));
          roof=max(roof,smoothstep(9.8,10.8,vW.y));
          c*=mix(vec3(1.),vec3(.59,.68,.81),roof);
          c=mix(c,vec3(.88,.95,.98),.035+.055*farSeat); c=air(c,vW); c=focus(c,uDim); float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(.80+.2*smoothstep(.3,.5,l)),uInk); gl_FragColor=vec4(c,clamp(a,0.,1.)); }` })); m.frustumCulled = false; m.renderOrder = .5; this.g.add(this.ppl = m);
    this.lower=new FanRows(m,P,c,u,A);
    // the flicker of cameras up in the rows
    const n = 26, fp = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = P[Math.floor(rnd() * P.length)]; fp.set([s[0] - Math.sign(s[0]) * (Math.abs(s[0]) > 11 ? .3 : 0), s[1] + 1.05, s[2] - (Math.abs(s[2]) > 17 ? Math.sign(s[2]) * .3 : 0), rnd() * 50], i * 4); } const fg = new THREE.InstancedBufferGeometry(), fb = new THREE.PlaneGeometry(1, 1); fg.index = fb.index; fg.setAttribute('position', fb.attributes.position); fg.setAttribute('iF', new THREE.InstancedBufferAttribute(fp, 4)); fg.instanceCount = n; this.fu = { ...shared, uR: { value: 0 } }; const fm = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: this.fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 iF; uniform float uTime,uR; varying vec2 vU; varying float vA; float h(float n){ return fract(sin(n*12.9898)*43758.5); } void main(){ float s=uTime*2.6+iF.w, f=fract(s); vA=step(h(floor(s)+iF.w),uR)*smoothstep(.22,.0,f); vU=position.xy*2.; vec4 v=viewMatrix*vec4(iF.xyz,1.); v.xy+=position.xy*(.55+.5*vA); gl_Position=vA>.01?projectionMatrix*v:vec4(2.,2.,2.,1.); }', fragmentShader: 'precision mediump float; varying vec2 vU; varying float vA; uniform float uInk; void main(){ vec2 a=abs(vU); float s=max(0.,1.-length(vU))*.6+max(0.,1.-(pow(a.x,.5)+pow(a.y,.5)))*2.2; gl_FragColor=vec4(vec3(1.,.99,.94)*s*vA*(1.-uInk),1.); }' })); fm.frustumCulled = false; fm.renderOrder = 7; this.g.add(fm);
  }
  flags() { // big supporters' flags that are really being waved, and long banners from the roof
    const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; }; const H = this.home, A = this.away, iron = A.id === 'iron', ab = iron ? '#ffc21a' : A.col.main, af = iron ? '#22242b' : A.col.acc;
    const face = (T, bg, fg, st) => mk(512, 320, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .28; g.lineWidth = 34; for (let i = -3; i < 9; i++) { g.beginPath(); if (st) { g.moveTo(i * 90, h + 20); g.lineTo(i * 90 + 170, -20); } else { g.moveTo(-20, 30 + i * 62); g.bezierCurveTo(w * .3, i * 62 - 40, w * .6, 110 + i * 62, w + 20, i * 62); } g.stroke(); } g.globalAlpha = 1; g.fillStyle = fg; g.font = `190px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T, w / 2, h / 2 + 12); }); const fH = face(H.short, '#ff4f33', '#ffffff', 0), fA = face(A.short, ab, af, 1);
    const geo = new THREE.PlaneGeometry(2.3, 1.44, 16, 6); geo.translate(1.15, 0, 0); this.fl = []; const pole = new THREE.CylinderGeometry(.022, .026, 3.1, 8); pole.translate(0, 1.55, 0); const pm = new THREE.MeshBasicMaterial({ color: '#f3f6f8' });
    for (const [i, [x, r, z, t]] of [[1, 3, 7.4, 0], [-1, 3, 9.0, 0], [1, 3, 13.2, 0], [1, 3, -7.4, 1], [-1, 3, -8.6, 1], [-1, 3, -13.0, 1]].entries()) { const o = new THREE.Group(), px = x * (X0 + r * DX - .1); o.position.set(px, rowY(r) + .95, z); o.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; const s = new THREE.Group(); o.add(s); const u = { ...shared, uMap: { value: t ? fA : fH }, uPh: { value: i * 1.7 }, uAmp: { value: 1 } }; const f = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'uniform float uTime,uPh,uAmp; varying vec2 vU; varying vec3 vW; varying float vS; void main(){ vU=uv; vec3 p=position; float k=p.x/2.3; float a=uTime*7.2+uPh; float w=sin(k*6.5-a)*.17*k+sin(k*3.1-a*.6+p.y*1.4)*.12*k; p.z+=w*uAmp; p.y-=k*k*.16; p.x*=.94; vS=cos(k*6.5-a)*k; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `precision highp float; uniform sampler2D uMap; uniform float uInk,uDim; varying vec2 vU; varying vec3 vW; varying float vS; ${AIR} void main(){ vec3 c=texture2D(uMap,vec2(gl_FrontFacing?vU.x:1.-vU.x,vU.y)).rgb; c*=mix(vec3(.78,.76,.88),vec3(1.),smoothstep(-.35,-.15,vS)); c=air(c,vW); c=focus(c,uDim); float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.45,.5,l)*.2+.8),uInk); gl_FragColor=vec4(c,1.); }` })); f.position.y = 2.36; f.frustumCulled = false; const pl = new THREE.Mesh(pole, pm); s.add(f, pl); this.g.add(o); this.fl.push({ s, t, ph: i * 1.3, u, k: 0 }); }
    const long = (T, sub, bg, fg) => mk(256, 640, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.globalAlpha = .22; g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .40); g.lineTo(w, h * .58); g.lineTo(0, h * .80); g.fill(); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `150px ${FONT}`; [...T].forEach((c, i) => g.fillText(c, w / 2, 130 + i * 168)); g.font = `38px ${FONT}`; g.fillText(sub, w / 2, h - 60); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); });
    const L = [long('颶風', '港灣颶風', '#ff4f33', '#ffffff'), long('鐵壁', '鐵壁鋼構', '#2b2d34', '#ffc21a'), long('閃電', '閃電宅配', '#6a35e8', '#d9ff3a'), long('王座', '王座電機', '#a3132c', '#ffd36b')]; this.bn = []; const bg = new THREE.PlaneGeometry(1.5, 3.75, 1, 8); bg.translate(0, -1.875, 0); for (const [i, t] of L.entries()) for (const s of [-1, 1]) { const m = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: t }, uPh: { value: i * 2 + s } }, side: THREE.DoubleSide, vertexShader: 'uniform float uTime,uPh; varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec3 p=position; float k=-p.y/3.75; p.z+=sin(uTime*.9+uPh+k*2.)*.07*k; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `precision highp float; uniform sampler2D uMap; uniform float uInk,uDim; varying vec2 vU; varying vec3 vW; ${AIR} void main(){ vec3 c=texture2D(uMap,vec2(gl_FrontFacing?vU.x:1.-vU.x,vU.y)).rgb; c=air(c,vW); c=focus(c,uDim); float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.45,.5,l)*.2+.8),uInk); gl_FragColor=vec4(c,1.); }` })); m.position.set([-11.1,-6.35,6.35,11.1][i], 9.85, s * 15); m.rotation.y = s > 0 ? Math.PI : 0; m.frustumCulled = false; this.g.add(m); }
  }
  boards() { // light boards: advertisements that slide on, and the news of the match sweeping across
    const brands = [['港灣颶風', '#ff5a3c'], ['海風汽水', '#18a5c4'], ['鐵壁鋼構', '#e0a400'], ['一球入魂', '#22407f'], ['閃電宅配', '#7447e8'], ['飛燕護膝', '#18a890'], ['王座電機', '#c22843'], ['晨光豆漿', '#f08a24']], c = document.createElement('canvas'); c.width = 4096; c.height = 128; const g = c.getContext('2d'); brands.forEach(([t, k], i) => { const inv = i % 2, x = i * 512; g.fillStyle = inv ? k : '#ffffff'; g.fillRect(x, 0, 512, 128); g.fillStyle = inv ? '#ffffff' : k; g.globalAlpha = .16; for (let q = 0; q < 5; q++) { g.beginPath(); if (i % 4 < 2) { g.moveTo(x + 330 + q * 40, 128); g.lineTo(x + 390 + q * 40, 0); g.lineTo(x + 410 + q * 40, 0); g.lineTo(x + 350 + q * 40, 128); } else g.arc(x + 470, 128, 30 + q * 26, 0, 7); g.fill(); } g.globalAlpha = 1; g.font = `80px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, 69); });
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; this.ec = document.createElement('canvas'); this.ec.width = 2048; this.ec.height = 128; this.et = new THREE.CanvasTexture(this.ec); this.et.wrapS = THREE.RepeatWrapping; this.et.colorSpace = THREE.NoColorSpace; this.et.anisotropy = 8; this.bu = { ...shared, uMap: { value: t }, uEv: { value: this.et }, uOff: { value: 0 }, uIn: { value: 0 }, uOut: { value: 0 }, uRun: { value: 0 }, uPulse: { value: 0 } }; this.led = [];
    const board = (x, z, w, ry, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .82), new THREE.ShaderMaterial({ uniforms: { ...this.bu, uW: { value: w }, uO: { value: o } }, vertexShader: 'uniform float uW,uO; varying vec2 vU; varying vec3 vW; void main(){ vU=vec2(uv.x*uW+uO,uv.y); vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `precision highp float; uniform sampler2D uMap,uEv; uniform float uOff,uIn,uOut,uRun,uPulse,uInk,uDim; varying vec2 vU; varying vec3 vW; ${AIR} void main(){ vec3 a=texture2D(uMap,vec2(vU.x/26.24+uOff,vU.y)).rgb, b=texture2D(uEv,vec2(vU.x/13.12-uRun,vU.y)).rgb; float s=fract((vU.x+vU.y*1.2)/7.8); float f=fwidth((vU.x+vU.y*1.2)/7.8)+.004; float k=smoothstep(s-f,s+f,uIn*(1.+2.*f))*(1.-smoothstep(s-f,s+f,uOut*(1.+2.*f))); vec3 c=mix(a,b,k); c+=vec3(.9)*exp(-pow((s-uIn)*26.,2.))*step(.001,uIn)*step(uIn,.999); c*=1.+uPulse*.14*k; float d=length(cameraPosition-vW), g=smoothstep(7.5,3.,d); vec2 q=fract(vec2(vU.x,vU.y*.82)*62.)-.5; c*=1.-g*.16*smoothstep(.10,.24,dot(q,q)); c=air(c,vW); c=focus(c,uDim*.7); float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(smoothstep(.42,.46,l)),uInk); gl_FragColor=vec4(c,1.); }` })); m.position.set(x, .46, z); m.rotation.y = ry; this.g.add(m); this.led.push(m); }; board(10.6, 0, 31.6, -Math.PI / 2, 0); board(-10.6, 0, 31.6, Math.PI / 2, 9); board(0, -16.0, 21.2, 0, 4); board(0, 16.0, 21.2, Math.PI, 15); this.ev = null; this.adT = 0; this.ad = 0;
  }
  news(txt, bg, fg, sec = 3.4) { const g = this.ec.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 2048, 128); g.font = `92px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(txt).width + 150, n = Math.max(1, Math.floor(2048 / w)), p = 2048 / n; for (let i = 0; i < n; i++) { g.fillStyle = fg; g.fillText(txt, i * p + 40, 70); g.save(); g.translate(i * p + p - 58, 64); g.rotate(.4); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(9, 9); g.lineTo(34, 0); g.lineTo(9, -9); g.fill(); } g.restore(); } this.et.needsUpdate = true; this.ev = { t: 0, sec }; }
  // the house reacts: breath held on a jump, half of it up on a point, the other half sinking into the seats
  react(e, m) {
    this.support.event(e,m);
    if(e.type==='point')this.u.uOrigin.value=this.support.origin;
    const M = this.mood, C = this.chant, up = (i, v) => { C[i] = Math.max(C[i], v); }, H = this.home, A = this.away, tone = i => i ? [A.id === 'iron' ? '#ffc21a' : A.col.main, A.id === 'iron' ? '#22242b' : A.id === 'bolt' ? '#d9ff3a' : A.id === 'crown' ? '#ffd36b' : '#ffffff'] : ['#ff4f33', '#ffffff'];
    switch (e.type) {
      case 'newRally': M.wave=0; M.tense = e.point >= 0 ? .9 : .25; M.sad[0] *= .3; M.sad[1] *= .3; if (e.point >= 0) this.news('賽末點', '#ffd23e', '#1d2c63', 5); break;
      case 'serveReady': up(e.p.team, .48); if (Math.random() < .5) this.news(e.p.team ? A.short + '發球' : '颶風 加油！', ...tone(e.p.team), 3.6); break;
      case 'serve': M.tense = .45; break; case 'set': up(e.p.team, .42); M.tense = .6; break; case 'jump': M.tense = 1; M.flash = Math.max(M.flash, .35); break; case 'attack': M.tense = .7; break;
      case 'recv': if (e.dive || e.speed > 13) up(e.p.team, .8); break; case 'block': up(e.p.team, e.result === 'stuff' ? 1 : .6); break;
      case 'point': { const w = e.win, big = e.over || e.special || e.rally > 6; C[w] = big ? 1.25 : 1.05; C[1 - w] = .02; M.sad[1 - w] = big ? 1 : .8; M.sad[w] = 0; M.tense = 0; M.flash = big ? 1 : .6; this.run = this.rw === w ? this.run + 1 : 1; if (big || this.run >= 3) M.wave = 8; this.rw = w; const t = e.over ? (w ? A.short : '颶風') + ' 獲勝！' : e.why === 'ace' ? '發球得分！' : e.why === 'stuff' ? '攔網得分！' : e.special && e.by ? e.by.d.sp + '！' : e.by ? e.by.d.name + ' 得分！' : (w ? A.short : '颶風') + ' 得分！'; this.news(t, ...tone(w), big ? 7 : 5); break; }
    }
  }
  update(dt) {
    const M = this.mood, u = this.u, k = Math.min(1, dt * 3.2); const C = u.uCheer.value, S = u.uSad.value; C.x += (M.cheer[0] - C.x) * k; C.y += (M.cheer[1] - C.y) * k; S.x += (M.sad[0] - S.x) * k; S.y += (M.sad[1] - S.y) * k; u.uTense.value += (M.tense - u.uTense.value) * Math.min(1, dt * 1.6); u.uWave.value.x += ((M.wave > 0 ? 1 : 0) - u.uWave.value.x) * Math.min(1, dt * 2); u.uWave.value.y += dt * 2.3; M.wave -= dt; for (const i of [0, 1]) { M.sad[i] *= Math.exp(-dt * .42); } this.fu.uR.value += (M.flash - this.fu.uR.value) * Math.min(1, dt * 8); M.flash *= Math.exp(-dt * 1.4);
    for (const f of this.fl) { const {call,quiet}=this.support;
      const lead=call.w && f.t===call.x && Math.sign(f.s.parent.position.x)===call.y;
      const e=quiet ? 0 : Math.max(lead ? call.w : 0,f.t ? C.y : C.x); f.k += (Math.max(quiet ? .04 : .25, Math.min(1, e * 1.4)) - f.k) * Math.min(1, dt * 2); f.ph += dt * (1.1 + f.k * 1.7); f.s.rotation.z = Math.sin(f.ph) * (.16 + .42 * f.k) + .12; f.u.uAmp.value = .7 + f.k * .7; }
    const b = this.bu; this.adT += dt; if (this.adT > 6.5) { this.adT = 0; this.ad++; } b.uOff.value += (this.ad / 8 - b.uOff.value) * Math.min(1, dt * 3.4); if (this.ev) { const e = this.ev; e.t += dt; b.uIn.value = Math.min(1, e.t / .55); b.uOut.value = Math.max(0, Math.min(1, (e.t - e.sec) / .55)); b.uRun.value += dt * .055; b.uPulse.value = Math.max(0, Math.sin(e.t * 9)); if (e.t > e.sec + .6) { this.ev = null; b.uIn.value = b.uOut.value = 0; } }
  }
}
