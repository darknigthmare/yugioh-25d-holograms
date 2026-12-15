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

// These branches complement the pinned continuation A/B run. Never mutate
// that report or feed its expected outcomes into the native runtime.
import { runNativeFieldContinuationC } from './native-field-continuation-c.mjs';
const baseline = new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url);
const mst = 5318639, hole = 53129443, reborn = 83764718;
const blueEyes = 89631139, darkMagician = 46986414, alexandrite = 43096270, jerry = 23635815;
const zones = s => s.C.OcgLocation;
const currentLP = s => {
  const field = s.duel.queryField();
  s.queries.push({ query: { field: true }, result: clone(field) });
  return field.players.map(p => p.lp);
};
const messages = (s, type) => s.messages.filter(m => m.type === s.C.OcgMessageType[type]);
const links = (s, code) => messages(s, 'CHAINING').filter(m => m.code === code);
const offers = (cards, code) => cards.some(c => c.code === code);
const count = (s, owner, location, code) => s.location(owner, location).filter(c => c.code === code).length;
function graveReason(s, owner, code, flags) {
  const grave = s.location(owner, zones(s).GRAVE).find(c => c.code === code);
  assert.ok(grave, 'Expected in GY: ' + code);
  assert.equal(grave.reason & flags, flags, 'Incorrect reason for ' + code);
  return grave.reason;
}
export async function runNativeFieldContinuationD(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // Build only pre-start fixtures. Each scenario must first activate its own
  // Field, then exercise a different decision, restriction or triggered effect.
  const branch = (field, id, description, exercise) =>
    run('continuation-d-' + id, [field], description, s => {
      const L = zones(s);
      const code = inputs.resources.canonicalCodeToSource?.get(field) ?? field;
      s.add(field, 0, L.HAND);
      const activate = (choices = {}) => {
        s.baseDecks().start();
        const prompt = perform(s, 'activate', code, choices);
        requireChain(s, code);
        assert.equal(s.card(0, L.SZONE, 5).code, code);
        return prompt;
      };
      exercise(s, L, activate, code);
    });

  const lance = 27243130, ash = 14558127, book = 14087893;
  const use = (s, card, ...codes) => perform(s, 'activate', card, codes.length ? { codes } : {});
  const present = (s, owner, zone, code) => assert.ok(hasCode(s, owner, zone, code), 'Missing card ' + code);
  const absent = (s, owner, zone, code) => assert.ok(!hasCode(s, owner, zone, code), 'Unexpected card ' + code);
  const ownBattle = s => { endTurn(s); endTurn(s); return enterBattle(s); };

  // Lance suppresses only the selected monster's Spell effects, for this
  // turn. This verifies continuous recalculation, including signed penalties,
  // while a second copy under the same Field keeps the original modifier.
  for (const [field, monster, attack, defense] of [
    [2084239, 68638985, 1200, 0], [10080320, 37265642, 300, 300],
    [18161786, darkMagician, 500, -400], [19384334, 2964201, 500, -400],
    [22702055, 31786629, 200, 200], [23424603, 13039848, 200, 200],
    [35956022, 13039848, -500, 400], [33017655, 70781052, 300, 300],
    [9989792, 13039848, 0, 500], [41128647, 1580833, 300, 300],
    [14001430, 11868731, 500, 500], [23160024, 79794767, 300, 300]
  ]) {
    await branch(field, 'lance-' + field,
      'Forbidden Lance temporarily suppresses the continuous modifier only on its chosen target. Both copies recover the Field stats in the next turn.',
      (s, L, activate) => {
        const data = inputs.resources.cards.get(monster);
        const stats = i => { const m = s.card(0, L.MZONE, i); return [m.attack, m.defense]; };
        const boosted = [data.attack + attack, data.defense + defense];
        s.add(monster, 0, L.MZONE).add(monster, 0, L.MZONE, 1).add(lance, 0, L.HAND);
        activate();
        assert.deepEqual(stats(0), boosted);
        use(s, lance, monster);
        assert.deepEqual(stats(0), [Math.max(0, data.attack - 800), data.defense]);
        assert.deepEqual(stats(1), boosted);
        endTurn(s);
        assert.deepEqual(stats(0), boosted);
      });
  }

  // Test genuine interaction with a hand trap, not an engine flag. On a
  // negated effect the Field itself stays active and the cost stays paid.
  for (const [field, partner] of [
    [11808215, 47292920], [12931061, 72491806], [13764602, 11759079],
    [23377425, 22180094], [32354768, 21495657], [39210885, 3048768],
    [3129133, 5186893], [3875465, 5846183], [4398189, 25592142],
    [16269385, 18236002], [22555834, 12235475], [5697558, 16428514],
    [975299, 66947414], [5414777, 61480937]
  ]) {
    await branch(field, 'ash-' + field,
      'A real Ash Blossom chain negates the Deck interaction. Its cost remains discarded, the partner stays in Deck, and the Field survives.',
      (s, L, activate, code) => {
        s.add(partner, 0, L.DECK).add(ash, 1, L.HAND);
        activate({ chainCodes: [ash] });
        assert.equal(links(s, ash)[0]?.chain_size, 2);
        assert.equal(messages(s, 'CHAIN_DISABLED').length, 1);
        graveReason(s, 1, ash, 0x4080);
        present(s, 0, L.DECK, partner);
        absent(s, 0, L.HAND, partner);
        present(s, 0, L.SZONE, code);
      });
  }

  for (const [field, protectedCard] of [[13301895, 69890967], [30761649, 48739166]]) {
    await branch(field, 'protected-target-' + field,
      'The opponent can only activate Book of Moon on the protected monster once the Field is removed.',
      (s, L, activate, code) => {
        s.add(protectedCard, 0, L.MZONE).add(book, 1, L.HAND).add(mst, 1, L.HAND);
        activate();
        assert.ok(!offers(endTurn(s).activates, book));
        assert.ok(offers(use(s, mst, code).activates, book));
        use(s, book, protectedCard);
        assert.ok(s.card(0, L.MZONE).position & s.C.OcgPosition.FACEDOWN_DEFENSE);
      });
  }

  await branch(269510, 'fire-prison-link-rating', 'An existing Link 2 blocks Link Spider until MST removes the restriction.',
    (s, L, activate, field) => {
      s.add(2857636, 1, L.MZONE).add(jerry, 0, L.MZONE).add(98978921, 0, L.EXTRA).add(mst, 0, L.HAND);
      assert.ok(!offers(activate().special_summons, 98978921));
      use(s, mst, field);
      perform(s, 'special', 98978921);
      present(s, 0, L.MZONE, 98978921);
    });
  await branch(575512, 'circuit-damage-step', 'A discarded Driver doubles the original Driver’s ATK during battle. The boost expires this turn.',
    (s, L, activate) => {
      s.add(49036338, 0, L.MZONE).add(49036338, 0, L.HAND).add(blueEyes, 1, L.MZONE);
      activate(); endTurn(s); enterBattle(s); battleAttack(s, blueEyes, 49036338);
      assert.equal(s.card(0, L.MZONE).attack, 5000);
      assert.equal(currentLP(s)[1], 6000);
      graveReason(s, 0, 49036338, 0x4080);
      leaveBattle(s); endTurn(s);
      assert.equal(s.card(0, L.MZONE).attack, 2500);
    });
  await branch(675319, 'zodiac-destroy-replacement', 'Zodiac Sign replaces Whiptail’s destruction with a hand monster once, not twice.',
    (s, L, activate) => {
      s.add(31755044, 0, L.MZONE).add(hole, 0, L.HAND).add(hole, 0, L.HAND).add(jerry, 0, L.HAND).add(blueEyes, 0, L.HAND);
      activate(); use(s, hole, jerry); present(s, 0, L.MZONE, 31755044); graveReason(s, 0, jerry, 0x41);
      use(s, hole); graveReason(s, 0, 31755044, 0x41); present(s, 0, L.HAND, blueEyes);
    });
  await branch(885016, 'multi-universe-gy-protection', 'Replace the Field by Wetlands and use the former Field in the GY to protect Wetlands from destruction.',
    (s, L, activate, field) => {
      s.add(2084239, 0, L.HAND).add(mst, 0, L.HAND).add(mst, 0, L.HAND);
      activate(); use(s, 2084239); use(s, mst, 2084239);
      present(s, 0, L.REMOVED, field); present(s, 0, L.SZONE, 2084239);
      use(s, mst, 2084239); graveReason(s, 0, 2084239, 0x41);
    });
  await branch(1127737, 'sargasso-face-down', 'An Xyz Summon deals damage, but a face-down Xyz Monster does not cause End Phase damage.',
    (s, L, activate) => {
      s.add(84013237, 0, L.EXTRA).add(alexandrite, 0, L.MZONE).add(alexandrite, 0, L.MZONE, 1).add(book, 0, L.HAND);
      activate(); perform(s, 'special', 84013237); assert.equal(currentLP(s)[0], 7500);
      use(s, book, 84013237); endTurn(s); assert.equal(currentLP(s)[0], 7500);
    });
  await branch(1801154, 'centrifugal-opponent-choice', 'The opponent chooses a listed material when its Fusion is destroyed, excluding an unrelated monster.',
    (s, L, activate) => {
      s.add(45231177, 1, L.MZONE).add(34460851, 1, L.GRAVE).add(44287299, 1, L.GRAVE).add(jerry, 1, L.GRAVE).add(hole, 0, L.HAND);
      activate(); use(s, hole, 34460851);
      present(s, 1, L.MZONE, 34460851); present(s, 1, L.GRAVE, 44287299);
      assert.ok(s.decisions.some(({ prompt:p }) => p.player === 1 && p.type === s.C.OcgMessageType.SELECT_CARD &&
        p.selects.length === 2 && !offers(p.selects, jerry)));
    });
  await branch(3055018, 'obsidim-race', 'A revived opposing Warrior becomes Pyro only during the turn of the Field controller.',
    (s, L, activate) => {
      s.add(48305365, 1, L.GRAVE).add(reborn, 1, L.HAND);
      activate(); endTurn(s); use(s, reborn, 48305365);
      assert.equal(Number(s.card(1, L.MZONE).race), 1); endTurn(s);
      assert.equal(Number(s.card(1, L.MZONE).race), 0x80); endTurn(s);
      assert.equal(Number(s.card(1, L.MZONE).race), 1);
    });
  await branch(3113667, 'metal-raiders-recruit', 'A victorious DARK Machine recruits another DARK Machine from hand.',
    (s, L, activate) => {
      s.add(77585513, 0, L.MZONE).add(11384280, 0, L.HAND).add(jerry, 1, L.MZONE);
      activate(); ownBattle(s); battleAttack(s, 77585513, jerry);
      graveReason(s, 1, jerry, 0x21); present(s, 0, L.MZONE, 11384280);
    });
  await branch(4215636, 'shrine-battle-exclusion', 'Identical WIND monsters are destroyed in battle and by an effect. Only the second recruits from hand.',
    (s, L, activate) => {
      s.add(76812113, 0, L.MZONE).add(76812113, 0, L.MZONE, 1).add(31467949, 0, L.HAND)
        .add(blueEyes, 1, L.MZONE).add(hole, 1, L.HAND);
      activate(); endTurn(s); enterBattle(s); battleAttack(s, blueEyes, 76812113);
      present(s, 0, L.HAND, 31467949); leaveBattle(s); use(s, hole); present(s, 0, L.MZONE, 31467949);
    });
  await branch(4357063, 'babylon-crow', 'D.D. Crow banishes the target. The matching Chronomaly paid as cost remains banished.',
    (s, L, activate, field) => {
      s.add(15941690, 0, L.GRAVE).add(25163248, 0, L.GRAVE).add(24508238, 1, L.HAND);
      activate(); perform(s, 'activate', field, { chainCodes:[24508238] });
      assert.equal(links(s, 24508238)[0].chain_size, 2);
      assert.equal(s.location(0, L.REMOVED).length, 2); assert.equal(s.location(0, L.MZONE).length, 0);
    });
  await branch(4545854, 'territory-replace', 'Detach one material rather than losing the Field to MST.',
    (s, L, activate, field) => {
      s.add(84013237, 0, L.EXTRA).add(alexandrite, 0, L.MZONE).add(alexandrite, 0, L.MZONE, 1).add(mst, 0, L.HAND);
      activate(); perform(s, 'special', 84013237); use(s, mst, field, alexandrite);
      present(s, 0, L.SZONE, field);
      assert.equal(s.card(0, L.MZONE, 0, s.C.OcgQueryFlags.OVERLAY_CARD).overlayCards.length, 1);
    });
  await branch(4663194, 'destiny-warrior-bonus', 'Reborn revives Dreadmaster and triggers the 300 ATK bonus for a Warrior already present.',
    (s, L, activate) => {
      s.add(48305365, 0, L.MZONE).add(40591390, 0, L.GRAVE).add(reborn, 0, L.HAND);
      activate(); assert.equal(s.card(0, L.MZONE).attack, 1700);
      use(s, reborn, 40591390); assert.equal(s.card(0, L.MZONE).attack, 2000);
    });
  await branch(5050644, 'aroma-lingering-bonus', 'The bonus persists after Field destruction until the opposing turn ends.',
    (s, L, activate, field) => {
      s.add(96789758, 0, L.MZONE).add(blueEyes, 0, L.MZONE, 1).add(mst, 0, L.HAND);
      activate(); use(s, field); use(s, mst, field); endTurn(s);
      assert.equal(s.card(0, L.MZONE, 1).attack, 3500); endTurn(s);
      assert.equal(s.card(0, L.MZONE, 1).attack, 3000);
    });
  // Removal on Chain Link 2 tests the Field Spell requirement of remaining
  // face-up through resolution. Each scenario records the paid cost and
  // verifies the specific search/summon that would otherwise resolve.
  for (const [field, cost, partner, fromField, destination, lp] of [
    [1003840, 9742784, 63977008, true, 'MZONE'],
    [5063379, darkMagician, 4253484],
    [14442329, 1498130, 16387555, true],
    [8794055, 23771716, 9416697, false, 'HAND', 0],
    [25807544, null, 7452945, false, 'HAND', 1200],
    [32353566, null, 21744288],
    [26984177, null, 84941194],
    [7293697, null, 5832914],
    [26162470, null, 31467949],
    [24793135, null, 94693857],
    [41371602, darkMagician, 15005145, false, 'SZONE'],
    [41418852, null, 77402960, false, 'EXTRA']
  ]) {
    await branch(field, 'respond-to-ignition-' + field,
      'Chain MST to the face-up ignition, check its paid cost and verify the interrupted Deck interaction at resolution.',
      (s, L, activate, code) => {
        s.add(mst, 1, L.SZONE, 0, s.C.OcgPosition.FACEDOWN_DEFENSE).add(partner, 0, L.DECK);
        if (cost) s.add(cost, 0, fromField ? L.MZONE : L.HAND);
        else s.add(blueEyes, 0, L.HAND);
        if (field === 24793135) s.add(blueEyes, 0, L.DECK);
        if (field === 41418852) s.add(15232745, 0, L.EXTRA);
        activate();
        perform(s, 'activate', code, { chainCodes:[mst], select: p => p.player === 1 ? [code] : undefined });
        assert.equal(links(s, mst)[0]?.chain_size, 2);
        graveReason(s, 0, code, 0x41);
        if (cost) present(s, 0, field === 8794055 ? L.REMOVED : L.GRAVE, cost);
        if (lp) assert.equal(currentLP(s)[0], 8000 - lp);
        if (field === 41418852) {
          graveReason(s, 0, partner, 0x80);
          present(s, 0, L.EXTRA, 15232745);
        } else {
          present(s, 0, L.DECK, partner);
          absent(s, 0, L[destination || 'HAND'], partner);
        }
      });
  }
  for (const field of [1061200, 2144946, 39838559]) {
    await branch(field, 'fa-replace-' + field, 'Replacing an F.A. Field sends it by rule, so the destruction search never triggers. MST on the next copy does allow the search.',
      (s, L, activate, code) => {
        s.add(field, 0, L.HAND).add(39271553, 0, L.DECK).add(mst, 0, L.HAND);
        activate(); use(s, code); graveReason(s, 0, code, 0x400);
        absent(s, 0, L.HAND, 39271553); use(s, mst, code, 39271553); present(s, 0, L.HAND, 39271553);
      });
  }
  for (const [field, monster] of [[4740489,39256679], [6798031,8633261]]) {
    await branch(field, 'crow-' + field, 'Banish one actual GY target with D.D. Crow before resolution and check the remaining zones.',
      (s, L, activate, code) => {
        s.add(monster, 0, L.GRAVE).add(24508238, 1, L.HAND);
        if (field === 4740489) s.add(11549357, 0, L.MZONE);
        else s.add(35844557, 0, L.GRAVE);
        activate(); perform(s, 'activate', code, { chainCodes:[24508238], select:p => p.player ? [monster] : undefined });
        assert.equal(links(s, 24508238)[0]?.chain_size, 2);
        present(s, 0, L.REMOVED, monster);
        if (field === 4740489) absent(s, 0, L.MZONE, monster);
        else { present(s, 0, L.DECK, 35844557); present(s, 0, L.HAND, darkMagician); }
      });
  }
  await branch(7142724, 'icejade-summon', 'A WATER monster reduces both its own ATK and opposing ATK until the End Phase.',
    (s, L, activate) => {
      s.add(85639257, 0, L.HAND).add(blueEyes, 1, L.MZONE);
      activate(); perform(s, 'summon', 85639257);
      assert.equal(s.card(0,L.MZONE).attack, 0); assert.equal(s.card(1,L.MZONE).attack, 1800);
      endTurn(s); assert.equal(s.card(1,L.MZONE).attack, 3000);
    });
  await branch(7206349, 'full-bloom-threshold', 'The 1000 ATK bonus disappears immediately when the fifth EARTH is turned face-down.',
    (s, L, activate) => {
      for (let i=0; i<5; i++) s.add(13039848,0,L.MZONE,i);
      s.add(book,0,L.HAND); activate(); assert.equal(s.card(0,L.MZONE,1).attack,2300);
      use(s,book,13039848); assert.equal(s.card(0,L.MZONE,1).attack,1300);
    });
  await branch(7917970, 'dragunity-equipment', 'Special Summon Dux and equip a Dragon from Deck instead of recovering a GY monster.',
    (s,L,activate,field) => {
      s.add(28183605,0,L.HAND).add(59755122,0,L.DECK); activate(); use(s,field);
      present(s,0,L.MZONE,28183605); present(s,0,L.SZONE,59755122);
    });
  await branch(9547962, 'euler-control', 'An own Standby Phase gives one Tindangle to the opponent.',
    (s,L,activate) => {
      s.add(11375683,0,L.MZONE); activate(); endTurn(s); endTurn(s);
      absent(s,0,L.MZONE,11375683); present(s,1,L.MZONE,11375683);
    });
  await branch(9597987, 'tenchi-battle', 'Direct Ninja damage triggers destruction of an opposing set card.',
    (s,L,activate) => {
      s.add(95027497,0,L.MZONE).add(46130346,1,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate(); ownBattle(s); battleAttack(s,95027497); graveReason(s,1,46130346,0x41);
    });
  await branch(12215894, 'deskbot-nine', 'Banish the nine distinct numbered Deskbots as cost to shuffle opposing hand, field and GY into the Deck.',
    (s,L,activate,field) => {
      for (const id of [94693857,59368956,75944053,22227683,10117149,55106249,97588916,24573625,25494711]) s.add(id,0,L.GRAVE);
      s.add(blueEyes,1,L.MZONE).add(jerry,1,L.GRAVE).add(alexandrite,1,L.HAND); activate(); use(s,field);
      assert.equal(s.location(0,L.REMOVED).length,9);
      for(const id of [blueEyes,jerry,alexandrite]) present(s,1,L.DECK,id);
    });
  await branch(15306543, 'shrine-set', 'On Spirit return to hand the alternative effect sets Stars Align across the Milky Way from Deck.',
    (s,L,activate) => {
      s.add(39817919,0,L.HAND).add(20417688,0,L.DECK); activate(); perform(s,'summon',39817919); endTurn(s);
      present(s,0,L.HAND,39817919); present(s,0,L.SZONE,20417688);
    });
  await branch(18114794, 'summon-breaker-main-two', 'The same three summons during Main Phase 2 do not force the End Phase.',
    (s,L,activate) => {
      s.add(45894482,0,L.HAND).add(45894482,0,L.HAND).add(jerry,0,L.HAND);
      activate(); ownBattle(s); leaveBattle(s);
      perform(s,'special',45894482);perform(s,'special',45894482);
      assert.equal(perform(s,'summon',jerry).player,0); assert.equal(s.location(0,L.MZONE).length,3);
    });
  await branch(19162134, 'dueltaining-low-lp', 'At exactly 500 LP the player who took damage draws two cards.',
    (s,L,activate) => {
      s.add(blueEyes,1,L.MZONE).add(darkMagician,1,L.MZONE,1).add(alexandrite,1,L.MZONE,2).add(jerry,0,L.DECK);
      activate(); endTurn(s); enterBattle(s);
      for(const id of [blueEyes,darkMagician,alexandrite]) battleAttack(s,id);
      assert.equal(currentLP(s)[0],500); assert.equal(s.location(0,L.HAND).length,2);
    });
  await branch(22198672, 'castle-swap', 'Swap two Link Monsters in separate Main Monster Zones.',
    (s,L,activate,field) => {
      s.add(98978921,0,L.MZONE).add(2857636,0,L.MZONE,1).add(blueEyes,0,L.MZONE,2).add(jerry,0,L.MZONE,3).add(alexandrite,0,L.MZONE,4); activate(); use(s,field);
      assert.equal(s.card(0,L.MZONE).code,2857636);assert.equal(s.card(0,L.MZONE,1).code,98978921);
    });
  await branch(24382602, 'mausoleum-burst', 'Destroy the Field, banish it as a cost and search Burst Stream from Deck.',
    (s,L,activate,field) => {
      s.add(mst,0,L.HAND).add(17655904,0,L.DECK);activate();use(s,mst,field);use(s,field);
      present(s,0,L.REMOVED,field); present(s,0,L.HAND,17655904);
    });
  await branch(25163979, 'nightmare-swap', 'Switch two Knightmares between occupied Main Monster Zones.',
    (s,L,activate,field) => {
      s.add(2857636,0,L.MZONE).add(75452921,0,L.MZONE,1).add(blueEyes,0,L.MZONE,2).add(jerry,0,L.MZONE,3).add(alexandrite,0,L.MZONE,4);
      activate();use(s,field);assert.equal(s.card(0,L.MZONE).code,75452921); assert.equal(s.card(0,L.MZONE,1).code,2857636);
    });
  await branch(26493435, 'onomatopia-recruit', 'Spend the counters after a Utopia Xyz Summon to recruit Gagaga Magician.',
    (s,L,activate,field) => {
      s.add(84013237,0,L.EXTRA).add(alexandrite,0,L.MZONE).add(alexandrite,0,L.MZONE,1).add(26082117,0,L.DECK).add(56840427,0,L.EXTRA);
      activate();perform(s,'special',84013237); perform(s,'special',56840427); use(s,field);
      present(s,0,L.MZONE,26082117); assert.equal(messages(s,'REMOVE_COUNTER').length,1);
    });
  await branch(26534688, 'magellanica-stack', 'Place a WATER monster on top and confirm the exact card drawn by Upstart Goblin.',
    (s,L,activate) => {
      s.add(85639257,0,L.DECK).add(70368879,0,L.HAND); activate(); use(s,70368879); present(s,0,L.HAND,85639257);
    });
  await branch(28126717, 'map-reaction', 'An opposing Normal Summon allows a Floowandereeze Normal Summon during that opponent’s turn.',
    (s,L,activate) => {
      s.add(17827173,0,L.HAND).add(jerry,1,L.HAND); activate(); endTurn(s); perform(s,'summon',jerry);
      present(s,0,L.MZONE,17827173);present(s,1,L.MZONE,jerry);
    });
  await branch(31322640, 'allure-give', 'Send a hand card as cost and Special Summon Allure Queen to the opponent’s field.',
    (s,L,activate,field) => {
      s.add(blueEyes,0,L.HAND).add(87257460,0,L.DECK);activate();perform(s,'activate',field,{option:1});
      graveReason(s,0,blueEyes,0x80);present(s,1,L.MZONE,87257460);
    });
  await branch(32391631, 'colosseum-heal', 'A direct attack recovers 300 LP for its controller at the end of the Damage Step.',
    (s,L,activate) => {
      s.add(jerry,1,L.MZONE);activate();endTurn(s);enterBattle(s);battleAttack(s,jerry);
      assert.deepEqual(currentLP(s),[6250,8300]);
    });
  await branch(34225426, 'perlegia-mill', 'Foolish Burial sends Havnis, triggering a second, non-Tearlaments Aqua send from Deck.',
    (s,L,activate) => {
      s.add(81439173,0,L.HAND).add(37961969,0,L.DECK).add(68638985,0,L.DECK);activate();
      perform(s,'activate',81439173,{ select:p => offers(p.selects,37961969) ? [37961969] : [68638985] }); graveReason(s,0,37961969,0x40); graveReason(s,0,68638985,0x40);
    });
  await branch(34771947, 'labyrinth-battle', 'At the opposing Battle Phase start, destroy a monster below 1600 ATK, sparing a stronger attacker.',
    (s,L,activate) => {
      s.add(32274490,1,L.MZONE).add(jerry,1,L.MZONE,1);activate();endTurn(s);enterBattle(s);
      graveReason(s,1,32274490,0x41);present(s,1,L.MZONE,jerry);
    });
  await branch(35487920, 'live-twin-recycle', 'With a monster still present, the End Phase returns Ki-sikil to the Deck, not the hand.',
    (s,L,activate) => {
      s.add(36326160,0,L.GRAVE).add(jerry,0,L.MZONE); activate();endTurn(s);
      present(s,0,L.DECK,36326160); absent(s,0,L.HAND,36326160);
    });
  await branch(35546670, 'scars-eight', 'Banish eight distinct Mekk-Knights to send the opposing hand and Extra Deck to the GY.',
    (s,L,activate,field) => {
      for(const id of [20537097,28692962,29415459,56809158,66022706,84754430,92204263,93020401]) s.add(id,0,L.GRAVE);
      s.add(blueEyes,1,L.HAND).add(84013237,1,L.EXTRA);activate();use(s,field);
      assert.equal(s.location(0,L.REMOVED).length,8);graveReason(s,1,blueEyes,0x40);graveReason(s,1,84013237,0x40);
    });
  await branch(35550352, 'start-reveal', 'Revealing a Vanquish Soul replaces effect destruction and leaves the revealed card in hand.',
    (s,L,activate) => {
      s.add(29302858,0,L.MZONE).add(29280200,0,L.HAND).add(hole,0,L.HAND);activate();use(s,hole);
      present(s,0,L.MZONE,29302858);present(s,0,L.HAND,29280200);
    });
  await branch(37654623, 'coulomb-two-sources', 'Only the Cyber Dragon Special Summoned from hand gains 500 ATK. The same card revived from the GY does not.',
    (s,L,activate) => {
      s.add(70095154,0,L.HAND).add(70095154,0,L.GRAVE).add(reborn,0,L.HAND).add(jerry,1,L.MZONE);
      activate();perform(s,'special',70095154);use(s,reborn);
      assert.equal(s.card(0,L.MZONE).attack,2600);assert.equal(s.card(0,L.MZONE,1).attack,2100);
    });
  await branch(38057522, 'ichirin-exchange', 'Reveal a WATER Spellcaster, search Jigabyte and shuffle the original card into the Deck.',
    (s,L,activate,field) => {
      s.add(74364659,0,L.HAND).add(40894584,0,L.DECK);activate();use(s,field);
      present(s,0,L.HAND,40894584);present(s,0,L.DECK,74364659);
    });
  await branch(39513225, 'seventh-end-phase', 'An Xyz Monster on each side deals exactly 800 End Phase damage to both players.',
    (s,L,activate) => {
      s.add(84013237,0,L.MZONE).add(84013237,1,L.MZONE);activate();endTurn(s);
      assert.deepEqual(currentLP(s),[7200,7200]);
    });
  await branch(39910367, 'citadel-transfer', 'Destroyed Royal Magical Library transfers the Spell Counter it held to the Citadel.',
    (s,L,activate) => {
      s.add(70791313,0,L.MZONE).add(hole,0,L.HAND);activate();assert.equal(s.card(0,L.MZONE).counters[1],1);
      use(s,hole);assert.equal(s.card(0,L.SZONE,5).counters[1],2);
    });
  await branch(43236494, 'prologue-replace', 'A Standby Phase exchange places Wetlands directly from the Deck and applies its bonus.',
    (s,L,activate,field) => {
      s.add(2084239,0,L.DECK).add(68638985,0,L.MZONE);activate();endTurn(s);endTurn(s);
      present(s,0,L.GRAVE,field);assert.equal(s.card(0,L.SZONE,5).code,2084239);assert.equal(s.card(0,L.MZONE).attack,1900);
    });
  await branch(44710391, 'geoglyph-double-tribute', 'A single Synchro Monster counts as both Tributes for Earthbound Immortal Aslla piscu.',
    (s,L,activate) => {
      s.add(44508094,0,L.MZONE).add(10875327,0,L.HAND);activate(); perform(s,'summon',10875327,{respond:(p,C) => p.type === C.OcgMessageType.SELECT_TRIBUTE ? {type:C.OcgResponseType.SELECT_TRIBUTE,indicies:[0]} : null});
      graveReason(s,0,44508094,2);present(s,0,L.MZONE,10875327);
    });
  await branch(1295111, 'sanctuary-damage', 'Pay 1000 LP, reduce a Link Monster to 0 ATK and recover its original attack during a different monster’s battle.',
    (s,L,activate) => {
      s.add(87871125,0,L.MZONE).add(blueEyes,0,L.MZONE,1).add(jerry,1,L.MZONE);
      activate(); ownBattle(s); battleAttack(s,blueEyes,jerry,{codes:[87871125]});
      assert.equal(s.card(0,L.MZONE).attack,0); assert.equal(currentLP(s)[0],8800);
    });
  await branch(2819435, 'pacifis-earlier-summon', 'A prior Effect Monster Summon locks the Pacifis search for the later Normal Summon of Jerry Beans Man.',
    (s,L,activate,field) => {
      s.add(45894482,0,L.HAND).add(34302287,0,L.DECK).add(jerry,0,L.HAND);activate();
      perform(s,'special',45894482);perform(s,'summon',jerry);
      present(s,0,L.DECK,34302287);assert.equal(links(s,field).length,1);
    });
  await branch(2906939, 'ashtra-multi', 'Target two set cards and recover two differently named Ashtra cards, sending both targets.',
    (s,L,activate,field) => {
      s.add(blueEyes,0,L.MZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE)
        .add(jerry,0,L.MZONE,1,s.C.OcgPosition.FACEDOWN_DEFENSE).add(1710647,0,L.DECK).add(64455720,0,L.DECK);
      activate(); use(s,field,blueEyes,jerry,1710647,64455720);
      assert.equal(s.location(0,L.HAND).length,2); graveReason(s,0,blueEyes,0x40); graveReason(s,0,jerry,0x40);
    });
  await branch(5833312,'academy-loss-of-type','When the Dinosaur is flipped face-down, subsequent Spell activations cannot trigger the extra 1000 damage.',
    (s,L,activate) => {
      s.add(37265642,0,L.MZONE).add(book,0,L.HAND).add(46130346,0,L.HAND);activate();
      use(s,book,37265642);use(s,46130346);assert.equal(currentLP(s)[1],7500);
    });
  for (const field of [7617062,29400787]) {
    await branch(field,'ghostrick-mixed-board-'+field,'A visible defender alongside a set monster blocks the direct attack. The hidden defender remains untouched.',
      (s,L,activate) => {
        s.add(jerry,0,L.MZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(alexandrite,0,L.MZONE,1).add(blueEyes,1,L.MZONE);
        activate();
        endTurn(s);
        const battle = enterBattle(s);
        assert.equal(battle.attacks.find(c => c.code === blueEyes)?.can_direct, false);
        const start = s.decisions.length;
        battleAttack(s, blueEyes, alexandrite);
        const targets = s.decisions.slice(start).find(({ prompt }) =>
          prompt.player === 1 && prompt.type === s.C.OcgMessageType.SELECT_CARD);
        assert.deepEqual(targets?.prompt.selects.map(c => c.code), [alexandrite]);
        assert.equal(currentLP(s)[0], 7000);
        graveReason(s, 0, alexandrite, 0x21);
        assert.equal(s.card(0, L.MZONE).position, s.C.OcgPosition.FACEDOWN_DEFENSE);
        // Only Ghostrick Museum turns the damage-dealing attacker face-down.
        assert.equal(s.card(1, L.MZONE).position, field === 7617062
          ? s.C.OcgPosition.FACEDOWN_DEFENSE : s.C.OcgPosition.FACEUP_ATTACK);
      });
  }
  await branch(10424147,'magnacarrier-target-gone','Chain Book of Moon to the discard effect. The facedown pilot cannot be used but the cost is spent.',
    (s,L,activate,field) => {
      s.add(12369277,0,L.MZONE).add(jerry,0,L.HAND).add(85252081,0,L.EXTRA)
        .add(book,1,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate();perform(s,'activate',field,{chainCodes:[book]});graveReason(s,0,jerry,0x4080);
      present(s,0,L.EXTRA,85252081);assert.equal(s.card(0,L.MZONE).position,s.C.OcgPosition.FACEDOWN_DEFENSE);
    });
  await branch(11102908,'castle-reverse-combat','The same Samurai attacking a stronger monster gains no defensive protection from Shien’s Castle.',
    (s,L,activate) => {
      s.add(95519486,0,L.MZONE).add(blueEyes,1,L.MZONE);activate();ownBattle(s);battleAttack(s,95519486,blueEyes);
      graveReason(s,0,95519486,0x21);assert.equal(currentLP(s)[0],6800);
    });
  await branch(12644061,'advanced-dark-expiry','Crystal Beast cards in Monster Zone and GY regain their printed Attributes when Advanced Dark leaves.',
    (s,L,activate,field) => {
      s.add(7093411,0,L.MZONE).add(69937550,0,L.GRAVE).add(mst,0,L.HAND);
      activate();assert.equal(s.card(0,L.GRAVE).attribute,32);use(s,mst,field);
      assert.equal(s.card(0,L.MZONE).attribute,8);assert.equal(s.card(0,L.GRAVE).attribute,1);
    });
  await branch(13482262,'impcantation-ash','Ash negates the paired Impcantation summons and preserves all three copies across Deck and hand.',
    (s,L,activate) => {
      s.add(18474999,0,L.HAND).add(18474999,0,L.DECK).add(18474999,0,L.DECK).add(ash,1,L.HAND);
      activate({chainCodes:[ash]});graveReason(s,1,ash,0x4080);present(s,0,L.HAND,18474999);
      assert.equal(count(s,0,L.DECK,18474999),2);assert.equal(s.location(0,L.MZONE).length,0);
    });
  await branch(14289852,'catapult-refuse-then-accept','Declining replacement on the first attack leaves the player free to replace a later destruction.',
    (s,L,activate) => {
      s.add(jerry,0,L.MZONE).add(alexandrite,0,L.MZONE,1).add(11549357,0,L.DECK)
        .add(blueEyes,1,L.MZONE).add(darkMagician,1,L.MZONE,1);
      activate();endTurn(s);enterBattle(s);battleAttack(s,blueEyes,jerry,{yes:false});graveReason(s,0,jerry,0x21);
      battleAttack(s,darkMagician,alexandrite);present(s,0,L.MZONE,alexandrite);graveReason(s,0,11549357,0x40);
    });
  await branch(15635751,'camelot-replace','Sacrifice an Equip Spell on a different monster instead of destroying Artorigus.',
    (s,L,activate) => {
      s.add(92125819,0,L.MZONE).add(jerry,0,L.MZONE,1).add(40619825,0,L.HAND).add(19230407,0,L.HAND);
      activate();use(s,40619825,jerry);perform(s,'activate',19230407,{effectYes:p=>p.code!==40619825});
      present(s,0,L.MZONE,92125819);graveReason(s,0,40619825,0x41);
    });
  await branch(15854426,'divine-wind-negative','Returning an EARTH monster does not trigger a WIND recruitment. Returning the WIND monster later does.',
    (s,L,activate) => {
      s.add(jerry,0,L.MZONE).add(76812113,0,L.MZONE,1).add(82199284,0,L.DECK)
        .add(94192409,0,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(94192409,0,L.SZONE,1,s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate();use(s,94192409,jerry);present(s,0,L.DECK,82199284);
      use(s,94192409,76812113,82199284);present(s,0,L.MZONE,82199284);
    });
  await branch(17228908, 'lost-world-target',
    'The Token cannot be flipped face-down. Lost World protects all other monsters from the opposing Book of Moon until the Field is removed.',
    (s, L, activate, field) => {
      const token = 17228909, gilasaurus = 45894482;
      s.add(gilasaurus, 0, L.HAND).add(book, 1, L.HAND).add(jerry, 1, L.MZONE).add(mst, 1, L.HAND);
      activate();
      perform(s, 'summon', gilasaurus);
      const turn = endTurn(s);
      present(s, 1, L.MZONE, token);
      assert.ok(!offers(turn.activates, book));
      assert.ok(offers(use(s, mst, field).activates, book));
      use(s, book, gilasaurus);
      assert.equal(s.card(0, L.MZONE).position, s.C.OcgPosition.FACEDOWN_DEFENSE);
      present(s, 1, L.MZONE, token);
    });
  await branch(18720257,'weather-extra-summon','Resolve the separate extra Normal Summon after an ordinary Normal Summon.',
    (s,L,activate,field) => {
      s.add(28806532,0,L.HAND).add(jerry,0,L.HAND);activate();perform(s,'summon',jerry);
      use(s,field);present(s,0,L.MZONE,28806532);present(s,0,L.MZONE,jerry);
    });
  await branch(19814508,'stadium-lingering','A Special Summon grants the team bonus only to current monsters. It persists after Field removal.',
    (s,L,activate,field) => {
      s.add(72491806,0,L.GRAVE).add(reborn,0,L.HAND).add(jerry,0,L.MZONE).add(mst,0,L.HAND).add(alexandrite,0,L.HAND);
      activate();use(s,reborn,72491806);use(s,mst,field);perform(s,'summon',alexandrite);
      assert.equal(s.card(0,L.MZONE).attack,2250);assert.equal(s.card(0,L.MZONE,2).attack,2000);
    });
  await branch(20212491,'purrely-street-recruit','An opponent destroying a Purrely Xyz recruits a Level 1 Purrely from Deck.',
    (s,L,activate) => {
      s.add(24434049,0,L.MZONE).add(25550531,0,L.DECK).add(hole,1,L.HAND);
      activate();endTurn(s);use(s,hole);graveReason(s,0,24434049,0x41);present(s,0,L.MZONE,25550531);
    });
  await branch(23213239,'danger-wipe','Banish three distinct Danger Spells/Traps as cost. Both fields are wiped and a non-Danger Special Summon disappears.',
    (s,L,activate,field) => {
      s.add(15083304,0,L.GRAVE).add(25140659,0,L.GRAVE).add(57433966,0,L.GRAVE).add(45894482,0,L.HAND).add(blueEyes,1,L.MZONE);
      assert.ok(offers(activate().special_summons,45894482));const after=use(s,field);
      assert.equal(s.location(0,L.REMOVED).length,3);graveReason(s,1,blueEyes,0x41);graveReason(s,0,field,0x41);
      assert.ok(!offers(after.special_summons,45894482));
    });
  await branch(26232916,'village-protection','Banish a Ninja from the GY to protect Hanzo from effect destruction.',
    (s,L,activate) => {
      s.add(95027497,0,L.MZONE).add(4041838,0,L.GRAVE).add(hole,1,L.HAND);activate();endTurn(s);use(s,hole);
      present(s,0,L.MZONE,95027497);present(s,0,L.REMOVED,4041838);
    });
  await branch(28120197,'canyon-face-down','A set Rock is flipped face-up for calculation. Canyon doubles the resulting 250 battle damage.',
    (s,L,activate) => {
      s.add(13039848,0,L.MZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(jerry,1,L.MZONE);
      activate();endTurn(s);enterBattle(s);battleAttack(s,jerry,13039848);
      assert.equal(currentLP(s)[1],7500);assert.equal(s.card(0,L.MZONE).position,s.C.OcgPosition.FACEUP_DEFENSE);
    });
  await branch(33407125,'welcome-destruction','A Set Welcome Labrynth summons Lovely and destroys an opposing card during the same resolution.',
    (s,L,activate) => {
      s.add(5380979,0,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(2347656,0,L.DECK).add(blueEyes,1,L.MZONE);
      activate();perform(s,'activate',5380979,{select:p=>p.selects[0].location===L.DECK?[2347656]:[blueEyes]});present(s,0,L.MZONE,2347656);graveReason(s,1,blueEyes,0x41);
    });
  await branch(33700664,'rift-deck-cost','Pay solely from Deck when the GY is empty. Five cards are banished face-down.',
    (s,L,activate) => {
      for(const id of [jerry,blueEyes,alexandrite,46130346,14087893]) s.add(id,0,L.DECK);
      activate();assert.equal(s.location(0,L.DECK).length,1);
      for(let i=0;i<5;i++) assert.ok(s.card(0,L.REMOVED,i).position & 8);
    });
  await branch(34103656,'lemuria-snapshot','Removing Lemuria immediately ends both the ATK bonus and the temporary Level increase.',
    (s,L,activate,field) => {
      s.add(68638985,0,L.MZONE).add(68638985,0,L.MZONE,1).add(mst,0,L.HAND);activate();use(s,field);assert.equal(s.card(0,L.MZONE).level,4);use(s,mst,field);
      const monster=s.card(0,L.MZONE);assert.deepEqual([monster.attack,monster.level],[700,2]);endTurn(s);assert.equal(s.card(0,L.MZONE).level,2);
    });
  await branch(34572613,'myutant-hand','Activate using a monster in hand and confirm two banished copies of a single name add only 100 ATK.',
    (s,L,activate) => {
      s.add(8200556,0,L.HAND).add(62201847,0,L.REMOVED).add(62201847,0,L.REMOVED);
      activate({codes:[8200556]});assert.equal(s.card(0,L.MZONE).attack,inputs.resources.cards.get(8200556).attack+100);
    });
  await branch(34822850,'infernoid-targeting','With two Infernoids only the higher-Level Infernoid can be targeted by the opposing Book of Moon.',
    (s,L,activate) => {
      s.add(14799437,0,L.MZONE).add(52038272,0,L.MZONE,1).add(book,1,L.HAND);activate();endTurn(s);use(s,book);
      assert.equal(s.card(0,L.MZONE).position,s.C.OcgPosition.FACEDOWN_DEFENSE);assert.equal(s.card(0,L.MZONE,1).position,1);
      assert.ok(s.decisions.some(({prompt:p})=>p.type===s.C.OcgMessageType.SELECT_CARD&&p.selects.length===1&&p.selects[0].code===14799437));
    });
  await branch(36742774,'synchro-signals','A genuine Level 5 Synchro Summon places two Signal Counters. The four-counter mode is still unavailable.',
    (s,L,activate,field) => {
      s.add(20050865,0,L.MZONE).add(jerry,0,L.MZONE,1).add(76359406,0,L.EXTRA);activate();
      const next=perform(s,'special',76359406);assert.deepEqual(Object.values(s.card(0,L.SZONE,5).counters),[2]);assert.ok(!offers(next.activates,field));
    });
  await branch(38053381,'boss-stage-own-turn','Dark World Dealings gives the opponent a draw during the owner’s turn. Stage recruits a Generaider without creating Tokens.',
    (s,L,activate) => {
      s.add(13903402,0,L.DECK).add(74117290,0,L.HAND);activate();use(s,74117290);
      present(s,0,L.MZONE,13903402);assert.equal(s.location(0,L.MZONE).length,1);
    });
  await branch(42015635,'neo-space-end','A Neos Fusion may stay for the End Phase, then must return in the next End Phase after MST.',
    (s,L,activate,field) => {
      s.add(90050480,0,L.MZONE).add(mst,1,L.HAND);activate();endTurn(s,{yes:false});
      present(s,0,L.MZONE,90050480);use(s,mst,field);endTurn(s);present(s,0,L.EXTRA,90050480);
    });
  await branch(43034264,'laser-judgment','A Qli Normal Summon cannot be negated by Solemn Judgment, which remains Set without an LP payment.',
    (s,L,activate) => {
      s.add(91907707,0,L.HAND).add(41420027,1,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);activate();
      perform(s,'summon',91907707,{chainCodes:[41420027]});present(s,0,L.MZONE,91907707);
      assert.equal(currentLP(s)[1],8000);present(s,1,L.SZONE,41420027);
    });
  await branch(43175858,'kingdom-two-banish','Protect two Toons simultaneously, banishing one further card face-down per protected monster.',
    (s,L,activate) => {
      s.add(42386471,0,L.MZONE).add(42386471,0,L.MZONE,1).add(hole,0,L.HAND);
      for(const id of [blueEyes,jerry,alexandrite,76812113,68638985])s.add(id,0,L.DECK);
      activate();use(s,hole);assert.equal(s.location(0,L.REMOVED).length,5);assert.equal(count(s,0,L.MZONE,42386471),2);
    });
  await branch(43338320,'memento-revive','After Dark Hole, Special Summon a Memento of lower Level than the destroyed monster.',
    (s,L,activate) => {
      s.add(blueEyes,0,L.MZONE).add(17943271,0,L.GRAVE).add(hole,0,L.HAND);activate();use(s,hole);
      graveReason(s,0,blueEyes,0x41);present(s,0,L.MZONE,17943271);
    });
  await branch(43940008,'duel-tower-delayed','Activate the End Phase countdown and verify the wipe waits until the owner’s next End Phase.',
    (s,L,activate,field) => {
      s.add(blueEyes,0,L.MZONE).add(jerry,1,L.MZONE);activate();endTurn(s);endTurn(s);
      present(s,1,L.MZONE,jerry);endTurn(s);graveReason(s,0,blueEyes,0x41);graveReason(s,1,jerry,0x41);graveReason(s,0,field,0x41);
    });
  await branch(44139064,'megaroid-extra-lock','The Field search blocks an otherwise legal Link Summon even after the Field leaves play.',
    (s,L,activate,field) => {
      s.add(18325492,0,L.DECK).add(jerry,0,L.MZONE).add(blueEyes,0,L.MZONE,1).add(98978921,0,L.EXTRA).add(mst,0,L.HAND);
      assert.ok(offers(activate().special_summons,98978921));
      use(s,field,blueEyes,18325492);use(s,mst,field);present(s,0,L.HAND,18325492);
      assert.ok(!offers(reachIdle(s).special_summons,98978921));
    });
  await branch(17255673,'gate-damage-step','With a Mikanko attacking, the opponent cannot use Sakuretsu Armor, which remains Set.',
    (s,L,activate) => {
      s.add(18377261,0,L.MZONE).add(jerry,1,L.MZONE).add(56120475,1,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate();ownBattle(s);battleAttack(s,18377261,jerry,{chainCodes:[56120475]});
      present(s,1,L.SZONE,56120475);assert.equal(links(s,56120475).length,0);graveReason(s,0,18377261,0x21);
    });
  await branch(17621695,'enneapolis-flip','The Main Phase Flip Summon triggers placement of the flipped Pendulum monster in a Pendulum Zone without using the ignition.',
    (s,L,activate,field) => {
      s.add(29570824,0,L.MZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);
      const prompt=activate();
      const index=prompt.pos_changes.findIndex(c=>c.code===29570824);
      assert.ok(index>=0);
      s.respond({type:s.C.OcgResponseType.SELECT_IDLECMD,action:s.C.SelectIdleCMDAction.SELECT_POS_CHANGE,index});
      reachIdle(s,{chainCodes:[field], option:1});present(s,0,L.SZONE,29570824);assert.equal(links(s,field).length,2);
    });
  await branch(17782288,'angelechy-interrupted','Chain MST to the ignition. The discard remains paid while no Extra Deck card is summoned or placed.',
    (s,L,activate,field) => {
      s.add(reborn,0,L.HAND).add(81797573,0,L.EXTRA).add(42410161,0,L.EXTRA)
        .add(mst,1,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate();perform(s,'activate',field,{chainCodes:[mst],codes:[reborn,field]});
      graveReason(s,0,reborn,0x4080);graveReason(s,0,field,0x41);assert.equal(s.location(0,L.EXTRA).length,2);
    });
  await branch(29650040,'harmonia-scale','Temporarily raise the Pendulum Scale by the monster’s Level, then verify the original Scale next turn.',
    (s,L,activate,field) => {
      s.add(92610868,0,L.HAND);activate();use(s,92610868);
      const scale=()=>s.card(0,L.SZONE,0,s.C.OcgQueryFlags.LSCALE).leftScale;
      const before=scale();use(s,field);assert.equal(scale(),before+inputs.resources.cards.get(92610868).level);
      endTurn(s);assert.equal(scale(),before);
    });
  await branch(33773528,'precious-park-recycle','At the End Phase exchange an equipped Attraction for another Attraction from the GY.',
    (s,L,activate) => {
      s.add(29867611,0,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(66984907,0,L.GRAVE).add(blueEyes,1,L.MZONE);
      activate();use(s,29867611,blueEyes);endTurn(s);present(s,0,L.GRAVE,29867611);present(s,0,L.SZONE,66984907);
    });
  await branch(33814281,'patent-recover','Destroy the Contract without a D/D/D in play. Recover one D/D monster from GY instead of applying a summon lock.',
    (s,L,activate,field) => {
      s.add(45206713,0,L.GRAVE).add(mst,0,L.HAND);activate();use(s,mst,field,45206713);
      present(s,0,L.HAND,45206713);absent(s,0,L.GRAVE,45206713);
    });
  await branch(36099620,'realm-one-counter','One mill leaves insufficient counters for replacement. MST destroys Realm instead of removing counters.',
    (s,L,activate,field) => {
      s.add(81439173,0,L.HAND).add(mst,0,L.HAND);activate();use(s,81439173);
      assert.equal(s.card(0,L.SZONE,5).counters[5],1);use(s,mst,field);graveReason(s,0,field,0x41);
    });
  await branch(37322745,'naturia-effect-negation','Ash Blossom negates an effect rather than an activation. Naturia Forest cannot search.',
    (s,L,activate,field) => {
      s.add(14558127,0,L.HAND).add(7478431,0,L.DECK).add(70368879,1,L.HAND);
      activate();endTurn(s);perform(s,'activate',70368879,{chainCodes:[ash]});
      graveReason(s,0,ash,0x4080);assert.equal(links(s,field).length,1);present(s,0,L.DECK,7478431);
    });
  await branch(38391684,'atlantis-condition-falls','Turning the mentioning monster face-down immediately restores the Level of an opposing monster.',
    (s,L,activate) => {
      s.add(64603351,0,L.MZONE).add(blueEyes,1,L.MZONE).add(book,0,L.HAND);
      activate();assert.equal(s.card(1,L.MZONE).level,7);use(s,book,64603351);assert.equal(s.card(1,L.MZONE).level,8);
    });
  await branch(44352516,'cyberdark-target','The equipped Cyberdark cannot be targeted by Book of Moon until the Equip Card is destroyed.',
    (s,L,activate) => {
      s.add(41230939,0,L.HAND).add(82562802,0,L.GRAVE).add(book,1,L.HAND).add(mst,1,L.HAND);
      activate();perform(s,'summon',41230939);assert.ok(!offers(endTurn(s).activates,book));
      use(s,mst,82562802);assert.ok(offers(reachIdle(s).activates,book));present(s,0,L.MZONE,41230939);
    });
  await run('continuation-d-soul-binding-no-zone',[6909330],'Lacking Z-ONE in GY prevents destruction and damage even after the required Set Spell is destroyed.',s=>{
    const L=zones(s);
    s.add(6909330,0,L.HAND).add(mst,0,L.HAND).add(46130346,0,L.SZONE,0,s.C.OcgPosition.FACEDOWN_DEFENSE).add(jerry,0,L.HAND).baseDecks().start();
    use(s,mst,46130346);use(s,6909330);requireChain(s,6909330);perform(s,'summon',jerry);present(s,0,L.MZONE,jerry);assert.deepEqual(currentLP(s),[8000,8000]);
  });
  await run('continuation-d-angelechy-draw',[12845564],'One Angelechy in the back row unlocks the opposing Standby draw.',s=>{
    const L=zones(s);
    s.add(17782288,0,L.HAND).add(12845564,0,L.HAND).add(mst,0,L.HAND).add(81797573,0,L.EXTRA).add(42410161,0,L.EXTRA).baseDecks().start();
    use(s,17782288);use(s,17782288,mst,81797573,42410161);use(s,101402095);requireChain(s,101402095);
    assert.equal(s.location(0,L.HAND).length,0);endTurn(s);present(s,0,L.HAND,darkMagician);
  });
  await run('continuation-d-tilted-normal-draw',[20216608],'A normal Draw Phase exchanges the drawn card without sending Tilted Try to the GY.',s=>{
    const L=zones(s);
    s.add(20216608,0,L.HAND).add(jerry,0,L.DECK).add(blueEyes,0,L.DECK).baseDecks().start();
    use(s,20216608);requireChain(s,20216608);endTurn(s);
    let drawEffects = 0;
    endTurn(s,{ effectYes: () => ++drawEffects === 1 });
    assert.equal(drawEffects, 2);
    present(s,0,L.HAND,blueEyes);
    present(s,0,L.SZONE,20216608);assert.equal(s.location(0,L.HAND).length,1);assert.equal(links(s,20216608).length,2);
  },{team1:{drawCountPerTurn:1}});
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
export async function auditNativeFieldContinuationD() {
  const priorBytes = await readFile(baseline);
  const prior = JSON.parse(priorBytes);
  const baselineSha256 = createHash('sha256').update(priorBytes).digest('hex');
  assert.equal(baselineSha256, '420219317a89ab1dc1c7dbd8d766c8e042d972e58176a0d2d4ba2c366ecaa3ac');
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const c = await runNativeFieldContinuationC(inputs, core);
  assert.equal(c.filter(row => row.status === 'passed').length, 50);
  const scenarios = await runNativeFieldContinuationD(inputs, core);
  assert.equal(inputs.coreBuild.wasmSha256, prior.coreWasmSha256);
  assert.deepEqual(core.getVersion(), prior.nativeApi);
  const all = [...prior.scenarios, ...c, ...scenarios];
  assert.equal(new Set(all.map(row => row.id)).size, all.length, 'Duplicate Field scenario');
  const before = scenarioCounts([...prior.scenarios, ...c]);
  const after = scenarioCounts(all);
  const fields = [...new Set(scenarios.flatMap(row => row.fields))];
  const assigned = [...before].filter(([, count]) => count === 1).map(([code]) => code).sort((a, b) => a - b).slice(0, 132);
  assert.deepEqual([...fields].sort((a,b) => a-b), assigned);
  assert.equal(scenarios.length, assigned.length);
  return {
    executedAtUtc: new Date().toISOString(),
    revision: 'continuation-D',
    nativeApi: core.getVersion(), coreWasmSha256: inputs.coreBuild.wasmSha256,
    baseline: { evidencePath: prior.evidencePath, sha256: baselineSha256, scenarios: prior.scenarios.length + c.length,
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
  const report = await auditNativeFieldContinuationD();
  console.log(json(report));
  for (const row of report.scenarios) {
    if (row.status !== 'passed') console.error(row.id, row.error);
  }
  if (report.summary.passedScenarios !== report.summary.scenarios) process.exitCode = 1;
}
