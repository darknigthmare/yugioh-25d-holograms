import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { buildTokenMineralAnatomy } from '../src/ui/HologramTokenMineralModels.js';
import { buildTokenCircuitAnatomy } from '../src/ui/HologramTokenCircuitModels.js';
import { getTokenMonsterModelProfile } from '../src/ui/TokenMonsterModelProfiles.js';
import { HOLOGRAM_JOINTS, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';

// Triangle counts measured on de3821e in attack pose, including the pedestal.
const baseline = new Map([
  [18494512, 712], [88477150, 712], [41458362, 2316], [21830680, 1196],
  [2625940, 904], [34767866, 904], [48068379, 904], [85243785, 904],
  [94703022, 904], [11738490, 960], [70950699, 960]
]);

function withToken(id, inspect, defense = false) {
  const model = createHologramMonsterModel({ id, type: 'Token Monster', isToken: true }, { defense });
  const rig = model.userData.poseRig;
  try { return inspect(model); }
  finally {
    disposeTokenAtlasModel(model);
    assert.equal(rig.disposed, true);
  }
}

test('mineral and circuit models retain depth, finite normals and bounded geometry in both poses', () => {
  for (const [id, triangles] of baseline) for (const defense of [false, true]) {
    withToken(id, model => {
      assert.equal(model.userData.profile.id, `token-${id}`);
      assert.equal(model.userData.profile.tokenVisual.referenceImageId, null);
      assert.ok(model.children.length <= 5);
      assert.ok(model.userData.triangleCount <= triangles * 5 + (defense ? 568 : 0));
      const box = new THREE.Box3(), vector = new THREE.Vector3();
      for (const { geometry } of model.children) {
        const { position, normal, hologramJoint } = geometry.attributes;
        for (const attribute of Object.values(geometry.attributes)) {
          assert.equal(attribute.count, position.count);
          assert.ok(attribute.array.every(Number.isFinite));
        }
        for (let i = 0; i < position.count; i++) {
          if (hologramJoint.getX(i) === HOLOGRAM_JOINTS.BASE) continue;
          box.expandByPoint(vector.fromBufferAttribute(position, i));
          assert.ok(Math.abs(vector.fromBufferAttribute(normal, i).length() - 1) < .001);
        }
      }
      assert.ok(box.min.y >= 0 && box.max.y < 3.5, `${id} above the playmat`);
      assert.ok(box.min.x > -1.65 && box.max.x < 1.65);
      assert.ok(box.max.z - box.min.z > .75, `${id} has volume without its pedestal`);
    }, defense);
  }
});

test('the eleven mineral and circuit identities have distinct solids, with both Link poses interlocked', () => {
  const solids = new Map();
  for (const id of baseline.keys()) {
    const hash = withToken(id, model => {
      const digest = createHash('sha256');
      for (const mesh of model.children) digest.update(mesh.geometry.attributes.position.array);
      return digest.digest('hex');
    });
    solids.set(id, hash);
  }
  for (const id of [48068379,85243785]) {
    withToken(id, ({userData:{partNames}}) => {
      for (const side of [-1,1]) assert.ok(partNames.includes('token-link-loop-'+side));
      assert.equal(partNames.filter(n => n.startsWith('token-link-fin-light-')).length,id === 85243785 ? 4 : 0);
    });
  }
  assert.equal(new Set(solids.values()).size, 11);
});

test('cut gems are closed, with each edge shared by two oppositely wound facets', () => {
  for (const id of [18494512, 88477150, 41458362]) {
    let crystals = 0;
    const helpers = {
      sphere() {}, rod() {}, ring() {},
      part(name, geometry) {
        try {
          // The custom cut is the only source of vertex colours before batching.
          if (!geometry.hasAttribute('color')) return;
          crystals++;
          const edges = new Map();
          const position = geometry.attributes.position;
          for (let i = 0; i < position.count; i += 3) {
            const vertices = [0, 1, 2].map(offset => new THREE.Vector3().fromBufferAttribute(position, i+offset).toArray().join(','));
            for (let n = 0; n < 3; n++) {
              const a = vertices[n], b = vertices[(n+1)%3];
              assert.notEqual(a,b);
              const edge = a < b ? `${a}/${b}` : `${b}/${a}`;
              const signs = edges.get(edge) || [];
              signs.push(a < b ? 1 : -1);
              edges.set(edge, signs);
            }
          }
          for (const signs of edges.values()) {
            assert.equal(signs.length, 2, name);
            assert.equal(signs[0], -signs[1], name);
          }
        } finally { geometry.dispose(); }
      }
    };
    assert.equal(buildTokenMineralAnatomy(getTokenMonsterModelProfile(id), helpers), true);
    assert.ok(crystals >= 12);
  }
});

test('clockwork has a full dial, reverse gears and articulated fins, and geode knuckles share their palm joint', () => {
  withToken(21830680, model => {
    const names = model.userData.partNames;
    assert.equal(names.filter(name => name.startsWith('token-clock-hour-marker-')).length, 12);
    assert.equal(names.filter(name => name.startsWith('token-clock-minute-')).length, 48);
    assert.equal(names.filter(name => name.startsWith('token-clock-wheel-')).length, 2);
    for (const side of [-1, 1]) {
      const fins = names.filter(name => name.startsWith(`wing-${side}-clock-fin-`));
      assert.equal(fins.length, 3);
      assert.ok(fins.every(name => resolveHologramPartJoint(name) === (side < 0 ? HOLOGRAM_JOINTS.LEFT_WING : HOLOGRAM_JOINTS.RIGHT_WING)));
    }
  });
  withToken(41458362, model => {
    for (const side of [-1, 1]) {
      const parts = model.userData.partNames.filter(name => name.startsWith(`hand-${side}-glimmer-`));
      assert.equal(parts.filter(name => name.includes('knuckle')).length, 3);
      const joint = resolveHologramPartJoint(`hand-${side}-glimmer-palm`);
      assert.ok(parts.every(name => resolveHologramPartJoint(name) === joint));
    }
  });
});

for (const id of [48068379,85243785]) test(`Link rings ${id} cross through the openings without their tubes intersecting`, () => {
  const loops = [];
  const helpers = {
    part(name, geometry, material, position, scale, rotation) {
      try {
        if (!name.startsWith('token-link-loop-')) return;
        const { radius, tube, tubularSegments } = geometry.parameters;
        const center = new THREE.Vector3(...position);
        const orientation = new THREE.Euler(...rotation);
        const normal = new THREE.Vector3(0,0,1).applyEuler(orientation);
        const points = Array.from({ length: tubularSegments }, (_, i) => {
          const a = i*Math.PI*2/tubularSegments;
          return new THREE.Vector3(Math.cos(a)*radius, Math.sin(a)*radius, 0)
            .multiply(new THREE.Vector3(...scale)).applyEuler(orientation).add(center);
        });
        loops.push({ center, normal, points, tube: tube*Math.max(...scale), radius });
      } finally { geometry.dispose(); }
    }
  };
  assert.ok(buildTokenCircuitAnatomy(getTokenMonsterModelProfile(id), helpers));
  assert.equal(loops.length, 2);
  const [a,b] = loops;
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(a.normal, a.center);
  const through = [];
  const edges = ring => ring.points.map((p,i) => new THREE.Line3(p, ring.points[(i+1) % ring.points.length]));
  for (const edge of edges(b)) {
    const hit = plane.intersectLine(edge, new THREE.Vector3());
    // The crossing can fall exactly on a sampled vertex. Both adjacent
    // segments then report the same physical intersection.
    if (hit && hit.distanceTo(a.center) < a.radius && !through.some(p => p.distanceTo(hit) < 1e-8)) through.push(hit);
    for (const other of edges(a)) {
      const ray = new THREE.Ray(edge.start, edge.delta(new THREE.Vector3()).normalize());
      const nearest = new THREE.Vector3();
      const distance = Math.sqrt(ray.distanceSqToSegment(other.start, other.end, nearest));
      if (nearest.distanceTo(edge.start) <= edge.distance()) assert.ok(distance > a.tube + b.tube);
    }
  }
  assert.equal(through.length, 1);
});
