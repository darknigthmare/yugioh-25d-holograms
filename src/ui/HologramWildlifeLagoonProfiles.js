// Aqua catalogue entries without supplied illustrations. Each row selects a
// sculpt, body plan, secondary feature and attack by canonical native code.
// Nothing here changes TCG eligibility, or depends on a localized name.
const studies = [
  ['lagoon10-shell', 'aquatic', [
    [11714098, 'ancientshell', '#c3dae0', '#f8be67', 'moss', 'temple', 'impact'],
    [9540040, 'cairn', '#7b768e', '#7fe2da', 'stone', 'cluster', 'impact'],
    [15820147, 'razorback', '#5b9479', '#e5c95f', 'spikes', 'beak', 'pincer'],
    [17441953, 'tanuki', '#885a42', '#cfc158', 'ringtail', 'mask', 'impact']
  ]],
  ['lagoon10-beast', 'beast', [
    [101402101, 'rimecow', '#e8e4ed', '#4dbac7', 'bovine', 'glacier', 'stardust'],
    [51083544, 'icetiger', '#6fc5dc', '#fed57b', 'saber', 'stripes', 'blade'],
    [43175027, 'blizzard', '#417da9', '#b8fff9', 'wolf', 'plumes', 'water'],
    [13510157, 'shardhound', '#9f7d56', '#ffff8d', 'dog', 'cluster', 'impact'],
    [28642461, 'nightpatrol', '#3f406f', '#9ef4f9', 'wolf', 'visor', 'cyber-beam'],
    [78402798, 'nocturne', '#2d966c', '#bcff62', 'lizard', 'crest', 'pincer'],
    [1151281, 'polar', '#2d6c9a', '#a7f1bc', 'bear', 'glacier', 'stardust'],
    [30464153, 'seataur', '#2668a6', '#eeae54', 'bull', 'shield', 'impact']
  ]],
  ['lagoon10-swimmer', 'aquatic', [
    [12436646, 'mesmer', '#4e94b4', '#fdd556', 'lure', 'hood', 'dark-magic'],
    [94022093, 'riptide', '#344472', '#ff776e', 'jaws', 'jagged', 'pincer'],
    [98456117, 'siphon', '#73b4ac', '#fbd6ad', 'siphon', 'bone', 'water'],
    [71203602, 'depths', '#47389b', '#75e0df', 'drake', 'mirror', 'dragon-burst'],
    [5600127, 'wyrmslime', '#9262be', '#6ed4eb', 'wyrm', 'limbs', 'dragon-burst'],
    [75180828, 'cetacean', '#256790', '#a7ebff', 'whale', 'armour', 'water'],
    [30373970, 'miasma', '#532c7a', '#b16bf0', 'drake', 'mist', 'dark-magic'],
    [58861941, 'gulper', '#5469ac', '#f3b962', 'jaws', 'bulb', 'pincer'],
    [86100785, 'fifthmoon', '#51828d', '#a0f27e', 'gulper', 'clock', 'time-magic']
  ]],
  ['lagoon10-pool', 'aquatic', [
    [24194033, 'miasmato', '#ad93b6', '#86e38a', 'frog', 'smog', 'dark-magic'],
    [2118022, 'agile', '#56b691', '#cff064', 'frog', 'frill', 'impact'],
    [48109103, 'kappa', '#5e7299', '#93e194', 'turtle', 'bowl', 'impact'],
    [101402085, 'prancer', '#84c363', '#f5ce71', 'frog', 'crown', 'water'],
    [71466592, 'ward', '#845b9f', '#e2b6f3', 'newt', 'stars', 'dark-magic'],
    [1357146, 'rebel', '#4a8f69', '#d6bf6c', 'toad', 'hat', 'blade'],
    [62671448, 'keeper', '#75a447', '#fdd589', 'toad', 'tadpoles', 'water'],
    [60589682, 'whiparms', '#4289ad', '#f0da90', 'newt', 'whips', 'impact'],
    [29692206, 'whiptails', '#32af8c', '#f0bf4e', 'newt', 'tails', 'water']
  ]],
  ['lagoon10-bell', 'aquatic', [
    [36904469, 'lurker', '#5b6fb1', '#d6a0d4', 'octopus', 'dark', 'water'],
    [101402086, 'inksage', '#416396', '#7dffe7', 'squid', 'wizard', 'dark-magic', true],
    [36151751, 'ammonite', '#b58262', '#f0d880', 'shell', 'helm', 'impact'],
    [45222299, 'tempest', '#316791', '#cd6bb5', 'squid', 'storm', 'typhoon'],
    [19959742, 'augur', '#6458b8', '#a8e5ce', 'shell', 'orbs', 'water'],
    [54207171, 'revenant', '#4a688d', '#ffc688', 'octopus', 'bone', 'dark-magic'],
    [84192580, 'swarm', '#e7b1da', '#a1fbee', 'jelly', 'children', 'water'],
    [46606977, 'parasol', '#b7466d', '#f2d785', 'jelly', 'canopy', 'typhoon'],
    [100458021, 'eclipse', '#5371b5', '#f1df81', 'squid', 'moon', 'moon']
  ]],
  ['lagoon10-fossil', 'aquatic', [
    [1295442, 'jadefan', '#278a8f', '#71ffe5', 'ray', 'rake', 'stardust'],
    [84103702, 'pincers', '#a54438', '#f4c983', 'crab', 'shell', 'pincer'],
    [7369217, 'lunarlouse', '#586287', '#b3d5ff', 'louse', 'moon', 'cyber-beam'],
    [87564935, 'sunlouse', '#b9693b', '#ffe575', 'louse', 'sun', 'cyber-beam'],
    [61307542, 'dinocarid', '#bd5c45', '#f6b565', 'shrimp', 'fins', 'pincer'],
    [36346532, 'horseshoe', '#74957b', '#bee56c', 'ray', 'mantle', 'pincer', true],
    [37649320, 'fiveeyes', '#c68949', '#f5c998', 'shrimp', 'snout', 'water'],
    [86304179, 'goldenprawn', '#e18e36', '#ffe489', 'prawn', 'coin', 'time-magic'],
    [10598400, 'crayfish', '#bb453a', '#8ae9df', 'cray', 'tail', 'pincer']
  ]],
  ['lagoon10-harbor', 'machine', [
    [40173854, 'amphibious', '#336782', '#90b4d2', 'hover', 'tracks', 'cyber-beam'],
    [17559367, 'bathysphere', '#38628d', '#e2ae42', 'suit', 'lamp', 'water'],
    [65892585, 'racer', '#d65252', '#f5d05d', 'chariot', 'wheels', 'impact'],
    [48739166, 'starark', '#2c5b88', '#97eafd', 'ark', 'fins', 'cyber-beam'],
    [2419596, 'reliquary', '#6c72bd', '#a0fff3', 'ark', 'dome', 'stardust'],
    [12744567, 'darkark', '#3c3458', '#b67ee4', 'ark', 'claws', 'dark-magic'],
    [70875686, 'cooker', '#d75639', '#fccd57', 'appliance', 'steam', 'dragon-flame', true],
    [44509529, 'washer', '#44aabc', '#f9d344', 'appliance', 'cloud', 'water'],
    [51534754, 'phantom', '#32667b', '#89e693', 'ship', 'skull', 'water']
  ]],
  ['lagoon10-fleet', 'aquatic', [
    [61027400, 'fishroe', '#e76537', '#ffcd75', 'roe', 'kite', 'dragon-flame'],
    [75215744, 'roecruiser', '#a44739', '#ffb14c', 'roe', 'deck', 'impact'],
    [24639891, 'vinegar', '#d9c9ae', '#f5db83', 'rice', 'sail', 'water'],
    [63748694, 'redvinegar', '#b44745', '#f9b064', 'crimson', 'twin', 'dragon-flame'],
    [78362751, 'whitebait', '#a9def5', '#d3f5ff', 'fry', 'flag', 'water'],
    [21293424, 'frycarrier', '#55839a', '#b7eaff', 'fry', 'runway', 'cyber-beam'],
    [42377643, 'urchin', '#f19e2d', '#f8d662', 'urchin', 'canopy', 'dragon-flame'],
    [94798725, 'flagship', '#b06d3a', '#ffca4f', 'urchin', 'tower', 'impact']
  ]],
  ['lagoon10-knight', 'warrior', [
    [18318842, 'tidesentry', '#2c6392', '#f5b654', 'shark', 'guard', 'water'],
    [88409165, 'reefbreaker', '#267e85', '#72ddd2', 'shark', 'lunge', 'blade'],
    [61374414, 'twincrest', '#416688', '#5ff8e9', 'shark', 'cross', 'cyber-beam'],
    [82498947, 'vigil', '#6393b1', '#cdfdff', 'glacier', 'guard', 'stardust'],
    [90311614, 'shadowfrost', '#3e4969', '#79cede', 'veil', 'crouch', 'blade'],
    [24326617, 'icevassal', '#6881b2', '#f6cd9c', 'glacier', 'salute', 'impact'],
    [67630394, 'lancer', '#363858', '#7cd5e0', 'shark', 'lance', 'blade'],
    [71616908, 'amethyst', '#7b519a', '#d6aeed', 'quartz', 'cross', 'stardust'],
    [13108445, 'aquamarine', '#239894', '#73fff7', 'crystal', 'lunge', 'water'],
    [45662855, 'iolite', '#5763a8', '#a3bcfa', 'quartz', 'salute', 'impact'],
    [27126980, 'sapphire', '#2a56a9', '#67dcff', 'crystal', 'guard', 'water'],
    [612115, 'netter', '#56817f', '#e1bf6d', 'crest', 'net', 'impact'],
    [54579801, 'gyojin', '#218b93', '#91f3a5', 'gills', 'strike', 'blade'],
    [99328137, 'frostguard', '#5696bf', '#a4eff7', 'crystal', 'strike', 'stardust'],
    [34876719, 'undertow', '#2a4e84', '#83ebff', 'shark', 'salute', 'water'],
    [71746462, 'tideclaw', '#388aa5', '#f66549', 'veil', 'claws', 'pincer'],
    [27527047, 'sentries', '#4d739e', '#aef3fb', 'veil', 'escort', 'water'],
    [85448931, 'seaguard', '#4d969f', '#ee9066', 'gills', 'lance', 'blade'],
    [21727231, 'undertaker', '#4d627e', '#eec560', 'crest', 'crescent', 'blade'],
    [43797906, 'diver', '#2679b4', '#e4bc50', 'crest', 'guard', 'water']
  ]],
  ['lagoon10-sages', 'spirit', [
    [24661486, 'icecharm', '#56a0c8', '#dfebff', 'frost', 'orb', 'stardust'],
    [23950192, 'cryomancer', '#497799', '#7ce7f3', 'frost', 'staff', 'water'],
    [11877465, 'mindwheel', '#68428c', '#a8edcc', 'hood', 'planets', 'dark-magic'],
    [39905966, 'sigil', '#326eb1', '#dda960', 'hood', 'tablet', 'water'],
    [37557626, 'rescuer', '#59a5b2', '#dbc4fa', 'hood', 'palm', 'water'],
    [93506862, 'vanity', '#822f69', '#ffba8e', 'crest', 'mirror', 'dark-magic'],
    [90365482, 'lordriver', '#264275', '#f6bf6a', 'crown', 'current', 'water'],
    [67466547, 'helmsman', '#378280', '#efc151', 'ears', 'wheel', 'water'],
    [54257392, 'winterstar', '#8f59ba', '#95ebff', 'ears', 'star', 'stardust'],
    [9396662, 'reflection', '#508bd2', '#eefaff', 'frost', 'mirror', 'stardust'],
    [4929256, 'rimeking', '#316b8e', '#d3f3ff', 'crown', 'duo', 'water'],
    [23689697, 'sovereign', '#325395', '#77d8ff', 'crown', 'trio', 'stardust'],
    [57707471, 'balance', '#4181b1', '#f6d586', 'veil', 'scales', 'faith-light'],
    [83682209, 'corsair', '#377c74', '#a1ffc1', 'pirate', 'lantern', 'dark-magic'],
    [50088247, 'elder', '#5277a0', '#bff8fb', 'veil', 'staff', 'water'],
    [39767432, 'crocodilian', '#328775', '#dbc263', 'snout', 'staff', 'water', true],
    [18710707, 'sovereignsea', '#295792', '#f5ce70', 'crown', 'wave', 'water'],
    [93343894, 'flood', '#2789ae', '#94ebff', 'hood', 'current', 'water'],
    [57511992, 'vessel', '#45709c', '#f79b8c', 'veil', 'flame', 'faith-light']
  ]],
  ['lagoon10-siren', 'aquatic', [
    [17080584, 'spring', '#436aa2', '#7decd9', 'plume', 'harp', 'water'],
    [22377815, 'alessa', '#8668b6', '#f1c75e', 'arc', 'orb', 'water'],
    [76372778, 'hex', '#494ea6', '#8ddef2', 'spines', 'mirror', 'dark-magic'],
    [20848593, 'icequills', '#65b3ce', '#d5fdff', 'spines', 'thorns', 'stardust'],
    [17214465, 'oceanmaiden', '#1e99a7', '#8feedf', 'arc', 'current', 'water'],
    [24435369, 'reefknight', '#446fa4', '#e5ce82', 'helmet', 'blades', 'blade'],
    [74298287, 'cradle', '#7d81c9', '#f2bdd9', 'pearl', 'horn', 'water'],
    [74371660, 'abysstrident', '#255b88', '#ecc371', 'helmet', 'fork', 'water'],
    [69293721, 'chime', '#4e9a98', '#cdffa4', 'pearl', 'harp', 'faith-light'],
    [96682430, 'hill', '#4170af', '#ebb95d', 'helmet', 'shield', 'water'],
    [23899727, 'starsinger', '#a8688e', '#ffe594', 'pearl', 'stars', 'stardust'],
    [71133680, 'nereid', '#237a96', '#7ef2e9', 'plume', 'fork', 'blade'],
    [28577986, 'oceanmist', '#3e73ad', '#64e6da', 'plume', 'current', 'water'],
    [22446869, 'archivist', '#357997', '#d6f190', 'spines', 'tablet', 'water'],
    [65570596, 'redreef', '#a9344a', '#ffe29f', 'arc', 'shell', 'blade'],
    [37961969, 'tearmist', '#556299', '#b985de', 'droplets', 'mirror', 'dark-magic'],
    [92731385, 'tearcrown', '#395180', '#95bfdb', 'droplets', 'crown', 'dark-magic'],
    [74078255, 'tearfish', '#5958a2', '#64d0e7', 'droplets', 'shoal', 'water'],
    [84330567, 'tearqueen', '#267087', '#97f5ff', 'droplets', 'shield', 'stardust'],
    [572850, 'tearsong', '#794467', '#e2b3f8', 'droplets', 'harp', 'dark-magic'],
    [65458948, 'pearlwave', '#f07c64', '#aaeede', 'pearl', 'shell', 'water']
  ]],
  ['lagoon10-spirit', 'spirit', [
    [40916023, 'spray', '#477ba9', '#99edff', 'cascade', 'ring', 'water'],
    [81563416, 'font', '#588bcb', '#ddedff', 'spring', 'wings', 'faith-light'],
    [4904812, 'relay', '#3976b5', '#f4df9a', 'cascade', 'rotor', 'cyber-beam'],
    [10736540, 'stillwater', '#496ea2', '#ebd273', 'lilies', 'sword', 'faith-light'],
    [58538870, 'crowd', '#788eb1', '#eeb778', 'crowd', 'hands', 'impact'],
    [34568783, 'circuit', '#398f9e', '#9cf7f4', 'arc', 'rotor', 'cyber-beam'],
    [98898173, 'melt', '#8c3938', '#f47f73', 'pool', 'smoke', 'dark-magic'],
    [3912064, 'mercury', '#73899c', '#f4d1a2', 'arc', 'planets', 'stardust'],
    [3732747, 'fog', '#819eb4', '#ddf3fe', 'pool', 'mist', 'water'],
    [55014050, 'iceburst', '#5ab0b9', '#e5ffff', 'cascade', 'ice', 'stardust'],
    [2483611, 'pitcher', '#306ca3', '#d9ab66', 'pool', 'jar', 'dragon-burst'],
    [66836598, 'whisper', '#6e85cd', '#b1f2e3', 'spring', 'serpent', 'dragon-burst']
  ]],
  ['lagoon10-jade', 'spirit', [
    [82777208, 'fern', '#469f98', '#d5fee1', 'fan', 'leaves', 'water'],
    [39354437, 'prism', '#37aaae', '#9cf4e4', 'tiara', 'ice', 'stardust'],
    [86682165, 'cenote', '#317b8e', '#b3fff1', 'tiara', 'wings', 'stardust'],
    [3355732, 'talljade', '#137a65', '#e6fb8f', 'fan', 'ring', 'water'],
    [18494511, 'highjade', '#209b8e', '#8debf1', 'tiara', 'arc', 'water'],
    [28762303, 'nectar', '#55a692', '#e6ffd0', 'flower', 'spring', 'faith-light'],
    [55151012, 'tremor', '#3a748e', '#b8ffd9', 'flower', 'ice', 'water']
  ]],
  ['lagoon10-relic', 'spirit', [
    [10963799, 'torrent', '#37748e', '#7fdffc', 'idol', 'waterfall', 'water'],
    [86999951, 'godstone', '#b8aa64', '#e7ffff', 'gem', 'wings', 'stardust'],
    [59504256, 'divine', '#7481b4', '#f9dfa5', 'gem', 'arc', 'faith-light'],
    [87498729, 'fall', '#567991', '#9ffeff', 'gem', 'shards', 'water'],
    [13289758, 'current', '#4772ac', '#aaddfb', 'spiral', 'rain', 'water'],
    [97783338, 'stormgate', '#346cb0', '#f5d264', 'gate', 'lightning', 'lightning'],
    [46718686, 'acidstar', '#b44a58', '#cded4b', 'star', 'acid', 'pincer'],
    [95929069, 'fist', '#92d8ee', '#d9f7ff', 'hand', 'ice', 'stardust'],
    [31692182, 'barrier', '#385275', '#59cfda', 'shield', 'core', 'cyber-beam'],
    [39341885, 'zephyr', '#4aaf90', '#aaffff', 'spiral', 'crest', 'typhoon', true],
    [53927851, 'twister', '#338e68', '#e8ff94', 'spiral', 'lightning', 'typhoon'],
    [24892828, 'rekindle', '#e06441', '#ffcb68', 'gem', 'flame', 'dragon-flame'],
    [98434877, 'torrentidol', '#366da1', '#8fd2fa', 'idol', 'storm', 'water'],
    [50281477, 'shadow', '#46325d', '#b785db', 'gem', 'mist', 'dark-magic'],
    [87676171, 'summit', '#9b7c55', '#f4fcef', 'gem', 'halo', 'faith-light'],
    [18865703, 'aegis', '#885b44', '#fbd752', 'shield', 'star', 'impact']
  ]],
  ['lagoon10-ogre', 'aquatic', [
    [57272170, 'soulbeast', '#392d61', '#b36cdb', 'horns', 'vortex', 'dark-magic'],
    [21496848, 'tetra', '#38627c', '#e6ca6b', 'helm', 'four', 'impact'],
    [66729231, 'giga', '#3f5d86', '#67ebfd', 'helm', 'orb', 'water']
  ]],
  ['lagoon10-birds', 'avian', [
    [60161788, 'snowbird', '#7d9eca', '#f9fefe', 'sparrow', 'ice', 'water'],
    [29834183, 'soarer', '#638979', '#85dbce', 'eagle', 'drips', 'water'],
    [66749546, 'halcyon', '#2b99a1', '#f49554', 'kingfisher', 'crest', 'stardust'],
    [86111442, 'stoneowl', '#458c77', '#c6e879', 'owl', 'gem', 'stardust']
  ]]
];

export const lagoonForms = new Map();
export const lagoonGroups = studies.map(([key, family, entries]) => [
  key, family, 'water', entries.map(([id, motif, body, accent, shape, feature, attack, digital]) => {
    const anatomy = 'lagoon10-' + motif;
    lagoonForms.set(anatomy, Object.freeze({ shape, feature }));
    return [id, anatomy, body, accent, attack, digital];
  })
]);
