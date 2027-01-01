import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { galleryCatalogue, galleryResults, galleryPage, galleryType } from '../src/ui/MonsterGalleryCatalogue.js';
import { SEALED_CARD_IDS } from '../src/sealed/Products.js';
import { PEGASUS_CARD_REFERENCE_ART } from '../src/core/native/PegasusCardReferenceArt.js';
import {RIDING_CARD_REFERENCE_ART} from '../src/core/native/RidingCardReferenceArt.js';
import {KINGDOM_CARD_REFERENCE_ART} from '../src/core/native/KingdomCardReferenceArt.js';
import { galleryPaths, galleryOrigin, artworkFirst } from '../src/ui/GalleryArtwork.js';

test('gallery jumps only to valid pages and translates types without changing the native key', () => {
  assert.equal(galleryPage(' 782 ', 782), 781);
  assert.equal(galleryPage(1, 782), 0);
  for (const value of ['', '0', '78e1', '7.5', '-2', '783', '12x', null]) assert.equal(galleryPage(value, 782), null);
  assert.equal(galleryPage(1, 0), null);
  assert.equal(galleryType('Fiend'), 'Démon');
  assert.equal(galleryType('Machine'), 'Machine');
});

test('gallery enumerates canonical monsters, without invented artwork or synthetic classifications', async () => {
  const { resources } = await loadNativeAuditInputs();
  const cards = galleryCatalogue(resources, toolkit);
  const unique = new Map(cards.map(e => [e.card.id, e]));
  assert.equal(cards.length, 9375);
  assert.equal(unique.size, cards.length);
  assert.ok(cards.every(({card}) => card.card_type === 'monster' && !card.isToken));
  assert.ok(cards.every(e => !('individual' in e) && !('recent' in e)));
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
    assert.equal(galleryResults(cards, { race }).length, count);
  }
  for (const [mode, predicate] of [
    ['outside', e => e.limit === null], ['forbidden', e => e.limit === 0],
    ['extra', e => Boolean(e.card.extra_type)]
  ]) {
    const filtered = galleryResults(cards, { mode });
    assert.ok(filtered.length > 0);
    assert.deepEqual(filtered, cards.filter(predicate));
  }
  assert.equal(galleryResults(cards, { query: 'demon', race: 'Fiend' }).length, 920);
  const compared = galleryResults(cards, { source: 'front' });
  assert.equal(compared.length, 106);
  assert.deepEqual(compared, cards.filter(({ card }) => SEALED_CARD_IDS.includes(Number(card.id))
    || Object.hasOwn(PEGASUS_CARD_REFERENCE_ART, card.id)||Object.hasOwn(RIDING_CARD_REFERENCE_ART,card.id)||Object.hasOwn(KINGDOM_CARD_REFERENCE_ART,card.id)));
  for (const {card} of compared) {
    assert.ok(galleryPaths(card.id).front);
    assert.ok(galleryPaths(card.id).crop);
  }
  const cover = artworkFirst(cards);
  assert.equal(cover.length, cards.length);
  assert.ok(cover.slice(0,160).every(e => galleryOrigin(e.card.id) !== 'missing'));
  assert.ok(cover.slice(160).every(e => galleryOrigin(e.card.id) === 'missing'));
  assert.deepEqual(cover.slice(0,160), galleryResults(cards, {source:'illustrated'}));
  const tcg = galleryResults(cards, { mode: 'tcg' });
  assert.ok(tcg.every(({ card }) => toolkit.createNativeTcgCardTemplate(resources, card)?.tcgCopyLimit > 0));
  const direct = galleryResults(cards, { query: '00102380' });
  assert.equal(direct.length, 1);
  assert.equal(direct[0].card.id, '102380');
  assert.equal(galleryResults(cards, { query: '88264978' })[0].limit, 3);
  const narrow = galleryResults(cards, { race: 'Machine', attribute: 'DARK' });
  assert.ok(narrow.length && narrow.every(item => item.card.race === 'Machine' && item.card.attribute === 'DARK'));
  assert.equal(galleryResults([{ search: 'ete machine' }], { query: 'MâChInE été' }).length, 1);

  const extended = cards.filter(({card}) => card.id.length === 9 && !galleryPaths(card.id).front);
  assert.equal(extended.length, 85);
  for (const { card, limit } of extended) {
    assert.equal(limit, null);
    assert.notEqual(galleryOrigin(card.id), 'front');
  }
});
