// The arena: a bright daytime hall. Court, net, referee stand, benches, stands with a living crowd, tall windows, big screen.
import * as THREE from './vendor/three.module.min.js';
import { shared, roofLight } from './figure.js';
import { col, GL, propMat, canvas, Builder, courtProps } from './props.js';
import { trainingHall,trainingPaint } from './training-hall.js';
import { marks } from './fan-art.js';
import { NET, BALL_R, byTeam, was } from './config.js';
import { Stands, DECKS, deckHeight, crowdNow, ROWS, X0, Z0, DX, DY, Y0, rowY, FAR, FARZ, AISLE, AISLEZ, TOP } from './stands.js';

const FONT = '"Vb",sans-serif';
// Team indices still mean near and far. The building belongs to the first
// team on the fixture, independently of service, rotation or scoreboard order.
const COURTS = byTeam({
  gale: {
    court:'#62cbd3', attack:'#4bbcc9', wood:'#f7dcb2', paint:'#ff5638', trim:'#133c6c', light:'#89f4ff',
    sky:'#55b7f7', horizon:'#fff5dc', ceiling:'#edf8ff', frame:'#90c3de',
    stripe:'sin(1.26*p.y+6.*r)*.21+.51-r'
  },
  iron: {
    court:'#5ca6b7', attack:'#438fa6', wood:'#ecc798', paint:'#ffbe20', trim:'#263449', light:'#ffe695',
    sky:'#6198c4', horizon:'#eaf5ff', ceiling:'#dce8f0', frame:'#52657b',
    stripe:'fract(1.2*p.y+.62*r)-.5'
  },
  bolt: {
    court:'#849fe4', attack:'#6684d4', wood:'#f4dec6', paint:'#6339d5', trim:'#d6f741', light:'#a7fffb',
    sky:'#6657b2', horizon:'#ffb8bb', ceiling:'#e3e3fc', frame:'#6562a3',
    stripe:'abs(fract(.48*p.y-.33*abs(2.*r-1.))-.5)-.087'
  },
  tide: {
    court:'#51bcb9', attack:'#298b94', wood:'#ffe2ae', paint:'#05787e', trim:'#92ffda', light:'#bffff9',
    sky:'#458fc7', horizon:'#e4ffff', ceiling:'#d9eff1', frame:'#306474',
    stripe:'abs(fract(.62*p.y-.14*sin(r*6.28))-.5)-.12'
  },
  beat: {
    court:'#508bb4', attack:'#316f9a', wood:'#f8ce91', paint:'#d73d21', trim:'#ffe9a9', light:'#ffb186',
    sky:'#ff8976', horizon:'#fff0b8', ceiling:'#fff2e4', frame:'#995067',
    stripe:'max(abs(fract(.94*p.y)-.5)-.14,abs(2.*r-1.)-.65+.30*sin(5.*p.y))'
  },
  pine: {
    court:'#419596', attack:'#236e72', wood:'#efd2a5', paint:'#195535', trim:'#ffd780', light:'#fff8cc',
    sky:'#699cc0', horizon:'#fff8c8', ceiling:'#f2f1da', frame:'#365948',
    stripe:'abs(fract(.86*p.y+.57*abs(2.*r-1.))-.5)-.115'
  },
  flare: {
    court:'#619fde', attack:'#426fc3', wood:'#f7dfc7', paint:'#2545b9', trim:'#ffadd3', light:'#a3eeff',
    sky:'#465bba', horizon:'#f2e3ff', ceiling:'#e2edff', frame:'#465998',
    stripe:'abs(fract(.72*p.y+.72*r)-.5)-.061'
  },
  crown: {
    court:'#5399ac', attack:'#347d97', wood:'#efbe90', paint:'#9a1836', trim:'#ffd16b', light:'#fff1b3',
    sky:'#ef925c', horizon:'#ffebaf', ceiling:'#fff0db', frame:'#be8859',
    stripe:'abs(fract(.7*p.y)-.5)+abs(r-.5)*.8-.282'
  }
});

// One print for the whole playing area, in metres. Red holds rubber scuffs,
// green the scraped polish and blue the long strokes of a floor buffer.
// Use a local generator so opening another venue cannot affect a rally.
let floorPrint;
function courtWear(){
  if(floorPrint)return floorPrint;
  floorPrint=canvas(1024,1536,(ctx,w,h)=>{
    let state=18791;
    const roll=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    ctx.scale(w/18,-h/27);
    ctx.globalCompositeOperation='lighter';
    // Stagger the ends of the strokes and leave gaps in their centres.
    const swipe=(x,y,len,bow,width)=>{
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+.44*len,y+bow+width,x+len,y);
      ctx.quadraticCurveTo(x+.52*len,y+bow-width,x,y);
      ctx.fill();
    };
    ctx.fillStyle='#0000ff';
    for(let i=0;i<580;i++){
      const x=roll()*17-8.5,y=roll()*27-13.5;
      ctx.globalAlpha=.035+.12*roll();
      swipe(x,y,(x>0?-1:1)*(1.3+roll()*7),roll()*.11-.055,.04+.42*roll());
    }
    // Pivot marks on the serving apron and where blockers land. Fewer
    // in the back row. Each has a broad rub and broken, tapered treads.
    for(let i=0;i<570;i++){
      const side=roll()<.5?-1:1;
      const x=(roll()-.5)*(i<230?9.1:14.6);
      const z=side*(i<144?.32+roll()*1.42:i<230?9.35+roll()*1.73:roll()*12.8);
      ctx.save();
      ctx.translate(x,z);
      ctx.rotate(roll()*Math.PI);
      const len=.10+.34*roll(), bend=(roll()-.5)*.28, strong=roll();
      const shade=roll()<.7?'#ff0000':'#00ff00';
      ctx.globalAlpha=.12+.28*strong;
      ctx.fillStyle=shade;
      swipe(0,0,len,bend,.043+.058*roll());
      for(let j=0;j<6;j++){
        ctx.fillStyle=j===0?'#00ff00':shade;
        ctx.globalAlpha=(.18+.47*strong)*(.46+.54*roll());
        swipe(.025*roll(),j===0?-.033:.04*roll()-.02,len*(.61+.53*roll()),bend,.006+.016*roll());
      }
      ctx.restore();
    }
  });
  floorPrint.anisotropy=4;
  return floorPrint;
}

// A separate color/depth layer for stadium architecture and distant fans.
// Resolve it first so a thin finger, the mesh and the ball never get
// included in the defocus kernel, even while crossing a bright window.
class GrandstandLens {
  constructor(){
    const depth=new THREE.DepthTexture(1,1);
    this.rt=new THREE.WebGLRenderTarget(1,1,{depthTexture:depth});
    this.size=new THREE.Vector2();
    this.u={box:{value:this.rt.texture},zMap:{value:depth},stepUV:{value:new THREE.Vector2()},
      range:{value:new THREE.Vector2()},stop:{value:0},plane:{value:0},taps:{value:12}};
    this.screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:this.u,depthFunc:THREE.AlwaysDepth,toneMapped:false,
      vertexShader:`varying vec2 uv0;
        void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 uv0;
        uniform sampler2D box,zMap;
        uniform vec2 stepUV,range;
        uniform float stop,plane,taps;
        void main(){
          float z=texture2D(zMap,uv0).r;
          gl_FragDepth=z;
          float d=range.x/(1.-z*(1.-range.x/range.y));
          float farSeat=smoothstep(plane,plane+10.,d);
          float radius=stop*farSeat;
          vec3 c=texture2D(box,uv0).rgb;
          if(radius>.08){
            vec3 col=c;
            vec2 ray=vec2(1.,0.);
            for(int i=0;i<12;i++){
              if(float(i)>=taps)break;
              ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
              vec2 shift=ray*sqrt((float(i)+.5)/taps)*radius*stepUV;
              col+=texture2D(box,uv0+shift).rgb;
            }
            c=mix(c,col/(1.+taps),smoothstep(.08,.48,radius));
          }
          // Keep the crowd in the shade behind the bright court.
          float edge=smoothstep(.13,.56,dot(uv0-.5,uv0-.5));
          float lit=smoothstep(.76,.97,min(c.r,min(c.g,c.b)));
          // Respect the real distance as well as the focus plane. Keep
          // near railings crisp and avoid bleaching a distant girder.
          float haze=smoothstep(16.,45.,d)*(1.-lit);
          c*=mix(vec3(1.),vec3(.65,.76,.92),(farSeat*.85+edge*.43)*(1.-lit));
          c=mix(c,vec3(.50,.66,.82),.16*haze);
          gl_FragColor=vec4(c,1.);
        }`
    }));
    this.screen.frustumCulled=false;
  }
  render(r,scene,cam,bowl){
    const target=r.getRenderTarget(), bg=scene.background, auto=r.autoClear;
    const size=target?this.size.set(target.width,target.height):r.getDrawingBufferSize(this.size);
    // A small live crowd panel resolves fine hair and railings into just
    // a few pixels. Resolve from 2x there, within the same 1100px ceiling.
    // Lower only the isolated seating pass first. Keep fan close-ups,
    // the court, the tape and the ball at the main camera resolution.
    const tier=target || cam.userData.inStands ? 0 : cam.userData.frameTier || 0;
    this.u.taps.value=tier===0?12:tier===1?8:6;
    const limit=tier===0?1100:tier===1?938:tier===2?832:752;
    const scl=Math.min(target && cam.userData.inStands?2:1,limit/Math.max(size.x,size.y));
    const w=Math.max(1,Math.round(size.x*scl)),h=Math.max(1,Math.round(size.y*scl));
    this.rt.setSize(w,h);
    this.u.stepUV.value.set(1/w,1/h);
    // Keep shirts and raised hands legible behind a moving ball. Scale
    // defocus with the short edge and cap it on narrow telephoto shots.
    this.u.stop.value=Math.min(1.18,cam.userData.aperture)*Math.min(w,h)*.00225;
    this.u.range.value.set(cam.near,cam.far);
    this.u.plane.value=cam.userData.focusDistance??(Math.abs(cam.position.z)*.55+4.);
    try{
      r.setRenderTarget(this.rt);
      r.autoClear=true;
      r.render(bowl,cam);
      r.setRenderTarget(target);
      r.render(this.screen,cam);
      bowl.visible=false;
      scene.background=null;
      r.autoClear=false;
      r.render(scene,cam);
    }finally{
      r.setRenderTarget(target);
      scene.background=bg;
      bowl.visible=true;
      r.autoClear=auto;
    }
  }
  dispose(){
    this.rt.dispose();
    this.screen.geometry.dispose();
    this.screen.material.dispose();
  }
}

export class Arena {
  static hostFor(rival,options,season,plan){
    if(options.route?.host)return options.route.host;
    if(options.fixture?.host)return options.fixture.host;
    if(options.drill || options.demo)return 'gale';
    if(!options.league)return rival;
    if(options.final)return season?.rank===2 ? rival : 'gale';
    const game=plan[season?.day]?.find(pair=>pair.includes('gale') && pair.includes(rival));
    return game?.[0] ?? 'gale';
  }
  constructor(scene, home, away, hostId=home.id, drill=null) {
    this.host=hostId===away.id ? away : home;
    this.venue=COURTS[this.host.id];
    this.drill=drill;
    if(drill)this.venue={...this.venue,...trainingPaint(drill.kind)};
    this.pulse={value:2};
    this.g = new THREE.Group(); scene.add(this.g); this.home = home; this.away = away; this.cheer = [.2, .2]; this.t = 0; this.floor();
    this.floorM.geometry.addEventListener('dispose',()=>{
      this.optics?.dispose();
      this.insertLens?.dispose();
    });
    if(drill){
      this.bowl=new THREE.Group();
      this.poles();
      this.net();
      this.updateTrainingBoard=trainingHall(this.bowl,drill);
      this.stands={ppl:{visible:false},react(){}};
      this.g.add(this.bowl);
      return;
    }
    const sharp=new Set(this.g.children);
    this.windows();
    this.structure();
    this.posts.forEach(p=>sharp.add(p.m));
    this.bowl=new THREE.Group();
    for(const obj of [...this.g.children])if(!sharp.has(obj))this.bowl.add(obj);
    this.net();
    this.stands=new Stands(this.bowl,home,away,crowdNow(),this.host);
    this.mood=this.stands.mood; this.cheer=this.stands.chant; this.led=this.stands.led;
    this.props=courtProps(home,away,BALL_R);
    this.g.add(this.props.g);
    this.g.add(this.bowl);
    this.banners();
    this.screen();
  }
  render(r,scene,cam){
    const run=this.floorM?.material.uniforms.uApproach.value;
    if(run){
      if(cam.userData.approach) run.copy(cam.userData.approach);
      else run.z=0;
    }
    if(this.stands?.ppl?.visible && this.g.visible){
      cam.updateMatrixWorld();
      this.stands.fans.frame(cam,true);
    }
    const hall=shared.uInHall, prev=hall.value;
    hall.value=this.g.visible && this.floorM?.visible ? 1 : 0;
    try {
      if(!cam.userData.aperture || !this.bowl.visible || !this.g.visible)return r.render(scene,cam);
      const lens=r.getRenderTarget() ? (this.insertLens??=new GrandstandLens()) : (this.optics??=new GrandstandLens());
      lens.render(r,scene,cam,this.bowl);
    } finally { hall.value=prev; }
  }
  // The practice viewer needs the same sprung floor, without building
  // the stands, spectators or a second net.
  static practiceFloor(){
    const court={g:new THREE.Group(),venue:COURTS.gale};
    Arena.prototype.floor.call(court);
    return court.g;
  }
  floor() { // everything on the floor is computed, not painted, so lines never blur
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2*(FAR+2.25), 2*(FARZ+.15)), new THREE.ShaderMaterial({
      defines:this.drill?{PRACTICE:1}:{},
      uniforms: { ...shared, uA: { value: col(this.venue.court) }, uB: { value: col(this.venue.attack) }, uW: { value: col(this.venue.wood) },
        uWear:{value:courtWear()}, uPaint:{value:col(this.venue.paint)}, uTrim:{value:col(this.venue.trim)}, uApproach:{value:new THREE.Vector3()} },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec3 vW; uniform sampler2D uWear; uniform vec3 uA,uB,uW,uLight,uPaint,uTrim,uApproach; uniform float uInk,uDim; ${GL} ${roofLight}
        float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
        void main(){ vec2 p=vW.xz; float ax=abs(p.x), az=abs(p.y); vec3 V=normalize(cameraPosition-vW);
          float f=max(fwidth(p.x),fwidth(p.y));
          vec3 wear=texture2D(uWear,p/vec2(18.,27.)+.5).rgb;
          wear*=1.-smoothstep(8.,8.95,max(ax,az*.667));
          float fd=1.-smoothstep(9.,23.,length(cameraPosition-vW));
          // Staggered maple with a dark cut and one warm bevel along it.
          float bw=.195, id=floor(p.x/bw), sh=h(id)*6., sg=floor((p.y+sh)/2.6);
          float board=h(id*3.1+sg*7.7)-.5;
          vec2 joint=(fract(vec2(p.x/bw,(p.y+sh)/2.6)+.5)-.5)*vec2(bw,2.6);
          vec2 aaBoard=clamp(fwidth(p),.001,.047);
          vec2 seam=1.-smoothstep(vec2(.001),vec2(.005)+aaBoard*.56,abs(joint));
          vec2 lip=1.-smoothstep(vec2(.001),vec2(.004)+aaBoard*.4,abs(joint-.007));
          float grain=sin(87.*p.x+3.1*sin(.88*p.y+sh)+3.*id);
          float grainLight=(.022*grain+.014*sin(p.x*157.+grain))*(1.-smoothstep(.004,.021,fwidth(p.x)));
          vec3 wood=uW*(1.+fd*(board*vec3(.068,.122,.165)+grainLight
                    +.071*max(lip.x,lip.y)-.171*max(seam.x,seam.y)));
          float in_=clamp((4.5-ax)/f+.5,0.,1.)*clamp((9.-az)/f+.5,0.,1.);
          vec3 crt=mix(uA,uB,clamp((3.-az)/f+.5,0.,1.));
          crt*=.966+.018*sin(p.y*2.0944);
          vec3 c=mix(wood,crt,in_);
          c*=1.-fd*(wear.r*vec3(.31,.234,.19)+.084*wear.b);
          c+=fd*(.154*wear.g+.034*wear.b)*vec3(.86,.95,1.);
          float L=0.; if(ax<4.52) L=max(L,max(cov(az-8.975,.026),max(cov(p.y,.026),cov(az-2.975,.026)))); if(az<9.02) L=max(L,cov(ax-4.475,.026)); if(ax>4.62&&ax<6.4) L=max(L,cov(az-2.975,.026)*step(fract((ax-4.62)/.35),.43)); L=max(L,cov(ax-4.475,.026)*(1.-smoothstep(.073,.077,abs(az-9.275))));
          c=mix(c,vec3(1.),L*step(az,9.36)); { vec2 k=abs(vec2(p.x+8.4,az-12.5)); float wm=max(cov(k.x-1.55,.026)*step(k.y,1.576),cov(k.y-1.55,.026)*step(k.x,1.576)); c=mix(c,vec3(1.,.47,.36),wm*.9); }
          // Keep the 9 x 18 court and the service marks clear. The house
          // pattern runs along the maple apron, with a gap at the posts.
          float r=(ax-5.16)/.75;
          float mark=${this.venue.stripe};
          float aa=max(fwidth(mark),.001);
          float edge=abs(r-.5);
          float apron=(1.-smoothstep(.465,.5,edge))*smoothstep(.54,1.08,az)*(1.-smoothstep(8.65,9.,az));
          float detail=mix(smoothstep(-aa,aa,mark),.5,smoothstep(.12,.48,aa));
          vec3 borderColor=mix(uPaint,uTrim,max(detail,smoothstep(.39,.43,edge)));
          c=mix(c,borderColor,apron*.68*(1.-L));
          // Reflect the four actual rows of fixtures through a broad varnish
          // lobe. Footprint filtering keeps the distant rows from flashing.
          vec3 R=reflect(-V,vec3(0.,1.,0.));
          #ifdef PRACTICE
          // Actual spacing and height of the gym lamps. Filter their
          // reflections separately from the larger competition hall.
          vec2 Q=p+R.xz*(9.80/max(R.y,.04));
          vec2 d=abs(mod(Q+vec2(0.,2.7785),vec2(6.,5.557))-vec2(3.,2.7785));
          #else
          vec2 Q=p+R.xz*(13.535/max(R.y,.04));
          vec2 d=abs(mod(Q+vec2(0.,2.5),vec2(7.,5.))-vec2(3.5,2.5));
          #endif
          vec2 blur=clamp(fwidth(Q),vec2(.01),vec2(1.5));
          vec2 band=1.-smoothstep(vec2(.75,.16),vec2(1.48,.67)+blur,d);
          float lamp=band.x*band.y*(1.-smoothstep(11.35,12.4,abs(Q.x)))*(1.-smoothstep(15.3,16.2,abs(Q.y)));
          float fr=pow(max(0.,1.-V.y),3.);
          vec2 windowPoint=p+R.xz*(6.85/max(R.y,.04));
          vec2 frame=abs(mod(windowPoint+1.6,3.2)-1.6);
          float wash=smoothstep(11.,17.,abs(windowPoint.x))*(1.-smoothstep(19.,27.,abs(windowPoint.x)))*(1.-smoothstep(1.,1.72,frame.y));
          // Broken, cool skylight bands. The scuffs remain fixed as the
          // highlights move with the lens. Soften the long glancing rays.
          float crossHall=p.y+.21*p.x+1.35*V.z;
          float bar=abs(mod(crossHall+2.36,4.72)-2.36);
          float soft=clamp(fwidth(crossHall),.015,1.5);
          float broad=1.-smoothstep(.21,.87+soft,bar);
          float lipLight=1.-smoothstep(.025,.09+soft,abs(bar-.35));
          float window=(.089*broad+.039*lipLight)*smoothstep(.05,.67,1.-V.y)
                       *(1.-smoothstep(.12,.68,soft))*(.43+.57*fd);
          float sheen=(.155+.11*fr)*lamp+.21*wash*fr+.042*fr+window;
          // Diffuse skylight stays on the court as the observer moves.
          // Project the actual 7 x 5 m bays down the player shadow axis.
          float skyTile=panes(vW,f);
          float pool=1.-smoothstep(.32,1.17,length(p*vec2(.134,.083)));
          float key=(.120*skyTile-.069)+.094*pool;
          c*=1.+vec3(1.0,.85,.62)*key*(1.-.93*L);
          float polish=clamp(.93+wear.b*.50-.46*wear.r+.72*wear.g,.4,1.5);
          c+=vec3(.86,.946,1.)*sheen*polish*(1.-.86*L);
          // Pool of light over the playing area, cooler falloff at the
          // advertising boards. The net tape casts a soft line across it.
          float rim=smoothstep(4.,10.7,ax)+smoothstep(9.,16.,az);
          c*=1.-vec3(.183,.141,.083)*min(1.65,rim);
          // Contact at the LED apron, with an oblique landing shadow
          // under the cantilever. This band never crosses the end line.
          #ifdef PRACTICE
          // Light entering through the upper windows. Keep the mullion
          // shadows broad and clear of the service and attack markings.
          float paneZ=p.y+.33*p.x;
          float pillar=abs(mod(paneZ+2.7785,5.557)-2.7785);
          float glass=smoothstep(.10,.41+f,pillar)*(1.-smoothstep(15.,18.3,abs(paneZ)));
          float shaft=smoothstep(-1.9,-1.08,p.x)*(1.-smoothstep(4.08,4.93,p.x));
          float sash=1.-.51*(1.-smoothstep(.04,.25+f,abs(abs(p.x-1.39)-1.50)));
          vec3 glow=vec3(.097,.078,.046)*shaft*glass*sash;
          c+=(glow+.034*vec3(1.,.79,.48))*(1.-L)*(.93-.57*smoothstep(.55,.99,c.r));
          float deck=min(12.39-ax,19.12-az);
          #else
          float deck=min(10.61-ax,16.02-az);
          #endif
          c*=1.-vec3(.36,.29,.21)*(1.-smoothstep(-.18,1.34,deck));
          vec2 top=p+vec2(.22,.26)*${NET.toFixed(3)};
          float shade=(1.-smoothstep(.019,.149+f,abs(top.y)))*(1.-smoothstep(4.76,4.98,abs(top.x)));
          float wire=smoothstep(-.77,-.58,p.y)*(1.-smoothstep(-.31,-.19,p.y))*(1.-smoothstep(4.69,5.08,abs(top.x)));
          vec2 foot=vec2(ax-5.35,p.y);
          vec2 post=foot-vec2(-.22*sign(p.x),-.26)*clamp(dot(foot,vec2(-.22*sign(p.x),-.26))/.116,0.,1.91);
          float pad=1.-smoothstep(.09,.21+f,length(post));
          float base=1.-smoothstep(.16,.51,length(vec2(ax-5.35,az)));
          c*=1.-(.137*shade+.056*wire+.22*base+.225*pad)*(1.-.74*L);
          // Split highlights follow the grain of the service apron.
          // Keep the shoes, baseline and painted court unobscured.
          if(uApproach.z>0. && p.y>9.08){
            float k=smoothstep(.38,.76,uApproach.z)*(1.-smoothstep(.84,1.,uApproach.z));
            float x=p.x-uApproach.x;
            float lane=floor(x*9.);
            float seed=h(lane+47.), r=h(lane-24.);
            float dist=p.y-uApproach.y;
            float z=fract((p.y+seed*3.)*.51-.46*uApproach.z*uApproach.z);
            float taper=1.-abs(z*2.-1.);
            float edge=abs(fract(x*9.)-.15-.70*r);
            float width=(.032+.141*seed)*taper*k;
            float aa=max(.005,fwidth(x)*5.);
            float streak=(1.-smoothstep(width-aa,width+aa,edge))*smoothstep(.12,.40,taper);
            float fade=smoothstep(.23,.58,abs(x))*(1.-smoothstep(1.6,2.8,abs(x)));
            fade*=smoothstep(-1.55,-.27,dist)*(1.-smoothstep(1.7,2.5,dist));
            vec3 stroke=seed<.32 ? vec3(.63,.32,.15) : vec3(1.,1.,.98);
            c=mix(c,stroke,k*streak*fade*(seed<.32 ? .46 : .96));
          }
          c=mix(c,c*vec3(.90,.94,.97),smoothstep(10.,17.,ax)*.5); c=air(c,vW); c=focus(c,uDim); float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(1.)*mix(1.,.0,L*.0),uInk); gl_FragColor=vec4(c,1.); }` })); m.rotation.x = -Math.PI / 2; m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 0; this.g.add(m); this.floorM = m;
    if(!this.home || this.drill)return;
    const nm = (txt, z, r) => { const t = canvas(2048, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `300px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e2a25a'; g.fillText(txt, w / 2, h / 2 + 12); }); const q = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4 * 384 / 2048), propMat({ map: t, transparent: true, flat: 1, depthWrite: false, opacity: .85 })); q.rotation.set(-Math.PI / 2, 0, r); q.position.set(0, .004, z); q.renderOrder = 0; this.g.add(q); }; nm(this.home.name, 13.2, 0); nm(this.away.name, -13.2, Math.PI);
  }
  windows() { // sky behind tall glass on all four walls, pale ceiling
    const {sky,horizon,ceiling,frame,paint,light}=this.venue;
    const mat = new THREE.ShaderMaterial({ uniforms: { ...shared, uPulse:this.pulse,
        uSky:{value:col(sky)},uHorizon:{value:col(horizon)},uRoof:{value:col(ceiling)},
        uFrame:{value:col(frame)},uPaint:{value:col(paint)},uGlow:{value:col(light)} },
      side:THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vW; attribute float aL; void main(){ vU=vec2(uv.x*aL,position.y); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW;
        uniform vec3 uSky,uHorizon,uRoof,uFrame,uPaint,uGlow;
        uniform float uInk,uDim,uPulse; ${GL}
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(27.1,61.7)),dot(i+vec2(1,0),vec2(27.1,61.7)),dot(i+vec2(0,1),vec2(27.1,61.7)),dot(i+vec2(1,1),vec2(27.1,61.7))))*4375.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
        void main(){
          float y=vU.y,x=vU.x;
          vec3 wall=mix(vec3(.93,.955,.965),uRoof,smoothstep(4.,9.5,y));
          vec3 sky=mix(uHorizon,uSky,smoothstep(5.2,9.,y));
          float c=n2(vec2(x*.34,y*.9))*.65+n2(vec2(x*.9,y*2.1))*.35;
          sky=mix(sky,mix(uHorizon,vec3(1.),.62),smoothstep(.56,.70,c)*.82);
          float px=mod(x,3.2)-1.6, f=max(fwidth(x),fwidth(y));
          float g=clamp((1.42-abs(px))/f+.5,0.,1.)*clamp((8.75-y)/f+.5,0.,1.)*clamp((y-5.25)/f+.5,0.,1.);
          float bar=max(cov(px,.035),max(cov(y-6.45,.03),cov(y-7.6,.03)));
          vec3 col=mix(wall,mix(sky,uRoof,bar),g);
          col=mix(col,uFrame,cov(y-5.16,.09));
          // Segmented ribbon. A single soft sweep follows a home point,
          // with no exposure change on the court, players or ball.
          float d=abs(abs(vW.x)+abs(vW.z)-18.-uPulse*17.);
          float glow=(1.-smoothstep(.2,4.,d))*smoothstep(0.,.17,uPulse)*(1.-smoothstep(1.1,1.5,uPulse));
          float cell=smoothstep(.04,.10,abs(fract(x*.94)-.5));
          vec3 strip=mix(uFrame,uPaint,.62+.32*cell);
          strip=mix(strip,uGlow,glow*cell);
          col=mix(col,strip,max(cov(y-4.83,.22),cov(y-9.14,.26)));
          col=mix(col,uGlow,.76*cov(y-9.43,.05));
          // Recess the upper concourse in shade. Backlight the steel
          // through a continuous band of clerestory windows.
          vec3 attic=mix(vec3(.096,.17,.28),vec3(.29,.40,.54),smoothstep(11.,16.,y));
          float high=smoothstep(13.2,13.32,y)*(1.-smoothstep(17.6,17.72,y));
          high*=1.-max(cov(abs(px)-1.5,.10),cov(y-15.28,.11));
          attic=mix(attic,mix(uSky,uRoof,.63),high);
          col=mix(col,attic,smoothstep(9.46,9.86,y));
          col=focus(col,uDim);
          gl_FragColor=vec4(mix(col,vec3(1.),uInk),1.);
        }
` });
    const wall = (len, x, z, ry) => { const g = new THREE.PlaneGeometry(len, 18.6); g.translate(0, 9.3, 0); g.setAttribute('aL', new THREE.Float32BufferAttribute(new Float32Array(4).fill(len), 1)); const m = new THREE.Mesh(g, mat); m.position.set(x, 0, z); m.rotation.y = ry; this.g.add(m); }; wall(48, FAR + 2.2, 0, -Math.PI / 2); wall(48, -FAR - 2.2, 0, Math.PI / 2); wall(40, 0, FARZ + .1, Math.PI); wall(40, 0, -FARZ - .1, 0);
    const lid=new THREE.ShaderMaterial({
      uniforms:{...shared,uSky:{value:col(sky)},uRoof:{value:col(ceiling)}},
      vertexShader:`varying vec3 vW;
        void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec3 vW; uniform vec3 uSky,uRoof; uniform float uInk,uDim; ${GL}
        void main(){
          vec2 bay=abs(mod(vW.xz+vec2(3.5,2.5),vec2(7.,5.))-vec2(3.5,2.5));
          float rib=cov(mod(vW.x+.35,.7)-.35,.038);
          float shade=smoothstep(.1,1.2,min(bay.x,bay.y));
          vec3 panel=mix(vec3(.054,.097,.17),vec3(.34,.46,.61),shade)-rib*.042;
          panel+=vec3(.14,.16,.18)*smoothstep(.83,1.3,bay.x);
          panel*=.62+.38*smoothstep(.20,.81,bay.y);
          float glass=1.-smoothstep(.96,1.04,abs(bay.x-2.34));
          glass*=smoothstep(.25,.38,bay.y)*(1.-.47*cov(mod(vW.z+.625,1.25)-.625,.048));
          float reveal=smoothstep(.30,1.19,bay.y)*smoothstep(.91,1.64,bay.x);
          vec3 c=mix(panel,mix(uSky,uRoof,.48+.45*reveal),glass);
          gl_FragColor=vec4(mix(focus(air(c,vW),uDim),vec3(1.),uInk),1.);
        }`});
    const c=new THREE.Mesh(new THREE.PlaneGeometry(40,48),lid);
    c.rotation.x=Math.PI/2;
    c.position.y=18.45;
    this.g.add(c);
  }
  // The supports and trim share the existing roof batch. Only the
  // profile at each end changes, leaving the camera's flight path free.
  gallery(b) {
    const {paint,trim,light,frame}=this.venue;
    // Reuse one rectangular beam for the curves as well as the trusses.
    const beam=new THREE.BoxGeometry(), transform=new THREE.Matrix4(), scale=new THREE.Vector3();
    for(const side of [-1,1]){
      const z=(FARZ-.44)*side;
      const bar=(x,y,x1,y1,r,c)=>{
        const length=Math.hypot(x1-x,y1-y);
        transform.makeRotationZ(Math.atan2(y1-y,x1-x));
        transform.scale(scale.set(length+.5*r,2*r,1.6*r));
        transform.setPosition((x+x1)/2,(y+y1)/2,z);
        b.add(beam,transform,c);
      };
      for(const sign of [-1,1]){
        const path=(pts,r,c)=>{
          for(let i=1;i<pts.length;i++){
            const [x,y]=pts[i-1],[x1,y1]=pts[i];
            bar(x*sign,y,x1*sign,y1,r,c);
          }
        };
        if(was(this.host.id)==='gale'){
          // Paired spars follow the curling wake from the central crest.
          for(const [h,r,c] of [[0,.185,trim],[.29,.13,paint],[.5,.07,light]]){
            const pts=[];
            for(let i=0;i<=16;i++){
              const f=i/16;
              pts.push([1.05+15.15*f,7.65-.95*Math.sin(2*Math.PI*f)+.5*f+h]);
            }
            path(pts,r,c);
          }
        }else if(was(this.host.id)==='iron'){
          for(let i=0;i<5;i++){
            const x=1.25+3*i;
            path([[x,6.42],[x+3,8.58]],.105,frame);
            path([[x,8.58],[x+3,6.42]],.105,frame);
            b.box(sign*x,7.5,z,.28,2.52,.32,trim);
            b.box(sign*x,7.5,z-side*.18,.18,1.42,.04,paint);
          }
          for(const y of [6.38,8.64]){
            b.box(sign*8.6,y,z,15.4,.27,.41,trim);
            b.box(sign*8.6,y+.025,z-side*.21,15.4,.12,.028,paint);
          }
        }else if(was(this.host.id)==='bolt'){
          for(let i=0;i<3;i++){
            const x=1.18+5*i;
            const pts=[[x,6.6],[x+3.3,8.35],[x+2.4,6.74],[x+5,8.42]];
            path(pts,.24,paint);
            path(pts.map(([x,y])=>[x,y+.30]),.072,trim);
            path(pts.map(([x,y])=>[x,y-.36]),.047,light);
          }
        }else if(was(this.host.id)==='tide'){
          // Suspended yards and a pair of sails over each end stand.
          for(let j=0;j<3;j++){
            const x=1.3+j*5;
            path([[x,6.18],[x,9],[x+4.45,6.18],[x,6.18]],.125,paint);
            path([[x+.6,6.65],[x+.6,8.12],[x+3.12,6.65]],.086,trim);
            b.box(sign*(x+2.22),6,z,4.9,.095,.12,light);
          }
        }else if(was(this.host.id)==='beat'){
          for(let j=0;j<19;j++){
            const x=1.39+.79*j, height=.53+1.94*Math.abs(Math.sin(.7*j+.5));
            b.box(sign*x,7.4,z,.47,height,.18,paint);
            b.box(sign*x,7.4+height/2+.19,z,.47,.15,.18,j%2?light:trim);
          }
          path([[1.25,5.9],[16,5.9]],.095,trim);
        }else if(was(this.host.id)==='pine'){
          for(let j=0;j<4;j++){
            const x=1.26+j*3.74,h=j%2?8.33:9.05;
            path([[x,6.04],[x+1.87,h],[x+3.74,6.04]],.21,paint);
            path([[x+.6,6.04],[x+1.87,h-.89],[x+3.14,6.04]],.087,trim);
            b.box(sign*(x+1.87),6.38,z,.15,1.03,.13,light);
          }
        }else if(was(this.host.id)==='flare'){
          for(let j=0;j<13;j++){
            const x=1.32+j*1.08;
            path([[x,6.24],[x+1.77,8.65]],j%3?.075:.2,[light,trim,paint][j%3]);
            path([[x,6.24],[x+.73,6.24]],.078,light);
          }
        }else{
          for(let i=0;i<4;i++){
            const x=1.37+i*3.72, pts=[[x,5.05],[x,7.27]];
            for(let j=1;j<=10;j++){
              const a=j*Math.PI/10;
              pts.push([x+1.86*(1-Math.cos(a)),7.27+1.65*Math.sin(a)]);
            }
            pts.push([x+3.72,5.05]);
            path(pts,.23,paint);
            path(pts.map(([x,y])=>[x,y+.26]),.073,trim);
            b.box(sign*x,7.28,z,.65,.23,.6,trim);
          }
        }
      }
      // A raised fascia over the sideline stands.
      b.box(side*(FAR+1.83),8.93,0,.17,.40,44,paint);
      b.box(side*(FAR+1.75),8.69,0,.10,.09,44,trim);
      for(const x of [-14.4,-4.8,4.8,14.4]){
        b.box(side*(FAR+2.04),7.25,x,.23,4.4,.22,frame);
      }
    }
  }

  // One original insignia per host, visible from either end of the rally.
  insignia(){
    const {paint,trim}=this.venue;
    const map=canvas(512,512,c=>{
      c.translate(256,256);
      c.lineJoin='round';
      const fill=(d,color,edge,width=0)=>{
        const path=new Path2D(d);
        if(width){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path);}
        c.fillStyle=color;c.fill(path);
      };
      const white='#fffbeb', ink='#16274a';
      if(was(this.host.id)==='gale'){
        fill('M 0 -222 A 222 222 0 1 1 -.01 -222 Z',trim,white,18);
        fill('M-237 44 C-134 -142 10 -233 178 -116 Q63 -142 -7 -42 C152 -84 163 69 235 -55 C180 141 31 207 -138 124 Q-27 134 24 41 C-97 83 -125 -47 -237 44',paint,white,13);
        fill('M-48 0 Q-25 -60 45 -32 Q20 22 -48 0',white);
      }else if(was(this.host.id)==='iron'){
        fill('M0 -220 L207 -122 V108 L0 223 L-207 108 V-122Z',trim,paint,24);
        fill('M-141 -120 H141 V-61 L51 -44 V44 L141 61 V120 H-141 V61 L-51 44 V-44 L-141 -61Z',paint);
        c.fillStyle=trim;
        for(const s of [-1,1])for(const y of [-89,89])c.fillRect(s*110-9,y-9,18,18);
      }else if(was(this.host.id)==='bolt'){
        fill('M-133 -159 H229 L130 154 H-234Z',paint,white,15);
        fill('M72 -223 H215 L44 -30 H178 L-167 215 L-44 39 H-163Z',trim,ink,15);
        fill('M-235 -76 H-114 L-143 -38 H-249Z',white);
      }else if(was(this.host.id)!=='crown'){
        fill('M0 -223A223 223 0 1 1 -.01 -223Z',paint,white,18);
        c.scale(4.13,4.13); c.fillStyle=trim;
        c.fill(new Path2D(marks[was(this.host.id)]),'evenodd');
      }else{
        fill('M-200 -181 L0 -221 L200 -181 V17 Q193 157 0 225 Q-193 157 -200 17Z',paint,trim,20);
        fill('M-161 -105 L-66 -38 L0 -154 L66 -38 L161 -105 L119 51 H-119Z M-113 72 H113 V104 H-113Z',trim);
        fill('M0 -71 L26 -22 L0 13 L-26 -22Z',paint);
      }
    });
    const mat=propMat({map,transparent:true,flat:1});
    const geo=new THREE.PlaneGeometry(3.36,3.36);
    for(const side of [-1,1]){
      const crest=new THREE.Mesh(geo,mat);
      crest.position.set(0,7.97,side*(FARZ-1));
      crest.rotation.y=side>0?Math.PI:0;
      this.g.add(crest);
    }
  }
  balcony(b) {
    const {frame,paint,trim,light}=this.venue;
    for(const {side,edge,along,width,rows,sidewall,first=0} of DECKS){
      const base=deckHeight(first);
      const box=(a,y,d,w,h,t,c)=>{
        const z=side*(edge+d),x=along+a;
        if(sidewall)b.box(z,y,x,t,h,w,c);
        else b.box(x,y,z,w,h,t,c);
      };
      for(let i=0;i<rows;i++){
        const y=deckHeight(first+i);
        box(0,y-.29,(i+.5)*DX,width,.58,DX,'#a7bfd2');
        box(0,y-.08,i*DX,width,.12,.08,frame);
      }
      for(let i=0;i<Math.ceil(width/2);i++){
        box(i*2-width*.5+.35,base+.37,-.05,.046,.88,.045,frame);
        box(i*2-width*.5+.35,base-.53,rows*DX*.5,.11,.24,rows*DX,'#52657d');
      }
      if(first){
        for(let a=2-width/2;a<width/2;a+=4)
          box(a,base-.56,(rows*DX+.35)*.5,.28,.34,rows*DX+.35,'#263b54');
        box(0,base-.24,rows*DX+.56,width,.67,1.12,'#243a53');
      }
      box(0,base+.81,-.05,width,.057,.082,frame);
      box(0,base+.43,-.05,width,.033,.036,frame);
      box(0,base-.18,-.09,width,.63,.14,trim);
      box(0,base-.14,-.17,width,.40,.035,paint);
      box(0,base-.45,-.17,width,.064,.05,light);
      box(0,base-.62,.17,width,.16,.58,'#475973');
      // Projecting soffit, drip edge and recessed bays. Fans sit behind
      // the rail, so these surfaces cross the rows at different speeds.
      box(0,base-.48,-.37,width,.115,.55,'#14243e');
      box(0,base-.53,-.63,width,.046,.058,light);
      box(0,base-.79,.82,width,.11,2.64,'#15283e');
      box(0,base+.16,-.19,width,.065,.27,'#c7dfec');
      box(0,base+.22,-.27,width,.047,.06,trim);
      const bays=Math.ceil(width/3.9), pitch=width/bays;
      for(let i=0;i<bays;i++){
        const along=(i+.5)*pitch-width*.5;
        box(along-pitch*.46,base-.81,.92,.175,.44,2.90,'#3e5677');
        box(along-pitch*.46,base-1.02,.92,.24,.063,2.92,'#96b1be');
        box(along,base-.87,.17,pitch*.64,.081,.37,'#708ba5');
        box(along,base-.92,.17,pitch*.56,.039,.235,'#fff7d9');
        box(along,base-.14,-.201,pitch*.84,.26,.032,trim);
        box(along,base-.14,-.222,pitch*.79,.19,.025,paint);
      }
      for(let i=-width*.5+1.12;i<width*.5;i+=2.30)
        box(i,base-.64,-.14,1.10,.047,.10,'#ffffed');
    }
  }
  // A deep Warren girder spans each bay. The catwalks and floodlights
  // hang below its bottom chord, clear of the last row in the upper bowl.
  roof(b){
    const {light,trim}=this.venue, dark='#162941', steel='#344e69', edge='#627f96';
    const unit=new THREE.BoxGeometry(), L=new Builder(), lights=[];
    const lamp=col(light).lerp(col('#fffefa'),.74);
    const a=new THREE.Vector3(), v=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    const m=new THREE.Matrix4(), q=new THREE.Quaternion();
    const beam=(x,y,z,X,Y,Z,w,d,c)=>{
      a.set(x,y,z); v.set(X,Y,Z).sub(a);
      const len=v.length();
      a.addScaledVector(v,.5);
      q.setFromUnitVectors(up,v.normalize());
      m.compose(a,q,v.set(w,len,d));
      b.add(unit,m,c);
    };
    for(let z=-20;z<=20;z+=5){
      b.box(0,17.88,z,39,.32,.45,steel);
      b.box(0,15.26,z,39,.42,.51,dark);
      // Lower flanges and deep cross ties catch different key light.
      b.box(0,15.04,z,39,.12,.91,edge);
      b.box(0,14.965,z,39,.047,.72,'#142139');
      for(const x of [-14,-7,0,7,14]){
        b.box(x,15.19,z,.86,.56,.86,steel);
        b.box(x,14.92,z,1.03,.12,.99,'#0e1d31');
      }
      b.box(0,15.46,z,39,.095,.6,edge);
      for(let x=-18;x<18;x+=4){
        beam(x,15.42,z,x+2,17.83,z,.21,.26,steel);
        beam(x+2,17.83,z,x+4,15.42,z,.21,.26,steel);
        b.box(x,15.53,z,.65,.45,.31,dark);
      }
      for(const s of [-1,1]){
        b.box(s*19.06,13.71,z,.50,7.85,.68,dark);
        beam(s*19.1,12.8,z,s*15.6,15.3,z,.4,.43,steel);
      }
      if(Math.abs(z)>15)continue;
      for(const x of [-10.5,-3.5,3.5,10.5]){
        lights.push(x,13.49,z,0);
        b.box(x,13.86,z,2.54,.39,1.03,dark);
        b.box(x,13.65,z,2.42,.08,.95,edge);
        for(const s of [-1,1]){
          b.box(x+s*.92,14.54,z,.086,1.26,.086,steel);
          for(let j=-1;j<=1;j++)L.box(x+j*.77,13.58,z+s*.229,.69,.09,.40,lamp);
        }
      }
    }
    for(let i=-2;i<=2;i++){
      const x=i*7;
      b.box(x,17.56,0,.34,.32,46,edge);
      if(!i)continue;
      b.box(x,14.71,0,.39,.36,46,dark);
      b.box(x,14.44,0,.71,.19,46,steel);
      for(let z=-20;z<20;z+=5){
        beam(x,14.8,z,x,17.54,z+2.5,.16,.16,steel);
        beam(x,17.54,z+2.5,x,14.8,z+5,.16,.16,steel);
      }
    }
    // Two suspended maintenance walks, with daylight visible through
    // the hand rails. Reuse the roof batch and the existing light pass.
    for(const side of [-1,1]){
      const x=side*11.98;
      b.box(x,13.12,0,1.52,.28,34,dark);
      for(const dir of [-1,1]){
        const rail=x+dir*.72;
        b.box(rail,13.26,0,.105,.19,34,edge);
        b.box(rail,13.03,0,.09,.08,34,light);
        for(const y of [13.78,14.28]) b.box(rail,y,0,.072,.073,34,edge);
        for(let z=-16;z<=16;z+=2)
          b.box(rail,13.80,z,.067,1.1,.067,steel);
      }
      for(let z=-15;z<=15;z+=5){
        for(const dir of [-1,1])beam(x+dir*.71,13.04,z,x+dir*1.19,15.32,z,.109,.13,steel);
        b.box(x,12.925,z,1.71,.125,.28,edge);
      }
      // Return bracing above each endline and a second chord behind it.
      b.box(0,13.19,side*16.69,25.5,.34,.55,dark);
      b.box(0,13.01,side*16.69,25.5,.066,.72,edge);
      for(let i=-12;i<12;i+=3) {
        beam(i,13.15,side*16.69,i+1.5,14.36,side*18,.18,.16,steel);
        beam(i+1.5,14.36,side*18,i+3,13.15,side*16.69,.18,.16,steel);
        L.box(i+1.5,12.921,side*16.65,1.92,.119,.33,lamp);
      }
    }
    // A suspended service ring against the light from the high windows.
    for(const s of [-1,1]){
      for(const [y,h,c] of [[14.2,.68,dark],[14.47,.095,trim],[13.95,.07,light]]){
        b.box(0,y,s*18,28.3,h,.26,c);
        b.box(s*14,y,0,.26,h,36,c);
      }
      for(let x=-14;x<=14;x+=3.5)b.box(x,14.8,s*18,.092,1.14,.092,edge);
      for(const x of [-14,-7,0,7,14])b.box(x,15.15,s*18,.12,.14,4,steel);
      for(let i=-5;i<=5;i++){
        lights.push(i*2.5,13.82,s*17.56,s);
        b.box(i*2.5,13.86,s*17.87,1.95,.39,.32,dark);
        for(let j=-1;j<=1;j++)L.box(i*2.5+j*.56,13.82,s*17.68,.49,.235,.10,lamp);
      }
    }
    unit.dispose();
    this.g.add(L.mesh({emit:1,flat:1}));
    this.floodlights(lights);
  }
  // Small local blooms, in the same depth buffer as the roof. The truss
  // and the scoreboard eclipse them. No glow pass over players or HUD.
  floodlights(points){
    const plane=new THREE.PlaneGeometry(1,1);
    const g=new THREE.InstancedBufferGeometry();
    g.index=plane.index;
    g.setAttribute('position',plane.attributes.position);
    g.setAttribute('fixture',new THREE.InstancedBufferAttribute(new Float32Array(points),4));
    g.instanceCount=points.length/4;
    const mat=new THREE.ShaderMaterial({
      uniforms:{...shared,uLamp:{value:col(this.venue.light)}},
      blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`attribute vec4 fixture;
        varying vec2 uv0;
        varying float light;
        void main(){
          vec4 eye=viewMatrix*vec4(fixture.xyz,1.);
          vec3 ray=normalize(cameraPosition-fixture.xyz);
          float front=fixture.w==0.?-ray.y:-ray.z*fixture.w;
          light=smoothstep(.05,.74,front);
          uv0=position.xy*2.;
          eye.xy+=uv0*vec2(3.45,1.85);
          eye.z+=.12;
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`varying vec2 uv0;
        varying float light;
        uniform vec3 uLamp;
        uniform float uDim,uInk;
        void main(){
          vec2 d=uv0*uv0;
          float r=d.x+d.y;
          float bloom=.24*exp(-4.5*r)+.41*exp(-11.*d.x-93.*d.y);
          float gain=light*bloom*(1.-uInk)*(1.-uDim);
          gl_FragColor=vec4(mix(vec3(.86,.96,1.),uLamp,.31),gain);
        }`
    });
    const glow=new THREE.Mesh(g,mat);
    glow.frustumCulled=false;
    this.g.add(glow);
  }
  poles(){
    const A=this.venue.paint,W='#ffffff',H='#c9d8e2';
    this.posts = []; for (const s of [-1, 1]) { const q = new Builder(); { const b = q; b.cyl(s * 5.35, 1.27, 0, .045, 2.55, '#f4f8fb'); b.cyl(s * 5.35, .95, 0, .14, 1.9, A, .14, 20); b.cyl(s * 5.35, 1.86, 0, .143, .09, W, .143, 20); b.cyl(s * 5.35, .10, 0, .143, .09, W, .143, 20); b.box(s * 5.35, .02, 0, .5, .04, .5, H); b.cyl(s * 5.22, 2.0, 0, .025, .10, '#9fb2c0', .025, 8, new THREE.Euler(0, 0, Math.PI / 2)); } const m = q.mesh(); this.g.add(m); this.posts.push({ x: s * 5.35, z: 0, r: .22, m }); }
  }
  structure() {
    const b0 = () => new Builder(); let b = b0(); const A = this.venue.paint, W = '#ffffff', G = '#e6eef3';
    this.poles();
    // referee stand: platform at 1.2 m, rail and ladder
    const main = b; b = b0();
    for (const [x, z] of [[-.38, -.34], [.38, -.34], [-.38, .34], [.38, .34]]) b.cyl(6.35 + x, .60, z, .026, 1.2, G); b.box(6.35, 1.22, 0, .92, .05, .80, W); b.box(5.93, .62, 0, .03, .62, .66, A); for (let i = 1; i < 4; i++) b.box(6.86, i * .3, 0, .05, .04, .5, G); for (const z of [-.38, .38]) { b.box(6.35, 2.12, z, .9, .035, .035, G); b.cyl(5.92, 1.68, z, .018, .9, G); b.cyl(6.78, 1.68, z, .018, .9, G); } { const m = b.mesh(); this.g.add(m); this.posts.push({ x: 6.35, z: 0, r: .62, m }); } b = main;
    // tiered stands: concrete steps, stairs with yellow edges, hand rails, and a padded wall in front of the first row
    const W2 = 33.0; for (let i = 0; i < ROWS; i++) { const y = rowY(i), off = X0 + i * DX, zf = Z0 + i * DX, h = i ? DY + .06 : Y0, c = i % 2 ? '#dfe9f0' : '#d3e1ea', L = 2 * off - DX; for (const s of [-1, 1]) { b.box(s * off, y - h / 2, 0, DX, h, W2, c); b.box(0, y - h / 2, s * zf, 2 * off + DX, h, DX, c); b.box(s * (off - DX / 2 + .012), y - .03, 0, .03, .06, W2, '#f3f7fa'); b.box(0, y - .03, s * (zf - DX / 2 + .012), L, .06, .03, '#f3f7fa');
      for (const a of AISLE) { b.box(s * (off + DX / 4), y + DY / 4, a, DX / 2, DY / 2, 1.06, '#f1f5f8'); b.box(s * (off + .008), y + DY / 2 - .018, a, .035, .04, 1.06, '#ffc93d'); b.box(s * (off - DX / 2 + .010), y - .016, a, .040, .04, 1.06, '#ffc93d'); } for (const a of AISLEZ) { b.box(a, y + DY / 4, s * (zf + DX / 4), 1.06, DY / 2, DX / 2, '#f1f5f8'); b.box(a, y + DY / 2 - .018, s * (zf + .008), 1.06, .04, .035, '#ffc93d'); b.box(a, y - .016, s * (zf - DX / 2 + .010), 1.06, .04, .040, '#ffc93d'); } } }
    const R = this.venue.frame, tilt = Math.atan2(DY, DX), len = Math.hypot(DY, DX) * (ROWS - 1); for (const s of [-1, 1]) { for (const a of AISLE) { for (let i = 0; i < ROWS; i += 2) b.cyl(s * (X0 + i * DX), rowY(i) + .47, a, .018, .94, R, .018, 8); b.cyl(s * (X0 + (ROWS - 1) * DX / 2), rowY((ROWS - 1) / 2) + .95, a, .022, len, R, .022, 8, new THREE.Euler(0, 0, -s * (Math.PI / 2 - tilt))); } for (const a of AISLEZ) { for (let i = 0; i < ROWS; i += 2) b.cyl(a, rowY(i) + .47, s * (Z0 + i * DX), .018, .94, R, .018, 8); b.cyl(a, rowY((ROWS - 1) / 2) + .95, s * (Z0 + (ROWS - 1) * DX / 2), .022, len, R, .022, 8, new THREE.Euler(s * (Math.PI / 2 - tilt), 0, 0)); } }
    // the last row has a walkway behind it with a rail that the banners hang from
    for (const s of [-1, 1]) { b.box(s * (FAR - .02), rowY(ROWS - 1) + 1.02, 0, .05, .05, W2, R); b.box(0, rowY(ROWS - 1) + 1.02, s * (FARZ - .02), 2 * FAR, .05, .05, R); }
    for(const side of [-1,1]){
      for(const z of [-7.5,7.5])b.box(side*15.112,deckHeight(0)+.70,z,.065,.068,7.74,R);
      b.box(0,6.28,side*(FARZ-.02),8.74,.068,.065,R);
    }
    this.balcony(b);
    this.gallery(b);
    // Close the four gaps between the ends of the bleachers. Recess the
    // doors into the side wall, with a continuous landing behind the steps.
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const box=(x,y,z,w,h,d,c)=>b.box(sx*(FAR+x),y,sz*(19.8+z),w,h,d,c);
      const steel='#304767', concrete='#8ca7bb';
      box(1.91,2.3,0,.28,4.60,6.6,steel);
      box(1.65,1.25,0,.18,2.5,2.64,'#162e44');
      box(.84,3.66,0,1.94,1.96,6.6,concrete);
      box(-.15,4.31,0,.16,.64,6.6,this.venue.trim);
      box(-.25,4.35,0,.08,.27,6.6,this.venue.paint);
      box(-.12,2.73,0,.18,.25,6.6,steel);
      for(const side of [-1,1]){
        box(.81,1.34,side*2.49,2.06,2.68,1.62,concrete);
        box(.78,1.32,side*1.67,2.04,2.64,.13,steel);
        box(1.54,1.18,side*.62,.06,2.36,1.18,'#607f95');
        box(1.5,1.53,side*.62,.04,.71,.83,'#223c54');
        box(.26,2.65,side*.62,.52,.06,.97,'#fffbdb');
      }
      box(-.24,3.22,0,.19,.49,1.56,'#234556');
      box(-.35,3.22,0,.04,.30,1.30,'#5de7b1');
    }
    this.roof(b);
    this.g.add(b.scenery({structure:true}));
    // cases behind the light boards, padded on top
    const bb = new Builder(); for (const s of [-1, 1]) { bb.box(s * 10.75, .445, 0, .26, .89, 31.9, '#e9f0f5'); bb.box(0, .445, s * 16.15, 21.5, .89, .26, '#e9f0f5'); bb.box(s * 10.75, .915, 0, .32, .07, 32.0, this.venue.paint); bb.box(0, .915, s * 16.15, 21.6, .07, .32, this.venue.paint); } this.g.add(bb.mesh());
  }
  // Each ring lives on a spring of the same net as the distant grid.
  // One draw for the rolled hems, one for the near-field braided cords.
  weave() {
    const nx=this.nx, ny=this.ny, W=nx+1;
    const geometry=(tape)=>{
      const positions=[], shade=[], cells=[], indices=[];
      const strip=(steps,profile,vertical,fixed)=>{
        const N=profile.length;
        for(let i=0;i<=steps;i++){
          const col=vertical?fixed:i, row=vertical?i:fixed;
          const x=9.6*(col/nx-.5), y=NET-row/ny+.016*(x/4.8)**2;
          for(let j=0;j<N;j++){
            const [offset,z,light]=profile[j];
            const k=cells.length;
            if(i){
              const next=j===N-1?k+1-N:k+1;
              indices.push(k-N,next,k,next,k-N,next-N);
            }
            positions.push(vertical?x+offset:x,vertical?y:y+offset,z);
            shade.push(light);
            cells.push(row*W+col);
          }
        }
      };
      if(tape){
        // Rounded top cable, folded canvas, a shaded lip on the underside.
        const hem=h=>[[0,0,1],[-.005,.012,1],[-.015,.016,.94],[-.026,.009,.96],
          [-h+.016,.009,.91],[-h+.008,.011,.82],[-h,0,.53],
          [-h+.008,-.011,.82],[-h+.016,-.009,.91],[-.026,-.009,.96],[-.015,-.016,.94],[-.005,-.012,1]];
        strip(nx,hem(.081),false,0);
        strip(nx,hem(.052).map(([y,z,l])=>[y+.052,z,l]),false,ny);
        // Double-folded side bands wrap the last regulation square.
        const side=hem(.056).map(([x,z,l])=>[x+.028,z*.84,l]);
        for(const col of [3,nx-3])strip(ny,side,true,col);
      }else{
        const cord=depth=>[[.004,depth,.53],[0,depth+.004,1],[-.004,depth,.24],[0,depth-.004,.88]];
        for(let i=1;i<ny;i++)strip(nx,cord(.003),false,i);
        for(let i=0;i<=nx;i++)strip(ny,cord(-.003),true,i);
      }
      const geo=new THREE.BufferGeometry(), attr=new THREE.Float32BufferAttribute(positions,3);
      geo.setAttribute('position',attr);
      geo.setAttribute('light',new THREE.Float32BufferAttribute(shade,1));
      geo.setIndex(indices);
      const source=Uint16Array.from(cells), base=Float32Array.from(cells,(_,i)=>attr.getZ(i));
      this.binding.push({attr,base,source});
      const mat=new THREE.ShaderMaterial({uniforms:{...shared},defines:tape?{TAPE:1}:{},
        transparent:true,depthWrite:false,side:THREE.FrontSide,
        vertexShader:`attribute float light; varying float vL; varying vec3 vW;
          void main(){ vW=position;vL=light;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        fragmentShader:`precision highp float; varying float vL; varying vec3 vW;
          uniform float uInk,uDim; ${GL}
          void main(){
            float dist=length(cameraPosition-vW);
            #ifdef TAPE
              float y=${NET}+.016*pow(abs(vW.x)/4.8,2.)-vW.y;
              float x=abs(abs(vW.x)-4.5);
              float seam=min(min(abs(y-.070),abs(y-.959)),abs(y-.023));
              if(x<.028 && y>.08 && y<.948)seam=abs(x-.019);
              float thread=cov(seam,.00145)*(1.-smoothstep(.003,.008,fwidth(y)));
              float stitch=smoothstep(.1,.31,abs(fract((x<.028 ? vW.y : vW.x)*83.)-.5));
              vec3 c=mix(vec3(.63,.77,.91),vec3(1.,.994,.962),vL)*vL;
              c-=vec3(.37,.32,.29)*thread*(.45+.55*stitch);
              float alpha=smoothstep(.10,.40,dist);
              c=mix(c,vec3(1.),uInk);
            #else
              float alpha=.95*(1.-smoothstep(1.68,3.80,dist))*smoothstep(.075,.42,dist);
              vec3 c=mix(vec3(.035,.08,.13),vec3(.20,.33,.41),vL*vL);
              c=mix(c,vec3(.08),uInk);
            #endif
            if(alpha<.012)discard;
            gl_FragColor=vec4(focus(c,uDim),alpha);
          }`});
      const mesh=new THREE.Mesh(geo,mat);
      mesh.frustumCulled=false;
      mesh.renderOrder=tape?8:7;
      if(!tape)mesh.onBeforeRender=(_r,_s,cam)=>{
        const p=cam.position;
        const far=Math.abs(p.z)>4.28 || Math.abs(p.x)>8.7 || p.y>6.1;
        geo.setDrawRange(0,far?0:geo.index.count);
      };
      this.netM.add(mesh);
    };
    this.binding=[];
    geometry(true);
    geometry(false);
  }
  tension(){
    for(const {attr,base,source} of this.binding){
      for(let i=0;i<source.length;i++)attr.array[i*3+2]=base[i]+this.nz[source[i]];
      attr.needsUpdate=true;
    }
  }
  net() { // cloth on a light grid of springs; the ball and a stray hand can push it
    const nx = 96, ny = 10; this.nx = nx; this.ny = ny; const g = new THREE.PlaneGeometry(9.6, 1, nx, ny); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + NET - .5 + .016*(p.getX(i)/4.8)**2); this.np = p; this.nz = new Float32Array(p.count); this.nv = new Float32Array(p.count);
    const m = this.netM = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared }, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv*vec2(9.6,1.); vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; uniform float uInk,uDim; ${GL}
        void main(){
          // 10 cm mesh. Filter both threads in unwrapped coordinates so
          // running parallel to the tape doesn't create a moving moire.
          vec2 dist=abs(fract(vU*10.+.5)-.5)*.1;
          vec2 px=max(fwidth(vU),vec2(.0001));
          vec2 line=min(clamp((.0036-dist)/px+.5,0.,1.),.0072/px);
          line=mix(line,vec2(.058),smoothstep(.029,.088,px));
          float d=length(cameraPosition-vW);
          float gridMix=smoothstep(1.68,3.80,d);
          float knot=(1.-smoothstep(.004,.0085,length(dist)))*(1.-smoothstep(1.4,3.8,d));
          float opacity=(1.-(1.-line.x)*(1.-line.y))*.84*gridMix;
          vec4 o=vec4(.043,.095,.15,max(opacity,.91*knot));
          float t=cov(abs(vU.x-4.8)-4.5,.026);
          o=mix(o,vec4(.94,.96,1.,1.),t);
          o.rgb=mix(o.rgb,vec3(t>.5?1.:.1),uInk);
          o.a*=smoothstep(.10,.40,d);
          if(o.a<.01)discard;
          gl_FragColor=o;
        }
` })); m.renderOrder = 6; m.frustumCulled = false; this.g.add(m);
    this.weave();
    const b = new Builder(), turn = new THREE.Euler(0,0,Math.PI/2);
    for (const s of [-1,1]) {
      for(let i=0;i<9;i++)
        b.cyl(s*4.5,NET-.90+i*.2,.017,.012,.2,i%2?'#ffffff':'#ff4a3a',.012,8);
      for(const y of [NET-.016,NET-.956]){
        b.cyl(s*5.06,y,0,.009,.56,'#c0cfdb',.009,8,turn);
        b.cyl(s*5.04,y,0,.023,.154,'#55708c',.023,8,turn);
        for(const x of [4.82,4.965,5.115,5.27])
          b.cyl(s*x,y,0,.029,.027,'#c7d5e4',.029,8,turn);
        b.box(s*4.79,y,0,.038,.067,.041,'#eaf1fc');
      }
    }
    this.g.add(b.mesh());
  }
  pushNet(x,y,v) {
    // Spread the initial load over the ball-sized patch and its neighbouring knots.
    const p=this.np, stride=this.nx+1;
    for(let k=0;k<p.count;k++){
      if(k%stride===0 || k%stride===this.nx)continue;
      const dx=p.getX(k)-x, dy=p.getY(k)-y;
      const mass=k<stride ? .63 : k>=this.ny*stride ? .78 : 1;
      this.nv[k]+=mass*v*Math.exp(-6*dx*dx-9*dy*dy);
    }
    this.netLive=true;
  }
  netStep(dt){
    if(!this.netLive || dt<=0)return;
    const n=this.nz,v=this.nv,w=this.nx+1;
    // The upper cable transmits the impulse along the width first. Keep
    // both ends pinned and integrate the same elapsed time on slower phones.
    const span=Math.min(.10,dt),steps=Math.ceil(span*120),h=span/steps;
    let live=false;
    for(let step=0;step<steps;step++){
      for(let j=0;j<=this.ny;j++){
        const top=j===0, edge=top || j===this.ny;
        const across=top?2380:edge?1300:940;
        for(let i=1;i<this.nx;i++){
          const k=j*w+i;
          const along=n[k-1]+n[k+1]-2*n[k];
          const down=(top?n[k]:n[k-w])+(j===this.ny?n[k]:n[k+w])-2*n[k];
          v[k]+=h*(across*along+(edge?430:665)*down-(top?246:edge?116:59)*n[k]-(edge?5.8:4.65)*v[k]);
        }
      }
      for(let k=0;k<n.length;k++)n[k]=Math.max(-.43,Math.min(.43,n[k]+h*v[k]));
    }
    for(let k=0;k<n.length;k++)if(Math.abs(n[k])>.00035||Math.abs(v[k])>.004){live=true;break;}
    if(!live){n.fill(0);v.fill(0);}
    this.netLive=live;
    for(let k=0;k<n.length;k++)this.np.setZ(k,n[k]);
    this.np.needsUpdate=true;
    this.tension();
  }
  banners() {
    // cheering banners tied to the rail above the last row
    // The top seam is fixed to a rail. A little slack at the bottom
    // catches the window light, even when seen along the sideline.
    const ban=(txt,x,z,w,ry,bg,fg)=>{
      const cloth=canvas(1536,192,(c,W,H)=>{
        c.fillStyle=bg;
        c.fillRect(0,0,W,H);
        c.fillStyle=fg;
        for(const side of [-1,1]){
          c.save();
          c.translate(side<0?0:W,0);
          c.scale(-side,1);
          c.transform(1,0,-.38,1,0,0);
          for(let i=0;i<3;i++){
            c.globalAlpha=.86-.28*i;
            c.fillRect(72+i*48,0,36,H);
          }
          c.restore();
        }
        c.font='134px '+FONT;
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillText(txt,W/2,H/2+5,W-408);
        const light=c.createLinearGradient(0,0,W,26);
        for(let i=0;i<=64;i++){
          const k=.042*Math.sin(i*.83)+.028*Math.cos(i*1.65);
          light.addColorStop(i/64,k<0?'rgba(10,26,66,'+(-k)+')':'rgba(255,255,255,'+k+')');
        }
        c.fillStyle=light;
        c.fillRect(0,0,W,H);
        c.strokeStyle='rgba(10,28,56,.30)';
        c.lineWidth=4;
        c.strokeRect(2,2,W-4,H-4);
        c.fillStyle='#d7e1eb';
        for(let i=12;i<W;i+=252){
          c.beginPath();
          c.arc(i,10,5,0,Math.PI*2);
          c.fill();
          c.stroke();
        }
      });
      const mesh=new THREE.PlaneGeometry(w,w/8,36,2),pos=mesh.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)/w+.5, v=.5-pos.getY(i)*8/w;
        pos.setZ(i,v*(.072+.046*Math.sin(53*u)+.024*Math.sin(19*u)));
        pos.setY(i,pos.getY(i)-v*.042*Math.sin(Math.PI*u));
      }
      mesh.computeVertexNormals();
      const flag=new THREE.Mesh(mesh,propMat({map:cloth,flat:1}));
      flag.position.set(x,Math.abs(z)<10?deckHeight(0)+.22:5.74,z);
      flag.rotation.y=ry;
      this.bowl.add(flag);
    };
    const A=this.away, ab=was(A.id)==='iron'?'#ffffff':A.col.main, af=was(A.id)==='iron'?'#2b2d34':A.col.acc;
    ban(this.home.short + '過境 一球不留', 15.075,7.5,7.6,-Math.PI/2,'#ff5a3c','#ffffff');
    ban('全力以赴 飛到最後',-15.075,7.5,7.6,Math.PI/2,'#ffffff','#ff5a3c');
    const motto={iron:'鐵壁當前 寸步不讓', bolt:'快過閃電 使命必達', crown:'王座只有一個',
      tide:'球不落地 碧潮再起', beat:'節拍一起 全場跟上', pine:'青岳加油 穩住每一分', flare:'極光發球 全場應援'};
    ban(motto[A.id]||A.name, 15.075,-7.5,7.6,-Math.PI/2,ab,af);
    ban(A.name,-15.075,-7.5,7.6,Math.PI/2,ab,af);
    this.insignia();
    const {paint,trim}=this.venue;
    for(const side of [-1,1]){
      const ry=side>0?Math.PI:0;
      ban(this.host.name,0,side*(FARZ-.86),8.6,ry,paint,was(this.host.id)==='gale'?'#ffffff':trim);
    }
  }
  screen() { // four-sided scoreboard hung from the roof truss
    this.sc = document.createElement('canvas'); this.sc.width = 768; this.sc.height = 384; this.stx = new THREE.CanvasTexture(this.sc); this.stx.colorSpace = THREE.NoColorSpace; const m = propMat({ map: this.stx, emit: 1, flat: 1 }); const y = 9.65; for (const [x, z, r] of [[0, 1.7, 0], [0, -1.7, Math.PI], [2.4, 0, Math.PI / 2], [-2.4, 0, -Math.PI / 2]]) { const w = r % Math.PI ? 3.2 : 4.6, p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.1), m); p.position.set(x, y, z); p.rotation.y = r; this.bowl.add(p); } const b = new Builder(); b.box(0, y, 0, 4.7, 2.3, 3.3, '#243f5c');
    for(const side of [-1,1])b.box(0,y+side*1.11,0,4.84,.065,3.48,this.venue.paint);
    b.box(0,y-1.155,0,4.36,.06,2.93,'#3c5770');
    b.box(0,y-1.195,0,3.96,.04,2.54,'#18324f');
    for(const x of [-2,2])for(const z of [-1.3,1.3]){
      b.rod([x,y+1.1,z],[x,15.26,0],.05,'#283d56',5);
      b.box(x,y+1.24,z,.22,.38,.22,'#3e5671');
    }
    this.bowl.add(b.mesh()); this.setScore([0, 0], 0);
  }
  setScore(s, serving) {
    if(this.drill)return this.updateTrainingBoard();
    const points=s[this.host===this.home?0:1];
    if(points>this.hostPoints)this.pulse.value=0;
    this.hostPoints=points;
    this.props.flip(s); const g = this.sc.getContext('2d'), W = 768, H = 384; g.fillStyle = '#17325c'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff5a3c'; g.fillRect(0, 0, W / 2, 98); g.fillStyle = this.away.col.main; g.fillRect(W / 2, 0, W / 2, 98); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `60px ${FONT}`; g.fillStyle = '#fff'; g.fillText(this.home.short+(this.series?'　'+this.series.tally[0]:''), W / 4, 53); g.fillStyle = this.away.col.acc; g.fillText(this.away.short+(this.series?'　'+this.series.tally[1]:''), W * .75, 53); g.font = '236px "Vn",sans-serif'; g.fillStyle = '#fff'; g.fillText(s[0], W / 4, 252); g.fillText(s[1], W * .75, 252); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(serving ? W - 40 : 40, 130, 15, 0, 7); g.fill(); this.stx.needsUpdate = true; }
  update(dt) {
    this.t += dt;
    this.netStep(dt);
    this.pulse.value=Math.min(2,this.pulse.value+dt);
    if(this.drill)return this.updateTrainingBoard();
    this.stands.update(dt); this.cheer[0] += (.16 - this.cheer[0]) * (1 - Math.exp(-dt * .34)); this.cheer[1] += (.13 - this.cheer[1]) * (1 - Math.exp(-dt * .34));
  }
}

// --- ball: 18 panels in three colours, spins and squashes for real ---
// A broken brush arc, short pressure strokes and a few sweat beads.
// Draw it in view space from the world-space palm tangent. Each camera,
// including the manga insert, gets its own projection of the same strike.
function palmPrint(){
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:true,
    uniforms:{pole:{value:new THREE.Vector3()}, center:{value:new THREE.Vector3()},
      flight:{value:new THREE.Vector3()}, age:{value:0}, force:{value:0}},
    vertexShader:`
      uniform vec3 pole,center,flight;
      varying vec2 xy,dir;
      varying float reach;
      void main(){
        vec3 n=mat3(viewMatrix)*pole;
        vec2 v=(mat3(viewMatrix)*flight).xy;
        dir=length(v)>.16 ? normalize(v) : length(n.xy)>.12 ? normalize(n.xy) : vec2(.87,.493);
        vec4 p=viewMatrix*vec4(center,1.);
        reach=length(n.xy);
        // A camera looking down the shot sees both sides of the palm.
        xy=position.xy*4.6;
        p.xy+=xy*.105;
        p.z+=.038;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 xy,dir;
      varying float reach;
      uniform float age,force;
      float edge(float d,float width,float aa){
        return 1.-smoothstep(width-aa*.42,width+aa*.82,abs(d));
      }
      void main(){
        vec2 p=vec2(dot(xy,dir),dot(xy,vec2(-dir.y,dir.x)));
        float aa=max(.017,fwidth(p.y)*.68);
        float r=length(p);
        float t=age, push=t*(2.-t);
        float strength=.55+.45*force;
        float split=abs(p.y);
        // Keep the palm, fingers and ball markings free of ink.
        float clear=smoothstep(.93,1.12,r)*smoothstep(.46,.94,split);
        float rim=0.,ink=0.,drop=0.;
        float radius=1.14+push*(.54+.83*force);
        float sweep=1.-smoothstep(.45,1.5,abs(p.x+.13*reach));
        rim=edge(r-radius,.104*strength*sweep,aa)*sweep;
        rim+=edge(r-radius-.24,.037,aa)*max(0.,1.-abs(p.x+.52))*.8*force;
        float s=sign(p.y);
        for(int i=0;i<5;i++){
          float j=float(i), seed=fract(j*.618+.33+s*.21);
          float y=.92+.4*j+.18*s;
          float head=1.0+seed*.87+push*(1.4+force*1.38);
          float u=clamp((p.x+.9-t*.86)/(head+.9-t*.86),0.,1.);
          float path=y+.52*push+(.27*j-.38)*u+.17*u*u;
          float width=(.069+.049*seed)*strength*(1.-u);
          float weight=smoothstep(0.,.14,u)*(1.-smoothstep(.74,1.,u));
          ink=max(ink,edge(split-path,width,aa)*weight*step(j,1.5+force*2.6));
          // Faster contact throws a wider fan. Droplets leave after the ink.
          vec2 bead=vec2(-1.+seed*1.84+push*(seed*2.7-.91),
                         .99+.18*j+push*(1.1+j*.37)-s*.48*t*t);
          float d=length((vec2(p.x,split)-bead)*vec2(1.,.72));
          drop=max(drop,edge(d,.036+.059*seed,aa)*smoothstep(.03,.15,t));
        }
        float lines=max(ink,rim)*(1.-smoothstep(.21,.80,t));
        float opacity=max(lines,drop*(1.-smoothstep(.52,1.,t)))*clear*strength;
        vec3 col=mix(vec3(1.,.78,.31),vec3(1.,1.,.98),smoothstep(.08,.60,lines));
        if(drop>lines) col=vec3(.83,.97,1.);
        gl_FragColor=vec4(col,clamp(opacity,0.,1.));
      }`
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  mesh.renderOrder=8;
  mesh.visible=mesh.frustumCulled=false;
  return mesh;
}
// Manga flight is a deformation of the ball in this camera's view plane.
// Project the velocity at the ball centre, including for an off-axis lens.
// At a head-on angle the direction is undefined, so fade to a sphere.
const flightBasis=`
  uniform vec4 uFlight;
  void flightBasis(out vec3 along,out vec3 across,out float weight){
    vec3 centre=modelMatrix[3].xyz;
    vec3 eye=normalize(cameraPosition-centre);
    vec3 side=cross(eye,uFlight.xyz);
    float v=length(side);
    across=side/max(v,.00001);
    along=cross(across,eye);
    weight=uFlight.w*smoothstep(.10,.84,v);
  }`;
const bullet=`
  if(uFlight.w>0.){
    vec3 along,across;
    float k;
    flightBasis(along,across,k);
    float R=${BALL_R}*uFar;
    float h=dot(p,along),e=h/R;
    float width=1.-.10*k;
    // Smooth, short nose and a longer back. Derivative stays positive.
    float stretch=1.+k*(.55-.25*e);
    p=(p-along*h)*width+along*(h*stretch);
    float a=dot(n,along);
    n=normalize((n-a*along)/width+along*a/(1.+k*(.55-.50*e)));
    vN=n;
    vFlight=vec3(e,dot(p,across)/(width*R),k);
  }
`;

// A local patch of broken ink and soft dry-brush marks, centred on the
// current ball, with no stored path. The real sphere hides the inside
// of each stroke and nearer hands/mesh occlude it in the same depth pass.
function flightInk(uniforms){
  const mat=new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, depthTest:true,
    vertexShader:`
      ${flightBasis}
      uniform float uFar;
      varying vec2 q;
      varying float power;
      void main(){
        vec3 along,across;
        float k;
        flightBasis(along,across,k);
        power=k;
        q=position.xy*vec2(3.9,2.5)-vec2(1.13,0.);
        q.x*=.42+.58*k;
        vec3 w=modelMatrix[3].xyz+(along*q.x+across*q.y)*${BALL_R}*uFar;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float power;
      float pen(float y,float x,float start,float end,float w,float aa){
        float t=clamp((x-start)/(end-start),0.,1.);
        float nib=w*sqrt(max(0.,4.*t*(1.-t)));
        return (1.-smoothstep(nib-aa*.45,nib+aa,abs(y)))*
          smoothstep(0.,.05,t)*(1.-smoothstep(.88,1.,t));
      }
      void main(){
        float k=power;
        if(k<.01) discard;
        float y=q.y/(1.-.10*k);
        float x=-q.x/(.42+.58*k);
        float aa=clamp(fwidth(y),.009,.21);
        float edge=sqrt(max(0.,1.-y*y));
        float d=-q.x-edge*(1.+k*(.55+.25*edge));
        // Feather the trailing edge in the direction of travel only.
        float fog=(1.-smoothstep(-.06,.62*k,d))*(1.-smoothstep(.91,1.08,abs(y)))*
          smoothstep(-.15,.55,x);
        float dark=pen(y-1.016+.019*x,x,-.44,1.60,.035,aa)
                  +pen(y-.818+.025*x,x,.38,2.23,.024,aa)
                  +pen(y+.999-.012*x,x,-.22,1.83,.044,aa)
                  +pen(y+.51-.014*x,x,1.08,2.62,.032,aa)
                  +pen(y-.238+.007*x,x,1.34,2.81,.023,aa);
        float glint=pen(y-.954+.011*x,x,-.19,1.94,.057,aa)
                   +pen(y-.595+.023*x,x,.86,2.59,.045,aa)
                   +pen(y+.058-.015*x,x,1.35,2.94,.053,aa)
                   +pen(y+.907-.031*x,x,-.07,2.20,.042,aa);
        vec3 c=mix(vec3(.61,.71,.89),vec3(.10,.09,.18),min(1.,dark));
        c=mix(c,vec3(1.,.998,.97),min(1.,glint));
        float opacity=max(.42*fog,max(.82*dark,.94*glint))*k;
        gl_FragColor=vec4(c,min(1.,opacity));
      }`
  });
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(),mat);
  patch.visible=false;
  patch.frustumCulled=false;
  patch.renderOrder=5;
  return patch;
}

export class BallView {
  constructor(scene) {
    const g = new THREE.SphereGeometry(BALL_R, 40, 28); this.u = { ...shared, uFlight:{value:new THREE.Vector4(0,1,0,0)}, uSq: { value: new THREE.Vector4(0, 1, 0, 0) }, uRot: { value: new THREE.Matrix3() }, uWhirl:{value:new THREE.Vector4(0,0,1,0)}, uBrush:{value:0}, uHot: { value: 0 }, uHotC: { value: col('#fff4d8') }, uFar: { value: 1 }, uGround: { value: 0 }, uFree: { value: 0 }, uDn: { value: new THREE.Vector4(0, 1, 0, 0) } }; const V = `${flightBasis}
 varying vec3 vFlight; uniform vec4 uSq,uDn; uniform float uGround,uFree; uniform mat3 uRot; uniform float uFar; varying vec3 vL,vN,vW; varying vec4 vD; void main(){ vL=normalize(position); vec3 p=uRot*position*uFar; vec3 n=normalize(p); float s=dot(p,uSq.xyz); p+=uSq.xyz*s*uSq.w-(p-uSq.xyz*s)*uSq.w*.5; vN=n; vD=vec4(0.); vFlight=vec3(0.);
      if(uDn.w>.002){
        vec3 d=uDn.xyz;
        float k=uDn.w, R=${BALL_R}*uFar, h=dot(p,d), e=clamp(h/R,-1.,1.);
        vec3 l=p-d*h;
        vec3 tangent=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
        float an=atan(dot(l,cross(d,tangent)),dot(l,tangent)+.000001);
        // Shorten along the impact axis and redistribute the displaced
        // volume around the equator. Keep the pole on the palm/floor.
        // A cubic shoulder flattens the contact patch without a sharp rim.
        float load=k*mix(.35,.39,uGround);
        float u=.5+.5*e, face=k*mix(.31,.56,uGround)*(1.-uFree);
        float cap=face*u*u*u;
        float depth=1.-load;
        float height=depth*e + (1.-uFree)*load + cap*(1.-e);
        float width=1.+.18*k;
        p=d*(height*R)+l*width;
        // Inverse-transpose for the variable axial scale. The highlight
        // and the ink silhouette must follow the same pressed surface.
        float slope=depth-cap+1.5*face*u*u*(1.-e);
        n=normalize((n-d*e)/width+d*(e/slope));
        vD=vec4(k*.45,an,e,0.);
        vN=n;
      }
      ${bullet}
      OUT vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; END }`;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: V.replace('OUT', '').replace('END', ''), fragmentShader: `precision highp float; varying vec3 vL,vN,vW; varying vec4 vD; varying vec3 vFlight; uniform vec3 uLight,uHotC; uniform float uInk,uHot;
      uniform mat3 uRot;
      uniform vec4 uWhirl;
      uniform float uBrush;
      // A single tapered brush stroke. The curve lives on the sphere,
      // so fingers occlude it in the same depth pass as the panels.
      float stroke(float angle,float radius,float start,float span,float r,float width,float slope){
        float t=fract(angle-start)/span;
        float taper=clamp(4.*t*(1.-t),0.,1.);
        float line=r+slope*(t-.5)+.004*sin(t*7.+start*21.);
        float edge=abs(radius-line);
        return (1.-smoothstep(width*taper,width*taper+.011,edge))*smoothstep(0.,.20,taper);
      }
      void main(){
        vec3 p=normalize(vL);
        float speed=abs(uWhirl.w);
        // Sweep the tips of the painted wedges along the circumference.
        // Keep the ink seams sharp, including in the fastest frame.
        if(speed>.001){
          vec3 axis=uWhirl.xyz*uRot;
          float z=dot(axis,p), r2=1.-z*z;
          float a=uWhirl.w*r2*(.49+.34*r2);
          p=p*cos(a)+cross(axis,p)*sin(a)+axis*z*(1.-cos(a));
        }
        vec3 a=abs(p);
        int ax=a.x>a.y ? (a.x>a.z ? 0:2) : (a.y>a.z ? 1:2);
        vec2 uv=ax==0 ? p.yz/a.x : ax==1 ? p.zx/a.y : p.xy/a.z;
        float st=(uv.x+.18*sin(uv.y*2.2)+1.)*1.5;
        float ln=min(abs(st-1.),abs(st-2.));
        float ed=1.-max(abs(uv.x),abs(uv.y));
        vec3 A=vec3(1.,.985,.93),B=vec3(1.,.36,.22),D=vec3(.16,.33,.78);
        vec3 c=st<1. ? A:st<2. ? B:D;
        if(ax==1)c=st<1. ? D:st<2. ? A:B;
        // Vary the pressure along the stitch, never with frame noise.
        float f=fwidth(st)*.7;
        float pen=.032+.008*sin(uv.y*7.+st*2.);
        float seam=max(1.-smoothstep(pen-f*.5,pen+f,ln),
                       1.-smoothstep(.027-f*.5,.027+f,ed));
        vec3 n=normalize(vN);
        float lit=smoothstep(-.16,-.08,dot(n,uLight));
        c=mix(c,c*vec3(.47,.40,.52),seam*.72);
        // Fray the back edge, keeping the leading half and the panel
        // pattern readable even at a few pixels across.
        if(vFlight.z>.0){
          float y=vFlight.y, tail=vFlight.z*smoothstep(.08,.92,-vFlight.x);
          float tooth=smoothstep(.64,1.,sin(38.*y+1.1)+.32*sin(71.*y));
          c=mix(c,vec3(.79,.82,.96),tail*.34);
          c=mix(c,vec3(1.,.995,.97),tail*tooth*.79);
        }
        if(speed>.001){
          vec3 rim=normalize(vec3(uWhirl.z,0.,-uWhirl.x));
          vec2 xy=vec2(dot(n,rim),dot(n,cross(uWhirl.xyz,rim)));
          float r=length(xy);
          float t=(atan(xy.y,xy.x+.000001)-uBrush)*.15915494;
          float dry=stroke(t,r,.06,.193,.92,.016,.024)+stroke(t,r,.105,.135,.877,.019,.061)
            +stroke(t,r,.48,.213,.789,.012,-.042)+stroke(t,r,.70,.142,.574,.012,.063);
          float light=stroke(t,r,.42,.133,.926,.026,.034)+stroke(t,r,.45,.176,.875,.008,.051)
            +stroke(t,r,.81,.178,.732,.023,.013)+stroke(t,r,.19,.135,.549,.017,.035);
          c=mix(c,vec3(.13,.09,.18),.68*speed*dry);
          c=mix(c,vec3(1.,.983,.91),.92*speed*light);
        }
        c=mix(c*vec3(.80,.80,.92),c,lit);
        // A broken, tapered patch of reflected light follows the rim.
        // The ball stays legible when the wrist brakes to a still pose.
        vec3 V=normalize(cameraPosition-vW);
        vec3 H=normalize(uLight+V);
        vec3 right=normalize(cross(vec3(0.,1.,0.),V)+vec3(.00001,0.,0.));
        vec3 up=cross(V,right);
        vec2 paper=vec2(dot(n,right),dot(n,up));
        vec2 key=vec2(dot(H,right),dot(H,up));
        float r=length(paper);
        float t=atan(paper.y,paper.x+.000001)*.15915494;
        float h=atan(key.y,key.x+.000001)*.15915494;
        float stripe=stroke(t,r,h-.075,.128,.72,.052,-.072)
                    +stroke(t,r,h-.021,.091,.81,.020,-.047)
                    +stroke(t,r,h-.092,.033,.79,.017,-.023);
        c=mix(c,vec3(1.,.99,.94),min(stripe,1.)*(.78-.26*speed));
        if(vD.x>.03){ // folds run out from the palm, drawn with a pen
        float q=vD.y*1.7507+.37*sin(vD.y*3.+1.), id=floor(q), g=abs(fract(q)-.5), len=.35+.65*fract(sin(id*47.3)*917.), s0=(1.-smoothstep(.55,.98,vD.z))*smoothstep(-1.05*len*vD.x,-.55*len*vD.x+.25,vD.z); float wd=fwidth(q)+.02; c=mix(c,c*vec3(.45,.40,.52),smoothstep(.30,.44,g)*s0*vD.x*.75); c=mix(c,vec3(.10,.09,.20),smoothstep(.5-.030-wd,.5-.012,g)*s0*vD.x); }
      float fr=1.-max(dot(normalize(vN),V),0.); c+=uHotC*uHot*(.10+fr*.9); c=mix(c,vec3(1.),uInk); gl_FragColor=vec4(c,1.); }` }));
    this.l = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, vertexShader: V.replace('OUT', 'float dist=length(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz); p+=n*clamp(dist*.0014,.003,.03);').replace('END', ''), fragmentShader: `precision mediump float;
      varying vec3 vFlight;
      uniform float uHot;
      uniform vec3 uHotC;
      void main(){
        float bristle=sin(38.*vFlight.y+1.1)+.32*sin(71.*vFlight.y);
        float soft=vFlight.z*smoothstep(-.2,.82,-vFlight.x);
        if(soft*(1.04+.48*bristle)>.58)discard;
        vec3 c=mix(vec3(.17,.12,.21),uHotC,.29*uHot);
        gl_FragColor=vec4(mix(c,vec3(.54,.58,.72),soft),1.);
      }` })); for (const m of [this.m, this.l]) { m.frustumCulled = false; m.renderOrder = 5; scene.add(m); }
    this.rebound=new THREE.Vector4(0,1,0,0);
    this.ink=flightInk(this.u);
    this.m.add(this.ink);
    this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.stamp=palmPrint();
    this.m.add(this.stamp);
    this.sh = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.ShaderMaterial({
      uniforms:{density:{value:.4},penumbra:{value:.65}},
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 disk; void main(){ disk=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`precision mediump float; varying vec2 disk; uniform float density,penumbra;
        void main(){ float r=length(disk);
          gl_FragColor=vec4(.049,.141,.243,density*(1.-smoothstep(penumbra,1.,r))); }`
    })); this.sh.rotation.x = -Math.PI / 2; this.sh.renderOrder = 1; scene.add(this.sh); this.q = new THREE.Quaternion(); this.seamAxis=new THREE.Vector3();this.seamQ=new THREE.Quaternion(); this.sq = 0; this.sqv = 0; this.ax = new THREE.Vector3(0, 1, 0); this.m3 = new THREE.Matrix4();
  }
  // Deform only the render meshes. The centre, radius and spin used for
  // prediction and input never change. The floor is tangent at y=0.
  compress(normal,amount,ground=false,animated=true) {
    // The same touch can remain frozen as an insert closes. Leave the
    // rebound intact until the ball actually separates from the player.
    if(animated && !ground) this.pressHandled=true;
    const k=Math.max(0,Math.min(amount,1));
    this.ink.visible=false;
    this.u.uFlight.value.w=0;
    this.u.uSq.value.w=0;
    this.u.uFar.value=1;
    this.u.uGround.value=ground?1:0;
    this.u.uFree.value=0;
    this.u.uDn.value.set(-normal.x,-normal.y,-normal.z,k);
    // Remember what the final pass (including a panel or floor shot)
    // actually drew. A one-frame contact needs a visible unloading arc.
    this.rebound.copy(this.u.uDn.value);
    this.reboundAge=0;
    this.reboundTime=ground ? .067 : .048+.036*k;
    if(ground){
      this.m.position.y=this.l.position.y=BALL_R;
      this.sh.scale.setScalar(BALL_R*(1+.24*k));
      this.sh.material.uniforms.density.value=.58+.24*k;
      this.sh.material.uniforms.penumbra.value=.76;
    }
  }
  release(dt) {
    const peak=this.rebound;
    if(!peak.w) return;
    this.reboundAge+=dt;
    const t=this.reboundAge/this.reboundTime;
    if(t>=1){ peak.w=0; return; }
    // Once separated, recover about the moving centre. Do not hold the
    // path at the old contact point or apply the flight stretch on top.
    this.u.uFree.value=1;
    this.u.uDn.value.copy(peak);
    this.u.uDn.value.w*=1-THREE.MathUtils.smoothstep(t,0,1);
    this.u.uSq.value.w=0;
  }
  hit(x, y, z, k) { this.ax.set(x, y, z).normalize(); this.sq = -Math.min(.15, k * .45); this.sqv = 0; }
  update(b, dt, camD, frameDt=dt) {
    this.u.uDn.value.w=0;
    this.u.uGround.value=this.u.uFree.value=0;
    // Advance painted panels only by the signed stroke travelled since
    // the previous frame. Pausing a hand, releasing or regripping cannot
    // reset the orientation or add spin to the simulated serve.
    const seam=b.serveContact?.seam;
    if(seam!=null){
      const turn=b.serveContact.turn, tilt=turn?.tilt||0;
      const yaw=b.serveContact.seamYaw+(turn?.skew||0);
      this.seamAxis.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
      if(this.seam!=null && this.seamOwner===b.held)
        this.q.premultiply(this.seamQ.setFromAxisAngle(this.seamAxis,seam-this.seam));
    }
    const ink=this.u.uWhirl.value;
    ink.w=0;
    if(seam!=null && b.serveContact.turn?.speed>0){
      const direction=Math.sign(seam);
      ink.set(this.seamAxis.x,this.seamAxis.y,this.seamAxis.z,direction*Math.min(1,b.serveContact.turn.speed/27));
      this.u.uBrush.value=seam*.43;
    }
    this.seamOwner=b.held;
    this.seam=seam;
    const w = b.spin, q = new THREE.Quaternion(), a = Math.hypot(w.x, w.y, w.z); if (a > .01) { q.setFromAxisAngle(new THREE.Vector3(w.x / a, w.y / a, w.z / a), a * dt); this.q.premultiply(q); } this.sqv += (-this.sq * 2600 - this.sqv * 34) * Math.min(dt, .012); this.sq += this.sqv * Math.min(dt, .012); const v = Math.hypot(b.vx, b.vy, b.vz); let k = this.sq, ax = this.ax; if (Math.abs(k) < .04 || v > 12) k=0; this.u.uSq.value.set(ax.x, ax.y, ax.z, b.contact ? 0 : k); this.m3.makeRotationFromQuaternion(this.q); this.u.uRot.value.setFromMatrix4(this.m3); this.u.uFar.value = b.contact ? 1 : Math.max(1, Math.min(1.45, camD / 13)); for (const m of [this.m, this.l]) m.position.set(b.x, b.y, b.z);
    // Preserve the vertical height cue. This is a diffuse overhead
    // shadow, so its edge dissolves quickly when the ball lifts off.
    const h=Math.max(0,b.y-BALL_R), s=BALL_R*(1.08+h*.25);
    this.sh.position.set(b.x,.012,b.z);
    this.sh.scale.set(s,s,1);
    const shade=this.sh.material.uniforms;
    shade.density.value=.58/(1+h*.58);
    shade.penumbra.value=.12+.65/(1+h*3.8);
    // Carry, dribble and toss share the same contact frame as the hand rig.
    // A soft push and a floor rebound must not inherit the last rally's squash.
    // One stroke per confirmed hand contact, even across multiple
    // frozen frames. Stay at the point of contact as the ball flies away.
    const stamp=this.stamp, U=stamp.material.uniforms;
    const strike=b.contact && b.normal && (b.cushion || ['serve','attack','block'].includes(b.impact));
    if(strike && this.lastStrike!==b.impact && !b.held){
      // A fast block may arrive before a free-flight frame is drawn.
      this.pressAge=0;
      this.pressHandled=false;
      U.age.value=0;
      U.force.value=b.cushion ? .32+.42*b.cushion.k : b.impact==='block' ? .53 : .32+.68*(b.charge||0);
      U.pole.value.copy(b.normal).normalize();
      U.center.value.copy(this.m.position);
      U.flight.value.set(b.vx,b.vy,b.vz).normalize();
      if(U.flight.value.dot(U.pole.value)<.18)U.flight.value.copy(U.pole.value);
      stamp.visible=true;
    }else if(stamp.visible){
      if(b.cushion)U.center.value.copy(this.m.position);
      U.age.value+=frameDt/(.125+.078*U.force.value);
      if(U.age.value>=1 || b.held || b.serveContact || b.y<=BALL_R)stamp.visible=false;
    }
    this.lastStrike=strike ? b.impact : null;
    const touch=b.serveContact;
    if(touch){
      this.pressHandled=false;
      this.pressAge=this.sq=this.sqv=0;
      this.u.uSq.value.w=0;
      this.u.uFar.value=1;
      const power=touch.power??.45;
      if(touch.floor>0){
        this.compress({x:0,y:1,z:0},touch.floor*(.71+.29*power),true,false);
        this.m.position.y=this.l.position.y=Math.max(BALL_R,b.y);
      }else if(touch.hand>0){
        this.compress({x:touch.nx,y:touch.ny,z:touch.nz},touch.hand*(.57+.43*power),false,false);
      }else if(touch.dribbling) this.release(frameDt);
      else this.rebound.w=0;
    }else if(b.cushion && b.normal) {
      this.pressAge=this.sq=this.sqv=0;
      this.compress(b.normal,b.cushion.press);
    }else if(!b.contact || !b.normal) {
      this.pressHandled=false;
      this.pressAge=0;
      if(b.y<=BALL_R+.0001 && b.vy>0 && !b.held){
        this.compress({x:0,y:1,z:0},Math.min(.92,b.vy*.15),true,false);
      }else if(b.held || b.contact || b.y<=BALL_R) this.rebound.w=0;
      else this.release(frameDt);
    }else if(!this.pressHandled){
      // Contact time can be frozen during a cut-in. Use display time for a
      // single compression and recovery, including forearm passes and sets.
      const age=this.pressAge || 0;
      const hit=b.impact==='attack'||b.impact==='serve'||b.charge;
      const strength=hit ? .76+.24*(b.charge||0) : b.impact==='set' ? .37 : b.impact==='tip' ? .26 : .65;
      this.pressAge=age+frameDt;
      this.sq=this.sqv=0;
      // A hard swing holds the flattened panel against the palm. Keep
      // some load for release() to carry into the first free-flight frames.
      const load=hit ? THREE.MathUtils.smoothstep(b.charge||0,.08,1) : 0;
      const release=b.impact==='serve' ? .116 : .144;
      const end=hit ? .151+.093*load : .102;
      const drop=THREE.MathUtils.smoothstep(age,.026+load*(release-.026),end);
      this.compress(b.normal,strength*(1-drop),false,false);
    }
    // Only the rendered silhouette changes. No advance sampling or past
    // positions, so this turns with deflections and survives replay cuts.
    const smooth=THREE.MathUtils.smoothstep;
    const force=(!b.held && !b.contact && !touch && !b.cushion && !this.reduced?.matches)
      ? smooth(v,11,27)*smooth(h,.015,.245)*(1-smooth(this.u.uDn.value.w,0,.24)) : 0;
    this.ink.visible=force>.001;
    if(this.ink.visible) this.u.uFlight.value.set(b.vx/v,b.vy/v,b.vz/v,force);
    else this.u.uFlight.value.w=0;
  }
}
