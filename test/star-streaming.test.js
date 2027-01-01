import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cityStreaming } from '../src/ui/StarStreaming.js';
import { campaignResources,districtBytes,onExhibitClose,releaseDistrict } from '../src/ui/CampaignResources.js';
import { visibleBatches } from '../src/ui/StarArchitecture.js';
import { aquaticStadium } from '../src/ui/StarAquarium.js';
import { aquarium } from '../src/content/StarAquarium.js';
import { museumGallery } from '../src/ui/StarMuseum.js';
import { schools } from '../src/content/StarWalkways.js';
import { trainingCourt } from '../src/ui/StarArcades.js';
import { stationHall } from '../src/ui/StarStationHall.js';
import { stationPosition } from '../src/content/StarStation.js';
import { shopPrints } from '../src/ui/StarShopPrints.js';
import { shelfLayout } from '../src/content/StarShop.js';
import { PRODUCTS,packagePrint } from '../src/sealed/Products.js';

function setup(t,settings={},eco=true){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,355);
  const stream=cityStreaming(scene,eco,settings);
  const area=id=>stream.report().regions.find(a=>a.id===id);
  const mounted=()=>stream.report().regions.filter(a=>a.state==='active').map(a=>a.id).sort();
  t.after(()=>stream.dispose());
  return {scene,stream,camera,area,mounted,eco};
}
function triangle(root){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([1,0,0,0,1,0,0,0,1],3));
  root.add(new T.Mesh(geometry,new T.MeshBasicMaterial()));
  return root;
}

test('zones activate on demand and expire in the background without another frame',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let now=0;
  const advance=ms=>{now+=ms;t.mock.timers.tick(ms);};
  const {scene,stream,area}=setup(t,{clock:()=>now,timeout:80,budget:40});
  const first=stream.area(scene,'first',triangle),second=stream.area(scene,'second',triangle);
  assert.equal(scene.children.length,0);
  const firstRoom=first();
  first(false);
  stream.finish();
  assert.equal(stream.report().warm,36);
  advance(50);
  assert.equal(first(),firstRoom);
  advance(50);
  assert.equal(firstRoom.parent,scene);
  first(false);
  const secondRoom=second();
  stream.finish();
  assert.deepEqual([stream.report().active,stream.report().warm],[36,36]);
  advance(20);
  second(false);
  stream.finish();
  assert.equal(firstRoom.parent,null);
  assert.equal(secondRoom.parent,scene);
  assert.equal(area('first').state,'cold');
  advance(79);
  assert.equal(secondRoom.parent,scene);
  advance(1);
  assert.equal(secondRoom.parent,null);
  assert.notEqual(first(),firstRoom);
  assert.equal(area('first').loads,2);
  assert.equal(stream.report().evictions,2);
});

test('outdoor cells use the final lens, reflection coverage, adaptive detail and a hysteresis margin',t=>{
  const {scene,camera,stream,area}=setup(t);
  const use=stream.area(scene,'island',triangle,{center:[0,0,-12],radius:1.75,range:15,margin:4});
  function frame(hidden=false,level=0,mirror=false){
    stream.view(camera,hidden,level,mirror);
    const got=use(true,camera.position);
    stream.finish();
    return got;
  }
  camera.rotation.y=Math.PI;
  assert.equal(frame(),undefined);
  assert.equal(scene.children.length,0);
  const island=frame(false,0,true);
  assert.ok(island);
  assert.equal(frame(true,0,true),undefined);
  camera.rotation.y=0;
  assert.equal(frame(),island);
  assert.equal(frame(false,3),undefined);
  camera.position.z=4;
  assert.equal(frame(),undefined);
  assert.equal(area('island').state,'warm');
  camera.position.z=8;
  frame();
  assert.equal(area('island').state,'cold');
  assert.equal(island.parent,null);
});

test('late work belongs only to its original mount and a failed builder leaves no orphan',async t=>{
  let renders=0;
  const {stream,scene}=setup(t,{budget:0,invalidate(){renders++;}});
  const jobs=[];
  const use=stream.area(scene,'room',(root,tasks)=>{
    const task={};
    task.promise=new Promise(resolve=>{task.resolve=resolve;});
    jobs.push(task);
    tasks.push(task.promise);
    return triangle(root);
  });
  const a=use();
  use(false);
  stream.finish();
  assert.equal(a.children.length,0);
  assert.deepEqual(stream.jobs(),[]);
  const b=use();
  assert.notEqual(a,b);
  jobs[0].resolve();
  await Promise.resolve();
  assert.deepEqual(stream.jobs(),[jobs[1].promise]);
  assert.equal(renders,0);
  jobs[1].resolve();
  await Promise.resolve();
  assert.equal(renders,1);
  assert.equal(stream.report().pending,0);
  assert.throws(stream.area(scene,'broken',root=>{triangle(root);throw Error('offline');}),/offline/);
  assert.deepEqual(scene.children.map(o=>o.name),['Zone · room']);
  stream.dispose();
  assert.equal(use(),undefined);
});

test('targeted release keeps shared shaders, scene maps and cloned canvas data intact',()=>{
  const scene=new T.Scene(),root=triangle(new T.Group());
  scene.add(root);
  const local=new T.CanvasTexture({width:8,height:8});
  const panel=new T.CanvasTexture({width:14,height:13}),copy=panel.clone();
  const noise=new T.DataTexture(new Uint8Array(4),2,2,T.RedFormat);
  const hdr=new T.Texture(),map=new T.Texture();
  hdr.userData.sharedCampaignResource=true;
  const retained=new T.ShaderMaterial({uniforms:{scan:{value:[panel,noise]}}});
  const borrowed=new T.MeshBasicMaterial({map});
  borrowed.userData.sharedCampaignResource=true;
  const {geometry,material}=root.children[0];
  const lit=new T.ShaderMaterial({uniforms:{panel:{value:local},environment:{value:hdr},grain:{value:noise}}});
  material.map=local;
  material.alphaMap=copy;
  const batch=new T.InstancedMesh(geometry,[material,lit,borrowed],3);
  batch.setColorAt(0,new T.Color(0xffffff));
  root.add(batch);
  const hidden=new T.Mesh(new T.BoxGeometry(),retained);
  hidden.visible=false;
  scene.add(hidden);
  const dropped=[];
  for(const thing of [material,geometry,batch,lit,borrowed,map,hdr,noise,panel,copy,local])
    thing.addEventListener('dispose',()=>dropped.push(thing));
  let cancelled=0;
  onExhibitClose(local,()=>cancelled++);
  onExhibitClose(panel,()=>assert.fail('shared atlas was cancelled'));
  assert.equal(districtBytes(root),36+3*(16+3)*4+8*8*4+14*13*4+4);
  releaseDistrict(scene,root);
  assert.equal(root.parent,null);
  assert.equal(cancelled,1);
  assert.deepEqual(local.image,{width:1,height:1});
  assert.deepEqual(panel.image,{width:14,height:13});
  assert.equal(dropped.length,6);
  for(const item of [material,geometry,batch,lit,copy,local])assert.ok(dropped.includes(item));
});

test('a scene-owned environment releases GPU storage on loss and keeps its source data',()=>{
  const scene=new T.Scene(),domElement=new EventTarget();
  const close=campaignResources({domElement,dispose(){},getContext:()=>({isContextLost:()=>true})},scene);
  const env=scene.environment=new T.DataTexture(new Uint8Array(48),4,3);
  env.userData.sharedCampaignResource=true;
  let n=0;
  env.addEventListener('dispose',()=>n++);
  domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(n,1);
  assert.equal(env.image.data.byteLength,48);
  close();
  assert.equal(n,1);
});
test('school projections and museum objects only allocate through the camera and doorway',t=>{
  for(const eco of [true,false]){
    const {scene,stream,camera,mounted}=setup(t,{budget:0},eco);
    const noise=new T.Texture();
    noise.userData.sharedCampaignResource=true;
    noise.addEventListener('dispose',()=>assert.fail('shared cloud noise'));
    const gallery=museumGallery({scene,stream,eco,noise,addLabel(){}});
    const uses=schools.map(school=>trainingCourt({scene,stream,eco,school,add(){},label(){}}));
    function view(x,z,direction=0,mode='walk'){
      camera.position.set(x,1.71,z);
      camera.rotation.y=direction;
      gallery.clip(camera,mode);
      stream.view(camera,false);
      gallery.draw(0,camera.position,.7,mode);
      for(const use of uses)use(true,camera.position);
      stream.finish();
      return mounted();
    }
    assert.equal(scene.children.length,0);
    assert.deepEqual(view(0,7),[]);
    assert.deepEqual(view(-23.75,0,0,'museum'),['stele']);
    assert.ok(scene.getObjectByName('Musée · stèle des deux duellistes').material.carving.isDataTexture);
    assert.deepEqual(view(-23.75,0,Math.PI+.32),['vitrines']);
    for(const school of schools)assert.deepEqual(view(school.x,school.z+4),['ecole-'+school.id]);
    assert.deepEqual(view(0,7),[]);
    assert.equal(scene.children.length,0);
  }
});

test('aquarium prepares a still without fish, loads near seats, and drops them underwater',t=>{
  for(const eco of [true,false]){
    const {scene,stream,camera,mounted,area}=setup(t,{budget:0},eco);
    const stadium=aquaticStadium({scene,stream,eco,reduced:true,add(){}});
    const frame=(x,z,submerged=false)=>{
      camera.position.set(x,1.27,z);
      stream.view(camera,false);
      stadium.draw(0,camera.position,0,'clear','walk',0);
      stadium.clip(camera,'walk',submerged);
      stream.finish();
      return mounted();
    };
    stadium.prepare({x:0,z:13});
    assert.equal(scene.children.length,0);
    stadium.prepare(aquarium);
    const printed=['affiches-aquarium','aquarium'];
    assert.deepEqual(mounted(),printed);
    assert.deepEqual(frame(-87,47),[...printed,'gradins','lagon']);
    assert.deepEqual(frame(-87,40,true),[...printed,'lagon']);
    assert.deepEqual(frame(-87,47),[...printed,'gradins','lagon']);
    assert.equal(area('gradins').loads,2);
    assert.deepEqual(frame(-87,99),printed);
    assert.deepEqual(frame(-87,eco?112:145),['aquarium']);
    assert.deepEqual(frame(120,12),[]);
    assert.equal(scene.children.length,0);
    assert.equal(area('aquarium').loads,1);
  }
});

test('station release drops the passengers but retains the city tower for the next arrival',t=>{
  const {scene,stream,camera}=setup(t,{budget:0});
  const tower=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  tower.name='Business district · curtain walls';
  for(const asset of [tower.geometry,tower.material])asset.addEventListener('dispose',()=>assert.fail('tower shared with the city'));
  scene.add(tower);
  const hall=stream.area(scene,'gare',root=>stationHall(root,true,true,scene));
  const hero={root:new T.Object3D(),update(){}};
  for(let i=0;i<2;i++){
    hall().draw('concourse',stationPosition(),camera,new T.Vector3(),new T.Vector3(),hero,0,0);
    assert.equal(scene.getObjectByName('Gare · tour des finales').geometry,tower.geometry);
    assert.ok(scene.getObjectByName('Centre · voyageurs').children.length);
    hall(false);
    stream.finish();
    assert.equal(scene.children.length,1);
    assert.equal(scene.children[0],tower);
  }
});

test('shop opens with all names and remains safe on exit with a delayed or missing scan',async t=>{
  const images=[],labels=[],drawn=[];
  const oldImage=globalThis.Image,doc=globalThis.document;
  t.after(()=>{
    if(oldImage)globalThis.Image=oldImage;else delete globalThis.Image;
    if(doc)globalThis.document=doc;else delete globalThis.document;
  });
  const canvas={getContext:()=>new Proxy({
    fillText:s=>labels.push(s),drawImage:image=>drawn.push(image),
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(target,k)=>target[k]??(()=>{})})};
  globalThis.document={createElement:()=>canvas};
  globalThis.Image=class{
    constructor(){images.push(this);}
    decode(){return new Promise((ok,fail)=>{this.ok=ok;this.fail=fail;});}
    removeAttribute(){this.src='';this.fail();}
  };
  const scene=new T.Scene(),group=new T.Group(),items=shelfLayout(PRODUCTS),jobs=[];
  for(const item of items)item.print=packagePrint(item.product);
  scene.add(group);
  const art=shopPrints(group,true,items,jobs);
  art.finish();
  art.refresh(items);
  assert.ok(images.length>10);
  for(const item of items)assert.ok(labels.includes(item.print.name.toUpperCase()));
  images[0].ok();
  images[1].fail();
  for(const image of images.slice(2,-1))image.ok();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(drawn.length>10);
  const count=drawn.length;
  releaseDistrict(scene,group);
  assert.equal(images.at(-1).src,'');
  await Promise.all(jobs);
  assert.equal(drawn.length,count);
  assert.equal(canvas.width,1);
});
test('affine instance buffers grow in place, keep the Duel mask and only rewrite changed rows',()=>{
  const geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial(),scene=new T.Scene();
  const camera=new T.PerspectiveCamera(54,1,.08,355);
  const list=Array.from({length:997},(_,i)=>{
    const x=(i%41)*.021,y=(i%23)*.038,z=-13-(i%8)*.02;
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(i*.317,.11,.73));
    matrix.scale(new T.Vector3(.728,.296,.351)).setPosition(x,y,z);
    return {x,y,z,matrix,color:new T.Color(i+1),radius:1,range:32,mark:i===913?0:undefined};
  });
  const draw=visibleBatches(scene,[{geometry,material,list},{geometry,material,list:[]}]);
  const [mesh]=scene.children;
  assert.equal(scene.children.length,1);
  assert.ok(draw.report().capacity<=128);
  assert.equal(draw.report().visible,0);
  for(const item of [geometry,material])item.addEventListener('dispose',()=>assert.fail('mesh data released on growth'));
  draw(camera,false);
  assert.equal(mesh,scene.children[0]);
  assert.equal(mesh.count,list.length);
  assert.equal(mesh.instanceMatrix.usage,T.DynamicDrawUsage);
  assert.equal(draw.report().instanceBytes,list.length*76);
  for(const buffer of [mesh.instanceMatrix,mesh.instanceColor])buffer.clearUpdateRanges();
  draw(camera,false,0,0);
  assert.equal(mesh.count,list.length-1);
  assert.equal(mesh.instanceMatrix.updateRanges[0].start,913*16);
  draw(camera,false,0,-1);
  // The final row was still in the buffer when the penultimate row was hidden.
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:913*16,count:(list.length-914)*16}]);
  const version=mesh.instanceColor.version;
  draw(camera,false,0,-1);
  assert.equal(version,mesh.instanceColor.version);
  const color=new T.Color(),matrix=new T.Matrix4();
  for(let i=0;i<list.length;i++){
    mesh.getMatrixAt(i,matrix);
    mesh.getColorAt(i,color);
    assert.deepEqual(matrix.elements,list[i].matrix.elements.map(Math.fround));
    assert.equal(color.getHex(),i+1);
  }
  assert.equal(draw.report().visible,list.length);
  camera.rotation.y=Math.PI;
  draw(camera,false);
  assert.equal(draw.report().visible,0);
});
