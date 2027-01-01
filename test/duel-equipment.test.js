import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {traveller,createTravellerParts} from '../src/ui/BeaconTraveller.js';
import {duelEquipment,equipmentProfile,readDuelEquipment,saveDuelEquipment,duelEquipmentKey} from '../src/content/DuelEquipment.js';
import {releaseDistrict} from '../src/ui/CampaignResources.js';

const place=o=>o.getWorldPosition(new T.Vector3());
const hand=a=>a.freeHand.getObjectsByProperty('name','Distal phalanx').map(o=>o.localToWorld(new T.Vector3(0,-.014,0)));

test('only catalogued equipment can be selected and a blocked device store leaves a usable default',()=>{
  const storage=new Map(),win={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  assert.equal(duelEquipment.length,12);
  assert.equal(equipmentProfile('prototype').foldable,false);
  assert.equal(equipmentProfile('sevens').zones,3);
  assert.equal(equipmentProfile('go-rush').zones,3);
  assert.equal(new Set(duelEquipment.map(p=>p.id)).size,duelEquipment.length);
  assert.equal(readDuelEquipment(win),'battle-city');
  for(const entry of duelEquipment){
    assert.ok(Object.isFrozen(entry));
    assert.equal(saveDuelEquipment(win,entry.id),true);
    assert.equal(storage.get(duelEquipmentKey),entry.id);
    assert.equal(readDuelEquipment(win),entry.id);
  }
  assert.equal(saveDuelEquipment(win,'invisible-disk'),false);
  assert.equal(equipmentProfile('invisible-disk'),null);
  storage.set(duelEquipmentKey,'invisible-disk');
  assert.equal(readDuelEquipment(win),'battle-city');
  const blocked={get localStorage(){throw new Error('Denied');}};
  assert.equal(saveDuelEquipment(blocked,'academy'),false);
  assert.equal(readDuelEquipment(blocked),'battle-city');
});

test('twelve accessories keep all three detail levels indexed, finite and within one actor draw',t=>{
  const report=[];
  for(const equipment of duelEquipment){
    const parts=createTravellerParts({equipment:equipment.id});
    const actor=traveller(true,0x3371b3,parts);
    const sizes=[];
    for(let level=0;level<3;level++){
      const mesh=actor.surface(level),g=mesh.geometry;
      assert.equal(mesh.skeleton.bones.length,64);
      assert.equal(mesh.material,actor.material);
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
      for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
      assert.ok(g.attributes.skinIndex.array.every(j=>j<64));
      for(let i=0;i<g.attributes.position.count;i++){
        assert.equal(g.attributes.skinWeight.getX(i)+g.attributes.skinWeight.getY(i),1);
      }
      assert.ok(g.index.count/3<=[1400,6000,24000][level]);
      sizes.push(g.index.count/3);
    }
    actor.solo(2);
    assert.equal(actor.surfaces.filter(m=>m.visible).length,1);
    report.push(equipment.id+' '+sizes.join('/'));
  }
  t.diagnostic(report.join(' · '));
});

test('the left arm wears every selected disk, the right hand draws at its live packet, and the glove stays right',()=>{
  for(const profile of duelEquipment){
    const actor=traveller(true,0x3371b3,createTravellerParts({equipment:profile.id}));
    actor.solo(1);
    actor.update(.51);
    assert.equal(actor.equipment,profile.id);
    assert.equal(actor.console.parent,actor.equipmentWrist.parent);
    assert.equal(actor.equipmentWrist,actor.leftWrist);
    assert.notEqual(actor.starWrist,actor.leftWrist);
    assert.equal(actor.starWrist,actor.freeHand);
    actor.duelPose(1,{lp:4000,occupied:[1,3],draw:1});
    actor.root.updateMatrixWorld(true);
    const p=actor.deck.worldToLocal(hand(actor)[3]);
    assert.ok(Math.abs(p.x)<.036&&p.y>.04&&p.y<.088&&p.z>.057&&p.z<.099,profile.id+' '+JSON.stringify(p));
    const bounds=actor.bays.map(place);
    if(profile.id==='prototype'){
      for(const i of [0,1,3,4])assert.ok(bounds[i].distanceTo(bounds[2])>.145,profile.id);
    }else assert.ok(bounds[4].x<bounds[0].x-.4,profile.id);
    assert.equal(actor.material.userData.life.value,4000);
    assert.deepEqual([...actor.material.userData.pads.value],[0,1,0,1,0]);
    actor.duelPose(1,{lp:12000,occupied:[],order:1});
    assert.equal(actor.material.userData.life.value,12000);
  }
});

test('changing equipment migrates legacy hardware, reuses fitted meshes and exposes every allocated mesh to cleanup',()=>{
  const parts=createTravellerParts(),actor=traveller(true,0x3371b3,parts);
  actor.solo(2);
  actor.update(.43);
  const head=place(actor.root.getObjectByName('head'));
  const rig=actor.surface(2).skeleton,bindings=rig.boneInverses.slice(0,56).map(m=>m.clone());
  assert.equal(actor.equipment,'legacy');
  assert.notEqual(actor.console.parent,actor.leftWrist.parent);
  for(const profile of duelEquipment){
    assert.equal(actor.setEquipment(profile.id),true);
    assert.equal(actor.console.parent,actor.leftWrist.parent);
    assert.deepEqual(rig.boneInverses.slice(0,56),bindings);
    actor.update(.43);
    actor.duelPose(1,{draw:1});
    actor.root.updateMatrixWorld(true);
    const p=actor.deck.worldToLocal(hand(actor)[3]);
    assert.ok(Math.abs(p.x)<.036&&p.y>.04&&p.y<.088&&p.z>.057&&p.z<.099,profile.id+' '+JSON.stringify(p));
    assert.equal(actor.surfaces.filter(m=>m.visible).length,1);
  }
  actor.update(.43);
  assert.ok(place(actor.root.getObjectByName('head')).distanceTo(head)<.001);
  actor.setEquipment('prototype');
  actor.update(.43);
  assert.equal(actor.bays[0].parent.position.y,-.012);
  actor.setEquipment('battle-city');
  actor.update(.43);
  assert.equal(actor.bays[0].parent.position.y,.018);
  assert.equal(actor.bays[0].parent.position.z,0);
  const first=actor.surface(2);
  actor.setEquipment('chaos');
  actor.setEquipment('battle-city');
  assert.equal(actor.surface(2),first);
  const count=parts.patterns.size;
  assert.equal(actor.setEquipment('unknown'),false);
  assert.equal(actor.equipment,'battle-city');
  assert.equal(parts.patterns.size,count);
  let released=0,meshes=0;
  actor.root.traverse(o=>{if(o.isSkinnedMesh){meshes++;o.geometry.addEventListener('dispose',()=>released++);}});
  assert.equal(meshes,duelEquipment.length+1);
  releaseDistrict(new T.Scene().add(actor.root),actor.root);
  assert.equal(released,meshes);
});

test('Battle City and Academy trays fold into two rigid banks and deploy without scaling the physical cards',()=>{
  for(const equipment of ['battle-city','academy']){
    const actor=traveller(true,0x3371b3,createTravellerParts({equipment}));
    actor.solo(1);actor.update(0);actor.duelPose(0);
    const wing=actor.bays[0].parent;
    const folded=actor.bays[0].position.distanceTo(actor.bays[4].position);
    assert.ok(wing.scale.equals(new T.Vector3(1,1,1)));
    const matrices=[];
    for(let i=0;i<=40;i++){
      actor.duelPose(i/40);actor.root.updateMatrixWorld(true);
      assert.ok(wing.scale.equals(new T.Vector3(1,1,1)));
      for(const bay of actor.bays){
        assert.ok(bay.scale.equals(new T.Vector3(1,1,1)));
        assert.ok(bay.matrixWorld.elements.every(Number.isFinite));
      }
      matrices.push(actor.bays.map(b=>b.position.toArray()));
    }
    const opened=actor.bays[0].position.distanceTo(actor.bays[4].position);
    assert.ok(opened>.5&&folded<.13,equipment+' '+folded+'/'+opened);
    for(let i=39;i>=0;i--){
      actor.duelPose(i/40);
      assert.deepEqual(actor.bays.map(b=>b.position.toArray()),matrices[i]);
    }
    assert.equal(actor.deck.parent,actor.console);
  }
});
