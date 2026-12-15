import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { galleryCatalogue, galleryResults, monsterArtwork } from '../src/ui/MonsterGalleryCatalogue.js';
import { sigilCatalogue, sigilResults, sigilArtwork, sigilImagePath } from '../src/ui/SigilCatalogue.js';
import { referenceView } from '../src/ui/MonsterGalleryReferences.js';
import { registerArtwork } from '../src/ui/LocalArtwork.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };

const { resources } = await loadNativeAuditInputs();
const monsters = galleryCatalogue(resources, toolkit);
const sigils = sigilCatalogue(resources, toolkit);
const monsterList = mode => galleryResults(monsters, { mode });
const sigilList = source => sigilResults(sigils, { source });
const ids = entries => new Set(entries.map(({card}) => card.id));

test('illustrated monsters retain independent calibration and personal filters', () => {
  const initial = monsterList('reference');
  const additions = monsterList('bundled');
  const all = monsterList('illustrated');
  const portraits = monsterList('portrait');
  assert.equal(initial.length, 51);
  assert.equal(additions.length, 53);
  assert.equal(all.length, 104);
  assert.deepEqual(ids(all), ids([...initial, ...additions]));
  assert.equal(portraits.length + all.length, monsters.length);
  assert.deepEqual(ids([...all, ...portraits]), ids(monsters));
  assert.deepEqual(monsterList('personal'), []);
  for (const { card } of additions) {
    assert.equal(monsterArtwork(card.id), 'bundled');
    assert.equal(referenceView(card.id), null, 'no invented reference camera');
    assert.ok(bundled[card.id]);
  }
  assert.equal(monsterArtwork('89631139'), 'reference');
  assert.equal(monsterArtwork('00102380'), 'portrait');
  assert.deepEqual([...ids(galleryResults(monsters, { query: '00645087', mode: 'illustrated', race: 'Cyberse' }))], ['645087']);
});

test('spells and traps distinguish available fallback emblems from the image being shown', () => {
  const originals = sigilList('image');
  const illustrations = sigilList('illustrated');
  const additions = sigilList('bundled');
  const emblems = sigilList('emblem');
  assert.equal(originals.length, 355);
  assert.equal(illustrations.length, 393);
  assert.equal(additions.length, 38);
  assert.equal(emblems.length, 4588);
  assert.deepEqual(ids(illustrations), ids([...originals, ...additions]));
  assert.deepEqual(ids([...illustrations, ...emblems]), ids(sigils));
  assert.deepEqual(ids([...additions, ...emblems]), ids(sigilList('proxy')));
  assert.deepEqual(sigilList('personal'), []);
  for (const { card } of additions) assert.equal(sigilArtwork(card), 'bundled');
  assert.equal(sigilResults(sigils, { family: 'trap', source: 'bundled' }).length, 15);
  assert.equal(sigilResults(sigils, { family: 'spell', source: 'bundled' }).length, 23);
  assert.deepEqual([...ids(sigilResults(sigils, { source: 'bundled', query: '03129527', format: 'out' }))], ['3129527']);
  assert.deepEqual(sigilResults(sigils, { source: 'bundled', query: '03129527', format: 'legal' }), []);
  assert.deepEqual(ids([...additions, ...monsterList('bundled')]), new Set(Object.keys(bundled)));
});

test('every original spell and trap has a gallery illustration even without a crop', () => {
  assert.equal(sigilImagePath('43422537'), '/cards/small/43422537.jpg');
  for (const {card} of sigilList('image')) {
    const path = sigilImagePath(card.id);
    assert.notEqual(path, '/custom-card-back.png');
    assert.ok(existsSync(new URL('../public' + path, import.meta.url)), card.id);
  }
});

test('adding and removing personal imports refreshes the existing catalogues without reading images', () => {
  try {
    registerArtwork([{id:102380, kind:'art'}, {id:483, kind:'scan'}],
      () => assert.fail('A filter must not read a personal image'));
    assert.equal(monsterArtwork('00102380'), 'personal');
    assert.equal(referenceView('102380'), null);
    assert.deepEqual([...ids(monsterList('personal'))], ['102380']);
    assert.deepEqual([...ids(sigilList('personal'))], ['483']);
    assert.equal(monsterList('illustrated').length, 105);
    assert.equal(monsterList('portrait').length, monsters.length - 105);
    assert.equal(sigilList('illustrated').length, 394);
    assert.equal(sigilList('emblem').length, 4587);
  } finally {
    registerArtwork([], null);
  }
  assert.equal(monsterArtwork('00102380'), 'portrait');
  assert.deepEqual(sigilList('personal'), []);
  assert.equal(sigilList('emblem').length, 4588);
});

test('French and English aliases select the same real cards without changing filters or templates', () => {
  for (const [catalogue, search, queries, id, cid] of [
    [monsters, galleryResults, ['Dragon Blanc aux Yeux Bleus', 'Blue–Eyes White Dragon', '89631139'], '89631139', 4007],
    [monsters, galleryResults, ['Gadget Cyberse', 'Cyberse Gadget', '00645087', '645087'], '645087', 13039],
    [sigils, sigilResults, ['Pot de Cupidité', 'POT DE CUPIDITE', 'Pot of Greed'], '55144522', 4844],
    [sigils, sigilResults, ['Force de Miroir', 'Mirror Force'], '44095762', 4887],
    [sigils, sigilResults, ['Double Invocation', 'Double Summon', '43422537'], '43422537', 7219],
  ]) {
    const original = catalogue.find(({card}) => card.id === id);
    for (const query of queries) {
      const first = search(catalogue,{query})[0];
      assert.equal(first.card.id, id, query);
      assert.equal(first.card, original.card);
      assert.equal(first.identity.code, id.padStart(8,'0'));
      assert.equal(first.identity.name, queries[0]);
      assert.equal(Number(first.identity.cid), cid);
    }
  }
  assert.ok(!galleryResults(monsters,{query:'Gadget Cyberse',mode:'portrait'}).some(({card}) => card.id==='645087'));
  assert.ok(!sigilResults(sigils,{query:'Double Invocation',family:'trap'}).some(({card}) => card.id==='43422537'));
  assert.equal(sigilResults(sigils,{query:'Parallel Teleport'})[0].identity.code, '00000483');
});

test('gallery names and number labels are always public catalogue values, including longer database ids', () => {
  for (const {identity, card} of [...monsters, ...sigils]) {
    assert.equal(identity.code, card.id.padStart(8,'0'));
    assert.ok(identity.name && identity.names.length);
    assert.ok(identity.label.includes(identity.code));
    assert.ok(!identity.other || identity.other !== identity.name);
  }
});
