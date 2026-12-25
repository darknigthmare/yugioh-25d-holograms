import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, SEALED_CARD_IDS, getSealedCard, openProduct, productGuide, restoreProductLots } from '../src/sealed/Products.js';
import { hasPrintReference } from '../src/sealed/PrintReferences.js';

test('a product guide is a read-only projection of its actual recipe in both modes', () => {
  for (const mode of ['standard','classic']) {
    let count = 0, lots = 0;
    const illustrations = new Set(), pairs = new Set();
    for (const product of PRODUCTS) {
      const guide = productGuide(product,mode);
      assert.equal(guide.length, product.batches);
      lots += guide.length;
      assert.equal(guide.flatMap(b => b.slots).length, product.count);
      for (const {slots} of guide) {
        count += slots.length;
        for (const options of slots) {
          const total = options.reduce((n,r) => n + r.weight, 0);
          assert.equal(new Set(options.map(f => f.rarity)).size, options.length);
          for (const {weight, total:sum, ids, rarity} of options) {
            assert.equal(total, sum);
            assert.ok(weight > 0 && ids.length > 0);
            for (const id of ids) {
              assert.ok(getSealedCard(id));
              if (mode === 'standard') assert.ok(hasPrintReference(id,rarity));
              illustrations.add(id);
              pairs.add(id + '/' + rarity);
            }
          }
        }
      }
      for (const roll of [0,.5,.75,.9,.98,.99999]) {
        const draws = openProduct(product, () => roll, mode);
        for (const [i, batch] of draws.entries()) {
          const lot = guide[i];
          assert.equal(lot.label, batch.label);
          assert.equal(lot.mainCount, batch.mainCount);
          for (const [j, card] of batch.cards.entries()) {
            const row = lot.slots[j].find(f => f.rarity === card.rarity);
            assert.ok(row?.ids.includes(card.id), [mode, product.code, i, j, card.id, card.rarity].join('/'));
          }
        }
      }
    }
    assert.equal(count,1349);
    assert.equal(lots,163);
    assert.deepEqual(illustrations,new Set(SEALED_CARD_IDS));
    assert.equal(pairs.size,mode === 'standard' ? 1057 : 3380);
  }
});

test('classic booster has four exact bands at slot five and filters its candidates by finish', () => {
  const {slots} = productGuide('classic')[0];
  assert.deepEqual(slots[4].map(f => [f.rarity, f.weight, f.total, f.ids.length]),
    [['rare',72,100,21],['super',18,100,20],['ultra',8,100,17],['secret',2,100,11]]);
  assert.ok(slots[4][3].ids.includes(89631139));
  assert.ok(!slots[4][3].ids.includes(70095154));
  for (const [roll,expected] of [[.719,'rare'],[.72,'super'],[.9,'ultra'],[.98,'secret']]) {
    const lot = openProduct('classic',() => roll)[0];
    assert.equal(lot.cards[4].rarity, expected);
  }
  assert.equal(productGuide('classic','classic')[0].slots[4][3].ids.length,28);
});

test('a projected list cannot mutate a saved draw or the next candidate pool', () => {
  const before = openProduct('series',() => .999);
  const slot = productGuide('series')[0].slots.at(-1);
  slot.at(-1).ids.fill(0);
  slot[0].weight = 0;
  assert.deepEqual(openProduct('series',() => .999),before);
  assert.deepEqual(restoreProductLots('series',before.map(b => b.cards.map(c => [c.id,c.rarity])), 'standard'),before);
  assert.ok(productGuide('series')[0].slots.at(-1).at(-1).ids.every(id => id > 0));
  assert.throws(() => productGuide({id:'classic',code:'invalid'}), RangeError);
  assert.throws(() => productGuide('classic','untrusted'), RangeError);
});

test('the guaranteed Gold trap is reserved before commons only in Standard', () => {
  const standard = productGuide('gold-series')[0].slots;
  const classic = productGuide('gold-series','classic')[0].slots;
  assert.deepEqual(standard[22][0].ids,[44095762]);
  for (const i of [6,15]) {
    assert.ok(!standard[i][0].ids.includes(44095762));
    assert.ok(classic[i][0].ids.includes(44095762));
  }
});

// Fix the advertised card in its position, then give every other slot one
// distinct passcode by an augmenting path. The random generator never needs
// to hit a low-probability combination to prove that it is possible.
test('every candidate in every non-Deck slot can coexist with a complete draw', () => {
  for (const mode of ['standard','classic']) {
    let count = 0;
    for (const product of PRODUCTS) {
      for (const lot of productGuide(product,mode)) {
        const ids = lot.slots.map(slot => [...new Set(slot.flatMap(f => f.ids))]);
        for (const [position,slot] of lot.slots.entries()) {
          for (const finish of slot) {
            for (const id of finish.ids) {
              count++;
              if (lot.mainCount) continue;
              const owner = new Map();
              function assign(index, seen) {
                for (const other of ids[index]) {
                  if (other === id || seen.has(other)) continue;
                  seen.add(other);
                  if (!owner.has(other) || assign(owner.get(other), seen)) {
                    owner.set(other,index);
                    return true;
                  }
                }
                return false;
              }
              for (let i=0; i<ids.length; i++) {
                if (i !== position) assert.ok(assign(i,new Set()), [mode,product.id,lot.label,position,id].join('/'));
              }
            }
          }
        }
      }
    }
    assert.equal(count, mode === 'standard' ? 29038 : 44589);
  }
});
