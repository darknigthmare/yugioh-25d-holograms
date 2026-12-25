// Run with "node scripts/audit-sealed-draws.mjs". Compare equal samples
// before separately sweeping rare outcomes. The sweep is not a rate estimate.
import assert from 'node:assert/strict';
import { PRODUCTS, SEALED_CARD_IDS, isSealedPrint, openProduct } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { hasPrintReference, PRINT_REFERENCE_VERSION } from '../src/sealed/PrintReferences.js';

const seed = 7;
function stream() {
  let n = seed;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 2 ** 32;
  };
}

const documented = new Set();
const obtainable = new Set();
for (const id of SEALED_CARD_IDS) {
  for (const finish of Object.keys(FINISHES)) {
    const key = id + '/' + finish;
    if (hasPrintReference(id, finish)) documented.add(key);
    if (isSealedPrint(id, finish)) obtainable.add(key);
  }
}

function compare(mode) {
  const rng = stream();
  let sampled = 0, referenced = 0;
  const rounds = 100;
  for (let round = 0; round < rounds; round++) {
    for (const product of PRODUCTS) {
      for (const lot of openProduct(product, rng, mode)) {
        for (const c of lot.cards) {
          sampled++;
          if (hasPrintReference(c.id, c.rarity)) referenced++;
        }
      }
    }
  }
  return { rounds, sampled, referenced, proxies: sampled - referenced,
    percent: Number((100 * referenced / sampled).toFixed(4)) };
}

function sweep(mode) {
  const rng = stream();
  const ids = new Set();
  const pairs = new Set();
  const finishes = new Set();
  const boosters = PRODUCTS.filter(p => p.kind === 'booster' || p.id === 'triple');
  function draw(product, next) {
    for (const lot of openProduct(product, next, mode)) {
      for (const { id, rarity } of lot.cards) {
        ids.add(id);
        pairs.add(id + '/' + rarity);
        finishes.add(rarity);
      }
    }
  }
  // Visit every product, then focus on boosters with low-probability slots.
  for (let round = 0; round < 5000; round++) {
    for (const p of round < 10 ? PRODUCTS : boosters) draw(p, rng);
  }
  if (mode === 'classic') {
    // Force each supported finish band for the large Fields pool and probe
    // every selection interval. Alternate card and finish draw positions.
    for (const product of ['anniversary', 'builder', 'foil', 'star', 'series']) {
      for (const roll of [.001, .80, .93, .999]) {
        for (let i = 0; i < SEALED_CARD_IDS.length; i++) {
          for (const offset of [0, 1]) {
            let j = offset;
            draw(product, () => j++ % 2 ? (i + .5) / SEALED_CARD_IDS.length : roll);
          }
        }
      }
    }
  }
  assert.deepEqual(ids, new Set(SEALED_CARD_IDS));
  assert.deepEqual(finishes, new Set(Object.keys(FINISHES)));
  if (mode === 'standard') assert.deepEqual(pairs, documented);
  const referenced = [...pairs].filter(key => documented.has(key)).length;
  return { pairs, stats: { cards: ids.size, finishes: finishes.size, combinations: pairs.size,
    referenced, proxies: pairs.size - referenced } };
}

const standard = sweep('standard');
const classic = sweep('classic');
assert.deepEqual(new Set([...standard.pairs, ...classic.pairs]), obtainable);
const samples = { classic: compare('classic'), standard: compare('standard') };
assert.equal(samples.standard.proxies, 0);
assert.equal(samples.standard.sampled, samples.classic.sampled);
assert.ok(PRODUCTS.every(p => p.documented));
console.log(JSON.stringify({
  printSnapshot: PRINT_REFERENCE_VERSION, seed, products: PRODUCTS.length, references: documented.size,
  combinations: obtainable.size, coverage: { classic: classic.stats, standard: standard.stats }, samples
}, null, 2));
