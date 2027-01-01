// A court out in the town with the same handles as the hall: the net and the posts of a match, the town around it instead of the stands.
import * as THREE from './vendor/three.module.min.js';
import { Arena } from './arena.js';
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
    for (const s of [-1, 1]) { const b = new Builder(); b.cyl(s * 5.35, 1.27, 0, .045, 2.55, '#f4f8fb'); b.cyl(s * 5.35, .95, 0, .12, 1.9, '#ff6a4f', .12, 20); b.cyl(s * 5.35, 1.86, 0, .123, .09, '#ffffff', .123, 20); b.cyl(s * 5.35, .10, 0, .123, .09, '#ffffff', .123, 20); b.box(s * 5.35, .02, 0, .5, .04, .5, '#c9d8e2'); const m = b.mesh(); this.g.add(m); this.posts.push({ x: s * 5.35, z: 0, r: .22, m }); }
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
