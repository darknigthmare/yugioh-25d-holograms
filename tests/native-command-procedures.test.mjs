import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P, SelectIdleCMDAction: I, OcgResponseType: R } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const blueEyes = 89631139, laJinn = 97590747, celtic = 91152256;
const stargazer = 94415058, timegazer = 20409757, horoscope = 1186447;

async function duel(t, { setup, decide, first = 'player' }) {
  const messages = [], requests = [], events = [], snapshots = [];
  const game = new NativeDuelGame({
    onAnimation: event => events.push(event),
    onStateChange() {
      snapshots.push({ locked: game.isResolvingAction, canEnd: game.getAvailableActions().canEndPhase });
    },
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      requests.push(request);
      const answer = decide?.(prompt, request, game);
      if (answer !== undefined) return answer;
      if (prompt.type === M.SELECT_CHAIN && !prompt.forced) return null;
      if (prompt.type === M.SELECT_PLACE) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_POSITION) return P.FACEUP_ATTACK;
      assert.fail('Unexpected decision ' + request.type + ' / ' + request.nativeKind);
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
      assert.equal(messages.some(message => message.type === M.RETRY), false);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    } finally { game.dispose(); }
  });
  const deck = [{ id: 46986414 }];
  assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: first }), true);
  // Only create cards before Start. The pinned core owns the command list,
  // all candidate groups, shuffles and changes of phase.
  setup((code, location = L.HAND, sequence = 0, side = 'player', position = P.FACEDOWN_DEFENSE) =>
    game.runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position }));
  assert.equal(await game.shuffleHand(), false);
  assert.equal(await game.start(), true);
  return { game, messages, requests, events, snapshots,
    hand: id => game.playerHand.find(card => card.id === id),
    actions: () => game.getAvailableActions('player') };
}

for (const scheduling of ['immediate', 'microtask']) test(
  'a phase command sent from the newly unlocked board advances once (' + scheduling + ')', async t => {
    const { game, messages } = await duel(t, { setup() {}, first: 'opponent' });
    let action, duplicate;
    game.callbacks.onStateChange = () => {
      if (action || !game.getAvailableActions().canMainPhase2) return;
      const send = () => {
        action = game.changePhase('main2');
        duplicate = game.changePhase('end');
      };
      if (scheduling === 'immediate') send();
      else queueMicrotask(send);
    };
    assert.equal(await game.changePhase('battle'), true);
    assert.equal(await action, true);
    assert.equal(await duplicate, false);
    assert.equal(game.currentPhase, 'main2');
    assert.equal(game.pendingNativeDecision?.type, M.SELECT_IDLECMD);
    assert.equal(game.runtime.pendingPrompt, game.pendingNativeDecision);
    assert.equal(messages.filter(m => m.type === M.NEW_PHASE && m.phase === C.OcgPhase.MAIN2).length, 1);
  });

test('a summon issued when Main Phase 2 opens keeps its exact placement and receives its own result', async t => {
  const { game, requests, hand } = await duel(t, { setup(add) { add(laJinn); }, first: 'opponent' });
  assert.equal(await game.changePhase('battle'), true);
  let summon;
  game.callbacks.onStateChange = () => {
    if (!summon && game.currentPhase === 'main2' && game.getAvailableActions().normalSummonCardUids.length) {
      summon = game.summonMonster(hand(laJinn).uid, 4);
    }
  };
  assert.equal(await game.changePhase('main2'), true);
  assert.equal(await summon, true);
  assert.equal(game.playerMonsters[4]?.id, laJinn);
  assert.ok(!requests.some(r => r.nativeKind === 'SELECT_PLACE'));
  assert.equal(game.pendingNativeDecision?.type, M.SELECT_IDLECMD);
});

test('a superseded command cannot send a phase change for another native prompt', async t => {
  const { game } = await duel(t, { setup() {} });
  const current = game.runtime.pendingPrompt;
  game._prompt = { ...current };
  assert.equal(await game.changePhase('end'), false);
  assert.equal(game.runtime.pendingPrompt, current);
  assert.equal(game.turnCount, 1);
  game._prompt = current;
  assert.equal(await game.changePhase('end'), true);
  assert.equal(game.turnCount, 3);
});

test('a queued End Phase cannot advance after the player surrenders during the board update', async t => {
  const { game, messages } = await duel(t, { setup() {}, first: 'opponent' });
  const before = messages.length;
  let pending;
  game.callbacks.onStateChange = () => {
    if (pending || !game.getAvailableActions().canMainPhase2) return;
    pending = game.changePhase('end');
    assert.ok(game.endGame('opponent', 'surrender'));
  };
  assert.equal(await game.changePhase('battle'), false);
  assert.equal(await pending, false);
  assert.equal(game.winner, 'opponent');
  assert.equal(game.runtime.closed, true);
  assert.equal(messages.slice(before).some(m => m.type === M.NEW_PHASE && m.phase === C.OcgPhase.END), false);
});

test('the current player can shuffle once per offered window without leaking or retaining old UIDs', async t => {
  const { game, messages, events, actions } = await duel(t, {
    first: 'opponent', setup(add) { for (const code of [laJinn, laJinn, laJinn, blueEyes]) add(code); }
  });
  const opening = game.playerHand, command = game.pendingNativeDecision;
  const before = actions().nativeActions.find(a => a.kind === 'SELECT_SUMMON');
  assert.equal(game.playerController, 1);
  assert.equal(actions().canShuffleHand, true);
  assert.equal(game.getAvailableActions('opponent').canShuffleHand, false);
  for (const action of [String(I.SHUFFLE), 'constructor', 'toString', I.SHUFFLE + 65536]) {
    assert.equal(await game.respondNative({ type: R.SELECT_IDLECMD, action, index: null }), false);
  }
  assert.equal(game.pendingNativeDecision, command);
  const first = game.shuffleHand();
  assert.equal(await game.shuffleHand(), false);
  assert.equal(await first, true);
  const shuffles = messages.filter(m => m.type === M.SHUFFLE_HAND);
  assert.equal(shuffles.length, 1);
  assert.equal(shuffles[0].player, 1);
  assert.deepEqual(game.playerHand.map(c => c.id), shuffles[0].cards);
  assert.deepEqual(game.playerHand.map(c => c.id).sort(), opening.map(c => c.id).sort());
  assert.ok(opening.every(old => !game.playerHand.some(card => card.uid === old.uid)));
  assert.equal(await game.summonMonster(before.cardUid, 1), false);
  assert.equal(await game.activateNativeAction(before.id), false);
  assert.equal(actions().canShuffleHand, false);
  assert.equal(await game.shuffleHand(), false);
  assert.equal(await game.changePhase('battle'), true);
  assert.equal(await game.shuffleHand(), false);
  assert.equal(await game.changePhase('main2'), true);
  assert.equal(actions().canShuffleHand, true);
  assert.equal(await game.shuffleHand(), true);
  assert.equal(events.filter(e => e.type === 'shuffle' && e.zoneType === 'hand' && e.target === 'player').length, 2);
});

test('a single card offers no shuffle command', async t => {
  const { game, actions, messages } = await duel(t, { setup(add) { add(blueEyes); } });
  assert.equal(actions().canShuffleHand, false);
  assert.equal(await game.shuffleHand(), false);
  assert.equal(messages.some(m => m.type === M.SHUFFLE_HAND), false);
});

test('Mind Haxorz shuffles identical enemy copies with fresh identities and a public, anonymous event', async t => {
  const { game, events, messages } = await duel(t, {
    setup(add) {
      add(75392615, L.SZONE, 2);
      add(blueEyes, L.HAND, 0, 'opponent');
      add(blueEyes, L.HAND, 0, 'opponent');
      add(laJinn);
    }
  });
  const old = game.opponentHand.map(c => c.uid), own = game.playerHand[0].uid;
  assert.equal(await game.activateSetSpellTrap(2), true);
  assert.equal(game.playerLP, 7500);
  assert.ok(messages.some(m => m.type === M.SHUFFLE_HAND && m.player === 1));
  assert.equal(game.opponentHand.length, old.length);
  assert.ok(game.opponentHand.every(card => !old.includes(card.uid)));
  assert.equal(game.playerHand[0].uid, own);
  const shuffle = events.find(e => e.type === 'shuffle' && e.target === 'opponent');
  assert.equal(shuffle.zoneType, 'hand');
  assert.equal(shuffle.cards, undefined);
  assert.equal(shuffle.card, undefined);
  assert.equal(shuffle.code, undefined);
});

test('Storm Shooter cancellation restores all controls and a fresh choice can activate its second effect', async t => {
  let answer;
  const { game, requests, messages, snapshots } = await duel(t, {
    setup(add) {
      add(39188539, L.MZONE, 2, 'player', P.FACEUP_ATTACK);
      add(blueEyes, L.MZONE, 2, 'opponent', P.FACEUP_ATTACK);
      add(celtic);
      add(laJinn);
    },
    decide(prompt, request, current) {
      if (request.type === 'native-action-effect') {
        assert.equal(request.choices.length, 2);
        assert.equal(current.isResolvingAction, true);
        assert.equal(current.getAvailableActions().canShuffleHand, false);
        return answer;
      }
      if (prompt.type === M.SELECT_CARD) return ['0'];
    }
  });
  const before = messages.length;
  for (answer of [null, false, '1', -1, 2]) {
    const painted = snapshots.length;
    assert.equal(await game.activateMonsterEffect(2), false);
    assert.equal(messages.length, before);
    assert.ok(snapshots.length > painted);
    assert.deepEqual(snapshots.at(-1), { locked: false, canEnd: true });
  }
  answer = requests.at(-1).choices[1].value;
  assert.equal(await game.activateMonsterEffect(2), true);
  assert.equal(game.opponentMonsters[2], null);
  assert.equal(game.opponentHand.length, 1);
  assert.equal(messages.filter(m => m.type === M.CHAINING).length, 1);
});

test('Gemini Summon uses the on-field command and King Pyron gains its native ignition effect', async t => {
  const { game, actions, hand, messages } = await duel(t, {
    setup(add) { add(20438745, L.MZONE, 2, 'player', P.FACEUP_ATTACK); add(laJinn); }
  });
  const old = game.playerMonsters[2];
  assert.equal(old.isEffectMonster, false);
  assert.equal(await game.activateMonsterEffect(2), false);
  const gemini = actions().nativeActions.find(a => a.kind === 'SELECT_SUMMON' && a.cardUid === old.uid);
  assert.match(gemini.label, /Gémeau/);
  assert.equal(await game.activateNativeAction(gemini.id), true);
  assert.equal(game.playerMonsters[2].uid, old.uid);
  assert.equal(game.playerMonsters[2].isEffectMonster, true);
  assert.equal(await game.summonMonster(hand(laJinn).uid, 0), false);
  assert.equal(game.normalSummonedThisTurn, true);
  assert.equal(await game.activateMonsterEffect(2), true);
  assert.equal(game.opponentLP, 7000);
  assert.equal(messages.filter(m => m.type === M.SUMMONED).length, 1);
  assert.equal(await game.activateMonsterEffect(2), false);
});

test('placing a scale never pays an ignition cost for another hand effect on that monster', async t => {
  const { game, hand, actions, requests, messages } = await duel(t, {
    setup(add) { add(horoscope); add(stargazer); }
  });
  const card = hand(horoscope);
  const options = actions().nativeActions.filter(a => a.kind === 'SELECT_ACTIVATE' && a.cardUid === card.uid);
  assert.equal(options.length, 2);
  assert.match(options.find(a => a.description === 1160n).label, /Échelle Pendule/);
  assert.equal(game.canActivatePendulumScale(card, 'player', 2), false);
  assert.equal(await game.activatePendulumScale(card.uid, 2), false);
  assert.equal(await game.activatePendulumScale(card.uid, 4), true);
  assert.equal(requests.length, 0);
  assert.equal(game.playerSpells[4].id, horoscope);
  assert.equal(game.playerSpells[4].isPendulumScale, true);
  assert.equal(game.canActivatePendulumScale(hand(stargazer), 'player', 4), false);
  assert.equal(game.canActivatePendulumScale(hand(stargazer), 'player', 0), true);
  assert.equal(game.playerGraveyard.length, 0);
  assert.equal(messages.some(m => m.type === M.SELECT_CARD), false);
});

test('a hand ignition remains playable with both scales occupied and cannot masquerade as a scale', async t => {
  const { game, hand, actions } = await duel(t, {
    setup(add) { for (const id of [horoscope, stargazer, stargazer, timegazer]) add(id); },
    decide(prompt) {
      if (prompt.type === M.SELECT_CARD) return ['0'];
      if (prompt.type === M.SELECT_EFFECTYN) return false;
    }
  });
  assert.equal(await game.activatePendulumScale(hand(stargazer).uid, 0), true);
  assert.equal(await game.activatePendulumScale(hand(timegazer).uid, 4), true);
  const card = hand(horoscope);
  assert.equal(game.canActivatePendulumScale(card), false);
  assert.equal(await game.activatePendulumScale(card.uid, 0), false);
  const activation = actions().nativeActions.find(a => a.kind === 'SELECT_ACTIVATE' && a.cardUid === card.uid);
  assert.notEqual(activation.description, 1160n);
  assert.equal(await game.activateNativeAction(activation.id), true);
  assert.ok(game.playerMonsters.some(c => c?.id === horoscope));
  assert.equal(game.playerGraveyard[0].id, stargazer);
});

test('an ineligible Pendulum preference yields to the player once and never undoes their replacement', async t => {
  let selection = 0;
  const { game, hand } = await duel(t, {
    setup(add) { for (const id of [stargazer, timegazer, blueEyes, celtic, laJinn]) add(id); },
    decide(prompt) {
      if (prompt.type === M.SELECT_UNSELECT_CARD) {
        assert.ok(++selection <= 2, 'The previous click removed the player’s legal replacement');
        return prompt.can_finish ? null : prompt.select_cards.findIndex(c => c.code === celtic);
      }
    }
  });
  assert.equal(await game.activatePendulumScale(hand(stargazer).uid, 0), true);
  assert.equal(await game.activatePendulumScale(hand(timegazer).uid, 4), true);
  const requested = hand(blueEyes).uid; // Level 8 equals the upper scale.
  for (const invalid of [[], ['missing'], [requested, requested], requested]) {
    assert.equal(await game.performPendulumSummon('player', invalid), false);
  }
  assert.equal(await game.performPendulumSummon('player', [requested]), true);
  assert.equal(selection, 2);
  assert.ok(game.playerMonsters.some(c => c?.id === celtic && c.summonType === 'pendulum'));
  assert.ok(hand(blueEyes));
  assert.ok(hand(laJinn));
});

test('a response and its target build the Chain before Scapegoat resolves in reverse link order', async t => {
  const phases = [];
  const { game, messages, hand } = await duel(t, {
    setup(add) { add(73915051); add(5318639); add(44716890, L.SZONE, 0, 'player', P.FACEUP_ATTACK); },
    decide(prompt, request, current) {
      if (current.currentPhase !== 'main1') return;
      phases.push([request.nativeKind, current.chain.chainStatus, current.isResolvingEffect]);
      assert.equal(current.getAvailableActions().canShuffleHand, false);
      if (prompt.type === M.SELECT_CHAIN && current.chain.links.length === 1) {
        return prompt.selects.findIndex(card => card.code === 5318639);
      }
      if (prompt.type === M.SELECT_CARD) return [String(prompt.selects.findIndex(card => card.code === 44716890))];
    }
  });
  assert.equal(await game.playSpellTrap(hand(73915051).uid, 2), true);
  assert.deepEqual(phases, [
    ['SELECT_CHAIN', 'building', false],
    ['SELECT_PLACE', 'building', false],
    ['SELECT_CARD', 'building', false],
    ...Array.from({ length: 4 }, () => ['SELECT_PLACE', 'resolving', true])
  ]);
  assert.deepEqual(messages.filter(m => m.type === M.CHAIN_SOLVING).map(m => m.chain_size), [2, 1]);
  assert.equal(game.playerMonsters.filter(c => c?.isToken).length, 4);
  assert.equal(game.chain.chainStatus, 'idle');
  assert.equal(game.isResolvingEffect, false);
});

for (const [first, blocked] of [['player', 0], ['opponent', 4]]) {
  test(`Zany Zebra locks the requested scale until it leaves the field (${first} starts)`, async t => {
    const zebra = 97466438, darkHole = 53129443;
    const { game, hand, messages, requests } = await duel(t, {
      first,
      setup(add) { add(zebra); add(stargazer); add(darkHole); },
      decide(prompt, request) {
        if (prompt.type === M.SELECT_EFFECTYN || prompt.type === M.SELECT_YESNO) return true;
        if (prompt.type === M.SELECT_DISFIELD) {
          const zone = request.candidates.find(({ boardRef }) => boardRef?.side === 'player'
            && boardRef.zoneType === 'spell' && boardRef.zoneIndex === blocked);
          return [zone.uid];
        }
      }
    });
    assert.equal(await game.summonMonster(hand(zebra).uid, 1), true);
    const mask = () => messages.findLast(m => m.type === M.FIELD_DISABLED)?.field_mask;
    assert.equal(mask(), 1 << (16 * game.playerController + 8 + blocked));
    assert.equal(game.canActivatePendulumScale(hand(stargazer)), true);
    assert.equal(game.canActivatePendulumScale(hand(stargazer), 'player', 4 - blocked), true);
    assert.equal(game.canActivatePendulumScale(hand(stargazer), 'player', blocked), false);
    const pending = game.pendingNativeDecision, before = requests.length;
    assert.equal(await game.activatePendulumScale(hand(stargazer).uid, blocked), false);
    assert.equal(game.pendingNativeDecision, pending);
    assert.equal(requests.length, before, 'A locked click must not prompt for the other scale');
    assert.equal(await game.playSpellTrap(hand(darkHole).uid, 2), true);
    assert.equal(mask(), 0);
    assert.equal(game.canActivatePendulumScale(hand(stargazer), 'player', blocked), true);
    assert.equal(await game.activatePendulumScale(hand(stargazer).uid, blocked), true);
    assert.equal(game.playerSpells[blocked].id, stargazer);
  });
}
