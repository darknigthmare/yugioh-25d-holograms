import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { bayReflection,reflectCamera,reflectionUniforms } from '../src/ui/BayReflection.js';
import { renderWorld } from '../src/ui/CampaignResources.js';

const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-8, v+' ≠ '+w);
const source=new T.PerspectiveCamera(51,1.56,.09,500);
source.position.set(6,5,21);
source.lookAt(1,1,-2);

test('the mirror has an oblique near plane at the waterline in wide, square and portrait views',()=>{
  const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4(),point=new T.Vector3();
  for(const height of [-1.25,0,.1,1.5]){
    for(const aspect of [.44,1,1.68,2.1]){
      const camera=source.clone();
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
      assert.equal(reflectCamera(mirror,camera,height,projection),true);
      close(mirror.position.y,2*height-camera.position.y);
      for(const x of [-3,2,7])for(const z of [-11,0,9]){
        const v=point.set(x,height,z).clone().project(mirror);
        const uv=point.clone().applyMatrix4(projection);
        close(v.z,-1);
        close(v.x,uv.x);
        close(v.y,uv.y);
        assert.ok(point.set(x,height+.25,z).project(mirror).z>-1);
        assert.ok(point.set(x,height-.25,z).project(mirror).z<-1);
      }
    }
  }
  for(const h of [NaN,4.96,5,9])assert.equal(reflectCamera(mirror,source,h,projection),false);
});

function rendererFixture(ultra){
  const scene=new T.Scene(),sky=new T.Color(0x768fa4);
  scene.background=sky;
  const water=new T.Object3D(),excluded=new T.Object3D(),off=new T.Object3D();
  const uniforms=reflectionUniforms();
  water.material={uniforms};
  off.visible=false;
  scene.add(water,excluded,off);
  let target=null,clear=new T.Color(0x080808),alpha=.63;
  const dimensions=new T.Vector2(3200,1800);
  const buffer=[];
  const renderer={
    getDrawingBufferSize:v=>v.copy(dimensions),
    getRenderTarget:()=>target,
    setRenderTarget:v=>{target=v;if(v)buffer.push(v);},
    getClearColor:v=>v.copy(clear),
    getClearAlpha:()=>alpha,
    setClearColor:(c,a)=>{clear.set(c);alpha=a;},
    shadowMap:{enabled:true,autoUpdate:true,needsUpdate:true},
    info:{autoReset:true,render:{calls:21,triangles:2248},reset(){this.render.calls=this.render.triangles=0;}},
    render(s,c){
      assert.equal(s,scene);
      assert.notEqual(c,source);
      assert.equal(water.visible,false);
      assert.equal(excluded.visible,false);
      assert.equal(off.visible,false);
      assert.equal(alpha,0);
      assert.equal(s.background,null);
      assert.equal(renderer.info.autoReset,false);
      assert.equal(renderer.info.render.calls,0);
      assert.equal(renderer.shadowMap.autoUpdate,true);
      assert.equal(renderer.shadowMap.needsUpdate,true);
      renderer.info.render.calls=8;
      renderer.info.render.triangles=986;
      assert.ok(target.isWebGLRenderTarget);
    }
  };
  const clean=()=>{
    assert.equal(renderer.info.autoReset,true);
    assert.equal(renderer.shadowMap.autoUpdate,true);
    assert.equal(renderer.shadowMap.needsUpdate,true);
    assert.equal(water.visible,true);
    assert.equal(excluded.visible,true);
    assert.equal(off.visible,false);
    assert.equal(scene.background,sky);
    assert.equal(target,null);
    assert.equal(clear.getHex(),0x080808);
    assert.equal(alpha,.63);
  };
  const reflection=bayReflection(scene,renderer,water,[excluded,off,null],ultra);
  return {reflection,renderer,clean,dimensions,buffer,uniforms,water,scene};
}
test('a cut updates the shadow map before the reflection, exactly once per frame',()=>{
  const {reflection,renderer,scene,water}=rendererFixture(true);
  const {info,shadowMap}=renderer;
  let frame=0,shadowFrame=-1,passes=0,fail=false;
  renderer.render=(s,c)=>{
    assert.equal(info.autoReset,false);
    if(shadowMap.enabled&&(shadowMap.autoUpdate||shadowMap.needsUpdate)){
      shadowMap.needsUpdate=false;
      shadowFrame=frame;
      passes++;
      info.render.calls+=9;
    }
    if(shadowMap.enabled)assert.equal(shadowFrame,frame);
    assert.equal(c===source,water.visible);
    assert.equal(c.layers.mask,source.layers.mask);
    info.render.calls+=water.visible?8:5;
    if(fail&&water.visible)throw Error('main view');
  };
  for(const enabled of [true,false,true])for(const reflect of [true,false,true]){
    shadowMap.enabled=enabled;
    shadowMap.autoUpdate=reflect;
    shadowMap.needsUpdate=true;
    frame++;
    const before=passes;
    reflection.paint(source,reflect);
    assert.equal(reflection.metrics.shadows,reflect&&enabled);
    renderWorld(renderer,scene,source,reflection);
    assert.equal(passes-before,Number(enabled));
    assert.equal(reflection.metrics.calls+info.render.calls,8+(reflect?5:0)+(enabled?9:0));
    assert.equal(shadowMap.autoUpdate,reflect);
    assert.equal(info.autoReset,true);
    assert.equal(scene.matrixWorldAutoUpdate,true);
  }
  fail=true;
  frame++;
  reflection.paint(source,true);
  assert.throws(()=>renderWorld(renderer,scene,source,reflection),/main view/);
  assert.equal(shadowMap.autoUpdate,true);
  assert.equal(info.autoReset,true);
  assert.equal(scene.matrixWorldAutoUpdate,true);
  reflection.dispose();
});
test('the small target is reused, resized and released in both quality levels',()=>{
  for(const ultra of [true,false]){
    const {reflection,dimensions,buffer,clean,uniforms,water}=rendererFixture(ultra);
    reflection.paint(source,false);
    assert.equal(buffer.length,0);
    assert.equal(uniforms.reflectedAmount.value,0);
    reflection.paint(source,true);
    const target=buffer[0];
    const max=ultra?960:616;
    assert.equal(target.width,max);
    assert.equal(uniforms.reflectedAmount.value,1);
    assert.equal(uniforms.reflectedScene.value,target.texture);
    assert.equal(reflection.metrics.triangles,986);
    assert.equal(reflection.metrics.calls,8);
    clean();
    let released=0;
    target.addEventListener('dispose',()=>released++);
    reflection.paint(source,true);
    assert.equal(buffer[1],target);
    assert.equal(released,0);
    dimensions.set(390,844);
    reflection.paint(source,true);
    assert.equal(buffer[2],target);
    assert.equal(released,1);
    assert.equal(target.width,253);
    assert.equal(target.height,548);
    water.visible=false;
    reflection.paint(source,true);
    assert.equal(uniforms.reflectedAmount.value,0);
    assert.equal(reflection.metrics.calls,0);
    assert.equal(water.visible,false);
    water.visible=true;
    reflection.dispose();
    assert.equal(released,2);
    assert.equal(uniforms.reflectedScene.value,null);
    clean();
    reflection.paint(source,true);
    assert.notEqual(buffer.at(-1),target);
    assert.notEqual(uniforms.reflectedScene.value,target.texture);
    assert.equal(uniforms.reflectedScene.value,buffer.at(-1).texture);
    reflection.dispose();
    clean();
  }
});
test('rain reuses the bay texture without sampling it during rendering',()=>{
  const {reflection,renderer,clean,buffer,uniforms}=rendererFixture(true);
  const street={uniforms:reflectionUniforms(),height:.002,mesh:new T.Object3D()};
  const render=renderer.render;
  renderer.render=(s,c)=>{
    assert.equal(uniforms.reflectedScene.value,null);
    assert.equal(street.uniforms.reflectedScene.value,null);
    if(buffer.length===2)assert.equal(street.mesh.visible,false);
    render(s,c);
  };
  for(const sample of [null,street,street,null]){
    reflection.paint(source,true,sample);
    clean();
    assert.equal(street.mesh.visible,true);
    assert.equal(buffer.at(-1),buffer[0]);
    assert.equal((sample?street.uniforms:uniforms).reflectedScene.value,buffer[0].texture);
    assert.equal((sample?uniforms:street.uniforms).reflectedScene.value,null);
  }
  reflection.dispose();
});
test('a failed reflection always restores the main render target, lights, sky and visibility',()=>{
  const {reflection,renderer,clean,uniforms}=rendererFixture(false);
  renderer.render=()=>{throw new Error('test failure');};
  assert.throws(()=>reflection.paint(source,true),/test failure/);
  clean();
  assert.equal(uniforms.reflectedAmount.value,0);
  reflection.dispose();
});
