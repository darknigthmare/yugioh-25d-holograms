import { galleryIdentity, galleryText, prioritizeExact } from './GalleryIdentity.js';
import { getCardCroppedImageUrl, getCardImageUrl } from '../cards.js';
import { artworkOrigin } from './LocalArtwork.js';
import { proxySigil } from './ProxySigils.js';
import { spellTrapSubtype } from './CardPrint.js';

export const printedId = card => card.id.padStart(8, '0');
export const familyName = card => card.card_type === 'spell' ? 'Magie' : 'Piège';
export const statusLabel = n => n === null ? 'Hors TCG' : ['Interdite', 'Limitée', 'Semi-limitée', '3 exemplaires'][n];

export function sigilCatalogue(resources, toolkit) {
  const seen = new Set(), cards = [];
  for (const id of resources.cards.keys()) {
    const native = toolkit.createNativeCardTemplate(resources,id);
    if (!native || seen.has(native.id) || !['spell','trap'].includes(native.card_type)) continue;
    seen.add(native.id);
    const legal = toolkit.createNativeTcgCardTemplate(resources,native);
    const card = legal || native;
    const cell = proxySigil(card.id,card.card_type);
    const subtype = spellTrapSubtype(card);
    const identity = galleryIdentity(card);
    const search = galleryText([identity.code, ...identity.names, familyName(card),
      card.race, subtype, cell?.motif, card.desc].join(' '));
    cards.push({card, identity, limit:legal?.tcgCopyLimit ?? null, subtype, search});
  }
  const order = new Intl.Collator('fr', { numeric:true, sensitivity:'base' });
  return cards.sort((a,b) => order.compare(a.identity.name,b.identity.name) || a.card.id-b.card.id);
}

// Some original cards have a complete local scan but no cropped file.
// These are public catalogue templates, never duel instances.
export function sigilImagePath(id) {
  const crop = getCardCroppedImageUrl(id);
  return crop === '/custom-card-back.png' ? getCardImageUrl(id) : crop;
}

export function sigilArtwork(card) {
  return artworkOrigin(card.id) || (proxySigil(card.id,card.card_type) ? 'emblem' : 'image');
}

function matchesSource(card, source) {
  if (!source) return true;
  // The emblem inventory includes proxies kept as fallbacks for imported scans.
  if (source === 'proxy') return !!proxySigil(card.id, card.card_type);
  const origin = sigilArtwork(card);
  return source === 'illustrated' ? origin !== 'emblem' : source === origin;
}

export function sigilResults(cards, {query='', family='', race='', format='', source=''}) {
  const text = galleryText(query);
  const words = text.split(/\s+/);
  const matches = cards.filter(({card, limit, search}) =>
    (!family || card.card_type === family) && (!race || card.race === race)
    && (!format || (format === 'legal' && limit > 0) || (format === 'out' && limit === null)
      || (format === 'banned' && limit === 0) || (format === 'limited' && (limit === 1 || limit === 2)))
    && matchesSource(card, source)
    && words.every(word => search.includes(word)));
  return prioritizeExact(matches, text);
}
