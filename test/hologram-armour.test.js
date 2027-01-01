import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { checkParts, meshJoint } from './fixtures/hologram-parts.js';
import { buildAxeRaider, buildCelticGuardian, buildMasaki } from '../src/ui/HologramArmour.js';
import { buildObsidian } from '../src/ui/HologramObsidian.js';
import { buildBull } from '../src/ui/HologramBull.js';
import { buildStone } from '../src/ui/HologramStone.js';
import { buildGator } from '../src/ui/HologramGator.js';
import { buildImp } from '../src/ui/HologramImp.js';
import { buildHatchling } from '../src/ui/HologramHatchling.js';
import { buildBeaver } from '../src/ui/HologramBeaver.js';
import { buildMage } from '../src/ui/HologramMage.js';
import { buildJester } from '../src/ui/HologramJester.js';
import { buildSkull } from '../src/ui/HologramFiend.js';
import { buildPrayingElf, buildGenie } from '../src/ui/HologramSpirit.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as J, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { getHologramTriangleBudget } from './fixtures/hologram-triangle-budgets-2026-10-11.js';

for (const [id, builder, joint, hand, handle, wrist, cuff] of [
  [91152256, buildCelticGuardian, J.WEAPON, 'hand-1-celtic', 'sword-grip', 'gauntlet-1-celtic-wrist', 'gauntlet-1-celtic-ivory-bracer'],
  [13039848, buildStone, J.WEAPON, 'hand-1-stone', 'sword-stone-carved-grip', 'gauntlet-1-stone-wrist', 'gauntlet-1-stone-heavy-forearm'],
  [48305365, buildAxeRaider, J.WEAPON, 'hand-1-raider', 'gauntlet-1-raider-staff', 'upper-arm-1-raider-muscle-forearm', 'upper-arm-1-raider-wristband'],
  [44287299, buildMasaki, J.WEAPON, 'sword-draw--1-hand', 'sword-draw-1-sheath', 'sword-draw--1-hand-wrist', 'sword-draw--1-bracer'],
  [44287299, buildMasaki, J.WEAPON, 'sword-draw-1-hand', 'sword-draw-1-tsuka', 'sword-draw-1-hand-wrist', 'sword-draw-1-bracer'],
  [64428736, buildGator, J.LEFT_PINCER, 'pincer-limb--1-fist', 'pincer-emblem--1', 'pincer-limb--1', 'pincer-limb--1-upper'],
  [14898066, buildObsidian, J.LEFT_PINCER, 'pincer-limb--1-fist', 'pincer-emblem--1', 'pincer-limb--1-wrist', 'pincer-limb--1-vambrace'],
  [14898066, buildObsidian, J.RIGHT_PINCER, 'pincer-limb-1-fist', 'pincer-emblem-1', 'pincer-limb-1-wrist', 'pincer-limb-1-vambrace']
]) {
  test(`${id} keeps the whole grip in contact while posing ${handle}`, () => {
    checkParts(builder, (contact, names) => {
      const fingers = names.filter(name => name.startsWith(hand + '-gripping-finger-'));
      assert.equal(fingers.length, 4);
      const palm = hand + '-skin-glove';
      for (const name of [palm, ...fingers, hand + '-thumb', wrist, cuff, handle]) {
        assert.ok(names.includes(name), name);
        assert.equal(resolveHologramPartJoint(name), joint, name);
      }
      assert.ok(contact(palm, wrist), 'detached wrist');
      assert.ok(contact(cuff, wrist), 'detached cuff');
      assert.ok(!contact(handle, wrist), 'weapon piercing the wrist');
      for (const finger of fingers) {
        assert.ok(contact(finger, palm), finger);
        assert.ok(contact(finger, handle), finger);
        assert.ok(!contact(finger, cuff), finger + ' crosses cuff');
      }
    });
  });
}

test('samurai lames meet the belt without cutting into either leg or the sleeves', () => {
  checkParts(buildMasaki, (contact, names) => {
    const skirt = names.filter(name => name.startsWith('skirt-'));
    assert.equal(skirt.length, 16);
    for (const name of skirt) {
      if (name.endsWith('-0')) assert.ok(contact(name, 'waist-sash'), name);
      for (const side of [-1, 1]) assert.ok(!contact(name, 'leg-' + side), name);
    }
    for (const s of [-1, 1]) {
      assert.ok(contact(`sode-${s}-lamella-0`, 'breastplate'));
      for (let i = 0; i < 4; i++) {
        assert.ok(!contact(`sode-${s}-lamella-${i}`, `sword-draw-${s}-sleeve`));
        // Each lace passes through the visible plate and the next one.
        for (const j of i === 3 ? [3] : [i, i + 1]) {
          for (const lace of [3, 8]) assert.ok(contact(`sode-${s}-lace-${i}-${lace}`, `sode-${s}-lamella-${j}`));
          for (const lace of [.2, .8]) assert.ok(contact(`tasset-lace-${s}-${lace}-${i}`, `skirt-${s}-0.479-${j}`));
        }
      }
    }
  });
});

test('street stances turn the eyes towards the rival on either side while keeping the original grip and joints', () => {
  for (const [id, build, eye] of [
    [91152256, buildCelticGuardian, 'celtic-dark-pupil-'],
    [44287299, buildMasaki, 'masaki-dark-pupil-'],
    [48305365, buildAxeRaider, 'helmet-eye-'],
    [14898066, buildObsidian, 'iris-'],
    [97590747, buildGenie, 'genie-narrow-closed-eye-'],
    [32452818, buildBeaver, 'beaver-black-eye-pupil-'],
    [64428736, buildGator, 'pupil-'],
    [88819587, buildHatchling, 'baby-dragon-pupil-']
  ]) {
    const poses = [];
    try {
      for (const facing of [0, -1, 1]) {
        const model = createHologramMonsterModel({ id }, { projection: false, facing });
        poses.push(model);
        checkParts(tools => build({ ...tools, facing }), (contact, names, find) => {
          const center = part => new Box3().setFromObject(part).getCenter(new Vector3());
          const a = find(eye + '-1'), b = find(eye + '1');
          assert.equal(meshJoint(model, a), J.BODY, id);
          assert.equal(meshJoint(model, b), J.BODY, id);
          const line = center(b).sub(center(a)).normalize();
          if (facing) assert.ok(-line.z * facing > .12 && line.x > .93, id);
        });
        if (!facing) continue;
        const [gallery] = poses;
        assert.deepEqual(model.userData.partNames, gallery.userData.partNames);
        assert.equal(model.userData.triangleCount, gallery.userData.triangleCount);
        for (const [i, mesh] of model.children.entries()) {
          const a = mesh.geometry.attributes, b = gallery.children[i].geometry.attributes;
          assert.deepEqual(a.hologramJoint.array, b.hologramJoint.array);
          for (let j = 0; j < a.hologramJoint.count; j++) {
            const joint = a.hologramJoint.getX(j);
            if (joint !== J.WEAPON && joint !== J.LEFT_PINCER && joint !== J.RIGHT_PINCER) continue;
            assert.equal(a.position.getX(j), b.position.getX(j), id);
            assert.equal(a.position.getY(j), b.position.getY(j), id);
            assert.equal(a.position.getZ(j), b.position.getZ(j), id);
          }
        }
      }
    } finally {
      for (const pose of poses) for (const mesh of pose.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
  }
});

for (const [id, builder, shoulder, shell, sleeve, breast, head] of [
  [91152256, buildCelticGuardian, /^(pauldron--1|celtic-raised-shoulder-flange--1)/, 'pauldron--1-celtic-green-shell',
    'upper-arm-1-celtic-brown-sleeve', 'celtic-angular-green-breastplate', /^celtic-(long-blond|long-pointed|adult-elf|curved-ivory)/],
  [44287299, buildMasaki, /^sode-/, 'sode--1-lamella-0', 'sword-draw--1-sleeve', 'breastplate', /^(kabuto|helm|masaki-face)/],
  [48305365, buildAxeRaider, /^(raider-pauldron|raider-cuff|raider-shoulder-rivet|kerchief-shadow)--1/,
    'raider-pauldron--1', 'upper-arm-1-raider-muscle', 'raider-short-cuirass', /^(helm|raider-face|kerchief--1)/]
]) {
  test(`${id} keeps the moving shoulder plate on the cuirass without clipping the helmet or sleeve`, () => {
    const model = createHologramMonsterModel({ id }, { projection: false });
    const action = createHologramPoseAnimation(model, { kind: 'attack' });
    try {
      for (const facing of [0, -1, 1]) checkParts(tools => builder({ ...tools, facing }), (contact, names, find) => {
        const parts = names.filter(name => shoulder.test(name));
        const helmet = names.filter(name => head.test(name));
        assert.ok(parts.includes(shell) && helmet.length > 0);
        for (const name of [...parts, sleeve]) assert.equal(meshJoint(model, find(name)), J.WEAPON, name);
        for (const name of parts) assert.ok(!contact(name, sleeve), name);
        const pivot = new Vector3(.67, 2.37, 0);
        for (const progress of [0, .068, .14, .21, .29, .36]) {
          action.update(progress);
          for (const name of parts) {
            const part = find(name);
            part.rotation.x = model.userData.poseRig.pose.value.y;
            part.position.copy(pivot).applyEuler(part.rotation).negate().add(pivot);
            part.updateMatrixWorld();
            for (const key of helmet) assert.ok(!contact(name, key), `${name} / ${key} / ${progress}`);
          }
          assert.ok(contact(shell, breast), `${shell} / ${progress}`);
        }
      });
    } finally {
      action.dispose();
      for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
  });
}

test('exposed limbs, textiles and chased metal keep separate responses in the street and on the board', () => {
  for (const id of [91152256, 48305365, 44287299, 14898066]) for (const projection of [false, true]) {
    const model = createHologramMonsterModel({ id }, { projection, defense: projection });
    try {
      assert.equal(model.userData.referenceArt, `/cards/cropped/${id}.jpg`);
      assert.ok(model.children.length <= (projection ? 5 : 4));
      const limit = id === 91152256 ? getHologramTriangleBudget(id, { defense: projection }) : 10000;
      assert.ok(model.userData.triangleCount <= limit);
      const { min, max } = new Box3().setFromObject(model);
      assert.ok(max.y - min.y > 2.15 && max.z - min.z > .86);
      const get = kind => model.children.find(child => child.name.endsWith('-' + kind));
      assert.ok(get('body').material.metalness < .05);
      assert.ok(get('accent').material.metalness > .3);
      assert.ok(get('dark').material.roughness > .75);
      for (const mesh of model.children) {
        const { color, position } = mesh.geometry.attributes;
        assert.ok(color.array.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
        assert.equal(mesh.material.map, null);
        assert.equal(color.count, position.count);
      }
    } finally {
      for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
  }
});

test('the elf clasps all fingers while the genie keeps a clear profile in front of his shoulder', () => {
  checkParts(buildPrayingElf, contact => {
    assert.ok(contact('prayer-clasped-palm--1', 'prayer-clasped-palm-1'));
    for (const s of [-1, 1]) {
      const palm = 'prayer-clasped-palm-' + s;
      for (const name of ['forearm', 'palm-heel', 'thumb']) assert.ok(contact(palm, `prayer-${name}-${s}`));
      for (let i = 0; i < 4; i++) assert.ok(contact(palm, `prayer-interlaced-finger-${s}-${i}`));
    }
  });
  for (const facing of [0, -1, 1]) checkParts(tools => buildGenie({ ...tools, facing }), contact => {
    assert.ok(contact('genie-bald-head', 'genie-muscular-trunk'));
    assert.ok(contact('genie-bald-head', 'genie-narrow-black-goatee'));
    assert.ok(contact('genie-raised-vapour', 'genie-pale-shoulder-mist-curl'));
    for (const s of [-1, 1]) {
      assert.ok(!contact('genie-ear-' + s, 'genie-muscular-trunk'));
      assert.ok(!contact('genie-ear-' + s, 'genie-shoulder-gold-torque-' + s));
      for (const name of ['genie-bald-head', 'genie-narrow-black-goatee', 'genie-downward-moustache-' + s]) {
        assert.ok(!contact(name, 'genie-deltoid--1'), name);
        assert.ok(!contact(name, 'upper-arm--1-genie'), name);
      }
    }
  });
});

test('both horns clear the shoulder shells and the solid wing membranes meet their hooks and torso', () => {
  checkParts(buildSkull, contact => {
    for (const s of [-1, 1]) {
      const horn = 'skull-long-curved-ram-horn-' + s, wing = `wing-${s}-skull-`;
      assert.ok(contact(horn, 'skull-small-angular-cranium'));
      assert.ok(!contact(horn, 'skull-massive-bone-shoulder-shell-' + s));
      assert.ok(contact(wing + 'solid-blue-membrane', wing + 'upper-ivory-wing-hook'));
      assert.ok(contact(wing + 'solid-blue-membrane', 'skull-purple-muscular-torso'));
    }
    for (let i = 0; i < 6; i++) assert.ok(contact('skull-sternum-' + i, 'rib-' + (2 + Math.floor(i / 2))));
  });
});

test('both ox fists hold the same axe and neither blade strikes the horn collars or the helmet spike', () => {
  const model = createHologramMonsterModel({ id: 5053103 }, { projection: false });
  const action = createHologramPoseAnimation(model, { kind: 'attack' });
  try {
    checkParts(buildBull, (contact, names, find) => {
      const handle = 'axe-ox-green-handle', mount = 'axe-ox-dark-angular-socket';
      assert.ok(contact(handle, mount));
      for (const blade of ['axe-ox-double-swept-silver-blade', 'axe-ox-lower-silver-edge']) assert.ok(contact(mount, blade));
      for (const s of [-1, 1]) {
        const wrist = 'ox-gripping-wrist-' + s, hand = 'ox-gripping-fist-' + s;
        const cuff = 'ox-gripping-gold-wrist-cuff-' + s;
        assert.ok(contact(hand + '-skin-glove', wrist));
        assert.ok(contact(wrist, cuff));
        assert.ok(!contact(wrist, handle));
        for (const digit of ['thumb', ...[0, 1, 2, 3].map(i => 'gripping-finger-' + i)]) {
          const key = hand + '-' + digit;
          assert.ok(contact(key, handle), key);
          assert.ok(contact(key, hand + '-skin-glove'), key);
          assert.ok(!contact(key, cuff), key);
          assert.ok(!contact(key, mount), key);
        }
      }
      const axe = names.filter(name => name.startsWith('axe-'));
      const helmet = names.filter(name => /^ox-(?:helmet-|long-swept|gold-horn|long-brown|gold-crown|red-high|guard-stud|russet-)/.test(name));
      const pivot = new Vector3(.67, 2.37, 0);
      // Sample actual rig angles. Keep the source triangles intact just as
      // the GPU does, so a change in direction cannot hide a clipping bug.
      for (const progress of [0, .11, .23, .3, .36]) {
        action.update(progress);
        const angle = model.userData.poseRig.pose.value.y;
        for (const name of axe) {
          const part = find(name);
          part.rotation.x = angle;
          part.position.copy(pivot).applyEuler(part.rotation).negate().add(pivot);
          part.updateMatrixWorld();
          for (const piece of helmet) assert.ok(!contact(name, piece), `${name} / ${piece} / ${progress}`);
        }
      }
    });
  } finally {
    action.dispose();
    for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
});

test('the crouched imp keeps the claws, elbow spurs and spots on the articulated arm', () => {
  checkParts(buildImp, (contact, names) => {
    for (const s of [-1, 1]) {
      const arm = 'pincer-claw-' + s, wing = 'wing-' + s;
      const joint = s < 0 ? J.LEFT_PINCER : J.RIGHT_PINCER;
      for (const name of names.filter(key => key.startsWith(arm))) assert.equal(resolveHologramPartJoint(name), joint);
      assert.ok(contact(wing + '-hook', 'back'));
      assert.ok(contact(wing + '-hook', wing + '-tip'));
      assert.ok(contact(wing + '-hook', wing + '-drape'));
      for (const name of ['palm', 'shoulder', 'elbow-spur', 'bicep']) assert.ok(contact(arm, arm + '-' + name));
      for (let i = 0; i < 4; i++) assert.ok(contact(arm, arm + '-spot-' + i));
      assert.ok(contact(arm + '-palm', arm + '-thumb'));
      assert.ok(contact(arm + '-thumb', arm + '-thumb-claw'));
      for (let i = 0; i < 3; i++) {
        const finger = arm + '-finger-' + i;
        assert.ok(contact(finger, arm + '-palm'), finger);
        assert.ok(contact(finger, arm + '-digit-' + i), finger);
      }
    }
  });
});

test('the hatchling has contiguous wings, tail spines, heels, thumb claws and toes', () => {
  checkParts(buildHatchling, contact => {
    assert.ok(contact('tail-curl', 'dragon-breast'));
    for (let i = 0; i < 7; i++) assert.ok(contact('tail-curl', 'tail-ivory-saw-' + i));
    for (const s of [-1, 1]) {
      const wing = `wing-${s}-`;
      assert.ok(contact(wing + 'shoulder', 'dragon-breast'));
      assert.ok(contact(wing + 'shoulder', wing + 'arm'));
      for (const detail of ['shoulder', 'arm', 'spur-' + s, 'rib-1', 'rib-2']) {
        assert.ok(contact(wing + detail, wing + 'scalloped-hide'), wing + detail);
      }
      assert.ok(contact('dragon-heel-pad-' + s, 'dragon-foot-' + s));
      assert.ok(contact('fist-claw-' + s, 'hatchling-thumb-' + s));
      for (let i = -1; i <= 1; i++) assert.ok(contact(`claw-${i}-${s}`, `dragon-toe-${s}-${i}`));
    }
  });
});

test('the gator sword swing clears the face and the claws of the free hand', () => {
  const model = createHologramMonsterModel({ id: 64428736 }, { projection: false });
  const action = createHologramPoseAnimation(model, { kind: 'attack' });
  try {
    for (const facing of [0, -1, 1]) checkParts(tools => buildGator({ ...tools, facing }), (contact, names, find) => {
      const hilt = 'pincer-emblem--1';
      const blade = [hilt + '-sweep', hilt + '-reverse', hilt + '-crossguard'];
      const hand = 'pincer-limb-1';
      assert.ok(contact(hand + '-fist', hand));
      assert.ok(contact(hand + '-thumb', hand + '-thumb-claw'));
      for (let i = 0; i < 4; i++) {
        const knuckle = hand + '-knuckle-' + i;
        assert.ok(contact(hand + '-fist', knuckle));
        assert.ok(contact(hand + '-claw-' + i, knuckle));
        assert.ok(contact(hand + '-scale-' + i, knuckle));
      }
      const avoid = names.filter(name => name.startsWith(hand) || /^(skull|jaw-|helm|throat)/.test(name));
      const pivot = new Vector3();
      for (const progress of [0, .12, .25, .36, .51, .65]) {
        action.update(progress);
        const pose = model.userData.poseRig.pose.value;
        for (const name of [...blade, ...avoid]) {
          const part = find(name), joint = resolveHologramPartJoint(name);
          if (joint === J.BODY) continue;
          if (joint === J.JAW) {
            pivot.set(0, 3.10, .49);
            part.rotation.x = pose.w;
          } else {
            const s = name.startsWith(hilt) ? -1 : 1;
            assert.equal(joint, s < 0 ? J.LEFT_PINCER : J.RIGHT_PINCER);
            pivot.set(.4 * s, 2.23, .06);
            part.rotation.z = pose.y * s;
          }
          part.position.copy(pivot).applyEuler(part.rotation).negate().add(pivot);
          part.updateMatrixWorld();
        }
        for (const edge of blade) for (const other of avoid) {
          assert.ok(!contact(edge, other), `${edge} / ${other} / ${progress}`);
        }
        assert.ok(contact('jaw-lower', 'skull'));
      }
    });
  } finally {
    action.dispose();
    for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
});

test('the crossed forearms of the jester stay apart with all ten fingers and six collar bells attached', () => {
  checkParts(buildJester, (contact, names) => {
    const pair = names.filter(name => name.startsWith('clown-casting-'));
    const brim = 'clown-wide-curved-purple-hat-brim';
    assert.ok(contact(brim, 'clown-purple-left-bare-hat-point'));
    assert.ok(contact(brim, 'clown-red-sawtooth-hat-crown'));
    assert.ok(contact('clown-purple-right-curved-crown-horn', 'clown-gold-right-crown-tip-bell'));
    for (const mask of ['clown-white-left-face-mask', 'clown-asymmetric-long-mask']) {
      assert.ok(contact('clown-sloping-chin', mask));
      for (const s of [-1, 1]) {
        assert.ok(contact('clown-lip-return-' + s, mask));
        assert.ok(contact('clown-swept-eyelid-return-' + s, mask));
      }
    }
    for (const name of ['clown-yellow-star-over-left-eye', 'clown-eye-white', 'clown-star-lid']) {
      assert.ok(!contact(name, brim), name);
    }
    for (const s of [-1, 1]) {
      const palm = 'clown-casting-open-purple-palm-' + s;
      const wrist = 'clown-casting-wrist-flare-' + s;
      const thumb = 'clown-casting-inward-thumb-' + s;
      assert.ok(contact('clown-casting-white-forearm-' + s, wrist));
      assert.ok(contact(wrist, palm));
      assert.ok(contact(thumb, palm));
      assert.ok(contact('clown-casting-little-finger-' + s, palm));
      for (let i = 0; i < 3; i++) {
        const finger = `clown-casting-curled-long-finger-${s}-${i}`;
        assert.ok(contact(finger, palm), finger);
        assert.ok(!contact(finger, thumb), finger);
        const bell = `clown-gold-collar-bell-${s}-${i}`;
        assert.ok(contact(bell, `clown-red-radial-collar-point-${s}-${i}`), bell);
        assert.ok(!contact(bell, brim), bell);
      }
    }
    const left = pair.filter(name => name.includes('--1'));
    const right = pair.filter(name => !name.includes('--1'));
    for (const a of left) for (const b of right) assert.ok(!contact(a, b), a + ' / ' + b);
  });
});

test('the buckler follows the shield hand, with both handles and the inlaid studs attached', () => {
  checkParts(buildBeaver, (contact, names) => {
    for (const [prefix, grip] of [['beaver-shield-', 'beaver-shield-grip'], ['beaver-sword-', 'sword-beaver-grip']]) {
      const fingers = names.filter(name => name.startsWith(prefix + 'fist-gripping-finger-'));
      assert.equal(fingers.length, 4);
      const palm = prefix + 'fist-skin-glove';
      assert.ok(contact(palm, prefix + 'arm-forearm'));
      assert.ok(contact(prefix + 'arm-upper', prefix + 'arm-forearm'));
      for (const key of [prefix + 'fist-thumb', ...fingers]) {
        assert.ok(contact(key, palm), key);
        assert.ok(contact(key, grip), key);
        assert.ok(!contact(key, prefix + 'arm-forearm'), key);
      }
    }
    const shield = 'beaver-thick-kite-shield-with-cutouts';
    for (const s of [-1, 1]) {
      assert.ok(contact('beaver-shield-grip', 'beaver-shield-grip-support-' + s));
      assert.ok(contact('beaver-shield-grip-support-' + s, shield));
      for (const i of [0, 1]) {
        const seat = `beaver-shield-stud-seat-${s}-${i}`;
        assert.ok(contact(seat, shield));
        assert.ok(contact(seat, `beaver-shield-stud-inset-${s}-${i}`));
      }
    }
  });
});

test('the closed hand encircles the horizontal staff while the raised palm and folded legs stay clear', () => {
  const model = createHologramMonsterModel({ id: 46986414 }, { projection: false });
  const action = createHologramPoseAnimation(model, { kind: 'casting' });
  try {
    checkParts(buildMage, (contact, names, find) => {
      for (const s of [-1, 1]) {
        const hand = 'mage-hand-' + s, wrist = 'mage-glove-' + s + '-wrist';
        const fingers = names.filter(name => name.startsWith(hand + '-sculpted-finger-'));
        assert.equal(fingers.length, 4);
        assert.ok(contact(hand, wrist));
        assert.equal(contact(hand, 'staff'), s > 0);
        for (const name of [hand + '-thumb', ...fingers]) {
          assert.ok(contact(name, hand), name);
          assert.equal(resolveHologramPartJoint(name), s > 0 ? J.STAFF : J.BODY);
          assert.equal(contact(name, 'staff'), s > 0, name);
          if (s > 0) assert.ok(!contact(name, wrist), name);
          if (s < 0) assert.ok(!contact(name, 'pointed-hat'), name);
        }
        assert.ok(contact('mage-round-knee-' + s, 'robe-spiral-' + s));
        for (let i = 0; i < 3; i++) {
          const key = `mage-shin-inlay-${s}-${i}`;
          assert.ok(contact(key, 'mage-shin-' + s));
          assert.ok(!contact(key, 'mage-thigh-' + s));
        }
      }
      for (const name of names.filter(name => name.startsWith('mage-glove-1'))) assert.ok(!contact('staff', name), name);
      const pivot = new Vector3(.43, 2.41, 0);
      for (const progress of [0, .13, .25, .389, .5, .61, .75, .88]) {
        action.update(progress);
        const angle = model.userData.poseRig.pose.value.y;
        for (const name of names.filter(name => name.startsWith('mage-glove-1'))) {
          const part = find(name);
          part.rotation.x = angle;
          part.position.copy(pivot).applyEuler(part.rotation).negate().add(pivot);
          part.updateMatrixWorld();
          for (const key of ['mage-face', 'pauldron-trim-1', 'pauldron-1-swept-upper-rose-rim', 'mage-collar']) {
            assert.ok(!contact(name, key), `${name} / ${key} / ${progress}`);
          }
        }
      }
    });
  } finally {
    action.dispose();
    for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
});
