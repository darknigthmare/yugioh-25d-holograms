import test from 'node:test';
import assert from 'node:assert/strict';
import { DynamicDrawUsage, Matrix4, Vector3 } from 'three';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';

const attack = { kind: 'attack', attackStage: 'impact', card: { id: '23771716' }, source: [1, 2, 3], target: [5, 2, 6] };
const field = { kind: 'activate', card: { id: '22702055' }, source: [1, .6, 3] };
const surges = { profile: 'torrential-tribute', source: [0, .6, 2],
  destructionSlots: [[-3, .6, -2], [3, .6, 2]] };
const get = (fx, name) => fx.group.getObjectByName(name);
function sample(fx, t, i = 0) {
  fx.update(t);
  const matrix = new Matrix4();
  get(fx, 'water-spray').getMatrixAt(i, matrix);
  return { point: new Vector3().setFromMatrixPosition(matrix).add(fx.group.position),
    axis: new Vector3().setFromMatrixColumn(matrix, 1) };
}

test('water follows the confirmed projectile, with no sparks, ring or spray ahead of it', () => {
  for (const extra of [{ attackStage: 'charge' }, { private: true }, { reducedMotion: true },
    { hidden: true }, { faceDown: true }, { profile: 'dark-magic' }, { profile: 'dragon-flame' }]) {
    const fx = createCombatVisualEffect({ ...attack, ...extra });
    assert.equal(get(fx, 'water-spray'), undefined);
    fx.dispose();
  }
  const fx = createCombatVisualEffect(attack);
  const trail = get(fx, 'projectile-trails');
  assert.ok(trail.isInstancedMesh && trail.count === 5);
  const ring = get(fx, 'impact-wave');
  const ball = get(fx, 'projectile');
  fx.update(.55);
  for (const name of ['energy-sparks', 'impact-wave', 'water-spray']) assert.equal(get(fx, name).visible, false);
  assert.ok(ball.position.distanceTo(ring.position) > 0);
  fx.update(.56);
  assert.ok(ring.visible && ball.position.equals(ring.position));
  const target = new Vector3(...attack.target);
  const forward = target.clone().sub(new Vector3(...attack.source)).normalize();
  for (const t of [.65, .76]) {
    const { point, axis } = sample(fx, t);
    const velocity = sample(fx, t + .001).point.sub(sample(fx, t - .001).point);
    assert.ok(point.clone().sub(target).dot(forward) > 0);
    assert.ok(velocity.normalize().dot(axis.normalize()) > .9999);
    assert.equal(axis.y > 0, t === .65);
  }
  fx.update(.82);
  assert.equal(trail.visible, false);
  assert.equal(ball.visible, false);
  assert.equal(get(fx, 'water-spray').visible, true);
  fx.dispose();
});

test('water falls under constant gravity at each emitter and never continues below the surface', () => {
  const fx = createCombatVisualEffect(surges);
  assert.ok(sample(fx, .1).axis.length() > 0);
  assert.equal(sample(fx, .1, 11).axis.length(), 0, 'later slot waits for its own spout');
  const a = sample(fx, .1), b = sample(fx, .3), c = sample(fx, .5);
  assert.ok(a.axis.y > 0 && c.axis.y < 0);
  assert.ok(Math.abs((a.point.y + c.point.y - 2 * b.point.y) + .96) < 1e-5);
  for (let i = 0; i < 22; i++) {
    const slot = new Vector3(...surges.destructionSlots[Math.floor(i / 11)]);
    for (const t of [.01, .28, .53, .78, .999]) {
      const { point } = sample(fx, t, i);
      assert.ok(point.y >= slot.y && point.y <= slot.y + 3);
      assert.ok(Math.hypot(point.x - slot.x, point.z - slot.z) <= 1.56);
    }
  }
  fx.dispose();
});

test('one bounded spray draw per effect, with deterministic sampling and one release per GPU allocation', () => {
  for (const [options, count, budget] of [[attack, 18, 7], [field, 12, 9], [surges, 22, 5],
    [{ ...attack, target: attack.source }, 18, 7], [{ ...attack, target: [1, 5, 3] }, 18, 7],
    [{ ...surges, destructionSlots: Array(24).fill(surges.source) }, 264, 5]]) {
    const fx = createCombatVisualEffect(options);
    const spray = get(fx, 'water-spray');
    assert.ok(spray.isInstancedMesh && !spray.frustumCulled);
    assert.equal(spray.count, count);
    assert.equal(spray.instanceMatrix.usage, DynamicDrawUsage);
    assert.ok(fx.group.children.length <= budget);
    const released = new Map();
    for (const mesh of fx.group.children.filter(o => o.isInstancedMesh)) {
      for (const resource of [mesh, mesh.material, mesh.geometry]) {
        if (released.has(resource)) continue;
        released.set(resource, 0);
        resource.addEventListener('dispose', () => released.set(resource, released.get(resource) + 1));
      }
    }
    fx.update(.68);
    const expected = spray.instanceMatrix.array.slice();
    assert.ok(spray.visible && expected.every(Number.isFinite));
    fx.update(.8);
    assert.notDeepEqual(spray.instanceMatrix.array, expected);
    fx.update(.68);
    assert.deepEqual(spray.instanceMatrix.array, expected);
    fx.update(1);
    assert.equal(spray.visible, false);
    assert.ok(fx.dispose() && !fx.dispose());
    for (const n of released.values()) assert.equal(n, 1);
  }
});
