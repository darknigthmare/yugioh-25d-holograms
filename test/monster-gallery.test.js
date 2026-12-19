import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { galleryCatalogue, galleryResults, galleryPage, galleryType } from '../src/ui/MonsterGalleryCatalogue.js';
import { getCardImageUrl, getCardCroppedImageUrl } from '../src/cards.js';
import { SEALED_CARD_IDS } from '../src/sealed/Products.js';
import { referenceView } from '../src/ui/MonsterGalleryReferences.js';
import { proxyPortrait } from '../src/ui/ProxyPortraits.js';
import index from '../src/ui/ProxyPortraits.json' with { type: 'json' };

test('gallery jumps only to valid pages and translates types without changing the native key', () => {
  assert.equal(galleryPage(' 782 ', 782), 781);
  assert.equal(galleryPage(1, 782), 0);
  for (const value of ['', '0', '78e1', '7.5', '-2', '783', '12x', null]) assert.equal(galleryPage(value, 782), null);
  assert.equal(galleryPage(1, 0), null);
  assert.equal(galleryType('Fiend'), 'Démon');
  assert.equal(galleryType('Machine'), 'Machine');
});

test('gallery enumerates canonical monsters, including every playable individual without invented artwork', async () => {
  const { resources } = await loadNativeAuditInputs();
  const cards = galleryCatalogue(resources, toolkit);
  const unique = new Map(cards.map(e => [e.card.id, e]));
  assert.equal(cards.length, 9375);
  assert.equal(unique.size, cards.length);
  assert.ok(cards.every(({card}) => card.card_type === 'monster' && !card.isToken));
  const individual = galleryResults(cards, { mode: 'individual' });
  const shared = galleryResults(cards, { mode: 'shared' });
  assert.equal(individual.length, 9375);
  for (const [race, count] of [
    ['Dragon', 820],
    ['Fiend', 920],
    ['Warrior', 1169],
    ['Spellcaster', 813],
    ['Beast', 431],
    ['Aqua', 293],
    ['Thunder', 153],
    ['Pyro', 162],
    ['Machine', 1060],
    ['Cyberse', 297],
    ['Rock', 275],
    ['Winged Beast', 338],
    ['Fairy', 581],
    ['Psychic', 218],
    ['Zombie', 275],
    ['Beast-Warrior', 269],
    ['Fish', 147],
    ['Dinosaur', 151],
    ['Insect', 275],
    ['Plant', 258],
    ['Sea Serpent', 107],
    ['Wyrm', 100],
    ['Reptile', 194],
    ['Illusion', 62],
    ['Divine-Beast', 6],
    ['Creator God', 1]
  ]) {
    assert.equal(cards.filter(e => e.card.race === race).length, count);
    assert.equal(galleryResults(cards, { race, mode: 'individual' }).length, count);
  }
  const additions = galleryResults(cards, { mode: 'recent' });
  assert.equal(galleryResults(cards, { mode: 'previous' }).length, 1322);
  assert.equal(galleryResults(cards, { mode: 'v11' }).length, 1501);
  assert.equal(shared.length, 0);
  for (const [mode, predicate] of [
    ['outside', e => e.limit === null], ['forbidden', e => e.limit === 0],
    ['extra', e => Boolean(e.card.extra_type)]
  ]) {
    const filtered = galleryResults(cards, { mode });
    assert.ok(filtered.length > 0);
    assert.deepEqual(filtered, cards.filter(predicate));
  }
  assert.equal(galleryResults(cards, { query: 'demon', race: 'Fiend' }).length, 920);
  assert.equal(additions.filter(e => e.limit > 0).length, 3435);
  assert.equal(additions.filter(e => e.limit === 0).length, 28);
  assert.equal(additions.filter(e => e.limit === null).length, 181);
  assert.equal(additions.filter(e => e.card.extra_type === 'link').length, 146);
  assert.ok(additions.every(card => !card.previous));
  assert.equal(additions.length, 3644);
  assert.ok(additions.every(entry => entry.individual));
  const compared = galleryResults(cards, { mode: 'reference' });
  assert.equal(compared.length, 51);
  assert.deepEqual(compared, cards.filter(({ card }) => SEALED_CARD_IDS.includes(Number(card.id))));
  for (const {card} of compared) {
    const view = referenceView(card.id);
    assert.ok(Object.values(view).every(Number.isFinite));
    assert.deepEqual(view, referenceView(card.id.padStart(8, '0')));
    assert.ok(!proxyPortrait(card.id));
    assert.notEqual(getCardCroppedImageUrl(card.id), '/custom-card-back.png');
  }
  assert.equal(shared.length + individual.length, cards.length);
  const tcg = galleryResults(cards, { mode: 'tcg' });
  assert.ok(tcg.every(({ card }) => toolkit.createNativeTcgCardTemplate(resources, card)?.tcgCopyLimit > 0));
  const direct = galleryResults(cards, { query: '00102380' });
  assert.equal(direct.length, 1);
  assert.equal(direct[0].card.id, '102380');
  assert.equal(galleryResults(cards, { query: '88264978' })[0].limit, 3);
  const narrow = galleryResults(cards, { race: 'Machine', attribute: 'DARK', mode: 'individual' });
  assert.ok(narrow.length && narrow.every(item => item.card.race === 'Machine' && item.card.attribute === 'DARK'));
  assert.equal(galleryResults([{ search: 'ete machine' }], { query: 'MâChInE été' }).length, 1);

  const needed = individual.filter(e => getCardImageUrl(e.card.id) === '/custom-card-back.png');
  const extended = needed.filter(({ card }) => card.id.length === 9);
  assert.equal(extended.length, 85);
  for (const { card, limit } of extended) {
    assert.equal(limit, null);
    assert.ok(proxyPortrait(card.id));
    assert.deepEqual(proxyPortrait(card.id), proxyPortrait(Number(card.id)));
    assert.equal(proxyPortrait('x' + card.id), undefined);
  }
  const ids = index.sheets.flatMap(s => s.ids);
  assert.equal(index.cols, 8);
  assert.equal(ids.length, needed.length);
  assert.deepEqual(new Set(ids), new Set(needed.map(e => Number(e.card.id))));
  for (const { file, ids } of index.sheets) {
    const data = readFileSync(new URL('../public/portraits/' + file, import.meta.url));
    assert.equal(data.subarray(8, 12).toString(), 'WEBP');
    assert.equal(file, createHash('sha256').update(data).digest('hex').slice(0, 16) + '.webp');
    assert.ok(ids.length > 0 && ids.length <= index.cols ** 2);
    ids.forEach((id, i) => assert.deepEqual(proxyPortrait(id), { path: '/portraits/' + file, index: i }));
  }
});
