import test from 'node:test';
import assert from 'node:assert/strict';
import { DynamicDrawUsage, Matrix4, Vector3 } from 'three';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';

const fire = 'fire-embers', ice = 'ice-shards', lightning = 'lightning-arcs';
const source = [3, 1, 2], target = [-2, 1, -3];
const attack = (id, card = {}) => ({ kind: 'attack', attackStage: 'impact', card: { id, ...card }, source, target });
const get = (fx, name) => fx.group.getObjectByName(name);
const layers = fx => fx.group.children.filter(o => [fire, ice, lightning].includes(o.name));
function sample(fx, t, i = 0) {
  fx.update(t);
  const matrix = new Matrix4();
  layers(fx)[0].getMatrixAt(i, matrix);
  return { point: new Vector3().setFromMatrixPosition(matrix).add(fx.group.position),
    axis: new Vector3().setFromMatrixColumn(matrix, 1) };
}

test('elemental impacts follow public profiles and identifiers without interpreting the card text', () => {
  for (const [options, element] of [
    [attack('15808381'), fire], [attack('5361647', { attribute: 'FIRE' }), fire],
    [attack('52687916'), ice], [attack('001295442'), ice], [attack('18494512'), ice],
    [attack('52265835'), lightning], [attack('12296376', { race: 'Thunder' }), lightning],
    [attack('93483212'), lightning], [attack('23771716'), undefined],
    [attack('40640057', { name: 'Ice Barrier', name_en: 'Fire', desc: 'Thunder' }), undefined],
    [{ ...attack('52687916'), profile: 'dark-magic' }, undefined],
    [{ ...attack('52687916'), kind: 'destroy' }, undefined]
  ]) {
    const fx = createCombatVisualEffect(options);
    assert.deepEqual(layers(fx).map(o => o.name), element ? [element] : []);
    if (element) assert.equal(get(fx, 'energy-sparks'), undefined);
    if (fx.profile.id === 'water') assert.equal(get(fx, 'water-spray').count, 18);
    fx.dispose();
  }
});

test('no elemental payload during charge, negation, private or reduced motion events', () => {
  for (const flags of [{ hidden: true }, { faceDown: true }, { private: true }, { reducedMotion: true }]) {
    const fx = createCombatVisualEffect({ ...flags, kind: 'attack', card: {
      get id() { throw new Error('concealed'); }, get attribute() { throw new Error('concealed'); }
    } });
    assert.equal(fx.group.children.length, 0);
    fx.dispose();
  }
  for (const extra of [{ attackStage: 'charge' }, { kind: 'negate' }]) {
    const fx = createCombatVisualEffect({ ...attack('74677422'), ...extra });
    assert.deepEqual(layers(fx), []);
    fx.dispose();
  }
  const event = { type: 'field-source-change', target: 'player', resolved: true, active: true };
  for (const [id, element] of [['57554544', fire], ['7142724', ice], ['46552140', undefined]]) {
    const request = { ...event, card: { id } };
    assert.equal(createPublicCombatVisual({ ...request, negated: true }, {}), null);
    const fx = createCombatVisualEffect(createPublicCombatVisual(request, {}, () => source));
    assert.deepEqual(layers(fx).map(o => o.name), element ? [element] : []);
    fx.dispose();
  }
});

test('fire cools and curls upwards, ice tumbles back down, arcs fan out from the actual impact point', () => {
  const burn = createCombatVisualEffect(attack('15808381'));
  const early = sample(burn, .63), hot = get(burn, fire).instanceColor.getY(0);
  const late = sample(burn, .8);
  assert.ok(late.point.y > early.point.y && early.point.y > target[1]);
  assert.ok(get(burn, fire).instanceColor.getY(0) < hot);
  burn.dispose();

  const freeze = createCombatVisualEffect(attack('52687916'));
  const a = sample(freeze, .62), b = sample(freeze, .73), c = sample(freeze, .84);
  assert.ok(a.point.y < b.point.y && b.point.y > c.point.y && c.point.y > target[1]);
  assert.ok(a.axis.angleTo(c.axis) > 1);
  freeze.dispose();

  const shock = createCombatVisualEffect(attack('52265835'));
  const arcs = get(shock, lightning);
  const bolt = get(shock, 'lightning-branches');
  assert.ok(bolt.isLineSegments);
  shock.update(.25);
  assert.ok(bolt.geometry.drawRange.count > 0 && bolt.geometry.drawRange.count < 72);
  for (let i = 0; i < arcs.count; i++) {
    const { point, axis } = sample(shock, .74, i);
    assert.deepEqual(point.toArray(), target);
    assert.ok(axis.y > 0 && axis.length() < 2.2);
  }
  assert.equal(bolt.geometry.drawRange.count, 72);
  shock.dispose();
});

test('contact is synchronized with each projectile, including the two specialized attack clocks', () => {
  for (const [id, start] of [['15808381', .56], ['52687916', .56], ['52265835', .56], ['74677422', .65], ['70781052', .35]]) {
    const fx = createCombatVisualEffect(attack(id));
    fx.update(start - .001);
    assert.equal(layers(fx)[0].visible, false);
    assert.equal(get(fx, 'impact-wave').visible, false);
    fx.update(start);
    const orb = get(fx, 'projectile');
    if (orb) assert.deepEqual(orb.position.clone().add(fx.group.position).toArray(), target);
    const { point } = sample(fx, start + .00001);
    assert.ok(point.distanceTo(new Vector3(...target)) < .001);
    assert.equal(get(fx, 'impact-wave').visible, true);
    fx.dispose();
  }
});

test('one staggered particle batch serves up to 24 actual slots per grouped effect', () => {
  const destructionSlots = Array.from({ length: 24 }, (_, i) => [i % 6 * 3, .5, Math.floor(i / 6) * 3]);
  for (const [profile, element, start] of [
    ['final-destiny', fire, .54], ['burning-magic', fire, .28], ['burning-attack', fire, .28],
    ['big-burn', fire, .28], ['lightning-vortex', lightning, .28], ['lightning-storm', lightning, .32],
    ['raigeki', lightning, .32]
  ]) {
    const fx = createCombatVisualEffect({ profile, source, destructionSlots });
    const batch = get(fx, element), count = element === fire ? 10 : 5;
    assert.equal(layers(fx).length, 1);
    assert.equal(batch.count, count * 24);
    assert.ok(fx.group.children.length <= 5);
    assert.ok(sample(fx, start + .03).axis.length() > 0);
    assert.equal(sample(fx, start + .03, count * 23).axis.length(), 0);
    for (let i = 0; i < 24; i++) {
      const { point } = sample(fx, .7, count * i);
      const [x, y, z] = destructionSlots[i];
      assert.ok(point.y >= y && Math.hypot(point.x - x, point.z - z) < 1.5);
    }
    fx.dispose();
  }
});

test('seeking and cancelling preserve deterministic motion and release all instance buffers exactly once', () => {
  for (const [id, element, count] of [['15808381', fire, 24], ['52687916', ice, 18], ['52265835', lightning, 9]]) {
    for (const end of [source, [3, 6, 2], target]) {
      const fx = createCombatVisualEffect({ ...attack(id), target: end });
      const batch = get(fx, element);
      assert.ok(batch.isInstancedMesh && !batch.frustumCulled);
      assert.equal(batch.count, count);
      assert.equal(batch.instanceMatrix.usage, DynamicDrawUsage);
      assert.equal(batch.userData.bloom === true, element !== ice);
      const resources = [batch, batch.material, batch.geometry];
      let disposed = 0;
      resources.forEach(o => o.addEventListener('dispose', () => disposed++));
      fx.update(.69);
      const before = batch.instanceMatrix.array.slice();
      assert.ok(batch.visible && before.every(Number.isFinite));
      fx.update(.8);
      assert.notDeepEqual(batch.instanceMatrix.array, before);
      fx.update(.69);
      assert.deepEqual(batch.instanceMatrix.array, before);
      if (end === target) {
        fx.update(1);
        assert.equal(batch.visible, false);
      }
      assert.equal(fx.dispose(), true);
      assert.equal(fx.dispose(), false);
      assert.equal(disposed, resources.length);
    }
  }
});
