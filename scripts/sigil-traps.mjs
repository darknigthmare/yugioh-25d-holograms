// Original emblem illustrations for the local proxy renderer. Classify by
// subject first, then by effect. Neither names nor rules text enter the SVG.
const subjects = [
  [/mirror|reflect|prism|mirage/, 'Miroir'],
  [/hole|abyss|pitfall|chasm|bottomless|cavern/, 'Abîme'],
  [/chain|bond|bind|shackl|latch/, 'Maillons'],
  [/barrier|shield|defen[cs]|protection|guardian|guard|aegis/, 'Égide'],
  [/gate|portal|door|entrance|passage/, 'Portail'],
  [/wall|fortress|tower|castle|citadel|fortif|palace/, 'Rempart'],
  [/judg|solemn|verdict|justice|trial|balance|sentence|law\b/, 'Balance'],
  [/wing|feather|flight|bird|wind|harpie|quill/, 'Plume'],
  [/ocean|wave|water|tidal|torrential|\bsea\b|flood|torrent|aqua|whirl|marine|reef|tide/, 'Déferlante'],
  [/flame|fire|burn|blaz|inferno|heat|volcan|pyro|magma/, 'Braise'],
  [/thunder|bolt|electric|lightning|spark|storm|shock|volt/, 'Orage'],
  [/crystal|jewel|\bgem\b|diamond|\bice\b|frozen|frost|glac|snow|icy\b|blizzard/, 'Cristal'],
  [/moon|eclipse|\bnight|shadow|darkness|lunar|midnight|dusk/, 'Éclipse'],
  [/\bsun|solar|\blight\b|dawn|ray\b|radiance|divine|shine|brilliant/, 'Aurore'],
  [/rose|garden|vine|blossom|thorn|flower|lotus|flor|tree|forest|plant|aroma|petal|spring/, 'Corolle'],
  [/time|hour|day\b|clock|chrono|etern|future|past\b|destiny|fate|moment|delay/, 'Sablier'],
  [/pendulum|swing/, 'Pendule'],
  [/summon|summoning|\brise\b|unleash|awaken/, 'Appel'],
  [/grave|tomb|coffin|burial|dead\b|resting|paleozoic|fossil|dig\b/, 'Stèle'],
  [/spirit|ghost|phantom|soul|specter|wight|shadow|haunt|dream|nightmare/, 'Feu follet'],
  [/eye|gaze|vision|seer|sight|psychic|illusion|mind|brain|look|witness/, 'Iris'],
  [/dragon|serpent|dinomorphia|scale|beast|claw|fang|roar|predat|wolf|tiger|paw\b|wyrm|dino/, 'Empreinte'],
  [/knight|sword|armor|warrior|samurai|blade|hero\b|ninjitsu|battle|duel/, 'Blason'],
  [/throne|monarch|\bking|crown|queen|royal|majest|emperor|overlord/, 'Diadème'],
  [/world|planet|galax|cosm|earth|space\b|orbit|astral|universe/, 'Orbite'],
  [/star|nova|meteor|comet|shooting|nebula|constell/, 'Comète'],
  [/virus|plague|toxi|venom|poison|disease|contamin|infect/, 'Venin'],
  [/dice|roll\b|coin|chance|lucky|luck\b|gamble|game\b|roulette|jackpot|wager|win\b/, 'Hasard'],
  [/seal|lock|forbidden|prison|captur|confine|trap\b|curse|imprison|cage/, 'Verrou'],
  [/music|song|sound|instrument|orchestra|melod|chime|concerto|tune|harmon|reson|voice|rhythm/, 'Carillon'],
  [/machine|gear|mechan|metal|iron|robot|factory|scrap|recycl|device|motor|assembly/, 'Engrenage'],
  [/network|connect|circuit|code|digit|cyber|link\b|signal|tech|data|system|protocol/, 'Circuit'],
  [/fusion|union|combine|merge|synchron|synchro|double|twin\b|unite|polymer|together/, 'Confluence'],
  [/spiral|vortex|dimension|warp|chaos|whirlwind|distort|twist/, 'Faille'],
  [/boom|blast|burst|explosion|deton|explosive|bang|impact|eruption|crash/, 'Onde de choc'],
  [/break|destr|shatter|ruin|crush|damage|wreck|collapse|crack|smash/, 'Fracture'],
  [/spell|magic|book|script|writ|contract|pact|decree|proph|legend|ancient|scroll|story/, 'Manuscrit'],
  [/rebirth|reborn|resur|reviv|return|recovery|life|healing|renewal|reincarnation/, 'Renaissance'],
  [/counter|reverse|revers|rebound|retaliat|reprisal|revenge|revolt|reflect/, 'Riposte']
];

const actions = [
  [/roll a|toss a|toss .*coin/, 'Hasard'],
  [/negate (?:that |the )?attack|cannot attack|prevent .*damage|cannot be destroyed/, 'Égide'],
  [/pendulum zone|pendulum scale/, 'Pendule'],
  [/fusion summon|synchro summon/, 'Confluence'],
  [/equip this card|this card as an equip/, 'Blason'],
  [/return .* to the (?:hand|deck)|shuffle .* into the deck/, 'Riposte'],
  [/special summon .{0,85}(?:from|in) (?:the |your )(?:gy|graveyard)/, 'Renaissance'],
  [/special summon this card|normal monster/, 'Appel'],
  [/banish .{0,40}face-down/, 'Abîme'],
  [/look at|reveal|excavate/, 'Iris'],
  [/draw \d|draw cards?|draw the same/, 'Manuscrit'],
  [/gain \d+ lp|gain life|increase your lp/, 'Corolle'],
  [/add .{0,90}hand/, 'Comète'],
  [/change .{0,35}position|flip .*face.down/, 'Miroir'],
  [/when .{0,45}chains?|chain link/, 'Maillons'],
  [/negate (?:the |that )?activation/, 'Balance'],
  [/negate (?:its|their|the) effects?/, 'Verrou'],
  [/inflict .{0,35}damage/, 'Braise'],
  [/destroy all/, 'Onde de choc'],
  [/atk\/def|\batk\b/, 'Blason'],
  [/banish/, 'Faille'],
  [/destroy/, 'Fracture'],
  [/special summon/, 'Portail'],
  [/graveyard|\bgy\b/, 'Stèle'],
  [/end phase|standby phase|turns? after/, 'Sablier'],
  [/battle|attack/, 'Riposte']
];

function theme(c) {
  const title = (c.name_en || c.name || '').toLowerCase();
  const rule = (c.desc || '').toLowerCase();
  return subjects.find(([pattern]) => pattern.test(title))?.[1]
    ?? actions.find(([pattern]) => pattern.test(rule))?.[1]
    ?? (c.race === 'Counter' ? 'Riposte' : c.race === 'Continuous' ? 'Orbite' : 'Éclipse');
}

const metal = 'url(#metal)', gem = 'url(#gem)', pearl = 'url(#pearl)';
const group = (transform, children) => '<g transform="' + transform + '">' + children + '</g>';
const rot = (degrees, children) => group('rotate(' + degrees + ')', children);
const at = (x, y, children) => group('translate(' + x + ' ' + y + ')', children);
const scale = (k, children) => group('scale(' + k + ')', children);
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const wheel = (n, shape) => times(n, i => rot(360 * i / n, shape));
const pair = shape => shape + group('scale(-1 1)', shape);

export function trapSigil(c) {
  const { a, b, light, dark, ink, gold, rng } = c;
  const choice = (...values) => values[Math.floor(rng() * values.length)];
  const motif = theme(c);
  const edge = (s, w) => w ? ' stroke="' + s + '" stroke-width="' + w + '"' : '';
  const path = (d, fill = metal, s = ink, w = 5) =>
    '<path d="' + d + '" fill="' + fill + '"' + edge(s, w) + '/>';
  const line = (d, color = light, w = 3) => path(d, 'none', color, w);
  const oval = (x, y, rx, ry, fill, s = ink, w = 4) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + edge(s, w) + '/>';
  const dot = (x, y, r, fill, s, w) => oval(x, y, r, r, fill, s, w);
  const lens = (x, y, r, fill = gem) => dot(x, y, r, fill, gold, 3)
    + dot(x - .28 * r, y - .34 * r, r * .19, light, ink, 0);
  const shard = (x, y, w, h, fill = gem) => group('translate(' + x + ' ' + y + ') scale(' + w / 20 + ' ' + h / 32 + ')',
    path('M0 -32 20 0 0 32 -20 0Z', fill, gold, 3)
    + path('M0 -31 -18 0 0 -7 14 0Z', light, ink, 0) + path('M0 -7 0 29 -18 0Z', dark, ink, 0));
  const fin = path('M0 -123 Q-8 -101 -22 -85 L0 -77 22 -85 Q8 -101 0 -123Z', metal, ink, 3)
    + path('M0 -113 0 -83 -12 -88Z', light, ink, 0);
  const arc = (r, color, w) => dot(0, 0, r, 'none', color, w);
  const cut = path('M0 -35 8 -9 34 0 8 7 0 35 -8 7 -34 0 -8 -9Z', light, gold, 2);
  const star = sides => {
    const p = times(sides * 2, i => {
      const u = Math.PI * i / sides, radius = i % 2 ? 15 : 33;
      return (i ? 'L' : 'M') + Math.round(radius * Math.sin(u)) + ' ' + Math.round(-radius * Math.cos(u));
    });
    return path(p + 'Z', pearl, gold, 2) + lens(0, 0, 9);
  };
  const mark = choice(cut, shard(0, 0, 21, 31), lens(0, 0, 19), star(5), star(8));
  const jewel = choice(gem, pearl, metal);
  const petals = choice(6, 7, 8, 9, 10);
  const pavilion = path('M0 -114 Q49 -73 0 -28 Q-49 -73 0 -114Z', gem, gold, 3)
    + path('M0 -104 Q-18 -72 0 -42 Q-5 -75 0 -104Z', light, ink, 0);
  const bloom = wheel(petals, pavilion) + rot(180 / petals, scale(.68, wheel(petals, pavilion)))
    + dot(0, 0, 35, dark, gold, 5) + mark;
  const rune = pair(path('M-13 -88 -29 -105 -44 -71 -36 -55 -18 -70Z', metal, ink, 3));
  const arch = path('M-99 88 V-12 A99 99 0 0 1 99 -12 V88Z', metal)
    + path('M-75 85 V-12 A75 75 0 0 1 75 -12 V85Z', dark, gold, 4)
    + pair(path('M57 84 V-5 H101 V84Z') + path('M75 71 V6 H89 V71Z', dark, light, 2)
      + times(2, i => at(0, 75 * i, path('M51 -14H107L102 1H55Z', metal, ink, 4))))
    + path('M-118 102 -101 80H101L118 102Z') + rune + shard(0, -94, 15, 26);
  const splinter = path('M-10 -55 5 -124 18 -71 9 -46Z', metal, gold, 2)
    + path('M5 -111 8 -53 -6 -61Z', light, ink, 0);
  const ember = path('M-21 103Q-116 74 -81 -46 Q-72 5 -49 -11 Q-18 -34 -34 -119 C43 -91 46 -29 45 -18 Q68 -21 70 -60 C119 18 103 105 -21 103Z', gem, gold, 5)
    + path('M-8 94 Q-58 76 -48 19 Q-20 45 6 -53 Q58 1 27 32 Q44 31 60 8 Q76 78 -8 94Z', b, light, 4)
    + path('M-6 92 Q-28 69 7 30 Q32 70 -6 92Z', light, ink, 0);
  let art;
  switch (motif) {
    case 'Miroir':
      art = oval(0, -6, 84, 103, metal) + pair(path('M56 -81 Q98 -67 113 -28 Q63 -58 81 -6 Q85 13 107 -5 Q105 59 47 74Z', gem, gold, 3))
        + oval(0, -6, 69, 89, gem, gold, 5)
        + path('M19 -89 Q39 -83 49 -65 L-58 34 Q-65 14 -64 -1Z M56 -52 L60 -39 -48 52 -53 44Z', pearl, ink, 0)
        + path('M-12 64 -25 102 0 124 25 102 12 64Z') + lens(0, 81, 13)
        + rune + shard(0, -95, 18, 25) + at(32, 6, scale(.7, cut));
      break;
    case 'Abîme':
      art = path('M-115 -19 -49 -45 52 -41 118 -19 68 52 35 79 0 119 -47 69Z', dark)
        + times(5, i => oval(0, 56 - i * 17, 36 + 20 * i, 15 + i * 8, i === 4 ? ink : dark, i % 2 ? a : gold, 5))
        + pair(path('M67 -43 79 -102 95 -51 123 -72 106 -28Z', metal))
        + times(3, i => at((i - 1) * 39, -66 + Math.abs(i - 1) * 28, scale(i === 1 ? 1 : .62,
          path('M-10 -44H10V0H29L0 40 -29 0H-10Z', gem, gold, 3) + line('M-6 -32V7L-15 7 0 27', light, 4))));
      break;
    case 'Maillons': {
      const chain = at(0, -59, oval(0, 0, 30, 59, 'none', ink, 26)
        + oval(0, 0, 30, 59, 'none', gold, 16) + line('M-31 24V0 Q-30 -58 0 -58', light, 5));
      art = rot(choice(-37, -26, 27, 39), chain + rot(180, chain)
        + oval(0, 0, 14, 56, 'none', ink, 24) + oval(0, 0, 14, 56, 'none', a, 16)
        + line('M-14 -6Q-11 -54 0 -55', light, 4)
        + wheel(2, line('M-32 -34Q-26 2 -8 0', ink, 24)
          + line('M-30 -41Q-26 2 -7 0', gold, 16) + line('M-32 -40Q-27 -3 -10 0', light, 4)))
        + pair(at(88, 0, scale(.56, cut)));
      break;
    }
    case 'Égide':
      art = path('M-102 -78 Q-60 -68 0 -114 Q60 -68 102 -78 L92 21 Q77 85 0 123 Q-77 85 -92 21Z')
        + path('M-81 -59 Q-44 -55 0 -89 Q44 -55 81 -59 L73 16 Q60 66 0 96 Q-60 66 -73 16Z', gem, gold, 5)
        + path('M0 -82 L0 90 -49 44 -68 16 -77 -52Z', dark, ink, 0)
        + pair(path('M0 -26 79 -53 54 -16 33 -10 47 -4 0 21Z', pearl, ink, 4))
        + choice(shard(0, 1, 31, 58, jewel), dot(0, -4, 40, ink, gold, 5) + mark,
          at(0, -11, scale(.43, bloom)))
        + pair(lens(87, -64, 7) + lens(74, choice(1, 19), 6));
      break;
    case 'Portail':
      art = arch + oval(0, 12, 48, 66, gem, a, 4)
        + times(3, i => oval(0, 12, 37 - 8 * i, 53 - i * 12, i === 2 ? ink : 'none', i === 0 ? b : light, 3))
        + at(0, 11, scale(.52, mark));
      break;
    case 'Rempart':
      art = path('M-63 66 -59 -78H-48V-101H-25V-79H-10V-101H10V-79H25V-101H48V-78H59L63 66Z')
        + path('M-53 61V-57H53V61Z', gem) + shard(0, -28, 13, 22)
        + pair(path('M48 83V-17L36 -55H56V-37H69V-55H86V-37H99V-55H119L107 -17V83Z')
          + path('M57 79V-2H98V79Z', dark, gold, 4)
          + line('M76 14V42 M54 57H99 M46 -19H108', gold, 6))
        + path('M-117 96V72H117V96Z') + path('M-46 97V42A46 46 0 0 1 46 42V97Z', metal)
        + path('M-30 93V42A30 30 0 0 1 30 42V93Z', ink, gold, 4)
        + at(0, 53, scale(.65, mark));
      break;
    case 'Balance': {
      const left = choice(-15, -9, 0, 8, 13);
      const dish = line('M-40 74 0 0 40 74', gold, 4)
        + path('M-41 72Q-30 126 27 98L41 72Z', gem, gold, 4)
        + line('M-42 72H42', light, 5) + lens(0, 0, 10);
      art = path('M-10 -66 10 -66 14 72 55 92 60 108H-60L-55 92 -14 72Z')
        + shard(0, -89, 21, 31) + rot(left, path('M-91 -40Q0 -76 91 -40L78 -28Q0 -51 -78 -28Z')
          + at(74, -39, rot(-left, dish)) + at(-74, -39, rot(-left, dish)))
        + lens(0, -48, 24);
      break;
    }
    case 'Plume':
      art = rot(choice(20, 32, 38), path('M-33 88 Q-99 7 -52 -79 L-46 -39Q-42 -89 32 -122 Q65 -61 57 -44 L29 -25 63 -36Q66 8 25 19L57 11Q37 59 -33 88Z', gem, gold, 5)
        + path('M-31 83 Q-87 -15 -52 -66 L-47 -24Q-31 -96 26 -112Z', pearl, ink, 0)
        + line('M-52 115Q6 13 29 -108 M-28 71L22 44 M-8 21L27 -5 M-7 12L-32 -24', gold, 6)
        + at(-32, 73, scale(.74, mark)));
      break;
    case 'Déferlante':
      art = path('M-118 60 C-33 18 -100 -85 27 -96 C84 -100 116 -42 112 -16 Q74 -53 60 -16 Q43 -48 24 -9 Q-2 56 99 36 L122 78 Q60 115 -22 86Z', gem, gold, 5)
        + path('M-108 58 Q-60 42 -40 -20 C-47 42 40 99 96 55 Q34 96 -28 65Z', a, light, 3)
        + path('M-37 -33 C-9 -115 81 -108 105 -36 Q90 -51 76 -31 Q55 -55 23 -29 Q44 -73 70 -61 Q26 -94 -37 -33Z', pearl, ink, 2)
        + times(5, i => lens(46 + 14 * i, -7 + Math.round(34 * rng()), 3 + i))
        + line('M-90 87Q-63 77 -19 99T78 100', b, 5);
      break;
    case 'Braise':
      art = ember + at(3, 46, scale(.6, mark));
      break;
    case 'Orage':
      art = rot(13, wheel(2, path('M-94 -69 Q-85 -19 -73 -13L-49 -49Q-46 -76 -11 -100Q-78 -119 -94 -69Z', gem, gold, 3)
        + line('M-91 -35Q-102 4 -90 30 M-78 -19L-79 6', light, 5)))
        + path('M-4 -105 73 -111 8 -22 79 -27 -58 119 -17 19 -82 34Z', pearl, gold, 6)
        + path('M7 -96 39 -98 -29 -5 53 -18 -42 89 2 8 -64 18Z', a, ink, 0);
      break;
    case 'Cristal':
      art = pair(rot(38, at(0, -7, shard(0, -18, 34, 98))) + rot(73, shard(32, -45, 25, 67)))
        + shard(0, -3, 51, 114)
        + path('M-92 50 -36 65 0 47 36 65 92 50 63 91 0 117 -63 91Z')
        + at(0, 77, scale(.8, mark));
      break;
    case 'Éclipse':
      art = dot(19, -9, 86, dark, a, 5)
        + path('M22 -111 C-140 -85 -40 97 111 20 A111 111 0 1 1 22 -111Z', pearl, gold, 4)
        + line('M-97 -9Q-85 85 -5 91', b, 7)
        + at(31, -20, scale(1.65, mark)) + at(76, -46, scale(.5, cut));
      break;
    case 'Aurore':
      art = wheel(petals, splinter) + rot(180 / petals, wheel(petals, fin))
        + dot(0, 0, 70, metal) + lens(0, 0, 54) + mark;
      break;
    case 'Corolle':
      art = bloom;
      break;
    case 'Sablier':
      art = pair(path('M72 -94H55Q78 0 55 94H72Q95 0 72 -94Z') + lens(77, 0, 12))
        + wheel(2, path('M-62 -90H62Q59 -35 0 6Q-59 -35 -62 -90Z', gem, gold, 5)
          + path('M-93 -107H93L74 -84H-74Z') + line('M-43 -70Q-40 -43 -17 -23', light, 4))
        + path('M-34 -47H34L0 -1Z M-50 82Q-35 51 0 45Q38 50 50 82Z', gold, light, 3)
        + times(4, i => dot(Math.round(rng() * 6) - 3, i * 10 + 2, 3, light, ink, 0));
      break;
    case 'Pendule':
      art = path('M-105 33Q0 139 105 33L113 61Q0 172 -113 61Z', metal, gold, 3)
        + times(11, i => at(0, -54, rot(6 * i - 30, line('M0 134V151', dark, 4))))
        + at(0, -80, rot(choice(21, 33, -25, -32),
          path('M-7 4H7L14 116H-14Z') + shard(0, 125, 38, 57)))
        + dot(0, -83, 31, metal) + lens(0, -83, 19);
      break;
    case 'Appel':
      art = times(3, i => oval(0, 92 - 25 * i, 62 + i * 23, 22, i === 2 ? gem : dark, gold, 5))
        + pair(path('M36 38Q64 -6 44 -41Q80 -29 97 -76Q105 -5 36 38Z'))
        + shard(0, -41, 36, 74) + at(0, 42, scale(.67, cut));
      break;
    case 'Stèle':
      art = path('M-82 73 -77 -72 -29 -110H29L77 -72 82 73Z', metal)
        + path('M-61 68 -55 -63 -19 -91H19L55 -63 61 68Z', dark, gold, 4)
        + at(0, -32, scale(1.3, mark))
        + times(3, i => at(0, 19 + i * 12, line(i === 1 ? 'M-23 0H23' : 'M-38 0H38', a, 4)))
        + path('M-111 104 -90 69H90L111 104Z') + pair(lens(73, 86, 6));
      break;
    case 'Feu follet':
      art = scale(.93, ember) + oval(0, 12, 52, 70, dark, light, 5)
        + at(0, 10, scale(1.35, mark)) + rot(-22, oval(0, 8, 117, 33, 'none', gold, 5))
        + pair(at(96, -69, scale(.49, cut)));
      break;
    case 'Iris':
      art = pair(path('M0 -56Q77 -113 86 -79L117 -94 89 -49 44 -30Z', metal))
        + path('M-118 0Q0 -132 118 0Q0 132 -118 0Z', pearl, gold, 5)
        + dot(0, 0, 61, gem, ink, 6) + wheel(15, line('M0 -40V-53', a, 4))
        + oval(0, 0, 18, 50, ink, gold, 3) + lens(-20, -25, 12, light)
        + rot(180, shard(0, -87, 14, 26));
      break;
    case 'Empreinte':
      art = pair(rot(15, oval(0, -78, 24, 37, metal) + lens(0, -80, 12))
        + rot(57, oval(0, -89, 22, 33, gem, gold, 4)))
        + path('M-24 10 Q0 -34 28 10 C68 58 76 49 74 76 Q67 108 28 94 Q0 79 -28 94 C-67 108 -107 89 -24 10Z', gem, gold, 5)
        + at(0, 43, mark);
      break;
    case 'Blason':
      art = pair(path('M8 -45 115 -82Q118 -35 44 -14L103 -23Q83 31 24 17L75 28Q49 75 0 45Z', metal)
        + line('M35 -37 96 -62 M43 1 84 -9 M28 31 60 37', light, 4))
        + path('M0 -111 50 -43 38 37 0 115 -38 37 -50 -43Z', dark, gold, 5)
        + choice(shard(0, 0, 30, 79, jewel), mark + wheel(2, scale(.7, fin)),
          path('M0 -89 41 -41 27 12 0 86 -27 12 -41 -41Z', jewel, gold, 3) + scale(.85, mark));
      break;
    case 'Diadème':
      art = path('M-115 -66 -61 -23 -56 -76 -28 -31 0 -103 28 -31 56 -76 61 -23 115 -66 80 79Q0 112 -80 79Z')
        + path('M-94 -27 -30 -3 0 -70 30 -3 94 -27 77 29Q0 57 -77 29Z', gem, gold, 3)
        + path('M-85 37Q0 69 85 37L79 72Q0 107 -79 72Z', dark, gold, 4)
        + pair(lens(-63, 62, 10) + lens(-111, -66, 11))
        + lens(0, -100, 14) + shard(0, 37, 28, 44);
      break;
    case 'Orbite':
      art = rot(choice(17, -16, -29, 24),
        dot(0, 0, 84, gem, gold, 5)
        + path('M-66 -46Q17 -2 73 -33L79 -13Q21 20 -78 -24Z M-69 36Q-4 60 74 26L70 38Q8 75 -57 52Z', pearl, ink, 0)
        + path('M-80 -19C-160 -9 -102 43 0 43S161 -9 80 -19 C144 1 66 22 0 22S-140 6 -80 -19Z', metal, gold, 3)
        + lens(95, 36, 15) + at(-81, -69, scale(.64, cut)));
      break;
    case 'Comète':
      art = rot(choice(33, 40, 46),
        path('M-54 62Q-87 -16 -43 -75L-32 -48Q-26 -90 19 -122L30 -50 65 -95Q51 -51 67 -7Q74 24 54 70Z', gem, gold, 5)
        + path('M-28 48Q-51 14 -37 -27L-24 -9 6 -93 13 -39 37 -61Q28 -18 50 32Z', pearl, ink, 0)
        + dot(0, 52, 64, dark, gold, 5) + lens(0, 52, 49)
        + at(0, 52, mark) + pair(at(91, -39, scale(.49, cut))));
      break;
    case 'Venin':
      art = path('M-25 -85H25V-45C25 -13 87 -21 87 37Q87 111 0 108Q-87 111 -87 37C-87 -21 -25 -13 -25 -45Z', dark, gold, 6)
        + path('M-73 24Q-53 -1 8 19T72 22Q80 92 0 94Q-78 92 -73 24Z', gem, light, 3)
        + path('M-40 -99H40V-71H-40Z') + path('M-27 -117H27L20 -99H-20Z', gem)
        + line('M-61 53Q-72 12 -41 2M-15 -63V-41', light, 6)
        + pair(lens(37, 33, 8)) + at(0, 47, scale(.84, cut));
      break;
    case 'Hasard': {
      const face = path('M0 -4 97 -52 97 52 0 112Z', gem, gold, 5);
      const marks = [[], [[0, 0]], [[-19, -20], [19, 20]], [[-19, -20], [19, 20], [0, 0]],
        [[-19, -20], [19, 20], [-19, 20], [19, -20]]];
      const pips = m => marks[m].map(([x, y]) => dot(x, y, 9, light, ink, 3)).join('');
      art = face + group('scale(-1 1)', face)
        + path('M0 -4 97 -52 0 -106 -97 -52Z', metal, gold, 5)
        + at(0, -54, group('scale(1 .62) rotate(45)', pips(choice(2, 3, 4))))
        + at(49, 25, group('skewY(-27)', pips(1)))
        + at(-49, 25, group('skewY(27)', pips(choice(2, 3, 4))));
      break;
    }
    case 'Verrou':
      art = path('M-66 -5V-42A66 66 0 0 1 66 -42V-1H37V-42A37 37 0 0 0 -37 -42V-1Z')
        + path('M-92 -19H92V78L0 111 -92 78Z')
        + path('M-71 0H71V63L0 90 -71 63Z', gem, gold, 4)
        + path('M-9 37A22 22 0 1 1 9 37L16 69H-16Z', ink, light, 4)
        + pair(shard(52, 32, 10, 18)) + line('M-57 -49Q-54 -97 -3 -99', light, 6);
      break;
    case 'Carillon':
      art = path('M-17 -81A21 21 0 1 1 17 -81L9 -60H-9Z', metal)
        + dot(0, 75, 33, metal)
        + path('M-103 59Q-76 47 -67 -15C-66 -100 66 -100 67 -15Q76 47 103 59L83 71H-83Z', gem, gold, 5)
        + path('M-102 59Q0 22 102 59L97 73Q0 60 -97 73Z')
        + line('M-44 -23Q-40 -52 -15 -61', light, 7)
        + pair(line('M89 -46Q105 -26 97 5 M102 -65Q128 -28 111 13', a, 6)) + mark;
      break;
    case 'Engrenage':
      art = dot(0, 0, 93, metal)
        + wheel(petals + 2, path('M-23 -74 -17 -115H17L23 -74Z', metal, ink, 4))
        + arc(84, gold, 6) + dot(0, 0, 67, dark)
        + wheel(5, path('M-6 -67H6L19 -27H-19Z', metal))
        + lens(0, 0, 36) + scale(.62, cut);
      break;
    case 'Circuit':
      art = rot(choice(0, 45),
        wheel(4, times(3, i => at(40 * i - 40, 0,
          line('M0 -62V-102', gold, 8) + lens(0, -103, 10))))
        + path('M-71 -71H71V71H-71Z')
        + path('M-54 -54H54V54H-54Z', dark, gold, 4)
        + wheel(4, line('M-38 -18V-38H-21L-10 -27', a, 5))
        + mark);
      break;
    case 'Confluence':
      art = rot(choice(25, 40, -38),
        pair(oval(39, 0, 73, 88, 'none', ink, 23) + oval(39, 0, 73, 88, 'none', gold, 13))
        + path('M0 -77Q56 0 0 77Q-56 0 0 -77Z', gem, light, 5)
        + pair(lens(91, 0, 16)) + scale(.72, mark));
      break;
    case 'Faille':
      art = wheel(choice(3, 4, 5),
        path('M-12 10Q-95 -18 -69 -73Q-27 -132 48 -106Q-20 -97 -25 -60Q-31 -19 -12 10Z', gem, gold, 4)
        + path('M-38 -8Q-107 -91 15 -108Q-87 -81 -38 -8Z', pearl, ink, 0))
        + dot(0, 0, 39, ink, a, 4) + mark;
      break;
    case 'Onde de choc':
      art = rot(16, wheel(petals, splinter) + rot(180 / petals, wheel(petals, fin))
        + dot(0, 0, 61, gem, gold, 4) + scale(1.55, cut) + rot(45, scale(.95, cut)))
        + rot(-18, oval(0, 0, 123, 33, 'none', b, 4));
      break;
    case 'Fracture':
      art = path('M-21 -104 -91 -78 -83 12 -79 36 -23 84 5 20 -35 -8 2 -43Z', jewel, gold, 5)
        + path('M1 -100 106 -67 94 22 3 112 29 18 -8 -6 27 -33Z', metal, gold, 5)
        + path('M19 -83 87 -56 48 -34Z M85 -41 77 14 34 60 52 6 30 -5Z', dark, ink, 0)
        + path('M-65 -62 -32 -77 -21 -51 -51 -24Z M-65 -43 -47 14 -37 44 -64 21Z', pearl, ink, 0)
        + pair(rot(choice(47, 53, 61), shard(6, 105, 12, 20))) + at(3, 0, scale(.56, mark));
      break;
    case 'Manuscrit':
      art = rot(-9, path('M-76 -91 H95 C100 -29 54 19 72 88 H-111 Q-82 59 -76 -91Z', pearl, gold, 5)
        + times(2, i => at(i ? -7 : 8, i ? 82 : -92,
          path('M-89 -14 H93 Q108 0 93 14H-89Z') + lens(-89, 0, 14)))
        + times(4, i => at(-2 * i, -51 + 21 * i, line(i % 2 ? 'M-40 0H26' : 'M-46 0H53', dark, 6)))
        + at(33, 38, path('M-30 0V71L0 56 30 71V0Z', dark)
          + dot(0, 0, 39, gem, gold, 5) + scale(.8, mark)));
      break;
    case 'Renaissance':
      art = pair(path('M0 71C-112 66 -45 0 -118 -38Q-14 -31 0 71Z', gem, gold, 5)
        + line('M-11 58Q-56 39 -80 -13', light, 4))
        + path('M0 44Q-78 -24 0 -117Q78 -24 0 44Z', pearl, gold, 4)
        + shard(0, -31, 22, 41)
        + oval(0, 87, 95, 19, dark, gold, 5)
        + oval(0, 85, 71, 9, b, light, 2);
      break;
    case 'Riposte':
      art = rot(choice(0, 12, -12), wheel(2, path('M-109 33 Q-132 -84 6 -88 V-120 L82 -62 6 -10 V-43Q-80 -59 -109 33Z', metal, gold, 4)
        + path('M-94 -20 Q-58 -67 21 -60 V-92L60 -63 23 -39V-52 Q-57 -65 -94 -20Z', gem, ink, 0)))
        + scale(.72, mark) + pair(at(96, 59, scale(.5, mark)));
      break;
    default:
      throw new Error('Unknown trap motif ' + motif);
  }

  const roll = Math.round(rng() * 1200) / 100 - 6;
  const size = (0.91 + .065 * rng()).toFixed(4);
  const flip = choice('scale(1 1)', 'scale(-1 1)');
  const emblem = at(160, 160, rot(roll, group(flip, scale(size, art))));
  return { motif, svg: '<g stroke-linejoin="round" stroke-linecap="round">' + emblem + '</g>' };
}
