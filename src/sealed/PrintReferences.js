import catalogue from './PrintReferences.json' with {type:'json'};

export const PRINT_REFERENCE_VERSION = '2026-12-14';

// Only passcode + finish combinations from the offline reference table.
// Never infer an edition from the name, a pack code or the illustration.
const entries = new Map();
for (const [id, byFinish] of Object.entries(catalogue.cards)) {
  const list = new Map();
  for (const [key, rows] of Object.entries(byFinish)) {
    list.set(key, Object.freeze(rows.map(([code, index, cid]) => Object.freeze({
      code, expansion: catalogue.sets[index], cid: cid || null
    }))));
  }
  entries.set(Number(id),list);
}
const none = Object.freeze([]);
export function printReferences(id, rarity) {
  return entries.get(id)?.get(rarity) ?? none;
}

export function hasPrintReference(id, rarity) {
  return printReferences(id, rarity).length > 0;
}

export function printDescription(card) {
  return card.desc || catalogue.descriptions[card.id] || '';
}
