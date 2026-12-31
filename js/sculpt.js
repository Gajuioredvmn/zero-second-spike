// Per-athlete, relative to her own design. An empty change set follows
// future art updates. Keep the identity, stats, uniforms and save independent.
export const GROUPS = [
  ['face','臉型',[
    ['w','臉寬',.077,-.106,.104],
    ['cheek','臉頰',.0065,-.005,.009],
    ['jaw','下顎寬度',.122,-.133,.155],
    ['chin','下巴長度',.010,-.012,.014]
  ]],
  ['eyes','眼睛',[
    ['eye','眼睛寬度',.2,-.16,.275],
    ['eyeH','眼睛高度',.238,-.23,.34],
    ['gap','眼距',.006,-.006,.006],
    ['tilt','眼尾角度',.19,-.21,.22],
    ['iris','虹膜大小',.154,.874,1.19],
    ['eyeY','眼睛位置',.0046,-.005,.005]
  ]],
  ['brows','眉毛',[
    ['brow','眉毛高低',.006,-.0045,.008],
    ['arch','眉弓弧度',.006,-.006,.006],
    ['tail','眉尾角度',.008,-.009,.009],
    ['stroke','眉毛粗細',.204,-.068,.29]
  ]],
  ['mouth','鼻嘴',[
    ['nose','鼻尖高度',.0055,-.004,.0065],
    ['mw','嘴巴寬度',.246,-.24,.295],
    ['my','嘴巴位置',.005,-.0048,.0048],
    ['lip','嘴角弧度',.0045,-.004,.005]
  ]],
  ['colour','配色',[
    ['hairTone','髮色'],['eyeTone','眼睛'],['skinTone','膚色']
  ]],
  ['kit','胸型',[
    ['size','大小'],['level','高低'],['space','間距'],['tension','球衣支撐'],['softness','柔軟度']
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
const fields=GROUPS.flatMap(g=>g[2]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function cleanEdit(input){
  const edit={};
  for(const [id] of fields){
    const n=input?.[id];
    if(!Number.isFinite(n))continue;
    const value=PALETTE[id] ? clamp(Math.round(n),0,PALETTE[id].length) : clamp(Math.round(n),-100,100);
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

export function sculpt(base,input){
  const edit=cleanEdit(input);
  if(!Object.keys(edit).length)return base;
  const shape={...base.shape}, look={...base,shape};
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
  if(edit.size)look.size=edit.size/100;
  if(edit.space)look.spacing=edit.space*.000098;
  if(edit.level)look.level=edit.level*.000125;
  if(edit.tension)look.tension=edit.tension/100;
  if(edit.softness)look.softness=edit.softness/100;
  return look;
}
