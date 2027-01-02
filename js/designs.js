// IDs in these tables are saved in careers and VC1 looks. UI rows only
// refer to parts, never people. Do not reuse a row number for a new style.
import {features, FACES} from './career.js';

export const cuts=`
彎翹短髮 雙夾短髮 高馬尾 短馬尾 側高束 半丸子 雙丸子 雙馬尾
高長辮 立馬尾 微捲長髮 低側束 半扎長髮 弧形短束 羽剪短髮 垂單辮
齊瀏短髮 波浪高束 耳側雙辮 低雙尾 蓬鬆高束 層次直髮 雙夾鮑伯 髮帶高髻
斜瀏短髮 寬帶丸子 低盤髮 細雙辮 碎剪短髮 狼尾中長 切齊低束 飛翹短髮
細高束 長波浪 細帶長髮 尖翹短髮 彩夾短髮 斜分短髮 弧瀏高束 髮帶短束
側低辮 斜帶高束 圓瀏高束 高盤髮 彩夾鮑伯 小髻短束 直長辮 雙夾短束
微捲鮑伯 窄帶馬尾 齊肩直髮 後束長辮 外翹鮑伯 短束雙夾 細帶齊肩 蓬鬆馬尾
寬帶高束 交叉髮夾 小雙髻`.trim().split(/\s+/);

// The six distinct tip shapes of the original 59 entries, with four
// bridge, vertical placement and wing treatments. Family 0 is unchanged.
const tipNames=['高','淺','平','挺','翹','低'];
const noseFamilies=[['自然',0,0,0],['秀窄',60,36,-81],['柔圓',-44,-51,72],['直樑',93,-37,13]];
export const noses=noseFamilies.flatMap(([name,bridge,noseY,noseW])=>
  tipNames.map((tip,source)=>({source,title:name+tip,bridge,noseY,noseW})));
export const chinTips=[['尖窄',-90],['微收',-30],['柔圓',30],['寬圓',90]];

const shapes=FACES.map((_,face)=>features({face}));
const describe={
  face:q=>q.jaw>=.07?'方頷':q.jaw<=-.025?'尖頷':q.chin>=.004?'長形':q.chin<=-.003?'圓形':q.w>=.03?'寬頰':q.w<0?'窄面':'鵝蛋',
  eyes:q=>q.tilt>=.07?'上挑':q.tilt<=-.05?'下垂':q.eyeH<-.08?'細長':q.eyeH>.10?'圓眼':q.arc>.001?'弧眼':'杏眼',
  brows:q=>q.arch>=.002?'弧眉':q.tail>=.002?'揚眉':q.tail<=-.002?'垂眉':q.stroke>.10?'濃眉':'平眉',
  mouth:q=>q.lip>.001?'上揚':q.lip<0?'微抿':q.crook>.001?'右翹':q.crook<-.001?'左翹':q.mw>.05?'寬唇':q.mw<0?'小口':'平唇'
};
export const designs={hair:cuts.map((title,i)=>({i,title})),nose:noses.map(({title},i)=>({i,title}))};
for(const [id,name] of Object.entries(describe)){
  const seen={};
  designs[id]=shapes.flatMap((q,i)=>{
    if(id==='mouth'&&i===31)return []; // same four mouth parameters as 14
    const family=name(q);
    seen[family]=(seen[family]||0)+1;
    return [{i,title:family+' '+String(seen[family]).padStart(2,'0')}];
  });
}
export function selected(me,id){
  if(id==='hair')return me.style;
  if(id==='face')return me.face;
  const base=me.parts?.[id]?.[0]??me.face;
  if(id==='nose'){
    const q=me.sculpt||{};
    const i=noses.findIndex(n=>shapes[n.source].nose===shapes[base].nose&&
      n.bridge===(q.bridge||0)&&n.noseY===(q.noseY||0)&&n.noseW===(q.noseW||0));
    return i;
  }
  return id==='mouth'&&base===31?14:base;
}

// Mixed radix. Each preceding choice shifts the start of the next row
// without losing information. Adjacent codes vary several regions.
// No colours, hair, body, clothes or audio in the combination count.
const groups=['face','eyes','brows','mouth','nose'];
const counts=[59,59,59,58,24,4];
export const faceCount=counts.reduce((a,b)=>a*b,1);
export const numberCode=n=>'F'+String(n).padStart(10,'0');
export function numberedFace(code){
  if(!/^F[0-9]{10}$/i.test(code))return null;
  let n=Number(code.slice(1)),shift=17;
  if(n<1||n>faceCount)return null;
  n--;
  const [face,eye,brow,mouth,profile,tip]=counts.map((r,k)=>{
    const digit=n%r, choice=(digit+shift)%r;
    n=(n-digit)/r;shift+=choice*13+digit+7;
    return k===5?choice:designs[groups[k]][choice].i;
  });
  const {source,bridge,noseY,noseW}=noses[profile];
  return {face,parts:{eyes:[eye,100],brows:[brow,100],mouth:[mouth,100],nose:[source,100]},
    sculpt:{tipW:chinTips[tip][1],bridge,noseY,noseW}};
}
export function numberOf(me){
  const {sculpt:s={},parts={}}=me;
  for(const k of groups.slice(1))if(parts[k]&&parts[k][1]!==100)return null;
  const indices=groups.map(id=>designs[id].findIndex(x=>x.i===selected(me,id)));
  indices.push(chinTips.findIndex(([,w])=>w===s.tipW));
  if(indices.includes(-1))return null;
  let n=0,scale=1,shift=17;
  counts.forEach((r,k)=>{
    const digit=(indices[k]+r-shift%r)%r;
    n+=digit*scale;scale*=r;shift+=indices[k]*13+digit+7;
  });
  return numberCode(n+1);
}
