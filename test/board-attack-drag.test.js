import test from 'node:test';
import assert from 'node:assert/strict';
import { attackReadout, attackSource, dropTarget, monsterSlot } from '../src/ui/BoardAttackDrag.js';

const zone = { dataset: { side: 'player', zoneType: 'extra-monster', index: '1' } };
test('aim reads only current public stats and leaves damage calculation to the core', () => {
  const source = { currentAtk: 0, atk: 1700 };
  let foe = { currentDef: 2700, def: 2100, position: 'defense' };
  const game = { getMonsterEntry: side => ({ card: side === 'player' ? source : foe }) };
  const aim = () => attackReadout(game, zone, zone);
  assert.equal(aim(), 'ATK 0 → DEF 2700');
  source.currentAtk = 1250;
  foe = { currentAtk: 900 };
  assert.equal(aim(), 'ATK 1250 → ATK 900');
  foe = new Proxy({ isSetFaceDown: true }, {
    get(target, key) { assert.equal(key, 'isSetFaceDown'); return target[key]; }
  });
  assert.equal(aim(), 'ATK 1250 → Carte face cachée');
  assert.equal(attackReadout(game, zone, { id: 'btn-attack-direct' }), 'ATK 1250 → Attaque directe');
  assert.equal(attackReadout(game, zone, { dataset: { directTarget: 'true' } }), 'ATK 1250 → Attaque directe');
  assert.equal(attackReadout(game, zone, null), '');
});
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
