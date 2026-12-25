import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { nativeAttackDefenses, attackDefenseTarget } from '../src/core/native/NativeBattleStrategy.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgLocation: L, OcgPosition: P } = C;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const normal = 91152256, tribute = 70781052, blue = 89631139, wildheart = 86188410, troposphere = 72144675;
const decree = 51452091, light = 15025844, aqua = 17535588;
const blast = 89041555, spikes = 75902998, wave = 25642998, lumenize = 57115864;
const iron = 98427577, javelin = 96355986, wall = 58169731, mirror = 44095762, ruin = 77754944;
const cylinder = 62279055, prison = 70342110, storming = 5650082, sakuretsu = 56120475;

// Each row specifies its native outcome when there is no protection.
// Double checks for the manually selected Trap and the AI-selected Trap
// use the same opening board, reversing the two players' roles.
const traps = new Map([
  [cylinder, { burn: 3000 }], [blast, { burn: 1000, destination: 'Graveyard' }],
  [47475363, { destination: 'Deck' }], [storming, { destination: 'Hand' }],
  [mirror, { destination: 'Graveyard' }], [40838625, { position: P.FACEDOWN_DEFENSE }],
  [spikes, { burn: 700, destination: 'Graveyard' }], [prison, { destination: 'Banished' }],
  [sakuretsu, { destination: 'Graveyard' }], [ruin, { destination: 'Graveyard' }],
  [14315573, {}], [iron, { reset: true }], [43250041, { gain: 3000 }], [wave, { burn: 800 }],
  [lumenize, { boost: 3800 }], [93138457, {}], [94561645, { draw: true }],
  [26533075, { position: P.FACEUP_DEFENSE }], [wall, { damage: 2200 }], [javelin, { gain: 3000, damage: 3000 }],
  [22047978, { destination: 'Graveyard' }]
]);
assert.equal(traps.size, 21);

async function duel(t, { trap, human = false, protection, attacker, others = [], extra = [], from = 0, target = 0, main }) {
  const immune = protection === 'immunity';
  const turn = human ? 'opponent' : 'player', defending = human ? 'player' : 'opponent';
  const tributeSummon = trap === blast, summon = tributeSummon || trap === spikes;
  const code = attacker ?? (tributeSummon ? (immune ? troposphere : tribute)
    : immune ? wildheart : summon ? normal : blue);
  const defender = trap === lumenize ? light : trap === wave ? aqua : null;
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (prompt.type === M.SELECT_CHAIN && !prompt.forced) {
        const index = prompt.selects.findIndex(r => r.code === trap);
        return human && index >= 0 ? index : null;
      }
      if (prompt.type === M.SELECT_CARD && main) {
        const index = prompt.selects.findIndex(r => r.code === decree && r.controller === prompt.player);
        assert.ok(index >= 0);
        return [request.candidates[index].uid];
      }
      if ([M.SELECT_TRIBUTE, M.SELECT_CARD].includes(prompt.type)) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_OPTION) return 0;
      if (prompt.type === M.SELECT_YESNO) return false;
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
      assert.ok(!messages.some(m => m.type === M.RETRY));
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    } finally { game.dispose(); }
  });

  // All fixtures are installed before Start. In particular neither tribute
  // nor normal summon is faked for the traps which inspect summon history.
  const deck = [{ id: 46986414 }];
  assert.equal(await game.initDecks(deck, deck, [], [], { startingPlayer: defending }), true);
  const add = (id, side, location, sequence = 0, position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code: id, controller: game.controllerForSide(side), location, sequence, position });
  if (tributeSummon) add(immune ? 10202894 : normal, turn, L.MZONE); // Winged Beast for Troposphere
  if (summon) add(code, turn, L.HAND, 0, P.FACEDOWN_DEFENSE);
  else add(code, turn, L.MZONE);
  if (defender) add(defender, defending, L.MZONE);
  [trap, ...others].forEach((id, i) => add(id, defending, L.SZONE, i, P.FACEDOWN_DEFENSE));
  if (protection === 'decree') add(decree, turn, L.SZONE, 1);
  extra.forEach(args => add(...args));
  assert.equal(await game.start(), true);
  if (!human && summon) {
    assert.equal(await game.summonMonster(game.playerHand.find(c => c.id === code).uid, 0), true);
  }
  await main?.(game);
  assert.equal(await game.changePhase(human ? 'end' : 'battle'), true);
  if (!human) assert.equal(await game.executeAttack(from, defender ? target : null), true);
  const all = type => messages.filter(m => m.type === type);
  const links = all(M.CHAINING).map(m => m.code);
  const offered = id => all(M.SELECT_CHAIN).some(m => m.player === game.controllerForSide(defending)
    && m.selects.some(ref => ref.code === id));
  return { game, turn, defending, code, all, links, offered };
}

for (const [trap, expected] of traps) {
  for (const protection of ['open', 'decree', 'immunity']) {
    for (const human of [true, false]) {
      const name = resources.metadata.get(trap).name;
      test(name + ' [' + trap + '] • ' + protection + ' • ' + (human ? 'human defense' : 'AI defense'), async t => {
        const { game, turn, defending, code, all, links, offered } = await duel(t, { trap, human, protection });
        const attack = game[turn + 'Monsters'][0], defender = game[defending + 'Monsters'][0];
        const back = game[defending + 'Spells'][0];
        const attackerLP = game[turn + 'LP'], defendingLP = game[defending + 'LP'];
        const battle = all(M.DAMAGE_STEP_START).length;
        assert.ok(offered(trap), 'The native engine must still offer the legal activation.');
        const useful = protection === 'open' || (protection === 'immunity' && [javelin, lumenize].includes(trap));
        assert.deepEqual(links, human || useful ? [trap] : []);
        assert.equal(all(M.CHAIN_DISABLED).length, Number(human && protection === 'decree'));
        const reset = expected.reset && protection !== 'decree';
        if ((!human && !useful) || reset) {
          assert.equal(back.id, trap);
          assert.equal(back.isSetFaceDown, true);
        } else {
          assert.equal(back, null);
          assert.ok(game[defending + 'Graveyard'].some(card => card.id === trap));
        }
        if (protection === 'open') {
          assert.equal(attackerLP, 8000 - (expected.burn ?? 0));
          assert.equal(defendingLP, 8000 + (expected.gain ?? 0) - (expected.damage ?? 0));
          assert.equal(battle, Number(Boolean(expected.damage)));
          assert.deepEqual(all(M.RECOVER).map(m => m.amount), expected.gain ? [expected.gain] : []);
          if (expected.destination) {
            assert.equal(attack, null);
            assert.ok(game[turn + expected.destination].some(card => card.id === code));
          } else {
            assert.equal(attack.id, code);
            assert.equal(attack.nativePosition, expected.position ?? P.FACEUP_ATTACK);
          }
          if (expected.boost) assert.equal(defender.currentAtk, expected.boost);
          if (expected.draw) assert.equal(game[defending + 'Hand'][0].id, 46986414);
          if (trap === wall) assert.equal(attack.currentAtk, 2200);
          return;
        }
        // Decree disables a resolving link. Immunity instead leaves the
        // Trap itself live, including independent recovery and ATK gain.
        assert.equal(battle, 1);
        const immune = protection === 'immunity';
        if (immune && trap === lumenize) {
          assert.equal(attack, null);
          assert.equal(defender.currentAtk, 2300);
          assert.equal(attackerLP, 7200);
          assert.equal(defendingLP, 8000);
          return;
        }
        const power = immune ? (trap === blast ? 2400 : 1500) : trap === blast ? 2500 : trap === spikes ? 1400 : 3000;
        const blocker = trap === wave ? 850 : trap === lumenize ? 800 : 0;
        const heal = immune && trap === javelin;
        assert.equal(attack.id, code);
        assert.equal(attack.currentAtk, power);
        assert.equal(attack.nativePosition, P.FACEUP_ATTACK);
        assert.equal(defender, null);
        assert.equal(attackerLP, 8000);
        assert.equal(defendingLP, 8000 - power + blocker + (heal ? power : 0));
        assert.deepEqual(all(M.RECOVER).map(m => m.amount), heal ? [power] : []);
      });
    }
  }
}

test('Widespread Ruin resolves a tie by destroying the attacking copy, including alternate artwork', async t => {
  const { game, links } = await duel(t, { trap: 77754945, extra: [[blue, 'player', L.MZONE, 1]], from: 1 });
  assert.deepEqual(links, [77754945]);
  assert.equal(game.playerMonsters[0].id, blue);
  assert.equal(game.playerMonsters[1], null);
  assert.equal(game.opponentLP, 8000);
});

test('Lumenize boosts the LIGHT monster under attack against a Trap-immune attacker', async t => {
  const { game, links } = await duel(t, { trap: lumenize, attacker: wildheart,
    extra: [[light, 'opponent', L.MZONE, 1]], target: 1 });
  assert.deepEqual(links, [lumenize]);
  assert.equal(game.opponentMonsters[0].currentAtk, 800);
  assert.equal(game.opponentMonsters[1].currentAtk, 2300);
  assert.equal(game.playerLP, 7200);
});

test('a set Royal Decree is not an active lock, even on the attacking side', async t => {
  const { game, links } = await duel(t, { trap: mirror, extra: [[decree, 'player', L.SZONE, 1, P.FACEDOWN_DEFENSE]] });
  assert.deepEqual(links, [mirror]);
  assert.equal(game.playerMonsters[0], null);
});

test('the AI respects its own face-up Royal Decree', async t => {
  const { game, links, offered } = await duel(t, { trap: mirror, extra: [[decree, 'opponent', L.SZONE, 1]] });
  assert.ok(offered(mirror));
  assert.deepEqual(links, []);
  assert.equal(game.opponentLP, 5000);
});

test('a destroyed Royal Decree no longer suppresses the response to the next attack', async t => {
  const mst = 5318639;
  const { game, links } = await duel(t, { trap: mirror, protection: 'decree',
    extra: [[mst, 'player', L.HAND, 0, P.FACEDOWN_DEFENSE]],
    async main(g) {
      assert.equal(await g.playSpellTrap(g.playerHand.find(c => c.id === mst).uid, 4), true);
      assert.ok(g.playerGraveyard.some(card => card.id === decree));
    }
  });
  assert.deepEqual(links, [mst, mirror]);
  assert.equal(game.playerMonsters[0], null);
});

test('Skill Drain applied before Wildheart removes its protection for the newly Summoned attack', async t => {
  const { game, links } = await duel(t, { trap: spikes, attacker: wildheart,
    extra: [[82732705, 'player', L.SZONE, 1]] });
  assert.deepEqual(links, [spikes]);
  assert.equal(game.playerLP, 7250);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.playerMonsters[0], null);
});

test('a Trap-immune attacker can still be stopped by Swift Scarecrow under Decree', async t => {
  const { game, links } = await duel(t, { trap: mirror, attacker: wildheart, protection: 'decree',
    extra: [[18964575, 'opponent', L.HAND, 0, P.FACEDOWN_DEFENSE]] });
  assert.deepEqual(links, [18964575]);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.opponentSpells[0].id, mirror);
});

for (const [attacker, trap, spare] of [
  [34408491, mirror, storming], // Beelze
  [55410871, mirror, storming], [55410872, mirror, storming], // Chaos MAX, both prints
  [50939127, mirror, sakuretsu], // Different Dimension Dragon can be destroyed by a targeting effect.
  [11443677, cylinder, javelin], // Blue-Eyes Tyrant Dragon
  [41589166, prison, javelin], // Tenkabito Shien
  [41517789, cylinder, javelin] // Star Eater while attacking
]) test('preserve ineffective Trap ' + trap + ' and use ' + spare + ' against ' + attacker, async t => {
  const { game, links, offered } = await duel(t, { trap, attacker, others: [spare] });
  assert.ok(offered(trap) && offered(spare));
  assert.deepEqual(links, [spare]);
  assert.equal(game.opponentLP, 8000);
  assert.equal(game.opponentSpells[0].id, trap);
});

test('no hidden code is needed to detect a lock and a disabled monster grants no printed protection', () => {
  const concealed = { isSetFaceDown: true, get nativeCode() { assert.fail('concealed'); } };
  const attacker = { id: wildheart, nativeStatus: 1024, effectNegated: true };
  const visible = { id: decree, nativeStatus: 1024 };
  const read = code => { assert.equal(code, decree); };
  assert.equal(nativeAttackDefenses(attacker, [concealed, { ...visible, effectNegated: true }], 1024, read).decree, false);
  const defense = nativeAttackDefenses(attacker, [concealed, visible], 1024, read);
  assert.equal(defense.trapsIneffective, false);
  assert.equal(defense.decree, true);
});

test('a tie preference cannot redirect any unrelated choice or hidden candidate', () => {
  const ref = { controller: 1, location: 4, sequence: 0, position: 1 };
  const own = { code: ruin, controller: 0, triggering_controller: 0, location: 8, triggering_location: 8, description: 0n };
  const ask = (change = {}, link = {}, hint = 502n, card = {}) => attackDefenseTarget({
    player: 0, min: 1, max: 1, selects: [{ ...ref, ...card }], ...change
  }, { attack: { defending: true, attackerSlot: ref }, chain: [{ ...own, ...link }], selectionHint: hint });
  assert.deepEqual(ask(), [0]);
  assert.equal(ask({ max: 2 }), null);
  assert.equal(ask({}, { code: mirror }), null);
  assert.equal(ask({}, { triggering_controller: 1 }), null);
  assert.equal(ask({}, {}, 514n), null);
  assert.equal(ask({}, {}, 502n, { position: 8 }), null);
});
