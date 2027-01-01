import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {battleCityPlaces as places,battleCityBuildings as buildings,battleCitySouls,battleCityAltitude,
 battleCityWalkable,battleCitySegment,battleCityRoute,battleCityEntrance,battleCityTarget,battleCityStep} from '../src/content/BattleCityPlaces.js';
import {createBattleCityWorld} from '../src/ui/BattleCityWorld.js';
import {battleCityVisit} from '../src/ui/BattleCityVisit.js';

const idle=new Set();
test('seven documented locations and the three Kingdom memories have clear approaches',()=>{
 assert.equal(places.length,7);assert.equal(new Set(places.map(p=>p.id)).size,7);
 assert.equal(places.filter(p=>p.duel).length,3);
 for(const p of places)assert.ok(battleCityWalkable(p),p.id);
 for(const p of Object.values(battleCitySouls)){assert.equal(battleCityWalkable(p),false);assert.ok(battleCityWalkable({...p,z:p.z+1.5}));}
 for(const a of places)for(const b of places){
  const path=battleCityRoute(a,b);assert.ok(path.length,a.id+' → '+b.id);
  let p=a;for(const q of path){assert.ok(battleCitySegment(p,q));p=q;}
  assert.deepEqual(path.at(-1),b);
 }
 assert.equal(battleCityWalkable({x:NaN,z:0}),false);
 assert.equal(battleCityWalkable({x:15,z:-160}),false,'Pier water is not a walkable shortcut');
 for(const r of buildings)assert.equal(battleCityWalkable({x:(r.left+r.right)/2,z:(r.top+r.bottom)/2}),false,r.id);
});

test('real movement controller completes the seven stops and recovers after manual interruption',()=>{
 const p=battleCityEntrance();let measured=0;
 for(const place of places){
  assert.ok(battleCityTarget(p,place));let steps=0;
  while(p.aim&&steps++<6000){const before={x:p.x,z:p.z};battleCityStep(p,.016,.016,idle,null,true);measured+=Math.hypot(p.x-before.x,p.z-before.z);assert.ok(battleCityWalkable(p));}
  assert.ok(steps<6000,place.id);assert.equal(p.selection,place);assert.ok(Math.hypot(p.x-place.x,p.z-place.z)<.002);
 }
 assert.ok(measured>350&&measured<430,measured);
 battleCityTarget(p,places[0]);battleCityStep(p,.016,.016,new Set(['w']),null,false);
 assert.equal(p.destination,null);assert.equal(p.aim,null);
 assert.ok(battleCityTarget(p,places[0]));
 let seed=5;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
 for(let i=0;i<3000;i++){p.yaw=rng()*Math.PI*2;battleCityStep(p,.1,.1,idle,{x:rng()*2-1,z:rng()*2-1},false);assert.ok(battleCityWalkable(p));}
});

test('world geometry, cameras, picking, native pose and disposal share a single metre scale',()=>{
 for(const eco of [true,false]){
  const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco,reduced:true});
  const focus={p:battleCityEntrance(),place:'kame'},eye=new T.Vector3(),aim=eye.clone();
  assert.equal(world.root.position.y,battleCityAltitude);assert.ok(world.root.userData.fontLicense.includes('MAGENTA Ltd.'));assert.ok(world.root.userData.fontLicense.includes('Permission is hereby granted'));
  const external=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());world.root.add(external);let foreignDisposed=0;external.geometry.addEventListener('dispose',()=>foreignDisposed++);
  for(const place of places)for(const aspect of [.4,1,1.77])for(const first of [true,false]){
   focus.p={...battleCityEntrance(),x:place.x,z:place.z,first};focus.place=place.id;
   world.draw(focus,0,.016);world.camera(focus,eye,aim,aspect);
   assert.ok(eye.toArray().every(Number.isFinite));assert.ok(aim.toArray().every(Number.isFinite));assert.ok(eye.distanceTo(aim)>.9);
   assert.equal(world.hero.root.visible,!first);
   if(!first){
    focus.examine=true;world.camera(focus,eye,aim,aspect);
    const ray=new T.Ray(eye,aim.clone().sub(eye).normalize()),hit=new T.Vector3();
    for(const r of buildings){if(r.id===place.id||place.id==='clock'&&r.id==='fountain')continue;
     const box=new T.Box3(new T.Vector3(r.left,256,r.top),new T.Vector3(r.right,256+r.height,r.bottom));
     assert.ok(!ray.intersectBox(box,hit)||eye.distanceTo(hit)>=eye.distanceTo(aim)-.01,place.id+' blocked by '+r.id);
    }
    focus.examine=false;
   }
   const ray=new T.Ray(new T.Vector3(place.x,battleCityAltitude+20,place.z),new T.Vector3(0,-1,0));
   assert.equal(world.pick(ray).place,place.id);
  }
  world.draw({...focus,table:true},0);assert.equal(world.hero.root.visible,false);
  const metadata={place:'aquarium',key:'domino-aquarium-'},soul={id:'solomon'};
  const pose=world.court({soul,battleCity:metadata,index:6},'aquarium');assert.equal(pose.site.altitude,256);assert.equal(pose.site.soul,soul);assert.equal(pose.site.battleCity,metadata);assert.equal(pose.focus.table,true);assert.equal(pose.site.deckAngle,0);
  let triangles=0;const resources=new Set();
  for(const child of world.root.children)if(child!==external)child.traverse(o=>{
   if(o.geometry){resources.add(o.geometry);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count||1);}
   for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])resources.add(m);
   if(o.isInstancedMesh)for(let i=0;i<o.count;i++){const m=new T.Matrix4();o.getMatrixAt(i,m);assert.ok(m.elements.every(Number.isFinite));}
  });
  assert.ok(triangles<180000,triangles);let released=0;for(const r of resources)r.addEventListener('dispose',()=>released++);
  world.dispose();world.dispose();assert.equal(released,resources.size);assert.equal(foreignDisposed,0);assert.equal(scene.children.length,0);
 }
});

test('visit preserves its own position across memories and offers a working map without WebGL',()=>{
 for(const has3D of [true,false]){
  const snapshot={},status={setAttribute(){}},panel={},calls=[];
  const visit=battleCityVisit({show:(view,html,focus)=>Object.assign(snapshot,{view,html,focus}),walk:()=>{},button:(id,text)=>`<button data-city="${id}">${text}</button>`,layer:{querySelector:s=>s==='[data-bc-place]'?panel:status,querySelectorAll:()=>[]},has3D:()=>has3D,challenge:id=>calls.push(id),onSoul:id=>calls.push(id)});
  visit.enter('museum');assert.equal(snapshot.view,'battle-city');assert.equal(snapshot.focus.place,'museum');assert.ok(snapshot.html.includes('carte adaptée'));
  const previous={x:snapshot.focus.p.x,z:snapshot.focus.p.z};visit.resume();assert.deepEqual({x:snapshot.focus.p.x,z:snapshot.focus.p.z},previous);
  visit.command('bc-go-clock','battle-city');
  if(has3D)for(let n=0;snapshot.focus.p.aim&&n<5000;n++)visit.tick(snapshot.focus,.016,.016,idle,null);
  assert.equal(snapshot.focus.place,'clock');visit.command('bc-duel','battle-city');assert.equal(calls.at(-1),'clock');
  visit.command('bc-go-kame','battle-city');if(has3D)for(let n=0;snapshot.focus.p.aim&&n<5000;n++)visit.tick(snapshot.focus,.016,.016,idle,null);
  visit.command('bc-soul-solomon','battle-city');assert.equal(calls.at(-1),'solomon');
  if(has3D){const count=calls.length;visit.pick({soul:true,id:'kaiba'});assert.equal(calls.length,count);assert.ok(snapshot.focus.p.aim);
   for(let n=0;snapshot.focus.p.aim&&n<5000;n++)visit.tick(snapshot.focus,.016,.016,idle,null);assert.equal(calls.at(-1),'kaiba');}
  visit.command('bc-view','battle-city');assert.equal(snapshot.focus.p.first,true);
 }
});
