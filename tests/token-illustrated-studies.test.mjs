import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { buildTokenMonsterAnatomy } from '../src/ui/HologramTokenModels.js';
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

test('shared subjects keep one visual variant and distinct ensemble poses in attack and defence', () => {
  for (const ids of [
    ['11050416','18027139','18027140','18027141'],
    ['21770261','79387393'], ['48068379','85243785'],
    ['53855410','53855411'], ['64382840','64382841'],
    ['67284108','67284109','67284110','67284111'],
    ['25415053','52900001'],
  ]) {
    const visuals = ids.map(id => modelProfile(id).tokenVisual);
    assert.equal(new Set(visuals.map(v => v.variant)).size, 1);
    assert.equal(new Set(visuals.map(v => v.pose)).size, ids.length);
    for (const defense of [false, true]) {
      assert.equal(new Set(ids.map(id => geometry(id, defense))).size, ids.length);
    }
  }
  for (const id of ['25415053','52900001']) {
    const model = createHologramMonsterModel({ id, type: 'Token' });
    const names = model.userData.partNames;
    assert.equal(names.filter(n => n.startsWith('token-shinobird-plume-eye-')).length, 9);
    assert.equal(names.filter(n => n.startsWith('token-shinobird-fan-')).length, 4);
    disposeTokenAtlasModel(model);
  }
});

// Measure the construction points before draw-call batching. These checks
// exercise actual limb placement independently of hashes or colour changes.
function anchors(id) {
  const points = new Map();
  const record = (name, role, position) => points.set(name, new Vector3(...position));
  const helpers = {
    part(name, geometry, role, position) {
      record(name, role, position);
      geometry.dispose();
    },
    box: record, cone: record, ring: record, sphere: record,
    rod(name, role, start, end) {
      record(name, role, start);
      record(name+'-end', role, end);
    }
  };
  assert.ok(buildTokenMonsterAnatomy(modelProfile(id), helpers));
  return name => {
    assert.ok(points.has(name), id+' missing '+name);
    return points.get(name);
  };
}

test('the party steps keep both bunches anchored to their hands and both feet off the mat in mid-skip', () => {
  for (const [id,lead] of [['11050416',0],['18027139',-1],['18027140',0],['18027141',1]]) {
    const at = anchors(id);
    assert.equal(Math.sign(at('token-hippo-hand-1').y - at('token-hippo-hand--1').y), lead);
    for (const side of [-1,1]) {
      const hand = at('token-hippo-hand-'+side);
      assert.equal(at('token-hippo-foot-'+side).y > .4, id==='18027140' || lead===side);
      for (let i=0;i<8;i++) {
        const balloon = 'token-hippo-balloon-'+side+'-'+i;
        assert.ok(hand.equals(at(balloon+'-string')));
        assert.ok(at(balloon).distanceTo(at(balloon+'-string-end')) < .31);
      }
    }
  }
});

test('a turn of the fleece carries each eye with its rim, while wings, plumes and the echo change stance', () => {
  const driftLeft = anchors('67284109'), driftRight = anchors('67284111'), jump = anchors('67284110');
  for (const side of [-1,1]) {
    const eye = 'token-sheep-shadow-eye-'+side;
    for (const at of [driftLeft, driftRight, jump]) {
      assert.ok(at(eye).distanceTo(at('token-shadow-orbit-'+side)) < .01);
    }
    assert.ok(driftRight(eye).x - driftLeft(eye).x > .46);
    assert.ok(jump(eye).y > 1.72);
  }
  const edge = 'wing-1-token-spirit-0-leading-bone-end';
  assert.ok(anchors('64382841')(edge).y - anchors('64382840')(edge).y > .4);
  const echo = 'token-doppel-echo-head';
  assert.ok(anchors('53855411')(echo).distanceTo(anchors('53855410')(echo)) > .5);
  const plume = 'token-shinobird-plume-pearl-1';
  assert.ok(anchors('52900001')(plume).z - anchors('25415053')(plume).z > .15);
  const drop = 'token-slime-droplet-1-2';
  assert.ok(anchors('79387393')(drop).distanceTo(anchors('21770261')(drop)) > .3);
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
