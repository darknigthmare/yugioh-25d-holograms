import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BoxGeometry, CatmullRomCurve3, Group, Mesh, OrthographicCamera, PerspectiveCamera, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3
} from 'three';
import { createModelScreenLod, expandModelPart, mergeModelParts } from '../src/ui/ModelScreenLod.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';
import { createDuelistAvatarModel } from '../src/ui/DuelistAvatarModels.js';

function batch(parts) {
  const expanded = parts.map(expandModelPart);
  const mesh = new Mesh(mergeModelParts(expanded));
  for (const part of [...parts, ...expanded]) part.dispose();
  return mesh;
}

const front = () => new OrthographicCamera(-1, 1, 1, -1, .1, 100);

test('the reduced grid keeps outward winding, both poles and untouched neighbouring triangles', () => {
  const curve = new CatmullRomCurve3([new Vector3(), new Vector3(1, 1, 0), new Vector3(2, 1, .25)]);
  const mesh = batch([new BoxGeometry(), new SphereGeometry(1, 20, 12), new TorusGeometry(1, .1, 8, 24),
    new TubeGeometry(curve, 16, .08, 12), new SphereGeometry(1, 20, 12, 0, Math.PI)]);
  const full = mesh.geometry;
  const lod = createModelScreenLod(mesh, new Vector3(), 1);
  lod.update(front(), 200);
  const { index, attributes: { position, normal } } = mesh.geometry;
  assert.equal(index.count / 3, 12 + 100 + 96 + 96 + 440);
  for (let i = 0; i < index.count; i += 3) {
    const [ia, ib, ic] = index.array.subarray(i, i + 3);
    const [a, b, c] = [ia, ib, ic].map(j => new Vector3().fromBufferAttribute(position, j));
    const direction = new Vector3().fromBufferAttribute(normal, ia);
    assert.ok(b.sub(a).cross(c.sub(a)).dot(direction) > 0);
  }
  assert.equal(index.array.at(-1), position.count - 1);
  lod.dispose();
  assert.equal(mesh.geometry, full);
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('projected size, zoom and hysteresis select one cached index and restore the original rig and shadows', () => {
  const model = createHologramMonsterModel({ id: 88819587 }, { defense: true });
  const body = model.children.find(m => m.name.endsWith('-body'));
  const { geometry: full, customDepthMaterial, customDistanceMaterial } = body;
  const lod = createModelScreenLod(model, new Vector3(), 1);
  const camera = front();
  lod.update(camera, 300);
  assert.equal(body.geometry, full);
  lod.update(camera, 260);
  const low = body.geometry;
  assert.ok(low.index.count < full.attributes.position.count);
  for (const [name, attr] of Object.entries(full.attributes)) assert.equal(low.attributes[name], attr);
  assert.equal(low.boundingSphere, full.boundingSphere);
  const action = createHologramPoseAnimation(model, { kind: 'attack' });
  assert.ok(action.update(.4));
  model.rotation.y = Math.PI / 3;
  lod.update(camera, 300);
  assert.equal(body.geometry, low);
  assert.equal(body.customDepthMaterial, customDepthMaterial);
  assert.equal(body.customDistanceMaterial, customDistanceMaterial);
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  lod.update(camera, 300);
  assert.equal(body.geometry, full);
  const view = new PerspectiveCamera(45, 1, .1, 100);
  view.position.z = 8;
  lod.update(view, 640);
  assert.equal(body.geometry, low);
  view.position.z = 4;
  lod.update(view, 640);
  assert.equal(body.geometry, full);
  let retired = 0;
  low.addEventListener('dispose', () => retired++);
  assert.equal(retired, 0);
  lod.dispose();
  lod.dispose();
  assert.equal(retired, 1);
  action.dispose();
  disposeTokenAtlasModel(model);
});

test('a laterally cropped camera uses optical depth, including its parent transform', () => {
  const mesh = batch([new SphereGeometry(1, 20, 12)]);
  const full = mesh.geometry;
  const center = new Vector3();
  const lod = createModelScreenLod(mesh, center, 1);
  const rig = new Group();
  const camera = new PerspectiveCamera(60, 2, .1, 100);
  rig.add(camera);
  rig.position.z = 8;
  camera.position.x = 2;
  lod.update(camera, 640);
  const small = mesh.geometry;
  assert.notEqual(small, full);
  rig.position.z = 3.4;
  lod.update(camera, 640);
  assert.equal(mesh.geometry, full);
  camera.position.x = 2.8;
  lod.update(camera, 536);
  assert.equal(mesh.geometry, full, 'horizontal framing does not downsample a close-up');
  center.z = -3;
  lod.update(camera, 536);
  assert.equal(mesh.geometry, small);
  lod.dispose();
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('skinned avatar gestures keep the same skeleton, weights and materials at small sizes', () => {
  const avatar = createDuelistAvatarModel('yugi');
  const originals = new Map();
  avatar.group.traverse(mesh => {
    if (mesh.isSkinnedMesh) originals.set(mesh, [mesh.geometry, mesh.skeleton, mesh.material]);
  });
  const lod = createModelScreenLod(avatar.group, new Vector3(), 1);
  lod.update(front(), 160);
  assert.ok(avatar.playGesture('casting'));
  avatar.update(.2);
  assert.ok([...originals.keys()].some(mesh => mesh.geometry.index));
  for (const [mesh, [original, skeleton, material]] of originals) {
    assert.equal(mesh.skeleton, skeleton);
    assert.equal(mesh.material, material);
    assert.equal(mesh.geometry.attributes.skinWeight, original.attributes.skinWeight);
    assert.equal(mesh.geometry.attributes.skinIndex, original.attributes.skinIndex);
  }
  lod.dispose();
  for (const [mesh, [original]] of originals) assert.equal(mesh.geometry, original);
  avatar.dispose();
});

test('large multi-part batches keep 32-bit indices and return to full detail on disposal', () => {
  const mesh = batch(Array.from({ length: 51 }, () => new SphereGeometry(1, 20, 12)));
  const lod = createModelScreenLod(mesh, new Vector3(), 1);
  lod.update(front(), 160);
  assert.ok(mesh.geometry.index.array instanceof Uint32Array);
  assert.ok(mesh.geometry.index.array.at(-1) > 65535);
  lod.dispose();
  assert.equal(mesh.geometry.index, null);
  mesh.geometry.dispose();
  mesh.material.dispose();
});
