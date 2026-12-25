import test from 'node:test';
import assert from 'node:assert/strict';
import { handDragSource, handDropTarget, handPlacementLabel } from '../src/ui/BoardHandDrag.js';
import { bindBoardDrag } from '../src/ui/BoardDrag.js';

const copy = { uid: 'same-card-copy-2' };
const player = {
  currentPhase: 'main1', currentTurn: 'player', turnCount: 2,
  playerHand: [{ uid: 'same-card-copy-1' }, copy],
  get opponentHand() { assert.fail('private information read'); }
};
const card = {
  dataset: { uid: copy.uid, cardVisible: 'true' },
  classList: { contains: key => key === 'hand-drag-source' }
};

test('only the exact current, visible, draggable hand copy can start placement', () => {
  assert.equal(handDragSource(player, card), copy.uid);
  assert.equal(handDragSource({ playerHand: [copy],
    currentPhase: 'main2', currentTurn: 'player' }, card), copy.uid);
  for (const override of [{ currentTurn: 'opponent' }, { currentPhase: 'battle' }, { currentPhase: 'end' },
    { isDiscarding: true }, { playerHand: [player.playerHand[0]] }, { pendingSummon: {} },
    { pendingExtraSummon: {} }, { nativeError: true }, { winner: 'player' }, { _duelEnded: true },
    { isResolvingAction: true }]) {
    assert.equal(handDragSource(Object.assign(Object.create(player), override), card), null);
  }
  assert.equal(handDragSource(player, { dataset: { cardVisible: 'false',
    get uid() { assert.fail('hidden identity read'); } } }), null);
  assert.equal(handDragSource(player, { ...card, classList: { contains: () => false } }), null);
});

test('placement labels and destinations never look up the occupant or card identity', () => {
  const target = { dataset: { zoneType: 'spell', index: '0' } };
  const doc = { elementFromPoint: () => ({ closest: () => target }) };
  assert.equal(handDropTarget(doc, 5, 5), target);
  assert.equal(handPlacementLabel(target, true), 'Échelle gauche');
  target.dataset.index = '4';
  assert.equal(handPlacementLabel(target, true), 'Échelle droite');
  assert.equal(handPlacementLabel(target, false), 'Magie / Piège · 5');
  target.dataset.zoneType = 'field';
  assert.equal(handDropTarget(doc, 3, 4), null);
  target.dataset.index = '0';
  assert.equal(handDropTarget(doc, 3, 4), target);
  assert.equal(handPlacementLabel(target, false), 'Zone Terrain');
  target.dataset.zoneType = 'monster';
  assert.equal(handPlacementLabel(target, true), 'Monstre · 1');
  for (const index of ['5', '-1', '1.1', '2foo', '00']) {
    target.dataset.index = index;
    assert.equal(handDropTarget(doc, 5, 5), null);
  }
});

function fixture() {
  const listeners = {}, game = Object.create(player), steps = [];
  const doc = { addEventListener: (type, fn) => { listeners[type] = fn; },
    getElementById: () => null, requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  doc.defaultView = doc;
  const tile = { ...card, closest: () => tile, isConnected: true,
    setPointerCapture() {}, hasPointerCapture: () => false };
  const target = { click: () => steps.push('click'), classList: { add() {}, remove() {} } };
  const board = { ownerDocument: doc, contains: element => element === tile };
  const event = { isPrimary: true, button: 0, pointerId: 31, clientX: 32, clientY: 100, target: tile };
  bindBoardDrag({ board, currentGame: () => game, source: '.hand-drag-source', authorize: handDragSource,
    dropTarget: () => target, selected: () => true, blocked: () => false, highlight: 'drag-over',
    guide: () => ({ move() {}, remove: () => steps.push('removed') }),
    begin: () => steps.push('begin'), end: () => steps.push('cancel') });
  listeners.pointerdown(event);
  return { listeners, game, tile, event, steps };
}

test('a tap stays a tap and a completed drag forwards exactly one click to the zone', () => {
  const tap = fixture();
  tap.listeners.pointermove({ ...tap.event, clientY: 98 });
  tap.listeners.pointerup(tap.event);
  assert.deepEqual(tap.steps, []);
  const { listeners, event, steps } = fixture();
  listeners.pointermove({ ...event, clientY: 60 });
  listeners.pointerup(event);
  listeners.pointerup(event);
  assert.deepEqual(steps, ['begin', 'removed', 'click']);
  let blocked = 0;
  listeners.click({ detail: 1, preventDefault() {}, stopImmediatePropagation: () => blocked++ });
  assert.equal(blocked, 1);
});

test('losing a card, phase, turn, capture or focus never submits a command', () => {
  for (const mutate of [f => { f.tile.isConnected = false; }, f => { f.game.playerHand = []; },
    f => { f.game.currentPhase = 'main2'; }, f => { f.game.turnCount++; },
    f => f.listeners.blur(), f => f.listeners.keydown({ key: 'Escape' }),
    f => f.listeners.lostpointercapture(f.event), f => f.listeners.pointercancel(f.event)]) {
    const f = fixture();
    f.listeners.pointermove({ ...f.event, clientY: 50 });
    mutate(f);
    f.listeners.pointerup(f.event);
    assert.deepEqual(f.steps, ['begin', 'removed', 'cancel']);
  }
});
