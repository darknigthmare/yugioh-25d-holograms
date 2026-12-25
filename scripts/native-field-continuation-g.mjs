import assert from 'node:assert/strict';
import {
  createNativeFieldScenarioRunner, perform, reachIdle, endTurn, enterBattle,
  battleAttack, leaveBattle, hasCode, requireChain, clone
} from './native-field-audit-harness.mjs';

const mst = 5318639, hole = 53129443, reborn = 83764718, book = 14087893;
const blue = 89631139, dark = 46986414, alex = 43096270, jerry = 23635815;
const events = (s, type) => s.messages.filter(m => m.type === s.C.OcgMessageType[type]);
const lp = s => {
  const result = s.duel.queryField();
  s.queries.push({ query: { field: true }, result: clone(result) });
  return result.players.map(p => p.lp);
};

export async function runNativeFieldContinuationG(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // Only initial zones are injected. The engine supplies the choices and outcomes.
  const branch = (field, label, description, exercise) =>
    run('continuation-g-' + field + '-' + label, [field], description, s => {
      const code = inputs.resources.canonicalCodeToSource?.get(field) ?? field;
      const { HAND: H, MZONE: M, SZONE: S, GRAVE: G, DECK: D, EXTRA: X, REMOVED: B } = s.C.OcgLocation;
      const add = (...rows) => rows.forEach(([id, zone = H, player = 0, sequence = 0, pos]) =>
        s.add(id, player, zone, sequence, pos));
      const play = (id = code, choices = {}) => perform(s, 'activate', id, choices);
      const activate = (choices = {}) => {
        s.baseDecks().start();
        const prompt = play(code, choices);
        requireChain(s, code);
        assert.equal(s.card(0, S, 5).code, code);
        return prompt;
      };
      const inZone = (id, zone, player = 0) => assert.ok(hasCode(s, player, zone, id),
        'Expected ' + id + ' in ' + player + '/' + zone);
      const stat = (player = 0, sequence = 0) => s.card(player, M, sequence);
      const atk = (value, player = 0, sequence = 0) => assert.equal(stat(player, sequence).attack, value);
      const turn = (choices = {}) => endTurn(s, choices);
      const fieldLinks = () => events(s, 'CHAINING').filter(m => m.code === code).length;
      add([field]);
      exercise({ s, code, H, M, S, G, D, X, B, add, activate, play, inZone, stat, atk, turn, fieldLinks });
    });

  await branch(575512, 'lost-circuit',
    'Removing Circuit on attack declaration prevents the later damage-step effect. Driver stays in hand.',
    ({ s, code, H, M, G, add, activate, inZone, turn }) => {
      add([49036338, M], [49036338], [blue, M, 1], [mst, H, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 49036338, { chainCodes: [mst], codes: [code] });
      inZone(code, G);
      inZone(49036338, G);
      inZone(49036338, H);
      const attack = s.messages.findIndex(m => m.type === s.C.OcgMessageType.ATTACK);
      const destruction = s.messages.findIndex(m => m.type === s.C.OcgMessageType.MOVE && m.card === code && m.to.location === G);
      const damage = s.messages.findIndex(m => m.type === s.C.OcgMessageType.DAMAGE_STEP_START);
      assert.ok(attack >= 0 && destruction > attack && damage > destruction);
      assert.deepEqual(lp(s), [7500, 8000]);
    });

  await branch(2819435, 'search-lock-persists',
    'The Normal Monster search prevents an Effect Monster Summon even after Pacifis leaves the field.',
    ({ s, code, H, G, D, add, activate, play, inZone }) => {
      add([jerry], [45894482], [34302287, D], [mst]);
      assert.ok(activate().special_summons.some(c => c.code === 45894482));
      perform(s, 'summon', jerry);
      inZone(34302287, H);
      const p = play(mst, { codes: [code] });
      inZone(code, G);
      assert.ok(!p.special_summons.some(c => c.code === 45894482));
    });

  await branch(5050644, 'battle-loss',
    'Jasmine loses to a stronger attacker and Garden heals its controller after the battle damage.',
    ({ s, M, G, add, activate, inZone, turn, fieldLinks }) => {
      add([96789758, M], [blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 96789758);
      inZone(96789758, G);
      assert.deepEqual(lp(s), [6100, 8000]);
      assert.equal(fieldLinks(), 2);
    });

  await branch(7293697, 'toon-evasion',
    'A Toon evades the first Dark Hole. The same name cannot evade a second Dark Hole that turn.',
    ({ s, M, G, B, add, activate, play, inZone }) => {
      add([42386471, M], [blue, M, 1], [hole], [hole]);
      activate();
      play(hole);
      inZone(42386471, M);
      inZone(blue, G, 1);
      assert.ok(events(s, 'MOVE').some(m => m.card === 42386471 && m.to.location === B));
      play(hole);
      inZone(42386471, G);
      assert.equal(events(s, 'MOVE').filter(m => m.card === 42386471 && m.to.location === B).length, 1);
    });

  await branch(12644061, 'rainbow-attack',
    'An Ultimate Crystal attacker suppresses the battle protection of Marshmallon.',
    ({ s, M, G, add, activate, inZone, turn }) => {
      add([79856792, M], [31305911, M, 1]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, 79856792, 31305911);
      inZone(31305911, G, 1);
      assert.deepEqual(lp(s), [8000, 4300]);
    });

  await branch(14289852, 'rock-trigger',
    'The Rock sent instead of battle destruction triggers its own revival after damage calculation.',
    ({ s, M, D, add, activate, inZone, turn }) => {
      add([jerry, M], [87347365, D], [blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, jerry);
      inZone(jerry, M);
      inZone(87347365, M);
      assert.deepEqual(lp(s), [6750, 8000]);
    });

  await branch(15854426, 'once-per-turn',
    'Two separate WIND returns in one turn allow only the first recruitment.',
    ({ s, H, M, S, D, add, activate, play, inZone, fieldLinks }) => {
      add([76812113, M], [76812113, M, 0, 1], [82199284, D], [82199284, D], [94192409, S, 0, 0, 8], [94192409, S, 0, 1, 8]);
      activate();
      play(94192409, { codes: [76812113, 82199284] });
      play(94192409, { codes: [76812113] });
      inZone(82199284, M);
      inZone(82199284, D);
      assert.equal(fieldLinks(), 2);
      assert.equal(s.location(0, H).length, 2);
    });

  await branch(17621695, 'two-counters',
    'Two Flip Summons supply two E.C. Counters, both removed for 1800 damage during the End Phase.',
    ({ s, M, S, add, activate, turn }) => {
      add([29570824], [blue, M, 0, 0, 8], [jerry, M, 0, 1, 8]);
      const prompt = activate();
      const scale = prompt.activates.findIndex(c => c.code === 29570824 && c.description === 1160n);
      assert.ok(scale >= 0);
      s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_ACTIVATE, index: scale });
      for (const id of [blue, jerry]) {
        const index = reachIdle(s).pos_changes.findIndex(c => c.code === id);
        assert.ok(index >= 0);
        s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_POS_CHANGE, index });
      }
      reachIdle(s);
      assert.deepEqual(Object.values(s.card(0, S).counters), [2]);
      turn();
      assert.deepEqual(lp(s), [8000, 6200]);
      assert.deepEqual(Object.values(s.card(0, S).counters ?? {}), []);
    });

  await branch(19814508, 'second-special',
    'A second U.A. revival this turn leaves all previously applied bonuses unchanged and receives no new bonus.',
    ({ M, S, G, add, activate, play, atk }) => {
      add([72491806, G], [72491806, G], [reborn], [59919307, S, 0, 0, 8], [jerry, M]);
      activate();
      play(reborn);
      atk(2250);
      play(59919307);
      atk(2250);
      atk(1700, 0, 1);
      atk(1200, 0, 2);
    });

  await branch(23213239, 'wipe-interrupted',
    'The opponent destroys the Field in response to its ignition. All three cards paid as cost remain banished and the monsters survive.',
    ({ s, code, M, S, G, B, add, activate, play, inZone }) => {
      add([15083304, G], [25140659, G], [57433966, G], [blue, M, 1], [jerry, M], [mst, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [mst], select: p => p.player ? [code] : undefined });
      inZone(code, G);
      inZone(jerry, M);
      inZone(blue, M, 1);
      const paid = s.location(0, B);
      assert.equal(paid.length, 3);
      assert.ok(paid.every(card => card.reason & 0x80));
      assert.equal(events(s, 'CHAINING').find(m => m.code === mst).chain_size, 2);
    });

  await branch(26232916, 'battle-protection',
    'A Ninja avoids battle destruction by banishing another Ninja from the GY. The controller still takes the damage.',
    ({ s, M, G, B, add, activate, inZone, turn }) => {
      add([95027497, M], [4041838, G], [blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 95027497);
      inZone(95027497, M);
      inZone(4041838, B);
      assert.deepEqual(lp(s), [6800, 8000]);
    });

  await branch(27813661, 'bounce-before-destruction',
    'Returning the targeted monster to the hand in response prevents the conditional Odd-Eyes search.',
    ({ code, H, M, S, G, D, add, activate, play, inZone }) => {
      add([jerry, M], [16178681, D], [94192409, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [94192409], codes: [jerry] });
      inZone(jerry, H);
      inZone(16178681, D);
      inZone(94192409, G, 1);
    });

  await branch(29650040, 'third-mode',
    'Three different odd Solfachord Scales enable destruction of the opposing monster.',
    ({ M, G, add, activate, play, inZone, fieldLinks }) => {
      add([27993919, M], [54100561, M, 0, 1], [92610868, M, 0, 2], [blue, M, 1]);
      activate();
      play();
      inZone(blue, G, 1);
      assert.equal(fieldLinks(), 2);
    });

  await branch(32391631, 'must-attack',
    'A monster able to attack blocks both exits from the Battle Phase until it attacks.',
    ({ s, M, add, activate, inZone, turn }) => {
      add([jerry, M, 1]);
      activate();
      turn();
      const p = enterBattle(s);
      assert.equal(p.to_m2, false);
      assert.equal(p.to_ep, false);
      assert.equal(battleAttack(s, jerry).to_m2, true);
      leaveBattle(s);
      turn();
      inZone(jerry, M, 1);
    });

  await branch(34572613, 'banished-count-loss',
    'Returning a banished Myutant to the GY immediately removes its contribution to the ATK bonus.',
    ({ M, G, B, add, activate, play, inZone, atk }) => {
      add([8200556, M], [8200556, B], [62201847, B], [48976825]);
      activate({ yes: false });
      const base = inputs.resources.cards.get(8200556).attack;
      atk(base + 200);
      play(48976825, { codes: [62201847] });
      atk(base + 100);
      inZone(62201847, G);
      inZone(8200556, B);
    });

  await branch(35550352, 'trap-from-deck',
    'Two Vanquish Soul monsters enable setting Snow Devil directly from the Deck at the End Phase.',
    ({ s, code, M, S, D, add, activate, inZone, turn, fieldLinks }) => {
      add([29302858, M], [29280200, M, 0, 1], [60883493, D]);
      activate();
      turn({ chainCodes: [code] });
      inZone(60883493, S);
      assert.ok(s.card(0, S).position & 8);
      assert.equal(fieldLinks(), 2);
    });

  await branch(38057522, 'defense-changes',
    'Book of Moon hides the qualifying Spellcaster before the first monster effect resolves. The opposing Stratos search succeeds.',
    ({ s, H, M, S, D, add, activate, inZone, stat, turn }) => {
      add([74364659, M], [40044918, H, 1], [21844576, D, 1], [book, S, 0, 0, 8]);
      activate();
      turn();
      perform(s, 'summon', 40044918, { chainCodes: [book], codes: [74364659, 21844576] });
      assert.equal(stat().position, 8);
      assert.equal(events(s, 'CHAINING').find(m => m.code === book).chain_size, 2);
      inZone(21844576, H, 1);
    });

  await branch(39910367, 'substitute-counter',
    'The Citadel pays for a draw by Royal Magical Library while preserving the three counters on the Library.',
    ({ s, H, M, S, add, activate, play, inZone, stat }) => {
      add([70791313, M], [46130346], [46130346], [46130346]);
      activate();
      play(46130346);
      play(46130346);
      play(46130346);
      assert.equal(s.card(0, S, 5).counters[1], 3);
      play(70791313);
      inZone(dark, H);
      assert.equal(stat().counters[1], 3);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters ?? {}), []);
    });

  await branch(43236494, 'mutual-damage',
    'Battle damage is halved for both sides, first in an attack on a stronger monster and then a direct attack.',
    ({ s, M, add, activate, turn }) => {
      add([blue, M], [jerry, M, 1], [blue, M, 1, 1], [alex, M, 1, 2]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, jerry, blue);
      assert.deepEqual(lp(s), [8000, 7375]);
      battleAttack(s, blue, blue);
      battleAttack(s, alex);
      assert.deepEqual(lp(s), [7000, 7375]);
      assert.equal(s.location(0, M).length, 0);
    });

  await branch(46273941, 'ritual-from-grave',
    'The Field Ritual Summons Nekhbet from the GY and the optional Equip step can be declined.',
    ({ s, code, M, S, G, D, add, activate, play, inZone }) => {
      add([100458005, G], [blue, D]);
      activate();
      play(code, { yes: false });
      inZone(100458005, M);
      inZone(dark, G);
      assert.equal(s.location(0, S).length, 1);
    });

  await branch(48179391, 'destruction-reset',
    'The Seal survives the first destruction attempt on each side of the turn boundary and falls to the second attempt that turn.',
    ({ code, H, S, G, add, activate, play, inZone, turn }) => {
      add([mst], [mst, H, 1], [mst, H, 1]);
      activate();
      play(mst);
      inZone(code, S);
      turn();
      play(mst);
      inZone(code, S);
      play(mst);
      inZone(code, G);
    });

  await branch(51669847, 'power-patron-reveal',
    'Reveal Nerva in the Extra Deck and banish a hand card face-down to search Nervedo and immediately reduce opposing ATK.',
    ({ s, code, H, M, D, X, B, add, activate, play, inZone, atk }) => {
      add([53589300, X], [17473466, D], [jerry], [blue, M, 1]);
      activate();
      play(code, { option: 0 });
      inZone(17473466, H);
      inZone(jerry, B);
      assert.ok(s.card(0, B).position & 8);
      atk(2900, 1);
    });

  await branch(53819808, 'counter-stack',
    'Normal and Special Summons of different Six Samurai on the same turn accumulate independent counters. Removing the Temple restores ATK.',
    ({ s, code, M, S, G, add, activate, play, atk }) => {
      add([27782503], [31904181, G], [reborn], [mst], [blue, M, 1]);
      activate();
      perform(s, 'summon', 27782503);
      atk(2900, 1);
      play(reborn);
      atk(2800, 1);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [2]);
      play(mst, { codes: [code] });
      atk(3000, 1);
    });

  await branch(56433456, 'attacking-fairy',
    'The opposing Fairy attacks into a stronger monster and is destroyed, but its controller takes no damage. An attacking Dragon still inflicts ordinary damage.',
    ({ s, M, G, add, activate, inZone, turn }) => {
      add([blue, M], [12493482, M, 1], [blue, M, 1, 1], [jerry, M, 0, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, 12493482, blue);
      inZone(12493482, G, 1);
      battleAttack(s, blue, jerry);
      assert.deepEqual(lp(s), [6750, 8000]);
    });

  await branch(58924378, 'repeat-attack',
    'Cyber Twin Dragon attacks two Watt monsters and its ATK penalty accumulates after each damage calculation.',
    ({ s, M, add, activate, atk, turn }) => {
      add([402568, M], [402568, M, 0, 1], [74157028, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, 74157028, 402568);
      atk(1800, 1);
      battleAttack(s, 74157028, 402568);
      atk(800, 1);
      assert.deepEqual(lp(s), [5800, 8000]);
    });

  await branch(60448701, 'self-destruction',
    'Dark Hole played by the Reptile controller does not trigger retaliation against the opposing Set Spell.',
    ({ M, S, G, add, activate, play, inZone, fieldLinks }) => {
      add([42303365, M], [hole], [mst, S, 1, 0, 8]);
      activate();
      play(hole);
      inZone(42303365, G);
      inZone(mst, S, 1);
      assert.equal(fieldLinks(), 1);
    });

  await branch(62188962, 'interrupted-vampire',
    'The opponent removes Vampire Kingdom when its destruction trigger activates. The Vampire stays in hand and the intended victim survives.',
    ({ code, H, M, G, add, activate, play, inZone, turn, fieldLinks }) => {
      add([34250214], [blue, M, 1], [81439173, H, 1], [mst, H, 1]);
      activate();
      turn();
      play(81439173, {
        chainSelect: p => {
          const index = p.selects.findIndex(c => c.code === mst);
          return index >= 0 && fieldLinks() > 1 ? index : null;
        },
        select: p => p.player === 0 ? [blue] : p.selects.some(c => c.code === code) ? [code] : undefined
      });
      inZone(blue, M, 1);
      inZone(code, G);
      inZone(34250214, H);
      assert.equal(fieldLinks(), 2);
    });

  await branch(63492244, 'lock-expiry',
    'The opponent can activate the locked Set card during the End Phase instead of returning it to hand.',
    ({ s, code, S, G, add, activate, play, inZone, turn }) => {
      add([mst, S, 1, 0, 8], [44095762, S, 0, 0, 8]);
      activate();
      play();
      turn({ chainCodes: [mst], codes: [44095762] });
      const chain = s.messages.findIndex(m => m.type === s.C.OcgMessageType.CHAINING && m.code === mst);
      assert.ok(chain > 0);
      assert.equal(s.messages.slice(0, chain).findLast(m => m.type === s.C.OcgMessageType.NEW_PHASE).phase,
        s.C.OcgPhase.END);
      inZone(mst, G, 1);
      inZone(44095762, G);
      inZone(code, S);
    });

  await branch(65959844, 'ordinary-first',
    'A conventional Normal Summon followed by a Level 8 Gemini without Tributes uses both allowances. The Gemini cannot be Normal Summoned again.',
    ({ s, M, G, add, activate, inZone }) => {
      add([44088292], [jerry]);
      activate();
      perform(s, 'summon', jerry);
      const p = perform(s, 'summon', 44088292);
      assert.equal(p.summons.length, 0);
      inZone(jerry, M);
      inZone(44088292, M);
      assert.equal(s.location(0, G).length, 0);
    });

  await branch(67331360, 'attack-ends',
    'Doll House attaches Grandpa Demetto to Princess Cologne on an attack and ends the Battle Phase before damage.',
    ({ s, code, M, add, activate, turn }) => {
      add([75574498, M], [44190146, M, 0, 1], [blue, M, 1]);
      activate();
      turn();
      const b = enterBattle(s);
      const index = b.attacks.findIndex(c => c.code === blue);
      assert.ok(index >= 0);
      s.respond({ type: s.C.OcgResponseType.SELECT_BATTLECMD, action: s.C.SelectBattleCMDAction.SELECT_BATTLE, index });
      reachIdle(s, { chainCodes: [code], codes: [75574498, 44190146] });
      assert.deepEqual(s.card(0, M, 0, s.C.OcgQueryFlags.OVERLAY_CARD).overlayCards, [44190146]);
      assert.deepEqual(lp(s), [8000, 8000]);
    });

  await branch(69296555, 'type-change',
    'A new Dragon loses attack permission once DNA Surgery changes it to the Warrior Type declared by Array.',
    ({ s, H, M, S, add, activate, play, stat, turn }) => {
      add([alex, H, 1], [74701381, S, 1, 0, 8], [blue, M, 1]);
      activate();
      turn();
      perform(s, 'summon', alex);
      play(74701381);
      assert.equal(Number(stat(1, 1).race), 1);
      const b = enterBattle(s);
      assert.deepEqual(b.attacks.map(c => c.code), [blue]);
    });

  await branch(70422863, 'decline-negation',
    'A declined attack-negation leaves the Tellarknight in hand. The boosted Xyz ties Blue-Eyes and its materials go to the GY.',
    ({ s, H, M, G, X, add, activate, inZone, atk, turn }) => {
      add([75878039, M], [2273734, M, 0, 1], [64414267, X], [38667773], [blue, M, 1]);
      activate();
      perform(s, 'special', 64414267);
      atk(3000);
      turn();
      enterBattle(s);
      battleAttack(s, blue, 64414267, { yes: false });
      assert.ok(s.decisions.some(({ prompt, response }) => prompt.type === s.C.OcgMessageType.SELECT_EFFECTYN
        && prompt.code === 70422863 && response.yes === false));
      inZone(38667773, H);
      inZone(64414267, G);
      inZone(blue, G, 1);
      inZone(2273734, G);
    });

  await branch(74733322, 'extra-deck-exception',
    'Declaring an Artmage monster prohibits an unrelated hand summon but allows Link Spider from the Extra Deck.',
    ({ s, code, H, M, G, D, X, add, activate, play, inZone }) => {
      add([mst], [34541940, D], [45894482], [jerry, M], [98978921, X]);
      assert.ok(activate().special_summons.some(c => c.code === 45894482));
      const p = play(code, {
        respond: p => p.type === s.C.OcgMessageType.ANNOUNCE_CARD
          ? { type: s.C.OcgResponseType.ANNOUNCE_CARD, card: 34541940 }
          : null
      });
      assert.ok(!p.special_summons.some(c => c.code === 45894482));
      perform(s, 'special', 98978921);
      inZone(98978921, M);
      inZone(34541940, H);
      inZone(mst, G);
    });

  await branch(76136345, 'damage-lock',
    'Removing Switchyard after summoning Pegasus does not restore the ability to inflict battle damage that turn.',
    ({ s, code, M, G, D, add, activate, play, inZone, stat, turn }) => {
      add([52481437], [88875132, M], [88875132, D], [mst]);
      activate();
      turn();
      turn();
      play(52481437, { chainCodes: [code], codes: [88875132] });
      assert.equal(stat(0, 2).level, 10);
      play(mst, { codes: [code] });
      enterBattle(s);
      battleAttack(s, 88875132);
      assert.deepEqual(lp(s), [8000, 8000]);
      inZone(code, G);
    });

  await branch(77584012, 'copy-ignition',
    'Copying Aroma Garden grants an LP recovery ignition. The temporary stat boost outlives the copied effect.',
    ({ s, code, M, S, G, add, activate, play, inZone, atk, turn }) => {
      add([5050644, G], [96789758, M], [blue, M, 0, 1]);
      activate();
      play();
      play();
      assert.deepEqual(lp(s), [8500, 8000]);
      turn();
      inZone(code, S);
      atk(3500, 0, 1);
      turn();
      atk(3000, 0, 1);
    });

  await branch(80921533, 'opposing-payment',
    'The non-owner activates Mausoleum during their own Main Phase. Only their LP are paid and their Normal Summon is spent.',
    ({ s, H, M, add, activate, play, inZone, turn }) => {
      add([blue, H, 1], [jerry, H, 1]);
      activate();
      turn();
      const p = play();
      assert.deepEqual(lp(s), [8000, 6000]);
      inZone(blue, M, 1);
      inZone(jerry, H, 1);
      assert.equal(p.summons.length, 0);
    });

  await branch(84171830, 'extra-deck-check',
    'A single card in the Monarch controller’s Extra Deck allows the opposing Link Summon despite a genuine Tribute Summon.',
    ({ s, M, G, X, add, activate, play, inZone, turn }) => {
      add([23064604], [jerry, M], [jerry, M, 1], [98978921, X], [98978921, X, 1]);
      activate();
      play();
      perform(s, 'summon', 23064604);
      inZone(jerry, G);
      turn();
      perform(s, 'special', 98978921);
      inZone(98978921, M, 1);
      inZone(23064604, M);
    });

  await branch(87624166, 'multiple-attackers',
    'Two attackers are destroyed together at the end of the Battle Phase while the monster that stayed back survives.',
    ({ s, M, G, add, activate, inZone, turn }) => {
      add([alex, M, 1], [jerry, M, 1, 1], [blue, M, 1, 2]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, alex);
      battleAttack(s, jerry);
      inZone(alex, M, 1);
      leaveBattle(s);
      inZone(alex, G, 1);
      inZone(jerry, G, 1);
      inZone(blue, M, 1);
    });

  await branch(90173539, 'damage-only',
    'Capoeiraptor overcomes a 1900 ATK Dragon with the damage-calculation-only boost and returns to 1800 ATK.',
    ({ s, M, G, add, activate, inZone, atk, turn }) => {
      add([29996433, M], [11091375, M, 1]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, 29996433, 11091375);
      inZone(11091375, G, 1);
      atk(1800);
      assert.deepEqual(lp(s), [8000, 7900]);
    });

  await branch(91880660, 'nine-excavated',
    'Excavating nine cards enables an End Phase shuffle of the opponent’s entire field and Graveyard.',
    ({ s, code, M, S, G, D, add, activate, play, turn, fieldLinks }) => {
      add(...[alex, jerry, 13039848, 76812113, 15025844].map((id, i) => [id, M, 1, i]),
        ...[44095762, 62279055, 14315573, 56120475].map((id, i) => [id, S, 1, i, 8]),
        [blue, G, 1], ...[jerry, alex, 11091375, 76812113, 15025844, 12493482, 32274490, 70781052].map(id => [id, D]));
      activate();
      play(code, {
        respond: p => p.type === s.C.OcgMessageType.ANNOUNCE_NUMBER
          ? { type: s.C.OcgResponseType.ANNOUNCE_NUMBER, value: 8 }
          : null
      });
      assert.equal(events(s, 'CONFIRM_DECKTOP').at(-1).cards.length, 9);
      turn({ chainCodes: [code] });
      assert.equal(fieldLinks(), 3);
      assert.equal(s.location(1, M).length, 0);
      assert.equal(s.location(1, S).length, 0);
      assert.equal(s.location(1, G).length, 0);
      assert.equal(s.location(1, D).length, 11);
    });

  await branch(93360904, 'non-destruction',
    'Compulsory Evacuation Device returns a face-up monster to hand and still triggers the Deck summon despite no destruction.',
    ({ code, H, M, S, D, add, activate, play, inZone, turn, fieldLinks }) => {
      add([jerry, M], [4215180, D], [94192409, S, 1, 0, 8]);
      activate();
      turn();
      play(94192409, { codes: [jerry, 4215180], effectYes: p => p.code === code });
      inZone(jerry, H);
      inZone(4215180, M);
      assert.equal(fieldLinks(), 2);
    });

  await branch(95856586, 'response-protection',
    'MST can respond to a normal Spell but must wait until Book of Moon resolves when it targets the owner’s Xyz Monster.',
    ({ s, M, S, add, activate, play, inZone, stat }) => {
      add([84013237, M], [book], [46130346], [mst, S, 1, 0, 8]);
      activate();
      const response = m => m.type === s.C.OcgMessageType.SELECT_CHAIN && m.selects.some(c => c.code === mst);
      const checkResponse = (spell, allowed) => {
        const start = s.messages.findLastIndex(m => m.type === s.C.OcgMessageType.CHAINING && m.code === spell);
        assert.ok(start > 0);
        const messages = s.messages.slice(start);
        const resolving = messages.findIndex(m => m.type === s.C.OcgMessageType.CHAIN_SOLVING);
        const end = messages.findIndex(m => m.type === s.C.OcgMessageType.CHAIN_END);
        assert.ok(resolving > 0 && end > resolving);
        assert.equal(messages.slice(0, resolving).some(response), allowed);
        assert.ok(messages.slice(end + 1).some(response));
      };
      play(46130346);
      checkResponse(46130346, true);
      play(book, { codes: [84013237] });
      checkResponse(book, false);
      inZone(mst, S, 1);
      assert.equal(stat().position, 8);
    });
  return scenarios;
}
