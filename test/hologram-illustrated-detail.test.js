import test from 'node:test';
import assert from 'node:assert/strict';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { HOLOGRAM_JOINTS as J } from '../src/ui/HologramPoseAnimation.js';

test('illustrated poses retain both high sickles and the seated fighter’s blade on their respective hands', () => {
  for (const defense of [false, true]) {
    for (const id of [14898066, 44430454]) {
      const model = createHologramMonsterModel({ id }, { defense });
      try {
        const height = new Map();
        for (const { geometry } of model.children) {
          const { hologramJoint, position } = geometry.attributes;
          for (let i = 0; i < position.count; i++) {
            const joint = hologramJoint.getX(i);
            height.set(joint, Math.max(height.get(joint) ?? 0, position.getY(i)));
          }
        }
        const left = height.get(J.LEFT_PINCER), right = height.get(J.RIGHT_PINCER);
        if (id === 14898066) assert.ok(left > 3.5 && right > 3.5);
        if (id === 44430454) assert.ok(left > right + .5);
      } finally {
        for (const mesh of model.children) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      }
    }
  }
});
