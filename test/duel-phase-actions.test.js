import test from 'node:test';
import assert from 'node:assert/strict';
import { duelPhaseActions, requestDuelPhase } from '../src/ui/DuelPhaseActions.js';

const idle = { currentTurn: 'player', currentPhase: 'main1', turnCount: 1 };
const locked = { battle: false, main2: false, end: false, next: null };

test('sandbox skips combat on turn one, never shortcuts from M1 to M2, and can leave combat directly', () => {
  const game = { ...idle, changePhase: phase => phase };
  assert.deepEqual(duelPhaseActions(game), { ...locked, end: true });
  assert.equal(requestDuelPhase(game, 'next'), false);
  assert.equal(requestDuelPhase(game, 'end'), 'end');
  game.turnCount = 2;
  assert.equal(requestDuelPhase(game, 'main2'), false);
  assert.equal(requestDuelPhase(game, 'next'), 'battle');
  game.currentPhase = 'battle';
  assert.equal(requestDuelPhase(game, 'end'), 'end');
  assert.equal(requestDuelPhase(game, 'next'), 'main2');
  game.currentPhase = 'main2';
  assert.equal(requestDuelPhase(game, 'next'), 'end');
  game.chain = { chainStatus: 'building' };
  assert.deepEqual(duelPhaseActions(game), locked);
});

test('native phase shortcuts follow only the live prompt and never silently substitute end turn', () => {
  const actions = { canBattlePhase: true };
  const game = { ...idle, activateNativeAction() {}, getAvailableActions: () => actions, changePhase: value => value };
  assert.equal(requestDuelPhase(game, 'next'), 'battle');
  assert.equal(requestDuelPhase(game, 'end'), false);
  actions.canBattlePhase = false;
  actions.canEndPhase = true;
  game.turnCount = 3;
  assert.equal(requestDuelPhase(game, 'battle'), false);
  assert.equal(requestDuelPhase(game, 'next'), false);
  assert.equal(requestDuelPhase(game, 'end'), 'end');
  assert.equal(requestDuelPhase(game, 'end', true), false);
  assert.equal(requestDuelPhase(game, 'toString'), false);
  assert.equal(requestDuelPhase(null, 'end'), false);
  game.currentPhase = 'battle';
  assert.equal(requestDuelPhase(game, 'main2'), false);
  actions.canMainPhase2 = true;
  assert.equal(requestDuelPhase(game, 'main2'), 'main2');
  assert.equal(requestDuelPhase(game, 'end'), 'end');
});

test('no phase actions while a choice, an effect, a summon or the opponent owns priority', () => {
  const game = { ...idle, activateNativeAction() {}, getAvailableActions: () => ({ canEndPhase: true }) };
  assert.deepEqual(duelPhaseActions(game, undefined, true), locked);
  assert.deepEqual(duelPhaseActions(null), locked);
  for (const flag of ['pendingSummon', 'pendingExtraSummon', 'isDiscarding', 'isResolvingAction', 'nativeError', '_duelEnded', 'winner']) {
    assert.deepEqual(duelPhaseActions({ ...game, [flag]: true }), locked, flag);
  }
  assert.deepEqual(duelPhaseActions({ ...game, currentTurn: 'opponent' }), locked);
});
