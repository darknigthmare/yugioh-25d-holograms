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
import { createNativeCardTemplate, createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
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

test('wildlife uses canonical monsters and keeps native-only cards out of TCG', async () => {
  const { resources } = await loadNativeAuditInputs();
  // Native OCG and pre-release rows are visible for inspection. A match
  // in the strict TCG catalogue would be a legality regression.
  const nativeOnly = new Set([
    64865, 2419596, 2971090, 3606209, 3732747, 3841104, 4063756, 4931562,
    4993187, 6103114, 6400512, 7225792, 8058240, 8315896, 9430387, 9540040,
    10449150, 10476868, 10598400, 10859908, 11250655, 11714098, 12146024, 12436646,
    13193642, 13203964, 14708569, 15185344, 15820147, 16246527, 17115745, 17441953,
    17733394, 18180762, 19491080, 20240828, 20848593, 21239280, 21251800, 23659124,
    24194033, 24925387, 25882881, 26364381, 27094595, 27553701, 29081251, 29402771,
    30138615, 30275298, 31114334, 32569498, 33878931, 34314989, 34320307, 34536276,
    35712107, 36151751, 36904469, 37092104, 37243151, 37458564, 38114652, 38116136,
    39239728, 40237839, 40275470, 40387124, 41061625, 41403766, 41458361, 41570943,
    42418084, 42591472, 43419178, 44865098, 45536531, 45700805, 46718686, 46826483,
    46864967, 47319141, 47922711, 48109103, 49127943, 49258578, 49858495, 50176820,
    51083544, 51420096, 52800428, 54112932, 55014050, 55210709, 55343172, 55363218,
    55567161, 57935140, 60589682, 60715406, 61201220, 62193699, 62210247, 62671448,
    63481713, 63515678, 63545455, 64603351, 65325949, 65400671, 66122213, 66664203,
    66836598, 67841515, 68508433, 68870276, 68928540, 69780745, 69893315, 69992868,
    72076281, 72269672, 72321198, 72921536, 74665150, 75646173, 76512652, 76548531,
    77482666, 77568553, 77856460, 77998771, 78402798, 78579058, 80222045, 80813021,
    81179446, 81492226, 81563416, 82370493, 82692552, 82742611, 82970905, 84103702,
    84794011, 86421986, 88435542, 88643173, 89913287, 90098000, 90875418, 91714772,
    92409659, 92447211, 93788854, 94412545, 95265975, 98075147, 98582704, 98588427,
    98898173, 100200293, 100458001, 100458002, 100458003, 100458004, 100458005, 100458017,
    100458018, 100458021, 100458023, 100458031, 100458032, 100458033, 100458034, 100458035,
    100458036, 100458037, 100458038, 100459002, 100459003, 100459005, 100459006, 100460001,
    101402082, 101402085, 101402086, 101402088, 101402090, 101402091, 101402101, 101403009,
    101403010, 101403011, 101403013, 101403014, 101403020, 101403023, 101403024, 101403025,
    101403026, 101403027, 101403028, 101403029, 101403034, 101403037, 101403038, 101403040,
    101403048, 131313131
  ].map(String));
  for (const [id, profile] of entries) {
    const strict = createNativeTcgCardTemplate(resources, id);
    const card = nativeOnly.has(id) ? createNativeCardTemplate(resources, id) : strict;
    if (nativeOnly.delete(id)) {
      assert.equal(strict, null, id);
      assert.equal(card.nativeMetadata.legality, 'unrestricted-native-only', id);
      assert.equal(card.nativeOT, ['131313131', '101402086', '101402101', '101402085', '101402088', '101402082', '101402090', '101402091'].includes(id) ? 258 : Number(id) >= 100000000 ? 257 : 1, id);
    }
    assert.equal(card?.id, id, profile.id);
    assert.equal(card.card_type, 'monster', id);
    assert.ok(!card.isToken && card.nativeDeckEligible !== false, id);
    assert.equal(Boolean(profile.digital), card.extra_type === 'link', id);
  }
  assert.equal(nativeOnly.size, 0);
});

test('each new sculpture has its own canonical key, vertex layout and public combat cue', () => {
  assert.equal(entries.length, 5693);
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
