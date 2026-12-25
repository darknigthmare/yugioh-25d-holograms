import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { chooseNativeAIResponse } from '../src/core/native/NativeDuelDecisions.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const jinzo7 = 32809211, blueEyes = 89631139, idol = 27125110, celticGuardian = 91152256;
const compulsory = 94192409;

async function battle(t, { attackers, defenders, setup, decide, main, aiExtra = [], aiAttacks = false, lp = 8000 }) {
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
    teams: aiAttacks ? [team, team] : [team, { ...team, startingLP: lp }], validateDeck: () => ({ valid: true, issues: [] }),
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
  const startingPlayer = aiAttacks ? 'player' : 'opponent';
  assert.equal(await game.initDecks(deck, deck, [], aiExtra.map(id => ({ id })), { startingPlayer }), true);
  // Pre-Start only. The core controls turn order, costs, combat, replays and LP.
  const add = (code, location, sequence = 0, side = 'player', position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position });
  attackers.forEach((code, i) => add(code, L.MZONE, i));
  defenders.forEach((code, i) => add(code, L.MZONE, i, 'opponent'));
  setup?.(add);
  assert.equal(await game.start(), true);
  await main?.(game);
  assert.equal(await game.changePhase(aiAttacks ? 'end' : 'battle'), true);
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

const links = messages => messages.filter(m => m.type === M.CHAINING).map(m => m.code);
const traps = (...codes) => add => codes.forEach((code, index) =>
  add(code, L.SZONE, index, 'opponent', P.FACEDOWN_DEFENSE));
const mirror = 44095762, cylinder = 62279055, prison = 70342110;
const quaking = 40838625, gate = 94561645, iron = 98427577, fader = 19665973, utopia = 84013237;

for (const [name, code, zone] of [
  ['Mirror Force', mirror, 'playerGraveyard'], ['Storming Mirror Force', 5650082, 'playerHand'],
  ['Drowning Mirror Force', 47475363, 'playerDeck'], ['Sakuretsu Armor', 56120475, 'playerGraveyard'],
  ['Dimensional Prison', prison, 'playerBanished'], ['Widespread Ruin', 77754944, 'playerGraveyard'],
  ['Widespread Ruin alternate print', 77754945, 'playerGraveyard'], ['Battle Break', 22047978, 'playerGraveyard']
]) test(name + ' moves the attacker to the actual destination before damage', async t => {
  const { game, messages } = await battle(t, {
    attackers: [blueEyes], defenders: [], setup: traps(code),
    decide({ prompt }) { if (prompt.type === M.SELECT_OPTION) return 0; }
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [code]);
  assert.ok(game[zone].some(c => c.id === blueEyes));
  assert.equal(game.playerMonsters[0], null);
  assert.equal(game.opponentLP, 8000);
  assert.ok(!messages.some(m => m.type === M.DAMAGE_STEP_START));
  if (code === 22047978) assert.equal(game.currentPhase, 'main2');
});

for (const [name, code, check] of [
  ['Negate Attack', 14315573, g => assert.equal(g.currentPhase, 'main2')],
  ['Magic Cylinder', cylinder, g => assert.equal(g.playerLP, 5000)],
  ['Scrap-Iron Scarecrow', iron, g => assert.equal(g.opponentSpells[0].isSetFaceDown, true)],
  ['Draining Shield', 43250041, g => assert.equal(g.opponentLP, 11000)],
  ['Sonic Stun', 93138457, g => assert.equal(g.opponentLP, 8000)],
  ['Counter Gate', gate, g => assert.equal(g.opponentHand[0].id, 46986414)],
  ['Security Orb', 26533075, g => assert.equal(g.playerMonsters[0].nativePosition, P.FACEUP_DEFENSE)],
  ['Quaking Mirror Force', quaking, g => assert.equal(g.playerMonsters[0].nativePosition, P.FACEDOWN_DEFENSE)]
]) test(name + ' stops combat and applies its own native effect', async t => {
  const { game, messages } = await battle(t, { attackers: [blueEyes], defenders: [], setup: traps(code) });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [code]);
  assert.equal(game.playerMonsters[0].id, blueEyes);
  assert.ok(!messages.some(m => m.type === M.DAMAGE_STEP_START));
  check(game);
});

for (const [name, code, defender, lp, atk] of [
  ['Poseidon Wave', 25642998, 23771716, 7200, 1800],
  ['Lumenize', 57115864, 15025844, 8000, 3800]
]) test(name + ' resolves using the actual defending monster', async t => {
  const { game, messages } = await battle(t, { attackers: [blueEyes], defenders: [defender], setup: traps(code) });
  assert.equal(await game.executeAttack(0, 0), true);
  assert.deepEqual(links(messages), [code]);
  assert.equal(game.opponentMonsters[0].currentAtk, atk);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.playerLP, lp);
});

for (const [name, code, damage, atk] of [
  ['Wall of Disruption', 58169731, 1400, 1400], ['Enchanted Javelin', 96355986, 3000, 3000]
]) test(name + ' mitigates the attack but does not negate it', async t => {
  const { game, messages } = await battle(t, {
    attackers: [blueEyes, celticGuardian], defenders: [], setup: traps(code)
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [code]);
  assert.ok(messages.some(m => m.type === M.DAMAGE && m.amount === damage));
  assert.equal(game.playerMonsters[0].currentAtk, atk);
  assert.equal(game.opponentLP, code === 58169731 ? 6600 : 8000);
});

for (const [name, code, summon, lp] of [
  ['Trap Hole of Spikes', 75902998, celticGuardian, 7300], ['Blast Held by a Tribute', 89041555, 70781052, 7000]
]) test(name + ' only responds when the core has observed the required summon', async t => {
  const { game, messages } = await battle(t, {
    attackers: summon === celticGuardian ? [] : [celticGuardian], defenders: [],
    setup(add) { traps(code)(add); add(summon, L.HAND, 0, 'player', P.FACEDOWN_DEFENSE); },
    decide({ prompt, request }) {
      if (prompt.type === M.SELECT_TRIBUTE) return [request.candidates[0].uid];
    },
    async main(g) { assert.equal(await g.summonMonster(g.playerHand.find(c => c.id === summon).uid, 0), true); }
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [code]);
  assert.equal(game.playerLP, lp);
  assert.ok(game.playerGraveyard.some(c => c.id === summon));
  const other = await battle(t, { attackers: [summon], defenders: [], setup: traps(code) });
  assert.equal(await other.game.executeAttack(0, null), true);
  assert.deepEqual(links(other.messages), []);
  assert.equal(other.game.opponentSpells[0].id, code);
});

test('one Scarecrow cannot be used a second time on the same turn after resetting itself', async t => {
  const { game, messages } = await battle(t, {
    attackers: [blueEyes, celticGuardian], defenders: [], setup: traps(iron)
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.equal(await game.executeAttack(1, null), true);
  assert.equal(game.opponentLP, 6600);
  assert.equal(game.opponentSpells[0].id, iron);
  assert.deepEqual(links(messages), [iron]);
});

test('Fluffal Leo opens the chain on attack and Mirror Force responds exactly once as link two', async t => {
  const leo = 66457138;
  const { game, messages } = await battle(t, { attackers: [leo], defenders: [], setup: traps(mirror, iron) });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [leo, mirror]);
  assert.equal(game.opponentLP, 8000);
  assert.ok(game.playerGraveyard.some(c => c.id === leo));
  assert.equal(game.opponentSpells[1].id, iron);
});

test('two Battle Faders use the native trigger order and only one copy is summoned', async t => {
  const { game, messages } = await battle(t, {
    attackers: [blueEyes], defenders: [],
    setup(add) { for (const i of [0, 1]) add(fader, L.HAND, i, 'opponent', P.FACEDOWN_DEFENSE); }
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.ok(messages.some(m => m.type === M.SELECT_CHAIN && m.spe_count === 127 && m.selects.length === 2));
  assert.deepEqual(links(messages), [fader]);
  assert.ok(game.opponentMonsters.some(c => c?.id === fader));
  assert.equal(game.opponentHand[0].id, fader);
  assert.equal(game.currentPhase, 'main2');
  assert.equal(game.opponentLP, 8000);
});

for (const [name, attackers, answers, selected] of [
  ['save Mirror Force against one attacker', [blueEyes], [mirror, prison], prison],
  ['clear several attackers', [blueEyes, idol], [prison, mirror], mirror],
  ['do not try to Set the attacking Link', [98978921, celticGuardian], [quaking, prison], prison],
  ['stop the actual attacker instead of destroying a decoy', [celticGuardian, blueEyes], [77754944, iron], iron]
]) test(name + ' when the second offered defense is better', async t => {
  const { game, messages } = await battle(t, { attackers, defenders: [], setup: traps(...answers) });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [selected]);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.opponentSpells[0].id, answers[0]);
});

test('a lethal Cylinder takes priority even over a mass removal Trap', async t => {
  const { game, messages } = await battle(t, {
    attackers: [blueEyes, celticGuardian], defenders: [], lp: 3000, setup: traps(mirror, cylinder)
  });
  assert.equal(await game.executeAttack(0, null), true);
  assert.deepEqual(links(messages), [cylinder]);
  assert.equal(game.playerLP, 0);
  assert.equal(game.winner, 'opponent');
});

test('do not spend Mirror Force to save a losing attacker from a stronger defender', async t => {
  const { game, messages } = await battle(t, { attackers: [celticGuardian], defenders: [blueEyes], setup: traps(mirror) });
  assert.equal(await game.executeAttack(0, 0), true);
  assert.ok(messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === mirror)));
  assert.deepEqual(links(messages), []);
  assert.equal(game.opponentSpells[0].id, mirror);
  assert.equal(game.playerLP, 6400);
});

for (const [name, attacker, spent] of [
  ['stops a stronger attacker', blueEyes, 1], ['keeps its materials against a weaker attacker', celticGuardian, 0]
]) test('Number 39: Utopia ' + name, async t => {
  const { game, messages } = await battle(t, {
    attackers: [attacker], defenders: [celticGuardian, celticGuardian], aiExtra: [utopia]
  });
  assert.equal(game.opponentMonsters[0].xyzMaterials.length, 2);
  assert.equal(await game.executeAttack(0, 0), true);
  assert.deepEqual(links(messages), spent ? [utopia] : []);
  assert.equal(game.opponentMonsters[0].xyzMaterials.length, 2 - spent);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.playerLP, spent ? 8000 : 6900);
});

test('Number 39: Utopia does not negate its own winning attack', async t => {
  const { game, messages } = await battle(t, {
    attackers: [celticGuardian], defenders: [celticGuardian, celticGuardian], aiExtra: [utopia], aiAttacks: true
  });
  assert.ok(messages.some(m => m.type === M.SELECT_EFFECTYN && m.code === utopia));
  assert.deepEqual(links(messages), []);
  assert.equal(game.opponentMonsters[0].xyzMaterials.length, 2);
  assert.equal(game.playerLP, 6900);
});

test('only an offered defense at an opposing attack window can be used, without consulting private codes', () => {
  const hidden = { controller: 0, location: L.HAND, position: 10, get code() { assert.fail('Concealed card'); } };
  const offer = { controller: 1, code: prison, location: L.SZONE, position: 10, client_mode: 0, description: 0n };
  const pick = (context = {}, change = {}, card = {}) => chooseNativeAIResponse({
    type: M.SELECT_CHAIN, player: 1, forced: false, hint_timing: 0, hint_timing_other: 4096,
    spe_count: 1, selects: [hidden, { ...offer, ...card }], ...change
  }, { chain: [], ...context });
  const pass = { type: C.OcgResponseType.SELECT_CHAIN, index: null };
  assert.deepEqual(pick(), { type: C.OcgResponseType.SELECT_CHAIN, index: 1 });
  for (const context of [{ chain: [{ triggering_controller: 1 }] }, { chain: undefined }, { attack: { defending: false } }]) {
    assert.deepEqual(pick(context), pass);
  }
  for (const change of [{ hint_timing: 4096, hint_timing_other: 0 }, { hint_timing_other: 8192 },
    { hint_timing: undefined }, { hint_timing_other: 0 }, { spe_count: 127 }]) assert.deepEqual(pick({}, change), pass);
  for (const card of [{ position: 5 }, { location: L.GRAVE }, { client_mode: 1 }, { overlay_sequence: 0 },
    { description: 1n }]) assert.deepEqual(pick({}, {}, card), pass);
  assert.deepEqual(pick({ attack: { defending: true, deckSize: 0 } }, {}, { code: gate }), pass);
});
