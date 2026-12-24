// pages of the scrapbook with a half-filled save
await p.waitForTimeout(400);
const T=(process.env.TABS||'gale,iron,photo,comic,cup').split(',');
await p.evaluate(async()=>{ const d=dev.save.d; const {MINE}=await import('./js/own.js'); const {PLAYERS}=await import('./js/config.js'); const S=k=>MINE[k].filter(c=>c.includes(':'));
  for(const k of ['ace','setter','libero','quick','lefty','elegant','tower','xia','han','tang']) d.got[k]=S(k).slice(0,1+((k.length*7)%5));
  d.stk={iron:['i_wall','i_cannon','i_wave','i_libero'],bolt:['b_spark'],crown:[]}; d.got.i_wall=S('i_wall').slice(0,2);
  for(const n of ['ln_ace_0','good_ace_0','sp_ace_0','win_ace_0','ln_ace_2']) d.heard[n]=1;
  d.seen={open:1,d1:1,d2:1,d3:1}; d.cups={easy:2,normal:1}; d.prac={serve:36,dig:9}; d.hist=[{n:1,lv:'easy',r:1,c:'gale'},{n:2,lv:'easy',r:3,c:'iron'},{n:3,lv:'easy',r:1,c:'gale'},{n:4,lv:'normal',r:2,c:'crown'},{n:5,lv:'normal',r:1,c:'gale'}]; });
for(const t of T){ await p.evaluate(t=>dev.album.show(t),t); await p.waitForTimeout(700); await shot('al_'+t); }
if(process.env.CARD){ for(const k of process.env.CARD.split(',')){ await p.evaluate(k=>{ dev.album.open(k); },k); await p.waitForTimeout(+process.env.W||5000); await shot('ac_'+k); if(process.env.MORE){ for(let i=0;i<+process.env.MORE;i++){ await p.waitForTimeout(700); await shot('ac_'+k+i);} } } }
