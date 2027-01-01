import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Box3, OrthographicCamera, Vector3 } from 'three';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as J } from '../src/ui/HologramPoseAnimation.js';
import { buildSlimeToad } from '../src/ui/HologramAquaticToad.js';
import { buildPlatedGecko } from '../src/ui/HologramAquaticGecko.js';
import { buildTideJaws } from '../src/ui/HologramAquaticJaws.js';
import { createModelScreenLod } from '../src/ui/ModelScreenLod.js';
import { checkParts, meshJoint } from './fixtures/hologram-parts.js';
import { getHologramTriangleBudget } from './fixtures/hologram-triangle-budgets-2026-10-11.js';

function release(model) {
  for (const mesh of model.children) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  assert.equal(model.userData.poseRig.disposed, true);
}

function strike(id, build, facing, check) {
  const model = createHologramMonsterModel({ id }, { facing, projection: false });
  const action = createHologramPoseAnimation(model, { kind: 'attack' });
  try {
    const shader = { uniforms: {}, vertexShader: '#include <common>' };
    model.children[0].material.onBeforeCompile(shader);
    const { uHologramPose, uHologramAnchors, uHologramShoulder } = shader.uniforms;
    const anchors = uHologramAnchors.value, root = uHologramShoulder.value;
    const pose = uHologramPose.value;
    checkParts(tools => build({ ...tools, facing }), (contact, names, find) => {
      const pivot = new Vector3();
      const joints = new Map(names.map(name => [name, meshJoint(model, find(name))]));
      function update(progress) {
        action.update(progress);
        for (const [name, joint] of joints) {
          const part = find(name);
          if (joint === J.BODY) continue;
          if (joint === J.JAW) {
            part.rotation.x = pose.w;
            pivot.set(0, anchors.x, anchors.y);
          } else if (joint === J.LEFT_WING || joint === J.RIGHT_WING) {
            const s = joint === J.LEFT_WING ? -1 : 1;
            part.rotation.z = s * pose.x;
            pivot.set(s * root.x, root.y, -.2);
          } else if (joint === J.TAIL) {
            part.rotation.z = .266 * pose.x + .511 * pose.z;
            pivot.set(0, .977, -.383);
          } else {
            assert.ok(joint === J.LEFT_PINCER || joint === J.RIGHT_PINCER, name);
            const s = joint === J.LEFT_PINCER ? -1 : 1;
            part.rotation.z = s * pose.y;
            pivot.set(s * anchors.z, anchors.w, .06);
          }
          part.position.copy(pivot).applyEuler(part.rotation).negate().add(pivot);
          part.updateMatrixWorld();
        }
      }
      check({ contact, names, find, joints, update, pose });
    });
  } finally {
    action.dispose();
    release(model);
  }
}

test('the toad opens its lip under the fixed snout, with connected jowls, pupils and skin folds', () => {
  strike(68638985, buildSlimeToad, 0, ({ contact, joints, update, pose }) => {
    const key = 'slime-toad-';
    const touch = (a, b) => assert.ok(contact(key + a, key + b), a + ' / ' + b);
    for (const part of ['lower-lip', 'chin-cleft--1', 'chin-cleft-1', 'lip-shadow']) {
      assert.equal(joints.get(key + part), J.JAW, part);
    }
    for (const part of ['snout', 'throat', 'downturned-mouth', 'neck-roll']) {
      assert.equal(joints.get(key + part), J.BODY, part);
    }
    for (const s of [-1, 1]) {
      touch('eye-' + s, 'orbit-' + s);
      touch('eye-' + s, 'eye-slit-' + s);
      touch('eye-' + s, 'catchlight-' + s);
      touch('neck-roll', 'side-fold-' + s);
      touch('neck-roll', 'belly-fold');
      touch('belly-fold', 'foot-' + s);
    }
    for (const t of [0, .18, .36, .51, .72]) {
      update(t);
      if (t === .36) assert.ok(pose.w > .29);
      touch('downturned-mouth', 'lower-lip');
      touch('lower-lip', 'neck-roll');
      touch('lower-lip', 'lip-shadow');
      for (const s of [-1, 1]) touch('lower-lip', 'chin-cleft-' + s);
    }
  });
});

test('both armoured hands rise with the shoulders and keep all eight tips clear of the face and the knees', () => {
  for (const facing of [0, -1, 1]) strike(43793530, buildPlatedGecko, facing,
    ({ contact, find, joints, update, pose }) => {
      const center = name => new Box3().setFromObject(find(name)).getCenter(new Vector3());
      const look = center('gecko-eye-1').sub(center('gecko-eye--1')).normalize();
      if (facing) assert.ok(-look.z * facing > .13);
      const tail = 'dragon-tail-band-gecko-coil';
      assert.equal(joints.get(tail), J.TAIL);
      for (const s of [-1, 1]) {
        const name = 'pincer-limb-' + s, boot = 'gecko-greave-' + s;
        const joint = s < 0 ? J.LEFT_PINCER : J.RIGHT_PINCER;
        assert.equal(joints.get('jaw-plate-' + s), J.JAW);
        assert.equal(joints.get(name + '-pauldron'), joint);
        assert.ok(contact('gecko-iris-' + s, 'gecko-eye-' + s));
        assert.ok(contact(name + '-bracer', name + '-palm'));
        assert.ok(contact(name + '-elbow', name + '-bracer'));
        assert.ok(contact('knee-spur-' + s, boot + '-socket'));
        for (let i = 0; i < 3; i++) assert.ok(contact(boot + '-toe-' + i, boot + '-talon-' + i));
        for (let i = 0; i < 4; i++) {
          const finger = name + '-cuff-' + i, tip = name + '-claw-' + i;
          assert.equal(joints.get(finger), joint);
          assert.equal(joints.get(tip), joint);
          assert.ok(contact(finger, name + '-palm'));
          assert.ok(contact(finger, tip));
        }
      }
      for (const t of [0, .16, .36, .49, .66, .83]) {
        update(t);
        if (t === .36) assert.ok(pose.y > .31 && pose.w > .22);
        assert.ok(contact('jaw-gecko-chin', 'gecko-cranium'));
        assert.ok(contact(tail, 'gecko-trunk'));
        for (const s of [-1, 1]) {
          const name = 'pincer-limb-' + s;
          assert.ok(contact(name + '-pauldron', 'gecko-cuirass'));
          assert.ok(!contact(tail, 'gecko-greave-' + s));
          for (let i = 0; i < 4; i++) {
            const tip = name + '-claw-' + i;
            for (const avoid of ['gecko-cranium', 'gecko-nasal-crest', 'jaw-plate-' + s, 'knee-spur-' + s]) {
              assert.ok(!contact(tip, avoid), tip + ' / ' + avoid);
            }
          }
        }
      }
    });
});

test('the closing mandible keeps two rows per jaw attached and clear of the opposite teeth', () => {
  strike(81823360, buildTideJaws, 1, ({ contact, names, joints, update, pose }) => {
    const upper = names.filter(name => name.startsWith('tide-tooth-'));
    const lower = names.filter(name => name.startsWith('jaw-tooth-'));
    assert.equal(upper.length, 30);
    assert.equal(lower.length, 30);
    for (const [list, gum, joint] of [[upper, 'tide-upper-gums', J.BODY], [lower, 'jaw-gums', J.JAW]]) {
      for (const [i, tooth] of list.entries()) {
        assert.equal(joints.get(tooth), joint, tooth);
        assert.ok(contact(tooth, gum), tooth);
        for (let j = 0; j < i; j++) assert.ok(!contact(tooth, list[j]), tooth + ' / ' + list[j]);
      }
    }
    for (const s of [-1, 1]) {
      assert.ok(contact('tide-eye-' + s, 'tide-pupil-' + s));
      assert.ok(contact('tide-fang-' + s, 'tide-rostrum'));
      const wing = 'wing-' + s;
      for (const part of names.filter(name => name.startsWith(wing + '-'))) {
        assert.equal(joints.get(part), s < 0 ? J.LEFT_WING : J.RIGHT_WING);
      }
    }
    assert.ok(contact('wing-1-intake', 'wing-1-intake-lamp'));
    for (const t of [0, .17, .36, .51, .72, .89]) {
      update(t);
      if (t === .36) assert.ok(pose.w < -.51 && pose.x > .2);
      assert.ok(contact('jaw-shell', 'tide-rostrum'));
      for (const s of [-1, 1]) assert.ok(contact('wing-' + s + '-foil-0', 'tide-spine'));
      for (const tooth of lower) {
        assert.ok(!contact(tooth, 'tide-palate'), tooth);
        for (const other of upper) assert.ok(!contact(tooth, other), tooth + ' / ' + other);
      }
    }
  });
});

test('the distant swimmer only appears in comparison view and each street model faces the rival', () => {
  for (const [projection, facing, silhouette] of [[false, 0, true], [true, 0, false], [false, -1, false], [false, 1, false]]) {
    const model = createHologramMonsterModel({ id: 81823360 }, { projection, facing });
    try {
      const { partNames } = model.userData;
      assert.equal(partNames.includes('tide-distance-profile'), silhouette);
      if (facing) {
        const point = new Vector3(), nose = new Box3();
        model.updateMatrixWorld(true);
        for (const mesh of model.children) {
          const { position, hologramJoint } = mesh.geometry.attributes;
          for (let i = 0; i < position.count; i++) {
            if (hologramJoint.getX(i) !== J.BODY || position.getZ(i) < 1.2) continue;
            nose.expandByPoint(point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
          }
        }
        assert.ok(!nose.isEmpty() && facing * nose.getCenter(point).x > .28);
      }
    } finally { release(model); }
  }
});

for (const id of [68638985, 43793530, 81823360]) {
  test(`${id} keeps its local art, budget and moving joints at both levels of detail`, () => {
    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 100);
    for (const defense of [false, true]) {
      const model = createHologramMonsterModel({ id }, { defense, projection: defense, facing: defense ? 0 : -1 });
      const lod = createModelScreenLod(model, new Vector3(), 1);
      const action = createHologramPoseAnimation(model, { kind: 'attack' });
      try {
        const { referenceArt, triangleCount } = model.userData;
        assert.equal(referenceArt, `/cards/cropped/${id}.jpg`);
        assert.ok(existsSync('public' + referenceArt));
        assert.ok(model.children.length <= (defense ? 5 : 4));
        assert.ok(triangleCount <= (id === 68638985 ? getHologramTriangleBudget(id, { defense }) : 10000));
        const full = model.children.map(mesh => mesh.geometry);
        action.update(.36);
        lod.update(camera, 180);
        let reduced = 0;
        for (const [i, mesh] of model.children.entries()) {
          const { attributes, index } = mesh.geometry;
          assert.equal(mesh.material.map, null);
          for (const key of Object.keys(attributes)) assert.equal(attributes[key], full[i].attributes[key]);
          const { position, hologramJoint } = attributes;
          reduced += (index || position).count / 3;
          if (!index) continue;
          for (let j = 0; j < index.count; j += 3) {
            const joint = hologramJoint.getX(index.getX(j));
            assert.ok(Number.isInteger(joint));
            assert.equal(joint, hologramJoint.getX(index.getX(j + 1)));
            assert.equal(joint, hologramJoint.getX(index.getX(j + 2)));
          }
        }
        assert.ok(reduced < triangleCount);
        lod.update(camera, 450);
        for (const [i, mesh] of model.children.entries()) assert.equal(mesh.geometry, full[i]);
      } finally {
        action.dispose();
        lod.dispose();
        release(model);
      }
    }
  });
}
