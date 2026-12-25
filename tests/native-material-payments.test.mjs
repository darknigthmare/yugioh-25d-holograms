import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { nativeSelectionHint } from '../src/core/native/NativeSelectionHints.js';
import { chooseNativeAIResponse, translateNativePrompt, validateNativeDuelResponse } from '../src/core/native/NativeDuelDecisions.js';

const resources = loadNativeCardResources({ fetch: async path =>
  new Response(await readFile(new URL('../public' + path, import.meta.url))) });
const sum = (amount, must, optional, select_max = 0, min = 0, max = 99) => ({
  type: 23, player: 0, amount, select_max, min, max, selects_must: must.map(amount => ({ amount })),
  selects: optional.map(amount => ({ amount }))
});
const tribute = (min, max, weights) => ({ type: 20, player: 0, min, max,
  selects: weights.map(release_param => ({ release_param })) });
const subsets = count => Array.from({ length: 1 << count }, (_, mask) =>
  Array.from({ length: count }, (_, i) => i).filter(i => mask & (1 << i)));

test('each enabled addition admits a completion, including required cards, alternatives, unused value and duplicate weights', () => {
  const prompts = [tribute(3, 2, [1, 1, 2, 3]), tribute(2, 1, [1, 1, 2]), tribute(3, 1, [2, 1])];
  for (const target of [1, 4, 6, 7, 8, 10, 12, 14, 18, 29]) {
    for (const must of [[], [1], [2 | (6 << 16)]]) {
      const weights = [1, 1, 3 | (5 << 16), 4, 9];
      prompts.push(sum(target, must, weights, 0, 1, 3), sum(target, must, weights, 1, 0, 0));
    }
  }
  for (const p of prompts) {
    const { request } = translateNativePrompt(p);
    const choices = subsets(p.selects.length);
    const legal = choices.filter(indicies => validateNativeDuelResponse(p, { type: p.type === 23 ? 14 : 12, indicies }));
    const ai = chooseNativeAIResponse(p);
    assert.equal(Boolean(ai), legal.length > 0);
    if (ai) assert.equal(validateNativeDuelResponse(p, ai), true);
    for (const group of legal) {
      assert.ok(group.length >= request.minimum && group.length <= request.maximum);
    }
    for (const group of choices) {
      for (let i = 0; i < p.selects.length; i++) {
        const possible = group.includes(i) || legal.some(full => full.includes(i) && group.every(j => full.includes(j)));
        assert.equal(request.canAddToSelection(group.map(String), String(i)), possible,
          JSON.stringify({ p, group, i, legal }));
      }
    }
  }
});

test('AI preserves the hand when one late material with alternate value suffices', () => {
  const p = sum(8, [], [2, 2, 2, 2, 3 | (8 << 16)], 1, 0, 0);
  assert.deepEqual(chooseNativeAIResponse(p), { type: 14, indicies: [4] });
  assert.deepEqual(chooseNativeAIResponse(sum(8, [1], [12, 7], 1)), { type: 14, indicies: [1] });
  const d = translateNativePrompt(sum(6, [1], [1, 5]));
  assert.equal(d.request.maximum, 2);
  assert.equal(d.request.canAddToSelection([], '0'), false);
  assert.equal(d.request.canAddToSelection([], '1'), true);
  assert.equal(d.request.canAddToSelection(['1'], '1'), true);
  assert.equal(d.request.canAddToSelection(['1'], '0'), false);
  assert.equal(d.request.canAddToSelection([], '9'), false);
  assert.equal(d.request.canAddToSelection(null, '0'), false);
  assert.equal(d.request.canAddToSelection(['1', '1'], '0'), false);
});

test('the exact native validator treats a signed high half as nonpositive and never accepts a trailing zero payment', () => {
  const signed = sum(0x8000, [], [0x80000003]);
  assert.equal(translateNativePrompt(signed).toResponse(['0']), null);
  assert.equal(chooseNativeAIResponse(signed), null);
  const p = sum(3, [], [3, 4 << 16, 1, 2], 0, 2, 2);
  const d = translateNativePrompt(p);
  assert.equal(d.toResponse(['0', '1']), null);
  assert.deepEqual(chooseNativeAIResponse(p), { type: 14, indicies: [2, 3] });
});

test('malformed card, sum, tribute and add/remove prompts cannot construct phantom choices', () => {
  for (const [p, response] of [
    [sum(2, [], [2, 0]), { type: 14, indicies: [0] }],
    [sum(3, ['1'], [2]), { type: 14, indicies: [0] }],
    [sum(2, [], [2], 2), { type: 14, indicies: [0] }],
    [sum(1, [], [0x100000001]), { type: 14, indicies: [0] }],
    [tribute(2, 1, ['2']), { type: 12, indicies: [0] }],
    [tribute(2, 1, [256]), { type: 12, indicies: [0] }],
    [{ player: 0, type: 15, min: 1, max: 1, selects: Array(1) }, { type: 5, indicies: [0] }],
    [{ player: 0, type: 26, select_cards: [{}], unselect_cards: [], can_finish: 'false' }, { type: 7, index: null }],
    [{ player: 0, type: 26, select_cards: [], unselect_cards: [null] }, { type: 7, index: 0 }]
  ]) {
    assert.equal(translateNativePrompt(p), null);
    assert.equal(chooseNativeAIResponse(p), null);
    assert.equal(validateNativeDuelResponse(p, response), false);
  }
});

test('payment hints depend on both the Stringid and the operation', () => {
  const star = 67196946n << 20n;
  assert.match(nativeSelectionHint(star, 'ANNOUNCE_NUMBER'), /LP payer/);
  assert.match(nativeSelectionHint(star + 1n, 'SELECT_CARD'), /Niveau/);
  assert.equal(nativeSelectionHint(star, 'SELECT_CARD'), undefined);
  assert.equal(nativeSelectionHint(star + 1n, 'SELECT_OPTION'), undefined);
  assert.match(nativeSelectionHint((21915012n << 20n) + 5n, 'SELECT_CARD'), /Syntoniseur/);
  assert.match(nativeSelectionHint((81816475n << 20n) + 2n, 'SELECT_CARD'), /Matériel Xyz à transférer/);
});

async function setup(t, decide) {
  const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      const custom = decide(request, prompt);
      if (custom !== undefined) return custom;
      if (request.nativeKind === 'SELECT_CHAIN') return prompt.forced ? 0 : null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(c => c.uid);
      return request.choices[0].value;
    }
  }, { rulesMode: 'native', nativeResources: await resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: [team, team], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { onMessages: batch => messages.push(...batch) } });
  assert.equal(await game.initDecks([{ id: 46986414 }, { id: 89631139 }, { id: 97590747 }], [{ id: 46986414 }]), true);
  const { OcgLocation: L, OcgPosition: P, OcgMessageType: M } = game.runtime.constants;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
    } finally { game.dispose(); }
  });
  const add = (code, location, sequence = 0) => game.runtime.addCard({ code, controller: 0, location, sequence,
    position: location === L.EXTRA ? P.FACEDOWN_DEFENSE : P.FACEUP_ATTACK });
  return { game, add, L, uid: code => game.playerHand.find(c => c.id === code).uid };
}

test('Tokusano Shinkyojin cannot take an unpayable 8, pays exactly 6 + 4 and draws two cards', async t => {
  let checked = false;
  const { game, add, L, uid } = await setup(t, (r, p) => {
    if (r.nativeKind !== 'SELECT_SUM') return;
    const [six, four, eight] = [70781052, 83011277, 89631139].map(code => String(p.selects.findIndex(c => c.code === code)));
    assert.match(r.description, /Cimetière/);
    assert.equal(r.canAddToSelection([], eight), false);
    assert.equal(r.canAddToSelection([], four), true);
    assert.equal(r.canAddToSelection([four], six), true);
    assert.match(r.selectionSummary([four]), /Il manque 6/);
    assert.equal(r.validateSelection([four, six]), true);
    checked = true;
    return [four, six];
  });
  for (const code of [50357013, 70781052, 83011277, 89631139]) add(code, L.HAND);
  assert.equal(await game.start(), true);
  assert.equal(await game.playSpellTrap(uid(50357013), 0), true);
  assert.ok(checked);
  assert.deepEqual(game.playerGraveyard.map(c => c.id).sort(), [50357013, 70781052, 83011277]);
  assert.equal(game.playerHand.length, 3);
});

test('Kaiser Sea Horse counts as two Tributes, enabling Blue-Eyes with a single physical card', async t => {
  let checked = false;
  const { game, add, L, uid } = await setup(t, (r, p) => {
    if (r.nativeKind !== 'SELECT_TRIBUTE') return;
    const double = String(p.selects.findIndex(c => c.code === 17444133));
    assert.equal(r.minimum, 1);
    assert.equal(r.canAddToSelection([], double), true);
    assert.equal(r.validateSelection([double]), true);
    checked = true;
    return [double];
  });
  add(89631139, L.HAND);
  add(17444133, L.MZONE);
  add(83011277, L.MZONE, 1);
  assert.equal(await game.start(), true);
  assert.equal(await game.summonMonster(uid(89631139), 2), true);
  assert.ok(checked);
  assert.deepEqual(game.playerGraveyard.map(c => c.id), [17444133]);
  assert.equal(game.playerMonsters[2].id, 89631139);
});

test('the Link procedure allows another material when the current step says 1/1 but cannot finish', async t => {
  let steps = 0;
  const { game, add, L } = await setup(t, (r, p) => {
    if (r.nativeKind !== 'SELECT_UNSELECT_CARD') return;
    steps++;
    if (p.unselect_cards.length === 1) {
      assert.equal(p.max, 1);
      assert.equal(p.can_finish, false);
      assert.match(r.description, /Une carte sélectionnée/);
      assert.ok(r.choices.some(c => c.label.startsWith('RETIRER')));
      assert.ok(r.choices.some(c => c.label.startsWith('AJOUTER')));
    }
    return p.can_finish ? null : 0;
  });
  add(97590747, L.MZONE);
  add(76812113, L.MZONE, 1);
  add(77637979, L.EXTRA);
  assert.equal(await game.start(), true);
  assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
  assert.ok(steps >= 2);
  assert.deepEqual(game.playerGraveyard.map(c => c.id).sort(), [76812113, 97590747]);
});

test('Machina Fortress blocks the third discard while preserving a different legal pair', async t => {
  let checked = false;
  const { game, add, L } = await setup(t, (r, p) => {
    if (r.nativeKind !== 'SELECT_SUM') return;
    const [six, five, one, seven] = [77585513, 70095154, 3657444, 5556499]
      .map(code => String(p.selects.findIndex(c => c.code === code)));
    assert.match(r.description, /défausser/);
    assert.equal(r.canAddToSelection([six], five), true);
    assert.equal(r.canAddToSelection([six, five], one), false);
    assert.equal(r.canAddToSelection([one], six), false);
    assert.equal(r.canAddToSelection([one], seven), true);
    assert.equal(r.validateSelection([six, five]), true);
    checked = true;
    return [six, five];
  });
  for (const code of [5556499, 77585513, 70095154, 3657444]) add(code, L.HAND);
  assert.equal(await game.start(), true);
  const action = game.getAvailableActions().nativeActions.find(a => a.kind === 'SELECT_SPECIAL_SUMMON' && a.card.id === 5556499);
  assert.equal(await game.activateNativeAction(action.id), true);
  assert.ok(checked);
  assert.deepEqual(game.playerGraveyard.map(c => c.id).sort(), [70095154, 77585513]);
  assert.deepEqual(game.playerHand.map(c => c.id), [3657444]);
});

test('Star Blast carries distinct public cost and Level instructions between its two WASM prompts', async t => {
  let payment = false, target = false;
  const { game, add, L, uid } = await setup(t, r => {
    if (r.nativeKind === 'ANNOUNCE_NUMBER') {
      assert.match(r.description, /LP payer/);
      payment = true;
      return 1;
    }
    if (r.nativeKind === 'SELECT_CARD') {
      assert.match(r.description, /Niveau/);
      target = true;
      return ['0'];
    }
  });
  for (const code of [67196946, 97590747]) add(code, L.HAND);
  assert.equal(await game.start(), true);
  assert.equal(await game.playSpellTrap(uid(67196946), 0), true);
  assert.ok(payment && target);
  assert.equal(game.playerLP, 7000);
  assert.equal(game.playerHand[0].level, 2);
});

test('computing possible payments never queries a hidden identity, even for a mandatory material', () => {
  const secret = () => assert.fail('hidden value read');
  const hidden = amount => ({ amount, controller: 1, location: 4, position: 8, sequence: 0,
    get code() { return secret(); }, get description() { return secret(); } });
  const prompt = { ...sum(8, [], []), selects_must: [hidden(3)], selects: [hidden(1), hidden(5)],
    get privateState() { return secret(); } };
  const { request } = translateNativePrompt(prompt, { resolveCard: secret, isPublicCard: secret });
  assert.equal(request.includedCandidates[0].name, 'Carte face verso');
  assert.equal(request.canAddToSelection([], '0'), false);
  assert.equal(request.canAddToSelection([], '1'), true);
  assert.equal(request.validateSelection(['1']), true);
  assert.deepEqual(chooseNativeAIResponse(prompt), { type: 14, indicies: [1] });
});
