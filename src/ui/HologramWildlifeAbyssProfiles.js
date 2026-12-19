// Original silhouettes based on public names and catalogue descriptions.
// The form, headdress and accessory drive geometry independently of colours.
// Keep the optional last flag exclusive to Link monsters.
const abyss = [
  ['angel', [
    [22850702, 'horn', 'sword', '#97a8c7', '#74dfff', 'blade'],
    [30432463, 'ears', 'chimes', '#d39a31', '#ffe775', 'spell-rune'],
    [12235475, 'hood', 'mantle', '#b3a9a2', '#7affdc', 'impact'],
    [47395382, 'helm', 'storm', '#d39a31', '#ffe775', 'lightning'],
    [32991300, 'visor', 'gears', '#97a8c7', '#74dfff', 'time-magic', true],
    [33166263, 'split', 'orbit', '#97a8c7', '#74dfff', 'stardust'],
    [49922726, 'crest', 'bow', '#a65d3a', '#ffe580', 'blade'],
    [15792576, 'mask', 'chains', '#418678', '#baff90', 'trap-rune'],
    [48453776, 'void', 'wings', '#774cac', '#f896fa', 'typhoon'],
    [47172959, 'split', 'shield', '#af5c85', '#ffbfc7', 'shield'],
    [2815176, 'ram', 'chimes', '#97a8c7', '#74dfff', 'spell-rune', true]
  ]],
  ['bard', [
    [44179224, 'mask', 'curtain', '#902741', '#ff7785', 'dark-magic'],
    [2368215, 'lens', 'wand', '#418678', '#baff90', 'spell-rune', true],
    [47404795, 'hat', 'scroll', '#613692', '#cb93ff', 'search', true],
    [39024589, 'scarf', 'cape', '#a65d3a', '#ffe580', 'impact'],
    [15141103, 'ears', 'staff', '#434b94', '#81bffe', 'impact'],
    [12375297, 'flame', 'chimes', '#fe7f2d', '#b8ff51', 'spell-rune'],
    [10266279, 'hood', 'chimes', '#613692', '#cb93ff', 'spell-rune'],
    [5914858, 'flame', 'fork', '#e24a22', '#ffd32a', 'spark-bolt'],
    [15665977, 'lens', 'disk', '#596281', '#9bfbff', 'mirror-force'],
    [3287359, 'hat', 'sparks', '#a65d3a', '#ffe580', 'spark-bolt', true],
    [21949879, 'hat', 'mantle', '#a65d3a', '#ffe580', 'impact'],
    [36304921, 'hat', 'cape', '#363153', '#ff4c64', 'impact']
  ]],
  ['bat', [
    [47728740, 'ram', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [30757396, 'skull', 'tears', '#902741', '#ff7785', 'water'],
    [8372133, 'fang', 'flame', '#902741', '#ff7785', 'dragon-flame'],
    [15303296, 'mask', 'statue', '#596281', '#9bfbff', 'dark-magic'],
    [42647539, 'bell', 'cape', '#774cac', '#f896fa', 'impact'],
    [24611934, 'horn', 'claws', '#434b94', '#81bffe', 'pincer'],
    [47556396, 'eye', 'crystal', '#613692', '#cb93ff', 'shatter']
  ]],
  ['bear', [
    [6840573, 'fang', 'wings', '#418678', '#baff90', 'typhoon'],
    [20560620, 'ears', 'pack', '#a65d3a', '#ffe580', 'impact']
  ]],
  ['beast', [
    [49565413, 'split', 'wings', '#613692', '#cb93ff', 'typhoon'],
    [16209941, 'fang', 'spikes', '#418678', '#baff90', 'pincer'],
    [359563, 'void', 'eyes', '#434b94', '#81bffe', 'dark-hole']
  ]],
  ['boomerang', [
    [30325729, 'skull', 'fire', '#e24a22', '#ffd32a', 'dragon-flame']
  ]],
  ['brain', [
    [42431843, 'halo', 'wings', '#af5c85', '#ffbfc7', 'typhoon'],
    [40267580, 'fang', 'claws', '#972584', '#ffb066', 'pincer'],
    [28725004, 'eye', 'coils', '#af5c85', '#ffbfc7', 'lightning']
  ]],
  ['brute', [
    [1966438, 'horn', 'chains', '#902741', '#ff7785', 'trap-rune'],
    [13744068, 'skull', 'spikes', '#774cac', '#f896fa', 'impact'],
    [11685347, 'flame', 'fire', '#b74b38', '#ffb344', 'dragon-flame'],
    [25784595, 'skull', 'ribs', '#c59866', '#ffe1a0', 'impact'],
    [23118924, 'split', 'flame', '#418678', '#baff90', 'dragon-flame'],
    [36584821, 'tusk', 'claws', '#e24a22', '#ffd32a', 'pincer'],
    [8794435, 'horn', 'cape', '#a65d3a', '#ffe580', 'impact'],
    [48948935, 'mask', 'chains', '#596281', '#9bfbff', 'trap-rune'],
    [4335645, 'void', 'spikes', '#596281', '#9bfbff', 'dark-hole'],
    [18842395, 'visor', 'rays', '#97a8c7', '#74dfff', 'stardust'],
    [39357122, 'skull', 'storm', '#902741', '#ff7785', 'lightning'],
    [32240937, 'fang', 'furnace', '#902741', '#ff7785', 'dragon-flame'],
    [21419436, 'helm', 'chains', '#b74b38', '#ffb344', 'trap-rune', true],
    [43014054, 'ram', 'swords', '#902741', '#ff7785', 'blade'],
    [24311372, 'crest', 'plates', '#418678', '#baff90', 'impact']
  ]],
  ['bug', [
    [23915499, 'visor', 'crystal', '#596281', '#9bfbff', 'shatter'],
    [21281085, 'crown', 'wings', '#d39a31', '#ffe775', 'typhoon'],
    [26034577, 'lens', 'furnace', '#a65d3a', '#ffe580', 'dragon-flame'],
    [10666000, 'helm', 'crown', '#d39a31', '#ffe775', 'pincer'],
    [26722601, 'mask', 'shield', '#596281', '#9bfbff', 'shield'],
    [37926346, 'fang', 'spikes', '#418678', '#baff90', 'pincer']
  ]],
  ['bull', [
    [45955628, 'tusk', 'chains', '#8d5145', '#f6b266', 'trap-rune'],
    [19808608, 'ram', 'wings', '#774cac', '#f896fa', 'typhoon'],
    [48649353, 'tusk', 'jar', '#b74b38', '#ffb344', 'pincer']
  ]],
  ['candles', [
    [37629703, 'flame', 'chains', '#d39a31', '#ffe775', 'trap-rune']
  ]],
  ['castle', [
    [62121, 'void', 'eyes', '#363153', '#ff4c64', 'shield']
  ]],
  ['chef', [
    [29251488, 'chef', 'spoon', '#b3a9a2', '#7affdc', 'impact']
  ]],
  ['chest', [
    [25655502, 'bell', 'twins', '#972584', '#ffb066', 'impact'],
    [32146097, 'void', 'gears', '#902741', '#ff7785', 'time-magic'],
    [1102515, 'fang', 'coins', '#8d5145', '#f6b266', 'search'],
    [8915275, 'horn', 'traps', '#596281', '#9bfbff', 'pincer'],
    [13723605, 'fang', 'tongue', '#a65d3a', '#ffe580', 'pincer']
  ]],
  ['clock', [
    [2511, 'beak', 'pendulum', '#a65d3a', '#ffe580', 'time-magic']
  ]],
  ['crow', [
    [47217354, 'beak', 'halo', '#97a8c7', '#74dfff', 'faith-light'],
    [18988396, 'star', 'moon', '#97a8c7', '#74dfff', 'moon'],
    [34334692, 'hood', 'rune', '#363153', '#ff4c64', 'dark-magic'],
    [3078576, 'beak', 'gale', '#363153', '#ff4c64', 'heavy-storm']
  ]],
  ['crystal', [
    [40196604, 'void', 'rays', '#7abddf', '#f2ffff', 'stardust'],
    [24158464, 'fang', 'claws', '#613692', '#cb93ff', 'pincer'],
    [11375683, 'eye', 'twins', '#434b94', '#81bffe', 'shatter']
  ]],
  ['cube', [
    [30270176, 'crest', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [42421606, 'bell', 'spiral', '#774cac', '#f896fa', 'dark-hole'],
    [15610297, 'eye', 'spikes', '#418678', '#baff90', 'cyber-beam']
  ]],
  ['diva', [
    [24907044, 'coil', 'rose', '#af5c85', '#ffbfc7', 'faith-light'],
    [7279373, 'star', 'orbit', '#7abddf', '#f2ffff', 'stardust'],
    [14504454, 'bow', 'tears', '#af5c85', '#ffbfc7', 'water'],
    [14509651, 'void', 'doll', '#434b94', '#81bffe', 'dark-hole'],
    [12822541, 'horn', 'clock', '#613692', '#cb93ff', 'time-magic'],
    [31829185, 'split', 'doll', '#596281', '#9bfbff', 'impact'],
    [23151193, 'split', 'flame', '#902741', '#ff7785', 'dragon-flame'],
    [46640168, 'halo', 'tears', '#902741', '#ff7785', 'water'],
    [28803166, 'hood', 'tears', '#902741', '#ff7785', 'water'],
    [23898021, 'horn', 'rose', '#972584', '#ffb066', 'faith-light'],
    [48596760, 'moon', 'stars', '#7595bb', '#c6ffff', 'stardust'],
    [31629407, 'hat', 'flame', '#b74b38', '#ffb344', 'dragon-flame'],
    [25643346, 'ears', 'rose', '#613692', '#cb93ff', 'faith-light'],
    [18551923, 'snakes', 'pearl', '#418678', '#baff90', 'dark-magic'],
    [29280200, 'lens', 'hearts', '#af5c85', '#ffbfc7', 'faith-light']
  ]],
  ['djinn', [
    [33145233, 'tusk', 'hammer', '#596281', '#9bfbff', 'shatter'],
    [30492798, 'hood', 'scroll', '#613692', '#cb93ff', 'search'],
    [34358408, 'crown', 'scepter', '#d39a31', '#ffe775', 'dark-magic'],
    [4141820, 'lens', 'pearl', '#25768c', '#7affbd', 'dark-magic'],
    [8903700, 'horn', 'chains', '#972584', '#ffb066', 'trap-rune'],
    [19012345, 'hood', 'gale', '#a65d3a', '#ffe580', 'heavy-storm'],
    [35984222, 'ram', 'crown', '#d39a31', '#ffe775', 'dark-magic'],
    [25341652, 'hat', 'wand', '#972584', '#ffb066', 'spell-rune'],
    [26563200, 'scarf', 'lute', '#418678', '#baff90', 'spell-rune'],
    [3790062, 'visor', 'spikes', '#596281', '#9bfbff', 'dark-magic'],
    [49195710, 'helm', 'crown', '#902741', '#ff7785', 'dark-magic']
  ]],
  ['doll', [
    [17597059, 'visor', 'cables', '#97a8c7', '#74dfff', 'spark-bolt'],
    [34566435, 'stitch', 'saw', '#97a8c7', '#74dfff', 'blade'],
    [48468330, 'ears', 'ghosts', '#902741', '#ff7785', 'revival']
  ]],
  ['dragon', [
    [45593826, 'ram', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [5267507, 'flame', 'lines', '#902741', '#ff7785', 'cyber-beam'],
    [34230233, 'horn', 'wings', '#434b94', '#81bffe', 'typhoon'],
    [39552584, 'crown', 'storm', '#774cac', '#f896fa', 'lightning'],
    [14799437, 'visor', 'furnace', '#e24a22', '#ffd32a', 'dragon-flame'],
    [35330871, 'skull', 'tide', '#434b94', '#81bffe', 'torrential-tribute'],
    [6855503, 'mask', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [4779091, 'split', 'eyes', '#613692', '#cb93ff', 'dragon-burst']
  ]],
  ['egg', [
    [11793047, 'eyes', 'snakes', '#418678', '#baff90', 'impact']
  ]],
  ['eye', [
    [16768387, 'horn', 'orbit', '#434b94', '#81bffe', 'stardust'],
    [23032273, 'ears', 'rays', '#434b94', '#81bffe', 'stardust'],
    [3064783, 'halo', 'rays', '#97a8c7', '#74dfff', 'stardust'],
    [8944575, 'fang', 'claws', '#613692', '#cb93ff', 'pincer']
  ]],
  ['fluff', [
    [595626, 'ears', 'ankh', '#a65d3a', '#ffe580', 'impact'],
    [1035143, 'void', 'moon', '#363153', '#ff4c64', 'moon'],
    [46789706, 'flame', 'bomb', '#e24a22', '#ffd32a', 'shatter'],
    [46261704, 'star', 'orbit', '#434b94', '#81bffe', 'stardust'],
    [44632120, 'bow', 'pearl', '#902741', '#ff7785', 'dark-magic'],
    [16404809, 'scarf', 'coins', '#8d5145', '#f6b266', 'search'],
    [34419588, 'fang', 'sparks', '#774cac', '#f896fa', 'spark-bolt'],
    [7021574, 'ears', 'stars', '#418678', '#baff90', 'stardust'],
    [35112613, 'lens', 'rays', '#d39a31', '#ffe775', 'stardust'],
    [31699677, 'hat', 'wand', '#774cac', '#f896fa', 'spell-rune'],
    [14965712, 'ears', 'pack', '#a65d3a', '#ffe580', 'impact'],
    [19050066, 'bell', 'fan', '#a65d3a', '#ffe580', 'feather-duster'],
    [2830693, 'star', 'rainbow', '#d39a31', '#ffe775', 'stardust'],
    [17238333, 'fang', 'ghosts', '#7595bb', '#c6ffff', 'revival']
  ]],
  ['gate', [
    [22211622, 'halo', 'orbit', '#d39a31', '#ffe775', 'stardust']
  ]],
  ['goblin', [
    [41224658, 'ears', 'coins', '#418678', '#baff90', 'search'],
    [42541548, 'scarf', 'whistle', '#418678', '#baff90', 'impact'],
    [8690387, 'mask', 'lines', '#613692', '#cb93ff', 'cyber-beam'],
    [46833854, 'hat', 'lamp', '#418678', '#baff90', 'search'],
    [12057781, 'hat', 'brush', '#418678', '#baff90', 'search'],
    [18590133, 'crown', 'mantle', '#418678', '#baff90', 'impact'],
    [425934, 'tusk', 'coins', '#a65d3a', '#ffe580', 'search'],
    [39064822, 'horn', 'gears', '#418678', '#baff90', 'time-magic', true],
    [17943271, 'skull', 'ribs', '#b3a9a2', '#7affdc', 'impact'],
    [12152769, 'lens', 'pack', '#418678', '#baff90', 'mirror-force'],
    [19086954, 'scarf', 'twins', '#418678', '#baff90', 'impact'],
    [43534808, 'lens', 'coins', '#a65d3a', '#ffe580', 'search'],
    [31374201, 'beard', 'anchor', '#25768c', '#7affbd', 'impact']
  ]],
  ['golem', [
    [17313545, 'brain', 'collar', '#596281', '#9bfbff', 'impact'],
    [46593546, 'crown', 'gears', '#596281', '#9bfbff', 'time-magic'],
    [6083904, 'flame', 'void', '#e24a22', '#ffd32a', 'dark-hole'],
    [46263076, 'void', 'lines', '#434b94', '#81bffe', 'cyber-beam'],
    [21947653, 'visor', 'storm', '#97a8c7', '#74dfff', 'lightning'],
    [11464648, 'helm', 'swords', '#d39a31', '#ffe775', 'blade'],
    [28968609, 'lens', 'scrap', '#a65d3a', '#ffe580', 'mirror-force'],
    [26913989, 'void', 'gears', '#596281', '#9bfbff', 'time-magic'],
    [20563387, 'horn', 'spikes', '#902741', '#ff7785', 'impact'],
    [45815891, 'skull', 'scrap', '#a65d3a', '#ffe580', 'impact'],
    [24413299, 'ram', 'orbit', '#613692', '#cb93ff', 'stardust']
  ]],
  ['gryphon', [
    [28406301, 'beak', 'compass', '#a65d3a', '#ffe580', 'impact'],
    [44094981, 'mask', 'lines', '#a65d3a', '#ffe580', 'cyber-beam']
  ]],
  ['guard', [
    [38331244, 'crest', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [48675364, 'helm', 'cape', '#596281', '#9bfbff', 'impact'],
    [33731070, 'tusk', 'spear', '#c59866', '#ffe1a0', 'blade'],
    [4694209, 'mask', 'cards', '#418678', '#baff90', 'spell-rune'],
    [987311, 'crest', 'gale', '#25768c', '#7affbd', 'heavy-storm'],
    [19322865, 'mask', 'lines', '#434b94', '#81bffe', 'cyber-beam'],
    [37955049, 'helm', 'sword', '#902741', '#ff7785', 'blade'],
    [11448373, 'skull', 'shield', '#b3a9a2', '#7affdc', 'shield'],
    [17502671, 'scarf', 'sword', '#596281', '#9bfbff', 'blade'],
    [48745395, 'horn', 'castle', '#434b94', '#81bffe', 'shield'],
    [43227, 'visor', 'sparks', '#d39a31', '#ffe775', 'spark-bolt'],
    [6133894, 'crown', 'wings', '#418678', '#baff90', 'typhoon'],
    [46820049, 'ram', 'mantle', '#902741', '#ff7785', 'impact'],
    [24221739, 'halo', 'shield', '#c59866', '#ffe1a0', 'shield'],
    [27383719, 'lens', 'disk', '#97a8c7', '#74dfff', 'mirror-force'],
    [32619583, 'horn', 'swords', '#97a8c7', '#74dfff', 'blade'],
    [22617205, 'star', 'crystal', '#97a8c7', '#74dfff', 'shatter']
  ]],
  ['hands', [
    [43730887, 'eye', 'chains', '#613692', '#cb93ff', 'trap-rune']
  ]],
  ['heart', [
    [23998625, 'void', 'lines', '#434b94', '#81bffe', 'cyber-beam']
  ]],
  ['hero', [
    [13650422, 'crest', 'wings', '#d39a31', '#ffe775', 'typhoon'],
    [22160245, 'flame', 'wings', '#e24a22', '#ffd32a', 'typhoon'],
    [13708888, 'crown', 'mantle', '#363153', '#ff4c64', 'impact'],
    [45659520, 'skull', 'ghosts', '#613692', '#cb93ff', 'revival'],
    [3598351, 'lens', 'bubbles', '#25768c', '#7affbd', 'water'],
    [35095329, 'fang', 'claws', '#902741', '#ff7785', 'pincer'],
    [13293158, 'horn', 'gale', '#a65d3a', '#ffe580', 'heavy-storm'],
    [12958919, 'hood', 'sparks', '#596281', '#9bfbff', 'spark-bolt'],
    [19324993, 'visor', 'wings', '#97a8c7', '#74dfff', 'typhoon', true]
  ]],
  ['horse', [
    [38342335, 'horn', 'gears', '#97a8c7', '#74dfff', 'time-magic', true],
    [14886469, 'flame', 'fire', '#e24a22', '#ffd32a', 'dragon-flame']
  ]],
  ['hound', [
    [9342162, 'ram', 'fire', '#8d5145', '#f6b266', 'dragon-flame'],
    [27439792, 'horn', 'rune', '#434b94', '#81bffe', 'dark-magic'],
    [32349062, 'visor', 'compass', '#596281', '#9bfbff', 'cyber-beam'],
    [49633574, 'ears', 'halo', '#97a8c7', '#74dfff', 'faith-light'],
    [31759689, 'mask', 'lines', '#596281', '#9bfbff', 'cyber-beam'],
    [41165831, 'crest', 'chains', '#e24a22', '#ffd32a', 'trap-rune']
  ]],
  ['hydra', [
    [43378048, 'ram', 'orbit', '#902741', '#ff7785', 'stardust'],
    [39153655, 'fang', 'chains', '#902741', '#ff7785', 'trap-rune'],
    [32344688, 'horn', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [6330307, 'helm', 'spikes', '#d39a31', '#ffe775', 'dragon-burst'],
    [7894706, 'split', 'storm', '#434b94', '#81bffe', 'lightning'],
    [31764700, 'eyes', 'wings', '#774cac', '#f896fa', 'typhoon']
  ]],
  ['idol', [
    [13676474, 'mask', 'fire', '#a65d3a', '#ffe580', 'dragon-flame'],
    [32446630, 'eye', 'thread', '#972584', '#ffb066', 'impact']
  ]],
  ['imp', [
    [43739056, 'tusk', 'fan', '#97a8c7', '#74dfff', 'feather-duster'],
    [47695416, 'flame', 'candle', '#e24a22', '#ffd32a', 'dragon-flame'],
    [12527118, 'fang', 'moon', '#434b94', '#81bffe', 'moon'],
    [13764881, 'helm', 'chains', '#d39a31', '#ffe775', 'trap-rune'],
    [41218256, 'fang', 'claws', '#972584', '#ffb066', 'pincer'],
    [5780210, 'halo', 'fork', '#7abddf', '#f2ffff', 'spark-bolt'],
    [34761841, 'flame', 'fork', '#902741', '#ff7785', 'spark-bolt'],
    [46533533, 'star', 'halo', '#af5c85', '#ffbfc7', 'faith-light'],
    [46939151, 'void', 'lantern', '#25768c', '#7affbd', 'search'],
    [8316661, 'bow', 'fan', '#418678', '#baff90', 'feather-duster'],
    [13708425, 'flame', 'chimes', '#e24a22', '#ffd32a', 'spell-rune'],
    [40583194, 'lens', 'fork', '#247f91', '#6afaf2', 'spark-bolt'],
    [20541432, 'ears', 'keys', '#d39a31', '#ffe775', 'search'],
    [16475472, 'horn', 'wings', '#774cac', '#f896fa', 'typhoon'],
    [35307484, 'chef', 'spoon', '#97a8c7', '#74dfff', 'dark-magic'],
    [40159926, 'mask', 'mirror', '#7595bb', '#c6ffff', 'mirror-force'],
    [40975574, 'horn', 'fork', '#902741', '#ff7785', 'spark-bolt'],
    [734741, 'ram', 'fire', '#b74b38', '#ffb344', 'dragon-flame']
  ]],
  ['jester', [
    [15308295, 'bell', 'cards', '#972584', '#ffb066', 'spell-rune'],
    [25629622, 'star', 'moon', '#d39a31', '#ffe775', 'moon'],
    [47060154, 'hat', 'cards', '#972584', '#ffb066', 'spell-rune'],
    [49820233, 'skull', 'sparks', '#613692', '#cb93ff', 'spark-bolt'],
    [41442341, 'mask', 'doll', '#972584', '#ffb066', 'dark-magic'],
    [19743887, 'visor', 'pearl', '#25768c', '#7affbd', 'dark-magic']
  ]],
  ['knight', [
    [14430063, 'visor', 'shield', '#97a8c7', '#74dfff', 'shield'],
    [49881766, 'skull', 'sword', '#613692', '#cb93ff', 'blade'],
    [19000848, 'halo', 'dawn', '#d39a31', '#ffe775', 'stardust'],
    [34966096, 'split', 'spear', '#97a8c7', '#74dfff', 'blade'],
    [17979378, 'crest', 'shield', '#97a8c7', '#74dfff', 'shield'],
    [12817939, 'fang', 'spikes', '#a65d3a', '#ffe580', 'pincer'],
    [46772449, 'lens', 'wings', '#97a8c7', '#74dfff', 'typhoon'],
    [44330098, 'mane', 'sword', '#596281', '#9bfbff', 'blade'],
    [5434080, 'void', 'lantern', '#596281', '#9bfbff', 'search'],
    [42198835, 'horn', 'chains', '#a65d3a', '#ffe580', 'trap-rune'],
    [38904695, 'skull', 'storm', '#902741', '#ff7785', 'lightning'],
    [45409943, 'moon', 'wings', '#434b94', '#81bffe', 'typhoon'],
    [37678339, 'split', 'mirror', '#97a8c7', '#74dfff', 'mirror-force'],
    [20939559, 'mask', 'blades', '#363153', '#ff4c64', 'blade'],
    [15653824, 'skull', 'spear', '#a65d3a', '#ffe580', 'blade'],
    [7459013, 'crest', 'sword', '#434b94', '#81bffe', 'blade']
  ]],
  ['lion', [
    [10383554, 'stitch', 'saw', '#a65d3a', '#ffe580', 'blade'],
    [20758643, 'ram', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [12307878, 'helm', 'flame', '#b74b38', '#ffb344', 'dragon-flame']
  ]],
  ['maid', [
    [1225009, 'bow', 'keys', '#418678', '#baff90', 'search'],
    [33202303, 'mask', 'lines', '#af5c85', '#ffbfc7', 'cyber-beam'],
    [19439119, 'ears', 'doll', '#d39a31', '#ffe775', 'impact'],
    [10802915, 'hat', 'lantern', '#902741', '#ff7785', 'search']
  ]],
  ['mask', [
    [28933734, 'horn', 'rune', '#774cac', '#f896fa', 'dark-magic']
  ]],
  ['maw', [
    [28143384, 'horn', 'gale', '#418678', '#baff90', 'heavy-storm'],
    [8353769, 'fangs', 'wings', '#25768c', '#7affbd', 'typhoon'],
    [5257687, 'eyes', 'bubbles', '#247f91', '#6afaf2', 'water'],
    [43905751, 'visor', 'gears', '#596281', '#9bfbff', 'time-magic'],
    [8809344, 'void', 'spiral', '#a65d3a', '#ffe580', 'dark-hole'],
    [13821299, 'mask', 'traps', '#418678', '#baff90', 'pincer']
  ]],
  ['mermaid', [
    [3679218, 'horn', 'gears', '#247f91', '#6afaf2', 'time-magic', true],
    [28226490, 'crest', 'crystal', '#25768c', '#7affbd', 'shatter']
  ]],
  ['mirror', [
    [15150371, 'horn', 'spiral', '#774cac', '#f896fa', 'dark-hole'],
    [31890399, 'fang', 'claws', '#596281', '#9bfbff', 'pincer'],
    [8706701, 'crest', 'fire', '#902741', '#ff7785', 'dragon-flame'],
    [32541773, 'bow', 'mantle', '#902741', '#ff7785', 'mirror-force']
  ]],
  ['moth', [
    [36553319, 'ram', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [22009013, 'lens', 'gears', '#613692', '#cb93ff', 'time-magic']
  ]],
  ['ogre', [
    [12694768, 'tusk', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [11761845, 'ram', 'sword', '#596281', '#9bfbff', 'blade'],
    [44682448, 'crown', 'scrap', '#418678', '#baff90', 'impact'],
    [18698739, 'tusk', 'scrap', '#8d5145', '#f6b266', 'pincer'],
    [45420955, 'beard', 'storm', '#d39a31', '#ffe775', 'lightning'],
    [23309606, 'flame', 'furnace', '#e24a22', '#ffd32a', 'dragon-flame'],
    [17185260, 'flame', 'hammer', '#b74b38', '#ffb344', 'shatter'],
    [48700891, 'lens', 'crystal', '#418678', '#baff90', 'shatter'],
    [14531242, 'eye', 'horn', '#418678', '#baff90', 'impact'],
    [44088292, 'lens', 'bubbles', '#25768c', '#7affbd', 'water'],
    [46565218, 'santa', 'pack', '#902741', '#ff7785', 'impact'],
    [49064413, 'mask', 'claws', '#a65d3a', '#ffe580', 'pincer'],
    [31531914, 'horn', 'chains', '#247f91', '#6afaf2', 'trap-rune']
  ]],
  ['orb', [
    [29216198, 'lens', 'orbit', '#434b94', '#81bffe', 'stardust'],
    [32484853, 'void', 'spiral', '#363153', '#ff4c64', 'dark-hole'],
    [33245030, 'ears', 'claws', '#a65d3a', '#ffe580', 'pincer'],
    [21208154, 'void', 'eclipse', '#363153', '#ff4c64', 'dark-hole']
  ]],
  ['phoenix', [
    [2857636, 'horn', 'gears', '#e24a22', '#ffd32a', 'time-magic', true]
  ]],
  ['plant', [
    [7670542, 'fang', 'roots', '#418678', '#baff90', 'ancient-forest-destruction']
  ]],
  ['puff', [
    [40217358, 'ears', 'bubbles', '#247f91', '#6afaf2', 'water'],
    [40343749, 'hat', 'house', '#8d5145', '#f6b266', 'impact'],
    [3557275, 'halo', 'stars', '#b3a9a2', '#7affdc', 'stardust'],
    [16366810, 'crest', 'sparks', '#d39a31', '#ffe775', 'spark-bolt']
  ]],
  ['queen', [
    [31766317, 'horn', 'mantle', '#774cac', '#f896fa', 'faith-light'],
    [20715411, 'visor', 'gears', '#97a8c7', '#74dfff', 'time-magic'],
    [24040093, 'coil', 'book', '#a65d3a', '#ffe580', 'dark-magic'],
    [29357687, 'snakes', 'gem', '#418678', '#baff90', 'faith-light', true],
    [11248645, 'skull', 'halo', '#d39a31', '#ffe775', 'faith-light'],
    [8581705, 'flame', 'crown', '#902741', '#ff7785', 'faith-light'],
    [2347656, 'bow', 'castle', '#97a8c7', '#74dfff', 'shield'],
    [12953226, 'mask', 'cape', '#a65d3a', '#ffe580', 'faith-light'],
    [2772337, 'horn', 'fire', '#e24a22', '#ffd32a', 'dragon-flame', true]
  ]],
  ['raptor', [
    [27143874, 'stitch', 'thread', '#a65d3a', '#ffe580', 'impact'],
    [25811989, 'helm', 'cables', '#fe7f2d', '#b8ff51', 'spark-bolt'],
    [40460013, 'flame', 'lamp', '#fe7f2d', '#b8ff51', 'search']
  ]],
  ['reaper', [
    [29280589, 'stitch', 'thread', '#434b94', '#81bffe', 'impact'],
    [9061682, 'halo', 'chains', '#d39a31', '#ffe775', 'trap-rune'],
    [2463794, 'visor', 'halo', '#97a8c7', '#74dfff', 'faith-light', true],
    [18175965, 'horn', 'ghosts', '#418678', '#baff90', 'revival'],
    [9486959, 'mask', 'flame', '#902741', '#ff7785', 'dragon-flame'],
    [33066139, 'skull', 'cards', '#774cac', '#f896fa', 'spell-rune']
  ]],
  ['regent', [
    [48469380, 'crest', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [28423537, 'skull', 'mantle', '#902741', '#ff7785', 'impact'],
    [33655493, 'horn', 'wings', '#434b94', '#81bffe', 'typhoon'],
    [6214884, 'crown', 'chains', '#a65d3a', '#ffe580', 'trap-rune'],
    [36407615, 'split', 'crown', '#d39a31', '#ffe775', 'impact'],
    [22723778, 'void', 'orbit', '#97a8c7', '#74dfff', 'stardust'],
    [9024198, 'helm', 'swords', '#97a8c7', '#74dfff', 'blade', true],
    [44852429, 'horn', 'sword', '#434b94', '#81bffe', 'blade'],
    [21686473, 'lens', 'clock', '#774cac', '#f896fa', 'time-magic'],
    [8463720, 'ram', 'spear', '#a65d3a', '#ffe580', 'blade'],
    [16006416, 'tusk', 'flame', '#e24a22', '#ffd32a', 'dragon-flame'],
    [6766208, 'crest', 'gale', '#418678', '#baff90', 'heavy-storm'],
    [44186624, 'crown', 'wings', '#97a8c7', '#74dfff', 'typhoon'],
    [25857977, 'skull', 'ghosts', '#434b94', '#81bffe', 'revival'],
    [3758046, 'helm', 'tide', '#247f91', '#6afaf2', 'torrential-tribute'],
    [21672573, 'halo', 'scepter', '#b3a9a2', '#7affdc', 'faith-light'],
    [30646525, 'ram', 'spikes', '#774cac', '#f896fa', 'impact'],
    [40227329, 'crest', 'void', '#902741', '#ff7785', 'dark-hole'],
    [15667446, 'helm', 'spear', '#d39a31', '#ffe775', 'blade'],
    [34968834, 'halo', 'mantle', '#97a8c7', '#74dfff', 'faith-light'],
    [35058857, 'star', 'moon', '#d39a31', '#ffe775', 'moon'],
    [30907810, 'hat', 'wings', '#d39a31', '#ffe775', 'typhoon'],
    [33746252, 'ram', 'mantle', '#97a8c7', '#74dfff', 'impact'],
    [35606858, 'skull', 'swords', '#d39a31', '#ffe775', 'blade', true],
    [19299793, 'flame', 'petals', '#fe7f2d', '#b8ff51', 'dragon-flame'],
    [41406613, 'mane', 'storm', '#d39a31', '#ffe775', 'lightning'],
    [35975813, 'skull', 'crown', '#a65d3a', '#ffe580', 'impact'],
    [45445571, 'hood', 'blades', '#596281', '#9bfbff', 'blade'],
    [24269961, 'horn', 'chains', '#774cac', '#f896fa', 'trap-rune', true],
    [17739335, 'eye', 'mantle', '#a65d3a', '#ffe580', 'impact', true]
  ]],
  ['rider', [
    [41113025, 'visor', 'disk', '#97a8c7', '#74dfff', 'cyber-beam'],
    [46895036, 'void', 'lantern', '#434b94', '#81bffe', 'search'],
    [46014517, 'ears', 'twins', '#418678', '#baff90', 'impact'],
    [9603356, 'helm', 'gale', '#25768c', '#7affbd', 'heavy-storm'],
    [13521194, 'skull', 'flame', '#902741', '#ff7785', 'dragon-flame']
  ]],
  ['rogue', [
    [19357125, 'hood', 'traps', '#418678', '#baff90', 'pincer'],
    [28563545, 'helm', 'spear', '#418678', '#baff90', 'blade'],
    [9205573, 'ears', 'stars', '#af5c85', '#ffbfc7', 'stardust', true],
    [6636319, 'bow', 'cards', '#d39a31', '#ffe775', 'spell-rune', true],
    [36609518, 'horn', 'moon', '#774cac', '#f896fa', 'moon', true],
    [35073065, 'mask', 'claws', '#434b94', '#81bffe', 'pincer'],
    [18724123, 'visor', 'bow', '#596281', '#9bfbff', 'blade'],
    [14425515, 'hat', 'cards', '#8d5145', '#f6b266', 'spell-rune'],
    [25847467, 'scarf', 'traps', '#a65d3a', '#ffe580', 'pincer'],
    [31034919, 'lens', 'cards', '#a65d3a', '#ffe580', 'spell-rune'],
    [32841045, 'hat', 'scroll', '#97a8c7', '#74dfff', 'search'],
    [5230799, 'scarf', 'sparks', '#c59866', '#ffe1a0', 'spark-bolt'],
    [16226786, 'mask', 'blades', '#902741', '#ff7785', 'blade'],
    [9798352, 'hood', 'chains', '#a65d3a', '#ffe580', 'trap-rune'],
    [5498296, 'ears', 'scroll', '#c59866', '#ffe1a0', 'search'],
    [35699, 'visor', 'cables', '#97a8c7', '#74dfff', 'spark-bolt'],
    [26236560, 'horn', 'chains', '#e24a22', '#ffd32a', 'trap-rune'],
    [31588572, 'bow', 'chains', '#972584', '#ffb066', 'trap-rune']
  ]],
  ['ronin', [
    [17020474, 'helm', 'flame', '#e24a22', '#ffd32a', 'dragon-flame'],
    [38445524, 'visor', 'sword', '#596281', '#9bfbff', 'blade']
  ]],
  ['sage', [
    [5997110, 'lens', 'abacus', '#434b94', '#81bffe', 'time-magic'],
    [46796664, 'hood', 'orbit', '#434b94', '#81bffe', 'stardust'],
    [11609969, 'star', 'compass', '#596281', '#9bfbff', 'stardust'],
    [19302550, 'coil', 'apple', '#a65d3a', '#ffe580', 'impact'],
    [46035545, 'lens', 'coils', '#25768c', '#7affbd', 'lightning'],
    [41546, 'hat', 'lamp', '#d39a31', '#ffe775', 'search'],
    [42382265, 'visor', 'scales', '#97a8c7', '#74dfff', 'cyber-beam'],
    [32232538, 'crown', 'scroll', '#a65d3a', '#ffe580', 'search'],
    [49867899, 'halo', 'coils', '#97a8c7', '#74dfff', 'lightning', true],
    [46435376, 'beard', 'book', '#b3a9a2', '#7affdc', 'dark-magic'],
    [15983048, 'crest', 'keys', '#97a8c7', '#74dfff', 'search'],
    [3289027, 'hood', 'lamp', '#7595bb', '#c6ffff', 'search']
  ]],
  ['saw', [
    [34688023, 'stitch', 'thread', '#902741', '#ff7785', 'blade']
  ]],
  ['scorpion', [
    [35618486, 'visor', 'gears', '#a65d3a', '#ffe580', 'time-magic']
  ]],
  ['seer', [
    [35877582, 'helm', 'gale', '#97a8c7', '#74dfff', 'heavy-storm'],
    [7623640, 'hood', 'book', '#247f91', '#6afaf2', 'dark-magic'],
    [1434352, 'skull', 'ghosts', '#774cac', '#f896fa', 'revival'],
    [11852093, 'crown', 'book', '#d39a31', '#ffe775', 'dark-magic'],
    [31919988, 'void', 'moon', '#774cac', '#f896fa', 'moon'],
    [35798491, 'mitre', 'scepter', '#247f91', '#6afaf2', 'impact'],
    [45836982, 'mask', 'lines', '#774cac', '#f896fa', 'cyber-beam'],
    [48144778, 'hat', 'cards', '#774cac', '#f896fa', 'spell-rune'],
    [47084486, 'ram', 'wings', '#b3a9a2', '#7affdc', 'typhoon']
  ]],
  ['serpent', [
    [19580308, 'crest', 'gem', '#247f91', '#6afaf2', 'faith-light'],
    [19261966, 'mask', 'thread', '#247f91', '#6afaf2', 'dragon-burst'],
    [30334522, 'lens', 'spiral', '#247f91', '#6afaf2', 'dark-hole'],
    [23440231, 'visor', 'coils', '#e24a22', '#ffd32a', 'lightning']
  ]],
  ['shade', [
    [4731783, 'void', 'spiral', '#774cac', '#f896fa', 'dark-hole', true],
    [16889337, 'mask', 'pearl', '#902741', '#ff7785', 'dark-magic'],
    [32775808, 'skull', 'wings', '#596281', '#9bfbff', 'typhoon'],
    [33334269, 'ears', 'ghosts', '#7595bb', '#c6ffff', 'revival'],
    [12766474, 'crown', 'mantle', '#363153', '#ff4c64', 'dark-magic'],
    [28601770, 'helm', 'gale', '#7595bb', '#c6ffff', 'heavy-storm'],
    [44236692, 'visor', 'cables', '#774cac', '#f896fa', 'spark-bolt'],
    [6901008, 'crown', 'fire', '#613692', '#cb93ff', 'dragon-flame'],
    [30312361, 'split', 'spiral', '#434b94', '#81bffe', 'dark-hole'],
    [4920010, 'void', 'ghosts', '#596281', '#9bfbff', 'revival'],
    [31464658, 'eyes', 'moon', '#7595bb', '#c6ffff', 'moon'],
    [7152333, 'fang', 'claws', '#774cac', '#f896fa', 'pincer']
  ]],
  ['shears', [
    [30068120, 'fang', 'swords', '#596281', '#9bfbff', 'blade'],
    [12061457, 'skull', 'ghosts', '#97a8c7', '#74dfff', 'revival']
  ]],
  ['ship', [
    [36614113, 'horn', 'fire', '#a65d3a', '#ffe580', 'dragon-flame'],
    [33347467, 'skull', 'ghosts', '#7595bb', '#c6ffff', 'revival'],
    [18832779, 'halo', 'lamp', '#d39a31', '#ffe775', 'search'],
    [20248754, 'ram', 'tide', '#434b94', '#81bffe', 'torrential-tribute']
  ]],
  ['slime', [
    [45206713, 'spiral', 'bubbles', '#247f91', '#6afaf2', 'water'],
    [49808196, 'eyes', 'bubbles', '#774cac', '#f896fa', 'water'],
    [33551032, 'void', 'spiral', '#363153', '#ff4c64', 'dark-hole']
  ]],
  ['squid', [
    [45716579, 'void', 'lines', '#774cac', '#f896fa', 'cyber-beam'],
    [40636712, 'stitch', 'saw', '#247f91', '#6afaf2', 'blade'],
    [34945480, 'eyes', 'orbit', '#774cac', '#f896fa', 'stardust']
  ]],
  ['theatre', [
    [18666161, 'mask', 'curtain', '#d39a31', '#ffe775', 'dark-magic']
  ]],
  ['tiger', [
    [464362, 'stitch', 'blades', '#b74b38', '#ffb344', 'blade']
  ]],
  ['titan', [
    [29603180, 'horn', 'spikes', '#972584', '#ffb066', 'impact'],
    [20011655, 'ram', 'sword', '#d39a31', '#ffe775', 'blade'],
    [9748752, 'crown', 'void', '#613692', '#cb93ff', 'dark-hole'],
    [13076804, 'skull', 'void', '#774cac', '#f896fa', 'dark-hole'],
    [26857786, 'flame', 'spikes', '#fe7f2d', '#b8ff51', 'dragon-flame'],
    [47198668, 'helm', 'wings', '#902741', '#ff7785', 'typhoon'],
    [30998403, 'beard', 'storm', '#d39a31', '#ffe775', 'lightning', true],
    [18897163, 'void', 'cables', '#363153', '#ff4c64', 'spark-bolt'],
    [27873305, 'crest', 'tide', '#25768c', '#7affbd', 'torrential-tribute'],
    [42685062, 'tusk', 'spear', '#8d5145', '#f6b266', 'blade'],
    [33022867, 'crown', 'wings', '#d39a31', '#ffe775', 'typhoon'],
    [3739500, 'void', 'crown', '#774cac', '#f896fa', 'dark-hole'],
    [47942531, 'horn', 'claws', '#774cac', '#f896fa', 'pincer'],
    [12338068, 'ram', 'wings', '#97a8c7', '#74dfff', 'typhoon'],
    [28674152, 'split', 'twins', '#434b94', '#81bffe', 'impact'],
    [28651380, 'horn', 'storm', '#434b94', '#81bffe', 'lightning'],
    [24088928, 'skull', 'wings', '#b3a9a2', '#7affdc', 'typhoon']
  ]],
  ['torus', [
    [10389794, 'fang', 'sprinkles', '#c59866', '#ffe1a0', 'pincer']
  ]],
  ['twins', [
    [15939229, 'split', 'dawn', '#902741', '#ff7785', 'stardust'],
    [3635138, 'helm', 'mantle', '#434b94', '#81bffe', 'impact']
  ]],
  ['wall', [
    [42352091, 'lens', 'lines', '#596281', '#9bfbff', 'cyber-beam'],
    [13945283, 'mask', 'mirror', '#a65d3a', '#ffe580', 'mirror-force']
  ]],
  ['watcher', [
    [19665973, 'void', 'pendulum', '#363153', '#ff4c64', 'time-magic'],
    [32872239, 'flame', 'spiral', '#fe7f2d', '#b8ff51', 'dark-hole'],
    [28450915, 'lens', 'orbit', '#774cac', '#f896fa', 'stardust'],
    [15862758, 'halo', 'rays', '#d39a31', '#ffe775', 'stardust'],
    [2932235, 'eyes', 'wings', '#774cac', '#f896fa', 'typhoon']
  ]],
  ['wolf', [
    [48210156, 'moon', 'stars', '#434b94', '#81bffe', 'stardust'],
    [11039171, 'stitch', 'claws', '#596281', '#9bfbff', 'pincer'],
    [45313993, 'mane', 'fire', '#b74b38', '#ffb344', 'dragon-flame'],
    [29479265, 'horn', 'chains', '#596281', '#9bfbff', 'trap-rune', true]
  ]],
  ['worm', [
    [48343627, 'fang', 'roots', '#972584', '#ffb066', 'ancient-forest-destruction'],
    [24215921, 'eyes', 'spikes', '#902741', '#ff7785', 'impact'],
    [4266839, 'void', 'claws', '#972584', '#ffb066', 'pincer'],
    [12678601, 'mask', 'lines', '#774cac', '#f896fa', 'cyber-beam']
  ]],
  ['wyrm', [
    [39477584, 'halo', 'wings', '#97a8c7', '#74dfff', 'typhoon'],
    [34446231, 'helm', 'gears', '#902741', '#ff7785', 'time-magic', true]
  ]],
];

export const abyssGroups = abyss.map(([form, studies]) => [
  'abyss13-' + form, 'fiend', 'dark-magic',
  studies.map(([code, crown, detail, body, accent, attack, link]) =>
    [code, ['abyss13', form, crown, detail].join('-'), body, accent, attack, link])
]);
