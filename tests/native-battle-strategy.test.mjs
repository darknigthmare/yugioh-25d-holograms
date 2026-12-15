import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { chooseBattleCommand, chooseBattleTarget } from '../src/core/native/NativeBattleStrategy.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const jinzo7 = 32809211, blueEyes = 89631139, guardian = 91152256;
const laJinn = 97590747, darkMagician = 46986414, mysticalElf = 15025844;

async function duel(t, { defenders, attackers, difficulty = 'normal', lp = 8000, trap, hand, decide, aiHand = [] }) {
  const messages = [], chains = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (prompt.type === M.SELECT_CHAIN) chains.push({ request, prompt });
      const choice = decide?.(prompt, request, messages);
      if (choice !== undefined) return choice;
      if (prompt.type === M.SELECT_CHAIN && !prompt.forced) return null;
      assert.fail('Unexpected native request ' + request.nativeKind);
    }
  }, {
    rulesMode: 'native', aiDifficulty: difficulty, nativeResources: resources, aiDelay: 0,
    seed: [1n, 2n, 3n, 4n], teams: [{ ...team, startingLP: lp }, team],
    validateDeck: () => ({ valid: true, issues: [] }),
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
  const deck = [{ id: darkMagician }];
  assert.equal(await game.initDecks(deck, deck), true);
  function add(controller, rows) {
    rows.forEach((item, sequence) => {
      const [code, position = P.FACEUP_ATTACK] = Array.isArray(item) ? item : [item];
      game.runtime.addCard({ code, controller, location: L.MZONE, sequence, position });
    });
  }
  add(0, defenders);
  add(1, attackers);
  aiHand.forEach((code, sequence) => game.runtime.addCard({ code, controller: 1,
    location: L.HAND, sequence, position: P.FACEDOWN_DEFENSE }));
  if (hand) game.runtime.addCard({ code: hand, controller: 0, location: L.HAND,
    sequence: 0, position: P.FACEDOWN_DEFENSE });
  if (trap) game.runtime.addCard({ code: trap, controller: 0, location: L.SZONE,
    sequence: 0, position: P.FACEDOWN_DEFENSE });
  assert.equal(await game.start(), true);
  assert.equal(await game.changePhase('end'), true);
  return { game, chains, messages, attacks: messages.filter(m => m.type === M.ATTACK) };
}

test('normal difficulty selects a weaker legal monster instead of colliding with the first defender', async t => {
  const { game, attacks } = await duel(t, { defenders: [blueEyes, guardian], attackers: [laJinn] });
  assert.equal(attacks.length, 1);
  assert.equal(attacks[0].target.sequence, 1);
  assert.equal(game.playerLP, 7600);
  assert.equal(game.opponentMonsters[0].id, laJinn);
  assert.equal(game.playerMonsters[0].id, blueEyes);
  assert.equal(game.playerMonsters[1], null);
});

test('defense is compared with DEF and a second attacker declines an unfavorable battle', async t => {
  const { game, attacks } = await duel(t, { defenders: [[mysticalElf, P.FACEUP_DEFENSE], guardian], attackers: [laJinn, laJinn] });
  assert.equal(attacks.length, 1);
  assert.equal(attacks[0].target.sequence, 1);
  assert.equal(game.playerLP, 7600);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.currentTurn, 'player');
});

test('easy keeps its simple attack while normal can end battle instead', async t => {
  const { game, attacks } = await duel(t, { defenders: [blueEyes], attackers: [laJinn], difficulty: 'easy' });
  assert.equal(attacks.length, 1);
  assert.equal(game.opponentLP, 6800);
  const normal = await duel(t, { defenders: [blueEyes], attackers: [laJinn] });
  assert.equal(normal.attacks.length, 0);
  assert.equal(normal.game.opponentLP, 8000);
  assert.equal(normal.game.turnCount, 3);
});

test('hard clears a blocker before attacking directly with the stronger monster', async t => {
  const { game, attacks } = await duel(t, { defenders: [[guardian, P.FACEUP_DEFENSE]], attackers: [blueEyes, laJinn], difficulty: 'hard' });
  assert.deepEqual(attacks.map(m => m.card.sequence), [1, 0]);
  assert.equal(attacks[1].target, null);
  assert.equal(game.playerLP, 5000);
});

test('hard chooses immediate lethal damage above clearing the stronger blocker', async t => {
  const { game, attacks } = await duel(t, { defenders: [darkMagician, guardian], attackers: [blueEyes], difficulty: 'hard', lp: 1500 });
  assert.equal(attacks[0].target.sequence, 1);
  assert.equal(game.winner, 'opponent');
  assert.equal(game.playerLP, 0);
});

test('a direct attack remains available past a higher public ATK', async t => {
  const { game, attacks } = await duel(t, { defenders: [blueEyes], attackers: [jinzo7] });
  assert.equal(attacks[0].target, null);
  assert.equal(game.playerLP, 7500);
});

test('the core can protect a weaker Warrior and leave only Marauding Captain targetable', async t => {
  const captain = 2460565;
  const { game, attacks } = await duel(t, { defenders: [captain, guardian], attackers: [blueEyes], difficulty: 'hard' });
  assert.equal(attacks[0].target.sequence, 0);
  assert.equal(game.playerMonsters[1].id, guardian);
});

test('the policy does not resolve face-down targets and must still act under a forced battle', () => {
  const hidden = new Proxy({}, { get(_, key) { assert.equal(key, 'isSetFaceDown'); return true; } });
  const target = { position: 8, get code() { assert.fail('Private code'); } };
  const prompt = { attacks: [{ can_direct: false }], selects: [target], to_m2: true, to_ep: true };
  const attacker = { currentAtk: 1400 };
  const resolve = ref => { assert.equal(ref, prompt.attacks[0]); return attacker; };
  assert.equal(chooseBattleTarget(prompt, attacker, resolve, 'normal', 8000), 0);
  assert.equal(chooseBattleCommand(prompt, resolve, [hidden], 'normal', 8000), 0);
  assert.equal(chooseBattleCommand(prompt, resolve, [hidden], 'hard', 8000), null);
  assert.equal(chooseBattleCommand({ ...prompt, to_m2: false, to_ep: false }, resolve, [hidden], 'hard', 8000), 0);
});

test('attack timing is identified on the responding player’s prompt', async t => {
  const { chains } = await duel(t, { defenders: [guardian], attackers: [blueEyes], trap: 44095762 });
  assert.equal(chains.length, 1);
  assert.equal(chains[0].prompt.hint_timing, 0);
  assert.equal(chains[0].prompt.hint_timing_other, 0x1000);
  assert.match(chains[0].request.description, /^Déclaration d’attaque/);
});

test('Kuriboh receives the correct damage calculation window during the opposing attack', async t => {
  const { game, chains } = await duel(t, {
    defenders: [], attackers: [blueEyes], hand: 40640057,
    decide(prompt) { if (prompt.type === M.SELECT_CHAIN) return 0; }
  });
  assert.equal(chains.length, 1);
  assert.match(chains[0].request.description, /^Calcul des dommages/);
  assert.equal(game.playerLP, 8000);
});

test('Battle Mania requires the attack despite higher opposing ATK', async t => {
  const { attacks, game } = await duel(t, {
    defenders: [blueEyes], attackers: [laJinn], difficulty: 'hard', trap: 31245780,
    decide(prompt) { if (prompt.type === M.SELECT_CHAIN) return 0; }
  });
  assert.equal(attacks.length, 1);
  assert.equal(attacks[0].target.sequence, 0);
  assert.equal(game.opponentLP, 6800);
  assert.equal(game.opponentMonsters[0], null);
  assert.equal(game.currentTurn, 'player');
});

for (const [description, defenders, count, lp] of [
  ['declines against a stronger survivor', [guardian, blueEyes], 1, 8000],
  ['continues directly on an empty field', [guardian], 2, 6200],
  ['switches targets when a weaker survivor remains', [guardian, mysticalElf], 2, 7600]
]) test('AI replay after Compulsory ' + description, async t => {
  const { game, messages, attacks } = await duel(t, {
    defenders, attackers: [laJinn], trap: 94192409,
    decide(prompt, request, log) {
      if (prompt.type === M.SELECT_CHAIN && log.some(m => m.type === M.ATTACK)) return 0;
      // Remove the original target, even when the AI prioritizes Mystical Elf.
      if (prompt.type === M.SELECT_CARD) {
        const seq = log.find(m => m.type === M.ATTACK).target.sequence;
        return [String(prompt.selects.findIndex(ref => ref.controller === 0 && ref.sequence === seq))];
      }
    }
  });
  assert.equal(messages.filter(m => m.type === M.SELECT_YESNO && m.description === 30n).length, 1);
  assert.equal(attacks.length, count);
  assert.equal(game.playerLP, lp);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.opponentMonsters[0].id, laJinn);
  assert.equal(messages.some(m => m.type === M.DAMAGE_STEP_START), count === 2);
  if (count === 2) assert.equal(attacks.at(-1).target?.sequence ?? null, defenders.length > 1 ? 0 : null);
});

for (const [name, monster, boost, lp, expected] of [
  ['Honest', blueEyes, 37742478, 2500, 0],
  ['Dark Honest', darkMagician, 26914168, 2300, 0],
  ['Kalut', 14785765, 85215458, 1000, 0],
  ['conserve Honest if already winning without lethal', blueEyes, 37742478, 8000, 6400]
]) test('native Damage Step on offense: ' + name, async t => {
  const { messages, game } = await duel(t, { defenders: [guardian], attackers: [monster], aiHand: [boost], lp });
  const paid = messages.filter(m => m.type === M.CHAINING && m.code === boost);
  assert.equal(paid.length, expected ? 0 : 1);
  assert.equal(game.playerLP, expected);
  if (!expected) {
    assert.equal(game.winner, 'opponent');
    assert.ok(messages.indexOf(paid[0]) > messages.findIndex(m => m.type === M.DAMAGE_STEP_START));
    assert.ok(game.opponentGraveyard.some(c => c.id === boost));
  } else assert.ok(game.opponentHand.some(c => c.id === boost));
});
