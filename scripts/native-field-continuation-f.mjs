import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createNativeFieldScenarioRunner, perform, endTurn, enterBattle,
  battleAttack, leaveBattle, hasCode, requireChain, clone, json
} from './native-field-audit-harness.mjs';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';

import { runNativeFieldContinuationC } from './native-field-continuation-c.mjs';
import { runNativeFieldContinuationD } from './native-field-continuation-d.mjs';
import { runNativeFieldContinuationE } from './native-field-continuation-e.mjs';
const baseline = new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url);
const mst = 5318639, hole = 53129443, reborn = 83764718, book = 14087893;
const blue = 89631139, dark = 46986414, alex = 43096270, jerry = 23635815;
const events = (s, type) => s.messages.filter(m => m.type === s.C.OcgMessageType[type]);
const lp = s => {
  const result = s.duel.queryField();
  s.queries.push({ query: { field: true }, result: clone(result) });
  return result.players.map(p => p.lp);
};

export async function runNativeFieldContinuationF(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // The fixtures end at Start. All movements, prompts and outcomes are native.
  const branch = (field, label, description, exercise, fixtureOptions) =>
    run('continuation-f-' + field + '-' + label, [field], description, s => {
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

  // Declare a temporary Type or Attribute using a Set Continuous Trap.
  // The two identical monsters are deliberately on opposite sides. The
  // original Field stays in play throughout, including after MST.
  const surgery = 74701381, transplant = 56769674;
  const declare = (trap, value) => ({
    respond: (p, C) => {
      if (trap === surgery && p.type === C.OcgMessageType.ANNOUNCE_RACE) {
        return { type: C.OcgResponseType.ANNOUNCE_RACE, races: [C.OcgRace[value]] };
      }
      if (trap === transplant && p.type === C.OcgMessageType.ANNOUNCE_ATTRIB) {
        return { type: C.OcgResponseType.ANNOUNCE_ATTRIB, attributes: [C.OcgAttribute[value]] };
      }
    }
  });
  for (const [field, trap, trait, monster, attack, defense, ownerOnly = false, level = 0] of [
    [269510, surgery, 'DRAGON', dark, 0, 300],
    [295517, transplant, 'WATER', blue, 200, 200, false, -1],
    [2084239, surgery, 'AQUA', 80825553, 1200, 0],
    [9989792, surgery, 'ROCK', blue, 0, 500],
    [10080320, surgery, 'DINOSAUR', blue, 300, 300],
    [18161786, transplant, 'DARK', blue, 500, -400],
    [19384334, transplant, 'FIRE', blue, 500, -400],
    [22702055, surgery, 'PYRO', blue, -200, -200],
    [23424603, surgery, 'ZOMBIE', blue, 200, 200],
    [25807544, surgery, 'WARRIOR', 13179332, 500, 0, true],
    [31322640, surgery, 'SPELLCASTER', blue, 500, 500, true],
    [33017655, surgery, 'FIEND', blue, 300, 300],
    [34103656, transplant, 'WATER', blue, 200, 200],
    [35956022, transplant, 'EARTH', blue, -500, 400],
    [43912676, surgery, 'WYRM', blue, 300, 300],
    [45778932, transplant, 'WIND', blue, 500, -400],
    [46552140, surgery, 'ROCK', blue, 500, 500, true],
    [50913601, surgery, 'THUNDER', dark, 200, 200],
    [53639887, transplant, 'FIRE', 32274490, 1100, 0, true],
    [54250060, surgery, 'WARRIOR', 13039848, 300, 300, true],
    [56594520, transplant, 'EARTH', blue, 500, -400],
    [59197169, surgery, 'FAIRY', blue, -200, -200],
    [72772445, surgery, 'ROCK', blue, 500, 0],
    [75782277, surgery, 'WINGEDBEAST', blue, 200, 200],
    [81777047, transplant, 'LIGHT', dark, 500, -400],
    [82999629, transplant, 'WATER', blue, 500, -400],
    [86318356, surgery, 'BEASTWARRIOR', blue, 200, 200],
    [86643777, surgery, 'INSECT', blue, 300, 300, true],
    [87430998, surgery, 'PLANT', blue, 200, 200],
    [92223430, transplant, 'WIND', 28637168, 300, 300]
  ]) {
    const key = trap === surgery ? 'race' : 'attribute';
    await branch(field, 'dna-' + trait.toLowerCase(),
      'Announce ' + trait + ' with ' + inputs.resources.metadata.get(trap).name + '. '
        + (ownerOnly ? 'Only the controller’s monster changes stats.' : 'Both monsters change stats.')
        + ' Destroy the Trap and check both monsters return to their original values.',
      ({ s, M, S, G, add, activate, play, inZone, stat }) => {
        add([monster, M], [monster, M, 1], [trap, S, 0, 0, 8], [mst]);
        activate();
        const data = inputs.resources.cards.get(monster);
        const changed = trap === surgery ? s.C.OcgRace[trait] : s.C.OcgAttribute[trait];
        const check = enabled => {
          for (const player of [0, 1]) {
            const m = stat(player);
            const modified = enabled && (!ownerOnly || player === 0);
            assert.equal(Number(m[key]), Number(enabled ? changed : data[key]));
            assert.equal(m.attack, data.attack + (modified ? attack : 0));
            assert.equal(m.defense, data.defense + (modified ? defense : 0));
            assert.equal(m.level, data.level + (modified ? level : 0));
          }
        };
        check(false);
        play(trap, declare(trap, trait));
        check(true);
        play(mst, { codes: [trap] });
        inZone(trap, G);
        check(false);
      });
  }

  // A permanent exchange makes a controller-only modifier migrate, while
  // a bilateral modifier must continue to apply even after the exchange.
  const swap = 31036355;
  for (const [field, monster, da, dd, personal = false] of [
    [675319, 31755044, 300, 300, true],
    [712559, 94004268, 200, 0],
    [975299, 14148099, 500, 500, true],
    [3576031, 29838323, 300, 300, true],
    [12215894, 75944053, 500, 500],
    [13035077, 22499034, 300, 300],
    [14001430, 11868731, 500, 500],
    [23160024, 79794767, 300, 300],
    [28388296, 4334811, 200, 200],
    [34225426, 37961969, 500, 0, true],
    [35546670, 84754430, 300, 300],
    [42015635, 89943723, 500, 0],
    [46500985, 33256280, 300, 300, true],
    [60884672, 62941499, 1000, 0],
    [61654098, 95511642, 300, 300],
    [63899465, 38339996, 500, 500, true],
    [67831115, 83293307, 300, 300],
    [71817640, 75195825, 300, 300],
    [76473843, 5506791, 300, 300],
    [79555535, 24131534, 300, 300],
    [91027843, 36492575, 200, 0, true]
  ]) {
    await branch(field, 'exchange',
      'Use Creature Swap. The exchanged ' + inputs.resources.metadata.get(monster).name
        + (personal ? ' loses the controller-only modifier.' : ' retains the bilateral modifier.')
        + ' Verify both monsters again after MST.',
      ({ M, code, add, activate, stat, play }) => {
        add([monster, M], [blue, M, 1], [swap], [mst]);
        activate();
        const base = inputs.resources.cards.get(monster);
        const check = (player, active) => {
          const subject = stat(player), other = stat(1 - player);
          assert.deepEqual([subject.code, subject.attack, subject.defense],
            [monster, base.attack + (active ? da : 0), base.defense + (active ? dd : 0)]);
          assert.deepEqual([other.code, other.attack, other.defense], [blue, 3000, 2500]);
        };
        check(0, true);
        play(swap);
        check(1, !personal);
        play(mst, { codes: [code] });
        check(1, false);
      });
  }

  const ash = 14558127, meister = 67750322, belle = 73642296;
  function checkResponse(s, code, answer, negation = 'CHAIN_DISABLED') {
    const chain = events(s, 'CHAINING');
    const index = chain.findIndex(m => m.code === answer);
    assert.ok(index > 0, 'No response by ' + answer);
    assert.equal(chain[index - 1].code, code);
    assert.equal(chain[index].chain_size, 2);
    assert.equal(events(s, negation).length, 1);
    const cost = s.location(1, s.C.OcgLocation.GRAVE).find(c => c.code === answer);
    assert.equal(cost?.reason & 0x80, 0x80);
  }

  // Negation of an effect leaves the activated Spell in play. For once per
  // turn activations, the second copy is then illegal despite the failed add.
  for (const [field, partner] of [
    [18890039, 46123974], [35815783, 98234196],
    [36890111, 8226374], [45943516, 83286340], [47679935, 86120751],
    [56063182, 46877100], [56725612, 86937530], [58793369, 94187078],
    [70122149, 82466274], [71832012, 68304193], [77103950, 74078255],
    [77946022, 65124425], [78710386, 5109321], [84792926, 10604644],
    [91002901, 3431737], [93729896, 78371393]
  ]) {
    await branch(field, 'search-disabled',
      'Ash Blossom prevents the Deck from supplying ' + inputs.resources.metadata.get(partner).name
        + '. The Spell stays face-up and its activation limit still rules out a second copy.',
      ({ s, code, H, D, S, add, activate, inZone }) => {
        add([field], [partner, D], [ash, H, 1]);
        const prompt = activate({ chainCodes: [ash] });
        checkResponse(s, code, ash);
        inZone(partner, D);
        inZone(code, S);
        inZone(code, H);
        assert.equal(s.location(0, H).length, 1);
        assert.ok(!prompt.activates.some(c => c.code === code && c.location === H));
      });
  }

  await branch(35371948, 'repeat-after-ash',
    'Ash Blossom stops the first Trickstar search. A second Light Stage can replace it and successfully find Candina.',
    ({ s, code, H, D, G, add, activate, inZone }) => {
      add([35371948], [61283655, D], [ash, H, 1]);
      activate({ chainCodes: [ash] });
      checkResponse(s, code, ash);
      inZone(61283655, D);
      perform(s, 'activate', code, {}, { location: H });
      inZone(code, G);
      inZone(61283655, H);
    });

  // Trigger the Field from the GY via actual opposing removal. Skull
  // Meister can respond to the new Chain because the Field now activates
  // there. A live search, revival or other destination is required.
  for (const [field, target, origin, extra] of [
    [1061200, 39271553, 'DECK'], [2144946, 39271553, 'DECK'], [39838559, 39271553, 'DECK'],
    [9597987, 4041838, 'GRAVE'], [12397569, 13510157, 'GRAVE'], [22751868, 3846170, 'GRAVE'],
    [33814281, 45206713, 'GRAVE'], [33981008, 14824019, 'DECK', 89739383],
    [36742774, 63436931, 'EXTRA'], [37694547, 50933533, 'DECK'], [44352516, 24094653, 'DECK'],
    [45383307, 32912040, 'DECK'], [56074358, 28124263, 'GRAVE'], [65589010, 23995346, 'EXTRA'],
    [67237709, 31061682, 'DECK'], [67328336, 68140974, 'DECK']
  ]) {
    await branch(field, 'meister-' + origin.toLowerCase(),
      'After an opposing MST, Skull Meister negates the Field effect in the GY. '
        + inputs.resources.metadata.get(target).name + ' remains in its original zone.',
      ({ s, code, H, G, X, add, activate, play, inZone, turn, fieldLinks }) => {
        add([target, s.C.OcgLocation[origin]], [mst, H, 1], [meister, H, 1]);
        if (extra) add([extra, G]);
        if (field === 65589010) add([target, X, 1]);
        activate();
        turn();
        play(mst, { chainCodes: [meister], codes: [code, target] });
        assert.equal(fieldLinks(), 2);
        assert.equal(events(s, 'CHAINING').findLast(m => m.code === code).location, G);
        checkResponse(s, code, meister);
        inZone(code, G);
        inZone(target, s.C.OcgLocation[origin]);
        if (field === 65589010) inZone(target, X, 1);
      });
  }

  // When Ghost Belle negates an ignition, the costs paid for the
  // activation are not refunded. Each fixture has a legal GY partner.
  for (const [field, target, payment, costZone] of [
    [2674965, 21050476, 1000],
    [4357063, 25163248, 15941690, 'GRAVE'],
    [4740489, 39256679, 11549357, 'MZONE'],
    [7917970, blue],
    [12801833, 45803070, jerry, 'MZONE'],
    [22829942, 24094653, blue, 'HAND'],
    [40005099, 36630403, blue, 'HAND'],
    [61583217, jerry],
    [64213017, 65430555],
    [86809440, 81522098]
  ]) {
    await branch(field, 'belle',
      'Ghost Belle negates the activation concerning ' + inputs.resources.metadata.get(target).name
        + ' in the GY. Check the target, Field, and any paid cost after the Chain.',
      ({ s, code, H, S, G, B, add, activate, play, inZone }) => {
        add([target, G], [belle, H, 1]);
        if (costZone) add([payment, s.C.OcgLocation[costZone]]);
        activate();
        play(code, { chainCodes: [belle], codes: [target, payment] });
        checkResponse(s, code, belle, 'CHAIN_NEGATED');
        inZone(target, G);
        inZone(code, S);
        if (field === 2674965) assert.equal(lp(s)[0], 8000 - payment);
        if (field === 4357063 || field === 12801833) inZone(payment, B);
        if (costZone === 'HAND') inZone(payment, G);
      });
  }

  await branch(3055018, 'recycle',
    'At the End Phase, put another Obsidim on the bottom of the Deck and draw the original top card.',
    ({ code, H, G, D, add, activate, turn, inZone, fieldLinks }) => {
      add([3055018, G]);
      activate();
      turn({ chainCodes: [code] });
      assert.equal(fieldLinks(), 2);
      inZone(code, D);
      inZone(dark, H);
    });

  await branch(3129133, 'recover',
    'The Warrior Returning Alive recovers Axe Raider. Delta then adds itself back from the GY.',
    ({ code, H, G, add, activate, play, inZone, fieldLinks }) => {
      add([48305365, G], [95281259], [mst]);
      activate();
      play(mst);
      inZone(code, G);
      play(95281259);
      inZone(48305365, H);
      inZone(code, H);
      assert.equal(fieldLinks(), 2);
    });

  await branch(3875465, 'link-recovery',
    'Link Summon Dryer Drake using Socketroll and recover that material from the GY.',
    ({ s, M, H, X, add, activate, inZone, fieldLinks }) => {
      add([78447174, M], [3507053, X]);
      activate();
      perform(s, 'special', 3507053);
      inZone(3507053, M);
      inZone(78447174, H);
      assert.equal(fieldLinks(), 2);
    });

  await branch(4663194, 'clock-tower',
    'Destruction of Dark City summons Doom Lord directly from Deck in a fresh Chain.',
    ({ M, D, G, code, add, activate, play, inZone, fieldLinks }) => {
      add([41613948, D], [mst]);
      activate();
      play(mst);
      assert.equal(fieldLinks(), 2);
      inZone(code, G);
      inZone(41613948, M);
    });

  await branch(7206349, 'vera',
    'Banish Flower Buds from the GY to recruit Vera. No second activation even with another copy of the cost available.',
    ({ s, G, M, D, B, add, activate, play, inZone, offered }) => {
      add([63708033, G], [63708033, G], [55125728, D], [55125728, D]);
      activate();
      offered(play(), false);
      inZone(55125728, M);
      inZone(55125728, D);
      inZone(63708033, G);
      assert.equal(s.location(0, B).filter(c => c.code === 63708033).length, 1);
    });

  await branch(8794055, 'fish-recovery',
    'After MST, Normal Summon 7 Colored Fish. Banish the Fish on resolution and recover the Field from the GY.',
    ({ s, code, H, G, B, add, activate, play, inZone, fieldLinks }) => {
      add([23771716], [mst]);
      activate();
      play(mst);
      inZone(code, G);
      perform(s, 'summon', 23771716);
      inZone(23771716, B);
      inZone(code, H);
      assert.equal(fieldLinks(), 2);
    });

  await branch(12931061, 'stadium-from-grave',
    'With no eligible cards in Deck, recover U.A. Stadium from the GY, reveal it and pay 1000 LP for the extra summon.',
    ({ s, H, G, add, activate, play, inZone, offered }) => {
      add([19814508, G], [72491806]);
      offered(activate(), true);
      inZone(19814508, H);
      play();
      assert.equal(lp(s)[0], 7000);
      inZone(19814508, H);
    });

  await branch(22555834, 'recover-fabled',
    'Discard two cards by effect to retrieve a Fabled monster. A discard for cost must not satisfy the effect.',
    ({ s, H, G, add, activate, play, inZone }) => {
      add([12235475, G], [blue], [jerry]);
      activate();
      play();
      inZone(12235475, H);
      const discarded = s.location(0, G);
      assert.deepEqual(discarded.map(c => c.code).sort(), [blue, jerry].sort());
      assert.ok(discarded.every(c => (c.reason & 0x40c0) === 0x4040));
    });

  await branch(26162470, 'recruit',
    'Raigeki destroys Beat. The Field summons Recon from the Deck during the opponent’s turn.',
    ({ M, H, G, D, add, activate, play, inZone, turn, fieldLinks }) => {
      add([93850652, M], [31467949, D], [12580477, H, 1]);
      activate();
      turn();
      play(12580477);
      inZone(93850652, G);
      inZone(31467949, M);
      assert.equal(fieldLinks(), 2);
    });

  await branch(50005218, 'excavate',
    'Reveal three cards including Raye. Add her, shuffle the rest back, then send the original target to the GY without destroying it.',
    ({ s, H, M, D, G, add, activate, play, inZone }) => {
      add([jerry, M], [26077387, D], [blue, D]);
      activate();
      play();
      inZone(26077387, H);
      assert.deepEqual(s.location(0, D).map(c => c.code).sort(), [blue, dark].sort());
      const sent = s.location(0, G).find(c => c.code === jerry);
      assert.equal(sent.reason & 0x41, 0x40);
    });

  await branch(7142724, 'banished-recovery',
    'Recover Tinola from banishment then Normal Summon it. Both ATK reductions expire in the following turn.',
    ({ s, H, M, B, add, activate, turn, inZone, atk }) => {
      add([28762303, B], [blue, M, 1]);
      activate();
      inZone(28762303, H);
      assert.equal(s.location(0, B).length, 0);
      perform(s, 'summon', 28762303);
      atk(0); atk(2000, 1);
      turn();
      atk(1000); atk(3000, 1);
    });

  await branch(89948817, 'jurrac-shield',
    'Banish a Dinosaur from the GY to preserve Jurrac through Dark Hole, then verify the protection is spent for this turn.',
    ({ M, G, B, add, activate, play, inZone }) => {
      add([93170499, M], [45894482, G], [45894482, G], [hole], [hole]);
      activate();
      play(hole);
      inZone(93170499, M);
      inZone(45894482, B);
      play(hole);
      inZone(93170499, G);
      inZone(45894482, G);
    });

  await branch(17228908, 'dna-dinosaur',
    'Changing every monster to Dinosaur lifts Lost World’s stat penalty. Removing DNA Surgery restores the penalty on the non-Dinosaur only.',
    ({ M, S, add, activate, play, atk }) => {
      add([blue, M], [45894482, M, 1], [surgery, S, 0, 0, 8], [mst]);
      activate();
      atk(2500); atk(1400, 1);
      play(surgery, declare(surgery, 'DINOSAUR'));
      atk(3000); atk(1400, 1);
      play(mst, { codes: [surgery] });
      atk(2500); atk(1400, 1);
    });

  await branch(55553602, 'collapse',
    'DNA Surgery collapses three different Types into one. The team bonus drops from 600 to 200, then recovers when the Trap leaves.',
    ({ M, S, add, activate, play, atk }) => {
      add([blue, M], [dark, M, 0, 1], [jerry, M, 0, 2], [surgery, S, 0, 0, 8], [mst]);
      activate();
      atk(3600); atk(2350, 0, 2);
      play(surgery, declare(surgery, 'WARRIOR'));
      atk(3200); atk(1950, 0, 2);
      play(mst, { codes: [surgery] });
      atk(3600); atk(2350, 0, 2);
    });

  await branch(73787254, 'level',
    'Star Changer raises Anu Piranha to Level 5, increasing the ATK bonus and DEF penalty at the same time.',
    ({ M, add, activate, play, stat }) => {
      add([23115241, M], [63485233]);
      activate();
      const values = () => { const m = stat(); return [m.level, m.attack, m.defense]; };
      assert.deepEqual(values(), [4, 2200, 700]);
      play(63485233);
      assert.deepEqual(values(), [5, 2300, 600]);
    });

  await branch(71089030, 'extra-normal',
    'Use the ordinary Normal Summon on Jerry. Earthbound Prison grants one extra Normal Summon for Line Walker only.',
    ({ s, M, add, activate, inZone }) => {
      add([jerry], [19322865], [19322865], [alex]);
      activate();
      const first = perform(s, 'summon', jerry);
      assert.deepEqual(first.summons.map(c => c.code), [19322865, 19322865]);
      const second = perform(s, 'summon', 19322865);
      assert.equal(second.summons.length, 0);
      inZone(19322865, M);
      inZone(jerry, M);
    });

  await branch(24382602, 'light-tuner',
    'After an ordinary Normal Summon, only a Level 1 LIGHT Tuner can use the extra summon.',
    ({ s, M, add, activate, inZone }) => {
      add([jerry], [79814787], [alex]);
      activate();
      const first = perform(s, 'summon', jerry);
      assert.deepEqual(first.summons.map(c => c.code), [79814787]);
      const second = perform(s, 'summon', 79814787, { yes: false });
      assert.equal(second.summons.length, 0);
      inZone(79814787, M);
      inZone(jerry, M);
    });

  await branch(16269385, 'prank-link',
    'Dropsies becomes Meow-Meow-Mu via Link Summon. The 500 ATK penalty persists after Field removal but excludes later summons.',
    ({ s, M, H, X, add, activate, play, atk, inZone, turn }) => {
      add([55725117, M], [25725326, X], [blue, M, 1], [jerry, H, 1], [mst]);
      activate();
      perform(s, 'special', 25725326, { chainCodes: [16269385] });
      inZone(25725326, M);
      atk(2500, 1);
      play(mst);
      turn();
      perform(s, 'summon', jerry);
      atk(2500, 1); atk(1750, 1, 1);
    });

  await branch(42461852, 'link-judgment',
    'Solemn Judgment cannot negate Link Spider under Cynet Storm. After MST, Judgment negates a second Link Summon and costs half the LP.',
    ({ s, M, X, G, S, add, activate, play, inZone }) => {
      const judgment = 41420027;
      add([jerry, M], [alex, M, 0, 1], [98978921, X], [98978921, X], [judgment, S, 1, 0, 8], [mst]);
      activate();
      perform(s, 'special', 98978921, { chainCodes: [judgment] });
      inZone(98978921, M);
      inZone(judgment, S, 1);
      assert.equal(lp(s)[1], 8000);
      play(mst, { codes: [42461852] });
      perform(s, 'special', 98978921, { chainCodes: [judgment] });
      inZone(98978921, G);
      inZone(judgment, G, 1);
      assert.equal(lp(s)[1], 4000);
    });

  // The following cases use attacks declared through the core. Conditions
  // based on damage or attack declaration must occur inside the correct step.
  await branch(4398189, 'first-battle',
    'The first lethal attack spares Astellar. The second destroys her. Damage applies in both battles.',
    ({ s, M, G, add, activate, turn, inZone }) => {
      add([25592142, M], [jerry, M, 1], [alex, M, 1, 1]);
      activate();
      turn();
      enterBattle(s);
      battleAttack(s, jerry, 25592142);
      inZone(25592142, M);
      assert.equal(lp(s)[0], 6250);
      battleAttack(s, alex, 25592142);
      inZone(25592142, G);
      assert.equal(lp(s)[0], 4250);
    });

  await branch(5414777, 'end-destruction',
    'With Ancient Fairy Dragon in Defense Position, only opposing Attack Position monsters are destroyed on the opponent’s End Phase.',
    ({ s, M, G, add, activate, inZone, turn }) => {
      add([25862681, M, 0, 0, 4], [blue, M, 1], [jerry, M, 1, 1, 4]);
      activate();
      turn();
      inZone(blue, M, 1);
      turn();
      inZone(blue, G, 1);
      inZone(jerry, M, 1);
      inZone(25862681, M);
      assert.equal(s.location(1, G)[0].reason & 0x41, 0x41);
    });

  await branch(5697558, 'ambush',
    'Reveal the defending Subterror at attack declaration to negate an attack by Blue-Eyes.',
    ({ s, code, M, add, activate, stat, turn }) => {
      add([39581190, M, 0, 0, 8], [blue, M, 1]);
      activate(); turn();
      assert.equal(stat().position, 8);
      enterBattle(s);
      battleAttack(s, blue, 39581190, { chainCodes: [code] });
      assert.ok(stat().position & 5);
      assert.equal(events(s, 'ATTACK_DISABLED').length, 1);
      assert.deepEqual(lp(s), [8000, 8000]);
    });

  await branch(7617062, 'museum-hide',
    'After a direct attack inflicts damage, the attacking monster is changed to face-down Defense Position.',
    ({ s, M, add, activate, stat, turn }) => {
      add([jerry, M, 1]);
      activate(); turn(); enterBattle(s);
      battleAttack(s, jerry);
      assert.equal(lp(s)[0], 6250);
      assert.equal(stat(1).position, 8);
    });

  await branch(9547962, 'attack-threshold',
    'Three Tindangles prevent an attack. With one flipped face-down by Book of Moon, attacks become legal.',
    ({ s, M, H, add, activate, play, turn }) => {
      add([blue, M, 1], [book, H, 1], ...[0, 1, 2].map(i => [11375683, M, 0, i]));
      activate(); turn();
      assert.equal(enterBattle(s).attacks.length, 0);
      leaveBattle(s);
      play(book, { codes: [11375683] });
      assert.equal(s.card(0, M, 0).position, 8);
      turn({ yes: false }); turn({ yes: false });
      assert.deepEqual(enterBattle(s).attacks.map(c => c.code), [blue]);
    });

  for (const [field, attacker] of [[41128647, 1580833], [43338320, 17943271]]) {
    await branch(field, 'mirror-force',
      'Mirror Force is unavailable during the archetype attack. A second attack by Jerry allows Mirror Force to destroy both attackers.',
      ({ s, M, G, S, add, activate, turn, inZone }) => {
        const mirror = 44095762;
        add([attacker, M], [jerry, M, 0, 1], [mirror, S, 1, 0, 8]);
        activate(); turn(); turn(); enterBattle(s);
        battleAttack(s, attacker, null, { chainCodes: [mirror] });
        inZone(mirror, S, 1);
        assert.equal(lp(s)[1], 8000 - (attacker === 1580833 ? 1900 : 400));
        battleAttack(s, jerry, null, { chainCodes: [mirror], yes: false });
        inZone(mirror, G, 1);
        inZone(jerry, G);
        assert.equal(s.location(0, M).length, 0);
      });
  }

  await branch(76871889, 'consecutive',
    'After a Vendread wins a battle, banish another Vendread from the GY and attack the remaining defender immediately.',
    ({ s, M, G, B, code, add, activate, turn, inZone }) => {
      add([31772684, M], [31772684, G], [32274490, M, 1], [jerry, M, 1, 1]);
      activate(); turn(); turn(); enterBattle(s);
      const second = battleAttack(s, 31772684, 32274490, { chainCodes: [code] });
      inZone(31772684, B);
      assert.ok(second.attacks.some(m => m.code === 31772684));
      battleAttack(s, 31772684, jerry);
      inZone(jerry, G, 1);
      inZone(32274490, G, 1);
      assert.equal(lp(s)[1], 6450);
    });

  await branch(13301895, 'asymmetric',
    'Raviel survives an opposing Dark Hole that destroys Jerry. The controller’s own Dark Hole can still destroy Raviel.',
    ({ H, M, G, add, activate, turn, inZone, play }) => {
      add([69890967, M], [jerry, M, 0, 1], [hole, H, 1], [hole]);
      activate(); turn(); play(hole);
      inZone(69890967, M);
      inZone(jerry, G);
      turn(); play(hole);
      inZone(69890967, G);
    });

  await branch(65861210, 'immunity',
    'Summon Raviel from Deck using three spells. Its immunity to opposing activated Spells persists after the Field is removed.',
    ({ H, G, D, M, code, add, activate, play, turn, inZone }) => {
      add([hole], [mst], [book], [96345184, D], [jerry, M], [mst, H, 1], [hole, H, 1]);
      activate();
      play();
      inZone(96345184, M);
      for (const cost of [hole, mst, book]) inZone(cost, G);
      turn(); play(mst);
      inZone(code, G);
      play(hole);
      inZone(jerry, G);
      inZone(96345184, M);
    });

  await branch(41371602, 'protection',
    'With Primera face-up, the opponent’s MST fails. After Book of Moon hides her, the next MST destroys Stand Up.',
    ({ H, M, G, S, code, add, activate, play, turn, inZone }) => {
      add([15005145, M], [mst, H, 1], [mst, H, 1], [book, H, 1]);
      activate(); turn();
      play(mst);
      inZone(code, S);
      play(book);
      play(mst);
      inZone(code, G);
    });

  await branch(50186558, 'two-dragons',
    'Dark Hole threatens two Dragons at once. The substitute requires exactly one Dragon and cannot consume the Normal Monster in hand.',
    ({ s, M, H, G, add, activate, play, inZone }) => {
      add([blue, M], [alex, M, 0, 1], [jerry], [hole]);
      activate(); play(hole);
      inZone(blue, G);
      inZone(alex, G);
      inZone(jerry, H);
      assert.equal(s.location(0, G).length, 3);
    });

  await branch(47355498, 'banish-cost',
    'Necrovalley blocks the banish cost of a Zombie in the GY. Destroy the Field and resolve that same cost.',
    ({ code, M, G, B, add, activate, play, offered, inZone }) => {
      add([92826944, G], [32274490, G], [mst]);
      offered(activate(), false, 92826944);
      offered(play(mst, { codes: [code] }), true, 92826944);
      play(92826944);
      inZone(92826944, B); inZone(32274490, M);
    });

  await branch(885016, 'opposing-field',
    'Place a Field from the opponent’s GY into the controller’s own Field Zone. Its continuous effect immediately applies.',
    ({ s, code, M, S, G, add, activate, play, atk, inZone }) => {
      add([50913601, G, 1], [blue, M]);
      activate(); atk(3000);
      play();
      inZone(code, G);
      assert.equal(s.card(0, S, 5).code, 50913601);
      assert.equal(s.location(1, G).length, 0);
      atk(3200);
    });

  await branch(1050355, 'dark-condition',
    'Ikelos enables one 300 damage application. The same summon after Book of Moon hides Ikelos causes no further damage.',
    ({ s, H, M, add, activate, play, turn }) => {
      add([75888208, M], [45894482, H, 1], [45894482, H, 1], [book, H, 1]);
      activate(); turn();
      perform(s, 'special', 45894482);
      assert.equal(lp(s)[1], 7700);
      play(book, { codes: [75888208] });
      perform(s, 'special', 45894482);
      assert.equal(lp(s)[1], 7700);
      assert.equal(events(s, 'DAMAGE').length, 1);
    });

  await branch(1801154, 'banished-fusion',
    'Dimensional Fissure banishes a destroyed Fusion Monster. Its listed material in the GY cannot be revived.',
    ({ M, G, B, add, activate, play, inZone, fieldLinks }) => {
      add([23995346, M], [blue, G], [81674782], [hole]);
      activate(); play(81674782); play(hole);
      inZone(23995346, B);
      inZone(blue, G);
      assert.equal(fieldLinks(), 1);
    });

  await branch(4545854, 'exhaust-materials',
    'Two successive destructions consume both Utopia materials. The third MST destroys the Field.',
    ({ s, code, M, X, G, S, add, activate, play, inZone }) => {
      add([84013237, X], [alex, M], [alex, M, 0, 1], [mst], [mst], [mst]);
      activate();
      perform(s, 'special', 84013237);
      for (const expected of [1, 0]) {
        play(mst);
        inZone(code, S);
        const u = s.card(0, M, 0, s.C.OcgQueryFlags.OVERLAY_CARD);
        assert.equal(u.overlayCards?.length ?? 0, expected);
        assert.equal(s.location(0, G).filter(c => c.code === alex).length, 2 - expected);
      }
      play(mst);
      inZone(code, G);
    });

  await branch(6798031, 'duplicate-xyz',
    'A second Utopia cannot be Xyz Summoned despite available materials. MST immediately restores the procedure.',
    ({ s, M, X, add, activate, play }) => {
      add([84013237, M], [84013237, X], [alex, M, 0, 1], [alex, M, 0, 2], [mst]);
      const canSummon = p => p.special_summons.some(c => c.code === 84013237);
      assert.equal(canSummon(activate()), false);
      assert.equal(canSummon(play(mst)), true);
      perform(s, 'special', 84013237);
      assert.equal(s.location(0, M).filter(c => c.code === 84013237).length, 2);
    });

  await branch(30761649, 'rank-up',
    'Rank up Silent Honor ARK via Limited Barian’s Force, then attach the opposing Blue-Eyes as material to the new Xyz.',
    ({ s, M, X, add, activate, play, fieldLinks }) => {
      add([48739166, M], [12744567, X], [92365601], [blue, M, 1]);
      activate(); play(92365601);
      const upgraded = s.card(0, M, 0, s.C.OcgQueryFlags.OVERLAY_CARD);
      assert.equal(upgraded.code, 12744567);
      assert.deepEqual(upgraded.overlayCards, [48739166, blue]);
      assert.equal(s.location(1, M).length, 0);
      assert.equal(fieldLinks(), 2);
    });

  await branch(71650854, 'field-lock',
    'Neither activation nor Setting of a replacement Field is legal. Both commands return when MST destroys Mid-Breaker.',
    ({ G, add, activate, play, offered, inZone }) => {
      const forest = 87430998;
      add([forest], [mst]);
      const check = (p, legal) => {
        offered(p, legal, forest);
        assert.equal(p.spell_sets.some(c => c.code === forest), legal);
      };
      check(activate(), false);
      check(play(mst), true);
      play(forest);
      inZone(71650854, G);
    });

  await branch(38053381, 'partial-token',
    'Three occupied Main Monster Zones leave room for just one Generaider Token. It must expire even if MST removes the Field.',
    ({ s, H, M, D, add, activate, play, turn, inZone }) => {
      add([jerry, M], [blue, M, 0, 1], [alex, M, 0, 2], [13903402, D], [70368879, H, 1], [mst, H, 1]);
      activate(); turn(); play(70368879);
      inZone(13903402, M);
      const tokens = () => s.location(0, M).filter(c => c.code === 38053382).length;
      assert.equal(tokens(), 1);
      play(mst);
      assert.equal(tokens(), 1);
      turn();
      assert.equal(tokens(), 0);
      assert.equal(s.location(0, M).length, 4);
    });

  await branch(39730727, 'face-down',
    'A face-down Effect Monster satisfies Tenyi’s draw condition. Two opposing Effect Monster summons yield only one draw of two.',
    ({ s, H, M, D, add, activate, turn }) => {
      add([28762303, M, 0, 0, 8], [45894482, H, 1], [45894482, H, 1], [blue, D], [jerry, D]);
      activate(); turn();
      perform(s, 'special', 45894482, { chainCodes: [39730727] });
      assert.equal(s.location(0, H).length, 2);
      perform(s, 'special', 45894482, { chainCodes: [39730727] });
      assert.equal(s.location(0, H).length, 2);
      assert.equal(events(s, 'DRAW').length, 1);
    });

  await branch(51208046, 'token-pair',
    'A Trickstar Link and an opposing Set Spell enable independent Token effects. Use each once.',
    ({ s, M, S, add, activate, play, offered, fieldLinks }) => {
      add([77307161, M, 0, 5], [mst, S, 1, 0, 8]);
      offered(activate(), true);
      offered(play(), true);
      offered(play(), false);
      assert.equal(fieldLinks(), 3);
      assert.equal(s.location(0, M).filter(c => c.code === 51208047).length, 2);
    });

  await branch(86997073, 'hand-lost',
    'Chain Mind Crush and discard the only eligible Meklord Army before the Field resolves. No monster is Special Summoned.',
    ({ s, code, M, G, H, S, add, activate, play, inZone }) => {
      const crush = 15800838;
      add([2137678], [crush, S, 1, 0, 8], [blue, H, 1]);
      activate();
      play(code, { chainCodes: [crush], respond: (p, C) => p.type === C.OcgMessageType.ANNOUNCE_CARD
        ? { type: C.OcgResponseType.ANNOUNCE_CARD, card: 2137678 } : null });
      inZone(2137678, G);
      assert.equal(s.location(0, M).length, 0);
      assert.equal(events(s, 'CHAINING').at(-1).code, crush);
    });

  await branch(95376428, 'two-links',
    'Two Extra Deck summons in the same turn each give the opponent a draw. The second uses the first Link’s arrow.',
    ({ s, M, X, H, D, add, activate }) => {
      add([jerry, M], [blue, M, 0, 1], [98978921, X], [98978921, X], [jerry, D, 1]);
      activate();
      perform(s, 'special', 98978921);
      assert.equal(s.location(1, H).length, 1);
      perform(s, 'special', 98978921);
      assert.equal(s.location(1, H).length, 2);
      assert.equal(events(s, 'DRAW').length, 2);
      assert.equal(s.location(0, M).filter(c => c.code === 98978921).length, 2);
    });

  await branch(95477924, 'revival-target',
    'Banish the Dark Magician Girl in the GY with D.D. Crow in response to Salvation. Only Dark Magician remains on the field.',
    ({ s, code, M, H, G, B, add, activate, play, inZone }) => {
      const crow = 24508238;
      add([dark, G], [38033120, G], [reborn], [crow, H, 1]);
      activate();
      play(reborn, {
        chainSelect: p => events(s, 'CHAINING').at(-1)?.code === code ? p.selects.findIndex(c => c.code === crow) : null,
        select: p => p.player ? [38033120] : [dark]
      });
      assert.equal(events(s, 'CHAINING').at(-1).code, crow);
      inZone(38033120, B);
      inZone(dark, M);
      assert.equal(s.location(0, M).length, 1);
    });

  await branch(19162134, 'link-five',
    'Reach Chain Link five by alternating Set Quick-Play Spells. Only the fifth activator draws two cards.',
    ({ s, H, M, S, D, add, activate, play, inZone }) => {
      const rush = 70046172, guardian = 16430187;
      add([blue, M], [rush], [guardian, S, 1, 0, 8], [rush, S, 0, 0, 8],
        [guardian, S, 1, 1, 8], [rush, S, 0, 1, 8], [jerry, D]);
      activate();
      play(rush, { chainCodes: [rush, guardian] });
      const links = events(s, 'CHAINING').slice(-5);
      assert.deepEqual(links.map(m => m.chain_size), [1, 2, 3, 4, 5]);
      assert.deepEqual(links.map(m => m.controller), [0, 1, 0, 1, 0]);
      inZone(jerry, H);
      inZone(dark, H);
      assert.equal(s.location(1, H).length, 0);
    });
  return scenarios;
}

// Separate from the 140 Fields in F. The two retained historical Dream
// Mirror checks inspect different properties of the same sequence. This
// case tests one simultaneous summon of four monsters instead.
export async function runNativeDreamMirrorExtra(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  const field = 1050355, ikelos = 75888208, scapegoat = 73915051;
  await run('dream-mirror-terror-simultaneous-tokens', [field],
    'Scapegoat summons four Sheep Tokens simultaneously. With a DARK Dream Mirror present, this single event deals exactly 300 damage.',
    s => {
      const { HAND, MZONE, SZONE } = s.C.OcgLocation;
      s.add(field, 0, HAND).add(ikelos, 0, MZONE).add(scapegoat, 1, HAND).baseDecks().start();
      perform(s, 'activate', field);
      requireChain(s, field);
      assert.equal(s.card(0, SZONE, 5).code, field);
      endTurn(s);
      assert.deepEqual(lp(s), [8000, 8000]);
      perform(s, 'activate', scapegoat);
      requireChain(s, scapegoat);
      const tokens = s.location(1, MZONE);
      assert.equal(tokens.length, 4);
      for (let index = 0; index < 4; index++) {
        const token = s.card(1, MZONE, index);
        assert.ok(token.code >= 73915052 && token.code <= 73915055);
        assert.equal(token.position, s.C.OcgPosition.FACEUP_DEFENSE);
      }
      assert.equal(events(s, 'SPSUMMONED').length, 1);
      assert.equal(events(s, 'DAMAGE').length, 1);
      assert.deepEqual(lp(s), [8000, 7700]);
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
// date, source hashes and immutable identity. The preceding C, D and E branches and this series
// are executed here, on the same bundled WASM.
export async function auditNativeFieldContinuationF() {
  const priorBytes = await readFile(baseline);
  const prior = JSON.parse(priorBytes);
  const baselineSha256 = createHash('sha256').update(priorBytes).digest('hex');
  assert.equal(baselineSha256, '420219317a89ab1dc1c7dbd8d766c8e042d972e58176a0d2d4ba2c366ecaa3ac');
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const c = await runNativeFieldContinuationC(inputs, core);
  assert.equal(c.filter(row => row.status === 'passed').length, 50);
  const d = await runNativeFieldContinuationD(inputs, core);
  const e = await runNativeFieldContinuationE(inputs, core);
  const v16 = [...prior.scenarios, ...c, ...d, ...e];
  assert.equal(v16.length, 719);
  assert.ok(v16.every(row => row.status === 'passed'));
  assert.equal(inputs.coreBuild.wasmSha256, prior.coreWasmSha256);
  assert.deepEqual(core.getVersion(), prior.nativeApi);

  // Rebuild V16 from the pinned evidence and its three continuations. No
  // generated UI snapshot (which includes F once published) is an input.
  const before = scenarioCounts(v16);
  assert.equal([...before.values()].filter(n => n === 2).length, 308);
  const scenarios = await runNativeFieldContinuationF(inputs, core);
  const fields = scenarios.map(row => row.fields[0]);
  assert.equal(new Set(fields).size, scenarios.length, 'Only one new case per Field');
  assert.ok(fields.every(code => before.get(code) === 2));
  const all = [...v16, ...scenarios];
  assert.equal(new Set(all.map(row => row.id)).size, all.length, 'Duplicate Field scenario');
  const passed = all.filter(row => row.status === 'passed');
  // Enforce uniqueness of each new interaction even if the queries differ.
  // The historical Dream Mirror pair exercises two checks on one sequence.
  const actions = row => createHash('sha256').update(JSON.stringify([row.messages, row.decisions])).digest('hex');
  const seen = new Set(v16.map(actions));
  for (const row of scenarios) {
    if (row.status !== 'passed') continue;
    const digest = actions(row);
    assert.ok(!seen.has(digest), 'Duplicate native interaction: ' + row.id);
    seen.add(digest);
  }
  const after = scenarioCounts(passed);
  const atLeastThree = counts => [...counts.values()].filter(n => n >= 3).length;
  return {
    executedAtUtc: new Date().toISOString(),
    revision: 'continuation-F',
    nativeApi: core.getVersion(), coreWasmSha256: inputs.coreBuild.wasmSha256,
    baseline: { evidencePath: prior.evidencePath, sha256: baselineSha256,
      historicalScenarios: prior.scenarios.length, continuationC: c.length, continuationD: d.length, continuationE: e.length,
      scenarios: v16.length, fieldsWithThreeOrMoreScenarios: atLeastThree(before),
      fieldsWithMultipleScenarios: countMultiple(before) },
    summary: {
      scenarios: scenarios.length, passedScenarios: scenarios.filter(row => row.status === 'passed').length,
      distinctFields: fields.length, combinedScenarios: passed.length, fieldsWithMultipleScenarios: countMultiple(after),
      fieldsWithThreeOrMoreScenarios: atLeastThree(after),
      catalogue: before.size
    },
    fieldCoverage: fields.map(code => ({ code, name: prior.matrix.find(row => row.canonicalCode === code).name,
      before: before.get(code), after: after.get(code), scenarios: scenarios.filter(row => row.fields.includes(code)).map(row => row.id) })),
    scope: 'Native scenarios only. No browser coverage or exhaustive validation of every effect is inferred.',
    scenarios
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await auditNativeFieldContinuationF();
  console.log(json(report));
  for (const row of report.scenarios) {
    if (row.status !== 'passed') console.error(row.id, row.error);
  }
  if (report.summary.passedScenarios !== report.summary.scenarios) process.exitCode = 1;
}
