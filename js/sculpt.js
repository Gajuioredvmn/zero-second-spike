// Per-athlete, relative to her own design. An empty change set follows
// future art updates. Keep the identity, stats, uniforms and save independent.
export const GROUPS = [
  ['face','臉型',[
    ['w','臉寬',.077,-.106,.104],
    ['cheek','臉頰',.0065,-.005,.009],
    ['jaw','下顎寬度',.122,-.133,.155],
    ['chin','下巴長度',.010,-.012,.014],
    ['tipW','下巴寬度',.137,-.137,.137],
    ['tipZ','下巴前後',.0068,-.0068,.0068],
    ['cheekZ','顴骨高低',.0045,-.0045,.0045],
    ['ear','耳朵大小',.175,-.175,.175]
  ]],
  ['eyes','眼睛',[
    ['eye','眼睛寬度',.2,-.16,.275],
    ['eyeH','眼睛高度',.238,-.23,.34],
    ['gap','眼距',.006,-.006,.006],
    ['tilt','眼尾角度',.19,-.21,.22],
    ['iris','虹膜大小',.154,.874,1.19],
    ['eyeY','眼睛位置',.0046,-.005,.005],
    ['arc','上眼弧度',.00335,-.0044,.0044],
    ['lid','下眼弧度',.0033,-.0046,.0046],
    ['lashes','睫毛濃淡']
  ]],
  ['brows','眉毛',[
    ['brow','眉毛高低',.006,-.0045,.008],
    ['arch','眉弓弧度',.006,-.006,.006],
    ['tail','眉尾角度',.008,-.009,.009],
    ['stroke','眉毛粗細',.204,-.068,.29],
    ['peak','眉峰位置',.24,-.29,.29],
    ['browGap','眉間距離',.007,-.007,.007],
    ['browLength','眉毛長度',.142,-.16,.16]
  ]],
  ['mouth','鼻嘴',[
    ['nose','鼻尖高度',.0055,-.004,.0065],
    ['bridge','鼻樑高度',.004,-.0037,.004],
    ['noseY','鼻子位置',.0041,-.0041,.0041],
    ['noseW','鼻翼寬度',.21,-.21,.21],
    ['mw','嘴巴寬度',.246,-.24,.295],
    ['my','嘴巴位置',.005,-.0048,.0048],
    ['lip','嘴角弧度',.0045,-.004,.005],
    ['crook','左右嘴角',.0036,-.004,.004],
    ['lipZ','嘴唇前後',.0045,-.0045,.0045]
  ]],
  ['detail','細節',[
    ['blush','臉頰紅暈'],['freckles','雀斑濃淡'],['dotSize','痣的大小'],
    ['dotX','痣的左右'],['dotY','痣的高低'],['lipShade','唇色濃淡']
  ]],
  ['colour','配色',[
    ['hairTone','髮色'],['hairHue','髮色色相'],['hairLight','髮色明暗'],
    ['eyeTone','眼睛'],['eyeHue','瞳色色相'],['eyeLight','瞳色明暗'],
    ['skinTone','膚色'],['skinWarm','膚色冷暖'],['skinLight','膚色明暗']
  ]],
  ['kit','身形',[
    ['contour','胸型'],['size','大小'],['level','高低'],['space','間距'],['tension','內衣支撐'],['softness','柔軟度'],
    ['waist','腰圍'],['hips','胯寬'],['projection','臀部大小'],['thigh','大腿圍'],['rebound','臀部回彈']
  ]]
];

// Swatches include shadow, local colour and highlight so the drawing
// keeps its ink hierarchy when the player changes palette.
export const PALETTE = {
  hairTone:[
    ['墨黑','#1b1930','#30283d','#705f79'],['栗棕','#4c2521','#723d30','#c77a52'],
    ['焦糖','#85502c','#b97740','#f1b970'],['蜂蜜金','#b77a3d','#e1a964','#ffe5a8'],
    ['莓紅','#631d31','#913245','#ed6c74'],['薰衣草','#543862','#7e5996','#ce94ca'],
    ['夜藍','#162745','#284675','#668cb5'],['青灰','#385458','#517d80','#a7c7bd'],
    ['銀白','#8a859c','#bfc0d5','#edeffa']
  ],
  eyeTone:[
    ['黑曜','#1c1428','#45374c','#ad8790'],['紅茶','#301516','#8b4320','#ef8d4d'],
    ['琥珀','#3e2114','#c07b1b','#ffda68'],['苔綠','#16291f','#517436','#ccde73'],
    ['湖綠','#122836','#1c878b','#61eee0'],['海藍','#161e44','#335fa4','#86d1ff'],
    ['紫晶','#221b49','#7352ab','#db9aff'],['石榴','#461021','#ba3851','#ff9182'],
    ['煙灰','#202536','#607088','#bcdeec']
  ],
  skinTone:[
    ['瓷白','#ffe2d3'],['蜜桃','#ffdac3'],['杏仁','#f8cfb3'],
    ['裸杏','#efb995'],['小麥','#df9c74'],['暖棕','#c9825a'],
    ['琥珀棕','#ad6748'],['深棕','#905239'],['可可','#764031']
  ]
};
// Pattern coefficients are independent of the size and support dials.
// Name, projection, width, lower span, drop (m), upper and lower fullness.
export const CONTOURS=[
  ['原始',1,1,1,0,0,0],
  ['圓盤',.72,1.13,1.10,-.008,.68,.72],
  ['圓錐',1.01,.968,1.045,-.012,-.12,.18],
  ['水滴',.98,1.025,.97,.023,-.51,.61],
  ['紡錘',.93,.95,1.15,.002,-.35,-.48],
  ['半球',1,1.055,1.075,-.010,.96,.98]
];
// One accessible selector shared by both editors. Keep the same button
// nodes when changing profile so focus and scroll position are stable.
export function contourButtons(current,select){
  const row=document.createElement('div');
  row.className='contours';row.setAttribute('role','group');row.setAttribute('aria-label','胸型');
  for(const [i,[name]] of CONTOURS.entries()){
    const b=document.createElement('button');
    b.type='button';b.dataset.contour=i;b.textContent=name;
    b.setAttribute('aria-pressed',(current||0)===i);
    b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      select(i);
      for(const item of row.children)item.setAttribute('aria-pressed',item===b);
    };
    row.append(b);
  }
  return row;
}
const fields=GROUPS.flatMap(g=>g[2]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// Dial units remain absolute. A saved +100 retains its original measurements.
export function dialLimits(id){
  if(id==='contour')return [0,CONTOURS.length-1];
  if(id==='size')return [-100,200];
  if(id==='level'||id==='space')return [-200,200];
  return [id==='freckles'?0:-100,100];
}
export const SUPPORT_NOTE='同一回合 4 秒內再次起跳，支撐 +100 時這一跳省 8% 體力。身形不影響能力值。';
export function cleanEdit(input){
  const edit={};
  for(const [id] of fields){
    const n=input?.[id];
    if(!Number.isFinite(n))continue;
    const value=PALETTE[id] ? clamp(Math.round(n),0,PALETTE[id].length) : clamp(Math.round(n),...dialLimits(id));
    if(value)edit[id]=value;
  }
  return edit;
}

const prefix='zerospike.appearance.v1.';
const cache=new Map();
const validPortrait=photo=>typeof photo==='string' && photo.length<64000 &&
  /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(photo);
function read(key){
  if(!cache.has(key)){
    let data;
    try{ data=JSON.parse(globalThis.localStorage?.getItem(prefix+key)||'null'); }catch{}
    const edit=Object.freeze(cleanEdit(data?.edit));
    cache.set(key,{edit,photo:Object.keys(edit).length && validPortrait(data?.photo)?data.photo:null});
  }
  return cache.get(key);
}
if(typeof window!=='undefined')window.addEventListener?.('storage',e=>{
  if(!e.key)cache.clear();
  else if(e.key.startsWith(prefix))cache.delete(e.key.slice(prefix.length));
});
export const savedEdit=key=>read(key).edit;
export const headshot=key=>read(key).photo;
export const edited=key=>Object.keys(savedEdit(key)).length>0;
// Write one athlete atomically. Portraits are optional, so quota pressure
// need not lose an edit. Only publish to the game after a successful write.
export function saveEdit(key,input,photo){
  const edit=Object.freeze(cleanEdit(input)), id=prefix+key;
  const data={edit,photo:null};
  const storage=globalThis.localStorage;
  if(!Object.keys(edit).length)storage.removeItem(id);
  else{
    if(validPortrait(photo))data.photo=photo;
    try{storage.setItem(id,JSON.stringify(data));}
    catch(e){
      if(!data.photo)throw e;
      data.photo=null;
      storage.setItem(id,JSON.stringify(data));
    }
  }
  cache.set(key,data);
  return edit;
}

// Shift the whole ramp together. Dark roots and the highlight retain their
// respective luminance. A uniform white blend would wash out the line art.
function tint(hex,hue=0,light=0,warm=0){
  if(!hue&&!light&&!warm)return hex;
  let [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  if(hue){
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b),c=hi-lo;
    if(c>1e-5){
      const a=((hi===r?(g-b)/c:hi===g?2+(b-r)/c:4+(r-g)/c)+12+hue*.03)%6;
      const x=c*(1-Math.abs(a%2-1));
      [r,g,b]=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(a)].map(q=>lo+q);
    }
  }
  return '#'+[r+warm*.00052,g-warm*.00014,b-warm*.00071].map(t=>{
    const v=light>0?t+(1-t)*light*.0037:t*(1+light*.0048);
    return Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0');
  }).join('');
}

export function sculpt(base,input){
  const edit=cleanEdit(input);
  if(!Object.keys(edit).length)return base.sculpt?{...base,sculpt:edit}:base;
  const shape={...base.shape}, look={...base,shape};
  // The preview can override an existing saved look (including reset).
  // Preserve the actual edit on the temporary rig too.
  if(edit.waist||edit.hips||edit.thigh||edit.projection||edit.rebound||base.sculpt)look.sculpt=edit;
  // The bind map stores eye height relative to width. The editor exposes
  // independent horizontal and vertical controls in the viewer's frame.
  const vertical=shape.eye+shape.eyeH;
  for(const [id,,span,min,max] of fields){
    if(!span || !edit[id])continue;
    const before=id==='eyeH'?vertical:shape[id]||0;
    shape[id]=clamp(before+span*edit[id]/100,min,max);
  }
  if(edit.eyeH || edit.eye)shape.eyeH=(edit.eyeH?shape.eyeH:vertical)-shape.eye;
  look.browW=shape.stroke;
  look.iris=shape.iris;
  if(edit.eyeTone)look.eye=PALETTE.eyeTone[edit.eyeTone-1].slice(1);
  if(edit.skinTone)look.skin=PALETTE.skinTone[edit.skinTone-1][1];
  if(edit.hairTone){
    const h=PALETTE.hairTone[edit.hairTone-1].slice(1);
    look.hair=[...h,base.hair[3],h[1]];
    look.browc=h[0];
  }
  if(edit.eyeHue||edit.eyeLight)
    look.eye=look.eye.map((c,i)=>tint(c,edit.eyeHue,(edit.eyeLight||0)*(i===0?.31:1)));
  if(edit.hairHue||edit.hairLight){
    look.hair=look.hair.map((c,i)=>i===3||!c?c:tint(c,edit.hairHue,(edit.hairLight||0)*(i===0?.58:1)));
    look.browc=look.hair[0];
  }
  if(edit.skinWarm||edit.skinLight)look.skin=tint(look.skin,0,(edit.skinLight||0)*.58,edit.skinWarm);
  if(edit.lashes)look.lashW=(base.lashW||0)+edit.lashes*.00125;
  if(edit.dotX||edit.dotY||edit.dotSize||edit.freckles){
    const [x=0,y=1.575,dot=0,freckles=0]=shape.mark||[];
    const strength=edit.dotSize===-100?0:edit.dotSize||edit.dotX||edit.dotY?1+(edit.dotSize||0)*.009:dot;
    const side=edit.dotX?edit.dotX*.000752:(x||-.047);
    shape.mark=[side,(dot?y:1.535)+(edit.dotY||0)*.00026,strength,
      edit.freckles?Math.max(0,edit.freckles*.01):freckles];
  }
  if(edit.lipShade)shape.lipShade=edit.lipShade*.01;
  if(edit.blush)shape.blush=edit.blush*.01;
  if(edit.contour)look.contour=edit.contour;
  if(edit.size)look.size=edit.size/100;
  if(edit.space)look.spacing=edit.space*.000098;
  if(edit.level)look.level=edit.level*.000125;
  if(edit.tension)look.tension=edit.tension/100;
  if(edit.softness)look.softness=edit.softness/100;
  return look;
}
