import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {millenniumItems,freshShadow,shadowSpawn,shadowHeight} from '../src/content/MillenniumTrials.js';
import {createMillenniumRelic,attachMillenniumRelic} from '../src/ui/MillenniumRelics.js';
import {traveller,createTravellerParts} from '../src/ui/BeaconTraveller.js';
import {createShadowWorld} from '../src/ui/ShadowWorld.js';

test('seven gold relics have finite meshes, distinct silhouettes and release all displayed geometry',t=>{
 const report=[];
 for(const eco of [true,false])for(const entry of millenniumItems){
  const relic=createMillenniumRelic(entry.id,{eco});let triangles=0,count=0,disposes=0;
  const geometries=new Set();
  relic.root.traverse(o=>{if(!o.isMesh)return;count++;const g=o.geometry;geometries.add(g);assert.ok(g.attributes.position.array.every(Number.isFinite));if(g.index)assert.ok(g.index.array.every(v=>v<g.attributes.position.count));triangles+=(g.index?.count||g.attributes.position.count)/3;});
  assert.ok(triangles>100&&triangles<30000,entry.id+' '+triangles);
  for(const g of geometries)g.addEventListener('dispose',()=>disposes++);
  relic.update(1,1);relic.root.updateMatrixWorld(true);assert.ok(relic.root.matrixWorld.elements.every(Number.isFinite));
  relic.dispose();assert.equal(disposes,geometries.size);report.push(entry.id+' '+(eco?'eco':'std')+' '+triangles+'/'+count);
 }
 assert.throws(()=>createMillenniumRelic('eighth-fake-item'),RangeError);t.diagnostic(report.join(' · '));
});

test('wearable relics follow the real head, torso or free hand and keep the travelling rig intact',()=>{
 const actor=traveller(true,0x345689,createTravellerParts());actor.solo(1);
 for(const item of millenniumItems){
  const relic=attachMillenniumRelic(actor,item.id);actor.update(1,{phase:1,weight:1});actor.root.updateMatrixWorld(true);
  assert.ok(relic.root.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite));
  if(item.id==='eye')assert.equal(relic.root.parent.name,'head');
  else if(['puzzle','ring','necklace'].includes(item.id))assert.equal(relic.root.parent.name,'Torso');
  else assert.equal(relic.root.parent,actor.freeHand);
  assert.equal(actor.surface(1).skeleton.bones.length,64);relic.dispose();
 }
});

test('the shadow court hides the local cast, keeps the seventh room and releases its pooled meshes',t=>{
 const old=globalThis.document;globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
 try{
  const scene=new T.Scene(),world=createShadowWorld(scene,{eco:true,reduced:true}),progress=freshShadow();
  const focus={progress,p:{...shadowSpawn},moving:false};world.draw(focus,1,.05);
  assert.equal(world.root.position.y,shadowHeight);assert.equal(world.hero.root.visible,true);
  const {site,focus:frame}=world.court({id:'shadow-final'},progress);
  assert.equal(site.x,0);assert.equal(site.z,-54);assert.equal(site.altitude,128);assert.equal(frame.table,true);
  world.draw(frame,1,.05);assert.equal(world.hero.root.visible,false);
  const eye=new T.Vector3(),aim=new T.Vector3();world.camera(focus,eye,aim,.6);assert.ok(eye.y>128&&aim.y>128);
  assert.ok(world.tiles>1000&&world.walls>200);
  const geometries=new Set();world.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});let disposed=0;for(const g of geometries)g.addEventListener('dispose',()=>disposed++);
  world.dispose();assert.equal(world.root.parent,null);assert.equal(disposed,geometries.size);t.diagnostic(world.tiles+' floor tiles · '+world.walls+' wall segments');
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
