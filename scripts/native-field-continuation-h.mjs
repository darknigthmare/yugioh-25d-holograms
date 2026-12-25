import assert from 'node:assert/strict';
import {
  createNativeFieldScenarioRunner, perform, endTurn, enterBattle, battleAttack,
  leaveBattle, hasCode, requireChain, clone
} from './native-field-audit-harness.mjs';

const blue = 89631139, dark = 46986414, alex = 43096270, jerry = 23635815;
const mst = 5318639, hole = 53129443, reborn = 83764718, book = 14087893;
const upstart = 70368879;
const set = 8, defense = 4;

export async function runNativeFieldContinuationH(inputs, core) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, core);
  const branch = (field, name, description, exercise, options) =>
    run('continuation-h-' + field + '-' + name, [field], description, s => {
      const { HAND: H, MZONE: M, SZONE: S, GRAVE: G, DECK: D, EXTRA: X, REMOVED: B } = s.C.OcgLocation;
      const code = inputs.resources.canonicalCodeToSource?.get(field) ?? field;
      const add = (...rows) => rows.forEach(([id, zone = H, owner = 0, slot = 0, position]) =>
        s.add(id, owner, zone, slot, position));
      const play = (id = code, choices = {}) => perform(s, 'activate', id, choices);
      const activate = (choices = {}) => {
        s.baseDecks().start();
        const prompt = play(code, choices);
        requireChain(s, code);
        assert.equal(s.card(0, S, 5).code, code);
        return prompt;
      };
      const inZone = (id, zone, owner = 0) => assert.ok(hasCode(s, owner, zone, id),
        'Missing ' + id + ' from zone ' + zone + ' of player ' + owner);
      const offered = (prompt, value, id = code) =>
        assert.equal(prompt.activates.some(card => card.code === id), value, 'Activation availability of ' + id);
      const events = name => s.messages.filter(m => m.type === s.C.OcgMessageType[name]);
      const links = () => events('CHAINING').filter(m => m.code === code).length;
      const monster = (player = 0, index = 0) => s.card(player, M, index);
      const lp = (player = 0) => {
        const result = s.duel.queryField();
        s.queries.push({ query: { field: true }, result: clone(result) });
        return result.players[player].lp;
      };
      const turn = choices => endTurn(s, choices);
      const ownBattle = () => { turn(); turn(); return enterBattle(s); };
      add([field]);
      exercise({ s, code, H, M, S, G, D, X, B, add, activate, play, inZone, offered, events, links, monster,
        lp, turn, ownBattle });
    }, options);

  await branch(1003840, 'level-filter',
    'A Level 1 Tuner cannot recruit a second Jet Synchron. Adding a Level 3 Tuner by Normal Summon creates a legal tribute.',
    ({ s, M, D, G, add, activate, offered, play, inZone }) => {
      add([9742784, M], [9742784, D], [63977008]);
      offered(activate(), false);
      offered(perform(s, 'summon', 63977008), true);
      play(undefined, { codes: [63977008, 9742784] });
      inZone(63977008, G);
      assert.equal(s.location(0, M).filter(c => c.code === 9742784).length, 2);
    });

  await branch(2906939, 'lost-set-card',
    'Typhoon destroys the only Set target in response. With no surviving target the Ashtra card stays in the Deck.',
    ({ s, S, D, G, H, add, activate, play, inZone, links }) => {
      add([book, S, 0, 0, set], [mst, S, 1, 0, set], [1710647, D]);
      activate();
      play(undefined, { chainCodes: [mst], codes: [book] });
      inZone(book, G);
      inZone(mst, G, 1);
      inZone(1710647, D);
      assert.equal(s.location(0, H).length, 0);
      assert.equal(links(), 2);
    });

  await branch(5063379, 'attack-recruit',
    'An opposing attack recruits a Gladiator Beast during the Battle Phase and unlocks the End Phase Trap placement.',
    ({ s, M, S, D, add, activate, inZone, turn, links }) => {
      add([blue, M, 1], [4253484, D], [96216229, D]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 4253484);
      leaveBattle(s);
      inZone(4253484, M);
      turn();
      inZone(96216229, S);
      assert.equal(links(), 3);
    });

  await branch(10424147, 'magnus-from-grave',
    'Magnacarrier sends itself to summon Great Magnus using three differently named Mech Beasts entirely from the GY.',
    ({ s, code, M, G, X, add, activate, play, inZone }) => {
      add([85252081, G], [57031794, G], [11646785, G], [84025439, X]);
      activate();
      play();
      inZone(84025439, M);
      const magnus = s.card(0, M, 0, s.C.OcgQueryFlags.OVERLAY_CARD);
      assert.deepEqual(magnus.overlayCards.sort(), [11646785, 57031794, 85252081]);
      assert.deepEqual(s.location(0, G).map(c => c.code), [code]);
    });

  await branch(12845564, 'standby-threshold',
    'Destroying the sole Angelechy in the back row before the opposing Standby Phase prevents the Endgame draw.',
    ({ s, code, H, S, G, D, X, add, play, inZone }) => {
      add([17782288], [mst], [book], [81797573, X], [42410161, X]);
      s.baseDecks().start();
      play(17782288);
      play(17782288, { codes: [book, 81797573, 42410161] });
      play(code);
      requireChain(s, code);
      assert.equal(s.card(0, S, 5).code, code);
      inZone(42410161, S);
      play(mst, { codes: [42410161] });
      inZone(42410161, G);
      endTurn(s);
      inZone(code, S);
      inZone(dark, D);
      assert.equal(s.location(0, H).length, 0);
    });

  await branch(14442329, 'additional-normal',
    'An ordinary Normal Summon leaves only the additional Tuner Summon available. It does not allow a third Summon.',
    ({ s, M, add, activate, inZone }) => {
      add([jerry], [1498130], [9742784], [alex]);
      activate();
      const second = perform(s, 'summon', jerry);
      assert.deepEqual(second.summons.map(c => c.code).sort(), [1498130, 9742784]);
      assert.equal(perform(s, 'summon', 1498130).summons.length, 0);
      inZone(jerry, M);
      inZone(1498130, M);
    });

  await branch(16625614, 'spirit-message',
    'Destiny Board places its first letter as a Level 1 Normal Monster. The letter survives a subsequent Dark Hole.',
    ({ s, M, S, D, add, activate, play, inZone, monster, turn }) => {
      add([94212438, S, 0, 0, set], [31893528, D], [hole], [blue, M, 1]);
      activate();
      play(94212438);
      turn();
      turn();
      inZone(31893528, M);
      const letter = monster();
      assert.deepEqual([letter.level, letter.attack, letter.defense], [1, 0, 0]);
      play(hole);
      inZone(31893528, M);
      assert.equal(s.location(1, M).length, 0);
    });

  await branch(17782288, 'destroyed-monster',
    'After Dark Hole destroys the Angelechy monster, the Field recovers its Continuous Spell as a monster.',
    ({ M, S, G, X, add, activate, play, inZone, links }) => {
      add([book], [hole], [81797573, X], [42410161, X]);
      activate();
      play(undefined, { codes: [book, 81797573, 42410161] });
      inZone(42410161, S);
      play(hole);
      inZone(81797573, G);
      inZone(42410161, M);
      assert.equal(links(), 3);
    });

  await branch(20212491, 'graveyard-material',
    'Street attaches Happy Memory from the GY to an opposing Purrely Xyz at the End Phase.',
    ({ s, M, G, add, activate, links, turn }) => {
      add([24434049, M, 1], [82105704, G]);
      activate();
      turn();
      assert.equal(links(), 2);
      assert.equal(s.location(0, G).length, 0);
      assert.deepEqual(s.card(1, M, 0, s.C.OcgQueryFlags.OVERLAY_CARD).overlayCards, [82105704]);
    });

  await branch(23377425, 'other-column',
    'An S-Force monster survives an attack from the same column, but not a second attack from a different column.',
    ({ s, code, M, G, add, activate, inZone, turn, links, lp }) => {
      add([95974848, M], [blue, M, 1, 4], [dark, M, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, blue, 95974848, { chainCodes: [code] });
      inZone(95974848, M);
      assert.equal(lp(), 6800);
      battleAttack(s, dark, 95974848, { chainCodes: [code] });
      inZone(95974848, G);
      assert.equal(lp(), 6100);
      assert.equal(links(), 2);
    });

  await branch(26493435, 'counters-persist',
    'The counters from two successive Utopia Summons still boost a later monster after both Xyz leave the field.',
    ({ s, M, X, add, activate, play, monster }) => {
      add([alex, M], [alex, M, 0, 1], [84013237, X], [56840427, X], [hole], [jerry], [mst]);
      activate();
      perform(s, 'special', 84013237);
      perform(s, 'special', 56840427);
      play(hole);
      perform(s, 'summon', jerry);
      assert.equal(monster().attack, 2150);
      play(mst);
      assert.equal(monster().attack, 1750);
    });

  await branch(28120197, 'reverse-side',
    'The Field controller attacking an opposing Rock in Defense takes the doubled battle damage.',
    ({ s, M, add, activate, ownBattle, lp }) => {
      add([jerry, M], [13039848, M, 1, 0, defense]);
      activate();
      ownBattle();
      battleAttack(s, jerry, 13039848);
      assert.deepEqual([lp(), lp(1)], [7500, 8000]);
    });

  await branch(30336082, 'own-book',
    'Two Books target the same FIRE Dragon in Main Phase 1. Only the controller’s Book changes its position.',
    ({ M, G, S, add, activate, play, monster, inZone }) => {
      add([91810826, M], [book], [upstart], [book, S, 1, 0, set]);
      activate();
      play(upstart, { chainSelect: p => p.player === 1 && p.selects[0]?.code === book ? 0 : null });
      inZone(book, G, 1);
      assert.equal(monster().position, 1);
      play(book);
      inZone(book, G);
      assert.equal(monster().position, set);
    });

  await branch(33407125, 'fiend-from-hand',
    'A non-Labrynth Normal Trap allows the Field to Special Summon Summoned Skull directly from the hand.',
    ({ M, S, G, add, activate, play, inZone, links }) => {
      add([12607053, S, 0, 0, set], [70781052]);
      activate();
      play(12607053);
      inZone(12607053, G);
      inZone(70781052, M);
      assert.equal(links(), 2);
    });

  await branch(34771947, 'banished-guardian',
    'Move the banished Suijin into the back row as a Continuous Spell while Kazejin remains in the hand.',
    ({ s, H, S, B, add, activate, play, inZone }) => {
      add([98434877, B], [62340868]);
      activate();
      play(undefined, { codes: [98434877] });
      inZone(62340868, H);
      assert.equal(s.location(0, B).length, 0);
      const suijin = s.card(0, S, 0);
      assert.deepEqual([suijin.code, suijin.type], [98434877, 0x20002]);
    });

  await branch(36099620, 'symmetric-stats',
    'Milling from the opponent’s Deck does not count. Milling from the owner’s Deck boosts both players’ Lightsworn.',
    ({ M, H, add, activate, play, monster, turn }) => {
      add([96235275, M], [96235275, M, 1], [81439173], [81439173, H, 1]);
      activate();
      play(81439173);
      assert.deepEqual([monster().attack, monster(1).attack], [1900, 1900]);
      turn();
      play(81439173);
      assert.deepEqual([monster().attack, monster(1).attack], [1900, 1900]);
    });

  await branch(38391684, 'opposing-enabler',
    'An opposing Daedalus reduces the Levels of both players’ monsters, including one still in the hand.',
    ({ s, H, M, add, activate, monster }) => {
      add([64603351, M, 1], [alex, M], [blue]);
      activate();
      assert.deepEqual([monster().level, monster(1).level, s.card(0, H).level], [3, 6, 7]);
    });

  await branch(41418852, 'calling-end-phase',
    'The lone Gate summoned by the copied Numeron Calling is banished during the End Phase.',
    ({ M, D, G, B, X, add, activate, play, inZone, turn }) => {
      add([77402960, D], [15232745, X]);
      activate();
      play();
      inZone(77402960, G);
      inZone(15232745, M);
      turn();
      inZone(15232745, B);
    });

  await branch(43940008, 'tie',
    'Both players revealing Dark Magician tie on ATK. Both can Special Summon from their hands.',
    ({ s, H, M, B, add, activate, turn, inZone }) => {
      add([jerry], [alex, H, 1]);
      activate();
      turn({ yes: false });
      enterBattle(s);
      inZone(dark, B);
      inZone(dark, B, 1);
      inZone(jerry, M);
      inZone(alex, M, 1);
    });

  await branch(47596607, 'effect-destruction',
    'Avian is ineligible after destruction by Dark Hole. Reviving it and losing it in battle qualifies the same copy for Hero City.',
    ({ s, M, G, add, activate, play, inZone, offered, turn }) => {
      const avian = 21844576;
      add([avian, M], [hole], [reborn], [alex, s.C.OcgLocation.HAND, 1]);
      activate();
      offered(play(hole), false);
      inZone(avian, G);
      play(reborn);
      turn();
      perform(s, 'summon', alex);
      enterBattle(s);
      battleAttack(s, alex, avian);
      leaveBattle(s);
      offered(turn(), true);
      inZone(avian, G);
      play();
      inZone(avian, M);
    });

  await branch(49370016, 'different-copies',
    'Two banishable Ze Amin copies and two summoning candidates are available. Only one copy of each changes zone this turn.',
    ({ s, H, M, G, B, add, activate, play, offered }) => {
      add([19535693, G], [19535693, G], [82041999], [82041999]);
      offered(activate(), true);
      offered(play(), false);
      for (const [zone, id] of [[G, 19535693], [B, 19535693], [H, 82041999], [M, 82041999]]) {
        assert.deepEqual(s.location(0, zone).map(c => c.code), [id]);
      }
    });

  await branch(52518793, 'opposing-deck',
    'An opposing Emergency Teleport adds a counter and boosts Gladiator Beasts on both sides. A revival adds no counter.',
    ({ s, H, M, S, D, G, add, activate, play, monster, turn }) => {
      add([4253484, M], [4253484, M, 1], [67723438, H, 1], [59438930, D, 1], [blue, G], [reborn, H, 1]);
      activate();
      turn();
      play(67723438);
      assert.deepEqual([monster().attack, monster(1).defense], [800, 2200]);
      play(reborn, { codes: [blue] });
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [1]);
    });

  await branch(54306223, 'turn-face-down',
    'Turning a monster face-down clears its Venom Counter. The next End Phase only adds a counter on the face-up monster.',
    ({ M, H, add, activate, play, monster, turn, links }) => {
      add([blue, M], [dark, M, 1], [book, H, 1]);
      activate();
      turn();
      assert.deepEqual([monster().attack, monster(1).attack], [2500, 2000]);
      play(book, { codes: [blue] });
      turn();
      assert.equal(monster().position, set);
      assert.equal(monster().counters[0x1009] ?? 0, 0);
      assert.equal(monster(1).attack, 1500);
      assert.equal(links(), 3);
    });

  await branch(56787189, 'opposing-link',
    'The opposing Link Summon of Link Spider lets the controller search Fallen of Albaz without a Fusion Summon.',
    ({ s, H, M, D, X, add, activate, inZone, links, turn }) => {
      add([68468459, D], [alex, M, 1], [98978921, X, 1]);
      activate();
      turn();
      perform(s, 'special', 98978921);
      inZone(68468459, H);
      inZone(98978921, M, 1);
      assert.equal(links(), 2);
    });

  await branch(59048135, 'summoned-first',
    'A prior non-Heraldic Normal Summon suppresses the search for the entire turn. Its availability returns next turn.',
    ({ s, H, G, D, add, activate, play, turn, offered, inZone }) => {
      add([19310321], [84220251, D], [jerry]);
      offered(activate(), true);
      offered(perform(s, 'summon', jerry), false);
      turn();
      offered(turn(), true);
      play();
      inZone(19310321, G);
      inZone(84220251, H);
    });

  await branch(60600821, 'unlock',
    'Lock every vacant Main Monster Zone, then remove Spring. Typhoon restores the Normal Summon and removes the 1600 ATK boost.',
    ({ s, M, add, activate, play, monster, events }) => {
      add([jerry, M, 0, 2], [mst], [alex]);
      activate();
      assert.equal(play().summons.length, 0);
      assert.equal(events('FIELD_DISABLED').at(-1).field_mask, 0b11011);
      assert.equal(monster(0, 2).attack, 3350);
      assert.ok(play(mst).summons.some(c => c.code === alex));
      assert.equal(events('FIELD_DISABLED').at(-1).field_mask, 0);
      assert.equal(monster(0, 2).attack, 1750);
      perform(s, 'summon', alex);
      assert.equal(monster().code, alex);
    });

  await branch(62200831, 'revived-shari',
    'Special Summoning Shari from the GY stacks another Gunkan. Upstart Goblin draws exactly that card.',
    ({ H, G, D, add, activate, play, links, inZone }) => {
      add([24639891, G], [61027400, D], [reborn], [upstart]);
      activate();
      play(reborn);
      assert.equal(links(), 2);
      play(upstart);
      inZone(61027400, H);
    });

  await branch(64230128, 'recover-from-grave',
    'The Adventurer Token destroys a defender with no battle damage. The Field deals 700 and recovers Lost Flowers from the GY.',
    ({ s, H, M, G, add, activate, play, inZone, ownBattle, monster, lp }) => {
      add([3285551], [91228233, G], [68638985, M, 1, 0, defense]);
      activate();
      play(3285551);
      const token = monster();
      assert.ok(token.type & s.C.OcgType.TOKEN);
      ownBattle();
      battleAttack(s, token.code, 68638985);
      leaveBattle(s);
      assert.equal(lp(1), 7300);
      play();
      inZone(91228233, H);
    });

  await branch(66059345, 'xyz-lock',
    'The one-material Xyz procedure leaves an independent Normal Monster on the field but excludes a previously legal Link Summon.',
    ({ s, M, D, X, add, activate, play, inZone, lp }) => {
      add([jerry, M], [alex, M, 0, 1], [98978921, X], [70597485, X],
        ...[blue, jerry, book, mst, hole].map(id => [id, D]));
      const canLink = prompt => prompt.special_summons.some(c => c.code === 98978921);
      assert.ok(canLink(activate()));
      assert.equal(canLink(play()), false);
      assert.equal(lp(), 6500);
      inZone(alex, M);
      inZone(70597485, M);
      inZone(98978921, X);
      assert.equal(s.location(0, D).length, 5);
    });

  await branch(68337209, 'trap-from-grave',
    'Underground banishes its Trap from the GY, preserving a second eligible card in hand and blocking a second Field activation.',
    ({ s, code, H, G, B, add, activate, inZone, offered }) => {
      add([code], [94722358, G], [20726052]);
      offered(activate({ codes: [94722358] }), false);
      inZone(94722358, B);
      inZone(20726052, H);
      assert.equal(s.location(0, G).length, 0);
    });

  await branch(69299029, 'lost-threshold',
    'One Set card is insufficient. Setting Apophis by Field effect enables a search until Typhoon destroys the other Set Spell.',
    ({ s, S, D, G, add, activate, play, inZone, offered }) => {
      add([89194033, D], [28649820, D], [book, S, 0, 0, set], [mst]);
      offered(activate(), true);
      inZone(28649820, S);
      offered(play(mst, { codes: [book] }), false);
      inZone(book, G);
      inZone(89194033, D);
      assert.equal(s.card(0, S, 1).position & set, set);
    });

  await branch(72043279, 'main-deck-boost',
    'Sending a Level 7 Evil HERO from the Main Deck boosts the battling Fiend by 1400 and the bonus expires on the following turn.',
    ({ s, M, G, D, add, activate, ownBattle, monster, lp, inZone, turn }) => {
      add([95943058, M], [58554959, D], [dark, M, 1]);
      activate();
      ownBattle();
      battleAttack(s, 95943058, dark);
      leaveBattle(s);
      inZone(58554959, G);
      inZone(dark, G, 1);
      assert.equal(monster().attack, 3000);
      assert.equal(lp(1), 7500);
      turn();
      assert.equal(monster().attack, 1600);
    });

  await branch(75041269, 'early-destruction',
    'Three Clock Counters are insufficient to summon Dreadmaster. Destroying Prison one turn early leaves him in the Deck.',
    ({ s, code, H, S, G, D, add, activate, play, inZone, turn }) => {
      add([40591390, D], [mst, H, 1]);
      activate();
      for (let i = 0; i < 5; i++) turn();
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [3]);
      play(mst);
      inZone(code, G);
      inZone(40591390, D);
    });

  await branch(76375976, 'attack-lock',
    'The side with more monsters cannot attack. Removing Mine in Main Phase 2 restores both attackers next turn.',
    ({ s, H, M, G, code, add, activate, turn, inZone }) => {
      add([alex, M], [blue, M, 1], [dark, M, 1, 1], [mst, H, 1]);
      activate();
      turn();
      assert.equal(enterBattle(s).attacks.length, 0);
      leaveBattle(s);
      perform(s, 'activate', mst);
      inZone(code, G);
      turn();
      turn();
      assert.deepEqual(enterBattle(s).attacks.map(c => c.code).sort(), [dark, blue]);
    });

  await branch(78082039, 'reanimation',
    'A Beast loses exactly 100 ATK when Monster Reborn removes a monster from the GY. Neither Spell in the GY replaces it.',
    ({ M, G, add, activate, play, monster }) => {
      add([549481, M], [blue, G], [book, G], [dark, G], [reborn]);
      activate();
      assert.equal(monster().attack, 700);
      play(reborn, { codes: [blue] });
      assert.equal(monster().attack, 600);
      assert.equal(monster(0, 1).attack, 3000);
    });

  await branch(81231742, 'control-switch',
    'Change of Heart grants the owner’s ATK bonus to a borrowed monster. The opponent regains it without any bonus.',
    ({ M, add, activate, play, monster, turn }) => {
      add([blue, M, 1], [4031928]);
      activate();
      assert.equal(monster(1).attack, 3000);
      play(4031928);
      assert.equal(monster().attack, 3300);
      turn();
      assert.deepEqual([monster(1).attack, monster(1).defense], [3000, 2500]);
    });

  await branch(84335863, 'bad-prediction',
    'Declaring Spell when the normal draw is a monster reveals it but gives no ATK bonus to a Level 8 Synchro.',
    ({ code, H, M, add, activate, turn, monster, inZone, events }) => {
      add([44508094, M]);
      activate();
      turn();
      turn({ chainCodes: [code], option: 1 });
      inZone(dark, H);
      assert.ok(events('CONFIRM_DECKTOP').length);
      assert.equal(monster().attack, 2500);
    }, { team1: { drawCountPerTurn: 1 } });

  await branch(88288421, 'opponent-bonus',
    'A Dragon summoned by the opponent matches an existing Dragon and gains 1000 ATK and DEF. The original monster stays unchanged.',
    ({ s, H, M, add, activate, monster, turn }) => {
      add([blue, M], [alex, H, 1]);
      activate();
      turn();
      perform(s, 'summon', alex);
      assert.deepEqual([monster(1).attack, monster(1).defense], [3000, 1100]);
      assert.equal(monster().attack, 3000);
    });

  await branch(90351981, 'delayed-recovery',
    'Typhoon sends Babel to the GY. Its recovery is unavailable until the next owner turn and costs a hand card.',
    ({ code, H, G, add, activate, play, turn, offered, inZone }) => {
      add([mst], [blue]);
      activate();
      offered(play(mst), false);
      inZone(code, G);
      turn();
      offered(turn(), true);
      play();
      inZone(code, H);
      inZone(blue, G);
    });

  await branch(92107604, 'crow-response',
    'D.D. Crow banishes one of two targeted Runick Spells. Fountain recycles the survivor and draws just one card.',
    ({ s, code, H, D, G, B, add, activate, play, inZone }) => {
      const crow = 24508238, tip = 31562086, slumber = 67835547;
      add([20618850], [tip, G], [slumber, G], [crow, H, 1], [blue, D],
        ...[jerry, alex, blue, book, mst].map(id => [id, D, 1]));
      activate();
      let targeted = false;
      play(20618850, {
        chainSelect: p => {
          const index = p.selects.findIndex(c => c.code === code || (targeted && c.code === crow));
          return index < 0 ? null : index;
        },
        select: p => {
          if (p.player === 1) return [tip];
          targeted = true;
          return [tip, slumber];
        }
      });
      requireChain(s, crow);
      inZone(tip, B);
      inZone(slumber, D);
      assert.equal(s.location(0, H).length, 1);
    });

  await branch(94317736, 'opposing-benefit',
    'The opponent can activate the Field during their Main Phase 2. They alone gain 500 LP and cannot use it twice.',
    ({ s, add, activate, turn, offered, play, lp }) => {
      add([jerry]);
      activate();
      offered(turn(), false);
      enterBattle(s);
      offered(leaveBattle(s), true);
      offered(play(), false);
      assert.deepEqual([lp(), lp(1)], [8000, 8500]);
    });

  await branch(97254001, 'summer-to-spring',
    'Summer replaces itself with Spring from hand at the opposing End Phase. All four counters become a 1600 ATK bonus.',
    ({ s, M, S, add, activate, play, turn, inZone, monster }) => {
      add([60600821], [jerry, M], [blue, M, 1]);
      activate();
      play();
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [4]);
      turn();
      turn();
      inZone(60600821, S);
      assert.deepEqual(Object.values(s.card(0, S, 5).counters), [4]);
      assert.equal(monster().attack, 3350);
    });
  return scenarios;
}
