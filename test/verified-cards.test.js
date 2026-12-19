import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { SOLO_MISSIONS, buildMissionDecks } from '../src/content/SoloCampaign.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import * as catalogue from '../src/core/native/NativeCardCatalogue.js';
import { NATIVE_CARDS } from '../src/core/native/NativeCardRegistry.js';
import { verifiedPlayableCard, verifiedSearchResults } from '../src/core/native/VerifiedCards.js';
import { OcgType, OcgScope } from '../src/core/native/vendor/ocgcore/index.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { DuelGame } from '../src/game.js';
import { validateCustomDeck, canAddDeckBuilderCard } from '../src/ui/DeckBuilderRules.js';
import { MatchController } from '../src/ui/MatchController.js';
import { NATIVE_TOKEN_RECORDS } from '../src/ui/TokenMonsterProfiles.js';

const resources = await loadNativeCardResources({ fetch: async path =>
  new Response(readFileSync(new URL(`../public${path}`, import.meta.url))) });
const resolveCard = id => verifiedPlayableCard(id, catalogue, resources);
const sandbox = {
  resolveCard,
  isSupportedCard: (card, section) => catalogue.isSupportedNativeCatalogueCard(resources, card, section),
  getCopyIdentity: card => catalogue.getNativeCardCopyIdentity(resources, card)
};
const strict = {
  ...sandbox, ...createTcgFormatPolicy(resources), native: true,
  resolveCard: id => verifiedPlayableCard(id, catalogue, resources, 'strict')
};

test('every playable passcode and variant resolves against the embedded card data, excluding Tokens and special scopes', t => {
  const excluded = OcgScope.ANIME | OcgScope.ILLEGAL | OcgScope.VIDEO_GAME | OcgScope.CUSTOM
    | OcgScope.RUSH | OcgScope.LEGEND | OcgScope.HIDDEN;
  const unique = new Set(), tcg = new Set();
  let variants = 0;
  for (const [id, metadata] of resources.metadata) {
    const card = resolveCard(id);
    const regional = strict.resolveCard(id);
    if (regional) {
      assert.equal(regional.id, card?.id);
      tcg.add(regional.id);
    }
    if (!card) continue;
    assert.equal(metadata.ot & excluded, 0, String(id));
    assert.ok(sandbox.isSupportedCard(card));
    assert.equal(resolveCard(card.id), card);
    assert.equal(sandbox.getCopyIdentity(id), sandbox.getCopyIdentity(card.id));
    if (Number(card.id) !== id) variants++;
    unique.add(card.id);
  }
  assert.equal(unique.size, catalogue.getNativeCardCatalogueCount(resources));
  assert.equal(tcg.size, catalogue.getNativeTcgCardCatalogueCount(resources));
  for (const token of NATIVE_TOKEN_RECORDS) {
    assert.ok(resources.cards.get(token.code).type & OcgType.TOKEN);
    assert.equal(resolveCard(token.code), null);
  }
  t.diagnostic(`${unique.size} canonical cards, ${variants} variants, ${tcg.size} TCG entries, ${NATIVE_TOKEN_RECORDS.length} token records excluded`);
});

test('registered, preset and solo campaign cards have a matching code, classification and printed stats', t => {
  const starter = [...STARTER_CARDS, ...EXTRA_DECK_CARDS];
  for (const card of [...starter, ...NATIVE_CARDS]) {
    const record = resources.cards.get(Number(card.id));
    assert.ok(record, card.id);
    const template = resolveCard(card.id);
    assert.equal(template, verifiedPlayableCard(card.id));
    assert.equal(template.card_type, card.card_type);
    const expected = record.type & OcgType.MONSTER ? 'monster' : record.type & OcgType.SPELL ? 'spell' : 'trap';
    assert.equal(template.card_type, expected);
    if (expected === 'monster') {
      assert.equal(template.atk, record.attack);
      if (!(record.type & OcgType.LINK)) assert.equal(template.def, record.defense);
    }
  }
  const main = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
  const presets = main.slice(main.indexOf('const SANDBOX_PREMADE_DECKS ='), main.indexOf('\nlet selectedGameMode ='));
  const collections = vm.runInNewContext(`${presets}\n[SANDBOX_PREMADE_DECKS, PREMADE_DECKS]`);
  let presetCount = 0, campaignCount = 0;
  for (const collection of collections) for (const deck of Object.values(collection)) {
    for (const [section, ids] of Object.entries(deck)) for (const id of ids) {
      const card = verifiedPlayableCard(id);
      assert.ok(card, id);
      assert.ok(sandbox.isSupportedCard(card, section), id);
      presetCount++;
    }
  }
  for (const mission of SOLO_MISSIONS) for (const deck of Object.values(buildMissionDecks(mission.id))) {
    for (const cards of Object.values(deck)) for (const card of cards) {
      assert.equal(resolveCard(card.id)?.name, card.name);
      campaignCount++;
    }
  }
  t.diagnostic(`${starter.length} starter cards, ${NATIVE_CARDS.length} registered cards, ${presetCount} preset and ${campaignCount} campaign slots`);
});

test('search only uses API results as passcode hints, even if cached or provided with fabricated properties', () => {
  const hints = [
    { id: 12345678, name: 'Unknown' }, { id: 176393, name: 'Token' },
    { id: 89631140, name: 'Forged', atk: 99999, image_url: '/forged.png' },
    { id: '089631139', name: 'Duplicate' }, { id: 12482652, type: 'Trap Card' }
  ];
  const matches = verifiedSearchResults('zz-no-local-match', catalogue, resources, hints);
  assert.deepEqual(matches, [resolveCard(89631139), resolveCard(12482652)]);
  assert.deepEqual(verifiedSearchResults('zz-no-local-match', null, null, hints), [resolveCard(89631139)]);
  assert.deepEqual(verifiedSearchResults('12345678', catalogue, resources, hints), []);
  assert.deepEqual(verifiedSearchResults('89631140', catalogue, resources), [resolveCard(89631139)]);
  assert.deepEqual(verifiedSearchResults('04206964', null, null), [resolveCard(4206964)]);
  assert.equal(verifiedSearchResults('Ojama Green', catalogue, resources)[0].id, '12482652');
  for (const id of [0, null, [], [89631139], { id: 89631139 }, ' 89631139', '+89631139', '00089631139', '42e2', 12345678]) {
    assert.equal(resolveCard(id), null);
  }
});

function makeDeck() {
  const monsters = STARTER_CARDS.filter(card => card.type === 'Normal Monster').slice(0, 20);
  return {
    mainDeck: monsters.flatMap(card => [card, card]),
    extraDeck: [resolveCard(44508094)],
    sideDeck: [resolveCard(2084239), resolveCard(77637979)]
  };
}

test('unknown codes cannot be registered in any section, aliases respect the combined copy limit', () => {
  for (const section of ['mainDeck', 'extraDeck', 'sideDeck']) {
    const deck = makeDeck();
    const unknown = { ...deck[section][0], id: '12345678' };
    assert.equal(canAddDeckBuilderCard(deck, unknown, section, 'sandbox', sandbox).allowed, false);
    deck[section][0] = unknown;
    assert.equal(validateCustomDeck(deck, 'sandbox', sandbox).issues[0].code, 'UNKNOWN_CARD');
  }
  const deck = makeDeck();
  deck.sideDeck = [resolveCard(22702055), resolveCard(22702055), resolveCard(295517)];
  assert.equal(validateCustomDeck(deck, 'sandbox', sandbox).valid, true);
  assert.equal(canAddDeckBuilderCard(deck, resolveCard(295517), 'mainDeck', 'sandbox', sandbox).allowed, false);
  deck.sideDeck.push(resolveCard(295517));
  assert.ok(validateCustomDeck(deck, 'sandbox', sandbox).issues.some(issue => issue.code === 'COPY_LIMIT_EXCEEDED'));
});

test('Sandbox launches verified templates including native BigInt cards and routes search to the player in Main Phase', () => {
  const game = new DuelGame({}, { rulesMode: 'sandbox', resolveCard });
  game.startPhaseFlow = () => {};
  const deck = makeDeck();
  deck.mainDeck[0] = { id: 12482652, name: 'Forged', atk: 9000 };
  assert.ok(game.startDuel(deck.mainDeck, deck.mainDeck, [], []));
  const ojama = [...game.playerHand, ...game.playerDeck].find(card => card.id === '12482652');
  assert.equal(ojama.name, 'Ojama Green');
  assert.equal(ojama.atk, 0);
  assert.equal(game.addSandboxCard(89631139), null);
  game.phases.currentPhase = 'main1';
  const original = game.playerHand.length;
  assert.equal(game.addSandboxCard(176393), null);
  assert.equal(game.addSandboxCard(12345678), null);
  assert.equal(game.addCardToHand({ id: 12345678 }), null);
  const extra = game.addSandboxCard(73082255);
  assert.equal(extra.location, 'extra_deck');
  assert.equal(game.playerHand.length, original);
  assert.equal(game.playerExtraDeck[0], extra);
  const first = game.addSandboxCard(89631140);
  const second = game.addCardToHand({ id: 89631139, atk: 0, name: 'Forged' });
  assert.notEqual(first.uid, second.uid);
  assert.equal(first.id, '89631139');
  assert.equal(second.atk, 3000);
  for (const card of [first, second, extra]) {
    assert.equal(card.ownerId, 'player');
    assert.equal(card.controllerId, 'player');
  }
  game.phases.currentTurnOwner = 'opponent';
  assert.equal(game.addSandboxCard(89631139), null);
  assert.equal(game.startDuel([{ id: 12345678 }], deck.mainDeck, [], []), false);
  assert.equal(game.startDuel(deck.mainDeck, deck.mainDeck, [{ id: 89631139 }], []), false);
});

test('between-game restore rehydrates both seats, including registered, active and staged Side Decks', () => {
  const deck = makeDeck();
  const match = new MatchController({ engineOptions: strict });
  match.startMatch({ firstPlayerId: 'player', decks: { player: deck, opponent: deck } });
  match.recordDuelResult('opponent');
  assert.equal(match.stageSideDeck('player', deck).valid, true);
  const payload = match.toJSON();
  for (const decks of [payload.engine.state.registeredDecks, payload.engine.state.activeDecks, payload.controller.stagedDecks]) {
    for (const cards of Object.values(decks)) for (const section of Object.values(cards)) {
      Object.assign(section[0], { name: 'Forged', atk: 999999, image_url: '/forged.png' });
    }
  }
  const restored = MatchController.deserialize(JSON.stringify(payload), { engineOptions: strict });
  assert.doesNotMatch(restored.serialize(), /Forged|forged\.png/);
  const before = restored.serialize();
  payload.controller.stagedDecks.player.sideDeck[0].id = 12345678;
  assert.throws(() => restored.restore(payload), /Unknown saved card/);
  assert.equal(restored.serialize(), before);
});
