import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ridingMachines,runnerProfile,boardRiding,ridingStep,ridingLaneLimit } from '../src/content/StarRiding.js';
import { runnerFamilies } from '../src/content/StarRidingCatalogue.js';
import { duelRunner } from '../src/ui/StarDuelRunner.js';
import { ridingScene } from '../src/ui/StarRidingStage.js';
import { runnerGripError } from '../src/ui/RunnerRiderFit.js';

test('the bounded inventory distinguishes canonical vehicles, shared liveries and estimated dimensions',()=>{
  assert.equal(ridingMachines.length,88);
  assert.equal(new Set(ridingMachines.map(m=>m.id)).size,88);
  for(const p of ridingMachines){
    assert.ok(p.reference.startsWith('https://yugipedia.com/wiki/'));
    assert.ok(p.owner&&p.note&&p.name&&p.series&&runnerFamilies[p.family]);
    assert.ok(p.length>1&&p.width>0&&p.seat>0);
    assert.equal(p.visualStatus,'reconstruction');
    assert.equal(boardRiding(p.id).machine,p.id);
  }
  assert.equal(ridingMachines.some(m=>m.id==='phoenix-whirlwind'),false);
  assert.equal(runnerProfile('unknown').id,'yusei-go');
  assert.equal(runnerProfile('monoceros-andre').family,runnerProfile('monoceros-breo').family);
  assert.equal(runnerProfile('valhallander-halldor').family,runnerProfile('valhallander-dragan').family);
});

test('every runner constructs valid geometry in both qualities and Yusei Go matches published length and wheelbase',()=>{
  const outlines=new Set();
  for(const eco of [true,false])for(const p of ridingMachines){
    const model=duelRunner(p.id,{eco});let triangles=0,signature='';
    model.root.updateMatrixWorld(true);
    model.root.traverse(o=>{
      if(!o.geometry)return;
      const {position,normal}=o.geometry.attributes;
      assert.ok([...position.array,...normal.array].every(Number.isFinite),p.id);
      assert.ok(!o.geometry.index||[...o.geometry.index.array].every(i=>i<position.count),p.id);
      triangles+=(o.geometry.index?.count||position.count)/3;
      let sample=0;for(let i=0;i<position.count;i++)sample+=(i%31+1)*(position.getX(i)+position.getY(i)*3+position.getZ(i)*7);
      signature+=position.count+':'+sample.toFixed(5)+'|';
    });
    assert.ok(triangles>900&&triangles<60000,p.id+' '+triangles);
    if(eco)outlines.add(signature);
    if(p.id==='yusei-go'){
      const bounds=new T.Box3().setFromObject(model.root);
      assert.ok(Math.abs(bounds.max.z-bounds.min.z-2.7)<1e-6);
      assert.ok(Math.abs(bounds.max.y-1.95)<1e-6);
      assert.ok(Math.abs(bounds.min.y)<1e-6);
      assert.equal(model.wheels[1].position.z-model.wheels[0].position.z,2.05);
    }
    model.dispose();
  }
  assert.ok(outlines.size>=44,'distinct documented families require distinct outlines');
});

test('Ren first machine uses its own monochrome shell and keeps undocumented future geometry absent',()=>{
  const profile=runnerProfile('ren-first');
  assert.equal(profile.monochrome,true);
  assert.equal(profile.visualReference.nativeColoursKnown,false);
  assert.equal(profile.visualReference.spatialFidelity1to1Certified,false);
  assert.match(profile.visualReference.sourceUrl,/Ren_rescues_Sora\.png$/);
  assert.equal(ridingMachines.some(p=>p.id==='ren-future'),false);
  const runner=duelRunner(profile.id);
  for(const material of Object.values(runner.materials)){
    assert.ok(Math.abs(material.color.r-material.color.g)<1e-8);
    assert.ok(Math.abs(material.color.r-material.color.b)<1e-8);
  }
  assert.equal(runner.wheels.length,2);
  runner.dispose();
});

test('all chassis keep the human hands on controls, clear eye lines and fit in the road after a live switch',()=>{
  const eye=new T.Vector3(),aim=eye.clone();
  for(const eco of [true,false]){
    const scene=new T.Scene(),world=ridingScene(scene,{eco,reduced:eco});
    for(const p of ridingMachines)for(const distance of [0,143,309]){
      const state=boardRiding(p.id);state.distance=distance;state.first=true;state.lane=4.1;
      world.update(state,0,0,0);world.camera(eye,aim,state,.39);scene.updateMatrixWorld(true);
      assert.equal(world.runners[0].profile.id,p.id);
      assert.ok(Math.abs(state.lane)<=ridingLaneLimit(p.id));
      assert.ok(world.riders.every(r=>r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))),p.id);
      assert.ok(Math.max(...runnerGripError(world.riders[0],world.runners[0]))<.025,p.id);
      assert.ok(world.riders[1].actor.root.visible&&!world.riders[0].actor.root.visible,p.id);
      if(p.id==='yusei-go'){
        const centre=world.helmets[0].getWorldPosition(new T.Vector3()),sample=new T.Vector3();
        let clearance=Infinity;
        world.runners[0].root.children.filter(o=>o.isMesh&&o.name==='shell chassis').forEach(o=>{
          for(let i=0;i<o.geometry.attributes.position.count;i++){
            sample.fromBufferAttribute(o.geometry.attributes.position,i);o.localToWorld(sample);
            clearance=Math.min(clearance,sample.distanceTo(centre));
          }
        });
        assert.ok(clearance>.185,'rear hoop must clear the fitted helmet');
      }
      const meshes=[];
      world.runners.forEach(m=>m.root.traverse(o=>{
        if(!o.isMesh||o.material.transparent)return;
        for(let node=o;node;node=node.parent)if(!node.visible)return;
        meshes.push(o);
      }));
      const hit=new T.Raycaster(eye,aim.clone().sub(eye).normalize(),0,3).intersectObjects(meshes,false);
      assert.equal(hit.length,0,p.id+' cockpit obstructed');
      state.first=false;world.update(state,0,0,0);world.camera(eye,aim,state,1.77);
      assert.ok(world.riders.every(r=>r.actor.root.visible));
      assert.ok(world.runners.every(m=>m.wheels.every(w=>w.visible)));
    }
    world.dispose();world.dispose();assert.equal(scene.children.length,0);
  }
});

test('large vehicles retain their own road margins and changing chassis never creates a campaign result',()=>{
  for(const p of ridingMachines){
    const state=boardRiding(p.id);
    for(let i=0;i<900;i++)ridingStep(state,1/30,new Set(['w','d']));
    assert.ok(state.lane<=ridingLaneLimit(p.id));
    assert.ok(state.lane+p.width/2<5.5);
    assert.equal(Object.hasOwn(state,'stars'),false);assert.equal(Object.hasOwn(state,'history'),false);
  }
});
