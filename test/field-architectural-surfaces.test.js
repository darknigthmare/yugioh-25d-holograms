import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { FIELD_GEOMETRY_THREE } from '../src/ui/FieldGeometryThree.js';
import { getFieldEnvironmentForCardId } from '../src/ui/FieldEnvironmentRegistry.js';
import {
  createFieldEnvironmentGeometry, disposeFieldEnvironmentGeometry
} from '../src/ui/FieldEnvironmentGeometry.js';

const build = id => createFieldEnvironmentGeometry(FIELD_GEOMETRY_THREE, getFieldEnvironmentForCardId(id));
const prop = (root, name) => root.children.find(mesh => mesh.userData.instanceNames.includes(name));

function checkSolid(shape, radius) {
  const { position, normal, color } = shape.attributes;
  shape.computeBoundingBox();
  assert.deepEqual(shape.boundingBox.min.toArray(), [-radius, -.5, -radius]);
  assert.deepEqual(shape.boundingBox.max.toArray(), [radius, .5, radius]);
  assert.equal(color.count, position.count);
  assert.ok(Math.min(...color.array) > 0 && Math.max(...color.array) <= 1);
  assert.ok(Math.min(...color.array) < .7, 'base of the solid has baked contact shading');

  // Hard edges have split normals. Join coincident positions for the
  // manifold check, and check winding against the actual lighting normals.
  const edges = new Map();
  for (let i = 0; i < shape.index.count; i += 3) {
    const vertices = [0, 1, 2].map(j => shape.index.getX(i + j));
    const points = vertices.map(index => new Vector3().fromBufferAttribute(position, index));
    const [a, b, c] = points;
    const face = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    assert.ok(Math.abs(a.y) === .5 && a.x === 0 && a.z === 0
      ? face.y * a.y > 0 : face.x * a.x + face.z * a.z > 0, 'outside faces point outwards');
    for (let j = 0; j < 3; j += 1) {
      assert.ok(face.dot(new Vector3().fromBufferAttribute(normal, vertices[j])) > .99);
      const edge = [points[j], points[(j + 1) % 3]].map(v => v.toArray().join(',')).sort().join('/');
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
  }
  assert.ok(edges.size > 0 && [...edges.values()].every(count => count === 2), 'no cracks or duplicate faces');
}

test('beveled stone courses and round drums are closed, bounded and instanced', () => {
  const group = build('43338320');
  const tiers = prop(group, 'mementomictlan-copper-red-ziggurat-tier');
  const bowls = prop(group, 'mementomictlan-large-black-round-brazier');
  assert.equal(tiers.geometry.name, 'field-cut-block');
  assert.equal(bowls.geometry.name, 'field-cut-drum');
  checkSolid(tiers.geometry, .5);
  checkSolid(bowls.geometry, 1);
  assert.equal(tiers.material.vertexColors, true);
  assert.equal(tiers.count, 6, 'four tiers and two plinths share one draw');
  assert.equal(group.userData.drawCallCount, 5);
  assert.equal(group.userData.materialCount, 4);
  disposeFieldEnvironmentGeometry(group);
});

test('grooves are recessed geometry, with closed collars and no new draws', () => {
  const group = build('84171830');
  const columns = prop(group, 'monarch-domain-tall-chamber-column');
  const p = columns.geometry.attributes.position;
  assert.equal(columns.geometry.name, 'field-fluted-column');
  checkSolid(columns.geometry, 1);
  const grooves = new Set();
  for (let i = 0; i < p.count; i += 1) {
    if (Math.abs(p.getY(i)) < .45 && Math.hypot(p.getX(i), p.getZ(i)) < .88) {
      grooves.add([p.getX(i), p.getZ(i)].join(','));
    }
  }
  assert.equal(grooves.size, 12);
  assert.equal(columns.count, 6);
  assert.equal(group.userData.drawCallCount, 6);
  const light = prop(group, 'monarch-domain-white-overhead-light-shaft');
  assert.equal(light.material.vertexColors, false);
  assert.ok(light.material.emissive.getHex() > 0);
  disposeFieldEnvironmentGeometry(group);
});

test('a shared paint on custom shapes keeps its lighting and the surface cache disposes once', () => {
  const group = build('56433456');
  const front = prop(group, 'sanctuary-six-front-fluted-column');
  const gallery = prop(group, 'sanctuary-curved-right-side-gallery');
  assert.equal(front.geometry.name, 'field-fluted-column');
  assert.ok(gallery.geometry.userData.continuousCurve);
  assert.equal(front.material, gallery.material);
  assert.equal(gallery.material.vertexColors, false);
  let disposed = 0;
  front.geometry.addEventListener('dispose', () => disposed++);
  disposeFieldEnvironmentGeometry(group);
  disposeFieldEnvironmentGeometry(group);
  assert.equal(disposed, 1);
});
