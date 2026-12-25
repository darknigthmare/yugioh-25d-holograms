import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';
import { disruptionTargets, useRemovalTrigger } from '../src/core/native/NativeDisruptionStrategy.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = C;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const hole = 53129443, fusion = 44394295, schism = 21011044, falco = 37445295;
const dragon = 77723643, ariel = 97518132, sangan = 26202165, witch = 78010363;
const mirror = 44095762, drain = 82732705;
const fusions = [20366274, 94977269, 74009824, 74822425, 48424886, 19261966];
const mandatory = [sangan, witch];

async function destroyTogether(t, ai, ours, theirs, opposingCards = true) {
  const runtime = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: team });
  const messages = [];
  const events = type => messages.filter(message => message.type === type);
  t.after(() => {
    try {
      assert.equal(runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.deepEqual(runtime.errors, []);
      assert.deepEqual(events(M.RETRY), []);
    } finally { runtime.close(); }
  });

  // Real Lua effects throughout. Skill Drain makes Winda destructible,
  // but no longer applies to the monsters once they are in the GY.
  const cards = [[hole, 0, L.HAND]];
  if (theirs.length) cards.push([drain, 0, L.SZONE, 2, 1]);
  if (opposingCards) cards.push([mirror, 1 - ai, L.SZONE]);
  cards.push([mirror, ai, L.SZONE]);
  for (const controller of [0, 1]) {
    const monsters = controller === ai ? ours : theirs;
    const grave = controller === ai ? [schism] : opposingCards ? [fusion] : [];
    for (const [location, pile] of [[L.MZONE, monsters], [L.GRAVE, grave], [L.DECK, [40640057, 71625222, 91152256]]]) {
      pile.forEach((code, index) => cards.push([code, controller, location, index]));
    }
  }
  cards.push([89631139, 0, L.DECK], [46986414, 1, L.DECK]);
  for (const [code, controller, location, sequence = 0, position = [L.MZONE, L.GRAVE].includes(location) ? 1 : 8] of cards) {
    runtime.addCard({ code, controller, location, sequence, position });
  }
  runtime.start();
  let started = false;
  for (let step = 0; step < 64; step++) {
    const batch = runtime.advance();
    messages.push(...batch.messages);
    const prompt = batch.prompt;
    assert.ok(prompt, JSON.stringify(runtime.errors));
    if (prompt.type === M.SELECT_IDLECMD) {
      if (started) {
        assert.deepEqual(runtime.graveTargets, []);
        const zone = (controller, location) => runtime.queryLocation({ controller, location, flags: C.OcgQueryFlags.CODE })
          .filter(Boolean).map(card => card.code);
        return { events, zone, links: events(M.CHAINING).map(message => message.code) };
      }
      const index = prompt.activates.findIndex(ref => ref.code === hole);
      assert.ok(index >= 0);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
      started = true;
      continue;
    }
    const answer = await resolveNativeDuelPrompt({ prompt, runtime, metadata: resources.metadata,
      side: prompt.player === ai ? 'opponent' : 'player', onDecision(request) {
        if (prompt.type === M.SELECT_CHAIN) return prompt.spe_count === 127 || prompt.forced ? 0 : null;
        if (prompt.type === M.SELECT_EFFECTYN) return true;
        if (prompt.type === M.SELECT_UNSELECT_CARD) return prompt.can_finish ? null : 0;
        if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
        return request.choices[0].value;
      } });
    assert.ok(answer, M[prompt.type]);
    runtime.respond(answer);
  }
  assert.fail('Main Phase did not resume');
}

for (const ai of [0, 1]) {
  for (const monster of fusions) {
    for (const ours of [[dragon, ariel], [ariel, dragon]]) {
      for (const theirs of [[monster, falco], [falco, monster]]) {
        test('Four mandatory, then four optional GY effects. AI ' + ai + ', ' + ours + ' vs ' + theirs, async t => {
          const { events, zone, links } = await destroyTogether(t, ai, [...mandatory, ...ours], [...mandatory, ...theirs]);
          const foe = 1 - ai;
          const order = ai ? [...theirs, ...ours] : [...ours, ...theirs];
          assert.deepEqual(links, [hole, ...mandatory, ...mandatory, ...order]);
          assert.deepEqual(events(M.CHAINING).map(m => m.triggering_controller), [0, 0, 0, 1, 1, 0, 0, 1, 1]);
          assert.deepEqual(events(M.CHAIN_SOLVED).map(m => m.chain_size), [1, 8, 7, 6, 5, 4, 3, 2, 1]);
          assert.deepEqual(events(M.CHAIN_NEGATED), []);
          assert.deepEqual(events(M.CHAIN_DISABLED), []);
          const choices = events(M.SELECT_CHAIN).filter(p => p.spe_count === 127);
          assert.deepEqual(choices.map(p => p.forced), [true, true, false, false, false, false]);
          const targets = events(M.BECOME_TARGET).flatMap(m => m.cards);
          assert.equal(targets.length, 5);
          assert.ok(targets.every(ref => ref.controller === foe));
          assert.ok(targets.some(ref => ref.location === L.GRAVE && ref.sequence === 3 + theirs.indexOf(falco)));
          assert.equal(zone(ai, L.HAND).length, 2);
          assert.equal(zone(foe, L.HAND).length, 3 - ai);
          assert.deepEqual(zone(ai, L.REMOVED), []);
          assert.deepEqual(zone(ai, L.SZONE), ai ? [mirror] : [mirror, drain]);
          assert.deepEqual(zone(foe, L.SZONE), ai ? [mirror] : []);
          if (ai) {
            // Ariel removes the recovery target and Falco before both effects resolve.
            assert.deepEqual(zone(foe, L.MZONE), []);
            assert.ok(!zone(foe, L.HAND).includes(fusion));
            assert.deepEqual(zone(foe, L.REMOVED).sort(), [fusion, falco, hole].sort());
          } else {
            // Falco leaves first. Ariel cannot acquire another card in its place.
            assert.deepEqual(zone(foe, L.MZONE), [falco]);
            assert.ok(zone(foe, L.HAND).includes(fusion));
            assert.deepEqual(zone(foe, L.REMOVED).sort(), [witch, monster].sort());
          }
        });
      }
    }
  }
  for (const code of [dragon, ariel]) for (const extra of [false, true]) {
    test('Single GY removal ' + code + ', AI ' + ai + ', opposing Trap and Fusion Spell ' + extra, async t => {
      const { links, zone, events } = await destroyTogether(t, ai, [code], [], extra);
      assert.equal(events(M.SELECT_EFFECTYN).filter(p => p.code === code).length, 1);
      const targets = code === dragon ? [] : [...(ai ? [hole] : []), ...(extra ? [fusion] : [])];
      assert.deepEqual(links, (code === dragon ? extra : targets.length) ? [hole, code] : [hole]);
      assert.deepEqual(zone(ai, L.SZONE), [mirror]);
      assert.deepEqual(zone(ai, L.REMOVED), []);
      assert.deepEqual(zone(1 - ai, L.SZONE), extra && code === ariel ? [mirror] : []);
      assert.deepEqual(zone(1 - ai, L.REMOVED).sort(), targets.sort());
    });
  }
}

test('Removal is specific to the offered graveyard effect and uses no Set identities', () => {
  const ref = { controller: 1, location: L.GRAVE, position: 5, code: dragon, description: (BigInt(dragon) << 20n) + 1n };
  const options = { opposingZones: { spells: [null] } };
  assert.equal(useRemovalTrigger(ref, 1, options), false);
  assert.equal(useRemovalTrigger({ ...ref, description: ref.description - 1n }, 1, options), null);
  assert.equal(useRemovalTrigger({ ...ref, location: L.MZONE }, 1, options), null);
  assert.equal(useRemovalTrigger({ ...ref, overlay_sequence: 0 }, 1, options), null);
  const hidden = { controller: 0, location: L.SZONE, sequence: 0, position: 8,
    get code() { assert.fail('Hidden identity'); } };
  const chain = [{ ...ref, triggering_controller: 1, triggering_location: L.GRAVE }];
  const prompt = { player: 1, min: 1, max: 1, selects: [hidden] };
  assert.deepEqual(disruptionTargets(prompt, { chain, selectionHint: 502n }), [0]);
  assert.equal(disruptionTargets(prompt, { chain, selectionHint: 503n }), null);
});


for (const ai of [0, 1]) for (const pair of [[dragon, ariel], [ariel, dragon]]) {
  test('Skip only unusable GY triggers. AI ' + ai + ', order ' + pair, async t => {
    const { zone, links } = await destroyTogether(t, ai, pair, [], false);
    // Dark Hole is the only opposing GY card if the AI is not the turn player.
    assert.deepEqual(links, ai ? [hole, ariel] : [hole]);
    assert.deepEqual(zone(ai, L.SZONE), [mirror]);
    assert.deepEqual(zone(ai, L.REMOVED), []);
    assert.deepEqual(zone(1 - ai, L.REMOVED), ai ? [hole] : []);
  });
}

test('Ariel prefers the declared copy of a recovery target over an identical Spell', () => {
  const recover = { code: fusions[0], location: L.GRAVE, position: 5, controller: 0,
    triggering_location: L.GRAVE, triggering_controller: 0, description: (BigInt(fusions[0]) << 20n) + 2n };
  const banish = { code: ariel, location: L.GRAVE, position: 5, controller: 1,
    triggering_location: L.GRAVE, triggering_controller: 1, description: (BigInt(ariel) << 20n) + 1n };
  const selects = [sangan, witch, fusion, fusion].map((code, sequence) =>
    ({ code, controller: 0, location: L.GRAVE, position: 1, sequence }));
  const prompt = { player: 1, min: 1, max: 3, selects };
  const options = { chain: [recover, banish], selectionHint: 503n, graveTargets: [[selects[3]], []] };
  assert.deepEqual(disruptionTargets(prompt, options), [0, 1, 3]);
  assert.equal(disruptionTargets(prompt, { ...options, selectionHint: 502n }), null);
});
