import { PRODUCTS, SEALED_CARD_IDS, openProduct } from './Products.js';
import { FINISHES } from './Finishes.js';

// Single atomic snapshot. The receipt records the last draw so reopening the
// results never calls the collator again, even across a browser restart.
export const ALBUM_KEY = 'ygo_sealed_collection_v1';
const pool = new Set(SEALED_CARD_IDS.map(Number));
export const printKey = ({id, rarity}) => id + '/' + rarity;
const valid = card => card && pool.has(card.id) && typeof card.rarity === 'string'
  && Object.hasOwn(FINISHES, card.rarity);
const quantity = n => Number.isSafeInteger(n) && n > 0 && n < 1e10;

export function restoreAlbum(raw) {
  const album = { prints: new Map(), equipped: new Map(), total: 0, opened: 0, last: null };
  if (!raw) return album;
  try {
    const data = JSON.parse(raw);
    if (data?.v !== 1 || !Array.isArray(data.items)) return album;
    for (const entry of data.items) {
      if (!Array.isArray(entry)) continue;
      const [id, rarity, count] = entry;
      const card = {id, rarity, count};
      if (!valid(card) || !quantity(count) || album.prints.has(printKey(card))) continue;
      album.prints.set(printKey(card), card);
      album.total += count;
    }
    album.opened = quantity(data.opened) ? data.opened : 0;
    if (Array.isArray(data.equipped)) {
      for (const key of data.equipped) {
        const print = album.prints.get(key);
        if (print && print.rarity !== 'common') album.equipped.set(print.id, print.rarity);
      }
    }
    const product = PRODUCTS.find(p => p.id === data.last?.id);
    const lots = data.last?.lots;
    if (!product || !Array.isArray(lots) || lots.length !== product.batches) return album;
    // Derive deck boundaries and names from the trusted recipe. Never use
    // arbitrary strings, section lengths or Deck lists from storage.
    const model = openProduct(product, () => 0.5);
    const used = new Map();
    const batches = [];
    for (const [i, lot] of lots.entries()) {
      if (!Array.isArray(lot) || lot.length !== model[i].cards.length) return album;
      const cards = [];
      for (const [j, pair] of lot.entries()) {
        if (!Array.isArray(pair)) return album;
        const [id, rarity] = pair;
        const card = {id, rarity};
        const key = printKey(card);
        if (!valid(card) || !album.prints.has(key)
          || (model[i].deck && id !== Number(model[i].cards[j].id))) return album;
        used.set(key, (used.get(key) ?? 0) + 1);
        if (used.get(key) > album.prints.get(key).count) return album;
        cards.push(card);
      }
      batches.push({...model[i], cards});
    }
    album.last = {product, batches};
  } catch { /* A damaged receipt does not invalidate intact prints. */ }
  return album;
}

export function addProduct(album, product, rng = Math.random) {
  const batches = openProduct(product, rng);
  const prints = new Map(album.prints);
  let count = 0;
  for (const {cards} of batches) {
    for (const {id, rarity} of cards) {
      if (!valid({id, rarity})) throw new Error('Carte ou finition inconnue');
      const key = printKey({id, rarity});
      const current = prints.get(key);
      prints.delete(key);
      prints.set(key, {id, rarity, count:(current?.count ?? 0) + 1});
      count++;
    }
  }
  if (count !== product.count || batches.length !== product.batches) throw new Error('Produit incomplet');
  return { prints, equipped:album.equipped, opened:album.opened + 1, total:album.total + count, last:{product, batches} };
}

export function serializeAlbum(album) {
  return JSON.stringify({
    v:1, opened:album.opened,
    items:[...album.prints.values()].map(({id, rarity, count}) => [id, rarity, count]),
    equipped:[...album.equipped].map(([id, rarity]) => printKey({id, rarity})),
    last:album.last && {id:album.last.product.id,
      lots:album.last.batches.map(b => b.cards.map(c => [c.id, c.rarity]))}
  });
}
