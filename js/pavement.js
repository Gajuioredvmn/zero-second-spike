// One small, mipmapped sheet supplies washes, chipped paint and fine grain.
// All marks are anchored in floor metres, never in screen coordinates.
import * as THREE from './vendor/three.module.min.js';

export function washes() {
  const S=512;
  let state=23871;
  const r=()=>(state=state*16807%2147483647)/2147483647;
  const cv=document.createElement('canvas');cv.width=cv.height=S;
  const g=cv.getContext('2d',{alpha:false});
  g.fillStyle='#808080';g.fillRect(0,0,S,S);
  const mark=(a,b,angle,c,opacity,x=r()*S,y=r()*S)=>{
    const ca=Math.cos(angle),sa=Math.sin(angle);
    g.fillStyle=c;g.globalAlpha=opacity;
    g.beginPath();
    const p=new Path2D();
    p.moveTo(-a,-b*.34);p.lineTo(-a*.48,-b*.76);
    p.lineTo(a*.66,-b);p.lineTo(a*.96,-b*.36);
    p.lineTo(a*.52,b*.37);p.lineTo(a*.90,b*.3);
    p.lineTo(a*.14,b*.66);p.lineTo(-a*.56,b);
    p.lineTo(-a*.84,b*.46);p.closePath();
    for(let u=x+a>S?-1:0;u<=(x<a?1:0);u++)
      for(let v=y+a>S?-1:0;v<=(y<a?1:0);v++){
        g.setTransform(ca,sa,-sa,ca,x+S*u,y+S*v);
        g.fill(p);
      }
  };
  for(let i=0;i<400;i++){
    const a=r()*31+3;
    mark(a,a*(.05+r()*.36),r()*.5-.23,r()>.51?'#e0d0a0':'#203758',.11+r()*.29);
  }
  for(let i=0;i<760;i++){
    mark(1+r()*11,.21+r()*.99,.24*r()-.16,r()>.46?'#d3c8cc':'#13475c',.44+r()*.51);
  }
  // Little crescents and groups of worn grit at shoe scale.
  for(let i=0;i<140;i++){
    const x=r()*S,y=r()*S,a=r()*3.14-1.57;
    for(let j=0;j<7;j++){
      const off=j*.94;
      mark(1+r()*1.95,.68+r()*.41,a+(j-3)*.14,j%4?'#58433a':'#e8dec2',
        .8,x+off*Math.cos(a)+r()*9,y+off*Math.sin(a)+r()*6);
    }
  }
  g.resetTransform();g.globalAlpha=1;
  for(let i=0;i<9800;i++){
    g.fillStyle=r()<.38?'#24273490':'#ffe2bf7f';
    g.fillRect((r()*S)|0,(r()*S)|0,r()>.81?2:1,1);
  }
  const t=new THREE.CanvasTexture(cv);
  t.wrapT=t.wrapS=THREE.RepeatWrapping;t.anisotropy=2;
  return t;
}

export const stone=`
  vec3 pave(vec3 c,vec2 p,float f,float near,vec3 wash){
    vec2 cell=p/.60, id=floor(cell);
    vec2 q=fract(cell)-.5, e=(.5-abs(q))*.60;
    vec2 cut=e.x<e.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y));
    float edge=min(e.x,e.y)+.018*wash.g;
    float light=dot(cut,uBearing.xz);
    c*=.975+.048*h(id);
    c+=vec3(.043,.012,-.024)*(h(id-8.)-.5)+wash*.147;
    float fillet=(1.-smoothstep(.009,.014+f,edge))*(.26+.74*near);
    c+=vec3(.15,.14,.13)*light*fillet;
    c=mix(c,c*vec3(.67,.71,.78),(.37+.63*near)*(1.-smoothstep(.002,.006+f*.75,edge)));
    return c;
  }
  vec3 street(vec3 c,vec2 p,float near,vec3 wash){
    float z=abs(p.y),x=abs(p.x-36.);
    float k=z<3.11?z:x*.646;
    float track=abs(abs(k-1.57)-.72);
    c*=1.-.089*(1.-smoothstep(.0,.28,track+.11*wash.g));
    c+=wash*.21;
    c=mix(c,vec3(.31,.39,.47),smoothstep(2.71,3.12,k)*.63);
    float gloss=clamp(-dot(normalize(cameraPosition-vW),vec3(uBearing.x,0.,uBearing.z)),0.,1.);
    return c+vec3(.046,.057,.093)*gloss*gloss*near;
  }
`;

