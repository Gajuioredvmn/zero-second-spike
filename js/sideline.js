// Portable bleachers, courtside scorer and club tents. The town and the
// actual street match both use this same plan, in local court coordinates.
import * as THREE from './vendor/three.module.min.js';
import { clearScene } from './props.js';
import { shared } from './figure.js';
import { FanRows } from './supporter.js';
import { crowdNow, Supporters } from './stands.js';
import { GROUND_COLORS, pennant, emblem, indexOfCourt } from './courtpaint.js';
import { STOPS } from './pro.js';

const H=Math.PI/2, white='#fffcf4', post='#354d6a', metal='#839dab',both=[-1,1];
const deck={
  // bank, number of rows, first row centreline, distance along the net to each section
  plaza:[1,2,7.20,4.50],park:[-1,2,7.80,4.35],hill:[-1,1,7.21,4.15],
  river:[1,2,7.79,4.65],beach:[1,1,7.70,4.06],roof:[1,2,8.15,4.36]
};

function grandstand(t,b,S,k,c){
  const [side,rows,line,d]=deck[k],q=STOPS[k],hot=GROUND_COLORS[k][3],i=indexOfCourt(k);
  const wood=k==='park'||k==='beach';
  const pad=wood?'#c58d57':post, seats=[],chairs=8,w=chairs*.62;
  for(const bank of both){
    const z=bank*d,yaw=-side*H;
    b.at(line*side,z,yaw);
    for(let r=0;r<rows;r++){
      const a=-r*.86,y=.15+r*.48;
      b.as(wood?'wood':'metal');
      b.box(0,y-.075,a,w,.15,.89,pad);
      b.box(0,y-.061,a+.46,w,.073,.04,hot);
      if(r>0)b.box(0,y-.34,a,w,.48,.85,q.ink);
      for(let j=0;j<chairs;j++){
        const x=(j-(chairs-1)/2)*.62,chair=j%4===1?hot:(r+bank>0?q.c:white);
        b.box(x,y+.205,a,.083,.41,.22,metal);
        b.box(x,y+.418,a,.52,.066,.43,chair);
        b.box(x,y+.646,a-.217,.51,.41,.057,chair);
        seats.push([side*(line-a),y,z+x*side,yaw,r,z+x*side]);
      }
    }
    // Leave the front open. Enough headroom to stand and celebrate.
    const rear=.43+(rows-1)*.86,top=2.62+(rows-1)*.50,shade=k!=='hill'&&k!=='river';
    for(const j of both){
      const x=j*(w*.5-.06);
      b.rod([x,.02,-rear],[x,shade?top:1.32+(rows-1)*.48,-rear],.057,pad,6);
      if(shade)b.rod([x,top-.83,-rear],[x,top-.05,.1],.034,pad,5);
      for(let n=0;n<2;n++)b.rod([x,.24+n*.26,.42],[x,.55+n*.26+(rows-1)*.48,-rear],.022,metal,5);
      b.cyl(x,.30,.42,.031,.59,pad,.031,6);
    }
    b.box(0,1.02+(rows-1)*.48,-rear-.04,w,.65,.06,q.ink);
    S.put(b.M,0,1.02+(rows-1)*.48,-rear-.08,2.27,.64,pennant(k,i),{px:74,ry:Math.PI});
    if(shade){
      const D=rear+.68;
      for(let j=0;j<8;j++){
        const x=(j-3.5)*(w+.33)/8;
        b.box(x,top,.34-rear*.5,(w+.33)/8+.002,.081,D+.19,j%2&&k!=='roof'?white:q.c);
      }
      b.box(0,top-.12,.75,w+.38,.232,.068,q.ink);
      b.box(0,top-.225,.788,w+.39,.039,.013,hot);
      S.board(b.M,0,top-.107,.798,1.69,.178,q.tag+'排球俱樂部',{bg:q.ink,c:white,k:.8,px:136});
    }
    b.end();
    t.wall(c.x+side*(line-.56),c.z+z-w*.5-.07,c.x+side*(line+rear+.12),c.z+z+w*.5+.07);
  }
  // One sign at the circuit meeting point, with the same number as the city map.
  // Keep the meeting point free. It may also be a return spawn after a PK.
  const ax=q.at[0],az=q.at[1]+(q.at[1]>c.z?-1.05:1.05);
  b.at(ax-c.x,az-c.z,Math.atan2(c.x-ax,c.z-az));b.as('metal');
  b.cyl(0,.06,0,.33,.12,post,.28,8);b.cyl(0,1.04,0,.056,2.07,metal,.056,7);
  b.box(0,1.46,0,.77,1.78,.108,q.ink);b.box(0,.48,0,.14,.66,.15,hot);
  for(const s of both)S.put(b.M,0,1.46,.059*s,.76,1.77,pennant(k,i,true),{px:112,ry:s<0?Math.PI:0});
  b.end();t.post(ax,az,.365);
  // A pair of local club banners. Both ends stay well outside the approach.
  for(const s of both){
    const x=side*(line+.31),z=s*9.47;
    b.at(x,z,-side*H);b.cyl(0,1.67,0,.031,3.35,post,.031,6);
    b.cyl(0,.08,0,.17,.16,metal,.14,8);b.box(0,3.34,0,.83,.044,.041,post);
    b.box(0,2.39,0,.78,1.78,.079,q.ink);
    for(const j of both)S.put(b.M,0,2.39,.043*j,.76,1.75,pennant(k,i,true),{px:70,ry:j<0?Math.PI:0});
    b.end();t.post(c.x+x,c.z+z,.18);
  }
  b.as('flat');
  return seats;
}

function panel(b,S,k){
  const [s,,line]=deck[k],q=STOPS[k],hot=GROUND_COLORS[k][3];
  b.at(s*line,0,-s*H);
  for(const d of both){
    b.box(d*.85,.58,0,.11,1.16,.12,post);
    b.box(d*.85,.083,0,.28,.16,.79,metal);
  }
  b.box(0,.55,0,2.28,.36,.13,q.ink);
  S.board(b.M,0,.55,.075,2.22,.3,'港灣市街頭賽',{bg:q.ink,c:white,k:.77,px:103});
  b.box(0,1.47,0,2.43,1.30,.17,post);b.box(0,1.47,.09,2.34,1.23,.025,white);
  b.box(0,2.12,0,2.53,.08,.32,hot);
  S.put(b.M,0,1.47,.108,2.28,1.166,(g,w,h)=>{
    g.fillStyle=q.ink;g.fillRect(0,0,w,h);
    emblem(g,k,w*.23,h*.5,.38*h,white,hot);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=white;g.font='bold '+(h*.342)+'px sans-serif';g.fillText('3 × 3',w*.666,h*.39);
    g.fillStyle=hot;g.font='bold '+(h*.158)+'px sans-serif';g.fillText(q.n,w*.666,h*.74);
  },{px:95});
  b.end();
}

function cart(b,s,z,k){
  const q=STOPS[k],hot=GROUND_COLORS[k][3];
  b.at(s,z);
  for(const i of both)for(const j of both){
    const x=.42*i,w=.274*j;
    b.rod([x,.10,w],[x,.91,w],.021,post,5);
    b.rod([x,.10,w],[-x,.79,w],.017,metal,5);
    b.cyl(x,.063,w,.066,.047,post,.066,9,new THREE.Euler(0,0,H));
  }
  b.box(0,.618,0,.89,.483,.59,q.c);
  b.box(0,.89,0,.944,.075,.652,q.ink);
  for(const j of both)for(let i=0;i<3;i++){
    b.ball((i-1)*.238,.906,j*.127,.113,white,1,1,1,null,10);
    for(const n of both)b.rod([(i-1)*.238,.906,j*.127-.035*n],[(i-1)*.238,.906,j*.127-.081*n],.109,n<0?hot:'#3463bd',9,.081);
  }
  b.end();
}

export class Courtside {
  constructor(t,S,courts){
    this.seats={};this.districts=courts;
    for(const [k,c] of Object.entries(courts))t.part(b=>{
      b.at(c.x,c.z);
      this.seats[k]=grandstand(t,b,S,k,c);
      panel(b,S,k);
      const [s,,line]=deck[k],x=s*line;
      t.wall(c.x+x-.45,c.z-1.235,c.x+x+.45,c.z+1.235);
      if(k!=='hill'&&k!=='beach'){
        cart(b,x,1.54,k);
        t.wall(c.x+x-.51,c.z+1.24,c.x+x+.51,c.z+1.85);
      }
      b.end();
    });
  }
  // A few regulars waiting for a match, using absolute town coordinates.
  local(t,home,away){
    const a=[],dirs=[],traits=[];
    let seed=929;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    for(const [k,c] of Object.entries(this.districts)){
      const center=new THREE.Vector3(c.x,1.7,c.z);
      for(const [x,y,z,rotation,r] of this.seats[k])if(rnd()<.39){
        a.push([x+c.x,y,z+c.z,rotation,r]);dirs.push(center);
        traits.push(rnd(),rnd()<.28?0:2,Math.floor(rnd()*16),rnd());
      }
    }
    const g=this.locals=new THREE.Group();t.g.add(g);
    this.home=home;this.id=home.six.join();
    this.regulars=new FanRows(g,a,Float32Array.from(traits),uniforms(new Supporters(away.id)),home,away,crowdNow(),true);
    this.regulars.members.forEach((q,i)=>q.court=dirs[i]);
  }
  frame(t,cam,home,away,show){
    if(this.regulars&&(this.home!==home||this.id!==home.six.join())){
      this.locals.removeFromParent();clearScene(this.locals);
      this.locals=null;this.regulars=null;
    }
    if(!this.regulars&&show&&crowdNow())this.local(t,home,away);
    if(!this.regulars)return;
    this.locals.visible=show;
    if(show)this.regulars.frame(cam,true,36);
  }
}
function uniforms(s){
  return {...shared,
    uCheer:{value:new THREE.Vector2(.07,.05)},uSad:{value:new THREE.Vector2()},
    uWave:{value:new THREE.Vector2()},uTense:{value:0},uResponse:{value:s.response},
    uCall:{value:s.call},uBreak:{value:s.reaction},uOrigin:{value:0},
    uWatch:{value:s.watch},uBanks:{value:new THREE.Vector4()},uHush:{value:0}};
}

// Compact local crowds react to the live ball and point, with the exact
// same characters, attention, cheers and paired gestures as the indoor crowd.
export class StreetStands {
  constructor(parent,k,home,away,plan){
    this.home=home;this.away=away;this.k=k;
    this.support=new Supporters(away.id);this.ppl=new THREE.Group();
    parent.add(this.ppl);this.chant=[.18,.14];this.mood={cheer:this.chant,sad:[0,0],tense:0,wave:0,flash:0};
    this.rw=-1;this.run=0;
    const P=[],attr=[];let i=127*(indexOfCourt(k)+1);
    const rnd=()=>((i=i*16807%2147483647)/2147483647);
    for(const o of plan){
      if(rnd()<.14)continue;
      P.push(o);attr.push(rnd(),rnd()<.21?2:o[2]>0?0:1,Math.floor(rnd()*16),rnd());
    }
    this.u=uniforms(this.support);
    this.fans=new FanRows(this.ppl,P,Float32Array.from(attr),this.u,home,away,crowdNow(),true);
    const [s,,line]=deck[k],canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=260;this.ctx=canvas.getContext('2d');
    const sheet=this.sheet=new THREE.CanvasTexture(canvas);
    sheet.anisotropy=4;
    const geo=new THREE.PlaneGeometry(2.28,1.166);
    const panel=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:sheet}));
    panel.position.set(s*(line-.13),1.47,0);panel.rotation.y=-s*H;parent.add(panel);
    this.score([0,0],0);
  }
  score(pair,server){
    const g=this.ctx;
    g.fillStyle='#182747';g.fillRect(0,0,512,260);
    g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<2;i++){
      const t=i?this.away:this.home,x=128+i*256;
      g.fillStyle=i?STOPS[this.k].c:'#d95338';g.fillRect(x-120,8,240,63);
      g.fillStyle=white;g.font='900 44px sans-serif';g.fillText(t.short,x,40,215);
      g.fillStyle=i===server?'#ffcf50':white;g.font='900 154px Vn,sans-serif';g.fillText(pair[i],x,160,207);
      if(i===server){g.beginPath();g.arc(x-92,103,12,0,2*Math.PI);g.fill();}
    }
    this.sheet.needsUpdate=true;
  }
  react(e,m){
    this.support.event(e,m);
    if(e.type==='newRally'){this.mood.wave=0;this.score(m.score,m.serving);}
    if(e.type==='point'){
      const w=e.win;this.u.uOrigin.value=this.support.origin;
      this.chant[w]=1;this.chant[1-w]=.03;this.mood.wave=e.over||e.rally>5?3:0;
      this.rw=w;
    }else if((e.type==='recv'&&e.dive)||e.type==='block')this.chant[e.p.team]=.67;
  }
  update(dt){
    const a=1-Math.exp(-dt*7),u=this.u,c=u.uCheer.value,b=u.uBanks.value,call=this.support.call;
    c.x+=(this.chant[0]-c.x)*a;c.y+=(this.chant[1]-c.y)*a;
    this.mood.wave-=dt;u.uWave.value.x+=((this.mood.wave>0?1:0)-u.uWave.value.x)*a;u.uWave.value.y+=dt*2.3;
    const lead=2*call.x+((call.z<4?1:-1)*call.y>0?1:0);
    for(let i=0;i<4;i++)b.setComponent(i,b.getComponent(i)+((lead===i?call.w:0)-b.getComponent(i))*a);
    u.uHush.value+=(this.support.reaction.x-u.uHush.value)*a;
    for(let i=0;i<2;i++)this.chant[i]+=(.115-this.chant[i])*(1-Math.exp(-dt*.56));
  }
}

