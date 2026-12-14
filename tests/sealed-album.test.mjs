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
