import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { WebGLAttributes } from 'three/src/renderers/webgl/WebGLAttributes.js';
import { traveller, createTravellerParts } from '../src/ui/BeaconTraveller.js';
import { crowdBatches } from '../src/ui/StarCityCrowd.js';
import { createCeremony } from '../src/ui/StarCityCeremony.js';
import { freshCircuit, allVenues, duelSites } from '../src/content/StarCircuit.js';
import { posts } from '../src/content/BeaconStory.js';
import { streetMatch, combatPreview } from '../src/content/StarMeetings.js';
import { sparring } from '../src/ui/StarSparring.js';
import { revenge } from '../src/ui/StarRevenge.js';

const idle={phase:0,weight:0};
const stride={phase:1.55,weight:1};

function rematchStage(eco,reduced){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1.6,.08,355);
  const poster=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.Texture()}));
  poster.name='Tournament Deck exhibits';
  scene.add(poster);
  const draw=revenge(scene,eco,reduced);
  return {scene,camera,poster,draw};
}

test('all twelve absent rivals reuse the venue poster, upright and pickable from both sides',()=>{
  const {scene,camera,poster,draw}=rematchStage(false,true);
  const matrix=new T.Matrix4(),normal=new T.Vector3(),caster=new T.Raycaster();
  for(const venue of allVenues)for(const d of [4.85,-4.85]){
    const {x,z,index}=venue;
    camera.position.set(x+(index===7?d:0),3.7,z+(index===7?0:d));
    camera.lookAt(x,2.619,z);
    draw([{venue},{venue}],camera,index);
    const mesh=scene.getObjectByName('Rematch projections');
    assert.ok(mesh.visible);
    assert.equal(mesh.material.map,poster.material.map);
    assert.equal(mesh.material.uniforms.time.value,0);
    assert.equal(mesh.count,1);
    assert.equal(mesh.geometry.index.count,12);
    assert.equal(mesh.geometry.attributes.cardData.getX(0),index);
    mesh.getMatrixAt(0,matrix);
    assert.ok(matrix.determinant()>.99);
    assert.ok(normal.set(0,0,1).transformDirection(matrix).dot(camera.position.clone().sub(new T.Vector3(x,0,z)))>4.8);
    caster.setFromCamera(new T.Vector2(),camera);
    assert.equal(draw.pick(caster.ray),venue);
    const sign=new T.Vector3(x,3.905,z).project(camera);
    caster.setFromCamera(sign,camera);
    assert.equal(draw.pick(caster.ray),venue);
    draw(null,camera,8);
    assert.equal(mesh.visible,false);
    assert.equal(draw.pick(caster.ray),null);
  }
});

test('no rematch draw or click through a wall, close to the camera or in front of the player',()=>{
  const {draw,scene,camera}=rematchStage(true,false);
  const venue=allVenues[0];
  const center=new T.Vector3(venue.x,2.6,venue.z);
  function frame(x,z,player,look=center,v=venue){
    camera.position.set(x,3.4,z);
    camera.lookAt(look);
    draw([{venue:v}],camera,5,.3,player);
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(),camera);
    return draw.pick(ray.ray);
  }
  assert.equal(frame(0,6),null);
  assert.equal(frame(0,30),null);
  assert.equal(frame(0,12,null,new T.Vector3(0,2,24)),null);
  assert.equal(frame(0,11,{x:0,z:2}),null);
  const hall=allVenues[3];
  assert.equal(frame(-13,10,null,new T.Vector3(hall.x,2.6,hall.z),hall),null);
  assert.equal(scene.children.length,1);
  assert.equal(frame(0,11,{x:0,z:7}),venue);
  assert.equal(scene.children.length,2);
  assert.equal(frame(0,11,{x:0,z:2}),null);
  assert.equal(scene.getObjectByName('Rematch projections').visible,false);
});

function streetAttack(index,target){
  const match=streetMatch(index);
  const {attacker,defenders,field}=match;
  const {result}=combatPreview(match,target);
  return {x:-23,z:-4,angle:Math.PI/2,duel:{attacker,defender:defenders[target],field,result}};
}

test('street attacks keep the printed faces in the clear half of both layouts',()=>{
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone();
  const camera=new T.PerspectiveCamera(),stage=sparring(scene,false,false);
  const attack=streetAttack(2,0);
  stage.draw({...attack,duel:null},eye,aim,camera,390,844,0);
  assert.equal(scene.children.length,0);
  for(const [w,h,side] of [[320,612,false],[390,844,false],[742,390,true],[830,632,false],[1200,750,true]]){
    camera.fov=w/h<.84?65:57;
    for(const t of [0,.48,.84,1.08,1.23,1.39,2.45]){
      stage.draw(attack,eye,aim,camera,w,h,t);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const {attacker,defender,field}=attack.duel;
      for(const c of [attacker,defender,field]){
        const mesh=scene.getObjectByName('Sparring · '+c.id);
        const pos=mesh.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          const point=mesh.localToWorld(new T.Vector3().fromBufferAttribute(pos,i)).project(camera);
          assert.ok(point.x>-1&&point.x<(side?.06:1));
          assert.ok(point.y<1&&point.y>(side?-1:.14));
        }
      }
    }
  }
  stage.draw(null);
  assert.equal(scene.children.length,0);
  assert.equal(camera.view.enabled,false);
  stage.close();
});

test('reduced street projections show the engine outcome immediately and dispose each distinct scan once',()=>{
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone();
  const camera=new T.PerspectiveCamera(),stage=sparring(scene,true,true);
  for(let i=0;i<12;i++)for(const target of [0,1]){
    const attack=streetAttack(i,target),{attacker,defender,field,result}=attack.duel;
    stage.draw(attack,eye,aim,camera,390,844,0);
    const models=scene.getObjectsByProperty('isMesh',true).filter(m=>m.material.uniforms?.art);
    assert.equal(models.length,field?3:2);
    assert.equal(scene.getObjectsByProperty('isPoints',true).length,0);
    assert.equal(models[0].material.uniforms.lost.value,Number(result.attackerDestroyed));
    assert.equal(models[1].material.uniforms.lost.value,Number(result.defenderDestroyed));
    const maps=new Set(models.map(m=>m.material.map));
    assert.equal(maps.size,new Set([attacker,defender,field].filter(Boolean).map(c=>c.src)).size);
    let disposed=0;
    for(const map of maps)map.addEventListener('dispose',()=>disposed++);
    stage.draw(attack,eye,aim,camera,960,530,2);
    assert.equal(disposed,0);
    stage.close();
    assert.equal(disposed,maps.size);
  }
});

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
  const portrait=frame(3),near=frame(7),far=frame(16);
  assert.equal(portrait.contacts,1);
  assert.ok(portrait.calls<=22&&portrait.triangles<50000);
  assert.equal(near.contacts,1);
  assert.equal(far.contacts,1);
  assert.ok(near.calls<=22&&near.triangles<50000);
  assert.ok(far.calls<=14&&far.triangles<11000);
  assert.deepEqual(frame(55),{calls:0,triangles:0,contacts:0});
  assert.deepEqual(frame(-7),{calls:0,triangles:0,contacts:0});
  assert.deepEqual(frame(7),near);
  assert.deepEqual(frame(3),portrait);
});

test('both campaigns upload only visible pose bytes after creation or a context restore',t=>{
  for(const venues of [duelSites,posts])for(const eco of [false,true]){
    const scene=new T.Scene(),parts=createTravellerParts();
    const people=[{x:0,z:10},...venues].map(({x,z,host},i)=>{
      const tint=new T.Color(0x33518c),role=host??Math.max(0,i-1);
      const actor=traveller(!i,tint,parts,role%4,role);
      actor.root.position.set(x,.075,z);
      actor.update(0,idle,false);
      scene.add(actor.root);
      return {actor,tint};
    });
    const draw=crowdBatches(scene,parts,people,null,eco);
    const camera=new T.PerspectiveCamera(57,1.6,.08,355);
    const meshes=scene.children.filter(m=>m.isInstancedMesh);
    // Let Three consume the ranges as for a real frame, counting its WebGL
    // calls without relying on a GPU or a browser-specific timer.
    let bytes=0;
    const gl={
      createBuffer(){return {};},bindBuffer(){},
      bufferData(target,array){bytes+=array.byteLength;},
      bufferSubData(target,offset,array,start=0,count=array.length){
        assert.equal(offset,0);
        assert.equal(start,0);
        bytes+=count*array.BYTES_PER_ELEMENT;
      }
    };
    const frame=(gpu,z,level=0)=>{
      camera.position.set(0,3.8,z);
      camera.lookAt(0,2.25,8);
      draw(camera,level);
      bytes=0;
      let full=0,used=0;
      for(const m of meshes)if(m.visible){
        for(const attr of [m.instanceMatrix,m.instanceColor]){
          full+=attr.array.byteLength;
          used+=m.count*attr.itemSize*attr.array.BYTES_PER_ELEMENT;
          gpu.update(attr,gl.ARRAY_BUFFER);
        }
      }
      return {bytes,used,full};
    };
    const gpu=WebGLAttributes(gl);
    const initial=frame(gpu,15.1);
    assert.equal(initial.bytes,initial.full);
    const stable=frame(gpu,15.1);
    assert.equal(stable.bytes,stable.used);
    assert.ok(stable.bytes>0&&stable.bytes<stable.full*.3);
    t.diagnostic([venues===duelSites?'city':'islands',eco?'eco':'standard',stable.bytes+'/'+stable.full,'bytes'].join(' '));
    for(const [z,level] of [[38,3],[15.1,0]]){
      frame(gpu,z,level);
      const pose=frame(gpu,z,level);
      assert.equal(pose.bytes,pose.used);
    }
    const restored=WebGLAttributes(gl);
    assert.deepEqual(frame(restored,15.1),initial);
    assert.deepEqual(frame(restored,15.1),stable);
  }
});

test('the three fitted patterns share one material and only replace the close standard silhouettes',()=>{
  for(const eco of [false,true]){
    const parts=createTravellerParts(),scene=new T.Scene();
    const people=Array.from({length:2},(_,i)=>{
      const tint=new T.Color(i?0x794922:0x385eb4);
      const actor=traveller(!!i,tint,parts,i);
      actor.root.position.x=i-.5;
      actor.update(i,idle,false);
      scene.add(actor.root);
      return {actor,tint};
    });
    const draw=crowdBatches(scene,parts,people,null,eco);
    const camera=new T.PerspectiveCamera(54,1,.08,128);
    const cut=scene.children.filter(m=>m.isInstancedMesh&&m.geometry.attributes.finish);
    assert.equal(cut.length,eco?0:3);
    if(!eco)assert.equal(new Set(cut.map(m=>m.material)).size,1);
    for(const o of cut){
      for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    }
    for(const [z,level] of [[3,0],[3,3],[8,0],[35,0],[3,1]]){
      camera.position.set(0,1.3,z);
      draw(camera,level);
      const counts=cut.map(m=>m.count).sort((a,b)=>a-b);
      assert.deepEqual(counts,eco?[]:z===3&&level<3?[2,8,8]:[0,0,0]);
    }
  }
});
