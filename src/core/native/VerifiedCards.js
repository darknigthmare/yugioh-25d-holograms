import { getNativeCardTemplate, NATIVE_CARDS } from './NativeCardRegistry.js';

/** Only a passcode crosses the trust boundary. Offline local cards keep their
 * translations and artwork. The full catalogue also resolves alternate art. */
export function verifiedPlayableCard(id, toolkit, resources, mode = 'sandbox') {
  if (!['number', 'string'].includes(typeof id) || !/^\d{1,9}$/.test(id) || Number(id) === 0) return null;
  if (!toolkit || !resources) return getNativeCardTemplate(id);
  return mode === 'strict'
    ? toolkit.createNativeTcgCardTemplate(resources, id)
    : toolkit.createNativeCardTemplate(resources, id);
}

const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** API entries are optional search hints, never card templates or image URLs.
 * Numeric searches are exact, including when the full catalogue is offline. */
export function verifiedSearchResults(query, toolkit, resources, hints = []) {
  const needle = normalize(query);
  if (needle.length < 2) return [];
  if (/^\d+$/.test(needle)) {
    const match = verifiedPlayableCard(needle, toolkit, resources);
    return match ? [match] : [];
  }
  const limit = 30;
  const local = toolkit && resources
    ? toolkit.searchNativeCardCatalogue(resources, needle, { limit })
    : NATIVE_CARDS.filter(card => normalize(`${card.name} ${card.name_en ?? ''}`).includes(needle)).slice(0, limit);
  const cards = new Map(local.map(card => [card.id, card]));
  for (const hint of hints) {
    if (cards.size >= limit) break;
    const card = verifiedPlayableCard(hint?.id, toolkit, resources);
    if (card) cards.set(card.id, card);
  }
  return [...cards.values()];
}
