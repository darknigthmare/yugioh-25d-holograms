import { FIELD_SPELL_REFERENCE_ART_PALETTES } from './FieldSpellReferenceArtPalettes.js';
import { getFieldSpellEnvironmentCatalogEntry } from './FieldSpellEnvironmentCatalog.js';
import { POPULAR_GOD_MODEL_PROFILES } from './HologramPopularGodModels.js';
import { SOLAR_MOTIFS } from './HologramSolarMotifs.js';
import { WILDLIFE_PROFILES } from './HologramWildlifeProfiles.js';
import { POPULAR_STAPLE_PROFILES } from './HologramPopularStapleModels.js';
import { PEGASUS_MODEL_PROFILES } from './HologramPegasusModels.js';
import { RIDING_MODEL_PROFILES } from './HologramRidingModels.js';
import { getTokenMonsterModelProfile, TOKEN_MONSTER_MODEL_PROFILES } from './TokenMonsterModelProfiles.js';
import { applyReviewedTokenVisualReference } from './ReviewedTokenVisualReferences.js';

const ATTRIBUTE_COLORS = Object.freeze({
  LIGHT: '#87eaff', DARK: '#ae75ff', FIRE: '#ff7944', WATER: '#38d8ee',
  WIND: '#7fe6a8', EARTH: '#d7b574', DIVINE: '#ffe58a'
});

// The scene reuses geometry by profile ID. In particular, a Fish replacing
// an Aqua of the same Attribute must replace the model, even in one batch.
const GENERIC_ANATOMY = Object.freeze({
  'winged beast': 'plume-hawk', beast: 'tufted-lynx', plant: 'lantern-bloom',
  aqua: 'bell-jelly', fish: 'sail-fish', 'sea serpent': 'reef-serpent',
  fairy: 'prism-moth', reptile: 'frilled-lizard',
  thunder: 'storm-ram', pyro: 'ember-core', psychic: 'orbit-sage', illusion: 'ocellus-fan',
  cyberse: 'relay-fox', machine: 'survey-walker', zombie: 'shroud-wraith',
  'beast-warrior': 'mane-guard', dinosaur: 'ridge-raptor', wyrm: 'jade-wyrm',
  'divine-beast': 'star-stag', 'divine beast': 'star-stag',
  'creator-god': 'celestial-loom', 'creator god': 'celestial-loom'
});

const CARD_PROFILES = Object.freeze({
  '89631139': { id: 'blue-eyes', family: 'dragon', body: '#b7d9e7', accent: '#dcebf0', membrane: '#649bb2', eye: '#198bde', attack: 'dragon-burst', anatomy: 'armored-blue-dragon', referenceArt: '/cards/cropped/89631139.jpg' },
  '74677422': { id: 'red-eyes', family: 'dragon', body: '#242b3a', accent: '#655b77', membrane: '#303442', eye: '#ef282f', attack: 'dragon-flame', anatomy: 'spiked-black-dragon', referenceArt: '/cards/cropped/74677422.jpg' },
  '23995346': { id: 'blue-eyes-ultimate', family: 'dragon', heads: 3, body: '#dbe8ef', accent: '#62dcff', eye: '#19b9ff', attack: 'dragon-burst', anatomy: 'triple-armored-blue-dragon', referenceArt: '/cards/cropped/23995346.jpg' },
  '88819587': { id: 'baby-dragon', family: 'dragon', baby: true, body: '#de9a6d', accent: '#f6c07d', eye: '#55f0a9', attack: 'dragon-flame', referenceArt: '/cards/cropped/88819587.jpg' },
  '46986414': { id: 'dark-magician', family: 'magician', body: '#49356f', accent: '#d78ed0', eye: '#77c8b0', skin: '#d7b896', staffColor: '#178866', attack: 'dark-magic', anatomy: 'armored-dark-magician', referenceArt: '/cards/cropped/46986414.jpg' },
  '38033121': { id: 'dark-magician-girl', family: 'magician', body: '#2389ba', accent: '#e265a9', eye: '#4ebf73', hair: '#e4b748', skin: '#f1c7b1', staffColor: '#c5a45b', attack: 'dark-magic', anatomy: 'dark-magician-girl', referenceArt: '/cards/cropped/38033121.jpg' },
  '91152256': { id: 'celtic-guardian', family: 'warrior', body: '#448c5a', accent: '#d7cb8b', eye: '#c1f4ff', attack: 'blade', anatomy: 'green-armored-celtic-elf', referenceArt: '/cards/cropped/91152256.jpg' },
  '63977008': { id: 'junk-synchron', family: 'machine', body: '#e67b37', accent: '#4d647a', eye: '#91eaff', attack: 'impact', referenceArt: '/cards/cropped/63977008.jpg' },
  '40640057': { id: 'kuriboh', family: 'kuriboh', body: '#886543', accent: '#b89569', eye: '#bd83ec', attack: 'impact', referenceArt: '/cards/cropped/40640057.jpg' },
  '70781052': { id: 'summoned-skull', family: 'fiend', body: '#d4c7bb', accent: '#b976b5', eye: '#78c59a', attack: 'lightning', anatomy: 'ivory-armored-skeletal-fiend', referenceArt: '/cards/cropped/70781052.jpg', bodyMetalness: 0.08, bodyRoughness: 0.62, darkMetalness: 0.03 },
  '13039848': { id: 'stone-soldier', family: 'rock', body: '#658181', accent: '#9bbbb4', eye: '#b8f3ff', attack: 'impact', anatomy: 'carved-stone-giant', referenceArt: '/cards/cropped/13039848.jpg' },
  '71625222': { id: 'time-wizard', family: 'clock', body: '#e87867', accent: '#f2d378', eye: '#82c9ff', attack: 'time-magic', anatomy: 'golden-geared-time-wizard', referenceArt: '/cards/cropped/71625222.jpg' },
  '44508094': { id: 'stardust-dragon', family: 'dragon', body: '#a8d6d9', accent: '#65f5ea', eye: '#68dbff', attack: 'stardust', anatomy: 'silver-feathered-stardust-dragon', referenceArt: '/cards/cropped/44508094.jpg' },
  '54652250': { id: 'man-eater-bug', family: 'insect', body: '#547b3c', accent: '#a6b758', eye: '#ffcf73', attack: 'pincer', referenceArt: '/cards/cropped/54652250.jpg' },
  '31560081': { id: 'magician-of-faith', family: 'faith', body: '#ad343f', accent: '#665791', eye: '#7472bc', hair: '#a54186', skin: '#ebcfb5', attack: 'faith-light', anatomy: 'crimson-robed-faith-mage', referenceArt: '/cards/cropped/31560081.jpg' },
  '26202165': { id: 'sangan', family: 'sangan', body: '#976246', accent: '#c28d60', eye: '#f3d7f0', attack: 'impact', referenceArt: '/cards/cropped/26202165.jpg' },
  '77637979': { id: 'lanphorhynchus', family: 'dragon', digital: true, body: '#d7dee6', accent: '#8ba4b0', hair: '#353948', eye: '#b92537', attack: 'cyber-beam', anatomy: 'cyber-winged-serpent', referenceArt: '/cards/cropped/77637979.jpg' },
  '20721928': { id: 'elemental-hero-sparkman', family: 'warrior', body: '#293865', accent: '#d7c16f', eye: '#93f5f0', attack: 'spark-bolt', anatomy: 'sparkman', referenceArt: '/cards/cropped/20721928.jpg' },
  '68638985': { id: 'slime-toad', family: 'aquatic', body: '#168955', accent: '#319a68', eye: '#d5c948', attack: 'water', anatomy: 'slime-toad', referenceArt: '/cards/cropped/68638985.jpg' },
  '26905245': { id: 'metal-reflect-slime', family: 'aquatic', body: '#82766d', accent: '#e6ebe8', eye: '#ffffff', attack: 'impact', anatomy: 'metal-reflect-slime', referenceArt: '/cards/cropped/26905245.jpg' },
  '28649820': { id: 'embodiment-of-apophis', family: 'warrior', body: '#18252c', accent: '#40677d', eye: '#ec233d', attack: 'blade', anatomy: 'armored-cobra-apophis', referenceArt: '/cards/cropped/28649820.jpg' },
  '97590747': { id: 'la-jinn', family: 'fiend', bodyMetalness: 0.12, bodyRoughness: 0.55, darkMetalness: 0.08, body: '#188b54', accent: '#e0bf59', eye: '#122e28', attack: 'impact', anatomy: 'emerald-genie', referenceArt: '/cards/cropped/97590747.jpg' },
  '15025844': { id: 'mystical-elf', family: 'magician', bodyMetalness: 0.08, bodyRoughness: 0.58, accentMetalness: 0.12, accentRoughness: 0.5, darkMetalness: 0.08, body: '#64b5df', accent: '#e4e9dc', eye: '#26475b', hair: '#bd8f2b', attack: 'dark-magic', anatomy: 'mystical-elf-prayer', referenceArt: '/cards/cropped/15025844.jpg' },
  '32452818': { id: 'beaver-warrior', family: 'warrior', bodyMetalness: 0.08, bodyRoughness: 0.6, body: '#9883a5', accent: '#377bb3', eye: '#dc2649', attack: 'blade', anatomy: 'blue-armored-rodent', referenceArt: '/cards/cropped/32452818.jpg' },
  '5053103': { id: 'battle-ox', family: 'warrior', bodyMetalness: 0.1, bodyRoughness: 0.58, body: '#76503a', accent: '#c8b337', eye: '#c7342e', attack: 'blade', anatomy: 'red-armored-bull', referenceArt: '/cards/cropped/5053103.jpg' },
  '66602787': { id: 'saggi-dark-clown', family: 'magician', bodyMetalness: 0.05, bodyRoughness: 0.62, accentMetalness: 0.08, accentRoughness: 0.55, darkMetalness: 0.08, body: '#17799c', accent: '#dc3b4a', eye: '#e8e66b', attack: 'dark-magic', anatomy: 'asymmetric-jester', referenceArt: '/cards/cropped/66602787.jpg' },
  '28279543': { id: 'curse-of-dragon', family: 'dragon', bodyMetalness: 0.24, bodyRoughness: 0.5, darkMetalness: 0.15, body: '#879451', accent: '#d6d98b', eye: '#e04025', attack: 'dragon-burst', anatomy: 'olive-winged-serpent', referenceArt: '/cards/cropped/28279543.jpg' },
  '39552864': { id: 'mystical-shine-ball', family: 'orb', body: '#e3eef1', accent: '#c6eeff', eye: '#f8fffa', attack: 'faith-light', anatomy: 'shine-ball', referenceArt: '/cards/cropped/39552864.jpg' },
  ...WILDLIFE_PROFILES,
  ...SOLAR_MOTIFS,
  ...POPULAR_GOD_MODEL_PROFILES,
  ...POPULAR_STAPLE_PROFILES,
  ...PEGASUS_MODEL_PROFILES,
  ...RIDING_MODEL_PROFILES
});

export const SUPPORTED_HOLOGRAM_MODEL_IDS = Object.freeze([
  ...Object.keys(CARD_PROFILES), ...Object.keys(TOKEN_MONSTER_MODEL_PROFILES)
]);

// Some catalogue entries are generic silhouettes. Only project a card
// whose individual profile points to a reference already in this game.
export function illustratedModel(code){
  if(!(typeof code==='number'||typeof code==='string')||!/^\d{1,10}$/.test(code))return false;
  const id=String(Number(code));
  if(!Object.hasOwn(CARD_PROFILES,id)&&!Object.hasOwn(TOKEN_MONSTER_MODEL_PROFILES,id))return false;
  return /^\/(?:cards|tokens)\//.test(resolveHologramMonsterProfile({id}).referenceArt);
}
export const SUPPORTED_PROCEDURAL_MODEL_FAMILIES = Object.freeze([
  'dragon', 'magician', 'faith', 'warrior', 'machine', 'rock', 'kuriboh',
  'sangan', 'fiend', 'clock', 'insect', 'aquatic', 'avian', 'beast', 'token', 'spirit', 'orb'
]);

export function resolveHologramMonsterProfile(card = {}) {
  const exact = CARD_PROFILES[String(card.id || '').replace(/^0+(?=\d)/, '')];
  if (exact) return Object.freeze({ ...exact });
  const baseToken = getTokenMonsterModelProfile(card.id);
  const token = baseToken && applyReviewedTokenVisualReference(baseToken);
  if (token) {
    // The needle variant shares a builder with seeds, but has metal shafts.
    const mechanical = token.tokenVisual?.variant === 'needle'
      || ['aircraft', 'gadget', 'gear', 'tank', 'network', 'cyber-orb', 'cyber-polyhedron', 'clock'].includes(token.tokenAnatomy);
    const glossy = ['slime', 'ice'].includes(token.tokenAnatomy);
    const attack = ['aircraft', 'gadget', 'gear', 'tank', 'network', 'cyber-orb', 'cyber-polyhedron'].includes(token.tokenAnatomy)
      ? 'cyber-beam' : token.tokenAnatomy === 'warrior' ? 'blade'
        : token.tokenAnatomy === 'flame' ? 'dragon-flame'
          : ['fish', 'slime'].includes(token.tokenAnatomy) ? 'water' : 'impact';
    return Object.freeze({
      id: `token-${token.tokenCode}`, family: 'token', attack,
      body: '#bbcdd9', accent: '#88bacc', hair: '#273845', eye: '#edfbff',
      bodyMetalness: mechanical ? 0.55 : 0.04, bodyRoughness: mechanical ? 0.32 : glossy ? 0.3 : 0.78,
      accentMetalness: mechanical ? 0.65 : 0.08, accentRoughness: mechanical ? 0.25 : glossy ? 0.3 : 0.7,
      darkMetalness: mechanical ? 0.45 : 0.03,
      ...token,
      ...(/^\d{1,12}$/.test(token.tokenVisual?.referenceImageId || '')
        ? { referenceArt: `/tokens/reference/${token.tokenVisual.referenceImageId}.jpg` } : {})
    });
  }
  const race = String(card.race || '').toLowerCase();
  const attribute = String(card.attribute || '').toUpperCase();
  const accent = ATTRIBUTE_COLORS[attribute] || '#87d8ed';
  const digital = /link/i.test(card.type || '');
  const family = /token/i.test(card.type || '') || card.isToken === true ? 'token'
    : /dragon|wyrm|dinosaur/.test(race) ? 'dragon'
    : /spellcaster/.test(race) ? 'magician'
      : /warrior/.test(race) ? 'warrior'
        : /machine|cyberse/.test(race) ? 'machine'
          : /rock/.test(race) ? 'rock'
            : /fiend|zombie/.test(race) ? 'fiend'
              : /aqua|fish|sea serpent/.test(race) ? 'aquatic'
                : /winged beast/.test(race) ? 'avian'
                  : /insect/.test(race) ? 'insect'
                    : /beast|plant/.test(race) ? 'beast' : 'spirit';
  if (family === 'token') return Object.freeze({
    id: 'generic-token-unknown', family: 'token', tokenAnatomy: 'unknown-echo',
    tokenVisual: Object.freeze({ variant: 'unresolved', referenceImageId: null, visualBasis: 'unavailable' }),
    body: '#bbcdd9', accent: '#88bacc', hair: '#273845', eye: '#edfbff', attack: 'impact'
  });
  const attack = digital ? 'cyber-beam'
    : family === 'dragon' ? (attribute === 'FIRE' ? 'dragon-flame' : 'dragon-burst')
    : family === 'magician' ? 'dark-magic'
      : family === 'warrior' ? 'blade'
        : attribute === 'LIGHT' && family === 'fiend' ? 'lightning'
          : family === 'aquatic' ? 'water' : family === 'insect' ? 'pincer' : 'impact';
  const anatomy = Object.hasOwn(GENERIC_ANATOMY, race) ? GENERIC_ANATOMY[race] : null;
  return Object.freeze({ id: `generic-${digital ? 'link-' : ''}${anatomy || family}-${attribute.toLowerCase() || 'neutral'}`,
    family, ...(anatomy ? { anatomy } : {}), digital, body: digital ? '#35518e' : accent, accent, eye: '#efffff', attack });
}

// Scenery families are already assigned in the visual catalogue. Never
// interpret the card's name, effect text, current stats or controller here.
const FIELD_FAMILY_MOTIFS = Object.freeze({
  umi: 'field-water', swamp: 'field-water',
  forest: 'field-growth', sogen: 'field-growth',
  yami: 'field-gloom', graveyard: 'field-gloom',
  'celestial-light': 'field-radiance', 'temple-sanctuary': 'field-radiance',
  mountain: 'field-ridges', wasteland: 'field-ridges',
  cave: 'field-crystal', ice: 'field-crystal',
  volcanic: 'field-eruption',
  'city-modern': 'field-skyline',
  'city-fantasy': 'field-arches', 'castle-palace': 'field-arches',
  'arena-stadium': 'field-stage', 'theater-amusement': 'field-stage',
  'industrial-lab': 'field-turbine', 'mechanical-fortress': 'field-turbine',
  'digital-cyber': 'field-grid',
  'cosmic-dimensional': 'field-orbits',
  'toon-world': 'field-story',
  generic: 'field-seal'
});

// The inspected landmarks in FieldEnvironment*References take precedence
// over the family (e.g. Gaia Power's oak, Salamangreat Sanctuary's craters).
// Keep these exceptions local to avoid bundling the entire 3D scenery here.
const FIELD_ACTIVATION_MOTIFS = Object.freeze(Object.fromEntries([
  ['field-water', ['23213239', '79698395', '94317736', '35546670', '39210885']],
  ['field-growth', ['56594520', '67616300', '82460246', '5414777', '60514625', '20212491']],
  ['field-gloom', ['84171830', '63883999', '70122149', '67831115', '86809440', '78082039', '33814281']],
  ['field-radiance', ['92107604', '13035077', '54250060', '69039982', '26493435', '22829942']],
  ['field-ridges', ['39730727', '56787189', '5697558', '3129133']],
  ['field-crystal', ['69408987', '64230128', '12397569', '30761649', '33900648', '66059345', '20720928']],
  ['field-eruption', ['1295111', '3055018', '3576031', '44352516', '71817640', '72043279', '79555535',
    '84792926', '28388296', '33700664', '6909330', '25163979', '43338320', '53639887', '69299029']],
  ['field-skyline', ['26232916', '32353566', '67237709', '77584012', '44139064', '37654623', '17621695']],
  ['field-arches', ['15388353', '16269385', '67331360', '7617062', '49568943', '34771947', '66750703',
    '2906939', '39513225', '52518793', '32391631', '26984177', '63017368', '4215636', '46273941']],
  ['field-stage', ['3875465', '59054773', '36742774', '78710386', '18890039']],
  ['field-turbine', ['75041269', '4663194', '45383307', '72772445', '32999573', '1127737']],
  ['field-grid', ['17000165', '11808215', '44710391', '59687381', '18114794', '48015771', '3113667',
    '12215894', '53039326', '50005218', '91880660', '71832012', '9989792', '27564031', '54631665',
    '34822850', '1061200', '32354768', '75952542', '13764602']],
  ['field-orbits', ['8794055', '19162134', '38053381', '22198672', '43912676', '62314831', '15306543',
    '23377425', '18161786', '71650854']],
  ['field-story', ['24793135', '56074358', '35550352']],
  ['field-seal', ['12644061', '48179391', '69296555', '70422863', '55276522', '38057522', '95477924',
    '53819808', '41371602', '9547962']],
  ['field-current', ['15854426', '7917970', '92223430', '64213017', '76473843', '59048135', '81777047',
    '45778932', '50433147', '91002901', '39838559', '1003840', '41128647', '1801154', '40005099']]
].flatMap(([shape, ids]) => ids.map(id => [id, shape]))));

/** One source-art palette per published Field Spell; no rule is inferred. */
export function resolveFieldSourceVisualProfile(kind, card = {}) {
  if (!['activate', 'destroy', 'negate'].includes(kind)) return null;
  const entry = getFieldSpellEnvironmentCatalogEntry(card.id);
  if (!entry) return null;
  const palette = FIELD_SPELL_REFERENCE_ART_PALETTES[entry.cardId];
  if (!palette || palette.length < 4) return null;
  const mode = kind === 'activate' ? 'activation' : kind === 'destroy' ? 'destruction' : 'negation';
  return Object.freeze({ id: `field-${mode}:${entry.cardId}`, sourceCardId: entry.cardId,
    color: palette[1], secondary: palette[3], accent: palette[4] ?? palette[0],
    duration: kind === 'destroy' ? 700 : 900,
    shape: kind === 'destroy' ? 'shatter' : kind === 'negate' ? 'shield'
      : FIELD_ACTIVATION_MOTIFS[entry.cardId] ?? FIELD_FAMILY_MOTIFS[entry.environmentId] ?? 'rune' });
}

/** Select effects from public identity/rules identifiers, never card prose. */
export function resolveCombatVisualProfile({ kind = 'attack', card = {}, profile } = {}) {
  // Dedicated resolved-rule profiles remain explicit. Generic native effects
  // use the source illustration without inventing a boost, target or result.
  if (!profile) {
    const sourceProfile = resolveFieldSourceVisualProfile(kind, card);
    if (sourceProfile) return sourceProfile;
  }
  const cardId = String(card.id || '');
  const effectCode = String(card.effectCode || '').toUpperCase();
  let id = profile;
  if (!id) {
    if (kind === 'summon') id = /fusion/i.test(card.type || '') ? 'fusion-summon'
      : /synchro/i.test(card.type || '') ? 'synchro-summon'
        : /xyz/i.test(card.type || '') ? 'xyz-summon'
          : /link/i.test(card.type || '') ? 'link-summon'
            : card.isRitualMonster || /ritual/i.test(card.type || '') ? 'ritual-summon'
              : card.isPendulumMonster || /pendulum/i.test(card.type || '') ? 'pendulum-summon' : 'summon';
    else if (kind === 'destroy') id = 'shatter';
    else if (kind === 'shield' || kind === 'negate' || (kind !== 'attack' && (cardId === '44095762' || cardId === '40640057'
      || /PREVENT|NEGATE|MIRROR_FORCE/.test(effectCode)))) id = 'shield';
    else if (cardId === '05318639' || cardId === '5318639') id = 'typhoon';
    else if (cardId === '14087893') id = 'moon';
    else if (cardId === '12580477' || cardId === '53129443') id = 'lightning';
    else if (cardId === '83764718' || /REBORN|REVIVE/.test(effectCode)) id = 'revival';
    else if (cardId === '71625222' || /COIN_TOSS/.test(effectCode)) id = 'time-magic';
    else if (kind !== 'attack' && cardId === '54652250') id = 'pincer';
    else if (kind !== 'attack' && cardId === '31560081') id = 'faith-light';
    else if (kind !== 'attack' && cardId === '26202165') id = 'search';
    else if (kind === 'attack') id = resolveHologramMonsterProfile(card).attack;
    else id = /trap/i.test(card.type || card.card_type || '') ? 'trap-rune' : 'spell-rune';
  }
  const profiles = {
    'soul-release': { color:'#38c6ff', secondary:'#fcffe9', duration:1260, shape:'soul-wisps' },
    'big-burn': { color:'#ff5125', secondary:'#ffe557', duration:1040, shape:'soul-burst' },
    'fiend-comedian': { color:'#bd49ff', secondary:'#99f9cf', duration:1120, shape:'soul-wisps' },
    'drowning-mirror': { color:'#348fff', secondary:'#a7ffff', duration:1240, shape:'return-whirlpool' },
    'escape-device': { color:'#ff387b', secondary:'#ffecd1', duration:990, shape:'return-deck' },
    'mass-production': { color:'#ffad57', secondary:'#fffbad', duration:1080, shape:'recover-gear' },
    'salvage': { color:'#32bbff', secondary:'#8effef', duration:1080, shape:'recover-ripple' },
    'recurring-nightmare': { color:'#aa6aff', secondary:'#fd8ad7', duration:1080, shape:'recover-ripple' },
    'recycling-batteries': { color:'#f8e731', secondary:'#b5fff6', duration:1080, shape:'recover-gear' },
    'forces-darkness': { color:'#e95d8c', secondary:'#dab2ff', duration:1080, shape:'recover-gear' },
    'backup-soldier': { color:'#71c458', secondary:'#fff5ad', duration:1080, shape:'recover-gear' },
    'beckoning-light': { color:'#ffe2b7', secondary:'#fffffa', duration:1080, shape:'recover-ripple' },
    'aquamirror-cycle': { color:'#54e6cc', secondary:'#f5fbff', duration:1080, shape:'recover-ripple' },
    'de-synchro': { color:'#c4fcff', secondary:'#9dfa93', duration:1080, shape:'extra-stack' },
    'de-fusion': { color:'#df7fff', secondary:'#72eaff', duration:1080, shape:'extra-stack' },
    'compulsory-evacuation': { color:'#ff789b', secondary:'#fff2e3', duration:1080, shape:'return-wind' },
    'extra-recall': { color:'#b79aff', secondary:'#ffe5a2', duration:1080, shape:'extra-stack' },
    'burial-return': { color:'#b088ff', secondary:'#81ffe0', duration:1180, shape:'return-grave' },
    'miracle-dig': { color:'#ffb05d', secondary:'#fffad4', duration:1180, shape:'return-grave' },
    'leanchoilia': { color:'#78bed4', secondary:'#ffd2a2', duration:1180, shape:'return-grave' },
    'bright-future': { color:'#2de4d1', secondary:'#fffebc', duration:1180, shape:'return-grave' },
    'fortunes-future': { color:'#f1aaff', secondary:'#b5e7ff', duration:1180, shape:'return-grave' },
    'primal-seed': { color:'#c1fc6f', secondary:'#ffe78c', duration:1180, shape:'release-hand' },
    'chaos-seed': { color:'#cc8bfa', secondary:'#fff09d', duration:1180, shape:'release-hand' },
    'acquisitiveness': { color:'#3cdee6', secondary:'#ffff9a', duration:1180, shape:'release-deck' },
    'mixed-return': { color:'#ffffff', secondary:'#eeffff', duration:1380, shape:'mixed-return' },
    'revival-pair': { color:'#56ffac', secondary:'#fff1ab', duration:1260, shape:'rise-pair' },
    'revival-wave': { color:'#64efd9', secondary:'#faffae', duration:1480, shape:'rise-wave' },
    'field-release': { color:'#9c75ff', secondary:'#fff1c1', duration:1040, shape:'arrival-solo' },
    'field-wave': { color:'#4fdfff', secondary:'#e4adff', duration:1310, shape:'arrival-wave' },
    'field-reentry': { color:'#fec071', secondary:'#92ffe7', duration:870, shape:'arrival-reentry' },
    'release-extra': { color:'#ffc47b', secondary:'#cf9fff', duration:1180, shape:'release-extra' },
    'pot-avarice': { color:'#25c454', secondary:'#ffe887', duration:1190, shape:'return-deck' },
    'jar-avarice': { color:'#bb65fa', secondary:'#e2fd76', duration:1090, shape:'return-deck' },
    'transmigration': { color:'#fc6aa3', secondary:'#ffefac', duration:1070, shape:'return-whirlpool' },
    'benevolence': { color:'#19dbd7', secondary:'#fff1bc', duration:1040, shape:'return-deck' },
    'hidden-spellbook': { color:'#7393ff', secondary:'#ffebb6', duration:980, shape:'return-whirlpool' },
    'trunade': { color:'#47dfff', secondary:'#edfaff', duration:1060, shape:'return-wind' },
    'hey-trunade': { color:'#64ffc7', secondary:'#ffffbc', duration:920, shape:'return-wind' },
    'storming-mirror': { color:'#a997ff', secondary:'#c4ffff', duration:1160, shape:'return-mirror' },
    'retreat': { color:'#febe47', secondary:'#ffffe0', duration:1020, shape:'return-mirror' },
    'dark-mirror': { color:'#9751fa', secondary:'#fcafff', duration:1140, shape:'banish-rift' },
    'system-down': { color:'#15cbea', secondary:'#ffe95a', duration:900, shape:'banish-grid' },
    'over-capacity': { color:'#ff456c', secondary:'#fff3ae', duration:940, shape:'banish-grid' },
    'sword-flash': { color:'#4b81ff', secondary:'#f0faff', duration:1020, shape:'banish-rift' },
    'dragon-burst': { color: '#9ceaff', secondary: '#ffffff', duration: 920, shape: 'beam' },
    'dragon-flame': { color: '#ff6633', secondary: '#ffe68d', duration: 900, shape: 'flame' },
    'dark-magic': { color: '#ae55ff', secondary: '#f287e7', duration: 950, shape: 'orb' },
    'time-magic': { color: '#ffdd72', secondary: '#64e5ff', duration: 1000, shape: 'rune' },
    lightning: { color: '#edcfff', secondary: '#ffffff', duration: 780, shape: 'lightning' },
    'burst-stream': { color: '#4daaff', secondary: '#ffffff', duration: 1010, shape: 'burst-stream' },
    'dark-magic-attack': { color: '#994ef3', secondary: '#d8ffbb', duration: 1180, shape: 'dark-magic' },
    'burning-attack': { color: '#ff59a6', secondary: '#ffdb68', duration: 1040, shape: 'burning-attack' },
    'burning-magic': { color: '#a864ff', secondary: '#ff86d9', duration: 1210, shape: 'burning-magic' },
    'lightning-vortex': { color: '#309cff', secondary: '#fcffa7', duration: 1080, shape: 'lightning-vortex' },
    'needle-ceiling': { color: '#7fa7cd', secondary: '#fcffff', duration: 850, shape: 'needle-ceiling' },
    catastrophe: { color:'#be613e', secondary:'#ffc574', duration:1030, shape:'catastrophe' },
    'final-destiny': { color:'#ff642a', secondary:'#fff3ac', duration:1260, shape:'final-destiny' },
    raigeki: { color: '#9272ff', secondary: '#fff7b5', duration: 970, shape: 'forked-bolts' },
    'lightning-storm': { color: '#449fff', secondary: '#efffff', duration: 1080, shape: 'storm-bolts' },
    'dark-hole': { color: '#8135ce', secondary: '#72f1ff', duration: 1200, shape: 'gravity-wells' },
    'feather-duster': { color: '#71ebc7', secondary: '#fffbd7', duration: 1150, shape: 'feather-gusts' },
    'heavy-storm': { color: '#97a1e9', secondary: '#d9ffe4', duration: 1160, shape: 'tornadoes' },
    'mirror-force': { color: '#697bff', secondary: '#fdceff', duration: 960, shape: 'mirror-rays' },
    'torrential-tribute': { color: '#0582ed', secondary: '#b5fffa', duration: 1120, shape: 'surges' },
    blade: { color: '#d8fff2', secondary: '#f5ffcf', duration: 640, shape: 'slash' },
    impact: { color: '#ffc979', secondary: '#fff3da', duration: 650, shape: 'impact' },
    water: { color: '#2ebeff', secondary: '#b1ffff', duration: 850, shape: 'orb' },
    stardust: { color: '#93fff2', secondary: '#ffffff', duration: 950, shape: 'beam' },
    'cyber-beam': { color: '#6bcbff', secondary: '#e7fbff', duration: 880, shape: 'beam' },
    'spark-bolt': { color: '#62f5e8', secondary: '#e8ffeb', duration: 780, shape: 'lightning' },
    pincer: { color: '#bfd777', secondary: '#f0ffd2', duration: 720, shape: 'pincer' },
    'faith-light': { color: '#ffcae7', secondary: '#fff4c0', duration: 1000, shape: 'faith' },
    search: { color: '#ebb782', secondary: '#fff5db', duration: 850, shape: 'search' },
    'sanctuary-protection': { color: '#fff0b0', secondary: '#ffffff', duration: 900, shape: 'sanctuary' },
    'skyscraper-boost': { color: '#6fdfff', secondary: '#ffe29c', duration: 1000, shape: 'boost' },
    'ancient-forest-destruction': { color: '#99c884', secondary: '#e4d28c', duration: 950, shape: 'roots' },
    // Colors follow the corresponding Field artwork palettes. These profiles
    // are selected by resolved rule events rather than persistent statistics.
    'temple-minds-eye': { color: '#deb333', secondary: '#ffd862', accent: '#893e26', duration: 1100, shape: 'temple-eye' },
    'canyon-damage': { color: '#ba9e81', secondary: '#ded5c1', accent: '#a9deed', duration: 1000, shape: 'canyon-echo' },
    'shien-mist-reduction': { color: '#ac5ee3', secondary: '#746684', accent: '#3b2b53', duration: 1050, shape: 'shien-mist' },
    'dark-city-boost': { color: '#fff1a1', secondary: '#d2cc9b', accent: '#181c1c', duration: 1050, shape: 'dark-city' },
    shield: { color: '#8ee9ff', secondary: '#ebffff', duration: 900, shape: 'shield' },
    revival: { color: '#62ffb3', secondary: '#ffefa0', duration: 1100, shape: 'rune' },
    'spell-rune': { color: '#61ebc3', secondary: '#e6ffff', duration: 900, shape: 'rune' },
    'trap-rune': { color: '#ff7fc4', secondary: '#ffeeff', duration: 900, shape: 'rune' },
    typhoon: { color: '#8bdfda', secondary: '#eaffff', duration: 1000, shape: 'vortex' },
    moon: { color: '#96a9f0', secondary: '#d3dfff', duration: 950, shape: 'moon' },
    summon: { color: '#7addff', secondary: '#ffffff', duration: 1000, shape: 'summon' },
    'special-summon': { color: '#83e7df', secondary: '#ffffff', duration: 950, shape: 'summon' },
    'fusion-summon': { color: '#b88dff', secondary: '#ffc780', duration: 1150, shape: 'fusion' },
    'synchro-summon': { color: '#a2ffcf', secondary: '#ffffff', duration: 1050, shape: 'synchro' },
    'xyz-summon': { color: '#ffdb81', secondary: '#24254f', duration: 1100, shape: 'xyz' },
    'link-summon': { color: '#72cbff', secondary: '#ff917e', duration: 1000, shape: 'link' },
    'ritual-summon': { color: '#77d9ff', secondary: '#ffe9ac', duration: 1150, shape: 'ritual' },
    'pendulum-summon': { color: '#77eaff', secondary: '#f89bef', duration: 1100, shape: 'pendulum' },
    'flip-summon': { color: '#ffe6a2', secondary: '#ffffff', duration: 850, shape: 'flip' },
    'card-reveal': { color: '#c3e6f0', secondary: '#ffffff', duration: 650, shape: 'flip' },
    shatter: { color: '#94e2ff', secondary: '#ffffff', duration: 700, shape: 'shatter' }
  };
  const selected = Object.hasOwn(profiles, id) ? id : 'impact';
  return Object.freeze({ id: selected, ...profiles[selected] });
}
