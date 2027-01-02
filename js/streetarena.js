// A court out in the town with the same handles as the hall: the net and the posts of a match, the town around it instead of the stands.
import * as THREE from './vendor/three.module.min.js';
import { Arena } from './arena.js';
import { NET } from './config.js';
import { STOPS } from './pro.js';
import { Builder } from './props.js';
import { COURTS } from './town.js';
import { TW, paintTown } from './ground.js';

import { StreetStands } from './sideline.js';
export const NOSTAFF = { on() {}, update() {}, dispose() {}, of() { return null; }, L: [], few: true, snd: null };
export class StreetArena {
  constructor(scene, town, k, home, away) {
    this.town = town; this.k = k; const c = COURTS[k]; this.off = [-c.x, -c.z]; this.g = new THREE.Group(); scene.add(this.g); this.t = 0; this.stands = new StreetStands(this.g,k,home,away,town.sideline.seats[k]);
    this.cheer = this.stands.chant; this.mood = this.stands.mood;
    if(town.sideline.locals)town.sideline.locals.visible=false;
    this.props = { flip() {} }; this.posts = [];
    town.g.removeFromParent(); town.g.position.set(-c.x, 0, -c.z); scene.add(town.g); TW.uOrg.value.set(-c.x, -c.z); town.nets[k].visible = false;
    for(const side of [-1,1]){
      const m=streetPost(k,side);
      this.g.add(m);this.posts.push({x:side*5.35,z:0,r:.22,m});
    }
    this.net();
  }
  render(r, scene, cam) {
    const c=COURTS[this.k];
    if(!this.lit){this.town.sun.look(r,this.town,c.x,c.z-15,0,true);this.lit=true;}
    this.town.cull(cam,c.x);
    if(this.stands.ppl.visible)this.stands.fans.frame(cam,true);
    const d = cam.position, near = Math.abs(d.x) < 7.5 && Math.abs(d.z) < 13.2; TW.uCut.value = near ? .0 : 1; TW.uHero.value.set(Math.max(-3, Math.min(3, d.x * .35)), 1.4, Math.max(-6, Math.min(6, d.z * .45))); TW.uCutR.value.set(5.5, 7.5); paintTown(r,scene,cam); }
  lightPlayer(c) {c.shadow.material.uniforms.uSun.value.copy(TW.uBearing.value);}
  setScore(s,serving) {this.stands.score(s,serving);}
  update(dt) { this.t += dt; this.stands.update(dt); const {x,z}=COURTS[this.k]; this.town.garden.update(this.t,x,z); this.town.harbor.update(this.t); this.netStep(dt); }
  // the town goes back to where it was
  leave() { this.town.sun.at=null; this.town.nets[this.k].visible = true; this.town.g.removeFromParent(); this.town.g.position.set(0, 0, 0); TW.uOrg.value.set(0, 0); }
}
for (const k of ['net', 'weave', 'tension', 'pushNet', 'netStep']) StreetArena.prototype[k] = Arena.prototype[k];

// The tape, straps and aerials are shared with the regulation net.
// Only the pole and protective wrap change with the street venue.
function streetPost(k,s){
  const b=new Builder(),x=5.35*s,{c,ink,warm}=STOPS[k];
  const silver='#d6e3e9',white='#fff8ee',axial=new THREE.Euler(Math.PI/2,0,0);
  if(k==='beach'){
    b.cyl(x,.039,0,.245,.078,'#d3aa6f',.203,12);
  }else{
    b.box(x,.024,0,.434,.048,.432,silver);
    for(const a of [-1,1])for(const d of [-1,1])
      b.cyl(x+.164*a,.056,.164*d,.024,.021,ink,.023,6);
  }
  b.cyl(x,1.27,0,.054,2.54,silver,.048,10);
  b.cyl(x,.116,0,.163,.136,ink,.158,12);
  b.cyl(x,.974,0,.132,1.684,c,.14,18);
  b.box(x+s*.134,.952,0,.023,1.4,.028,ink);
  for(const y of [.202,.536,1.395,1.763]){
    b.cyl(x,y,0,.145,.065,y<.25||y>1.6?ink:white,.146,16);
    b.box(x+.14*s,y,0,.045,.077,.096,ink);
    b.box(x+.168*s,y,.013,.01,.045,.042,silver);
    b.cyl(x,y-.044,0,.144,.02,warm,.143,16);
  }
  for(const d of [-1,1]){
    b.cyl(x,.968,.133*d,.101,.021,ink,.101,12,axial);
    b.cyl(x,.968,.147*d,.078,.01,white,.078,12,axial);
    for(const p of [-1,1])b.rod([x,.935,.16*d],[x+p*.06,.994,.16*d],.018,p===s?c:warm,5);
  }
  b.cyl(x,2.515,0,.069,.083,c,.068,10);
  for(const y of [NET-.016,NET-.956]){
    b.cyl(x,y,0,.156,.055,ink,.156,12);
    b.box(x+s*.151,y,0,.088,.123,.067,silver);
  }
  b.box(x+s*.075,2.107,0,.118,.207,.077,ink);
  b.cyl(x+s*.112,2.102,0,.078,.12,silver,.078,10,axial);
  b.cyl(x+s*.112,2.102,0,.041,.146,c,.041,8,axial);
  b.rod([x+s*.148,2.136,.052],[x+s*.06,1.833,.056],.01,white,4);
  return b.mesh();
}
