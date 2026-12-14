import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { WILDLIFE_PROFILES } from '../src/ui/HologramWildlifeProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import {
  resolveHologramMonsterProfile, resolveCombatVisualProfile, SUPPORTED_HOLOGRAM_MODEL_IDS
} from '../src/ui/CombatVisualProfiles.js';
import { getSealedCard, SEALED_CARD_IDS } from '../src/sealed/Products.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const entries = Object.entries(WILDLIFE_PROFILES);
function dispose(model) {
  for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
  assert.equal(model.userData.poseRig.disposed, true);
}

function fingerprint(model) {
  // Exclude material colors and mesh names. A palette swap alone cannot count
  // as an individual model in either the catalogue or the pack assortment.
  const hash = createHash('sha256');
  for (const mesh of model.children) hash.update(mesh.geometry.attributes.position.array);
  return hash.digest('hex');
}

test('only canonical TCG monster passcodes have wildlife profiles', async () => {
  const { resources } = await loadNativeAuditInputs();
  for (const [id, profile] of entries) {
    const card = createNativeTcgCardTemplate(resources, id);
    assert.equal(card?.id, id, profile.id);
    assert.equal(card.card_type, 'monster', id);
    assert.ok(!card.isToken && card.nativeDeckEligible !== false, id);
    assert.equal(Boolean(profile.digital), card.extra_type === 'link', id);
  }
});

test('each new sculpture has its own canonical key, vertex layout and public combat cue', () => {
  assert.equal(entries.length, 1713);
  assert.equal(new Set(entries.map(([, p]) => p.id)).size, entries.length);
  const seen = new Map();
  let references = 0;
  for (const [id, profile] of entries) {
    assert.ok(SUPPORTED_HOLOGRAM_MODEL_IDS.includes(id), id);
    assert.ok(Object.isFrozen(profile));
    assert.deepEqual(resolveHologramMonsterProfile({ id: id.padStart(8, '0') }), profile);
    assert.equal(resolveCombatVisualProfile({ kind: 'attack', card: { id } }).id, profile.attack);
    const model = createHologramMonsterModel({
      id: Number(id),
      get name() { throw Error('Names are not geometry inputs'); },
      get imageUrl() { throw Error('No remote images'); }
    });
    try {
      assert.equal(model.userData.profile.id, profile.id);
      assert.equal(model.userData.visualBasis, profile.referenceArt ? 'card-reference' : 'card-motif');
      if (profile.referenceArt) {
        references++;
        assert.equal(model.userData.referenceArt, profile.referenceArt);
        assert.ok(existsSync(new URL('../public' + profile.referenceArt, import.meta.url)));
      }
      const key = fingerprint(model);
      assert.ok(!seen.has(key), id + ' duplicates ' + seen.get(key));
      seen.set(key, id);
    } finally { dispose(model); }
  }
  assert.equal(references, 17);
});

test('every monster in sealed products renders with individual geometry', () => {
  const catalogue = SEALED_CARD_IDS.map(getSealedCard).filter(c => c.card_type === 'monster');
  assert.ok(catalogue.length >= 51);
  const unique = new Set();
  for (const card of catalogue) {
    const model = createHologramMonsterModel(card);
    try {
      assert.ok(!model.userData.profile.id.startsWith('generic-'), card.id);
      unique.add(fingerprint(model));
    } finally { dispose(model); }
  }
  assert.equal(unique.size, catalogue.length);
});

for (const group of new Set(entries.map(([, p]) => p.wildlifeGroup))) {
  test('3D volume, rig and five-batch limit in both positions, ' + group, () => {
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (const [id, profile] of entries.filter(([, p]) => p.wildlifeGroup === group)) {
      for (const defense of [false, true]) {
        const model = createHologramMonsterModel({ id }, { defense });
        try {
          const { partNames, triangleCount, poseRig } = model.userData;
          assert.equal(partNames.includes('defense-barrier'), defense);
          assert.equal(partNames.includes('projection-link-arrow-1'), Boolean(profile.digital));
          assert.ok(model.children.length <= 5 && triangleCount > 0 && triangleCount <= 10000, id);
          const bounds = new Box3().setFromObject(model);
          assert.ok(bounds.min.x >= -1.125 && bounds.max.x <= 1.125, id);
          assert.ok(bounds.min.z >= -1.125 && bounds.max.z <= 1.125, id);
          assert.ok(bounds.min.y >= (defense ? -.08 : 0) && bounds.max.y >= 1.4, id);
          let bytes = 0;
          for (const mesh of model.children) {
            assert.equal(mesh.material.map, null);
            const { position, normal, hologramJoint } = mesh.geometry.attributes;
            for (const attr of Object.values(mesh.geometry.attributes)) {
              assert.equal(attr.count, position.count);
              assert.ok(attr.array.every(Number.isFinite));
              bytes += attr.array.byteLength;
            }
            for (let i = 0; i < position.count; i += 3) {
              a.fromBufferAttribute(position, i);
              b.fromBufferAttribute(position, i + 1).sub(a);
              c.fromBufferAttribute(position, i + 2).sub(a);
              assert.ok(b.cross(c).lengthSq() > 1e-18, id);
              for (let j = i; j < i + 3; j++) {
                assert.ok(Math.abs(a.fromBufferAttribute(normal, j).lengthSq() - 1) < .001, id);
                assert.equal(hologramJoint.getX(i), hologramJoint.getX(j));
              }
            }
          }
          assert.ok(bytes < 1.5e6);
          const before = fingerprint(model);
          const pose = createHologramPoseAnimation(model, { kind: 'attack' });
          assert.ok(pose.update(.32));
          assert.ok(poseRig.life.value.z > 0);
          assert.equal(fingerprint(model), before);
          pose.dispose();
          assert.equal(poseRig.life.value.z, 0);
        } finally { dispose(model); }
      }
    }
  });
}
