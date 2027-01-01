// Run from dev/play.mjs with a portrait viewport. Verify that the actual
// touchscreen targets stay inside the portrait stage across chapters.
await p.evaluate(async()=>{
  window.__hold=true;
  const me={name:'林海音',no:6,skin:1,hair:2,eye:2,style:2,face:2,band:1,h:176,build:1,spot:'W',nature:2,team:'gale'};
  dev.save_.d.me=me;dev.signOn(me);await dev.mugOf();
  dev.save_.d.saga={ch:0,st:1,met:1,op:1,tip:1};
  await dev.openTown();
  dev.world.calm=2;dev.world.frame(.03);
});
const button=q=>p.locator(q);
const open=async()=>{await button('#tMapB').click();await button('#tMap.city').waitFor();};
const close=()=>button('#tMap .cpBack').click();
let events=0;
for(const [width,height] of [[320,568],[360,800],[412,915],[430,932],[810,1080],[915,412]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(width=>innerWidth===width,width);
  await open();
  for(const name of ['公園','海灘','坡道','河堤','住宅','廣場','商店街','公司','球館']){
    const area=button('.cpDistrict[aria-label="'+name+'"]');
    await area.click();
    const ok=await area.evaluate(a=>{
      const hit=a.querySelector('text').getBoundingClientRect();
      const r=document.querySelector('#stage').getBoundingClientRect();
      const scene=document.querySelector('#gl').getBoundingClientRect();
      const current=document.querySelector('.cpMapList [data-travel]');
      const check=[a,document.querySelector('.cpMapTop'),document.querySelector('.cpMain'),current];
      return current&&check.every(i=>{
        const b=i.getBoundingClientRect();
        return b.x>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1;
      })&&hit.height>7&&a.getAttribute('aria-pressed')==='true'&&
      r.width/r.height<.66&&Math.abs(scene.width-r.width)<=1;
    });
    if(!ok)throw Error('Map layout / tap '+name+' on '+width);
    events++;
  }
  await close();
}
await p.setViewportSize({width:390,height:844});
await open();
await button('[aria-label="公園"]').click();
if(!await button('.cpDo').isDisabled())throw Error('Park opened before chapter unlock');
await close();
const cases=await p.evaluate(async()=>{
  const s=dev.tale,W=dev.world;
  let n=0;
  for(const ch of [0,1,2,3,4,5,6,7]){
    s.S.ch=ch;s.S.st=ch===7?9:1;s.refresh();
    for(const g of W.cast.values()){
      if(!g.at||!['door','foe','talk','item'].includes(g.kind))continue;
      s.map(g.id);
      const map=document.querySelector('#tMap.city'), path=map?.querySelector('.cpLegend small:last-child');
      if(!map||!map.querySelector('.cpDistrict[aria-pressed=true]')||!path||path.textContent.includes('NaN'))throw Error('Map marker '+ch+' '+g.id);
      map.querySelector('.cpBack').click();n++;
    }
  }
  return n;
});
await open();
await button('[aria-label="公園"]').click();
await button('[data-go="park-pair"]').click();
if(!await p.evaluate(()=>dev.world.route?.g?.id==='park-pair'))throw Error('Guide did not start');
console.log('City map passed',events,'taps,',cases,'targets and park guide');

