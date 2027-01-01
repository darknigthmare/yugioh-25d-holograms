import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {BATTLE_CITY_SOURCE_ARTWORK as sources,createBattleCitySourceArtwork} from '../src/ui/BattleCitySourceArtwork.js';
import {createBattleCityWorld} from '../src/ui/BattleCityWorld.js';
import {battleCityEntrance} from '../src/content/BattleCityPlaces.js';
import {battleInteriorEntrance,battleInteriorAltitude} from '../src/content/BattleCityInteriors.js';

test('authorized tablet and sign retain exact provider bytes, colors, aspect and full image UVs',async()=>{
 for(const [id,source]of Object.entries(sources)){
  const bytes=await readFile(new URL('../public'+source.assetPath,import.meta.url));
  assert.equal(bytes.length,source.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256);
  const mesh=createBattleCitySourceArtwork(id,4);
  assert.equal(mesh.geometry.parameters.width/mesh.geometry.parameters.height,source.width/source.height);
  assert.deepEqual([...mesh.geometry.attributes.uv.array],[0,1,1,1,0,0,1,0]);
  assert.equal(mesh.material.map.colorSpace,T.SRGBColorSpace);assert.equal(mesh.material.color.getHex(),0xffffff);
  assert.equal(mesh.material.toneMapped,false);assert.equal(mesh.material.map.userData.sha256,source.sha256);
  mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
 }
});

test('source surfaces attach to the museum slab and aquarium facade and release their textures once',()=>{
 const scene=new T.Scene(),world=createBattleCityWorld(scene,{eco:true,reduced:true});
 const sign=world.root.getObjectByName('Ocean World · enseigne originale');assert.ok(sign);
 assert.deepEqual(sign.position.toArray(),[51.5,3.6,-69.735]);
 const focus={p:battleCityEntrance(),place:'museum',interior:'museum',roomP:battleInteriorEntrance('museum'),roomExamine:'tablet',moving:false};
 world.draw(focus,0);
 const room=world.hero.root.parent,relief=room.getObjectByName('Musée · relief original de la tablette');assert.ok(relief);
 assert.ok(relief.position.z>-6.62&&relief.position.z<-6.5);assert.equal(relief.userData.fullImage,true);
 const eye=new T.Vector3(),aim=eye.clone();
 for(const aspect of [390/820,742/390]){
  const camera=new T.PerspectiveCamera(68,aspect,.1,80);world.camera(focus,eye,aim,aspect,camera);
  camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  const {width,height}=relief.geometry.parameters;
  for(const x of [-width/2,width/2])for(const y of [-height/2,height/2]){
   const projected=new T.Vector3(x+relief.position.x,battleInteriorAltitude+relief.position.y+y,relief.position.z).project(camera);
   assert.ok(Math.abs(projected.x)<.98&&Math.abs(projected.y)<.98,'whole tablet source remains in the inspection frame');
  }
 }
 const textures=[relief.material.map,sign.material.map],counts=new Map(textures.map(t=>[t,0]));
 for(const texture of textures)texture.addEventListener('dispose',()=>counts.set(texture,counts.get(texture)+1));
 world.dispose();world.dispose();for(const n of counts.values())assert.equal(n,1);
});
