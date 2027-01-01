import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ridingScene } from '../src/ui/StarRidingStage.js';
import { boardRiding } from '../src/content/StarRiding.js';
import { runnerGripError } from '../src/ui/RunnerRiderFit.js';

test('rider palms follow the handlebar and fingers wrap the physical grip without changing bone lengths',()=>{
  for(const eco of [true,false]){
    const world=ridingScene(new T.Scene(),{eco,reduced:false});
    const limbNames=new Set(['Shoulder','Elbow','wrist','Thigh','Knee','ankle',
      'Gloved finger','Middle phalanx','Distal phalanx','Thumb','Thumb tip']);
    const limbLengths=r=>r.bones.filter(b=>limbNames.has(b.name)).map(b=>b.position.length());
    const lengths=world.riders.map(limbLengths);
    for(const machine of ['yusei-go','blackbird','delta-eagle'])for(const time of [0,1.4]){
      const state=boardRiding(machine);state.distance=time*100;
      world.update(state,time,.016);world.root.updateMatrixWorld(true);
      for(let who=0;who<2;who++){
        const rider=world.riders[who],model=world.runners[who];
        assert.ok(Math.max(...runnerGripError(rider,model))<.001,machine+' palm');
        assert.deepEqual(limbLengths(rider),lengths[who]);
        for(let i=0;i<2;i++){
          const wrist=rider.byName('wrist')[i];
          const axis=new T.Vector3(0,0,1).transformDirection(wrist.matrixWorld);
          const bar=new T.Vector3(1,0,0).transformDirection(model.root.matrixWorld);
          assert.ok(Math.abs(axis.dot(bar))>.999,'fingers span the physical handlebar');
          const grip=model.fit.grips[1-i].clone();model.root.localToWorld(grip);
          for(const base of wrist.children.filter(b=>b.name==='Gloved finger')){
            const middle=base.children.find(b=>b.name==='Middle phalanx');
            const tip=middle.children.find(b=>b.name==='Distal phalanx');
            const length=middle.position.length()/.464;
            const end=tip.localToWorld(new T.Vector3(0,-length*.221,0));
            const relative=end.sub(grip),radial=relative.addScaledVector(bar,-relative.dot(bar)).length();
            assert.ok(radial>.017&&radial<.022,machine+' fingertip '+radial);
          }
        }
      }
    }
    world.dispose();
  }
});
