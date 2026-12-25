// Beast-Warrior interpretations for catalogue entries without a local print.
// A row specifies the native key, anatomy, stance, relief, coat and trim,
// attack motif and, for Link monsters only, the projection arrows.
const studies = [
  ['giant', [
    [89718302, 'ox', 'flex', 'coin', '#b6793c', '#ffce5b', 'time-magic'],
    [59834564, 'bear', 'flex', 'flame', '#f66731', '#ffd348', 'dragon-flame'],
    [49888191, 'elephant', 'stride', 'cuff', '#847176', '#f7ad46', 'impact'],
    [61468779, 'bull', 'bow', 'mountain', '#388275', '#eabe5e', 'ancient-forest-destruction'],
    [76184692, 'cyclops', 'flex', 'cuff', '#c9946c', '#54c2ad', 'impact'],
    [71395725, 'lion', 'turn', 'plume', '#b6793c', '#ffce5b', 'impact'],
    [45121025, 'ogre', 'dash', 'fang', '#393760', '#9978f5', 'dark-magic'],
    [76232340, 'ogre', 'tall', 'relic', '#945336', '#f89851', 'impact'],
    [38775407, 'ogre', 'stride', 'sun', '#bf8936', '#58dfdf', 'faith-light'],
    [73659078, 'bear', 'turn', 'mountain', '#c1e9f1', '#54a6ed', 'water'],
    [30604579, 'goat', 'flex', 'bolts', '#f7eacb', '#e7ac48', 'lightning']
  ]],
  ['cat', [
    [38837163, 'puma', 'leap', 'claw', '#e1cda8', '#68d5ae', 'pincer'],
    [16796157, 'puma', 'sweep', 'gem', '#d3a74f', '#fff0a1', 'pincer'],
    [38480590, 'panther', 'turn', 'scarf', '#7955a4', '#caa0ff', 'blade'],
    [43352213, 'lynx', 'dash', 'claw', '#c9946c', '#54c2ad', 'pincer'],
    [42035044, 'panther', 'stride', 'crescent', '#41495b', '#e68e52', 'blade'],
    [77482666, 'panther', 'leap', 'pennant', '#318e9f', '#81f3cd', 'typhoon'],
    [101402082, 'tiger', 'sit', 'fan', '#ede4ed', '#7a9feb', 'shatter']
  ]],
  ['marshal', [
    [33545259, 'lion', 'tall', 'crown', '#b13842', '#fcba54', 'blade'],
    [6438003, 'jackal', 'turn', 'fan', '#802d47', '#ff804a', 'dark-magic'],
    [13923256, 'rooster', 'lean', 'scroll', '#318e9f', '#81f3cd', 'search'],
    [60033398, 'boar', 'sweep', 'crest', '#b13842', '#fcba54', 'dragon-flame'],
    [77539547, 'fox', 'bow', 'fan', '#318e9f', '#81f3cd', 'shield'],
    [32422602, 'crane', 'tall', 'fan', '#419788', '#bbea5a', 'typhoon'],
    [76416959, 'ox', 'flex', 'beard', '#388275', '#eabe5e', 'blade'],
    [40140448, 'tiger', 'stride', 'pearl', '#3e83c6', '#60eaff', 'water'],
    [82791472, 'leopard', 'dash', 'pennant', '#7955a4', '#caa0ff', 'dark-hole'],
    [79582540, 'warthog', 'flex', 'disk', '#585471', '#b5c3df', 'impact'],
    [2801664, 'bear', 'leap', 'beard', '#419788', '#bbea5a', 'heavy-storm'],
    [40428851, 'rabbit', 'bow', 'pennant', '#f7eacb', '#e7ac48', 'faith-light']
  ]],
  ['pair', [
    [65711558, 'wyrm', 'turn', 'twin', '#419788', '#bbea5a', 'dragon-burst', true],
    [91237821, 'imp', 'crouch', 'hat', '#7955a4', '#caa0ff', 'impact'],
    [66707058, 'imp', 'lean', 'visor', '#41495b', '#e68e52', 'dark-magic']
  ]],
  ['guardian', [
    [3431737, 'tiger', 'crouch', 'bolts', '#dd8f37', '#ffbd41', 'lightning'],
    [100200293, 'lion', 'stride', 'pennant', '#cf4440', '#ff9f4e', 'blade'],
    [39015, 'wolf', 'tall', 'disk', '#585471', '#b5c3df', 'shield'],
    [53388413, 'lion', 'tall', 'cross', '#cf4440', '#ff9f4e', 'blade'],
    [25123713, 'lion', 'turn', 'cuff', '#bf8936', '#58dfdf', 'shield'],
    [82970905, 'grizzly', 'bow', 'scarf', '#c1e9f1', '#54a6ed', 'water'],
    [14977074, 'wyrm', 'turn', 'crescent', '#b13842', '#fcba54', 'blade'],
    [93927067, 'bull', 'turn', 'crown', '#393760', '#9978f5', 'blade'],
    [57839750, 'grizzly', 'crouch', 'pearl', '#6491bb', '#4ce8f5', 'water'],
    [26378150, 'bull', 'flex', 'twin', '#41495b', '#e68e52', 'blade']
  ]],
  ['mystic', [
    [7183277, 'stag', 'bow', 'star', '#e1cda8', '#68d5ae', 'sanctuary-protection'],
    [73431236, 'cat', 'crouch', 'anvil', '#945336', '#f89851', 'search'],
    [97240499, 'bull', 'turn', 'lyre', '#d3a74f', '#fff0a1', 'faith-light'],
    [80538047, 'marten', 'leap', 'spiral', '#2aa599', '#fee45c', 'typhoon'],
    [20345391, 'seal', 'bow', 'scroll', '#585471', '#b5c3df', 'search']
  ]],
  ['banquet', [
    [52495649, 'bull', 'flex', 'cloche', '#75335c', '#e9628a', 'shatter'],
    [26223582, 'goat', 'bow', 'tureen', '#3e83c6', '#60eaff', 'water'],
    [89016236, 'rooster', 'turn', 'cloche', '#945336', '#f89851', 'revival']
  ]],
  ['centaur', [
    [78651105, 'lion', 'flex', 'crown', '#dd8f37', '#ffbd41', 'impact'],
    [19028307, 'lion', 'stride', 'turbine', '#bccde0', '#5ebdf7', 'cyber-beam'],
    [91754175, 'hound', 'dash', 'flame', '#aa6143', '#e9ae5a', 'dragon-flame'],
    [33129626, 'rabbit', 'turn', 'moon', '#ede4ed', '#7a9feb', 'moon'],
    [16956455, 'stag', 'bow', 'staff', '#c9946c', '#54c2ad', 'dark-magic'],
    [63749102, 'jackal', 'leap', 'galaxy', '#393760', '#9978f5', 'stardust'],
    [63972571, 'lion', 'tall', 'pennant', '#b6793c', '#ffce5b', 'shatter'],
    [98225108, 'lion', 'dash', 'plume', '#d3a74f', '#fff0a1', 'impact'],
    [43708640, 'ox', 'flex', 'crest', '#aa6143', '#e9ae5a', 'impact'],
    [36776089, 'swan', 'leap', 'wing', '#f7eacb', '#e7ac48', 'stardust'],
    [87209160, 'fox', 'dash', 'turbine', '#d76a32', '#f9d051', 'dragon-flame']
  ]],
  ['tide', [
    [74416224, 'ray', 'dash', 'lance', '#585471', '#b5c3df', 'blade'],
    [25853045, 'ray', 'flex', 'disk', '#536c96', '#91edff', 'cyber-beam'],
    [1269512, 'ray', 'sweep', 'crest', '#f7eacb', '#e7ac48', 'stardust'],
    [50532786, 'shark', 'flex', 'fang', '#3e83c6', '#60eaff', 'water'],
    [22842214, 'seal', 'turn', 'lance', '#318e9f', '#81f3cd', 'water'],
    [23672629, 'shark', 'dash', 'lance', '#536c96', '#91edff', 'water']
  ]],
  ['flame', [
    [6353603, 'bear', 'flex', 'claw', '#875147', '#fbc36a', 'pincer'],
    [66762372, 'boar', 'dash', 'fang', '#945336', '#f89851', 'impact'],
    [92572371, 'buffalo', 'turn', 'crest', '#413957', '#e04879', 'shatter'],
    [58504745, 'cardinal', 'leap', 'pennant', '#cf4440', '#ff9f4e', 'heavy-storm'],
    [93751476, 'stag', 'stride', 'pearl', '#e1cda8', '#68d5ae', 'revival'],
    [49785720, 'coyote', 'crouch', 'collar', '#c9946c', '#54c2ad', 'dragon-flame'],
    [43748308, 'wyrm', 'tall', 'beard', '#cf4440', '#ff9f4e', 'dragon-burst'],
    [46241344, 'eagle', 'bow', 'wing', '#41495b', '#e68e52', 'feather-duster', true],
    [61472381, 'eland', 'lean', 'gem', '#d3a74f', '#fff0a1', 'search'],
    [98093548, 'elephant', 'flex', 'disk', '#847176', '#f7ad46', 'impact'],
    [70355994, 'gorilla', 'crouch', 'cuff', '#484997', '#81defd', 'shatter'],
    [17475251, 'hawk', 'stride', 'wing', '#dd8f37', '#ffbd41', 'typhoon'],
    [74168099, 'horse', 'tall', 'crown', '#802d47', '#ff804a', 'search'],
    [89856523, 'kirin', 'bow', 'star', '#419788', '#bbea5a', 'stardust'],
    [39699564, 'leopard', 'leap', 'claw', '#dd8f37', '#ffbd41', 'blade'],
    [37057743, 'lion', 'tall', 'crown', '#d76a32', '#f9d051', 'dragon-flame'],
    [35488287, 'panda', 'turn', 'ring', '#e1cda8', '#68d5ae', 'impact'],
    [20265095, 'peacock', 'sweep', 'train', '#2aa599', '#fee45c', 'feather-duster', true],
    [62694833, 'ram', 'lean', 'spiral', '#aa6143', '#e9ae5a', 'shatter'],
    [44860890, 'raven', 'dash', 'wing', '#41495b', '#e68e52', 'revival'],
    [66084673, 'rhino', 'crouch', 'fang', '#847176', '#f7ad46', 'impact'],
    [30929786, 'rooster', 'leap', 'pennant', '#b13842', '#fcba54', 'search'],
    [75132317, 'cobra', 'sweep', 'bead', '#419788', '#bbea5a', 'dark-magic'],
    [1662004, 'fox', 'bow', 'wisps', '#f7eacb', '#e7ac48', 'revival'],
    [2521011, 'swallow', 'leap', 'wing', '#484997', '#81defd', 'spark-bolt'],
    [93877990, 'swan', 'turn', 'wing', '#ede4ed', '#7a9feb', 'faith-light'],
    [96381979, 'tiger', 'flex', 'crown', '#dd8f37', '#ffbd41', 'blade'],
    [93294869, 'wolf', 'stride', 'plume', '#585471', '#b5c3df', 'dragon-flame']
  ]],
  ['mirror', [
    [23979249, 'fox', 'dash', 'gem', '#b13842', '#fcba54', 'revival'],
    [70026064, 'rabbit', 'bow', 'moon', '#7955a4', '#caa0ff', 'moon'],
    [9418365, 'crane', 'turn', 'fan', '#ede4ed', '#7a9feb', 'stardust'],
    [92586237, 'cyclops', 'crouch', 'wheel', '#536c96', '#91edff', 'impact'],
    [53678698, 'wolf', 'flex', 'bolts', '#484997', '#81defd', 'lightning'],
    [29981935, 'swallow', 'leap', 'wing', '#476eb1', '#56c6f7', 'typhoon'],
    [32339440, 'lion', 'tall', 'crest', '#f7eacb', '#e7ac48', 'search'],
    [71095768, 'kirin', 'sweep', 'pennant', '#e58ea6', '#d679c9', 'faith-light', true],
    [68618157, 'peacock', 'tall', 'sun', '#d3a74f', '#fff0a1', 'revival'],
    [1855932, 'tiger', 'stride', 'flame', '#cf4440', '#ff9f4e', 'dragon-flame'],
    [75840616, 'wyrm', 'leap', 'beard', '#3e83c6', '#60eaff', 'heavy-storm'],
    [73289035, 'jackal', 'lean', 'moon', '#476eb1', '#56c6f7', 'moon']
  ]],
  ['sprite', [
    [39643167, 'rabbit', 'turn', 'heart', '#e58ea6', '#d679c9', 'search'],
    [95841282, 'cat', 'crouch', 'bell', '#f0df9d', '#f68589', 'pincer'],
    [64514892, 'bear', 'crouch', 'bucket', '#f66731', '#ffd348', 'water', true],
    [53776969, 'lion', 'leap', 'heart', '#7955a4', '#caa0ff', 'search', true],
    [16923472, 'cat', 'stride', 'spring', '#484997', '#81defd', 'shatter']
  ]],
  ['oracle', [
    [32995007, 'wolf', 'tall', 'star', '#393760', '#9978f5', 'dark-magic'],
    [73176465, 'cat', 'turn', 'plume', '#bccde0', '#5ebdf7', 'faith-light'],
    [47330808, 'baboon', 'bow', 'sun', '#2aa599', '#fee45c', 'faith-light'],
    [9264485, 'jackal', 'stride', 'crest', '#dd8f37', '#ffbd41', 'shield'],
    [98745000, 'jackal', 'tall', 'crown', '#d3a74f', '#fff0a1', 'faith-light'],
    [99792080, 'horse', 'crouch', 'mirror', '#7955a4', '#caa0ff', 'dark-magic'],
    [62393472, 'horse', 'bow', 'mirror', '#b99ddd', '#ffa4d3', 'faith-light'],
    [52575195, 'rabbit', 'leap', 'plume', '#e58ea6', '#d679c9', 'faith-light'],
    [58996430, 'wolf', 'leap', 'claw', '#ede4ed', '#7a9feb', 'faith-light']
  ]],
  ['circus', [
    [19491080, 'rabbit', 'bow', 'hat', '#e64d46', '#fce077', 'spell-rune'],
    [31533473, 'imp', 'leap', 'yoyo', '#75335c', '#e9628a', 'impact'],
    [30109445, 'fox', 'sweep', 'fan', '#2aa599', '#fee45c', 'blade', true],
    [42759961, 'cat', 'turn', 'plume', '#e58ea6', '#d679c9', 'search'],
    [93172951, 'tiger', 'dash', 'meteor', '#d76a32', '#f9d051', 'stardust'],
    [33103459, 'horse', 'bow', 'corn', '#dd8f37', '#ffbd41', 'faith-light'],
    [55997110, 'tiger', 'flex', 'crest', '#cf4440', '#ff9f4e', 'blade'],
    [67808837, 'bear', 'tall', 'crown', '#945336', '#f89851', 'impact'],
    [10731333, 'ox', 'leap', 'gem', '#75335c', '#e9628a', 'dark-magic'],
    [44364077, 'tiger', 'turn', 'hat', '#d76a32', '#f9d051', 'shield'],
    [7714344, 'unicorn', 'tall', 'plume', '#ede4ed', '#7a9feb', 'stardust']
  ]],
  ['athlete', [
    [67136033, 'bear', 'flex', 'ball', '#dd8f37', '#ffbd41', 'impact'],
    [3534077, 'wolf', 'crouch', 'pennant', '#847176', '#f7ad46', 'revival'],
    [84173492, 'panda', 'dash', 'bead', '#b13842', '#fcba54', 'impact'],
    [36539330, 'panda', 'leap', 'cuff', '#476eb1', '#56c6f7', 'impact'],
    [43714890, 'troll', 'flex', 'ball', '#77954d', '#d0e56e', 'shatter'],
    [66401502, 'panther', 'sweep', 'claw', '#b13842', '#fcba54', 'pincer']
  ]],
  ['stellar', [
    [15871676, 'bull', 'stride', 'bead', '#d76a32', '#f9d051', 'search'],
    [47579719, 'buffalo', 'lean', 'star', '#f7eacb', '#e7ac48', 'stardust'],
    [70908596, 'stag', 'tall', 'scroll', '#bccde0', '#5ebdf7', 'search'],
    [26329679, 'ox', 'flex', 'disk', '#536c96', '#91edff', 'shield']
  ]],
  ['alloy', [
    [96428622, 'cyclops', 'flex', 'turbine', '#bccde0', '#5ebdf7', 'cyber-beam'],
    [54919528, 'hound', 'dash', 'badge', '#536c96', '#91edff', 'cyber-beam'],
    [91025875, 'wolf', 'crouch', 'badge', '#41495b', '#e68e52', 'search'],
    [90303227, 'wolf', 'leap', 'bolts', '#ede4ed', '#7a9feb', 'lightning'],
    [98588427, 'bull', 'flex', 'turbine', '#d3a74f', '#fff0a1', 'cyber-beam'],
    [293542, 'wolf', 'stride', 'turbine', '#393760', '#9978f5', 'cyber-beam'],
    [52331012, 'wolf', 'flex', 'disk', '#536c96', '#91edff', 'cyber-beam', true]
  ]],
  ['feral', [
    [26302107, 'hound', 'crouch', 'collar', '#41495b', '#e68e52', 'impact'],
    [69247929, 'wolf', 'flex', 'extra', '#bccde0', '#5ebdf7', 'pincer'],
    [84385264, 'wolf', 'leap', 'claw', '#75335c', '#e9628a', 'pincer'],
    [4931562, 'goat', 'stride', 'mountain', '#875147', '#fbc36a', 'impact'],
    [70969517, 'drake', 'crouch', 'mountain', '#67688a', '#b3d5e6', 'impact'],
    [7576264, 'buffalo', 'flex', 'fang', '#945336', '#f89851', 'impact'],
    [88975532, 'wolf', 'stride', 'crescent', '#413957', '#e04879', 'trap-rune'],
    [3784434, 'rhino', 'dash', 'collar', '#847176', '#f7ad46', 'shatter'],
    [15947754, 'wolf', 'turn', 'moon', '#484997', '#81defd', 'moon'],
    [56369281, 'wolf', 'dash', 'twin', '#67688a', '#b3d5e6', 'blade']
  ]],
  ['rogue', [
    [8728498, 'jackal', 'stride', 'sash', '#585471', '#b5c3df', 'blade', true],
    [13386503, 'jackal', 'dash', 'wisps', '#585471', '#b5c3df', 'revival'],
    [2356994, 'tengu', 'leap', 'fan', '#802d47', '#ff804a', 'typhoon'],
    [73018302, 'hawk', 'turn', 'quill', '#bccde0', '#5ebdf7', 'feather-duster'],
    [11987744, 'hound', 'turn', 'scarf', '#b6793c', '#ffce5b', 'spell-rune'],
    [3606209, 'panther', 'sweep', 'wisps', '#7955a4', '#caa0ff', 'dark-magic'],
    [10028593, 'tengu', 'sweep', 'wing', '#cf4440', '#ff9f4e', 'feather-duster'],
    [83135907, 'imp', 'crouch', 'bolts', '#aa6143', '#e9ae5a', 'shatter'],
    [27416701, 'shiba', 'crouch', 'scarf', '#dd8f37', '#ffbd41', 'blade'],
    [84794011, 'ox', 'lean', 'crescent', '#41495b', '#e68e52', 'dark-magic'],
    [9848939, 'fox', 'tall', 'quill', '#77954d', '#d0e56e', 'blade']
  ]],
  ['rider', [
    [73779005, 'wyrm', 'tall', 'pennant', '#cf4440', '#ff9f4e', 'dragon-flame'],
    [58601383, 'wyrm', 'dash', 'spiral', '#484997', '#81defd', 'dragon-burst'],
    [94905343, 'bull', 'stride', 'fang', '#875147', '#fbc36a', 'impact'],
    [15185344, 'horse', 'tall', 'crown', '#ede4ed', '#7a9feb', 'faith-light']
  ]],
  ['inferno', [
    [18621798, 'elephant', 'flex', 'sun', '#e64d46', '#fce077', 'dragon-flame'],
    [69000994, 'lion', 'dash', 'crown', '#d76a32', '#f9d051', 'dragon-burst'],
    [38910263, 'gorilla', 'leap', 'bead', '#dd8f37', '#ffbd41', 'dragon-flame'],
    [66413481, 'imp', 'turn', 'mask', '#802d47', '#ff804a', 'shatter'],
    [2881864, 'goat', 'flex', 'anchor', '#f66731', '#ffd348', 'dragon-flame'],
    [89770167, 'jackal', 'dash', 'crescent', '#cf4440', '#ff9f4e', 'blade'],
    [98012938, 'lion', 'bow', 'anvil', '#aa6143', '#e9ae5a', 'dragon-flame']
  ]],
  ['arena', [
    [3779662, 'boar', 'lean', 'visor', '#413957', '#e04879', 'impact'],
    [90582719, 'bear', 'flex', 'eyepatch', '#945336', '#f89851', 'pincer'],
    [52502677, 'lynx', 'stride', 'sash', '#c9946c', '#54c2ad', 'blade'],
    [72246674, 'ram', 'leap', 'pennant', '#388275', '#eabe5e', 'shield', true],
    [25924653, 'rhino', 'crouch', 'crest', '#b6793c', '#ffce5b', 'shatter'],
    [27346636, 'lion', 'flex', 'sun', '#b13842', '#fcba54', 'dragon-flame'],
    [78868776, 'lion', 'stride', 'claw', '#dd8f37', '#ffbd41', 'blade'],
    [67385964, 'scorpion', 'turn', 'fang', '#7955a4', '#caa0ff', 'pincer'],
    [30864377, 'leopard', 'tall', 'plume', '#413957', '#e04879', 'search']
  ]],
  ['patrol', [
    [39706423, 'hound', 'turn', 'turbine', '#536c96', '#91edff', 'cyber-beam'],
    [34251483, 'imp', 'stride', 'crest', '#77954d', '#d0e56e', 'impact'],
    [43464884, 'troll', 'lean', 'bead', '#318e9f', '#81f3cd', 'spell-rune']
  ]],
  ['wheel', [
    [34001672, 'imp', 'flex', 'crown', '#d3a74f', '#fff0a1', 'impact'],
    [51473858, 'imp', 'dash', 'bolts', '#cf4440', '#ff9f4e', 'shatter']
  ]],
  ['sphinx', [
    [1409474, 'cat', 'crouch', 'flame', '#f66731', '#ffd348', 'dragon-flame'],
    [77121851, 'lion', 'stride', 'scorpion', '#802d47', '#ff804a', 'dragon-flame'],
    [64538914, 'tiger', 'leap', 'scorpion', '#dd8f37', '#ffbd41', 'shatter'],
    [71181155, 'eagle', 'leap', 'cross', '#ede4ed', '#7a9feb', 'feather-duster'],
    [34961968, 'horse', 'tall', 'bolts', '#bccde0', '#5ebdf7', 'lightning'],
    [18430390, 'rhino', 'flex', 'wing', '#f7eacb', '#e7ac48', 'heavy-storm']
  ]],
  ['crystal', [
    [32314730, 'rhino', 'flex', 'gem', '#476eb1', '#56c6f7', 'shield'],
    [30936186, 'wolf', 'stride', 'crest', '#c1e9f1', '#54a6ed', 'search'],
    [38026562, 'wyrm', 'turn', 'bead', '#dd8f37', '#ffbd41', 'dragon-burst']
  ]],
  ['dancer', [
    [11317977, 'sheep', 'bow', 'bead', '#413957', '#e04879', 'revival'],
    [11439455, 'cat', 'leap', 'star', '#3e83c6', '#60eaff', 'moon'],
    [51777272, 'cat', 'turn', 'moon', '#b99ddd', '#ffa4d3', 'blade'],
    [94919024, 'fox', 'dash', 'flame', '#b13842', '#fcba54', 'dragon-flame'],
    [14152693, 'hawk', 'sweep', 'wing', '#33af80', '#bbf479', 'feather-duster'],
    [8379983, 'lion', 'tall', 'sun', '#d3a74f', '#fff0a1', 'faith-light'],
    [35618217, 'chick', 'turn', 'fan', '#e58ea6', '#d679c9', 'stardust'],
    [24550676, 'lion', 'leap', 'moon', '#dd8f37', '#ffbd41', 'shatter'],
    [54701958, 'liger', 'sweep', 'claw', '#f7eacb', '#e7ac48', 'pincer'],
    [97165977, 'panther', 'bow', 'plume', '#585471', '#b5c3df', 'blade'],
    [81196066, 'lynx', 'lean', 'perfume', '#b99ddd', '#ffa4d3', 'search'],
    [48427163, 'moth', 'turn', 'wing', '#7955a4', '#caa0ff', 'moon'],
    [88753594, 'lynx', 'dash', 'fang', '#393760', '#9978f5', 'blade'],
    [11876803, 'tiger', 'leap', 'scarf', '#e64d46', '#fce077', 'pincer'],
    [35763582, 'hound', 'stride', 'bead', '#bccde0', '#5ebdf7', 'shield'],
    [83190280, 'tiger', 'flex', 'crest', '#f7eacb', '#e7ac48', 'revival'],
    [84812868, 'rabbit', 'bow', 'bell', '#ede4ed', '#7a9feb', 'search'],
    [47705572, 'wolf', 'dash', 'claw', '#847176', '#f7ad46', 'blade'],
    [50546208, 'marten', 'leap', 'pennant', '#dd8f37', '#ffbd41', 'heavy-storm']
  ]],
  ['shogi', [
    [75253697, 'rhino', 'tall', 'tower', '#c9946c', '#54c2ad', 'impact'],
    [41493640, 'horse', 'leap', 'disk', '#b6793c', '#ffce5b', 'blade'],
    [32476434, 'rabbit', 'stride', 'lance', '#f7eacb', '#e7ac48', 'impact']
  ]],
  ['guard', [
    [59120809, 'lion', 'flex', 'triad', '#393760', '#9978f5', 'dark-hole', true],
    [68823957, 'badger', 'crouch', 'disk', '#c9946c', '#54c2ad', 'shield'],
    [53100061, 'lynx', 'leap', 'cross', '#dd8f37', '#ffbd41', 'blade'],
    [9978697, 'rabbit', 'bow', 'cross', '#e58ea6', '#d679c9', 'blade'],
    [26993374, 'ox', 'flex', 'cross', '#aa6143', '#e9ae5a', 'impact'],
    [5998840, 'imp', 'stride', 'cross', '#419788', '#bbea5a', 'search'],
    [42024143, 'wolf', 'dash', 'cross', '#536c96', '#91edff', 'shatter'],
    [52352005, 'lion', 'tall', 'cross', '#bccde0', '#5ebdf7', 'blade'],
    [87292536, 'marten', 'crouch', 'cross', '#c9946c', '#54c2ad', 'revival']
  ]],
  ['polar', [
    [80086070, 'bear', 'tall', 'wheel', '#c1e9f1', '#54a6ed', 'heavy-storm'],
    [81108658, 'bear', 'turn', 'turbine', '#394c74', '#49beee', 'cyber-beam'],
    [28715905, 'bear', 'flex', 'bolts', '#ede4ed', '#7a9feb', 'lightning'],
    [54700519, 'bear', 'crouch', 'disk', '#3e83c6', '#60eaff', 'shield'],
    [53087962, 'bear', 'stride', 'star', '#484997', '#81defd', 'stardust']
  ]],
  ['gale', [
    [85970321, 'marten', 'leap', 'scroll', '#ede4ed', '#7a9feb', 'search'],
    [65247798, 'marten', 'dash', 'crescent', '#388275', '#eabe5e', 'blade'],
    [92246806, 'marten', 'turn', 'twin', '#847176', '#f7ad46', 'blade'],
    [28630501, 'marten', 'sweep', 'quill', '#cf4440', '#ff9f4e', 'blade'],
    [23740893, 'raccoon', 'bow', 'mountain', '#77954d', '#d0e56e', 'ancient-forest-destruction'],
    [58981727, 'fox', 'tall', 'fan', '#2aa599', '#fee45c', 'typhoon'],
    [25244515, 'marten', 'crouch', 'claw', '#484997', '#81defd', 'pincer']
  ]],
  ['zodiac', [
    [74393852, 'boar', 'turn', 'quill', '#aa6143', '#e9ae5a', 'blade'],
    [85115440, 'bull', 'flex', 'cuff', '#b6793c', '#ffce5b', 'search'],
    [4367330, 'rabbit', 'leap', 'meteor', '#e58ea6', '#d679c9', 'spark-bolt'],
    [41375811, 'hound', 'dash', 'ring', '#476eb1', '#56c6f7', 'revival'],
    [48905153, 'wyrm', 'tall', 'lance', '#419788', '#bbea5a', 'shatter'],
    [14970113, 'gorilla', 'crouch', 'anvil', '#847176', '#f7ad46', 'impact'],
    [20155904, 'rooster', 'sweep', 'plume', '#cf4440', '#ff9f4e', 'blade'],
    [4145852, 'ram', 'bow', 'disk', '#ede4ed', '#7a9feb', 'shield'],
    [78872731, 'rat', 'turn', 'fang', '#41495b', '#e68e52', 'pincer'],
    [77150143, 'horse', 'stride', 'crest', '#f7eacb', '#e7ac48', 'blade'],
    [11510448, 'tiger', 'flex', 'turbine', '#dd8f37', '#ffbd41', 'dragon-burst'],
    [31755044, 'cobra', 'lean', 'scarf', '#7955a4', '#caa0ff', 'blade']
  ]]
];

export const clanGroups = studies.map(([style, rows]) => [
  'clan12-' + style, 'beast', 'impact',
  rows.map(([id, species, stance, relief, coat, trim, cue, link]) => [
    id, ['clan12', style, species, stance, relief].join('-'), coat, trim, cue, link
  ])
]);
