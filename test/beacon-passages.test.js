import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as T from 'three';
import { islands,posts,walkable } from '../src/content/BeaconStory.js';
import { lessonCard, passages } from '../src/ui/BeaconPassages.js';
import { cascade } from '../src/ui/BeaconIsles.js';

test('each display uses one distinct local JPEG from its actual loan Deck',()=>{
  const sources=posts.map(lessonCard);
  assert.equal(new Set(sources).size,12);
  for(const {index,mission} of posts){
    const src=sources[index];
    const code=src.match(/^\/cards\/small\/(\d+)\.jpg$/)?.[1];
    const cards=mission.playerDeck.concat(mission.playerExtraDeck||[]);
    assert.ok(cards.some(id=>Number(id)===Number(code)));
    assert.ok(existsSync(new URL('../public'+src,import.meta.url)));
  }
  assert.equal(lessonCard({mission:{playerDeck:[]},index:0}),null);
});

test('both sides face the right island and both shoulders of each bridge stay open',()=>{
  const obstacles=[],signs=[],scene=new T.Scene();
  function add(shape,color,x,y,z,w,h,d,az=0,tilt=0,roll=0){
    assert.ok([color,x,y,z,w,h,d,az,tilt,roll].every(Number.isFinite));
    const half=shape==='box'?.5:1;
    const ry=shape==='box'||shape==='cone'?.5:1;
    if(y+ry*h<.05)return;
    for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1]){
      const v=new T.Vector3(a*w*half,b*h*ry,c*d*half);
      v.applyEuler(new T.Euler(tilt,az,roll,'YXZ'));
      if(y+v.y<.05||y+v.y>3.9)continue;
      assert.equal(walkable({x:x+v.x,z:z+v.z}),false);
    }
  }
  function label(x,y,z,w,h,text,color,angle){
    const island=islands.find(i=>i.title.toUpperCase()===text);
    const heading=Math.atan2(x-island.x,z-island.z);
    assert.ok(Math.cos(heading-angle)>.999);
    assert.ok(y-h/2>5);
    assert.equal(color,island.color);
    signs.push(text);
  }
  passages({scene,add,label,obstacles,eco:false,wins:4});
  assert.deepEqual(signs.sort(),islands.flatMap(i=>Array(2).fill(i.title.toUpperCase())).sort());
  assert.equal(obstacles.length,18);
});

test('the two ledges share one waterfall draw and the campaign motion clock',()=>{
  const scene=new T.Scene(),time={value:0};
  cascade(scene,time);
  assert.equal(scene.children.length,1);
  const {geometry,material}=scene.children[0];
  assert.equal(material.uniforms.time,time);
  assert.equal(geometry.index.count,2*12*6);
  const {position,uv}=geometry.attributes;
  assert.equal(position.count,uv.count);
  for(let i=0;i<position.count;i++){
    assert.ok(!walkable({x:position.getX(i),z:position.getZ(i)}));
  }
});
