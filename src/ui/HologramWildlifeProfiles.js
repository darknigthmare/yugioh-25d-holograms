import { bladeGroups } from './HologramWildlifeBladeProfiles.js';
import { arcanaGroups } from './HologramWildlifeArcanaProfiles.js';
import { guardGroups } from './HologramWildlifeGuardProfiles.js';
import { infernoGroups } from './HologramWildlifeInfernoProfiles.js';
import { abyssGroups } from './HologramWildlifeAbyssProfiles.js';
import { dracoGroups } from './HologramWildlifeDracoProfiles.js';
import { dawnGroups } from './HologramWildlifeDawnProfiles.js';
import { duskGroups } from './HologramWildlifeDuskProfiles.js';
import { cryptGroups } from './HologramWildlifeCryptProfiles.js';
import { clanGroups } from './HologramWildlifeClanProfiles.js';
import { psionGroups } from './HologramWildlifePsionProfiles.js';
import { turbineGroups } from './HologramWildlifeTurbineProfiles.js';
import { pistonGroups } from './HologramWildlifePistonProfiles.js';
import { engineGroups } from './HologramWildlifeEngineProfiles.js';
import { cragGroups } from './HologramWildlifeCragProfiles.js';
import { circuitGroups } from './HologramWildlifeCircuitProfiles.js';
import { aerieGroups } from './HologramWildlifeAerieProfiles.js';
import { emberGroups } from './HologramWildlifeEmberProfiles.js';
import { stormGroups } from './HologramWildlifeStormProfiles.js';
import { lagoonGroups } from './HologramWildlifeLagoonProfiles.js';
import { faunaGroups } from './HologramWildlifeFaunaProfiles.js';
import { mirageGroups } from './HologramWildlifeMirageProfiles.js';
import { scaleGroups } from './HologramWildlifeScaleProfiles.js';
import { swarmGroups } from './HologramWildlifeSwarmProfiles.js';
import { gardenGroups } from './HologramWildlifeGardenProfiles.js';
import { trenchGroups } from './HologramWildlifeTrenchProfiles.js';
import { wyrmGroups } from './HologramWildlifeWyrmProfiles.js';
import { coastGroups } from './HologramWildlifeCoastProfiles.js';
import { skyGroups } from './HologramWildlifeSkyProfiles.js';
import { mechaGroups } from './HologramWildlifeMechaProfiles.js';
import { groveGroups } from './HologramWildlifeGroveProfiles.js';
import { reefGroups } from './HologramWildlifeReefProfiles.js';
import { landGroups } from './HologramWildlifeLandProfiles.js';

// Per-print sculpt selections. Identifiers are canonical public passcodes,
// never dynamic card names, controller information or a random seed.
// A motif selects the anatomy and articulated features used by each builder.
// A reference path is present only for the 17 illustrations in the project.
const illustrated = new Set(['vanguard', 'armor', 'magi', 'rider', 'goblin']);
// Surfaces share the same material batches but skin and fur scatter the
// studio lights more broadly than the enamel and plates over them.
const surfaces = {
  gator: { bodyMetalness: .08, bodyRoughness: .56 },
  'armored-tiger': { bodyMetalness: .04, bodyRoughness: .68 },
  obsidian: { bodyMetalness: .18, bodyRoughness: .51 },
  'plated-gecko': { bodyMetalness: .08, bodyRoughness: .54 },
  'tide-jaws': { bodyMetalness: .28, bodyRoughness: .41, darkMetalness: .33 },
  imp: { bodyMetalness: .07, bodyRoughness: .56, darkMetalness: .04 }
};
// Shoulder height, head height, head width, forward stride and jaw excursion.
// The anchors travel with the profile so the loft and its rig share a hinge.
const stances = {
  silver:      [1.31, 2.05, .459, .19, .49],
  timber:      [1.19, 1.81, .428, .27, .42],
  watchdog:    [1.25, 1.93, .531, .08, .54],
  foxfire:     [1.06, 1.69, .391, .16, .34],
  lion:        [.672, 1.22, .533, .04, .18],
  'snow-tiger':[1.11, 1.68, .518, .28, .45],
  'blaze-tiger':[1.24, 1.87, .502, .23, .51],
  'rose-wolf': [1.21, 1.87, .434, .14, .38],
  leonine:     [1.36, 2.02, .574, .07, .53]
};
function predatorStance(motif) {
  const [shoulder, head, width, stride, gape] = stances[motif];
  return Object.freeze({ shoulder, head, width, stride, gape, hingeY: head - .155, hingeZ: .846 });
}
// Head height, centre depth, radius, shoulder height, chest width,
// wing reach, tip elevation and the amplitude of the downstroke.
const birds = {
  penguin:         [2.16, .206, .418, 1.53, .598, 1.46, .604, .53],
  hen:             [2.19, .439, .424, 1.61, .634, .911, -.52, .39],
  peacock:         [2.42, .239, .338, 1.64, .439, .868, -.59, .28],
  owl:             [2.26, .239, .613, 1.68, .662, 1.01, -.62, .46],
  crow:            [2.21, .449, .394, 1.74, .487, 1.52, .862, .52],
  crane:           [3.14, .383, .284, 1.97, .417, 1.54, .503, .4],
  falcon:          [2.29, .386, .428, 1.82, .548, 1.54, 1.09, .54],
  sunbird:         [2.31, .323, .383, 1.82, .457, 1.44, 1.53, .61],
  chick:           [1.66, .152, .577, 1.14, .561, .854, -.375, .34],
  duck:            [2.04, .511, .418, 1.39, .545, .977, -.41, .48],
  'mountain-hawk': [2.37, .366, .374, 1.87, .565, 1.52, .661, .56]
};
function birdPosture(motif) {
  const [head, depth, radius, shoulder, width, reach, rise, stroke] = birds[motif];
  return Object.freeze({ head, depth, radius, shoulder, width, reach, rise, stroke,
    root: width * .648, hingeY: head - .132, hingeZ: depth + radius * .792 });
}
const groups = [
  ...coastGroups, ...landGroups,
  ...skyGroups,
  ...mechaGroups,
  ...groveGroups, ...reefGroups,
  ...bladeGroups,
  ...arcanaGroups,
  ...guardGroups,
  ...infernoGroups,
  ...abyssGroups,
  ...dracoGroups,
  ...dawnGroups,
  ...duskGroups,
  ...cryptGroups,
  ...clanGroups,
  ...psionGroups,
  ...turbineGroups,
  ...pistonGroups,
  ...engineGroups,
  ...cragGroups,
  ...circuitGroups,
  ...aerieGroups,
  ...emberGroups,
  ...stormGroups,
  ...lagoonGroups,
  ...faunaGroups,
  ...mirageGroups,
  ...scaleGroups,
  ...swarmGroups,
  ...gardenGroups,
  ...trenchGroups,
  ...wyrmGroups,
  ['vanguard', 'warrior', 'blade', [
    [64428736, 'gator', '#77ac35', '#e93029'],
    [49791927, 'armored-tiger', '#e68d38', '#506eb5'],
    [14898066, 'obsidian', '#aa7837', '#19b6b7'],
    [43793530, 'plated-gecko', '#577c36', '#bfcade', 'pincer'],
    [81823360, 'tide-jaws', '#263f59', '#4aeaf4', 'water']
  ]],
  ['armor', 'warrior', 'blade', [
    [5405694, 'midnight', '#242057', '#e8dc66'],
    [48305365, 'gold', '#dca529', '#e13b51'],
    [44287299, 'crescent', '#19745e', '#8ab8ad'],
    [23115241, 'scarlet', '#bb2b35', '#f8c453'],
    [44430454, 'bronze', '#87532e', '#d59b5d']
  ]],
  ['magi', 'magician', 'dark-magic', [
    [94415058, 'stars', '#dbdcea', '#69ebe7', 'stardust'],
    [20409757, 'chrono', '#3c3545', '#e8b34d', 'time-magic'],
    [31924889, 'arcane', '#99b1eb', '#cca4ed']
  ]],
  ['mechanical', 'machine', 'cyber-beam', [
    [67922702, 'escort', '#546076', '#9eb2bc'],
    [98978921, 'web-robot', '#364980', '#67edff']
  ]],
  ['rider', 'warrior', 'blade', [[6368038, 'charger', '#1b678e', '#db2c4c']]],
  ['goblin', 'fiend', 'pincer', [[41392891, 'imp', '#32a477', '#e29bb4']]],
  ['stone', 'rock', 'impact', [
    [67284908, 'maze', '#655e78', '#cfcebb'],
    [102380, 'lava', '#623346', '#ff6324', 'dragon-flame'],
    [10262698, 'moai', '#727a87', '#7fcfbb'],
    [84285623, 'clay-idol', '#c65f40', '#e5ab70']
  ]],
  ['predator', 'beast', 'impact', [
    [90357090, 'silver', '#afcbe4', '#dff4fd'],
    [49417509, 'timber', '#6c6483', '#d99a50'],
    [57346400, 'watchdog', '#d49464', '#bd382c'],
    [88753985, 'foxfire', '#d5582f', '#ffc04f', 'dragon-flame'],
    [40200834, 'lion', '#f9b24f', '#9f472e'],
    [32269855, 'snow-tiger', '#cfe6ef', '#4871ad'],
    [66499018, 'blaze-tiger', '#ed7930', '#ffce48', 'dragon-flame'],
    [95952802, 'rose-wolf', '#4a8179', '#ee81aa'],
    [10538007, 'leonine', '#ac5946', '#e3a849']
  ]],
  ['mammal', 'beast', 'impact', [
    [42129512, 'koala', '#85839c', '#d5dff0'],
    [98818516, 'panda', '#e0e0d7', '#3bc689'],
    [97017120, 'rat', '#86648c', '#e48694'],
    [69380702, 'hare', '#f6e8d2', '#e28aa1'],
    [68353324, 'beaver', '#956245', '#f4ae5c'],
    [5220687, 'hamster', '#dfa45b', '#eecb8f'],
    [92729410, 'raccoon', '#836e71', '#89cc62'],
    [22567609, 'squirrel', '#9f5936', '#e39a5e'],
    [69937550, 'mammoth', '#905246', '#ebb239'],
    [66765023, 'elephant', '#8da1c8', '#c8eaf1'],
    [83464209, 'ram', '#d9cfee', '#c4a044']
  ]],
  ['bird', 'avian', 'impact', [
    [20624263, 'peacock', '#327c9d', '#5ae2b1'],
    [24508238, 'crow', '#302d52', '#9169d1', 'dark-magic'],
    [23927567, 'owl', '#975c53', '#f7cf69'],
    [84696266, 'duck', '#357c63', '#e9a23c'],
    [43694481, 'falcon', '#376392', '#96def5', 'water'],
    [30914564, 'crane', '#edeee2', '#c63c41', 'faith-light'],
    [46696593, 'sunbird', '#d6514a', '#ffbe46', 'dragon-flame'],
    [5628232, 'penguin', '#214984', '#ffb64a', 'water'],
    [76442347, 'chick', '#638699', '#ff9471', 'water'],
    [7805359, 'hen', '#efd6a7', '#dc3e35'],
    [85705804, 'mountain-hawk', '#8e5a3b', '#e1bc5d']
  ]],
  ['fish', 'aquatic', 'water', [
    [23771716, 'rainbow', '#6bc2b8', '#ffa46d'],
    [13429800, 'white-shark', '#648198', '#d0eeff'],
    [17201174, 'hammerhead', '#457ea2', '#7bdae2'],
    [98881700, 'quartz', '#7197d7', '#a1f7ff'],
    [64319467, 'twin-fin', '#6c6f99', '#6fdaca'],
    [70156946, 'lantern', '#445d84', '#90ffbc'],
    [88686573, 'angler', '#b35b56', '#f3d955'],
    [78060096, 'salmon', '#a14a5f', '#9bdd99'],
    [48882106, 'boxfish', '#edb632', '#3c638e'],
    [2843014, 'sunfish', '#7280bd', '#f9bc65'],
    [31987274, 'flying-fish', '#3688be', '#a6d7ff'],
    [18322364, 'whale', '#305484', '#94d1ef'],
    [46384403, 'manta', '#4e4983', '#a894f0'],
    [49930315, 'stingray', '#c0d4da', '#7cd8eb'],
    [37953640, 'eel', '#397875', '#c8d349']
  ]],
  ['pond', 'aquatic', 'water', [
    [12538374, 'tree-frog', '#77b965', '#faf5d4'],
    [9126351, 'dart-frog', '#d2583a', '#79bee2'],
    [56840658, 'poison-frog', '#4754a5', '#f6ba31'],
    [46239604, 'mirror-frog', '#548d9b', '#8de5ec'],
    [10456559, 'tadpole', '#5890a7', '#a7e7c5'],
    [4042268, 'island', '#4e9071', '#9ad481'],
    [64734090, 'gem-turtle', '#4aa8a4', '#cf87d0'],
    [91782219, 'crab-turtle', '#607680', '#dd6755', 'pincer']
  ]],
  ['insect', 'insect', 'pincer', [
    [58192742, 'grub', '#8ab554', '#f1bd5b'],
    [40240595, 'cocoon', '#c3ca9c', '#ffe990'],
    [14141448, 'moth', '#78568e', '#e28270'],
    [16984449, 'firewing', '#ec7339', '#fac243', 'dragon-flame'],
    [16366944, 'moonwing', '#6072bd', '#b8f2ea', 'stardust'],
    [42110434, 'leafwing', '#539765', '#ceda62'],
    [52584282, 'rhinoceros', '#34526c', '#d6b053'],
    [60802233, 'stag', '#794553', '#dd8b5e'],
    [87102774, 'ladybug', '#eda937', '#fff390'],
    [88979991, 'wasp', '#ffd148', '#87443b'],
    [86915847, 'bee', '#d99538', '#73b4e6'],
    [87340664, 'firefly', '#506da2', '#aff278', 'spark-bolt'],
    [70083723, 'dragonfly', '#1e8887', '#9de7da'],
    [58818411, 'mantis', '#4ba87c', '#fb99b7'],
    [26566878, 'scorpion', '#764573', '#e77650'],
    [80141480, 'spider', '#775543', '#d65538']
  ]],
  ['flower', 'beast', 'impact', [
    [79531196, 'crystal-rose', '#b94da1', '#f495da', 'stardust'],
    [12469386, 'wild-rose', '#b9375d', '#f78574'],
    [7478431, 'sunflower', '#faa339', '#ffe27b'],
    [70261145, 'tulip', '#ce4367', '#ffccb4'],
    [21347810, 'rainbow-flower', '#5dcfb9', '#ffb86d'],
    [5592689, 'lotus', '#c17bd5', '#f4d5f8'],
    [46571052, 'orchid', '#873777', '#ef8891'],
    [29942771, 'camellia', '#de5654', '#fad0b6'],
    [48686504, 'ember-flower', '#d8552c', '#ffb83f', 'dragon-flame'],
    [93553943, 'carnivore', '#c63752', '#83bf44', 'pincer'],
    [96622984, 'trap', '#87b935', '#dd4859', 'pincer']
  ]],
  ['garden', 'beast', 'impact', [
    [83011277, 'tomato', '#dc443d', '#84be4a'],
    [60668166, 'cherries', '#c6314f', '#92d85a'],
    [7304544, 'pineapple', '#df9937', '#74bc6b'],
    [55099248, 'strawberry', '#e44158', '#b5ea62'],
    [96653775, 'pumpkin', '#dd752e', '#f7a531'],
    [37349495, 'eggplant', '#804dab', '#97cf44'],
    [21051977, 'acorn', '#cc8234', '#885139'],
    [74983881, 'corn', '#e3ae4a', '#96cb5d'],
    [67441435, 'bulb', '#94daaf', '#e2f460', 'faith-light'],
    [27520594, 'seed', '#bb8554', '#a7d441'],
    [11747708, 'spore', '#d8bf9e', '#fee5ba'],
    [14181608, 'toadstool', '#eb5448', '#ffc89e'],
    [53293545, 'flame-grass', '#e46f29', '#ffce35', 'dragon-flame'],
    [20174189, 'bamboo', '#9eb947', '#e1d984'],
    [31615285, 'saguaro', '#4caf86', '#f68ba0'],
    [74440055, 'prickly-pear', '#79b353', '#d84b76']
  ]]
];

export const WILDLIFE_PROFILES = Object.freeze(Object.fromEntries(
  groups.flatMap(([group, family, attack, models]) => models.map(([id, motif, body, accent, effect, digital]) => [
    id, Object.freeze({
      id: 'nature-' + motif, family, anatomy: motif, wildlifeGroup: group, body, accent, eye: '#ffe586',
      attack: effect || attack,
      ...(group === 'predator' ? { stance: predatorStance(motif) } : {}),
      ...(group === 'bird' ? { flight: birdPosture(motif) } : {}),
      ...(illustrated.has(group) ? surfaces[motif] : {}),
      ...(id === 65170459 || digital ? { digital: true } : {}),
      ...(id === 98978921 ? { referenceArt: '/tokens/duel-cropped/98978921.jpg', digital: true } : {}),
      ...(id === 67922702 ? { referenceArt: '/tokens/generators/67922702.jpg' } : {}),
      ...(illustrated.has(group) ? { referenceArt: '/cards/cropped/' + id + '.jpg' } : {})
    })
  ]))
));
