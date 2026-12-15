import test from 'node:test';
import assert from 'node:assert/strict';
import { attackSource, dropTarget, monsterSlot } from '../src/ui/BoardAttackDrag.js';

const zone = { dataset: { side: 'player', zoneType: 'extra-monster', index: '1' } };
const game = {
  currentTurn: 'player', currentPhase: 'battle',
  getMonsterEntry: () => ({ card: { uid: 'copy-2', get id() { assert.fail('identity read'); } } }),
  getAvailableActions: () => ({ attackCardUids: ['copy-2'] })
};

test('drag follows the current battle permission and copy, including Extra Monster Zones', () => {
  assert.deepEqual(monsterSlot(zone), { zoneType: 'extra', zoneIndex: 1 });
  assert.equal(attackSource(game, zone), 'copy-2');
  assert.equal(attackSource(game, zone, { attackCardUids: ['copy-1'] }), null);
  assert.equal(attackSource(game, zone, { directAttackCardUids: ['copy-2'] }), null);
  for (const flags of [{ currentTurn: 'opponent' }, { currentPhase: 'main2' }, { isResolvingAction: true },
    { nativeError: true }, { winner: 'player' }, { _duelEnded: true }, { getMonsterEntry: () => null },
    { getMonsterEntry: () => ({ card: { isSetFaceDown: true, uid: 'copy-2' } }) }]) {
    assert.equal(attackSource({ ...game, ...flags }, zone), null);
  }
  assert.equal(attackSource(game, { dataset: { ...zone.dataset, side: 'opponent' } }), null);
});

test('a flattened 3D board hit must match one zone only and never pass through a dialog', () => {
  const target = { getBoundingClientRect: () => ({ left: 10, right: 36, top: 3, bottom: 23, width: 26, height: 20 }) };
  const doc = { elementFromPoint: () => ({ closest: s => s.startsWith('#parallax-container') ? {} : null }),
    querySelectorAll: () => [target] };
  assert.equal(dropTarget(doc, 14, 13), target);
  assert.equal(dropTarget(doc, 9, 13), null);
  assert.equal(dropTarget({ ...doc, querySelectorAll: () => [target, target] }, 14, 13), null);
  assert.equal(dropTarget({ ...doc, elementFromPoint: () => ({ closest: s => s.includes('dialog') ? {} : null }) }, 14, 13), null);
});
