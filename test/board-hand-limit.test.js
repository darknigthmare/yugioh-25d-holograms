import assert from 'node:assert/strict';
import test from 'node:test';
import { DuelGame } from '../src/game.js';
import { STARTER_CARDS } from '../src/cards.js';
import { CardState } from '../src/core/CardState.js';
import { handLimitExcess, requestHandLimitDiscard } from '../src/ui/BoardHandLimit.js';

async function fixture(size, limit = 6) {
  const game = new DuelGame({}, { rulesMode: 'sandbox' });
  game.phases.currentPhase = 'end';
  game.turn.handLimit = limit;
  game.playerHand = Array.from({ length: size }, (_, index) => new CardState({
    ...STARTER_CARDS[0], uid: 'p_' + index, location: 'hand'
  }));
  await game.checkHandSizeLimit();
  return game;
}

test('hand-limit decisions use the current sandbox limit and never take over a native prompt', async () => {
  const game = await fixture(5, 3);
  assert.equal(handLimitExcess(game), 2);
  const refuse = () => assert.fail('Unexpected hand-limit decision');
  const valid = { isDiscarding: true, currentTurn: 'player', currentPhase: 'end',
    playerHand: game.playerHand, turn: game.turn };
  for (const override of [{ isDiscarding: false }, { currentPhase: 'main2' }, { currentTurn: 'opponent' },
    { activateNativeAction() {} }, { winner: 'opponent' }, { _duelEnded: true }, { turn: { handLimit: 5 } }]) {
    const state = { ...valid, ...override };
    assert.equal(handLimitExcess(state), 0);
    assert.equal(await requestHandLimitDiscard(state, refuse, refuse), false);
  }
});

test('one End Phase prompt handles identical copies and reentrant state updates in click order', async () => {
  const game = await fixture(8);
  const original = game.playerHand.slice();
  let decisions = 0, advances = 0;
  game.scheduleAction = () => { advances++; };
  const nested = [];
  const decide = request => {
    decisions++;
    assert.equal(request.minimum, 2);
    assert.equal(request.maximum, 2);
    assert.ok(request.discard && request.multiple && request.required);
    assert.equal(new Set(request.candidates.map(c => c.label)).size, 8);
    assert.equal(game.playerHand.length, 8);
    assert.equal(game.playerGraveyard.length, 0);
    return ['p_7', 'p_1'];
  };
  const pick = () => requestHandLimitDiscard(game, decide, () => true);
  game.callbacks.onStateChange = () => nested.push(pick());
  assert.ok(await pick());
  assert.equal(decisions, 1);
  assert.deepEqual(await Promise.all(nested), [false, false]);
  assert.equal(advances, 1);
  assert.deepEqual(game.playerGraveyard, [original[7], original[1]]);
  assert.deepEqual(game.playerHand, original.filter((_, i) => i !== 1 && i !== 7));
  assert.equal(game.isDiscarding, false);
});

test('invalid, interrupted and stale selections do not touch any card or advance the duel', async () => {
  const game = await fixture(8);
  game.scheduleAction = () => assert.fail('Unexpected turn advance');
  for (const answer of [undefined, null, [], ['p_1'], ['p_0', 'p_0'], ['p_7', 'p_8'], ['p_1', 'p_2', 'p_3']]) {
    assert.equal(await requestHandLimitDiscard(game, () => answer, () => true), false);
  }
  assert.equal(await requestHandLimitDiscard(game, () => ['p_1', 'p_2'], () => false), false);
  assert.equal(await requestHandLimitDiscard(game, () => {
    game.playerHand[2] = new CardState({ ...STARTER_CARDS[0], uid: 'p_2' });
    return ['p_1', 'p_2'];
  }, () => true), false);
  assert.equal(game.playerGraveyard.length, 0);
  assert.equal(game.playerHand.length, 8);
});
