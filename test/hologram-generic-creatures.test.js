import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as J } from '../src/ui/HologramPoseAnimation.js';
import { createPublicFieldHolograms } from '../src/ui/PublicDuelVisuals.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';

const wings = [J.LEFT_WING, J.RIGHT_WING], fins = [J.LEFT_PINCER, J.RIGHT_PINCER];
// Unmodified triangle counts measured on de3821e, excluding defense and Link overlays.
const cases = [
  ['Winged Beast', 'WIND', 'plume-hawk', 3024, wings],
  ['Beast', 'EARTH', 'tufted-lynx', 2400, wings],
  ['Plant', 'EARTH', 'lantern-bloom', 2400, fins],
  ['Aqua', 'WATER', 'bell-jelly', 2512, fins],
  ['Fish', 'WATER', 'sail-fish', 2512, wings],
  ['Sea Serpent', 'WATER', 'reef-serpent', 2512, [...wings, J.JAW]],
  ['Fairy', 'LIGHT', 'prism-moth', 2168, [...wings, ...fins]],
  ['Reptile', 'EARTH', 'frilled-lizard', 2168, fins]
];

for (const [race, attribute, anatomy, baseline, articulated] of cases) {
  test(race + ' has a solid, articulated silhouette confined to its field column', () => {
    for (const defense of [false, true]) {
      const model = createHologramMonsterModel({ race, attribute }, { defense });
      const { profile, partNames, triangleCount, poseRig, visualBasis } = model.userData;
      assert.equal(profile.anatomy, anatomy);
      assert.equal(visualBasis, 'public-race');
      assert.equal(partNames.includes('defense-barrier'), defense);
      assert.ok(triangleCount <= (baseline + (defense ? 568 : 0)) * 5);
      assert.ok(model.children.length <= 5);
      const box = new Box3().setFromObject(model);
      assert.ok(box.min.x >= -1.125 && box.max.x <= 1.125, 'no static overlap at a 2.25 field pitch');
      // The defense barrier extends slightly below the origin. The scene places it .08 above the board.
      assert.ok(box.min.y >= (defense ? -.08 : 0) && box.max.y > 1.8 && box.max.z - box.min.z > 1);
      const joints = new Set();
      const a = new Vector3(), b = new Vector3(), c = new Vector3();
      let bytes = 0;
      for (const { material, geometry } of model.children) {
        assert.equal(material.map, null);
        const { position, normal, hologramJoint } = geometry.attributes;
        for (const field of Object.values(geometry.attributes)) {
          assert.equal(field.count, position.count);
          assert.ok(field.array.every(Number.isFinite));
          bytes += field.array.byteLength;
        }
        for (let i = 0; i < position.count; i += 3) {
          a.fromBufferAttribute(position, i);
          b.fromBufferAttribute(position, i + 1).sub(a);
          c.fromBufferAttribute(position, i + 2).sub(a);
          assert.ok(b.cross(c).lengthSq() > 1e-18, 'nondegenerate triangle');
          const joint = hologramJoint.getX(i);
          joints.add(joint);
          for (let j = i; j < i + 3; j++) {
            assert.ok(Math.abs(a.fromBufferAttribute(normal, j).lengthSq() - 1) < .001);
            assert.equal(hologramJoint.getX(j), joint, 'no triangle straddles a rotating joint');
          }
        }
      }
      assert.ok(bytes < 1.5e6, 'merged attributes remain under 1.5 MB including defense');
      assert.deepEqual(joints, new Set([J.BODY, J.BASE, ...articulated]));
      const poses = createHologramPoseAnimation(model, { kind: 'attack' });
      assert.equal(poses.update(.32), true);
      assert.ok(poseRig.pose.value.x && poseRig.pose.value.y && poseRig.pose.value.w);
      const reduced = createHologramPoseAnimation(model, { kind: 'attack', reducedMotion: true });
      assert.equal(poses.update(.51), false);
      assert.equal(reduced.update(.32), false);
      assert.deepEqual(poseRig.pose.value.toArray(), [0, 0, 0, 0]);
      poses.dispose(); reduced.dispose();
      for (const mesh of model.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
      assert.equal(poseRig.disposed, true);
    }
  });
}

test('a public field slot never infers an illustration from the race or attribute', () => {
  const scene = new RealDuelScene3D({ documentRef: { hidden: false }, windowRef: {} });
  scene.scene = new Scene();
  scene.camera = new PerspectiveCamera();
  scene.renderer = { render() {} };
  scene.active = true;
  function project(card) {
    scene.updateFieldHolograms(createPublicFieldHolograms({ opponentMonsters: [card] }));
    return scene._fieldHolograms.get('opponent:main:0')?.object;
  }
  let previous;
  for (const [race, attribute] of cases) {
    const card = { race, attribute, get imageUrl() { throw Error('art accessed'); }, get uid() { throw Error('UID accessed'); } };
    const model = project(card);
    assert.equal(model.userData.profile, undefined);
    assert.deepEqual(model.children.map(mesh => mesh.geometry.type), ['RingGeometry']);
    if (previous) assert.equal(previous, model);
    assert.equal(project({ race, attribute, name: 'another card using this public profile' }), model);
    previous = model;
  }
  assert.equal(project({ isSetFaceDown: true, get race() { throw Error('hidden race accessed'); } }), undefined);
  assert.equal(previous.userData.poseRig.disposed, true);
  assert.equal(scene.scene.children.length, 0);
});

test('generic silhouettes preserve distinct illustrated, token and Link profiles', () => {
  const named = resolveHologramMonsterProfile({ id: '40640057', race: 'Beast' });
  assert.equal(named.id, 'kuriboh');
  const token = resolveHologramMonsterProfile({ type: 'Token', race: 'Plant' });
  assert.equal(token.family, 'token');
  const fish = resolveHologramMonsterProfile({ type: 'Link Monster', race: 'Fish', attribute: 'WATER' });
  assert.equal(fish.attack, 'cyber-beam');
  assert.equal(fish.anatomy, 'sail-fish');
  assert.notEqual(fish.id, resolveHologramMonsterProfile({ race: 'Fish', attribute: 'WATER' }).id);
});
