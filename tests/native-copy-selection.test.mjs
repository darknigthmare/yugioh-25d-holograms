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
  setup((code, location = L.HAND, sequence = 0, position = P.FACEDOWN_DEFENSE, side = 'player') =>
    game.runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position }));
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

test('Normal Set spends the ordinary action, a Trap Set does not, and Double Summon still grants its action', async t => {
  const { game, messages } = await duel(t, {
    setup(add) { add(celtic); add(celtic); add(12607053); add(43422537); }
  });
  const [first, second, trap, double] = game.playerHand;
  assert.equal(await game.setSpellTrapFaceDown(trap.uid, 3), true);
  assert.equal(game.normalSummonedThisTurn, false);
  assert.equal(game.playerSpells[3].turnSet, game.turnCount);
  assert.equal(await game.setMonsterFaceDown(first.uid, 2), true);
  assert.equal(game.normalSummonedThisTurn, true);
  const set = game.playerMonsters[2];
  assert.equal(set.turnSet, game.turnCount);
  assert.equal(set.turnSummoned, game.turnCount);
  assert.equal(set.summonType, null);
  assert.equal(set.hasChangedPositionThisTurn, false);
  assert.equal(messages.some(m => m.type === M.SUMMONING), false);
  assert.equal(await game.summonMonster(second.uid, 0), false);
  assert.equal(await game.toggleMonsterPosition(2), false);
  assert.equal(await game.playSpellTrap(double.uid, 1), true);
  assert.equal(await game.summonMonster(second.uid, 0), true);
  assert.equal(game.playerMonsters[0].uid, second.uid);
  assert.equal(messages.filter(m => m.type === M.SUMMONING).length, 1);
});

test('Earthquake changes position by effect, then a manual change spends the one native action', async t => {
  const { game } = await duel(t, { setup(add) { add(celtic, L.MZONE, 1, P.FACEUP_ATTACK); add(82828051); } });
  assert.equal(await game.playSpellTrap(game.playerHand[0].uid, 0), true);
  const moved = game.playerMonsters[1];
  assert.equal(moved.position, 'defense');
  assert.equal(moved.hasChangedPositionThisTurn, false);
  assert.deepEqual(game.getAvailableActions().positionChangeCardUids, [moved.uid]);
  const change = game.getAvailableActions().nativeActions.find(a => a.kind === 'SELECT_POS_CHANGE');
  assert.equal(await game.activateNativeAction(change.id), true);
  assert.equal(game.playerMonsters[1].hasChangedPositionThisTurn, true);
  assert.equal(await game.toggleMonsterPosition(1), false);
});

test('Book of Moon allows a previously eligible monster to Flip Summon once', async t => {
  const { game } = await duel(t, {
    setup(add) { add(celtic, L.MZONE, 0, P.FACEUP_ATTACK); add(14087893); },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  assert.equal(await game.playSpellTrap(game.playerHand[0].uid, 0), true);
  assert.equal(game.normalSummonedThisTurn, false);
  assert.equal(game.playerMonsters[0].hasChangedPositionThisTurn, false);
  assert.equal(game.playerMonsters[0].turnSet, game.turnCount);
  assert.equal(await game.toggleMonsterPosition(0), true);
  assert.equal(game.playerMonsters[0].summonType, 'flip');
  assert.equal(game.playerMonsters[0].hasChangedPositionThisTurn, true);
  assert.equal(game.normalSummonedThisTurn, false);
  assert.equal(await game.toggleMonsterPosition(0), false);
});

test('Senet Switch preserves the attack and summon of this copy through Main Phase 2, then clears turn flags', async t => {
  const { game } = await duel(t, {
    first: 'opponent',
    setup(add) { add(celtic); add(63394872); },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_CARD) return ['0'];
      if (prompt.type === M.SELECT_DISFIELD) return [request.candidates[0].uid];
    }
  });
  const [monster, senet] = game.playerHand;
  assert.equal(await game.summonMonster(monster.uid, 0), true);
  assert.equal(await game.changePhase('battle'), true);
  assert.equal(await game.executeAttack(0, null), true);
  assert.equal(await game.changePhase('main2'), true);
  assert.equal(await game.playSpellTrap(senet.uid, 3), true);
  assert.equal(await game.activateSetSpellTrap(3), true);
  const moved = game.playerMonsters[1];
  assert.equal(moved.uid, monster.uid);
  assert.equal(moved.turnSummoned, game.turnCount);
  assert.equal(moved.summonType, 'normal');
  assert.equal(moved.hasAttacked, true);
  assert.equal(moved.attacksDeclaredThisTurn, 1);
  assert.equal(await game.toggleMonsterPosition(1), false);
  assert.equal(await game.changePhase('end'), true);
  assert.equal(game.playerMonsters[1].hasAttacked, false);
  assert.equal(game.playerMonsters[1].attacksDeclaredThisTurn, 0);
  assert.equal(game.playerMonsters[1].turnSummoned, moved.turnSummoned);
  assert.equal(game.normalSummonedThisTurn, false);
});

test('Creature Swap exchanges the histories of two identical cards in matching columns', async t => {
  const { game, messages } = await duel(t, {
    setup(add) { add(celtic); add(31036355); add(celtic, L.MZONE, 0, P.FACEUP_ATTACK, 'opponent'); },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  const [own, swap] = game.playerHand;
  const enemy = game.opponentMonsters[0];
  assert.equal(await game.summonMonster(own.uid, 0), true);
  assert.equal(await game.playSpellTrap(swap.uid, 3), true);
  assert.ok(messages.some(m => m.type === M.SWAP));
  assert.equal(game.playerMonsters[0].uid, enemy.uid);
  assert.equal(game.playerMonsters[0].turnSummoned, -1);
  assert.equal(game.opponentMonsters[0].uid, own.uid);
  assert.equal(game.opponentMonsters[0].turnSummoned, game.turnCount);
  assert.equal(game.opponentMonsters[0].summonType, 'normal');
});

for (const option of [0, 1]) {
  test(`C39 procedure ${option} uses one actual option prompt and the selected second Extra Deck copy`, async t => {
    const utopia = 84013237, ray = 56840427, alexandrite = 43096270;
    const { game, messages } = await duel(t, {
      setup(add) {
        add(ray, L.EXTRA); add(ray, L.EXTRA);
        add(utopia, L.MZONE, 0, P.FACEUP_ATTACK);
        for (let i = 1; i <= 3; i++) add(alexandrite, L.MZONE, i, P.FACEUP_ATTACK);
      },
      decide(prompt) {
        if (prompt.type === M.SELECT_OPTION) return option;
        if (prompt.type === M.SELECT_CARD) return ['0'];
      }
    });
    const [first, second] = game.playerExtraDeck;
    const actions = game.getAvailableActions();
    const commands = actions.nativeActions.filter(a => a.kind === 'SELECT_SPECIAL_SUMMON');
    assert.equal(game.pendingNativeDecision.special_summons.length, 4);
    assert.deepEqual(actions.specialSummonCardUids, [first.uid, second.uid]);
    assert.deepEqual(actions.xyzExtraUids, [first.uid, second.uid]);
    assert.deepEqual(commands.map(a => a.index), [0, 2]);
    const materials = ids(option ? game.playerMonsters.slice(0, 1) : game.playerMonsters.slice(1, 4));
    assert.equal(option ? await game.activateNativeAction(commands[1].id) : await game.summonExtraDeck(second.uid), true);
    assert.equal(messages.filter(m => m.type === M.SELECT_OPTION).length, 1);
    assert.deepEqual(ids(game.playerExtraDeck), [first.uid]);
    const summoned = game.playerMonsters.find(c => c?.uid === second.uid);
    assert.deepEqual(ids(summoned.xyzMaterials), materials);
  });
}

test('successive Utopia upgrades keep all transferred materials without a synthetic effect choice', async t => {
  const { game, messages } = await duel(t, {
    setup(add) {
      for (const code of [84013237, 56840427, 56832966]) add(code, L.EXTRA);
      for (const i of [0, 1]) add(celtic, L.MZONE, i, P.FACEUP_ATTACK);
    },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  const materials = ids(game.playerMonsters.slice(0, 2));
  for (const card of game.playerExtraDeck) {
    assert.equal(await game.summonExtraDeck(card.uid), true);
    assert.equal(game.playerMonsters[0].uid, card.uid);
    assert.deepEqual(ids(game.playerMonsters[0].xyzMaterials), materials);
    materials.push(card.uid);
  }
  assert.equal(messages.some(m => m.type === M.SELECT_OPTION), false);
});

test('Shifting Shadows retires both hidden identities while keeping the publicly relocated Xyz materials', async t => {
  const { game, messages } = await duel(t, { setup(add) {
    add(cowboy, L.EXTRA); add(59237154); add(35480699);
    for (const i of [0, 1]) add(celtic, L.MZONE, i, P.FACEUP_ATTACK);
    add(celtic, L.MZONE, 4);
  } });
  const materials = ids(game.playerMonsters.slice(0, 2));
  const [shadows, eclipse] = game.playerHand;
  assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
  assert.equal(await game.playSpellTrap(shadows.uid, 0), true);
  assert.equal(await game.playSpellTrap(eclipse.uid, 1), true);
  const before = ids(game.playerMonsters.filter(Boolean));
  assert.equal(await game.activateSetSpellTrap(0), true);
  assert.equal(game.playerLP, 7700);
  const shuffle = messages.find(m => m.type === M.SHUFFLE_SET_CARD);
  const destinations = shuffle.cards.filter(c => c.to.location === L.MZONE);
  assert.equal(destinations.length, 1);
  assert.notEqual(destinations[0].from.sequence, destinations[0].to.sequence);
  for (const card of game.playerMonsters.filter(Boolean)) {
    assert.equal(card.isSetFaceDown, true);
    assert.equal(before.includes(card.uid), false);
  }
  assert.deepEqual(ids(game.playerMonsters[destinations[0].to.sequence].xyzMaterials), materials);
});

test('malformed placement clicks never start a Tribute, spend a spell or activate the card in zone zero', async t => {
  const blueEyes = 89631139, kaiser = 17444133, earthquake = 82828051;
  const { game, messages } = await duel(t, {
    setup(add) {
      add(blueEyes); add(earthquake);
      add(kaiser, L.MZONE, 0, P.FACEUP_ATTACK);
      add(celtic, L.MZONE, 1, P.FACEUP_ATTACK);
      add(earthquake, L.SZONE, 0);
    },
    decide(prompt) {
      if (prompt.type === M.SELECT_TRIBUTE) return [String(prompt.selects.findIndex(c => c.code === kaiser))];
    }
  });
  const [monster, spell] = game.playerHand;
  const prompt = game.pendingNativeDecision, before = messages.length;
  for (const index of [false, null, '', ' ', [], [0], '0.0', -1, 1.5, 5, NaN, {}, Symbol()]) {
    assert.equal(await game.summonMonster(monster.uid, index), false);
    assert.equal(await game.setMonsterFaceDown(monster.uid, index), false);
    assert.equal(await game.playSpellTrap(spell.uid, index), false);
    assert.equal(await game.setSpellTrapFaceDown(spell.uid, index), false);
    assert.equal(await game.activateSetSpellTrap(index), false);
  }
  assert.equal(game.pendingNativeDecision, prompt);
  assert.equal(messages.length, before);
  assert.equal(game.playerGraveyard.length, 0);
  assert.deepEqual(ids(game.playerHand), [monster.uid, spell.uid]);
  assert.equal(await game.summonMonster(monster.uid, '0'), true);
  assert.equal(game.playerMonsters[0].uid, monster.uid);
  assert.equal(game.playerGraveyard[0].id, kaiser);
  assert.equal(await game.activateSetSpellTrap('0'), true);
});

test('an omitted placement delegates the choice to the native zone prompt', async t => {
  let asked = 0;
  const { game } = await duel(t, {
    setup(add) { add(celtic); },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_PLACE) {
        asked++;
        return [request.candidates.at(-1).uid];
      }
    }
  });
  const [monster] = game.playerHand;
  assert.equal(await game.summonMonster(monster.uid), true);
  assert.equal(asked, 1);
  assert.equal(game.playerMonsters[4].uid, monster.uid);
});

test('a hand effect does not choose a different Spell’s placement during resolution', async t => {
  const simoon = 81470373, bora = 49003716, whirlwind = 91351370;
  const placements = [];
  const { game } = await duel(t, {
    setup(add) { add(simoon); add(bora); add(whirlwind, L.DECK); },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_CARD) return ['0'];
      if (prompt.type === M.SELECT_PLACE) {
        placements.push(request.candidates.map(c => c.boardRef.zoneType));
        return [request.candidates.at(-1).uid];
      }
      if (prompt.type === M.SELECT_OPTION) return 0;
      if (prompt.type === M.SELECT_YESNO || prompt.type === M.SELECT_EFFECTYN) return false;
    }
  });
  assert.equal(await game.playSpellTrap(game.playerHand[0].uid, 1), true);
  assert.ok(placements.some(zones => zones.length === 5 && zones.every(zone => zone === 'spell')));
  assert.equal(game.playerSpells[1], null);
  assert.equal(game.playerSpells[4]?.id, whirlwind);
  assert.equal(game.playerBanished[0]?.id, bora);
});

async function transferMaterial(t, { first, dragonZone, source, copy }) {
  const hosts = [33113958,59479050]; // LeVirtue Dragon and Number 71: Rebarian Shark
  const refs = [dragonZone,{zoneType:'main',zoneIndex:4}];
  const transfers = [], routes = [];
  let summon = 0;
  const { game } = await duel(t, {
    first, setup(add) {
      for (const code of hosts) add(code,L.EXTRA);
      for (let i=0;i<4;i++) add(i===3 ? 40374923 : 45894482,L.MZONE,i,P.FACEUP_ATTACK);
    },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_PLACE) {
        const {zoneType,zoneIndex} = refs[summon++];
        const zone = zoneType === 'main' ? 'monster' : 'extra-monster';
        return [request.candidates.find(c => c.boardRef.zoneType === zone && c.boardRef.zoneIndex === zoneIndex).uid];
      }
      if (prompt.type === M.SELECT_OPTION) return request.choices.at(-1).value;
      if (prompt.type !== M.SELECT_CARD) return;
      if (!request.candidates[0].materialNumber) {
        assert.equal(request.title,'PILE DE DÉPART');
        return [request.candidates.find(c => c.boardRef.zoneIndex === refs[source].zoneIndex).uid];
      }
      routes.push(request.xyzRoute);
      return [request.candidates.find(c => c.materialNumber === copy+1).uid];
    }
  });
  const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
  const stacks = () => refs.map(ref => ids(game.getMonsterEntry('player',ref).card.xyzMaterials));
  for (const code of hosts) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
  assert.deepEqual(stacks(),expected);
  game.callbacks.onAnimation = e => { if (e.type === 'xyz-transfer') transfers.push(e); };
  assert.ok(await game.activateMonsterEffect(refs[0]));
  const sourceCard = expected[source].splice(copy,1)[0];
  expected[1-source].push(sourceCard);
  assert.deepEqual(stacks(),expected);
  assert.equal(game.playerGraveyard.length,0);
  const zone = index => (refs[index].zoneType === 'main' ? 'M' : 'Extra ') + (refs[index].zoneIndex + 1);
  assert.deepEqual(routes,[zone(source)+' → '+zone(1-source)]);
  assert.deepEqual(transfers,[{type:'xyz-transfer',nativeTransfer:true,from:{owner:'player',...refs[source]},
    to:{owner:'player',...refs[1-source]},hidden:false,faceDown:false}]);
}

for (const first of ['player','opponent']) for (const source of [0,1]) for (const copy of [0,1]) {
  test(`LeVirtue Dragon transfers only material ${copy+1} from stack ${source+1} (${first} starts)`, t =>
    transferMaterial(t,{first,source,copy,dragonZone:first === 'player'
      ? {zoneType:'main',zoneIndex:0} : {zoneType:'extra',zoneIndex:1}}));
}

for (const accept of [true,false]) {
  test(`Performage Cup Tricker detached for Volcasaurus has an optional, independent transfer (accept=${accept})`, async t => {
    const cup = 6812770, volcasaurus = 29669359, shark = 59479050;
    const transfers = [], routes = [];
    let summon = 0, offered = 0;
    const { game } = await duel(t, {
      setup(add) {
        add(volcasaurus,L.EXTRA);
        add(shark,L.EXTRA);
        [70095154,cup,45894482,45894482].forEach((code,i) => add(code,L.MZONE,i,P.FACEUP_ATTACK));
        add(celtic,L.MZONE,0,P.FACEUP_ATTACK,'opponent');
      },
      decide(prompt, request) {
        if (prompt.type === M.SELECT_PLACE) {
          const index = summon++;
          return [request.candidates.find(c => c.boardRef.zoneType === 'monster' && c.boardRef.zoneIndex === index).uid];
        }
        if (prompt.type === M.SELECT_EFFECTYN) {
          offered++;
          return accept;
        }
        if (prompt.type !== M.SELECT_CARD) return;
        if (request.xyzRoute) routes.push(request.xyzRoute);
        return [request.candidates.find(c => c.artId === String(cup))?.uid ?? request.candidates.at(-1).uid];
      }
    });
    const [dragon,tricker,first,second] = ids(game.playerMonsters.slice(0,4));
    for (const code of [volcasaurus,shark]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
    game.callbacks.onAnimation = e => { if (e.type === 'xyz-transfer') transfers.push(e); };
    assert.ok(await game.activateMonsterEffect(0));
    assert.equal(offered,1);
    assert.deepEqual(ids(game.playerGraveyard),[tricker]);
    assert.deepEqual(routes,accept ? ['M2 → M1'] : []);
    assert.equal(transfers.length,accept ? 1 : 0);
    assert.deepEqual(ids(game.playerMonsters[0].xyzMaterials),accept ? [dragon,second] : [dragon]);
    assert.deepEqual(ids(game.playerMonsters[1].xyzMaterials),accept ? [first] : [first,second]);
  });
}

// Both monsters and their materials start on our side. Shien's Spy changes
// control without changing the owner of the host or any physical material.
async function transferAcrossField(t, {first,source,copy,zone,extra,mode}) {
  const dragon = 33113958, shark = 59479050, spy = 7672244, eater = 81816475;
  let summon = 0, armed = false;
  const receipts = [], previews = [], actual = [];
  const {game} = await duel(t, {
    first,
    setup(add) {
      add(dragon,L.EXTRA);
      add(shark,L.EXTRA);
      add(spy);
      if (mode === 'interrupt') add(94192409,L.SZONE,3);
      if (mode === 'control') {
        add(98045062); // Enemy Controller
        add(celtic,L.MZONE,4,P.FACEUP_ATTACK);
      }
      if (mode === 'eater') add(eater,L.GRAVE,0,P.FACEUP_ATTACK);
      for (let i=0;i<4;i++) add(i===3 ? 40374923 : 45894482,L.MZONE,i,P.FACEUP_ATTACK);
    },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_CHAIN && armed && ['interrupt','control'].includes(mode)) {
        armed = false;
        return request.choices.find(c => c.value !== null).value;
      }
      if (prompt.type === M.SELECT_PLACE) {
        if (request.candidates[0].boardRef.zoneType === 'spell') return [request.candidates[0].uid];
        const step = summon++;
        const side = step === 2 ? 'opponent' : 'player';
        const zoneIndex = step === 2 ? zone : step === 3 ? 1 : step;
        const zoneType = step === 0 && extra ? 'extra-monster' : 'monster';
        return [request.candidates.find(c => c.boardRef.side === side && c.boardRef.zoneType === zoneType
          && c.boardRef.zoneIndex === zoneIndex).uid];
      }
      if (prompt.type === M.SELECT_OPTION) return request.choices.at(-1).value;
      if (mode === 'control' && prompt.type === M.SELECT_UNSELECT_CARD && Number(game.runtime.selectionHint?.id) === 500) {
        return request.choices.find(c => c.boardRef?.zoneIndex === 4).value;
      }
      if (prompt.type !== M.SELECT_CARD) return;
      const hint = Number(game.runtime.selectionHint.id);
      if (hint === 520) return [request.candidates.length === 1 ? request.candidates[0].uid
        : request.candidates.find(c => c.boardRef.zoneIndex === 1).uid];
      if (request.candidates[0].materialNumber) {
        actual.push(request.xyzRoute ?? null);
        return [request.candidates.find(c => c.materialNumber === copy+1).uid];
      }
      const side = (hint === 505 || mode === 'eater' ? 1-source : source) === 1 ? 'opponent' : 'player';
      const pick = request.candidates.find(c => mode === 'control'
        ? c.boardRef.zoneIndex === source : c.boardRef.side === side);
      if (hint !== 505) previews.push(request.selectionSummary?.([pick.uid]) ?? null);
      return [pick.uid];
    }
  });
  const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
  const locs = [{owner:'player',zoneType:extra?'extra':'main',zoneIndex:0},
    {owner:'opponent',zoneType:'main',zoneIndex:zone}];
  const stack = i => game.getMonsterEntry(locs[i].owner,locs[i])?.card;
  for (const code of [dragon,shark]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
  assert.ok(await game.playSpellTrap(game.playerHand.find(c=>+c.id===spy).uid,1));
  assert.deepEqual([0,1].map(i => ids(stack(i).xyzMaterials)),expected);
  game.callbacks.onAnimation = e => { if (e.type.startsWith('xyz-transfer')) receipts.push(e); };
  armed = true;
  if (mode === 'eater') {
    const action = game.getAvailableActions('player').nativeActions.find(a => +a.card?.id === eater);
    assert.ok(await game.activateNativeAction(action.id));
    assert.deepEqual(game.playerBanished.map(c => +c.id),[eater]);
  } else assert.ok(await game.activateMonsterEffect(locs[0]));
  const destination = 1-source;
  if (mode === 'control') {
    // At Link 2 the opponent's host changes sides but stays related to
    // Link 1. The source and receiver must follow their new addresses.
    assert.equal(stack(1),undefined);
    locs[1] = {owner:'player',zoneType:'main',zoneIndex:1};
  }
  const labels = [extra ? 'Extra 1' : 'M1',mode === 'control' ? 'M2' : 'Adv. M'+(zone+1)];
  const path = labels[source]+' → '+labels[destination];
  if (mode === 'interrupt') {
    assert.equal(stack(destination),undefined);
    assert.deepEqual(ids(stack(source).xyzMaterials),expected[source]);
    assert.deepEqual(ids(game.playerGraveyard).slice(1,3),expected[destination]);
    assert.deepEqual(game.playerExtraDeck.map(c => +c.id),[destination ? shark : dragon]);
    assert.deepEqual([previews,actual],[[],[]]);
    assert.deepEqual(receipts,[{type:'xyz-transfer-interrupted',nativeTransfer:true,resolved:true,linkNumber:1,
      from:locs[destination],extraDeckLinks:[2],hidden:false,faceDown:false}]);
  } else {
    expected[destination].push(expected[source].splice(copy,1)[0]);
    assert.deepEqual([0,1].map(i => ids(stack(i).xyzMaterials)),expected);
    assert.deepEqual(actual,[mode === 'eater' ? null : path]);
    assert.deepEqual(previews,[path+'.']);
    assert.deepEqual(receipts,[{type:'xyz-transfer',nativeTransfer:true,from:locs[source],
      to:locs[destination],hidden:false,faceDown:false}]);
  }
}

for (const mode of ['dragon','interrupt','eater','control']) for (const first of ['player','opponent']) {
  for (const source of mode === 'eater' ? [1] : [0,1]) {
    test(`Cross-field Xyz ${mode}, source ${source}, ${first} starts`, t =>
      transferAcrossField(t,{first,source,mode,copy:source,zone:0,extra:first==='opponent'}));
  }
}

// Resolve Xyz Reversal twice or three times above LeVirtue Dragon. Evacuation
// targets are picked before the exchanges and may move to the opposite side.
async function multipleSwitches(t,{first,source,copy,zone,extra,turns,departures}) {
  const dragon = 33113958, shark = 59479050, spy = 7672244, reversal = 66604523, evacuate = 94192409;
  const traps = [...Array(departures).fill(evacuate), ...Array(turns).fill(reversal)];
  let summon = 0, target = 0, armed = false;
  const receipts = [], notices = [], steps = [...traps];
  const {game} = await duel(t, {
    first,
    setup(add) {
      add(dragon,L.EXTRA);
      add(shark,L.EXTRA);
      add(spy);
      traps.forEach((card,i) => add(card,L.SZONE,[4,3,2,0][i]));
      for (let i=0;i<4;i++) add(i===3 ? 40374923 : 45894482,L.MZONE,i,P.FACEUP_ATTACK);
    },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_CHAIN && armed && steps.length) {
        const card = steps.shift();
        const index = prompt.selects.findIndex(c => c.code === card);
        assert.ok(index >= 0);
        return index;
      }
      if (prompt.type === M.SELECT_PLACE) {
        if (request.candidates[0].boardRef.zoneType === 'spell') return [request.candidates[0].uid];
        const step = summon++;
        const zoneIndex = step === 2 ? zone : step < 2 ? step : 0;
        const zoneType = step === 0 && extra ? 'extra-monster' : 'monster';
        return [request.candidates.find(c => c.boardRef.zoneType === zoneType && c.boardRef.zoneIndex === zoneIndex).uid];
      }
      if (prompt.type === M.SELECT_OPTION) return request.choices.at(-1).value;
      if (prompt.type !== M.SELECT_CARD) return;
      const hint = Number(game.runtime.selectionHint.id);
      if (request.candidates.length === 1) return [request.candidates[0].uid];
      if (hint === 520) return [request.candidates.find(c => c.boardRef.zoneIndex === 1).uid];
      const side = (hint === 505 ? (source + target++) % 2 : source) ? 'opponent' : 'player';
      const pick = request.candidates.find(c => c.materialNumber ? c.materialNumber === copy+1 : c.boardRef.side === side);
      if (hint !== 505) notices.push({text:request.description,route:request.xyzRoute ?? request.selectionSummary([pick.uid])});
      return [pick.uid];
    }
  });
  const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
  for (const code of [dragon,shark]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
  assert.ok(await game.playSpellTrap(game.playerHand.find(c=>+c.id===spy).uid,1));
  assert.deepEqual(ids(game.opponentMonsters[zone].xyzMaterials),expected[1]);
  game.callbacks.onAnimation = e => { if (e.type.startsWith('xyz-transfer')) receipts.push(e); };
  armed = true;
  assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:extra?'extra':'main',zoneIndex:0}));
  assert.deepEqual(steps,[]);
  if (turns%2) expected.reverse();
  const actual = [game.playerMonsters[0],game.opponentMonsters[0]];
  if (departures) {
    assert.equal(game.playerExtraDeck.length,departures);
    assert.deepEqual(notices,[]);
    for (let side=0;side<2;side++) {
      if (departures === 2 || side === (source+turns)%2) {
        assert.ok(!actual[side]);
        assert.ok(expected[side].every(uid => ids(game.playerGraveyard).includes(uid)));
      } else assert.deepEqual(ids(actual[side].xyzMaterials),expected[side]);
    }
  } else {
    expected[1-source].push(expected[source].splice(copy,1)[0]);
    assert.deepEqual(actual.map(card => ids(card.xyzMaterials)),expected);
    const path = source ? 'Adv. M1 → M1' : 'M1 → Adv. M1';
    assert.deepEqual(notices.map(n => n.route),[path+'.',path]);
  }
  assert.equal(receipts.length,1);
  assert.equal(receipts[0].type,departures ? 'xyz-transfer-interrupted' : 'xyz-transfer');
  return {receipt:receipts[0],notices};
}

for (const turns of [2,3]) for (const departures of [0,1,2]) {
  if (turns + departures > 4) continue;
  for (const first of ['player','opponent']) {
    test(`Xyz control changes on ${turns} links, ${departures} departures, ${first} starts`, async t => {
      const source = Number(first === 'player');
      const {receipt,notices} = await multipleSwitches(t,{first,source,copy:source,zone:4,extra:!!source,turns,departures});
      assert.deepEqual(receipt.controlLinks,Array.from({length:turns},(_,i) => 1+turns+departures-i));
      assert.ok(notices.every(n => n.text.startsWith('Contrôle modifié sur '+turns+' Maillons.')));
      assert.deepEqual(receipt.extraDeckLinks,departures ? Array.from({length:departures},(_,i)=>1+departures-i) : undefined);
      assert.equal(!!receipt.secondFrom,departures===2);
    });
  }
}

// A revival targets the Graveyard before Compulsory Evacuation Device
// removes an Xyz monster. Reusing the slot does not restore the relation.
async function reoccupy(t,{first,source,slots,revival,departures,fill}) {
  const dragon = 33113958, shark = 59479050, evacuate = 94192409;
  const replacements = [27288416, 15303296];
  const steps = [...Array(Math.max(1,fill)).fill(revival), ...Array(departures).fill(evacuate)];
  const receipts = [], summoned = [], detached = [];
  let armed = false, i = 0, target = 0, grave = 0;
  const order = [source,1-source];
  const zones = [...slots, ...(fill ? order.slice(0,fill).map(s => slots[s]) : [[0,1,2,3,4].find(z=>!slots.includes(z))])];
  const {game} = await duel(t, {
    first, setup(add) {
      add(dragon,L.EXTRA);
      add(shark,L.EXTRA);
      steps.forEach((card,j) => add(card,L.SZONE,4-j));
      for (let j=0;j<Math.max(1,fill);j++) add(replacements[j],L.GRAVE,0,P.FACEUP_ATTACK);
      for (let j=0;j<4;j++) add(j===3 ? 40374923 : 45894482,L.MZONE,j,P.FACEUP_ATTACK);
    },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_CHAIN && armed && steps.length) {
        const card = steps.shift();
        const index = prompt.selects.findIndex(c => c.code === card);
        assert.ok(index >= 0);
        return index;
      }
      if (prompt.type === M.SELECT_PLACE) {
        const zoneIndex = zones[i++];
        const candidate = request.candidates.find(c => c.boardRef.zoneType === 'monster' && c.boardRef.zoneIndex === zoneIndex);
        assert.ok(candidate);
        return [candidate.uid];
      }
      if (prompt.type === M.SELECT_OPTION) return request.choices.at(-1).value;
      if (prompt.type !== M.SELECT_CARD) return;
      if (request.candidates[0].boardRef.zoneType !== 'monster') {
        return [request.candidates[grave++].uid];
      }
      const zoneIndex = slots[order[target++]];
      return [request.candidates.find(c => c.boardRef.zoneIndex === zoneIndex).uid];
    }
  });
  const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
  for (const code of [dragon,shark]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
  game.callbacks.onAnimation = e => { if (e.type.startsWith('xyz-transfer')) receipts.push(e); };
  armed = true;
  assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:'main',zoneIndex:slots[0]}));
  assert.deepEqual(steps,[]);
  assert.equal(game.playerExtraDeck.length,departures);
  for (const zone of zones.slice(2)) summoned.push(+game.playerMonsters[zone]?.id);
  assert.deepEqual(summoned.sort(),replacements.slice(0,Math.max(1,fill)).sort());
  for (const index of order.slice(0,departures)) detached.push(...expected[index]);
  assert.ok(detached.every(uid=>ids(game.playerGraveyard).includes(uid)));
  if (departures===1) assert.deepEqual(ids(game.playerMonsters[slots[1-source]].xyzMaterials),expected[1-source]);
  assert.equal(receipts.length,1);
  assert.equal(receipts[0].type,'xyz-transfer-interrupted');
  return receipts[0];
}

for (const departures of [1,2]) for (let fill=0;fill<=departures;fill++) {
  for (const first of ['player','opponent']) {
    test(`Xyz with ${departures} evacuations and ${fill} reoccupied slots, ${first} starts`, async t => {
      const source = Number(first === 'player');
      const receipt = await reoccupy(t,{first,source,slots:[0,1],revival:97077563,departures,fill});
      const last=2+Math.max(1,fill);
      assert.deepEqual(receipt.extraDeckLinks,departures===1?[last]:[last+1,last]);
      assert.ok(Object.isFrozen(receipt.extraDeckLinks));
      assert.doesNotMatch(JSON.stringify(receipt),/sequence|code|uid|card|overlay/i);
      assert.equal(Number(!!receipt.reoccupied)+Number(!!receipt.secondReoccupied),fill);
    });
  }
}

// Arktos exchanges positions on the same field. Possessed Partnerships
// can fill a vacated zone in either face-up Attack or face-down Defense.
async function exchangeAndCover(t,{first,source,slots,mode,copy=0,fromHand=false,faceDown=true}) {
  const dragon = 33113958, shark = 59479050, arktos = 50687050;
  const partnership = 65046521, hiita = 759393, evacuate = 94192409, book = 14087893;
  const steps = {
    swap:[arktos], moon:[book,arktos], covered:[partnership,evacuate],
    before:[partnership,evacuate,arktos], after:[arktos,partnership,evacuate],
    different:[partnership,evacuate], double:[partnership,evacuate,evacuate]
  }[mode];
  const success = mode==='swap' || mode==='moon';
  const swap = steps.includes(arktos);
  const oldSlot = slots[source], vacated = mode==='before' ? slots[1-source] : oldSlot;
  const arrival = mode==='different' ? [0,1,2,3].find(z=>!slots.includes(z)) : vacated;
  const destination = mode==='after' ? slots[1-source] : arrival;
  let armed = false, i = 0, target = 0;
  const receipts = [], swaps = [], routes = [], exchangeChoices = [];
  const {game} = await duel(t,{
    first, setup(add) {
      add(dragon,L.EXTRA);
      add(shark,L.EXTRA);
      add(arktos,L.MZONE,4,P.FACEUP_ATTACK);
      if (!success) add(hiita,fromHand ? L.HAND : L.GRAVE,0,fromHand ? P.FACEDOWN_DEFENSE : P.FACEUP_ATTACK);
      for (let j=0;j<4;j++) add(j===3 ? 40374923 : 45894482,L.MZONE,j,P.FACEUP_ATTACK);
      steps.forEach((card,j)=>{if(card!==arktos)add(card,L.SZONE,4-j);});
    },
    decide(prompt, request) {
      if (prompt.type===M.SELECT_OPTION) return request.choices.at(-1).value;
      if (prompt.type===M.SELECT_PLACE) {
        const index=[...slots,arrival][i++];
        return [request.candidates.find(c=>c.boardRef.zoneType==='monster'&&c.boardRef.zoneIndex===index).uid];
      }
      if (!armed) return;
      if (prompt.type===M.SELECT_CHAIN && steps.length) {
        const code = steps.shift(), index = prompt.selects.findIndex(c=>c.code===code);
        assert.ok(index>=0);
        return index;
      }
      if (prompt.type===M.SELECT_POSITION) return faceDown ? P.FACEDOWN_DEFENSE : P.FACEUP_ATTACK;
      if (prompt.type===M.SELECT_YESNO || prompt.type===M.SELECT_EFFECTYN) return false;
      const hint = Number(game.runtime.selectionHint?.id);
      if (prompt.type===M.SELECT_UNSELECT_CARD && hint===arktos*2**20+5) {
        exchangeChoices.push(request.title);
        return prompt.select_cards.findIndex(c=>slots.includes(c.sequence));
      }
      if (prompt.type!==M.SELECT_CARD) return;
      if (request.candidates.length===1 && !request.xyzRoute && !request.xyzRoutes) return [request.candidates[0].uid];
      const index = [505,551].includes(hint) ? slots[(source+target++)%2] : slots[1-source];
      const pick = request.candidates.find(c=>c.materialNumber ? c.materialNumber===copy+1 : c.boardRef.zoneIndex===index);
      if (request.xyzRoute || request.xyzRoutes) routes.push({path:request.xyzRoute ?? request.selectionSummary([pick.uid]),text:request.description});
      return [pick.uid];
    }
  });
  const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
  for (const code of [dragon,shark]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c=>+c.id===code).uid));
  game.callbacks.onAnimation = e=>{
    if (e.type.startsWith('xyz-transfer')) receipts.push(e);
    if (e.type==='swap') swaps.push(e);
  };
  armed=true;
  assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:'main',zoneIndex:slots[0]}));
  assert.deepEqual(steps,[]);
  assert.equal(swaps.length,Number(swap));
  assert.equal(receipts.length,1);
  const receipt = receipts[0];
  if (success) {
    assert.equal(receipt.type,'xyz-transfer');
    expected[1-source].push(expected[source].splice(copy,1)[0]);
    assert.deepEqual(slots.map(z=>ids(game.playerMonsters[z].xyzMaterials)),expected.reverse());
    assert.equal(receipt.from.zoneIndex,slots[1-source]);
    assert.equal(receipt.to.zoneIndex,oldSlot);
    if (mode==='moon') assert.equal(game.playerMonsters[slots[1-source]].nativePosition,P.FACEDOWN_DEFENSE);
    const path = 'M'+(slots[1-source]+1)+' → M'+(oldSlot+1);
    assert.deepEqual(routes.map(r=>r.path),[path+'.',path]);
  } else {
    assert.equal(receipt.type,'xyz-transfer-interrupted');
    assert.equal(game.playerExtraDeck.length,mode==='double'?2:1);
    assert.equal(receipt.from.zoneIndex,mode==='double'?slots[1-source]:vacated);
    assert.deepEqual(routes,[]);
    const summoned = game.playerMonsters[destination];
    assert.equal(+summoned.id,hiita);
    assert.equal(summoned.nativePosition,faceDown?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
    assert.ok(expected[source].every(uid=>ids(game.playerGraveyard).includes(uid)));
    if (mode==='double') assert.ok(expected[1-source].every(uid=>ids(game.playerGraveyard).includes(uid)));
    else assert.deepEqual(ids(game.playerMonsters[slots[swap?source:1-source]].xyzMaterials),expected[1-source]);
    if (mode==='after' && faceDown) assert.doesNotMatch(JSON.stringify(swaps),/759393|Hiita/i);
  }
  assert.doesNotMatch(JSON.stringify(receipt),/759393|Hiita|overlay|card|uid|code/i);
  return {receipt,routes,exchangeChoices};
}

for (const mode of ['swap','moon','covered','before','after','different','double']) {
  for (const first of ['player','opponent']) {
    test(`Xyz swap and concealed arrivals, ${mode}, ${first} starts`, async t=>{
      const source = Number(first==='player');
      const {receipt,routes,exchangeChoices} = await exchangeAndCover(t,{first,mode,source,slots:[0,1],copy:source,fromHand:!!source});
      assert.equal(!!receipt.faceDownOccupant,['covered','before'].includes(mode));
      assert.equal(!!receipt.secondFaceDownOccupant,mode==='double');
      assert.equal(!!receipt.reoccupied,mode==='after');
      const number = {swap:2,moon:3,before:4,after:2}[mode];
      assert.deepEqual(receipt.exchangeLinks,number?[number]:undefined);
      assert.deepEqual(exchangeChoices,Array(number?2:0).fill('ÉCHANGER LES ZONES'));
      assert.ok(routes.every(r=>r.text.startsWith('Zones échangées.')));
    });
  }
}

// Both original targets must survive two local position swaps and a
// cross-field exchange before the player chooses a material at Link 1.
for (const first of ['player','opponent']) for (const swapFirst of [true,false]) {
  test(`Xyz double swap and control in one Chain, control ${swapFirst?'last':'middle'}, ${first} starts`, async t => {
    const dragon=33113958, shark=59479050, spy=7672244, lucina=13597785, arktos=50687050, reversal=66604523;
    const steps=swapFirst ? [reversal,arktos,lucina] : [arktos,reversal,lucina];
    const zones=[0,2,2], receipts=[], routes=[], descriptions=[];
    let active=false;
    const {game}=await duel(t,{
      first,
      setup(add) {
        add(dragon,L.EXTRA);
        add(shark,L.EXTRA);
        add(spy);
        add(lucina,L.MZONE,0,P.FACEUP_ATTACK,'opponent');
        add(arktos,L.MZONE,4,P.FACEUP_ATTACK);
        add(reversal,L.SZONE,4);
        for (let i=0;i<4;i++) add(i===3 ? 40374923 : 45894482,L.MZONE,i,P.FACEUP_ATTACK);
      },
      decide(prompt,request) {
        if (prompt.type===M.SELECT_CHAIN && active && steps.length) {
          const code=steps.shift();
          const index=prompt.selects.findIndex(c=>c.code===code);
          assert.ok(index>=0,'chain '+code);
          return index;
        }
        if (prompt.type===M.SELECT_PLACE) {
          const choices=request.candidates;
          if (choices[0].boardRef.zoneType==='spell') return [choices[0].uid];
          const index=zones.shift() ?? 1;
          const slot=choices.find(c=>c.boardRef.zoneType==='monster' && c.boardRef.zoneIndex===index);
          return [slot.uid];
        }
        if (prompt.type===M.SELECT_OPTION) return request.choices.at(-1).value;
        if (prompt.type===M.SELECT_YESNO || prompt.type===M.SELECT_EFFECTYN) return false;
        if (!active && prompt.type===M.SELECT_CARD) return [(request.candidates.find(c=>c.boardRef.zoneIndex===0) ?? request.candidates[0]).uid];
        const hint=active ? Number(game.runtime.selectionHint?.id) : 0;
        if (prompt.type===M.SELECT_UNSELECT_CARD && hint===arktos*2**20+5)
          return prompt.select_cards.findIndex(c=>c.sequence!==4 && c.controller===game.controllerForSide('opponent'));
        if (prompt.type!==M.SELECT_CARD) return;
        const choice=request.candidates.find(c=>
          c.materialNumber ? c.materialNumber===(first==='player'?1:2) : c.boardRef.side==='player') ?? request.candidates[0];
        if (request.xyzRoute || request.xyzRoutes) {
          descriptions.push(request.description);
          routes.push(request.xyzRoute ?? request.selectionSummary([choice.uid]));
        }
        return [choice.uid];
      }
    });
    const expected=[ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
    for (const code of [shark,dragon]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c=>+c.id===code).uid));
    assert.ok(await game.playSpellTrap(game.playerHand.find(c=>+c.id===spy).uid,1));
    // Script the opponent's optional Quick Effect through the same validated
    // response path as an AI response. No modification of the engine state.
    game._aiAttackTarget=prompt=>{
      if (active && prompt.type===M.SELECT_CHAIN && steps[0]===lucina) {
        const index=prompt.selects.findIndex(c=>c.code===lucina);
        if (index!==-1) {
          steps.shift();
          return {type:C.OcgResponseType.SELECT_CHAIN,index};
        }
      }
      return null;
    };
    game.callbacks.onAnimation=e=>{ if (e.type.startsWith('xyz-transfer')) receipts.push(e); };
    active=true;
    assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:'main',zoneIndex:2}));
    assert.deepEqual(steps,[]);
    assert.equal(receipts.length,1);
    const index=swapFirst?1:2;
    const path='M2 → Adv. M'+(index+1);
    assert.deepEqual(routes,[path+'.',path]);
    for (const text of descriptions) assert.match(text,/^Contrôle modifié\. Zones échangées sur 2 Maillons\./);
    expected[1].push(expected[0].splice(first==='player'?0:1,1)[0]);
    assert.deepEqual(ids(game.playerMonsters[1].xyzMaterials),expected[0]);
    assert.deepEqual(ids(game.opponentMonsters[index].xyzMaterials),expected[1]);
    assert.equal(receipts[0].type,'xyz-transfer');
    assert.deepEqual(receipts[0].from,{owner:'player',zoneType:'main',zoneIndex:1});
    assert.deepEqual(receipts[0].to,{owner:'opponent',zoneType:'main',zoneIndex:index});
    assert.deepEqual(receipts[0].exchangeLinks,swapFirst?[4,3]:[4,2]);
    assert.deepEqual(receipts[0].controlLinks,swapFirst?[2]:[3]);
  });
}

// Xyz Reversal moves a target of LeVirtue Dragon before Ichiroku's Ledger
// Book banishes it temporarily. Galaxy Journey can now summon either that
// exact card or another one. Neither restores Link 1's original relation.
for (const turns of [1,2]) for (const first of ['player','opponent']) for (const returned of [true,false]) {
  for (const destination of (turns===1 ? [0,3] : [3])) {
    test(`Xyz temporary banishment, ${turns} control change(s), same card ${returned}, M${destination+1}, ${first} starts`, async t=>{
      const dragon = 33113958, dante = 83531441, spy = 7672244, reversal = 66604523, journey = 79509511, ledger = 4825390;
      const zones = [0,1,4,...Array(turns).fill(0),destination];
      let armed = false;
      const receipts = [], steps = [journey,ledger,...Array(turns).fill(reversal)];
      const {game,messages} = await duel(t, {
        first,
        setup(add) {
          add(dragon,L.EXTRA); add(dante,L.EXTRA);
          add(spy);add(89631139,L.REMOVED,0,P.FACEUP_ATTACK);
          steps.forEach((card,i) => add(card,L.SZONE,[4,3,2,0][i]));
          for (let i=0;i<4;i++) add(i===3 ? 40374923 : 45894482,L.MZONE,i,P.FACEUP_ATTACK);
        },
        decide(prompt, request) {
          if (prompt.type === M.SELECT_CHAIN && armed && steps.length) {
            const card = steps.shift();
            const index = prompt.selects.findIndex(c => c.code === card);
            assert.ok(index >= 0);
            return index;
          }
          if (prompt.type === M.SELECT_PLACE) {
            if (request.candidates[0].boardRef.zoneType === 'spell') return [request.candidates[0].uid];
            const zoneIndex = zones.shift();
            return [request.candidates.find(c => c.boardRef.zoneType === 'monster' && c.boardRef.zoneIndex === zoneIndex).uid];
          }
          if (prompt.type === M.SELECT_OPTION) return request.choices.at(-1).value;
          if (prompt.type === M.SELECT_YESNO || prompt.type === M.SELECT_EFFECTYN) return false;
          if (prompt.type !== M.SELECT_CARD) return;
          assert.ok(!request.xyzRoute && !request.xyzRoutes);
          const choose=prompt.selects[0].location===L.REMOVED && !returned ? 89631139 : dante;
          return [(request.candidates[prompt.selects.findIndex(c=>c.code===choose)] ?? request.candidates[0]).uid];
        }
      });
      const expected = [ids(game.playerMonsters.slice(0,2)),ids(game.playerMonsters.slice(2,4))];
      for (const code of [dragon,dante]) assert.ok(await game.summonExtraDeck(game.playerExtraDeck.find(c => +c.id === code).uid));
      assert.ok(await game.playSpellTrap(game.playerHand.find(c=>+c.id===spy).uid,1));
      assert.deepEqual(ids(game.opponentMonsters[4].xyzMaterials),expected[1]);
      const host=game.opponentMonsters[4].uid;
      const start=messages.length;
      game.callbacks.onAnimation = e => { if (e.type.startsWith('xyz-transfer') || e.type==='native-field-return') receipts.push(e); };
      armed = true;
      assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:'main',zoneIndex:0}));
      assert.deepEqual(steps,[]);
      assert.deepEqual(zones,[]);
      const chain=messages.slice(start);
      assert.deepEqual(chain.filter(m=>m.type===M.CHAIN_SOLVED).map(m=>m.chain_size),
        turns===1?[4,3,2,1]:[5,4,3,2,1]);
      assert.deepEqual(chain.filter(m=>m.type===M.MOVE && m.to.location===L.REMOVED).map(m=>m.reason),[68]);
      assert.equal(receipts.length,2);
      const [arrival,receipt]=receipts;
      assert.equal(arrival.type,'native-field-return');
      assert.equal(arrival.summoned,true);
      assert.equal(arrival.slots[0].zoneIndex,destination);
      assert.equal(receipt.type,'xyz-transfer-interrupted');
      assert.deepEqual(receipt.controlLinks,turns===1?[4]:[5,4]);
      assert.equal(receipt.extraDeckLinks,undefined);
      assert.deepEqual(receipt.temporaryLinks,[3]);
      assert.deepEqual(receipt.returnLinks,returned?[2]:undefined);
      assert.equal(!!receipt.reoccupied,destination===0);
      assert.doesNotMatch(JSON.stringify(receipt),/83531441|89631139|overlay|card|uid|code/i);
      const revived=game.playerMonsters[destination];
      assert.equal(revived.uid===host,returned);
      assert.equal(revived.nativeCode,returned?dante:89631139);
      assert.deepEqual(revived.xyzMaterials,[]);
      assert.ok(expected[1].every(uid=>ids(game.playerGraveyard).includes(uid)));
      const survivor=(turns===1 ? game.opponentMonsters : game.playerMonsters)[0];
      assert.deepEqual(ids(survivor.xyzMaterials),expected[0]);
    });
  }
}
