import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { createRemovalProtectionTracker, nativeRemovalProtection } from '../src/core/native/NativeRemovalProtection.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = C;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const destruction = 72892473, mirror = 44095762, drain = 82732705, fusion = 44394295, schism = 21011044;
const dragon = 77723643, ariel = 97518132, eye = 7610394, domain = 70122149, repose = 79400597, skull = 67750322;
const onari = 49451215, carriage = 14512825, castle = 72283691, defense = 59687381, armor = 33114323;
const blueEyes = 89631139, magician = 46986414;

async function play(t, { ai = 1, hand = [dragon], monsters = [], spells = [], disabled, hidden, first,
  next, otherOwner, counter, expected, remaining, banished }) {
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

  // Real card activations and turn transitions. Never seed the tracker.
  const cards = [[destruction, next ? 1 : 0, L.HAND], [schism, ai, L.GRAVE],
    [first === armor ? blueEyes : fusion, foe, L.GRAVE], [mirror, ai, L.SZONE]];
  if (counter) cards.push([skull, ai, L.HAND]);
  if (first === armor) cards.push([armor, 0, L.HAND]);
  if (first === eye) cards.push([eye, 0, L.GRAVE]);
  if (otherOwner) cards.push([otherOwner, ai, otherOwner === defense ? L.SZONE : L.MZONE, otherOwner === defense ? 5 : 0, 1]);
  if (disabled) cards.push([drain, ai, L.SZONE, 2, 1]);
  hand.forEach((code, index) => cards.push([code, ai, L.HAND, index + 1]));
  monsters.forEach((code, index) => cards.push([code, foe, L.MZONE, index, hidden ? 8 : 1]));
  spells.forEach(([code, index, position]) => cards.push([code, foe, L.SZONE, index, position]));
  if (spells.some(([code]) => code === castle)) {
    // Stromberg's controller needs ten cards to pay the Standby Phase upkeep.
    for (const code of [blueEyes, magician, mirror, 53129443, drain, dragon, ariel, schism, fusion, eye]) {
      cards.push([code, foe, L.DECK]);
    }
  }
  for (const controller of [0, 1]) {
    for (const code of [40640057, 71625222, 91152256]) cards.push([code, controller, L.DECK]);
  }
  cards.push([blueEyes, 0, L.DECK], [magician, 1, L.DECK]);
  for (const [code, controller, location, sequence = 0, position = location === L.GRAVE ? 1 : 8] of cards) {
    runtime.addCard({ code, controller, location, sequence, position });
  }
  runtime.start();

  async function idle() {
    // Deliberately split batches across yields around activation and resolution.
    for (let step = 0; step < 4096; step++) {
      const batch = runtime.advance({ maxSteps: 3 });
      messages.push(...batch.messages);
      const prompt = batch.prompt;
      if (!prompt) {
        assert.equal(runtime.ended, false);
        continue;
      }
      if (prompt.type === M.SELECT_IDLECMD) return prompt;
      const answer = await resolveNativeDuelPrompt({ prompt, runtime, metadata: resources.metadata,
        side: prompt.player === ai ? 'opponent' : 'player', onDecision(request) {
          if (prompt.type === M.SELECT_CHAIN) return prompt.forced ? 0 : null;
          if (prompt.type === M.SELECT_EFFECTYN) return false;
          if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
          return request.choices[0].value;
        } });
      assert.ok(answer, M[prompt.type]);
      runtime.respond(answer);
    }
    assert.fail('Main Phase did not resume');
  }
  async function activate(code) {
    const command = await idle();
    const index = command.activates.findIndex(ref => ref.code === code);
    assert.ok(index >= 0);
    runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
    return idle();
  }

  if (first) {
    const command = await activate(first);
    assert.equal(runtime.removalProtection.protectsEvilEye(0), first === eye && !counter);
    assert.equal(runtime.removalProtection.protectsEvilEye(1), false);
    if (next) {
      assert.equal(command.to_ep, true);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: 0 });
      assert.equal((await idle()).player, 1);
      assert.equal(runtime.removalProtection.protectsEvilEye(0), false);
    }
  }
  await activate(destruction);
  const links = events(M.CHAINING);
  const start = links.findIndex(m => m.code === destruction);
  assert.ok(start >= 0);
  assert.deepEqual(links.slice(start + 1).map(m => m.code), expected);
  assert.ok(links.slice(start + 1).every(m => m.triggering_controller === ai));
  const order = [1, ...expected.map((_, i) => expected.length - i)];
  assert.deepEqual(events(M.CHAIN_SOLVED).slice(-order.length).map(m => m.chain_size), order);
  assert.deepEqual(events(M.CHAIN_NEGATED), []);
  assert.deepEqual(events(M.CHAIN_DISABLED).map(m => m.chain_size), counter ? [1] : []);
  assert.ok(events(M.BECOME_TARGET).every(m => m.cards.every(card => card.location === L.MZONE || card.controller === foe)));
  const zone = (controller, location) => runtime.queryLocation({ controller, location, flags: C.OcgQueryFlags.CODE })
    .filter(Boolean).map(card => card.code);
  assert.deepEqual(zone(ai, L.SZONE), [mirror, ...(disabled ? [drain] : []), ...(otherOwner === defense ? [defense] : [])]);
  assert.deepEqual(zone(ai, L.REMOVED), first === eye && !ai ? [eye] : []);
  assert.deepEqual(zone(foe, L.SZONE), remaining);
  if (banished) assert.deepEqual(zone(foe, L.REMOVED).sort(), banished.sort());
}

for (const hand of [[dragon], [dragon, ariel], [ariel, dragon]]) {
  const skipDragon = hand.filter(code => code !== dragon);
  for (const [name, options] of [
    ['live', { expected: skipDragon, remaining: [domain] }],
    ['expired next turn', { next: true }],
    ['wrong controller', { ai: 0 }],
    ['negated by Skull Meister', { counter: true }],
    ['another Set card', { spells: [[domain, 5, 1], [mirror, 0, 8]], remaining: [domain] }],
    ['Set Field Spell', { spells: [[domain, 5, 8]] }],
    ['two protected cards', { spells: [[domain, 5, 1], [repose, 0, 1]], expected: skipDragon, remaining: [repose, domain] }]
  ]) {
    test('Evil Eye Reemergence ' + name + ', hand ' + hand, t => play(t, {
      hand, first: eye, spells: [[domain, 5, 1]], expected: hand, remaining: [], ...options
    }));
  }
}

for (const ai of [0, 1]) {
  for (const [monster, field] of [[onari, domain], [carriage, castle]]) {
    for (const [name, options] of [
      ['active', { expected: [], remaining: [field] }],
      ['negated monster', { disabled: true }],
      ['Set Field Spell', { spells: [[field, 5, 8]], expected: monster === onari ? [] : [dragon],
        remaining: monster === onari ? [field] : [] }],
      ['unprotected Set Trap', { spells: [[field, 5, 1], [mirror, 0, 8]], remaining: [field] }]
    ]) test('Field protection ' + monster + ', ' + name + ', AI ' + ai, t => play(t, {
      ai, monsters: [monster], spells: [[field, 5, 1]], expected: [dragon], remaining: [], ...options
    }));
  }
  for (const [name, options] of [
    ['same column', { expected: [], remaining: [mirror, defense] }],
    ['other column', { spells: [[defense, 5, 1], [mirror, 2, 8]], remaining: [defense] }],
    ['hidden monster', { hidden: true, remaining: [mirror] }],
    ['negated monster', { disabled: true, remaining: [mirror] }],
    ['one free target', { spells: [[defense, 5, 1], [mirror, 0, 8], [mirror, 1, 8]], remaining: [mirror, defense] }],
    ['opposite controller', { spells: [[mirror, 0, 8]], otherOwner: defense, remaining: [] }]
  ]) test('Defense Zone ' + name + ', AI ' + ai, t => play(t, {
    ai, monsters: [onari], spells: [[defense, 5, 1], [mirror, 0, 8]], expected: [dragon], ...options
  }));
}

for (const hand of [[ariel], [dragon, ariel], [ariel, dragon]]) {
  for (const [name, options] of [
    ['only monsters in the GY', { expected: hand.filter(c => c !== ariel), banished: [] }],
    ['Spell available', { next: false, banished: [destruction] }],
    ['equipped to opposing monster', { monsters: [], otherOwner: magician, banished: [blueEyes] }]
  ]) test('Metalsilver Armor ' + name + ', hand ' + hand, t => play(t, {
    hand, first: armor, next: true, monsters: [magician], expected: hand,
    remaining: hand.includes(dragon) ? [] : [armor], ...options
  }));
}

test('A negated activation, a different effect or a canceled Chain never grants protection', () => {
  const tracker = createRemovalProtectionTracker();
  const link = { type: M.CHAINING, code: eye, triggering_location: L.GRAVE,
    triggering_controller: 1, description: (BigInt(eye) << 20n) + 1n, chain_size: 1 };
  for (const type of [M.CHAIN_NEGATED, M.CHAIN_DISABLED, M.CHAIN_END]) {
    tracker.observe(link, M);
    tracker.observe({ type, chain_size: 1 }, M);
    tracker.observe({ type: M.CHAIN_SOLVED, chain_size: 1 }, M);
    assert.equal(tracker.protectsEvilEye(1), false);
  }
  tracker.observe({ ...link, description: 0n }, M);
  tracker.observe({ type: M.CHAIN_SOLVED, chain_size: 1 }, M);
  assert.equal(tracker.protectsEvilEye(1), false);
  tracker.observe(link, M);
  tracker.observe({ type: M.CHAIN_SOLVED, chain_size: 2 }, M);
  assert.equal(tracker.protectsEvilEye(1), false);
  tracker.observe({ type: M.CHAIN_SOLVED, chain_size: 1 }, M);
  tracker.observe({ type: M.CHAIN_END }, M);
  assert.equal(tracker.protectsEvilEye(1), true);
  tracker.observe({ type: M.NEW_TURN }, M);
  assert.equal(tracker.protectsEvilEye(1), false);
});

test('Metalsilver Armor only requests public types, never GY identities or Set cards', () => {
  const runtime = { constants: C, queryCard({ location, flags }) {
    if (location === L.SZONE) return { code: armor, status: 0x400, position: 1, isPublic: true,
      equipCard: { controller: 0, location: L.MZONE, sequence: 0 } };
    assert.equal(location, L.GRAVE);
    assert.equal(flags, C.OcgQueryFlags.TYPE | C.OcgQueryFlags.POSITION);
    return { position: 1, isPublic: true, type: 17 };
  } };
  const zones = { monsters: [{ position: 8 }], spells: [{ position: 1 }], grave_size: 2 };
  assert.deepEqual(nativeRemovalProtection(runtime, 0, zones), { spells: false, grave: true });
});
