import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { nativeRemovalProtection } from '../src/core/native/NativeRemovalProtection.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = C;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const destruction = 72892473, mirror = 44095762, drain = 82732705, fusion = 44394295, schism = 21011044;
const dragon = 77723643, ariel = 97518132, knight = 41721210, spirit = 89604813, plasma = 83965310, force = 6186304;

// Card Destruction puts one or both Shaddolls in the GY while leaving the
// opposing protectors on the field. The initial friendly Trap and GY Spell
// guarantee that the core can offer the trigger even without a useful target.
async function play(t, ai, { hand, monsters, spells = [[mirror, 8]], hidden, disabled, expected, remaining }) {
  const foe = 1 - ai;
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
  const cards = [[destruction, 0, L.HAND], [schism, ai, L.GRAVE], [fusion, foe, L.GRAVE], [mirror, ai, L.SZONE]];
  if (disabled) cards.push([drain, ai, L.SZONE, 2, 1]);
  hand.forEach((code, index) => cards.push([code, ai, L.HAND, index + 1]));
  monsters.forEach((code, index) => cards.push([code, foe, L.MZONE, index, hidden ? 8 : 1]));
  spells.forEach(([code, position], index) => cards.push([code, foe, L.SZONE, index, position]));
  for (const controller of [0, 1]) {
    for (const code of [40640057, 71625222, 91152256]) cards.push([code, controller, L.DECK]);
  }
  cards.push([89631139, 0, L.DECK], [46986414, 1, L.DECK]);
  for (const [code, controller, location, sequence = 0, position = location === L.GRAVE ? 1 : 8] of cards) {
    runtime.addCard({ code, controller, location, sequence, position });
  }
  runtime.start();
  let started = false;
  for (let step = 0; step < 32; step++) {
    const batch = runtime.advance();
    messages.push(...batch.messages);
    const prompt = batch.prompt;
    assert.ok(prompt, JSON.stringify(runtime.errors));
    if (prompt.type === M.SELECT_IDLECMD) {
      if (started) break;
      const index = prompt.activates.findIndex(ref => ref.code === destruction);
      assert.ok(index >= 0);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
      started = true;
      continue;
    }
    const answer = await resolveNativeDuelPrompt({ prompt, runtime, metadata: resources.metadata,
      side: prompt.player === ai ? 'opponent' : 'player', onDecision(request) {
        if (prompt.type === M.SELECT_CHAIN) return prompt.forced ? 0 : null;
        if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
        return request.choices[0].value;
      } });
    assert.ok(answer, M[prompt.type]);
    runtime.respond(answer);
  }
  assert.equal(runtime.pendingPrompt?.type, M.SELECT_IDLECMD);
  if (hand.length === 1) {
    assert.ok(events(M.SELECT_EFFECTYN).some(p => p.player === ai && p.code === hand[0]));
  } else {
    const order = events(M.SELECT_CHAIN).find(p => p.player === ai && p.spe_count === 127);
    assert.deepEqual(order.selects.map(ref => ref.code), hand);
  }
  const zone = (controller, location) => runtime.queryLocation({ controller, location, flags: C.OcgQueryFlags.CODE })
    .filter(Boolean).map(card => card.code);
  assert.deepEqual(events(M.CHAINING).map(m => m.code), [destruction, ...expected]);
  assert.deepEqual(events(M.CHAINING).map(m => m.triggering_controller), [0, ...expected.map(() => ai)]);
  assert.deepEqual(events(M.CHAIN_SOLVED).map(m => m.chain_size), [1, ...expected.map((_, i) => expected.length - i)]);
  assert.deepEqual(events(M.CHAIN_NEGATED), []);
  assert.deepEqual(events(M.CHAIN_DISABLED), []);
  assert.ok(events(M.BECOME_TARGET).every(m => m.cards.every(card => card.controller === foe)));
  assert.deepEqual(zone(ai, L.SZONE), disabled ? [mirror, drain] : [mirror]);
  assert.deepEqual(zone(ai, L.REMOVED), []);
  assert.deepEqual(zone(foe, L.SZONE), remaining);
  const banished = expected.includes(ariel) ? [fusion, ...(ai ? [destruction] : [])] : [];
  assert.deepEqual(zone(foe, L.REMOVED).sort(), banished.sort());
}

for (const ai of [0, 1]) {
  for (const [code, guard] of [[dragon, knight], [ariel, spirit]]) {
    for (const state of ['active', 'disabled', 'hidden']) {
      test('Single GY effect ' + code + ' vs ' + guard + ' ' + state + ', AI ' + ai, t =>
        play(t, ai, { hand: [code], monsters: [guard], disabled: state === 'disabled', hidden: state === 'hidden',
          expected: state === 'active' ? [] : [code], remaining: state === 'active' || code === ariel ? [mirror] : [] }));
    }
  }
  for (const hand of [[dragon, ariel], [ariel, dragon]]) {
    const cases = [
      { monsters: [knight, spirit], expected: [], remaining: [mirror] },
      { monsters: [knight], expected: [ariel], remaining: [mirror] },
      { monsters: [spirit], expected: [dragon], remaining: [] },
      { monsters: [knight, spirit], disabled: true, expected: hand, remaining: [] }
    ];
    for (const entry of cases) {
      test('Joint GY effects ' + hand + ', retain [' + entry.expected + '], AI ' + ai, t => play(t, ai, { hand, ...entry }));
    }
  }
  for (const [guard, spell] of [[27784944, 80577258], [54358015, 897409], [23965033, 83407038]]) {
    for (const state of ['protected', 'other Set card', 'disabled']) {
      const spells = [[spell, 1]];
      if (state === 'other Set card') spells.push([mirror, 8]);
      test('Archetype protection ' + guard + ', ' + state + ', AI ' + ai, t =>
        play(t, ai, { hand: [dragon], monsters: [guard], spells, disabled: state === 'disabled',
          expected: state === 'protected' ? [] : [dragon], remaining: state === 'disabled' ? [] : [spell] }));
    }
  }
  for (const state of ['active', 'missing', 'hidden', 'disabled']) {
    const protectedRow = state === 'active' || state === 'disabled';
    test('D - Force with Plasma ' + state + ', AI ' + ai, t =>
      play(t, ai, { hand: [dragon], monsters: state === 'missing' ? [] : [plasma], spells: [[force, 1], [mirror, 8]],
        hidden: state === 'hidden', disabled: state === 'disabled', expected: protectedRow ? [] : [dragon],
        remaining: protectedRow ? [force, mirror] : [mirror] }));
  }
}

test('Only public slots may be queried, and an unknown status cannot establish protection', () => {
  const zones = { monsters: [{ position: 8 }, { position: 1 }], spells: [{ position: 10 }] };
  const runtime = { constants: C, queryCard(query) {
    assert.equal(query.controller, 0);
    assert.equal(query.location, L.MZONE);
    assert.equal(query.sequence, 1);
    return { code: knight, position: 1, isPublic: true };
  } };
  const protection = nativeRemovalProtection(runtime, 0, zones, () => assert.fail('Unexpected card lookup'));
  assert.deepEqual(protection, { spells: false, grave: false });
  assert.equal(nativeRemovalProtection({ constants: C }, 0, zones), null);
});
