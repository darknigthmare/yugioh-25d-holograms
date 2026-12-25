import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { SOLAR_MOTIFS, buildSolarMotif } from '../src/ui/HologramSolarMotifs.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { resolveHologramMonsterProfile, resolveCombatVisualProfile } from '../src/ui/CombatVisualProfiles.js';
import { HOLOGRAM_JOINTS, createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';

const landmarks = {
  10000080: 'astrolabe-closed-enamel-shell',
  10000090: 'flamebird-breast',
  101403030: 'eclipse-lunar-shadow',
  10000040: 'sanctuary-sun'
};

test('four solar motifs correspond to real native monsters without changing deck eligibility', async () => {
  const { resources } = await loadNativeAuditInputs();
  assert.deepEqual(Object.keys(SOLAR_MOTIFS), Object.keys(landmarks));
  assert.ok(Object.isFrozen(SOLAR_MOTIFS));
  assert.equal(buildSolarMotif({ id: 'unknown' }, {}), false);
  for (const [id, profile] of Object.entries(SOLAR_MOTIFS)) {
    // Some passcodes are OCG or preview entries. Presence in the native
    // artwork catalogue must never imply TCG deck legality.
    const card = resources.cards.get(Number(id));
    assert.ok(card.type & 1);
    assert.equal(card.race, id === '10000040' ? 4194304n : 2097152n);
    assert.ok(Object.isFrozen(profile));
    assert.equal(profile.referenceArt, undefined);
    assert.equal(profile.family, 'spirit');
    assert.deepEqual(resolveHologramMonsterProfile({ id: '0' + id }), profile);
    assert.equal(resolveCombatVisualProfile({ kind: 'attack', card: { id } }).id, profile.attack);
  }
});

test('solar figures have different geometry and stay within five batches in both positions', () => {
  const hashes = new Set();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const [id, landmark] of Object.entries(landmarks)) {
    for (const defense of [false, true]) {
      const model = createHologramMonsterModel({ id }, { defense });
      const action = createHologramPoseAnimation(model, { kind: 'attack' });
      try {
        assert.ok(model.userData.partNames.includes(landmark));
        assert.ok(model.children.length <= 5);
        assert.ok(model.userData.triangleCount <= 15000);
        const bounds = new Box3().setFromObject(model);
        assert.ok(bounds.min.x >= -1.125 && bounds.max.x <= 1.125);
        assert.ok(bounds.min.z >= -1.125 && bounds.max.z <= 1.125);
        assert.ok(bounds.max.y > 2 && bounds.min.y >= (defense ? -.08 : 0));
        const hash = createHash('sha256'), joints = new Set();
        for (const { geometry, material } of model.children) {
          assert.equal(material.map, null);
          const { position, normal, hologramJoint } = geometry.attributes;
          hash.update(position.array);
          for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
          for (let i = 0; i < position.count; i += 3) {
            a.fromBufferAttribute(position, i);
            b.fromBufferAttribute(position, i + 1).sub(a);
            c.fromBufferAttribute(position, i + 2).sub(a);
            assert.ok(b.cross(c).lengthSq() > 1e-18);
            for (let j = 0; j < 3; j++) assert.ok(Math.abs(a.fromBufferAttribute(normal, i + j).lengthSq() - 1) < .001);
            joints.add(hologramJoint.getX(i));
          }
        }
        if (id === '10000090' || id === '101403030') {
          assert.ok(joints.has(HOLOGRAM_JOINTS.LEFT_WING));
          assert.ok(joints.has(HOLOGRAM_JOINTS.RIGHT_WING));
        }
        hashes.add(hash.digest('hex'));
        assert.ok(action.update(.32));
      } finally {
        action.dispose();
        for (const mesh of model.children) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      }
    }
  }
  assert.equal(hashes.size, 8);
});
