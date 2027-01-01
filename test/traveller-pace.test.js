import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createTravellerParts,traveller,advanceGait } from '../src/ui/BeaconTraveller.js';
import { support } from '../src/content/StarPace.js';

const speeds=[1.17,1.77,2.52,4.08,4.7,5.7,7.2,8.8,10];
const position=o=>o.getWorldPosition(new T.Vector3());

test('a contact triggers one footfall across frame rates even when motion is reduced',()=>{
  function circuit(hz,speed,reduced){
    const walk={phase:0,weight:0},sounds=[];
    for(let i=1;i<=hz*5;i++){
      if(advanceGait(walk,speed/hz,1/hz,reduced))sounds.push(i/hz);
    }
    const phase=walk.phase,sound=walk.soundPhase;
    assert.ok(sounds.length>=6&&sounds.length<24);
    if(reduced){
      assert.equal(phase,0);
      assert.equal(walk.weight,0);
    }else{
      assert.equal(phase,sound);
      assert.ok(walk.weight>.999);
    }
    // A conveyor, pause, collision, or a discontinuous arrival cannot
    // cause a new footfall, nor leave an old foot crossing pending.
    assert.equal(advanceGait(walk,.18,.064,reduced,true),false);
    assert.equal(advanceGait(walk,.82,0,reduced),false);
    for(let i=0;i<60;i++)assert.equal(advanceGait(walk,0,.02,reduced),false);
    assert.equal(advanceGait(walk,85,.02,reduced),false);
    assert.equal(walk.phase,phase);
    assert.equal(walk.soundPhase,sound);
    assert.equal(walk.weight,0);
    return sounds;
  }
  for(const speed of speeds){
    const base=circuit(120,speed,false);
    for(const hz of [18,30,60]){
      const normal=circuit(hz,speed,false);
      assert.deepEqual(normal,circuit(hz,speed,true));
      assert.equal(normal.length,base.length);
      for(const [i,t] of normal.entries())assert.ok(Math.abs(t-base[i])<=1/hz);
    }
  }
});

test('the heel and toe roll over fixed support points, rising together only at running speed',t=>{
  const actor=traveller(true,0x293d68,createTravellerParts());
  const shoes=actor.root.getObjectsByProperty('name','ankle');
  const wrists=actor.root.getObjectsByProperty('name','wrist');
  let error=0,gap=0;
  for(const speed of speeds){
    const walk={phase:0,weight:1};
    advanceGait(walk,speed/120,1/120);
    const arc=support(walk.step);
    let heel,toe,both=false;
    for(let i=-120;i<=120;i++){
      const angle=Math.PI*i/120;
      walk.phase=angle;
      actor.root.position.z=walk.step*angle/Math.PI;
      actor.update(i/120,walk);
      actor.root.updateMatrixWorld(true);
      for(const shoe of shoes){
        const p=shoe.localToWorld(new T.Vector3(0,-.092,-.077));
        const q=shoe.localToWorld(new T.Vector3(0,-.084044,.199));
        const ball=shoe.localToWorld(new T.Vector3(0,-.092,.1576));
        const lowest=Math.min(p.y,q.y,ball.y);
        assert.ok(lowest>-.001);
        if(shoe===shoes[1]&&Math.abs(angle)<=arc){
          gap=Math.max(gap,lowest);
          if(angle<0){
            heel??=p.z;
            error=Math.max(error,Math.abs(p.z-heel));
          }else{
            toe??=q.z;
            error=Math.max(error,Math.abs(q.z-toe));
          }
        }
      }
      if(shoes.every(o=>position(o).y>.127))both=true;
      if(Math.abs(i)===60){
        const feet=position(shoes[0]).z-position(shoes[1]).z;
        const hands=position(wrists[0]).z-position(wrists[1]).z;
        assert.ok(feet*hands<-.18);
      }
    }
    if(speed>=4)assert.ok(both);
    if(speed<=1.2)assert.ok(!both);
  }
  t.diagnostic('maximum longitudinal drift per contact half '+(1000*error).toFixed(2)+' mm, clearance '+(1000*gap).toFixed(2)+' mm');
  assert.ok(error<.005&&gap<.004);
});

test('all twelve hosts keep the forward shin balanced and their toes planted across both support legs',()=>{
  const parts=createTravellerParts();
  for(let id=0;id<12;id++){
    const actor=traveller(false,0x334883,parts,id%4,id);
    const shoes=actor.root.getObjectsByProperty('name','ankle');
    let start;
    for(let i=0;i<96;i++){
      const phase=Math.PI*(i-24)/48;
      actor.root.position.z=phase/4.2;
      actor.update(i/32,{phase,weight:1});
      const index=i<48?1:0;
      const toe=shoes[index].localToWorld(new T.Vector3(0,-.091,.211));
      if(i%48===0){
        start=toe.z;
        assert.ok(shoes[index].rotation.x>.02&&shoes[1-index].rotation.x<-.02);
      }
      assert.ok(toe.y>-.001&&toe.y<.003);
      assert.ok(Math.abs(toe.z-start)<.001);
    }
  }
});

test('the upper arm blends into the torso while the lower sleeve stays bound to the articulated elbow',()=>{
  const parts=createTravellerParts();
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x334883,parts,id%4,id);
    for(const level of [1,2]){
      const mesh=actor.solo(level);
      const {skinIndex,skinWeight}=mesh.geometry.attributes;
      const armJoints=actor.root.getObjectsByProperty('name','Shoulder');
      for(const arm of armJoints){
        let joined=0;
        for(let i=0;i<skinIndex.count;i++){
          if(skinIndex.getX(i)!==arm.userData.index||skinIndex.getY(i)!==arm.parent.userData.index)continue;
          if(skinWeight.getY(i)>.08)joined++;
        }
        assert.ok(joined>=7,id+' / '+level+' / '+joined);
      }
    }
  }
});

test('an index fingertip follows the spring-loaded deck and clears the housing in both draw directions',()=>{
  const parts=createTravellerParts();
  for(const id of [0,12]){
    const actor=traveller(id===12,0x334883,parts,id%4,id);
    const {freeHand,deck,root}=actor;
    const finger=freeHand.getObjectsByProperty('name','Distal phalanx')[3];
    for(const level of [1,2]){
      const mesh=actor.solo(level);
      const {skinIndex}=mesh.geometry.attributes;
      const tip=[];
      for(let i=0;i<skinIndex.count;i++)if(skinIndex.getX(i)===finger.userData.index)tip.push(i);
      assert.ok(tip.length>=5);
      const held=[];
      actor.update(.57);
      for(let i=0;i<=40;i++){
        const draw=1-Math.abs(20-i)/20;
        actor.duelPose(1,{draw});
        root.updateMatrixWorld(true);
        const point=position(finger);
        if(i<=20)held.push(point);
        else assert.ok(point.distanceTo(held[40-i])<1e-6);
        const vertices=tip.map(index=>deck.worldToLocal(mesh.getVertexPosition(index,new T.Vector3()).applyMatrix4(mesh.matrixWorld)));
        for(const v of vertices){
          if(Math.abs(v.x)>.056||Math.abs(v.y-.009)>.08)continue;
          assert.ok(v.z>(v.y>.042?.060:.075),JSON.stringify({id,level,v}));
        }
        if(i===20){
          assert.ok(deck.position.y>.024);
          assert.ok(vertices.some(v=>Math.abs(v.x)<.015&&v.y>.068&&v.z<.065));
        }
      }
      assert.equal(deck.position.y,.013);
      assert.equal(deck.position.z,0);
    }
  }
});
