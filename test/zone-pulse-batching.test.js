import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, PerspectiveCamera, Color, Matrix4, ShaderLib } from 'three';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { HOLOGRAM_JOINTS } from '../src/ui/HologramPoseAnimation.js';

function setup() {
  const view = new RealDuelScene3D();
  view.scene = new Scene();
  view.camera = new PerspectiveCamera();
  view.renderer = { render() {} };
  return view;
}
const zones = Array.from({ length: 12 }, (_, i) => ({
  owner: i < 5 || i === 10 ? 'player' : 'opponent', faceUp: true,
  zoneIndex: i < 10 ? i % 5 : i - 10, zoneType: i < 10 ? 'main' : 'extra',
  position: i % 2 ? 'defense' : 'attack', card: {}
}));

function inspectInstances(view) {
  const anchors = [...view._fieldHolograms.values()];
  assert.equal(view._pulseBatches.reduce((n, batch) => n + batch.count, 0), anchors.length);
  const matrix = new Matrix4(), color = new Color();
  for (const { object, layer, instance } of anchors) {
    const batch = view._pulseBatches[layer];
    assert.equal(object.children[0].visible, false);
    assert.ok(batch.visible && instance < batch.count);
    batch.getMatrixAt(instance, matrix);
    batch.getColorAt(instance, color);
    assert.deepEqual(matrix.elements, object.matrix.elements.map(Math.fround));
    assert.equal(color.getHex(), object.children[0].material.color.getHex());
    const { pose, life } = object.userData.poseRig;
    const { zoneTilt, zoneMotion } = batch.geometry.attributes;
    assert.equal(zoneTilt.getX(instance), Math.fround(pose.value.z));
    assert.deepEqual(Array.from(zoneMotion.array.slice(4*instance, 4*instance+4)), life.value.toArray().map(Math.fround));
  }
}

test('twelve acting zones stay on the correct side of the seams as the camera turns, without idle uploads', () => {
  const view = setup();
  view.updateFieldHolograms(zones);
  assert.deepEqual(view._pulseBatches.map(b => b.count), [7,5]);
  inspectInstances(view);
  const batch = view._pulseBatches[0];
  assert.equal(batch.material.forceSinglePass, true);
  const shader = { vertexShader: ShaderLib.basic.vertexShader };
  batch.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /hologramRotateX\(zoneTilt\), zoneMotion/);
  const { zoneMotion } = batch.geometry.attributes;
  const version = zoneMotion.version;
  view.render();
  assert.equal(zoneMotion.version, version);
  for (const [i, zone] of zones.entries()) {
    assert.equal(view._startMonsterPose(zone, ['attack','recoil','casting','summon'][i%4], 0, 900), true);
  }
  view._updateMonsterPoses(300);
  view.render();
  assert.equal(zoneMotion.version, version + 1);
  inspectInstances(view);
  const first = view._fieldHolograms.values().next().value;
  assert.equal(first.layer, 0);
  view.camera.rotation.y = Math.PI;
  view.render();
  assert.equal(first.layer, 1);
  inspectInstances(view);
  view._updateMonsterPoses(905);
  view.render();
  assert.equal(view._monsterPoses.size, 0);
  inspectInstances(view);
  view.updateFieldHolograms([]);
});

test('removing concealed cards updates slots, reuses the batch and returns to a single ring without stale GPU buffers', () => {
  const view = setup();
  view.updateFieldHolograms(zones);
  const batch = view._pulseBatches[0];
  let released = 0;
  for (const resource of view._pulseBatches.flatMap(b => [b, b.geometry, b.material])) resource.addEventListener('dispose', () => released++);
  view._startMonsterPose(zones[0], 'recoil', 0, 900);
  view.updateFieldHolograms([{ ...zones[0], hidden:true, get card() { throw Error('private'); } }, ...zones.slice(1)]);
  assert.equal(view._monsterPoses.size, 0);
  assert.equal(view._pulseBatches[0], batch);
  assert.equal(batch.count, 6);
  inspectInstances(view);
  assert.equal(released, 0);
  view.updateFieldHolograms([zones[2]]);
  assert.equal(view._pulseBatches.length, 0);
  assert.equal(released, 6);
  assert.equal(view.scene.children.length, 1);
  assert.equal(view.scene.children[0].children[0].visible, true);
  view.updateFieldHolograms([]);
  assert.equal(view.scene.children.length, 0);
  assert.equal(released, 6);
});

test('untextured hologram buffers retain one non-normalized byte per joint and no unused UVs', () => {
  const known=new Set(Object.values(HOLOGRAM_JOINTS));
  for (const card of [{ id: '89631139' }, { id: '176393', isToken: true, type: 'Token Monster' }]) {
    const model = createHologramMonsterModel(card);
    for (const mesh of model.children) {
      const { uv, hologramJoint, position } = mesh.geometry.attributes;
      assert.equal(uv, undefined);
      assert.equal(mesh.material.map, null);
      assert.ok(hologramJoint.array instanceof Uint8Array);
      assert.equal(hologramJoint.normalized, false);
      assert.equal(hologramJoint.array.byteLength, position.count);
      assert.ok(hologramJoint.array.every(x => known.has(x)));
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});
