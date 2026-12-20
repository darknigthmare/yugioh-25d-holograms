import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { resolveNativeDuelPrompt, chooseNativeAIResponse } from '../src/core/native/NativeDuelDecisions.js';
import { recoveryTarget } from '../src/core/native/NativeDisruptionStrategy.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = C;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const hole = 53129443, drain = 82732705, fusion = 44394295, schism = 21011044;
const crow = 24508238, ash = 14558127, called = 24224830, falco = 37445295, beast = 3717252;
const fusions = [20366274, 94977269, 74009824, 74822425, 48424886, 19261966];
const grave = [fusion, schism];

async function destroyTogether(t, { owner, monsters, targets = grave, ai = owner, response, deck = [], mill = false }) {
  const runtime = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: team });
  const messages = [];
  const events = type => messages.filter(m => m.type === type);
  t.after(() => {
    try {
      assert.equal(runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.deepEqual(runtime.errors, []);
      assert.deepEqual(events(M.RETRY), []);
    } finally { runtime.close(); }
  });

  // Winda normally cannot be destroyed by an opponent's effect. Start
  // with Skill Drain face-up to disable on-field protection only. The
  // core still checks the conditions and targets of every GY trigger.
  const cards = [[hole, 0, L.HAND], [drain, 0, L.SZONE, 2, 1],
    ...monsters.map((code, i) => [code, owner, L.MZONE, i, 1]),
    ...targets.map((code, i) => [code, owner, L.GRAVE, i, 1]),
    ...deck.map((code, i) => [code, owner, L.DECK, i]),
    [89631139, 0, L.DECK], [46986414, 1, L.DECK]];
  if (response) cards.push([response, 1 - owner, response === called ? L.SZONE : L.HAND]);
  for (const [code, controller, location, sequence = 0, position = 8] of cards) {
    runtime.addCard({ code, controller, location, sequence, position });
  }
  runtime.start();
  let active = false;
  const zone = (location, controller = owner) => runtime.queryLocation({ controller, location, flags: C.OcgQueryFlags.CODE })
    .filter(Boolean).map(c => c.code);
  for (let step = 0; step < 256; step++) {
    // Cutting the process into short slices also tests public target
    // retention between CHAINING, BECOME_TARGET and the next request.
    const batch = mill ? runtime.advance(1) : runtime.advance();
    messages.push(...batch.messages);
    const p = batch.prompt;
    if (!p && mill && !runtime.ended) continue;
    assert.ok(p);
    if (p.type === M.SELECT_IDLECMD) {
      if (active) {
        assert.deepEqual(runtime.graveTargets, []);
        return { events, zone, links: events(M.CHAINING).map(m => m.code),
          resolved: events(M.CHAIN_SOLVED).map(m => m.chain_size),
          targets: events(M.BECOME_TARGET).flatMap(m => m.cards.map(ref => [ref.controller, ref.location, ref.sequence])) };
      }
      const index = p.activates.findIndex(c => c.code === hole);
      assert.ok(index >= 0);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
      active = true;
      continue;
    }
    const answer = await resolveNativeDuelPrompt({ prompt: p, runtime, metadata: resources.metadata,
      side: p.player === ai ? 'opponent' : 'player', onDecision(request) {
        if (p.type === M.SELECT_CHAIN) {
          if (p.player === owner && p.spe_count === 127) return 0;
          // The human responds only after both recovery targets were declared.
          if (response && runtime.queryField().chain.length === 2) {
            const index = p.selects.findIndex(r => r.code === response);
            if (index >= 0) return index;
          }
          return p.forced ? 0 : null;
        }
        if (p.type === M.SELECT_CARD) {
          const index = p.player === owner ? 0 : p.selects.findIndex(r => r.code === fusion);
          assert.ok(index >= 0);
          return [request.candidates[index].uid];
        }
        if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
        return request.choices[0].value;
      } });
    assert.ok(answer);
    runtime.respond(answer);
  }
  assert.fail('Main Phase did not resume');
}

// All 15 unordered pairs, both board orders, either turn-player status,
// with or without a third link removing one target (120 independent duels).
for (const owner of [0, 1]) for (const first of fusions) for (const second of fusions) {
  if (first === second) continue;
  for (const response of [null, crow]) test(
    'El Shaddoll ' + first + ' + ' + second + ' / controller ' + owner + (response ? ' / Crow' : ' / clear'), async t => {
      const pair = [first, second];
      const result = await destroyTogether(t, { owner, monsters: pair, response });
      assert.deepEqual(result.events(M.SELECT_CHAIN).filter(p => p.spe_count === 127)
        .map(p => p.selects.map(r => r.code)), [pair, [second]]);
      assert.deepEqual(result.links, [hole, ...pair, ...(response ? [crow] : [])]);
      assert.deepEqual(result.resolved, response ? [1, 3, 2, 1] : [1, 2, 1]);
      assert.deepEqual(result.targets, (response ? [1, 0, 0] : [1, 0]).map(i => [owner, L.GRAVE, i]));
      assert.deepEqual(result.events(M.CHAIN_NEGATED), []);
      assert.deepEqual(result.events(M.CHAIN_DISABLED), []);
      assert.deepEqual(result.zone(L.HAND), response ? [schism] : grave);
      assert.deepEqual(result.zone(L.REMOVED), response ? [fusion] : []);
      assert.deepEqual(result.zone(L.MZONE), []);
    });
}

for (const owner of [0, 1]) {
  for (const response of [crow, called]) test('AI response ' + response + ' / controller ' + owner, async t => {
    // Manually take the first copy twice. Both effects are legal. Crow
    // removes the public Spell target, Called instead negates the monster.
    const result = await destroyTogether(t, { owner, monsters: fusions.slice(0, 2), response, ai: 1 - owner });
    assert.deepEqual(result.links, [hole, ...fusions.slice(0, 2), response]);
    const removeTarget = response === crow;
    assert.deepEqual(result.zone(L.REMOVED), [removeTarget ? schism : fusions[1]]);
    assert.deepEqual(result.zone(L.HAND), removeTarget ? [] : [schism]);
    assert.deepEqual(result.events(M.CHAIN_DISABLED).map(m => m.chain_size), removeTarget ? [] : [2]);
    assert.deepEqual(result.targets, [1, 1, removeTarget ? 1 : 3].map(i => [owner, L.GRAVE, i]));
  });

  test('alternate prints and duplicate physical Spell copies / controller ' + owner, async t => {
    const monsters = [20366275, 94977270];
    const result = await destroyTogether(t, { owner, monsters, targets: [fusion, fusion], mill: true });
    assert.deepEqual(result.links, [hole, ...monsters]);
    assert.deepEqual(result.targets, [1, 0].map(i => [owner, L.GRAVE, i]));
    assert.deepEqual(result.zone(L.HAND), [fusion, fusion]);
  });

  test('five GY effects declare five distinct targets / controller ' + owner, async t => {
    const targets = [fusion, schism, 6417578, 23912837, 78942513];
    const result = await destroyTogether(t, { owner, monsters: fusions.slice(0, 5), targets });
    assert.deepEqual(result.resolved, [1, 5, 4, 3, 2, 1]);
    assert.deepEqual(result.targets, [4, 3, 2, 1, 0].map(i => [owner, L.GRAVE, i]));
    assert.deepEqual(result.zone(L.HAND).sort(), targets.sort());
  });

  test('only one eligible copy cannot be returned twice / controller ' + owner, async t => {
    const result = await destroyTogether(t, { owner, monsters: fusions.slice(0, 2), targets: [fusion] });
    assert.deepEqual(result.zone(L.HAND), [fusion]);
    assert.deepEqual(result.zone(L.REMOVED), []);
  });

  for (const trigger of [30328508, 51023024]) test('Squamata or Wendi with Beast ' + trigger + ' / controller ' + owner, async t => {
    const result = await destroyTogether(t, { owner, monsters: [beast, trigger], deck: [falco] });
    const squamata = trigger === 30328508;
    assert.deepEqual(result.links, [hole, beast, trigger, ...(squamata ? [falco] : [])]);
    assert.deepEqual(result.resolved, squamata ? [1, 2, 1, 1] : [1, 2, 1]);
    assert.deepEqual(result.zone(L.HAND), [owner ? 46986414 : 89631139]);
    assert.deepEqual(result.zone(L.MZONE), [falco]);
    assert.equal(result.events(M.SPSUMMONING)[0].code, 0);
  });

  test('Beast opens before recovery even in the second slot, Ash cannot respond to recovery / controller ' + owner, async t => {
    const result = await destroyTogether(t, { owner, monsters: [fusions[0], beast], response: ash });
    assert.deepEqual(result.links, [hole, beast, fusions[0]]);
    assert.ok(result.zone(L.HAND, 1 - owner).includes(ash));
    assert.deepEqual(result.zone(L.HAND), [schism, owner ? 46986414 : 89631139]);
  });
}

test('recovery requires the precise trigger, controller, GY and activation description', () => {
  const ref = { code: fusions[0], location: L.GRAVE, position: 5, controller: 1, client_mode: 0,
    description: (BigInt(fusions[0]) << 20n) + 2n };
  const pick = (change = {}, timing = 127) => chooseNativeAIResponse({
    type: M.SELECT_CHAIN, player: 1, selects: [{ ...ref, ...change }], spe_count: timing, forced: false
  }, { chain: [] }).index;
  assert.equal(pick(), 0);
  assert.equal(pick({}, 1), null);
  for (const change of [{ location: L.REMOVED }, { controller: 0 }, { position: 8 },
    { description: ref.description - 1n }, { client_mode: 1 }, { overlay_sequence: 0 }]) assert.equal(pick(change), null);
});

test('no target redirection for another hint, controller, source, zone or count', () => {
  const ref = { controller: 1, location: L.GRAVE, sequence: 0, position: 1 };
  const link = { ...ref, code: fusions[1], triggering_controller: 1, triggering_location: L.GRAVE,
    description: BigInt(fusions[1]) << 20n };
  const pick = (change = {}, hint = 506n, max = 1) => recoveryTarget({
    player: 1, min: 1, max, selects: [ref, { ...ref, sequence: 1 }]
  }, { selectionHint: hint, chain: [link, { ...link, ...change }], graveTargets: [[ref], []] });
  assert.deepEqual(pick(), [1]);
  assert.equal(pick({}, 502n), null);
  assert.equal(pick({}, 506n, 2), null);
  assert.equal(pick({ location: L.MZONE }), null);
  assert.equal(pick({ triggering_controller: 0 }), null);
  assert.equal(pick({ description: 0n }), null);
});
