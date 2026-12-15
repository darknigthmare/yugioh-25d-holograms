import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { buildReferenceMonsterAnatomy } from '../src/ui/HologramReferenceAnatomy.js';
import { HOLOGRAM_JOINTS, resolveHologramPartJoint } from '../src/ui/HologramPoseAnimation.js';

// Capture the unmerged landmarks. A shared batch would conceal a detached
// hand or an unrelated shoulder pasted over the model's real silhouette.
function landmarks(id) {
  const parts = new Map();
  const ignored = () => {};
  const record = (name, props) => {
    assert.ok(!parts.has(name), name);
    parts.set(name, props);
  };
  const profile = resolveHologramMonsterProfile({ id });
  assert.ok(buildReferenceMonsterAnatomy(profile, {
    box: ignored, cone: ignored, ring: ignored, membrane: ignored,
    rod(name, mat, start, end) { record(name, { start, end }); },
    sphere(name, mat, center) { record(name, { center }); },
    part(name, geometry, mat, position) {
      try {
        const bounds = new Box3().setFromBufferAttribute(geometry.attributes.position);
        record(name, { bounds: bounds.translate(new Vector3(...position)) });
      } finally {
        geometry.dispose();
      }
    }
  }));
  return parts;
}

test('the guardian has its own scales and shoulders, with each forearm highlight on its corresponding joint', () => {
  const cobra = landmarks('28649820');
  assert.ok(![...cobra.keys()].some(part => part.startsWith('ox-')));
  assert.ok(landmarks('5053103').has('ox-gripping-upper-muscle-1'));
  for (const side of [-1, 1]) {
    const arm = 'upper-arm-' + side + '-apophis';
    const cuff = 'gauntlet-' + side + '-apophis';
    const polished = cuff + '-polished-edge';
    assert.ok(cobra.get('apophis-shoulder-shell-' + side).bounds.containsPoint(new Vector3(...cobra.get(arm).start)));
    assert.deepEqual(cobra.get(arm).end, cobra.get(cuff).start);
    assert.deepEqual(cobra.get(cuff).end, cobra.get('hand-' + side + '-apophis').center);
    assert.ok(cobra.has(polished));
    assert.equal(resolveHologramPartJoint(polished), resolveHologramPartJoint(cuff));
    const eye = new Vector3(...cobra.get('apophis-cobra-iris-' + side).center);
    assert.ok(cobra.get('apophis-cobra-orbit-' + side).bounds.containsPoint(eye));
  }
});

test('both genie palms bridge their cuffs and fists, with the near fist held lower than the other one', () => {
  const genie = landmarks('97590747');
  for (const side of [-1, 1]) {
    const prefix = 'hand-' + side + '-genie-';
    const heel = genie.get(prefix + 'palm-heel');
    assert.deepEqual(heel.start, genie.get('gauntlet-' + side + '-genie-cuff-shell').start);
    assert.deepEqual(heel.end, genie.get(prefix + 'fist').center);
    assert.equal(resolveHologramPartJoint(prefix + 'palm-heel'), side === 1 ? HOLOGRAM_JOINTS.WEAPON : HOLOGRAM_JOINTS.BODY);
  }
  const [near, far] = [-1, 1].map(side => genie.get('hand-' + side + '-genie-fist').center);
  assert.ok(near[1] < far[1] && near[2] > far[2] + .6);
});
