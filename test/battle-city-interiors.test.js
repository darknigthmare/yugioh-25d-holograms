import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {battleInteriors as rooms,battleInteriorAltitude,battleInteriorWalkable,battleInteriorSegment,battleInteriorRoute,battleInteriorEntrance,battleInteriorTarget,battleInteriorStep} from '../src/content/BattleCityInteriors.js';
import {createBattleCityWorld} from '../src/ui/BattleCityWorld.js';
import {battleCityEntrance,battleCityDoorways,battleCityAltitude} from '../src/content/BattleCityPlaces.js';
import {battleCityVisit} from '../src/ui/BattleCityVisit.js';
const idle=new Set();
test('four real facade doors open their room from the front without selecting a hidden rear face',()=>{
 const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco:true,reduced:true});world.draw({p:battleCityEntrance(),place:'kame'},0);
 for(const door of battleCityDoorways){
  const y=battleCityAltitude+(door.low+door.high)/2;
  assert.equal(world.pick(new T.Ray(new T.Vector3(door.x,y,door.z+2),new T.Vector3(0,0,-1)))?.enter,door.id);
  assert.equal(world.pick(new T.Ray(new T.Vector3(door.x,y,door.z-.2),new T.Vector3(0,0,1))),null);
 }
 world.dispose();
});
test('four documented public spaces have clear entries, connected inspections and truthful restricted areas',()=>{
 assert.deepEqual(Object.keys(rooms),['kame','museum','aquarium','kaibacorp']);
 let pairs=0;
 for(const room of Object.values(rooms)){
  assert.ok(battleInteriorWalkable(room.id,battleInteriorEntrance(room.id)),room.id+' entrance');
  for(const a of room.stations)for(const b of room.stations){
   const route=battleInteriorRoute(room.id,a,b);assert.ok(route.length,room.id+' '+a.id+' → '+b.id);let previous=a;
   for(const point of route){assert.ok(battleInteriorSegment(room.id,previous,point));previous=point;}pairs++;
  }
  const p=battleInteriorEntrance(room.id);
  for(const station of room.stations){assert.ok(battleInteriorTarget(p,station));let steps=0;
   while(p.aim&&steps++<4000){battleInteriorStep(p,.016,.016,idle,null,true);assert.ok(battleInteriorWalkable(room.id,p));}
   assert.ok(steps<4000,room.id+' '+station.id);assert.equal(p.selection,station);
  }
  for(const obstacle of room.obstacles)assert.equal(battleInteriorWalkable(room.id,{x:(obstacle.left+obstacle.right)/2,z:(obstacle.top+obstacle.bottom)/2}),false);
 }
 assert.equal(pairs,111);
 assert.equal(battleInteriorWalkable('aquarium',{x:6.1,z:0}),false,'Ocean World water is not a pedestrian floor');
 assert.equal(battleInteriorEntrance('unseen-office'),null);
 assert.match(rooms.kaibacorp.reference,/DMx001_Holographic_technology/);
});

test('new rooms preserve the exact outdoor bookmark in both WebGL and accessible flat mode',()=>{
 for(const has3D of [true,false])for(const id of ['museum','aquarium','kaibacorp']){
  const snapshot={},nodes=new Map();const get=s=>{if(!nodes.has(s))nodes.set(s,{setAttribute(){}});return nodes.get(s);};
  const visit=battleCityVisit({show:(view,html,focus)=>Object.assign(snapshot,{view,html,focus}),walk(){},button:(id,text)=>`<button data-city="${id}">${text}</button>`,layer:{querySelector:get,querySelectorAll:()=>[]},has3D:()=>has3D,challenge(){}});
  visit.enter(id);snapshot.focus.p.yaw=.74;snapshot.focus.p.pitch=-.2;const outdoor=structuredClone(snapshot.focus.p);
  visit.command('bc-enter-room','battle-city');assert.equal(snapshot.focus.interior,id);assert.match(snapshot.html,new RegExp(rooms[id].subtitle));
  for(const station of rooms[id].stations.filter(s=>s.id!=='exit')){
   visit.command('bc-room-go-'+station.id,'battle-city');let ticks=0;while(snapshot.focus.roomP.aim&&ticks++<4000)visit.tick(snapshot.focus,.016,.016,idle,null);
   assert.ok(ticks<4000);assert.equal(snapshot.focus.roomSelection,station.id);assert.deepEqual(snapshot.focus.p,outdoor);
  }
  visit.command('bc-view','battle-city');assert.equal(snapshot.focus.roomP.first,true);assert.equal(snapshot.focus.p.first,false);
  visit.command('bc-room-go-exit','battle-city');let ticks=0;while(snapshot.focus.interior&&ticks++<4000)visit.tick(snapshot.focus,.016,.016,idle,null);
  assert.equal(snapshot.focus.interior,null);assert.deepEqual(snapshot.focus.p,outdoor);
  visit.command('bc-enter-room','battle-city');assert.equal(visit.back(),true);assert.deepEqual(snapshot.focus.p,outdoor);
 }
});

test('every room switches real geometry without moving the exterior, and disposes resources exactly once',()=>{
 for(const eco of [true,false]){
  const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco,reduced:true}),eye=new T.Vector3(),aim=eye.clone(),lens=new T.PerspectiveCamera();
  const focus={p:battleCityEntrance(),place:'kame',interior:null,roomP:null,moving:false},outdoor=structuredClone(focus.p);
  for(const room of Object.values(rooms)){
   focus.interior=room.id;focus.roomP=battleInteriorEntrance(room.id);focus.roomExamine=null;world.draw(focus,0);
   assert.equal(world.interior,room.id);assert.equal(world.hero.root.parent.name,room.id==='kame'?'Kame · Salle publique':room.title);
   if(room.id==='museum'){
    const disk=world.hero.root.parent.getObjectByName('duelist-duel-disk-pivot');assert.ok(disk);assert.deepEqual(disk.scale.toArray(),[.001,.001,.001]);
    const ishizu=world.hero.root.parent.children.find(o=>o.userData.avatarId==='ishizu');assert.ok(ishizu);
    ishizu.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(ishizu);
    assert.ok(Math.abs(bounds.max.y-bounds.min.y-1.67)<.001,'museum instance uses the published 167 cm height');
    assert.ok(Math.abs(bounds.min.y-(battleInteriorAltitude+.05))<.001,'feet stay on the museum floor');
   }
   for(const station of room.stations)for(const aspect of [.4,.48,1.77,1.9])for(const first of [true,false]){
    Object.assign(focus.roomP,{x:station.x,z:station.z,first});focus.roomExamine=null;world.draw(focus,1);world.camera(focus,eye,aim,aspect,lens);
    assert.ok(eye.toArray().every(Number.isFinite));assert.ok(aim.toArray().every(Number.isFinite));assert.ok(eye.y>battleInteriorAltitude+1&&eye.y<battleInteriorAltitude+room.height);
    assert.ok(battleInteriorWalkable(room.id,{x:eye.x,z:eye.z},.1),'camera remains in the walkable room');
    focus.roomExamine=station.id;world.camera(focus,eye,aim,aspect,lens);assert.ok(aim.toArray().every(Number.isFinite));
   }
   assert.deepEqual(focus.p,outdoor);
  }
  focus.interior=null;focus.roomP=null;world.draw(focus,2);assert.equal(world.hero.root.parent,world.root);
  const resources=new Set();world.root.traverse(o=>{if(o.geometry){resources.add(o.geometry);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.add(m);});
  let disposed=0;for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);world.dispose();world.dispose();assert.equal(disposed,resources.size);assert.equal(scene.children.length,0);
 }
});
test('KC desk inspection frames the complete console and sees its controls above the approach wall',()=>{
 const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco:true,reduced:true}),eye=new T.Vector3(),aim=eye.clone();
 const focus={p:battleCityEntrance(),place:'kaibacorp',interior:'kaibacorp',roomP:battleInteriorEntrance('kaibacorp'),roomExamine:'console',moving:false};
 world.draw(focus,0);
 for(const aspect of [390/820,742/390]){
  const camera=new T.PerspectiveCamera(68,aspect,.1,80);world.camera(focus,eye,aim,aspect,camera);
  camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  for(const x of [-1.25,1.25])for(const y of [2.515,3.22])for(const z of [-11.15,-9.65]){
   const projected=new T.Vector3(x,battleInteriorAltitude+y,z).project(camera);
   assert.ok(Math.abs(projected.x)<.95&&Math.abs(projected.y)<.9,'complete console remains inside the frame');
  }
  scene.updateMatrixWorld(true);
  const surfaces=[];world.hero.root.parent.traverse(o=>{if(o.isMesh)surfaces.push(o);});
  const hit=new T.Raycaster(eye,aim.clone().sub(eye).normalize(),0,30).intersectObjects(surfaces,false)[0];
  assert.ok(hit&&hit.point.y>battleInteriorAltitude+2.65,'controls are visible above the blue approach wall');
 }
 world.dispose();
});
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
