import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { POPULAR_STAPLE_PROFILES, buildPopularStapleAnatomy } from '../src/ui/HologramPopularStapleModels.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { HOLOGRAM_JOINTS, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';

// Inspect the actual unmerged positions before batching strips the part names.
function measure(id) {
  const parts = new Map();
  function store(name, bounds) {
    assert.ok(!parts.has(name), name);
    parts.set(name, bounds);
  }
  const center = name => {
    assert.ok(parts.has(name), name);
    return parts.get(name).getCenter(new Vector3());
  };
  const ok = buildPopularStapleAnatomy(POPULAR_STAPLE_PROFILES[id], {
    part(name, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
      try {
        const transform = new Matrix4().compose(new Vector3(...position),
          new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale));
        geometry.applyMatrix4(transform);
        geometry.computeBoundingBox();
        store(name, geometry.boundingBox.clone());
      } finally { geometry.dispose(); }
    },
    sphere(name, material, at, radii) {
      store(name, new Box3().setFromCenterAndSize(new Vector3(...at), new Vector3(...radii).multiplyScalar(2)));
    },
    rod(name, material, start, end) {
      store(name, new Box3().setFromPoints([new Vector3(...start), new Vector3(...end)]));
    }
  });
  assert.equal(ok, true);
  return { parts, center };
}

test('Cyber Dragon raises its muzzle over the hinged jaw and its lower coil runs in front of the tail', () => {
  const { parts, center } = measure('70095154');
  const jaw = 'jaw-cyber-pointed-lower-plate';
  const muzzle = center('cyber-long-angular-upper-muzzle');
  assert.ok(muzzle.x > .42 && muzzle.y - center(jaw).y > .32);
  assert.equal(resolveHologramPartJoint(jaw), HOLOGRAM_JOINTS.JAW);
  assert.equal(resolveHologramPartJoint('jaw-cyber-red-mouth-interior'), HOLOGRAM_JOINTS.JAW);
  assert.ok(center('cyber-segment-13-silver-shell').z - center('cyber-segment-3-silver-shell').z > 1);
  for (let i = 0; i < 18; i++) {
    const a = parts.get('cyber-segment-' + i + '-dark-connector');
    const b = parts.get('cyber-segment-' + (i + 1) + '-dark-connector');
    assert.ok(a.intersectsBox(b), 'body continuity ' + i);
  }
});

test('Neos has a swept crest, forward chest ornament and mirrored shoulder contours', () => {
  const { parts, center } = measure('89943723');
  const crest = parts.get('neos-swept-single-crown');
  assert.ok(crest.max.x - crest.min.x > .63 && crest.max.y > 3.88);
  assert.ok(center('neos-blue-chest-orb').z > center('neos-pectoral-left').z);
  const left = center('neos-pointed-shoulder-plate--1'), right = center('neos-pointed-shoulder-plate-1');
  assert.ok(left.x < -.56 && Math.abs(left.x + right.x) < .001);
  assert.equal(resolveHologramPartJoint('upper-arm-1-neos-elbow'), HOLOGRAM_JOINTS.WEAPON);
});

test('Utopia carries the number on the high shoulder and reaches across the foreground', () => {
  const { parts, center } = measure('84013237');
  const shell = parts.get('utopia-raised-right-number-shoulder-shell');
  assert.ok(shell.min.y > center('utopia-shoulder-white-shell--1').y);
  for (let i = 0; i < 10; i++) {
    const spot = center('utopia-pink-39-stroke-' + i);
    assert.ok(spot.x >= shell.min.x && spot.x <= shell.max.x && spot.y > shell.min.y && spot.y < shell.max.y);
  }
  assert.ok(center('hand-1-utopia-dark-glove').z - center('hand--1-utopia-dark-glove').z > 1.45);
  assert.equal(resolveHologramPartJoint('gauntlet-1-utopia-cuff-ridge'), HOLOGRAM_JOINTS.WEAPON);
});

test('Envoy raises the nearer hand clear of its face and wears the long crest on the far side', () => {
  const { center, parts } = measure('72989439');
  const near = center('hand-1-bls-dark-glove'), far = center('hand--1-bls-dark-glove');
  assert.ok(near.x < 0 && near.y > far.y + .48 && near.z > far.z + .55);
  assert.ok(parts.get('bls-long-black-gold-shield').min.x > .65);
  assert.ok(parts.get('sword-bls-broad-silver-blade').max.x < center('bls-green-visible-face').x);
  for (const name of ['hand-1-bls-finger-0', 'hand-1-bls-thumb', 'gauntlet-1-bls-cuff-inlay']) {
    assert.equal(resolveHologramPartJoint(name), HOLOGRAM_JOINTS.WEAPON);
  }
});

test('Blossom floats diagonally with a lifted sleeve and petals around the silhouette', () => {
  const { center, parts } = measure('14558127');
  assert.ok(center('ash-visible-face').x < -.31 && center('ash-flared-white-kimono-skirt').x > .1);
  const sleeve = 'mage-glove-1-ash-large-sleeve';
  assert.ok(center(sleeve).y > center('ash-left-large-sleeve').y + .31);
  assert.ok(center('ash-small-bare-foot-1').x > .71);
  assert.ok(center('ash-small-bare-foot--1').y > center('ash-small-bare-foot-1').y + .16);
  assert.equal(resolveHologramPartJoint(sleeve), HOLOGRAM_JOINTS.STAFF);
  assert.equal(resolveHologramPartJoint('mage-glove-1-ash-hem-fold-1'), HOLOGRAM_JOINTS.STAFF);
  assert.ok([...parts.keys()].filter(name => name.startsWith('ash-falling-petal-')).length >= 8);
});

test('Staples fit the board column and have non-degenerate triangles in both positions', () => {
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const id of Object.keys(POPULAR_STAPLE_PROFILES)) for (const defense of [false, true]) {
    const model = createHologramMonsterModel({ id }, { defense });
    try {
      const { min, max } = new Box3().setFromObject(model);
      assert.ok(min.y >= (defense ? -.08 : 0) && min.x >= -1.125 && min.z >= -1.125, id);
      assert.ok(max.x <= 1.125 && max.z <= 1.125, id);
      for (const mesh of model.children) {
        const { position, normal } = mesh.geometry.attributes;
        for (let i = 0; i < position.count; i += 3) {
          a.fromBufferAttribute(position, i);
          b.fromBufferAttribute(position, i + 1).sub(a);
          c.fromBufferAttribute(position, i + 2).sub(a);
          assert.ok(b.cross(c).lengthSq() > 1e-18, id);
          for (let j = i; j < i + 3; j++) assert.ok(Math.abs(a.fromBufferAttribute(normal, j).lengthSq() - 1) < .001, id);
        }
      }
    } finally {
      for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
  }
});
