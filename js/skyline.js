// Painted linear cloud banks on two independent sky layers. Drawn at load,
// sampled by view ray, no cards facing the camera and no seams at north.
import * as THREE from './vendor/three.module.min.js';
const tau=2*Math.PI;
const seedRand=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
export function cloudbanks(){
  const width=3072,h=384,rnd=seedRand(979);
  const cv=document.createElement('canvas');cv.width=width;cv.height=2*h;
  const g=cv.getContext('2d');
  for(let layer=0;layer<2;layer++){
    g.save();g.translate(0,layer*h);g.beginPath();g.rect(0,0,width,h);g.clip();
    const shade=['#344774','#657ea5','#98afd0','#d8e4f1','#fafaf9'];
    const hill=(x,y,rx,ry,tint,r=0)=>{
      g.fillStyle=tint;g.beginPath();g.ellipse(x,y,Math.max(.3,rx),Math.max(.3,ry),r,0,tau);g.fill();
    };
    const length=layer?11:16;
    for(let i=0;i<length;i++){
      const x=width*(i+rnd()*.45)/length, y=layer?236-rnd()*85:112-rnd()*37;
      const scale=(.57+rnd()*.51)*(layer?1.25:.91),P=[],w=150+rnd()*65;
      const sector=i%5;
      const m=sector===3?.45:sector===0?1.32:1;
      const mass=(cx,cy,r,ry)=>{
        const n=8+Math.floor(9*rnd());
        P.push([cx,cy,r,ry]);
        for(let j=0;j<n;j++){
          const angle=(j+rnd()*.5)/n*Math.PI;
          const a=cx+Math.cos(angle)*r*.88,b=cy+Math.sin(angle)*ry*.8,
            s=.1+.23*rnd(),size=r*s,sy=ry*s;
          P.push([a,b,size,sy]);
          if(j%2===0)P.push([a-size*.8,b+sy*.42,size*.46,sy*.47]);
        }
      };
      mass(-w*.31,6,70,17*m);
      mass(w*.13,4,82,27*m);
      mass(0,16,54,40*m);
      mass(-36,27*m,43,(24+35*rnd())*m);
      if(i%4!==2)mass(18,42*m,42,(37+30*rnd())*m);
      if(i%3===0)mass(-8,75*m,29,38*m);
      mass(w*.40,3,39,10*m);
      const gel=[];
      for(let j=0;j<49;j++){
        const cx=(rnd()-.5)*w*1.49,cy=rnd()*29-17;
        gel.push([cx,cy,4+rnd()*20,.4+rnd()*3.7]);
      }
      for(const dx of [-width,0,width]){
        if(x+dx+320<0||x+dx-320>width)continue;
        g.save();g.translate(x+dx,y);g.scale(scale,scale);
        // One outside shape. Thin coloured rims join into broad lit planes.
        for(const [a,b,u,v] of P)hill(a,b,u,v,shade[1]);
        for(const [a,b,u,v] of P)if(b>8)hill(a+1,b+v*.09,u*.98,v*.88,shade[4]);
        for(const [a,b,u,v] of P)if(u>25)hill(a-5,b-v*.24,u*.84,v*.79,shade[3]);
        for(const [a,b,u,v] of P){
          if(u<9||b>41)continue;
          hill(a-u*.12,b-v*.31,u*.88,v*.68,shade[2]);
        }
        for(const [a,b,u,v] of P){
          if(b<12)continue;
          if(b>36||u<12)hill(a+u*.17,b+v*.25,u*.75,v*.71,shade[4]);
          if(u>20)hill(a+u*.49,b+v*.49,u*.34,v*.28,shade[4],-.25);
        }
        hill(0,-6,w*.58,6,shade[2]);hill(-7,-2,w*.40,2.2,shade[3]);
        for(const [a,b,u,v] of gel)hill(a,b,u,v,shade[b<0?2:4],-.024);
        g.restore();
      }
    }
    // Thin wind-swept scraps. Stable under a slow tilt or orbit.
    for(let j=0;j<120;j++){
      const x=rnd()*width,y=rnd()*235+40,v=.3+rnd()*.97;
      hill(x,y,3+rnd()*30,v,'#f1f6f9',.023);
      hill(x-4,y-1.48,2+rnd()*13,.52,'#a5c7f1',-.011);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(cv);
  map.wrapS=THREE.RepeatWrapping;map.flipY=false;
  map.colorSpace=THREE.NoColorSpace;map.anisotropy=2;return map;
}

export const SKY_PAINT=`
  precision highp float;
  in vec3 vD;
  uniform sampler2D uNimbus;
  uniform vec3 uSky0,uSky1;
  uniform float uTime,uInk,uDim,uDusk,uGold;
  uniform vec3 uBearing;
  vec3 wash(vec3 sky,vec4 layer,float shade,float warm){
    float lit=layer.a>0.001?layer.r:0.;
    vec3 cool=mix(vec3(.56,.74,.88),vec3(.99,.997,1.),smoothstep(.22,.96,lit));
    vec3 dusk=mix(vec3(.52,.53,.73),vec3(1.,.835,.697),smoothstep(.23,.95,lit));
    vec3 c=mix(cool,dusk,warm);
    c=mix(c,vec3(1.,.979,.879),.21*smoothstep(.88,1.,lit));
    return mix(sky,c,layer.a*shade);
  }
  // The cloud textures occupy two halves of a wrap-around panorama.
  vec3 paintSky(){
    vec3 d=normalize(vD);
    float y=d.y,a=atan(d.x,-d.z)/6.283185;
    float g=smoothstep(-.09,.65,y);
    vec3 c=mix(uSky1,uSky0,pow(g,.79));
    c*=mix(vec3(1.),vec3(.56,.76,.95),smoothstep(.53,1.,y));
    vec3 sun=uBearing;
    float s=dot(d,sun);
    float halo=pow(max(0.,s),24.);
    c=mix(c,vec3(1.,.91,.71),halo*(.18+.19*uGold));
    float drift=uTime*.00024;
    float b=.32+.067*sin(a*18.849);
    vec2 farUv=vec2(a+drift*.41,clamp(y*.89,.01,.486));
    vec2 nearUv=vec2(a-drift,clamp(y*.755+b*.096,.007,.49)+.5);
    vec2 da=vec2(dFdx(a),dFdy(a));da-=round(da);
    vec2 dy=vec2(dFdx(y),dFdy(y));
    vec4 one=textureGrad(uNimbus,farUv,vec2(da.x,dy.x*.89),vec2(da.y,dy.y*.89));
    vec4 two=textureGrad(uNimbus,nearUv,vec2(da.x,dy.x*.755),vec2(da.y,dy.y*.755));
    c=wash(c,one,.8*smoothstep(.008,.077,y),uGold*.74);
    c=wash(c,two,smoothstep(.028,.139,y),uGold);
    c+=vec3(.18,.12,.086)*pow(max(0.,s),110.)*(1.-.62*two.a);
    c=mix(c,vec3(1.,.99,.88),smoothstep(.9987,.9994,s)*(1.-two.a));
    c=mix(c,vec3(.715,.796,.844),.40*(1.-smoothstep(.0,.058,y)));
    return c;
  }
`;

// Distant ridges are actual strips with elevation and recessed flanks,
// so the coast shifts against them when walking through the park.
function ridge(scene,layer,roof){
  const seed=seedRand(704+layer*791),n=338;
  const g=new THREE.BufferGeometry(),p=[],c=[],I=[],points=[];
  const ox=roof?240:0, oz=roof?0:18;
  let noise=0;
  const r=layer===0?220:layer===1?181:153;
  for(let i=0;i<n;i++){
    const a=i*tau/n,u=Math.cos(a),v=Math.sin(a);
    const b=a+layer*2.6;
    const f=Math.pow(Math.max(0,u),4);
    noise=noise*.63+seed()-.5;
    const h=layer===0?25+Math.sin(5*b)*6+Math.sin(12*b)*3+Math.sin(47*b)*.77
      :layer===1?14+Math.sin(b*7)*4.8+Math.sin(19*b)*2+Math.sin(33*b)*.72:8+Math.sin(5*b)*3+Math.sin(13*b)*1.63;
    const y=h+noise*(layer===0?2.2:1.35);
    const R=r+Math.sin(b*5)*7+Math.cos(b*3.1)*4;
    const D=R*.99-2.6*seed();
    const summit=y*(1-.55*f)-(roof?10:0);
    points.push([[ox+u*R,summit,oz+R*v],[ox+u*D,summit*(.68+.1*seed())-(layer===0?3:1),oz+v*D],
      [ox+u*(D-3),-19,oz+v*(D-3)]]);
  }
  const colorSets=[[[.525,.693,.82],[.73,.827,.867]],[[.39,.62,.70],[.65,.785,.773]],[[.29,.53,.587],[.57,.72,.67]]];
  const [side,light]=colorSets[layer];
  for(let i=0;i<n;i++){
    const left=points[i],right=points[(i+1)%n],a=i*tau/n;
    for(let j=0;j<2;j++){
      const tilt=Math.sin(a*9.0+.4*layer)+.59*Math.sin(a*38.)+(right[0][1]-left[0][1])*.28;
      const k=(tilt > .5 ? .7 : tilt > -.32 ? .38 : .1)*(1-.44*j);
      const base=p.length/3;
      for(const [q,v] of [[left,j],[right,j],[right,j+1],[left,j+1]]){
        p.push(...q[v]);
        for(let channel=0;channel<3;channel++)c.push(side[channel]+(light[channel]-side[channel])*(k+(v===2 ? .60 : 0)));
      }
      I.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(I);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:scene,vertexColors:true,side:THREE.DoubleSide,
    vertexShader:`varying vec3 vC;varying float vH;
      void main(){
        vC=color;vec4 w=modelMatrix*vec4(position,1.);
        float d=distance(cameraPosition,w.xyz);
        vH=smoothstep(100.,255.,d);
        vec4 pos=projectionMatrix*viewMatrix*w;
        pos.z=pos.w*.999992;
        gl_Position=pos;
      }`,
    depthWrite:false,depthTest:false,
    fragmentShader:`precision highp float;varying vec3 vC;varying float vH;
      uniform float uGold,uInk,uDim;uniform vec3 uSky1;
      void main(){
        vec3 c=mix(vC,vC*vec3(1.10,.846,.94)+vec3(.031,.01,.04),uGold);
        c=mix(c,uSky1,.12+.35*vH);
        gl_FragColor=vec4(mix(c,vec3(.97,.975,1.),max(uInk,uDim*.68)),1.);
      }`
  }));
  m.frustumCulled=false;m.renderOrder=-28+layer;return m;
}
export function peaks(t,uniforms){
  for(const deck of [false,true])for(let j=0;j<3;j++){
    const mesh=ridge(uniforms,j,deck);
    t.g.add(mesh);t.horizons.push({mesh,deck});
  }
}

