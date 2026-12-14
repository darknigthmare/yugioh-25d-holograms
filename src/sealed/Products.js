import { getMission } from '../content/SoloCampaign.js';
import { NATIVE_CARDS, getNativeFieldEligibility } from '../core/native/NativeCardRegistry.js';
import { getTcgAdvancedRestriction, TCG_FORMAT_SNAPSHOT_DATE } from '../core/tcg/TcgAdvancedFormat.js';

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

const registered = NATIVE_CARDS.filter(c => {
  if (!c.isFieldSpell) return true;
  // Same precedence as TcgCardLegality. A provider date alone does not
  // supersede a database marked OCG-only (OcgScope.TCG is bit 0x2).
  const status = getNativeFieldEligibility(c, 'TCG', { asOf: TCG_FORMAT_SNAPSHOT_DATE });
  return status.allowed && (status.evidence === 'primary-publication' || (c.nativeOT & 0x2));
});
const cards = new Map([...registered, ...additionalPrints]
  .filter(c => getTcgAdvancedRestriction(c).copyLimit > 0)
  .map(c => [Number(c.id), Object.freeze(c)]));

export const SEALED_CARD_IDS = Object.freeze([...cards.keys()]);

export function getSealedCard(id) {
  if (typeof id !== 'number' && (typeof id !== 'string' || !/^\d+$/.test(id))) return null;
  return cards.get(Number(id)) ?? null;
}

// Each slot draws without replacement from its own pool, independently of the
// finish. Even a constant RNG cannot stall, or turn a booster into all Fields.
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

// Original editions. Relative weights here are game design, not real print odds.
// Finish overrides apply to the last slots. Quantities come from the recipes.
const rare = { rare: 72, super: 18, ultra: 8, secret: 2 };
const foil = { super: 70, ultra: 22, secret: 7, starlight: 1 };
const premium = { secret: 65, ultimate: 18, collector: 12, ghost: 5 };
const luxe = { ultra: 75, ultimate: 13, collector: 12 };
const anniversary = { secret: 75, platinumSecret: 15, quarter: 10 };
function pack(label, pools, ...finishes) {
  const firstFinish = pools.length - finishes.length;
  const slots = pools.map((pool, i) => ({ pool, finish: finishes[i - firstFinish] ?? 'common' }));
  return { label, slots, pack: true };
}
function promo(label, finish, ...ids) {
  return { label, slots: ids.map(id => ({ pool: [id], finish })) };
}
function deck(missionId, label, side = 'player') {
  const mission = getMission(missionId);
  const main = mission[side + 'Deck'];
  const extra = mission[side + 'ExtraDeck'];
  const slots = [...main, ...extra].map((id, i) => ({
    pool: [Number(id)], finish: i === 0 ? 'ultra' : (i === 3 || i === 6 || i >= main.length) ? 'super' : 'common'
  }));
  return { label, deck: true, mainCount: main.length, slots };
}
const repeat = (count, lot) => Array.from({ length: count }, (_, i) => ({ ...lot, label: lot.label + ' ' + (i + 1) }));

const classic = pack('Booster classique', [originals, originals, classicMagics, originals, originals,
  classicFields, [44095762, 4206964], originals, originals], rare, 'common', 'common', 'common', 'common');
const modern = pack('Booster série', nine, foil);
const battle = pack('Combat', five, 'rare', 'starfoil');
const golden = pack('Éclat d’or', seven, 'gold', { gold: 65, goldSecret: 20, premiumGold: 15 });
const shiny = pack('Premium', five, 'super', 'super', 'super', 'ultra', premium);
const rarity = pack('Collection de raretés', five, 'super', 'super', luxe, luxe, anniversary);
const mega = pack('Méga booster', [...nine, ...nine], 'rare', 'super', 'super', 'ultra', 'ultra', 'prismatic');
const heroes = promo('Trio divin', 'prismatic', 10000000, 10000010, 10000020);
const calendar = [89631139, 88819587, 71625222, 91152256, 6368038, 70781052, 40640057, 38033121,
  74677422, 26202165, 46986414, 23995346, 70095154, 89943723, 14558127, 44508094,
  84013237, 31924889, 20409757, 94415058, 77637979, 10000000, 10000010, 10000020]
  .map((id, i) => promo('Jour ' + (i + 1), i === 23 ? 'quarter' : i % 3 === 1 ? 'ultra' : 'super', id));

const recipes = new Map();
function product(id, code, kind, theme, name, format, description, composition, guarantee, ...lots) {
  recipes.set(id, lots);
  const allSlots = lots.flatMap(lot => lot.slots);
  const rarities = [...new Set(allSlots.flatMap(({ finish }) => typeof finish === 'string' ? [finish] : Object.keys(finish)))];
  return Object.freeze({ id, code, kind, theme, name, format, description, composition, guarantee,
    coverCard: kind === 'deck' ? allSlots[0].pool[0] : null,
    count: allSlots.length, batches: lots.length, packs: lots.filter(lot => lot.pack).length,
    deckCount: lots.filter(lot => lot.deck).length, rarities: Object.freeze(rarities) });
}

export const PRODUCTS = Object.freeze([
  product('classic', 'AST1', 'booster', 0, 'Astre d’Argent', 'Booster classique',
    'Retrouvez les premiers monstres du jeu. La cinquième carte est la vedette.', '8 Communes + 1 carte vedette', '1 Rare ou mieux', classic),
  product('series', 'CND2', 'booster', 1, 'Noyau de Braise', 'Booster série',
    'Une nouvelle génération de monstres, avec une chance de Starlight.', '8 Communes + 1 brillante', '1 Super Rare ou mieux', modern),
  product('tournament', 'TRN1', 'booster', 2, 'Ligue de Jade', 'Pack de tournoi',
    'Un petit lot de tournoi avec une Magie et deux monstres.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Tournoi', [monsters, spells, monsters], rare)),
  product('ots', 'OTS1', 'booster', 5, 'Lune Sanglante', 'Pack OTS',
    'La récompense du tournoi peut inclure une Ultime Rare en relief.', '2 Communes + 1 brillante', '1 Super Rare ou Ultime',
    pack('Tournoi OTS', [monsters, traps, featured], { super: 93, ultimate: 7 })),
  product('duelist', 'DUE1', 'booster', 3, 'Œil du Sphinx', 'Pack du Duelliste',
    'Des Magies, des Pièges et les monstres des premiers duels.', '4 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Duelliste', [originals, originals, classicMagics, traps, originals], rare)),
  product('speed', 'RAP1', 'booster', 4, 'Marée Éclair', 'Pack Speed Duel',
    'Un assortiment court inspiré des duels rapides.', '3 Communes + 1 carte surprise', '2 monstres classiques',
    pack('Duel rapide', [originals, traps, classicMagics, originals], { common: 72, super: 20, ultra: 8 })),
  product('sample', 'ECH1', 'booster', 0, 'Première Aube', 'Mini-booster',
    'Deux cartes pour découvrir la collection.', '1 Magie + 1 monstre', '1 monstre Parallèle',
    pack('Découverte', [spells, monsters], 'parallel')),
  product('battle', 'BTA1', 'booster', 1, 'Arène Ardente', 'Battle Pack',
    'Des cartes à sélectionner entre amis pour préparer une partie.', '3 Communes + 2 spéciales', '1 Rare et 1 Starfoil', battle),
  product('mosaic', 'BTA2', 'booster', 2, 'Miroir de Jade', 'Battle Pack II',
    'La dernière carte capte la lumière par petites tesselles.', '3 Communes + 2 spéciales', '1 Rare et 1 Mosaïque',
    pack('Mosaïque', five, 'rare', 'mosaic')),
  product('shatter', 'BTA3', 'booster', 3, 'Éclats de Sable', 'Battle Pack III',
    'Un Piège et une Magie accompagnent trois monstres.', '3 Communes + 2 spéciales', '1 Rare et 1 Shatterfoil',
    pack('Éclats', five, 'rare', 'shatter')),
  product('premium', 'PRM1', 'booster', 4, 'Courant Spectral', 'Pack Premium',
    'La cinquième carte peut révéler un relief Fantôme.', '5 brillantes', '1 Ultra et 1 Secrète ou mieux', shiny),
  product('foil', 'LUX1', 'booster', 5, 'Foudre Noire', 'Pack tout brillant',
    'Sept cartes sous film, dont un Terrain et deux cartes gravées ou dorées.', '5 Super Rares + 2 brillantes', '2 Ultra Rares ou mieux',
    pack('Tout brillant', seven, 'super', 'super', 'super', 'super', 'super', luxe, luxe)),
  product('builder', 'BUI1', 'booster', 2, 'Temple Scellé', 'Pack de construction',
    'Quatre monstres et trois cartes de soutien pour préparer un Deck.', '6 Rares + 1 brillante', '1 Super Rare ou mieux',
    pack('Construction', seven, 'rare', 'rare', 'rare', 'rare', 'rare', 'rare', { super: 75, ultra: 22, collector: 3 })),
  product('gold', 'GLD1', 'booster', 3, 'Soleil d’Or', 'Édition Gold',
    'Des bordures dorées, avec une chance de Secrète Gold ou de Premium Gold.', '5 Communes + 2 dorées', '2 finitions Gold', golden),
  product('rarity', 'RTE1', 'booster', 0, 'Halo Boréal', 'Collection de raretés',
    'Trois emplacements peuvent accueillir des finitions de prestige.', '2 Super Rares + 3 brillantes', '1 Secrète ou mieux', rarity),
  product('anniversary', 'RTE2', 'booster', 5, 'Éclipse Totale', 'Raretés anniversaire',
    'Guettez le filigrane Quart de Siècle sur les deux dernières cartes.', '3 Super Rares + 6 brillantes', '2 Secrètes ou mieux',
    pack('Anniversaire', nine, 'super', 'super', 'super', luxe, luxe, luxe, luxe, anniversary, anniversary)),
  product('mega', 'MGA1', 'booster', 1, 'Fournaise', 'Méga booster',
    'Deux séries de neuf cartes réunies dans la même enveloppe.', '12 Communes + 6 spéciales', '1 Secrète Prismatique', mega),
  product('promo', 'PRO1', 'booster', 4, 'Écume', 'Pack promotionnel',
    'Un seul monstre vedette sous film métallique.', '1 carte surprise', '1 carte Platine',
    pack('Promotion', [featured], 'platinum')),

  product('champion', 'CHP1', 'booster', 1, 'Couronne Vive', 'Pack du champion',
    'Les premiers monstres reviennent dans un format de tournoi.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Champion', [originals, classicMagics, originals], { rare: 84, super: 14, ultra: 2 })),
  product('turbo', 'TRB1', 'booster', 5, 'Choc Nocturne', 'Turbo Pack',
    'Un Piège, un monstre et une Magie à la finition surprise.', '2 Communes + 1 carte vedette', '1 Rare ou mieux',
    pack('Turbo', [traps, monsters, spells], { rare: 74, super: 18, ultra: 6, ultimate: 2 })),
  product('astral', 'ASP1', 'booster', 0, 'Voûte Céleste', 'Pack Astral',
    'La carte brillante ouvre ce trio de cartes de tournoi.', '1 brillante + 2 Communes', '1 Super Rare ou Ultime',
    pack('Astral', [featured, monsters, spells], { super: 95, ultimate: 5 }, 'common', 'common')),
  product('star', 'STR2', 'booster', 2, 'Étoile de Jade', 'Star Pack',
    'Un Terrain aux reflets étoilés accompagne deux monstres.', '2 Communes + 1 Terrain', '1 Starfoil',
    pack('Étoile', [monsters, monsters, fields], 'starfoil')),
  product('legend', 'DUE2', 'booster', 3, 'Gardien du Temps', 'Duellistes de légende',
    'Une carte commune peut céder sa place à une brillante avant la Rare.', '3 Communes + 2 cartes', '1 Rare garantie',
    pack('Légende', five, { common: 72, super: 20, ultra: 8 }, 'rare')),
  product('arsenal', 'ARS1', 'booster', 1, 'Arsenal Solaire', 'Arsenal caché',
    'Quatre cartes holographiques précèdent une carte striée.', '5 brillantes', '4 Super Rares et 1 Secrète',
    pack('Arsenal', five, 'super', 'super', 'super', 'super', 'secret')),
  product('legends-battle', 'BGL1', 'booster', 4, 'Houle Sauvage', 'Batailles de légende',
    'Quatre cartes portent un nom doré, la cinquième un nom irisé.', '5 brillantes', '4 Ultra Rares et 1 Secrète',
    pack('Bataille', five, 'ultra', 'ultra', 'ultra', 'ultra', 'secret')),
  product('ghosts', 'FAN1', 'booster', 5, 'Brume Pourpre', 'Pack Fantômes',
    'La dernière carte peut dévoiler un relief blanc argenté.', '4 Ultra Rares + 1 brillante', '4 Ultra ou plus',
    pack('Fantômes', five, 'ultra', 'ultra', 'ultra', 'ultra', { ultra: 96, ghost: 4 })),
  product('gold-series', 'GLD2', 'booster', 3, 'Tombeau d’Or', 'Série Gold',
    'Vingt-cinq cartes différentes dans un seul paquet grand format.', '22 Communes + 3 dorées', '3 Gold Rares',
    pack('Série Gold', [...nine, ...nine, ...seven], 'gold', 'gold', 'gold')),
  product('premium-gold', 'GLD3', 'booster', 3, 'Trésor du Désert', 'Premium Gold',
    'Des stries holographiques recouvrent les deux dernières cartes.', '5 cartes dorées', '3 Gold et 2 Secrètes Gold',
    pack('Premium Gold', five, 'gold', 'gold', 'gold', 'goldSecret', 'goldSecret')),

  product('starter', 'DPT1', 'deck', 0, 'Garde d’Azur', 'Deck de démarrage',
    'Prenez en main l’Invocation Normale et le combat.', '40 cartes fixes', '1 Ultra et 2 Super Rares',
    deck('first-formation', 'Deck de démarrage')),
  product('structure', 'EDC1', 'deck', 1, 'Éveil des Cendres', 'Deck de Structure',
    'Combinez les Niveaux avec Robot Synchronique pour préparer une Synchro.', '40 Main + 2 Extra', '1 Ultra et 4 Super Rares',
    deck('synchronization', 'Deck Synchro')),
  product('structure-r', 'STR1', 'deck', 2, 'Porte du Zénith', 'Deck de Structure R',
    'Établissez vos Échelles Pendule puis invoquez plusieurs monstres.', '40 Main + 2 Extra', '1 Ultra et 4 Super Rares',
    deck('pendulum-window', 'Deck Pendule')),
  product('expert', 'EXP1', 'deck', 5, 'Garde de Minuit', 'Deck expert',
    'Choisissez entre Synchro, Xyz et Lien dans un Extra Deck diversifié.', '40 Main + 4 Extra', '1 Ultra et 6 Super Rares',
    deck('adaptive-finale', 'Deck expert')),
  product('tuck', 'TCK1', 'tuck', 3, 'Serment Antique', 'Tuckbox',
    'Un Deck Rituel dans un étui compact à rabat.', '40 cartes fixes', '1 Ultra et 2 Super Rares',
    deck('ritual-balance', 'Deck Rituel')),

  product('duo', 'DUO1', 'box', 0, 'Rives Rivales', 'Kit de démarrage duo',
    'Deux Decks complets à opposer en duel, avec deux styles de jeu.', '2 Decks de 40 cartes', '2 Ultra et 4 Super Rares',
    deck('hold-the-line', 'Deck Défense'), deck('hold-the-line', 'Deck Assaut', 'opponent')),
  product('legendary', 'LEG1', 'box', 3, 'Trois Couronnes', 'Decks légendaires',
    'Trois voies vers l’Extra Deck dans le même coffret.', 'Fusion, Xyz et Lien', '3 Decks complets',
    deck('three-dragons', 'Deck Fusion'), deck('rank-four', 'Deck Xyz'), deck('link-exchange', 'Deck Lien')),
  product('special', 'SPE1', 'box', 1, 'Ailes de Feu', 'Édition spéciale',
    'Deux cartes bonus complètent la série de boosters.', '3 boosters de 9 + 2 promos', '2 promos Super Rares',
    ...repeat(3, modern), promo('Cartes bonus', 'super', 14558127, 70095154)),
  product('collection', 'COL1', 'box', 2, 'Sanctuaire', 'Collection légendaire',
    'Les trois monstres divins accompagnent une sélection de classiques.', '6 boosters de 9 + 3 promos', '3 Secrètes Prismatiques',
    ...repeat(6, classic), heroes),
  product('jubilee', 'SDO1', 'box', 5, 'Sceau d’Obsidienne', 'Coffret anniversaire',
    'Des classiques et une carte anniversaire ornée du filigrane 25.', '7 boosters de 9 + 1 promo', '1 Quart de Siècle',
    ...repeat(7, classic), promo('Carte anniversaire', 'quarter', 46986414)),
  product('gift', 'GFT1', 'box', 4, 'Perle des Mers', 'Coffret cadeau',
    'Un duo de packs entièrement brillants et une carte cadeau.', '2 packs Premium + 1 promo', '1 Fantôme Rare',
    ...repeat(2, shiny), promo('Carte cadeau', 'ghost', 44508094)),
  product('bundle', 'BDL1', 'box', 3, 'Chambre Royale', 'Coffret Gold',
    'Quatre packs d’or et un monstre en relief doré.', '4 packs Gold + 1 promo', '1 Premium Gold',
    ...repeat(4, golden), promo('Carte royale', 'premiumGold', 10000010)),
  product('reinforced', 'RFT1', 'box', 0, 'Lames du Ciel', 'Deck avec renfort',
    'Un Deck de Sacrifice prêt à jouer et deux boosters de renfort.', '1 Deck de 40 + 2 boosters', '1 Deck et 2 Starfoil',
    deck('tribute-investment', 'Deck de Sacrifice'), ...repeat(2, battle)),

  product('blister', 'BLS1', 'blister', 0, 'Lueur d’Argent', 'Blister simple',
    'Un booster classique scellé sous coque.', '1 booster de 9 cartes', '1 Rare ou mieux', classic),
  product('triple', 'BLS3', 'blister', 2, 'Trois Portes', 'Blister triple',
    'Une carte promotionnelle complète les trois boosters.', '3 boosters de 9 + 1 promo', '1 carte Parallèle',
    ...repeat(3, modern), promo('Carte du blister', 'parallel', 84013237)),
  product('display', 'DSP1', 'display', 0, 'Ciel d’Argent', 'Display classique',
    'Une boîte entière de boosters classiques à ouvrir un à un.', '24 boosters de 9 cartes', '1 Rare ou mieux par booster',
    ...repeat(24, classic)),
  product('premium-display', 'DSP2', 'display', 4, 'Récif Spectral', 'Display Premium',
    'Douze enveloppes de cartes entièrement brillantes.', '12 boosters de 5 cartes', '12 Secrètes ou mieux',
    ...repeat(12, shiny)),
  product('battle-display', 'DSP3', 'display', 1, 'Ligue du Feu', 'Display de combat',
    'Dix-huit packs pour partager une réserve de cartes.', '18 boosters de 5 cartes', '18 Starfoil',
    ...repeat(18, battle)),

  product('tin', 'TIN1', 'tin', 3, 'Or des Dunes', 'Méga Tin',
    'Trois méga boosters rangés dans une boîte métallique.', '3 boosters de 18 cartes', '3 Secrètes Prismatiques',
    ...repeat(3, mega)),
  product('mini-tin', 'ABY1', 'tin', 4, 'Abysse', 'Mini-Boîte',
    'Deux packs et deux cartes aux cadres de platine.', '2 packs Gold + 2 promos', '2 cartes Platine',
    ...repeat(2, golden), promo('Cartes de la boîte', 'platinum', 43793530, 68638985)),
  product('collector-tin', 'TIN3', 'tin', 5, 'Lune Scellée', 'Tin de collection',
    'Des finitions de collection et un trio de cartes en relief.', '5 packs de raretés + 3 promos', '3 Collector’s Rares',
    ...repeat(5, rarity), promo('Cartes de collection', 'collector', 72989439, 89943723, 70095154)),
  product('calendar', 'CAL1', 'calendar', 2, 'Solstice', 'Calendrier de l’Avent',
    'Découvrez un monstre par fenêtre, du premier au dernier jour.', '24 fenêtres, 1 carte chacune', '1 Quart de Siècle au jour 24',
    ...calendar)
]);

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

export function openProduct(product, rng = Math.random) {
  const id = typeof product === 'string' ? product : product?.id;
  const lots = recipes.get(id);
  if (!lots) throw new RangeError('Produit scellé inconnu');
  return lots.map(({ label, deck, mainCount, slots }) => {
    const seen = new Set();
    const cards = slots.map(({ pool, finish }) => {
      const available = pool.length === 1 ? pool : pool.filter(id => !seen.has(id));
      if (!available.length) throw new RangeError('Aucune carte disponible dans ce lot');
      const id = available.length === 1 ? available[0] : available[pickIndex(rng, available.length)];
      seen.add(id);
      return { id, rarity: finishOf(finish, rng) };
    });
    return deck ? { label, deck, mainCount, cards } : { label, cards };
  });
}
