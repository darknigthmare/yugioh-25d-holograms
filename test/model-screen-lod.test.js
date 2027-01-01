import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BoxGeometry, CatmullRomCurve3, Group, Mesh, OrthographicCamera, PerspectiveCamera, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3
} from 'three';
import { createModelScreenLod, expandModelPart, mergeModelParts } from '../src/ui/ModelScreenLod.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import { sculptor, soften } from '../src/ui/HologramSculpt.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';
import { createDuelistAvatarModel } from '../src/ui/DuelistAvatarModels.js';

function batch(parts) {
  const expanded = parts.map(expandModelPart);
  const mesh = new Mesh(mergeModelParts(expanded));
  for (const part of [...parts, ...expanded]) part.dispose();
  return mesh;
}

const front = () => new OrthographicCamera(-1, 1, 1, -1, .1, 100);

test('sculpted rings keep both cap fans, authored sections and a welded seam at a distance', () => {
  const rows = [[0, 0, 0, 1], [0, .35, 0, .86], [0, 1, 0, .78]];
  const parts = [];
  const { sweep } = sculptor({ part: (_, geometry) => parts.push(geometry) });
  sweep('a', 'body', '#fafafa', soften(rows), 11);
  sweep('b', 'body', '#fdfdfd', rows.map(([x, ...rest]) => [x + 4, ...rest]), 9, { cap: false });
  const mesh = batch(parts);
  const full = mesh.geometry;
  const lod = createModelScreenLod(mesh, new Vector3(), 1);
  lod.update(front(), 160);
  const { index, attributes: { position, color } } = mesh.geometry;
  assert.ok(index.count < full.attributes.position.count);
  assert.equal(color, full.attributes.color);
  const edges = new Map(), sections = new Set();
  const point = i => new Vector3().fromBufferAttribute(position, index.getX(i));
  for (let i = 0; i < index.count; i += 3) {
    const points = [point(i), point(i + 1), point(i + 2)];
    for (let j = 0; j < 3; j++) {
      const a = points[j], b = points[(j + 1) % 3];
      sections.add(Number(a.y.toFixed(2)));
      const key = [a.toArray().join(), b.toArray().join()].sort().join('/');
      const edge = edges.get(key) || { count: 0, openEnd: a.x > 2 && a.y === b.y && (a.y === 0 || a.y === 1) };
      edge.count++;
      edges.set(key, edge);
    }
    const [a, b, c] = points;
    // Measure against the interior, since the rim normals interpolate
    // between the side wall and its cap on a welded mesh.
    const inside = new Vector3(a.x > 2 ? 4 : 0, .5, 0);
    assert.ok(b.sub(a).cross(c.sub(a)).dot(a.sub(inside)) > 0);
  }
  assert.deepEqual([...sections].sort(), [0, .35, 1]);
  assert.ok([...edges.values()].some(e => e.openEnd));
  for (const edge of edges.values()) assert.equal(edge.count, edge.openEnd ? 1 : 2);
  lod.dispose();
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('distant street actors reduce submitted triangles without breaking pose or shadow batches', () => {
  for (const id of [91152256, 44287299, 14898066, 48305365, 15025844, 97590747, 70781052, 5053103,
    13039848, 32452818, 46986414, 66602787, 64428736, 41392891, 88819587, 89631139, 74677422, 23995346]) {
    const model = createHologramMonsterModel({ id }, { projection: false });
    const lod = createModelScreenLod(model, new Vector3(), 1);
    const saved = model.children.map(mesh => [mesh.geometry, mesh.customDepthMaterial, mesh.customDistanceMaterial]);
    try {
      const full = model.userData.triangleCount;
      let low = 0;
      const a = new Vector3(), b = new Vector3(), c = new Vector3();
      lod.update(front(), 160);
      for (const [k, mesh] of model.children.entries()) {
        const [original, shadow, distance] = saved[k];
        const { index, attributes: { position, hologramJoint, hologramSoft } } = mesh.geometry;
        assert.equal(position, original.attributes.position);
        assert.equal(mesh.customDepthMaterial, shadow);
        assert.equal(mesh.customDistanceMaterial, distance);
        low += (index ?? position).count / 3;
        if (!index) continue;
        for (let i = 0; i < index.count; i += 3) {
          for (let j = 0; j < 3; j++) {
            const corner = index.getX(i + j);
            assert.ok(corner < position.count, id);
            assert.equal(hologramJoint.getX(corner), hologramJoint.getX(index.getX(i)), id);
            if (hologramSoft) assert.equal(hologramSoft.getX(corner), hologramSoft.getX(index.getX(i)), id);
          }
          a.fromBufferAttribute(position, index.getX(i));
          b.fromBufferAttribute(position, index.getX(i + 1));
          c.fromBufferAttribute(position, index.getX(i + 2));
          assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-18, id);
        }
      }
      assert.ok(low > 0 && low < full, id);
      lod.update(front(), 500);
      assert.ok(model.children.every((mesh, i) => mesh.geometry === saved[i][0]));
    } finally { lod.dispose(); disposeTokenAtlasModel(model); }
  }
});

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
