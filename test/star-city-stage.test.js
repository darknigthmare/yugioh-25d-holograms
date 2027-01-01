import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { venues,allVenues,distance,accessible,freshCircuit,loadouts } from '../src/content/StarCircuit.js';
import { createCeremony } from '../src/ui/StarCityCeremony.js';
import { pavingMaterial } from '../src/ui/StarCityMetal.js';
import { approach,patrol } from '../src/ui/StarCityWalk.js';

test('eight distinct patrols stay on the platform and stop at interaction range',()=>{
  const paths=new Set();
  for(const v of venues){
    const path=[];
    let prev;
    for(let i=0;i<180;i++){
      const p=patrol(v,i*.1,12);
      assert.ok(distance(v,p)<1.17&&accessible(p));
      if(prev)assert.ok(distance(prev,p)<.16);
      prev=p;
      assert.equal(distance(v,patrol(v,i*.1,3.15)),0);
      path.push([p.x-v.x,p.z-v.z]);
    }
    paths.add(JSON.stringify(path));
  }
  assert.equal(paths.size,8);
});

test('each projection welcomes the player once, stops for dialogue and honours reduced motion',()=>{
  for(const v of venues){
    const actor={root:new T.Group(),update(t,walk,talk,greeting){this.talk=talk;this.greeting=greeting;}};
    const npc={v,actor,marker:new T.Group(),walk:{phase:0,weight:0}};
    const p={x:v.x,z:v.z+2.25};
    const draw=(t,talk=false,reduced=false)=>approach(npc,p,t,.1,talk,talk,reduced);
    draw(1);draw(1.7);
    assert.equal(actor.greeting,1);
    assert.equal(distance(v,actor.root.position),0);
    assert.equal(distance(v,npc.marker.position),0);
    draw(1.8,true);
    assert.ok(actor.talk&&!actor.greeting);
    draw(3.2);
    assert.equal(actor.greeting,0);
    p.z+=9;
    draw(5,false,true);
    assert.equal(distance(v,actor.root.position),0);
    assert.ok(!actor.talk&&!actor.greeting);
  }
});

test('paving shares deterministic pigment, normal and roughness across instanced tiles',()=>{
  const material=pavingMaterial(false),eco=pavingMaterial(true);
  assert.equal(eco.normalMap,null);
  assert.ok(eco.isMeshLambertMaterial&&!eco.roughnessMap);
  assert.equal(eco.map.colorSpace,T.SRGBColorSpace);
  for(const map of [material.map,material.normalMap,material.roughnessMap]){
    assert.equal(map.image.width,128);
    assert.ok(map.generateMipmaps);
    assert.ok(new Set(map.image.data).size>16);
  }
  assert.deepEqual(material.map.image.data,pavingMaterial(false).map.image.data);
});

test('all twelve duellists step clear of the player and keep their markers for every approach',()=>{
  for(const v of allVenues)for(const reduced of [true,false]){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,root=new T.Group(),marker=new T.Group();
      const npc={v,actor:{root,update(){}},marker,walk:{phase:0,weight:0}};
      for(let j=40;j>=-40;j--){
        const p={x:v.x+.1*j*Math.cos(a),z:v.z+.1*j*Math.sin(a)};
        approach(npc,p,(40-j)*.02,.02,false,false,reduced);
        assert.ok(distance(root.position,p)>=1.6399);
        assert.ok(accessible(root.position));
        assert.equal(distance(root.position,marker.position),0);
      }
      approach(npc,v,1.9,.05,true,true,reduced);
      assert.equal(distance(root.position,v),0);
    }
  }
});

function setUp(){
  const state=freshCircuit(),scene=new T.Scene();
  const geometry={box:new T.BoxGeometry(),star:new T.SphereGeometry(1),orb:new T.SphereGeometry(1)};
  state.stars=10;
  state.lastGain=2;
  const ceremony=createCeremony(geometry,state,scene);
  const eye=new T.Vector3(),aim=new T.Vector3();
  function draw(view,index,t,reduced=false,aspect=1.5){
    return ceremony.update(view,venues[index],reduced?0:t,t,reduced,eye,aim,aspect);
  }
  return {...ceremony,state,draw,eye,aim};
}

test('the wrist and the inspected glove equip the four distinct finishes without a reload',()=>{
  const {draw,state,wearable,glove}=setUp();
  const leathers=new Set();
  for(const key of ['classic',...loadouts.map(([deck])=>deck)]){
    state.finish=key;
    draw('glove',null,1);
    for(const obj of [glove,wearable]){
      leathers.add(obj.children[0].material.color.getHex());
      const shown=obj.children.filter(m=>m.visible&&m.name);
      assert.ok(shown.length&&shown.every(m=>m.name===key));
    }
  }
  assert.equal(leathers.size,4);
});

test('only the credited stars fly into place for six qualifications, including the cap and free play',()=>{
  const {draw,state,slots,cup,glove}=setUp();
  const flying=()=>slots.filter(({slot})=>slot.position.z>.34).length;
  for(let i=0;i<6;i++)for(const gained of [2,1,0]){
    state.lastGain=gained;
    assert.equal(draw('film',i,1),false);
    assert.equal(draw('film',i,2.4),true);
    assert.equal(flying(),gained);
    draw('film',i,6);
    assert.equal(flying(),0);
    assert.ok(glove.visible&&!cup.visible);
    draw('film',i,0,true);
    assert.equal(flying(),0);
  }
  draw('film',6,3);
  assert.equal(flying(),0);
  draw('film',7,4);
  assert.ok(cup.visible&&!glove.visible);
  assert.equal(draw('film',undefined,4),false);
  assert.ok(!cup.visible&&!glove.visible);
});

test('a portrait or wide award shot keeps the glove and trophy inside the film bars',()=>{
  const {draw,eye,aim,glove,cup}=setUp();
  for(const aspect of [320/844,390/844,.84,1,1.33,1.58,16/9,2.17]){
    const camera=new T.PerspectiveCamera(aspect<.84?64:51,aspect,.08,230);
    for(const i of [1,7])for(const t of [2.12,2.7,3.2,4,5.5,6.8]){
      draw('film',i,t,false,aspect);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const item=i===7?cup:glove;
      item.updateMatrixWorld();
      item.traverseVisible(m=>{
        if(!m.geometry)return;
        const pos=m.geometry.attributes.position;
        const p=new T.Vector3();
        for(let i=0;i<pos.count;i+=5){
          p.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).project(camera);
          assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<.88,JSON.stringify({p,aspect,t,name:m.name}));
        }
      });
    }
  }
});
test('eye camera faces the walking direction without leaving the stored spot or the UI height limit',async()=>{
  const {eyeCamera,viewControl}=await import('../src/ui/CampaignView.js');
  const control={setAttribute(k,v){this[k]=v;}},root={dataset:{},querySelector:()=>control};
  const eyes=viewControl(root);
  assert.equal(eyes.first,false);
  eyes.turn();
  assert.equal(control['aria-pressed'],'true');
  assert.equal(root.dataset.eyes,'true');
  const p={x:-60,z:50.74},eye=new T.Vector3(),aim=eye.clone();
  for(let i=0;i<32;i++)for(const d of [-1000,-100,0,100,1000]){
    const yaw=i*Math.PI/16;
    eyes.drag(0,d);
    eyeCamera(eye,aim,p,yaw,eyes.pitch);
    assert.deepEqual(eye.toArray(),[p.x,1.69,p.z]);
    const front=aim.sub(eye);
    assert.ok(Math.abs(front.length()-6)<1e-6);
    assert.ok(front.x*-Math.sin(yaw)-front.z*Math.cos(yaw)>2.49);
    assert.equal(Math.sign(front.y),-Math.sign(d)||0);
  }
  eyes.keys(new Set(['home']),.1);
  assert.equal(eyes.pitch,0);
  eyes.keys(new Set(['i']),.1);
  assert.ok(eyes.pitch<0);
  eyes.keys(new Set(['k']),.3);
  assert.ok(eyes.pitch>0);
  eyes.turn();
  assert.equal(eyes.first,false);
  assert.equal(eyes.pitch,0);
  assert.equal(root.dataset.eyes,'false');
  assert.equal(control['aria-pressed'],'false');
});
