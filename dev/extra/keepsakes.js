// A single renderer, same frustum as the first-person inspection shot.
const bugs=[];
p.on('pageerror',e=>bugs.push(e.message));
const res=await p.evaluate(async()=>{
  const T=await import('./js/vendor/three.module.min.js');
  const {keepsake,objectCount}=await import('./js/keepsakes.js');
  const {people}=await import('./js/people.js');
  const canvas=document.createElement('canvas');
  const r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  const bank=[],kinds=new Set();
  const sheet=document.createElement('canvas');
  sheet.width=1100;sheet.height=7*138;
  const g=sheet.getContext('2d');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,.69,.03,64);
  scene.background=new T.Color(0x92c1ce);
  r.setSize(100,138);
  for(let late of [false,true]){
    g.clearRect(0,0,sheet.width,sheet.height);
    for(let i=0;i<objectCount;i++){
      const a=keepsake(scene,i,late);
      a.root.visible=true;a.animate(1);kinds.add(a.kind);
      const d=.50*a.view/Math.tan(cam.fov*Math.PI/360);
      cam.position.copy(a.center).addScaledVector(new T.Vector3(-.08,Math.sin(a.pitch),.996*Math.cos(a.pitch)),d);
      cam.lookAt(a.center);cam.updateProjectionMatrix();r.render(scene,cam);
      const x=i%11*100,y=Math.floor(i/11)*138;
      g.drawImage(canvas,x,y);g.fillStyle='#fff';g.font='bold 11px sans-serif';
      g.fillText(i+' '+people[i],x+4,y+15);
      a.dispose();
      if(r.info.memory.geometries||scene.children.length||r.info.memory.textures>0)throw Error('GPU cleanup');
    }
    bank.push(sheet.toDataURL('image/jpeg',.95).split(',')[1]);
  }
  r.dispose();
  return {bank,k:kinds.size,n:objectCount};
});
const out=process.env.TMPDIR||'/tmp';
res.bank.forEach((buf,i)=>fs.writeFileSync(out+'/keepsakes-'+i+'.jpg',Buffer.from(buf,'base64')));
console.log(res.n,res.k,bugs);
if(bugs.length||res.n!==77)throw Error('Missing prop');
