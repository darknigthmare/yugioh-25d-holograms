import assert from 'node:assert/strict';
import {
  createNativeFieldScenarioRunner, perform, endTurn, enterBattle,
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

export async function runNativeFieldContinuationJ(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // The fixtures end at Start. All movements, prompts and outcomes are native.
  const branch = (field, label, description, exercise, fixtureOptions) =>
    run('continuation-j-' + field + '-' + label, [field], description, s => {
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
      const remove = (target = code) => play(mst, { codes:[target] });
      const interrupt = { chainCodes:[mst], codes:[code] };
      const special = (id, choices) => perform(s, 'special', id, choices);
      const summon = (id, choices) => perform(s, 'summon', id, choices);
      const absent = (id, zone, player = 0) => assert.ok(!hasCode(s, player, zone, id));
      const ownBattle = (choices = {}) => { turn(); turn(); return enterBattle(s, choices); };
      const hit = (attacker, defender, choices) => battleAttack(s, attacker, defender, choices);
      add([field]);
      exercise({ s, code, H, M, S, G, D, X, B, add, activate, play, inZone, stat, atk, turn, fieldLinks, offered,
        remove, interrupt, special, summon, absent, ownBattle, hit });
    }, fixtureOptions);

  await branch(1295111, 'shared-damage-limit',
    'Two attacks with separate potential Link targets share a single LP payment and recovery.',
    ({ s, M, add, activate, ownBattle, hit, atk, fieldLinks }) => {
      add([87871125,M], [98978921,M,0,1], [blue,M,0,2], [dark,M,0,3], [jerry,M,1], [alex,M,1,1]);
      activate();
      ownBattle();
      hit(blue,jerry,{ codes:[87871125] });
      hit(dark,alex);
      atk(0);
      atk(1000,0,1);
      assert.equal(lp(s)[0],8800);
      assert.equal(fieldLinks(),2);
    });

  await branch(4215636, 'opposing-graveyard',
    'A destroyed opposing WIND monster goes to the wrong GY. The later own WIND destruction still permits recruitment.',
    ({ M, G, D, add, activate, play, summon, inZone, fieldLinks }) => {
      add([76812113,M,1], [31467949,D], [hole], [hole], [76812113]);
      activate();
      play(hole);
      inZone(76812113,G,1);
      inZone(31467949,D);
      assert.equal(fieldLinks(),1);
      summon(76812113);
      play(hole);
      inZone(31467949,M);
      assert.equal(fieldLinks(),2);
    });

  await branch(6909330, 'strict-life-threshold',
    'Z-ONE is in the GY but a Normal Summon with ATK equal to the remaining LP cannot trigger the destruction.',
    ({ s, code, S, M, G, add, play, summon, inZone, fieldLinks }) => {
      add([mst], [46130346,S,0,0,8], [62499965,G], [jerry]);
      s.baseDecks().start();
      play(mst,{ codes:[46130346] });
      play(code);
      requireChain(s,code);
      summon(jerry);
      assert.equal(fieldLinks(),1);
      inZone(jerry,M);
      assert.deepEqual(lp(s),[1750,8000]);
    }, { team1:{ startingLP:1750 } });

  await branch(11808215, 'opposing-battle-rolls',
    'In the opposing Battle Phase the dice resolve for both sides, including two monsters sharing the same modifier.',
    ({ s, code, M, add, activate, turn, atk }) => {
      add([alex,M], [blue,M,1], [dark,M,1,1]);
      activate();
      turn();
      enterBattle(s,{ chainCodes:[code] });
      const rolls = events(s,'TOSS_DICE');
      assert.equal(rolls.length,2);
      const expected = (value,n) => [0,value-1000,value+1000,value-500,value+500,value/2,value*2][n];
      const a = rolls.find(r => r.player === 0).results[0];
      const b = rolls.find(r => r.player === 1).results[0];
      atk(expected(2000,a));
      atk(expected(3000,b),1);
      atk(expected(2500,b),1,1);
      leaveBattle(s);
      turn();
      atk(2000);
      atk(3000,1);
    }, { seed:[0x9837652fde82136n,0x762732439564283n,3n,4n] });

  await branch(13764602, 'token-requires-avatar',
    'The searched monster in hand cannot satisfy the Token condition. Summoning it unlocks exactly one Token.',
    ({ s, M, D, add, activate, summon, offered, play, fieldLinks }) => {
      add([11759079,D]);
      offered(activate(),false);
      offered(summon(11759079,{ yes:false }),true);
      offered(play(),false);
      assert.equal(s.location(0,M).length,2);
      assert.equal(fieldLinks(),2);
      assert.ok(s.card(0,M,1).type & 0x4000);
      assert.equal(s.card(0,M,1).attack,0);
      assert.equal(s.card(0,M,1).level,2);
    });

  await branch(15635751, 'revive-artorigus',
    'Banish Camelot to place Round Table from GY and choose the monster revival branch in lieu of an Equip search.',
    ({ code, G, S, M, B, add, activate, play, inZone }) => {
      add([55742055,G], [92125819,G]);
      activate();
      play();
      inZone(code,B);
      inZone(55742055,S);
      inZone(92125819,M);
    });

  await branch(17255673, 'unequipped-attacker',
    'A non-Mikanko attacking beside a Mikanko does not lock opposing Sakuretsu Armor out of the attack window.',
    ({ s, M, S, G, add, activate, ownBattle, hit, inZone }) => {
      add([18377261,M], [blue,M,0,1], [jerry,M,1], [56120475,S,1,0,8]);
      activate();
      ownBattle();
      hit(blue,jerry,{ chainCodes:[56120475] });
      requireChain(s,56120475);
      inZone(blue,G);
      inZone(jerry,M,1);
      inZone(56120475,G,1);
    });

  await branch(18720257, 'interrupt-extra-normal',
    'Destroy Forecast in response to its extra Normal Summon. The ordinary Normal Summon stays and the Painter stays in hand.',
    ({ s, H, S, M, G, code, add, activate, play, summon, inZone, interrupt, fieldLinks }) => {
      add([28806532], [jerry], [mst,S,1,0,8]);
      activate();
      summon(jerry);
      play(code,interrupt);
      assert.equal(fieldLinks(),2);
      requireChain(s,mst);
      inZone(jerry,M);
      inZone(28806532,H);
      inZone(code,G);
    });

  await branch(22198672, 'opposing-link-movement',
    'Move the opposing Link Spider from its Extra Monster Zone into the Main Zone it points to without changing controllers.',
    ({ s, M, add, activate, play, stat, absent }) => {
      add([98978921,M,1,5]);
      activate();
      play();
      assert.equal(stat(1,1).code,98978921);
      absent(98978921,M);
      assert.equal(events(s,'MOVE').filter(m => m.card === 98978921).length,1);
    });

  await branch(25163979, 'co-link-damage',
    'A co-linked monster is destroyed by the opposing Blue-Eyes without battle damage. The survivor loses the protection.',
    ({ s, M, G, add, activate, turn, hit, inZone }) => {
      add([13143275,M], [75452921,M,0,1], [blue,M,1], [dark,M,1,1]);
      activate();
      turn();
      enterBattle(s);
      hit(blue,13143275);
      inZone(13143275,G);
      assert.equal(lp(s)[0],8000);
      hit(dark,75452921);
      assert.equal(lp(s)[0],7100);
    });

  await branch(26984177, 'return-search',
    'With no other card in hand, put the searched Horus itself on the bottom and check the turn limit.',
    ({ s, H, D, add, activate, play, offered, inZone }) => {
      add([84941194,D], [11335209,D]);
      activate();
      offered(play(undefined,{ codes:[84941194] }),false);
      assert.equal(s.location(0,H).length,0);
      assert.equal(s.location(0,D)[0].code,84941194);
      inZone(11335209,D);
    });

  await branch(29400787, 'one-sided-protection',
    'Parade’s controller takes battle damage, while the opponent takes none in the next turn.',
    ({ s, M, add, activate, turn, hit }) => {
      add([jerry,M], [blue,M,1], [dark,M,0,1], [alex,M,1,1]);
      activate();
      turn();
      enterBattle(s);
      hit(blue,jerry);
      assert.deepEqual(lp(s),[6750,8000]);
      leaveBattle(s);
      turn();
      enterBattle(s);
      hit(dark,alex);
      assert.deepEqual(lp(s),[6750,8000]);
    });

  await branch(32354768, 'xyz-draw-discard',
    'A genuine Rank 4 Xyz Summon with Zefra material triggers a draw and discard after the initial search.',
    ({ s, M, D, G, X, add, activate, special, inZone, fieldLinks }) => {
      add([21495657,D], [22617205,M], [alex,M,0,1], [84013237,X]);
      activate();
      special(84013237,{ codes:[21495657] });
      inZone(84013237,M);
      inZone(21495657,G);
      assert.equal(fieldLinks(),2);
      assert.equal(events(s,'DRAW').length,1);
    });

  await branch(33773528, 'banished-attraction',
    'Recycle a banished Attraction by exchanging an equipped Trap and verify its new face-down position.',
    ({ s, M, S, B, G, add, activate, play, turn, inZone, absent }) => {
      add([29867611,S,0,0,8], [66984907,B], [blue,M,1]);
      activate();
      play(29867611);
      turn();
      inZone(29867611,G);
      inZone(66984907,S);
      absent(66984907,B);
      assert.ok(s.card(0,S,0).position & 10);
    });

  await branch(35487920, 'attack-cost-interrupted',
    'An opposing MST removes Channel in response to its attack negation. The Tribute is paid but the attack can replay.',
    ({ s, code, M, S, G, add, activate, turn, hit, inZone, fieldLinks }) => {
      add([36326160,M], [jerry,M,0,1], [blue,M,1], [mst,S,1,0,8]);
      activate();
      turn();
      enterBattle(s);
      hit(blue,jerry,{ chainCodes:[code,mst], select:p => p.selects.some(c=>c.code===code) ? [code] : undefined });
      requireChain(s,mst);
      assert.equal(fieldLinks(),2);
      inZone(36326160,G);
      inZone(code,G);
      inZone(jerry,G);
      assert.equal(events(s,'RECOVER').at(-1).amount,500);
      assert.equal(events(s,'DAMAGE').at(-1).amount,1250);
      assert.equal(lp(s)[0],7250);
    });

  await branch(37654623, 'opposing-token',
    'Resolve the Token and search together. The opposing Token is a Level 6 Machine with exactly 2000 ATK and DEF.',
    ({ H, D, add, activate, play, stat, offered, inZone }) => {
      add([22912101,D]);
      activate();
      offered(play(),false);
      const token = stat(1);
      assert.deepEqual([token.attack, token.defense, token.level],[2000,2000,6]);
      assert.ok(token.type & 0x4000);
      assert.equal(BigInt(token.race),32n);
      assert.equal(token.code,37654624);
      inZone(22912101,H);
    });

  await branch(39513225, 'single-xyz-removed',
    'Both players lose exactly 400 LP for one Xyz. Removing it before the next End Phase prevents a second loss.',
    ({ s, H, M, add, activate, turn, play }) => {
      add([84013237,M], [hole,H,1]);
      activate();
      turn();
      assert.deepEqual(lp(s),[7600,7600]);
      play(hole);
      turn();
      assert.deepEqual(lp(s),[7600,7600]);
    });

  await branch(43175858, 'battle-replacement',
    'Toon Kingdom replaces battle destruction with a fourth face-down banish. Battle damage still applies.',
    ({ s, D, B, M, add, activate, turn, hit, inZone, stat }) => {
      add([42386471,M], [blue,M,1], [blue,D], [dark,D], [alex,D], [jerry,D]);
      activate();
      const attack = stat().attack;
      turn();
      enterBattle(s);
      hit(blue,42386471);
      inZone(42386471,M);
      assert.equal(s.location(0,B).length,4);
      const banishes = events(s,'MOVE').filter(m => m.to.location===B);
      assert.equal(banishes.length,4);
      assert.ok(banishes.every(m => m.to.position & s.C.OcgPosition.FACEDOWN));
      assert.equal(lp(s)[0],5000+attack);
    });

  await branch(44710391, 'level-ten-disappears',
    'Flipping the only Level 10 face-down restores targeting and lets MST destroy Geoglyph.',
    ({ M, G, code, add, activate, play, remove, inZone, offered }) => {
      add([63941210,M,1], [mst], [book]);
      offered(activate(),false,mst);
      offered(play(book),true,mst);
      remove();
      inZone(code,G);
    });
  await branch(48015771, 'fifth-counter',
    'A Normal Summon does not count. Five Special Summons across both turns fall exactly one short of destruction protection.',
    ({ s, H, S, G, code, add, activate, turn, summon, special, remove, inZone }) => {
      add([jerry], [45894482], [45894482], [45894482], [45894482,H,1], [45894482,H,1], [mst,H,1]);
      activate();
      summon(jerry);
      for (let n=0;n<3;n++) special(45894482);
      assert.deepEqual(Object.values(s.card(0,S,5).counters),[3]);
      turn();
      special(45894482);
      special(45894482);
      assert.deepEqual(Object.values(s.card(0,S,5).counters),[5]);
      remove();
      inZone(code,G);
    });

  await branch(50433147, 'replaced-not-destroyed',
    'Replacing the Field sends it to the GY without destroying it, preserving both Nordic monsters.',
    ({ s, code, S, G, M, add, activate, play, fieldLinks, inZone }) => {
      add([2333365,M], [2333365,M,1], [63035430]);
      activate();
      play(63035430);
      inZone(code,G);
      inZone(63035430,S);
      inZone(2333365,M);
      inZone(2333365,M,1);
      assert.equal(fieldLinks(),1);
      assert.equal(s.card(0,G).reason & 1,0);
    });

  for (const [field,hero,value] of [[53527835,13093792,1400], [63035430,21844576,1000]]) {
    await branch(field, 'equal-attack',
      'At equal ATK the attacking HERO gets no bonus. Both monsters are destroyed without battle damage.',
      ({ s, M, G, add, activate, ownBattle, hit, atk, inZone }) => {
        add([hero,M], [hero,M,1]);
        activate();
        ownBattle();
        atk(value);
        atk(value,1);
        hit(hero,hero,{ yes:false });
        inZone(hero,G);
        inZone(hero,G,1);
        assert.deepEqual(lp(s),[8000,8000]);
      });
  }

  await branch(55742055, 'nine-names',
    'Recover Artorigus with nine names, then use the six-name effect to Special Summon it in the same End Phase.',
    ({ s, code, H, M, G, add, activate, turn, inZone, fieldLinks }) => {
      add(...[92125819,53550467,47120245,59057152,13391185,19680539,30575681,57690191,73359475].map(id => [id,G]));
      activate();
      turn({ chainCodes:[code], codes:[92125819] });
      assert.deepEqual(events(s,'MOVE').filter(m=>m.card===92125819).map(m=>[m.from.location,m.to.location]),[[G,H],[H,M]]);
      inZone(92125819,M);
      assert.equal(fieldLinks(),3);
    });

  await branch(58406094, 'opposing-turn-return',
    'Compulsory returns the Level 7 LIGHT Dragon on the opponent’s turn. No draw is offered that turn.',
    ({ s, M, S, G, H, add, activate, turn, play, inZone, fieldLinks }) => {
      add([6740720,M], [94192409,S,1,0,8]);
      activate();
      turn();
      play(94192409);
      inZone(6740720,H);
      inZone(94192409,G,1);
      assert.equal(fieldLinks(),1);
      assert.equal(events(s,'DRAW').length,0);
    });

  await branch(59687381, 'uncovered-after-bounce',
    'Returning the monster opens its former column to an opposing MST without removing Defense Zone.',
    ({ s, M, S, H, G, code, add, activate, turn, play, inZone, remove }) => {
      add([jerry,M], [44095762,S,0,0,8], [94192409,S,1,0,8], [mst,H,1]);
      activate();
      turn();
      play(94192409);
      inZone(jerry,H);
      remove(44095762);
      inZone(44095762,G);
      inZone(code,S);
      requireChain(s,mst);
    });

  await branch(61557074, 'replacement-cost',
    'Palace lets Makani send another Elementsaber from the Deck as cost. A card that could have been sent from hand remains there.',
    ({ s, M, D, H, G, add, activate, play, inZone, atk }) => {
      add([19036557,M], [18214905,D], [72819261,D], [46425662]);
      activate();
      play(19036557,{ codes:[18214905,72819261] });
      inZone(46425662,H);
      assert.equal(s.location(0,H).length,2);
      const sent = s.location(0,G);
      assert.equal(sent.length,1);
      assert.ok(sent[0].reason & 0x80);
      assert.ok([18214905,72819261].includes(sent[0].code));
      atk(1500);
    });

  await branch(65938950, 'draw-by-spell',
    'A Tuner drawn with Upstart Goblin in the Main Phase is not a normal draw. Only the Spell changes LP.',
    ({ s, D, H, S, code, add, play, inZone, fieldLinks }) => {
      add([70368879], [dark,D], [blue,D], [74093656,D], [jerry,D,1]);
      s.start();
      play();
      requireChain(s,code);
      play(70368879);
      inZone(74093656,H);
      inZone(code,S);
      assert.equal(s.location(0,H).length,1);
      assert.equal(fieldLinks(),1);
      assert.deepEqual(lp(s),[8000,9000]);
    });

  await branch(66975205, 'recycle-mixed-zones',
    'After MST, recover Mignon together with one Yummy from the GY and a second from banishment into the bottom three cards.',
    ({ s, D, G, B, code, add, activate, remove, play, inZone }) => {
      add([4215180,G], [4215180,B], [mst]);
      activate();
      remove();
      inZone(code,G);
      play();
      assert.deepEqual(s.location(0,D).slice(0,3).map(c => c.code).sort(),[4215180,4215180,code].sort());
      assert.equal(s.location(0,B).length,0);
    });

  await branch(69217334, 'destroy-after-ritual',
    'Ritual Summon Ruin and choose destruction over drawing. The selected opponent’s monster is destroyed by effect.',
    ({ s, M, G, add, activate, play, inZone, fieldLinks }) => {
      add([8198712], [46427957], [blue], [jerry,M,1]);
      activate();
      play(8198712,{ option:1, select:p => p.selects.some(c=>c.code===jerry) ? [jerry] : undefined });
      inZone(46427957,M);
      inZone(jerry,G,1);
      assert.ok(s.card(1,G).reason & 1);
      assert.equal(fieldLinks(),2);
      assert.equal(events(s,'DRAW').length,0);
    });

  await branch(70222318, 'field-plant-interrupted',
    'A face-up Plant is sent as cost. Chaining MST prevents the Sylvan card from being placed on top.',
    ({ s, M, S, D, G, add, code, activate, play, inZone, interrupt }) => {
      add([99641328,M], [82016179,D], [mst,S,1,0,8]);
      activate();
      play(code,{ ...interrupt,codes:[99641328,code] });
      requireChain(s,mst);
      inZone(code,G);
      inZone(99641328,G);
      assert.ok(s.location(0,G).find(c=>c.code===99641328).reason & 0x80);
      assert.equal(s.location(0,D).at(-1).code,dark);
    });

  await branch(74378580, 'unrelated-summon',
    'A non-GMX Normal Summon remains vulnerable to Torrential Tribute even while the Lab is face-up.',
    ({ s, G, S, add, activate, summon, inZone }) => {
      add([jerry], [53582587,S,1,0,8]);
      activate();
      summon(jerry,{ chainCodes:[53582587] });
      requireChain(s,53582587);
      inZone(53582587,G,1);
      inZone(jerry,G);
    });

  await branch(75952542, 'second-field-lost',
    'Destroy the second Field while the monsters stay aligned. The column effect is no longer available.',
    ({ M, D, S, G, code, add, activate, remove, offered, inZone }) => {
      add([49568943,D], [blue,M,0,4], [18325492,M,1], [mst]);
      offered(activate(),true);
      offered(remove(49568943),false);
      inZone(49568943,G);
      inZone(code,S);
      inZone(18325492,M,1);
    });

  await branch(77297908, 'reveal-interrupted',
    'Abyss Actor and Script are revealed for the ignition. An opposing MST prevents the search while both revealed cards stay in hand.',
    ({ s, H, D, G, S, code, add, activate, play, inZone, interrupt }) => {
      add([88412339], [13662809], [87390798,D], [mst,S,1,0,8]);
      activate();
      play(code,{ ...interrupt,codes:[88412339,13662809,code] });
      requireChain(s,mst);
      inZone(code,G);
      inZone(87390798,D);
      inZone(88412339,H);
      inZone(13662809,H);
      assert.ok(events(s,'CONFIRM_CARDS').length);
    });

  await branch(80749819, 'revive-non-zombie',
    'Set Call from the GY, then revive a Dragon from the GY despite the restriction. A hand summon becomes legal after the opposing turn.',
    ({ s, G, M, S, add, activate, play, turn, inZone }) => {
      add([45894482], [97077563,G], [blue,G], [reborn]);
      const prompt = activate();
      inZone(97077563,S);
      assert.ok(!prompt.special_summons.some(c=>c.code===45894482));
      play(reborn);
      inZone(blue,M);
      turn();
      assert.ok(turn().special_summons.some(c=>c.code===45894482));
      assert.ok(s.card(0,S).position & 10);
    });

  await branch(81788994, 'discard-cost',
    'A Shaddoll discarded for Lightning Vortex pays a cost. Destroying an opposing Shaddoll by the effect counts only once.',
    ({ s, M, S, G, add, activate, play, inZone }) => {
      add([3717252], [3717252,M,1], [69162969]);
      activate();
      play(69162969,{ yes:false });
      inZone(3717252,G);
      inZone(3717252,G,1);
      assert.ok(s.card(0,G).reason & 0x80);
      assert.ok(s.card(1,G).reason & 0x40);
      assert.deepEqual(Object.values(s.card(0,S,5).counters),[1]);
    });

  await branch(85638822, 'mixed-victories',
    'A non-Gouki victory spends no counter. A Gouki victory in the same Battle Phase spends one.',
    ({ s, M, S, G, add, activate, ownBattle, hit, inZone }) => {
      add([blue,M], [24073068,M,0,1], [jerry,M,1], [68638985,M,1,1]);
      activate();
      ownBattle();
      hit(blue,jerry);
      inZone(jerry,G,1);
      assert.deepEqual(Object.values(s.card(0,S,5).counters),[3]);
      hit(24073068,68638985);
      inZone(68638985,G,1);
      assert.deepEqual(Object.values(s.card(0,S,5).counters),[2]);
    });

  await branch(90011152, 'controller-exchange',
    'An opposing Ojama alone leaves ATK untouched. Creature Swap changes its controller, immediately switching the base values.',
    ({ M, add, activate, play, atk, stat }) => {
      add([blue,M], [12482652,M,1], [31036355]);
      activate();
      atk(3000);
      atk(0,1);
      play(31036355);
      assert.equal(stat().code,12482652);
      atk(1000);
      atk(2500,1);
      assert.equal(stat(1).defense,3000);
    });

  await branch(91228233, 'own-removal',
    'Starlit Papillon protects against opposing effects only. The equipped monster is destroyed by its controller’s Dark Hole.',
    ({ M, S, G, code, add, activate, play, inZone }) => {
      add([blue,M], [92341815], [hole]);
      activate();
      play(92341815);
      inZone(92341815,S);
      play(hole);
      inZone(blue,G);
      inZone(92341815,G);
      inZone(code,S);
    });

  await branch(93031067, 'live-back-row-count',
    'Two archetype cards in the back row boost only the owner’s Plunder monster. Removing them in sequence recalculates its ATK each time.',
    ({ M, S, add, activate, remove, atk }) => {
      add([55349375,M], [55349375,M,1], [20426176,S], [17016131,S,0,1], [mst], [mst]);
      activate();
      atk(1500);
      atk(500,1);
      remove(20426176);
      atk(1000);
      remove(17016131);
      atk(500);
    });

  await branch(95658967, 'light-ritual-search',
    'Discard a Spell to search a LIGHT Ritual monster in preference to an available Ritual Spell.',
    ({ s, H, D, G, add, activate, play, offered, inZone }) => {
      add([mst], [book], [46427957,D], [80811661,D]);
      activate();
      offered(play(undefined,{ codes:[mst,46427957] }),false);
      inZone(46427957,H);
      inZone(80811661,D);
      assert.equal(s.card(0,G).code,mst);
      assert.equal(s.card(0,G).reason & 0x4080,0x4080);
    });

  await branch(99795159, 'bilateral-burn',
    'Mansion halves effect damage in either direction. Removing it restores full damage in the same turn.',
    ({ s, H, add, activate, play, turn, remove }) => {
      add([46130346], [46130346,H,1], [mst,H,1], [46130346,H,1]);
      activate();
      play(46130346);
      assert.deepEqual(lp(s),[8000,7750]);
      turn();
      play(46130346);
      assert.deepEqual(lp(s),[7750,7750]);
      remove();
      play(46130346);
      assert.deepEqual(lp(s),[7250,7750]);
    });

  return scenarios;
}
