import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { Box3, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import {
  HOLOGRAM_JOINTS as J, createHologramPoseAnimation, resolveHologramPartJoint
} from '../src/ui/HologramPoseAnimation.js';

const wings = [J.LEFT_WING, J.RIGHT_WING];
const arms = [J.LEFT_PINCER, J.RIGHT_PINCER];
// Triangle counts from 09184c5 without the optional Link and defense overlays.
const variants = [
  ['Thunder', 'storm-ram', 'wing-1-conductor-horn', 2168, wings],
  ['Pyro', 'ember-core', 'ember-vortex', 2168, arms],
  ['Psychic', 'orbit-sage', 'third-eye', 2168, [...arms, ...wings]],
  ['Illusion', 'ocellus-fan', 'oracle-iris', 2168, [...arms, ...wings]],
  ['Cyberse', 'relay-fox', 'relay-aerial-1', 3492, [...arms, ...wings]],
  ['Machine', 'survey-walker', 'walker-objective', 3492, arms],
  ['Zombie', 'shroud-wraith', 'wraith-cowl', 4548, [...arms, ...wings]],
  ['Beast-Warrior', 'mane-guard', 'guard-tail-tuft', 3400, arms],
  ['Dinosaur', 'ridge-raptor', 'jaw-raptor', 5708, [...arms, J.JAW]],
  ['Wyrm', 'jade-wyrm', 'wyrm-double-coil', 5708, [...wings, J.JAW]],
  ['Divine-Beast', 'star-stag', 'stag-back', 2400, wings],
  ['Creator-God', 'celestial-loom', 'loom-seed', 2168, [...wings, ...arms]]
];

for (const [race, anatomy, feature, previous, moving] of variants) {
  test(race + ' keeps its articulated silhouette in attack and defense', () => {
    for (const defense of [false, true]) {
      const model = createHologramMonsterModel({ race, attribute: 'LIGHT' }, { defense });
      const { profile, partNames, triangleCount, poseRig, visualBasis } = model.userData;
      assert.equal(profile.anatomy, anatomy);
      assert.equal(visualBasis, 'public-race');
      assert.ok(partNames.includes(feature));
      assert.equal(partNames.includes('defense-barrier'), defense);
      assert.ok(model.children.length <= 5);
      assert.ok(triangleCount <= previous * 5 + (defense ? 568 : 0));
      const hull = new Box3().setFromObject(model);
      assert.ok(hull.min.x >= -1.125 && hull.max.x <= 1.125, 'stays in its field column');
      assert.ok(hull.min.y >= (defense ? -.08 : 0) && hull.max.y > 1.8);

      // A negative finger suffix once assigned right claws to the left arm,
      // making them detach in mid-strike despite correct resting positions.
      for (const name of partNames) {
        const side = /^pincer-[a-z]+-(-?1)(?:-|$)/.exec(name)?.[1];
        if (side) assert.equal(resolveHologramPartJoint(name), side === '1' ? J.RIGHT_PINCER : J.LEFT_PINCER, name);
      }
      const joints = new Set();
      const a = new Vector3(), b = new Vector3(), c = new Vector3();
      let bytes = 0;
      for (const { geometry, material } of model.children) {
        assert.equal(material.map, null);
        const { position, normal, hologramJoint } = geometry.attributes;
        for (const attribute of Object.values(geometry.attributes)) {
          assert.equal(attribute.count, position.count);
          assert.ok(attribute.array.every(Number.isFinite));
          bytes += attribute.array.byteLength;
        }
        for (let i = 0; i < position.count; i += 3) {
          a.fromBufferAttribute(position, i);
          b.fromBufferAttribute(position, i + 1).sub(a);
          c.fromBufferAttribute(position, i + 2).sub(a);
          assert.ok(b.cross(c).lengthSq() > 1e-18);
          const joint = hologramJoint.getX(i);
          joints.add(joint);
          for (let j = i; j < i + 3; j++) {
            assert.ok(Math.abs(a.fromBufferAttribute(normal, j).lengthSq() - 1) < .001);
            assert.equal(hologramJoint.getX(j), joint);
          }
        }
      }
      assert.ok(bytes < 1.5e6);
      assert.deepEqual(joints, new Set([J.BODY, J.BASE, ...moving]));
      const strike = createHologramPoseAnimation(model, { kind: 'attack' });
      assert.ok(strike.update(.32));
      assert.ok(poseRig.pose.value.x && poseRig.pose.value.y && poseRig.pose.value.w);
      strike.dispose();
      for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
      assert.equal(poseRig.disposed, true);
    }
  });
}

test('same-attribute races get separate scene cache keys while named cards and tokens keep priority', () => {
  const profiles = variants.map(([race]) => resolveHologramMonsterProfile({
    race, attribute: 'LIGHT',
    get name() { throw Error('read card name'); },
    get imageUrl() { throw Error('read card image'); }
  }));
  assert.equal(new Set(profiles.map(p => p.id)).size, variants.length);
  for (const [index, [race, anatomy]] of variants.entries()) {
    const link = resolveHologramMonsterProfile({ race, type: 'Link Monster', attribute: 'LIGHT' });
    assert.equal(link.attack, 'cyber-beam');
    assert.equal(link.anatomy, anatomy);
    assert.notEqual(link.id, profiles[index].id);
    assert.equal(resolveHologramMonsterProfile({ race, isToken: true }).family, 'token');
  }
  assert.equal(resolveHologramMonsterProfile({ race: 'Machine', id: '63977008' }).id, 'junk-synchron');
  for (const id of ['10000000', '10000010', '10000020']) {
    assert.equal(resolveHologramMonsterProfile({ race: 'Divine-Beast', id }).id.startsWith('generic-'), false);
  }
  assert.equal(resolveHologramMonsterProfile({ race: 'Creator God' }).anatomy, 'celestial-loom');
  assert.equal(resolveHologramMonsterProfile({ race: 'Divine Beast' }).anatomy, 'star-stag');
  assert.equal(resolveHologramMonsterProfile({ race: 'Warrior' }).id, 'generic-warrior-neutral');
  assert.equal(resolveHologramMonsterProfile({ race: 'Dragon' }).id, 'generic-dragon-neutral');
});

test('all 26 public monster types have distinct geometry at the same Attribute', () => {
  const races = [
    'Warrior', 'Dragon', 'Spellcaster', 'Fiend', 'Insect', 'Rock',
    'Winged Beast', 'Beast', 'Plant', 'Aqua', 'Fish', 'Sea Serpent', 'Fairy', 'Reptile',
    ...variants.map(entry => entry[0])
  ];
  const geometry = new Map();
  for (const race of races) {
    const model = createHologramMonsterModel({ race, attribute: 'LIGHT' });
    const bounds = new Box3().setFromObject(model);
    assert.ok(bounds.min.x >= -1.125 && bounds.max.x <= 1.125, race);
    const hash = createHash('sha256');
    for (const mesh of model.children) {
      hash.update(mesh.geometry.attributes.position.array);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    const signature = hash.digest('hex');
    assert.ok(!geometry.has(signature), race + ' duplicates ' + geometry.get(signature));
    geometry.set(signature, race);
  }
  assert.equal(geometry.size, 26);
});
