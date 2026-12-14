import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PRODUCTS, SEALED_CARD_IDS, getSealedCard, openProduct } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../src/core/native/NativeCardReferenceArt.js';
import { getNativeCardTemplate } from '../src/core/native/NativeCardRegistry.js';
import { createNativeTcgCardTemplate, isSupportedNativeCatalogueCard } from '../src/core/native/NativeCardCatalogue.js';
import { validateCustomDeck } from '../src/ui/DeckBuilderRules.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';

const byId = id => PRODUCTS.find(product => product.id === id);
const { resources, coreModule, initializer } = await loadNativeAuditInputs();
const builder = {
  native: true, format: 'TCG', ...createTcgFormatPolicy(resources),
  isSupportedCard: (card, section) => isSupportedNativeCatalogueCard(resources, card, section)
};
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

test('all illustrated cards resolve locally and can enter an Advanced Deck under the current snapshot', () => {
  assert.equal(new Set(SEALED_CARD_IDS).size, 394);
  assert.equal(SEALED_CARD_IDS.length, 394);
  for (const id of SEALED_CARD_IDS) {
    const print = getSealedCard(id);
    assert.ok(Number.isInteger(id) && id > 0 && Object.isFrozen(print));
    assert.equal(Number(print.id), id);
    const scan = getNativeCardReferenceArt(id)?.full.assetPath ?? getLocalCardImagePath(id, 'small');
    assert.ok(scan && existsSync(new URL('../public' + scan, import.meta.url)), String(id));
    const template = createNativeTcgCardTemplate(resources, id);
    assert.ok(template?.tcgCopyLimit > 0, String(id));
    assert.equal(print.card_type, template.card_type);
    if (!getNativeCardTemplate(id)) {
      for (const key of ['name', 'type', 'race', 'attribute', 'level', 'atk', 'def', 'extra_type', 'linkRating']) {
        if (key in print) assert.equal(print[key], template[key], id + ' · ' + key);
      }
    }
  }
  for (const unknown of [55144522, 2906939, 0, '-1', 'constructor', null, '1e7', [10000000]]) assert.equal(getSealedCard(unknown), null);
  assert.ok(getSealedCard(12845564), 'the Oct 8 TCG publication supersedes the registry’s Oct 7 date');
  assert.equal(getSealedCard('04206964'), getSealedCard(4206964));
});

test('product metadata matches sealed contents, including multipacks, promos and every finish', () => {
  assert.equal(PRODUCTS.length, 50);
  for (const key of ['id', 'name', 'code', 'format']) {
    assert.equal(new Set(PRODUCTS.map(p => p[key])).size, PRODUCTS.length, key);
  }
  assert.deepEqual(new Set(PRODUCTS.map(p => p.kind)),
    new Set(['deck', 'tuck', 'booster', 'blister', 'box', 'tin', 'display', 'calendar']));
  assert.deepEqual(new Set(PRODUCTS.map(p => p.theme)), new Set([0, 1, 2, 3, 4, 5]));
  const rng = seeded(20261214);
  // Exercise every integer percentile on every recipe, then try independent draws.
  const rolls = Array.from({ length: 100 }, (_, i) => () => (i + .5) / 100);
  rolls.push(() => 0, () => 1 - Number.EPSILON, rng, rng, rng);
  const allFinishes = new Set();
  for (const p of PRODUCTS) {
    assert.match(p.code, /^[A-Z0-9]{4}$/);
    assert.ok(p.description && p.composition && p.guarantee);
    assert.ok(p.count >= p.batches && p.batches >= p.packs + p.deckCount);
    assert.ok(Object.isFrozen(p) && Object.isFrozen(p.rarities));
    const possible = new Set();
    for (const roll of rolls) {
      const batches = openProduct(p, roll);
      assert.equal(batches.length, p.batches);
      if (p.kind === 'deck') assert.deepEqual(batches[0].cards[0], { id: p.coverCard, rarity: 'ultra' });
      else assert.equal(p.coverCard, null);
      assert.equal(new Set(batches.map(b => b.label)).size, p.batches);
      assert.equal(batches.reduce((total, b) => total + b.cards.length, 0), p.count);
      assert.equal(batches.filter(b => b.deck).length, p.deckCount);
      for (const { cards, deck } of batches) {
        assert.ok(cards.length);
        if (!deck) assert.equal(new Set(cards.map(c => c.id)).size, cards.length, p.id);
        for (const { id, rarity } of cards) {
          assert.ok(Number.isInteger(id) && getSealedCard(id));
          assert.ok(Object.hasOwn(FINISHES, rarity));
          possible.add(rarity);
          allFinishes.add(rarity);
        }
      }
    }
    assert.deepEqual(possible, new Set(p.rarities), p.id);
  }
  assert.deepEqual(allFinishes, new Set(Object.keys(FINISHES)));
});

test('all decks are fixed, preserve sections, and pass the native TCG builder with their real card templates', () => {
  let decks = 0;
  for (const p of PRODUCTS) {
    const opened = openProduct(p, () => 0);
    const reroll = openProduct(p.id, () => .999);
    for (const [i, batch] of opened.entries()) {
      if (!batch.deck) continue;
      decks++;
      assert.deepEqual(batch, reroll[i]);
      assert.equal(batch.mainCount, 40);
      const cards = batch.cards.map(({ id }) => getNativeCardTemplate(id));
      assert.ok(cards.every(Boolean));
      const deck = { mainDeck: cards.slice(0, batch.mainCount), extraDeck: cards.slice(batch.mainCount), sideDeck: [] };
      const beforeCatalogue = validateCustomDeck(deck, 'strict', { native: true, format: 'TCG' });
      assert.equal(beforeCatalogue.valid, true, p.id + ' before catalogue load');
      const result = validateCustomDeck(deck, 'strict', builder);
      assert.equal(result.valid, true, p.id + ' ' + JSON.stringify(result.issues));
    }
  }
  assert.equal(decks, 11);
});

test('all eleven Decks launch in the bundled TCG core with Main and Extra cards in the correct zones', async () => {
  for (const product of PRODUCTS.filter(p => p.deckCount)) {
    for (const batch of openProduct(product, seeded(19)).filter(b => b.deck)) {
      const printed = batch.cards.map(c => getSealedCard(c.id));
      const main = printed.slice(0, batch.mainCount);
      const extra = printed.slice(batch.mainCount);
      const duel = new NativeDuelGame({}, {
        rulesMode: 'strict', nativeResources: resources,
        seed: [1n, 2n, 3n, 4n], shuffleUint32: () => 0, aiDelay: 0,
        runtimeOptions: { coreModule, initializer }
      });
      try {
        assert.equal(await duel.startDuel(main, main, extra, extra), true, batch.label);
        assert.equal(duel.nativeError, null);
        assert.deepEqual(duel.runtime.errors, []);
        assert.equal(duel.currentPhase, 'main1');
        assert.equal(duel.playerHand.length, 5);
        assert.equal(duel.playerDeck.length, 35);
        assert.equal(duel.playerExtraDeck.length, extra.length);
      } finally {
        duel.dispose();
      }
    }
  }
});

test('the classic booster and all nested reprints stay balanced and use the original card pool', () => {
  for (const id of ['classic', 'blister', 'display', 'collection', 'jubilee']) {
    const batches = openProduct(id, seeded(99));
    for (const { cards } of batches.slice(0, byId(id).packs)) {
      assert.equal(cards.length, 9);
      assert.equal(cards.filter(c => c.rarity === 'common').length, 8);
      assert.ok(FINISHES[cards[4].rarity].level >= 1);
      const templates = cards.map(c => getSealedCard(c.id));
      assert.equal(templates.filter(c => c.isFieldSpell).length, 1);
      assert.equal(templates.filter(c => c.card_type === 'trap').length, 1);
      assert.equal(templates.filter(c => c.card_type === 'monster').length, 6);
      assert.ok(templates.every(c => !c.extra_type || c.extra_type === 'fusion'));
    }
  }
});

test('fixed counts, guaranteed prints, and the Advent calendar are reproduced per opening', () => {
  const open = id => openProduct(id, seeded(318));
  assert.deepEqual(open('display').map(b => b.cards.length), Array(24).fill(9));
  assert.deepEqual(open('triple').map(b => b.cards.length), [9, 9, 9, 1]);
  assert.deepEqual(open('legendary').map(b => b.cards.length), [41, 42, 42]);
  assert.deepEqual(open('tin').map(b => b.cards.length), [18, 18, 18]);
  assert.ok(open('tin').every(b => b.cards.at(-1).rarity === 'prismatic'));
  assert.deepEqual(open('battle')[0].cards.map(c => c.rarity), ['common', 'common', 'common', 'rare', 'starfoil']);
  assert.ok(open('rarity')[0].cards.every(c => FINISHES[c.rarity].level >= 2));
  assert.ok(open('anniversary')[0].cards.slice(-2).every(c => FINISHES[c.rarity].level >= 4));
  const days = open('calendar');
  assert.equal(days.length, 24);
  assert.ok(days.every((b, i) => b.label === 'Jour ' + (i + 1) && b.cards.length === 1));
  assert.equal(new Set(days.map(b => b.cards[0].id)).size, 24);
  assert.equal(days[23].cards[0].rarity, 'quarter');
});

test('every passcode in the collection is obtainable while field spells stay bounded', () => {
  const collected = new Set();
  // The first card in each family has at most one interval per passcode.
  // This sweep visits each such interval without relying on a lucky seed.
  const steps = SEALED_CARD_IDS.length;
  for (let i = 0; i < steps; i++) {
    const [batch] = openProduct('series', () => (i + .5) / steps);
    assert.equal(batch.cards.filter(c => getSealedCard(c.id).isFieldSpell).length, 1);
    for (const c of batch.cards) collected.add(c.id);
  }
  assert.deepEqual(collected, new Set(SEALED_CARD_IDS));
});

test('openings are repeatable, isolated from other draws and reject unknown recipes or invalid random values', () => {
  const first = openProduct('display', seeded(37));
  const control = openProduct(byId('display'), seeded(37));
  assert.deepEqual(first, control);
  first[0].cards.pop();
  first[1].cards[0].id = 0;
  assert.deepEqual(openProduct({ id: 'display', batches: 0, count: 1 }, seeded(37)), control);
  assert.notDeepEqual(openProduct('display', seeded(36)), control);
  for (const id of [null, undefined, 'toString', '']) assert.throws(() => openProduct(id), RangeError);
  for (const bad of [Infinity, NaN, -1, 1, '0']) assert.throws(() => openProduct('series', () => bad), RangeError);
});
