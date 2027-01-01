import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { islands,bridges } from '../src/content/BeaconStory.js';
import { lightAt } from '../src/ui/BeaconLandscape.js';
import { weatherField,horizon,headlands } from '../src/ui/BeaconWeather.js';

test('weather has repeatable height and slope channels in both rendering modes',()=>{
  for(const eco of [true,false]){
    const a=weatherField(eco),b=weatherField(eco);
    const n=eco?128:256;
    assert.equal(a.image.data.length,n*n*4);
    assert.deepEqual(a.image.data,b.image.data);
    assert.equal(a.wrapS,T.RepeatWrapping);
    assert.equal(a.wrapT,T.RepeatWrapping);
    assert.ok(a.generateMipmaps);
    for(let i=0;i<3;i++){
      const channel=new Set();
      for(let j=i;j<a.image.data.length;j+=4)channel.add(a.image.data[j]);
      assert.ok(channel.size>72);
    }
    a.dispose();b.dispose();
  }
});

test('the sea, clouds, harbour lights and ferries share one time and weather texture',()=>{
  const scene=new T.Scene(),phase=lightAt(12),clock={value:0};
  const sky=horizon(scene,clock,phase,false);
  const water=scene.getObjectByName('Le chenal');
  assert.equal(scene.children.length,2);
  assert.equal(water.position.y,-2.3);
  assert.ok(water.renderOrder<sky.renderOrder);
  const u=sky.material.uniforms;
  assert.equal(u,water.material.uniforms);
  assert.equal(u.time,clock);
  assert.equal(u.sun.value,phase.sun);
  assert.equal(u.night.value,1);
  assert.equal(u.vessels.value.length,2);
  assert.notEqual(u.vessels.value[0],u.vessels.value[1]);
  assert.deepEqual(u.plazas.value.map(p=>p.toArray()),islands.map(i=>[i.x,i.z]));
  for(const [i,b] of bridges.entries()){
    const s=u.spans.value[i];
    assert.equal(s.x,b.x);
    assert.equal(s.y,b.z);
    assert.ok(Math.abs(Math.hypot(s.z,s.w)-b.length+29)<1e-6);
  }
  let released=0;
  u.weather.value.addEventListener('dispose',()=>released++);
  for(const m of scene.children){m.geometry.dispose();m.material.dispose();}
  assert.equal(released,1);
});

test('the headlands frame the playable map in a single draw at each detail setting',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene();
    headlands(scene,eco);
    assert.equal(scene.children.length,1);
    const {position,normal,color}=scene.children[0].geometry.attributes;
    assert.ok(position.count/3 <= (eco?2400:3600));
    assert.equal(color.count,position.count);
    assert.equal(normal.count,position.count);
    for(let i=0;i<position.count;i++){
      assert.ok(Math.hypot(position.getX(i),position.getZ(i)+14)>70);
      assert.ok(Number.isFinite(position.getY(i)));
      assert.ok(Number.isFinite(normal.getZ(i)));
    }
  }
});
