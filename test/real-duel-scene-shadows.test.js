import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { FIELD_ENVIRONMENT_REGISTRY } from '../src/ui/FieldEnvironmentRegistry.js';

function setup() {
  const view = new RealDuelScene3D();
  view.root = { dataset: {}, remove() {} };
  view.renderer = { shadowMap: {}, setSize() {}, render() {} };
  view._createScene();
  return view;
}

test('the 10 static shadow casters fit the actual shadow projection on phones and desktops', () => {
  const view = setup();
  const light = view._directionalLight;
  const { shadow } = light;
  const v = new Vector3();
  for (const width of [320, 390, 600, 601, 1440]) {
    view.resize(width, 600);
    const size = width <= 600 ? 512 : 1024;
    assert.deepEqual(shadow.mapSize.toArray(), [size, size]);
    assert.equal(view.root.dataset.shadowMapSize, String(size));
    assert.ok(shadow.bias < 0 && shadow.normalBias > 0);
    assert.ok(shadow.normalBias < 28 / size);
    assert.equal(shadow.camera.projectionMatrix.elements[0], 2 / 28);
    assert.equal(shadow.autoUpdate, false);
    view.scene.updateMatrixWorld(true);
    shadow.updateMatrices(light);
    let count = 0;
    view.scene.traverse(mesh => {
      if (!mesh.castShadow || !mesh.geometry) return;
      const points = mesh.geometry.attributes.position;
      const matrix = new Matrix4();
      for (let j = 0; j < (mesh.isInstancedMesh ? mesh.count : 1); j++) {
        count++;
        if (mesh.isInstancedMesh) mesh.getMatrixAt(j,matrix);
        for (let i = 0; i < points.count; i++) {
          v.fromBufferAttribute(points, i).applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld);
          const floor = v.clone().addScaledVector(light.position, (-.64 - v.y) / light.position.y);
          assert.ok(floor.x >= -8.2 && floor.x <= 9.2 && floor.z >= -17.2 && floor.z <= 13.95, mesh.name);
          v.project(shadow.camera);
          assert.ok(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) < 1, mesh.name);
        }
      }
    });
    assert.equal(count, 10);
  }
  view.dispose();
});

test('static depth survives a camera move and is released on resolution change, context restoration and disposal', () => {
  const view = setup();
  const { shadow } = view._directionalLight;
  let released = 0;
  function allocate() {
    assert.equal(shadow.needsUpdate, true);
    assert.equal(shadow.map, null);
    shadow.map = new WebGLRenderTarget(shadow.mapSize.x, shadow.mapSize.y);
    shadow.map.addEventListener('dispose', () => released++);
    shadow.needsUpdate = false;
  }
  view.resize(320, 560);
  allocate();
  view.resize(390, 560);
  view.setCameraPreset('overview', { immediate: true });
  assert.equal(shadow.needsUpdate, false);
  assert.equal(released, 0);
  view.resize(1440, 900);
  assert.equal(released, 1);
  allocate();
  view.renderer.shadowMap = {};
  view._boundShadowRestore();
  assert.equal(view.renderer.shadowMap.enabled, true);
  assert.equal(released, 2);
  allocate();
  view.dispose();
  view.dispose();
  assert.equal(released, 3);
});

test('registered environments modulate the bounce and ground opacity while keeping the reference transparent', () => {
  const view = setup();
  const levels = new Set();
  for (const env of Object.values(FIELD_ENVIRONMENT_REGISTRY)) {
    view.updateEnvironment(env);
    assert.equal(view.scene.background, null);
    assert.equal(view._groundMaterial.transparent, true);
    assert.ok(view._hemiLight.intensity >= .65);
    const alpha = view._groundMaterial.opacity;
    assert.ok(.23 <= alpha && alpha <= .41);
    levels.add(alpha);
  }
  assert.ok(levels.size > 5);
  view.dispose();
});

test('eleven fixed boxes share two draws and release the shared buffer and instance data once', () => {
  const view = setup();
  const rails = view.scene.getObjectByName('arena-rails');
  const seams = view.scene.getObjectByName('arena-seams');
  assert.equal(rails.count,4);
  assert.equal(seams.count,7);
  assert.equal(rails.geometry,seams.geometry);
  assert.equal(rails.castShadow,true);
  assert.equal(seams.castShadow,false);
  const releases = [0,0,0];
  [rails,seams,seams.geometry].forEach((value,i) => value.addEventListener('dispose',()=>releases[i]++));
  view.dispose();
  view.dispose();
  assert.deepEqual(releases,[1,1,1]);
});

test('the arena clips its shadow receiver only during its own full viewport pass', () => {
  const view = setup();
  view.resize(1440,800);
  view.setCameraPreset('player',{immediate:true});
  view.camera.updateMatrixWorld(true);
  const ground = view.scene.children.find(mesh => mesh.material === view._groundMaterial);
  const previous = new Vector4(6,7,320,240);
  let region = previous.clone(), enabled = false, target = null;
  const renderer = {
    getScissorTest: () => enabled,
    getRenderTarget: () => target,
    getSize: size => size.set(1440,800),
    getScissor: rect => rect.copy(region),
    setScissor: (x,y,w,h) => x.isVector4 ? region.copy(x) : region.set(x,y,w,h),
    setScissorTest(value) { enabled = value; }
  };
  ground.onBeforeRender(renderer,view.scene,view.camera);
  assert.ok(enabled && region.z * region.w < 1440 * 800);
  ground.onAfterRender(renderer);
  assert.ok(!enabled && previous.equals(region));
  for (const [test, renderTarget] of [[true,null],[false,{}]]) {
    enabled = test;
    target = renderTarget;
    ground.onBeforeRender(renderer,view.scene,view.camera);
    ground.onAfterRender(renderer);
    assert.ok(enabled === test && previous.equals(region));
  }
  view.dispose();
});
test('all public Field palettes illuminate the same HDR target without replacing or tinting the backdrop',async()=>{
  const {FIELD_SPELL_DEDICATED_BACKDROP_URL_BY_CARD_ID:urls,getFieldEnvironmentForCardId:get}=
    await import('../src/ui/FieldEnvironmentRegistry.js');
  const view=setup();
  const map=view.scene.environment;
  const samples=new Set();
  const ids=Object.keys(urls);
  assert.equal(ids.length,339);
  const marker=()=>[176,6412,20082,67180,73489,78069].map(i=>map.image.data.slice(i,i+4).join(',')).join('/');
  let first,before;
  for(const id of ids){
    const env=get(id),snapshot=JSON.stringify(env);
    view.updateEnvironment(env);
    assert.equal(view.scene.environment,map);
    assert.equal(view.scene.background,null);
    assert.equal(env.backdropFilter,'none');
    assert.equal(env.backdropUrl,urls[id]);
    assert.equal(JSON.stringify(env),snapshot);
    if(before!==undefined)assert.ok(map.version>before);
    before=map.version;
    view.updateEnvironment({environment:env});
    assert.equal(map.version,before);
    const mark=marker();
    first??=mark;
    samples.add(mark);
  }
  assert.ok(samples.size>325);
  view.updateEnvironment(get(ids[0]));
  assert.equal(marker(),first);
  view.dispose();
  for(const options of [{eco:true},{surface:false}]){
    const low=new RealDuelScene3D(options);
    low.renderer={shadowMap:{},setSize(){},render(){}};
    low._createScene();
    low.updateEnvironment(get(ids[0]));
    assert.equal(low.scene.environment,null);
    low.dispose();
  }
});
