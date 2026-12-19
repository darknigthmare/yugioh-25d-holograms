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
async function session(t, cards, ai = 1) {
  const runtime = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: team });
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
    async activate(code, choose) {
      const command = await untilCommand();
      const index = command.activates.findIndex(ref => ref.code === code);
      assert.ok(index >= 0, 'No activation for ' + code);
      runtime.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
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
