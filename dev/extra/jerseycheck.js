// Hands against the real jersey: the cloth of every player is bent on the CPU exactly as the shader does it, and every piece of both hands is held against its triangles.
// env WHO=key,key  -> /tmp/jersey.json : card, piece, how deep its skin is behind the cloth (mm), when, for how long (s)
const E=process.env; await p.evaluate(async()=>{ window.LK=await import('/game/js/looks.js'); window.AN=await import('/game/js/anim.js'); window.MO=await import('/game/js/motion.js'); await MO.loadMotion(); window.OW=await import('/game/js/own.js'); });
const keys=E.WHO?E.WHO.split(','):await p.evaluate(()=>Object.keys(OW.MINE)); const all=[]; let cards=0, frames=0, off=0;
for(const key of keys){ const r=await p.evaluate(async([key,only])=>{ const d=LK.PLAYERS[key]; clear(); const k=await make(LK.LOOKS[key].style,LK.lookOf(key),LK.kitOf('gale',d,false),{height:d.h}); const c=C[k];
  const m=(c.uniform||c.body).geometry, D=m.attributes.aDrape.array, P=m.attributes.position.array, N=m.attributes.aN.array, J=m.attributes.aJ.array, W=m.attributes.aW.array, X=m.attributes.aX.array, I=m.index.array, n=P.length/3, bd=c.u.uBuild.value, need=new Uint8Array(n), TT=[];
  const panel = i=>X[i*4]===1 || X[i*4]>=28 && X[i*4]<=30;
  for(let t=0;t<I.length;t+=3){ const a=I[t],b=I[t+1],q=I[t+2]; if(!panel(a)||!panel(b)||!panel(q)) continue; const x=Math.abs(P[a*3]+P[b*3]+P[q*3])/3,y=(P[a*3+1]+P[b*3+1]+P[q*3+1])/3; if(x<.20&&y>.80&&y<1.48){ TT.push([a,b,q]); need[a]=need[b]=need[q]=1; } }
  if(!TT.length) throw Error('No jersey triangles');
  const idx=[]; for(let i=0;i<n;i++) if(need[i]) idx.push(i); let hv=-1; for(let i=0;i<n;i++) if(P[i*3]<-.66&&X[i*4]===0){ hv=i; break; } const S=new Float32Array(n*3);
  const fit=i=>{ const t=Math.max(0,Math.min(1,(P[i*3+2]-.015)/.05)); return c.jerseyFront(P[i*3],P[i*3+1])*t*t*(3-2*t); };
  // Same side-seam rise as fitJersey in figure.js.
  const smooth=t=>{ t=Math.min(1,Math.max(0,t)); return t*t*(3-2*t); };
  const lift=i=>D[i*4+3]===3 ? .105*(1-c.cloth.y-(c.cloth.x-c.cloth.y)*smooth((P[3*i]+.14)/.28))*(1-smooth((P[3*i+1]-.89)/.30)) : 0;
  const {fitVolume}=await import('/game/js/soft-volume.js');
  const hem=new THREE.Vector3();
  const skin1=i=>{
    const B=c.B, pull=D[i*4+3]===1?c.cloth.x:D[i*4+3]===2?c.cloth.y:c.cloth.z, k=X[i*4+3]*.0118*bd/255/127;
    const px=P[i*3],py=P[i*3+1],pz=P[i*3+2];
    let x=px*c.jerseyStretch(py,pz)+D[i*4]*pull+N[i*4]*k, y=py+lift(i)+D[i*4+1]*pull+N[i*4+1]*k, z=pz+D[i*4+2]*pull+N[i*4+2]*k+fit(i);
    if(c.restFit){
      const cut=c.cutAt(py);
      x+=px*(cut.x-1);
      z+=pz*(cut.y-1);
    }
    if(X[i*4]>=28&&X[i*4]<=30){
      const air=c.u.uBreath.value*Math.max(0,1-((py-1.222)/.202)**2)**2;
      x+=px*.027*air; y+=.005*air*smooth((pz+.08)/.185); z+=pz*.058*air;
      if(c.restFit){
        const panel=(1-smooth((Math.abs(px)-.075)/.079))*smooth((pz-.035)/.066);
        const weight=panel*smooth((py-1.066)/.153)*(1-smooth((py-1.286)/.114));
        x+=c.u.uDrift.value*weight;
        y+=(c.support.y+(c.support.x-c.support.y)*smooth((px+.062)/.124))*weight;
      }
      if(c.tug.x&&pz>.01){
        const d=Math.hypot((px-Math.sign(c.tug.x)*.057)/.155,(py-1.384)/.162);
        const v=Math.abs(c.tug.x)*(1-smooth((d-.04)/.96))*smooth((pz-.01)/.055);
        x+=Math.sign(c.tug.x)*v*.008; y+=v*.012; z+=v*.043;
      }
      if(py<1.26){
        c.hemOffset(px,py,pz,hem);
        x+=hem.x; y+=hem.y; z+=hem.z;
      }
      fitVolume(c,hem.set(x,y,z));
      x=hem.x;y=hem.y;z=hem.z;
    }
    let a=0,b=0,q=0; for(let j=0;j<4;j++){ const g=W[i*4+j]/255; if(!g) continue; const o=J[i*4+j]*12; a+=g*(B[o]*x+B[o+1]*y+B[o+2]*z+B[o+3]); b+=g*(B[o+4]*x+B[o+5]*y+B[o+6]*z+B[o+7]); q+=g*(B[o+8]*x+B[o+9]*y+B[o+10]*z+B[o+11]); } S[i*3]=a; S[i*3+1]=b; S[i*3+2]=q; };
  // Distance to the actual triangles, including their edges. The jersey is
  // open at the hem. A point below the hem can be behind the plane of the
  // last triangle while still well outside the garment. Verify the sign by
  // tracing from the finger away from the torso through the outer fabric.
  const tri=new THREE.Triangle(), ray=new THREE.Ray(), closest=new THREE.Vector3();
  // Discard a subtree only when both the nearest possible distance and
  // every possible radial intersection are outside it. The bound is fitted
  // anew to the actual skinned vertices, never to a rest-pose envelope.
  const bins=[];
  function split(first,last) {
    const b={first,last,next:0,leaf:last-first<=12};
    const index=bins.push(b)-1;
    if(!b.leaf){
      const span=[0,0,0];
      for(let axis=0;axis<3;axis++){
        let min=Infinity,max=-Infinity;
        for(let i=first;i<last;i++){
          const v=P[3*TT[i][0]+axis];min=Math.min(min,v);max=Math.max(max,v);
        }
        span[axis]=max-min;
      }
      const k=span.indexOf(Math.max(...span));
      const part=TT.slice(first,last).sort((a,b)=>P[3*a[0]+k]-P[3*b[0]+k]);
      for(let i=0;i<part.length;i++)TT[first+i]=part[i];
      split(first,(first+last)>>1);
      split((first+last)>>1,last);
    }
    b.next=bins.length;
    return index;
  }
  split(0,TT.length);
  const box=new Float32Array(6*bins.length);
  function refit(){
    for(let j=bins.length-1;j>=0;j--){
      const b=bins[j], x=6*j;
      let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity;
      if(b.leaf){
        for(let i=b.first;i<b.last;i++)for(let m=0;m<3;m++){
          const k=3*TT[i][m],X=S[k],Y=S[k+1],Z=S[k+2];
          ax=Math.min(ax,X);ay=Math.min(ay,Y);az=Math.min(az,Z);
          bx=Math.max(bx,X);by=Math.max(by,Y);bz=Math.max(bz,Z);
        }
      }else{
        const u=x+6,v=bins[j+1].next*6;
        ax=Math.min(box[u],box[v]);ay=Math.min(box[u+1],box[v+1]);az=Math.min(box[u+2],box[v+2]);
        bx=Math.max(box[u+3],box[v+3]);by=Math.max(box[u+4],box[v+4]);bz=Math.max(box[u+5],box[v+5]);
      }
      box[x]=ax;box[x+1]=ay;box[x+2]=az;box[x+3]=bx;box[x+4]=by;box[x+5]=bz;
    }
  }
  const sd=(px,py,pz)=>{
    const p=ray.origin.set(px,py,pz);
    ray.direction.subVectors(p,near).normalize();
    let best=Infinity, inside=false;
    let ix=1/(ray.direction.x||1e-20), iy=1/(ray.direction.y||1e-20), iz=1/(ray.direction.z||1e-20);
    for(let j=0;j<bins.length;){
      const node=bins[j], h=6*j;
      const x0=box[h]-px,y0=box[h+1]-py,z0=box[h+2]-pz;
      const x1=box[h+3]-px,y1=box[h+4]-py,z1=box[h+5]-pz;
      const dx=Math.max(x0,-x1,0),dy=Math.max(y0,-y1,0),dz=Math.max(z0,-z1,0);
      const d2=dx*dx+dy*dy+dz*dz;
      if(d2>.04){j=node.next;continue;}
      if(d2>best){
        const t0=Math.max(0,(ix>0?x0:x1)*ix,(iy>0?y0:y1)*iy,(iz>0?z0:z1)*iz);
        const t1=Math.min((ix>0?x1:x0)*ix,(iy>0?y1:y0)*iy,(iz>0?z1:z0)*iz);
        if(inside || t0>t1+.000001){j=node.next;continue;}
      }
      j++;
      if(node.leaf)for(let id=node.first;id<node.last;id++){
      const [a,b,q]=TT[id];
      const dx=S[a*3]-px,dy=S[a*3+1]-py,dz=S[a*3+2]-pz;
      if(dx*dx+dy*dy+dz*dz>.04) continue;
      tri.a.fromArray(S,a*3);
      tri.b.fromArray(S,b*3);
      tri.c.fromArray(S,q*3);
      tri.closestPointToPoint(p,closest);
      best=Math.min(best,p.distanceToSquared(closest));
      if(!inside && ray.intersectTriangle(tri.c,tri.b,tri.a,true,closest)) inside=true;
    }
    }
    return Math.sqrt(best)*(inside?-1:1);
  };
  const nm=['index','middle','ring','little'], PT=[...[0,1,2,3].flatMap(i=>[[i,'b',nm[i]+' joint'],[4+i,'b',nm[i]+' joint2'],[8+i,'b',nm[i]+' tip']]),[12,'b','thumb joint'],[13,'b','thumb joint2'],[14,'b','thumb tip'],[19,'b','wrist']]; const res=[]; let fr=0, chk=0;
  const near=new THREE.Vector3(), ab=new THREE.Vector3(); for(const id of OW.MINE[key]){ if(only&&!only.includes(id)) continue; const J_=OW.cardOf(id); if(!J_) continue; const pl={ key, d, team:0, s:1, on:true, x:0, z:0, y:0, vx:0, vz:0, yaw:0, air:null, down:-9, landT:-9, act:{k:'joy',t0:0,star:true,v:.5}, goal:{x:0,z:0,spd:3} }; const a=new AN.Animator(c,pl); a.seed=.3; a.placeFeet(); const fm={state:'point',lastWin:0,stats:{rallies:[1]},over:false,serving:0}, ball={x:0,y:.1,z:-6}; a.camP={x:0,y:1.45,z:4}; let t=0; const dt=1/60, M={}, run={}; const T_=Math.min(5.2,(J_.T||4.2)+.6);
    while(t<T_){ t+=dt; if(t>.4&&!a.card) a.card={nm:id,J:J_,t0:.4,T:99,at:'cam'}; a.mi&&(a.mi.bl=-1); a.update(t,dt,dt,fm,ball); if(t<.4) continue; const cur={}; let skinned=false; for(const h of [0,1]){ const Q=c.handPieces(h); for(const [i,e,name] of PT){ const p=Q[e][i]; ab.subVectors(c.wp[4],c.wp[0]); const u=Math.max(0,Math.min(1,near.subVectors(p,c.wp[0]).dot(ab)/ab.lengthSq())); near.copy(c.wp[0]).addScaledVector(ab,u); if(near.distanceTo(p)>(.175+c.fit.x)*a.s) continue; if(!skinned){ for(const q of idx) skin1(q); refit(); skinned=true; fr++; if(hv>=0&&!chk){ skin1(hv); chk=Math.hypot(S[hv*3]-c.wp[17].x,S[hv*3+1]-c.wp[17].y,S[hv*3+2]-c.wp[17].z); } } const depth=Q.r[i]-sd(p.x,p.y,p.z); if(depth>.003) cur[(h?'R ':'L ')+name]=depth; } }
      for(const q in run) if(!(q in cur)) run[q]=0; for(const q in cur){ run[q]=(run[q]||0)+1; const o=M[q]=M[q]||[0,0,0]; if(cur[q]>o[0]){ o[0]=cur[q]; o[1]=t; } o[2]=Math.max(o[2],run[q]/60); } }
    const L=Object.entries(M).map(([q,v])=>[q,+(v[0]*1000).toFixed(1),+v[1].toFixed(2),+v[2].toFixed(2)]).sort((x,y)=>y[1]-x[1]); res.push([id,L]); } return { res, fr, chk, tris:TT.length }; },[key,E.ONLY?E.ONLY.split(','):null]); if(E.PROGRESS)console.log(key,r.res.length,r.fr,'done',Date.now()); frames+=r.fr; off=Math.max(off,r.chk); for(const [id,L] of r.res){ cards++; if(L.length) all.push([key,id,L]); } }
all.sort((a,b)=>b[2][0][1]-a[2][0][1]); fs.writeFileSync(E.OUT||'/tmp/jersey.json',JSON.stringify(all)); console.log('cards',cards,'frames measured',frames,'cards with a hand piece >3 mm behind the cloth in any frame:',all.length,'| check: skinned hand vertex to knuckle joint',off.toFixed(3),'m'); for(const [k,id,L] of all.slice(0,14)) console.log(k,id,L.slice(0,3).map(q=>q.join(' ')).join(' | '));
