import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { sideCardEntry } from '../src/ui/MatchSideDeck.js';

test('Side search keeps each copy, preserving its original slot and matching native and printed names and codes', () => {
  const dragon = STARTER_CARDS.find(c => c.id === '89631139');
  const deck = Object.freeze([dragon, STARTER_CARDS.find(c => c.id === '46986414'), dragon]);
  const entries = deck.map(sideCardEntry);
  for (const q of ['blue–eyes', 'Dragon blanc', 'CID 4007', '89631139', 'ldd-f001', 'LDDF001']) {
    assert.deepEqual(entries.flatMap(({matches},index) => matches(q) ? [index] : []), [0,2]);
  }
  assert.ok(entries.every(e => !e.matches('CID 400') && !e.matches('89631')));
  assert.equal(entries[0].number,'Nº 89631139');
  assert.match(entries[0].reference.url,/cid=4007&request_locale=fr/);
  assert.match(entries[0].stats,/Niveau 8 · ATK 3000 · DEF 2500/);
  assert.equal(entries[0].description, dragon.desc);
});

test('Side inspection distinguishes Lien and Rang and never adds DEF to a Link Monster', () => {
  const link = sideCardEntry(EXTRA_DECK_CARDS.find(c => c.linkRating));
  const xyz = sideCardEntry(EXTRA_DECK_CARDS.find(c => c.rank));
  assert.match(link.stats,/Lien 2 · ATK /);
  assert.doesNotMatch(link.stats,/DEF/);
  assert.match(xyz.stats,/Rang 4 · ATK .* · DEF /);
});

test('Side search accepts Japanese names and readings, aliases, announced names and exact product IDs', async () => {
  const { loadJapaneseNames, cardIdentity, historicalPrintIds } = await import('../src/ui/CardIdentity.js');
  assert.ok(await loadJapaneseNames());
  const entry = id => sideCardEntry({ id, name: 'Test' });
  assert.ok(entry(89631139).matches('青眼の白龍'));
  assert.ok(entry(89631139).matches('ブルーアイズ・ホワイト・ドラゴン'));
  assert.ok(!entry(89631139).matches('フルーアイズ・ホワイト・ドラゴン'));
  assert.ok(entry(68811206).matches('いだいなるせんしタイラー'));
  assert.ok(entry(101403048).matches(cardIdentity(101403048).announced));
  const historical = entry(historicalPrintIds('PID 3301001')[0]);
  assert.ok(historical.matches('PID #3301001'));
  assert.ok(!historical.matches('PID 330100'));
});
