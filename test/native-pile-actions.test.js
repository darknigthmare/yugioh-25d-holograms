import test from 'node:test';
import assert from 'node:assert/strict';
import { nativePileActions } from '../src/ui/NativePileActions.js';

const game = { activateNativeAction() {}, currentTurn: 'player', currentPhase: 'main1', controllerForSide: () => 1 };
const card = (uid, fields) => ({ id: 123, name: 'Carte', uid, controllerId: 'player', ...fields });
const command = (id, cardUid, location, controller = 1) => ({
  id, cardUid, nativeRef: { controller, location }, kind: 'SELECT_ACTIVATE', label: 'Activer'
});

test('pile shortcuts respect the visible copy number and retain the exact procedure and effect ids', () => {
  const cards = [card('first'), card('second', { isFaceUpInExtraDeck: true })];
  const actions = { nativeActions: [command('wrong-zone', 'first', 16),
    command('other', 'first', 64, 0), command('effect', 'second', 64),
    { ...command('procedure', 'second', 64), kind: 'SELECT_SPECIAL_SUMMON', label: 'Invoquer' }] };
  const { choices } = nativePileActions(game, 'extra', cards, actions);
  assert.deepEqual(choices.map(c => c.value), ['effect', 'procedure']);
  assert.deepEqual(choices.map(c => c.label), ['Activer · Exemplaire 2 · Face recto · Option 1',
    'Invoquer · Exemplaire 2 · Face recto · Option 2']);
  assert.deepEqual(choices[0].boardRef, { side: 'player', zoneType: 'extra' });
  assert.equal(choices[0].printCard, cards[1]);
});

test('restricted piles do not read hidden records or manufacture commands during a resolution', () => {
  const hidden = () => assert.fail('hidden identity read');
  const cards = [card('one'), { hidden: true, get id() { return hidden(); }, get uid() { return hidden(); } },
    { controllerId: 'opponent', get id() { return hidden(); }, get uid() { return hidden(); } }];
  const actions = { nativeActions: [command('one-action', 'one', 32)] };
  assert.equal(nativePileActions(game, 'deck', cards, actions), null);
  assert.equal(nativePileActions(game, 'graveyard', cards, actions), null);
  for (const state of [{ isResolvingAction: true }, { isDiscarding: true }, { pendingExtraSummon: {} },
    { currentTurn: 'opponent' }, { currentPhase: 'end' }]) {
    assert.equal(nativePileActions({ ...game, ...state }, 'banished', cards, actions), null);
  }
  const request = nativePileActions({ ...game, currentPhase: 'battle' }, 'banished', cards, actions);
  assert.deepEqual(request.choices.map(choice => choice.value), ['one-action']);
  assert.equal(request.choices[0].label, 'Activer');
});

test('a Pendulum procedure belongs to the scale, never to an inferred face-up Extra Deck card', () => {
  const scale = { ...command('pendulum', 'left', 8), kind: 'SELECT_SPECIAL_SUMMON', card: { isPendulumScale: true } };
  const actions = { nativeActions: [scale], canPendulumSummon: true };
  const { choices } = nativePileActions(game, 'extra', [], actions);
  assert.deepEqual(choices, [{ value: 'pendulum', label: 'Choisir les monstres Pendule',
    boardRef: { side: 'player', zoneType: 'extra' } }]);
  assert.equal(nativePileActions(game, 'graveyard', [], actions), null);
  assert.equal(nativePileActions(game, 'extra', [], { ...actions, canPendulumSummon: false }), null);
});
