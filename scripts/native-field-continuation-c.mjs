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
const baseline = new URL('../docs/audits/artifacts/native-field-runtime-continuation-2026-10-08.json', import.meta.url);
const mst = 5318639, hole = 53129443, reborn = 83764718, soulRelease = 5758500;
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
function checkToken(s, owner, id, level, race, attribute, atk, def) {
  const token = s.card(owner, zones(s).MZONE);
  assert.equal(Number(token.race), race);
  assert.equal(token.code, id);
  assert.ok(token.type & 0x4000);
  assert.deepEqual([token.level, token.attribute, token.attack, token.defense], [level, attribute, atk, def]);
}
function addCrystals(s, amount) {
  const beasts = [7093411, 69937550, 21698716, 68215963, 95600067];
  beasts.slice(0, amount).forEach((code, i) => s.add(code, 0, zones(s).SZONE, i));
  return s;
}
function addChaosMaterials(s, amount) {
  const L = zones(s);
  s.add(soulRelease, 0, L.HAND);
  [alexandrite, darkMagician, blueEyes, jerry].slice(0, amount).forEach(code => s.add(code, 0, L.GRAVE));
  return s;
}
const banishMaterials = s => perform(s, 'activate', soulRelease, { codes: [alexandrite, darkMagician, blueEyes, jerry] });

export async function runNativeFieldContinuationC(inputs, sharedCore) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, sharedCore);
  // Build only pre-start fixtures. Each scenario must first activate its own
  // Field, then exercise a different decision, restriction or triggered effect.
  const branch = (field, id, description, exercise) =>
    run('continuation-c-' + id, [field], description, s => {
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

  await branch(33900648, 'clear-world-water-discard',
    'WATER forces one chosen discard in the End Phase, by effect rather than as a cost. The other card stays in hand.',
    (s, L, activate) => {
      s.add(85639257, 0, L.MZONE).add(blueEyes, 0, L.HAND).add(jerry, 0, L.HAND);
      activate();
      endTurn(s, { codes: [jerry] });
      assert.equal(graveReason(s, 0, jerry, 0x4040) & 0x80, 0);
      assert.ok(hasCode(s, 0, L.HAND, blueEyes));
      assert.deepEqual(currentLP(s), [7500, 8000]);
    });

  await branch(33900648, 'clear-world-fire-both-sides',
    'FIRE damages only the turn player on each End Phase. The owner also pays the separate maintenance cost.',
    (s, L, activate) => {
      s.add(13179332, 0, L.MZONE).add(13179332, 1, L.MZONE);
      activate();
      endTurn(s);
      assert.deepEqual(currentLP(s), [6500, 8000]);
      endTurn(s);
      assert.deepEqual(currentLP(s), [6500, 7000]);
      assert.equal(messages(s, 'DAMAGE').length, 2);
      assert.equal(messages(s, 'PAY_LPCOST').length, 1);
    });

  await branch(33900648, 'clear-world-earth-standby',
    'During the opposing Standby Phase, EARTH destroys a chosen face-up defender, sparing a set monster and a face-up attacker.',
    (s, L, activate) => {
      s.add(jerry, 1, L.MZONE).add(blueEyes, 1, L.MZONE, 1, s.C.OcgPosition.FACEUP_DEFENSE)
        .add(darkMagician, 1, L.MZONE, 2, s.C.OcgPosition.FACEDOWN_DEFENSE);
      activate();
      endTurn(s, { codes: [blueEyes] });
      graveReason(s, 1, blueEyes, 0x41);
      assert.ok(hasCode(s, 1, L.MZONE, jerry));
      assert.ok(hasCode(s, 1, L.MZONE, darkMagician));
    });

  await branch(33900648, 'clear-world-dark-two-monsters',
    'DARK and two opposing monsters remove every opposing attack. After the Field is destroyed both can attack again.',
    (s, L, activate, field) => {
      s.add(darkMagician, 1, L.MZONE).add(blueEyes, 1, L.MZONE, 1).add(mst, 1, L.HAND);
      activate();
      endTurn(s);
      assert.equal(enterBattle(s).attacks.length, 0);
      assert.equal(s.location(1, L.MZONE).length, 2);
      leaveBattle(s);
      perform(s, 'activate', mst, { codes: [field] });
      endTurn(s);
      endTurn(s);
      graveReason(s, 0, field, 0x41);
      assert.deepEqual(enterBattle(s).attacks.map(c => c.code).sort(), [darkMagician, blueEyes].sort());
    });

  await branch(33900648, 'clear-world-maintenance-refused',
    'Choosing destruction during End Phase keeps the full 8000 LP and removes the Field as a cost.',
    (s, L, activate, field) => {
      activate();
      endTurn(s, { option: 1 });
      assert.deepEqual(currentLP(s), [8000, 8000]);
      graveReason(s, 0, field, 0x81);
    });

  await branch(64213017, 'beetrooper-formation-insect-token',
    'Dark Hole destroying a face-up Insect creates one Level 3 EARTH Token. A second destruction that turn cannot repeat the trigger and the Token never reaches the GY.',
    (s, L, activate, field) => {
      s.add(58192742, 0, L.MZONE).add(hole, 0, L.HAND).add(hole, 0, L.HAND);
      activate();
      perform(s, 'activate', hole);
      checkToken(s, 0, 64213018, 3, 0x800, 1, 1000, 1000);
      perform(s, 'activate', hole);
      assert.equal(s.location(0, L.MZONE).length, 0);
      assert.ok(!hasCode(s, 0, L.GRAVE, 64213018));
      assert.equal(links(s, field).length, 2);
    });

  await branch(51208046, 'trickstar-live-stage-opposing-backrow',
    'An opposing Set Spell permits a Trickstar Token. The Special Summon oath still blocks Monster Reborn on a non-Trickstar after the Field leaves play.',
    (s, L, activate, field) => {
      s.add(mst, 1, L.SZONE, 0, s.C.OcgPosition.FACEDOWN_DEFENSE)
        .add(reborn, 0, L.HAND).add(blueEyes, 0, L.GRAVE).add(mst, 0, L.HAND);
      assert.ok(offers(activate().activates, reborn));
      const after = perform(s, 'activate', field);
      checkToken(s, 0, 51208047, 1, 0x4, 16, 0, 0);
      assert.ok(!offers(after.activates, field));
      perform(s, 'activate', mst, { codes: [field] });
      assert.ok(hasCode(s, 0, L.GRAVE, field));
      assert.ok(!offers(reachIdle(s).activates, reborn));
      endTurn(s);
      assert.ok(offers(endTurn(s).activates, reborn));
    });

  await branch(35371948, 'trickstar-light-stage-effect-and-battle-burn',
    'Candina inflicts 200 after an opposing Spell resolves and Light Stage adds 200. Candina also inflicts direct battle damage followed by a second, separate 200.',
    (s, L, activate) => {
      s.add(61283655, 0, L.MZONE).add(46130346, 1, L.HAND);
      activate();
      endTurn(s);
      perform(s, 'activate', 46130346);
      assert.equal(currentLP(s)[1], 7600);
      endTurn(s);
      enterBattle(s);
      battleAttack(s, 61283655);
      assert.equal(currentLP(s)[1], 5600);
      assert.deepEqual(messages(s, 'DAMAGE').filter(m => m.player === 1).map(m => m.amount), [200, 200, 1800, 200]);
    });

  await branch(72283691, 'stromberg-attack-destruction',
    'The first direct attack is intercepted. Stromberg destroys the attacker and inflicts half its on-field ATK to the opponent.',
    (s, L, activate, field) => {
      s.add(blueEyes, 1, L.MZONE);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes);
      assert.deepEqual(currentLP(s), [8000, 6500]);
      graveReason(s, 1, blueEyes, 0x41);
      assert.equal(links(s, field).length, 2);
    });

  await branch(72283691, 'stromberg-mandatory-upkeep',
    'Exactly ten cards are banished face-down in the first own Standby Phase. Insufficient cards next time destroy the Field without another partial banish.',
    (s, L, activate, field) => {
      for (const code of [blueEyes, darkMagician, jerry, alexandrite, 10509340, 32274490, 58192742, 5053103, 69937550, 21698716]) {
        s.add(code, 0, L.DECK);
      }
      activate();
      endTurn(s); endTurn(s);
      assert.equal(s.location(0, L.REMOVED).length, 10);
      assert.equal(s.location(0, L.DECK).length, 1);
      for (let i = 0; i < 10; i++) assert.ok(s.card(0, L.REMOVED, i).position & s.C.OcgPosition.FACEDOWN_DEFENSE);
      assert.ok(hasCode(s, 0, L.SZONE, field));
      endTurn(s); endTurn(s);
      assert.equal(s.location(0, L.REMOVED).length, 10);
      assert.equal(s.location(0, L.DECK).length, 1);
      assert.ok(hasCode(s, 0, L.GRAVE, field));
    });

  await branch(712559, 'amazoness-village-recruit-level-limit',
    'Battle destruction of a Level 4 Amazoness recruits a Level 4 replacement but excludes the Level 6 Queen.',
    (s, L, activate) => {
      s.add(55821894, 0, L.MZONE).add(94004268, 0, L.DECK).add(15951532, 0, L.DECK).add(blueEyes, 1, L.MZONE);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, 55821894, { codes: [94004268] });
      assert.ok(hasCode(s, 0, L.GRAVE, 55821894));
      assert.ok(hasCode(s, 0, L.MZONE, 94004268));
      assert.ok(hasCode(s, 0, L.DECK, 15951532));
      assert.ok(s.decisions.some(({ prompt }) => prompt.type === s.C.OcgMessageType.SELECT_CARD &&
        offers(prompt.selects, 94004268) && !offers(prompt.selects, 15951532)));
    });

  await branch(28388296, 'scrap-factory-opposing-destruction',
    'Destroying an opposing face-up Scrap by effect recruits a Scrap Golem. A second destruction cannot recruit again despite another candidate.',
    (s, L, activate, field) => {
      s.add(4334811, 1, L.MZONE).add(82012319, 0, L.DECK).add(65503206, 0, L.DECK)
        .add(hole, 0, L.HAND).add(hole, 0, L.HAND);
      activate();
      perform(s, 'activate', hole, { codes: [82012319] });
      assert.ok(hasCode(s, 0, L.MZONE, 82012319));
      graveReason(s, 1, 4334811, 0x41);
      perform(s, 'activate', hole);
      assert.equal(s.location(0, L.MZONE).length, 0);
      assert.ok(hasCode(s, 0, L.DECK, 65503206));
      assert.equal(links(s, field).length, 2);
    });

  await branch(54306223, 'venom-swamp-zero-destroy-immunity',
    'A Venom Counter reducing ATK to zero causes destruction. Venom Cobra receives no counter and survives the End Phase.',
    (s, L, activate) => {
      s.add(32274490, 0, L.MZONE).add(22499463, 1, L.MZONE);
      activate();
      endTurn(s);
      graveReason(s, 0, 32274490, 0x41);
      const cobra = s.card(1, L.MZONE);
      assert.equal(cobra.code, 22499463);
      assert.equal(cobra.counters[0x1009] ?? 0, 0);
    });

  await branch(37694547, 'geartown-bilateral-reduced-tribute',
    'Both players can Normal Summon a Level 6 Ancient Gear Beast without a Tribute. The unrelated Level 6 Jinzo remains unavailable.',
    (s, L, activate) => {
      for (const p of [0, 1]) s.add(10509340, p, L.HAND).add(77585513, p, L.HAND);
      activate();
      for (const p of [0, 1]) {
        if (p) endTurn(s);
        const { summons } = reachIdle(s);
        assert.ok(offers(summons, 10509340));
        assert.ok(!offers(summons, 77585513));
        perform(s, 'summon', 10509340);
        assert.equal(s.card(p, L.MZONE).code, 10509340);
        assert.equal(s.location(p, L.GRAVE).length, 0);
      }
    });

  await branch(295517, 'legendary-ocean-hand-level-and-tribute',
    'A Level 5 WATER in hand becomes Level 4, can be Normal Summoned without Tribute and returns to Level 5 when the Field is destroyed.',
    (s, L, activate, field) => {
      s.add(43793530, 0, L.HAND).add(mst, 0, L.HAND);
      assert.ok(offers(activate().summons, 43793530));
      assert.equal(s.card(0, L.HAND, 0).level, 4);
      perform(s, 'summon', 43793530);
      assert.equal(s.card(0, L.MZONE).attack, 2650);
      perform(s, 'activate', mst, { codes: [field] });
      const normal = s.card(0, L.MZONE);
      assert.deepEqual([normal.level, normal.attack], [5, 2450]);
    });

  await branch(94243005, 'chaos-zone-counter-cost-revival',
    'Banish four different monsters. Only the Level 4 target is legal, then all four Chaos Counters are removed as the cost of reviving it.',
    (s, L, activate, field) => {
      addChaosMaterials(s, 4);
      activate();
      banishMaterials(s);
      assert.equal(s.card(0, L.SZONE, 5).counters[0x13], 4);
      perform(s, 'activate', field, { codes: [alexandrite] });
      assert.equal(s.card(0, L.SZONE, 5).counters[0x13] ?? 0, 0);
      assert.equal(s.card(0, L.MZONE).code, alexandrite);
      assert.equal(s.location(0, L.REMOVED).length, 3);
      assert.ok(s.decisions.some(({ prompt }) => prompt.type === s.C.OcgMessageType.SELECT_CARD &&
        prompt.selects.length === 1 && prompt.selects[0].location === L.REMOVED && prompt.selects[0].code === alexandrite));
    });

  await branch(94243005, 'chaos-zone-last-known-counters',
    'After the opponent destroys Chaos Zone, its former two counters allow searching a Level 1 LIGHT monster, not a Level 4 LIGHT or Level 1 EARTH.',
    (s, L, activate, field) => {
      addChaosMaterials(s, 2).add(mst, 1, L.HAND).add(97268402, 0, L.DECK)
        .add(58192742, 0, L.DECK).add(alexandrite, 0, L.DECK);
      activate();
      banishMaterials(s);
      assert.equal(s.card(0, L.SZONE, 5).counters[0x13], 2);
      endTurn(s);
      perform(s, 'activate', mst, { codes: [field, 97268402] });
      assert.ok(hasCode(s, 0, L.HAND, 97268402));
      assert.ok(s.decisions.some(({ prompt }) => prompt.type === s.C.OcgMessageType.SELECT_CARD &&
        prompt.selects.length === 1 && prompt.selects[0].location === L.DECK && prompt.selects[0].code === 97268402));
    });

  await branch(56111151, 'kyoutou-waterfront-counter-ceiling-search',
    'Six cards sent from the field cap Waterfront at five counters. Searching Gameciel leaves those counters intact and cannot repeat with another Kaiju remaining.',
    (s, L, activate, field) => {
      s.add(hole, 0, L.HAND).add(55063751, 0, L.DECK).add(29726552, 0, L.DECK);
      for (const [i, card] of [darkMagician, blueEyes, jerry, alexandrite, 32274490].entries()) s.add(card, 1, L.MZONE, i);
      assert.ok(!offers(activate().activates, field));
      perform(s, 'activate', hole);
      assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [5]);
      const prompt = perform(s, 'activate', field, { codes: [55063751] });
      assert.ok(hasCode(s, 0, L.HAND, 55063751));
      assert.ok(hasCode(s, 0, L.DECK, 29726552));
      assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [5]);
      assert.ok(!offers(prompt.activates, field));
    });

  await branch(56111151, 'kyoutou-waterfront-replace-destruction',
    'A Kaiju Counter is spent to replace MST destruction. The Field gains one back when MST itself leaves the field.',
    (s, L, activate, field) => {
      s.add(mst, 0, L.HAND).add(46130346, 0, L.HAND);
      activate();
      perform(s, 'activate', 46130346);
      assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [1]);
      perform(s, 'activate', mst, { codes: [field] });
      const waterfront = s.card(0, L.SZONE, 5);
      assert.equal(waterfront.code, field);
      assert.deepEqual(Object.values(waterfront.counters), [1]);
      assert.equal(messages(s, 'REMOVE_COUNTER').length, 1);
      assert.equal(messages(s, 'ADD_COUNTER').length, 2);
    });

  await branch(34487429, 'rainbow-ruins-one-crystal-protection',
    'With one Crystal Beast in a back row, Rainbow Ruins survives MST. Removing that Crystal makes a further MST lethal.',
    (s, L, activate, field) => {
      s.add(35486099, 0, L.HAND).add(7093411, 0, L.GRAVE).add(mst, 0, L.HAND).add(mst, 0, L.HAND).add(mst, 0, L.HAND);
      activate();
      perform(s, 'activate', 35486099, { codes: [7093411] });
      assert.ok(hasCode(s, 0, L.SZONE, 7093411));
      perform(s, 'activate', mst, { codes: [field] });
      assert.ok(hasCode(s, 0, L.SZONE, field));
      perform(s, 'activate', mst, { codes: [7093411] });
      assert.ok(hasCode(s, 0, L.GRAVE, 7093411));
      perform(s, 'activate', mst, { codes: [field] });
      graveReason(s, 0, field, 0x41);
    });

  await branch(34487429, 'rainbow-ruins-two-crystals-damage',
    'Two Crystal Beasts allow halving the first incoming direct attack. A second attack this turn deals full damage.',
    (s, L, activate) => {
      addCrystals(s, 2).add(blueEyes, 1, L.MZONE).add(alexandrite, 1, L.MZONE, 1);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes);
      assert.equal(currentLP(s)[0], 6500);
      battleAttack(s, alexandrite);
      assert.equal(currentLP(s)[0], 4500);
    });

  await branch(34487429, 'rainbow-ruins-three-crystals-negation',
    'With three Crystals, send a fourth from the Monster Zone as cost and negate the opponent’s burn Spell at chain link two.',
    (s, L, activate, field) => {
      addCrystals(s, 3).add(95600067, 0, L.MZONE).add(46130346, 1, L.HAND);
      activate();
      endTurn(s);
      perform(s, 'activate', 46130346, { chainCodes: [field], codes: [95600067] });
      assert.equal(links(s, field).at(-1).chain_size, 2);
      assert.equal(messages(s, 'CHAIN_NEGATED').length, 1);
      graveReason(s, 0, 95600067, 0x80);
      graveReason(s, 1, 46130346, 0x41);
      assert.equal(currentLP(s)[0], 8000);
    });

  await branch(34487429, 'rainbow-ruins-five-crystals-summon',
    'Five Crystals enable a targeted Special Summon from the back row. After drawing, the other ignition moves Topaz Tiger into a Monster Zone.',
    (s, L, activate, field) => {
      addCrystals(s, 5).add(jerry, 0, L.DECK);
      const prompt = activate();
      assert.equal(prompt.activates.filter(c => c.code === field).length, 2);
      perform(s, 'activate', field);
      perform(s, 'activate', field, { codes: [95600067] });
      assert.equal(s.card(0, L.MZONE).code, 95600067);
      assert.ok(!hasCode(s, 0, L.SZONE, 95600067));
      assert.equal(s.location(0, L.HAND).length, 1);
      assert.equal(messages(s, 'BECOME_TARGET').length, 1);
    });

  await branch(56074358, 'morphtronic-map-position-scaling',
    'Two manual position changes add two Morph Counters. Only the Morphtronic gains 600 ATK, then loses that bonus when the Field leaves.',
    (s, L, activate, field) => {
      s.add(93542102, 0, L.MZONE).add(jerry, 0, L.MZONE, 1).add(alexandrite, 0, L.MZONE, 2).add(mst, 0, L.HAND);
      activate();
      const base = s.card(0, L.MZONE).attack;
      for (const [i, id] of [jerry, alexandrite].entries()) {
        const index = reachIdle(s).pos_changes.findIndex(c => c.code === id);
        assert.ok(index >= 0);
        s.respond({ type: s.C.OcgResponseType.SELECT_IDLECMD, action: s.C.SelectIdleCMDAction.SELECT_POS_CHANGE, index });
        reachIdle(s);
        assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [i + 1]);
        assert.equal(s.card(0, L.MZONE).attack, base + 300 * (i + 1));
      }
      assert.equal(s.card(0, L.MZONE, 1).attack, 1750);
      perform(s, 'activate', mst, { codes: [field] });
      assert.equal(s.card(0, L.MZONE).attack, base);
    });

  await branch(43912676, 'celestia-banish-three-wyrms',
    'Celestia banishes three Wyrms as cost and destroys a targeted opposing card. Three more Wyrms and a second target do not reopen the ignition.',
    (s, L, activate, field) => {
      for (let i = 0; i < 3; i++) s.add(18108166, 0, L.GRAVE).add(54537489, 0, L.GRAVE);
      s.add(blueEyes, 1, L.MZONE).add(jerry, 1, L.MZONE, 1);
      activate();
      const next = perform(s, 'activate', field, {
        codes: [blueEyes],
        respond: (prompt, C) => {
          if (prompt.type !== C.OcgMessageType.SELECT_UNSELECT_CARD) return;
          const index = prompt.select_cards.findIndex(c => c.code === 18108166);
          assert.ok(index >= 0);
          return { type: C.OcgResponseType.SELECT_UNSELECT_CARD, index };
        }
      });
      assert.equal(count(s, 0, L.REMOVED, 18108166), 3);
      assert.ok(s.location(0, L.REMOVED).every(c => c.reason & 0x80));
      assert.equal(count(s, 0, L.GRAVE, 54537489), 3);
      graveReason(s, 1, blueEyes, 0x41);
      assert.ok(hasCode(s, 1, L.MZONE, jerry));
      assert.ok(!offers(next.activates, field));
    });

  await branch(22829942, 'fusion-recycling-plant-end-phase-material-only',
    'A genuine Polymerization Fusion Summon marks only the two actual materials for End Phase recovery. A third monster already in the GY cannot be chosen.',
    (s, L, activate) => {
      s.add(24094653, 0, L.HAND).add(34460851, 0, L.HAND).add(44287299, 0, L.HAND)
        .add(45231177, 0, L.EXTRA).add(jerry, 0, L.GRAVE);
      activate();
      perform(s, 'activate', 24094653);
      assert.ok(hasCode(s, 0, L.MZONE, 45231177));
      for (const material of [34460851, 44287299]) graveReason(s, 0, material, 0x40008);
      endTurn(s, { codes: [34460851] });
      assert.ok(hasCode(s, 0, L.HAND, 34460851));
      assert.ok(hasCode(s, 0, L.GRAVE, 44287299));
      assert.ok(hasCode(s, 0, L.GRAVE, jerry));
      assert.ok(s.decisions.some(({ prompt }) => prompt.type === s.C.OcgMessageType.SELECT_CARD &&
        prompt.selects.length === 2 && prompt.selects.every(c => c.location === L.GRAVE && [34460851, 44287299].includes(c.code))));
    });

  await branch(26920296, 'dreamland-fusion-draw-on-effect',
    'With a Fusion Monster in play, an effect sending a monster to the GY draws one card. A second eligible event cannot draw again.',
    (s, L, activate, field) => {
      s.add(45231177, 1, L.MZONE).add(jerry, 0, L.MZONE).add(alexandrite, 0, L.MZONE, 1)
        .add(19230407, 0, L.HAND).add(19230407, 0, L.HAND).add(blueEyes, 0, L.DECK);
      activate();
      perform(s, 'activate', 19230407, { codes: [jerry] });
      assert.equal(s.location(0, L.HAND).length, 2);
      graveReason(s, 0, jerry, 0x41);
      perform(s, 'activate', 19230407, { codes: [alexandrite] });
      assert.equal(s.location(0, L.HAND).length, 1);
      graveReason(s, 0, alexandrite, 0x41);
      assert.equal(links(s, field).length, 2);
    });

  await branch(26920296, 'dreamland-xyz-destroy-highest-level-tie',
    'An actual Xyz Summon enables End Phase destruction of both highest-Level monsters. A lower-Level monster and the Rank 4 Xyz survive.',
    (s, L, activate) => {
      s.add(84013237, 0, L.EXTRA).add(alexandrite, 0, L.MZONE).add(5053103, 0, L.MZONE, 1)
        .add(blueEyes, 0, L.MZONE, 2).add(blueEyes, 1, L.MZONE).add(darkMagician, 1, L.MZONE, 1);
      activate();
      perform(s, 'special', 84013237);
      endTurn(s);
      for (const player of [0, 1]) graveReason(s, player, blueEyes, 0x41);
      assert.ok(hasCode(s, 1, L.MZONE, darkMagician));
      assert.ok(hasCode(s, 0, L.MZONE, 84013237));
    });

  await branch(33981008, 'grand-spellbook-tower-opponent-destruction',
    'When the opponent destroys Tower, it counts toward the two Spellbooks now in the GY, permitting a Level 2 Spellcaster but not a Level 7 one.',
    (s, L, activate, field) => {
      s.add(mst, 1, L.HAND).add(89739383, 0, L.GRAVE).add(14824019, 0, L.DECK);
      activate();
      endTurn(s);
      perform(s, 'activate', mst, { codes: [field, 14824019], effectYes: p => p.code !== 14824019 });
      graveReason(s, 0, field, 0x41);
      assert.ok(hasCode(s, 0, L.MZONE, 14824019));
      assert.ok(hasCode(s, 0, L.DECK, darkMagician));
      assert.ok(s.decisions.some(({ prompt }) => prompt.type === s.C.OcgMessageType.SELECT_CARD &&
        prompt.selects.length === 1 && prompt.selects[0].location === L.DECK && prompt.selects[0].code === 14824019));
    });

  await branch(33900648, 'clear-world-light-hand-reveal-reset',
    'A LIGHT monster makes its controller’s hand public, while the other hand stays private. Destroying the Field restores privacy.',
    (s, L, activate, field) => {
      s.add(blueEyes, 1, L.MZONE).add(jerry, 1, L.HAND).add(mst, 0, L.HAND);
      activate();
      assert.equal(s.card(1, L.HAND).isPublic, true);
      assert.equal(s.card(0, L.HAND).isPublic, false);
      perform(s, 'activate', mst, { codes: [field] });
      assert.equal(s.card(1, L.HAND).isPublic, false);
    });

  await branch(39730727, 'tenyi-unaffected-by-monster-effects',
    'Two Exiled Force monsters pay the same Tribute cost. The non-Effect target survives, whereas the Effect Monster is destroyed.',
    (s, L, activate) => {
      s.add(74131780, 0, L.MZONE).add(74131780, 0, L.MZONE, 1)
        .add(blueEyes, 1, L.MZONE).add(77585513, 1, L.MZONE, 1);
      activate();
      for (const code of [blueEyes, 77585513]) perform(s, 'activate', 74131780, { codes: [code] });
      assert.equal(count(s, 0, L.GRAVE, 74131780), 2);
      assert.ok(hasCode(s, 1, L.MZONE, blueEyes));
      graveReason(s, 1, 77585513, 0x41);
    });

  await branch(15388353, 'nouvelles-restaurant-ritual-bottom',
    'Returning a Ritual Monster to the bottom as a cost draws the original top card. A second Ritual Monster cannot be exchanged this turn.',
    (s, L, activate, field) => {
      s.add(30243636, 0, L.HAND).add(45001322, 0, L.HAND);
      activate();
      const next = perform(s, 'activate', field, { codes: [30243636] });
      assert.ok(hasCode(s, 0, L.HAND, darkMagician));
      assert.ok(hasCode(s, 0, L.HAND, 45001322));
      const bottom = s.card(0, L.DECK);
      assert.equal(bottom.code, 30243636);
      assert.ok(bottom.reason & 0x80);
      assert.ok(!offers(next.activates, field));
    });

  await branch(15388353, 'nouvelles-restaurant-recipe-end-draw',
    'Decline the initial Recipe recovery. During the End Phase put the two GY cards including a Recipe at the bottom, then draw the previous top card.',
    (s, L, activate) => {
      s.add(14166715, 0, L.GRAVE).add(blueEyes, 0, L.GRAVE);
      activate({ yes: false });
      assert.equal(s.location(0, L.HAND).length, 0);
      endTurn(s);
      assert.equal(s.location(0, L.GRAVE).length, 0);
      assert.ok(hasCode(s, 0, L.HAND, darkMagician));
      assert.deepEqual(s.location(0, L.DECK).map(c => c.code).sort(), [14166715, blueEyes].sort());
    });

  await branch(42461852, 'cynet-storm-threshold-damage-link',
    'A 1750 direct hit is insufficient. A later hit of exactly 2000 damage triggers excavation and a Special Summon of Cyberse Link Spider.',
    (s, L, activate, field) => {
      s.add(98978921, 0, L.EXTRA).add(jerry, 1, L.MZONE).add(alexandrite, 1, L.MZONE, 1);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, jerry);
      assert.ok(hasCode(s, 0, L.EXTRA, 98978921));
      assert.equal(links(s, field).length, 1);
      battleAttack(s, alexandrite);
      assert.equal(currentLP(s)[0], 4250);
      assert.equal(links(s, field).length, 2);
      assert.ok(hasCode(s, 0, L.MZONE, 98978921));
      assert.equal(s.location(0, L.EXTRA).length, 0);
    });

  await branch(22751868, 'karakuri-castle-change-attack-target-position',
    'An attacking Karakuri changes the 1750 ATK target to Defense Position. The defender’s 0 DEF reverses the battle outcome with no damage.',
    (s, L, activate, field) => {
      s.add(3846170, 0, L.MZONE).add(jerry, 1, L.MZONE);
      activate();
      endTurn(s); endTurn(s);
      enterBattle(s);
      battleAttack(s, 3846170, jerry);
      assert.ok(hasCode(s, 0, L.MZONE, 3846170));
      graveReason(s, 1, jerry, 0x21);
      assert.equal(links(s, field).length, 2);
      assert.deepEqual(currentLP(s), [8000, 8000]);
    });

  await branch(40005099, 'shiranui-style-return-banished-zombie',
    'Send a hand card as cost without discarding it. A banished zero-DEF Zombie returns to the GY, not the field.',
    (s, L, activate, field) => {
      s.add(94801854, 0, L.REMOVED).add(jerry, 0, L.HAND);
      activate();
      perform(s, 'activate', field, { codes: [jerry, 94801854] });
      const paid = s.location(0, L.GRAVE).find(c => c.code === jerry);
      assert.ok(paid.reason & 0x80);
      assert.equal(paid.reason & 0x4000, 0);
      assert.ok(hasCode(s, 0, L.GRAVE, 94801854));
      assert.equal(s.location(0, L.MZONE).length, 0);
      assert.equal(s.location(0, L.REMOVED).length, 0);
    });

  await branch(35815783, 'magikey-world-first-destruction-per-normal-monster',
    'Two Normal Monsters each survive the first Dark Hole, but the Effect Monster does not. A second Dark Hole destroys both survivors.',
    (s, L, activate) => {
      s.add(blueEyes, 0, L.MZONE).add(jerry, 0, L.MZONE, 1).add(77585513, 0, L.MZONE, 2)
        .add(hole, 0, L.HAND).add(hole, 0, L.HAND);
      activate();
      perform(s, 'activate', hole);
      assert.deepEqual(s.location(0, L.MZONE).map(c => c.code), [blueEyes, jerry]);
      graveReason(s, 0, 77585513, 0x41);
      perform(s, 'activate', hole);
      assert.equal(s.location(0, L.MZONE).length, 0);
      for (const code of [blueEyes, jerry]) graveReason(s, 0, code, 0x41);
    });

  await branch(77103950, 'perlereino-tearlaments-shuffle-destroy',
    'Pot of Benevolence returns a Tearlaments monster from the GY to the Deck. Perlereino then targets and destroys an opposing monster.',
    (s, L, activate, field) => {
      s.add(51790181, 0, L.HAND).add(37961969, 0, L.GRAVE).add(jerry, 0, L.GRAVE).add(blueEyes, 1, L.MZONE);
      activate();
      perform(s, 'activate', 51790181, { codes: [37961969, jerry, blueEyes] });
      assert.ok(hasCode(s, 0, L.DECK, 37961969));
      graveReason(s, 1, blueEyes, 0x41);
      assert.equal(links(s, field).length, 2);
      assert.equal(links(s, field)[1].chain_size, 1);
      const targets = messages(s, 'BECOME_TARGET').flatMap(m => m.cards);
      assert.deepEqual(targets.map(t => [t.controller, t.location]), [[0, L.GRAVE], [0, L.GRAVE], [1, L.MZONE]]);
    });

  await branch(13035077, 'dragonic-diagram-tribute-battle-shield',
    'Tribute Summon Ignis Heat, then take damage from two stronger attackers. The first battle does not destroy the Tribute Summoned monster, the second does.',
    (s, L, activate) => {
      s.add(jerry, 0, L.MZONE).add(22499034, 0, L.HAND).add(blueEyes, 1, L.MZONE).add(blueEyes, 1, L.MZONE, 1);
      activate();
      perform(s, 'summon', 22499034);
      assert.equal(s.card(0, L.MZONE).attack, 2700);
      graveReason(s, 0, jerry, 0x2);
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, 22499034);
      assert.ok(hasCode(s, 0, L.MZONE, 22499034));
      assert.equal(currentLP(s)[0], 7700);
      battleAttack(s, blueEyes, 22499034);
      graveReason(s, 0, 22499034, 0x21);
      assert.equal(currentLP(s)[0], 7400);
    });

  await branch(75041269, 'clock-tower-prison-battle-threshold',
    'Three opposing Standby Phases still allow direct battle damage. The fourth unlocks protection from battle but not from Hinotama.',
    (s, L, activate) => {
      s.add(jerry, 1, L.MZONE).add(46130346, 1, L.HAND);
      activate();
      for (let i = 0; i < 5; i++) endTurn(s);
      assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [3]);
      enterBattle(s);
      battleAttack(s, jerry);
      leaveBattle(s);
      assert.equal(currentLP(s)[0], 6250);
      endTurn(s); endTurn(s);
      assert.deepEqual(Object.values(s.card(0, L.SZONE, 5).counters), [4]);
      perform(s, 'activate', 46130346);
      enterBattle(s);
      battleAttack(s, jerry);
      assert.equal(currentLP(s)[0], 5750);
    });

  await branch(18890039, 'libromancer-field-ritual-on-field-material',
    'Ritual Summon Firestarter using an on-field material. Firestarter survives Dark Hole while the unrelated monster is destroyed.',
    (s, L, activate, field) => {
      s.add(45001322, 0, L.HAND).add(hole, 0, L.HAND).add(jerry, 0, L.MZONE).add(blueEyes, 1, L.MZONE);
      activate();
      perform(s, 'activate', field);
      graveReason(s, 0, jerry, 0x10000a);
      assert.equal(s.card(0, L.MZONE).code, 45001322);
      perform(s, 'activate', hole);
      assert.ok(hasCode(s, 0, L.MZONE, 45001322));
      graveReason(s, 1, blueEyes, 0x41);
    });

  await branch(3576031, 'crystolic-potential-synchro-end-draw',
    'Citree and a Level 3 non-Tuner Synchro Summon Crystron Ametrix. The End Phase draws one card, and the next End Phase does not repeat the draw.',
    (s, L, activate) => {
      s.add(20050865, 0, L.MZONE).add(jerry, 0, L.MZONE, 1).add(76359406, 0, L.EXTRA).add(blueEyes, 0, L.DECK);
      activate();
      perform(s, 'special', 76359406);
      assert.ok(hasCode(s, 0, L.MZONE, 76359406));
      for (const material of [20050865, jerry]) graveReason(s, 0, material, 0x80008);
      assert.equal(s.location(0, L.HAND).length, 0);
      endTurn(s);
      assert.equal(s.location(0, L.HAND).length, 1);
      endTurn(s);
      assert.equal(s.location(0, L.HAND).length, 1);
    });

  await branch(36890111, 'mansion-gimmick-puppet-battle',
    'Gimmick Puppet Humpty Dumpty survives battle with a stronger monster. Removing the Mansion before a second Battle Phase restores normal destruction.',
    (s, L, activate, field) => {
      s.add(8226374, 0, L.MZONE).add(blueEyes, 1, L.MZONE).add(mst, 1, L.HAND);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, 8226374);
      assert.ok(hasCode(s, 0, L.MZONE, 8226374));
      assert.ok(currentLP(s)[0] < 8000);
      leaveBattle(s);
      perform(s, 'activate', mst, { codes: [field] });
      endTurn(s); endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, 8226374);
      graveReason(s, 0, 8226374, 0x21);
    });

  await branch(88288421, 'field-power-bonus-negate-and-standby-return',
    'Destroying the Field resets the active bonus. In the next Standby Phase, both Field Zones being empty allows it to return from the GY.',
    (s, L, activate, field) => {
      s.add(blueEyes, 1, L.MZONE).add(alexandrite, 0, L.HAND).add(mst, 0, L.HAND);
      activate();
      perform(s, 'summon', alexandrite);
      assert.equal(s.card(0, L.MZONE).attack, 3000);
      perform(s, 'activate', mst, { codes: [field] });
      assert.equal(s.card(0, L.MZONE).attack, 2000);
      graveReason(s, 0, field, 0x41);
      endTurn(s);
      assert.equal(s.card(0, L.SZONE, 5).code, field);
      assert.ok(!hasCode(s, 0, L.GRAVE, field));
    });

  await branch(12397569, 'baatistina-opposing-destruction-revive',
    'Opponent’s MST destroys the Field. With no Tistina in Deck, the delayed trigger revives Hound from the GY.',
    (s, L, activate, field) => {
      s.add(13510157, 0, L.GRAVE).add(mst, 1, L.HAND);
      activate();
      endTurn(s);
      perform(s, 'activate', mst, { codes: [field, 13510157] });
      graveReason(s, 0, field, 0x41);
      assert.ok(hasCode(s, 0, L.MZONE, 13510157));
      assert.ok(!hasCode(s, 0, L.GRAVE, 13510157));
      assert.equal(links(s, field).length, 2);
    });

  await branch(90764871, 'archfiend-strategy-pendulum-extra',
    'Without a Fiend in hand or GY, the alternate ignition places Archfiend Eccentrick face-up in the Extra Deck and spends its use for the turn.',
    (s, L, activate, field) => {
      s.add(57624336, 0, L.DECK).add(57624336, 0, L.DECK);
      activate();
      const next = perform(s, 'activate', field);
      const pendulum = s.card(0, L.EXTRA);
      assert.equal(pendulum.code, 57624336);
      assert.ok(pendulum.position & s.C.OcgPosition.FACEUP_DEFENSE);
      assert.equal(count(s, 0, L.DECK, 57624336), 1);
      assert.equal(s.location(0, L.HAND).length, 0);
      assert.ok(!offers(next.activates, field));
    });

  await branch(12801833, 'traptrip-garden-protect-plant-and-insect',
    'Both a Plant and an Insect survive their first battle destruction. The next battle of the same Plant destroys it.',
    (s, L, activate) => {
      s.add(jerry, 0, L.MZONE).add(58192742, 0, L.MZONE, 1).add(blueEyes, 1, L.MZONE)
        .add(alexandrite, 1, L.MZONE, 1).add(darkMagician, 1, L.MZONE, 2);
      activate();
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, jerry);
      battleAttack(s, alexandrite, 58192742);
      assert.equal(s.location(0, L.MZONE).length, 2);
      battleAttack(s, darkMagician, jerry);
      graveReason(s, 0, jerry, 0x21);
      assert.ok(hasCode(s, 0, L.MZONE, 58192742));
    });

  await branch(84792926, 'therion-replace-battle-then-recover',
    'Replace a battle destruction by sending Regulus from the Deck to the GY. The second battle destroys the defender, allowing recovery of the just-sent Regulus.',
    (s, L, activate) => {
      s.add(jerry, 0, L.MZONE).add(10604644, 0, L.DECK)
        .add(blueEyes, 1, L.MZONE).add(alexandrite, 1, L.MZONE, 1);
      activate({ yes: false });
      endTurn(s);
      enterBattle(s);
      battleAttack(s, blueEyes, jerry, { codes: [10604644] });
      assert.ok(hasCode(s, 0, L.MZONE, jerry));
      graveReason(s, 0, 10604644, 0x40);
      battleAttack(s, alexandrite, jerry, { codes: [10604644] });
      graveReason(s, 0, jerry, 0x21);
      assert.ok(hasCode(s, 0, L.HAND, 10604644));
      assert.equal(currentLP(s)[0], 6500);
    });

  await branch(59048135, 'augmented-heraldry-psychic-xyz-untargetable',
    'Xyz Summon the Psychic Number 18. Offerings to the Doomed has no legal target until MST removes the Field.',
    (s, L, activate, field) => {
      s.add(23649496, 0, L.EXTRA).add(5053103, 0, L.MZONE).add(alexandrite, 0, L.MZONE, 1)
        .add(19230407, 0, L.HAND).add(mst, 0, L.HAND);
      activate();
      const prompt = perform(s, 'special', 23649496);
      assert.equal(s.card(0, L.MZONE).code, 23649496);
      assert.ok(!offers(prompt.activates, 19230407));
      const after = perform(s, 'activate', mst, { codes: [field] });
      assert.ok(offers(after.activates, 19230407));
      perform(s, 'activate', 19230407, { codes: [23649496] });
      graveReason(s, 0, 23649496, 0x41);
    });

  await branch(17000165, 'reptilianne-recoil-take-control-give-token',
    'After an opposing monster effect resolves, take the opponent’s zero-ATK monster, then give the opponent a Level 1 Reptilianne Token.',
    (s, L, activate, field) => {
      s.add(74131780, 1, L.MZONE).add(27125110, 1, L.MZONE, 1).add(jerry, 0, L.MZONE);
      activate();
      endTurn(s);
      perform(s, 'activate', 74131780, { select: prompt => prompt.player === 1 ? [jerry] : [27125110] });
      assert.equal(links(s, field).length, 2);
      assert.equal(links(s, field)[1].chain_size, 1);
      assert.ok(hasCode(s, 0, L.MZONE, 27125110));
      graveReason(s, 0, jerry, 0x41);
      checkToken(s, 1, 21179144, 1, 0x80000, 1, 0, 0);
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
// date, source hashes and immutable identity. Only its supplemental branches
// are executed here, on the same bundled WASM.
export async function auditNativeFieldContinuationC() {
  const priorBytes = await readFile(baseline);
  const prior = JSON.parse(priorBytes);
  const baselineSha256 = createHash('sha256').update(priorBytes).digest('hex');
  assert.equal(baselineSha256, '420219317a89ab1dc1c7dbd8d766c8e042d972e58176a0d2d4ba2c366ecaa3ac');
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  const scenarios = await runNativeFieldContinuationC(inputs, core);
  assert.equal(inputs.coreBuild.wasmSha256, prior.coreWasmSha256);
  assert.deepEqual(core.getVersion(), prior.nativeApi);
  const all = [...prior.scenarios, ...scenarios];
  assert.equal(new Set(all.map(row => row.id)).size, all.length, 'Duplicate Field scenario');
  const before = scenarioCounts(prior.scenarios);
  const after = scenarioCounts(all);
  const fields = [...new Set(scenarios.flatMap(row => row.fields))];
  for (const code of fields) assert.equal(before.get(code), 1, 'Expected a single baseline scenario for ' + code);
  return {
    executedAtUtc: new Date().toISOString(),
    revision: 'continuation-C',
    nativeApi: core.getVersion(), coreWasmSha256: inputs.coreBuild.wasmSha256,
    baseline: { evidencePath: prior.evidencePath, sha256: baselineSha256, scenarios: prior.scenarios.length,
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
  const report = await auditNativeFieldContinuationC();
  console.log(json(report));
  for (const row of report.scenarios) {
    if (row.status !== 'passed') console.error(row.id, row.error);
  }
  if (report.summary.passedScenarios !== report.summary.scenarios) process.exitCode = 1;
}
