import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ridingScene } from '../src/ui/StarRidingStage.js';
import { boardRiding,ridingMachines,ridingStep,ridingPoint } from '../src/content/StarRiding.js';
import { duelRunner } from '../src/ui/StarDuelRunner.js';

test('all four inspection views frame every chassis in both qualities without changing driving or campaign state',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),world=ridingScene(scene,{eco,reduced:true}),eye=new T.Vector3(),aim=eye.clone();
    for(const entry of ridingMachines){
      const state=boardRiding(entry.id);state.inspection=true;state.paused=true;state.travel=105;state.speed=22;
      world.update(state,0,0,0);
      assert.equal(world.runners[1].root.visible,false);
      assert.equal(world.runners[0].materials.shell.fog,false);
      assert.equal(world.riders[0].actor.material.fog,false);
      assert.equal(world.court({},0,entry.id).site.altitude,128+ridingPoint(18,0).y);
      assert.ok(state.measurement.length>0&&state.measurement.height>0&&state.measurement.width>0);
      const box=new T.Box3();world.runners[0].root.traverse(o=>{
        if(!o.isMesh)return;
        for(let node=o;node;node=node.parent)if(!node.visible)return;
        box.expandByObject(o);
      });
      assert.ok(box.max.y-world.root.position.y<8,entry.id+' skin bounds counted world altitude twice');
      for(let view=0;view<4;view++)for(const aspect of [.39,1.77]){
        state.inspectionView=view;const lens=world.camera(eye,aim,state,aspect);
        assert.ok([...eye,...aim,lens.fov].every(Number.isFinite),entry.id);
        assert.ok(eye.distanceTo(aim)<=90.00001,entry.id+' inspection exceeded the city fog distance');
        const camera=new T.PerspectiveCamera(lens.fov,aspect,.08,355);camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld(true);
        for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
          const point=new T.Vector3(x,y,z).project(camera);
          assert.ok(Math.abs(point.x)<1.07&&Math.abs(point.y)<1.07,entry.id+' outside inspection view '+view);
        }
      }
      const parked=structuredClone(state);ridingStep(state,.1,new Set(['w','d']));assert.deepEqual(state,parked);
      state.inspection=false;world.update(state,0,0,0);assert.equal(world.runners[1].root.visible,true);
      assert.equal(world.runners[0].materials.shell.fog,true);
      assert.equal(world.riders[0].actor.material.fog,true);
      assert.equal(state.travel,105);assert.equal(state.speed,22);
    }
    world.dispose();assert.equal(scene.children.length,0);
  }
});

test('observed Blackbird road wings fold upward and the Yusei Go fairings preserve the three published dimensions',()=>{
  for(const eco of [true,false]){
    const bird=duelRunner('blackbird',{eco});
    const wings=bird.root.children.filter(o=>o.name==='Blackbird folded wing');
    assert.equal(wings.length,2);assert.ok(wings.every(o=>Math.abs(o.rotation.z)===Math.PI/2));
    assert.ok(bird.dimensions.width<1.3);assert.ok(bird.dimensions.height>1.7);
    bird.dispose();
    const yusei=duelRunner('yusei-go',{eco});
    assert.ok(yusei.root.children.some(o=>o.isMesh&&o.material===yusei.materials.pearl));
    assert.ok(Math.abs(yusei.dimensions.length-2.7)<1e-6);assert.ok(Math.abs(yusei.dimensions.height-1.95)<1e-6);
    assert.equal(yusei.wheels[1].position.z-yusei.wheels[0].position.z,2.05);
    yusei.dispose();
  }
});
