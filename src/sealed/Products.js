import { cardIdentity } from '../ui/CardIdentity.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { hasPrintReference } from './PrintReferences.js';
import { getMission } from '../content/SoloCampaign.js';
import { NATIVE_CARDS, getNativeFieldEligibility } from '../core/native/NativeCardRegistry.js';
import { getTcgAdvancedRestriction } from '../core/tcg/TcgAdvancedFormat.js';

// Public print details for illustrated cards outside the lightweight registry.
// Source: public/native/card-data.json, projected by createNativeTcgCardTemplate.
// These records never stand in for the trusted duel templates or their scripts.
const additionalPrints = [
  [10000000, 'Obelisk the Tormentor', 'Divine-Beast', 'DIVINE', 10, 4000, 4000],
  [10000010, 'The Winged Dragon of Ra', 'Divine-Beast', 'DIVINE', 10, -2, -2],
  [10000020, 'Slifer the Sky Dragon', 'Divine-Beast', 'DIVINE', 10, -2, -2],
  [14558127, 'Ash Blossom & Joyous Spring', 'Zombie', 'FIRE', 3, 0, 1800, 'Tuner Effect Monster'],
  [67922702, 'Mecha Phantom Beast Tetherwolf', 'Machine', 'WIND', 4, 1700, 1200],
  [70095154, 'Cyber Dragon', 'Machine', 'LIGHT', 5, 2100, 1600],
  [72989439, 'Black Luster Soldier - Envoy of the Beginning', 'Warrior', 'LIGHT', 8, 3000, 2500],
  [89943723, 'Elemental HERO Neos', 'Warrior', 'LIGHT', 7, 2500, 2000, 'Normal Monster'],
  [98978921, 'Link Spider', 'Cyberse', 'EARTH', 0, 1000, null, 'Link Effect Monster']
].map(([id, name, race, attribute, level, atk, def, type = 'Effect Monster']) => ({
  id: String(id), name, race, attribute, level, atk, def, type, card_type: 'monster',
  ...(type === 'Link Effect Monster' ? { extra_type: 'link', linkRating: 1 } : {})
}));
for (const [id, name, race, type] of [
  [3285551, 'Rite of Aramesir'], [31036355, 'Creature Swap'], [43422537, 'Double Summon'],
  [53129443, 'Dark Hole'], [73915051, 'Scapegoat', 'Quick-Play'],
  [26905245, 'Metal Reflect Slime', 'Continuous', 'trap'],
  [28649820, 'Embodiment of Apophis', 'Continuous', 'trap']
]) {
  additionalPrints.push({ id: String(id), name, race: race ?? 'Normal', card_type: type ?? 'spell',
    type: type === 'trap' ? 'Trap Card' : 'Spell Card' });
}

// The product pool predates the October list. Do not lose earlier pulls or
// alter seeded packs when a card becomes forbidden in registered Decks.
const productSnapshot = { asOf:'2026-10-08' };
const registered = NATIVE_CARDS.filter(c => {
  if (!c.isFieldSpell) return true;
  // Same precedence as TcgCardLegality. A provider date alone does not
  // supersede a database marked OCG-only (OcgScope.TCG is bit 0x2).
  const status = getNativeFieldEligibility(c, 'TCG', productSnapshot);
  return status.allowed && (status.evidence === 'primary-publication' || (c.nativeOT & 0x2));
});
// Keep only canonical, illustrated passcodes. The independent CDB audit in
// sealed-products.test.mjs checks English identity and printed characteristics.
const cards = new Map();
for (const card of [...registered, ...additionalPrints]) {
  if (getTcgAdvancedRestriction(card,productSnapshot).copyLimit === 0) continue;
  const id = Number(card.id);
  const reference = getNativeCardReferenceArt(id);
  if (!/^[1-9]\d{0,7}$/.test(card.id) || cards.has(id)
    || (reference && Number(reference.cardId) !== id)
    || !(reference?.full?.assetPath || getLocalCardImagePath(id, 'small'))) {
    throw new RangeError('Référence de collection invalide ' + card.id);
  }
  cards.set(id, Object.freeze(card));
}

export const SEALED_CARD_IDS = Object.freeze([...cards.keys()]);

export function getSealedCard(id) {
  if (typeof id !== 'number' && (typeof id !== 'string' || !/^\d{1,8}$/.test(id))) return null;
  return cards.get(Number(id)) ?? null;
}

// Slots determine the family and available finishes. Even a constant RNG
// cannot stall, or turn a booster into all Fields.
const monsters = SEALED_CARD_IDS.filter(id => cards.get(id).card_type === 'monster');
const spells = SEALED_CARD_IDS.filter(id => cards.get(id).card_type === 'spell' && !cards.get(id).isFieldSpell);
const traps = SEALED_CARD_IDS.filter(id => cards.get(id).card_type === 'trap');
const fields = SEALED_CARD_IDS.filter(id => cards.get(id).isFieldSpell);
const originals = [89631139, 46986414, 74677422, 38033121, 70781052, 91152256, 40640057,
  13039848, 88819587, 71625222, 54652250, 31560081, 26202165, 5405694, 5053103, 97590747,
  14898066, 66602787, 15025844, 41392891, 32452818, 28279543, 6368038, 48305365,
  64428736, 44287299, 49791927, 23995346];
const classicMagics = [83764718, 12580477, 5318639, 14087893, 24094653, 55761792, 53129443, 73915051];
const classicFields = [59197169, 22702055, 87430998, 50913601, 86318356, 23424603];
const featured = [89631139, 46986414, 74677422, 38033121, 5405694, 23995346, 84013237, 44508094,
  10000000, 10000010, 10000020, 14558127, 70095154, 72989439, 89943723];
const five = [monsters, spells, monsters, traps, monsters];
const nine = [monsters, monsters, spells, monsters, fields, monsters, traps, monsters, monsters];
const seven = [monsters, monsters, fields, spells, traps, monsters, monsters];

// Simulated products. Relative weights are game settings, not real print odds.
// Finish overrides apply to the last slots. Quantities come from the recipes.
const rare = { rare: 72, super: 18, ultra: 8, secret: 2 };
const foil = { super: 70, ultra: 22, secret: 7, starlight: 1 };
const premium = { secret: 65, ultimate: 18, collector: 12, ghost: 5 };
const luxe = { ultra: 75, ultimate: 13, collector: 12 };
const anniversary = { secret: 75, platinumSecret: 15, quarter: 10 };
// Special slots can feature any documented passcode with their finish.
// Their original V6 pools stay intact for Classic draws and saved receipts.
const showcase = (pool, ...finishes) => ({ pool, showcase: finishes });
const byFinish = new Map();
function matches(slot, rarity) {
  if (slot.showcase?.includes(rarity)) {
    if (!byFinish.has(rarity)) byFinish.set(rarity, SEALED_CARD_IDS.filter(id => hasPrintReference(id, rarity)));
    return byFinish.get(rarity);
  }
  return slot.pool.filter(id => hasPrintReference(id, rarity));
}

function pack(label, pools, ...finishes) {
  const firstFinish = pools.length - finishes.length;
  const slots = pools.map((slot, i) => ({
    ...(Array.isArray(slot) ? {pool:slot} : slot), finish: finishes[i - firstFinish] ?? 'common'
  }));
  return { label, slots, pack: true };
}
function promo(label, finish, ...ids) {
  return { label, slots: ids.map(id => ({ pool: [id], finish })) };
}
function revisedPromo(label, finish, ids, previous) {
  return { ...promo(label, finish, ...ids), classicSlots: promo(label, finish, ...previous).slots };
}

// Promote only one copy of each listed passcode. Keep the exact multiset of
// cards per Deck section, and the same number of Super and Ultra Rares.
const deckFinishes = {
  'synchronization': [[66602787,'common'], [83764718,'super']],
  'pendulum-window': [[94415058,'super'], [14898066,'ultra'], [77637979,'common'], [83764718,'super']],
  'adaptive-finale': [[77637979,'common'], [83764718,'super']],
  'ritual-balance': [[13039848,'common'], [83764718,'super']],
  'hold-the-line': [[13039848,'common'], [66602787,'ultra'], [83764718,'super']],
  'three-dragons': [[13039848,'common'], [83764718,'super']],
  'link-exchange': [[88819587,'super'], [77637979,'common'], [77637979,'common'],
    [14898066,'ultra'], [97590747,'super']]
};
function deck(missionId, label, side = 'player') {
  const mission = getMission(missionId);
  const main = mission[side + 'Deck'];
  const extra = mission[side + 'ExtraDeck'];
  const slots = [...main, ...extra].map((id, i) => ({
    pool: [Number(id)], finish: i === 0 ? 'ultra' : (i === 3 || i === 6 || i >= main.length) ? 'super' : 'common'
  }));
  const lot = { label, deck: true, mainCount: main.length, slots };
  const changes = side === 'player' && deckFinishes[missionId];
  if (!changes) return lot;
  lot.classicSlots = slots.map(slot => ({ ...slot }));
  for (const [id,finish] of changes) {
    const slot = slots.find(s => s.pool[0] === id && s.finish !== finish);
    if (!slot || !hasPrintReference(id,finish)) throw new Error('Impression de Deck inconnue ' + id);
    slot.finish = finish;
  }
  const front = slots.findIndex(slot => slot.finish === 'ultra');
  if (front < 0 || front >= lot.mainCount) throw new Error('Vitrine de Deck invalide');
  [slots[0],slots[front]] = [slots[front],slots[0]];
  return lot;
}
const repeat = (count, lot) => Array.from({ length: count }, (_, i) => ({ ...lot, label: lot.label + ' ' + (i + 1) }));

const classic = pack('Booster classique', [originals, originals, classicMagics, originals, originals,
  classicFields, [44095762, 4206964], originals, originals], rare, 'common', 'common', 'common', 'common');
const modern = pack('Booster série', [...nine.slice(0, -1), showcase(monsters, 'starlight')], foil);
const battlePools = finish => [...five.slice(0, -1), showcase(monsters, finish)];
const battle = pack('Combat', battlePools('starfoil'), 'rare', 'starfoil');
const golden = pack('Éclat d’or', [...seven.slice(0, -1), showcase(monsters, 'gold', 'goldSecret', 'premiumGold')], 'gold', { gold: 65, goldSecret: 20, premiumGold: 15 });
const shiny = pack('Premium', five, 'super', 'super', 'super', 'ultra', premium);
const rarity = pack('Collection de raretés', [
  monsters, spells, showcase(monsters, 'collector'), showcase(traps, 'ultimate', 'collector'), showcase(monsters, 'secret', 'quarter', 'platinumSecret')
], 'super', 'super', luxe, luxe, anniversary);
const mega = pack('Méga booster', [...nine, ...nine.slice(0, -1), showcase(monsters, 'prismatic')], 'rare', 'super', 'super', 'ultra', 'ultra', 'prismatic');
// Reserve the gold cards before the 22 commons can exhaust matching
// references. Keep their physical positions (23–25) and V6 draw order.
const goldSeries = pack('Série Gold', [...nine, ...nine, ...seven], 'gold', 'gold', 'gold');
goldSeries.priority = 3;
function slotOrder(lot, mode) {
  const positions = lot.slots.map((_, i) => i);
  if (mode === 'standard' && lot.priority) positions.unshift(...positions.splice(-lot.priority));
  return positions;
}

const heroes = promo('Trio divin', 'prismatic', 10000000, 10000010, 10000020);
const calendar = [89631139, 88819587, 71625222, 91152256, 6368038, 70781052, 40640057, 38033121,
  74677422, 26202165, 46986414, 23995346, 70095154, 89943723, 14558127, 44508094,
  84013237, 31924889, 20409757, 94415058, 77637979, 10000000, 10000010, 10000020]
  .map((id, i) => {
    const finish = i === 23 ? 'quarter' : i % 3 === 1 ? 'ultra' : 'super';
    const lot = promo('Jour ' + (i + 1), finish, id);
    if (hasPrintReference(id,finish)) return lot;
    const alternate = finish === 'super' ? 'ultra' : 'super';
    return { ...promo(lot.label, alternate, id), classicSlots: lot.slots };
  });

const recipes = new Map();
const printSources = new Map();
function options(finish) {
  return typeof finish === 'string' ? [finish] : Object.keys(finish).filter(key => finish[key] > 0);
}

// Conservative guarantee. Each preceding non-Deck slot can consume at most
// one eligible match, and only when its candidate pool overlaps this slot.
function fullyDocumented(lot) {
  const prior = [];
  for (const j of slotOrder(lot, 'standard')) {
    const slot = lot.slots[j];
    const available = new Set();
    for (const finish of options(slot.finish)) {
      const ids = matches(slot, finish);
      if (!ids.length || (!lot.deck && ids.length <= prior.filter(pool => ids.some(id => pool.has(id))).length)) return false;
      for (const id of ids) available.add(id);
    }
    prior.push(available);
  }
  return true;
}

function coverName(id) {
  const card = getSealedCard(id);
  if (!card || !getLocalCardImagePath(id,'cropped')) throw new RangeError('Visuel de couverture inconnu');
  return cardIdentity(id)?.fr || card.name;
}

// Index slot pairs, not product-wide lists. A special finish in one slot
// cannot be assigned to an arbitrary card in another slot.
function product(id, code, kind, theme, illustration, format, description, composition, guarantee, ...lots) {
  // Codes remain private receipt keys for earlier saves. The visible title
  // and artwork always refer to a real card in this mode's product pool.
  const [artworkId, classicArtworkId = artworkId] = Array.isArray(illustration) ? illustration : [illustration];
  const name = coverName(artworkId);
  recipes.set(id, lots);
  const allSlots = lots.flatMap(lot => lot.slots);
  const rarities = new Set();
  const classicSlots = lots.flatMap(lot => lot.classicSlots ?? lot.slots);
  for (const slot of new Set([...allSlots, ...classicSlots])) {
    for (const rarity of options(slot.finish)) {
      rarities.add(rarity);
      for (const passcode of new Set([...slot.pool, ...matches(slot, rarity)])) {
        if (!cards.has(passcode)) throw new RangeError('Carte inconnue dans le produit ' + code);
        if (!printSources.has(passcode)) printSources.set(passcode, new Map());
        const variants = printSources.get(passcode);
        if (!variants.has(rarity)) variants.set(rarity, new Set());
        variants.get(rarity).add(id);
      }
    }
  }
  const documented = lots.every(fullyDocumented);
  if (!documented) throw new Error('Rareté non répertoriée dans ' + code);
  return Object.freeze({ id, code, kind, theme, name, artworkId, classicArtworkId, format, description, composition, guarantee,
    documented,
    classicCoverCard: kind === 'deck' ? classicSlots[0].pool[0] : null,
    coverCard: kind === 'deck' ? allSlots[0].pool[0] : null,
    count: allSlots.length, batches: lots.length, packs: lots.filter(lot => lot.pack).length,
    deckCount: lots.filter(lot => lot.deck).length, rarities: Object.freeze([...rarities]) });
}

export const PRODUCTS = Object.freeze([
  product('classic', 'AST1', 'booster', 0, 89631139, 'Booster classique',
    'Retrouvez les premiers monstres du jeu. La cinquième carte est la vedette.', '8 Communes + 1 carte vedette', '1 Rare ou mieux', classic),
  product('series', 'CND2', 'booster', 1, 70095154, 'Booster série',
    'Une nouvelle génération de monstres, avec une chance de Starlight.', '8 Communes + 1 brillante', '1 Super Rare ou mieux', modern),
  product('tournament', 'TRN1', 'booster', 2, 91152256, 'Pack de tournoi',
    'Un petit lot de tournoi avec une Magie et deux monstres.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Tournoi', [monsters, spells, monsters], rare)),
  product('ots', 'OTS1', 'booster', 5, 74677422, 'Pack OTS',
    'La récompense du tournoi peut inclure une Ultime Rare en relief.', '2 Communes + 1 brillante', '1 Super Rare ou Ultime',
    pack('Tournoi OTS', [monsters, traps, featured], { super: 93, ultimate: 7 })),
  product('duelist', 'DUE1', 'booster', 3, 38033121, 'Pack du Duelliste',
    'Des Magies, des Pièges et les monstres des premiers duels.', '4 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Duelliste', [originals, originals, classicMagics, traps, originals], rare)),
  product('speed', 'RAP1', 'booster', 4, 40640057, 'Pack Speed Duel',
    'Un assortiment court inspiré des duels rapides.', '3 Communes + 1 carte surprise', '2 monstres classiques',
    pack('Duel rapide', [originals, traps, classicMagics, originals], { common: 72, super: 20, ultra: 8 })),
  product('sample', 'ECH1', 'booster', 0, 83764718, 'Mini-booster',
    'Deux cartes pour découvrir la collection.', '1 Magie + 1 monstre', '1 monstre Parallèle',
    pack('Découverte', [spells, monsters], 'parallel')),
  product('battle', 'BTA1', 'booster', 1, 6368038, 'Battle Pack',
    'Des cartes à sélectionner entre amis pour préparer une partie.', '3 Communes + 2 spéciales', '1 Rare et 1 Starfoil', battle),
  product('mosaic', 'BTA2', 'booster', 2, 44095762, 'Battle Pack II',
    'La dernière carte capte la lumière par petites tesselles.', '3 Communes + 2 spéciales', '1 Rare et 1 Mosaïque',
    pack('Mosaïque', battlePools('mosaic'), 'rare', 'mosaic')),
  product('shatter', 'BTA3', 'booster', 3, 70781052, 'Battle Pack III',
    'Retrouvez un Piège et une Magie parmi les cinq cartes.', '3 Communes + 2 spéciales', '1 Rare et 1 Shatterfoil',
    pack('Éclats', battlePools('shatter'), 'rare', 'shatter')),
  product('premium', 'PRM1', 'booster', 4, 89943723, 'Pack Premium',
    'La cinquième carte peut révéler un relief Fantôme.', '5 brillantes', '1 Ultra et 1 Secrète ou mieux', shiny),
  product('foil', 'LUX1', 'booster', 5, 12580477, 'Pack tout brillant',
    'Sept cartes sous film, dont un Terrain et deux cartes gravées ou dorées.', '5 Super Rares + 2 brillantes', '2 Ultra Rares ou mieux',
    pack('Tout brillant', seven, 'super', 'super', 'super', 'super', 'super', luxe, luxe)),
  product('builder', 'BUI1', 'booster', 2, 31560081, 'Pack de construction',
    'Quatre monstres et trois cartes de soutien pour préparer un Deck.', '6 Rares + 1 brillante', '1 Super Rare ou mieux',
    pack('Construction', seven, 'rare', 'rare', 'rare', 'rare', 'rare', 'rare', { super: 75, ultra: 22, collector: 3 })),
  product('gold', 'GLD1', 'booster', 3, 10000010, 'Édition Gold',
    'Des bordures dorées, avec une chance de Secrète Gold ou de Premium Gold.', '5 Communes + 2 dorées', '2 finitions Gold', golden),
  product('rarity', 'RTE1', 'booster', 0, 14558127, 'Collection de raretés',
    'Trois emplacements peuvent accueillir des finitions de prestige.', '2 Super Rares + 3 brillantes', '1 Secrète ou mieux', rarity),
  product('anniversary', 'RTE2', 'booster', 5, 10000000, 'Raretés anniversaire',
    'Guettez le filigrane Quart de Siècle sur les deux dernières cartes.', '3 Super Rares + 6 brillantes', '2 Secrètes ou mieux',
    pack('Anniversaire', nine, 'super', 'super', 'super', luxe, luxe, luxe, luxe, anniversary, anniversary)),
  product('mega', 'MGA1', 'booster', 1, 19384334, 'Méga booster',
    'Deux séries de neuf cartes réunies dans la même enveloppe.', '12 Communes + 6 spéciales', '1 Secrète Prismatique', mega),
  product('promo', 'PRO1', 'booster', 4, [5318639, 72989439], 'Pack promotionnel',
    'Une carte vedette sous film métallique.', '1 carte surprise', '1 carte Platine',
    pack('Promotion', [showcase(featured, 'platinum')], 'platinum')),

  product('champion', 'CHP1', 'booster', 1, 26202165, 'Pack du champion',
    'Les premiers monstres reviennent dans un format de tournoi.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Champion', [originals, classicMagics, originals], { rare: 84, super: 14, ultra: 2 })),
  product('turbo', 'TRB1', 'booster', 5, 26905245, 'Turbo Pack',
    'Un Piège, un monstre et une Magie à la finition surprise.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Turbo', [traps, monsters, spells], { rare: 74, super: 18, ultra: 6, ultimate: 2 })),
  product('astral', 'ASP1', 'booster', 0, 44508094, 'Pack Astral',
    'La carte brillante ouvre ce trio de cartes de tournoi.', '1 brillante + 2 Communes', '1 Super Rare ou Ultime',
    pack('Astral', [featured, monsters, spells], { super: 95, ultimate: 5 }, 'common', 'common')),
  product('star', 'STR2', 'booster', 2, 20721928, 'Star Pack',
    'Un Terrain aux reflets étoilés accompagne deux monstres.', '2 Communes + 1 Terrain', '1 Starfoil',
    pack('Étoile', [monsters, monsters, fields], 'starfoil')),
  product('legend', 'DUE2', 'booster', 3, 71625222, 'Duellistes de légende',
    'Une carte commune peut céder sa place à une brillante avant la Rare.', '3 Communes + 2 cartes', '1 Rare garantie',
    pack('Légende', five, { common: 72, super: 20, ultra: 8 }, 'rare')),
  product('arsenal', 'ARS1', 'booster', 1, 54652250, 'Arsenal caché',
    'Quatre cartes holographiques précèdent une carte striée.', '5 brillantes', '4 Super Rares et 1 Secrète',
    pack('Arsenal', five, 'super', 'super', 'super', 'super', 'secret')),
  product('legends-battle', 'BGL1', 'booster', 4, 66602787, 'Batailles de légende',
    'Quatre cartes portent un nom doré, la cinquième un nom irisé.', '5 brillantes', '4 Ultra Rares et 1 Secrète',
    pack('Bataille', five, 'ultra', 'ultra', 'ultra', 'ultra', 'secret')),
  product('ghosts', 'FAN1', 'booster', 5, 39552864, 'Pack Fantômes',
    'La dernière carte peut dévoiler un relief blanc argenté.', '4 Ultra Rares + 1 brillante', '4 Ultra ou plus',
    pack('Fantômes', five, 'ultra', 'ultra', 'ultra', 'ultra', { ultra: 96, ghost: 4 })),
  product('gold-series', 'GLD2', 'booster', 3, 55761792, 'Série Gold',
    'Vingt-cinq cartes différentes dans un seul paquet grand format.', '22 Communes + 3 dorées', '3 Gold Rares',
    goldSeries),
  product('premium-gold', 'GLD3', 'booster', 3, 10000020, 'Premium Gold',
    'Des stries holographiques recouvrent les deux dernières cartes.', '5 cartes dorées', '3 Gold et 2 Secrètes Gold',
    pack('Premium Gold', [monsters, spells, monsters, showcase(traps, 'goldSecret'), monsters], 'gold', 'gold', 'gold', 'goldSecret', 'goldSecret')),

  product('starter', 'DPT1', 'deck', 0, 14898066, 'Deck de démarrage',
    'Prenez en main l’Invocation Normale et le combat.', '40 cartes fixes', '1 Ultra et 2 Super Rares',
    deck('first-formation', 'Deck de démarrage')),
  product('structure', 'EDC1', 'deck', 1, 63977008, 'Deck de Structure',
    'Combinez les Niveaux avec Robot Synchronique pour préparer une Synchro.', '40 Main + 2 Extra', '1 Ultra et 4 Super Rares',
    deck('synchronization', 'Deck Synchro')),
  product('structure-r', 'STR1', 'deck', 2, 94415058, 'Deck de Structure R',
    'Établissez vos Échelles Pendule puis invoquez plusieurs monstres.', '40 Main + 2 Extra', '1 Ultra et 4 Super Rares',
    deck('pendulum-window', 'Deck Pendule')),
  product('expert', 'EXP1', 'deck', 5, 84013237, 'Deck expert',
    'Choisissez entre Synchro, Xyz et Lien dans un Extra Deck diversifié.', '40 Main + 4 Extra', '1 Ultra et 6 Super Rares',
    deck('adaptive-finale', 'Deck expert')),
  product('tuck', 'TCK1', 'tuck', 3, 5405694, 'Tuckbox',
    'Un Deck Rituel dans un étui compact à rabat.', '40 cartes fixes', '1 Ultra et 2 Super Rares',
    deck('ritual-balance', 'Deck Rituel')),

  product('duo', 'DUO1', 'box', 0, 13039848, 'Kit de démarrage duo',
    'Deux Decks complets à opposer en duel, avec deux styles de jeu.', '2 Decks de 40 cartes', '2 Ultra et 4 Super Rares',
    deck('hold-the-line', 'Deck Défense'), deck('hold-the-line', 'Deck Assaut', 'opponent')),
  product('legendary', 'LEG1', 'box', 3, 23995346, 'Decks légendaires',
    'Trois voies vers l’Extra Deck dans le même coffret.', 'Fusion, Xyz et Lien', '3 Decks complets',
    deck('three-dragons', 'Deck Fusion'), deck('rank-four', 'Deck Xyz'), deck('link-exchange', 'Deck Lien')),
  product('special', 'SPE1', 'box', 1, 20409757, 'Édition spéciale',
    'Deux cartes bonus complètent la série de boosters.', '3 boosters de 9 + 2 promos', '2 promos Super Rares',
    ...repeat(3, modern), promo('Cartes bonus', 'super', 14558127, 70095154)),
  product('collection', 'COL1', 'box', 2, 46986414, 'Collection légendaire',
    'Les trois monstres divins accompagnent une sélection de classiques.', '6 boosters de 9 + 3 promos', '3 Secrètes Prismatiques',
    ...repeat(6, classic), heroes),
  product('jubilee', 'SDO1', 'box', 5, 15025844, 'Coffret anniversaire',
    'Des classiques et une carte anniversaire ornée du filigrane 25.', '7 boosters de 9 + 1 promo', '1 Quart de Siècle',
    ...repeat(7, classic), promo('Carte anniversaire', 'quarter', 46986414)),
  product('gift', 'GFT1', 'box', 4, 28649820, 'Coffret cadeau',
    'Un duo de packs entièrement brillants et une carte cadeau.', '2 packs Premium + 1 promo', '1 Fantôme Rare',
    ...repeat(2, shiny), promo('Carte cadeau', 'ghost', 44508094)),
  product('bundle', 'BDL1', 'box', 3, 4064256, 'Coffret Gold',
    'Quatre packs d’or et un monstre en relief doré.', '4 packs Gold + 1 promo', '1 Premium Gold',
    ...repeat(4, golden), revisedPromo('Carte royale', 'premiumGold', [89631139], [10000010])),
  product('reinforced', 'RFT1', 'box', 0, 48305365, 'Deck avec renfort',
    'Un Deck de Sacrifice prêt à jouer et deux boosters de renfort.', '1 Deck de 40 + 2 boosters', '1 Deck et 2 Starfoil',
    deck('tribute-investment', 'Deck de Sacrifice'), ...repeat(2, battle)),

  product('blister', 'BLS1', 'blister', 0, 28279543, 'Blister simple',
    'Un booster classique scellé sous coque.', '1 booster de 9 cartes', '1 Rare ou mieux', classic),
  product('triple', 'BLS3', 'blister', 2, 78082039, 'Blister triple',
    'Une carte promotionnelle complète les trois boosters.', '3 boosters de 9 + 1 promo', '1 carte Parallèle',
    ...repeat(3, modern), { label: 'Carte du blister', slots: [{ ...showcase([84013237], 'parallel'), finish:'parallel' }] }),
  product('display', 'DSP1', 'display', 0, 24094653, 'Display classique',
    'Une boîte entière de boosters classiques à ouvrir un à un.', '24 boosters de 9 cartes', '1 Rare ou mieux par booster',
    ...repeat(24, classic)),
  product('premium-display', 'DSP2', 'display', 4, 88819587, 'Display Premium',
    'Douze enveloppes de cartes entièrement brillantes.', '12 boosters de 5 cartes', '12 Secrètes ou mieux',
    ...repeat(12, shiny)),
  product('battle-display', 'DSP3', 'display', 1, 44287299, 'Display de combat',
    'Dix-huit packs pour partager une réserve de cartes.', '18 boosters de 5 cartes', '18 Starfoil',
    ...repeat(18, battle)),

  product('tin', 'TIN1', 'tin', 3, 295517, 'Méga Tin',
    'Trois méga boosters rangés dans une boîte métallique.', '3 boosters de 18 cartes', '3 Secrètes Prismatiques',
    ...repeat(3, mega)),
  product('mini-tin', 'ABY1', 'tin', 4, 82999629, 'Mini-Boîte',
    'Deux packs et deux cartes aux cadres de platine.', '2 packs Gold + 2 promos', '2 cartes Platine',
    ...repeat(2, golden), revisedPromo('Cartes de la boîte', 'platinum', [5318639, 14087893], [43793530, 68638985])),
  product('collector-tin', 'TIN3', 'tin', 5, 14087893, 'Tin de collection',
    'Des finitions de collection et un trio de cartes en relief.', '5 packs de raretés + 3 promos', '3 Collector’s Rares',
    ...repeat(5, rarity), revisedPromo('Cartes de collection', 'collector',
      [72989439, 44508094, 84013237], [72989439, 89943723, 70095154])),
  product('calendar', 'CAL1', 'calendar', 2, 77637979, 'Calendrier de l’Avent',
    'Découvrez un monstre par fenêtre, du premier au dernier jour.', '24 fenêtres, 1 carte chacune', '1 Quart de Siècle au jour 24',
    ...calendar)
]);

export function isSealedPrint(id, rarity, productId) {
  const sources = printSources.get(id)?.get(rarity);
  return Boolean(sources && (productId === undefined || sources.has(productId)));
}

// Resolve all names, guarantees and Deck boundaries from the local catalogue.
// Receipts written by the previous release carry the product id without a code.
export function getSealedProduct(product) {
  const id = typeof product === 'string' ? product : product?.id;
  const entry = PRODUCTS.find(p => p.id === id);
  if (!entry || (Object.hasOwn(product, 'code') && product.code !== entry.code)) return null;
  return entry;
}

function makeLot({ label, deck, mainCount }, cards) {
  return deck ? { label, deck, mainCount, cards } : { label, cards };
}

function slotAt(lot, j, mode) {
  return mode === 'classic' && lot.classicSlots ? lot.classicSlots[j] : lot.slots[j];
}

// Physical order for inspection, even when the collator reserves special
// slots first. Card choices depend on earlier pulls in the same booster.
// Project fresh arrays so browsing never modifies the recipe or uses the RNG.
export function productGuide(product, mode = 'standard') {
  if (mode !== 'standard' && mode !== 'classic') throw new RangeError('Mode de tirage inconnu');
  const lots = recipes.get(getSealedProduct(product)?.id);
  if (!lots) throw new RangeError('Produit scellé inconnu');
  return lots.map(lot => {
    const slots = [];
    const reserved = new Set();
    for (const j of slotOrder(lot, mode)) {
      const slot = slotAt(lot, j, mode);
      const keys = options(slot.finish);
      const weights = keys.map(key => typeof slot.finish === 'string' ? 1 : slot.finish[key]);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      slots[j] = keys.map((rarity, i) => ({
        rarity, weight: weights[i], total,
        ids: [...candidates(slot, reserved, rarity, lot.deck, mode)]
      }));
      // A guaranteed card cannot also appear as a common in the same
      // booster. The Gold Series reserves positions 23–25 before 1–22.
      const ids = new Set(slots[j].flatMap(row => row.ids));
      if (!lot.deck && ids.size === 1) reserved.add(ids.values().next().value);
    }
    return { label:lot.label, mainCount:lot.mainCount, slots };
  });
}

// Inner wrappers use a card from that lot's public recipe. Never inspect
// a receipt or a hidden draw to choose a cover.
export function packagePrint(requested, mode = 'standard', index = 0) {
  const product = getSealedProduct(requested);
  if (!product || !Number.isInteger(index) || index < 0 || index >= product.batches
    || !['standard','classic'].includes(mode)) throw new RangeError('Emballage inconnu');
  const classic = mode === 'classic';
  let artworkId = classic ? product.classicArtworkId : product.artworkId;
  let {kind, format, count} = product;
  if (index) {
    const lot = productGuide(product,mode)[index];
    const available = lot.slots.flat().flatMap(row => row.ids);
    if (!available.includes(artworkId)) {
      artworkId = available.find(id => getLocalCardImagePath(id,'cropped'));
    }
    kind = lot.mainCount ? 'tuck' : 'booster';
    format = lot.label;
    count = lot.slots.length;
  }
  return {
    ...product, kind, format, count, artworkId, name:coverName(artworkId),
    coverCard:classic ? product.classicCoverCard : product.coverCard
  };
}

// Validate every saved slot without a new draw. Only fixed Decks can contain
// repeated passcodes. Identical pulls from two separate boosters are valid.
export function restoreProductLots(productId, lots, mode = 'classic') {
  if (mode !== 'classic' && mode !== 'standard') return null;
  const recipe = recipes.get(productId);
  if (!recipe || !Array.isArray(lots) || lots.length !== recipe.length) return null;
  const batches = [];
  for (const [i, lot] of recipe.entries()) {
    const draws = lots[i];
    if (!Array.isArray(draws) || draws.length !== lot.slots.length) return null;
    const seen = new Set();
    const cards = [];
    for (const j of slotOrder(lot, mode)) {
      const slot = slotAt(lot,j,mode);
      const pair = draws[j];
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      const [id, rarity] = pair;
      if (!options(slot.finish).includes(rarity) || !candidates(slot, seen, rarity, lot.deck, mode).includes(id)) return null;
      seen.add(id);
      cards[j] = { id, rarity };
    }
    batches.push(makeLot(lot, cards));
  }
  return batches;
}

function pickIndex(rng, size) {
  const roll = rng();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) throw new RangeError('Tirage attendu dans [0, 1[');
  return Math.floor(roll * size);
}
function finishOf(finish, rng) {
  if (typeof finish === 'string') return finish;
  const choices = Object.entries(finish);
  let n = pickIndex(rng, choices.reduce((total, [, weight]) => total + weight, 0));
  for (const [rarity, weight] of choices) {
    if (n < weight) return rarity;
    n -= weight;
  }
}

function candidates(slot, seen, rarity, deck, mode) {
  const pool = mode === 'standard' ? matches(slot,rarity) : slot.pool;
  return deck ? pool : pool.filter(id => !seen.has(id));
}

/**
 * Standard rolls the finish first, then samples only from known references.
 * Classic preserves V6's full pool, fixed slots and random draw order.
 */
export function openProduct(product, rng = Math.random, mode = 'standard') {
  if (mode !== 'standard' && mode !== 'classic') throw new RangeError('Mode de tirage inconnu');
  const lots = recipes.get(getSealedProduct(product)?.id);
  if (!lots) throw new RangeError('Produit scellé inconnu');
  return lots.map(lot => {
    const seen = new Set();
    const cards = [];
    for (const j of slotOrder(lot, mode)) {
      const slot = slotAt(lot,j,mode);
      const rarity = mode === 'standard' ? finishOf(slot.finish, rng) : null;
      const available = candidates(slot, seen, rarity, lot.deck, mode);
      if (!available.length) throw new RangeError('Aucune carte disponible dans ce lot');
      const id = available.length === 1 ? available[0] : available[pickIndex(rng, available.length)];
      seen.add(id);
      cards[j] = { id, rarity: rarity ?? finishOf(slot.finish, rng) };
    }
    return makeLot(lot, cards);
  });
}
