import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { docks } from '../src/content/StarWalkways.js';
import { crossingTime } from '../src/content/StarFerries.js';
import { ferryCamera,harbourFleet } from '../src/ui/StarFleet.js';
import { landings } from '../src/ui/StarLandings.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';
import { starBuoys } from '../src/ui/StarBuoys.js';
import { pilotLight } from '../src/ui/StarPilotLight.js';
import { beacons, seaCamera } from '../src/content/StarSea.js';
import { linkCamera } from '../src/ui/BayLink.js';

test('the helm never sees the cabin roof in front of the bow, even at the crest of a wave',()=>{
  const aim=new T.Vector3(),local=new T.Matrix4(),v=new T.Vector3();
  for(const trip of ['free','outbound','inbound']){
    const island=trip==='inbound',scene=new T.Scene(),fleet=harbourFleet(scene,island);
    const [craft]=scene.children;
    const positions=craft.geometry.attributes.position;
    // Both sides of the raised rim above the windshield.
    const roof=[];
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)>=2.55&&positions.getZ(i)>2.1)roof.push(i);
    }
    assert.ok(roof.length>8);
    for(const aspect of [390/820,1,742/390,2.4]){
      const camera=new T.PerspectiveCamera(aspect<.84?65:57,aspect,island?.12:.08,355);
      for(let i=0;i<=200;i++){
        const time=i*.13,u=i/200;
        const pass=trip==='free'?{free:true,pose:{x:-56,z:160.5,yaw:u*Math.PI*2,speed:i%2}}:
          linkCamera(camera.position,aim,aspect,island,u*7.6,false,true);
        if(pass.free)seaCamera(camera.position,aim,aspect,{deck:true,pose:pass.pose});
        camera.lookAt(aim);
        camera.updateMatrixWorld();
        fleet(camera,time,0,pass);
        assert.ok(craft.count>0);
        craft.getMatrixAt(craft.count-1,local);
        local.premultiply(camera.matrixWorldInverse);
        for(const j of roof){
          v.fromBufferAttribute(positions,j).applyMatrix4(local);
          if(v.z<=-camera.near)assert.fail(JSON.stringify({trip,aspect,time,j,roofDepth:-v.z}));
        }
        v.set(0,2.01,5.16).applyMatrix4(local).applyMatrix4(camera.projectionMatrix);
        assert.ok(Math.abs(v.x)<.2&&v.y>-.95&&v.y<.56);
      }
    }
  }
});

function setup(){
  const scene=new T.Scene(),render=harbourFleet(scene);
  const [craft,foam,far]=scene.children;
  return {scene,render,craft,foam,far};
}

test('all six field signals reuse one batch and report the exact mark from the deck or stern',()=>{
  const aim=new T.Vector3(),caster=new T.Raycaster();
  for(const eco of [true,false]){
    const scene=new T.Scene(),exhibits=[];
    const buoys=starBuoys(scene,eco,true,exhibits);
    buoys.draw(null,0,0,null,{});
    assert.equal(scene.children.length,0);
    assert.equal(exhibits.length,0);
    for(const aspect of [390/844,1,1.76]){
      const camera=new T.PerspectiveCamera(aspect<.84?65:57,aspect,.08,355);
      for(const v of beacons)for(const deck of [true,false]){
        const pose={x:v.x,z:v.z-14,yaw:0,speed:.23};
        const sea={pose,course:0,deck,destination:v};
        seaCamera(camera.position,aim,aspect,sea);
        camera.lookAt(aim);
        buoys.draw(camera,6,.22,sea,{sounding:deck?[v.id]:[]});
        assert.equal(scene.children.length,1);
        const mesh=scene.children[0];
        assert.ok(mesh.visible&&mesh.isInstancedMesh&&mesh.count<=6);
        assert.equal(mesh.material.uniforms.t.value,0);
        const data=mesh.geometry.attributes.signalData;
        const i=Array.from({length:mesh.count},(_,i)=>data.getX(i)).indexOf(v.index);
        assert.ok(i>=0);
        assert.equal(data.getY(i),1);
        assert.equal(data.getZ(i),+deck);
        const point=new T.Vector3(v.x,3.2,v.z).project(camera);
        assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1);
        caster.setFromCamera(point,camera);
        assert.equal(buoys.pick(caster.ray),v);
        buoys.draw(camera,6,0,null,{});
        assert.equal(mesh.visible,false);
        assert.equal(buoys.pick(caster.ray),null);
      }
    }
    const [mesh]=scene.children;
    assert.ok(sceneBytes(scene)<6500);
    assert.ok(mesh.geometry.index.count/3<=(eco?76:124));
    let freed=0;
    for(const o of [mesh,mesh.geometry,mesh.material])o.addEventListener('dispose',()=>freed++);
    buoys.dispose();
    buoys.dispose();
    assert.equal(freed,3);
    assert.equal(scene.children.length,0);
  }
});

test('field signals fade when passed by the stern and do not obstruct the bow camera',()=>{
  const scene=new T.Scene(),buoys=starBuoys(scene,false,false,[]);
  const v=beacons[3],camera=new T.PerspectiveCamera(57,1.6,.08,355);
  const aim=new T.Vector3();
  function draw(gap,deck){
    const sea={pose:{x:v.x,z:v.z-gap,yaw:0,speed:.7},course:0,deck,destination:null};
    seaCamera(camera.position,aim,camera.aspect,sea);
    camera.lookAt(aim);
    buoys.draw(camera,5,.79,sea,{});
    const [mesh]=scene.children;
    const signals=mesh?.geometry.attributes.signalData;
    return !!mesh?.visible&&Array.from({length:mesh.count},(_,i)=>signals.getX(i)).includes(v.index);
  }
  assert.equal(draw(12,false),true);
  assert.equal(draw(-4,false),false);
  assert.equal(draw(5,true),false);
  assert.equal(draw(12,true),true);
  assert.equal(scene.children[0].material.uniforms.t.value,5);
  buoys.dispose();
});

test('one close fleet, one water pass and one distant fleet fit the bay geometry budget',()=>{
  const {scene,craft,foam,far}=setup();
  assert.equal(scene.children.length,3);
  assert.ok(scene.children.every(mesh=>mesh.isInstancedMesh));
  assert.equal(craft.material,far.material);
  assert.ok(foam.material.transparent&&foam.material.forceSinglePass&&!foam.material.depthWrite);
  assert.ok(craft.geometry.index.count/3<=2200);
  assert.ok(foam.geometry.index.count/3<=200);
  assert.ok(far.geometry.index.count/3<=200);
  assert.ok(sceneBytes(scene)<120*1024);
  for(const mesh of scene.children){
    const geometry=mesh.geometry;
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(geometry.index.array.every(i=>i<geometry.attributes.position.count));
  }
  for(const vessel of [craft,far]){
    vessel.geometry.computeBoundingBox();
    const bounds=vessel.geometry.boundingBox;
    assert.ok(bounds.min.y<-.6&&bounds.max.y>4);
    assert.ok(bounds.min.x>=-1.7&&bounds.max.x<=1.7);
    assert.ok(bounds.min.z>=-4.8&&bounds.max.z<=5.4);
  }
  const effects=foam.geometry.attributes.effect;
  const count=kind=>Array.from({length:effects.count},(_,i)=>effects.getZ(i)).filter(k=>k===kind).length/4;
  assert.ok(count(1)>=48,'individual spray particles');
  assert.equal(count(2),5,'port, starboard, masthead and two bow lights');
});

test('the same clock restores spray and flag state, and distant ferries do not emit close-up particles',()=>{
  const {scene,render,craft,foam,far}=setup();
  const camera=new T.PerspectiveCamera(57,1.6,.08,355);
  const focus={from:docks[0],to:docks[2],duration:8},aim=new T.Vector3();
  function frame(t){
    const pass=ferryCamera('crossing',focus,camera.position,aim,t,false,false);
    camera.lookAt(aim);camera.updateMatrixWorld();
    render(camera,t,.7,pass);
    assert.ok(craft.count>0);
    assert.equal(craft.count,foam.count);
    assert.equal(foam.material.uniforms.time.value,t);
    assert.equal(craft.material.uniforms.time.value,t);
    assert.equal(foam.material.uniforms.night.value,.7);
    return {poses:craft.instanceMatrix.array.slice(0,16*craft.count),
      speed:foam.geometry.attributes.speed.getX(foam.count-1)};
  }
  assert.equal(frame(0).speed,0);
  const first=frame(4);
  assert.equal(first.speed,1);
  assert.notDeepEqual(frame(4.5).poses,first.poses);
  assert.deepEqual(frame(4),first);
  camera.position.set(0,5,111);
  camera.lookAt(0,0,56.44);camera.updateMatrixWorld();
  render(camera,0,0);
  assert.ok(!craft.visible&&!foam.visible&&far.visible);
  camera.lookAt(0,0,190);camera.updateMatrixWorld();
  render(camera,0,0);
  assert.ok(scene.children.every(o=>!o.visible));
});

test('the hull, mast and terminal signs fit all six crossings in portrait, square and landscape views',()=>{
  const {render,craft,scene}=setup(),aim=new T.Vector3(),p=new T.Vector3();
  const local=new T.Matrix4(),vp=new T.Matrix4();
  const pos=craft.geometry.attributes.position;
  for(const aspect of [320/844,390/844,350/720,.84,1,1.6,1920/1080]){
    const mobile=aspect<.85;
    const camera=new T.PerspectiveCamera(aspect<.84?65:57,aspect,.08,355);
    for(const from of docks)for(const to of docks)if(from!==to){
      const duration=crossingTime(from,to),focus={from,to,duration};
      for(let j=0;j<=16;j++){
        const elapsed=j*duration/16;
        const pass=ferryCamera('crossing',focus,camera.position,aim,elapsed,false,mobile,aspect);
        camera.lookAt(aim);camera.updateMatrixWorld();
        render(camera,elapsed,0,pass);
        const triangles=scene.children.reduce((sum,o)=>sum+o.count*o.geometry.index.count/3,0);
        assert.ok(triangles<5400);
        assert.ok(craft.count>0);
        craft.getMatrixAt(craft.count-1,local);
        assert.ok(Math.abs(local.elements[12]-pass.pose.x)<.001);
        assert.ok(Math.abs(local.elements[14]-pass.pose.z)<.001);
        vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        if(j===0||j===16)for(const s of [-1,1]){
          p.set(pass.pose.x+s*3.71,5.48,54).applyMatrix4(vp);
          assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<1,JSON.stringify({aspect,from,to,j,p}));
        }
        vp.multiply(local);
        for(let i=0;i<pos.count;i++){
          p.fromBufferAttribute(pos,i);
          if(p.y<0)continue;
          p.applyMatrix4(vp);
          if(Math.abs(p.x)>.98||p.y<-.45||p.y>.85)assert.fail(JSON.stringify({aspect,from,to,j,p}));
        }
      }
    }
  }
});

test('the moving hull stays clear of timber, cleats and fenders while leaving all three landings',()=>{
  const {render,craft}=setup();
  const camera=new T.PerspectiveCamera(57,1.6,.08,355);
  const p=new T.Vector3(),aim=new T.Vector3(),local=new T.Matrix4();
  const pos=craft.geometry.attributes.position;
  let seawall=0;
  landings({eco:false,addLabel(){},add(shape,x,y,z,w,h,d){
    const r=shape==='box'||shape==='tile'?.5:1;
    seawall=Math.max(seawall,z+d*r);
  }});
  for(const from of docks)for(const to of docks)if(from!==to){
    const duration=crossingTime(from,to),focus={from,to,duration};
    for(let i=0;i<32;i++){
      const t=duration*i/128;
      const pass=ferryCamera('crossing',focus,camera.position,aim,t,false,false);
      camera.lookAt(aim);camera.updateMatrixWorld();
      render(camera,t,0,pass);
      craft.getMatrixAt(craft.count-1,local);
      for(let j=0;j<pos.count;j++){
        p.fromBufferAttribute(pos,j).applyMatrix4(local);
        if(p.y>=-1.24&&p.z<seawall+.2)assert.fail(JSON.stringify({from,to,t,p,seawall}));
      }
    }
  }
});
test('only a complete set of signals lights the wake, with one texture-free draw and no autonomous motion in reduced mode',()=>{
  const pose={x:148,z:88,yaw:-Math.PI*.5,speed:.95};
  for(const eco of [true,false])for(const reduced of [true,false]){
    const scene=new T.Scene(),draw=pilotLight(scene,eco,reduced);
    const state={sounding:[]};
    for(const v of beacons){
      draw(pose,state,1,.6);
      assert.equal(scene.children.length,0);
      state.sounding.push(v.id);
    }
    draw(pose,state,5,.9,1.38);
    const [mesh]=scene.children;
    assert.equal(scene.children.length,1);
    assert.ok(mesh.visible&&mesh.isMesh&&mesh.material.forceSinglePass);
    assert.ok(mesh.geometry.index.count/3<=(eco?240:468));
    assert.deepEqual(mesh.position.toArray(),[148,-1.24,88]);
    assert.equal(mesh.rotation.y,pose.yaw);
    const u=mesh.material.uniforms;
    assert.ok(Object.values(u).every(x=>Number.isFinite(x.value)));
    assert.equal(u.flow.value,reduced?0:5);
    assert.equal(u.speed.value,pose.speed);
    draw(null,state,0,0);
    assert.ok(!mesh.visible);
    draw(pose,state,9,.5);
    assert.equal(scene.children[0],mesh);
    assert.ok(mesh.visible);
    draw(pose,{},11,1);
    assert.ok(!mesh.visible);
  }
});
