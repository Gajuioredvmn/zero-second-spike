// node dev/play.mjs dev/extra/wardrobe.js 390 844
await p.evaluate(async()=>{
  const {printSheet}=await import('./js/textile.js');
  const {wardrobe}=await import('./js/wardrobe.js');
  const {fit,SETS}=await import('./js/fashion.js');
  const canvas=printSheet(96),ctx=canvas.getContext('2d');
  const patterns=new Set();
  for(let i=0;i<48;i++){
    const img=ctx.getImageData(i%8*96,(i/8|0)*96,96,96).data;
    let stamp=0;for(const channel of img)stamp=(stamp*31+channel)|0;
    patterns.add(stamp);
  }
  if(patterns.size!==48)throw Error('duplicate print');
  const me={name:'陳雨心',no:17,h:176,skin:1,hair:2,eye:1,style:2,face:0,band:3,spot:'W',team:'gale',build:1,nature:2};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();dev.save_.d.saga={ch:2,st:2,tip:1,met:1,op:1};
  await dev.openTown();
  const W=dev.world,t=dev.tale;
  const hit=q=>{const e=document.querySelector(q);if(!e)throw Error('missing '+q);e.click()};
  const expect=(v,w)=>{if(!v)throw Error(w)};
  hit('#tProfile');hit('.cpWardrobe');
  for(const k of ['top','pants']){
    hit('[data-part="'+k+'"]');expect(document.querySelectorAll('.wdGrid button').length===32,'cuts');
    hit('[data-mode=print]');expect(document.querySelectorAll('.wdGrid button').length===48,'prints');
    hit('[data-mode=number]');document.querySelector('.wdNumber').value=1536;hit('.wdSearch');
    hit('.wdLike');hit('[data-mode=likes]');expect(document.querySelector('.wdGrid [data-id="1535"]'),'favorite');
  }
  hit('.wdPack');hit('.wdGrid .wdTake:nth-child(4)');hit('[data-part=hat]');hit('.wdGrid [data-id="2"]');
  const c=W.hero.c,orig={...fit(SETS[3][1]),hat:2};
  expect(c.apparel.hat===2&&c.headwear?.parent===c.mesh,'cap fitting');
  hit('.wdCourt');expect(!c.headwear&&c.apparel.glass===0,'on court');
  hit('.wdCourt');hit('.wdPack');hit('.wdBar button:nth-child(2)');hit('.wdBlank');
  hit('.wdApply');hit('#pro .cpBack');
  const s=JSON.parse(localStorage.zerospike).saga.closet;
  for(const k of Object.keys(orig))expect(s.wear[k]===orig[k]&&s.looks[0][k]===orig[k],'save '+k);
  const players=W.lend(W.us);
  expect(players.get('me').apparel.hat===0&&!c.headwear,'in play');
  W.back(W.us);
  expect(c.headwear&&c.apparel.hat===2&&s.liked.pants.includes(1535),'return');
  await t.act(W.cast.get('atelier'));
  expect(W.mode==='wardrobe','shop');
  hit('[data-part=hat]');hit('.wdGrid [data-id="5"]');hit('.wdExit');
  expect(W.mode==='walk'&&c.apparel.hat===2,'return without saving');
  console.log('wardrobe: 48 distinct prints, 64 cuts, last ID, likes, slot, on-court removal, shop/cancel ok');
  window.wdtest={W,t,wardrobe};
  wardrobe(t);
});
for(const [width,height] of [[320,568],[360,740],[390,844],[428,926]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(()=>{
    const r=document.querySelector('#stage').getBoundingClientRect();
    return Math.abs(r.height-innerHeight)<1&&Math.abs(r.width-innerWidth)<1;
  });
  await p.evaluate(()=>{
    const {W}=window.wdtest;W.cut=true;W.frame(.04);
    const b=document.querySelector('.wdGrid'),n=document.querySelector('.wdNav');
    if(b.clientHeight<98||n.scrollWidth>n.clientWidth+1||b.getBoundingClientRect().bottom>innerHeight+1)throw Error('wardrobe clipping '+[innerWidth,innerHeight,b.clientHeight,n.scrollWidth,n.clientWidth,b.getBoundingClientRect().bottom]);
  });
  if(process.env.SHOTS)await shot('wear-'+width);
}

// Pick the preview with touch so the popup cannot be hidden beneath
// another layer without failing this test.
const press=s=>process.env.TOUCH==='1'?p.locator(s).first().tap():p.locator(s).first().click();
const chooseMove=async id=>{
  await press('.wdMotion');
  await press('[data-motion="'+id+'"]');
};
const simulate=async (n,angle,draw=true)=>p.evaluate(({n,angle,draw})=>{
  const {W}=window.wdtest,hero=W.hero,c=hero.c,R=W.io.renderer;
  const backup=R.render,pos=[hero.p.x,hero.p.z,hero.p.yaw];
  let peak=0,low=100,height=0,travel=0,maxDiff=0;
  if(angle!=null){W.cut=true;W.dressTurn=angle;}
  try{
    R.render=()=>{};
    for(let i=0;i<n;i++){
      W.frame(1/60);
      peak=Math.max(peak,Math.abs(c.seat.x),Math.abs(c.seat.y));
      maxDiff=Math.max(maxDiff,Math.abs(c.seat.x-c.seat.y));
      low=Math.min(low,c.wp[0].y);height=Math.max(height,c.wp[0].y);
      travel=Math.max(travel,Math.hypot(c.root.x-pos[0],c.root.z-pos[1]));
    }
  } finally {R.render=backup;}
  if(draw)W.frame(1/60);
  if(!(travel<.001)||!Number.isFinite(height)||Math.abs(pos[2]-hero.p.yaw)>.001)throw Error('fitting room moved the hero '+[travel,height,pos,hero.p.yaw]);
  return {peak,maxDiff,low,height,t:W.dressAction?.phase,value:c.seat.toArray(),move:W.dressAction?.move};
},{n,angle,draw});
const before=await p.evaluate(()=>localStorage.zerospike);
await press('[data-part=pants]');
await chooseMove('run');
const stats=await simulate(53,2.43);
if(stats.peak<.004||stats.maxDiff<.002||stats.move!=='run')throw Error('missing stride '+JSON.stringify(stats));
if(process.env.SHOTS)await shot('wear-run');
await press('.wdPause');
const frozen=await simulate(25,1.36);
await press('.wdGrid button.on');
const again=await simulate(20,1.86);
if(frozen.t!==stats.t||frozen.t!==again.t||JSON.stringify(frozen.value)!==JSON.stringify(again.value))throw Error('pause while changing outfit');
if(process.env.SHOTS)await shot('wear-pause');
await press('.wdPause');
await chooseMove('hop');
const hopped=await simulate(45,-.7);
if(hopped.height-hopped.low<.25||hopped.move!=='hop')throw Error('missing jump '+JSON.stringify(hopped));
if(process.env.SHOTS)await shot('wear-hop');
await simulate(54,null,false);
await chooseMove('shift');
const centred=await simulate(72,2.7);
if(centred.move!=='shift')throw Error('no weight transfer');
await chooseMove('idle2');
const stood=await simulate(20,0);
if(stood.move||before!==await p.evaluate(()=>localStorage.zerospike))throw Error('motion preview mutated save');
await chooseMove('run');await simulate(22,null,false);await press('.wdExit');
if(!await p.evaluate(()=>{const {W}=window.wdtest;return W.mode==='walk'&&!W.dressAction&&W.hero.c.shadow.visible&&W.hero.c.apparel.hat===2}))throw Error('cancelled while running');
console.log('motions: anchor, step, pause, jump, shift, stand, cancel OK');
