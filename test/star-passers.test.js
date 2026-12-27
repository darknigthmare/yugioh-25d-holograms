import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { accessible, allVenues, distance } from '../src/content/StarCircuit.js';
import { districts } from '../src/content/StarTransit.js';
import { passerCount, passerPose, passers } from '../src/ui/StarPassers.js';

test('spectators walk, pause and turn on paved paths away from duelists and transport entrances',()=>{
  const stops=districts.flatMap(d=>[d.station,...d.sites]);
  for(let i=0;i<passerCount;i++){
    let walked=false,stopped=false,previous=passerPose(i,0);
    for(let j=1;j<=410;j++){
      const p=passerPose(i,j*.1),x=Math.abs(p.x);
      // The fenced continuation of the station behind the ticket gates
      // is real scenery, but is not part of the player's walkable area.
      const quay=Math.abs(x-120)<18&&Math.abs(x-120)>4&&p.z>=-20.6&&p.z<=-20;
      assert.ok(quay||accessible(p),JSON.stringify(p));
      if(x<18)assert.ok(x>4.95&&Math.abs(p.z)>4.95);
      if(Math.abs(x-60)<10)assert.ok(Math.abs(p.z-11)>4&&Math.abs(p.z-29.85)>4);
      assert.ok(allVenues.every(v=>distance(v,p)>4.15));
      assert.ok(stops.every(v=>distance(v,p)>3.8));
      const delta=distance(p,previous);
      assert.ok(delta<.177);
      walked||=delta>.064;
      stopped||=delta===0&&p.stride===0;
      previous=p;
    }
    assert.ok(walked&&stopped);
    assert.deepEqual(passerPose(i,1,true),passerPose(i,127,true));
  }
});

function setup(eco=false){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1.58,.1,240);
  const draw=passers(scene,eco);
  const p={x:0,z:10};
  camera.position.set(0,3.8,16);
  camera.lookAt(0,2,0);
  function frame(t,view='walk',reduced=false){
    draw(t,camera,p,view,reduced);
    let tris=0,calls=0;
    const data=[];
    for(const mesh of scene.children){
      if(!mesh.visible)continue;
      calls++;
      assert.ok(mesh.isInstancedMesh&&mesh.count<=mesh.instanceMatrix.count);
      tris+=mesh.count*mesh.geometry.index.count/3;
      data.push(mesh.instanceMatrix.array.slice(0,mesh.count*16));
      data.push(mesh.geometry.attributes.color.array.slice(0,mesh.count*4));
    }
    return {tris,calls,data};
  }
  return {camera,p,frame};
}

test('reduced motion is static, dialogue and award views clear the entire audience, camera paths stay empty',()=>{
  const {frame,p,camera}=setup();
  const frozen=frame(5,'walk',true);
  assert.ok(frozen.tris>0);
  assert.deepEqual(frozen,frame(101,'walk',true));
  assert.notDeepEqual(frame(1),frame(2));
  for(const view of ['talk','glove','station','site'])assert.equal(frame(1,view).calls,0);
  p.x=5.62;p.z=10;
  camera.position.set(5.62,2,16);
  camera.lookAt(5.62,1,1);
  // Cylinder torso is the first of each group of eight in the first batch.
  const [matrices]=frame(2).data;
  for(let i=0;i<matrices.length;i+=8*16){
    const x=matrices[i+12],z=matrices[i+14];
    assert.ok(Math.hypot(x-p.x,z-Math.min(16,Math.max(10,z)))>1.7);
  }
});

test('the entire spectator layer costs at most three draws and 4,000 triangles, even over the bay',()=>{
  for(const eco of [true,false]){
    const {frame,p,camera}=setup(eco);
    for(const x of [0,-60,60,-120,120]){
      p.x=x;
      camera.position.set(x,8.5,23);
      camera.lookAt(x,0,0);
      for(const t of [0,1,12,25,48]){
        const {calls,tris,data}=frame(t);
        assert.ok(calls>0&&calls<=3);
        assert.ok(tris>0&&tris<=(eco?2300:4000),String(tris));
        assert.ok(data.every(a=>a.every(Number.isFinite)));
      }
    }
  }
});
