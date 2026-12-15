import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const jinzo7 = 32809211, blueEyes = 89631139, idol = 27125110, celticGuardian = 91152256;
const compulsory = 94192409;

async function battle(t, { attackers, defenders, setup, decide }) {
  const messages = [], choices = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      const choice = { request, prompt, hint: game.runtime.selectionHint?.id };
      choices.push(choice);
      const answer = decide?.(choice, messages);
      if (answer !== undefined) return answer;
      if (prompt.type === M.SELECT_CHAIN && !prompt.forced) return null;
      assert.fail('Unexpected ' + request.nativeKind + ' / ' + request.description);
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
  assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: 'opponent' }), true);
  // Pre-Start only. The core controls turn order, costs, combat, replays and LP.
  const add = (code, location, sequence = 0, side = 'player', position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position });
  attackers.forEach((code, i) => add(code, L.MZONE, i));
  defenders.forEach((code, i) => add(code, L.MZONE, i, 'opponent'));
  setup?.(add);
  assert.equal(await game.start(), true);
  assert.equal(await game.changePhase('battle'), true);
  return { game, messages, choices };
}

test('SELECT_BATTLECMD authorizes a direct attack per attacker even with a monster present', async t => {
  const { game, messages, choices } = await battle(t, { attackers: [blueEyes, jinzo7], defenders: [blueEyes] });
  const [first, second] = game.playerMonsters;
  assert.deepEqual(game.getAvailableActions().attackCardUids, [first.uid, second.uid]);
  assert.deepEqual(game.getAvailableActions().directAttackCardUids, [second.uid]);
  assert.equal(await game.executeAttack(0, null), false);
  assert.equal(await game.executeAttack(1, null), true);
  assert.ok(messages.some(m => m.type === M.SELECT_YESNO && m.description === 31n));
  assert.equal(choices.length, 0);
  assert.equal(game.opponentLP, 7500);
  assert.equal(game.opponentMonsters[0].id, blueEyes);
  assert.deepEqual(game.getAvailableActions().directAttackCardUids, []);
});

test('a targeted Jinzo #7 attack answers no to direct and uses the selected monster', async t => {
  const { game, messages, choices } = await battle(t, { attackers: [jinzo7], defenders: [blueEyes, idol] });
  assert.equal(await game.executeAttack(0, { zoneType: 'main', zoneIndex: 1, cardUid: game.opponentMonsters[1].uid }), true);
  assert.ok(messages.some(m => m.type === M.SELECT_YESNO && m.description === 31n));
  assert.equal(choices.length, 0);
  assert.equal(game.opponentMonsters[0].id, blueEyes);
  assert.equal(game.opponentMonsters[1], null);
  assert.equal(game.opponentLP, 7500);
});

test('without a preselection both the direct option and target remain explicit choices', async t => {
  const { game, choices } = await battle(t, {
    attackers: [jinzo7], defenders: [blueEyes, idol],
    decide({ prompt, hint }) {
      if (prompt.type === M.SELECT_YESNO && prompt.description === 31n) return false;
      if (hint === 549n) return [String(prompt.selects.findIndex(card => card.sequence === 1))];
    }
  });
  assert.equal(await game.executeAttack(0), true);
  assert.deepEqual(choices.map(({ prompt }) => prompt.type), [M.SELECT_YESNO, M.SELECT_CARD]);
  assert.equal(game.opponentMonsters[1], null);
});

test('battle against an opposing Extra Monster Zone uses its mirrored native sequence', async t => {
  const { game, choices } = await battle(t, {
    attackers: [blueEyes], defenders: [blueEyes],
    setup(add) { add(98978921, L.MZONE, 5, 'opponent'); } // Link Spider
  });
  assert.equal(await game.executeAttack(0, 'extra:0'), false);
  assert.equal(await game.executeAttack(0, { zoneType: 'extra', zoneIndex: 1 }), true);
  assert.equal(choices.length, 0);
  assert.equal(game.opponentMonsters[0].id, blueEyes);
  assert.equal(game.opponentLP, 6000);
  assert.equal(game.getMonsterEntry('opponent', 'extra:1'), null);
});

test('a face-down target is selected by its zone before the core reveals it', async t => {
  const { game, choices, messages } = await battle(t, {
    attackers: [blueEyes], defenders: [blueEyes],
    setup(add) { add(celticGuardian, L.MZONE, 3, 'opponent', P.FACEDOWN_DEFENSE); }
  });
  assert.equal(game.opponentMonsters[3].isSetFaceDown, true);
  assert.equal(await game.executeAttack(0, 3), true);
  const declaration = messages.findIndex(m => m.type === M.ATTACK);
  const reveal = messages.findIndex(m => m.type === M.POS_CHANGE && m.sequence === 3);
  assert.ok(declaration >= 0 && reveal > declaration);
  assert.equal(choices.length, 0);
  assert.equal(game.opponentMonsters[3], null);
  assert.equal(game.opponentLP, 8000);
});

test('Toll Hike is paid manually before the attack choice, while bad clicks pay nothing', async t => {
  const { game, choices, messages } = await battle(t, {
    attackers: [blueEyes], defenders: [blueEyes, celticGuardian],
    setup(add) {
      add(44716890, L.SZONE);
      add(idol, L.HAND);
      add(jinzo7, L.HAND);
    },
    decide({ prompt, hint }) {
      if (hint === 504n) return [String(prompt.selects.findIndex(card => card.code === jinzo7))];
    }
  });
  const before = messages.length;
  for (const invalid of [false, '', -1, 5, 'unknown:0', { index: false }, { zoneIndex: 0, cardUid: 'stale' }]) {
    assert.equal(await game.executeAttack(invalid, 0), false);
    assert.equal(await game.executeAttack(0, invalid), false);
  }
  assert.equal(await game.executeAttack(0, null), false);
  assert.equal(messages.length, before);
  assert.equal(await game.executeAttack(0, 1), true);
  assert.deepEqual(choices.map(choice => choice.hint), [504n]);
  assert.deepEqual(game.playerHand.map(card => card.id), [idol]);
  assert.equal(game.opponentMonsters[1], null);
  assert.equal(game.opponentMonsters[0].id, blueEyes);
});

for (const cancel of [true, false]) {
  test('a Warrior protected by Marauding Captain allows ' + (cancel ? 'cancellation' : 'legal reselection'), async t => {
    const { game, choices, messages } = await battle(t, {
      attackers: [blueEyes], defenders: [2460565, celticGuardian],
      decide({ prompt, hint }) {
        if (hint === 549n) {
          assert.deepEqual(prompt.selects.map(ref => ref.sequence), [0]);
          assert.equal(prompt.can_cancel, true);
          return cancel ? null : ['0'];
        }
      }
    });
    assert.equal(await game.executeAttack(0, 1), true);
    assert.deepEqual(choices.map(choice => choice.hint), [549n]);
    assert.equal(game.opponentMonsters[1].id, celticGuardian);
    assert.equal(game.hasMonsterAttacked(0), !cancel);
    assert.equal(messages.filter(m => m.type === M.ATTACK).length, cancel ? 0 : 1);
  });
}

test('Compulsory triggers a replay and the player may switch from the original defender to a different one', async t => {
  const { game, choices, messages } = await battle(t, {
    attackers: [jinzo7], defenders: [blueEyes, celticGuardian, idol],
    setup(add) { add(compulsory, L.SZONE, 0, 'player', P.FACEDOWN_DEFENSE); },
    decide({ prompt, hint }, log) {
      if (prompt.type === M.SELECT_CHAIN && log.some(m => m.type === M.ATTACK)) {
        const index = prompt.selects.findIndex(card => card.code === compulsory);
        if (index >= 0) return index;
      }
      if (prompt.type === M.SELECT_CARD) {
        const code = hint === 549n ? idol : celticGuardian;
        return [String(prompt.selects.findIndex(card => card.code === code))];
      }
      if (prompt.type === M.SELECT_YESNO) return prompt.description === 30n;
    }
  });
  assert.equal(await game.executeAttack(0, 0), true);
  assert.deepEqual(choices.filter(c => c.prompt.type === M.SELECT_YESNO).map(c => c.prompt.description), [30n, 31n]);
  assert.equal(choices.filter(c => c.hint === 549n).length, 1);
  assert.equal(messages.filter(m => m.type === M.ATTACK).length, 2);
  assert.equal(game.playerMonsters[0].attacksDeclaredThisTurn, 1);
  assert.equal(game.opponentMonsters[0].id, blueEyes);
  assert.equal(game.opponentMonsters[1], null);
  assert.equal(game.opponentMonsters[2], null);
  assert.equal(game.opponentLP, 7500);
});

test('an ignored defender leaves the attacker a direct attack even without its own effect', async t => {
  const { game, choices } = await battle(t, { attackers: [blueEyes], defenders: [9633505] }); // Guardian Kay'est
  assert.deepEqual(game.getAvailableActions().directAttackCardUids, [game.playerMonsters[0].uid]);
  assert.equal(await game.executeAttack(0, null), true);
  assert.equal(game.opponentLP, 5000);
  assert.equal(game.opponentMonsters[0].id, 9633505);
  assert.equal(choices.length, 0);
});

test('Patrician of Darkness gives the opponent the direct attack decision', async t => {
  const { game, choices, messages } = await battle(t, { attackers: [jinzo7], defenders: [19153634, blueEyes] });
  assert.equal(await game.executeAttack(0, 1), true);
  assert.ok(messages.some(m => m.type === M.SELECT_EFFECTYN && m.description === 31n
    && m.player === game.controllerForSide('opponent')));
  assert.equal(choices.length, 0);
  assert.equal(game.opponentLP, 7500);
  assert.equal(game.playerMonsters[0].id, jinzo7);
});

// Protocol-level guard: no native fixture above needs to offer the intended
// defender itself in a payment prompt. Verify even a matching slot cannot
// bypass that decision, and a replacement in that slot needs a fresh click.
test('only a current one-card target prompt can consume a battle click, never a cost or a new occupant', () => {
  const game = new NativeDuelGame();
  const player = game.playerController;
  const nativeRef = { controller: 1 - player, location: L.MZONE, sequence: 0 };
  const target = { nativeRef, uid: 'original' };
  const selection = { type: M.SELECT_CARD, player, selects: [nativeRef], min: 1, max: 1, can_cancel: false };
  const runtime = { constants: C, pendingPrompt: selection };
  game.runtime = runtime;
  game.resources = resources;
  game._resolveCard = () => target;
  game._intent = { attackTarget: target };
  for (const hint of [null, { player, id: 500n }, { player: 1 - player, id: 549n }]) {
    runtime.selectionHint = hint;
    assert.equal(game._preferredResponse(selection), null);
    assert.equal(game._intent.attackTarget, target);
  }
  runtime.selectionHint = { player, id: 549n };
  assert.equal(game._preferredResponse({ ...selection }), null);
  assert.equal(game._intent.attackTarget, target);
  game._resolveCard = () => ({ nativeRef, uid: 'replacement' });
  assert.equal(game._preferredResponse(selection), null);
  assert.equal(game._intent, null);
});

for (const [name, defender, answer, damage] of [
  ['Honest', 89631139, 37742478, 3000],
  ['Dark Honest', 46986414, 26914168, 2500],
  ['Kalut', 14785765, 85215458, 0]
]) test(name + ' is saved for the opposing Damage Step and only spent if it can win the battle', async t => {
  const { game, messages } = await battle(t, {
    attackers: [23995346], defenders: [defender],
    setup(add) { add(answer, L.HAND, 0, 'opponent', P.FACEDOWN_DEFENSE); }
  });
  assert.ok(game.opponentHand.some(c => c.id === answer));
  assert.equal(await game.executeAttack(0, 0), true);
  assert.ok(messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === answer)));
  const paid = messages.filter(m => m.type === M.CHAINING && m.code === answer);
  assert.equal(paid.length, damage ? 1 : 0);
  assert.equal(game.playerLP, 8000 - damage);
  assert.equal(game.opponentHand.some(c => c.id === answer), !damage);
  if (damage) {
    assert.equal(game.opponentLP, 8000);
    assert.equal(game.opponentMonsters[0].id, defender);
    assert.equal(game.playerMonsters[0], null);
    assert.ok(game.opponentGraveyard.some(c => c.id === answer));
  } else {
    assert.equal(game.opponentMonsters[0], null);
    assert.equal(game.opponentLP, 5100);
  }
});

for (const [name, answer] of [['Battle Fader', 19665973], ['Swift Scarecrow', 18964575]]) {
  test(name + ' is kept in hand on turn one and stops a real direct attack', async t => {
    const { game, messages } = await battle(t, {
      attackers: [blueEyes], defenders: [],
      setup(add) { add(answer, L.HAND, 0, 'opponent', P.FACEDOWN_DEFENSE); }
    });
    assert.ok(game.opponentHand.some(c => c.id === answer));
    assert.equal(await game.executeAttack(0, null), true);
    assert.equal(game.opponentLP, 8000);
    assert.equal(game.currentPhase, 'main2');
    assert.deepEqual(messages.filter(m => m.type === M.CHAINING).map(m => m.code), [answer]);
    assert.equal(messages.filter(m => m.type === M.DAMAGE_STEP_START).length, 0);
    if (answer === 19665973) assert.ok(game.opponentMonsters.some(c => c?.id === answer));
    else assert.ok(game.opponentGraveyard.some(c => c.id === answer));
  });
}
