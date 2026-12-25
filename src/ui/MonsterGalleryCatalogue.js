import { galleryIdentity, galleryMatcher, galleryText, prioritizeExact } from './GalleryIdentity.js';
import { matchesSource } from './GalleryArtwork.js';

const types = {
  'Beast-Warrior': 'Bête-Guerrier', 'Divine-Beast': 'Bête Divine', 'Sea Serpent': 'Serpent de Mer',
  'Winged Beast': 'Bête Ailée', 'Creator God': 'Dieu Créateur', Beast: 'Bête', Dinosaur: 'Dinosaure',
  Fairy: 'Elfe', Fiend: 'Démon', Fish: 'Poisson', Insect: 'Insecte', Plant: 'Plante', Psychic: 'Psychique',
  Rock: 'Rocher', Spellcaster: 'Magicien', Thunder: 'Tonnerre', Warrior: 'Guerrier'
};

export const galleryType = race => types[race] ?? race;

export function galleryPage(value, pages) {
  const input = String(value).trim();
  if (!/^[1-9]\d*$/.test(input)) return null;
  const number = Number(input);
  return number <= pages ? number - 1 : null;
}

export function galleryCatalogue(resources, toolkit) {
  const seen = new Set();
  const cards = [];
  for (const id of resources.cards.keys()) {
    const native = toolkit.createNativeCardTemplate(resources, id);
    if (!native || native.card_type !== 'monster' || seen.has(native.id)) continue;
    seen.add(native.id);
    const strict = toolkit.createNativeTcgCardTemplate(resources, native);
    const card = strict ?? native;
    const identity = galleryIdentity(card);
    cards.push({
      card, identity, limit: strict?.tcgCopyLimit ?? null,
      search: galleryText([...identity.names, card.type, card.race, galleryType(card.race),
        card.extra_type === 'link' ? 'Lien' : '', card.isPendulumMonster ? 'Pendule' : '',
        card.isRitualMonster ? 'Rituel' : '', identity.code].join(' '))
    });
  }
  const sort = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
  return cards.sort((a,b) => sort.compare(a.identity.name, b.identity.name) || a.card.id - b.card.id);
}

export function galleryResults(cards, { query, race, attribute, mode, source }) {
  const text = galleryText(query);
  const matchesQuery = galleryMatcher(text);
  const matches = cards.filter(entry =>
    (mode !== 'tcg' || entry.limit > 0)
    && (mode !== 'extra' || entry.card.extra_type)
    && (mode !== 'forbidden' || entry.limit === 0)
    && (mode !== 'outside' || entry.limit === null)
    && (!source || matchesSource(entry.card.id, source))
    && (!race || entry.card.race === race) && (!attribute || entry.card.attribute === attribute)
    && matchesQuery(entry));
  return prioritizeExact(matches, text);
}
