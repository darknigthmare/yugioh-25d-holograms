import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { decodeReplay, encodeReplay } from '../src/core/native/NativeDuelReplay.js';
import { encodeDuelSave, readDuelSave, resolveDuelSave } from '../src/ui/DuelResume.js';
import { duelThreeSave } from '../scripts/match-duel3-fixture.mjs';
import { MatchController } from '../src/ui/MatchController.js';
import { TCGMatchClock } from '../src/ui/TCGMatchClock.js';

const resources = await loadNativeCardResources({ fetch: async path =>
  new Response(readFileSync(new URL('../public' + path, import.meta.url))) });
const options = { resolveCard: code => createNativeTcgCardTemplate(resources, code) };
function scenario(mode = 'strict', startingPlayer = 'player') {
  const match = MatchController.deserialize(duelThreeSave().controller, { engineOptions: options });
  match.chooseFirstPlayer('opponent', startingPlayer);
  const { decks } = match.prepareNextDuel().launch;
  const args = [decks.player.mainDeck, decks.opponent.mainDeck, decks.player.extraDeck, decks.opponent.extraDeck];
  const events = [], saves = [];
  const game = new NativeDuelGame({
    onAnimation(event) { events.push(event.type); },
    onCheckpoint(record) { saves.push(structuredClone(record)); },
    onDecision(request) { return request.choices?.[0]?.value; },
    onGameOver() { events.push('end'); }
  }, { nativeResources: resources, rulesMode: mode, aiDelay: 0,
    seed: [1n, 1234n, 18446744073709551615n, 4n], initialShuffleRandomUint32: () => 0 });
  const snapshot = () => ({
    field: game.runtime.queryField(), turn: game.turnCount, phase: game.currentPhase,
    cards: [...game._cardsByRef].map(([key, card]) =>
      [key, card.id, card.currentAtk, card.currentDef, card.position, card.isSetFaceDown]),
    prompt: game.runtime.pendingPrompt, summons: game.normalSummonedThisTurn
  });
  const save = () => encodeDuelSave({ record: saves.at(-1), turn: game.turnCount, mode, deck: 'custom',
    difficulty: 'normal', match: mode === 'strict' ? match.serializeCheckpoint() : null,
    clock: mode === 'strict' ? new TCGMatchClock().serialize() : null, savedAt: Date.now(), startedAt: Date.now() });
  return { game, args, match, snapshot, save, saves, events };
}

for (const mode of ['native', 'strict']) for (const startingPlayer of ['player', 'opponent']) {
  test(`replay ${mode} with ${startingPlayer} opening restores the same core, then plays beyond the checkpoint`, async t => {
    const source = scenario(mode, startingPlayer), next = scenario(mode, startingPlayer);
    t.after(() => { source.game.dispose(); next.game.dispose(); });
    assert.ok(await source.game.startDuel(...source.args, { startingPlayer }), source.game.nativeError);
    const game = source.game;
    const available = game.getAvailableActions('player');
    const card = available.normalSetCardUids[0];
    assert.ok(card);
    assert.ok(await game.setMonsterFaceDown(card, 2), game.nativeError);
    if (game.getAvailableActions('player').canShuffleHand) assert.ok(await game.shuffleHand());
    assert.ok(await game.changePhase('end'), game.nativeError);
    const snapshot = source.snapshot();
    const text = source.save();
    const save = readDuelSave(text);
    const record = save.record;
    assert.ok(record.steps.length > 3);
    assert.deepEqual(record.seed, [1n, 1234n, 18446744073709551615n, 4n]);
    assert.ok(!text.includes(game.playerHand[0].name));
    const session = resolveDuelSave(save, options);
    const decks = session.launch?.decks || session.decks;
    assert.deepEqual(decks.player.mainDeck.map(card => card.id), source.args[0].map(card => card.id));
    if (mode === 'strict') assert.deepEqual(session.controller.getViewModel(), source.match.getViewModel());
    const restoredArgs = [decks.player.mainDeck, decks.opponent.mainDeck, decks.player.extraDeck, decks.opponent.extraDeck];
    next.game.options.initialShuffleRandomUint32 = () => assert.fail('restoration must not reshuffle');
    next.game.options.seed = [9n,8n,7n,6n];
    assert.ok(await next.game.startDuel(...restoredArgs, { startingPlayer: record.startingPlayer, replay: record }), next.game.nativeError);
    assert.deepEqual(next.snapshot(), snapshot);
    assert.deepEqual(next.events, []);
    assert.deepEqual(next.saves, [record]);
    assert.ok(await next.game.changePhase('battle'), next.game.nativeError);
    assert.ok(await game.changePhase('battle'), game.nativeError);
    assert.deepEqual(next.snapshot(), source.snapshot());
    assert.deepEqual(next.saves.at(-1), source.saves.at(-1));
    t.diagnostic(`${record.steps.length} responses, turn ${save.turn}, ${Buffer.byteLength(text)} UTF-8 bytes`);
  });
}

test('bad checksum, version, card, action, step, prompt and shuffle never authorize an altered Duel', async t => {
  const source = scenario();
  t.after(() => source.game.dispose());
  assert.ok(await source.game.startDuel(...source.args));
  assert.ok(await source.game.setMonsterFaceDown(source.game.getAvailableActions().normalSetCardUids[0], 1));
  const text = source.save();
  assert.throws(() => readDuelSave(text + ' '));
  assert.throws(() => readDuelSave('x'.repeat(540000)));
  const save = readDuelSave(text);
  assert.throws(() => resolveDuelSave({ ...save, clock: null }, options));
  assert.throws(() => resolveDuelSave({ ...save, record: { ...save.record, startingPlayer: 'opponent' } }, options));
  assert.throws(() => readDuelSave(encodeDuelSave({ ...save, mode: 'sandbox' })));
  assert.deepEqual(decodeReplay(encodeReplay({ races: [0x100000000n, 4] })), { races: [0x100000000n, 4] });
  for (const modify of [
    r => { r.revision = 'old'; }, r => { r.shuffled[0][0] = 0; }, r => { r.seed[0] = -1n; },
    r => { r.steps[0][1].action = 9999; }, r => { r.steps[0][0]++; }, r => { r.trace++; },
    r => { r.steps.pop(); }, r => { r.main[0][0] = 0; }
  ]) {
    const record = structuredClone(save.record);
    modify(record);
    const { game, args, saves, events } = scenario();
    try {
      assert.equal(await game.startDuel(...args, { replay: record }), false);
      assert.equal(saves.length, 0);
      assert.equal(events.length, 0);
      assert.ok(game.nativeError);
    } finally { game.dispose(); }
  }
});

test('an unfinished place selection is offered again without repeating a summon or choosing for the player', async t => {
  const source = scenario('native'), next = scenario('native');
  t.after(() => { source.game.dispose(); next.game.dispose(); });
  assert.ok(await source.game.startDuel(...source.args));
  let ask, reply;
  const pending = new Promise(resolve => { ask = resolve; });
  source.game.callbacks.onDecision = request => new Promise(resolve => { reply = resolve; ask(request); });
  const action = source.game.getAvailableActions().nativeActions.find(item => item.kind === 'SELECT_MONSTER_SET');
  const handling = source.game.activateNativeAction(action.id);
  const original = await pending;
  assert.equal(original.nativeKind, 'SELECT_PLACE');
  const record = readDuelSave(source.save()).record;
  assert.equal(record.steps.length, 1);
  let asked = 0;
  next.game.callbacks.onDecision = request => {
    asked++;
    assert.equal(request.nativeKind, original.nativeKind);
    assert.deepEqual(request.candidates, original.candidates);
    return ['1'];
  };
  assert.ok(await next.game.startDuel(...next.args, { replay: record }));
  assert.equal(asked, 1);
  reply(['1']);
  assert.ok(await handling);
  assert.deepEqual(next.snapshot(), source.snapshot());
  assert.deepEqual(next.saves.at(-1), source.saves.at(-1));
});
