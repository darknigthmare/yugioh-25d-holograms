import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { galleryCatalogue, galleryResults } from '../src/ui/MonsterGalleryCatalogue.js';
import { getCardImageUrl } from '../src/cards.js';
import { proxyPortrait } from '../src/ui/ProxyPortraits.js';
import index from '../src/ui/ProxyPortraits.json' with { type: 'json' };

test('gallery enumerates canonical monsters, including every playable individual without invented artwork', async () => {
  const { resources } = await loadNativeAuditInputs();
  const cards = galleryCatalogue(resources, toolkit);
  const unique = new Map(cards.map(e => [e.card.id, e]));
  assert.equal(cards.length, 9375);
  assert.equal(unique.size, cards.length);
  assert.ok(cards.every(({card}) => card.card_type === 'monster' && !card.isToken));
  const individual = galleryResults(cards, { mode: 'individual' });
  const shared = galleryResults(cards, { mode: 'shared' });
  assert.equal(individual.length, 1747);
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
