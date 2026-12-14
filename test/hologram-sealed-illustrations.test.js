import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { WILDLIFE_PROFILES } from '../src/ui/HologramWildlifeProfiles.js';
import { HOLOGRAM_JOINTS as J, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import { SEALED_CARD_IDS } from '../src/sealed/Products.js';

// Minimum distinguishing features retained from the supplied illustrations.
const details = new Map([
  [5405694, ['pincer-gauntlet-1-shield-1', 'pincer-gauntlet--1-edge', 'gilt-horn-1']],
  [6368038, ['mane-6', 'reins-1', 'nostril--1', 'pincer-rider-1-ridge']],
  [14898066, ['clasp-gem-1', 'beak--1', 'lapel-1']],
  [20409757, ['scarf', 'staff-join', 'hood-facet-1-4']],
  [23115241, ['lock-1-5', 'scarlet-tasset-1-4', 'sweep-1']],
  [31924889, ['staff-aura', 'left-casting-4', 'robe-piping-1']],
  [41392891, ['wing--1-tip', 'ear-lining--1', 'tongue']],
  [43793530, ['jaw-plate-1', 'pincer-limb--1-cuff-2', 'knee-spur-1']],
  [44287299, ['moon', 'kabuto-1-3', 'sword-draw-1-sheath']],
  [44430454, ['optical-rim', 'whisker--1', 'copper-join-1-2']],
  [48305365, ['turban', 'kerchief--1', 'purple-kilt-1']],
  [49791927, ['saber-tooth--1', 'sword-tiger-shaft', 'sword-tiger-1-fur-2']],
  [64428736, ['helm-visor', 'streamer', 'temple-gem-1']],
  [67922702, ['airframe-glass', 'escort-glass', 'tether']],
  [81823360, ['vertebra-5', 'jaw-gums', 'wing-1-foil-2']],
  [94415058, ['staff-arrow-4', 'staff-bezel', 'staff-crown', 'split-robe-1']],
  [98978921, ['dorsal-led-2', 'track--1-row3-cowl', 'sensor-rim-1-3']]
]);

function measure(id, defense) {
  const model = createHologramMonsterModel({ id }, { defense });
  const bounds = new Map();
  try {
    for (const { geometry } of model.children) {
      const { hologramJoint, position } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const joint = hologramJoint.getX(i);
        if (!bounds.has(joint)) bounds.set(joint, new Box3());
        bounds.get(joint).expandByPoint(new Vector3().fromBufferAttribute(position, i));
      }
    }
    const { partNames, triangleCount, referenceArt } = model.userData;
    assert.equal(referenceArt, WILDLIFE_PROFILES[id].referenceArt);
    assert.ok(model.children.length <= 5 && triangleCount <= 10000);
    return { bounds, parts: partNames };
  } finally {
    for (const child of model.children) {
      child.geometry.dispose();
      child.material.dispose();
    }
  }
}

test('all illustrated pack creatures keep their individual costume and anatomical features in both poses', () => {
  for (const [id, features] of details) {
    assert.ok(SEALED_CARD_IDS.includes(id));
    for (const defense of [false, true]) {
      const { parts } = measure(id, defense);
      for (const feature of features) assert.ok(parts.includes(feature), id + ' · ' + feature);
    }
  }
});

test('shared two-handed props and hands move on a single pivot spanning both sides', () => {
  for (const id of [49791927, 44287299]) {
    const { bounds } = measure(id, false);
    assert.ok(!bounds.has(J.LEFT_PINCER) && !bounds.has(J.RIGHT_PINCER));
    assert.equal(bounds.has(J.JAW), id === 49791927);
    const prop = bounds.get(J.WEAPON);
    assert.ok(prop.min.x < -.7 && prop.max.x > .7);
  }
});

test('decoration on both halves of the heraldic shield stays on the supporting arm', () => {
  const { parts } = measure(5405694, false);
  const filigree = parts.filter(part => part.includes('filigree'));
  assert.equal(filigree.length, 6);
  for (const name of filigree) assert.equal(resolveHologramPartJoint(name), J.RIGHT_PINCER);
});

test('the open jaw, celestial ring and crescent each have independent moving depth and distinct spans', () => {
  const jaw = measure(81823360, false).bounds.get(J.JAW);
  assert.ok(jaw.max.y - jaw.min.y > 1 && jaw.max.z - jaw.min.z > .6);
  const stars = measure(94415058, false).bounds.get(J.STAFF);
  const gear = measure(20409757, false).bounds.get(J.STAFF);
  assert.ok(stars.max.y - stars.min.y > 2.6 && gear.min.x < -1.4);
  assert.ok(gear.min.y > stars.min.y + .5);
});

test('secondary aircraft and eight articulated roller assemblies survive geometry merging', () => {
  const aircraft = measure(67922702, false).parts;
  for (const prefix of ['airframe-', 'escort-']) {
    assert.equal(aircraft.filter(p => p.startsWith(prefix + 'blade-')).length, 4);
    assert.equal(aircraft.filter(p => p.startsWith(prefix + 'fan-')).length, 3);
  }
  const spider = measure(98978921, false).parts;
  for (const suffix of ['tire', 'axle', 'roller', 'strip']) {
    assert.equal(spider.filter(p => p.endsWith('-' + suffix)).length, 8);
  }
});
