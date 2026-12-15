import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const celtic = 91152256, stargazer = 94415058, timegazer = 20409757;
const spider = 98978921, cowboy = 12014404, reborn = 83764718, darkHole = 53129443;
const ids = cards => cards.map(c => c.uid);

async function duel(t, { setup, decide, first = 'player' }) {
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      const answer = decide?.(prompt, request);
      if (answer !== undefined) return answer;
      if (prompt.type === M.SELECT_CHAIN && !prompt.forced) return null;
      if (prompt.type === M.SELECT_PLACE) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_POSITION) return P.FACEUP_ATTACK;
      if (prompt.type === M.SELECT_UNSELECT_CARD) return prompt.can_finish ? null : 0;
      assert.fail('Unexpected decision ' + request.nativeKind);
    }
  }, {
    rulesMode: 'native', nativeResources: resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: [team, team], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { coreModule: C, createCore: () => core, onMessages: batch => messages.push(...batch) }
  });
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    } finally { game.dispose(); }
  });
  const deck = [{ id: 46986414 }];
  assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: first }), true);
  // Ordinary pre-start cards. All subsequent movement comes from the native engine.
  setup((code, location = L.HAND, sequence = 0, position = P.FACEDOWN_DEFENSE) =>
    game.runtime.addCard({ code, controller: game.playerController, location, sequence, position }));
  assert.equal(await game.start(), true);
  return { game, messages };
}

for (const first of ['player', 'opponent']) {
  test(`Pendulum summons the requested copy after both scales leave the hand (${first} starts)`, async t => {
    const { game, messages } = await duel(t, {
      first, setup(add) { for (const id of [stargazer, timegazer, celtic, celtic, celtic]) add(id); }
    });
    const [left, right, chosen, second, third] = game.playerHand;
    assert.equal(await game.activatePendulumScale(left.uid, 0), true);
    assert.equal(await game.activatePendulumScale(game.playerHand[0].uid, 4), true);
    assert.equal(await game.performPendulumSummon('player', [chosen.uid]), true);
    const summon = messages.find(m => m.type === M.MOVE && m.card === celtic && m.to.location === L.MZONE);
    assert.equal(summon.from.sequence, 0, 'chosen first copy was still first after both removals');
    assert.equal(game.playerSpells[4].uid, right.uid);
    assert.equal(game.playerMonsters[0].uid, chosen.uid);
    assert.deepEqual(ids(game.playerHand), [second.uid, third.uid]);
    assert.equal(game.playerMonsters[0].summonType, 'pendulum');
    assert.equal(await game.summonMonster(chosen.uid, 2), false);
    assert.equal(await game.summonMonster(third.uid, 2), true);
    assert.equal(game.playerMonsters[2].uid, third.uid);
    assert.deepEqual(ids(game.playerHand), [second.uid]);
  });
}

test('Monster Reborn removes one copy at the base of the Graveyard and keeps the remaining order', async t => {
  const { game } = await duel(t, {
    setup(add) {
      add(reborn);
      for (let i = 0; i < 3; ++i) add(celtic, L.GRAVE, 0, P.FACEUP_ATTACK);
    },
    decide(prompt) {
      if (prompt.type === M.SELECT_CARD) return [String(prompt.selects.findIndex(c => c.sequence === 0))];
    }
  });
  const [first, second, third] = game.playerGraveyard;
  const spell = game.playerHand[0];
  assert.equal(await game.playSpellTrap(spell.uid, 1), true);
  assert.equal(game.playerMonsters[0].uid, first.uid);
  assert.deepEqual(ids(game.playerGraveyard), [second.uid, third.uid, spell.uid]);
  assert.deepEqual(game.playerGraveyard.map(c => c.nativeRef.sequence), [0, 1, 2]);
});

test('Link summon compacts the Extra Deck while field zones remain fixed', async t => {
  const { game } = await duel(t, { setup(add) {
    for (let i = 0; i < 3; i++) {
      add(spider, L.EXTRA);
      add(celtic, L.MZONE, i, P.FACEUP_ATTACK);
    }
  } });
  const [first, second, third] = game.playerExtraDeck;
  const [used, kept1, kept2] = game.playerMonsters;
  assert.equal(await game.summonExtraDeck(first.uid), true);
  assert.equal(game.extraMonsterZones.find(Boolean).card.uid, first.uid);
  assert.deepEqual(ids(game.playerExtraDeck), [second.uid, third.uid]);
  assert.deepEqual(game.playerMonsters.slice(0, 3).map(c => c?.uid), [undefined, kept1.uid, kept2.uid]);
  assert.equal(game.playerGraveyard[0].uid, used.uid);
  assert.equal(await game.summonExtraDeck(first.uid), false);
});

test('two identical Xyz materials follow their host, the chosen detach cost and the host’s destruction', async t => {
  const { game, messages } = await duel(t, {
    setup(add) {
      add(cowboy, L.EXTRA);
      for (let i = 0; i < 2; i++) add(celtic, L.MZONE, i, P.FACEUP_ATTACK);
      add(darkHole);
    },
    decide(prompt) {
      if (prompt.type === M.SELECT_POSITION) return P.FACEUP_DEFENSE;
      if (prompt.type === M.SELECT_CARD) return [String(prompt.selects.findIndex(c => c.overlay_sequence === 0))];
    }
  });
  const [first, second] = game.playerMonsters;
  const host = game.playerExtraDeck[0];
  const spell = game.playerHand[0];
  assert.equal(await game.summonExtraDeck(host.uid), true);
  const before = game.playerMonsters[0];
  const attachments = messages.filter(m => m.type === M.MOVE && m.to.overlay_sequence != null);
  assert.deepEqual(attachments.map(m => [m.from.sequence, m.to.overlay_sequence]), [[0, 0], [1, 1]]);
  assert.equal(before.uid, host.uid);
  assert.deepEqual(ids(before.xyzMaterials), [first.uid, second.uid]);
  assert.equal(await game.activateMonsterEffect(0), true);
  assert.equal(game.opponentLP, 7200);
  assert.deepEqual(ids(game.playerGraveyard), [first.uid]);
  assert.deepEqual(ids(game.playerMonsters[0].xyzMaterials), [second.uid]);
  assert.deepEqual(ids(before.xyzMaterials), [first.uid, second.uid], 'earlier state remains immutable');
  assert.equal(await game.playSpellTrap(spell.uid, 1), true);
  assert.deepEqual(ids(game.playerGraveyard), [first.uid, host.uid, second.uid, spell.uid]);
});

test('a returned Link goes before both face-up Pendulum copies without replacing either identity', async t => {
  const pendulum = 16178681, compulsory = 94192409;
  const { game } = await duel(t, {
    setup(add) {
      add(pendulum, L.MZONE, 0, P.FACEUP_ATTACK);
      add(pendulum, L.MZONE, 1, P.FACEUP_ATTACK);
      add(cowboy, L.EXTRA);
      add(spider, L.EXTRA);
      add(celtic);
      add(compulsory, L.SZONE, 3);
      add(darkHole);
    },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  const copies = ids(game.playerMonsters.slice(0, 2));
  const [xyz, link] = game.playerExtraDeck;
  const [normal, spell] = game.playerHand;
  assert.equal(await game.playSpellTrap(spell.uid, 4), true);
  assert.deepEqual(ids(game.playerFaceUpExtraDeck), copies);
  assert.equal(await game.summonMonster(normal.uid, 1), true);
  assert.equal(await game.summonExtraDeck(link.uid), true);
  assert.deepEqual(ids(game.playerFaceUpExtraDeck), copies);
  assert.deepEqual(game.playerFaceUpExtraDeck.map(c => c.nativeRef.sequence), [1, 2]);
  assert.equal(await game.activateSetSpellTrap(3), true);
  assert.deepEqual(ids(game.playerExtraDeck), [xyz.uid, link.uid]);
  assert.deepEqual(ids(game.playerFaceUpExtraDeck), copies);
  assert.deepEqual(game.playerFaceUpExtraDeck.map(c => c.nativeRef.sequence), [2, 3]);
});

test('a stale zone reference cannot change position or spend a replacement monster’s material', async t => {
  const { game } = await duel(t, {
    setup(add) {
      add(cowboy, L.EXTRA);
      add(celtic, L.MZONE, 0, P.FACEUP_ATTACK);
      add(celtic, L.MZONE, 1, P.FACEUP_ATTACK);
    },
    decide(prompt) {
      if (prompt.type === M.SELECT_POSITION) return P.FACEUP_DEFENSE;
      if (prompt.type === M.SELECT_CARD) return ['0'];
    }
  });
  const material = game.getMonsterEntry('player', 0);
  const prompt = game.pendingNativeDecision;
  for (const invalid of [null, false, '', { zoneIndex: 0, zoneType: 'spell' }, { zoneIndex: 0, uid: 'stale' }]) {
    assert.equal(await game.toggleMonsterPosition(invalid), false);
    assert.equal(game.pendingNativeDecision, prompt);
  }
  assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
  const fresh = game.getMonsterEntry('player', 0);
  assert.equal(fresh.card.id, cowboy);
  assert.equal(await game.activateMonsterEffect(material), false);
  assert.equal(await game.activateMonsterEffect(null), false);
  assert.equal(game.playerGraveyard.length, 0);
  assert.equal(game.opponentLP, 8000);
  assert.equal(await game.activateMonsterEffect(fresh), true);
  assert.equal(game.playerGraveyard.length, 1);
  assert.equal(game.opponentLP, 7200);
});

test('a native hand shuffle invalidates every old choice, even for the three identical cards', async t => {
  const { game, messages } = await duel(t, { setup(add) {
    for (const id of [stargazer, timegazer, celtic, celtic, celtic]) add(id);
  } });
  const [left, right, ...copies] = game.playerHand;
  assert.equal(await game.activatePendulumScale(left.uid, 0), true);
  assert.equal(await game.activatePendulumScale(right.uid, 4), true);
  assert.deepEqual(ids(game.playerHand), ids(copies));
  assert.equal(await game.shuffleHand(), true);
  assert.ok(messages.some(message => message.type === M.SHUFFLE_HAND));
  const prompt = game.pendingNativeDecision;
  for (const uid of ids(copies)) {
    assert.ok(!ids(game.playerHand).includes(uid));
    assert.equal(await game.performPendulumSummon('player', [uid]), false);
  }
  assert.equal(game.pendingNativeDecision, prompt);
  const fresh = game.playerHand[1];
  assert.equal(await game.performPendulumSummon('player', [fresh.uid]), true);
  assert.equal(game.playerMonsters[0].uid, fresh.uid);
});

test('REMOVE_CARDS uses pre-removal indices, MOVE uses current indices and no private code is required', () => {
  const game = new NativeDuelGame();
  game.runtime = { constants: C };
  const slot = (location, sequence) => ({
    controller: 0, location, sequence, get code() { assert.fail('private identity read'); }
  });
  const key = (location, sequence) => `0:${location}:${sequence}:-`;
  for (let i = 0; i < 5; i++) game._slotIds.set(key(L.REMOVED, i), { uid: String(i) });
  game._processMessages([
    { type: M.REMOVE_CARDS, cards: [slot(L.REMOVED, 0), slot(L.REMOVED, 3)] },
    { type: M.MOVE, from: slot(L.REMOVED, 1), to: slot(L.GRAVE, 0) },
    { type: M.MOVE, from: slot(L.GRAVE, 0), to: slot(L.REMOVED, 0) }
  ]);
  assert.equal(game._slotIds.size, 3);
  assert.deepEqual([0, 1, 2].map(i => game._slotIds.get(key(L.REMOVED, i)).uid), ['2', '1', '4']);
});

test('bulk Deck operations retire ambiguous identities and preserve unaffected zones', () => {
  const game = new NativeDuelGame();
  game.runtime = { constants: C };
  const key = (controller, location) => `${controller}:${location}:0:-`;
  for (const controller of [0, 1]) for (const location of [L.HAND, L.EXTRA, L.GRAVE, L.DECK]) {
    game._slotIds.set(key(controller, location), { uid: key(controller, location) });
  }
  game._processMessages([{ type: M.SWAP_GRAVE_DECK, player: 1 }]);
  assert.equal(game._slotIds.size, 5);
  for (const location of [L.EXTRA, L.GRAVE, L.DECK]) {
    assert.equal(game._slotIds.has(key(0, location)), true);
    assert.equal(game._slotIds.has(key(1, location)), false);
  }
  game._processMessages([{ type: M.REVERSE_DECK }]);
  assert.equal(game._slotIds.has(key(0, L.DECK)), false);
  for (const controller of [0, 1]) assert.equal(game._slotIds.has(key(controller, L.HAND)), true);
});
