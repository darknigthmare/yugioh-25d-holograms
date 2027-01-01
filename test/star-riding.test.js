import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { boardRiding,ridingCircuit,ridingPoint,ridingStep,ridingTelemetry } from '../src/content/StarRiding.js';
import { duelRunner } from '../src/ui/StarDuelRunner.js';
import { ridingScene } from '../src/ui/StarRidingStage.js';

test('riding follows a closed continuous circuit with independent coordinates and bounded controls',()=>{
  const {length}=ridingCircuit;
  for(let d=-length;d<=length*2;d+=.65)for(const lane of [-4.1,-2,0,2,4.1]){
    const p=ridingPoint(d,lane),next=ridingPoint(d+.001,lane),wrapped=ridingPoint(d+length,lane);
    assert.ok(Object.values(p).every(Number.isFinite));
    assert.ok(Math.hypot(p.x-next.x,p.y-next.y,p.z-next.z)<.0016);
    assert.ok(Math.hypot(p.x-wrapped.x,p.y-wrapped.y,p.z-wrapped.z)<1e-10);
    assert.ok(Math.abs(p.dx*p.dx+p.dz*p.dz-1)<1e-12);
  }
  const p=boardRiding('invalid'),keys=new Set(['w','d']);
  const initial=structuredClone(p);
  for(let i=0;i<12000;i++)ridingStep(p,1/60,keys);
  assert.ok(p.speed<=42&&p.speed>41);assert.equal(p.lane,4.1);
  assert.ok(p.distance>=0&&p.distance<length);assert.ok(p.travel>length*15);
  assert.equal(p.machine,'yusei-go');assert.deepEqual(initial,boardRiding());
  keys.clear();keys.add('s');for(let i=0;i<600;i++)ridingStep(p,1/60,keys);
  assert.equal(p.speed,0);
  const stopped=structuredClone(p);p.paused=true;ridingStep(p,1,keys);assert.deepEqual(p,{...stopped,paused:true});
  assert.equal(ridingTelemetry(p).speed,0);
});

test('riding is independent of frame rate and brakes override cruise and accelerator',()=>{
  const a=boardRiding(),b=boardRiding();a.cruise=b.cruise=true;
  for(let i=0;i<1800;i++)ridingStep(a,1/60,new Set(['w']),{steer:.12});
  for(let i=0;i<900;i++)ridingStep(b,1/30,new Set(['w']),{steer:.12});
  assert.ok(Math.abs(a.travel-b.travel)<1e-8);assert.ok(Math.abs(a.speed-b.speed)<1e-8);assert.ok(Math.abs(a.lane-b.lane)<1e-8);
  const before=a.speed;ridingStep(a,.1,new Set(['w','s']));assert.ok(a.speed<before);
  const snapshot=structuredClone(a);ridingStep(a,NaN);ridingStep(a,-1);assert.deepEqual(a,snapshot);
  const safe=boardRiding();ridingStep(safe,Infinity);assert.deepEqual(safe,boardRiding());
});

test('both D-Wheels are distinct closed finite meshes with five physical card trays',()=>{
  const totals=[];
  for(const eco of [true,false])for(const id of ['yusei-go','wheel-of-fortune']){
    const bike=duelRunner(id,{eco});assert.equal(bike.wheels.length,id==='yusei-go'?2:1);
    let triangles=0;
    bike.root.traverse(o=>{
      if(!o.geometry)return;
      const {position,normal}=o.geometry.attributes;
      assert.ok([...position.array,...normal.array].every(Number.isFinite));
      triangles+=(o.geometry.index?.count||position.count)/3;
      assert.ok(position.count>0);
    });
    assert.ok(triangles>1000&&triangles<16000);totals.push(triangles);
    bike.animate(10,.12);assert.ok(bike.wheels.every(w=>w.rotation.x>0));assert.equal(bike.root.rotation.z,.12);
    const seen=new Set(),disposed=new Set();
    bike.root.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.addEventListener('dispose',()=>disposed.add(o.geometry));}});
    bike.dispose();bike.dispose();assert.equal(disposed.size,seen.size);
  }
  assert.equal(new Set(totals).size,4);
});

test('riding cameras, riders and native Duel frame keep the same transform on every bend',()=>{
  for(const eco of [false,true]){
    const scene=new T.Scene(),world=ridingScene(scene,{eco,reduced:eco}),eye=new T.Vector3(),aim=eye.clone();
    const gantries=world.root.children.filter(o=>o.name==='Track gantry support');
    assert.equal(gantries.length,2);
    for(let d=0;d<ridingCircuit.length;d+=.3)for(const lane of [-4.1,0,4.1]){
      const p=ridingPoint(d,lane);
      for(const post of gantries)assert.ok(Math.hypot(p.x-post.position.x,p.z-post.position.z)>1.05);
    }
    const source={riding:true,title:'Exhibition'};
    for(let i=0;i<480;i++){
      const result=world.court(source,i*.31,'wheel-of-fortune');
      if(i%120===0){
        const ahead=world.court(source,i*.31,'wheel-of-fortune',8);
        assert.deepEqual(ahead.state,result.state);
        assert.ok(Math.hypot(ahead.site.x-result.site.x,ahead.site.z-result.site.z)>7.5);
        const p=ridingPoint(result.state.distance+8,(result.state.lane+result.state.rivalLane)*.5);
        assert.ok(Math.hypot(ahead.site.x-p.x,ahead.site.z-p.z)<1e-10);
      }
      assert.equal(source.altitude,undefined);
      world.update(result.state,i*.31,.016,i%2);
      world.root.updateMatrixWorld(true);
      assert.equal(world.root.visible,true);
      assert.ok(world.riders.every(r=>r.bones.length===64));
      assert.ok(world.riders.every(r=>r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))));
      for(const first of [false,true])for(const aspect of [.39,.742,1.77]){
        result.state.first=first;const lens=world.camera(eye,aim,result.state,aspect);
        assert.ok([...eye,...aim,lens.fov].every(Number.isFinite));assert.ok(eye.distanceTo(aim)>1);
      }
      const a=world.runners[0].root.position,b=world.runners[1].root.position;
      assert.ok(a.distanceTo(b)>4.4&&a.distanceTo(b)<4.7);
      assert.ok(Math.abs(result.site.altitude-128)<.1);
      if(eco)assert.equal(result.state.distance,18);
    }
    world.hide();assert.equal(world.root.visible,false);
    const owned=new Set(),disposed=new Map();
    world.root.traverse(o=>{
      if(o.geometry)owned.add(o.geometry);
      if(o.material)owned.add(o.material);
      if(o.skeleton)owned.add(o.skeleton);
    });
    for(const obj of owned){const close=obj.dispose;obj.dispose=function(){disposed.set(obj,(disposed.get(obj)||0)+1);return close.call(this);};}
    world.dispose();world.dispose();assert.equal(scene.children.length,0);
    assert.equal(disposed.size,owned.size);assert.ok([...disposed.values()].every(n=>n===1));
  }
});

test('the first-person eye follows the rider and clears both cockpit sight lines at rest',()=>{
  for(const eco of [true,false])for(const machine of ['yusei-go','wheel-of-fortune']){
    const scene=new T.Scene(),world=ridingScene(scene,{eco}),p=boardRiding(machine),eye=new T.Vector3(),aim=eye.clone();
    p.first=true;world.update(p,0,0,0);world.camera(eye,aim,p,390/820);scene.updateMatrixWorld(true);
    const own=world.runners.findIndex(m=>m.profile.id===machine),other=1-own;
    assert.equal(world.riders[own].actor.root.visible,false);
    assert.equal(world.riders[other].actor.root.visible,true);
    assert.ok(world.runners[other].wheels.every(w=>w.visible));
    const expected=new T.Vector3(0,.081,.149);world.riders[own].byName('head')[0].localToWorld(expected);
    assert.ok(expected.distanceTo(eye)<1e-10);
    const meshes=[];
    world.runners.forEach(m=>m.root.traverse(o=>{
      if(!o.isMesh)return;
      for(let node=o;node;node=node.parent)if(!node.visible)return;
      meshes.push(o);
    }));
    const ray=new T.Raycaster(eye,aim.clone().sub(eye).normalize(),0,3);
    assert.deepEqual(ray.intersectObjects(meshes,false),[]);
    p.first=false;world.update(p,0,0,0);world.camera(eye,aim,p,390/820);
    assert.ok(world.riders.every(r=>r.actor.root.visible));
    assert.ok(world.runners.every(m=>m.wheels.every(w=>w.visible)));
    world.dispose();
  }
});
