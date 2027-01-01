import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NoColorSpace, RepeatWrapping, ShaderLib } from 'three';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { markEmitters, createArenaBloom } from '../src/ui/ArenaBloom.js';
import { surfaceEnabled } from '../src/ui/ArenaBenchmark.js';
import { FIELD_ENVIRONMENT_REGISTRY as fields } from '../src/ui/FieldEnvironmentRegistry.js';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';

test('normal textures are linear, tileable, deterministic, and released when a material family changes',()=>{
  const view=new RealDuelScene3D();
  view._createScene();
  try {
    view.updateEnvironment(fields.umi);
    const mat=view._platformMaterial;
    const original=mat.normalMap;
    assert.equal(original.colorSpace,NoColorSpace);
    assert.equal(original.wrapS,RepeatWrapping);
    assert.equal(original.wrapT,RepeatWrapping);
    assert.equal(original.generateMipmaps,true);
    assert.equal(mat.map,null);
    assert.equal(original.image.data.length,128*128*4);
    let freed=0;
    original.addEventListener('dispose',()=>freed++);
    view.updateEnvironment(fields.umi);
    assert.equal(original,mat.normalMap);
    view.updateEnvironment(fields.forest);
    assert.equal(freed,1);
    assert.notDeepEqual(mat.normalMap.image.data,original.image.data);
    view.updateEnvironment(fields.umi);
    assert.deepEqual(mat.normalMap.image.data,original.image.data);
    const shader={uniforms:{},fragmentShader:ShaderLib.standard.fragmentShader,vertexShader:ShaderLib.standard.vertexShader};
    mat.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/arenaPoint = position/);
    assert.match(shader.fragmentShader,/EnvironmentBRDF/);
    assert.match(shader.fragmentShader,/float rayleigh/);
    assert.equal(shader.uniforms.arenaRail.value,view.scene.getObjectByName('arena-rails').material.emissive);
  } finally { view.dispose(); }
});

test('Eco, small views and adaptive bursts have distinct budgets and the surface switch is independent',()=>{
  assert.equal(surfaceEnabled({get localStorage(){throw Error('disabled');}}),true);
  const win={localStorage:{getItem:key=>key==='ygo_real_surface'?'off':null}};
  const view=new RealDuelScene3D({windowRef:win});
  view._createScene();
  try {
    assert.equal(view._platformMaterial.normalMap,null);
    assert.equal(view.atmosphere,true);
    view._width=390;
    assert.equal(view.shaftSamples,3);
    view._width=1440;
    assert.equal(view.shaftSamples,5);
    view._busyBuffer=true;
    assert.equal(view.shaftSamples,2);
    view._busyBuffer=false;
    view.eco=true;
    assert.equal(view.shaftSamples,2);
  } finally { view.dispose(); }
});

test('selective glow ignores concealed or retired effects and leaves ice geometry unblurred',()=>{
  const view=new RealDuelScene3D();
  view._createScene();
  try {
    assert.equal(markEmitters(view.scene),false);
    for(const id of ['15808381','52687916','52265835']) {
      const fx=createCombatVisualEffect({kind:'attack',attackStage:'impact',card:{id},source:[1,1,1],target:[0,1,-1]});
      view.scene.add(fx.group);
      fx.update(.74,view.camera);
      fx.group.visible=false;
      assert.equal(markEmitters(view.scene),false);
      fx.group.visible=true;
      const ice=fx.group.getObjectByName('ice-shards');
      if(ice) {
        markEmitters(view.scene);
        assert.equal(ice.layers.mask,1);
      } else assert.equal(markEmitters(view.scene),true);
      fx.dispose();
      assert.equal(markEmitters(view.scene),false);
    }
  } finally { view.dispose(); }
});

test('the bloom pass restores render targets, camera layers and stats even if a draw fails',()=>{
  const view=new RealDuelScene3D();
  view._createScene();
  const bloom=createArenaBloom();
  const original={};
  let target=original,draws=0;
  const material={depthWrite:false};
  const renderer={
    getDrawingBufferSize:s=>s.set(1920,1080),
    getRenderTarget:()=>target,
    setRenderTarget:v=>{target=v;},
    autoClear:false,info:{autoReset:true},
    render(mesh){
      if (++draws===1) {
        assert.equal(mesh.material.colorWrite,false);
        assert.equal(mesh.geometry.attributes.position.count,10*36);
        assert.equal(target.depthTexture.isDepthTexture,true);
      } else {
        assert.equal(material.depthWrite,true);
        throw Error('interrupted');
      }
    }
  };
  try {
    view.camera.layers.enable(2);
    assert.throws(()=>bloom.render(renderer,view.scene,view.camera,[material]),/interrupted/);
    assert.equal(material.depthWrite,false);
    assert.equal(renderer.autoClear,false);
    assert.equal(renderer.info.autoReset,true);
    assert.equal(target,original);
    assert.equal(view.camera.layers.mask,5);
  } finally { bloom.dispose(); view.dispose(); }
});
