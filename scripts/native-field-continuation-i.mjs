import assert from 'node:assert/strict';
import {
  createNativeFieldScenarioRunner, perform, reachIdle, endTurn, enterBattle, battleAttack, leaveBattle,
  hasCode, requireChain, clone
} from './native-field-audit-harness.mjs';

const mst = 5318639, book = 14087893, reborn = 83764718, hole = 53129443;
const blue = 89631139, dark = 46986414, alex = 43096270, jerry = 23635815;
const burn = 46130346, gilasaurus = 45894482;

// Author the starting cards only. All responses, zones, costs and battles
// below are resolved by the same native runtime as the other continuations.
export async function runNativeFieldContinuationI(inputs, core) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, core);
  const branch = (field, label, description, exercise) =>
    run('continuation-i-' + field + '-' + label, [field], description, s => {
      const code = inputs.resources.canonicalCodeToSource?.get(field) ?? field;
      const { HAND: H, MZONE: M, SZONE: S, GRAVE: G, DECK: D, EXTRA: X, REMOVED: B } = s.C.OcgLocation;
      const add = (...rows) => rows.forEach(([id, zone = H, player = 0, sequence = 0, position]) =>
        s.add(id, player, zone, sequence, position));
      const play = (id = code, choices = {}) => perform(s, 'activate', id, choices);
      const activate = (choices, checkBefore) => {
        s.baseDecks().start();
        if (checkBefore) checkBefore(reachIdle(s));
        const idle = play(code, choices);
        requireChain(s, code);
        assert.equal(s.card(0, S, 5).code, code);
        return idle;
      };
      const inZone = (id, zone, player = 0) => assert.ok(hasCode(s, player, zone, id),
        'Expected ' + id + ' in ' + player + '/' + zone);
      const links = (id = code) => s.messages.filter(m => m.type === s.C.OcgMessageType.CHAINING && m.code === id).length;
      const offered = (p, id, expected) => assert.equal(p.activates.some(c => c.code === id), expected);
      const lp = (own, other) => {
        const result = s.duel.queryField();
        s.queries.push({ query: { field: true }, result: clone(result) });
        assert.deepEqual(result.players.map(p => p.lp), [own, other]);
      };
      const turn = choices => endTurn(s, choices);
      const counter = () => Object.values(s.card(0, S, 5).counters ?? {})[0];
      add([field]);
      exercise({ s, code, H, M, S, G, D, X, B, add, play, activate, inZone, links, offered, lp, turn, counter });
    });

  await branch(1127737, 'opposing-xyz',
    'An opposing Xyz Summon damages its player. Only that player takes damage again at their End Phase.',
    ({ s, X, M, add, activate, turn, lp }) => {
      add([84013237, X, 1], [alex, M, 1], [alex, M, 1, 1]);
      activate();
      turn();
      perform(s, 'special', 84013237);
      lp(8000, 7500);
      turn();
      lp(8000, 7000);
      turn();
      lp(8000, 7000);
    });

  await branch(3113667, 'lost-boost',
    'Cannon Soldier survives a stronger attacker and loses the resulting ATK boost when the Field is destroyed.',
    ({ s, M, H, add, activate, turn, lp, play }) => {
      add([11384280, M], [dark, M, 1], [mst, H, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, dark, 11384280);
      lp(6900, 8000);
      assert.equal(s.card(0, M).attack, 2500);
      leaveBattle(s);
      play(mst);
      assert.equal(s.card(0, M).attack, 1400);
    });

  await branch(5833312, 'opposing-dinosaur',
    'An opponent’s Dinosaur enables the bonus Spell damage. The bonus becomes available again on the next own turn.',
    ({ M, add, activate, turn, lp, play, links }) => {
      add([37265642, M, 1], [burn], [burn]);
      activate();
      play(burn);
      lp(8000, 6500);
      turn();
      turn();
      play(burn);
      lp(8000, 5000);
      assert.equal(links(), 3);
    });

  await branch(11102908, 'enemy-samurai',
    'The opponent’s Samurai benefits from the castle. Alexandrite Dragon loses the fight despite its higher printed ATK.',
    ({ s, M, G, add, activate, turn, lp, inZone }) => {
      add([alex, M], [95519486, M, 1]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, alex, 95519486);
      inZone(alex, G);
      inZone(95519486, M, 1);
      lp(7700, 8000);
    });

  await branch(13482262, 'ritual-destruction',
    'A Ritual Summon by Megalith Unformed triggers the destruction of a targeted opposing monster.',
    ({ M, D, G, add, activate, play, inZone, links, code }) => {
      add([69003792], [blue], [63056220, D], [dark, M, 1]);
      activate();
      play(69003792, {
        select: p => p.selects.some(c => c.code === dark) ? [dark] : undefined,
        effectYes: p => p.code === code, chainCodes: [code]
      });
      inZone(63056220, M);
      inZone(dark, G, 1);
      assert.equal(links(), 2);
    });

  await branch(15306543, 'deck-ritual',
    'Tribute an eight-star Spirit on the field to Ritual Summon Shinobaron Peacock directly from the Deck.',
    ({ M, D, G, add, activate, play, inZone }) => {
      add([75745607, M], [52900000, D]);
      activate();
      play();
      inZone(75745607, G);
      inZone(52900000, M);
    });

  await branch(17000165, 'lost-revival-target',
    'D.D. Crow banishes the targeted Reptile in response. The zero-ATK monster is still destroyed but no revival occurs.',
    ({ s, H, M, G, B, add, activate, play, inZone }) => {
      add([79491903, M], [42303365, G], [24508238, H, 1]);
      activate();
      play(undefined, { chainCodes: [24508238] });
      inZone(42303365, B);
      inZone(79491903, G);
      assert.equal(s.location(0, M).length, 0);
    });

  await branch(18114794, 'opponent-third',
    'Two opposing Special Summons leave the opponent in Main Phase. Their third summon ends their turn before battle.',
    ({ s, H, M, add, activate, turn, links }) => {
      add([gilasaurus, H, 1], [gilasaurus, H, 1], [jerry, H, 1]);
      activate();
      turn();
      perform(s, 'special', gilasaurus);
      assert.equal(perform(s, 'special', gilasaurus).to_bp, true);
      assert.equal(perform(s, 'summon', jerry).player, 0);
      assert.equal(s.location(1, M).length, 3);
      assert.equal(links(), 2);
    });

  await branch(20216608, 'decline-then-cycle',
    'Decline the first draw exchange. A second draw effect still lets the player cycle a card and sends the Field to the GY.',
    ({ s, code, S, H, D, G, add, activate, play, inZone, links }) => {
      add([55144522], [55144522], [blue, D], [jerry, D], [alex, D], [book, D], [burn, D]);
      activate();
      play(55144522, { yes: false });
      inZone(code, S);
      assert.equal(links(), 1);
      play(55144522);
      inZone(code, G);
      assert.equal(s.location(0, H).length, 4);
      assert.equal(links(), 2);
    });

  await branch(24793135, 'no-machine',
    'With no Machine among the three excavated cards all three are banished face-down. Nothing is added to hand.',
    ({ s, H, B, D, add, activate, play }) => {
      add([blue, D], [jerry, D]);
      activate();
      play();
      assert.equal(s.location(0, H).length, 0);
      assert.equal(s.location(0, B).length, 3);
      for (let i = 0; i < 3; i++) assert.ok(s.card(0, B, i).position & s.C.OcgPosition.FACEDOWN);
    });

  await branch(26534688, 'two-levels-linger',
    'Choose the two-Level increase. It survives the destruction of the Field and expires at the end of the turn.',
    ({ s, M, add, activate, play, turn }) => {
      add([68638985, M], [mst]);
      activate();
      const level = () => s.card(0, M).level;
      const start = level();
      play(undefined, { respond: (p, C) => p.type === C.OcgMessageType.ANNOUNCE_NUMBER
        ? { type: C.OcgResponseType.ANNOUNCE_NUMBER, value: 1 } : undefined });
      assert.equal(level(), start + 2);
      play(mst);
      assert.equal(level(), start + 2);
      turn();
      assert.equal(level(), start);
    });

  await branch(28126717, 'recover-and-summon',
    'Banish Robina to summon Toccan, recover Robina and use the other Map effect to summon her on the opposing turn.',
    ({ s, code, H, D, M, add, activate, play, inZone, turn, links }) => {
      const toccan = 17827173, robina = 18940725;
      add([toccan], [robina, D], [jerry, H, 1]);
      activate();
      play(code, { chainCodes: [robina], effectYes: p => p.code === robina });
      inZone(toccan, M);
      inZone(robina, H);
      turn();
      perform(s, 'summon', jerry, { chainCodes: [code], effectYes: p => p.code === code });
      inZone(robina, M);
      inZone(toccan, M);
      assert.equal(links(), 3);
    });

  await branch(32353566, 'replace-discard',
    'Haine with no card in hand sends Creation from the Deck as the replacement activation cost and destroys an opposing monster.',
    ({ s, M, D, G, add, activate, play, inZone }) => {
      add([84523092, M], [57916305, D], [blue, M, 1]);
      activate();
      play(84523092);
      inZone(blue, G, 1);
      assert.ok(s.location(0, G).find(c => c.code === 57916305).reason & 0x80);
    });

  await branch(33700664, 'mixed-cost',
    'Combine two GY cards with three from Deck for the cost. Recover the archetype card and verify the remaining banished count.',
    ({ s, H, B, D, G, add, activate, play, inZone }) => {
      add([100458031, G], [blue, G], [alex, D], [jerry, D]);
      activate();
      for (const id of [100458031, blue, alex, jerry, dark]) inZone(id, B);
      assert.equal(s.location(0, D).length, 0);
      play();
      inZone(100458031, H);
      assert.equal(s.location(0, B).length, 4);
    });

  await branch(34822850, 'banish-from-field',
    'An Infernoid in play pays for the Special Summon of Antra while the GY is empty.',
    ({ s, M, B, add, activate, inZone }) => {
      add([52038272, M], [26034577]);
      activate();
      perform(s, 'special', 26034577);
      inZone(52038272, B);
      inZone(26034577, M);
    });

  await branch(37322745, 'level-cutoff',
    'Solemn Judgment negates a Spell. Forest adds the Level 3 Naturia and excludes the higher-Level Naturia from selection.',
    ({ s, code, H, S, D, G, add, activate, turn, play, inZone, lp }) => {
      add([41420027, S, 0, 0, 8], [61049315, D], [20174189, D], [burn, H, 1]);
      activate();
      turn();
      play(burn, { chainCodes: [41420027, code] });
      lp(4000, 8000);
      inZone(burn, G, 1);
      inZone(61049315, H);
      inZone(20174189, D);
      assert.ok(s.decisions.some(({ prompt: p }) => p.type === s.C.OcgMessageType.SELECT_CARD
        && p.selects.length === 1 && p.selects[0].code === 61049315));
    });

  await branch(39210885, 'activation-limit',
    'The search resolves, then MST removes the Field. Another copy cannot activate until the next turn cycle.',
    ({ s, code, H, D, G, add, activate, play, offered, turn, inZone }) => {
      add([code], [mst], [3048768, D], [3048768, D]);
      activate();
      inZone(3048768, H);
      offered(play(mst), code, false);
      inZone(code, G);
      turn();
      offered(turn(), code, true);
      play();
      assert.equal(s.location(0, H).filter(c => c.code === 3048768).length, 2);
    });

  await branch(43034264, 'one-extra-only',
    'After a regular summon, the additional Qli Summon is consumed exactly once even with another legal Qli in hand.',
    ({ s, M, H, add, activate, inZone }) => {
      add([jerry], [91907707], [91907707]);
      activate();
      perform(s, 'summon', jerry);
      const idle = perform(s, 'summon', 91907707);
      inZone(91907707, H);
      inZone(91907707, M);
      assert.ok(!idle.summons.some(c => c.code === 91907707));
    });

  await branch(44139064, 'destruction-fails',
    'Compulsory Evacuation Device returns the targeted card to hand before destruction. City cannot add a roid.',
    ({ code, H, M, D, S, add, activate, play, inZone, links }) => {
      add([jerry, M], [18325492, D], [94192409, S, 1, 0, 8]);
      activate();
      play(code, { chainCodes: [94192409] });
      inZone(jerry, H);
      inZone(18325492, D);
      assert.equal(links(), 2);
    });

  await branch(47870325, 'decline-recovery',
    'Decline recovery on the attack. The Spell stays banished and regular battle damage applies.',
    ({ s, M, G, B, add, activate, turn, lp, inZone, links }) => {
      add([reborn, G], [jerry, M], [blue, M, 1]);
      activate({ codes: [reborn] });
      turn();
      enterBattle(s);
      battleAttack(s, blue, jerry, { yes: false });
      inZone(reborn, B);
      inZone(jerry, G);
      lp(6750, 8000);
      assert.equal(links(), 2);
    });

  await branch(49568943, 'second-field-lost',
    'Removing the opposing Field closes an already available same-column Special Summon.',
    ({ code, S, D, G, add, activate, play, inZone, offered }) => {
      add([75952542, D], [blue, S, 0, 2], [mst]);
      offered(activate(), code, true);
      offered(play(mst, { codes: [75952542] }), code, false);
      inZone(75952542, G);
      inZone(blue, S);
    });

  await branch(53039326, 'opposing-maintenance',
    'The opponent’s Guardian fails its upkeep in their End Phase. Lab lets that player search a replacement.',
    ({ M, G, D, H, S, code, add, activate, turn, inZone, links }) => {
      add([36623431], [45041488, M, 1], [45041488, D, 1]);
      activate();
      turn();
      turn({ chainCodes: [code] });
      inZone(code, S);
      inZone(45041488, G, 1);
      inZone(45041488, H, 1);
      assert.equal(links(), 2);
    });

  await branch(55276522, 'restriction-persists',
    'The restriction still prevents a Spellcaster procedure after MST removes the Field. It expires on the next turn.',
    ({ s, M, D, G, code, add, activate, play, inZone, turn }) => {
      add([14778250], [mst], [jerry], [37265642, D], [37721209, D], [45960523, D]);
      const available = idle => idle.special_summons.some(c => c.code === 14778250);
      const idle = activate({}, before => assert.equal(available(before), true));
      assert.equal(available(idle), false);
      assert.equal(available(play(mst)), false);
      inZone(code, G);
      turn();
      assert.equal(available(turn()), true);
      perform(s, 'special', 14778250);
      inZone(14778250, M);
    });

  await branch(58012707, 'effect-insect',
    'A direct attack deals zero damage but sending an Insect Effect Monster does not summon any copies.',
    ({ s, code, M, D, G, add, activate, turn, lp, inZone }) => {
      add([blue, M, 1], [86915847, D], [86915847, D]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, null, { chainCodes: [code] });
      lp(8000, 8000);
      inZone(86915847, G);
      inZone(86915847, D);
      assert.equal(s.location(0, M).length, 0);
    });

  await branch(59054773, 'attribute-reuse',
    'Clearing the Main Monster Zone is insufficient to reuse the same Attribute until the turn ends.',
    ({ code, M, add, activate, play, inZone, turn, offered }) => {
      add([3723262], [3723262], [hole]);
      activate();
      play();
      inZone(3723262, M);
      offered(play(hole), code, false);
      turn();
      offered(turn(), code, true);
      play();
      inZone(3723262, M);
    });

  await branch(60946968, 'alien-offense',
    'The attacking Alien defeats a 2000 ATK monster and deals 200 damage while the second enemy keeps its printed ATK.',
    ({ s, M, G, add, activate, turn, lp, inZone }) => {
      add([97127906, M], [alex, M, 1], [alex, M, 1, 1]);
      activate();
      turn();
      turn();
      enterBattle(s);
      battleAttack(s, 97127906, alex);
      inZone(alex, G, 1);
      inZone(97127906, M);
      assert.equal(s.card(1, M, 1).attack, 2000);
      lp(8000, 7800);
    });

  await branch(62314831, 'field-recovery',
    'After losing Visas, return Amritara to Deck and recover a different Field from the GY.',
    ({ code, M, H, D, G, add, activate, play, inZone }) => {
      add([56099748, M], [hole], [69408987, G]);
      activate();
      play(hole, { option: 2 });
      inZone(code, D);
      inZone(69408987, H);
      inZone(56099748, G);
    });

  await branch(64400161, 'damage-shield',
    'Fandora destroys the opposing monster and prevents effect damage that turn. The same Spell deals damage next turn cycle.',
    ({ M, G, add, activate, play, turn, inZone, lp }) => {
      [93850652, 94073244, 66740005, 67466547, 20345391].forEach((id, i) => add([id, M, 0, i]));
      add([blue, M, 1], [burn], [burn]);
      activate();
      play();
      inZone(blue, G, 1);
      play(burn);
      lp(8000, 8000);
      turn();
      turn();
      play(burn);
      lp(8000, 7500);
    });

  await branch(66750703, 'six-counters',
    'Both players’ Fire Fist Summons contribute. Spend six counters on the Beast-Warrior search and check the cost.',
    ({ s, H, D, code, add, activate, turn, inZone, counter }) => {
      for (let i = 0; i < 3; i++) add([6353603], [43748308, H, 1]);
      add([5053103, D]);
      activate();
      for (let i = 0; i < 6; i++) {
        perform(s, 'summon', i % 2 ? 43748308 : 6353603, { yes: false });
        assert.equal(counter(), i + 1);
        turn();
      }
      const index = reachIdle(s).activates.findIndex(c => c.code === code && c.description === (BigInt(code) << 20n) + 1n);
      assert.ok(index >= 0);
      s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_ACTIVATE, index });
      reachIdle(s);
      inZone(5053103, H);
      assert.equal(counter() ?? 0, 0);
    });

  await branch(69039982, 'target-evacuated',
    'Returning the targeted Link in response still bars its teammate from attacking for the rest of this turn.',
    ({ s, code, M, S, X, add, activate, play, turn, inZone }) => {
      add([72228247, M, 0, 5], [blue, M], [94192409, S, 1, 0, 8]);
      activate();
      turn();
      turn();
      play(code, { chainCodes: [94192409], codes: [72228247] });
      inZone(72228247, X);
      assert.equal(enterBattle(s).attacks.length, 0);
      leaveBattle(s);
      turn();
      turn();
      assert.deepEqual(enterBattle(s).attacks.map(c => c.code), [blue]);
    });

  await branch(69408987, 'position-lock-expires',
    'After a direct attack, the attacker turns to Defense. Its position lock expires naturally while Web stays in play.',
    ({ s, code, M, S, add, activate, turn, lp, inZone }) => {
      add([blue, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue);
      lp(5000, 8000);
      assert.equal(s.card(1, M).position, s.C.OcgPosition.FACEUP_DEFENSE);
      leaveBattle(s);
      turn();
      assert.equal(turn().pos_changes.length, 0);
      turn();
      assert.ok(turn().pos_changes.some(c => c.code === blue));
      inZone(code, S);
    });

  await branch(73206827, 'choose-tails',
    'Choose tails voluntarily for The Emperor, reducing both Arcana Force monsters by 500 ATK without a toss.',
    ({ s, M, add, activate }) => {
      add([61175706], [61175706, M, 0, 1]);
      activate();
      perform(s, 'summon', 61175706, { option: 1 });
      assert.equal(s.card(0, M).attack, 900);
      assert.equal(s.card(0, M, 1).attack, 900);
      assert.ok(!s.messages.some(m => m.type === s.C.OcgMessageType.TOSS_COIN));
    });

  await branch(75304793, 'five-counters',
    'Build five counters over successive turns. Spend them for effect damage and verify the ATK increase disappears.',
    ({ s, M, add, activate, play, turn, counter, lp }) => {
      add([31826057, M], [31826057, M, 1]);
      activate();
      for (let i = 1; i <= 5; i++) {
        if (i > 1) turn();
        play(31826057);
        assert.equal(counter(), i);
        assert.equal(s.card(0, M).attack, 900 + 100 * i);
      }
      play();
      assert.equal(counter() ?? 0, 0);
      assert.equal(s.card(0, M).attack, 900);
      lp(8000, 7400);
    });

  await branch(76869711, 'plant-revival',
    'After Konkon Sets a card, Monster Reborn offers only the Plant. The non-Plant stays in the GY.',
    ({ s, M, D, G, S, add, activate, play, inZone }) => {
      add([71734607, M], [69164989, D], [jerry, G], [blue, G], [reborn]);
      activate();
      play();
      inZone(69164989, S);
      play(reborn);
      inZone(jerry, M);
      inZone(blue, G);
      assert.ok(s.decisions.some(({ prompt: p }) => p.type === s.C.OcgMessageType.SELECT_CARD
        && p.selects.length === 1 && p.selects[0].code === jerry));
    });

  await branch(79698395, 'opponent-direct',
    'Realm makes Mothman unavailable as a battle target, letting the opponent attack directly past it.',
    ({ s, M, add, activate, play, turn, inZone, lp }) => {
      add([52350806, M], [blue, M, 1]);
      activate();
      play();
      turn();
      enterBattle(s);
      battleAttack(s, blue);
      lp(5000, 8000);
      inZone(52350806, M);
    });

  await branch(81380218, 'forced-position',
    'Enemy Controller forces an opposing attacker to Defense. The bonus appears immediately and ends on changing back.',
    ({ s, M, add, activate, play, turn }) => {
      add([blue, M, 1], [98045062]);
      activate();
      assert.equal(s.card(1, M).defense, 2500);
      play(98045062);
      assert.equal(s.card(1, M).defense, 3000);
      const index = turn().pos_changes.findIndex(c => c.code === blue);
      assert.ok(index >= 0);
      s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_POS_CHANGE, index });
      reachIdle(s);
      assert.equal(s.card(1, M).defense, 2500);
    });

  await branch(84504242, 'ritual-shield-renews',
    'The Ritual Monster survives attacks on consecutive opposing turns. A later card effect destroys it despite the protection.',
    ({ s, M, H, G, D, add, activate, play, turn, inZone }) => {
      add([69003792], [blue], [63056220, D], [blue, M, 1], [12580477, H, 1]);
      activate();
      play(69003792, { yes: false });
      for (let i = 0; i < 2; i++) {
        if (i) turn();
        turn();
        enterBattle(s);
        battleAttack(s, blue, 63056220);
        inZone(63056220, M);
        leaveBattle(s);
      }
      play(12580477);
      inZone(63056220, G);
    });

  await branch(89264428, 'replace-tribute',
    'With no other monster in hand, Mikpolar banishes a Level 8 Ursarctic from the GY instead of Tributing.',
    ({ s, M, B, G, add, activate, play, inZone, counter }) => {
      add([29537493], [28715905, G]);
      activate();
      play(29537493);
      inZone(29537493, M);
      inZone(28715905, B);
      assert.ok(s.card(0, B).reason & 0x80);
      assert.equal(counter(), 1);
    });

  await branch(90764871, 'extra-zone-only',
    'Two identical Fiend Links in different zones receive different ATK. The Extra Monster Zone bonus ends on removal.',
    ({ s, M, add, activate, play }) => {
      add([2857636, M, 0, 5], [2857636, M], [mst]);
      activate();
      assert.equal(s.card(0, M, 5).attack, 2900);
      assert.equal(s.card(0, M).attack, 1900);
      play(mst);
      assert.equal(s.card(0, M, 5).attack, 1900);
    });

  await branch(92481084, 'damage-source',
    'Effect damage stays at 500. Temple replaces 250 battle damage with 1000 and the defeated monster goes to the GY.',
    ({ s, H, M, G, add, activate, turn, play, lp, inZone }) => {
      add([jerry, M], [alex, M, 1], [burn, H, 1]);
      activate();
      turn();
      play(burn);
      lp(7500, 8000);
      enterBattle(s);
      battleAttack(s, alex, jerry);
      lp(6500, 8000);
      inZone(jerry, G);
    });

  await branch(94585852, 'battle-exclusion',
    'Battle destruction gives no search. Effect destruction of a second Soldier on the same turn allows the search.',
    ({ s, M, H, G, D, add, activate, turn, play, links, inZone }) => {
      add([49881766, M], [49881766, M, 0, 1], [72192100, D], [blue, M, 1], [12580477, H, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 49881766);
      inZone(49881766, G);
      inZone(72192100, D);
      assert.equal(links(), 1);
      leaveBattle(s);
      play(12580477);
      inZone(72192100, H);
      assert.equal(links(), 2);
    });

  await branch(99543666, 'mixed-material-battle',
    'Fuse hand and field materials. After the Fusion is destroyed, losing a Fairy by battle revives it.',
    ({ s, M, H, X, G, add, activate, turn, play, inZone, links }) => {
      add([blue], [blue], [blue, M], [12493482, M, 0, 1], [23995346, X], [alex, M, 1], [81510157, H, 1]);
      activate();
      play();
      inZone(23995346, M);
      assert.equal(s.location(0, G).filter(c => c.code === blue).length, 3);
      turn();
      play(81510157, { codes: [23995346] });
      inZone(23995346, G);
      enterBattle(s);
      battleAttack(s, alex, 12493482);
      inZone(12493482, G);
      inZone(23995346, M);
      assert.equal(links(), 3);
    });
  return scenarios;
}
