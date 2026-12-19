// The shape, headdress and surrounding elements are intentional choices for
// each original sculpture. Card names, language and hash codes play no role.
// Display eligibility is independent of the TCG list and current copy limits.
const designs = [
  ['spirit', 'dragon', [
    [5402805, 'vortex', '#363654', '#f37091', 'dark-magic', true, 'oni', 'horns', 'cyclone'],
    [5041348, 'torrent', '#563b90', '#f691d2', 'lightning', false, 'oni', 'spikes', 'coils'],
    [23935886, 'masters', '#e9bc59', '#fff5da', 'faith-light', true, 'sage', 'bun', 'twins'],
    [95004025, 'breeze', '#3c977e', '#dbff97', 'typhoon', false, 'oracle', 'leaves', 'fan'],
    [32519092, 'lotus', '#86533e', '#ffc893', 'impact', true, 'sage', 'beads', 'lotus'],
    [78917791, 'keeper', '#cc3d37', '#ffd164', 'dragon-flame', true, 'oracle', 'flames', 'beads'],
    [69248256, 'master', '#ede8d6', '#edaa4d', 'faith-light', false, 'sage', 'horns', 'sun'],
    [20001443, 'tide', '#2a69ae', '#62f6e4', 'water', false, 'oracle', 'pearl', 'tide'],
    [56495147, 'wind', '#3c977e', '#dbff97', 'typhoon', false, 'sage', 'leaves', 'cyclone'],
    [47710198, 'eclipse', '#952749', '#ff934b', 'dragon-flame', false, 'oni', 'antlers', 'sun'],
    [93490856, 'strategist', '#f48231', '#ffdb55', 'dragon-flame', false, 'sage', 'flames', 'fan'],
    [96633955, 'frost', '#579ed6', '#d2f8ff', 'water', false, 'sage', 'antlers', 'snow'],
    [9091064, 'ember', '#cc3d37', '#ffd164', 'dragon-flame', false, 'oni', 'flames', 'coils'],
    [20799347, 'princess', '#9d77bf', '#fdd3fe', 'cyber-beam', false, 'oracle', 'pearl', 'halo'],
    // Native catalogue only, outside this snapshot's TCG list.
    [43419178, 'flood', '#579ed6', '#d2f8ff', 'water', false, 'oracle', 'antlers', 'tide'],
    // Companion entry from the same native release.
    [38114652, 'sealing', '#2a69ae', '#62f6e4', 'water', false, 'sage', 'pearl', 'seals'],
  ]],
  ['warden', 'dragon', [
    [58984738, 'river', '#2a69ae', '#62f6e4', 'water', false, 'crest', 'fins', 'tide'],
    [94982447, 'saddle', '#86533e', '#ffc893', 'impact', false, 'crest', 'antlers', 'rider'],
    [22499034, 'flare', '#cc3d37', '#ffd164', 'dragon-flame', false, 'forge', 'flames', 'plumes'],
    [58205203, 'gust', '#3c977e', '#dbff97', 'typhoon', false, 'crest', 'leaves', 'plumes'],
    [21377582, 'day', '#ede8d6', '#edaa4d', 'faith-light', false, 'throne', 'crown', 'sun'],
    [12800564, 'dusk', '#363654', '#f37091', 'dark-magic', false, 'throne', 'crown', 'eclipse'],
    [57761191, 'bronze', '#e9bc59', '#fff5da', 'lightning', false, 'forge', 'spikes', 'halo'],
    [13408726, 'frostbound', '#579ed6', '#d2f8ff', 'water', false, 'forge', 'antlers', 'snow'],
    [69718652, 'bonded', '#ede8d6', '#edaa4d', 'faith-light', false, 'crest', 'horns', 'rider'],
    [9272381, 'diamond', '#c4dbf2', '#56d7fc', 'stardust', false, 'throne', 'star', 'crystal'],
    [74937659, 'sandstone', '#86533e', '#ffc893', 'impact', true, 'throne', 'fins', 'cave'],
    [85216896, 'conduit', '#3c977e', '#dbff97', 'stardust', true, 'forge', 'star', 'crystal'],
  ]],
  ['avian', 'dragon', [
    [84845628, 'duskbird', '#363654', '#f37091', 'dark-magic', false, 'owl', 'eclipse', 'ribbons'],
    [75083197, 'lark', '#3c977e', '#dbff97', 'typhoon', false, 'lark', 'leaves', 'stream'],
    [94160895, 'phoenix', '#16a396', '#f9d468', 'typhoon', false, 'phoenix', 'flames', 'ribbons'],
    [36898537, 'falcon', '#ede8d6', '#edaa4d', 'faith-light', false, 'hawk', 'sun', 'fan'],
    [72355272, 'sunbird', '#e9bc59', '#fff5da', 'faith-light', false, 'phoenix', 'sun', 'stream'],
    [27069566, 'dawnbird', '#cc3d37', '#ffd164', 'cyber-beam', false, 'phoenix', 'star', 'circuit'],
  ]],
  ['guardian', 'beast', [
    [25795273, 'hornhare', '#ede8d6', '#edaa4d', 'typhoon', false, 'hare', 'horn', 'leaves'],
    [76066541, 'diviner', '#86533e', '#ffc893', 'impact', false, 'fox', 'antlers', 'dowsing'],
    [52339733, 'blossom', '#3c977e', '#dbff97', 'faith-light', false, 'fox', 'leaves', 'bloom'],
    [18108166, 'shell', '#363654', '#f37091', 'dark-magic', false, 'turtle', 'fins', 'shell'],
    [63737050, 'wolf', '#c4dbf2', '#56d7fc', 'stardust', false, 'wolf', 'horns', 'clouds'],
    [30106950, 'lion', '#cc3d37', '#ffd164', 'dragon-flame', false, 'lion', 'flames', 'fire'],
    [49966326, 'kirin', '#3c977e', '#dbff97', 'cyber-beam', false, 'deer', 'antlers', 'circuit'],
    [90664857, 'tortoise', '#2a69ae', '#62f6e4', 'cyber-beam', false, 'turtle', 'pearl', 'circuit'],
    [95243515, 'tiger', '#f48231', '#ffdb55', 'cyber-beam', false, 'tiger', 'spikes', 'circuit'],
    [12571621, 'truth', '#e9bc59', '#fff5da', 'cyber-beam', false, 'deer', 'horn', 'circuit'],
    [21495657, 'treasure', '#16a396', '#f9d468', 'impact', false, 'lion', 'antlers', 'crystal'],
  ]],
  ['serpent', 'dragon', [
    [6728559, 'primal', '#363654', '#f37091', 'dark-magic', false, 'abyss', 'horns', 'triad'],
    [23288411, 'nexus', '#86533e', '#ffc893', 'impact', false, 'abyss', 'spikes', 'skulls'],
    [89189982, 'ancient', '#ede8d6', '#edaa4d', 'stardust', false, 'wyrm', 'spikes', 'plumes'],
    [45148985, 'executor', '#e9bc59', '#fff5da', 'faith-light', false, 'wyrm', 'star', 'halo'],
    [93713837, 'nocturne', '#563b90', '#f691d2', 'dark-magic', false, 'bat', 'horns', 'crescent'],
    [82566662, 'hunger', '#363654', '#f37091', 'dark-magic', true, 'abyss', 'antlers', 'jaws'],
    [38030232, 'lotuswheel', '#9d77bf', '#fdd3fe', 'faith-light', true, 'wyrm', 'pearl', 'lotus'],
    [88581108, 'calamities', '#952749', '#ff934b', 'dark-magic', false, 'abyss', 'crown', 'storm'],
    [70636044, 'finale', '#563b90', '#f691d2', 'dark-magic', false, 'bat', 'crown', 'eclipse'],
  ]],
  ['coffer', 'dragon', [
    [15936370, 'gems', '#9d77bf', '#fdd3fe', 'time-magic', false, 'case', 'gems', 'light'],
  ]]
];

const details = {};
export const wyrmGroups = designs.map(([name, family, rows]) => [
  'wyrm9-' + name, family, 'stardust',
  rows.map(([id, key, body, accent, effect, digital, ...features]) => {
    const anatomy = 'wyrm9-' + key;
    details[anatomy] = Object.freeze(features);
    return [id, anatomy, body, accent, effect, digital];
  })
]);
export const wyrmDetails = Object.freeze(details);
