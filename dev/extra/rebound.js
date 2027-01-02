// HOLD=1 node dev/play.mjs dev/extra/rebound.js 390 844
const rows=await p.evaluate(async()=>{
  dev.squad.check();
  await dev.startMatch('iron',{quick:1,seed:312});
  const {g,THREE:T,renderer:R}=dev;
  const {rebound}=await import('./js/ricochet.js');
  const {fx}=g;
  const q={x:1.3,y:.105,z:4.2};
  const rows=[];
  const cam=new T.PerspectiveCamera(47,390/844,.035,110);
  cam.position.set(.52,.63,5.73);cam.lookAt(1.29,.31,4.04);
  cam.updateMatrixWorld();
  const b={...q,vx:2,vy:5,vz:-11,spin:new T.Vector3(6,0,4)};
  for(const [s,y,z] of [['hall',-4,3],['hall',-16,19],['beach',-16,19]]){
    const r=rebound({x:1,y,z},null,s);
    g.on({type:'floor',win:1,inn:true,speed:Math.hypot(1,y,z),tier:0,why:'out',pos:q,rebound:r});
    fx.update(.045,.045,cam,b);
    const ring=fx.rings.find(o=>o.m.visible&&o.flatten<1&&o.l>0);
    if(!ring)throw Error('missing floor ring');
    g.ballV.update({...b,y:q.y+r.vy*.024},.024,1.9);
    R.render(g.scene,cam);
    rows.push([r.force,ring.m.scale.x,R.domElement.toDataURL('image/jpeg',.92)]);
    fx.update(.62,.62,cam,b);
  }
  if(rows[1][1]<=rows[0][1])throw Error('scale');
  return rows;
});
for(let i=0;i<rows.length;i++){
 const [force,r,pic]=rows[i];console.log(i,force,r);
 fs.writeFileSync(process.env.TMPDIR+'/floor'+i+'.jpg',Buffer.from(pic.split(',')[1],'base64'));
}
