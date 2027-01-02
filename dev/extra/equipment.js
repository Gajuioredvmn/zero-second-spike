// HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/equipment.js 390 844
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const tap=s=>p.locator(s).first()[process.env.TOUCH==='1'?'tap':'click']({timeout:45000});
await p.evaluate(async()=>{
  const me={name:'林海音',no:6,h:176,skin:1,hair:2,eye:2,style:2,face:2,band:1,spot:'W',team:'iron',build:1,nature:2};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:1,st:1,met:1,op:1,tip:1};await dev.openTown();
  const t=dev.tale,W=dev.world;
  t.pro.d.games=2;t.pro.d.drills.block=1;
  t.io.growth.d.money=180;
  t.refresh();W.cut=true;W.frame(.025);t.menu();
});
const shotkit=async id=>{
  const r=await p.evaluate(()=>{
    const w=dev.world;w.cut=true;w.frame(.025);
    const frame=document.querySelector('.cpPage');
    return [w.kitFocus,frame.clientWidth,frame.scrollWidth,frame.clientHeight,frame.scrollHeight,document.querySelector('.cpDock').innerText];
  });
  console.log(id,r);
  if(r[2]>r[1]+1)throw Error('horizontal overflow');
  if(process.env.SHOTS)await shot('kit-'+id,92);
};
await tap('.cpEquipment');
await tap('[data-item=flight]');
if(await p.isEnabled('.cpEquip'))throw Error('locked');
await tap('[data-item=dash]');await shotkit('shoe');
await tap('.cpEquip');
await tap('[data-slot=knee]');await tap('[data-item=rescue]');await shotkit('knee');await tap('.cpEquip');
await tap('[data-slot=wrist]');await tap('[data-item=thunder]');await shotkit('wrist');await tap('.cpEquip');
const gear=await p.evaluate(()=>{
  const d=JSON.parse(localStorage.getItem('zerospike'));
  return [d.rpg.money,d.saga.pro.gear.have.join(),dev.world.hero.c.u.uSport.value.map(v=>v.w)];
});
if(gear.join('|')!=='30|dash,rescue,thunder|1,1,2')throw Error('bad gear '+gear);
await tap('.cpDock .cpWhite');await tap('.cpDetail');await shotkit('ability');
await tap('.cpDock .cpWhite');await tap('[data-slot=shoe]');await tap('[data-item=standard]');
await tap('.cpEquip');await tap('[data-item=dash]');await tap('.cpEquip');
if(await p.evaluate(()=>dev.tale.io.growth.d.money!==30))throw Error('paid twice');
await tap('.cpBack');
if(!await p.evaluate(()=>dev.world.mode==='walk'&&!dev.world.kitFocus&&dev.world.hero.c.apparel&&!dev.world.hero.c.u.uSport.value.some(v=>v.w)))throw Error('costume leaked');
if(errors.length)throw Error(errors.join());
console.log('pass');
