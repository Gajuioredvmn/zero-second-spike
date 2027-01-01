// The club's media day backdrop. Draw once per kit/format, then orbit the
// actual player in front of it. World-space buildings cannot occlude her.
import * as THREE from './vendor/three.module.min.js';

export class TeamPrint {
  constructor(){
    this.canvas=document.createElement('canvas');
    const t=this.texture=new THREE.CanvasTexture(this.canvas);
    t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
  }
  background(team,no,profile,w,h){
    const {main,dark,acc}=team.col;
    const key=profile+' '+[main,dark,acc,no,w,h].join('/');
    if(this.key===key)return this.texture;
    this.key=key;
    const c=this.canvas,H=Math.min(2160,Math.round(800*h/w));
    // WebGL2 immutable storage cannot grow when the phone viewport changes.
    if(c.height!==H)this.texture.dispose();
    const W=c.width=800;c.height=H;
    const g=c.getContext('2d'), panel=H*(profile?.38:.51), cx=W*.5,cy=panel*.51;
    const fill=(col,a=1)=>{g.globalAlpha=a;g.fillStyle=col;};
    function stroke(col,wt,a){g.globalAlpha=a;g.lineWidth=wt;g.strokeStyle=col;g.stroke();}
    function sweep(y,d,col,a,bend=0){
      fill(col,a);g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(W*.56,y-80+bend,W,y-220);
      g.lineTo(W,y-220+d);g.quadraticCurveTo(W*.55,y-80+bend+d,W*.46,y-66+d);
      g.lineTo(0,y+d);g.closePath();g.fill();
    }
    function wash(col,y,r,a){
      const grad=g.createRadialGradient(cx,y,0,cx,y,r);
      grad.addColorStop(0,col);grad.addColorStop(1,col+'00');fill(grad,a);g.fillRect(0,0,W,H);
    }
    // Screenprint dots thin out towards the centre of the key light.
    function dots(col,a){
      fill(col,a);g.beginPath();
      for(let j=0;j<panel/15+2;j++){
        for(let x=7+(j%2)*8;x<W;x+=16){
          let r=3.7*Math.pow(Math.abs(x-cx)/cx,1.6);
          if(r>.46){g.moveTo(x+r,j*15);g.arc(x,j*15,r,0,2*Math.PI);}
        }
      }
      g.fill();
    }
    fill(profile?'#132448':'#cbe4ee');g.fillRect(0,0,W,H);
    if(profile){
      fill(dark,.65);g.fillRect(0,0,W,panel);sweep(panel*.12,panel*.35,main,.10);
      sweep(panel*.59,26,acc,1,-44);sweep(panel*.60,8,'#fff9df',.95,-50);
      sweep(panel*.65,7,main,.70,-30);sweep(panel*.69,99,main,.18,-36);
      sweep(panel*.73,9,acc,1,-34);sweep(panel*.78,7,'#fcfffb',.5,-44);
      wash(acc,cy,500,.50);wash('#d0faff',cy,372,.66);
      dots('#fffadd',.15);
      g.save();g.translate(24,panel*.51);g.transform(1,0,-.125,1,0,0);
      g.font='400 '+Math.round(panel*.55)+'px Vn, sans-serif';g.textBaseline='middle';
      fill('#fff',.20);g.fillText(String(no),0,0,W*.46);
      g.lineJoin='round';g.globalAlpha=.36;g.lineWidth=2;g.strokeStyle='#fff';
      g.strokeText(String(no),0,0,W*.46);g.restore();
      // Arc of a ball crossing the ribbon, with a broken rim.
      g.save();g.translate(W*.95,panel*.56);g.rotate(-.25);
      const r=panel*.26;
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);stroke('#fff',5,.3);g.clip();
      for(let k=0;k<3;k++){
        for(let j=0;j<3;j++){
          g.beginPath();const d=j*r*.25;g.moveTo(d,-r);
          g.quadraticCurveTo(r*.34+d,-r*.56,d*.82,d*.38);stroke('#fff',5,.3);
        }
        g.rotate(Math.PI*2/3);
      }
      g.restore();
    } else {
      // Frosted blue cyclorama for judging skin colour and hair edges.
      const grad=g.createLinearGradient(0,0,0,panel);grad.addColorStop(0,'#7299bc');
      grad.addColorStop(.26,'#c7e5eb');grad.addColorStop(.83,'#e9f3ef');grad.addColorStop(1,'#bbdfec');
      fill(grad);g.fillRect(0,0,W,panel*1.25);
      sweep(panel*.46,24,'#fbffff',.53,38);sweep(panel*.50,6,'#f6ffff',.85,38);
      sweep(panel*.91,98,'#6cbfd4',.27,-18);sweep(panel*.93,7,'#fff',.68,-16);
      wash('#fff9e4',panel*.54,panel*.56,.9);dots('#fff',.47);
      g.beginPath();g.arc(cx,panel*.63,W*.42,0,2*Math.PI);stroke('#fff',3,.68);
      g.beginPath();g.arc(cx,panel*.63,W*.44,Math.PI*1.2,Math.PI*2.12);stroke('#fff',9,.56);
    }
    this.texture.needsUpdate=true;
    return this.texture;
  }
}
