import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeDuelRuntime } from '../src/core/native/NativeDuelRuntime.js';
import { chooseNativeAIResponse, resolveNativeDuelPrompt, translateNativePrompt, validateNativeDuelResponse }
  from '../src/core/native/NativeDuelDecisions.js';
import { nativeChainDecisionInfo } from '../src/core/native/NativeChainDecisionInfo.js';
import { nativeSelectionHint } from '../src/core/native/NativeSelectionHints.js';

const inputs = await loadNativeAuditInputs();
const { resources, coreModule: C, initializer } = inputs;
const core = await C.default({ ...initializer, sync: true });
const M = C.OcgMessageType, R = C.OcgResponseType, I = C.SelectIdleCMDAction;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };

// All placements precede Start. The one-step budget intentionally separates
// MSG_HINT and its prompt, as can happen during lengthy effects.
async function session(t, cards) {
  const duel = await createNativeDuelRuntime({ ...resources, coreModule: C, createCore: () => core,
    seed: [1n, 2n, 3n, 4n], team1: team, team2: team });
  t.after(() => duel.close());
  for (const [code, controller, location, sequence = 0, position = [1, 2, 64].includes(location) ? 8 : 1] of cards) {
    duel.addCard({ code, controller, location, sequence, position });
  }
  duel.start();
  const messages = [];
  const untilIdle = async (choose = () => undefined, command = M.SELECT_IDLECMD) => {
    for (let i = 0; i < 4096; i += 1) {
      const batch = duel.advance({ maxSteps: 1 });
      messages.push(...batch.messages);
      assert.deepEqual(duel.errors, []);
      assert.equal(batch.messages.some(msg => msg.type === M.RETRY), false);
      assert.notEqual(batch.status, C.OcgProcessResult.END);
      const prompt = batch.prompt;
      if (!prompt) continue;
      if (prompt.type === command) return prompt;
      const response = await resolveNativeDuelPrompt({ prompt, runtime: duel, metadata: resources.metadata,
        side: 'player', onDecision(request) {
          const choice = choose(request, prompt);
          if (choice !== undefined) return choice;
          if (prompt.type === M.SELECT_CHAIN) return prompt.forced ? 0 : null;
          if (prompt.type === M.SELECT_PLACE) return [request.candidates[0].uid];
          if (prompt.type === M.SELECT_POSITION) return request.choices[0].value;
          assert.fail(`Unexpected ${request.nativeKind}`);
        } });
      assert.ok(response);
      duel.respond(response);
      assert.equal(duel.selectionHint, null);
    }
    assert.fail('No idle prompt');
  };
  return {
    messages, duel, untilIdle,
    zone(player, location) {
      return duel.queryLocation({ controller: player, location, flags: C.OcgQueryFlags.CODE })
        .filter(Boolean).map(card => card.code);
    },
    async activate(code, choose) {
      const prompt = await untilIdle();
      const index = prompt.activates.findIndex(entry => entry.code === code);
      assert.notEqual(index, -1, `Missing activation for ${code}`);
      duel.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index });
      return untilIdle(choose);
    }
  };
}

test('Dragon Ravine distinguishes an up-front discard from sending a Dragon from the Deck on resolution', async t => {
  const s = await session(t, [[62265044, 0, 2], [83011277, 0, 2], [89631139, 0, 1], [46986414, 1, 1]]);
  await s.activate(62265044);
  const questions = [];
  await s.activate(62265044, (request, prompt) => {
    if (prompt.type === M.SELECT_OPTION) return 0;
    if (prompt.type !== M.SELECT_CARD) return;
    questions.push(request.description);
    if (questions.length === 1) {
      assert.deepEqual(s.zone(0, 16), []);
      assert.equal(request.candidates[0].artId, undefined);
    } else {
      assert.deepEqual(s.zone(0, 16), [83011277]);
      assert.equal(request.candidates[0].artId, '89631139');
      assert.deepEqual(request.candidates[0].boardRef, { side: 'player', zoneType: 'deck' });
    }
    return ['0'];
  });
  assert.deepEqual(questions, ['Choisissez les cartes à défausser.', 'Choisissez les cartes à envoyer au Cimetière.']);
  assert.deepEqual(s.zone(0, 16).sort(), [83011277, 89631139]);
});

for (const choice of [0, 1]) test(`Time Wizard uses the declared coin face at native option index ${choice}`, async t => {
  const s = await session(t, [[71625222, 0, 4], [89631139, 1, 4], [89631139, 0, 1], [46986414, 1, 1]]);
  let called = false;
  await s.activate(71625222, (request, prompt) => {
    if (prompt.type !== M.SELECT_OPTION) return;
    called = true;
    assert.match(request.description, /pile ou face/i);
    assert.deepEqual(request.choices, [{ value: 0, label: 'FACE' }, { value: 1, label: 'PILE' }]);
    return choice;
  });
  assert.ok(called);
  const toss = s.messages.find(msg => msg.type === M.TOSS_COIN);
  assert.equal(toss.results.length, 1);
  const won = toss.results[0] === (choice === 0);
  assert.deepEqual(s.zone(0, 4), won ? [71625222] : []);
  assert.deepEqual(s.zone(1, 4), won ? [] : [89631139]);
  assert.equal(s.duel.queryField().players[0].lp, won ? 8000 : 7750);
});

for (const forbidXyz of [true, false]) test(`Dimensional Barrier offers five distinct types and ${forbidXyz ? 'blocks' : 'allows'} the real Xyz procedure`, async t => {
  const s = await session(t, [[83326048, 0, 8, 0, 8], [97590747, 0, 4], [76812113, 0, 4, 1],
    [84013237, 0, 64], [89631139, 0, 1], [46986414, 1, 1]]);
  const hasXyz = prompt => prompt.special_summons.some(card => card.code === 84013237);
  assert.ok(hasXyz(await s.untilIdle()));
  const after = await s.activate(83326048, (request, prompt) => {
    if (prompt.type !== M.SELECT_OPTION) return;
    assert.deepEqual(request.choices.map(entry => entry.label), ['RITUEL', 'FUSION', 'SYNCHRO', 'XYZ', 'PENDULE']);
    return request.choices.find(entry => entry.label === (forbidXyz ? 'XYZ' : 'PENDULE')).value;
  });
  assert.equal(hasXyz(after), !forbidXyz);
  assert.deepEqual(s.zone(0, 16), [83326048]);
});

test('Kozmo allows cancellation before the first material, with no banishment or summon', async t => {
  const s = await session(t, [[85991529, 0, 2], [59496924, 0, 2], [67050396, 0, 2], [12408276, 0, 2],
    [94454495, 0, 2], [89631139, 0, 1], [46986414, 1, 1]]);
  const idle = await s.untilIdle(), index = idle.special_summons.findIndex(card => card.code === 85991529);
  assert.ok(index >= 0);
  s.duel.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_SPECIAL_SUMMON, index });
  let cancelled = false;
  await s.untilIdle((request, prompt) => {
    if (prompt.type !== M.SELECT_UNSELECT_CARD) return;
    assert.ok(prompt.can_cancel && !prompt.can_finish);
    assert.equal(request.required, false);
    cancelled = true;
    return request.choices.find(choice => choice.label === 'ANNULER').value;
  });
  assert.ok(cancelled);
  assert.deepEqual(s.zone(0, 32), []);
  assert.deepEqual(s.zone(0, 4), []);
});

test('finishing an Adamancipator selection needs an explicit click and sorting preserves the selected illustrations', async t => {
  const rocks = [10286023, 47897376, 74891384, 85914562];
  const s = await session(t, [[46552140, 0, 2], ...rocks.map(code => [code, 0, 1]), [46986414, 1, 1]]);
  await s.activate(46552140);
  const picks = rocks.slice(0, 2);
  const top = [];
  let confirmed = false;
  await s.activate(46552140, (request, prompt) => {
    if (prompt.type === M.SELECT_UNSELECT_CARD) {
      if (prompt.can_finish) {
        assert.equal(request.required, true);
        if (prompt.unselect_cards.length === picks.length) {
          confirmed = true;
          return request.choices.find(item => item.label.startsWith('CONFIRMER')).value;
        }
      }
      return request.choices.find(item => item.label.startsWith('AJOUTER') && picks.includes(Number(item.artId))).value;
    }
    if (prompt.type !== M.SORT_CARD) return;
    const choice = request.choices.at(-1);
    top.push(Number(choice.artId));
    return choice.value;
  });
  assert.ok(confirmed);
  assert.deepEqual([...top].sort(), picks);
  assert.deepEqual(s.zone(0, 1).reverse().slice(0, picks.length), top);
});

test('all selection hint codes in the shipped Lua archive are translated without interpreting card references', () => {
  const hints = [...resources.scripts.get('constant.lua').matchAll(/^HINTMSG_\w+\s*=\s*(\d+)/gm)];
  assert.ok(hints.length > 50);
  for (const [, code] of hints) assert.ok(nativeSelectionHint(BigInt(code), 'SELECT_CARD'), code);
  assert.equal(nativeSelectionHint(0n, 'SELECT_CARD'), undefined);
  assert.equal(nativeSelectionHint(12345678n << 20n, 'SELECT_CARD'), undefined);
  assert.equal(nativeSelectionHint(59344077n << 20n, 'SELECT_CARD'), undefined);
  assert.match(nativeSelectionHint(59344077n << 20n, 'SELECT_OPTION'), /Défausser une Magie/);
  assert.equal(nativeSelectionHint({ valueOf() { throw Error('No coercion'); } }, 'SELECT_CARD'), undefined);
});

test('selection hints survive a yield only for the addressed player and disappear on reset or new decisions', async () => {
  const prompt = { type: 15, player: 0, min: 1, max: 1, selects: [{ controller: 0, location: 4, sequence: 1 }] };
  const hints = [{ player: 1, hint: 501n }, { player: 0, hint: 0n }, { player: 0, hint: 502n }];
  const descriptions = [];
  for (const hint of hints) {
    const runtime = { pendingPrompt: prompt, selectionHint: { player: hint.player, id: hint.hint } };
    await resolveNativeDuelPrompt({ runtime, prompt, side: 'player', onDecision(request) {
      descriptions.push(request.description); return ['0'];
    } });
  }
  assert.equal(descriptions[0], descriptions[1]);
  assert.equal(descriptions[2], 'Choisissez les cartes à détruire.');
});

test('only known piles carry art IDs, including chain, add/remove and successive ordering choices', async () => {
  const visible = [1, 16, 32, 64].map((location, i) => ({
    code: 5001 + i, controller: 0, location, sequence: 5, position: 8
  }));
  visible.push({ code: 6000, controller: 1, location: 32, sequence: 2, position: 1 });
  const hidden = [1, 2, 32, 64, 32, 64].map((location, index) => ({
    controller: 1, location, sequence: 3, position: index < 4 ? 8 : undefined,
    get code() { throw Error('Private identity'); }, get description() { throw Error('Private effect'); }
  }));
  const refs = [...visible, ...hidden];
  const options = { isPublicCard() { throw Error('No pile mirror'); },
    resolveCard() { return { code: 999, name: 'Projected' }; } };
  const check = items => {
    assert.deepEqual(items.slice(0, visible.length).map(entry => entry.artId), visible.map(ref => String(ref.code)));
    for (const item of items.slice(visible.length)) assert.equal(Object.hasOwn(item, 'artId'), false);
    for (const item of items) if (item.boardRef) assert.equal('artId' in item.boardRef, false);
  };
  check(translateNativePrompt({ player: 0, type: 15, min: 1, max: 1, selects: refs }, options).request.candidates);
  check(translateNativePrompt({ player: 0, type: 16, forced: false, selects: refs }, options).request.choices);
  check(translateNativePrompt({ player: 0, type: 26, select_cards: visible, unselect_cards: hidden }, options).request.choices);
  const result = await resolveNativeDuelPrompt({ ...options, prompt: { player: 0, type: 25, cards: refs }, side: 'player',
    onDecision(request) {
      if (request.choices.length === refs.length) check(request.choices);
      return request.choices.at(-1).value;
    } });
  assert.deepEqual(result.order, refs.map((_, index) => refs.length - 1 - index));
});

test('the AI finds a minimal legal overage even if an optional card would displace a required card', () => {
  const sum = (amount, must, optional) => ({ type: 23, player: 1, select_max: 1, amount, min: 0, max: 0,
    selects_must: must.map(amount => ({ amount })), selects: optional.map(amount => ({ amount })) });
  const prompt = sum(8, [1], [12, 7]);
  assert.deepEqual(chooseNativeAIResponse(prompt), { type: 14, indicies: [1] });
  assert.match(translateNativePrompt(prompt).request.selectionSummary(['0']), /Retirez une carte/);
  // Check every possible subset as an independent existence oracle for
  // mandatory and alternative weights, shortfall and impossible selections.
  for (const first of [1, 2, 3, 2 | 6 << 16]) for (const second of [1, 4, 12, 1 | 8 << 16]) {
    for (let amount = 1; amount <= 24; amount++) {
      const p = sum(amount, [first], [second, 7, 4, 3, 1 | 5 << 16]);
      const possible = Array.from({ length: 1 << p.selects.length }, (_, mask) => (
        p.selects.flatMap((_, index) => mask & (1 << index) ? [index] : [])
      )).some(indicies => validateNativeDuelResponse(p, { type: 14, indicies }));
      const answer = chooseNativeAIResponse(p);
      assert.equal(Boolean(answer), possible);
      if (answer) assert.ok(validateNativeDuelResponse(p, answer));
    }
  }
});

test('sparse arrays and coerced place values never encode an unintended zero or the wrong zone', () => {
  const sparse = new Array(1), card = { count: 2, release_param: 2, amount: 1 };
  for (const [prompt, response] of [
    [{ type: 15, min: 1, max: 1, selects: [card] }, { type: 5, indicies: sparse }],
    [{ type: 20, min: 0, max: 1, selects: [card] }, { type: 12, indicies: sparse }],
    [{ type: 23, min: 0, max: 1, selects: [card] }, { type: 14, indicies: sparse }],
    [{ type: 18, count: 1, field_mask: 0 }, { type: 10, places: sparse }],
    [{ type: 18, count: 1, field_mask: 0 }, { type: 10, places: [{ player: '0', location: 4, sequence: 0 }] }],
    [{ type: 24, count: 1, field_mask: 0 }, { type: 9, places: [{ player: 0, location: [4], sequence: 0 }] }],
    [{ type: 25, cards: [card] }, { type: 15, order: sparse }],
    [{ type: 22, count: 2, counter_type: 1, cards: [card, card] }, { type: 13, counters: [, 2] }],
    [{ type: 140, count: 1, available: 1n }, { type: 16, races: sparse }],
    [{ type: 141, count: 1, available: 1 }, { type: 17, attributes: sparse }]
  ]) assert.equal(validateNativeDuelResponse({ player: 0, ...prompt }, response), false);
});

test('system questions describe replay, direct attacks and replacement costs without changing their boolean answer', () => {
  for (const [id, phrase] of [[30, /Rejouer/], [31, /attaque directe/], [32, /seconde Battle Phase/],
    [90, /sans Sacrifice/], [218, /paiement/], [219, /détacher/], [220, /compteurs/]]) {
    const descriptor = translateNativePrompt({ player: 1, type: 13, description: BigInt(id) });
    assert.match(descriptor.request.description, phrase);
    assert.deepEqual(descriptor.toResponse(false), { type: 3, yes: false });
    assert.deepEqual(descriptor.toResponse(true), { type: 3, yes: true });
  }
  for (const mask of [8, 16, 512, 1024, 2048, 0x10000, 0x20000, 0x40000, 0x80000, 0x100000, 0x200000,
    0x400000, 0x800000, 0x1000000, 0x2000000, 0x4000000, 0x8000000]) {
    assert.ok(nativeChainDecisionInfo({ hint_timing: mask }).windowLabel);
  }
});

test('the full core race mask keeps bit 62 only when the engine actually offers it', () => {
  const high = 1n << 62n;
  const p = { type: 140, player: 0, count: 2, available: high | 1n };
  const descriptor = translateNativePrompt(p);
  assert.deepEqual(descriptor.request.candidates.map(entry => entry.name), ['Guerrier', 'Yōkai']);
  assert.deepEqual(descriptor.toResponse(['0', '1']), { type: 16, races: [1n, high] });
  assert.deepEqual(chooseNativeAIResponse(p), { type: 16, races: [1n, high] });
  assert.equal(validateNativeDuelResponse({ ...p, available: 0x3ffffffn }, { type: 16, races: [1n, high] }), false);
});

for (const [printed, native] of resources.canonicalCodeToSource) {
  test(`Crossout declares printed ${printed} once and banishes the actual engine row ${native}`, async t => {
    const s = await session(t, [[65681983, 0, 2], [printed, 0, 1], [89631139, 0, 1], [46986414, 1, 1]]);
    await s.activate(65681983, (request, prompt) => {
      if (prompt.type === M.ANNOUNCE_CARD) {
        assert.equal(request.choices.length, 2);
        const choice = request.choices.find(entry => entry.label.includes(String(printed)));
        assert.equal(choice.value, native);
        assert.ok(choice.label.includes(resources.metadata.get(printed).name));
        assert.equal(s.duel.isCardDeclarable(printed, prompt.opcodes), false);
        assert.equal(s.duel.isCardDeclarable(native, prompt.opcodes), true);
        const options = { constants: C, metadata: resources.metadata, cardReader: s.duel.options.cardReader };
        assert.equal(validateNativeDuelResponse(prompt, { type: R.ANNOUNCE_CARD, card: printed }, options), false);
        return choice.value;
      }
      if (prompt.type === M.SELECT_CARD) {
        assert.match(request.description, /bannir/);
        assert.equal(request.candidates[0].artId, String(native));
        return ['0'];
      }
    });
    assert.deepEqual(s.zone(0, 32), [native]);
    assert.deepEqual(s.zone(0, 1), [89631139]);
  });
}

for (const discard of [true, false]) test(`Magic Drain asks the correct player whether to discard, ${discard ? 'preserving' : 'negating'} the original activation`, async t => {
  const s = await session(t, [[22702055, 0, 2], [5318639, 0, 2], [59344077, 1, 8, 0, 8],
    [89631139, 0, 1], [46986414, 1, 1]]);
  let asked = false;
  await s.activate(22702055, (request, prompt) => {
    if (prompt.type === M.SELECT_CHAIN) {
      const drain = prompt.selects.findIndex(entry => entry.code === 59344077);
      return drain < 0 ? null : drain;
    }
    if (prompt.type === M.SELECT_OPTION) {
      assert.equal(prompt.player, 0);
      assert.match(request.description, /Défausser une Magie/);
      assert.deepEqual(request.choices.map(entry => entry.label), ['OUI', 'NON']);
      asked = true;
      return discard ? 0 : 1;
    }
    if (prompt.type === M.SELECT_CARD) {
      assert.ok(discard && asked);
      assert.equal(request.description, 'Choisissez les cartes à défausser.');
      return ['0'];
    }
  });
  assert.ok(asked);
  assert.deepEqual(s.zone(0, 16), [discard ? 5318639 : 22702055]);
  assert.deepEqual(s.zone(0, 8), discard ? [22702055] : []);
  assert.deepEqual(s.zone(0, 2), discard ? [] : [5318639]);
});

for (const player of [0, 1]) test(`End Phase discard belongs to player ${player} and never becomes a search of the next player's hand`, async t => {
  const hand = [83011277, 97590747, 76812113, 46986414, 89631139, 70781052, 17444133];
  const s = await session(t, [...hand.map(code => [code, player, 2]), [89631139, 0, 1], [46986414, 1, 1]]);
  const endTurn = () => s.duel.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: null });
  await s.untilIdle();
  if (player === 1) {
    endTurn();
    assert.equal((await s.untilIdle()).player, player);
  }
  endTurn();
  let paid = false;
  const after = await s.untilIdle((request, prompt) => {
    if (prompt.type !== M.SELECT_CARD) return;
    assert.equal(prompt.player, player);
    assert.equal(request.description, 'Choisissez les cartes à défausser.');
    assert.equal(request.required, true);
    assert.equal(request.minimum, 1);
    assert.equal(request.maximum, 1);
    assert.equal(request.candidates.length, 7);
    assert.ok(request.candidates.every(entry => entry.boardRef?.zoneType === 'hand' && !entry.artId));
    paid = true;
    return [String(prompt.selects.findIndex(ref => ref.code === 46986414))];
  });
  assert.ok(paid);
  assert.equal(after.player, 1 - player);
  assert.equal(s.duel.selectionHint, null);
  assert.deepEqual(s.zone(player, 16), [46986414]);
  assert.equal(s.zone(player, 2).length, 6);
});

test('an unknown effect card never uses its encoded string or an inferred illustration', () => {
  const prompt = { type: 12, player: 1, controller: 0, location: 16, position: 1, code: 0,
    get description() { throw Error('Unknown effect label'); } };
  const { request } = translateNativePrompt(prompt, { resolveCard() { throw Error('No identity lookup'); } });
  assert.equal(request.description, 'Confirmer cet effet.');
  assert.equal('artId' in request.card, false);
});

for (const amounts of [[1, 1], [0, 2], [2, 0]]) {
  test(`Miracle Restoring removes exactly ${amounts} Spell Counters from two real Power Stones in one answer`, async t => {
    const s = await session(t, [[34029630, 0, 8, 1, 8], [34029630, 0, 8, 3, 8],
      [68334074, 0, 8, 2, 8], [46986414, 0, 16], [89631139, 0, 1], [46986414, 1, 1]]);
    const decline = (request, prompt) => prompt.type === M.SELECT_EFFECTYN ? false : undefined;
    const counters = () => s.duel.queryLocation({ controller: 0, location: 8,
      flags: C.OcgQueryFlags.CODE | C.OcgQueryFlags.COUNTERS })
      .filter(card => card?.code === 34029630).map(card => card.counters[1]);
    await s.activate(34029630, decline);
    await s.activate(34029630, decline);
    let calls = 0;
    await s.activate(68334074, (request, prompt) => {
      if (prompt.type === M.SELECT_COUNTER) {
        calls++;
        assert.deepEqual(counters(), [3, 3]);
        const { sources, ...limits } = request.counter;
        assert.equal(request.required, true);
        assert.deepEqual(limits, { type: 1, total: 2, remaining: 2, index: 0, minimum: 0, maximum: 2 });
        assert.deepEqual(sources.map(source => [source.uid, source.boardRef.zoneType, source.boardRef.zoneIndex,
          source.count]), [['0', 'spell', 1, 3], ['1', 'spell', 3, 3]]);
        assert.ok(sources.every(source => !('code' in source) && !('artId' in source)));
        return amounts;
      }
      if (prompt.type === M.SELECT_CARD) {
        assert.deepEqual(counters(), amounts.map(n => 3 - n));
        return ['0'];
      }
    });
    assert.equal(calls, 1);
    assert.deepEqual(counters(), amounts.map(n => 3 - n));
    assert.deepEqual(s.zone(0, 4), [46986414]);
  });
}

for (const order of [null, [4, 3, 1, 5, 0, 2]]) {
  test(`Materiactor Meltthrough ${order ? 'reorders' : 'keeps'} the real top six in one decision`, async t => {
    const deck = [89631139, 46986414, 83011277, 17444133, 70781052, 97590747, 76812113];
    const s = await session(t, [[66059345, 0, 2], ...deck.map(code => [code, 0, 1]), [46986414, 1, 1]]);
    let calls = 0;
    const initial = s.zone(0, 1).reverse();
    await s.activate(66059345, (request, prompt) => {
      if (prompt.type !== M.SORT_CARD) return;
      calls++;
      assert.equal(request.required, true);
      assert.deepEqual(request.sort, { index: 0, total: 6, chosen: [], canKeepOrder: true });
      assert.deepEqual(request.choices.map(item => Number(item.artId)), initial.slice(0, 6));
      return order;
    });
    assert.equal(calls, 1);
    assert.deepEqual(s.zone(0, 1).reverse(), order ? [...order.map(i => initial[i]), initial[6]] : initial);
  });
}

for (const keep of [false, true]) {
  test(`Dark Elf and Toll ${keep ? 'keep' : 'swap'} their real attack costs before a direct attack`, async t => {
    const s = await session(t, [[21417692, 1, 4], [82003859, 1, 8], [89631139, 0, 1], [46986414, 1, 1]]);
    await s.untilIdle();
    s.duel.respond({ type: R.SELECT_IDLECMD, action: I.TO_EP, index: null });
    assert.equal((await s.untilIdle()).player, 1);
    s.duel.respond({ type: R.SELECT_IDLECMD, action: I.TO_BP, index: null });
    const battle = await s.untilIdle(undefined, M.SELECT_BATTLECMD);
    const index = battle.attacks.findIndex(option => option.code === 21417692);
    assert.ok(index >= 0);
    s.duel.respond({ type: R.SELECT_BATTLECMD, action: C.SelectBattleCMDAction.SELECT_BATTLE, index });
    let costs;
    await s.untilIdle((request, prompt) => {
      if (prompt.type !== M.SORT_CHAIN) return;
      assert.equal(request.required, true);
      assert.deepEqual(request.sort, { index: 0, total: 2, chosen: [], canKeepOrder: true });
      assert.match(request.title, /COÛTS D’ATTAQUE/);
      assert.ok(!request.description.includes('Maillon'));
      costs = prompt.cards.map(card => card.code === 21417692 ? 1000 : 500);
      assert.deepEqual([...costs].sort((a, b) => a - b), [500, 1000]);
      return keep ? null : [1, 0];
    }, M.SELECT_BATTLECMD);
    assert.ok(costs);
    assert.deepEqual(s.messages.filter(message => message.type === M.PAY_LPCOST).map(message => message.amount),
      keep ? costs : costs.reverse());
    assert.deepEqual(s.duel.queryField().players.map(player => player.lp), [6000, 6500]);
  });
}

for (const detach of [97590747, 14898066]) {
  test(`Gagaga Cowboy detaches the selected illustration ${detach} and inflicts 800 damage in Defense Position`, async t => {
    const s = await session(t, [[97590747, 0, 4], [14898066, 0, 4, 1],
      [12014404, 0, 64], [89631139, 0, 1], [46986414, 1, 1]]);
    const index = (await s.untilIdle()).special_summons.findIndex(card => card.code === 12014404);
    assert.ok(index >= 0);
    s.duel.respond({ type: R.SELECT_IDLECMD, action: I.SELECT_SPECIAL_SUMMON, index });
    await s.untilIdle((request, prompt) => {
      if (prompt.type === M.SELECT_UNSELECT_CARD) return prompt.can_finish ? null : 0;
      if (prompt.type === M.SELECT_CARD) return request.candidates.map(option => option.uid);
      if (prompt.type === M.SELECT_POSITION) return 4;
    });
    let offered = false;
    await s.activate(12014404, (request, prompt) => {
      if (prompt.type !== M.SELECT_CARD) return;
      offered = true;
      assert.deepEqual(prompt.selects.map(card => card.overlay_sequence).sort(), [0, 1]);
      assert.deepEqual(request.candidates.map(card => card.artId), prompt.selects.map(card => String(card.code)));
      assert.ok(request.candidates.every(option => option.source === 'overlay'));
      return [request.candidates.find(option => option.artId === String(detach)).uid];
    });
    assert.ok(offered);
    assert.deepEqual(s.zone(0, 16), [detach]);
    assert.deepEqual(s.zone(0, 4), [12014404]);
    assert.equal(s.duel.queryField().players[1].lp, 7200);
  });
}

test('only a known material in a Monster Zone supplies an illustration, never its host or a hidden reference', () => {
  const own = { controller: 0, location: 4, sequence: 2, position: 1, code: 97590747, overlay_sequence: 0 };
  const hidden = [undefined, 8].map(position => ({
    controller: 1, location: 4, sequence: 2, position, overlay_sequence: 0,
    get code() { throw Error('Unknown material'); }
  }));
  const { request } = translateNativePrompt({ type: M.SELECT_CARD, min: 1, max: 1, player: 0,
    selects: [own, { ...own, controller: 1 }, { ...own, code: 0 }, { ...own, overlay_sequence: -1 },
      { ...own, overlay_sequence: 0.5 }, { ...own, location: 8 }, ...hidden]
  }, {
    isPublicCard() { throw Error('Host visibility does not identify a material'); },
    resolveCard() { return { name: 'Jinn', code: 12014404 }; }
  });
  assert.deepEqual(request.candidates.slice(0, 2).map(card => card.artId), ['97590747', '97590747']);
  assert.ok(request.candidates.slice(2).every(card => !('artId' in card)));
  assert.ok(request.candidates.slice(-2).every(card => card.name === 'Carte face verso'));
});

test('counter payments stay attainable at every source, even after a zero or full payment', async () => {
  const cards = [3, 2, 1].map((count, sequence) => ({ count, sequence, controller: 0, location: 4, code: 70791313 }));
  const prompt = { type: M.SELECT_COUNTER, player: 0, count: 3, counter_type: 1, cards };
  for (const expected of [[3, 0, 0], [0, 2, 1], [1, 1, 1]]) {
    const calls = [];
    const result = await resolveNativeDuelPrompt({ prompt, onDecision(request) {
      const { counter } = request;
      const index = calls.length;
      assert.equal(counter.index, index);
      assert.equal(counter.remaining, 3 - calls.reduce((total, n) => total + n, 0));
      const available = cards.slice(index + 1).reduce((total, card) => total + card.count, 0);
      assert.equal(counter.minimum, Math.max(0, counter.remaining - available));
      assert.equal(counter.maximum, Math.min(counter.remaining, cards[index].count));
      assert.equal(request.choices[0].value, counter.minimum);
      assert.equal(request.choices.at(-1).value, counter.maximum);
      assert.equal(counter.sources[index].boardRef.zoneIndex, index);
      calls.push(expected[index]); return expected[index];
    } });
    assert.deepEqual(result, { type: R.SELECT_COUNTER, counters: expected });
    assert.deepEqual(calls, expected);
  }
  for (const answer of [undefined, null, [1, 1, 0], [1, 1, 2], [1, 0, 2], [2, 1], [3, 0, ,],
    [3, -1, 1], [1, '1', 1], [0.5, 1.5, 1], [2, 1, 0, 0]]) {
    assert.equal(await resolveNativeDuelPrompt({ prompt, onDecision: () => answer }), null);
  }
  assert.equal(await resolveNativeDuelPrompt({ prompt, onDecision: request =>
    request.counter.index === 0 ? 2 : [1, 1, 1] }), null);
  const runtime = { pendingPrompt: prompt, generation: 1 };
  assert.equal(await resolveNativeDuelPrompt({ prompt, runtime, onDecision() {
    runtime.generation++; return [1, 1, 1];
  } }), null);
});

test('only a complete permutation or explicit keep-order reaches the sort response', async () => {
  for (const type of [M.SORT_CARD, M.SORT_CHAIN]) {
    const cards = [83011277, 97590747, 83011277].map((code, sequence) => ({ code, controller: 0, location: 1, sequence }));
    const prompt = { type, player: 0, cards };
    const clicks = [2, 0, 1];
    const wire = { type: R.SORT_CARD, order: [1, 2, 0] };
    assert.deepEqual(await resolveNativeDuelPrompt({ prompt, onDecision: () => clicks }), wire);
    assert.deepEqual(await resolveNativeDuelPrompt({ prompt, onDecision(request) {
      const { index, chosen } = request.sort;
      assert.deepEqual(chosen.map(item => item.value), clicks.slice(0, index));
      assert.deepEqual(chosen.map(item => item.artId), clicks.slice(0, index).map(i => String(cards[i].code)));
      return clicks[index];
    } }), wire);
    assert.deepEqual(await resolveNativeDuelPrompt({ prompt, onDecision: () => null }), { type: R.SORT_CARD, order: null });
    for (const answer of [undefined, -1, [0, 1], [1, 1, 0], [2, 0, 3], ['0', 1, 2], [0, , 2], [0, 2, 1, 0]]) {
      assert.equal(await resolveNativeDuelPrompt({ prompt, onDecision: () => answer }), null);
    }
    assert.equal(await resolveNativeDuelPrompt({ prompt, onDecision: request => request.sort.index ? clicks : 0 }), null);
    for (const answer of [null, clicks]) {
      const runtime = { pendingPrompt: prompt, promptGeneration: 10 };
      assert.equal(await resolveNativeDuelPrompt({ prompt, runtime, onDecision() {
        runtime.promptGeneration++; return answer;
      } }), null);
    }
  }
});

test('signed wire slots do not overflow to negative counters or negative ranks', () => {
  const prompt = { type: M.SELECT_COUNTER, player: 0, counter_type: 1, count: 32770,
    cards: [{ count: 65535 }, { count: 3 }] };
  const translated = translateNativePrompt(prompt);
  assert.equal(translated.request.counter.sources[0].count, 32767);
  assert.equal(translated.request.counter.sources[0].available, 65535);
  assert.equal(translated.toResponse([32768, 2]), null);
  assert.deepEqual(chooseNativeAIResponse(prompt), { type: R.SELECT_COUNTER, counters: [32767, 3] });
  assert.equal(translateNativePrompt({ ...prompt, count: 32771 }), null);
  for (const count of [0, -1, 1.5, 0x10000, '3']) assert.equal(translateNativePrompt({ ...prompt, count }), null);
  for (const type of [-1, 0x10000, '1']) assert.equal(translateNativePrompt({ ...prompt, counter_type: type }), null);
  for (const size of [128, 129]) {
    const sort = { type: M.SORT_CARD, player: 0, cards: Array.from({ length: size }, () => ({})) };
    const order = sort.cards.map((_, index) => index);
    assert.equal(validateNativeDuelResponse(sort, { type: R.SORT_CARD, order }), size === 128);
    assert.deepEqual(chooseNativeAIResponse(sort), { type: R.SORT_CARD, order: size === 128 ? order : null });
  }
});
