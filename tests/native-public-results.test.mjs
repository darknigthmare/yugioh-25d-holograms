import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { createNativeVisualContext, translateNativeVisualEvents as translate } from '../src/core/native/NativeDuelVisualEvents.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const wizard = 71625222, blueEyes = 89631139, jinn = 97590747;
const secret = () => assert.fail('a public result read private card data');
const context = () => createNativeVisualContext({ getCardAt: secret, getCardMetadata: secret, queryCard: secret });

test('toss messages copy primitive results, never spread private fields or publish a player’s pending choice', () => {
  const ctx = context();
  const privateArray = Object.defineProperty([1, 2], '0', { get: secret });
  for (const message of [
    { type: M.HAND_RES, results: privateArray },
    { type: M.TOSS_DICE, player: 0, results: privateArray },
    { type: M.TOSS_COIN, player: 1, results: [1] },
    { type: M.TOSS_COIN, player: 1, results: [true, , false] },
    { type: M.TOSS_COIN, player: 1, results: Array(6).fill(false) },
    { type: M.TOSS_DICE, player: 1, results: [] },
    { type: M.TOSS_DICE, player: 1, results: Array(256).fill(1) },
    { type: M.TOSS_DICE, player: '1', get results() { return secret(); } },
    ...[0, 7, NaN, 2.5, true, '2', { valueOf: secret }].map(v => ({ type: M.TOSS_DICE, player: 0, results: [v] })),
    { type: M.ROCK_PAPER_SCISSORS, player: 0, get results() { return secret(); } },
    { type: M.HAND_RES, results: [1, 4] },
    { type: M.HAND_RES, results: [1, 2, 3] }
  ]) assert.deepEqual(translate(message, ctx), { events: [], logs: [] });
  const values = [true, false, true];
  const result = translate({ type: M.TOSS_COIN, player: 1, results: values,
    get card() { return secret(); }, get code() { return secret(); }, get deck() { return secret(); } }, ctx);
  values.reverse(); values[0] = false;
  assert.deepEqual(result.events, [{ type: 'coin-toss', target: 'opponent', results: [true, false, true],
    nativeRollConfirmed: true, nativeRollId: 1 }]);
  assert.ok(Object.isFrozen(result.events[0].results));
  assert.ok(Object.isFrozen(result.events[0]));
  assert.match(result.logs[0].message, /Face · Pile · Face/);
});

test('malformed LP amounts cannot mutate the public baseline or produce a gain, cost or loss', () => {
  const ctx = context();
  for (const message of [
    { type: M.DAMAGE, player: 0, amount: -1 }, { type: M.DAMAGE, player: 1, amount: '1000' },
    { type: M.RECOVER, player: 1, amount: 0x80000000 }, { type: M.RECOVER, player: 1, amount: NaN },
    { type: M.PAY_LPCOST, player: 1, amount: 8001 }, { type: M.LPUPDATE, player: 0, lp: 0xffffffff },
    { type: M.LPUPDATE, player: 2, get lp() { return secret(); } }
  ]) assert.deepEqual(translate(message, ctx), { events: [], logs: [] });
  assert.deepEqual(ctx.lifePoints, [8000, 8000]);
});

async function duel(t, { first = 'player', lp = [8000, 8000], decide, animate, setup }) {
  const messages = [], requests = [], events = [], logs = [], outcomes = [];
  const game = new NativeDuelGame({
    onLog: message => logs.push(message),
    onGameOver: winner => outcomes.push(winner),
    onAnimation(event) { events.push(event); return animate?.(event, game); },
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      requests.push(request);
      const choice = decide?.(prompt, request, events);
      if (choice !== undefined) return choice;
      if (prompt.type === M.SELECT_CHAIN) return prompt.forced ? 0 : null;
      if (prompt.type === M.SELECT_PLACE) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_POSITION) return P.FACEUP_ATTACK;
      assert.fail('Unexpected decision ' + request.nativeKind);
    }
  }, { rulesMode: 'native', nativeResources: resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: lp.map(startingLP => ({ startingLP, startingDrawCount: 0, drawCountPerTurn: 0 })),
    validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { coreModule: C, createCore: () => core, onMessages: batch => messages.push(...batch) }
  });
  const deck = [{ id: 46986414 }];
  assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: first }), true);
  const runtime = game.runtime;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(runtime.errors, []);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
      assert.equal(runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    } finally { game.dispose(); }
  });
  setup((code, location, sequence = 0, side = 'player', position = location === L.MZONE ? P.FACEUP_ATTACK : P.FACEDOWN_DEFENSE) =>
    runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position }));
  assert.equal(await game.start(), true);
  return { game, messages, events, requests, logs, outcomes,
    hand: code => game.playerHand.find(c => c.id === code), rolls: () => events.filter(e => e.nativeRollConfirmed) };
}

for (const first of ['player', 'opponent']) {
  test(`Paths of Destiny reports both tosses before their individual LP changes (${first} starts)`, async t => {
    const { game, events, messages, rolls } = await duel(t, { first,
      setup(add) { add(50470982, L.SZONE); } });
    assert.equal(await game.activateSetSpellTrap(0), true);
    const tosses = rolls();
    assert.deepEqual(tosses.map(e => [e.type, e.target, e.nativeRollId]), [
      ['coin-toss', 'player', 1], ['coin-toss', 'opponent', 2]
    ]);
    assert.deepEqual(tosses.map(e => e.results), messages.filter(m => m.type === M.TOSS_COIN).map(m => m.results));
    assert.deepEqual(events.filter(e => e.nativeRollConfirmed || e.nativeLPConfirmed).map(e => e.target),
      ['player', 'player', 'opponent', 'opponent']);
    for (const toss of tosses) {
      const change = events.find(e => e.nativeLPConfirmed && e.target === toss.target);
      const delta = toss.results[0] ? 2000 : -2000;
      assert.equal(change.reason, delta > 0 ? 'recover' : 'damage');
      assert.equal(change.delta, delta);
      assert.equal(change.lp, game[toss.target + 'LP']);
      assert.equal(change.previousLP + change.delta, change.lp);
      assert.ok(events.indexOf(toss) < events.indexOf(change));
    }
  });

  test(`lethal Ookazi cannot expose wrapped negative LP (${first} starts)`, async t => {
    const { game, hand, events, logs, outcomes } = await duel(t, { first,
      lp: first === 'player' ? [8000, 500] : [500, 8000], setup(add) { add(19523799, L.HAND); } });
    assert.equal(await game.playSpellTrap(hand(19523799).uid, 1), true);
    assert.equal(game.opponentLP, 0);
    assert.equal(game.playerLP, 8000);
    assert.deepEqual(outcomes, ['player']);
    assert.equal(game.endReason, 'lp_zero');
    const loss = events.find(e => e.type === 'lp-loss');
    assert.deepEqual(loss, { type: 'lp-loss', reason: 'damage', cost: false, target: 'opponent',
      lp: 0, previousLP: 500, damage: 500, amount: 800, delta: -500, nativeLPConfirmed: true });
    assert.ok(events.indexOf(loss) < events.findIndex(e => e.type === 'native-victory'));
    assert.ok(logs.some(log => log.includes('800** points de dégâts')));
  });
}

test('a real reroll is public before the prompt, while only the final toss resolves Time Wizard', async t => {
  const { game, events, messages, rolls } = await duel(t, {
    setup(add) { add(wizard, L.MZONE); add(blueEyes, L.MZONE, 0, 'opponent'); add(36562627, L.SZONE, 1, 'player', P.FACEUP_ATTACK); },
    decide(prompt, request, events) {
      if (prompt.type === M.SELECT_OPTION) {
        assert.equal(events.some(e => e.nativeRollConfirmed), false);
        assert.deepEqual(request.choices.map(c => c.label), ['FACE', 'PILE']);
        return 0;
      }
      if (prompt.type === M.SELECT_EFFECTYN) {
        assert.equal(events.filter(e => e.nativeRollConfirmed).length, 1);
        return true;
      }
    }
  });
  assert.equal(await game.activateMonsterEffect(0), true);
  assert.deepEqual(rolls().map(e => e.nativeRollId), [1, 2]);
  assert.deepEqual(rolls().map(e => e.results), messages.filter(m => m.type === M.TOSS_COIN).map(m => m.results));
  const won = rolls()[1].results[0];
  assert.equal(Boolean(game.playerMonsters[0]), won);
  assert.equal(Boolean(game.opponentMonsters[0]), !won);
  assert.equal(game.playerLP, won ? 8000 : 7750);
  assert.equal(events.filter(e => e.type === 'destroy').length, 1);
  assert.equal(events.filter(e => e.type === 'move' && e.nativeDestroyed).length, 1);
});

test('Barrel Dragon reports a single ordered toss of three coins with a majority check', async t => {
  const { game, messages, rolls } = await duel(t, {
    setup(add) { add(81480460, L.MZONE); add(blueEyes, L.MZONE, 0, 'opponent'); },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  assert.equal(await game.activateMonsterEffect(0), true);
  assert.equal(rolls().length, 1);
  const toss = rolls()[0];
  assert.deepEqual(toss.results, messages.find(m => m.type === M.TOSS_COIN).results);
  assert.equal(toss.results.length, 3);
  assert.equal(game.opponentMonsters[0] === null, toss.results.filter(Boolean).length >= 2);
});

test('Roulette Barrel presents only the rolled values for the choice following two dice', async t => {
  const { game, messages, requests, rolls } = await duel(t, {
    setup(add) { add(46303688, L.MZONE); },
    decide(prompt, request, events) {
      if (prompt.type === M.ANNOUNCE_NUMBER) {
        const dice = events.find(e => e.type === 'dice-roll');
        assert.deepEqual(request.choices.map(c => c.label), [...dice.results].sort().map(String));
        return 1;
      }
      if (prompt.type === M.SELECT_CARD) return ['0'];
    }
  });
  assert.equal(await game.activateMonsterEffect(0), true);
  assert.equal(rolls().length, 1);
  const [dice] = rolls();
  assert.equal(dice.results.length, 2);
  assert.deepEqual(dice.results, messages.find(m => m.type === M.TOSS_DICE).results);
  assert.equal(requests.filter(r => r.nativeKind === 'ANNOUNCE_NUMBER').length,
    dice.results[0] === dice.results[1] ? 0 : 1);
  assert.equal(game.playerMonsters[0] === null, Math.max(...dice.results) === 4);
});

for (const sign of [1, 3]) {
  test(`Transmission Gear reveals only paired results after a tie, then banishes the correct monster (choice ${sign})`, async t => {
    const gear = 58297729;
    // Force the AI's private move to Rock. Keep the WASM RNG intact.
    const draw = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
    t.mock.method(globalThis.crypto, 'getRandomValues', bytes =>
      bytes instanceof Uint8Array && bytes.length === 1 ? bytes.fill(1) : draw(bytes));
    let calls = 0;
    const { game, messages, events } = await duel(t, { first: 'opponent',
      setup(add) { add(gear, L.SZONE); add(blueEyes, L.MZONE); add(jinn, L.MZONE, 0, 'opponent'); },
      decide(prompt, request, events) {
        if (prompt.type === M.SELECT_CHAIN && prompt.selects.some(c => c.code === gear)) return prompt.selects.findIndex(c => c.code === gear);
        if (prompt.type === M.ROCK_PAPER_SCISSORS) {
          assert.equal(events.filter(e => e.nativeHandConfirmed).length, calls);
          assert.deepEqual(request.choices.map(c => c.label), ['CISEAUX', 'PIERRE', 'FEUILLE']);
          return ++calls === 1 ? 2 : sign;
        }
      }
    });
    assert.equal(await game.changePhase('battle'), true);
    assert.equal(await game.executeAttack(0, 0), true);
    assert.equal(calls, 2);
    assert.deepEqual(messages.filter(m => m.type === M.HAND_RES).map(m => m.results), [[2, 2], [2, sign]]);
    assert.deepEqual(events.filter(e => e.nativeHandConfirmed).map(e => [e.player, e.opponent]), [[2, 2], [sign, 2]]);
    assert.equal(game.playerMonsters[0] === null, sign === 1);
    assert.equal(game.opponentMonsters[0] === null, sign === 3);
    assert.ok(!events.some(e => e.type === 'destroy' || e.nativeDestroyed));
    assert.equal(game.playerLP, 8000);
    assert.equal(game.opponentLP, 8000);
  });
}

test('Pair-a-Dice Smasher detaches two materials, then reports a separate pair of dice for each side', async t => {
  const { game, messages, rolls } = await duel(t, {
    setup(add) { add(35772782, L.EXTRA); add(70095154, L.MZONE); add(70095154, L.MZONE, 1); },
    decide(prompt, request) {
      if (prompt.type === M.SELECT_UNSELECT_CARD) return prompt.can_finish ? null : 0;
      if (prompt.type === M.SELECT_CARD) return request.candidates.slice(0, request.minimum).map(card => card.uid);
    }
  });
  assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
  const host = game.getMonsterEntries('player').find(e => e.card.id === 35772782);
  assert.equal(host.card.xyzMaterials.length, 2);
  assert.equal(await game.activateMonsterEffect(host), true);
  assert.equal(game.getMonsterEntries('player')[0].card.xyzMaterials.length, 0);
  assert.deepEqual(rolls().map(r => [r.target, r.results.length]), [['player', 2], ['opponent', 2]]);
  assert.deepEqual(rolls().map(r => r.results), messages.filter(m => m.type === M.TOSS_DICE).map(m => m.results));
  assert.deepEqual(rolls().map(r => r.nativeRollId), [1, 2]);
});

test('the native roll still changes combat stats without waiting for an optional visual to finish', async t => {
  const { game, hand, rolls } = await duel(t, {
    setup(add) { add(74137509, L.HAND); add(blueEyes, L.MZONE); },
    animate(event) { if (event.type === 'dice-roll') return new Promise(() => {}); }
  });
  assert.equal(await game.playSpellTrap(hand(74137509).uid, 1), true);
  assert.equal(rolls().length, 1);
  assert.equal(game.playerMonsters[0].currentAtk, 3000 + 100 * rolls()[0].results[0]);
  assert.equal(game.isResolvingAction, false);
});

test('a reset during the native roll prevents later events and logs in the same batch from reaching the next duel', async t => {
  const { game, hand, events, logs } = await duel(t, {
    setup(add) { add(74137509, L.HAND); add(blueEyes, L.MZONE); },
    animate(event, game) { if (event.type === 'dice-roll') game.reset(); }
  });
  assert.equal(await game.playSpellTrap(hand(74137509).uid, 1), false);
  assert.equal(events.at(-1).type, 'dice-roll');
  assert.ok(!logs.some(log => log.includes('au dé')));
  assert.equal(game.runtime, null);
});

test('LP costs and absolute updates retain separate meanings across a single turn', async t => {
  const { game, events, hand } = await duel(t, {
    lp: [12000, 2000], setup(add) { add(95308449, L.HAND); add(17178486, L.SZONE, 2); }
  });
  assert.equal(await game.playSpellTrap(hand(95308449).uid, 1), true);
  assert.equal(game.playerLP, 10000);
  assert.equal(await game.activateSetSpellTrap(2), true);
  const changes = events.filter(e => e.nativeLPConfirmed);
  assert.deepEqual(changes.map(e => [e.target, e.reason, e.cost, e.delta, e.lp]), [
    ['player', 'cost', true, -2000, 10000], ['player', 'update', false, -7000, 3000],
    ['opponent', 'update', false, 1000, 3000]
  ]);
  assert.deepEqual([game.playerLP, game.opponentLP], [3000, 3000]);
});

test('Tri-and-Guess shuffles only private Extra Deck identities on both sides', async t => {
  const { game, hand, messages, events } = await duel(t, {
    setup(add) {
      add(73988674, L.SZONE);
      for (let i = 0; i < 2; i++) {
        add(23995346, L.EXTRA);
        add(84013237, L.EXTRA, 0, 'opponent');
      }
      add(16178681, L.MZONE);
      add(53129443, L.HAND); // Destroy the Pendulum monster to move it face up to the Extra Deck.
    },
    decide(prompt) { if (prompt.type === M.SELECT_OPTION) return 0; }
  });
  assert.equal(await game.playSpellTrap(hand(53129443).uid, 2), true);
  const previous = [...game.playerExtraDeck, ...game.opponentExtraDeck].map(c => c.uid);
  const pendulum = game.playerFaceUpExtraDeck[0].uid;
  assert.equal(await game.activateSetSpellTrap(0), true);
  assert.equal(game.playerLP, 11000);
  assert.equal(messages.filter(m => m.type === M.SHUFFLE_EXTRA).length, 2);
  assert.deepEqual(events.filter(e => e.type === 'shuffle'), [
    { type: 'shuffle', target: 'opponent', zoneType: 'extra-deck' },
    { type: 'shuffle', target: 'player', zoneType: 'extra-deck' }
  ]);
  assert.equal(game.playerFaceUpExtraDeck[0].uid, pendulum);
  assert.ok([...game.playerExtraDeck, ...game.opponentExtraDeck].every(c => !previous.includes(c.uid)));
});

test('a real Deck search with identical copies does not leave traceable shuffled identities', async t => {
  const { game, hand, events, messages } = await duel(t, {
    setup(add) { add(81439173, L.HAND); add(46986414, L.DECK); add(46986414, L.DECK); },
    decide(prompt) { if (prompt.type === M.SELECT_CARD) return ['0']; }
  });
  const before = game.playerDeck.map(c => c.uid);
  const enemy = game.opponentDeck[0].uid;
  assert.equal(await game.playSpellTrap(hand(81439173).uid, 2), true);
  assert.ok(messages.some(m => m.type === M.SHUFFLE_DECK));
  assert.ok(game.playerDeck.every(c => !before.includes(c.uid)));
  assert.equal(game.opponentDeck[0].uid, enemy);
  assert.deepEqual(events.filter(e => e.type === 'shuffle'), [{ type: 'shuffle', target: 'player', zoneType: 'deck' }]);
});

test('standalone native result translations use player zero when no context was supplied', () => {
  assert.equal(translate({ type: M.TOSS_DICE, player: 0, results: [6] }).events[0].target, 'player');
  assert.equal(translate({ type: M.DAMAGE, player: 1, amount: 400 }).events[0].target, 'opponent');
  assert.equal(translate({ type: M.HAND_RES, results: [2, 3] }).events[0].player, 2);
});

test('Tremendous Fire applies simultaneous lethal damage before publishing a single native draw', async t => {
  const { game, hand, events, outcomes } = await duel(t, {
    lp: [200, 500], setup(add) { add(46918794, L.HAND); }
  });
  assert.equal(await game.playSpellTrap(hand(46918794).uid, 0), true);
  assert.deepEqual([game.playerLP, game.opponentLP], [0, 0]);
  assert.deepEqual(outcomes, ['draw']);
  assert.deepEqual(events.filter(e => e.nativeLPConfirmed || e.nativeVictoryConfirmed)
    .map(e => e.type === 'lp-loss' ? [e.target, e.amount, e.damage] : e.winner),
    [['opponent', 1000, 500], ['player', 500, 200], 'draw']);
});

test('That Six changes the original throw in the core without fabricating a second public roll', async t => {
  const { game, hand, rolls, messages } = await duel(t, {
    setup(add) { add(39454112, L.SZONE, 1, 'player', P.FACEUP_ATTACK); add(74137509, L.HAND); add(blueEyes, L.MZONE); },
    decide(prompt, request, events) {
      if (prompt.type === M.SELECT_YESNO) {
        assert.equal(events.filter(e => e.type === 'dice-roll').length, 1);
        return true;
      }
    }
  });
  assert.equal(await game.playSpellTrap(hand(74137509).uid, 2), true);
  assert.equal(rolls().length, 1);
  const [original] = rolls()[0].results;
  assert.deepEqual(messages.filter(m => m.type === M.TOSS_DICE).map(m => m.results), [[original]]);
  assert.equal(game.playerMonsters[0].currentAtk, 3000 + 100 * (original % 2 ? 6 : 1));
});
