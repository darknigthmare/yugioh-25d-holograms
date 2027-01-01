import { galleryIdentity, galleryMatcher, galleryText, prioritizeExact } from './GalleryIdentity.js';
import { matchesSource } from './GalleryArtwork.js';
import { spellTrapSubtype } from './CardPrint.js';
import {cardIdentity} from './CardIdentity.js';

export const printedId = card => cardIdentity(card.id)?.passcode||'';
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
    const subtype = spellTrapSubtype(card);
    const identity = galleryIdentity(card);
    const search = galleryText([identity.code, ...identity.names, familyName(card),
      card.race, subtype, card.desc].join(' '));
    cards.push({card, identity, limit:legal?.tcgCopyLimit ?? null, subtype, search});
  }
  const order = new Intl.Collator('fr', { numeric:true, sensitivity:'base' });
  return cards.sort((a,b) => order.compare(a.identity.name,b.identity.name) || a.card.id-b.card.id);
}

export function sigilResults(cards, {query='', family='', race='', format='', source=''}) {
  const text = galleryText(query);
  const matchesQuery = galleryMatcher(text);
  const matches = cards.filter(entry => {
    const { card, limit } = entry;
    return (!family || card.card_type === family) && (!race || card.race === race)
    && (!format || (format === 'legal' && limit > 0) || (format === 'out' && limit === null)
      || (format === 'banned' && limit === 0) || (format === 'limited' && (limit === 1 || limit === 2)))
    && matchesSource(card.id, source)
    && matchesQuery(entry);
  });
  return prioritizeExact(matches, text);
}
