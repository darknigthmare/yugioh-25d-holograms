import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { campaignResources,sizeBuffer,renderWorld } from '../src/ui/CampaignResources.js';
import { crowdBatches } from '../src/ui/StarCityCrowd.js';
import { createTravellerParts,traveller } from '../src/ui/BeaconTraveller.js';
import { billboards } from '../src/ui/StarBillboards.js';
import { encounterStage } from '../src/ui/CampaignEncounter.js';
import { posts } from '../src/content/BeaconStory.js';

test('the campaign counts shadows and only reuses world matrices after a completed mirror',()=>{
  for(const reflected of [true,false])for(const fail of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera();
    const mirror={metrics:{width:reflected?124:0}};
    const info={autoReset:true,calls:42,reset(){this.calls=0;}};
    const renderer={info,render(s,c){
      assert.equal(c,camera);
      assert.equal(s,scene);
      assert.equal(s.matrixWorldAutoUpdate,!reflected);
      assert.equal(info.calls,0);
      info.calls+=5;
      if(info.autoReset)info.reset();
      info.calls+=10;
      if(fail)throw new Error('render failed');
    }};
    const run=()=>renderWorld(renderer,scene,camera,mirror);
    if(fail)assert.throws(run,/render failed/);else run();
    assert.equal(info.calls,15);
    assert.equal(info.autoReset,true);
    assert.equal(scene.matrixWorldAutoUpdate,true);
  }
});

function context(){
  const domElement=new EventTarget();
  let lost=false;
  return {
    domElement,disposed:0,losses:0,
    getContext:()=>({isContextLost:()=>lost}),
    dispose(){this.disposed++;},
    forceContextLoss(){this.losses++;this.lose();},
    lose(){lost=true;domElement.dispatchEvent(new Event('webglcontextlost'));},
    restore(){lost=false;domElement.dispatchEvent(new Event('webglcontextrestored'));}
  };
}

test('adaptive and photo resizing write one viewport, ignoring redundant observer notifications',()=>{
  let w=3840,h=2160,ratio=.46;
  const writes=[];
  const renderer={
    getSize:v=>v.set(w,h),getPixelRatio:()=>ratio,
    setDrawingBufferSize(...args){[w,h,ratio]=args;writes.push(args);}
  };
  for(const size of [[3840,2160,.46],[512,256,1.55],[512,256,1.55],[512,256,2.4],[512,256,1.55],[256,512,1.55]])
    sizeBuffer(renderer,...size);
  assert.deepEqual(writes,[[512,256,1.55],[512,256,2.4],[512,256,1.55],[256,512,1.55]]);
});

test('each lost context releases hidden and visible LOD batches, shared resources and both shadow targets once',()=>{
  const renderer=context(),scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,128);
  const parts=createTravellerParts(),actor=traveller(true,0x325485,parts);
  scene.add(actor.root);
  const draw=crowdBatches(scene,parts,[{actor,tint:new T.Color(0x325485)}],null,false);
  const light=new T.DirectionalLight();
  scene.add(light);
  const map=new T.CanvasTexture({width:1024,height:512}),normal=new T.DataTexture();
  const paint=new T.MeshStandardMaterial({map,bumpMap:map,metalnessMap:map,normalMap:normal});
  scene.add(new T.Mesh(parts.orb,[paint,paint]));
  const mirror={releases:0,dispose(){this.releases++;}};
  const sky={releases:0,dispose(){this.releases++;}};
  const close=campaignResources(renderer,scene,mirror,sky);
  const batches=scene.children.filter(m=>m.isInstancedMesh);
  const visible=[];
  for(const z of [4,24,4]){
    camera.position.set(0,1.1,z);
    actor.update(1,{phase:0,weight:0},false);
    draw(camera);
    assert.ok(batches.some(b=>!b.visible));
    visible.push(batches.filter(b=>b.visible).map(b=>b.id));
    const shadow=light.shadow;
    shadow.map=new T.WebGLRenderTarget();
    shadow.mapPass=new T.WebGLRenderTarget();
    const resources=new Set([parts.orb,map,normal,paint,shadow.map,shadow.mapPass,...batches]);
    for(const b of batches){resources.add(b.geometry);resources.add(b.material);}
    const releases=new Map();
    function release({target}){releases.set(target,(releases.get(target)||0)+1);}
    for(const r of resources)r.addEventListener('dispose',release);
    renderer.lose();
    assert.equal(shadow.map,null);
    assert.equal(shadow.mapPass,null);
    assert.equal(releases.size,resources.size);
    for(const n of releases.values())assert.equal(n,1);
    for(const r of resources)r.removeEventListener('dispose',release);
    assert.equal(map.image.width,1024);
    assert.equal(renderer.disposed,0);
    renderer.restore();
  }
  assert.ok(visible.every(batch=>batch.length>0));
  assert.notDeepEqual(visible[0],visible[1]);
  assert.deepEqual(visible[0],visible[2]);
  close();
  close();
  renderer.lose();
  assert.equal(renderer.disposed,1);
  assert.equal(renderer.losses,1);
  assert.equal(mirror.releases,4);
  assert.equal(sky.releases,4);
  assert.deepEqual(map.image,{width:1,height:1});
});

test('decoding posters and both Duel projections survive a restore, then pending callbacks stop on stage exit',()=>{
  const renderer=context(),scene=new T.Scene(),images=[],calls=[];
  const before=globalThis.Image,doc=globalThis.document;
  globalThis.Image=class {constructor(){images.push(this);}};
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(img){calls.push(img);}})})};
  try{
    billboards({scene,add(){},addLabel(){},eco:true});
    const posters=[...images];
    const atlas=scene.getObjectByName('Tournament Deck exhibits').material.map;
    assert.ok(posters.length>2);
    const fight=encounterStage(scene,true);
    const roles=[0,1].map(()=>({root:new T.Group(),update(){}}));
    fight.draw(posts[0],posts[0].id,2.4,1.5,...roles,new T.Vector3(),new T.Vector3());
    const maps=[];
    scene.traverse(o=>{if(o.material?.map&&o.material.map!==atlas)maps.push(o.material.map);});
    const cards=images.slice(posters.length);
    assert.equal(cards.length,2);
    const close=campaignResources(renderer,scene,null);
    posters[0].onload();
    cards[0].onload();
    renderer.lose();
    posters[1].onload();
    renderer.restore();
    cards[1].onload();
    assert.deepEqual(calls,posters.slice(0,2));
    assert.deepEqual(maps.map(m=>m.image),cards);
    assert.equal(atlas.image.width,512);
    renderer.lose();
    fight.dispose();
    close();
    assert.equal(renderer.losses,0);
    assert.equal(posters[2].onload,null);
    assert.equal(posters[2].onerror,null);
    assert.equal(atlas.image.width,1);
  }finally{
    if(before)globalThis.Image=before;else delete globalThis.Image;
    if(doc)globalThis.document=doc;else delete globalThis.document;
  }
});
