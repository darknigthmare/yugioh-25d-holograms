import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/sealed/Products.js';
import { restoreAlbum, serializeAlbum, addProduct, printKey } from '../src/sealed/Album.js';

const first = PRODUCTS[0];
const structure = PRODUCTS.find(p => p.id === 'structure');
const fixed = () => .36;

test('each product round trips all lots, deck boundaries, quantities and foil preferences exactly', () => {
  let album = restoreAlbum(null);
  for (const product of PRODUCTS) {
    const previous = album;
    album = addProduct(previous, product, fixed);
    assert.equal(album.total, previous.total + product.count);
    assert.equal(album.opened, previous.opened + 1);
    assert.equal([...previous.prints.values()].reduce((n,p) => n+p.count,0), previous.total);
    for (const card of album.last.batches.flatMap(lot => lot.cards)) {
      if (card.rarity !== 'common') album.equipped.set(card.id, card.rarity);
    }
    const copy = restoreAlbum(serializeAlbum(album));
    assert.deepEqual(copy,album);
    assert.equal([...copy.prints.values()].reduce((n,p) => n+p.count,0), copy.total);
  }
});

test('duplicate draws keep one print per finish and two copies per print', () => {
  const one = addProduct(restoreAlbum(''), first, fixed);
  const two = addProduct(one, first, fixed);
  const restored = restoreAlbum(serializeAlbum(two));
  assert.equal(restored.total,18);
  assert.equal(restored.prints.size,9);
  for (const card of one.last.batches[0].cards) {
    assert.equal(restored.prints.get(printKey(card)).count,2);
    assert.equal(one.prints.get(printKey(card)).count,1);
  }
});

test('storage errors, bad ids, counterfeit finishes and unowned preferences cannot create cards', () => {
  for (const bad of [undefined,'', 'null','0','{','[]','{"v":2}']) {
    assert.deepEqual(restoreAlbum(bad),restoreAlbum(null));
  }
  const data = JSON.parse(serializeAlbum(addProduct(restoreAlbum(null),first,fixed)));
  const [id,r] = data.items[0];
  data.items.push([id,r,90],[id,'__proto__',1],['0123',r,1],[id,'ultra',-1],[id,'ghost',1.1],null);
  data.equipped = [id+'/common',id+'/ghost','__proto__','',null];
  data.last.lots[0][2] = [9999999999,r];
  const restored = restoreAlbum(JSON.stringify(data));
  assert.equal(restored.prints.size,9);
  assert.equal(restored.equipped.size,0);
  assert.equal(restored.total,9);
  assert.equal(restored.last,null);
});

test('an altered saved Deck cannot be imported as a structure list', () => {
  const data = JSON.parse(serializeAlbum(addProduct(restoreAlbum(null),structure,fixed)));
  const cards = data.last.lots[0];
  const other = cards.findIndex(([id]) => id !== cards[0][0]);
  [cards[0],cards[other]] = [cards[other],cards[0]];
  const album = restoreAlbum(JSON.stringify(data));
  assert.equal(album.last,null);
  assert.equal(album.total,structure.count);
});

const draw = (id, mode = 'classic') => addProduct(restoreAlbum(null), id, fixed, mode);
const saved = album => JSON.parse(serializeAlbum(album));
const load = data => restoreAlbum(JSON.stringify(data));

test('an invalid receipt never discards owned cards or their valid finishes', () => {
  const original = draw('classic');
  const foil = original.last.batches[0].cards[4];
  original.equipped.set(foil.id, foil.rarity);
  for (const tamper of [
    last => { last.code = 'BLD0'; },
    last => { last.mode = 'unlimited'; },
    last => { delete last.mode; },
    last => { delete last.code; },
    last => { last.id = 'blister'; }, // same pack recipe, different edition
    last => { [last.lots[0][0], last.lots[0][2]] = [last.lots[0][2], last.lots[0][0]]; },
    last => { [last.lots[0][0], last.lots[0][4]] = [last.lots[0][4], last.lots[0][0]]; },
    last => { last.lots[0][0].push('extra'); },
    last => { last.lots[0][0][0] = String(last.lots[0][0][0]); },
    last => { last.lots.push(last.lots[0]); },
    last => { last.lots[0] = 'invalid'; },
    last => { last.lots[0].pop(); }
  ]) {
    const data = saved(original);
    tamper(data.last);
    assert.deepEqual(load(data), { ...original, last: null }, String(tamper));
  }
});

test('pre-V7 receipts round trip without inventing a new opening, including the exact fixed Deck prints', () => {
  for (const p of PRODUCTS) {
    const legacy = draw(p.id);
    const old = saved(legacy);
    delete old.last.code;
    delete old.last.mode;
    assert.deepEqual(load(old), legacy);
    assert.deepEqual(saved(load(old)), saved(legacy));
  }
});

test('fixed Deck finishes and exact promotional passcodes cannot be replaced with other owned prints', () => {
  const data = saved(draw('structure'));
  const cards = data.last.lots[0];
  // Three copies, identical passcodes. Swapping their finishes would previously pass.
  assert.equal(cards[0][0], cards[1][0]);
  assert.notEqual(cards[0][1], cards[1][1]);
  [cards[0], cards[1]] = [cards[1], cards[0]];
  assert.equal(load(data).last, null);
  const calendar = saved(draw('calendar'));
  [calendar.last.lots[0], calendar.last.lots[2]] = [calendar.last.lots[2], calendar.last.lots[0]];
  assert.equal(load(calendar).last, null);
});

test('repeated display pulls are valid across packs, never within a pack or without enough owned copies', () => {
  const album = draw('display');
  const data = saved(album);
  const packs = data.last.lots;
  assert.deepEqual(packs[0], packs[1]);
  assert.deepEqual(load(data), album);
  packs[0][1] = packs[0][0];
  assert.equal(load(data).last, null);
  const low = saved(addProduct(album, 'display', fixed, 'classic'));
  low.items[0][2] = 23;
  assert.equal(load(low).last, null);
  assert.equal(load(low).prints.size, album.prints.size);
});

test('only reachable owned finishes can be selected and the newest valid collection survives corrupt entries', () => {
  const data = saved(draw('calendar'));
  data.items.push([44095762, 'ghost', 1], [44095762, 'common', 1, 2], [89631139, 'ultra', 1],
    [101402095, 'common', 1], [12845564, 'common', 1], [10000000, 'secret', 1], [89631139, 'super', 5]);
  data.equipped = ['44095762/ghost', '89631139/ultra', '89631139/super', '10000000/secret',
    '12845564/common', '46986414/ghost', '10000010/secret', '__proto__', ['10000010/ultra']];
  const restored = load(data);
  assert.equal(restored.total, 27);
  assert.equal(restored.prints.get('89631139/super').count, 1);
  assert.deepEqual(restored.equipped, new Map([[10000000, 'secret']]));
  assert.ok(restored.last);
  restored.equipped.set(44095762, 'ghost');
  restored.equipped.set(89631139, 'ghost');
  assert.deepEqual(saved(restored).equipped, ['10000000/secret']);
});

test('opening ignores untrusted product metadata and does not alias the previous preference map', () => {
  const original = draw('calendar');
  const fresh = addProduct(original, {id:'classic', count:1, name:'Counterfeit', batches:1}, fixed);
  fresh.equipped.set(89631139, 'super');
  assert.equal(original.equipped.size, 0);
  assert.equal(fresh.last.product, first);
  assert.equal(fresh.last.mode, 'standard');
  assert.equal(fresh.total, 33);
  assert.throws(() => addProduct(original, { ...first, code:'FAKE' }), RangeError);
  assert.throws(() => addProduct(original, first, fixed, 'fake'), RangeError);
});

test('standard receipts never silently become classic after a version or mode change', () => {
  const standard = draw('promo', 'standard');
  const classic = draw('promo', 'classic');
  const current = saved(standard);
  assert.ok(current.last.references);
  for (const change of [
    last => { delete last.references; },
    last => { last.references = 'future'; },
    last => { last.mode = 'classic'; },
    last => { last.lots = saved(classic).last.lots; }
  ]) {
    const data = saved(standard);
    data.items.push(...saved(classic).items);
    change(data.last);
    const restored = load(data);
    assert.equal(restored.last, null);
    assert.equal(restored.total, 2);
  }
});

test('a Secret Village already collected remains in the album and keeps its finish under the October list', () => {
  const prior = {v:1,opened:1,items:[[68462976,'super',2]],equipped:['68462976/super']};
  const album = restoreAlbum(JSON.stringify(prior));
  assert.equal(album.total,2);
  assert.equal(album.equipped.get(68462976),'super');
  assert.deepEqual(restoreAlbum(serializeAlbum(album)),album);
});
