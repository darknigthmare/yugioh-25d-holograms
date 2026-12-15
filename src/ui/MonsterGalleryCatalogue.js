import { galleryIdentity, galleryText, prioritizeExact } from './GalleryIdentity.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';
import { artworkOrigin, hasArtwork } from './LocalArtwork.js';
import { referenceView } from './MonsterGalleryReferences.js';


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
    const profile = resolveHologramMonsterProfile(card);
    const identity = galleryIdentity(card);
    cards.push({
      card, identity, limit: strict?.tcgCopyLimit ?? null,
      individual: !profile.id.startsWith('generic-'),
      recent: /^(guard|blade|abyss|inferno|arcana|draco)13-/.test(profile.wildlifeGroup),
      previous: /^(dawn|dusk|clan|crypt|psion)12-/.test(profile.wildlifeGroup),
      v11: /^(aerie|circuit|crag|engine|piston|turbine)11-/.test(profile.wildlifeGroup),
      search: galleryText([...identity.names, card.type, card.race, galleryType(card.race),
        card.extra_type === 'link' ? 'Lien' : '', card.isPendulumMonster ? 'Pendule' : '',
        card.isRitualMonster ? 'Rituel' : '', identity.code].join(' '))
    });
  }
  const sort = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
  return cards.sort((a,b) => sort.compare(a.identity.name, b.identity.name) || a.card.id - b.card.id);
}

// The calibrated camera is only valid for its exact, built-in reference.
// Resolve imports at display time, including when a saved gallery is reopened.
export function monsterArtwork(id) {
  return artworkOrigin(id) || (referenceView(id) ? 'reference' : 'portrait');
}

function matchesArtwork(entry, mode) {
  if (mode === 'illustrated') return entry.individual && (hasArtwork(entry.card.id) || !!referenceView(entry.card.id));
  if (mode === 'reference' || mode === 'bundled' || mode === 'personal') {
    return entry.individual && monsterArtwork(entry.card.id) === mode;
  }
  return mode !== 'portrait' || monsterArtwork(entry.card.id) === 'portrait';
}

export function galleryResults(cards, { query, race, attribute, mode }) {
  const text = galleryText(query);
  const terms = text.split(' ');
  const matches = cards.filter(entry =>
    (mode !== 'individual' || entry.individual) && (mode !== 'shared' || !entry.individual)
    && (mode !== 'recent' || entry.recent)
    && (mode !== 'previous' || entry.previous)
    && (mode !== 'v11' || entry.v11)
    && (mode !== 'tcg' || entry.limit > 0)
    && (mode !== 'extra' || entry.card.extra_type)
    && (mode !== 'forbidden' || entry.limit === 0)
    && (mode !== 'outside' || entry.limit === null)
    && matchesArtwork(entry, mode)
    && (!race || entry.card.race === race) && (!attribute || entry.card.attribute === attribute)
    && terms.every(term => entry.search.includes(term)));
  return prioritizeExact(matches, text);
}
