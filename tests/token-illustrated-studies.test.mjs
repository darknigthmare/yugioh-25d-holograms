import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { buildIllustratedTokenStudy } from '../src/ui/HologramTokenStudies.js';
import { getTokenPresentationProfile } from '../src/ui/TokenMonsterProfiles.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';

const modelProfile = id => resolveHologramMonsterProfile({ id, type: 'Token' });

// Compare positions alone. A recolour, a renamed part, or a different
// reference URL cannot create a new silhouette in these assertions.
function geometry(id, defense = false) {
  const model = createHologramMonsterModel({ id, type: 'Token' }, { defense });
  try {
    const catalogue = getTokenPresentationProfile('duel:' + id);
    const file = catalogue.referenceArtPath;
    if (catalogue.referenceKind === 'generator') {
      assert.equal(model.userData.profile.referenceArt, undefined);
    } else {
      assert.equal(file, model.userData.profile.referenceArt);
    }
    assert.ok(existsSync(new URL('../public' + file, import.meta.url)), id);
    const hash = createHash('sha256');
    for (const mesh of model.children) hash.update(mesh.geometry.attributes.position.array);
    return hash.digest('hex');
  } finally {
    disposeTokenAtlasModel(model);
  }
}

test('the distinct illustrated subjects and poses keep separate geometry in both positions', () => {
  const ids = [
    '12958920', '93224849', '22404676', '69890968', '25415053',
    '35268888', '42956964', '59160189', '46173680', '46173681',
    '60025884', '86871615', '60764582', '60764583', '73915052',
    '73915053', '73915054', '73915055', '85771020', '85771021',
  ];
  for (const defense of [false, true]) {
    assert.equal(new Set(ids.map(id => geometry(id, defense))).size, ids.length);
  }
});

test('art aliases, the two identical plume compositions and the same Link source stay shared', () => {
  for (const ids of [
    ['11050416','18027139','18027140','18027141'],
    ['21770261','79387393'], ['48068379','85243785'],
    ['53855410','53855411'], ['64382840','64382841'],
    ['67284108','67284109','67284110','67284111'],
    ['25415053','52900001'],
  ]) {
    assert.equal(new Set(ids.map(id => geometry(id))).size, 1);
  }
  for (const id of ['25415053','52900001']) {
    const model = createHologramMonsterModel({ id, type: 'Token' });
    const names = model.userData.partNames;
    assert.equal(names.filter(n => n.startsWith('token-shinobird-plume-eye-')).length, 9);
    assert.equal(names.filter(n => n.startsWith('token-shinobird-fan-')).length, 4);
    disposeTokenAtlasModel(model);
  }
});

function study(id) {
  const parts = new Map();
  const ok = buildIllustratedTokenStudy(modelProfile(id), {
    part(name, geometry, _role, position, scale = [1,1,1]) {
      const box = new Box3().setFromBufferAttribute(geometry.attributes.position);
      const center = box.getCenter(new Vector3()).multiply(new Vector3(...scale)).add(new Vector3(...position));
      parts.set(name, center);
      geometry.dispose();
    },
  });
  assert.ok(ok, id);
  return parts;
}

test('the five OP11 silhouettes stay in their quadrants behind the central dragon', () => {
  const parts = study('60025884');
  const center = parts.get('token-duel-center-head');
  assert.equal([...parts.keys()].filter(name => name.endsWith('-head')).length, 5);
  for (const [name, horizontal, vertical] of [
    ['crown',-1,1], ['crest',1,1], ['coil',-1,-1], ['spines',1,-1],
  ]) {
    const head = parts.get('token-duel-' + name + '-head');
    assert.ok(horizontal * (head.x - center.x) > .66);
    assert.ok(vertical * (head.y - center.y) > .52);
    assert.ok(head.z < center.z);
  }
  const clone = study('86871615');
  assert.ok(clone.get('token-clone--1-head').y > clone.get('token-clone-1-head').y);
  assert.equal([...clone.keys()].filter(name => name.endsWith('-paw')).length, 4);
});

test('the storm has eight spirits and the two wisps have opposing smoke trails', () => {
  const storm = study('59160189');
  const heads = [...storm.keys()].filter(name => name.endsWith('-face'));
  assert.equal(heads.length, 8);
  assert.equal(heads.filter(name => storm.get(name).z < 0).length, 5);
  assert.ok(study('46173680').get('token-wisp-smoke-tail').x < 0);
  assert.ok(study('46173681').get('token-wisp-smoke-tail').x > 0);
  assert.ok(study('42956964').has('token-nightmare-spiral-gust'));
  assert.ok(study('35268888').has('token-ghost-open-mouth'));
});

test('the plated angels reach forward on opposite sides, and the phantasm folds its arms', () => {
  const blue = study('85771020'), red = study('85771021');
  assert.ok(blue.get('token-angel--1-palm').z > blue.get('token-angel-1-palm').z);
  assert.ok(red.get('token-angel--1-palm').z < red.get('token-angel-1-palm').z);
  const guard = study('69890968');
  for (const side of [-1,1]) {
    const prefix = 'token-phantasm-' + side;
    assert.ok(side * guard.get(prefix + '-palm').x < 0);
    assert.ok(side * guard.get(prefix + '-elbow').x > 0);
  }
  assert.equal(buildIllustratedTokenStudy({ tokenCode:'73915055' }, {}), false);
  assert.equal(buildIllustratedTokenStudy({ ...modelProfile('69890968'), tokenCode:'other' }, {}), false);
});
