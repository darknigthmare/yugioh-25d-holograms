import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { traveller, createTravellerParts } from '../src/ui/BeaconTraveller.js';
import { crowdBatches } from '../src/ui/StarCityCrowd.js';
import { createCeremony } from '../src/ui/StarCityCeremony.js';
import { freshCircuit } from '../src/content/StarCircuit.js';

const idle={phase:0,weight:0};
const stride={phase:1.55,weight:1};

test('the five-slot console folds while walking and stays opposite the ceremonial glove',()=>{
  const parts=createTravellerParts();
  const actor=traveller(true,0x325485,parts);
  const scene=new T.Scene(),state=freshCircuit();
  const {wearable,update}=createCeremony({box:parts.block,star:parts.cone,orb:parts.orb},state,scene);
  wearable.scale.setScalar(.141);
  wearable.rotation.set(0,-Math.PI/2,0);
  wearable.position.set(-.095,-.038,0);
  actor.leftWrist.add(wearable);
  scene.add(actor.root);
  const console=actor.root.getObjectByName('Duel console');
  const hinge=console.getObjectByName('Folding deck');
  const slots=console.getObjectsByProperty('name','Vacant bay');
  assert.equal(slots.length,5);
  assert.notEqual(console.parent,actor.leftWrist.parent);
  const draw=crowdBatches(scene,parts,[{actor,tint:new T.Color(0x325485)}],wearable,false);
  const camera=new T.PerspectiveCamera(54,1,.08,128);
  camera.position.set(0,1.1,4);
  actor.update(1,idle,false);
  const open=hinge.rotation.z;
  for(const [i,finish] of ['classic','ritual-balance','link-exchange'].entries()){
    state.finish=finish;
    update('walk',null,i,i,false,new T.Vector3(),new T.Vector3(),1);
    actor.update(i,stride,false);
    draw(camera);
    assert.ok(hinge.rotation.z<open);
    const gauntlet=new T.Box3().setFromObject(wearable);
    const device=new T.Box3().setFromObject(console);
    assert.ok(!device.intersectsBox(gauntlet));
    const insignia=wearable.children.filter(m=>m.visible&&m.name);
    assert.ok(insignia.length&&insignia.every(m=>m.name===finish));
  }
  for(const rank of [0,1,2,3]){
    const npc=traveller(false,0x445583,parts,rank);
    assert.equal(npc.root.getObjectByName('Duel console').parent,npc.leftWrist.parent);
  }
});

test('the cloth moves below the collar, freezes with the clock and leaves the shared pattern intact',()=>{
  const parts=createTravellerParts();
  const actor=traveller(true,0x253924,parts);
  const source=parts.cloak.attributes.position;
  const pattern=source.array.slice();
  const cloak=actor.root.getObjectByName('Pleated mantle');
  const pos=cloak.geometry.attributes.position;
  const collar=3*(parts.cloak.parameters.widthSegments+1);
  actor.update(1,idle,false);
  const first=pos.array.slice(),version=pos.version;
  actor.update(1,idle,false);
  assert.equal(pos.version,version);
  actor.update(1.7,stride,false);
  assert.notDeepEqual(first,pos.array);
  assert.deepEqual(first.slice(0,collar),pos.array.slice(0,collar));
  assert.deepEqual(source.array,pattern);
  actor.update(1,idle,false);
  assert.deepEqual(first,pos.array);
  cloak.visible=false;
  actor.update(2,stride,false);
  assert.deepEqual(first,pos.array);
});

test('the hero and the twelve venues have distinct helmet shapes even with a shared cloth colour',()=>{
  const parts=createTravellerParts();
  const silhouettes=new Set(), enamels=new Set();
  for(let i=0;i<13;i++){
    const {root,update}=traveller(i===12,0x325485,parts,i%4,i);
    update(i===12?0:i,idle,false);
    assert.ok(root.getObjectsByProperty('name','visor').every(eye=>eye.scale.y>.012));
    const head=root.getObjectByName('head');
    const brooch=root.getObjectByName('Tournament brooch');
    const enamel=brooch.getObjectByName('Enamel');
    enamels.add(enamel.material.color.getHex());
    const shapes=head.children.filter(o=>o.isMesh&&!o.userData.detail)
      .map(o=>[o.geometry.id,...o.position,...o.scale,...o.quaternion]);
    silhouettes.add(JSON.stringify(shapes));
    assert.equal(root.getObjectsByProperty('name','Vacant bay').length,5);
  }
  assert.equal(silhouettes.size,13);
  assert.equal(enamels.size,13);
});

test('a bow keeps both feet planted, and dialogue gestures pause and replay with the campaign clock',()=>{
  const parts=createTravellerParts();
  const {root,update}=traveller(false,0x335278,parts,3,7);
  const feet=root.getObjectsByProperty('name','ankle');
  const hands=root.getObjectsByProperty('name','Gloved finger');
  const head=root.getObjectByName('head');
  const mouth=head.getObjectByName('Speech light');
  const positions=items=>items.map(o=>o.getWorldPosition(new T.Vector3()).toArray());
  const snapshot=()=>[...positions(hands),...head.quaternion,...mouth.scale];
  update(1,idle,false);
  const grounded=positions(feet),rest=positions([head]);
  assert.equal(mouth.visible,false);
  update(1,idle,false,1);
  assert.deepEqual(positions(feet),grounded);
  assert.notDeepEqual(positions([head]),rest);
  update(1,idle,true);
  const dialogue=snapshot(), fingers=positions(hands), pulse=mouth.scale.clone();
  assert.equal(mouth.visible,true);
  update(1,idle,true);
  assert.deepEqual(snapshot(),dialogue);
  update(2.5,idle,true);
  assert.notDeepEqual(positions(hands),fingers);
  assert.notDeepEqual(mouth.scale,pulse);
  update(1,idle,true);
  assert.deepEqual(snapshot(),dialogue);
});

test('eight duelists share instances, trim distant equipment and leave no shadow outside the frustum',()=>{
  const parts=createTravellerParts(),scene=new T.Scene();
  const people=Array.from({length:8},(_,i)=>{
    const tint=new T.Color(0x4984c1);
    const actor=traveller(!i,tint,parts,i%4,i);
    actor.root.position.x=(i-3.5)*.8;
    actor.update(.2,idle,false);
    scene.add(actor.root);
    return {actor,tint};
  });
  const draw=crowdBatches(scene,parts,people,null,false);
  const camera=new T.PerspectiveCamera(70,1.5,.1,120);
  function frame(z){
    camera.position.set(0,1,z);
    draw(camera);
    let calls=0,triangles=0,contacts=0;
    scene.traverseVisible(o=>{
      if(!o.isMesh||!camera.layers.test(o.layers))return;
      calls++;
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
      if(o.material===parts.contact)contacts++;
      if(o.isInstancedMesh)assert.ok(o.count<=o.instanceMatrix.count);
    });
    return {calls,triangles,contacts};
  }
  const near=frame(7),far=frame(16);
  assert.equal(near.contacts,1);
  assert.equal(far.contacts,1);
  assert.ok(near.calls<=22&&near.triangles<50000);
  assert.ok(far.calls<=14&&far.triangles<11000);
  assert.deepEqual(frame(55),{calls:0,triangles:0,contacts:0});
  assert.deepEqual(frame(-7),{calls:0,triangles:0,contacts:0});
  assert.deepEqual(frame(7),near);
});
