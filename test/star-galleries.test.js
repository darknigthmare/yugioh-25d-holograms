import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { gallery } from '../src/ui/StarGalleries.js';
import { buildMetropolis } from '../src/ui/StarMetropolis.js';
import { posters } from '../src/content/StarPosters.js';
import { freshCircuit,loadouts,playableDecks } from '../src/content/StarCircuit.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(eco,index,stars=2) {
  const scene=new T.Scene(),signs=[];
  const front={x:0,z:0,angle:0,sign:(...params)=>signs.push(params)};
  const update=gallery(scene,front,index,eco,{stars});
  assert.equal(scene.children.length,1);
  const [mesh]=scene.children;
  return {mesh,update,signs};
}

test('the three hall reliefs preserve every walkable floor, lintel and aisle in both modes',()=>{
  const inner=new T.Box3(new T.Vector3(-6.4,.11,-10.5),new T.Vector3(6.4,2.24,-1));
  const lane=new T.Box3(new T.Vector3(-3.4,.11,-1),new T.Vector3(3.4,4.4,0));
  const tri=new T.Triangle();
  for(const eco of [true,false])for(const index of [3,4,7]){
    const {mesh}=setup(eco,index);
    const {attributes:{position},index:{array}}=mesh.geometry;
    for(let i=0;i<array.length;i+=3){
      tri.a.fromBufferAttribute(position,array[i]);
      tri.b.fromBufferAttribute(position,array[i+1]);
      tri.c.fromBufferAttribute(position,array[i+2]);
      assert.ok(tri.getArea()>0);
      assert.ok(!inner.intersectsTriangle(tri)&&!lane.intersectsTriangle(tri));
    }
  }
});

test('one opaque draw per gallery, no texture, a shared near and far buffer, and bounded costs',()=>{
  for(const eco of [true,false]){
    let bytes=0;
    for(const index of [3,4,7]){
      const {mesh,update}=setup(eco,index),g=mesh.geometry;
      bytes+=sceneBytes(mesh);
      assert.ok(!mesh.castShadow&&!mesh.material.transparent&&!mesh.material.map);
      assert.equal(g.groups.length,0);
      assert.ok(g.index.count/3<=(eco?2800:3800));
      const {position,normal,finish}=g.attributes;
      assert.equal(position.count,normal.count);
      assert.equal(position.count,finish.count);
      assert.equal(finish.array.BYTES_PER_ELEMENT,1);
      const full=g.index.array;
      update(0,{x:0,z:-5},'walk');
      assert.ok(mesh.visible&&g.drawRange.count===full.length);
      update(0,{x:0,z:45},'walk');
      assert.ok(mesh.visible&&g.drawRange.count<full.length*.75);
      update(0,{x:122,z:6},'walk');
      assert.ok(!mesh.visible);
      assert.equal(g.index.array,full);
    }
    assert.ok(bytes<(eco?396:520)*1024);
  }
});

test('the museum captions match two actual cards in the museum Deck',()=>{
  const {opponent}=playableDecks('city-3-'+loadouts[0][0]);
  const {signs}=setup(false,3);
  assert.ok(signs.some(a=>a[5]==='PREMIER GANT'));
  for(const i of [0,3]){
    const {card}=posters[i];
    assert.ok(opponent.mainDeck.some(c=>c.id===card.id));
    assert.ok(signs.some(a=>a[5]===card.name.toUpperCase()));
  }
});

test('the clock and gear train keep the same time through a frozen shot and the gallery lights recover after dialogue',()=>{
  const scene=new T.Scene();
  const {update}=buildMetropolis({add(){},scene,state:freshCircuit(),eco:true});
  const dial=scene.getObjectByName('Horological gallery');
  const hands=scene.getObjectByName('Synchronized clocks');
  const {time,brightness}=dial.material.uniforms;
  const sample=(t,view)=>{
    update(t,{x:25,z:0},view);
    return [time.value,hands.instanceMatrix.array[1],brightness.value];
  };
  const walk=sample(.15,'walk');
  assert.deepEqual(sample(.15,'walk'),walk);
  const dialogue=sample(2,'talk');
  assert.ok(dialogue.every((v,i)=>v!==walk[i]));
  assert.ok(dialogue[2]<walk[2]);
  assert.deepEqual(sample(.15,'walk'),walk);
  update(1,{x:-25,z:0},'walk');
  assert.ok(dial.visible);
  assert.ok(dial.geometry.drawRange.count<dial.geometry.index.count);
});

test('each additional stake gilds one ten-faced medallion under the trophy',()=>{
  for(const eco of [false,true]){
    const entry=stars=>setup(eco,7,stars).mesh.geometry.attributes.finish;
    let previous=entry(1);
    for(let stars=2;stars<=10;stars++){
      const current=entry(stars);
      let changed=0;
      for(let j=0;j<current.count;j++)if(previous.getX(j)!==current.getX(j))changed++;
      assert.equal(changed,30);
      previous=current;
    }
  }
});
