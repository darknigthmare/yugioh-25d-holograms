import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createNativeFieldScenarioRunner, perform, reachIdle, endTurn, enterBattle,
  battleAttack, leaveBattle, hasCode, requireChain, clone, json
} from './native-field-audit-harness.mjs';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';

import { runNativeFieldContinuationC } from './native-field-continuation-c.mjs';
const baseline = new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url);
const mst = 5318639, hole = 53129443, reborn = 83764718, book = 14087893;
const blue = 89631139, dark = 46986414, alex = 43096270, jerry = 23635815;
const events = (s, type) => s.messages.filter(m => m.type === s.C.OcgMessageType[type]);
const lp = s => {
  const result = s.duel.queryField();
  s.queries.push({ query: { field: true }, result: clone(result) });
  return result.players.map(p => p.lp);
};

export async function runNativeFieldContinuationE(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // The fixtures end at Start. All movements, prompts and outcomes are native.
  const branch = (field, label, description, exercise, fixtureOptions) =>
    run('continuation-e-' + field + '-' + label, [field], description, s => {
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
      const offered = (prompt, expected, id = code) => assert.equal(prompt.activates.some(c => c.code === id), expected);
      add([field]);
      exercise({ s, code, H, M, S, G, D, X, B, add, activate, play, inZone, stat, atk, turn, fieldLinks, offered });
    }, fixtureOptions);

  // Every combat case uses actual command prompts. Query damage and both
  // destinations so a mirrored stat adjustment alone cannot satisfy a case.
  const battle = (field, label, description, attacker, defender, damage, survives, position = 1, choices = {}) =>
    branch(field, label, description, ({ s, M, G, add, activate, inZone, turn }) => {
      add([attacker, M, 1], [defender, M, 0, 0, position]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, attacker, defender, choices);
      assert.deepEqual(lp(s), damage.map(d => 8000 - d));
      inZone(attacker, survives[1] ? M : G, 1);
      inZone(defender, survives[0] ? M : G);
    });

  // The previous attribute/race scenarios only queried continuous stats.
  // Here a real battle is won, tied or lost as the result of those stats.
  await battle(45778932, 'wind-defense',
    'Harpie Lady drops to 1000 DEF. Binding Chain ties instead of losing LP.',
    8058240, 76812113, [0, 0], [true, true], 4);
  await battle(50913601, 'thunder-battle',
    'Thunder Dragon gains 200 ATK, enough to beat a 1700 attacker.',
    75953262, 31786629, [0, 100], [true, false]);
  await battle(56594520, 'earth-floor',
    'An EARTH monster gains 500 ATK, defeating Alexandrite Dragon.',
    alex, jerry, [0, 250], [true, false]);
  await battle(59197169, 'fairy-battle',
    'A Fairy attacker loses 200 ATK and falls to a Warrior.',
    12493482, 75953262, [0, 100], [true, false]);
  await battle(81777047, 'light-defense',
    'The LIGHT defense penalty lowers Alexandrite Dragon to 0 DEF. A 300 ATK attacker destroys it.',
    32274490, alex, [0, 0], [false, true], 4);
  await battle(82999629, 'water-attack',
    'A WATER attacker crosses the 1000 ATK threshold and destroys Avian.',
    68638985, 21844576, [200, 0], [false, true]);
  await battle(86318356, 'warrior-battle',
    'A Warrior ties a 1900 ATK Dragon, destroying both.',
    11091375, 75953262, [0, 0], [false, false]);
  await battle(87430998, 'insect-battle',
    'An Insect defeats a 2000 ATK Dragon through the forest bonus.',
    alex, 35052053, [0, 100], [true, false]);
  await battle(81380218, 'hidden-defense',
    'The newly revealed defender gains 500 DEF, inflicting 500 damage to the attacker.',
    43096270, 13039848, [0, 500], [true, true], 8);
  await battle(81231742, 'opposing-turn-battle',
    'Dark Magician survives in Defense Position and reflects damage with its opposing turn bonus.',
    2964201, dark, [0, 200], [true, true], 4);
  await battle(50433147, 'protect-in-combat',
    'A Nordic survives losing a battle but its controller still takes damage.',
    blue, 27024795, [1500, 0], [true, true]);
  await battle(53527835, 'no-defender-bonus',
    'Diamond Dude does not gain the attacking-only boost when attacked.',
    alex, 13093792, [600, 0], [false, true]);
  await battle(63035430, 'hero-defends',
    'An attacked Elemental HERO gets no damage calculation bonus.',
    jerry, 21844576, [750, 0], [false, true]);
  await battle(62188962, 'zombie-battle',
    'Skull Servant destroys an otherwise stronger Plant during damage calculation.',
    11747708, 32274490, [0, 400], [true, false]);
  await battle(73787254, 'x-saber-defense',
    'Level 4 X-Saber falls to 700 DEF and loses against 800 ATK Mystical Elf.',
    15025844, 23115241, [0, 0], [false, true], 4);
  await battle(92481084, 'defense-reflection',
    'An attack into a stronger defender converts even small reflected damage to 1000.',
    11091375, 15025844, [0, 1000], [true, true], 4);
  await battle(65589010, 'mutual-loss',
    'The post-calculation trigger destroys the stronger battling monster as well.',
    blue, 60303688, [1500, 0], [false, false]);
  await battle(75782277, 'non-harpie',
    'A Winged Beast outside the Harpie family wins combat with the passive bonus.',
    10202894, 75953262, [50, 0], [false, true]);
  await battle(92223430, 'winged-beast-combat',
    'WIND Winged Beast gains 300 ATK, equalling a 1600 ATK Warrior.',
    76812113, 16899564, [0, 0], [false, false]);
  await battle(86643777, 'insect-owner',
    'Only the controller benefits when two Insect Knights battle.',
    35052053, 35052053, [0, 300], [true, false]);
  await battle(67831115, 'flip-battle',
    'A FLIP monster lost in battle sends its attacker to the GY as well.',
    blue, 54652250, [2550, 0], [false, false]);
  await battle(54250060, 'warrior-owner',
    'Two Warriors with equal printed ATK battle. Only the owner gains the boost.',
    75953262, 75953262, [0, 300], [true, false]);
  await battle(46552140, 'rock-defense',
    'The Rock DEF boost prevents battle destruction and inflicts reflected damage.',
    2964201, 13039848, [0, 300], [true, true], 4);
  await battle(71817640, 'dracoslayer-strength',
    'A Dracoslayer defeats a normally stronger LIGHT Dragon in combat.',
    alex, 75195825, [0, 250], [true, false]);
  await battle(76473843, 'majespecter-defense',
    'The Majespecter defense bonus prevents destruction and inflicts LP loss.',
    11091375, 5506791, [0, 200], [true, true], 4);
  await battle(79555535, 'igknight-defense',
    'An Igknight survives in Defense and reflects damage via the passive bonus.',
    2964201, 24131534, [0, 100], [true, true], 4);
  await battle(55553602, 'single-type',
    'A single monster Type counts itself and ties a stronger attacker.',
    11091375, 75953262, [0, 0], [false, false]);
  await battle(61654098, 'chalice-revival',
    'The defeated World Chalice returns from its GY in a real damage step.',
    11091375, 95511642, [1600, 0], [true, true]);
  await battle(60946968, 'alien-defense',
    'During damage calculation a 1000 ATK attacker falls below the Alien defender’s 800 DEF.',
    21844576, 97127906, [0, 100], [true, true], 4);
  await battle(46500985, 'metalfoes-battle',
    'A Normal Metalfoes wins combat without any Scale in play.',
    alex, 33256280, [0, 200], [true, false]);
  await battle(60884672, 'springans-opposing',
    'An opposing Springans Xyz receives the bilateral 1000 attack bonus.',
    62941499, dark, [100, 0], [false, true]);
  await battle(99795159, 'ghost-attacks',
    'Ghostrick attackers deal full damage when the opponent controls a face-up monster.',
    80885284, 32274490, [100, 0], [false, true]);

  await branch(45383307, 'non-triamid-recovery',
    'Summoning an unrelated Rock gives LP but does not grant a draw or discard.',
    ({ s, add, activate }) => {
      add([13039848]);
      activate();
      perform(s, 'summon', 13039848);
      assert.deepEqual(lp(s), [8500, 8000]);
      assert.equal(events(s, 'DRAW').length, 0);
    });

  await branch(45943516, 'non-warrior',
    'A non-Warrior prevents the Battle Phase summon. The Warrior in hand stays put.',
    ({ s, H, M, add, activate, inZone, turn, fieldLinks }) => {
      add([blue, M], [83286340]);
      activate();
      turn();
      enterBattle(s);
      inZone(83286340, H);
      assert.equal(fieldLinks(), 1);
    });

  await branch(47870325, 'keep-spell',
    'Keeping the recovered Spell doubles the actual incoming battle damage.',
    ({ s, H, M, G, add, activate, inZone, turn }) => {
      add([reborn, G], [jerry, M], [blue, M, 1]);
      activate({ codes: [reborn] });
      turn();
      enterBattle(s);
      battleAttack(s, blue, jerry, {
        respond: p => p.type === s.C.OcgMessageType.SELECT_YESNO
          ? { type: s.C.OcgResponseType.SELECT_YESNO, yes: p.description !== 50195673907203n }
          : null
      });
      inZone(reborn, H);
      assert.deepEqual(lp(s), [5500, 8000]);
    });

  await branch(48015771, 'one-counter',
    'A single Special Summon grants one counter but no early destruction protection.',
    ({ s, code, S, G, add, activate, play, inZone }) => {
      add([45894482], [mst]);
      activate();
      perform(s, 'special', 45894482);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [1]);
      play(mst);
      inZone(code, G);
    });

  await branch(48179391, 'lowest-target',
    'The opposing attacker cannot target the lowest ATK monster under the Seal.',
    ({ s, code, M, G, add, activate, inZone, turn }) => {
      add([jerry, M], [dark, M, 0, 1], [blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, dark);
      inZone(jerry, M);
      inZone(dark, G);
      assert.equal(events(s, 'SELECT_CARD').flatMap(p => p.selects).some(c => c.code === jerry), false);
    });

  await branch(50005218, 'no-archetype',
    'Excavating three non-archetype cards leaves the targeted monster on the field.',
    ({ s, code, M, D, add, activate, play, inZone, fieldLinks }) => {
      add([blue, M], [jerry, D], [alex, D]);
      activate();
      play(code, { codes: [blue] });
      inZone(blue, M);
      assert.equal(s.location(0, D).length, 3);
      assert.equal(fieldLinks(), 2);
    });

  await branch(50186558, 'destruction-substitute',
    'A Normal Monster from Deck replaces destruction of exactly one Dragon.',
    ({ M, G, add, activate, play, inZone }) => {
      add([blue, M], [hole]);
      activate();
      play(hole);
      inZone(blue, M);
      inZone(dark, G);
    });

  await branch(52518793, 'discard-replacement',
    'Discard a second copy to protect the Field against destruction.',
    ({ s, code, H, S, G, add, activate, play, inZone }) => {
      add([code], [mst]);
      activate();
      play(mst);
      inZone(code, S);
      inZone(code, G);
      assert.equal(s.location(0, H).length, 0);
    });

  await branch(53039326, 'pay-maintenance',
    'Reveal Iron Core to preserve the Field during the End Phase.',
    ({ s, code, H, S, add, activate, inZone, turn }) => {
      add([36623431]);
      activate();
      turn();
      inZone(code, S);
      inZone(36623431, H);
      assert.ok(events(s, 'CONFIRM_CARDS').length);
    });

  await branch(53639887, 'summon-continuous',
    'An opposing Normal Summon releases the stored Snake-Eye and applies the FIRE boost.',
    ({ s, H, M, S, D, add, activate, inZone, atk, turn }) => {
      add([9674034, D], [jerry, H, 1]);
      activate();
      inZone(9674034, S);
      turn();
      perform(s, 'summon', jerry);
      inZone(9674034, M);
      atk(1900);
    });

  await branch(56725612, 'attack-directly',
    'A Fairy Tail attacks directly through an opposing monster.',
    ({ s, M, add, activate, inZone, turn }) => {
      add([86937530, M], [blue, M, 1]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, 86937530, null);
      assert.deepEqual(lp(s), [8000, 6150]);
      inZone(blue, M, 1);
    });

  await branch(58012707, 'insect-revival',
    'An opposing destruction effect triggers revival of an Insect Normal Monster.',
    ({ H, M, G, add, activate, play, inZone, turn }) => {
      add([35052053, G], [blue, M], [hole, H, 1]);
      activate();
      turn();
      play(hole);
      inZone(35052053, M);
      inZone(blue, G);
    });

  await branch(58406094, 'additional-summon',
    'Spend the regular Summon and use the remaining permission for a Starry Knight.',
    ({ s, M, add, activate, inZone }) => {
      add([jerry], [23220533]);
      activate();
      perform(s, 'summon', jerry);
      perform(s, 'summon', 23220533);
      inZone(jerry, M);
      inZone(23220533, M);
    });

  await branch(59054773, 'graveyard-reset',
    'Use a banished cost from GY to Set the destroyed Field again.',
    ({ s, S, G, B, add, activate, play, inZone }) => {
      add([mst], [3723262, G]);
      activate();
      play(mst);
      play();
      inZone(3723262, B);
      assert.ok(s.card(0, S, 5).position & 10);
    });

  await branch(60448701, 'opponent-sends',
    'Opponent destroys a Reptile. Its owner sends a surviving opponent monster to GY.',
    ({ H, M, G, add, activate, play, inZone, turn, fieldLinks }) => {
      add([42303365, M], [blue, M, 1], [12580477, H, 1]);
      activate();
      turn();
      play(12580477);
      inZone(blue, G, 1);
      assert.equal(fieldLinks(), 2);
    });

  await branch(60600821, 'counter-transfer',
    'Opponent End Phase replaces Spring with Summer and preserves its counters.',
    ({ s, S, D, add, activate, play, inZone, turn }) => {
      add([97254001, D]);
      activate();
      play();
      const n = Object.values(s.card(0, S, 5).counters)[0];
      turn();
      turn();
      inZone(97254001, S);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [n]);
    });

  await branch(61583217, 'main-zone-safe',
    'A Link in a Main Monster Zone survives the Extra Monster Zone wipe.',
    ({ M, add, activate, play, inZone, atk }) => {
      add([98978921, M], [mst]);
      activate();
      atk(1300);
      play(mst);
      inZone(98978921, M);
      atk(1000);
    });

  await branch(62314831, 'shuffle-and-draw',
    'After destruction, return Visas to Deck and draw instead of reviving it.',
    ({ s, M, add, activate, play }) => {
      add([56099748, M], [hole]);
      activate();
      play(hole, { option: 1 });
      assert.equal(events(s, 'DRAW').length, 1);
      assert.equal(s.location(0, M).length, 0);
    });

  await branch(63899465, 'recover',
    'Recycle four Rescue-ACE cards from two places and draw one.',
    ({ s, H, G, B, add, activate, play }) => {
      add([38339996, G], [38339996, B], [37617348, G], [37617348, B]);
      activate();
      play();
      assert.equal(s.location(0, G).length, 0);
      assert.equal(s.location(0, B).length, 0);
      assert.equal(s.location(0, H).length, 1);
    });

  await branch(46273941, 'ritual',
    'Perform the Ritual procedure using a Normal Monster from the Deck and equip that used material.',
    ({ M, S, D, add, activate, play, inZone }) => {
      add([100458005], [blue, D]);
      activate();
      play();
      inZone(100458005, M);
      inZone(dark, S);
    });

  await branch(49370016, 'faceup-banish',
    'Removing the Field in response keeps its banish cost only.',
    ({ code, H, S, G, B, add, activate, play, inZone }) => {
      add([19535693, G], [82041999], [mst, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [mst], codes: [code, 19535693, 82041999] });
      inZone(19535693, B);
      inZone(82041999, H);
      inZone(code, G);
    });

  await branch(49568943, 'same-column-blocked',
    'No Special Summon is legal into an occupied column. Freeing that column restores the procedure.',
    ({ M, S, D, add, activate, play, inZone, offered }) => {
      add([75952542, D], [blue, S], [alex, M], [hole]);
      offered(activate(), false);
      offered(play(hole), true);
      play();
      inZone(blue, M);
    });

  await branch(51669847, 'faceup-only',
    'Banish a monster from the GY face up. The opposing monster changes ATK, then recovers on removal.',
    ({ M, G, add, activate, play, atk }) => {
      add([jerry, G], [blue, M, 1], [5758500], [mst]);
      activate();
      play(5758500);
      atk(2900, 1);
      play(mst);
      atk(3000, 1);
    });

  await branch(55276522, 'legal-special',
    'After the three-Type choice, revival of a Dragon remains legal.',
    ({ M, G, D, add, activate, play, inZone }) => {
      add([reborn], [blue, G], [37265642, D], [37721209, D], [45960523, D]);
      activate();
      play(reborn, { codes: [blue] });
      inZone(blue, M);
    });

  await branch(55742055, 'six-names',
    'Six distinct Noble Knights allow a summon from hand during the End Phase.',
    ({ code, M, G, add, activate, inZone, turn, fieldLinks }) => {
      add(...[92125819, 53550467, 47120245, 59057152, 13391185, 19680539].map(id => [id, G]), [30575681]);
      activate();
      turn({ chainCodes: [code] });
      inZone(30575681, M);
      assert.equal(fieldLinks(), 2);
    });

  await branch(56063182, 'two-defenders',
    'Two defense monsters weaken the opponent but leave destruction locked. Face-down Defense still counts. Removing a defender removes its contribution.',
    ({ M, S, add, activate, play, atk, offered }) => {
      add([blue, M, 1], [jerry, M, 0, 0, 4], [dark, M, 0, 1, 4], [book], [94192409, S, 0, 0, 8]);
      offered(activate(), false);
      atk(2800, 1);
      play(book, { codes: [jerry] });
      atk(2800, 1);
      play(94192409, { codes: [dark] });
      atk(2900, 1);
    });

  await branch(56787189, 'summon-instead-of-search',
    'An opposing Fusion lets the owner deploy Albaz from hand.',
    ({ H, M, X, add, activate, play, inZone, turn }) => {
      add([68468459], [24094653, H, 1], [23995346, X, 1], ...[1, 2, 3].map(() => [blue, H, 1]));
      activate();
      turn();
      play(24094653);
      inZone(68468459, M);
      inZone(23995346, M, 1);
    });

  await branch(58793369, 'level-reset',
    'A reduced Level returns to its printed value when the turn ends.',
    ({ s, M, add, activate, stat, turn }) => {
      add([97148796, M], [43096270]);
      activate();
      perform(s, 'summon', alex);
      assert.equal(stat(0, 1).level, 2);
      turn();
      assert.equal(stat(0, 1).level, 4);
    });

  await branch(59687381, 'own-target',
    'The owner may still target and destroy a spell in its own occupied column.',
    ({ M, S, G, add, activate, play, inZone }) => {
      add([blue, M], [44095762, S, 0, 0, 8], [mst]);
      activate();
      play(mst, { codes: [44095762] });
      inZone(44095762, G);
      inZone(blue, M);
    });

  await branch(61557074, 'grave-attribute-change',
    'Reviving a LIGHT Dragon removes an attribute from the grave and reduces the live bonus.',
    ({ M, G, add, activate, play, atk }) => {
      add([dark, M], [blue, G], [jerry, G], [reborn]);
      activate();
      atk(2900);
      play(reborn, { codes: [blue] });
      atk(2700);
      atk(3200, 0, 1);
    });

  await branch(62200831, 'xyz-penalty',
    'An opponent destroying an Extra Deck Gunkan pays LP equal to its DEF.',
    ({ s, H, M, G, X, add, activate, play, inZone, turn }) => {
      add([24639891, M], [61027400, M, 0, 1], [75215744, X], [hole, H, 1]);
      activate();
      perform(s, 'special', 75215744, { yes: false });
      turn();
      play(hole);
      inZone(75215744, G);
      assert.deepEqual(lp(s), [8000, 7700]);
    });

  await branch(63492244, 'link-revival',
    'A real Trickstar Link Summon revives its material in Defense.',
    ({ s, code, M, X, add, activate, inZone, stat, fieldLinks }) => {
      add([98700941, M], [77307161, X]);
      activate();
      perform(s, 'special', 77307161, { chainCodes: [code] });
      inZone(98700941, M);
      assert.equal(stat().position, 4);
      assert.equal(fieldLinks(), 2);
    });

  await branch(64400161, 'replace-draw',
    'The second own turn skips its draw to add a chosen Fur Hire.',
    ({ s, code, H, D, add, activate, inZone, turn }) => {
      add([93850652, D]);
      activate();
      turn();
      turn({ chainCodes: [code] });
      inZone(93850652, H);
      assert.equal(events(s, 'DRAW').length, 0);
    }, { team1: { drawCountPerTurn: 1 } });

  await branch(65861210, 'sacred-summon',
    'Send three Monsters to the GY to summon a Sacred Beast from Deck.',
    ({ s, M, G, D, add, activate, play, inZone }) => {
      add([dark], [blue], [jerry], [96345184, D]);
      activate();
      play();
      inZone(96345184, M);
      assert.equal(s.location(0, G).length, 3);
    });

  await branch(65938950, 'owner-draw',
    'The owner revealing a Tuner draws two more cards without the opposing draw penalty.',
    ({ s, code, H, S, D, add, play, inZone, turn }) => {
      add([dark, D], [blue, D], [74093656, D]);
      s.add(46986414, 1, D).start();
      play();
      requireChain(s, code);
      assert.equal(s.card(0, S, 5).code, code);
      turn();
      turn({ chainCodes: [code] });
      assert.equal(s.location(0, H).length, 3);
      inZone(code, S);
      assert.deepEqual(lp(s), [8000, 8000]);
    }, { team1: { drawCountPerTurn: 1 } });

  await branch(65959844, 'remove-first',
    'The tribute waiver ends immediately when the Field leaves play.',
    ({ code, G, add, activate, play, inZone }) => {
      add([44088292], [mst]);
      assert.ok(activate().summons.some(c => c.code === 44088292));
      assert.ok(!play(mst).summons.some(c => c.code === 44088292));
      inZone(code, G);
    });

  await branch(66059345, 'xyz-by-field',
    'Pay 1500 LP for the one-material Xyz procedure, then attach the top card.',
    ({ s, M, D, X, add, activate, play, inZone, fieldLinks }) => {
      add([jerry, M], [70597485, X], ...[1, 2, 3, 4, 5, 6].map(() => [dark, D]));
      activate();
      play();
      inZone(70597485, M);
      assert.deepEqual(lp(s), [6500, 8000]);
      assert.equal(fieldLinks(), 3);
    });

  await branch(66975205, 'link-one',
    'A Link-1 enables the GY revival of a Level 1 Yummy monster.',
    ({ M, G, add, activate, play, inZone, atk }) => {
      add([98978921, M, 0, 5], [4215180, G]);
      activate();
      play();
      inZone(4215180, M);
      atk(1100);
    });

  await branch(67237709, 'facedown-banish',
    'An unknown face-down Kozmo cannot be recovered. A face-up Level 8 can be recovered.',
    ({ s, H, B, add, activate, play, inZone }) => {
      add([31061682, B, 0, 0, 8], [55885348, B]);
      activate();
      play();
      inZone(55885348, H);
      inZone(31061682, B);
      assert.deepEqual(lp(s), [7200, 8000]);
    });

  await branch(67331360, 'cologne-two',
    'Princess Cologne allows matching two different names from Deck at once.',
    ({ s, code, M, G, D, add, activate, play, inZone, stat }) => {
      add([75574498, M], [jerry, D], [12482652, D], [jerry, G], [12482652, G]);
      activate();
      play(code, {
        respond: p => p.type === s.C.OcgMessageType.SELECT_UNSELECT_CARD && p.select_cards.length
          ? { type: s.C.OcgResponseType.SELECT_UNSELECT_CARD, index: 0 }
          : null
      });
      inZone(12482652, M);
      inZone(jerry, M);
      assert.equal(stat(0, 2).level, 6);
    });

  await branch(68337209, 'rabbit-trigger',
    'White Rabbit moves from Deck through banishment to the field and costs 300 LP.',
    ({ s, M, D, B, add, activate, inZone, turn }) => {
      add([69272449, D]);
      activate();
      inZone(69272449, M);
      assert.deepEqual(lp(s), [7700, 8000]);
      assert.equal(s.location(0, D).length, 1);
      assert.ok(events(s, 'MOVE').some(m => m.card === 69272449 && m.to.location === B));
      turn();
      inZone(69272449, M);
    });

  await branch(69217334, 'draw',
    'Ritual Summon Ruin by procedure and use the draw effect.',
    ({ H, M, add, activate, play, inZone, fieldLinks }) => {
      add([8198712], [46427957], [blue]);
      activate();
      play(8198712);
      inZone(46427957, M);
      inZone(dark, H);
      assert.equal(fieldLinks(), 2);
    });

  await branch(69299029, 'two-set-cards',
    'Two Set cards enable the search with no Trap in the GY.',
    ({ s, H, S, G, D, add, activate, play, inZone }) => {
      add([89194033, D], [book, S, 0, 0, 8], [mst, S, 0, 1, 8]);
      activate();
      play();
      inZone(89194033, H);
      assert.equal(s.location(0, G).length, 0);
    });

  await branch(69408987, 'link',
    'A Link Monster completes a real attack and cannot be turned to Defense.',
    ({ s, M, add, activate, stat, turn }) => {
      add([98978921, M, 1, 5]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, 98978921, null);
      assert.equal(stat(1, 5).position, 1);
      assert.deepEqual(lp(s), [7000, 8000]);
      assert.ok(stat(1, 5).type & 0x4000000);
    });

  await branch(70222318, 'end-phase-mill',
    'Place a Sylvan Plant on top and excavate it in the opposing End Phase.',
    ({ code, G, D, add, activate, play, inZone, turn, fieldLinks }) => {
      add([11747708], [99641328, D]);
      activate();
      play();
      turn();
      turn({ chainCodes: [code] });
      inZone(99641328, G);
      assert.equal(fieldLinks(), 3);
    });

  await branch(71089030, 'destruction-lp',
    'An opponent destroying the Field while an Earthbound is present loses half their LP.',
    ({ s, code, H, G, add, activate, play, inZone, turn }) => {
      add([19322865, G], [mst, H, 1]);
      activate();
      turn();
      play(mst);
      inZone(code, G);
      assert.deepEqual(lp(s), [8000, 4000]);
    });

  await branch(71650854, 'main-two',
    'Main Phase 2 lacks the Main Phase 1 destruction shield.',
    ({ s, H, M, G, add, activate, play, inZone, turn }) => {
      add([blue, M], [hole, H, 1]);
      activate();
      turn();
      enterBattle(s);
      leaveBattle(s);
      play(hole);
      inZone(blue, G);
    });

  await branch(71832012, 'attribute-change',
    'A DNA Transplant collapses three Attributes to one, changing the live bonus.',
    ({ M, S, add, activate, play, atk }) => {
      add([blue, M], [jerry, M, 0, 1], [dark, M, 1], [56769674, S, 0, 0, 8]);
      activate();
      atk(3300);
      play(56769674);
      atk(3100);
    });

  await branch(72772445, 'battle-lock',
    'A Triamid attacker prevents the opposing attack trap from responding.',
    ({ s, M, S, add, activate, inZone, turn }) => {
      add([95923441, M], [44095762, S, 1, 0, 8]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, 95923441, null, { chainCodes: [44095762] });
      inZone(44095762, S, 1);
      assert.deepEqual(lp(s), [8000, 6100]);
    });

  await branch(74378580, 'summon-lock',
    'A GMX Summon prevents the opposing Torrential Tribute from responding.',
    ({ s, M, S, add, activate, inZone }) => {
      add([20049870], [53582587, S, 1, 0, 8]);
      activate();
      perform(s, 'summon', 20049870, { chainCodes: [53582587] });
      inZone(20049870, M);
      inZone(53582587, S, 1);
    });

  await branch(75952542, 'occupied-column',
    'Moving the opposing effect monster also destroys its previously occupied Spell and Trap slot.',
    ({ s, code, M, S, G, D, add, activate, play, inZone }) => {
      add([49568943, D], [blue, M, 0, 4], [18325492, M, 1], [44095762, S, 1, 0, 8]);
      activate();
      play();
      inZone(44095762, G, 1);
      inZone(18325492, S, 1);
      assert.ok(s.location(1, G).find(c => c.code === 44095762).reason & 1);
    });

  await branch(76375976, 'unequal-counts',
    'A facedown monster counts toward the attack restriction and prevents End Phase destruction.',
    ({ s, code, M, S, add, activate, inZone, turn }) => {
      add([jerry, M], [jerry, M, 1], [blue, M, 1, 1, 8], [book]);
      activate();
      turn();
      const b = enterBattle(s);
      assert.equal(b.attacks.length, 0);
      leaveBattle(s);
      turn();
      inZone(code, S);
    });

  await branch(76871889, 'chain-removal',
    'The discard cost remains when MST removes the Field before its search resolves.',
    ({ code, S, G, D, add, activate, play, inZone }) => {
      add([jerry], [31772684, D], [mst, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [mst], codes: [jerry, code] });
      inZone(jerry, G);
      inZone(code, G);
      inZone(31772684, D);
    });

  await branch(77584012, 'copy-yami',
    'Copy Yami from the GY and apply both its Fairy penalty and Spellcaster boost.',
    ({ M, G, add, activate, play, atk, turn }) => {
      add([59197169, G], [dark, M], [12493482, M, 1]);
      activate();
      play();
      atk(2700);
      atk(1600, 1);
      turn();
      atk(2500);
      atk(1800, 1);
    });

  await branch(77946022, 'transfer',
    'Replace the Field with Flawless Perfection from the Deck during End Phase.',
    ({ code, S, G, D, add, activate, inZone, turn }) => {
      add([39730727, D]);
      activate();
      turn({ chainCodes: [code] });
      inZone(code, G);
      inZone(39730727, S);
    });

  await branch(78082039, 'post-destruction-lock',
    'Destruction preserves the activation lock until turn end.',
    ({ code, H, G, add, activate, play, inZone, turn, offered }) => {
      add([mst], [59197169], [59197169, H, 1]);
      activate();
      offered(play(mst), false, 59197169);
      offered(turn(), true, 59197169);
      inZone(code, G);
    });

  await branch(78710386, 'recovery-per-event',
    'Destroying two opposing monsters simultaneously gives only one 500 LP recovery.',
    ({ s, M, G, D, add, activate, play, inZone }) => {
      add([5109321, D], [hole], [jerry, M, 1], [blue, M, 1, 1]);
      activate();
      play(hole);
      inZone(jerry, G, 1);
      inZone(blue, G, 1);
      assert.deepEqual(lp(s), [8500, 8000]);
    });

  await branch(80921533, 'single-tribute',
    'The opposing player spends only 1000 for a one-Tribute Normal Summon.',
    ({ s, H, M, add, activate, play, inZone, turn }) => {
      add([70781052, H, 1]);
      activate();
      turn();
      play();
      inZone(70781052, M, 1);
      assert.deepEqual(lp(s), [8000, 7000]);
    });

  await branch(81788994, 'two-counters',
    'Two Shaddolls sent simultaneously by one effect give two counters.',
    ({ s, M, S, add, activate, play }) => {
      add([3717252, M], [3717252, M, 0, 1], [hole], [blue, M, 1]);
      activate();
      play(hole, { yes: false });
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [2]);
    });

  await branch(84335863, 'prediction',
    'Correctly declaring Monster before the normal draw boosts an eligible Synchro.',
    ({ code, H, M, add, activate, inZone, atk, turn }) => {
      add([44508094, M]);
      activate();
      turn();
      turn({ chainCodes: [code] });
      atk(3500);
      inZone(dark, H);
    }, { team1: { drawCountPerTurn: 1 } });

  await branch(86809440, 'bonus',
    'An established Mimighoul gains its original DEF as ATK and loses it when the Field leaves.',
    ({ M, add, activate, play, atk }) => {
      add([81522098, M], [mst]);
      activate();
      atk(2500);
      play(mst);
      atk(500);
    });

  await branch(86997073, 'turn-reset',
    'The one-use permission resets on the next turn for a second Meklord Army.',
    ({ s, M, add, activate, play, turn, fieldLinks }) => {
      add([2137678], [2137678]);
      activate();
      play();
      turn();
      turn();
      play();
      assert.equal(s.location(0, M).length, 2);
      assert.equal(fieldLinks(), 3);
    });

  await branch(87624166, 'remove-before-end',
    'Destroying Ancient Forest before the Battle Phase ends keeps a prior attacker alive.',
    ({ s, code, H, M, G, add, activate, inZone, turn }) => {
      add([blue, M, 1], [mst, H, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, null, { chainCodes: [mst] });
      leaveBattle(s);
      inZone(blue, M, 1);
      inZone(code, G);
    });

  await branch(89264428, 'normal-does-not-count',
    'Only the Special Summon adds a counter. A Normal Summon is ignored.',
    ({ s, S, G, add, activate, play }) => {
      add([jerry], [blue, G], [reborn]);
      activate();
      perform(s, 'summon', jerry);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters ?? {}), []);
      play(reborn);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [1]);
    });

  await branch(89948817, 'target-removed',
    'A Dinosaur removed before resolution prevents the Special Summon.',
    ({ code, H, M, S, D, add, activate, play, inZone }) => {
      add([45894482, M], [93170499, D], [94192409, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [94192409], codes: [45894482] });
      inZone(45894482, H);
      inZone(93170499, D);
    });

  await branch(90011152, 'ojama-gone',
    'Removing the sole Ojama restores original stats while the Field remains.',
    ({ code, M, S, add, activate, play, inZone, atk }) => {
      add([12482652, M], [blue, M, 1], [94192409, S, 0, 0, 8]);
      activate();
      atk(2500, 1);
      play(94192409, { codes: [12482652] });
      atk(3000, 1);
      inZone(code, S);
    });

  await branch(90173539, 'one-attacker',
    'A Dinowrestler limits an opposing pair to a single attacker.',
    ({ s, M, add, activate, inZone, stat, turn }) => {
      add([29996433, M], [blue, M, 1], [dark, M, 1, 1]);
      activate();
      turn();
      const b = enterBattle(s);
      assert.equal(b.attacks.length, 2);
      const after = battleAttack(s, blue, 29996433);
      assert.equal(after.attacks.length, 0);
      inZone(29996433, M);
      assert.equal(stat().position, 4);
      inZone(dark, M, 1);
    });

  await branch(90351981, 'quick-play',
    'Orcust Harp Horror can activate in the opposing turn from the GY.',
    ({ M, G, D, B, add, activate, inZone, turn }) => {
      add([57835716, G], [21441617, D]);
      activate();
      turn({ chainCodes: [57835716] });
      inZone(57835716, B);
      inZone(21441617, M);
    });

  await branch(91002901, 'extra-cost',
    'Pay 2000 LP for the Extra Deck tribute option.',
    ({ s, M, S, G, D, X, add, activate, play, inZone }) => {
      add([44508094, X], [80280737, S, 0, 0, 8], [61257789, D]);
      activate({ yes: false });
      play();
      assert.deepEqual(lp(s), [6000, 8000]);
      play(80280737);
      inZone(44508094, G);
      inZone(61257789, M);
    });

  await branch(91880660, 'one-opposing',
    'Only one opposing card allows exactly one excavation, with one hand card sent to bottom.',
    ({ s, code, H, M, D, add, activate, play, inZone }) => {
      add([jerry], [blue, D], [alex, M, 1]);
      activate();
      play(code, { codes: [dark, jerry] });
      inZone(dark, H);
      assert.equal(s.card(0, D).code, jerry);
    });

  await branch(92107604, 'opposing-quickplay',
    'An opponent turn allows a Runick Quick-Play directly from hand.',
    ({ s, G, D, B, add, activate, inZone, turn }) => {
      add([20618850], ...[1, 2, 3, 4, 5, 6].map(() => [jerry, D, 1]));
      activate();
      turn({ chainCodes: [20618850], yes: false });
      inZone(20618850, G);
      assert.equal(s.location(1, B).length, 4);
    });

  await branch(93031067, 'set-and-return',
    'A Plunder Patroll card goes back to hand as the Field sets from the GY.',
    ({ s, code, H, S, add, activate, play, inZone }) => {
      add([mst], [55349375, S]);
      activate();
      play(mst, { codes: [code] });
      play();
      inZone(55349375, H);
      assert.ok(s.card(0, S, 5).position & 10);
    });

  await branch(93360904, 'opponent-destruction',
    'An opposing destruction triggers the Special Summon of a Yummy monster from the Deck.',
    ({ H, M, G, D, add, activate, play, inZone, turn }) => {
      add([jerry, M], [4215180, D], [hole, H, 1]);
      activate();
      turn();
      play(hole);
      inZone(4215180, M);
      inZone(jerry, G);
    });

  await branch(93729896, 'destroy',
    'Destroy Yubel in the Deck instead of adding it to hand.',
    ({ s, H, G, D, add, activate, inZone, turn }) => {
      add([78371393, D]);
      activate({ option: 1, yes: true });
      turn();
      inZone(78371393, G);
      assert.equal(s.location(0, H).length, 0);
    });

  await branch(95658967, 'recycle',
    'Recycling one spell revives a Level 1 LIGHT Fairy in defense.',
    ({ M, G, D, add, activate, play, inZone }) => {
      add([mst, G], [27288416, G]);
      activate();
      play();
      inZone(mst, D);
      inZone(27288416, M);
    });

  await branch(95856586, 'xyz-material',
    'An Xyz Summon attaches an extra Xyz Monster as material.',
    ({ s, M, X, add, activate, fieldLinks }) => {
      add([alex, M], [alex, M, 0, 1], [12615446, X], [70597485, X], [84013237, X]);
      activate();
      perform(s, 'special', 84013237);
      assert.equal(fieldLinks(), 2);
      assert.equal(s.location(0, X).length, 1);
    });

  await branch(97254001, 'attack-burn',
    'Five Season Counters produce 2000 damage before direct battle damage.',
    ({ s, M, add, activate, play, turn }) => {
      add([jerry, M]);
      activate();
      play();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, jerry, null);
      assert.deepEqual(lp(s), [8000, 4250]);
    });

  await branch(47596607, 'target-displaced',
    'A legal battle victim is banished by D.D. Crow in response to the revival effect.',
    ({ s, code, H, M, G, B, add, activate, play, inZone, turn }) => {
      add([21844576, M], [blue, M, 1], [24508238, H, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 21844576);
      leaveBattle(s);
      turn();
      inZone(21844576, G);
      play(code, { chainCodes: [24508238], codes: [21844576] });
      inZone(21844576, B);
      inZone(24508238, G, 1);
      assert.equal(s.location(0, M).length, 0);
    });

  await branch(58924378, 'defense-attack',
    'An attack on a face-down Watt still loses 1000 ATK after damage calculation.',
    ({ s, M, G, add, activate, inZone, atk, turn }) => {
      add([402568, M, 0, 0, 8], [blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 402568);
      inZone(402568, G);
      atk(2000, 1);
      assert.deepEqual(lp(s), [8000, 8000]);
    });

  await branch(64230128, 'equipped-lock',
    'Equipping Dunnell closes the opposing Mirror Force activation window during combat.',
    ({ s, M, S, add, activate, play, inZone, turn }) => {
      add([blue, M], [65952776], [44095762, S, 1, 0, 8]);
      activate();
      play(65952776);
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, blue, null, { chainCodes: [44095762] });
      inZone(44095762, S, 1);
      inZone(blue, M);
      assert.deepEqual(lp(s), [8000, 5000]);
    });

  await branch(66750703, 'trap-block',
    'Two counters buy the actual attack protection against Mirror Force.',
    ({ s, M, S, G, add, activate, play, inZone, turn }) => {
      add([6353603], [43748308, G], [reborn], [44095762, S, 1, 0, 8]);
      activate();
      turn();
      turn();
      perform(s, 'summon', 6353603, { yes: false });
      play(reborn, { yes: false });
      play();
      enterBattle(s);
      battleAttack(s, 6353603, null, { chainCodes: [44095762] });
      inZone(44095762, S, 1);
      inZone(6353603, M);
      assert.ok(lp(s)[1]<8000);
    });

  await branch(67328336, 'synchro-target',
    'Brionac can return the Field but cannot select Wisel as a target.',
    ({ s, code, H, M, add, activate, play, inZone, turn }) => {
      add([68140974, M], [50321796, M, 1], [jerry, H, 1]);
      activate();
      turn();
      play(50321796);
      inZone(68140974, M);
      inZone(code, H);
      assert.ok(!events(s, 'SELECT_CARD').flatMap(p => p.selects).some(c => c.code === 68140974));
    });

  await branch(69296555, 'flip-lock',
    'A Flip Summoned Warrior cannot attack the turn its Type was declared.',
    ({ s, code, M, add, activate, stat, turn }) => {
      add([75953262, M, 1, 0, 8], [blue, M, 1, 1]);
      activate();
      const p = turn();
      const index = p.pos_changes.findIndex(c => c.code === 75953262);
      assert.ok(index >= 0);
      s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_POS_CHANGE, index });
      const b = enterBattle(s);
      assert.deepEqual(b.attacks.map(c => c.code), [blue]);
      assert.equal(stat(1).position, 1);
    });

  await branch(70422863, 'material-loss',
    'Xyz Gift detaches two materials, immediately removing both stat boosts from the tellarknight.',
    ({ s, H, M, G, D, X, add, activate, play, inZone, atk }) => {
      add([75878039, M], [2273734, M, 0, 1], [64414267, X], [72355441], [84013237, M, 0, 2], [blue, D]);
      activate();
      perform(s, 'special', 64414267);
      atk(3000);
      play(72355441);
      atk(2600);
      inZone(75878039, G);
      inZone(2273734, G);
      assert.equal(s.location(0, H).length, 2);
    });

  await branch(72043279, 'fusion-substitute',
    'The Field unlocks an Evil HERO Fusion using ordinary Polymerization.',
    ({ M, G, X, add, activate, play, inZone }) => {
      add([21844576], [58932615], [24094653], [22160245, X]);
      activate();
      play(24094653);
      inZone(22160245, M);
      inZone(21844576, G);
      inZone(58932615, G);
    });

  await branch(73206827, 'battle-recovery',
    'An opposing attacker losing to Arcana Force grants LP equal to its original ATK.',
    ({ s, M, add, activate, turn }) => {
      add([61175706, M], [21844576, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, 21844576, 61175706);
      assert.deepEqual(lp(s), [9000, 7600]);
    });

  await branch(74733322, 'declare-and-restrict',
    'Discard a Spell, declare an Artmage name, then verify the non-archetype Special Summon lock.',
    ({ s, code, H, G, D, add, activate, play, inZone }) => {
      add([mst], [34541940, D], [45894482]);
      assert.ok(activate().special_summons.some(c => c.code === 45894482));
      const p = play(code, {
        respond: p => p.type === s.C.OcgMessageType.ANNOUNCE_CARD
          ? { type: s.C.OcgResponseType.ANNOUNCE_CARD, card: 34541940 }
          : null
      });
      assert.ok(!p.special_summons.some(c => c.code === 45894482));
      inZone(34541940, H);
      inZone(mst, G);
    });

  await branch(75304793, 'both-sides',
    'An opposing Symphonic Warrior effect adds a second counter, boosting both sides.',
    ({ s, M, S, add, activate, play, atk, turn }) => {
      add([31826057, M], [31826057, M, 1]);
      activate();
      play(31826057);
      turn();
      play(31826057);
      atk(1100);
      atk(1100, 1);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [2]);
    });

  await branch(77297908, 'same-name',
    'A second identical Script in the Deck cannot be searched. Returning a distinct Script unlocks it.',
    ({ H, G, D, add, activate, play, inZone, offered }) => {
      add([88412339], [13662809], [13662809, D], [87390798, G], [jerry, G], [51790181]);
      offered(activate(), false);
      offered(play(51790181), true);
      play();
      inZone(87390798, H);
      inZone(13662809, D);
    });

  await branch(79698395, 'target-denial',
    'A newly revived Danger monster cannot be targeted by the opposing Compulsory Evacuation Device.',
    ({ s, M, S, G, add, activate, play, inZone, turn, offered }) => {
      add([52350806, G], [reborn], [94192409, S, 1, 0, 8]);
      activate();
      play(reborn, { chainCodes: [94192409] });
      inZone(52350806, M);
      inZone(94192409, S, 1);
      turn();
      offered(reachIdle(s), true, 94192409);
    });

  await branch(84504242, 'battle-shield',
    'A properly Ritual Summoned Megalith survives the first battle in Defense but loses the second.',
    ({ s, M, G, D, add, activate, play, inZone, turn }) => {
      add([69003792], [blue], [63056220, D], [blue, M, 1], [38999506, M, 1, 1]);
      activate();
      play(69003792, { yes: false });
      inZone(63056220, M);
      turn();
      enterBattle(s);
      battleAttack(s, blue, 63056220);
      inZone(63056220, M);
      battleAttack(s, 38999506, 63056220);
      inZone(63056220, G);
      assert.deepEqual(lp(s), [8000, 8000]);
    });

  await branch(85638822, 'third-counter',
    'Three different battle victories in one Battle Phase spend all counters and enable a new Gouki.',
    ({ s, code, M, S, D, add, activate, inZone, turn }) => {
      add(...[0, 1, 2].flatMap(i => [[24073068, M, 0, i], [68638985, M, 1, i]]), [60461077, D]);
      activate();
      turn();
      turn();
      enterBattle(s);
      for (const seq of [0, 1, 2]) battleAttack(s, 24073068, 68638985, { yes: false });
      leaveBattle(s, { chainCodes: [code] });
      inZone(60461077, M);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [3]);
    });

  await branch(91228233, 'equipped-immunity',
    'An equipped monster ignores the opposing Dark Hole while an unequipped one is destroyed.',
    ({ H, M, G, add, activate, play, inZone, turn }) => {
      add([blue, M], [jerry, M, 0, 1], [92341815], [hole, H, 1]);
      activate();
      play(92341815, { codes: [blue] });
      turn();
      play(hole);
      inZone(blue, M);
      inZone(jerry, G);
    });

  await branch(94317736, 'set-protection',
    'After Main Phase 2 recovery Typhoon can target Ookazi or the Field, but not the Set Trap.',
    ({ s, code, S, G, add, activate, play, inZone, turn }) => {
      add([mst, S, 1, 0, 8], [44095762, S, 0, 0, 8], [19523799]);
      activate();
      turn();
      turn();
      enterBattle(s);
      leaveBattle(s);
      play();
      play(19523799, { chainCodes: [mst], codes: [code] });
      inZone(mst, G, 1);
      inZone(code, G);
      inZone(44095762, S);
      const targets = events(s, 'SELECT_CARD').find(p => p.player === 1);
      assert.deepEqual(targets.selects.map(c => c.sequence), [1, 5]);
    });

  await branch(95376428, 'decline-link',
    'After a genuine Link Summon the opponent may decline Extra Net and preserve the Deck.',
    ({ s, M, D, X, add, activate, inZone, fieldLinks }) => {
      add([jerry, M], [98978921, X]);
      activate();
      perform(s, 'special', 98978921, { yes: false });
      inZone(98978921, M);
      inZone(dark, D, 1);
      assert.equal(fieldLinks(), 2);
      assert.equal(events(s, 'DRAW').length, 0);
    });

  await branch(95477924, 'other-name',
    'Summoning Dark Magician Girl revives Dark Magician from the GY.',
    ({ code, M, G, add, activate, play, inZone }) => {
      add([38033120, G], [dark, G], [reborn]);
      activate();
      play(reborn, { select: p => p.selects.some(c => c.code === 38033120) ? [38033120] : [dark] });
      inZone(38033120, M);
      inZone(dark, M);
    });

  await branch(99543666, 'fusion-revival',
    'An opposing Raigeki destroying a Fairy revives a properly Fusion Summoned monster lost alongside it.',
    ({ H, M, G, X, add, activate, play, inZone, turn, fieldLinks }) => {
      add([blue], [blue], [blue], [12493482, M], [23995346, X], [12580477, H, 1]);
      activate();
      play();
      inZone(23995346, M);
      turn();
      play(12580477);
      inZone(12493482, G);
      inZone(23995346, M);
      assert.equal(fieldLinks(), 3);
    });

  await branch(53819808, 'opposing-counter',
    'Even an opposing Six Samurai gives a counter and weakens its own side.',
    ({ s, H, M, S, add, activate, atk, turn }) => {
      add([27782503, H, 1], [blue, M]);
      activate();
      turn();
      perform(s, 'summon', 27782503);
      atk(1600, 1);
      atk(3000);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [1]);
    });

  await branch(69039982, 'all-attack',
    'Select the Crusadia Link before the Field leaves. Only that Link can attack both defenders.',
    ({ s, code, M, G, add, activate, play, inZone, turn }) => {
      add([72228247, M, 0, 5], [blue, M], [32274490, M, 1], [12482652, M, 1, 1], [mst]);
      activate();
      turn();
      turn();
      play();
      play(mst);
      const b = enterBattle(s);
      assert.deepEqual(b.attacks.map(c => c.code), [72228247]);
      battleAttack(s, 72228247, 12482652);
      const last = battleAttack(s, 72228247, 32274490);
      inZone(12482652, G, 1);
      assert.equal(last.attacks.length, 0);
    });
  return scenarios;
}

function scenarioCounts(rows) {
  const counts = new Map();
  for (const row of rows) {
    if (row.status !== 'passed') continue;
    for (const code of new Set(row.fields)) counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return counts;
}
const countMultiple = counts => [...counts.values()].filter(count => count >= 2).length;

// Join counts, not the 11 MB historical trace. The old trace keeps its own
// date, source hashes and immutable identity. The preceding C branches and this series
// are executed here, on the same bundled WASM.
export async function auditNativeFieldContinuationE() {
  const priorBytes = await readFile(baseline);
  const prior = JSON.parse(priorBytes);
  const baselineSha256 = createHash('sha256').update(priorBytes).digest('hex');
  assert.equal(baselineSha256, '420219317a89ab1dc1c7dbd8d766c8e042d972e58176a0d2d4ba2c366ecaa3ac');
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const c = await runNativeFieldContinuationC(inputs, core);
  assert.equal(c.filter(row => row.status === 'passed').length, 50);
  const scenarios = await runNativeFieldContinuationE(inputs, core);
  assert.equal(inputs.coreBuild.wasmSha256, prior.coreWasmSha256);
  assert.deepEqual(core.getVersion(), prior.nativeApi);
  const all = [...prior.scenarios, ...c, ...scenarios];
  assert.equal(new Set(all.map(row => row.id)).size, all.length, 'Duplicate Field scenario');
  const before = scenarioCounts([...prior.scenarios, ...c]);
  const after = scenarioCounts(all);
  const fields = [...new Set(scenarios.flatMap(row => row.fields))];
  const expected = [...before].filter(([, n]) => n === 1)
    .map(([code]) => code).sort((a, b) => a - b).slice(132);
  assert.deepEqual([...fields].sort((a, b) => a - b), expected, 'Expected the second group of singly exercised Fields');
  return {
    executedAtUtc: new Date().toISOString(),
    revision: 'continuation-E',
    nativeApi: core.getVersion(), coreWasmSha256: inputs.coreBuild.wasmSha256,
    baseline: { evidencePath: prior.evidencePath, sha256: baselineSha256,
      historicalScenarios: prior.scenarios.length, continuationC: c.length, scenarios: prior.scenarios.length + c.length,
      fieldsWithMultipleScenarios: countMultiple(before) },
    summary: {
      scenarios: scenarios.length, passedScenarios: scenarios.filter(row => row.status === 'passed').length,
      distinctFields: fields.length, combinedScenarios: all.length, fieldsWithMultipleScenarios: countMultiple(after),
      catalogue: before.size
    },
    fieldCoverage: fields.map(code => ({ code, name: prior.matrix.find(row => row.canonicalCode === code).name,
      before: before.get(code), after: after.get(code), scenarios: scenarios.filter(row => row.fields.includes(code)).map(row => row.id) })),
    scope: 'Native scenarios only. No browser coverage or exhaustive validation of every effect is inferred.',
    scenarios
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await auditNativeFieldContinuationE();
  console.log(json(report));
  for (const row of report.scenarios) {
    if (row.status !== 'passed') console.error(row.id, row.error);
  }
  if (report.summary.passedScenarios !== report.summary.scenarios) process.exitCode = 1;
}
