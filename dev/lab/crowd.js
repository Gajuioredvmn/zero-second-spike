// who sits in the stands: 16 people x 10 moments x 3 sides
await p.evaluate(async()=>{ window.LK=await import('/game/js/looks.js'); window.MM=await import('/game/js/mimic.js'); });
const M=LKS=>LKS, K='#ff00ff', G='#00ff00', DK='#3a3040';
const man={eye:-.17,eyeH:-.10,jaw:.085,w:.03,chin:.010,nose:.004,mw:.22,ear:.25}, lad={eye:-.08,eyeH:-.06,jaw:.05,w:.02,chin:.006,mw:.12}, kid={eye:.12,eyeH:.05,w:.03,jaw:-.03,chin:-.010};
const kit=(a,b,c,pants,pat,shoes=['#f2f2f2','#5a6478','#ffffff'])=>({k:[a,b,c,DK,pants,pants,DK,DK],s:shoes,pat});
// style, skin, hair, eyes, shape, clothes, wear, height, item, extras
const P=[
 ['tuck','#fbdcc8',['#5a3a2c','#6e4838','#a87c64','#ffffff'],['#3a2418','#8a5a34','#e8b880'],{eye:.03},kit(K,G,'#ffffff','#4a5a80',6),'body_polo',1.62,'towel'],
 ['ref','#edc4a2',['#2a262c','#3a363e','#6a6672','#3a3a44'],['#1c1814','#4a3a2c','#a88c6c'],man,kit(K,'#ffffff','#ffffff','#4c4a52',4),'body_track',1.74,'sticks',{brow:.28,line:-.12,lashA:0,build:.7}],
 ['setter','#fde3d3',['#2c2a3c','#3a3850','#6e6c92','#ffd84a'],['#1c2440','#4a5c9c','#a8c0f0'],{eye:.05},kit('#ffffff',K,K,'#6a5a78',6),'body_polo',1.60,'fan'],
 ['tower','#f4d0b2',['#4a3a30','#5e4a3c','#94785f','#fff'],['#2a1e16','#6a4e34','#c8a478'],lad,kit(K,'#ffffff',G,'#3c4454',7),'body_track',1.76,'flag',{brow:.2,line:-.08,lashA:.2,build:.6}],
 ['longwave','#fce0d0',['#8a5a3c','#a87450','#d8a880','#ffffff'],['#2c1c10','#7a5230','#e0b078'],{eyeH:-.04},kit('#f3e3cc','#c98a5a','#a8683e','#7a6a90',8),'body_polo',1.63,null],
 ['wall','#e6b48c',['#1f1c22','#2c2830','#5e5a6a','#fff'],['#1a1410','#54402c','#b89468'],lad,kit(K,'#ffffff','#ffffff','#2f3644',6),'body_polo',1.75,'towel',{brow:.24,line:-.06,lashA:.15,build:.8}],
 ['odango','#fde2d0',['#3c2a24','#523a30','#8a6656','#ff7a9a'],['#2c1a12','#7e4e2c','#e8b078'],kid,kit(K,'#ffffff',G,'#5a78b8',9),'body_polo',1.24,'fan'],
 ['crop','#f2caa6',['#2c2422','#40342e','#7a665a','#fff'],['#241a14','#5e4630','#c09a70'],kid,kit('#ffd45a','#ff7a4a','#ff7a4a','#4a5a78',6),'body_polo',1.28,'flag',{root:[2,3],lashA:.3}],
 ['ref','#e8bd9c',['#b9b6ba','#cfccd0','#f2f0f4','#6a6472'],['#1c1814','#4a3a2c','#a88c6c'],{...man,eyeH:-.18},kit('#b8c4d6','#8296b4','#5a6e90','#5c564e',8),'body_polo',1.68,null,{brow:.2,browc:'#a5a0a8',line:-.12,lashA:0,build:.5}],
 ['elegant','#fbdcca',['#6a666e','#8a868e','#c4c0c8','#c86a7a'],['#2a221c','#6a5644','#c4a888'],{eyeH:-.10,jaw:.02},kit('#e8c8d2','#c08a9c','#a86a80','#6a5a68',4),'body_track',1.56,'sticks',{lashA:.4}],
 ['shortpony','#f9d8be',['#2a262e','#38343e','#706c80','#ffffff'],['#1c2028','#4c5c74','#a8bcd4'],{eye:.04},kit(K,G,'#ffffff','#3c4a70',9),'body_polo',1.64,'sticks'],
 ['slick','#f0c8a4',['#5a4030','#74543e','#b08a68','#fff'],['#2a1e16','#6e5236','#c8a27a'],lad,kit('#5a86a8','#e8eef4','#e8eef4','#4a4640',7),'body_track',1.74,'phone',{brow:.2,line:-.08,lashA:.15,build:.5}],
 ['twin','#fde0d0',['#7a3c4c','#98505f','#d0899a','#ffe08a'],['#3a1826','#8e3c5a','#eca0bc'],{eye:.06},kit('#fff3d8',K,K,'#5a7aa8',6),'body_polo',1.58,'towel'],
 ['spark','#eec096',['#3a2a22','#6a4c38','#a88468','#fff'],['#241810','#6a4a2c','#c89c68'],lad,kit(K,'#ffffff','#ffffff','#3a3f4c',8),'body_polo',1.73,'flag',{root:[.1,.6],brow:.2,line:-.06,lashA:.15,build:.6}],
 ['neat','#fbe0d0',['#33282c','#46383c','#826e74','#c86a50'],['#241a18','#6a4c3c','#cca088'],{eyeH:-.05},kit('#8fc2ae','#e8f4ee','#5a9680','#5a5466',7),'body_track',1.62,'phone'],
 ['inkbob','#fce0d2',['#a86a3c','#c4854e','#ecb884','#fff'],['#3a2210','#94602c','#f0c080'],{eye:.05},kit(K,'#ffffff',G,'#55608a',8),'body_polo',1.61,'fan'],
];
const dn=[[.24,-.94,.24],[-.18,-.42,.89],[-.10,-.55,.83],0,.5];
const POSE={
 sitA:{arms:[dn],mood:['easy','calm','smile'],nod:.05}, sitB:{arms:[[[.10,-.66,.74],[-.52,.72,.45],[-.45,.86,.25],0,1.0]],lean:.42,mood:['focus','hurry','worry','oh']},
 clapA:{arms:[[[.36,-.76,.54],[-.02,.52,.85],[-.02,.75,.66],1.2,.1]],mood:['smile','warm','open'],nod:-.05}, clapB:{arms:[[[.26,-.80,.54],[-.44,.60,.66],[-.34,.80,.50],1.2,.1]],mood:['smile','open','laugh'],nod:-.02},
 upA:{stand:1,arms:[[[.42,.88,.12],[.10,.98,.10],[.10,.98,.10],0,1.3]],arch:.10,nod:-.14,mood:['cheer','star','laugh']}, upB:{stand:1,arms:[[[.52,.80,.20],[.02,.96,.22],[.02,.96,.22],0,1.3],[[.78,-.34,.50],[.10,.88,.46],[.05,.95,.3],0,1.4]],side:.08,tw:.18,nod:-.10,mood:['roar','cheer','haha']},
 wavA:{stand:1,item:0,arms:[[[.30,.92,.20],[-.10,.98,.14],[-.1,.98,.14],0,1.2],[[.62,.74,.22],[.34,.93,.10],[.3,.95,.1],0,1.2]],side:.07,nod:-.12,mood:['cheer','laugh','open']}, wavB:{stand:1,item:1,arms:[[[.62,.74,.22],[.34,.93,.10],[.3,.95,.1],0,1.2],[[.30,.92,.20],[-.10,.98,.14],[-.1,.98,.14],0,1.2]],side:-.07,nod:-.12,mood:['laugh','cheer','haha']},
 sad:{arms:[[[.72,.46,.50],[-.62,.74,-.12],[-.55,.55,-.45],0,.35]],lean:.16,nod:.12,mood:['shock','bitter','sad','worry']}, yell:{arms:[[[.34,-.60,.72],[-.42,.80,.42],[-.45,.86,.22],.5,.35],[[.40,-.80,.45],[-.10,-.10,.98],[-.1,0,1],0,1.4]],lean:.12,nod:-.08,mood:['roar','cheer','hurry']} };
const SIDE=[0,.62,1.25], out=[]; fs.mkdirSync('/tmp/crowd',{recursive:true}); const only=process.env.ONLY?process.env.ONLY.split(',').map(Number):null; let n=0;
for(const [i,q] of P.entries()){ if(only&&!only.includes(i)) continue; const [style,skin,hair,eye,shape,k,wear,h,item,ex]=q; await p.evaluate(()=>{ clear(); item(0,null); }); await p.evaluate(async a=>{ const [style,skin,hair,eye,shape,k,wear,h,ex]=a; await make(style,{skin,hair,eye,shape,...(ex||{}),browW:.10+(ex&&ex.brow||0),lineW:.14+(ex&&ex.line||0),lashW:.10,iris:1.14,shape:{...shape,eye:(shape.eye||0)+.12}},k,{wear,height:h}); C[0].shadow.visible=false; window.Mi=new MM.Mimic(C[0]); },[style,skin,hair,eye,shape,k,wear,h,ex]);
 let j=0; for(const [nm,o] of Object.entries(POSE)){ await p.evaluate(([o,m,it])=>{ fan(0,o); Mi.set(m,99,9); Mi.next=99; Mi.bl=-1; for(let i=0;i<40;i++){ Mi.jx=Mi.jy=0; Mi.jt=9; Mi.update(1/60); } item(0,o.item===undefined?null:it,o.item); },[o,o.mood[i%o.mood.length],item]); for(const [s,a] of SIDE.entries()){ const u=await p.evaluate(a=>tile(...a),[a,-.95,.95,-.02,2.42,+(process.env.PPM||360)]); fs.writeFileSync(`/tmp/crowd/${i}_${j}_${s}.png`,Buffer.from(u.split(',')[1],'base64')); n++; } j++; } }
console.log('tiles',n);
