import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { docks } from '../src/content/StarWalkways.js';
import { crossingTime } from '../src/content/StarFerries.js';
import { ferryCamera,harbourFleet } from '../src/ui/StarFleet.js';
import { landings } from '../src/ui/StarLandings.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(){
  const scene=new T.Scene(),render=harbourFleet(scene);
  const [craft,foam,far]=scene.children;
  return {scene,render,craft,foam,far};
}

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
