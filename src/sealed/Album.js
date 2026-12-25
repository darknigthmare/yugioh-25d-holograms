import { getSealedProduct, isSealedPrint, openProduct, restoreProductLots } from './Products.js';
import { PRINT_REFERENCE_VERSION } from './PrintReferences.js';
import { FINISHES } from './Finishes.js';

// Single atomic snapshot. The receipt records the last draw so reopening the
// results never calls the collator again, even across a browser restart.
export const ALBUM_KEY = 'ygo_sealed_collection_v1';
export const printKey = ({id, rarity}) => id + '/' + rarity;
const valid = (id, rarity) => isSealedPrint(id, rarity) && Object.hasOwn(FINISHES, rarity);
const quantity = n => Number.isSafeInteger(n) && n > 0 && n < 1e10;

function restorePreferences(keys, prints) {
  const selected = new Map();
  if (!Array.isArray(keys)) return selected;
  const conflicts = new Set();
  for (const key of keys) {
    const print = prints.get(key);
    if (!print || print.rarity === 'common' || conflicts.has(print.id)) continue;
    if (selected.has(print.id) && selected.get(print.id) !== print.rarity) {
      selected.delete(print.id);
      conflicts.add(print.id);
    } else {
      selected.set(print.id, print.rarity);
    }
  }
  return selected;
}

function restoreReceipt(last, album) {
  if (!last || !album.opened) return null;
  const product = getSealedProduct(last);
  if (!product || product.count > album.total) return null;
  const legacy = !Object.hasOwn(last, 'code') && !Object.hasOwn(last, 'mode') && !Object.hasOwn(last, 'references');
  if (!legacy && (!Object.hasOwn(last, 'mode') || last.code !== product.code)) return null;
  const mode = legacy ? 'classic' : last.mode;
  // Priority in Standard depends on the exact print snapshot. Do not
  // reinterpret an unknown snapshot using new references or Classic rules.
  if (mode === 'standard' && last.references !== PRINT_REFERENCE_VERSION) return null;
  if (mode === 'classic' && Object.hasOwn(last, 'references')) return null;
  const batches = restoreProductLots(product.id, last.lots, mode);
  if (!batches) return null;
  // Use a single counter across the whole product. Multiple copies in separate
  // packs and fixed Decks all have to exist in the collection.
  const used = new Map();
  for (const batch of batches) {
    for (const card of batch.cards) {
      const key = printKey(card);
      const count = (used.get(key) ?? 0) + 1;
      if (count > (album.prints.get(key)?.count ?? 0)) return null;
      used.set(key, count);
    }
  }
  return { product, batches, mode };
}

export function restoreAlbum(raw) {
  const album = { prints: new Map(), equipped: new Map(), total: 0, opened: 0, last: null };
  if (!raw) return album;
  let data;
  try { data = JSON.parse(raw); } catch { return album; }
  if (data?.v !== 1 || !Array.isArray(data.items)) return album;
  for (const entry of data.items) {
    if (!Array.isArray(entry) || entry.length !== 3) continue;
    const [id, rarity, count] = entry;
    if (!valid(id, rarity) || !quantity(count)) continue;
    const card = {id, rarity, count};
    if (album.prints.has(printKey(card))) continue;
    album.prints.set(printKey(card), card);
    album.total += count;
  }
  album.opened = quantity(data.opened) && data.opened <= album.total ? data.opened : 0;
  album.equipped = restorePreferences(data.equipped, album.prints);
  // A bad receipt invalidates only the replay. The old format stored aggregate
  // quantities, so there is no evidence for earlier individual openings.
  album.last = restoreReceipt(data.last, album);
  return album;
}

export function addProduct(album, requested, rng = Math.random, mode = 'standard') {
  const product = getSealedProduct(requested);
  if (!product) throw new RangeError('Produit scellé inconnu');
  const batches = openProduct(product, rng, mode);
  const prints = new Map(album.prints);
  let count = 0;
  for (const {cards} of batches) {
    for (const {id, rarity} of cards) {
      if (!valid(id, rarity)) throw new Error('Carte ou finition inconnue');
      const key = printKey({id, rarity});
      const current = prints.get(key);
      prints.delete(key);
      prints.set(key, {id, rarity, count:(current?.count ?? 0) + 1});
      count++;
    }
  }
  if (count !== product.count || batches.length !== product.batches) throw new Error('Produit incomplet');
  return { prints, equipped:new Map(album.equipped), opened:album.opened + 1, total:album.total + count, last:{product, batches, mode} };
}

export function serializeAlbum(album) {
  const items = [];
  const equipped = [];
  for (const [key, print] of album.prints) {
    if (!print || !valid(print.id, print.rarity) || !quantity(print.count) || printKey(print) !== key) continue;
    const {id, rarity, count} = print;
    items.push([id, rarity, count]);
    if (rarity !== 'common' && album.equipped.get(id) === rarity) equipped.push(key);
  }
  const { last } = album;
  return JSON.stringify({
    v:1, opened:album.opened, items, equipped,
    last:last && {id:last.product.id, code:last.product.code, mode:last.mode,
      references:last.mode === 'standard' ? PRINT_REFERENCE_VERSION : undefined,
      lots:last.batches.map(b => b.cards.map(c => [c.id, c.rarity]))}
  });
}
