// npm-free, offline render of the in-game hair meshes. No roster images,
// player names or player-specific colours are included. Requires ffmpeg.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {grow} from '../js/locks.js';
import {STYLES} from '../js/career.js';
import {LOOKS} from '../js/looks.js';

const cols=8, rows=Math.ceil(STYLES.length/cols);
const px=144,ss=3,dim=px*ss;
const sheet=new Uint8Array(px*cols*px*rows*4);
const depth=new Float32Array(dim*dim), ink=new Uint8Array(depth.length*4);
const shadow=[28,37,65], palette=[[39,47,76],[55,69,107],[77,96,141],[133,159,198],[184,210,234]];
const accents=[[136,54,54],[199,71,57],[240,103,72],[254,166,73],[255,222,147]];
function render(style,index){
  const {p,n,ix,h,x}=grow(JSON.parse(readFileSync('assets/hair_'+style+'.json','utf8')),style);
  // An off-axis view shows the nape, fringe and ornaments simultaneously.
  const yaw=1.02, c=Math.cos(yaw),s=Math.sin(yaw);
  const pos=[], light=[];
  let x0=Infinity,x1=-x0,y0=x0,y1=-x0;
  for(let j=0;j<h.nv;j++){
    const a=3*j,b=4*j;
    const X=p[a]*c-p[a+2]*s,Y=p[a+1],Z=p[a]*s+p[a+2]*c;
    x0=Math.min(x0,X);x1=Math.max(x1,X);
    y0=Math.min(y0,Y);y1=Math.max(y1,Y);
    pos.push([X,Y,Z]);
    light.push((.68*n[b+1]+.59*n[b+2]+.18*n[b])/127);
  }
  const scale=dim*.87/Math.max(x1-x0,y1-y0,.325);
  for(const v of pos){
    v[0]=dim*.5+scale*(v[0]-(x0+x1)*.5);
    v[1]=dim*.5-scale*(v[1]-(y0+y1)*.5);
  }
  depth.fill(-1e6);ink.fill(0);
  for(let t=0;t<ix.length;t+=3){
    const i=ix[t], j=ix[t+1], k=ix[t+2];
    const a=pos[i], b=pos[j], d=pos[k];
    const minX=Math.floor(Math.min(a[0],b[0],d[0])),maxX=Math.ceil(Math.max(a[0],b[0],d[0]));
    const minY=Math.floor(Math.min(a[1],b[1],d[1])),maxY=Math.ceil(Math.max(a[1],b[1],d[1]));
    const bx=b[0]-a[0], by=b[1]-a[1], dx=d[0]-a[0], dy=d[1]-a[1], det=bx*dy-by*dx;
    if(Math.abs(det)<1e-6)continue;
    const tone=x[i*4]===8?accents:palette;
    for(let y=minY;y<=maxY;y++)for(let xx=minX;xx<=maxX;xx++){
      const u=((xx-a[0])*dy-(y-a[1])*dx)/det;
      const v=((y-a[1])*bx-(xx-a[0])*by)/det;
      const w=1-u-v;
      if(u<0||v<0||w<0)continue;
      const m=dim*y+xx,z=w*a[2]+u*b[2]+v*d[2];
      if(z<depth[m])continue;
      depth[m]=z;
      const L=light[i]*w+light[j]*u+light[k]*v;
      const shine=L+.12*Math.cos((y-xx*.08)*.105);
      ink.set(tone[shine>.93?4:shine>.77?3:shine>.38?2:shine>-.12?1:0],4*m);
      ink[m*4+3]=255;
    }
  }
  for(let y=0;y<px;y++)for(let xx=0;xx<px;xx++){
    const out=4*((Math.floor(index/cols)*px+y)*px*cols+index%cols*px+xx);
    let alpha=0,r=0,g=0,b=0;
    for(let v=0;v<ss;v++)for(let u=0;u<ss;u++){
      const q=(y*ss+v)*dim+xx*ss+u;
      if(!ink[4*q+3])continue;
      const z=depth[q]-.026;
      const edge=depth[q-4]<z||depth[q+4]<z||depth[q+4*dim]<z||depth[q-4*dim]<z;
      r+=edge?shadow[0]:ink[4*q];
      g+=edge?shadow[1]:ink[4*q+1];
      b+=edge?shadow[2]:ink[4*q+2];alpha++;
    }
    if(alpha)sheet.set([r/alpha,g/alpha,b/alpha,255*alpha/ss/ss],out);
  }
}
STYLES.forEach(([key],i)=>render(LOOKS[key].style,i));
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',px*cols+'x'+px*rows,'-i','-','-frames:v','1','-c:v','libwebp','-quality','91','assets/atelier-hair.webp'],{input:sheet});
