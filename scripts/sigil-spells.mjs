// These emblems only decorate proxies. Match the printed title before any
// effects because other cards are frequently referenced in the effect text.
const themes = [
  ['Grimoire', /book|grimoire|tome\b|library|codex|chapter|story|page\b|volume\b/],
  ['Parchemin', /scroll|recipe|recette|decree|message|letter|contract|pact\b|script|map\b|oath|agreement|order\b|proclamation|history|rules|treaty|edict/],
  ['Clé', /\bkey|key\b|lock|prison|cage/],
  ['Sablier', /time|hour|clock|future|yesterday|tomorrow|history|past\b|temporal|countdown|delay/],
  ['Fiole', /potion|elixir|tonic|bottle|flask|poison|virus|chemical|acid\b|medicine|cure\b|liquid|vial|vitamin|pollen|serum/],
  ['Urne', /\bpot\b|\bjar|cauldron|kettle|vase|\burn\b|barrel|pitcher|bowl|food|feast|dinner|hungry|chef|kitchen|meal|cooking|soup|sweets/],
  ['Lyre', /music|song|hymn|tune\b|flute|harp|symphon|melod|concerto|drum|sound|sonic|voice|echo|anthem|opera|lyric|chime|concert|harmony|harmonic|diva|dance|performance|waltz/],
  ['Dé', /\bdie\b|dice|fortune|roulette|chance|jackpot|luck|fate\b|gambl|coin|lottery|game\b|poker|bingo|trick\b|guess|question|danger!/],
  ['Miroir', /mirror|glass|reflect|illusion|copy|duplicat|mimic|masquerade|mask\b/],
  ['Regard', /eye|vision|gaze|sight|mind\b|watch|dream|psychic|sleep|reveal|memory|memories|spy\b|hypno|insight|nightmare|brain/],
  ['Plume', /feather|wing|bird|raven|crow\b|eagle|hawk|falcon|angel|fallen|flight|flying|soar|breeze|tailwind|sky striker|aerial|paradise|harpie/],
  ['Diadème', /crown|king\b|regal|prince|majest|monarch|noble|pharaoh|queen|royal|suprem|sovereign|emperor|throne|tyrant|heir|duke|coronation|empress|boss\b|dominion/],
  ['Cœur', /heart|friend|trust|love|charm|smile|heal|life\b|purity|loyal|bond|grace|unity|promise|hope|wish/],
  ['Géode', /crystal|gem|prism|diamond|jewel|shard|treasure|ruby|gold\b|amber|sapphire|precious|emerald|jade|silver\b|stone\b|ore\b|quartz|pearl|opal|shimmer/],
  ['Flocon', /\bice\b|winter|snow|frost|freez|blizzard|glacier|cold\b|icy\b|arctic|chill|icicle/],
  ['Bourgeon', /bloom|sprout|flower|seed|petal|bamboo|rose\b|garden|blossom|aroma|forest|tree\b|plant|wood|leaf|leaves|vine\b|lily|herb|carnation|mushroom|orchid|flora|lotus|root\b|nature|autumn|fruit|spring|grass|meadow/],
  ['Vague', /water|tide|sea\b|tsunami|river|aqua|ocean|wave\b|abyss|marine|rain\b|flood|shark|fish|atlanti|island|splash|tears|deep\b|mist\b|torrent|whale|whirlpool/],
  ['Brasier', /fire|flame|volcan|inferno|eruption|burn|smelt|pyro|phoenix|lava|heat|blaz|magma|ember|furnace|kindl|ash\b|flare\b|ignition|salaman|combust/],
  ['Foudre', /thunder|lightning|bolt|flash|electr|watt|shock|charge|volt|strike\b|quak|spark|spright|rapid\b|blitz/],
  ['Tourbillon', /wind|storm|cyclone|typhoon|hurricane|whirl|tornado|weather|vortex|twist|gale\b|swirl|gust|cloud|spiral|trunade|turbine/],
  ['Astrolabe', /stellar|star|cosmo|sky\b|orbit|astral|galax|celest|satellit|comet|planet|zodiac|horoscope|universe|meteor|constell|nebula|nova\b|space\b/],
  ['Éclipse', /moon|lunar|night\b|twilight|eclipse|dusk|evening|midnight|crescent|shadow|darkness|dark\b|void|sinful|black\b|oblivion|terror/],
  ['Orbe solaire', /light\b|dawn|sun\b|solar|blessing|radiant|shining|day\b|shine|divine|bright|glory|halo\b|beacon|beam|ray\b|white\b|morning|illumin|brilliant|holy\b/],
  ['Portail', /door|gate\b|portal|teleport|transport|dimension|world\b|warp|gateway|realm|travel|road|journey|route|path\b|crossing|parallel|exit|entrance|bridge|escape/],
  ['Engrenage', /engine|machine|gear|mechan|factory|scrap|iron|metal|steel|auto|train|tool|morphtronic|speed|steam|repair|motor|recycl|grind|mech/],
  ['Circuit', /cyber|cynet|link|network|circuit|digital|code|signal|program|system|laser|controller|binary|data|matrix|drive|numeron|vylon|grid|quantum|vector|unit\b|switch/],
  ['Écusson', /armor|armour|shield|guard|protect|defen|barrier|shell|block|fortif|wall\b|sanctuary|cloak|mantle|veil|seal|helmet|rescue|safety|security|resistance|vest\b/],
  ['Lame de lumière', /sword|blade|arms\b|saber|sabre|dagger|axe\b|slash|cut\b|lance\b|spear|arrow|weapon|katana|bow\b|claw|fang|warrior|samurai|knight|combat|battle|attack|assault|fight|ambush|champion|brave\b|courage/],
  ['Sceptre', /wand|rod\b|scepter|sceptre|staff\b|wizard|mage\b|witch|sorcer|magician|magic\b|runick|artifact|relic|power\b|spell\b|mystic|hex\b|curse|forbidden|magical/],
  ['Porte sacrée', /temple|palace|city|tower|castle|shrine|hall\b|sanctum|fortress|town\b|building|chamber|heaven|altar|haven|home\b|ground\b|house\b|land\b|monument|domain|kingdom|dungeon|chess/],
  ['Pendule', /pendulum|swing|rhythm|balance|scale\b|judg|justice|trial\b|soul\b|spirit\b|chain/],
  ['Envol', /rank[- ]?up|level|launch|rise|ascen|progress|upgrade|advance|climb|awaken|transform|summon|evolu|return|reborn|reviv|reincarnat|restore|recovery|rebirth|resurrect|call\b/],
  ['Confluence', /fusion|polymerization|merge|contact|united|mix\b|combin|joint|synchro|synthes|chaos|change|overla|tuning|union|double|twin|xyz/],
  ['Calice', /ritual|ceremony|sacred|sacrifice|cup\b|offering|tribute|chalice|baptism|grail|oracle|prediction|prophe|worship|advent|divination|covenant/],
  ['Fracture', /explosion|blast|break|impact|destroy|destruction|burst|ruin|crush|shatter|disrupt|disaster|clash|crash|collision|fall\b|collapse|crack|damage|smash/],
  ['Éventail', /cards?\b|deck\b|draw|hand\b|deal|trade|shuffle|exchange|swap|gift|loot|greed|supply|choice/],
  ['Chrysalide', /dragon|beast|egg\b|hatch|dinosaur|cocoon|insect|butterfl|serpent|creature|fossil|mutant|chimera|animal/]
];

function classify({ name_en, name, desc, race, rng }) {
  const title = (name_en || name || '').toLowerCase();
  const rule = themes.find(([, match]) => match.test(title));
  if (rule) return rule[0];
  if (race === 'Ritual') return 'Calice';
  const text = (desc || '').toLowerCase();
  const hits = [
    ['Éventail', /\bdraw\b|discard \d|shuffle .* into the deck/],
    ['Regard', /reveal|look at|excavate|declare \d/],
    ['Confluence', /fusion summon|synchro summon|xyz summon/],
    ['Circuit', /link summon|link monster|link arrow/],
    ['Envol', /special summon|normal summon|return .*gy/],
    ['Géode', /add .*from your deck|add .* to your hand/],
    ['Clé', /negate|cannot activate/],
    ['Écusson', /cannot be destroyed|unaffected by|cannot target/],
    ['Fracture', /destroy |inflict /],
    ['Portail', /banish |return .* to the hand/],
    ['Cœur', /gain .*lp|pay .*lp/],
    ['Lame de lumière', /gain[s ]*.*atk|can attack|battles/],
    ['Sablier', /end phase|standby phase/]
  ];
  let choice;
  let position = Infinity;
  for (const [motif, pattern] of hits) {
    const start = text.search(pattern);
    if (start !== -1 && start < position) {
      choice = motif;
      position = start;
    }
  }
  if (choice) return choice;
  const fallback = race === 'Equip' ? ['Écusson','Lame de lumière','Sceptre','Diadème']
    : ['Calice','Géode','Astrolabe','Pendule','Sablier','Lyre'];
  return fallback[Math.floor(rng() * fallback.length)];
}
// Centred original emblems, in local coordinates. The renderer supplies a
// palette and shared gradients. No title or effect text is emitted into SVG.
export function spellSigil(c) {
  const { rng, a, b, light, dark, gold, ink } = c;
  const motif = classify(c);
  const metal = 'url(#metal)', gem = 'url(#gem)', pearl = 'url(#pearl)';
  const n = (min,max) => min + Math.floor(rng() * (max-min+1));
  const count = n(5,9), tilt = n(-9,9), turn = rng() < .5 ? -1 : 1;
  const path = (d,fill=metal,stroke=ink,width=4) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d,color=light,width=3) => path(d,'none',color,width);
  const oval = (x,y,rx,ry,fill=gem,stroke=ink,width=4) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const bead = (x,y,r,fill=gem,stroke=gold,width=3) => oval(x,y,r,r,fill,stroke,width);
  const g = (transform,s) => `<g transform="${transform}">${s}</g>`;
  const rot = (angle,s) => g(`rotate(${angle})`,s);
  const at = (x,y,s,scale=1) => g(`translate(${x} ${y}) scale(${scale})`,s);
  const pair = s => s + g('scale(-1 1)',s);
  const repeat = (k,fn) => Array.from({length:k},(_,i)=>fn(i)).join('');
  const ring = (k,fn) => repeat(k,i=>rot(+(i*360/k).toFixed(2),fn(i)));
  const glint = (x,y,r,color=light) =>
    at(x,y,path('M0-16L3-3 13 0 3 3 0 16 -3 3 -13 0 -3-3Z',color,'none'),r/16);
  const jewel = (x,y,r) => at(x,y,
    path('M0-33L24-6 18 16 0 33 -18 16 -24-6Z',gem,gold,3) +
    path('M0-30L4-4 -21-6Z',light,'none') +
    path('M4-4L20-6 0 28Z',dark,'none') +
    line('M-21-6L4-4 20-6M4-4L0 28',a,2),r/33);
  const sun = (x,y,r) => at(x,y,
    bead(0,0,32,metal,ink) + bead(0,0,25,gem,dark) +
    oval(-7,-11,11,6,light,'none') + line('M19 0Q20 15 4 19',b,3),r/32);
  const petal = (height,width) => path(`M0 0Q${-width} -43 0 ${-height} Q${width} -41 0 0Z`,gem,dark,3) +
    line(`M0 -11Q-10 -44 0 ${-height+7}`,light,3);
  const angle = n(19,37) * turn, radius = n(24,37), offset = n(-8,8);
  const runes = (x,y,k) => repeat(k,i=>at(x+i*18,y,rot(n(0,3)*90,line('M-5 5V-5H5L0 0',dark,3))));
  let s = '';
  switch (motif) {
    case 'Grimoire':
      s = pair(path('M0-58Q52-92 110-62V81Q55 53 0 91Z',gem) +
        path('M0-63Q52-106 103-73V63Q55 37 0 81Z',pearl) +
        line('M5 71Q60 33 99 56M10-60Q48-85 95-70',gold,4) +
        repeat(4,i=>line(`M28 ${-12+i*12}Q48 ${-26+i*12} ${n(78,94)} ${-20+i*12}`,dark,4)) +
        runes(30,-44,4)) +
        path('M-13-58V108L1 92 13 108V-58Z',gem) + sun(0,7,22);
      break;
    case 'Parchemin':
      s = rot(angle*.54,
        path('M-81-90H78Q39-69 76 96H-72Q-103 45-63-72Z',pearl) +
        path('M-82-94H76Q97-94 87-65H-85Q-99-84-82-94Z') +
        path('M-78 96Q-60 93-69 69H72Q100 85 75 96Z') +
        runes(-44,-40,6) + repeat(5,i=>line(`M-48 ${-18+i*13}h${n(48,90)}`,dark,5)) +
        path('M4 44L17 96 25 78 44 98 31 41Z',gem) + sun(18,37,29));
      break;
    case 'Clé':
      s = rot(angle*1.4,
        path('M-11-38H13V48H51V80H36V68H26V93H10V112H-10Z') +
        line('M-5-37V106') + bead(0,-49,54,metal) +
        bead(0,-49,40,dark,ink) + at(0,-49,ring(count,()=>bead(0,-41,7,pearl,ink,2))) +
        jewel(0,-49,31) + path('M-25 5H25V23H-25Z'));
      break;
    case 'Sablier':
      s = pair(path('M64-91H79L68 0 79 91H64L52 0Z') + bead(65,0,9)) +
        path('M-55-90C-54-9-4-12-4 0S-51 12-56 88H56C51 12 4 12 4 0S54-9 55-90Z',gem) +
        path(`M-45 ${-53+offset}Q0 -10 0 0Q31-20 41-60Q0-37-45 ${-53+offset}Z`,gold,dark,2) +
        path(`M-46 79Q0 ${-3-offset} 46 79Z`,metal,dark,2) +
        line('M0-7V42',gold,4) + line('M-43-76Q-40-36-14-17M-43 71Q-39 35-15 22',light,5) +
        ring(2,()=>path('M-77-82L-88-96 -71-108H71L88-96 77-82Z') + sun(0,-96,16));
      break;
    case 'Fiole':
      s = rot(angle*.5,path('M-28-116H28L22-78H-22Z') +
        path('M-26-83H26V-43C133 10 92 109 0 109S-133 10-26-43Z',pearl) +
        path(`M-69 ${5+offset}Q-46-12 0 2T69 ${-offset}C108 72 15 135-53 78Q-88 41-69 ${5+offset}Z`,gem) +
        path('M-38-90H38V-67H-38Z') + line('M-54 57Q-76 6-20-23',light,9) +
        repeat(7,()=>bead(n(-28,44),n(21,64),n(3,8),b,light,2)) + glint(36,-5,24));
      break;
    case 'Urne':
      s = pair(path('M49-57C141-101 123 41 64 27L66 12C97 1 113-56 61-35Z')) +
        path('M-65-73H65Q41-52 72-27Q105 32 46 90L63 103H-63L-46 90Q-105 32-72-27Q-41-52-65-73Z',gem) +
        oval(0,-78,79,22,metal) + oval(0,-79,56,11,ink,gold) +
        line('M-67-23Q0 4 67-23M-61 67Q0 85 61 67',gold,9) +
        pair(line('M25 39Q69 14 65 43Q57 62 44 43',light,5)) + jewel(0,32,32);
      break;
    case 'Lyre':
      s = line('M-77-65H77',gold,13) +
        repeat(count,i=>line(`M${-52+104*i/(count-1)}-64V69`,i%2?gold:light,4)) +
        pair(path('M0 107Q-125 86-76-49C-58-85-98-61-87-90C-70-117-30-90-48-48Q-93 60 0 56Z') +
          bead(-65,-78,13) + line('M-78 0Q-88 45-52 68',light,5)) + jewel(0,75,32);
      break;
    case 'Dé':
      s = path('M0-111L102-58 99 53 0 111-99 53-102-58Z',gem) +
        path('M0-111L102-58 0-4-102-58Z',pearl) +
        path('M0-4L102-58 99 53 0 111Z',metal) +
        oval(0,-58,23,12,dark,gold) +
        pair(oval(23,4,10,14,ink,light,3) + oval(75,24,10,14,ink,light,3) +
          oval(23,69,10,14,ink,light,3) + oval(75,-29,10,14,ink,light,3)) +
        oval(turn*50,20,10,14,ink,light,3);
      break;
    case 'Miroir':
      s = rot(angle*.56,path('M-19 43H19L12 98 0 118 -12 98Z') +
        oval(0,-25,81,86,metal) + oval(0,-25,66,72,pearl) +
        oval(0,-25,54,60,gem,gold) + line('M-42-6L6-70M-32 12L27-67',light,8) +
        pair(bead(73,-21,13)) + sun(0,54,22) + glint(30,-7,radius));
      break;
    case 'Regard':
      s = ring(count+6,()=>path('M-6-74L0-109 6-74Z',metal,ink,2)) +
        path('M-122 0Q0-134 122 0Q0 134-122 0Z',pearl) +
        at(offset,0,bead(0,0,60,gem,dark,5) +
          ring(count+6,()=>line('M0-55L-5-41',gold,3)) +
          oval(0,0,radius-12,44,ink,light,3) + bead(-19,-19,12,light,light) + glint(28,7,14));
      break;
    case 'Plume':
      s = rot(angle*1.25,
        path('M0 86Q-78 53-52-43L-38-23Q-46-78 16-120Q58-59 50-12L33 0 52-5Q35 64 0 86Z',gem) +
        repeat(count,i=>at(0,-46+i*112/count,pair(line(`M0 0L${n(22,37)}-27`,i%2 ? gold:light,4)))) +
        path('M-6 114Q-8 38 12-92Q7 7 6 100Z',pearl,ink,2));
      break;
    case 'Diadème':
      s = path('M-112-65L-53-19 0-99 53-19 112-65 78 74Q0 99-78 74Z') +
        path('M-93-32L-42 0 0-68 42 0 93-32 75 33Q0 58-75 33Z',gem) +
        pair(bead(105,-62,12) + jewel(52,13,22)) +
        repeat(count,i=>bead(-66+i*132/(count-1),59,6,gem,dark,2)) + jewel(0,1,42);
      break;
    case 'Cœur':
      s = path('M0 111C-24 78-126 17-104-49Q-72-115 0-56Q72-115 104-49C126 17 24 78 0 111Z',gem) +
        path('M0 89L-70 8-29 24 0 11 29 24 70 8Z',dark,gold,3) +
        line('M-87-24Q-73-73-26-47M-69 10L-6 84',light,8) + jewel(0,-4,radius) + glint(63,-52,21);
      break;
    case 'Géode':
      s = pair(at(54,18,rot(angle>0?28:41,jewel(0,0,75)))) +
        jewel(offset,-8,106) + glint(-41,-38,26) + glint(42,41,19);
      break;
    case 'Flocon':
      s = rot(tilt,ring(6,()=>path('M-7-22V-56L-31-75-26-84-7-70-10-98 0-123 10-98 7-70 26-84 31-75 7-56V-22Z',pearl) +
        line('M0-21V-99',a,5))) + sun(0,0,radius);
      break;
    case 'Bourgeon':
      s = ring(count,()=>petal(116,92)) + rot(180/count,ring(count,()=>petal(72,53))) +
        sun(0,0,30) + ring(count,()=>bead(0,-37,5,gold,dark,2));
      break;
    case 'Vague':
      s = path('M-121 62C-29 72-109-115 34-98C92-92 117-35 79 0C88-60 11-43 23-3Q47 62 118 18Q71 124-69 91Z',gem) +
        line('M-108 65Q-47 75-37 0T22-85M-82 79Q-39 73-27 38Q-12-9 7-14Q9 64 99 39',light,7) +
        line('M-41 82Q5 39 54 71',gold,6) + sun(56,-9,20) +
        repeat(count,()=>bead(n(-96,-62),n(-69,6),n(3,9),a,light,2));
      break;
    case 'Brasier':
      s = path(`M0 117Q-113 110-91-56Q-74 7-42 0Q-6-36 ${offset-19}-119Q55-63 53 4Q82-23 82-49Q123 72 0 117Z`,gem) +
        path('M0 104Q-71 81-64 31Q-28 78 7-44C11 0 70 57 71 11Q74 74 0 104Z',metal,dark,3) +
        path('M0 87Q-34 71 7 17Q53 67 0 87Z',light,gold,2) + glint(-56,-46,20);
      break;
    case 'Foudre':
      s = rot(angle*.47,
        path('M-23-107H68L13-26 84-35-44 120-16 18-80 31Z',metal) +
        path('M-12-93H42L-6-14 55-21-23 79 0 1-61 17Z',gem,dark,3) +
        line('M-6-85L-48 6 18-7-6 44',light,6)) + glint(74,-61,21);
      break;
    case 'Tourbillon':
      s = ring(n(3,5),()=>path('M0 0Q-88-52-11-119Q-46-52 48-18Z',gem,light,3) +
        line('M-23-85Q-46-37 5-22',gold,4)) + sun(0,0,radius);
      break;
    case 'Astrolabe':
      s = bead(0,0,95,dark,gold,8) + bead(0,0,75,gem,light,3) +
        rot(angle,oval(0,0,125,35,'none',ink,13) + oval(0,0,125,35,'none',gold,7)) +
        ring(count,()=>bead(0,-94,9,pearl,ink)) + glint(0,0,61) + glint(35,22,16);
      break;
    case 'Éclipse':
      s = bead(0,0,99,dark,light) +
        path('M32-102C-130-64-33 130 86 44C46 142-113 109-110-6Q-108-112 32-102Z',metal) +
        glint(32,-19,46) + glint(63,8,21) + glint(3,-55,14) +
        line('M-85-30Q-113 31-36 74',light,6);
      break;
    case 'Orbe solaire':
      s = ring(count+4,i=>path('M-14-48L7-123 16-46Z',i%2?gem:metal)) +
        sun(0,0,65) + glint(21,6,20);
      break;
    case 'Portail':
      s = oval(0,0,86,114,metal) + oval(0,0,68,97,dark,light) +
        repeat(5,i=>oval(i*offset/2,-i*4,59-i*11,83-i*15,'none',i%2?a:b,5)) +
        glint(2*offset,-15,26) + pair(jewel(76,0,29));
      break;
    case 'Engrenage':
      s = ring(count+2,()=>path('M-25-68L-17-113H17L25-68Z') + line('M-12-105H12',light,4)) +
        bead(0,0,91,metal,ink,5) + bead(0,0,65,dark,ink,6) +
        ring(count+2,()=>bead(0,-77,5,ink,light,2)) +
        ring(5,()=>path('M-6 0L-13-62H13L6 0Z')) + sun(0,0,38);
      break;
    case 'Circuit':
      s = ring(4,()=>line('M-28-31V-85L-50-101M5-36V-111M31-36V-72H75',ink,15) +
        line('M-28-31V-85L-50-101M5-36V-111M31-36V-72H75',light,6) +
        sun(-50,-101,13) + bead(5,-111,7) + sun(75,-72,14)) +
        path('M-61-61H61V61H-61Z') + path('M-46-46H46V46H-46Z',gem) + jewel(0,0,39);
      break;
    case 'Écusson':
      s = path('M0-107Q51-82 106-80Q117 51 0 119Q-117 51-106-80Q-51-82 0-107Z') +
        path('M0-88L87-66Q93 38 0 98Q-93 38-87-66Z',gem) +
        pair(line('M67-49L0-68M66-25Q61 29 20 57',light,5)) + jewel(0,-8,54);
      break;
    case 'Lame de lumière':
      s = rot(angle*1.55,
        path('M-13 45H13V104H-13Z',gem) + path('M0-131L28-75 17 54H-17L-28-75Z',pearl) +
        path('M0-109L16-69 7 43H0Z',gem,dark,3) +
        path('M-80 24L0 47 80 24 62 56 0 70-62 56Z') + sun(0,104,16) + jewel(0,52,26) + glint(-19,-61,20));
      break;
    case 'Sceptre':
      s = rot(angle,
        path('M-15-15L0 123 15-15Z') +
        at(0,-48,pair(path('M0 64Q-90 25-44-48Q-59 7 0 26Z')) + jewel(0,-7,62)) +
        sun(0,9,20) + glint(-21,-78,23));
      break;
    case 'Porte sacrée':
      s = path('M-84-49H84V75H-84Z',dark) +
        path('M-36 79V-2Q0-66 36-2V79Z',gem,gold) + glint(0,28,27) +
        pair(path('M-81-58H-51V78H-81Z') + line('M-72-51V67',light,6)) +
        path('M-116-43L0-107 116-43V-28H-116Z') + sun(0,-62,19) +
        path('M-91 66H91L111 95H-111Z') + line('M-94 81H94',ink,4);
      break;
    case 'Pendule':
      s = path('M-99-45Q0 116 99-45Q0 163-99-45Z',metal) +
        rot(angle,path('M-10-84H10L6 34H-6Z') + sun(0,-78,27) +
          path('M0 3L48 52 0 113-48 52Z') + jewel(0,56,40));
      break;
    case 'Envol':
      s = pair(repeat(3,i=>at(0,i*31,path('M0-21L120-71 83-24 0 7Z',i===1?gem:metal)))) +
        path('M0-115L59-28 21-44 0 107-21-44-59-28Z',pearl) + jewel(0,-5,radius);
      break;
    case 'Confluence':
      s = rot(angle,ring(2,i=>
        path('M-69-42C-76-95 39-84 70-24Q98 34 7 76C149 47 134-93 13-107Q-93-125-69-42Z',i?gem:metal) +
        sun(-58,-36,38))) + glint(0,0,39);
      break;
    case 'Calice':
      s = path('M-75-28Q-60 26-16 34L-10 78-62 97V108H62V97L10 78 16 34Q60 26 75-28Z') +
        oval(0,-34,82,25,metal) + oval(0,-33,65,15,gem) +
        glint(0,-77,radius) + pair(glint(54,-81,16)) + jewel(0,8,22);
      break;
    case 'Fracture':
      s = ring(count+2,()=>path(`M-13-31L${n(-25,27)} ${-n(82,120)} 28-40Z`,gem,light,3)) +
        glint(0,0,74,gold) + glint(0,0,48);
      break;
    case 'Éventail':
      s = repeat(3,i=>g(`rotate(${(i-1)*(25+offset*.4)} 0 70)`,
        path('M-53-81H53V89H-53Z') + path('M-43-71H43V79H-43Z',dark,gold) +
        oval(0,0,36,54,gem,light,2) + jewel(0,0,34) + glint(-32,-59,8)));
      break;
    case 'Chrysalide':
      s = path('M0-112C-107-99-137 103 0 109C137 103 107-99 0-112Z',gem) +
        pair(path('M0-11L75-32 60 48 0 91Z',metal) + line('M0 4L64-13M0 32L65 10M0 58L59 36',ink,5)) +
        jewel(0,-20,42) + glint(-22,-73,19);
      break;
  }
  const width = n(9200,10000) / 10000;
  const height = n(9300,10000) / 10000;
  const sign = ['Lame de lumière','Sceptre','Clé','Pendule'].includes(motif) ? 1 : turn;
  const transform = `translate(160 160) rotate(${tilt}) scale(${sign*width} ${height})`;
  return { motif, svg: `<g transform="${transform}" stroke-linejoin="round" stroke-linecap="round">${s}</g>` };
}
