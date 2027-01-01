import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createSoulCardWorld} from '../src/ui/SoulCardWorld.js';
import {soulEncounters} from '../src/content/SoulCards.js';

test('three narrative seals follow the city altitude, show freed friends, pick and dispose cleanly',()=>{
 const doc=globalThis.document,ImageClass=globalThis.Image;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({createLinearGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},drawImage(){}})})};
 globalThis.Image=class {onload=null;src='';};
 try{
  const scene=new T.Scene(),city=new T.Group();city.position.y=256;scene.add(city);
  const world=createSoulCardWorld(city,{eco:true,reduced:true});assert.equal(world.seals.length,3);
  world.draw({rescued:[]},1);assert.ok(world.seals.every(s=>!s.friend&&s.bonds.visible));
  const eye=new T.Vector3(),aim=new T.Vector3();
  for(const entry of soulEncounters){
   world.camera(entry.id,eye,aim,.6);assert.ok(eye.y>256&&aim.y>256);assert.ok(eye.toArray().every(Number.isFinite));
   const site=world.court({soul:entry}).site;assert.equal(site.x,entry.x);assert.equal(site.z,entry.z+3.4);assert.equal(site.altitude,256);
   const target=new T.Vector3(entry.x,257.38,entry.z+.016);
   const ray=new T.Ray(target.clone().add(new T.Vector3(0,0,3)),new T.Vector3(0,0,-1));assert.equal(world.pick(ray)?.id,entry.id);
  }
  world.draw({rescued:soulEncounters.map(s=>s.id)},2);assert.ok(world.seals.every(s=>s.friend.group.visible&&!s.bonds.visible));
  for(const item of world.seals){const box=new T.Box3().setFromObject(item.friend.group);assert.ok(Math.abs(box.min.y-256.05)<.001);assert.ok(box.max.y<258.15);}
  const geometries=new Set(),materials=new Set();world.root.traverse(o=>{if(o.geometry){geometries.add(o.geometry);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}if(o.material)materials.add(o.material);});
  const counters=new Map([...geometries,...materials].map(g=>[g,0]));for(const g of counters.keys())g.addEventListener('dispose',()=>counters.set(g,counters.get(g)+1));
  world.dispose();world.dispose();assert.equal(world.root.parent,null);assert.ok([...counters.values()].every(count=>count===1));assert.ok(world.seals.every(s=>s.canvas.width===1&&s.image.onload===null));
  const animated=createSoulCardWorld(city,{eco:true,reduced:false}),free={rescued:['solomon']};
  animated.draw(free,10);animated.draw(free,12);assert.equal(animated.seals[0].bonds.visible,false);assert.equal(animated.seals[0].friend.group.visible,true);
  animated.draw(free,0);assert.equal(animated.seals[0].bonds.visible,false);assert.equal(animated.seals[0].friend.group.visible,true);
  animated.draw({rescued:[]},0);assert.equal(animated.seals[0].bonds.visible,true);assert.equal(animated.seals[0].friend.group.visible,false);animated.dispose();
 }finally{if(doc===undefined)delete globalThis.document;else globalThis.document=doc;if(ImageClass===undefined)delete globalThis.Image;else globalThis.Image=ImageClass;}
});
