import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { getCardCroppedImageUrl } from '../src/cards.js';
import { SEALED_CARD_IDS, getSealedCard } from '../src/sealed/Products.js';
import { referenceView } from '../src/ui/MonsterGalleryReferences.js';
import { MonsterGalleryPreview } from '../src/ui/MonsterGalleryPreview.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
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
  assert.equal(busts, 21);
  assert.equal(referenceView('untrusted'), null);
  assert.equal(referenceView(10000080), null);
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
