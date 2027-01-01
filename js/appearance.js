// Appearance-only recipes. Numeric inputs are deterministic starting points;
// the reversible code records every later change without a name or RPG data.
import { SKINS, HAIRS, EYES, BANDS, STYLES, FACES } from './career.js';
import { cleanEdit, GROUPS, PALETTE } from './sculpt.js';

export const PARTS=[
  ['face','輪廓',['w','cheek','jaw','chin','tipW','tipZ','cheekZ','ear']],
  ['eyes','眼睛',['eye','eyeH','gap','tilt','iris','eyeY','arc','lid','lashes']],
  ['brows','眉毛',['brow','arch','tail','stroke','peak','browGap','browLength']],
  ['nose','鼻子',['nose','bridge','noseY','noseW']],
  ['mouth','嘴唇',['mw','my','lip','crook','lipZ']],
  ['detail','細節',['blush','freckles','dotSize','dotX','dotY','lipShade']],
  ['colour','配色',['skinTone','eyeTone','skinWarm','skinLight','eyeHue','eyeLight']],
  ['hair','髮型',['hairTone','hairHue','hairLight']]
];
export const LABEL=new Map(GROUPS.flatMap(o=>o[2]).map(([k,n])=>[k,n]));
export const BASE={face:FACES.length,skin:SKINS.length,eye:EYES.length,style:STYLES.length,hair:HAIRS.length,band:BANDS.length};
// Append fields to preserve V1 codes. Never put a gameplay trait in this list.
const fields=PARTS.flatMap(([, ,a])=>a);
const features=['eyes','brows','nose','mouth'];
const prefix='VC1-';
const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
const keys=Object.keys(BASE);
const pack=(b)=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
function check(b){
  let a=29,c=61;
  for(const n of b){a=(a+n)%251;c=(c+a)%251;}
  return [a,c]; // catches typos or accidental truncation on paste
}
export function cleanParts(raw){
  const parts={};
  for(const k of features){
    const q=raw?.[k];
    if(Array.isArray(q)&&index(q[0],FACES.length)&&index(q[1],101)&&q[1])parts[k]=[q[0],q[1]];
  }
  return parts;
}
export function appearance(me){
  const a={parts:cleanParts(me.parts),sculpt:{}};
  for(const k of keys)a[k]=index(me[k],BASE[k])?me[k]:0;
  const edit=cleanEdit(me.sculpt);
  for(const k of fields)if(edit[k])a.sculpt[k]=edit[k];
  return a;
}
export function applyLook(me,a){
  const source=appearance(a),kit={};
  const edit=cleanEdit(me.sculpt);
  for(const [k] of GROUPS.at(-1)[2])if(edit[k])kit[k]=edit[k];
  return {...me,...source,sculpt:{...source.sculpt,...kit}};
}
export function lookCode(me){
  const a=appearance(me),bytes=keys.map(k=>a[k]);
  let mask=0;
  for(const [i,k] of features.entries())if(a.parts[k])mask|=1<<i;
  bytes.push(mask);
  for(const k of features)if(a.parts[k])bytes.push(...a.parts[k]);
  const values=fields.map(k=>a.sculpt[k]||0);
  const used=values.reduce((n,v)=>n+(v!==0),0);
  // Pick dense or sparse encoding so a basic look fits on a single line.
  if(used*2>values.length){
    bytes.push(255,...values.map(v=>v+100));
  }else{
    bytes.push(used);
    values.forEach((v,i)=>{if(v)bytes.push(i,v+100);});
  }
  return prefix+pack([...bytes,...check(bytes)]);
}
export function parseLookCode(text){
  if(typeof text!=='string'||text.length>240)return null;
  const s=text.replace(/\s/g,'');
  if(!s.startsWith(prefix)||!/^[A-Za-z0-9_-]{13,100}$/.test(s.slice(prefix.length)))return null;
  let bytes;
  try{bytes=Array.from(atob(s.slice(prefix.length).replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));}
  catch{return null;}
  const [x,y]=bytes.splice(-2),[u,v]=check(bytes);
  if(x!==u||y!==v)return null;
  const a={parts:{},sculpt:{}};
  for(const k of keys){
    a[k]=bytes.shift();if(!index(a[k],BASE[k]))return null;
  }
  const m=bytes.shift();if(!index(m,16))return null;
  for(const [i,k] of features.entries())if(m&(1<<i))a.parts[k]=bytes.splice(0,2);
  const n=bytes.shift();
  if(n===255){
    if(bytes.length!==fields.length)return null;
    fields.forEach((k,j)=>a.sculpt[k]=bytes[j]-100);
  }else{
    if(n>fields.length||n*2!==bytes.length)return null;
    for(let i=0;i<n;i++){
      const j=bytes.shift();if(!index(j,fields.length))return null;
      a.sculpt[fields[j]]=bytes.shift()-100;
    }
  }
  return lookCode(a)===s?appearance(a):null;
}

// Frozen order and ranges, independent of the match generator and roster order.
export function fromSeed(seed){
  if(!/^\d{1,9}$/.test(String(seed)))return null;
  let x=Number(seed)>>>0;
  const next=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(n*x/4294967296);};
  const a={parts:{},sculpt:{}},b=a.sculpt;
  for(const k of keys)a[k]=next(BASE[k]);
  for(const k of features)a.parts[k]=[next(BASE.face),35+next(66)];
  for(const k of ['w','jaw','chin','eye','eyeH','tilt','brow','lip','nose','mw','arc','iris','hairLight','skinWarm','eyeLight'])b[k]=next(35)-next(35);
  if(next(7)===0)b.freckles=45+next(56);
  if(next(8)===0){b.dotX=(next(2)?-1:1)*(43+next(42));b.dotY=next(70)-35;}
  return appearance(a);
}
export const readLook=text=>typeof text==='string'?(parseLookCode(text)||fromSeed(text.trim())):null;

// A frozen feature must retain its source even when its default face changes.
// For a partial blend this also means retaining the base, so roll the editable
// outline relative to that base while varying all other unlocked features.
export function rollLook(me,seed,locked={}){
  const a=fromSeed(seed);
  if(!a)return null;
  const older=appearance(me);
  const keepBase=features.some(k=>locked[k]&&older.parts[k]?.[1]<100);
  for(const [name,,list] of PARTS){
    if(!locked[name])continue;
    if(name==='face')a.face=older.face;
    if(name==='hair')for(const k of ['style','hair','band'])a[k]=older[k];
    if(name==='colour')for(const k of ['skin','eye'])a[k]=older[k];
    if(features.includes(name))a.parts[name]=older.parts[name]||[older.face,100];
    for(const k of list){
      if(older.sculpt[k])a.sculpt[k]=older.sculpt[k];else delete a.sculpt[k];
    }
  }
  if(keepBase)a.face=older.face;
  return applyLook(me,a);
}
export function labelOf(a){
  return FACES[a.face][1]+' · '+STYLES[a.style][1];
}
export function editGroup(me,id,source,mix=100){
  const a=appearance(me);
  if(!index(source,BASE.face)||!index(mix,101))return me;
  if(id==='face')a.face=source;
  else if(features.includes(id)){
    if(mix===0)delete a.parts[id];else a.parts[id]=[source,mix];
  }else return me;
  return applyLook(me,a);
}
export function paletteOf(me,k) {
  const n=me.sculpt?.[k+'Tone'];
  return n?PALETTE[k+'Tone'][n-1].at(k==='skin'?1:2)
    :k==='skin'?SKINS[me.skin]:k==='hair'?HAIRS[me.hair][1]:EYES[me.eye][1];
}

