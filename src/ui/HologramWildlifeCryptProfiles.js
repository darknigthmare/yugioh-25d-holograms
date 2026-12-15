// Original silhouettes based on public names and catalogue descriptions.
// The form, headdress and accessory drive geometry independently of colours.
// Keep the optional last flag exclusive to Link monsters.
const crypt = [
  ['automaton', [
    [31571902, 'horns', 'sun', '#d39a31', '#ffe775', 'lightning'],
    [34093683, 'helm', 'mantle', '#774cac', '#f896fa', 'dark-hole'],
    [1855886, 'scar', 'spikes', '#902741', '#ff7785', 'shatter'],
    [92034192, 'visor', 'scarf', '#363153', '#ff4c64', 'cyber-beam'],
    [94350039, 'bolts', 'gears', '#596281', '#9bfbff', 'spark-bolt'],
    [66733743, 'skull', 'ribs', '#97a8c7', '#74dfff', 'cyber-beam'],
    [55688914, 'horns', 'fire', '#e24a22', '#ffd32a', 'dragon-flame']
  ]],
  ['barrel', [
    [47474172, 'horns', 'fire', '#b74b38', '#ffb344', 'shatter']
  ]],
  ['bat', [
    [34250214, 'fangs', 'moon', '#613692', '#cb93ff', 'moon'],
    [49477180, 'skull', 'claws', '#613692', '#cb93ff', 'pincer']
  ]],
  ['beast', [
    [84472026, 'fur', 'frost', '#7abddf', '#f2ffff', 'impact'],
    [30778711, 'void', 'eyes', '#363153', '#ff4c64', 'dark-magic'],
    [62411811, 'horns', 'maze', '#774cac', '#f896fa', 'dark-hole'],
    [13482075, 'skull', 'wings', '#774cac', '#f896fa', 'impact'],
    [29348048, 'teeth', 'spikes', '#902741', '#ff7785', 'pincer']
  ]],
  ['bloom', [
    [92964816, 'skull', 'petals', '#418678', '#baff90', 'revival']
  ]],
  ['camel', [
    [2326738, 'wraps', 'bells', '#8d5145', '#f6b266', 'search']
  ]],
  ['chest', [
    [71280811, 'teeth', 'coins', '#a65d3a', '#ffe580', 'pincer']
  ]],
  ['coffin', [
    [30037118, 'nemes', 'teeth', '#d39a31', '#ffe775', 'pincer']
  ]],
  ['crow', [
    [64806765, 'mask', 'fan', '#8d5145', '#f6b266', 'feather-duster'],
    [95990456, 'skull', 'fire', '#a65d3a', '#ffe580', 'dragon-flame'],
    [4103668, 'beak', 'storm', '#25768c', '#7affbd', 'typhoon'],
    [58354899, 'flame', 'blaze', '#e24a22', '#ffd32a', 'dragon-flame'],
    [100458005, 'nemes', 'disk', '#d39a31', '#ffe775', 'shield']
  ]],
  ['dancer', [
    [42542842, 'fox', 'fan', '#e24a22', '#ffd32a', 'dragon-flame'],
    [73642296, 'curls', 'manor', '#af5c85', '#ffbfc7', 'shield'],
    [52038441, 'veil', 'moon', '#7abddf', '#f2ffff', 'moon'],
    [62015408, 'hood', 'cherries', '#7595bb', '#c6ffff', 'shatter'],
    [60643553, 'wreath', 'petals', '#af5c85', '#ffbfc7', 'water'],
    [22657402, 'braids', 'roses', '#902741', '#ff7785', 'revival'],
    [100458017, 'braids', 'moon', '#434b94', '#81bffe', 'moon'],
    [46057733, 'cat', 'lute', '#972584', '#ffb066', 'moon'],
    [86926989, 'crest', 'blades', '#902741', '#ff7785', 'shield', true],
    [41562624, 'scarf', 'sword', '#e24a22', '#ffd32a', 'blade'],
    [52711246, 'bun', 'blades', '#b74b38', '#ffb344', 'blade'],
    [29491031, 'snakes', 'mirror', '#418678', '#baff90', 'shield'],
    [72860663, 'ears', 'wings', '#902741', '#ff7785', 'dark-magic', true],
    [6039967, 'veil', 'umbrella', '#902741', '#ff7785', 'shield'],
    [40607210, 'tall', 'cards', '#902741', '#ff7785', 'dark-magic'],
    [26495087, 'braids', 'cloak', '#613692', '#cb93ff', 'dark-magic'],
    [37129797, 'bat', 'drops', '#902741', '#ff7785', 'dark-magic', true],
    [82962242, 'curls', 'goblet', '#902741', '#ff7785', 'dark-magic'],
    [72700231, 'bun', 'frost', '#7abddf', '#f2ffff', 'water'],
    [66870733, 'veil', 'snow', '#7abddf', '#f2ffff', 'water', true],
    [100458001, 'nemes', 'fan', '#d39a31', '#ffe775', 'search']
  ]],
  ['djinn', [
    [89111398, 'mask', 'sand', '#c59866', '#ffe1a0', 'heavy-storm'],
    [34193084, 'void', 'eyes', '#774cac', '#f896fa', 'dark-hole'],
    [58528964, 'flame', 'fire', '#b74b38', '#ffb344', 'dragon-flame'],
    [23116808, 'horns', 'inferno', '#b74b38', '#ffb344', 'dragon-flame']
  ]],
  ['dog', [
    [7392745, 'skull', 'bone', '#c59866', '#ffe1a0', 'impact'],
    [67267333, 'stitches', 'swarm', '#418678', '#baff90', 'pincer'],
    [27971137, 'wraps', 'bone', '#418678', '#baff90', 'impact']
  ]],
  ['dragon', [
    [85605684, 'horns', 'spines', '#774cac', '#f896fa', 'dragon-burst'],
    [6021033, 'crown', 'inferno', '#e24a22', '#ffd32a', 'dragon-flame'],
    [1764972, 'mask', 'armor', '#a65d3a', '#ffe580', 'dragon-flame'],
    [66672569, 'bone', 'rags', '#418678', '#baff90', 'dragon-burst'],
    [5186893, 'mask', 'spines', '#363153', '#ff4c64', 'dragon-flame'],
    [38192988, 'crown', 'blades', '#902741', '#ff7785', 'dragon-burst'],
    [28240337, 'horns', 'ribs', '#363153', '#ff4c64', 'dragon-flame'],
    [65187687, 'bone', 'armor', '#d39a31', '#ffe775', 'dragon-burst'],
    [36352429, 'ears', 'wings', '#902741', '#ff7785', 'dragon-burst'],
    [45935145, 'crest', 'gems', '#613692', '#cb93ff', 'dragon-burst']
  ]],
  ['egg', [
    [71415349, 'cracks', 'boots', '#af5c85', '#ffbfc7', 'shield']
  ]],
  ['fox', [
    [27198001, 'ears', 'nine', '#e24a22', '#ffd32a', 'dragon-flame'],
    [3486020, 'mask', 'fire', '#e24a22', '#ffd32a', 'dragon-flame']
  ]],
  ['ghost', [
    [64104037, 'helmet', 'lance', '#25768c', '#7affbd', 'blade'],
    [99370594, 'crown', 'sleep', '#434b94', '#81bffe', 'moon'],
    [56105047, 'stone', 'blocks', '#596281', '#9bfbff', 'revival'],
    [56198785, 'mask', 'shield', '#7595bb', '#c6ffff', 'shield'],
    [46474915, 'tall', 'cards', '#774cac', '#f896fa', 'spell-rune'],
    [52550973, 'nemes', 'crook', '#d39a31', '#ffe775', 'revival'],
    [23205979, 'hood', 'sickle', '#613692', '#cb93ff', 'dark-hole'],
    [90299015, 'ears', 'drops', '#902741', '#ff7785', 'revival']
  ]],
  ['guard', [
    [20277860, 'mask', 'sword', '#b74b38', '#ffb344', 'blade'],
    [91420202, 'crest', 'wings', '#613692', '#cb93ff', 'shield', true],
    [40884383, 'hood', 'axe', '#8d5145', '#f6b266', 'blade'],
    [41949033, 'scarf', 'knife', '#613692', '#cb93ff', 'blade'],
    [95440946, 'crown', 'goblet', '#d39a31', '#ffe775', 'revival'],
    [34761062, 'flame', 'sword', '#e24a22', '#ffd32a', 'blade'],
    [32485518, 'nemes', 'crook', '#8d5145', '#f6b266', 'revival'],
    [66547759, 'crest', 'lance', '#363153', '#ff4c64', 'blade'],
    [68670547, 'helmet', 'dragon', '#d39a31', '#ffe775', 'dragon-burst'],
    [4388680, 'helm', 'claws', '#902741', '#ff7785', 'blade'],
    [96163807, 'helmet', 'shield', '#97a8c7', '#74dfff', 'revival'],
    [3909436, 'horns', 'spikes', '#902741', '#ff7785', 'blade']
  ]],
  ['hands', [
    [52800428, 'claws', 'ripples', '#774cac', '#f896fa', 'pincer'],
    [27094595, 'grave', 'marker', '#b3a9a2', '#7affdc', 'revival']
  ]],
  ['heart', [
    [49394035, 'eyes', 'tendrils', '#902741', '#ff7785', 'dark-hole']
  ]],
  ['horse', [
    [92447211, 'mane', 'tassels', '#363153', '#ff4c64', 'impact'],
    [59290628, 'horns', 'inferno', '#613692', '#cb93ff', 'dragon-flame'],
    [85684223, 'skull', 'rider', '#b3a9a2', '#7affdc', 'dark-hole']
  ]],
  ['jackal', [
    [83903521, 'nemes', 'disk', '#d39a31', '#ffe775', 'impact']
  ]],
  ['jester', [
    [92667214, 'bells', 'fan', '#972584', '#ffb066', 'shatter'],
    [75367227, 'ears', 'cloak', '#902741', '#ff7785', 'dark-magic'],
    [85463083, 'stitches', 'claws', '#418678', '#baff90', 'impact'],
    [80885284, 'tag', 'ribbons', '#613692', '#cb93ff', 'shield'],
    [97584500, 'wraps', 'scarab', '#c59866', '#ffe1a0', 'shield'],
    [51196805, 'skull', 'bells', '#b3a9a2', '#7affdc', 'impact'],
    [16279989, 'bolts', 'arc', '#418678', '#baff90', 'lightning'],
    [81078880, 'cat', 'sweets', '#af5c85', '#ffbfc7', 'moon'],
    [55537983, 'crown', 'chest', '#972584', '#ffb066', 'search'],
    [56387350, 'curls', 'cloak', '#902741', '#ff7785', 'dark-magic']
  ]],
  ['leech', [
    [97783659, 'fangs', 'drops', '#902741', '#ff7785', 'dark-magic']
  ]],
  ['legion', [
    [18078153, 'hood', 'banner', '#7595bb', '#c6ffff', 'revival'],
    [69170403, 'horns', 'stars', '#8d5145', '#f6b266', 'stardust'],
    [43355214, 'helmet', 'spear', '#596281', '#9bfbff', 'blade'],
    [31772684, 'scar', 'claws', '#613692', '#cb93ff', 'shatter']
  ]],
  ['mammoth', [
    [54622031, 'armor', 'gems', '#d39a31', '#ffe775', 'impact'],
    [80461466, 'skull', 'wisps', '#613692', '#cb93ff', 'impact'],
    [43642620, 'wraps', 'roots', '#418678', '#baff90', 'impact']
  ]],
  ['mask', [
    [28297833, 'tears', 'tendrils', '#af5c85', '#ffbfc7', 'dark-hole']
  ]],
  ['mole', [
    [63545455, 'goggles', 'drills', '#a65d3a', '#ffe580', 'impact']
  ]],
  ['mouse', [
    [21239280, 'skull', 'cheese', '#b3a9a2', '#7affdc', 'pincer']
  ]],
  ['mummy', [
    [78266168, 'wraps', 'axe', '#c59866', '#ffe1a0', 'blade'],
    [89959682, 'nemes', 'shield', '#d39a31', '#ffe775', 'shield'],
    [43716289, 'wraps', 'miasma', '#418678', '#baff90', 'dark-magic'],
    [70821187, 'wraps', 'halo', '#c59866', '#ffe1a0', 'revival'],
    [16509093, 'crown', 'crook', '#d39a31', '#ffe775', 'shield'],
    [42994702, 'scarf', 'staff', '#c59866', '#ffe1a0', 'revival']
  ]],
  ['oni', [
    [7953868, 'horns', 'book', '#434b94', '#81bffe', 'search'],
    [52467217, 'bull', 'club', '#418678', '#baff90', 'revival'],
    [92826944, 'horse', 'axe', '#8d5145', '#f6b266', 'revival'],
    [68722455, 'tusks', 'club', '#b74b38', '#ffb344', 'shatter'],
    [30494314, 'flame', 'barrel', '#b74b38', '#ffb344', 'impact'],
    [65422840, 'horns', 'barrel', '#a65d3a', '#ffe580', 'revival'],
    [77714963, 'skull', 'beads', '#b3a9a2', '#7affdc', 'revival'],
    [53090623, 'tusks', 'belly', '#d39a31', '#ffe775', 'impact']
  ]],
  ['oracle', [
    [76352503, 'tag', 'ribbons', '#25768c', '#7affbd', 'revival'],
    [83116692, 'veil', 'scales', '#c59866', '#ffe1a0', 'moon'],
    [43143567, 'wreath', 'wings', '#d39a31', '#ffe775', 'faith-light'],
    [75660578, 'horns', 'throne', '#613692', '#cb93ff', 'revival'],
    [49828011, 'mitre', 'halo', '#7abddf', '#f2ffff', 'faith-light'],
    [25343280, 'nemes', 'sun', '#d39a31', '#ffe775', 'revival'],
    [54077752, 'snakes', 'eyes', '#418678', '#baff90', 'moon'],
    [100458004, 'snake', 'staff', '#d39a31', '#ffe775', 'shield'],
    [2645637, 'tiara', 'crystals', '#7abddf', '#f2ffff', 'torrential-tribute', true],
    [36114945, 'wreath', 'icicles', '#7abddf', '#f2ffff', 'water', true],
    [100458002, 'nemes', 'staff', '#a65d3a', '#ffe580', 'search']
  ]],
  ['phantom', [
    [14255590, 'helm', 'wisps', '#363153', '#ff4c64', 'dark-hole'],
    [66570171, 'veil', 'scream', '#418678', '#baff90', 'search'],
    [1426714, 'crown', 'swarm', '#434b94', '#81bffe', 'dark-magic'],
    [13760677, 'cat', 'clock', '#613692', '#cb93ff', 'time-magic'],
    [61201220, 'void', 'swarm', '#613692', '#cb93ff', 'dark-hole'],
    [44877690, 'wreath', 'frost', '#7abddf', '#f2ffff', 'water'],
    [93788854, 'hood', 'lantern', '#7595bb', '#c6ffff', 'dark-hole'],
    [70491682, 'scar', 'core', '#613692', '#cb93ff', 'revival']
  ]],
  ['pig', [
    [82593786, 'stripes', 'halo', '#af5c85', '#ffbfc7', 'shield']
  ]],
  ['plague', [
    [35282433, 'bald', 'beam', '#97a8c7', '#74dfff', 'cyber-beam'],
    [10209545, 'crest', 'banner', '#418678', '#baff90', 'blade'],
    [7845138, 'hood', 'timer', '#418678', '#baff90', 'time-magic'],
    [77936940, 'horns', 'scar', '#418678', '#baff90', 'revival'],
    [95265975, 'teeth', 'bowl', '#418678', '#baff90', 'pincer'],
    [63665875, 'ears', 'coins', '#418678', '#baff90', 'search'],
    [18760514, 'tusks', 'claws', '#613692', '#cb93ff', 'pincer'],
    [21620076, 'beret', 'brush', '#972584', '#ffb066', 'spell-rune'],
    [33420078, 'stitches', 'miasma', '#418678', '#baff90', 'dark-hole'],
    [23421244, 'bald', 'halo', '#7595bb', '#c6ffff', 'revival'],
    [3072077, 'scarf', 'grave', '#418678', '#baff90', 'revival'],
    [32864, 'bald', 'grave', '#b3a9a2', '#7affdc', 'revival'],
    [17259470, 'mane', 'swarm', '#613692', '#cb93ff', 'revival']
  ]],
  ['portal', [
    [9567495, 'dragon', 'pearls', '#8d5145', '#f6b266', 'dragon-burst'],
    [732302, 'skull', 'columns', '#b3a9a2', '#7affdc', 'dark-hole']
  ]],
  ['pumpkin', [
    [36016907, 'flame', 'cloak', '#e24a22', '#ffd32a', 'dragon-flame'],
    [17856505, 'crown', 'vines', '#a65d3a', '#ffe580', 'revival'],
    [29155212, 'tall', 'leaves', '#fe7f2d', '#b8ff51', 'revival'],
    [81684048, 'horns', 'graves', '#b74b38', '#ffb344', 'revival'],
    [17601919, 'tiara', 'petals', '#af5c85', '#ffbfc7', 'shield']
  ]],
  ['raptor', [
    [89362180, 'skull', 'ribs', '#b3a9a2', '#7affdc', 'impact']
  ]],
  ['reaper', [
    [86098176, 'crown', 'lance', '#418678', '#baff90', 'blade'],
    [21960890, 'tall', 'book', '#774cac', '#f896fa', 'revival'],
    [25882881, 'hood', 'sickle', '#613692', '#cb93ff', 'dark-hole'],
    [39185163, 'horns', 'sun', '#613692', '#cb93ff', 'dark-magic'],
    [53581214, 'flame', 'bow', '#e24a22', '#ffd32a', 'dragon-flame'],
    [39711336, 'tall', 'halo', '#774cac', '#f896fa', 'dark-magic'],
    [55818463, 'crown', 'throne', '#613692', '#cb93ff', 'revival'],
    [76213610, 'mitre', 'book', '#363153', '#ff4c64', 'dark-magic'],
    [45742626, 'straw', 'sickle', '#b3a9a2', '#7affdc', 'dark-hole']
  ]],
  ['relic', [
    [36630403, 'flame', 'blade', '#e24a22', '#ffd32a', 'blade'],
    [79783880, 'void', 'twins', '#774cac', '#f896fa', 'blade']
  ]],
  ['ronin', [
    [41729254, 'beak', 'wings', '#25768c', '#7affbd', 'feather-duster'],
    [24530661, 'tag', 'fists', '#8d5145', '#f6b266', 'impact'],
    [78936551, 'straw', 'wheel', '#8d5145', '#f6b266', 'revival'],
    [90020780, 'scarf', 'knife', '#363153', '#ff4c64', 'blade'],
    [35818851, 'bun', 'sword', '#e24a22', '#ffd32a', 'blade'],
    [57288064, 'crest', 'sword', '#b74b38', '#ffb344', 'blade'],
    [83283063, 'helm', 'banner', '#a65d3a', '#ffe580', 'shatter'],
    [62038047, 'cloth', 'hammer', '#b74b38', '#ffb344', 'search'],
    [94801854, 'straw', 'beads', '#a65d3a', '#ffe580', 'revival'],
    [99423156, 'tall', 'wisps', '#b74b38', '#ffb344', 'spell-rune'],
    [59843383, 'crest', 'sun', '#d39a31', '#ffe775', 'dragon-flame'],
    [5177985, 'beard', 'blades', '#a65d3a', '#ffe580', 'blade'],
    [26326541, 'wreath', 'fire', '#e24a22', '#ffd32a', 'blade'],
    [90407382, 'crest', 'kick', '#596281', '#9bfbff', 'impact'],
    [5325155, 'mask', 'webs', '#418678', '#baff90', 'pincer']
  ]],
  ['shark', [
    [34290067, 'skull', 'fins', '#25768c', '#7affbd', 'water']
  ]],
  ['sheep', [
    [67284107, 'horns', 'swarm', '#b3a9a2', '#7affdc', 'revival']
  ]],
  ['ship', [
    [95784714, 'ghost', 'sails', '#247f91', '#6afaf2', 'water', true],
    [23379054, 'hood', 'passenger', '#7595bb', '#c6ffff', 'dark-hole']
  ]],
  ['skull', [
    [26293219, 'flame', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [22339232, 'horns', 'wisps', '#774cac', '#f896fa', 'dark-hole']
  ]],
  ['sphinx', [
    [100458003, 'nemes', 'wings', '#d39a31', '#ffe775', 'shield']
  ]],
  ['spider', [
    [77092311, 'skull', 'webs', '#418678', '#baff90', 'pincer']
  ]],
  ['spirit', [
    [66646087, 'star', 'wings', '#774cac', '#f896fa', 'stardust'],
    [81005500, 'tall', 'sweets', '#fe7f2d', '#b8ff51', 'search']
  ]],
  ['stag', [
    [5817857, 'horns', 'core', '#a65d3a', '#ffe580', 'shatter']
  ]],
  ['tiger', [
    [47693640, 'stripes', 'claws', '#a65d3a', '#ffe580', 'pincer']
  ]],
  ['titan', [
    [45154513, 'horns', 'claws', '#902741', '#ff7785', 'dark-magic'],
    [37675138, 'tusks', 'club', '#8d5145', '#f6b266', 'impact'],
    [69133798, 'stone', 'pagoda', '#8d5145', '#f6b266', 'impact'],
    [39943352, 'slime', 'bubbles', '#247f91', '#6afaf2', 'water'],
    [71200730, 'void', 'eyes', '#363153', '#ff4c64', 'dark-hole'],
    [74889525, 'crown', 'mantle', '#d39a31', '#ffe775', 'shatter'],
    [23064604, 'crest', 'mantle', '#363153', '#ff4c64', 'dark-hole'],
    [39475024, 'skull', 'ribs', '#b3a9a2', '#7affdc', 'impact'],
    [70595331, 'stitches', 'maw', '#418678', '#baff90', 'revival'],
    [73445448, 'bolts', 'arc', '#596281', '#9bfbff', 'lightning'],
    [29208536, 'tall', 'stones', '#8d5145', '#f6b266', 'shatter'],
    [5309481, 'horns', 'throne', '#774cac', '#f896fa', 'dark-magic'],
    [57281778, 'dragon', 'ribs', '#613692', '#cb93ff', 'shatter'],
    [43363035, 'mane', 'chains', '#8d5145', '#f6b266', 'impact'],
    [17733394, 'bark', 'roots', '#8d5145', '#f6b266', 'impact']
  ]],
  ['tome', [
    [29081251, 'teeth', 'keys', '#774cac', '#f896fa', 'search']
  ]],
  ['tower', [
    [51849482, 'flood', 'bells', '#247f91', '#6afaf2', 'torrential-tribute'],
    [63012333, 'skull', 'wisps', '#b3a9a2', '#7affdc', 'dark-hole']
  ]],
  ['twins', [
    [44436472, 'horns', 'wisps', '#774cac', '#f896fa', 'revival'],
    [33734439, 'skull', 'legs', '#b3a9a2', '#7affdc', 'impact'],
    [49959355, 'stitches', 'music', '#613692', '#cb93ff', 'revival'],
    [81616639, 'veil', 'bouquet', '#af5c85', '#ffbfc7', 'revival'],
    [14575467, 'tall', 'heart', '#7595bb', '#c6ffff', 'revival']
  ]],
  ['vampire', [
    [38250531, 'crest', 'spear', '#902741', '#ff7785', 'blade'],
    [32302078, 'half', 'pistol', '#434b94', '#81bffe', 'cyber-beam'],
    [19153634, 'tall', 'cloak', '#774cac', '#f896fa', 'dark-magic'],
    [14212201, 'void', 'swarm', '#363153', '#ff4c64', 'dark-magic'],
    [73082255, 'horns', 'wings', '#774cac', '#f896fa', 'dark-hole'],
    [58947797, 'crown', 'cloak', '#902741', '#ff7785', 'dark-magic'],
    [22056710, 'horns', 'throne', '#363153', '#ff4c64', 'revival'],
    [33438666, 'hood', 'sickle', '#902741', '#ff7785', 'blade'],
    [53839837, 'curls', 'mantle', '#902741', '#ff7785', 'revival'],
    [6917479, 'helmet', 'cloak', '#902741', '#ff7785', 'blade'],
    [79523365, 'scar', 'spear', '#902741', '#ff7785', 'revival'],
    [88728507, 'mitre', 'staff', '#613692', '#cb93ff', 'spell-rune'],
    [4918855, 'beard', 'throne', '#902741', '#ff7785', 'dark-hole'],
    [34294855, 'half', 'chains', '#774cac', '#f896fa', 'dark-magic']
  ]],
  ['wall', [
    [60681372, 'stone', 'roots', '#596281', '#9bfbff', 'shield']
  ]],
  ['wheel', [
    [99721536, 'helmet', 'rider', '#b3a9a2', '#7affdc', 'impact'],
    [52512994, 'cat', 'blaze', '#a65d3a', '#ffe580', 'dragon-flame'],
    [30607616, 'yokai', 'carriage', '#8d5145', '#f6b266', 'impact'],
    [63804806, 'flame', 'rider', '#e24a22', '#ffd32a', 'typhoon']
  ]],
  ['wight', [
    [59969392, 'horns', 'wings', '#b3a9a2', '#7affdc', 'lightning'],
    [36021814, 'crown', 'throne', '#774cac', '#f896fa', 'dark-magic'],
    [19093698, 'straw', 'stalks', '#c59866', '#ffe1a0', 'revival'],
    [68989981, 'crest', 'sword', '#a65d3a', '#ffe580', 'blade'],
    [62782218, 'tall', 'baton', '#902741', '#ff7785', 'lightning'],
    [99899504, 'flame', 'fire', '#e24a22', '#ffd32a', 'dragon-flame'],
    [32274490, 'hood', 'rags', '#b3a9a2', '#7affdc', 'impact'],
    [40991587, 'veil', 'roses', '#902741', '#ff7785', 'shield'],
    [6128460, 'chef', 'bread', '#c59866', '#ffe1a0', 'search'],
    [22970795, 'helm', 'halo', '#97a8c7', '#74dfff', 'revival'],
    [57473560, 'tiara', 'cloak', '#434b94', '#81bffe', 'revival'],
    [90243945, 'curls', 'petals', '#af5c85', '#ffbfc7', 'shield'],
    [31339260, 'helmet', 'sword', '#b3a9a2', '#7affdc', 'blade']
  ]],
  ['wolf', [
    [72913666, 'fangs', 'moon', '#613692', '#cb93ff', 'moon'],
    [55696885, 'skull', 'miasma', '#418678', '#baff90', 'pincer'],
    [40575313, 'ghost', 'swarm', '#434b94', '#81bffe', 'dark-magic'],
    [70645913, 'ears', 'chain', '#902741', '#ff7785', 'search']
  ]],
  ['wyrm', [
    [61103515, 'ghost', 'wisps', '#7595bb', '#c6ffff', 'dragon-burst'],
    [91575236, 'horns', 'sun', '#363153', '#ff4c64', 'dragon-burst'],
    [96334243, 'fins', 'tentacles', '#247f91', '#6afaf2', 'torrential-tribute'],
    [32355828, 'bone', 'ribs', '#b3a9a2', '#7affdc', 'dragon-burst'],
    [95218695, 'stone', 'spikes', '#8d5145', '#f6b266', 'shatter'],
    [3096468, 'fins', 'pearls', '#25768c', '#7affbd', 'water']
  ]],
];

export const cryptGroups = crypt.map(([form, studies]) => [
  'crypt12-' + form, 'spirit', 'dark-magic',
  studies.map(([code, crown, detail, body, accent, attack, link]) =>
    [code, ['crypt12', form, crown, detail].join('-'), body, accent, attack, link])
]);
