import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { lighthouse } from '../src/ui/StarLighthouse.js';
import { createCityRoutes } from '../src/ui/StarCityRoutes.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';
import { sunrise } from '../src/ui/StarMorning.js';
import { freshCircuit,gate } from '../src/content/StarCircuit.js';
import { summit,railArrival } from '../src/content/StarTransit.js';
import { dawnDuration } from '../src/content/StarTrails.js';

function setup(eco,reduced,champion=true) {
  const scene=new T.Scene(),train=new T.Group();
  const state={...freshCircuit(),spot:gate(summit),champion};
  const routes=createCityRoutes({scene,train,state,eco,reduced,add(){}});
  const group=scene.getObjectByName('Last train beacon');
  const wall=scene.getObjectByName('Harbour compass');
  const beam=scene.getObjectByName('Beacon beam');
  const eye=new T.Vector3(),aim=eye.clone(),hero={root:new T.Group()};
  function draw(view,elapsed,phone,t=elapsed) {
    const camera=new T.PerspectiveCamera(phone?65:57,phone?.486:1.605,.08,355);
    const frame=view==='dawn'&&sunrise(elapsed,reduced,phone,eye,aim);
    routes.draw({camera,eye,aim,hero,t,elapsed,view,focus:summit,frame});
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    return {camera,frame};
  }
  return {scene,group,wall,beam,eye,aim,draw,state,routes};
}

test('the door, compass, lens and souvenir route to the unlocked beacon from the harbour only',()=>{
  const front=new T.Vector3(0,0,-1);
  for(const champion of [true,false]){
    const {routes,group,state}=setup(false,false,champion);
    assert.equal(!!group,champion);
    for(const district of [0,1,2]){
      state.spot=railArrival(district);
      for(const [x,y,z] of [[0,1.56,6],[.51,1.14,-2],[1.75,6,6],[-.492,10.81,4]]){
        const ray=new T.Ray(new T.Vector3(summit.x+x,y,z),front);
        assert.equal(routes.pick(ray),champion&&district===1?summit:null);
      }
    }
    state.spot=railArrival(1);
    assert.equal(routes.pick(new T.Ray(new T.Vector3(summit.x+4,2,7),front)),null);
  }
});

test('both quay budgets keep the approach and monorail open, in two local draws',()=>{
  const floor=new T.Box3(new T.Vector3(-6,.11,-6.4),new T.Vector3(4,2.24,6.4));
  const lane=new T.Box3(new T.Vector3(-7.4,.11,-3.2),new T.Vector3(-6,2.24,3.2));
  const track=new T.Box3(new T.Vector3(-15,7.19,-17.84),new T.Vector3(15,10.68,-14.16));
  const railCamera=new T.Box3(new T.Vector3(-15,11.86,-9.6),new T.Vector3(15,12.1,-9.24));
  for(const eco of [true,false]){
    const {group,wall,beam}=setup(eco,false);
    assert.equal(group.children.length,2);
    assert.ok(!wall.material.transparent&&beam.material.forceSinglePass&&!beam.material.depthWrite);
    assert.ok(sceneBytes(group)<(eco?140:215)*1024);
    const {index,attributes:{position}}=wall.geometry;
    assert.ok(index.count/3<=(eco?2800:4500));
    const tri=new T.Triangle();
    for(let i=0;i<index.count;i+=3){
      tri.a.fromBufferAttribute(position,index.getX(i));
      tri.b.fromBufferAttribute(position,index.getX(i+1));
      tri.c.fromBufferAttribute(position,index.getX(i+2));
      assert.ok(tri.getArea()>0);
      for(const box of [floor,lane,track,railCamera])assert.ok(!box.intersectsTriangle(tri));
    }
  }
});

test('a reverse walk shot stays outside the dial, even at the edge of the pier',()=>{
  const scene=new T.Scene();
  const beacon=lighthouse(scene,()=>{},()=>{},false,false);
  const marker=new T.Vector3(),testRay=new T.Raycaster();
  const wall=scene.getObjectByName('Harbour compass');
  scene.updateMatrixWorld();
  const eye=new T.Vector3();
  for(const x of [-4,-2,0,1,3])for(const z of [-6.4,-5.7,-2.61,0,3.5]){
    const spot={x:summit.x+x,z};
    marker.set(spot.x,1.61,z);
    for(const pitch of [.04,.37,1.15])for(const range of [5.85,7.2,11.72])for(const direction of [-.4,0,.4]){
      eye.set(spot.x+Math.sin(direction)*range,1.6+pitch*range,z-Math.cos(direction)*range);
      beacon.limit(spot,eye);
      assert.ok(eye.toArray().every(Number.isFinite));
      if(eye.distanceTo(marker)<.01)continue;
      testRay.far=eye.distanceTo(marker);
      testRay.ray.origin.copy(marker);
      testRay.ray.direction.subVectors(eye,marker).normalize();
      assert.equal(testRay.intersectObject(wall,false).length,0);
    }
  }
});

test('all ten lights replay in order, and reduced motion keeps a single fully lit pose',()=>{
  for(const reduced of [true,false]){
    const {draw,wall,beam,eye,group}=setup(reduced,reduced);
    const uniform=wall.material.uniforms;
    const sample=(view,time,t=0)=>{
      draw(view,time,false,t);
      return [uniform.stars.value,uniform.angle.value,beam.rotation.y,...eye.toArray()];
    };
    const start=sample('site',0);
    assert.deepEqual(start,sample('site',0,32));
    for(let i=1;i<=10;i++)assert.equal(sample('site',(i-1)/3)[0],reduced?10:i);
    assert.equal(start[1]===sample('site',.87)[1],reduced);
    assert.deepEqual(sample('dawn',1.8,13),sample('dawn',1.8,72));
    assert.deepEqual(sample('dawn',17,12),sample('dawn',17,21));
    sample('dawn',7);
    assert.ok(!group.visible);
  }
});

test('the whole morning sequence preserves the dial and rooftop star in both orientations',()=>{
  for(const reduced of [true,false]){
    const {draw,group,wall}=setup(reduced,reduced);
    for(const phone of [false,true])for(const view of ['site','dawn']){
      for(let t=0;t<=dawnDuration;t+=.25){
        const {camera,frame}=draw(view,t,phone);
        if(frame&&[1,2].includes(frame.scene))continue;
        assert.ok(group.visible);
        assert.ok(Number.isFinite(wall.material.uniforms.angle.value));
        for(const [dx,y,z] of [[0,15.17,-6.84],[-2.41,6.21,-4.5],[2.41,6.21,-4.5],[0,3.8,-4.5]]){
          const p=new T.Vector3(summit.x+dx,y,z).project(camera);
          assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1,JSON.stringify({p,t,phone,view}));
        }
      }
    }
  }
});
