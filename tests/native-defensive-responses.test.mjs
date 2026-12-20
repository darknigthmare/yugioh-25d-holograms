import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { chooseNativeAIResponse, resolveNativeDuelPrompt, translateNativePrompt, validateNativeDuelResponse }
  from '../src/core/native/NativeDuelDecisions.js';
import { NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeTCGRuleProfile.js';

const { resources, coreModule: C, initializer } = await loadNativeAuditInputs();
const core = await C.default({ ...initializer, sync: true });
const M = C.OcgMessageType, R = C.OcgResponseType, I = C.SelectIdleCMDAction, B = C.SelectBattleCMDAction;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };

// Use the pinned card scripts unchanged, with all placements before Start.
async function session(t, cards, ai = 1, startingLP = 8000) {
  const runtime = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: { ...team, startingLP } });
  const messages = [];
  t.after(() => {
    try {
      assert.equal(runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.deepEqual(runtime.errors, []);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
    } finally { runtime.close(); }
  });
  for (const [code, controller, location, sequence = 0, position = [4, 16].includes(location) ? 1 : 8]
    of [...cards, [89631139, 0, 1], [46986414, 1, 1]]) {
    runtime.addCard({ code, controller, location, sequence, position });
  }
  runtime.start();
  const untilCommand = async (choose = () => undefined) => {
    for (let step = 0; step < 64; step++) {
      const batch = runtime.advance();
      messages.push(...batch.messages);
      const prompt = batch.prompt;
      assert.ok(prompt, JSON.stringify(runtime.errors));
      if (prompt.type === M.SELECT_IDLECMD || prompt.type === M.SELECT_BATTLECMD) return prompt;
      const response = await resolveNativeDuelPrompt({ prompt, runtime, metadata: resources.metadata,
        side: prompt.player === ai ? 'opponent' : 'player', onDecision(request) {
          const answer = choose(request, prompt);
          if (answer !== undefined) return answer;
          if (prompt.type === M.SELECT_CHAIN) return prompt.forced ? 0 : null;
          if (prompt.type === M.SELECT_UNSELECT_CARD) return prompt.can_finish ? null : 0;
          if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
          return request.choices[0].value;
        } });
      assert.ok(response, 'Missing response for ' + M[prompt.type]);
      runtime.respond(response);
    }
    assert.fail('No command after 64 decisions');
  };
  return {
    runtime, messages,
    zone(controller, location) {
      return runtime.queryLocation({ controller, location, flags: C.OcgQueryFlags.CODE }).filter(Boolean).map(c => c.code);
    },
    async setTrap(code) {
      const command = await untilCommand();
      const index = command.spell_sets.findIndex(ref => ref.code === code);
      assert.ok(index >= 0);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_SPELL_SET, index });
      return untilCommand();
    },
    async procedure(code, flip = false, choose) {
      const command = await untilCommand();
      const offered = flip ? command.pos_changes : command.special_summons;
      const index = offered.findIndex(ref => ref.code === code);
      assert.ok(index >= 0, 'No offered procedure for ' + code);
      runtime.respond({ type: R.SELECT_IDLECMD, action: flip ? I.SELECT_POS_CHANGE : I.SELECT_SPECIAL_SUMMON, index });
      return untilCommand(choose);
    },
    async summon(code, choose) {
      const command = await untilCommand();
      const index = command.summons.findIndex(ref => ref.code === code);
      assert.ok(index >= 0, 'No Normal Summon for ' + code);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_SUMMON, index });
      return untilCommand(choose);
    },
    async activate(code, choose) {
      const command = await untilCommand();
      const index = command.activates.findIndex(ref => ref.code === code);
      assert.ok(index >= 0, 'No activation for ' + code);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
      return untilCommand(choose);
    },
    async endTurn(choose) {
      const command = await untilCommand(choose);
      assert.ok(command.to_ep);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: null });
      return untilCommand(choose);
    },
    async attack(choose) {
      assert.equal((await untilCommand()).player, 0);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: null });
      assert.equal((await untilCommand()).player, 1);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.TO_BP, index: null });
      assert.equal((await untilCommand()).attacks[0].code, 97590747);
      runtime.respond({ type: R.SELECT_BATTLECMD, action: B.SELECT_BATTLE, index: 0 });
      return untilCommand(choose);
    }
  };
}

const sixCards = [14558127, 97590747, 46986414, 70781052, 89631139, 91152256];
const hand = (...codes) => [...sixCards, ...codes].map(code => [code, 0, 2]);
const danger = [99745551, 43694650]; // Tsuchinoko and Jackalope

test('the AI discards two trigger monsters, orders both optional effects and resolves them last-in first-out', async t => {
  const s = await session(t, [...hand(...danger), [52350806, 0, 1]], 0);
  assert.equal((await s.endTurn()).player, 1);
  assert.deepEqual(s.zone(0, 2), sixCards);
  assert.deepEqual(s.zone(0, 16), [43694650]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), danger);
  assert.deepEqual(s.messages.filter(m => m.type === M.SPSUMMONING).map(m => m.code), [52350806, 99745551]);
});

for (const count of [0, 1, 2]) test('declining a simultaneous trigger group after ' + count + ' links applies to the remaining effects', async t => {
  const s = await session(t, [...hand(...danger), [52350806, 0, 1]]);
  let choices = 0;
  assert.equal((await s.endTurn((request, p) => {
    if (request.discard) {
      assert.deepEqual([request.minimum, request.maximum], [2, 2]);
      return ['6', '7'];
    }
    if (p.type !== M.SELECT_CHAIN || p.spe_count !== 0x7f) return;
    assert.equal(request.required, true, 'A generic dismissal cannot lose a group of triggers');
    assert.equal(p.forced, false);
    assert.equal(request.choices.at(-1).value, null);
    assert.match(request.choices.at(-1).label, choices ? /CET EFFET/ : /EFFETS RESTANTS/);
    if (choices++ >= count) return null;
    return p.selects.length - 1; // Deliberately reverse the order offered.
  })).player, 1);
  assert.equal(choices, Math.min(2, count + 1));
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [...danger].reverse().slice(0, count));
  assert.equal(s.zone(0, 4).length, count);
  assert.deepEqual(s.zone(0, 2), sixCards);
});

for (const [name, code, limit] of [
  ['Finite Cards', 48310593, 3], ['Enervating Mist', 26022485, 5], ['Infinite Cards', 94163677, 8]
]) test(name + ' controls how many of eight cards the player keeps at End Phase', async t => {
  const s = await session(t, [...hand(83011277, 76812113), [code, 1, 8, 0, 1]]);
  let discards = 0;
  assert.equal((await s.endTurn((request, p) => {
    if (p.type !== M.SELECT_CARD) return;
    assert.equal(request.discard, true);
    assert.equal(request.minimum, 8 - limit);
    assert.equal(request.maximum, 8 - limit);
    assert.equal(request.validateSelection(['0', '0']), false);
    assert.equal(request.validateSelection(null), false);
    discards++;
    return request.candidates.slice(limit).map(c => c.uid);
  })).player, 1);
  assert.equal(discards, limit < 8 ? 1 : 0);
  assert.equal(s.zone(0, 2).length, limit);
  assert.equal(s.zone(0, 16).length, 8 - limit);
});

test('a discard that adds a card reopens the hand limit decision after its chain', async t => {
  const s = await session(t, hand(79814787)); // The White Stone of Legend
  let discards = 0;
  await s.endTurn((request, p) => {
    if (p.type !== M.SELECT_CARD) return;
    if (!request.discard) {
      assert.equal(p.selects[0].location, 1);
      return ['0'];
    }
    assert.equal(request.candidates.length, 7);
    const id = discards++ ? 70781052 : 79814787;
    return [String(p.selects.findIndex(ref => ref.code === id))];
  });
  assert.equal(discards, 2);
  assert.deepEqual(s.zone(0, 16), [79814787, 70781052]);
  assert.equal(s.zone(0, 2).filter(id => id === 89631139).length, 2);
  assert.equal(s.zone(0, 2).length, 6);
});

test('an adjustment discard triggers Cerburrel and does not trigger Broww, which needs a card effect', async t => {
  const s = await session(t, hand(82888408, 79126789));
  await s.endTurn(request => request.discard ? ['6', '7'] : undefined);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [82888408]);
  assert.deepEqual(s.zone(0, 4), [82888408]);
  assert.deepEqual(s.zone(0, 16), [79126789]);
  assert.deepEqual(s.zone(0, 2), sixCards);
});

test('AI uses White Stone of Ancients in the End Phase even alongside a Quick-Play Spell', async t => {
  const s = await session(t, [[43898403, 0, 2], [71039903, 0, 2], [5318639, 0, 2],
    [94163677, 1, 8, 0, 1], [26022485, 1, 8, 1, 1], [44095762, 1, 8, 2]], 0);
  await s.activate(43898403);
  // Twin Twisters removes both public targets. A third Set card keeps
  // Typhoon available at the End Phase alongside the Stone trigger.
  assert.deepEqual(s.zone(1, 8), [44095762]);
  assert.deepEqual(s.zone(0, 16), [71039903, 43898403]);
  await s.endTurn();
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === 71039903)
    && m.selects.some(c => c.code === 5318639)));
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [43898403, 71039903]);
  assert.deepEqual(s.zone(0, 4), [89631139]);
  assert.deepEqual(s.zone(0, 2), [5318639]);
});

for (const option of [0, 1]) test('Break the Destiny skips Main Phase 1 and lets the next player choose phase ' + option, async t => {
  const s = await session(t, [[4008212, 0, 8], [17132130, 0, 4]], -1);
  await s.activate(4008212);
  let asked = 0;
  const command = await s.endTurn((request, p) => {
    if (p.type !== M.SELECT_OPTION) return;
    asked++;
    assert.equal(p.player, 1);
    assert.equal(request.title, 'CHOISIR LA PHASE');
    assert.deepEqual(request.choices.map(c => c.label), ['BATTLE PHASE', 'END PHASE']);
    assert.equal(translateNativePrompt(p).toResponse(81), null);
    return option;
  });
  assert.equal(asked, 1);
  assert.equal(command.type, option ? M.SELECT_IDLECMD : M.SELECT_BATTLECMD);
  assert.equal(command.player, option ? 0 : 1);
});

test('AI discard ranking never inspects another hand, handles duplicates and needs the current discard hint', async () => {
  const candidates = [14558127, ...danger, 99745551].map((code, sequence) => ({ code, location: 2, controller: 1, sequence }));
  const prompt = { type: M.SELECT_CARD, player: 1, min: 2, max: 2, selects: candidates };
  const pick = (player, id) => resolveNativeDuelPrompt({ prompt, runtime: { pendingPrompt: prompt, selectionHint: { player, id } } });
  assert.deepEqual((await pick(1, 501n)).indicies, [1, 2]);
  assert.deepEqual((await pick(0, 501n)).indicies, [0, 1]);
  assert.deepEqual((await pick(1, 504n)).indicies, [0, 1]);
  candidates[3] = { controller: 0, location: 2, get code() { throw Error('Hidden card'); } };
  assert.deepEqual((await pick(1, 501n)).indicies, [0, 1]);
});

for (const [name, response, action, cards, effect] of [
  ['Ash Blossom', 14558127, 81439173, [], M.CHAIN_DISABLED],
  ['Ghost Belle', 73642296, 83764718, [[97590747, 0, 16]], M.CHAIN_NEGATED],
  ['Skull Meister', 67750322, 53129443, [[26202165, 0, 4], [40640057, 0, 1]], M.CHAIN_DISABLED]
]) test(name + ' responds to the opposing effect and pays exactly one hand cost', async t => {
  const s = await session(t, [[action, 0, 2], [response, 1, 2], [5318639, 1, 8], ...cards]);
  await s.activate(action);
  assert.deepEqual(s.zone(1, 2), []);
  assert.deepEqual(s.zone(1, 16), [response]);
  assert.deepEqual(s.zone(1, 8), [5318639]);
  assert.deepEqual(s.zone(0, 2), []);
  assert.deepEqual(s.zone(0, 4), []);
  assert.equal(s.messages.filter(m => m.type === effect && m.chain_size === 1).length, 1);
  assert.equal(s.messages.filter(m => m.type === M.CHAINING && m.code === response && m.chain_size === 2).length, 1);
  if (response === 14558127) assert.deepEqual(s.zone(0, 1), [89631139]);
  if (response === 73642296) assert.ok(s.zone(0, 16).includes(97590747));
});

test('Ash Blossom never negates its own Foolish Burial, even when the core offers it', async t => {
  const s = await session(t, [[81439173, 0, 2], [14558127, 0, 2]], 0);
  await s.activate(81439173);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === 14558127)));
  assert.deepEqual(s.zone(0, 2), [14558127]);
  assert.ok(s.zone(0, 16).includes(89631139));
});

for (const [name, code, lp] of [
  ['Mirror Force', 44095762, 8000], ['Magic Cylinder', 62279055, 6200],
  ['Negate Attack', 14315573, 8000], ['Kuriboh', 40640057, 8000]
]) test(name + ' protects the AI in the opposing battle window', async t => {
  const cards = [[97590747, 1, 4], [code, 0, code === 40640057 ? 2 : 8]];
  if (code === 44095762) cards.push([62279055, 0, 8, 1], [14315573, 0, 8, 2]);
  const s = await session(t, cards, 0);
  await s.attack();
  assert.deepEqual(s.runtime.queryField().players.map(p => p.lp), [8000, lp]);
  assert.deepEqual(s.zone(0, 16), [code]);
  assert.deepEqual(s.zone(1, 16), code === 44095762 ? [97590747] : []);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [code]);
  if (code === 44095762) assert.deepEqual(s.zone(0, 8), [62279055, 14315573]);
});

test('Transmission Gear repeats a real draw, then removes the losing monster face-down', async t => {
  const s = await session(t, [[58297729, 0, 8], [97590747, 1, 4], [89631139, 0, 4]]);
  const bytes = [255, 1, 2]; // Reject biased tail, then Rock, then Paper.
  t.mock.method(globalThis.crypto, 'getRandomValues', array => {
    assert.equal(array.length, 1);
    assert.ok(bytes.length);
    array[0] = bytes.shift();
    return array;
  });
  await s.attack((request, prompt) => {
    if (prompt.type === M.SELECT_CHAIN && prompt.selects.some(c => c.code === 58297729)) return 0;
    if (prompt.type === M.ROCK_PAPER_SCISSORS) return request.choices.find(c => c.label === 'PIERRE').value;
  });
  assert.deepEqual(bytes, []);
  assert.deepEqual(s.messages.filter(m => m.type === M.HAND_RES).map(m => m.results), [[2, 2], [2, 3]]);
  assert.deepEqual(s.zone(1, 4), [97590747]);
  assert.deepEqual(s.zone(0, 32), [89631139]);
  assert.ok(s.messages.some(m => m.type === M.MOVE && m.to.location === 32 && m.to.position === C.OcgPosition.FACEDOWN));
});

test('Final Light displays both real payments and charges 2000 LP for two distinct targets', async t => {
  const s = await session(t, [[17956906, 0, 2], [2204038, 0, 16], [3026686, 0, 16]]);
  await s.activate(17956906, (r, p) => {
    if (p.type !== M.ANNOUNCE_NUMBER) return;
    assert.deepEqual(r.choices, [{ value: 0, label: '1 monstre · 1 000 LP' }, { value: 1, label: '2 monstres · 2 000 LP' }]);
    assert.equal(translateNativePrompt(p).toResponse(2000), null);
    return 1;
  });
  assert.deepEqual(s.messages.filter(m => m.type === M.PAY_LPCOST).map(m => m.amount), [2000]);
  assert.deepEqual(s.zone(0, 4).sort(), [2204038, 3026686]);
});

for (const [code, zone] of [[17078030, 8], [74139959, 4]]) {
  test('paying LP for ' + code + ' uses the chosen index and prompt-specific explanation', async t => {
    const s = await session(t, [[code, 0, zone]]);
    await s.activate(code, (r, p) => {
      if (p.type !== M.ANNOUNCE_NUMBER) return;
      assert.match(r.description, /LP payer.*ATK/);
      assert.equal(r.choices[1].label, '2000');
      return 1;
    });
    assert.equal(s.runtime.queryField().players[0].lp, 6000);
  });
}

test('Mixeroid pays half the LP before choosing a Fusion Level, then banishes that many Machines', async t => {
  const machines = [71340250, 70095154, 70095154, 70095154, 77585513, 77585513];
  const s = await session(t, [...machines.map(code => [code, 0, 16]), [16114248, 0, 64], [5368615, 0, 64]]);
  await s.activate(71340250, (r, p) => {
    if (p.type !== M.ANNOUNCE_NUMBER) return;
    assert.equal(s.runtime.queryField().players[0].lp, 4000);
    assert.match(r.description, /Niveau.*Fusion.*Mixeroid/);
    assert.deepEqual(r.choices.map(c => c.label), ['5', '6']);
    return 1;
  });
  assert.deepEqual(s.zone(0, 32).sort(), machines.sort());
  assert.deepEqual(s.zone(0, 4), [5368615]);
});

test('Mythical Institution spends the announced four counters on a matching Level 4 search', async t => {
  const s = await session(t, [[94599451, 0, 8, 0, 5], [34029630, 0, 8, 1], [34029630, 0, 8, 2],
    [70791313, 0, 1], [8034697, 0, 1]]);
  const decline = (_, p) => p.type === M.SELECT_EFFECTYN ? false : undefined;
  await s.activate(34029630, decline);
  await s.activate(34029630, decline);
  await s.activate(94599451, (r, p) => {
    if (p.type === M.ANNOUNCE_NUMBER) {
      assert.match(r.description, /Compteurs Magie.*Niveau/);
      assert.deepEqual(r.choices.map(c => c.label), ['4', '5']);
      return 0;
    }
    if (p.type === M.SELECT_COUNTER) {
      assert.equal(r.counter.total, 4);
      return [2, 2];
    }
    return decline(r, p);
  });
  assert.deepEqual(s.zone(0, 2), [70791313]);
  const flags = C.OcgQueryFlags.COUNTERS | C.OcgQueryFlags.CODE;
  const sources = s.runtime.queryLocation({ controller: 0, location: 8, flags }).filter(c => c?.code === 34029630);
  assert.deepEqual(sources.map(c => c.counters[1]), [1, 1]);
});

test('invalid options, chain indices, field masks and positions never reach a human or a policy', async () => {
  const fail = () => assert.fail('Invalid prompt reached a decision callback');
  for (const [invalid, answer] of [
    ...[[0n, , 3n], [], Array(256).fill(1n), ['1'], [1n << 64n], [-1n], [2 ** 54]].map(options =>
      [{ type: M.SELECT_OPTION, options }, { type: R.SELECT_OPTION, index: 0 }]),
    ...[Array(1), [null], [true], [[]], []].map(selects =>
      [{ type: M.SELECT_CHAIN, selects, forced: true }, { type: R.SELECT_CHAIN, index: 0 }]),
    [{ type: M.SELECT_CHAIN, selects: [{}], forced: 'false' }, { type: R.SELECT_CHAIN, index: 0 }],
    [{ type: M.SELECT_POSITION, positions: '5' }, { type: R.SELECT_POSITION, position: 1 }],
    [{ type: M.SELECT_POSITION, positions: 0x11 }, { type: R.SELECT_POSITION, position: 1 }],
    [{ type: M.SELECT_PLACE, field_mask: 0xffffffff, count: 0 }, { type: R.SELECT_PLACE, places: [] }],
    [{ type: M.SELECT_DISFIELD, field_mask: 0xfffffffe, count: 2 }, { type: R.SELECT_DISFIELD, places: [] }],
    [{ type: M.ROCK_PAPER_SCISSORS, player: 2 }, { type: R.ROCK_PAPER_SCISSORS, value: 2 }]
  ]) {
    const prompt = { player: 0, ...invalid };
    assert.equal(translateNativePrompt(prompt), null);
    assert.equal(validateNativeDuelResponse(prompt, answer), false);
    assert.equal(chooseNativeAIResponse(prompt), null);
    assert.equal(await resolveNativeDuelPrompt({ prompt, onDecision: fail }), null);
    assert.equal(await resolveNativeDuelPrompt({ prompt, side: 'opponent', legalAI: fail }), null);
  }
  const pass = { type: M.SELECT_CHAIN, player: 1, selects: [], forced: false };
  assert.deepEqual(chooseNativeAIResponse(pass), { type: R.SELECT_CHAIN, index: null });
});

test('the AI reads only its own offered responses and the last public controller', async () => {
  const secret = () => assert.fail('Private identity read');
  const hidden = { controller: 0, location: 2, position: 10, get code() { return secret(); } };
  const ash = { controller: 1, location: 2, position: 10, code: 14558127, description: 14558127n << 20n, client_mode: 0 };
  const prompt = { type: M.SELECT_CHAIN, player: 1, selects: [hidden, ash], forced: false };
  const chain = [{ triggering_controller: 0, get code() { return secret(); } }];
  const pass = { type: R.SELECT_CHAIN, index: null };
  assert.deepEqual(chooseNativeAIResponse(prompt), pass);
  assert.deepEqual(chooseNativeAIResponse(prompt, { chain: [] }), pass);
  for (const change of [{ client_mode: 1 }, { location: 16 }, { description: 0n }, { overlay_sequence: 0 }]) {
    assert.deepEqual(chooseNativeAIResponse({ ...prompt, selects: [{ ...ash, ...change }] }, { chain }), pass);
  }
  const runtime = { pendingPrompt: prompt, queryField: () => ({ chain }) };
  assert.deepEqual(await resolveNativeDuelPrompt({ prompt, runtime, legalAI: () => 99 }), { type: R.SELECT_CHAIN, index: 1 });
  assert.deepEqual(await resolveNativeDuelPrompt({ prompt, runtime, legalAI: () => null }), pass);
  assert.equal(await resolveNativeDuelPrompt({ prompt, runtime, legalAI() {
    runtime.pendingPrompt = null; return 1;
  } }), null);
});

test('a partial sort cannot turn into keep-order, and non-canonical payment indices are rejected', async () => {
  const prompt = { type: M.SORT_CARD, player: 0, cards: [{}, {}, {}] };
  const answer = await resolveNativeDuelPrompt({ prompt, onDecision({ sort }) {
    assert.equal(sort.canKeepOrder, sort.index === 0);
    return sort.index === 0 ? 2 : null;
  } });
  assert.equal(answer, null);
  const sum = translateNativePrompt({ type: M.SELECT_SUM, player: 0, amount: 4, min: 1, max: 1,
    select_max: 0, selects: [{ amount: 4 }] });
  assert.equal(sum.toResponse(['00']), null);
  assert.deepEqual(sum.toResponse(['0']), { type: R.SELECT_SUM, indicies: [0] });
});

test('a custom policy cannot substitute its own prompt kind or announce a code outside the offered catalogue', async () => {
  const prompt = { type: M.SELECT_POSITION, player: 1, positions: 5 };
  const result = await resolveNativeDuelPrompt({ prompt, runtime: { pendingPrompt: prompt },
    legalAI({ request }) {
      request.nativeKind = 'SELECT_CHAIN';
      throw Error('Unavailable policy');
    } });
  assert.deepEqual(result, { type: R.SELECT_POSITION, position: 1 });
  const declaration = { prompt: { type: M.ANNOUNCE_CARD, player: 1, opcodes: [1n] },
    metadata: new Map([[27, { name: 'Alpha' }], [29, { name: 'Gamma' }]]),
    isCardDeclarable: code => [27, 28, 29].includes(code) };
  for (const code of [28, 29]) {
    const response = await resolveNativeDuelPrompt({ ...declaration, legalAI({ request }) {
      request.choices[0].value = 28;
      return { type: R.ANNOUNCE_CARD, card: code };
    } });
    assert.deepEqual(response, { type: R.ANNOUNCE_CARD, card: code === 28 ? 27 : 29 });
  }
});

const chainCards = s => s.messages.filter(m => m.type === M.CHAINING).map(m => m.code);
const solvedLinks = s => s.messages.filter(m => m.type === M.CHAIN_SOLVED).map(m => m.chain_size);
const stratos = 40044918, avian = 21844576, sangan = 26202165;
const veiler = 97268402, impermanence = 10045474, darkHole = 53129443;
const stratosBoard = [[stratos, 0, 2], [sangan, 0, 4], [avian, 0, 1]];

for (const [name, card, zone] of [
  ['Effect Veiler', veiler, 2], ['alternate Veiler', 97268403, 2],
  ['Infinite Impermanence in hand', impermanence, 2], ['Set Infinite Impermanence', impermanence, 8]
]) test(name + ' negates Stratos at chain link 2 despite Sangan being target 0', async t => {
  const s = await session(t, [...stratosBoard, [card, 1, zone]]);
  await s.summon(stratos);
  const targets = s.messages.find(m => m.type === M.SELECT_CARD && m.player === 1);
  assert.deepEqual(targets.selects.map(c => c.code), [sangan, stratos]);
  assert.deepEqual(chainCards(s), [stratos, card]);
  assert.deepEqual(solvedLinks(s), [2, 1]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_DISABLED).map(m => m.chain_size), [1]);
  assert.equal(s.messages.some(m => m.type === M.CHAIN_NEGATED), false);
  assert.deepEqual(s.zone(1, 16), [card]);
  assert.deepEqual(s.zone(0, 2), []);
  assert.ok(s.zone(0, 1).includes(avian));
});

test('the same monster effect never consumes both the hand response and the Set Trap', async t => {
  const s = await session(t, [...stratosBoard, [veiler, 1, 2], [impermanence, 1, 8]]);
  await s.summon(stratos);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.length === 2
    && m.selects.some(c => c.code === veiler) && m.selects.some(c => c.code === impermanence)));
  assert.deepEqual(chainCards(s), [stratos, veiler]);
  assert.deepEqual(s.zone(1, 8), [impermanence]);
  assert.deepEqual(s.zone(1, 16), [veiler]);
});

test('the AI saves both monster responses against a Spell even with an available target', async t => {
  const upstart = 70368879;
  const s = await session(t, [[upstart, 0, 2], [sangan, 0, 4], [veiler, 1, 2], [impermanence, 1, 8]]);
  await s.activate(upstart);
  assert.deepEqual(chainCards(s), [upstart]);
  assert.deepEqual(s.zone(0, 2), [89631139]);
  assert.deepEqual(s.zone(1, 8), [impermanence]);
  assert.deepEqual(s.zone(1, 2), [veiler]);
});

for (const [defense, action, fixtures] of [
  [14558128, 81439173, []], [73642297, 83764718, [[97590747, 0, 16]]]
]) test('alternate hand trap ' + defense + ' retains its base script but pays with the physical card', async t => {
  const s = await session(t, [[action, 0, 2], [defense, 1, 2], ...fixtures]);
  await s.activate(action);
  assert.deepEqual(chainCards(s), [action, defense]);
  assert.deepEqual(s.zone(1, 16), [defense]);
  assert.deepEqual(s.zone(0, 4), []);
  assert.deepEqual(s.zone(0, 1), [89631139]);
});

const beast = 3717252, hedgehog = 4939890, falco = 37445295, squamata = 30328508;
for (const ash of [false, true]) test('simultaneous Shaddoll search and draw with Ash response ' + ash, async t => {
  const blossom = 14558127;
  const s = await session(t, [[darkHole, 0, 2], [beast, 1, 4], [hedgehog, 1, 4, 1],
    [falco, 1, 1], [squamata, 1, 1], ...(ash ? [[blossom, 0, 2]] : [])]);
  await s.activate(darkHole, (request, p) => {
    if (p.type === M.SELECT_CHAIN && p.selects.some(c => c.code === blossom)) return 0;
  });
  assert.deepEqual(s.messages.filter(m => m.type === M.SELECT_CHAIN && m.spe_count === 127)
    .map(m => m.selects.map(c => c.code)), [[beast, hedgehog], [hedgehog]]);
  assert.deepEqual(chainCards(s), [darkHole, beast, hedgehog, ...(ash ? [blossom] : [])]);
  assert.deepEqual(solvedLinks(s), ash ? [1, 3, 2, 1] : [1, 2, 1]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_DISABLED).map(m => m.chain_size), ash ? [2] : []);
  assert.equal(s.zone(1, 2).length, ash ? 1 : 2);
  assert.equal(s.zone(1, 2).includes(squamata), !ash);
  assert.ok(s.zone(1, 2).includes(46986414));
});

test('Cir revives Graff before Graff recruits Scarm from the Deck', async t => {
  const graff = 20758643, cir = 57143342, scarm = 84764038;
  const s = await session(t, [[darkHole, 0, 2], [graff, 1, 4], [cir, 1, 4, 1], [scarm, 1, 1]]);
  await s.activate(darkHole);
  assert.deepEqual(chainCards(s), [darkHole, graff, cir]);
  assert.deepEqual(s.messages.filter(m => m.type === M.SPSUMMONING).map(m => m.code), [graff, scarm]);
  assert.deepEqual(s.zone(1, 4), [graff, scarm]);
  assert.deepEqual(s.zone(1, 16), [cir]);
});

test('Collapserpent and Wyverburster both search after simultaneous destruction', async t => {
  const black = 61901281, white = 99234526;
  const s = await session(t, [[darkHole, 0, 2], [black, 1, 4], [white, 1, 4, 1], [black, 1, 1], [white, 1, 1]]);
  await s.activate(darkHole);
  assert.deepEqual(chainCards(s), [darkHole, black, white]);
  assert.deepEqual(s.zone(1, 2), [black, white]);
  assert.deepEqual(s.zone(1, 16), [black, white]);
});

test('Falco returns face-down before Shadow Mist adds a HERO', async t => {
  const mist = 50720316;
  const s = await session(t, [[darkHole, 0, 2], [mist, 1, 4], [falco, 1, 4, 1], [avian, 1, 1]]);
  await s.activate(darkHole);
  assert.deepEqual(chainCards(s), [darkHole, mist, falco]);
  assert.deepEqual(s.zone(1, 4), [falco]);
  const summon = s.messages.find(m => m.type === M.SPSUMMONING && m.controller === 1);
  assert.equal(summon.position, C.OcgPosition.FACEDOWN_DEFENSE);
  assert.equal(summon.code, 0, 'A face-down Summon must not disclose the card in its public message');
  assert.deepEqual(s.zone(1, 2), [avian]);
});

test('Dogman and Tsuchinoko respond to Card Destruction and the ATK penalty expires at turn end', async t => {
  const dogman = 26302107, snake = 99745551, destruction = 72892473;
  const s = await session(t, [[destruction, 0, 2], [stratos, 0, 4], [dogman, 1, 2], [snake, 1, 2], [avian, 1, 1]]);
  const attack = () => s.runtime.queryLocation({ controller: 0, location: 4,
    flags: C.OcgQueryFlags.ATTACK })[0].attack;
  await s.activate(destruction);
  assert.deepEqual(chainCards(s), [destruction, dogman, snake]);
  assert.deepEqual(solvedLinks(s), [1, 2, 1]);
  assert.deepEqual(s.zone(1, 4), [snake]);
  assert.deepEqual(s.zone(1, 16), [dogman]);
  assert.equal(attack(), 800);
  await s.endTurn();
  assert.equal(attack(), 1800);
});

test('an off-field cost, concealed monster, granted effect or friendly link cannot bait the AI', () => {
  const ref = { code: veiler, controller: 1, location: 2, client_mode: 0,
    position: 10, description: BigInt(veiler) << 20n };
  const hidden = () => assert.fail('Opponent identity lookup');
  const link = { controller: 0, location: 4, sequence: 2, position: 1, triggering_controller: 0,
    triggering_location: 4, triggering_sequence: 2, get code() { return hidden(); } };
  const pick = (change, offer = ref) => chooseNativeAIResponse({ type: M.SELECT_CHAIN,
    player: 1, forced: false, selects: [offer] }, { chain: [Object.assign(Object.create(link), change)] });
  const pass = { type: R.SELECT_CHAIN, index: null };
  assert.deepEqual(pick({}), { type: R.SELECT_CHAIN, index: 0 });
  for (const change of [{ location: 16 }, { triggering_location: 2 }, { triggering_controller: 1 },
    { controller: 1 }, { sequence: 1 }, { position: 8 }, { overlay_sequence: 0 }]) {
    assert.deepEqual(pick(change), pass);
  }
  for (const change of [{ client_mode: 1 }, { description: ref.description + 1n }, { location: 16 }]) {
    assert.deepEqual(pick({}, { ...ref, ...change }), pass);
  }
});

test('only a matching selection hint and an offered slot can direct the negation target', () => {
  const target = { controller: 0, location: 4, sequence: 1, position: 1,
    triggering_controller: 0, triggering_location: 4, triggering_sequence: 1 };
  const response = { controller: 1, code: veiler, location: 16,
    triggering_controller: 1, triggering_location: 2, description: BigInt(veiler) << 20n };
  const candidates = [{ controller: 0, location: 4, sequence: 0, position: 1, code: sangan },
    { controller: 0, location: 4, sequence: 1, position: 1, code: stratos }];
  const choose = (selectionHint, change, selects = candidates) => chooseNativeAIResponse({
    type: M.SELECT_CARD, player: 1, min: 1, max: 1, selects
  }, { selectionHint, chain: [target, { ...response, ...change }] }).indicies;
  assert.deepEqual(choose(514n), [1]);
  assert.deepEqual(choose(575n), [0]);
  assert.deepEqual(choose(514n, { code: sangan }), [0]);
  assert.deepEqual(choose(514n, { description: 0n }), [0]);
  assert.deepEqual(choose(514n, {}, candidates.slice(0, 1)), [0]);
  assert.deepEqual(choose(514n, {}, [candidates[0], { ...candidates[1], position: 8 }]), [0]);
});

test('simultaneous triggers are keyed to the exact script, location and effect', () => {
  const ref = { controller: 1, code: beast, location: 16, client_mode: 0,
    description: (BigInt(beast) << 20n) + 1n };
  const pick = change => chooseNativeAIResponse({ type: M.SELECT_CHAIN, player: 1,
    forced: false, spe_count: 127, selects: [{ ...ref, ...change }] }, { chain: [] }).index;
  assert.equal(pick({}), 0);
  assert.equal(pick({ description: BigInt(beast) << 20n }), null);
  for (const location of [2, 4, 8, 32]) assert.equal(pick({ location }), null);
  assert.equal(pick({ controller: 0 }), null);
});

test('a duplicate alternate illustration shares the discard rank of its name and never changes the encoded index', () => {
  const cards = [43316238, 43316239, 99745551, 97268403, 10045474, 23635815];
  const selects = cards.map((code, sequence) => ({ controller: 1, location: 2, sequence, code }));
  const discard = n => chooseNativeAIResponse({ type: M.SELECT_CARD, player: 1, min: n, max: n, selects },
    { selectionHint: 501n, cardReader: code => resources.cards.get(code) }).indicies;
  assert.deepEqual(discard(2), [0, 2]);
  assert.deepEqual(discard(4), [0, 1, 2, 5]);
});

const crow = 24508238, called = 24224830, reborn = 83764718, blue = 89631139, dark = 46986414;
const mst = 5318639, cosmic = 8267140, twisters = 43898403;
const graveInteractions = [
  ['Monster Reborn', reborn, 2, crow],
  ['alternate Monster Reborn', 83764719, 2, called],
  ['Call of the Haunted', 97077563, 8, crow],
  ['alternate Call of the Haunted', 97077564, 8, 24224831],
  ['Back to the Front', 59919307, 8, crow],
  ['Back to the Front', 59919307, 8, called]
];

for (const [name, effect, zone, defense] of graveInteractions) {
  test(name + ' loses precisely its declared target to ' + defense + ' without activation negation', async t => {
    const s = await session(t, [[effect, 0, zone], [blue, 0, 16], [dark, 0, 16], [defense, 1, defense === crow ? 2 : 8]]);
    await s.activate(effect, (request, prompt) => {
      if (prompt.type === M.SELECT_CARD) {
        assert.deepEqual(prompt.selects.map(c => c.code), [dark, blue]);
        return ['1'];
      }
    });
    assert.deepEqual(chainCards(s), [effect, defense]);
    assert.deepEqual(solvedLinks(s), [2, 1]);
    const offered = s.messages.find(m => m.type === M.SELECT_CARD && m.player === 1);
    assert.deepEqual(offered.selects.map(c => c.code), [dark, blue]);
    assert.deepEqual(s.messages.filter(m => m.type === M.BECOME_TARGET)
      .flatMap(m => m.cards.map(c => c.sequence)), [0, 0]);
    assert.deepEqual(s.zone(0, 32), [blue]);
    assert.ok(s.zone(0, 16).includes(dark));
    assert.deepEqual(s.zone(0, 4), []);
    assert.deepEqual(s.zone(1, 16), [defense]);
    assert.ok(!s.messages.some(m => m.type === M.CHAIN_DISABLED || m.type === M.CHAIN_NEGATED));
    assert.deepEqual(s.runtime.graveTargets, []);
  });
}

test('Crow is held when Reborn targets the AI graveyard despite an opposing decoy', async t => {
  const s = await session(t, [[reborn, 0, 2], [dark, 0, 16], [blue, 1, 16], [crow, 1, 2]]);
  await s.activate(reborn, (request, p) => {
    if (p.type === M.SELECT_CARD) return [String(p.selects.findIndex(c => c.controller === 1))];
  });
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === crow)));
  assert.deepEqual(chainCards(s), [reborn]);
  assert.deepEqual(s.zone(1, 2), [crow]);
  assert.deepEqual(s.zone(0, 4), [blue]);
  assert.ok(s.zone(0, 16).includes(dark));
});

for (const defense of [called, crow]) test('Sangan GY search with response ' + defense, async t => {
  const s = await session(t, [[darkHole, 0, 2], [sangan, 0, 4], [40640057, 0, 1],
    [blue, 0, 16], [defense, 1, defense === crow ? 2 : 8]]);
  await s.activate(darkHole);
  assert.deepEqual(chainCards(s), defense === called ? [darkHole, sangan, called] : [darkHole, sangan]);
  assert.deepEqual(s.zone(0, 2), defense === called ? [] : [40640057]);
  assert.deepEqual(s.zone(0, 32), defense === called ? [sangan] : []);
  assert.deepEqual(s.zone(1, 2), defense === called ? [] : [crow]);
  assert.equal(s.messages.some(m => m.type === M.CHAIN_DISABLED), defense === called);
});

test('Crow stops Falco from reviving itself without negating its GY trigger', async t => {
  const s = await session(t, [[darkHole, 0, 2], [falco, 0, 4], [blue, 0, 16], [crow, 1, 2]]);
  await s.activate(darkHole);
  assert.deepEqual(chainCards(s), [darkHole, falco, crow]);
  assert.deepEqual(s.zone(0, 32), [falco]);
  assert.deepEqual(s.zone(0, 4), []);
  assert.ok(s.zone(0, 16).includes(blue));
  assert.ok(!s.messages.some(m => m.type === M.CHAIN_DISABLED || m.type === M.CHAIN_NEGATED));
});

test('Called by the Grave counters Ash as link 3 while Foolish Burial still sends its monster', async t => {
  const ash = 14558127, foolish = 81439173;
  const s = await session(t, [[foolish, 0, 2], [called, 0, 2], [ash, 1, 2], [dark, 1, 16]], 0);
  await s.activate(foolish, (request, p) => {
    if (p.type === M.SELECT_CHAIN && p.selects.some(c => c.code === ash)) return 0;
  });
  assert.deepEqual(chainCards(s), [foolish, ash, called]);
  assert.deepEqual(solvedLinks(s), [3, 2, 1]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_DISABLED).map(m => m.chain_size), [2]);
  assert.deepEqual(s.zone(1, 32), [ash]);
  assert.deepEqual(s.zone(1, 16), [dark]);
  assert.ok(s.zone(0, 16).includes(blue));
});

const stadium = 12931061, midfielder = 72491806, mirror = 44095762;
for (const removal of [mst, cosmic, twisters]) test('Field removal ' + removal + ' pays once and protects the friendly Set card', async t => {
  const s = await session(t, [[stadium, 0, 2], [midfielder, 0, 1], [mirror, 0, 8],
    [mirror, 1, 8], [removal, 1, 8, 1], [dark, 1, 2]]);
  await s.activate(stadium);
  assert.deepEqual(chainCards(s), [stadium, removal]);
  assert.deepEqual(solvedLinks(s), [2, 1]);
  assert.deepEqual(s.zone(0, 2), []);
  assert.ok(s.zone(0, 1).includes(midfielder));
  assert.ok(s.zone(0, removal === cosmic ? 32 : 16).includes(stadium));
  assert.deepEqual(s.zone(1, 8), [mirror]);
  assert.deepEqual(s.zone(0, 8), removal === twisters ? [] : [mirror]);
  assert.deepEqual(s.zone(1, 2), removal === twisters ? [] : [dark]);
  assert.equal(s.runtime.queryField().players[1].lp, removal === cosmic ? 7000 : 8000);
  assert.ok(!s.messages.some(m => m.type === M.CHAIN_NEGATED || m.type === M.CHAIN_DISABLED));
});

test('Twin Twisters pays a beneficial discard without spending its spare target on a friendly card', async t => {
  const cerburrel = 82888408;
  const s = await session(t, [[stadium, 0, 2], [midfielder, 0, 1], [mirror, 1, 8],
    [twisters, 1, 8, 1], [veiler, 1, 2], [cerburrel, 1, 2]]);
  await s.activate(stadium);
  assert.deepEqual(chainCards(s), [stadium, twisters, cerburrel]);
  assert.deepEqual(s.zone(1, 4), [cerburrel]);
  assert.deepEqual(s.zone(1, 8), [mirror]);
  assert.deepEqual(s.zone(1, 2), [veiler]);
  assert.deepEqual(s.zone(0, 16), [stadium]);
  assert.equal(s.messages.filter(m => m.type === M.BECOME_TARGET).length, 1);
});

for (const [name, effect, extras] of [
  ['Continuous Trap', 97077563, [[blue, 0, 16]]],
  ['Equip Spell', 40619825, [[blue, 0, 4]]]
]) test('MST destroys the activating ' + name + ' instead of another face-up card', async t => {
  const s = await session(t, [[effect, 0, effect === 97077563 ? 8 : 2], ...extras,
    [94163677, 0, 8, 1, 1], [mst, 1, 8]]);
  await s.activate(effect);
  assert.deepEqual(chainCards(s), [effect, mst]);
  assert.deepEqual(s.zone(0, 8), [94163677]);
  assert.ok(s.zone(0, 16).includes(effect));
  assert.deepEqual(s.zone(0, 4), effect === 97077563 ? [] : [blue]);
});

for (const removal of [mst, cosmic, twisters]) test('do not spend ' + removal + ' on Upstart Goblin', async t => {
  const upstart = 70368879;
  const s = await session(t, [[upstart, 0, 2], [removal, 1, 8], [dark, 1, 2]]);
  await s.activate(upstart);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(c => c.code === removal)));
  assert.deepEqual(chainCards(s), [upstart]);
  assert.deepEqual(s.zone(1, 8), [removal]);
  assert.deepEqual(s.zone(1, 2), [dark]);
  assert.deepEqual(s.zone(0, 2), [blue]);
  assert.equal(s.runtime.queryField().players[1].lp, 9000);
});

test('an opponent’s concealed target and a stale GY target cannot reveal a name or authorize a response', async () => {
  const hidden = () => assert.fail('Hidden identity lookup');
  const source = { triggering_controller: 0, triggering_location: 8, triggering_sequence: 0,
    controller: 0, location: 8, sequence: 0, position: 10, get code() { return hidden(); } };
  const ref = { controller: 1, location: 8, sequence: 1, position: 10,
    code: mst, description: BigInt(mst) << 20n, client_mode: 0 };
  const chain = { type: M.SELECT_CHAIN, player: 1, forced: false, selects: [ref] };
  const reader = code => resources.cards.get(code);
  const pass = { type: R.SELECT_CHAIN, index: null };
  assert.deepEqual(chooseNativeAIResponse(chain, { chain: [source], cardReader: reader }), pass);
  const select = { type: M.SELECT_CARD, player: 1, min: 1, max: 1, selects: [ref, source] };
  const own = { ...ref, position: 5, triggering_controller: 1, triggering_location: 8 };
  assert.deepEqual(chooseNativeAIResponse(select, { chain: [own], cardReader: reader, selectionHint: 502n }),
    { type: R.SELECT_CARD, indicies: [1] });
  const gravePrompt = { ...chain, selects: [{ ...ref, location: 2, code: crow, description: BigInt(crow) << 20n }] };
  const revival = { code: reborn, controller: 0, triggering_controller: 0, triggering_location: 8, location: 8, position: 5 };
  const graveTargets = [[{ controller: 0, location: 16, sequence: 0 }]];
  assert.deepEqual(chooseNativeAIResponse(gravePrompt, { chain: [revival, revival], graveTargets, cardReader: reader }), pass);
  const runtime = { pendingPrompt: gravePrompt, graveTargets, queryField: () => ({ chain: [revival] }) };
  assert.deepEqual(await resolveNativeDuelPrompt({ runtime, prompt: gravePrompt, cardReader: reader }),
    { type: R.SELECT_CHAIN, index: 0 });
  assert.deepEqual(await resolveNativeDuelPrompt({ runtime, prompt: gravePrompt, cardReader: reader,
    legalAI: () => null }), pass);
});

for (const [name, counter, lp, discard] of [
  ['Solemn Judgment', 41420027, 4000, false], ['Magic Jammer', 77414722, 8000, true],
  ['Magic Drain', 59344077, 8000, false], ['Baronne de Fleur', 84815190, 8000, false]
]) test(name + ' negates an opposing Spell activation using its real cost', async t => {
  const s = await session(t, [[81439173, 0, 2], [counter, 1, counter === 84815190 ? 4 : 8], [89631139, 1, 2]]);
  await s.activate(81439173);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [81439173, counter]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_NEGATED).map(m => m.chain_size), [1]);
  assert.deepEqual(s.zone(0, 1), [89631139]);
  assert.deepEqual(s.zone(1, 2), discard ? [] : [89631139]);
  assert.equal(s.runtime.queryField().players[1].lp, lp);
});

for (const [counter, lp] of [[40605147, 6500], [49010598, 8000]]) {
  test('link 3 ' + counter + ' protects Foolish Burial from Ash while preserving her paid cost', async t => {
    const s = await session(t, [[81439173, 0, 2], [counter, 0, 8], [97590747, 0, 2], [14558127, 1, 2]], 0);
    await s.activate(81439173, (request, p) => {
      if (p.type === M.SELECT_CHAIN && p.selects.some(ref => ref.code === 14558127)) return 0;
    });
    assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [81439173, 14558127, counter]);
    assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_NEGATED).map(m => m.chain_size), [2]);
    assert.deepEqual(s.zone(1, 16), [14558127]);
    assert.ok(s.zone(0, 16).includes(89631139));
    assert.equal(s.zone(0, 16).includes(97590747), counter === 49010598);
    assert.equal(s.runtime.queryField().players[0].lp, lp);
  });
}

for (const [name, counter, lp] of [
  ['Seven Tools', 3819470, 7000], ['Wiretap', 34507039, 8000]
]) test(name + ' counters Mirror Force and the attack continues after resolution', async t => {
  const s = await session(t, [[44095762, 0, 8], [97590747, 1, 4], [counter, 1, 8]]);
  await s.attack((request, p) => {
    if (p.type === M.SELECT_CHAIN && p.selects.some(ref => ref.code === 44095762)) return 0;
  });
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [44095762, counter]);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAIN_NEGATED).map(m => m.chain_size), [1]);
  assert.ok(s.zone(0, counter === 34507039 ? 1 : 16).includes(44095762));
  assert.deepEqual(s.runtime.queryField().players.map(p => p.lp), [6200, lp]);
});

test('Solemn Warning uses its fixed cost ahead of Judgment to stop Monster Reborn', async t => {
  const s = await session(t, [[83764718, 0, 2], [97590747, 0, 16], [41420027, 1, 8], [84749824, 1, 8, 1]]);
  await s.activate(83764718);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [83764718, 84749824]);
  assert.deepEqual(s.zone(1, 8), [41420027]);
  assert.deepEqual(s.zone(0, 4), []);
  assert.equal(s.runtime.queryField().players[1].lp, 6000);
});

test('the AI passes on Judgment against its own Spell even when the counter is offered', async t => {
  const s = await session(t, [[81439173, 0, 2], [41420027, 0, 8]], 0);
  await s.activate(81439173);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects.some(ref => ref.code === 41420027)));
  assert.ok(s.zone(0, 16).includes(89631139));
  assert.deepEqual(s.zone(0, 8), [41420027]);
  assert.equal(s.runtime.queryField().players[0].lp, 8000);
});

test('Swift Scarecrow ends the Battle Phase and preserves Kuriboh', async t => {
  const s = await session(t, [[18964575, 0, 2], [40640057, 0, 2], [97590747, 1, 4]], 0);
  const prompt = await s.attack();
  assert.equal(prompt.type, M.SELECT_IDLECMD);
  assert.deepEqual(s.messages.filter(m => m.type === M.CHAINING).map(m => m.code), [18964575]);
  assert.deepEqual(s.zone(0, 2), [40640057]);
  assert.deepEqual(s.zone(0, 16), [18964575]);
  assert.equal(s.runtime.queryField().players[0].lp, 8000);
});

// These are the actual zero-hint "would be Summoned" windows. Neither
// selecting materials nor a later successful summon should spend a response.
const jinn = 97590747, judgment = 41420027, warning = 84749824, strike = 40605147;
const linkSpider = 98978921, blackHorn = 50323155;
const trap = (code, sequence = 0, player = 1) => [code, player, 8, sequence];
const opponentLP = s => s.runtime.queryField().players[1].lp;
const procedureNegated = (s, announced, success, counter) => {
  const opening = s.messages.findIndex(m => m.type === announced);
  assert.ok(opening >= 0);
  const window = s.messages.slice(opening + 1).find(m => m.type === M.SELECT_CHAIN && m.player === 1);
  assert.ok(window?.selects.some(ref => ref.code === counter));
  assert.deepEqual([window.hint_timing, window.hint_timing_other], [0, 0]);
  assert.deepEqual(chainCards(s), [counter]);
  assert.equal(s.messages.some(m => m.type === success || m.type === M.CHAIN_NEGATED), false);
  assert.equal(s.runtime.summonAttempt, null);
};

for (const [name, counter, lp, extras = [], destination = 16] of [
  ['Judgment', judgment, 4000], ['Warning', warning, 6000], ['Scolding', 92512625, 5000],
  ['Chaos Trap Hole', 11593137, 6000, [], 32], ['Forced Back', 43340443, 8000, [], 2],
  ['The Selection', 30888983, 7000, [[jinn, 1, 4]]],
  ['Saber Hole', 44901281, 8000, [[90508760, 1, 4]]],
  ["Champion's Vigilance", 82382815, 8000, [[89631139, 1, 4]]],
  ['Dark World Punishment', 3167439, 8000, [[jinn, 1, 2]]],
  ['Drytron Meteor Shower', 84965420, 8000, [[69815951, 1, 4]], 1]
]) test(name + ' negates a Normal Summon before success and uses its native destination', async t => {
  const s = await session(t, [[jinn, 0, 2], trap(counter), ...extras]);
  await s.summon(jinn);
  procedureNegated(s, M.SUMMONING, M.SUMMONED, counter);
  assert.ok(s.zone(0, destination).includes(jinn));
  assert.deepEqual(s.zone(0, 4), []);
  assert.equal(opponentLP(s), lp);
  assert.ok(s.zone(1, 16).includes(counter));
  if (counter === 3167439) assert.ok(s.zone(1, 16).includes(jinn));
});

for (const [name, counter, lp] of [['Thunder King Rai-Oh', 71564252, 8000], ['Black Horn', blackHorn, 8000],
  ['Solemn Strike', strike, 6500], ['Koa’ki Meiru Overload', 14309486, 8000],
  ['T.G. Halberd Cannon', 97836203, 8000]]) {
  test(name + ' negates a Link Summon and its material stays spent', async t => {
    const monster = ![strike, blackHorn].includes(counter);
    const s = await session(t, [[jinn, 0, 4], [linkSpider, 0, 64], monster ? [counter, 1, 4] : trap(counter)]);
    await s.procedure(linkSpider);
    procedureNegated(s, M.SPSUMMONING, M.SPSUMMONED, counter);
    assert.deepEqual(s.zone(0, 16), [jinn, linkSpider]);
    assert.deepEqual(s.zone(0, 4), []);
    assert.deepEqual(s.zone(1, counter === 97836203 ? 4 : 16), [counter]);
    assert.equal(opponentLP(s), lp);
  });
}

test('Flip Summon passes through the summoner before the opposing Forced Back takes priority', async t => {
  const s = await session(t, [[jinn, 0, 4, 0, 8], trap(judgment, 0, 0), trap(43340443)]);
  await s.procedure(jinn, true);
  procedureNegated(s, M.FLIPSUMMONING, M.FLIPSUMMONED, 43340443);
  assert.deepEqual(s.zone(0, 2), [jinn]);
  assert.deepEqual(s.zone(0, 8), [judgment]);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.player === 0 && m.selects[0]?.code === judgment));
});

test('the AI declines its own Normal Summon negation and respects the success window', async t => {
  const s = await session(t, [[jinn, 0, 2], trap(warning, 0, 0)], 0);
  await s.summon(jinn);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects[0]?.code === warning));
  assert.ok(s.messages.some(m => m.type === M.SUMMONED));
  assert.deepEqual(chainCards(s), []);
  assert.deepEqual(s.zone(0, 4), [jinn]);
  assert.deepEqual(s.zone(0, 8), [warning]);
  assert.equal(s.runtime.summonAttempt, null);
});

test('Gameciel is summoned by the opponent onto the AI field and its Tribute stays paid', async t => {
  const kaiju = 55063751;
  const s = await session(t, [[kaiju, 0, 2], [jinn, 1, 4], trap(blackHorn)]);
  await s.procedure(kaiju);
  procedureNegated(s, M.SPSUMMONING, M.SPSUMMONED, blackHorn);
  assert.equal(s.messages.find(m => m.type === M.SPSUMMONING).controller, 1);
  assert.deepEqual(s.zone(1, 4), []);
  assert.deepEqual(s.zone(0, 16), [kaiju]);
  assert.deepEqual(s.zone(1, 16), [jinn, blackHorn]);
});

for (const [lp, result] of [[8000, strike], [3001, judgment], [1500, judgment]]) {
  test('Synchro Summon negation chooses the lowest LP cost at ' + lp + ' and preserves other counters', async t => {
    const s = await session(t, [[63977008, 0, 4], [70095154, 0, 4, 1], [44508094, 0, 64],
      trap(judgment), trap(warning, 1), trap(strike, 2)], 1, lp);
    await s.procedure(44508094);
    procedureNegated(s, M.SPSUMMONING, M.SPSUMMONED, result);
    assert.deepEqual(s.zone(0, 16).sort(), [44508094, 63977008, 70095154]);
    assert.deepEqual(s.zone(1, 8), [judgment, warning, strike].filter(code => code !== result));
    assert.equal(opponentLP(s), result === strike ? lp - 1500 : Math.ceil(lp / 2));
  });
}

test('the AI does not pay its last 1500 LP on Strike and allows the Xyz procedure to finish', async t => {
  const s = await session(t, [[jinn, 0, 4], [76812113, 0, 4, 1], [84013237, 0, 64], trap(strike)], 1, 1500);
  await s.procedure(84013237);
  assert.ok(s.messages.some(m => m.type === M.SELECT_CHAIN && m.selects[0]?.code === strike));
  assert.ok(s.messages.some(m => m.type === M.SPSUMMONED));
  assert.deepEqual(chainCards(s), []);
  assert.deepEqual(s.zone(0, 4), [84013237]);
  assert.deepEqual(s.zone(1, 8), [strike]);
  assert.equal(opponentLP(s), 1500);
});

test('a negated Xyz Summon sends the attached materials and the Xyz monster to the Graveyard', async t => {
  const s = await session(t, [[jinn, 0, 4], [76812113, 0, 4, 1], [84013237, 0, 64], trap(strike)]);
  await s.procedure(84013237);
  procedureNegated(s, M.SPSUMMONING, M.SPSUMMONED, strike);
  assert.deepEqual(s.zone(0, 16).sort(), [76812113, 84013237, jinn]);
  assert.equal(opponentLP(s), 6500);
});

test('Grand Horn of Heaven allows a draw and skips the rest of the opposing Main Phase', async t => {
  const s = await session(t, [[jinn, 0, 4], [linkSpider, 0, 64], trap(1637760)]);
  const next = await s.procedure(linkSpider);
  procedureNegated(s, M.SPSUMMONING, M.SPSUMMONED, 1637760);
  assert.deepEqual(s.zone(0, 2), [89631139]);
  assert.equal(next.player, 1);
});

test('Judgment cannot interrupt a Special Summon performed while an effect resolves', async t => {
  // Black Horn and Strike are also held. The player counters Judgment so
  // Monster Reborn must still resolve without a second negation window.
  const wiretap = 34507039;
  const s = await session(t, [[83764718, 0, 2], [jinn, 0, 16], trap(wiretap, 0, 0),
    trap(judgment), trap(blackHorn, 1), trap(strike, 2)]);
  await s.activate(83764718, (request, p) => {
    if (p.type === M.SELECT_CHAIN && p.selects.some(ref => ref.code === wiretap)) return 0;
  });
  assert.deepEqual(chainCards(s), [83764718, judgment, wiretap]);
  assert.deepEqual(s.zone(0, 4), [jinn]);
  assert.deepEqual(s.zone(1, 8), [blackHorn, strike]);
  assert.ok(s.zone(1, 1).includes(judgment));
  assert.equal(opponentLP(s), 4000);
});

test('a countered Warning still pays its cost and the original Normal Summon succeeds', async t => {
  const sevenTools = 3819470;
  const s = await session(t, [[jinn, 0, 2], trap(sevenTools, 0, 0), trap(warning), trap(warning, 1)]);
  await s.summon(jinn, (request, p) => {
    if (p.type === M.SELECT_CHAIN && p.selects.some(ref => ref.code === sevenTools)) return 0;
  });
  assert.deepEqual(chainCards(s), [warning, sevenTools]);
  assert.deepEqual(s.zone(0, 4), [jinn]);
  assert.deepEqual(s.zone(1, 8), [warning]);
  assert.ok(s.messages.some(m => m.type === M.SUMMONED));
  assert.deepEqual(s.runtime.queryField().players.map(p => p.lp), [7000, 6000]);
});

test('a Warning Set by the AI on turn one becomes usable during the next opposing procedure', async t => {
  const s = await session(t, [[warning, 0, 2], [jinn, 1, 2]], 0);
  await s.setTrap(warning);
  assert.deepEqual(s.zone(0, 8), [warning]);
  assert.equal((await s.endTurn()).player, 1);
  await s.summon(jinn);
  assert.deepEqual(chainCards(s), [warning]);
  assert.deepEqual(s.zone(1, 16), [jinn]);
  assert.deepEqual(s.zone(0, 16), [warning]);
  assert.equal(s.runtime.queryField().players[0].lp, 6000);
});

for (const [xyz, target, spent] of [[74294676, jinn, 2], [37926346, 70095154, 1]]) {
  test((spent === 1 ? 'Steelswarm Roach' : 'Evolzar Laggia') + ' detaches real Xyz materials for negation', async t => {
    const s = await session(t, [[37265642, 0, 4], [81823360, 0, 4, 1], [xyz, 0, 64], [target, 1, 2]], 0);
    await s.procedure(xyz);
    assert.deepEqual(s.zone(0, 4), [xyz]);
    assert.deepEqual(s.zone(0, 16), []);
    assert.equal((await s.endTurn()).player, 1);
    if (target === jinn) await s.summon(target);
    else await s.procedure(target);
    assert.deepEqual(chainCards(s), [xyz]);
    assert.deepEqual(s.zone(1, 16), [target]);
    assert.equal(s.zone(0, 16).length, spent);
    assert.deepEqual(s.zone(0, 4), [xyz]);
  });
}

test('Laggia can instead spend both materials on the next Spell activation', async t => {
  const laggia = 74294676, burial = 81439173;
  const s = await session(t, [[37265642, 0, 4], [81823360, 0, 4, 1], [laggia, 0, 64], [burial, 1, 2]], 0);
  await s.procedure(laggia);
  await s.endTurn();
  await s.activate(burial);
  assert.deepEqual(chainCards(s), [burial, laggia]);
  assert.deepEqual(s.zone(1, 1), [46986414]);
  assert.deepEqual(s.zone(0, 16).sort(), [37265642, 81823360]);
});

test('the AI holds its Counter Traps unless a matching public procedure is still pending', () => {
  const ref = { controller: 1, code: blackHorn, location: 8, position: 10, client_mode: 0, description: 0n };
  const pick = (context = {}, change = {}, offer = {}) => chooseNativeAIResponse({
    type: M.SELECT_CHAIN, player: 1, forced: false, hint_timing: 0, hint_timing_other: 0,
    spe_count: 1, selects: [{ ...ref, ...offer }], ...change
  }, { chain: [], summoningPlayer: 0, lifePoints: 8000, ...context });
  const pass = { type: R.SELECT_CHAIN, index: null };
  assert.deepEqual(pick(), { type: R.SELECT_CHAIN, index: 0 });
  for (const context of [{ summoningPlayer: 1 }, { summoningPlayer: null }, { chain: undefined },
    { chain: [{ triggering_controller: 0 }] }, { chain: [{ triggering_controller: 1 }] }]) {
    assert.deepEqual(pick(context), pass);
  }
  for (const change of [{ hint_timing: 64 }, { hint_timing_other: 128 }, { hint_timing: undefined },
    { hint_timing_other: -1 }, { spe_count: 127 }]) assert.deepEqual(pick({}, change), pass);
  for (const offer of [{ location: 16 }, { position: 1 }, { controller: 0 }, { overlay_sequence: 0 },
    { client_mode: 1 }, { description: 1n }, { code: 34507039 }, { code: 77414722 }]) {
    assert.deepEqual(pick({}, {}, offer), pass);
  }
});

test('one-step processing preserves a pending procedure through a priority pass without sharing a hidden code', async t => {
  const s = await session(t, [[jinn, 0, 2], trap(judgment, 0, 0), trap(warning)]);
  const proceed = s.runtime.advance.bind(s.runtime);
  const snapshots = [];
  s.runtime.advance = () => {
    const messages = [];
    for (let n = 0; n < 1024; n++) {
      const result = proceed({ maxSteps: 1 });
      messages.push(...result.messages);
      if (result.prompt?.type === M.SELECT_CHAIN && result.prompt.selects.length) {
        snapshots.push({ ...s.runtime.summonAttempt });
      }
      if (result.prompt || s.runtime.ended) return { ...result, messages };
    }
    assert.fail('single-step pump did not reach a prompt');
  };
  await s.summon(jinn);
  procedureNegated(s, M.SUMMONING, M.SUMMONED, warning);
  assert.deepEqual(snapshots.slice(0, 2), Array(2).fill({ player: 0, announcement: M.SUMMONING, announced: true }));
  assert.deepEqual(snapshots.at(-1), {});
});

for (const [name, counter, lp, extras] of [
  ['Scolding', 92512625, 5000, []], ["Champion's Vigilance", 82382815, 8000, [[89631139, 1, 4]]]
]) test(name + ' can also respond directly to an opposing Spell activation', async t => {
  const s = await session(t, [[81439173, 0, 2], trap(counter), ...extras]);
  await s.activate(81439173);
  assert.deepEqual(chainCards(s), [81439173, counter]);
  assert.deepEqual(s.zone(0, 1), [89631139]);
  assert.deepEqual(s.zone(1, 16), [counter]);
  assert.equal(opponentLP(s), lp);
});

test('Scolding is held if a second card is Set and Strike cannot answer a Normal Summon', async t => {
  const s = await session(t, [[jinn, 0, 2], trap(92512625), trap(strike, 1)]);
  await s.summon(jinn);
  assert.deepEqual(chainCards(s), []);
  assert.deepEqual(s.zone(0, 4), [jinn]);
  assert.deepEqual(s.zone(1, 8), [92512625, strike]);
  assert.equal(opponentLP(s), 8000);
});
