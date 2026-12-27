import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { islands,walkable } from '../src/content/BeaconStory.js';
import { coastalTowns,gulls } from '../src/ui/BeaconIsles.js';
import { ferry } from '../src/ui/BeaconFleet.js';

test('new coastlines leave the existing courtyard and bridge paths open',()=>{
  const signs=[],obstacles=[],contacts=[];
  function add(shape,color,x,y,z,w,h,d,az=0,tilt=0,roll=0){
    assert.ok([color,x,y,z,w,h,d,az,tilt,roll].every(Number.isFinite));
    assert.ok(w>0&&h>0&&d>0);
    const half=shape==='box'?.5:1,dy=h*(['shard','stone'].includes(shape)?1:.5);
    if(y-dy>2.16||y+dy<0)return;
    for(const a of [-1,0,1])for(const b of [-1,0,1]){
      const p=new T.Vector3(a*w*half,0,b*d*half);
      p.applyEuler(new T.Euler(tilt,az,roll,'YXZ'));
      if(walkable({x:x+p.x,z:z+p.z})){
        contacts.push([shape,x,y,z,w,h,d]);
        return;
      }
    }
  }
  coastalTowns({add,label:(...v)=>signs.push(v[5]),obstacles,eco:false});
  assert.deepEqual(signs,islands.flatMap(d=>[d.title.toUpperCase(),d.title.toUpperCase()]));
  assert.deepEqual(contacts,[]);
});

test('each ferry keeps both hull and illuminated parts in two draw calls',()=>{
  for(const rescue of [true,false]){
    const ship=ferry(rescue);
    assert.equal(ship.children.length,2);
    for(const mesh of ship.children){
      const {position,color,normal}=mesh.geometry.attributes;
      assert.equal(position.count,color.count);
      assert.equal(position.count,normal.count);
      assert.ok(position.array.every(Number.isFinite));
    }
  }
});

test('the flock moves in one batch and stops when the campaign clock stops',()=>{
  const scene=new T.Scene(),flock=gulls(scene,{value:0},false);
  assert.equal(scene.children.length,1);
  const mesh=scene.children[0],pose=t=>{flock(t);return mesh.instanceMatrix.array.slice();};
  assert.ok(mesh.isInstancedMesh);
  assert.deepEqual(pose(0),pose(0));
  assert.notDeepEqual(pose(0),pose(1));
});
