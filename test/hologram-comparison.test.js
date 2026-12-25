import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { getCardCroppedImageUrl } from '../src/cards.js';
import { SEALED_CARD_IDS, getSealedCard } from '../src/sealed/Products.js';
import { referenceView } from '../src/ui/MonsterGalleryReferences.js';
import { MonsterGalleryPreview } from '../src/ui/MonsterGalleryPreview.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation, HOLOGRAM_JOINTS as J, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';

const cards = SEALED_CARD_IDS.map(getSealedCard).filter(card => card.card_type === 'monster');
test('all pack models fit entirely in the comparison camera, even for wide wings and cropped busts', () => {
  let busts = 0;
  assert.equal(cards.length, 51);
  for (const card of cards) {
    const preset = referenceView(card.id);
    const model = createHologramMonsterModel(card, { projection: false });
    const camera = new PerspectiveCamera(37, 1, .1, 80);
    const preview = { model, camera, whole: true, baseRadius: 1.23, radius: 1 };
    try {
      assert.equal(model.userData.referenceArt, getCardCroppedImageUrl(card.id));
      assert.ok(!model.userData.partNames.some(n => n.startsWith('projection-')));
      const frame = MonsterGalleryPreview.prototype.fitReference.call(preview, preset);
      frame(1);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      let maxEdge = 0;
      const v = new Vector3();
      for (const mesh of model.children) {
        assert.equal(mesh.material.map, null);
        const points = mesh.geometry.attributes.position;
        for (let i = 0; i < points.count; i++) {
          v.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).project(camera);
          assert.ok(v.z > -1 && v.z < 1, card.id);
          maxEdge = Math.max(maxEdge, Math.abs(v.x), Math.abs(v.y));
        }
      }
      assert.ok(maxEdge > .91 && maxEdge < .95, card.id);
      preview.whole = false;
      frame(1);
      assert.equal(camera.zoom, preset.magnification);
      busts += Number(camera.zoom > 1);
    } finally { disposeTokenAtlasModel(model); }
  }
  assert.equal(busts, 22);
  assert.equal(referenceView('untrusted'), null);
  assert.equal(referenceView(10000080), null);
});

// Project the animated appendages, not the undeformed mesh bounds. Pose,
// body motion and anchors all come from the actual material uniforms.
function projectAttackParts(model, camera) {
  const shader = { uniforms: {}, vertexShader: '#include <common>' };
  model.children[0].material.onBeforeCompile(shader);
  const { uHologramAnchors: anchors, uHologramLife: life, uHologramPose: pose } = shader.uniforms;
  const point = new Vector3(), center = new Vector3(0, .1, 0);
  const xAxis = new Vector3(1, 0, 0), zAxis = new Vector3(0, 0, 1);
  const { x: y, y: z, z: shoulder, w: height } = anchors.value;
  const jaw = new Vector3(0, y, z), pivot = new Vector3();
  const groups = new Map([J.JAW, J.LEFT_PINCER, J.RIGHT_PINCER].map(joint => [joint, new Box3()]));
  const offset = new Vector3(life.value.w, life.value.x, life.value.z);
  for (const mesh of model.children) {
    const { position, hologramJoint } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const joint = hologramJoint.getX(i);
      if (!groups.has(joint)) continue;
      point.fromBufferAttribute(position, i);
      if (joint === J.JAW) point.sub(jaw).applyAxisAngle(xAxis, pose.value.w).add(jaw);
      else {
        const side = joint === J.LEFT_PINCER ? -1 : 1;
        pivot.set(side * shoulder, height, .06);
        point.sub(pivot).applyAxisAngle(zAxis, side * pose.value.y).add(pivot);
      }
      point.sub(center).applyAxisAngle(xAxis, pose.value.z).multiplyScalar(life.value.y).add(center).add(offset);
      groups.get(joint).expandByPoint(point.applyMatrix4(mesh.matrixWorld).project(camera));
    }
  }
  return groups;
}

test('the aquatic jaw, alligator forelimbs and imp hands remain in the default frame throughout the strike', () => {
  for (const id of [81823360, 64428736, 41392891]) {
    const model = createHologramMonsterModel({ id }, { projection: false });
    const attack = createHologramPoseAnimation(model, { kind: 'attack' });
    try {
      const camera = new PerspectiveCamera(37, 1, .1, 80);
      const preview = { model, camera, whole: false, baseRadius: 1.23, radius: 1 };
      MonsterGalleryPreview.prototype.fitReference.call(preview, referenceView(id))(1);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for (const progress of [0, .18, .36, .54, .72, 1]) {
        attack.update(progress);
        const parts = projectAttackParts(model, camera);
        const expected = id === 81823360 ? [J.JAW] : [J.LEFT_PINCER, J.RIGHT_PINCER];
        for (const joint of expected) {
          const box = parts.get(joint);
          assert.ok(!box.isEmpty() && box.min.x > -1 && box.max.x < 1
            && box.min.y > -1 && box.max.y < 1, [id, progress, joint].join(' · '));
        }
        if (id === 41392891) assert.ok(parts.get(J.LEFT_PINCER).max.x < parts.get(J.RIGHT_PINCER).min.x);
        if (id === 81823360 && progress === .36) assert.ok(model.userData.poseRig.pose.value.w < -.4);
      }
    } finally { attack.dispose(); disposeTokenAtlasModel(model); }
  }
});

test('forearm markings and elbow spurs follow their moving joints and shadows', () => {
  for (const id of [41392891, 49791927]) {
    const model = createHologramMonsterModel({ id });
    try {
      const markers = model.userData.partNames.filter(n => /-(spot|elbow-spur|forearm-stripe)(-|$)/.test(n));
      assert.equal(markers.length, id === 41392891 ? 10 : 6);
      for (const name of markers) {
        const joint = id === 49791927 ? J.WEAPON : name.includes('--1-') ? J.LEFT_PINCER : J.RIGHT_PINCER;
        assert.equal(resolveHologramPartJoint(name), joint, name);
      }
      const mesh = model.children.find(child => child.castShadow);
      const anchors = [mesh.material, mesh.customDepthMaterial, mesh.customDistanceMaterial].map(material => {
        const shader = { uniforms: {}, vertexShader: '#include <common>' };
        material.onBeforeCompile(shader);
        return shader.uniforms.uHologramAnchors;
      });
      assert.ok(anchors[0] && anchors.every(a => a === anchors[0]));
    } finally { disposeTokenAtlasModel(model); }
  }
});

test('illustrated details have valid normals, solid triangles and stable animation batches', () => {
  const details = new Map([
    [88819587, ['hatchling-raised-fist-1', 'tail-curl', 'jaw-tongue', 'dragon-heel-pad--1']],
    [54652250, ['insect-gaping-mouth', 'insect-radial-tooth-21', 'pincer-spur-1']],
    [40640057, ['fur-eye-gloss-1', 'fur-lock-32', 'fur-illustrated-hand-claw--1-1']],
    [26202165, ['sangan-bent-elbow-1', 'sangan-crown-eye-rim', 'sangan-arched-lip']],
    [63977008, ['junk-angled-key', 'hand-1-junk-finger-2', 'gauntlet-1-black-rim']],
    [46986414, ['casting-inscription-35-hook', 'staff-crystal']],
    [38033121, ['casting-inscription-35-hook', 'hat-ear-spiral']]
  ]);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const [id, required] of details) for (const defense of [false, true]) {
    const model = createHologramMonsterModel({ id }, { defense });
    try {
      for (const n of required) assert.ok(model.userData.partNames.includes(n), n);
      assert.ok(model.userData.partNames.includes('projection-circle'));
      assert.ok(model.children.length <= 5);
      for (const {geometry} of model.children) {
        const {position: p, normal: n, hologramJoint: joint} = geometry.attributes;
        for (let i=0; i<p.count; i+=3) {
          a.fromBufferAttribute(p,i);
          b.fromBufferAttribute(p,i+1).sub(a);
          c.fromBufferAttribute(p,i+2).sub(a);
          assert.ok(b.cross(c).lengthSq() > 1e-18, id);
          for (let j=i; j<i+3; j++) {
            assert.ok(Math.abs(a.fromBufferAttribute(n,j).lengthSq() - 1) < .001, id);
            assert.equal(joint.getX(j),joint.getX(i));
          }
        }
      }
    } finally { disposeTokenAtlasModel(model); }
  }
});
