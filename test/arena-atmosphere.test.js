import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShaderLib, WebGLRenderTarget } from 'three';
import { atmosphereEnabled } from '../src/ui/ArenaBenchmark.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { FIELD_ENVIRONMENT_REGISTRY, FIELD_SPELL_DEDICATED_BACKDROP_URL_BY_CARD_ID, getFieldEnvironmentForCardId } from '../src/ui/FieldEnvironmentRegistry.js';

const stored = value => ({ localStorage: { getItem: key => key === 'ygo_real_atmosphere' ? value : null } });

test('atmosphere can be disabled independently from resolution, without altering the standard shader', () => {
  assert.equal(atmosphereEnabled(stored('off')), false);
  assert.equal(atmosphereEnabled(stored('on')), true);
  assert.equal(atmosphereEnabled(stored('unexpected')), true);
  assert.equal(atmosphereEnabled({ get localStorage() { throw Error('unavailable'); } }), true);
  const scene = new RealDuelScene3D({ windowRef:stored('off') });
  scene._createScene();
  try {
    assert.equal(scene.scene.getObjectByName('arena-light-shafts'), undefined);
    assert.ok(!scene._platformMaterial.customProgramCacheKey().includes('atmosphere'));
    assert.equal(scene._directionalLight.castShadow, true);
  } finally { scene.dispose(); }
});

test('same atmospheric lighting shader follows the public palette of all registered fields, leaving the backdrop transparent', () => {
  const view = new RealDuelScene3D();
  view._createScene();
  const beams = view.scene.getObjectByName('arena-light-shafts');
  try {
    const shader = { uniforms:{}, fragmentShader:ShaderLib.standard.fragmentShader };
    const surface = view._platformMaterial;
    surface.onBeforeCompile(shader);
    assert.ok(shader.fragmentShader.indexOf('float rayleigh') > 0);
    assert.ok(shader.fragmentShader.indexOf('float rayleigh') < shader.fragmentShader.indexOf('#include <tonemapping_fragment>'));
    assert.ok(!shader.fragmentShader.includes('#include <fog_fragment>'));
    assert.equal(beams.isInstancedMesh, true);
    assert.equal(beams.material.depthWrite, false);
    assert.equal(beams.count, 3);
    const families = new Set();
    const ids = Object.keys(FIELD_SPELL_DEDICATED_BACKDROP_URL_BY_CARD_ID);
    assert.equal(ids.length,339);
    for (const env of [...Object.values(FIELD_ENVIRONMENT_REGISTRY), ...ids.map(getFieldEnvironmentForCardId)]) {
      view.updateEnvironment(env);
      assert.equal(shader.uniforms.arenaHaze.value.getHexString(),env.fog.color.slice(1).toLowerCase());
      assert.equal(beams.material.uniforms.sunlight.value,view._directionalLight.color);
      assert.equal(view.scene.background,null);
      assert.equal(view.scene.getObjectByName('arena-light-shafts'),beams);
      if (beams.visible) families.add(env.id);
      assert.ok(beams.material.uniforms.intensity.value <= .25);
    }
    assert.ok(families.has('forest') && families.has('umi') && !families.has('yami'));
    assert.equal(families.size,11);
  } finally { view.dispose(); }
});

test('a lost GPU context releases shared buffers once and replaces the depth texture without disposing active rigs', () => {
  const view = new RealDuelScene3D();
  view._createScene();
  view.updateEnvironment(FIELD_ENVIRONMENT_REGISTRY.forest);
  view.updateFieldHolograms([{faceUp:true,card:{},owner:'player',zoneType:'main',zoneIndex:0}]);
  const rig = [...view._fieldHolograms.values()][0].object.userData.poseRig;
  const rails = view.scene.getObjectByName('arena-rails');
  const beams = view.scene.getObjectByName('arena-light-shafts');
  const sun = view._directionalLight;
  const released = [0,0,0,0];
  const renderer = { shadowMap:{ enabled:true } };
  sun.shadow.map = new WebGLRenderTarget(1,1);
  [rails.geometry,beams,beams.geometry,beams.material].forEach((value,i) =>
    value.addEventListener('dispose',()=>released[i]++));
  try {
    beams.onBeforeRender(renderer);
    assert.equal(beams.material.uniforms.depthMap.value,sun.shadow.map.texture);
    view._boundShadowLoss();
    assert.deepEqual(released,[1,1,1,0]);
    assert.equal(sun.shadow.map,null);
    assert.equal(rig.disposed,false);
    view._boundShadowRestore();
    sun.shadow.map = new WebGLRenderTarget(1,1);
    beams.onBeforeRender(renderer);
    assert.equal(beams.material.uniforms.depthMap.value,sun.shadow.map.texture);
    assert.equal(rig.disposed,false);
  } finally { view.dispose(); }
  assert.equal(released[3],1);
  assert.equal(rig.disposed,true);
});
