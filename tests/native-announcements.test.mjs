import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { createNativeTcgCardTemplate, isPublicNativeDeclaration } from '../src/core/native/NativeCardCatalogue.js';
import { loadJapaneseNames, historicalPrintIds, cardIdentity } from '../src/ui/CardIdentity.js';
import { findAnnounceCards } from '../src/ui/BoardAnnouncement.js';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { chooseNativeAIResponse, nativeCardMatchesAnnounceOpcode, resolveNativeDuelPrompt,
  translateNativePrompt, validateNativeDuelResponse } from '../src/core/native/NativeDuelDecisions.js';

const resources = await loadNativeCardResources({ fetch: async path =>
  new Response(await readFile(new URL('../public' + path, import.meta.url))) });
await loadJapaneseNames();
const opcode = index => 0x4000000000000000n + (BigInt(index) << 32n);

test('declarations reject malformed masks, counts and u64 lists before displaying or sending anything', () => {
  for (const [invalid, response] of [
    [{ type: 140, available: -1n, count: 1 }, { type: 16, races: [1n] }],
    [{ type: 140, available: (1n << 40n) | 1n, count: 1 }, { type: 16, races: [1n] }],
    [{ type: 140, available: '1', count: 1 }, { type: 16, races: [1n] }],
    [{ type: 140, available: 1n, count: 0 }, { type: 16, races: [] }],
    [{ type: 141, available: 0x81, count: 1 }, { type: 17, attributes: [1] }],
    [{ type: 141, available: 1, count: 2 }, { type: 17, attributes: [1, 1] }],
    [{ type: 141, available: 1, count: 1, player: 2 }, { type: 17, attributes: [1] }],
    [{ type: 142, opcodes: [1n << 64n] }, { type: 18, card: 1 }],
    [{ type: 142, opcodes: [] }, { type: 18, card: 1 }],
    ...[[], [0n, , 2n], [2 ** 54], [-1n], [1n << 64n], Array(256).fill(0n)].map(options =>
      [{ type: 143, options }, { type: 19, value: 0 }])
  ]) {
    const prompt = { player: 0, ...invalid };
    const options = { isCardDeclarable: () => assert.fail('invalid prompt reached the card reader') };
    assert.equal(translateNativePrompt(prompt, options), null);
    assert.equal(chooseNativeAIResponse(prompt, options), null);
    assert.equal(validateNativeDuelResponse(prompt, response, options), false);
  }
});

test('number declarations preserve zero, duplicate and unsigned 64-bit choices, but answer by index', async () => {
  const prompt = { type: 143, player: 0, options: [0n, 0xffffffffffffffffn, 0n] };
  const d = translateNativePrompt(prompt);
  assert.deepEqual(d.request.choices.map(c => c.label), ['0', '18446744073709551615', '0']);
  assert.deepEqual(d.toResponse(2), { type: 19, value: 2 });
  assert.equal(d.toResponse('2'), null);
  assert.equal(d.toResponse(0xffffffffffffffffn), null);
  const runtime = { pendingPrompt: prompt, promptGeneration: 1 };
  assert.equal(await resolveNativeDuelPrompt({ prompt, runtime, onDecision() {
    runtime.promptGeneration++;
    return 2;
  } }), null);
});

test('ISSETCARD truncates the signed stack operand before converting to a JavaScript number', () => {
  const card = { code: 77, type: 1, setcodes: [0x1301] };
  assert.equal(nativeCardMatchesAnnounceOpcode(card, [0x20000000001301n, opcode(257)]), true);
  assert.equal(nativeCardMatchesAnnounceOpcode(card, [0x20000000002301n, opcode(257)]), false);
});

test('Crossout options use canonical passcodes and localized names without touching private data', () => {
  const [printed, native] = resources.canonicalCodeToSource.entries().next().value;
  const prompt = { player: 0, type: 142,
    opcodes: [BigInt(native), opcode(256), 89631139n, opcode(256), opcode(5)] };
  const metadata = new Map(resources.metadata);
  metadata.set(89631139, { name: 'Blue-Eyes White Dragon',
    get owner() { assert.fail('read owner'); }, get description() { assert.fail('read description'); } });
  const validated = [];
  const d = translateNativePrompt(prompt, { metadata, cardReader: code => resources.cards.get(code),
    resolveCard: () => assert.fail('read private mirror'),
    isCardDeclarable(code, opcodes) {
      validated.push(code);
      return nativeCardMatchesAnnounceOpcode(resources.cards.get(code), opcodes);
    } });
  assert.deepEqual(new Set(validated), new Set([native, 89631139]));
  assert.equal(d.request.choices.length, 2);
  const field = d.request.choices.find(c => c.value === native);
  assert.equal(field.artId, String(printed));
  assert.equal(field.passcode, String(printed));
  assert.deepEqual(d.toResponse(native), { type: 18, card: native });
  assert.equal(d.toResponse(printed), null);
  const dragon = d.request.choices.find(c => c.value === 89631139);
  assert.equal(dragon.name_en, 'Blue-Eyes White Dragon');
  assert.equal(dragon.name, 'Dragon Blanc aux Yeux Bleus');
  assert.equal(dragon.name_fr, dragon.name);
  assert.equal(dragon.artId, '89631139');
  assert.deepEqual(dragon.aliases, []);
  assert.ok(!JSON.stringify(d.request).includes('Dark Magician'));
});

test('a stale declaration skips database reads and an illegal AI answer reuses the original offered domain', async () => {
  const prompt = { type: 142, player: 1, opcodes: [1n] };
  const metadata = new Map([[27, { name: 'Alpha' }], [28, { name: 'Beta' }]]);
  const reads = [];
  const isCardDeclarable = code => { reads.push(code); return metadata.has(code); };
  assert.equal(await resolveNativeDuelPrompt({ prompt, metadata, isCardDeclarable,
    runtime: { pendingPrompt: null, closed: true } }), null);
  assert.deepEqual(reads, []);
  const response = await resolveNativeDuelPrompt({ prompt, metadata, isCardDeclarable,
    legalAI({ request }) {
      request.choices[0].value = 99;
      return 99;
    } });
  assert.deepEqual(response, { type: 18, card: 27 });
  assert.deepEqual(reads, [27, 28, 27]);
});

test('a card alias is an independent declaration only when the engine allows it', () => {
  const codes = [22702055, 295517, 78734254, 13857930, 9995766, 9995767];
  const metadata = new Map(codes.map(code => [code, resources.metadata.get(code)]));
  const options = { metadata, cardReader: code => resources.cards.get(code) };
  const announce = opcodes => translateNativePrompt({ type: 142, player: 0, opcodes }, options);
  const standard = announce([1n]);
  assert.deepEqual(standard.request.choices.map(c => c.value), [22702055, 78734254, 13857930, 9995766]);
  assert.ok(!JSON.stringify(standard.request).includes('TBR - Imperial Custom'));
  assert.equal(standard.toResponse(295517), null);
  const withAliases = announce([1n, opcode(20)]);
  assert.deepEqual(withAliases.toResponse(295517), { type: 18, card: 295517 });
  assert.deepEqual(withAliases.request.choices.find(c => c.value === 22702055).aliases, []);
});

test('declaration passcodes resolve to the permitted name, never to a disallowed answer or source row', () => {
  const options = { metadata: resources.metadata, cardReader: code => resources.cards.get(code),
    isPublicDeclaration: code => isPublicNativeDeclaration(resources, 'strict', code) };
  const select = opcodes => translateNativePrompt({ type: 142, player: 0, opcodes }, options);
  const restricted = select([22702055n, opcode(256)]);
  for (const query of ['A Legendary Ocean', 'Océan légendaire', '00295517', '2819435']) {
    assert.deepEqual(findAnnounceCards(restricted.request.choices, query).map(c => c.value), [22702055]);
  }
  assert.deepEqual(findAnnounceCards(restricted.request.choices, 'Fusion Substitute'), []);
  assert.deepEqual(restricted.toResponse(22702055), { type: 18, card: 22702055 });
  assert.equal(restricted.toResponse(295517), null);
  const tcg = select([1n]);
  assert.equal(tcg.request.choices.length, 13831);
  assert.equal(new Set(tcg.request.choices.map(c => c.name_en)).size, 13831);
  const printed = new Set(tcg.request.choices.flatMap(c => [c.passcode, ...c.aliasPasscodes ?? []]));
  const catalogue = new Set([...resources.cards.keys()].map(code => createNativeTcgCardTemplate(resources, code)?.id)
    .filter(Boolean));
  assert.deepEqual(printed, catalogue, 'all ordinary TCG passcodes map to exactly the available declared names');
  const valid = code => tcg.validate({ type: 18, card: code });
  for (const code of [64865, 10000110, 10000120, 71645243, 100458006, 12845564]) assert.equal(valid(code), false);
  for (const code of [55144522, 88264978, 101402095, 78734254, 13203964]) assert.equal(valid(code), true);
  assert.deepEqual(findAnnounceCards(tcg.request.choices, '12845564').map(c => c.value), [101402095]);
  assert.deepEqual(findAnnounceCards(tcg.request.choices, '101402095'), []);
  const search = (q, choices = tcg.request.choices) => findAnnounceCards(choices, q).map(item => item.value);
  for (const q of ['青眼の白龍','ブルーアイズ・ホワイト・ドラゴン']) {
    assert.ok(search(q).includes(89631139));
    assert.deepEqual(search(q,restricted.request.choices), []);
  }
  assert.ok(!search('フルーアイズ・ホワイト・ドラゴン').includes(89631139));
  assert.deepEqual(search('いだいなるせんしタイラー'),[68811206]);
  const firstSet = new Set(historicalPrintIds('PID 3301001'));
  const allowed = tcg.request.choices.filter(c => [c.passcode, ...(c.aliasPasscodes ?? [])].some(v=>firstSet.has(Number(v))));
  assert.ok(allowed.length);
  assert.deepEqual(new Set(search('PID #3301001')),new Set(allowed.map(c => c.value)));
  assert.deepEqual(search('PID 99999999'),[]);
  assert.deepEqual(search(cardIdentity(101403001).announced),[]);
  const explicit = select([1n, opcode(20), opcode(21)]);
  for (const code of [71645243, 295517]) assert.deepEqual(explicit.toResponse(code), { type: 18, card: code });
  for (const code of [10000110, 10000120, 9995767]) assert.equal(explicit.toResponse(code), null);
  assert.deepEqual(findAnnounceCards(explicit.request.choices, '00295517').map(c => c.value), [295517]);
});

test('an AI cannot expand a restricted declaration with an internal entry or an OCG-only code', async () => {
  const codes = [64865, 10000110, 22702055];
  const metadata = new Map(codes.map(code => [code, resources.metadata.get(code)]));
  const prompt = { type: 142, player: 1, opcodes: [1n] };
  const result = await resolveNativeDuelPrompt({ prompt, metadata,
    cardReader: code => resources.cards.get(code),
    isPublicDeclaration: code => isPublicNativeDeclaration(resources, 'strict', code),
    legalAI({ request }) {
      assert.deepEqual(request.choices.map(c => c.value), [22702055]);
      return { type: 18, card: 64865 };
    } });
  assert.deepEqual(result, { type: 18, card: 22702055 });
});

async function setup(t, startingPlayer, declare, rulesMode = 'native') {
  const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
  const messages = [];
  const game = new NativeDuelGame({
    onDecision(request) {
      if (request.nativeKind.startsWith('ANNOUNCE_')) return declare(request);
      if (request.nativeKind === 'SELECT_CHAIN') return game.pendingNativeDecision.forced ? 0 : null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(card => card.uid);
      return request.choices[0].value;
    }
  }, { rulesMode, nativeResources: resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: [team, team], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { onMessages: batch => messages.push(...batch) } });
  assert.equal(await game.initDecks([{ id: 46986414 }], [{ id: 46986414 }], [], [], { startingPlayer }), true);
  const { OcgLocation: L, OcgPosition: P, OcgMessageType: M } = game.runtime.constants;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
    } finally { game.dispose(); }
  });
  const add = (code, location, side = 'player', sequence = 0, position = P.FACEUP_ATTACK) =>
    game.runtime.addCard({ code, controller: game.controllerForSide(side), location, sequence, position });
  return { game, L, P, M, add, messages };
}

for (const mode of ['strict', 'native']) {
  test('Prohibition checks the same public names for the dock and raw replies in ' + mode, async t => {
    const { game, L, add } = await setup(t, 'player', request => {
      const offered = new Set(request.choices.map(c => c.value));
      assert.equal(offered.size, mode === 'strict' ? 13831 : 14335);
      assert.equal(offered.has(64865), mode === 'native');
      assert.ok(offered.has(55144522), 'a Forbidden card can still be named');
      assert.ok(!offered.has(10000110) && !offered.has(10000120));
      return undefined; // leave the prompt pending for a typed answer
    }, mode);
    add(43711255, L.HAND);
    add(97590747, L.HAND);
    assert.ok(await game.start());
    const hand = code => game.playerHand.find(c => c.id === code);
    assert.ok(await game.playSpellTrap(hand(43711255).uid, 0));
    const prompt = game.runtime.pendingPrompt;
    assert.equal(prompt.type, 142);
    const answer = card => game.respondNative({ type: 18, card });
    for (const code of [10000110, 10000120, 295517, 71645243, ...(mode === 'strict' ? [64865] : [])]) {
      assert.equal(await answer(code), false);
      assert.equal(game.runtime.pendingPrompt, prompt);
    }
    assert.ok(await answer(97590747));
    assert.ok(!game.getAvailableActions().normalSummonCardUids.includes(hand(97590747).uid));
  });
}

for (const first of ['player', 'opponent']) {
  test(`Abyssal Designator, Star Blast and Prohibition resolve through all four WASM announcements (${first} starts)`, async t => {
    const seen = [];
    const { game, L, add } = await setup(t, first, request => {
      assert.equal(request.side, 'player');
      seen.push(request.nativeKind);
      if (request.multiple) {
        const name = request.nativeKind === 'ANNOUNCE_RACE' ? 'Bête Divine' : 'DIVIN';
        const uid = request.candidates.find(card => card.name === name).uid;
        assert.equal(request.validateSelection([]), false);
        assert.equal(request.validateSelection([uid]), true);
        return [uid];
      }
      if (request.nativeKind === 'ANNOUNCE_NUMBER') {
        assert.deepEqual(request.choices.map(c => c.label), ['500', '1000', '1500']);
        return 1;
      }
      const umi = request.choices.find(c => c.value === 22702055);
      assert.ok(umi.aliases.includes('A Legendary Ocean'));
      assert.ok(umi.aliases.includes('Océan Légendaire'));
      assert.ok(!request.choices.some(c => c.value === 295517));
      const jinn = request.choices.find(c => c.value === 97590747);
      assert.equal(jinn.name_fr, 'La Jinn, Génie Mystique de la Lampe');
      assert.equal(jinn.passcode, '97590747');
      return jinn.value;
    });
    for (const code of [89801755, 67196946, 43711255, 97590747]) add(code, L.HAND);
    assert.equal(await game.start(), true);
    const hand = id => game.playerHand.find(c => c.id === id);
    const play = id => game.playSpellTrap(hand(id).uid, 1);
    assert.equal(await play(89801755), true);
    assert.equal(game.playerLP, 7000);
    assert.equal(await play(67196946), true);
    assert.equal(game.playerLP, 6000);
    assert.equal(hand(97590747).level, 2);
    assert.ok(game.getAvailableActions().normalSummonCardUids.includes(hand(97590747).uid));
    assert.equal(await play(43711255), true);
    assert.ok(!game.getAvailableActions().normalSummonCardUids.includes(hand(97590747).uid));
    assert.deepEqual(seen, ['ANNOUNCE_ATTRIB', 'ANNOUNCE_RACE', 'ANNOUNCE_NUMBER', 'ANNOUNCE_CARD']);
  });
}

test('Earthshaker announces two public Attributes, restricts the opponent to that pair and hides the set monster', async t => {
  const { game, L, P, M, messages, add } = await setup(t, 'player', request => {
    assert.equal(request.nativeKind, 'ANNOUNCE_ATTRIB');
    assert.equal(request.minimum, 2);
    assert.equal(request.maximum, 2);
    assert.deepEqual(request.candidates.map(c => c.name), ['LUMIÈRE', 'TÉNÈBRES']);
    assert.equal(request.validateSelection(['1']), false);
    assert.equal(request.validateSelection(['0', '0']), false);
    assert.equal(request.validateSelection(['1', '0']), true);
    return ['1', '0'];
  });
  add(60866277, L.SZONE, 'player', 0, P.FACEDOWN_DEFENSE);
  add(89631139, L.MZONE);
  add(46986414, L.MZONE, 'opponent');
  add(33184167, L.MZONE, 'opponent', 1, P.FACEDOWN_DEFENSE);
  assert.equal(await game.start(), true);
  assert.equal(await game.activateSetSpellTrap(0), true);
  assert.deepEqual(messages.filter(m => m.type === M.ANNOUNCE_ATTRIB)
    .map(({ player, count, available }) => [player, count, available]), [[0, 2, 48], [1, 1, 48]]);
  assert.equal(game.playerMonsters[0], null);
  assert.equal(game.opponentMonsters[0].id, 46986414);
  assert.equal(game.opponentMonsters[1].isSetFaceDown, true);
});

test('exact titles come before partial suggestions, homonyms stay distinct and edition codes can end with letters', () => {
  const byName = (id, name) => ({ value: id, passcode: String(id), name });
  const choices = [byName(10000, 'Ten Thousand Dragon'), byName(67048711, '7'),
    byName(22702055, 'Umi'), byName(42427230, 'Division'), byName(30548775, 'Division'),
    byName(777777777, 'A partial Umi 7')];
  const search = q => findAnnounceCards(choices, q).map(item => item.value);
  for (const q of ['blar-fr10k', 'BLAR EN10K', 'blarfr10k']) assert.deepEqual(search(q), [10000]);
  assert.equal(search('7')[0], 67048711);
  assert.deepEqual(search('umi').slice(0, 2), [22702055, 777777777]);
  assert.deepEqual(new Set(search('division').slice(0, 2)), new Set([42427230, 30548775]));
  assert.deepEqual(findAnnounceCards(choices.slice(1), 'BLAR-FR10K'), []);
});

test('public prerelease prints map to the only legal alias response in unrestricted declarations', () => {
  const select = mode => translateNativePrompt({ type: 142, player: 0, opcodes: [1n] }, {
    metadata: resources.metadata, cardReader: code => resources.cards.get(code),
    isPublicDeclaration: code => isPublicNativeDeclaration(resources, mode, code)
  });
  const free = select('unrestricted');
  const strict = select('strict');
  const ids = new Set(free.request.choices.flatMap(c => [c.passcode, ...c.aliasPasscodes ?? []]));
  assert.equal(ids.size, 14356);
  assert.ok(!ids.has('101403148'));
  for (const [source, printed, target] of [[101403048, '59128241', 41463181], [101403062, '19832229', 1295111]]) {
    assert.ok(ids.has(String(source)));
    assert.deepEqual(findAnnounceCards(free.request.choices, printed).map(c => c.value), [target]);
    assert.deepEqual(free.toResponse(target), { type: 18, card: target });
    for (const illegal of [source, Number(printed)]) assert.equal(free.toResponse(illegal), null);
    assert.deepEqual(findAnnounceCards(strict.request.choices, printed), []);
  }
});
