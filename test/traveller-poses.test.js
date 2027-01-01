import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { traveller,createTravellerParts } from '../src/ui/BeaconTraveller.js';
import { leather } from '../src/ui/TravellerSkin.js';
import { crowdBatches } from '../src/ui/StarCityCrowd.js';
import { campaignResources } from '../src/ui/CampaignResources.js';
import { passers } from '../src/ui/StarPassers.js';
import { stands } from '../src/ui/StarCityPromenades.js';
import { fitOut } from '../src/ui/StarPassenger.js';

const idle={phase:0,weight:0};
const position=o=>o.getWorldPosition(new T.Vector3());

test('three resolutions fit all twelve rivals and the player, with a single immutable pattern per outfit',t=>{
  const parts=createTravellerParts();
  const triangles=[0,0,0];
  let bytes=0;
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x3371b3,parts,id%4,id);
    actor.update(1,idle,true);
    const rig=actor.surface(0).skeleton;
    assert.equal(rig.bones.length,64);
    let previous=0;
    for(const level of [0,1,2]){
      const mesh=actor.surface(level),g=mesh.geometry;
      assert.equal(mesh.skeleton,rig);
      assert.equal(mesh.material,actor.material);
      const n=g.index.count/3;
      assert.ok(n>previous&&n<[1200,6000,24000][level],String(n));
      triangles[level]+=n;
      previous=n;
      const {position,normal,uv,skinIndex,skinWeight}=g.attributes;
      assert.equal(normal.normalized,true);
      assert.equal(uv.isFloat16BufferAttribute,true);
      assert.ok(g.index.array.every(i=>i<position.count));
      bytes+=g.index.array.byteLength;
      for(const a of Object.values(g.attributes)){
        bytes+=a.array.byteLength;
        assert.equal(a.count,position.count);
        assert.ok(a.array.every(Number.isFinite));
      }
      assert.ok(skinIndex.array.every(j=>j<rig.bones.length));
      for(let j=0;j<position.count;j++){
        assert.equal(skinWeight.getX(j)+skinWeight.getY(j),1);
        assert.ok(Number.isFinite(uv.getX(j))&&Number.isFinite(uv.getY(j)));
      }
    }
    const host=traveller(id===12,0x3371b3,parts,id%4,id);
    assert.equal(host.surface(1).geometry,actor.surface(1).geometry);
    assert.notEqual(host.surface(1).skeleton,rig);
    assert.notEqual(host.material,actor.material);
  }
  assert.equal(parts.patterns.size,39);
  assert.ok(bytes<9*1024*1024,String(bytes));
  t.diagnostic('39 indexed patterns · '+bytes+' bytes · '+triangles.join(' / ')+' triangles');
});

test('both hands reach the Deck and issue an order without shifting the bays, then retract on exit',()=>{
  const parts=createTravellerParts();
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x3371b3,parts,id%4,id);
    const {bays,deck,root,freeHand,material:{userData:controls}}=actor;
    const span=()=>position(bays[0]).distanceTo(position(bays[4]));
    const hand=()=>freeHand.getObjectsByProperty('name','Distal phalanx')
      .map(o=>o.localToWorld(new T.Vector3(0,-.014,0)));
    actor.update(.51,idle);
    const folded=span(),rest=hand();
    assert.equal(controls.consoleLight.value.x,0);
    const settings={lp:12850,occupied:[1,4],active:3};
    actor.duelPose(1,settings);
    assert.ok(span()>.424);
    assert.ok(folded<span()*.2);
    assert.equal(controls.life.value,12850);
    assert.equal(controls.consoleLight.value.x,1);
    assert.deepEqual([...controls.pads.value],[0,1,0,2,1]);
    const deployed=bays.map(position);
    for(let i=1;i<5;i++){
      const extent=deployed[i].x-deployed[i-1].x;
      assert.ok((id===12?extent:-extent)>.098);
    }
    actor.duelPose(1,{...settings,draw:1});
    root.updateMatrixWorld(true);
    const index=deck.worldToLocal(hand()[3]);
    assert.ok(Math.abs(index.x)<.036&&index.y>.04&&index.y<.088&&index.z>.057&&index.z<.099,JSON.stringify(index));
    assert.deepEqual(bays.map(position),deployed);
    actor.duelPose(1,{...settings,order:1});
    const tips=hand();
    assert.ok(tips.slice(0,3).every(p=>tips[3].z>p.z+.029));
    assert.deepEqual(bays.map(position),deployed);
    const head=root.getObjectByName('head'),standing=position(head);
    const ankle=root.getObjectByName('ankle'),foot=position(ankle);
    actor.duelPose(1,{...settings,hit:1});
    assert.ok(position(head).z<standing.z-.091);
    assert.ok(position(ankle).distanceTo(foot)<.001);
    assert.ok(span()>.424);
    assert.equal(controls.life.value,12850);
    assert.deepEqual([...controls.pads.value],[0,1,0,2,1]);
    actor.update(.51,idle);
    assert.equal(span(),folded);
    assert.equal(controls.consoleLight.value.x,0);
    assert.deepEqual(hand(),rest);
    assert.deepEqual([...controls.pads.value],[0,0,0,0,0]);
    actor.duelPose(1,{...settings,lp:0});
    assert.equal(controls.life.value,0);
    assert.deepEqual(bays.map(position),deployed);
  }
});

test('each stride plants one foot and clears the toe, speech and gaze freeze with the clock',()=>{
  for(const player of [false,true]){
    const actor=traveller(player,0x334883,createTravellerParts(),2,6);
    const feet=actor.root.getObjectsByProperty('name','ankle');
    for(let i=0;i<80;i++){
      actor.update(i/30,{phase:Math.PI*i/40,weight:1});
      const soles=feet.map(o=>o.localToWorld(new T.Vector3(0,-.091,.211)).y);
      assert.ok(Math.min(...soles)>=-.002&&Math.min(...soles)<.008,JSON.stringify(soles));
    }
    const expression=t=>{
      actor.update(t,idle,true);
      return [...actor.material.userData.look.value,...actor.root.getObjectByName('Speech light').scale];
    };
    const a=expression(.4);
    assert.notDeepEqual(expression(3).slice(0,2),a.slice(0,2));
    assert.deepEqual(expression(.4),a);
  }
});

test('all waiting gestures ease in and out, leave both feet still and respect reduced motion',()=>{
  const parts=createTravellerParts(),still=createTravellerParts({reduced:true});
  const poses=new Set();
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x394857,parts,id%4,id);
    const reduced=traveller(id===12,0x394857,still,id%4,id);
    const snapshot=()=>{
      const {lids,look}=reduced.material.userData;
      return [...reduced.body.getObjectByName('head').quaternion,...reduced.freeHand.quaternion,
        ...reduced.console.quaternion,...lids.value,...look.value];
    };
    reduced.update(.31);
    const portrait=snapshot();
    reduced.update(13.71);
    assert.deepEqual(snapshot(),portrait);
    assert.ok(reduced.material.userData.lids.value.toArray().every(f=>f>.95));
    const ankles=actor.root.getObjectsByProperty('name','ankle');
    const arms=['Shoulder','Elbow','wrist'].flatMap(name=>actor.root.getObjectsByProperty('name',name));
    arms.push(actor.console);
    const previous=arms.map(o=>o.quaternion.clone());
    const {lids}=actor.material.userData;
    let openness=0,least=1,raise=-Infinity,readable=-1;
    for(let i=0;i<242;i++){
      actor.update(i/30);
      openness=Math.max(openness,lids.value.x);
      least=Math.min(least,lids.value.x);
      for(const [j,o] of arms.entries()){
        if(i)assert.ok(previous[j].angleTo(o.quaternion)<.161,id+' '+o.name+' '+i);
        previous[j].copy(o.quaternion);
      }
      for(const o of ankles)assert.ok(Math.abs(position(o).y-.093*actor.body.scale.y)<.001);
      raise=Math.max(raise,position(actor.leftWrist).y+position(actor.freeHand).y);
      if(id===0||id===4||id===12){
        const dial=id===12?actor.leftWrist.parent:actor.console;
        const local=id===12?new T.Vector3(-1,0,0):new T.Vector3(0,0,1);
        const n=dial.localToWorld(local).sub(position(dial)).normalize();
        const v=position(actor.body.getObjectByName('head')).sub(position(dial)).normalize();
        readable=Math.max(readable,n.dot(v));
      }
    }
    assert.ok(least<.14&&openness>.93);
    if(id===0||id===4||id===12)assert.ok(readable>.8,String(readable));
    poses.add(raise.toFixed(5));
  }
  assert.equal(poses.size,13);
});

test('a command, draw and recoil have distinct expressions, with a reproducible neutral pose on exit',()=>{
  const parts=createTravellerParts();
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x3371b3,parts,id%4,id);
    const {look,lids,voice,strain}=actor.material.userData;
    const jaw=actor.body.getObjectByName('Speech light');
    const image=()=>[...voice.value,...lids.value,...look.value,...strain.value,...jaw.position,...jaw.scale];
    actor.update(.47);
    const neutral=image();
    actor.duelPose(1);
    const watch=look.value.y;
    actor.duelPose(1,{draw:1});
    assert.ok(look.value.y<watch-.052);
    assert.equal(voice.value.y,0);
    const draw=image();
    actor.duelPose(1,{order:1});
    assert.equal(strain.value.x,1);
    assert.equal(voice.value.y,1);
    assert.ok(jaw.position.y<.006);
    const command=image();
    actor.duelPose(1,{hit:1});
    assert.equal(strain.value.y,1);
    assert.ok(lids.value.toArray().every(f=>f>.012&&f<.11));
    assert.ok(voice.value.y>0&&voice.value.y<.5);
    const hit=image();
    actor.duelPose(1,{hit:1,order:1,draw:1});
    assert.deepEqual(image(),hit);
    actor.duelPose(1,{order:1});
    assert.deepEqual(image(),command);
    actor.duelPose(1,{draw:1});
    assert.deepEqual(image(),draw);
    actor.duelPose(0);
    assert.deepEqual(image(),neutral);
  }
});

test('the portrait palm and each phalanx share a continuous two-sided seam, in bare skin and gloves',()=>{
  const parts=createTravellerParts();
  for(const id of [0,12]){
    const actor=traveller(id===12,0x3371b3,parts,0,id);
    const {geometry:g,skeleton}=actor.surface(2);
    const {position,uv,skinIndex}=g.attributes;
    const hand=new Set(),edges=new Map();
    const names=['wrist','Gloved finger','Middle phalanx','Distal phalanx'];
    for(let i=0;i<position.count;i++){
      const joint=skeleton.bones[skinIndex.getX(i)];
      if(names.includes(joint.name)&&uv.getX(i)>3.5)hand.add(i);
    }
    assert.ok(hand.size>900);
    for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
      const a=g.index.array[i+j],b=g.index.array[i+(j+1)%3];
      if(!hand.has(a)||!hand.has(b))continue;
      const key=Math.min(a,b)*position.count+Math.max(a,b);
      const pair=edges.get(key)??{n:0,winding:0,a,b};
      pair.n++;pair.winding+=a>b?1:-1;
      edges.set(key,pair);
    }
    for(const {a,b,n,winding} of edges.values()){
      // The wrist ends in the sleeve and the terminal ring closes at the fingertip.
      if(n===1&&[a,b].every(i=>uv.getY(i)>.99||uv.getY(i)<-.11))continue;
      assert.equal(n,2);
      assert.equal(winding,0);
    }
  }
});

test('the split tails of the coat track opposite steps without moving the belt or leaking state on replay',()=>{
  const parts=createTravellerParts();
  const actor=traveller(true,0x394857,parts);
  const {geometry:g}=actor.cloth;
  const {position:p,normal}=g.attributes;
  const stride=parts.tailcoat.parameters.widthSegments+1;
  const a=p.count-stride/2-1,b=a+1,source=parts.tailcoat.attributes.position;
  assert.equal(source.getX(a),-source.getX(b));
  // There must never be triangles bridging the two leaves of the vent.
  for(let i=0;i<g.index.count;i+=3){
    const edges=Array.from(g.index.array.slice(i,i+3),j=>j%stride);
    assert.ok(!edges.includes(stride/2)||!edges.includes(stride/2-1));
  }
  const cycle=phase=>{
    actor.update(1,{phase,weight:1});
    assert.ok(normal.array.every(Number.isFinite));
    assert.deepEqual(p.array.slice(0,3*stride),source.array.slice(0,3*stride));
    return p.getY(a)-p.getY(b);
  };
  const step=cycle(1.61);
  assert.ok(step*cycle(1.61+Math.PI)<0);
  assert.equal(step,cycle(1.61));
});

test('a shared bone texture is released only once per context, even with two hidden detail levels',()=>{
  const parts=createTravellerParts(),actor=traveller(true,0x345689,parts);
  const scene=new T.Scene(),domElement=new EventTarget();
  scene.add(actor.root);
  const close=campaignResources({
    domElement,dispose(){},getContext:()=>({isContextLost:()=>true})
  },scene);
  const draw=crowdBatches(scene,parts,[{actor}],null,false);
  const camera=new T.PerspectiveCamera(54,1,.08,128);
  for(const z of [3,7,17,50]){
    camera.position.set(0,1,z);draw(camera);
    assert.equal(actor.surfaces.filter(o=>o.visible).length,z===50?0:1);
  }
  const skeleton=actor.surface(0).skeleton;
  let released=0;
  const dispose=skeleton.dispose.bind(skeleton);
  skeleton.dispose=()=>{released++;dispose();};
  for(let i=0;i<2;i++){
    skeleton.computeBoneTexture();
    assert.ok(skeleton.boneTexture);
    if(!i)domElement.dispatchEvent(new Event('webglcontextlost'));
    else close();
    assert.equal(released,i+1);
    assert.equal(skeleton.boneTexture,null);
  }
  close();
  assert.equal(released,2);
});

test('a cached pose is reused in reflections, recomputed on the next frame and skipped off screen',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,128);
  const parts=createTravellerParts(),actor=traveller(true,0x345689,parts);
  scene.add(actor.root);
  const draw=crowdBatches(scene,parts,[{actor}],null,false);
  camera.position.set(0,1.3,6.45);
  actor.update(.21,idle);
  const joint=actor.freeHand;
  const step=joint.updateMatrixWorld.bind(joint);
  let visits=0;
  joint.updateMatrixWorld=force=>{visits++;step(force);};
  draw(camera);
  const first=joint.matrixWorld.clone();
  scene.updateMatrixWorld();
  scene.updateMatrixWorld();
  assert.equal(visits,1);
  assert.equal(actor.surface(2).visible,true);
  actor.root.position.x=.5;
  actor.update(.41,idle);
  draw(camera);
  assert.equal(visits,2);
  assert.notDeepEqual(joint.matrixWorld,first);
  camera.position.z=63;
  actor.update(.62,idle);
  draw(camera);
  scene.updateMatrixWorld();
  assert.equal(visits,2);
  camera.position.z=6.45;
  draw(camera,2);
  assert.equal(visits,3);
  assert.equal(actor.surface(1).visible,true);
  assert.equal(actor.surface(2).visible,false);
});

test('the island coat leaves the city star bracelet at home',()=>{
  const city=traveller(true,0x345689,createTravellerParts());
  const island=traveller(true,0x345689,createTravellerParts({stars:false}));
  const hasCuff=actor=>{
    const paint=actor.surface(2).geometry.attributes.pigment;
    for(let i=0;i<paint.count;i++)if(paint.getW(i)===leather)return true;
    return false;
  };
  assert.equal(hasCuff(city),true);
  assert.equal(hasCuff(island),false);
  assert.equal(island.bays.length,5);
});

test('raised station passengers use the platform elevation for culling and pause between steps',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1.8,.1,80);
  const y=68.76;
  const stage=passers(scene,false,{routes:[{x:3,z:0,endX:5,endZ:1,y}]});
  camera.position.set(0,1,8);
  const frame=(t,reduced=false)=>{
    stage(t,camera,{x:0,z:4},'walk',reduced);
    return scene.children.find(o=>o.visible);
  };
  assert.equal(frame(0),undefined);
  camera.position.y=y+1;
  const batch=frame(1,true);
  assert.equal(batch.count,1);
  assert.ok(Math.abs(batch.instanceMatrix.array[13]-y)<1e-5);
  const frozen=batch.geometry.attributes.pace.array.slice();
  assert.deepEqual(frame(4,true).geometry.attributes.pace.array,frozen);
  assert.notDeepEqual(frame(.31).geometry.attributes.pace.array,frozen);
});

test('the two grandstands share three audience draws per district and the seated passenger fits inside the cabin budget',()=>{
  for(const eco of [true,false]){
    const root=new T.Group();
    const draw=stands(()=>{},()=>{},-120,eco,root);
    draw(.5);
    assert.equal(root.children.length,3);
    assert.equal(new Set(root.children.map(o=>o.material)).size,1);
    const spectators=root.children.reduce((sum,o)=>sum+o.count,0);
    assert.ok(spectators>20&&spectators<=64,String(spectators));
    for(const o of root.children){
      assert.ok(o.isInstancedMesh);
      assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    }
    draw(.51,new T.Vector3(-62,4,0));
    assert.ok(root.children.every(o=>!o.visible));
    draw(.52,new T.Vector3(-136,4,-8));
    assert.ok(root.children.every(o=>o.visible));
    const empty=fitOut(eco,{value:0}),occupied=fitOut(eco,{value:0},true);
    assert.ok(occupied.geometry.index.count>empty.geometry.index.count);
    assert.ok(occupied.geometry.index.count/3<7900);
    assert.ok(occupied.geometry.attributes.finish.array.every(Number.isFinite));
  }
});

test('the console swivel stays centred on the elbow saddle through folds, orders, draws and recoil',()=>{
  const parts=createTravellerParts();
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x3371b3,parts,id%4,id);
    actor.root.position.set(-16,.42,7);
    actor.root.rotation.y=.63;
    const hub=actor.console;
    const forearm=hub.parent;
    for(const level of [1,2]){
      const mesh=actor.solo(level);
      const {position:bind,skinIndex}=mesh.geometry.attributes;
      const anchor=[];
      for(let i=0;i<bind.count;i++){
        if(skinIndex.getX(i)!==forearm.userData.index)continue;
        if(Math.abs(bind.getY(i)-hub.userData.origin.y)<1e-6)anchor.push(i);
      }
      assert.ok(anchor.length>=6);
      for(const [ready,cue] of [[0,{}],[.53,{}],[1,{draw:1}],[1,{order:1}],[1,{hit:1}]]){
        actor.update(.51,idle);
        actor.duelPose(ready,cue);
        actor.root.updateMatrixWorld(true);
        const pivot=position(hub);
        const centroid=new T.Vector3();
        for(const i of anchor){
          const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
          assert.ok(p.distanceTo(pivot)<.066);
          centroid.add(p);
        }
        assert.ok(centroid.divideScalar(anchor.length).distanceTo(pivot)<1e-5);
      }
    }
  }
});

test('standalone tabletop actors share their patterns and select one animated surface without crowd batches',()=>{
  const parts=createTravellerParts({compact:true});
  for(let id=0;id<13;id++){
    const actor=traveller(id===12,0x445682,parts,id%4,id);
    const other=traveller(id===12,0x445682,parts,id%4,id);
    const visible=()=>{
      const objects=[];
      actor.root.traverseVisible(o=>{if(o.isMesh)objects.push(o);});
      return objects;
    };
    const body=actor.solo();
    assert.deepEqual(visible(),[body]);
    assert.ok(body.geometry.index.count<6000*3);
    const second=other.solo();
    assert.equal(body.geometry,second.geometry);
    assert.notEqual(body.skeleton,second.skeleton);
    const compact=actor.solo(1,{tails:true});
    assert.equal(compact,body);
    assert.equal(visible().length,actor.flowing?2:1);
    actor.update(1,idle);
    actor.duelPose(1,{lp:4300,occupied:[2],active:2,draw:.7});
    assert.equal(actor.material.userData.life.value,4300);
    assert.notEqual(other.material.userData.life.value,4300);
    if(actor.flowing){
      assert.ok(actor.cloth.geometry.index.count/3<=192);
      const {position,normal}=actor.cloth.geometry.attributes;
      const rest=position.array.slice();
      actor.update(1.7,{phase:1.55,weight:1});
      assert.notDeepEqual(position.array,rest);
      assert.ok(normal.array.every(Number.isFinite));
    }
    const portrait=actor.solo(2,{pins:true,shadow:true});
    const close=visible();
    assert.ok(close.includes(portrait)&&close.includes(actor.shade)&&!close.includes(body));
    assert.ok(close.some(o=>o.name==='Clasp'));
    const far=actor.solo(0);
    assert.deepEqual(visible(),[far]);
    assert.equal(far.skeleton,body.skeleton);
  }
});
