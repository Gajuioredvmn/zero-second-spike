// node dev/play.mjs dev/extra/result-points.js 412 915
// A successful block can still be covered. Only a point event decides
// whether it belongs in the result table.
for(const [why,win,expected] of [['stuff',0,1],['stuff',1,0],['kill',0,0]]) {
  const r=await p.evaluate(async ([why,win])=>{
    window.__hold=true;
    dev.save.d.tut=new Proxy({},{get:()=>1,set:()=>true});
    await dev.startMatch('bolt',{quick:1,seed:12,target:2});
    const {renderer:R,g}=dev,{m}=g,render=R.render;
    R.render=()=>{};
    try {
      for(let i=0;i<900 && m.state!=='serveWait';i++)dev.step(1/60);
      if(m.state!=='serveWait' || m.score.join()!=='0,0')throw Error('unexpected opening serve');
      m.score[win]=1;
      m.stats.blocks[0]=3; // includes blocks that the attacker covered
      m.wallP=m.teams[win].rot[1];
      m.point(win,why,{p:m.teams[why==='stuff'?1-win:win].rot[1],kind:'spike',spd:17,opt:'L'});
      const res=document.getElementById('res');
      for(let i=0;i<900 && res.classList.contains('hide');i++)dev.step(1/30);
      if(res.classList.contains('hide'))throw Error('missing game result');
      const rows=Object.fromEntries([...res.querySelectorAll('tr')].map(t=>[t.cells[0].textContent,+t.cells[1].textContent]));
      return {why,win,score:m.score.join('-'),blocks:m.stats.blocks[0],points:rows['攔網得分'],kills:rows['扣球得分']};
    } finally {R.render=render;}
  },[why,win]);
  console.log(JSON.stringify(r));
  if(r.score!==(win?'0-2':'2-0') || r.blocks!==3 || r.points!==expected || r.kills!==+(why==='kill'))throw Error('block credit');
}
