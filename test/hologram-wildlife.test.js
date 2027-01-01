import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { WILDLIFE_PROFILES } from '../src/ui/HologramWildlifeProfiles.js';
import { PEGASUS_MODEL_PROFILES } from '../src/ui/HologramPegasusModels.js';
import { RIDING_MODEL_PROFILES } from '../src/ui/HologramRidingModels.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as J, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import {
  resolveHologramMonsterProfile, resolveCombatVisualProfile, SUPPORTED_HOLOGRAM_MODEL_IDS
} from '../src/ui/CombatVisualProfiles.js';
import { getSealedCard, SEALED_CARD_IDS } from '../src/sealed/Products.js';
import { createNativeCardTemplate, createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const entries = Object.entries(WILDLIFE_PROFILES);
const reviewedReplacements = { ...PEGASUS_MODEL_PROFILES, ...RIDING_MODEL_PROFILES };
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

test('bird wings beat about the shoulders and each lower bill pivots under the matching upper bill', () => {
  const birds = entries.filter(([, p]) => p.wildlifeGroup === 'bird');
  assert.equal(birds.length, 11);
  const origins = new Set();
  for (const [id, { flight }] of birds) {
    const model = createHologramMonsterModel({ id });
    try {
      assert.ok(Object.isFrozen(flight));
      const { root, shoulder, hingeY, hingeZ, rise } = flight;
      const mesh = model.children.find(m => m.castShadow);
      const bindings = [mesh.material, mesh.customDepthMaterial, mesh.customDistanceMaterial].map(material => {
        const shader = { uniforms: {}, vertexShader: '#include <common>' };
        material.onBeforeCompile(shader);
        return shader.uniforms;
      });
      const uniforms = bindings[0];
      assert.ok(bindings.every(b => b.uHologramShoulder === uniforms.uHologramShoulder));
      assert.deepEqual(uniforms.uHologramShoulder.value.toArray(), [root, shoulder]);
      assert.deepEqual(uniforms.uHologramAnchors.value.toArray().slice(0, 2), [hingeY, hingeZ]);
      origins.add([root, shoulder].join(','));
      const { partNames } = model.userData;
      for (const [side, joint] of [[-1, J.LEFT_WING], [1, J.RIGHT_WING]]) {
        const parts = partNames.filter(n => n.startsWith('wing-' + side + '-'));
        assert.ok(parts.filter(n => n.includes('primary-')).length >= 5);
        assert.ok(parts.filter(n => n.includes('covert-')).length >= 3);
        assert.ok(parts.every(n => resolveHologramPartJoint(n) === joint));
      }
      assert.ok(partNames.includes('jaw-bill') && partNames.includes('jaw-lining'));
      assert.equal(resolveHologramPartJoint('beak'), J.BODY);
      assert.equal(resolveHologramPartJoint('jaw-bill'), J.JAW);
      const pose = uniforms.uHologramPose.value;
      const action = createHologramPoseAnimation(model, { kind: 'attack' });
      action.update(.36);
      assert.ok(pose.x > .2 && pose.w > .3);
      action.update(.72);
      assert.ok(rise < 0 ? Math.abs(pose.x) < 1e-6 : pose.x < -.1);
      assert.ok(Math.abs(pose.w) < 1e-6);
      action.dispose();
      assert.equal(pose.lengthSq(), 0);
    } finally { dispose(model); }
  }
  assert.equal(origins.size, birds.length);
});

test('predator forepaws and jaw rotate about their own anatomical anchors without splitting the claws', () => {
  const animals = entries.filter(([, p]) => p.wildlifeGroup === 'predator');
  assert.equal(animals.length, 9);
  const stances = new Set();
  for (const [id, { stance }] of animals) {
    const model = createHologramMonsterModel({ id });
    try {
      assert.ok(Object.isFrozen(stance));
      const { shoulder, hingeY, hingeZ } = stance;
      stances.add([shoulder, hingeY].join(','));
      const shader = { uniforms: {}, vertexShader: '#include <common>' };
      model.children[0].material.onBeforeCompile(shader);
      const { uHologramAnchors: anchors, uHologramPose: pose } = shader.uniforms;
      assert.deepEqual(anchors.value.toArray(), [hingeY, hingeZ, shoulder, .42]);
      const attack = createHologramPoseAnimation(model, { kind: 'attack' });
      attack.update(.36);
      assert.ok(pose.value.y < pose.value.x && pose.value.x < 0 && pose.value.w > 0);
      const paw = (side, joint) => {
        const names = model.userData.partNames.filter(n => n.startsWith('predator-paw-' + side));
        assert.equal(names.filter(n => n.includes('-claw-')).length, 3);
        assert.ok(names.every(n => resolveHologramPartJoint(n) === joint));
      };
      paw(-1, J.LEFT_FORELEG);
      paw(1, J.RIGHT_FORELEG);
      const axis = new Vector3(1, 0, 0), point = new Vector3(), pivot = new Vector3();
      const deltas = new Map();
      for (const mesh of model.children) {
        const { position, hologramJoint } = mesh.geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          const joint = hologramJoint.getX(i);
          if (joint === J.BODY || joint === J.BASE) continue;
          const jaw = joint === J.JAW;
          pivot.set(0, jaw ? hingeY : shoulder, jaw ? hingeZ : .42);
          const angle = jaw ? pose.value.w : joint === J.LEFT_FORELEG ? pose.value.x : pose.value.y;
          point.fromBufferAttribute(position, i);
          const start = jaw ? point.y : point.z;
          point.sub(pivot).applyAxisAngle(axis, angle).add(pivot);
          const travel = jaw ? start - point.y : point.z - start;
          deltas.set(joint, Math.max(deltas.get(joint) || 0, travel));
        }
      }
      assert.ok(deltas.get(J.JAW) > .05, id);
      assert.ok(deltas.get(J.RIGHT_FORELEG) > deltas.get(J.LEFT_FORELEG), id);
      assert.ok(deltas.get(J.LEFT_FORELEG) > .04, id);
      attack.dispose();
      for (const kind of ['summon', 'recoil', 'activate']) {
        const action = createHologramPoseAnimation(model, { kind });
        action.update(.36);
        assert.ok(!pose.value.x && !pose.value.y && !pose.value.w, kind);
        action.dispose();
      }
    } finally { dispose(model); }
  }
  assert.equal(stances.size, animals.length);
  assert.equal(resolveHologramPartJoint('stride-11'), J.BODY);
});

test('wildlife uses canonical monsters and keeps native-only cards out of TCG', async () => {
  const { resources } = await loadNativeAuditInputs();
  // Native OCG and pre-release rows are visible for inspection. A match
  // in the strict TCG catalogue would be a legality regression.
  const nativeOnly = new Set([
    64865, 595626, 756652, 1186447, 1710647, 2419596, 2932235, 2957055,
    2971090, 3064783, 3287359, 3606209, 3635138, 3732747, 3739500, 3841104,
    3985011, 4063756, 4392470, 4881365, 4931562, 4993187, 6071005, 6103114,
    6367785, 6400512, 7225792, 7670542, 8058240, 8315896, 8353769, 8593259,
    8915275, 8944575, 9197735, 9430387, 9540040, 10000030, 10000100, 10449150,
    10476868, 10598400, 10859908, 11250655, 11714098, 11793047, 12146024, 12436646,
    12908094, 13021682, 13193642, 13243124, 14425515, 14708569, 14732294,
    14965712, 15042735, 15141103, 15150371, 15185344, 15820147, 16246527, 16908882,
    17020474, 17115745, 17242022, 17441953, 17511156, 17733394, 18180762, 18905769,
    19438484, 19491080, 20240828, 20848593, 21239280, 21251800, 21419436, 22623509,
    22855882, 23032273, 23659124, 23923758, 24194033, 24203749, 24348204, 24925387,
    25158975, 25882881, 26364381, 27094595, 27096833, 27118421, 27553701, 28331069,
    28736826, 28968609, 29053656, 29081251, 29402771, 29616941, 30090452, 30138615,
    30275298, 30397786, 31114334, 31531914, 32344688, 32569498, 33475154, 33878931,
    34314989, 34320307, 34536276, 34690519, 35712107, 36151751, 36270527, 36608728,
    36821538, 36904469, 37092104, 37160778, 37243151, 37458564, 37984331, 38035986,
    38114652, 38116136, 38331244, 38982356, 39016067, 39030883, 39053882, 39239728,
    40196604, 40237839, 40275470, 40387124, 41061625, 41403766, 41422426, 41424250,
    41458361, 41570943, 42026772, 42396591, 42418084, 42591472, 43419178, 43905751,
    44865098, 45536531, 45700805, 46247516, 46718686, 46826483, 46864967, 46985799,
    47319141, 47695416, 47922711, 48109103, 48171151, 48393693, 49127943, 49258578,
    49370026, 49858495, 50176820, 50208444, 51083544, 51420096, 51546708, 52768390,
    52800428, 53481938, 53830602, 54112932, 54603525, 54615781, 54641720, 54725177,
    55014050, 55210709, 55337339, 55343172, 55363218, 55567161, 55585856, 57935140,
    58330108, 59106048, 60589682, 60715406, 61201220, 62193699, 62210247, 62368221,
    62542673, 62671448, 62793020, 63481713, 63515678, 63545455, 64154377, 64511793,
    64603351, 65302903, 65325949, 65400671, 65424481, 65541655, 66122213, 66664203,
    66836598, 67841515, 67886895, 68075840, 68508433, 68625623, 68870276, 68928540,
    68963107, 69669405, 69780745, 69893315, 69964858, 69992868, 70686400, 71108540,
    71808988, 72076281, 72269672, 72321198, 72921536, 73320394, 74665150, 75646173,
    75787708, 75850803, 76504386, 76512652, 76548531, 76636978, 76660178, 76704943,
    77482666, 77568553, 77581312, 77603950, 77856460, 77998771, 78402798, 78556320,
    78579058, 79621896, 79791695, 80222045, 80635735, 80813021, 81179446, 81492226,
    81563416, 81618817, 81686058, 81758313, 82370493, 82692552, 82742611, 82818645,
    82970905, 83678433, 84103702, 84794011, 84916669, 86421986, 87758525, 88435542,
    88570003, 88643173, 88931417, 89832901, 89913287, 90091224, 90098000, 90875418,
    91337277, 91714772, 92409659, 92447211, 92517928, 93788854, 94014327, 94412545,
    95136979, 95265975, 97818130, 97843505, 98075147, 98582704, 98588427, 98795934,
    98898173, 98931282, 99753860, 100200292, 100200293, 100200297, 100350263, 100458001,
    100458002, 100458003, 100458004, 100458005, 100458016, 100458017, 100458018, 100458019,
    100458020, 100458021, 100458022, 100458023, 100458031, 100458032, 100458033, 100458034,
    100458035, 100458036, 100458037, 100458038, 100459001, 100459002, 100459003, 100459004,
    100459005, 100459006, 100459007, 100459008, 100459009, 100459010, 100459012, 100459013,
    100459014, 100459018, 100459020, 100459022, 100459023, 100460001, 100460002, 100460003,
    100460004, 100461000, 100461001, 101402082, 101402084, 101402085, 101402086, 101402087,
    101402088, 101402089, 101402090, 101402091, 101402101, 101403001, 101403002, 101403003,
    101403004, 101403009, 101403010, 101403011, 101403012, 101403013, 101403014, 101403020,
    101403023, 101403024, 101403025, 101403026, 101403027, 101403028, 101403029, 101403031,
    101403034, 101403037, 101403038, 101403040, 101403044, 101403048, 131313131
  ].map(String));
  for (const [id, profile] of entries) {
    const strict = createNativeTcgCardTemplate(resources, id);
    if (id === '13203964') assert.equal(strict.tcgCopyLimit, 1); // Admitted 11 November.
    const card = nativeOnly.has(id) ? createNativeCardTemplate(resources, id) : strict;
    if (nativeOnly.delete(id)) {
      assert.equal(strict, null, id);
      assert.equal(card.nativeMetadata.legality, 'unrestricted-native-only', id);
      assert.equal(card.nativeOT, ['131313131', '101402086', '101402101', '101402085', '101402088', '101402082', '101402090', '101402091', '101402084', '101402087', '101402089'].includes(id) ? 258 : Number(id) >= 100000000 ? 257 : 1, id);
    }
    assert.equal(card?.id, id, profile.id);
    assert.equal(card.card_type, 'monster', id);
    assert.ok(!card.isToken && card.nativeDeckEligible !== false, id);
    assert.equal(Boolean(profile.digital), card.extra_type === 'link', id);
  }
  assert.equal(nativeOnly.size, 0);
});

test('each new sculpture has its own canonical key, vertex layout and public combat cue', () => {
  assert.equal(entries.length, 9337);
  assert.equal(new Set(entries.map(([, p]) => p.id)).size, entries.length);
  const seen = new Map();
  let references = 0;
  for (const [id, profile] of entries) {
    const current = reviewedReplacements[id] || profile;
    assert.ok(SUPPORTED_HOLOGRAM_MODEL_IDS.includes(id), id);
    assert.ok(Object.isFrozen(profile) && Object.isFrozen(current));
    assert.deepEqual(resolveHologramMonsterProfile({ id: id.padStart(8, '0') }), current);
    assert.equal(resolveCombatVisualProfile({ kind: 'attack', card: { id } }).id, current.attack);
    const model = createHologramMonsterModel({
      id: Number(id),
      get name() { throw Error('Names are not geometry inputs'); },
      get imageUrl() { throw Error('No remote images'); }
    });
    try {
      assert.equal(model.userData.profile.id, current.id);
      assert.equal(model.userData.visualBasis, current.referenceArt ? 'card-reference' : 'card-motif');
      if (current.referenceArt) {
        references++;
        assert.equal(model.userData.referenceArt, current.referenceArt);
        assert.ok(existsSync(new URL('../public' + current.referenceArt, import.meta.url)));
      }
      const key = fingerprint(model);
      assert.ok(!seen.has(key), id + ' duplicates ' + seen.get(key));
      seen.set(key, id);
    } finally { dispose(model); }
  }
  assert.equal(Object.keys(reviewedReplacements).length, 18);
  assert.ok(Object.keys(reviewedReplacements).every(id => Object.hasOwn(WILDLIFE_PROFILES, id)));
  assert.equal(references, 35);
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
          assert.ok(model.children.length <= 5 && triangleCount > 0 && triangleCount <= (reviewedReplacements[id] ? 80000 : 10000), id);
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
          assert.ok(bytes < (reviewedReplacements[id] ? 10e6 : 1.5e6));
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
