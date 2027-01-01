import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {battleInteriors as rooms,battleInteriorAltitude,battleInteriorWalkable,battleInteriorSegment,battleInteriorRoute,battleInteriorEntrance,battleInteriorTarget,battleInteriorStep} from '../src/content/BattleCityInteriors.js';
import {createBattleCityWorld} from '../src/ui/BattleCityWorld.js';
import {battleCityEntrance} from '../src/content/BattleCityPlaces.js';
import {battleCityVisit} from '../src/ui/BattleCityVisit.js';
const idle=new Set();
test('all public Kame stations remain connected without entering cabinets or the family residence',()=>{
 const room=rooms.kame;
 for(const a of room.stations)for(const b of room.stations){
  assert.ok(battleInteriorWalkable(room.id,a),a.id);const path=battleInteriorRoute(room.id,a,b);assert.ok(path.length,a.id+' → '+b.id);
  let p=a;for(const q of path){assert.ok(battleInteriorSegment(room.id,p,q));p=q;}
 }
 const p=battleInteriorEntrance('kame');
 for(const station of room.stations){assert.ok(battleInteriorTarget(p,station));let steps=0;
  while(p.aim&&steps++<1500){battleInteriorStep(p,.016,.016,idle,null,true);assert.ok(battleInteriorWalkable('kame',p));}
  assert.ok(steps<1500,station.id);assert.equal(p.selection,station);
 }
 for(const o of room.obstacles)assert.equal(battleInteriorWalkable('kame',{x:(o.left+o.right)/2,z:(o.top+o.bottom)/2}),false,o.id);
 assert.equal(battleInteriorWalkable('kame',{x:NaN,z:0}),false);assert.equal(battleInteriorWalkable('kame',{x:0,z:4.5}),false);
});
test('Kame movement, inspection and door return preserve the outdoor visitor and saved game',()=>{
 for(const has3D of [true,false]){
  const snapshot={},nodes=new Map();const get=s=>{if(!nodes.has(s))nodes.set(s,{setAttribute(){}});return nodes.get(s);};
  const visit=battleCityVisit({show:(view,html,focus)=>Object.assign(snapshot,{view,html,focus}),walk(){},button:(id,text)=>`<button data-city="${id}">${text}</button>`,layer:{querySelector:get,querySelectorAll:()=>[]},has3D:()=>has3D,challenge(){}});
  visit.enter('kame');snapshot.focus.p.x=-42;snapshot.focus.p.z=0;const outdoor=structuredClone(snapshot.focus.p);
  visit.command('bc-enter-room','battle-city');assert.equal(snapshot.focus.interior,'kame');assert.equal(visit.cameraState,snapshot.focus.roomP);
  for(const s of rooms.kame.stations.filter(s=>s.id!=='exit')){
   visit.command('bc-room-go-'+s.id,'battle-city');for(let i=0;snapshot.focus.roomP.aim&&i<2000;i++)visit.tick(snapshot.focus,.016,.016,idle,null);
   assert.equal(snapshot.focus.roomSelection,s.id);assert.equal(snapshot.focus.roomExamine,s.id);assert.deepEqual(snapshot.focus.p,outdoor);
  }
  visit.command('bc-view','battle-city');assert.equal(snapshot.focus.roomP.first,true);assert.equal(snapshot.focus.p.first,false);
  visit.pick({interior:true,station:'exit'});for(let i=0;snapshot.focus.interior&&i<2000;i++)visit.tick(snapshot.focus,.016,.016,idle,null);
  assert.equal(snapshot.focus.interior,null);assert.deepEqual(snapshot.focus.p,outdoor);assert.equal(visit.cameraState,snapshot.focus.p);
  visit.command('bc-enter-room','battle-city');assert.equal(visit.back(),true);assert.equal(visit.back(),false);assert.deepEqual(snapshot.focus.p,outdoor);
 }
});
test('real room geometry uses its own altitude, truthful picking, bounded camera and owned cleanup',()=>{
 for(const eco of [true,false]){
  const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco,reduced:true}),eye=new T.Vector3(),aim=eye.clone();
  world.draw({p:battleCityEntrance(),place:'kame'},0);
  assert.equal(world.pick(new T.Ray(new T.Vector3(-42,257.55,0),new T.Vector3(0,0,-1))).enter,'kame');
  assert.equal(world.pick(new T.Ray(new T.Vector3(-42,257.55,-10),new T.Vector3(0,0,1))),null);
  const focus={p:battleCityEntrance(),place:'kame',interior:'kame',roomP:battleInteriorEntrance('kame'),roomExamine:null,moving:false};
  world.draw(focus,0);assert.equal(world.interior,'kame');assert.equal(world.hero.root.parent.name,'Kame · Salle publique');
  for(const station of rooms.kame.stations)for(const aspect of [.4,.48,1.77,1.9])for(const first of [true,false]){
   Object.assign(focus.roomP,{x:station.x,z:station.z,first});focus.roomExamine=null;
   world.draw(focus,1);world.camera(focus,eye,aim,aspect,new T.PerspectiveCamera());
   assert.ok(eye.toArray().every(Number.isFinite));assert.ok(aim.toArray().every(Number.isFinite));assert.ok(eye.y>altitude()+1&&eye.y<altitude()+3.4);assert.ok(eye.distanceTo(aim)<5.4);
   const ray=new T.Ray(new T.Vector3(station.look.x,altitude()+station.look.y,station.look.z+1),new T.Vector3(0,0,-1));
   if(['counter','family','exit'].includes(station.id))assert.equal(world.pick(ray)?.station,station.id);
  }
  focus.interior=null;focus.roomP=null;world.draw(focus,2);assert.equal(world.interior,null);assert.equal(world.hero.root.parent,world.root);
  focus.interior='kame';focus.roomP=battleInteriorEntrance('kame');world.draw(focus,3);
  const resources=new Set();world.root.traverse(o=>{if(o.geometry){resources.add(o.geometry);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.add(m);});
  let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++);world.dispose();world.dispose();assert.equal(disposed,resources.size);assert.equal(scene.children.length,0);
 }
 function altitude(){return battleInteriorAltitude;}
});
