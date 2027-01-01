import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { galleryCatalogue, galleryResults } from '../src/ui/MonsterGalleryCatalogue.js';
import { sigilCatalogue, sigilResults } from '../src/ui/SigilCatalogue.js';
import { galleryPaths, galleryOrigin } from '../src/ui/GalleryArtwork.js';
import { registerArtwork } from '../src/ui/LocalArtwork.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };

const { resources } = await loadNativeAuditInputs();
const monsters = galleryCatalogue(resources, toolkit);
const sigils = sigilCatalogue(resources, toolkit);
const monsterList = source => galleryResults(monsters, { source });
const sigilList = source => sigilResults(sigils, { source });
const ids = entries => new Set(entries.map(({card}) => card.id));

test('illustrated monsters distinguish actual fronts, illustrations and personal imports', () => {
  const initial = monsterList('front');
  const additions = monsterList('bundled');
  const all = monsterList('illustrated');
  const missing = monsterList('missing');
  assert.equal(initial.length, 106);
  assert.equal(additions.length, 54);
  assert.equal(all.length, 160);
  assert.deepEqual(ids(all), ids([...initial, ...additions]));
  assert.equal(missing.length + all.length, monsters.length);
  assert.deepEqual(ids([...all, ...missing]), ids(monsters));
  assert.deepEqual(monsterList('personal'), []);
  for (const { card } of additions) {
    assert.equal(galleryOrigin(card.id), 'bundled');
    assert.equal(galleryPaths(card.id).front, null);
    assert.ok(bundled[card.id]);
  }
  assert.equal(galleryOrigin('89631139'), 'front');
  assert.equal(galleryOrigin('00102380'), 'missing');
  assert.deepEqual([...ids(galleryResults(monsters, { query: '00645087', source: 'illustrated', race: 'Cyberse' }))], ['645087']);
});

test('spells and traps distinguish images from catalogue-only entries', () => {
  const originals = sigilList('front');
  const illustrations = sigilList('illustrated');
  const additions = sigilList('bundled');
  const missing = sigilList('missing');
  assert.equal(originals.length, 380);
  assert.equal(illustrations.length, 418);
  assert.equal(sigilResults(sigils, { family: 'spell', source: 'illustrated' }).length, 388);
  assert.equal(sigilResults(sigils, { family: 'trap', source: 'illustrated' }).length, 30);
  assert.equal(additions.length, 38);
  assert.equal(missing.length, 4563);
  assert.deepEqual(ids(illustrations), ids([...originals, ...additions]));
  assert.deepEqual(ids([...illustrations, ...missing]), ids(sigils));
  assert.deepEqual(sigilList('proxy'), []);
  assert.deepEqual(sigilList('personal'), []);
  for (const { card } of additions) assert.equal(galleryOrigin(card.id), 'bundled');
  assert.equal(sigilResults(sigils, { family: 'trap', source: 'bundled' }).length, 15);
  assert.equal(sigilResults(sigils, { family: 'spell', source: 'bundled' }).length, 23);
  assert.deepEqual([...ids(sigilResults(sigils, { source: 'bundled', query: '03129527', format: 'out' }))], ['3129527']);
  assert.deepEqual(sigilResults(sigils, { source: 'bundled', query: '03129527', format: 'legal' }), []);
  assert.deepEqual(ids([...additions, ...monsterList('bundled')]), new Set(Object.keys(bundled)));
});

test('all 578 local illustrations are present and each source is tied to its exact public ID', () => {
  assert.deepEqual(galleryPaths('43422537'),{ front: '/cards/small/43422537.jpg', crop: null });
  const all = [...monsterList('illustrated'), ...sigilList('illustrated')];
  assert.equal(all.length,578);
  assert.equal(ids(all).size,578);
  for (const {card} of all) {
    const {front,crop} = galleryPaths(card.id);
    assert.ok(front || crop);
    for (const path of [front,crop].filter(Boolean)) {
      assert.ok(path.endsWith('/' + card.id + '.jpg'), path);
      assert.ok(existsSync(new URL('../public' + path, import.meta.url)), card.id);
    }
  }
});

test('adding and removing personal imports refreshes the existing catalogues without reading images', () => {
  try {
    registerArtwork([{id:102380, kind:'art'}, {id:483, kind:'scan'}],
      () => assert.fail('A filter must not read a personal image'));
    assert.equal(galleryOrigin('00102380'), 'personal');
    assert.equal(galleryPaths('102380').front, null);
    assert.deepEqual([...ids(monsterList('personal'))], ['102380']);
    assert.deepEqual([...ids(sigilList('personal'))], ['483']);
    assert.equal(monsterList('illustrated').length, 161);
    assert.equal(monsterList('missing').length, monsters.length - 161);
    assert.equal(sigilList('illustrated').length, 419);
    assert.equal(sigilList('missing').length, 4562);
  } finally {
    registerArtwork([], null);
  }
  assert.equal(galleryOrigin('00102380'), 'missing');
  assert.deepEqual(sigilList('personal'), []);
  assert.equal(sigilList('missing').length, 4563);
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
  assert.ok(!galleryResults(monsters,{query:'Gadget Cyberse',source:'missing'}).some(({card}) => card.id==='645087'));
  assert.ok(!sigilResults(sigils,{query:'Double Invocation',family:'trap'}).some(({card}) => card.id==='43422537'));
  assert.equal(sigilResults(sigils,{query:'Parallel Teleport'})[0].identity.code, '00000483');
  for (const query of ['CID 4041', 'cid-4041', 'CID: 4041']) {
    assert.deepEqual(ids(galleryResults(monsters,{query})), new Set(['36996508','46986414']));
    assert.deepEqual(sigilResults(sigils,{query}), []);
  }
  assert.deepEqual(ids(galleryResults(monsters,{query:'DR1-FR051'})), new Set(['102380']));
  assert.deepEqual(ids(galleryResults(monsters,{query:'SDPLFR009'})), new Set(['645087']));
  assert.deepEqual(ids(sigilResults(sigils,{query:'duadfr059'})), new Set(['483']));
});

test('gallery names and number labels are always public catalogue values, including longer database ids', () => {
  for (const {identity, card} of [...monsters, ...sigils]) {
    assert.equal(identity.code, card.id.padStart(8,'0'));
    assert.ok(identity.name && identity.names.length);
    assert.ok(identity.label.includes(identity.code));
    assert.ok(!identity.other || identity.other !== identity.name);
  }
});
