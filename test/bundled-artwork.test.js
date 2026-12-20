import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import artwork from '../src/ui/BundledArtwork.json' with { type: 'json' };
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeCardTemplate, createNativeTcgCardTemplate, getNativeCardCopyIdentity } from '../src/core/native/NativeCardCatalogue.js';

const file = path => new URL('../' + path, import.meta.url);
const digest = data => createHash('sha256').update(data).digest('hex');
const pinned = (path, hash) => {
  const bytes = readFileSync(file('docs/audits/artifacts/' + path));
  assert.equal(digest(bytes), hash, path);
  return JSON.parse(bytes);
};

// The two inventories describe art from the cards that produce tokens, not
// illustrations of those tokens. No runtime download or inference by name.
const generators = 'token-monster-inventory-2026-10-11/';
const related = 'multireference-tokens-2026-10-13/';
const sources = [
  {
    folder: 'tokens/generators',
    records: pinned(generators + 'token-generator-reference-art.json',
      '8c63c6dbb8e2529f0cbcd9f9f80c1ace987296b92492553a36bc39dd1f140267').images,
    cards: pinned(generators + 'ygoprodeck-token-generator-api-2026-10-11.json',
      '2d996143e03c7aeaa5f0bdd6dbca38d9c76b700f3171c39efd4cd7cadf9f31f7').data
  },
  {
    folder: 'artwork',
    records: pinned(related + 'download-records.json',
      'dd89d51f73dabf9e2e1b2ecdd6a660e98128cc7995eec929e4d17887d6045c8e')
      .filter(row => row.kind === 'related-card-art'),
    cards: pinned(related + 'ygoprodeck-related-api-2026-10-13.json',
      '81efe33a007c9d6be9e5a41781b6e8d6f886ffe8d3c656ec1a8b53512b4e966c').data
  }
];

test('bundled illustrations cover exactly the verified crops without an existing card front or duplicate image', () => {
  const fronts = new Set(['cards/small', 'tokens/duel-small'].flatMap(folder =>
    readdirSync(file('public/' + folder)).filter(f => /^\d+\.jpg$/.test(f)).map(f => Number(f.slice(0, -4)))));
  assert.equal(fronts.size, 406);
  const expected = {}, hashes = new Set();
  for (const { folder, records, cards } of sources) {
    for (const row of records) {
      const id = row.cardCode;
      if (fronts.has(id)) continue;
      assert.ok(Number.isSafeInteger(id) && id > 0 && !Object.hasOwn(expected, id));
      assert.equal(row.imageId, id, 'Alternate image code ' + row.imageId);
      const card = cards.find(c => c.id === id);
      assert.equal(card.name, row.name);
      assert.ok(card.card_images.some(image => image.id === id && image.image_url_cropped === row.url), String(id));
      const path = '/' + folder + '/' + id + '.jpg';
      const bytes = readFileSync(file('public' + path));
      assert.equal(bytes.readUInt16BE(), 0xffd8, path);
      assert.equal(bytes.length, row.bytes);
      assert.equal(digest(bytes), row.sha256, path);
      if (folder === 'artwork') assert.equal(digest(readFileSync(file(row.path))), row.sha256);
      assert.ok(!hashes.has(row.sha256), 'Repeated image ' + path);
      hashes.add(row.sha256);
      expected[id] = path;
    }
  }
  // The checked-in alternate art also matches an independent catalogue ID.
  const path = '/artwork/36996508.jpg';
  const hash = digest(readFileSync(file('public'+path)));
  assert.equal(hash,'fa9376efb92c163b78baebadb1978e9619fb0b60fc1c8d85d1acaaa14d213fdd');
  assert.equal(hash,digest(readFileSync(file('docs/audits/artifacts/multireference-monsters-2026-10-13/references/36996508.jpg'))));
  hashes.add(hash);
  expected[36996508] = path;
  assert.equal(hashes.size, 92);
  assert.deepEqual(artwork, expected);
});

test('every bundled illustration maps to its exact canonical card, independently of TCG eligibility', async () => {
  const { resources } = await loadNativeAuditInputs();
  const counts = { monster: 0, spell: 0, trap: 0 };
  const outsideTcg = [];
  for (const key of Object.keys(artwork)) {
    const id = Number(key);
    if (id === 36996508) {
      const row = createNativeCardTemplate(resources,id);
      assert.equal(row.id,key);
      assert.equal(row.name_en,'Dark Magician');
      assert.equal(row.card_type,'monster');
      assert.ok(createNativeTcgCardTemplate(resources,id));
      counts.monster++;
      continue;
    }
    const source = sources.flatMap(s => s.cards).find(c => c.id === id);
    const card = createNativeCardTemplate(resources, id);
    assert.equal(card.id, key);
    assert.equal(getNativeCardCopyIdentity(resources, id), key, 'Unexpected alias ' + key);
    assert.equal(card.isToken, false);
    assert.equal(card.name_en, source.name);
    const kind = source.type === 'Spell Card' ? 'spell' : source.type === 'Trap Card' ? 'trap' : 'monster';
    assert.equal(card.card_type, kind, key);
    counts[kind]++;
    if (!createNativeTcgCardTemplate(resources, id)) outsideTcg.push(id);
  }
  // This distant printing has an independent row in the native catalogue.
  // Both versions of Dark Magician must share the same copy limit.
  assert.equal(getNativeCardCopyIdentity(resources, 36996508), '46986414');
  assert.ok(Object.hasOwn(artwork, '36996508'));
  assert.deepEqual(counts, { monster: 54, spell: 23, trap: 15 });
  assert.deepEqual(outsideTcg, [3129527, 18905769, 26364381, 41458361, 52768390]);
});
