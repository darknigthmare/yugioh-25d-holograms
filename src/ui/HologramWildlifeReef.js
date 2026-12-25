// Each passcode has a named combination of shape controls. Features are
// local volumes, attached to the same rig in attack and in defence.
const sides = [-1, 1];
const ink = '#202337', cream = '#fff1ce', ice = '#ebfcff', amber = '#ffbc41';
const steel = '#93aac1', ruby = '#ff6669', aqua = '#50eaff';
const { sin, cos, PI } = Math;
const features = ({ anatomy }) => anatomy.split('-').slice(2);
function repeat(n, fn) { for (let i = 0; i < n; i++) fn(i, 2 * PI * i / n); }

function diadem({ twig, bead }, y, z, radius) {
  twig('diadem', amber, [0, y, z], [0, y + .15, z], radius, radius * 1.16, 'accent');
  repeat(5, (i, a) => {
    const x = radius * sin(a), d = radius * cos(a);
    const peak = [x * 1.52, y + .4 + .09 * (i === 0), z + d * 1.52];
    twig('spire-' + i, amber, [x, y + .11, z + d], peak, .114, .012, 'accent');
    bead('gem-' + i, ruby, peak, .051, 'eye');
  });
}

function mouth({ twig, oval }, y, z, width, height, count) {
  oval('maw', ink, [0, y, z], [width, height, .128]);
  repeat(count, i => {
    const u = 1.64 * (i / (count - 1) - .5), x = u * width;
    const depth = z + .116 * Math.sqrt(1 - u * u);
    const h = height * (.5 - .23 * u * u);
    twig('tooth-' + i, cream, [x, y + h, depth], [x, y - h, depth + .054], width * .83 / count, .005);
    if (i % 2) twig('tusk-' + i, ice, [x, y - h * 1.44, depth], [x, y - .11 * h, depth + .05], .035, .005);
  });
}

function whisker({ body, accent, curve }, s, y, z) {
  curve('barbel-' + s, cream, [[s * .2, y, z, .042], [s * .62, y - .17, z + .08, .034],
    [s * 1.05, y + .07, z - .01, .024], [s * 1.3, y + .13, z - .39, .009]], accent);
  curve('tendril-' + s, body, [[s * .26, y, z, .051], [s * .54, y - .31, z + .02, .037],
    [s * .85, y - .53, z - .04, .014]], accent);
}

// Forebody, pectoral fins, tail and sensory / defensive structures.
function swimmer(p) {
  const { oval, twig, eyes, grin, curve, sculpt, ring, plume, bead, box, body, accent } = p;
  const [species, fins, tail, organ] = features(p);
  const [w, h, z] = {
    shark: [.65, .56, .94], round: [.58, .74, .9], dolphin: [.48, .5, .82],
    koi: [.49, .65, .88], whale: [.79, .79, .94], flat: [.69, .35, .96],
    ray: [.62, .3, .84], drill: [.5, .5, .68], lance: [.41, .48, .67]
  }[species];
  const y = 1.74, top = y + h * .85;
  sculpt('fish', [[.87, 1.28, -.94, .112, .134], [.43, 1.34, -.81, .194, .229],
    [0, 1.56, -.56, .73 * w, .77 * h], [0, y, .02, w, h], [0, y, z * .64, .93 * w, .93 * h],
    [0, y, z, w * .64, h * .65], [0, y - .04, z + .1, w * .29, h * .28]], body,
  { radial: 18, steps: 20, tip: accent, ventral: cream, ventralAxis: [0, -1, 0] });
  eyes(w * .5, y + h * .22, z + .028, species === 'round' ? .16 : .115, amber);
  if (species === 'whale' || species === 'shark' || organ === 'fang') {
    mouth(p, y - .29 * h, z + .034, w * .69, h * .31, species === 'whale' ? 9 : 7);
  } else if (species === 'lance' || species === 'drill') {
    twig('rostrum', steel, [0, y, z], [0, y + .055, 1.56], species === 'drill' ? .185 : .115, .008, 'accent');
    if (species === 'drill') repeat(5, i => ring('screw-' + i, 'accent',
      [0, y + i * .01, .84 + .121 * i], .153 - .026 * i, [0, 0, 0], .025, accent));
  } else if (species === 'dolphin') {
    oval('beak', body, [0, y - .08, 1.069], [.225, .14, .33]);
    grin(.18, y - .096, 1.299);
  } else grin(w * .39, y - h * .22, z + .095);

  for (const s of sides) {
    const fork = [.79, 1.28, -.94];
    if (tail === 'paddle') {
      plume('fluke-' + s, fork, [.88 + s * .33, 1.13, -1.15], [.84 + s * .65, .87, -1.44], .239, body, accent);
    } else {
      const n = tail === 'fan' ? 3 : 1;
      repeat(n, i => {
        const spread = s * (n === 1 ? .86 : .95 - i * .33);
        plume('fluke-' + s + '-' + i, fork, [1.091, 1.27 + spread * .54, -1.07],
          [tail === 'ribbon' ? .82 : 1.48, 1.27 + spread * (tail === 'ribbon' ? 1.3 : 1), -1.32],
          tail === 'kite' ? .31 : n === 1 ? .186 : .123, body, accent);
      });
    }
    const n = { single: 1, double: 2, flare: 4, long: 2, glider: 5, stars: 3, blade: 2, legs: 4 }[fins];
    const key = 'wing-' + s;
    repeat(n, i => {
      const v = n > 1 ? i / (n - 1) : .6;
      const yEnd = { long: .48 + i * .39, stars: 2.74 - v * 1.31, double: 1.94 - v * .87,
        glider: 2.1 - v * .83, flare: 2.62 - v * 1.42, blade: 2.42 - i * 1.53, single: 1.16 }[fins];
      const breadth = (species === 'ray' || fins === 'glider') ? .285 : n === 1 ? .24 : .151;
      const x = s * ((fins === 'long' ? .87 : 1.495) - v * .168);
      if (fins === 'legs') {
        curve(key + '-claw-' + i, body, [[s * .32, y, .34 - i * .11, .097],
          [x * .88, 2.26 - i * .31, .48 - i * .27, .089], [x, 1.46 - i * .28, .84 - i * .26, .01]], accent);
      } else {
        plume(key + '-fin-' + i, [s * w * .6, y, .25 - i * .064],
          [s * (w + .31), (y + yEnd) * .5 + .12, -.1 - .09 * i], [x, yEnd, -.42 - .15 * i], breadth, body, accent);
        if (fins === 'stars') bead(key + '-star-' + i, cream, [x, yEnd, -.42 - .15 * i], .08, 'eye');
      }
    });
    if (species === 'ray') plume(key + '-sail', [s * .17, y, .36], [s * .91, y, .05], [s * 1.49, 2.01, -.55], .41, body, accent);
    repeat(3, i => curve('gill-' + s + '-' + i, accent, [[s * w * .78, y + .31 * h, .69 - i * .115, .023],
      [s * w * (.937 + i * .027), y, .61 - i * .11, .041], [s * .84 * w, y - .39 * h, .56 - i * .116, .013]], cream));
    if (organ === 'barb') whisker(p, s, y - .098, z + .041);
    if (organ === 'fang') twig('fang-' + s, cream, [s * .29, y, z], [s * .36, y - .51, z + .21], .103, .009);
    if (organ === 'horn') twig('horn-' + s, accent, [s * .26, top - .19, .35], [s * .55, top + .52, .04], .149, .008);
    if (organ === 'armor' || organ === 'visor') {
      curve('eyebrow-' + s, ink, [[0, y + .136, z + .11, .062], [s * .37, y + .236, z + .04, .12],
        [s * .78, y + .46, .25, .041]], steel);
      if (organ === 'armor') repeat(3, i => oval('scute-' + s + '-' + i, steel,
        [s * w * .79, y + .16, .36 - i * .28], [.167, .289, .218], 0, 'accent'));
    }
    if (organ === 'engine' || organ === 'fort') {
      twig('pod-' + s, steel, [s * .858, y, -.32], [s * .858, y, .59], .21, .168, 'accent');
      ring('port-' + s, 'dark', [s * .858, y, .61], .145, [0, 0, 0], .04, ink);
      bead('core-' + s, aqua, [s * .858, y, .608], .106, 'eye');
      if (organ === 'fort') box('bastion-' + s, 'accent', [s * .36, top + .18, .07], [.39, .77, .48], [0, 0, 0], steel);
    }
    if (organ === 'shoal') {
      const a = [s * .81, .91 + s * .114, .59];
      oval('fry-' + s, body, a, [.187, .162, .352]);
      bead('fry-eye-' + s, cream, [s * .71, a[1], .849], .053, 'eye');
      for (const t of sides) plume('fry-fin-' + s + '-' + t, a, [s * .96, a[1], .25], [s * 1.11, a[1] + .24 * t, .08], .096, body, accent);
    }
  }
  if (species === 'koi') {
    for (const s of sides) repeat(4, i => oval('fleck-' + s + '-' + i, i % 2 ? cream : accent,
      [s * (.242 + .103 * (i % 2)), y + h * .657, .629 - i * .194], [.146, .111, .177], 0));
  }
  if (organ === 'lantern') {
    curve('lure', body, [[0, top - .17, .24, .078], [0, top + .59, .49, .049], [0, top + .51, 1.02, .028], [0, top + .221, 1.21, .026]], amber);
    bead('lamp', amber, [0, top + .187, 1.21], .145, 'eye');
    bead('bloom', amber, [0, top + .187, 1.21], .234, 'glow');
  } else if (organ === 'crown') diadem(p, top, .29, .31);
  else if (organ === 'pad') {
    oval('sucker', ink, [0, top, .11], [.415, .118, .51]);
    repeat(5, i => twig('lamella-' + i, steel, [-.3, top + .072, .45 - i * .17], [.3, top + .072, .45 - i * .17], .057));
  } else if (organ === 'sprout') {
    repeat(5, (i, a) => plume('frond-' + i, [0, top - .12, .26], [sin(a) * .28, top + .34, .26 + cos(a) * .21],
      [sin(a) * .54, top + .69 + cos(a) * .21, .26 + cos(a) * .48], .142, '#38815d', '#badf65'));
  } else {
    curve('dorsal', body, [[0, top - .16, .14, .096, .37], [0, top + .21, -.06, .076, .214],
      [0, top + .51, -.51, .012]], accent);
  }
  if (organ === 'halo' || organ === 'moon') {
    ring('orbit', 'accent', [0, y + .28, -.74], 1.12, [0, 0, 0], .04, amber);
    if (organ === 'moon') bead('moon', ice, [-.69, y + 1.15, -.74], .234, 'eye');
  }
  if (organ === 'echo') repeat(3, i => ring('echo-' + i, 'glow', [0, y, 1.28 + i * .103], .27 + i * .139, [0, 0, 0], .028, aqua));
}

// Serpents use a transported, ventrally striped spine from the tail tip to
// the occiput. A swimming spine has a suspended tail and a ground coil
// wraps behind, then in front of the ribcage.
function serpent(p) {
  const { oval, twig, eyes, curve, sculpt, ring, plume, bead, body, accent } = p;
  const [pose, head, crown, mantle] = features(p);
  const wave = pose === 'wave', cobra = head === 'cobra';
  const [w, h, nose] = {
    cobra: [.51, .37, .9], horn: [.42, .46, 1.11], blade: [.44, .39, 1.04],
    crystal: [.51, .47, 1.02], royal: [.59, .49, 1.08], frill: [.45, .43, .94], flame: [.49, .41, 1]
  }[head];
  const y = wave ? 2.62 : 2.49;
  const tail = wave
    ? [[-1.15, 1.27, -.89, .046], [-.88, .57, -.62, .1], [-.17, .4, -.42, .174],
      [.69, .7, -.31, .247], [.56, 1.03, .03, .332], [-.235, 1.61, -.05, .359]]
    : [[1.12, .62, .79, .054], [.21, .312, .89, .158], [-.91, .342, .64, .211],
      [-.89, .397, -.63, .291], [.09, .488, -.927, .318], [.91, .59, -.33, .355],
      [.59, .75, .341, .375], [-.237, 1.11, .226, .349], [-.303, 1.55, .061, .33]];
  const spine = [...tail, [-.108, y - .541, .014, cobra ? .389 : .32], [0, y, .254, .31]];
  sculpt('spine', spine, body, { radial: 16, steps: spine.length * 3, tip: accent,
    ventral: cream, ventralAxis: [0, .21, 1] });
  if (wave) {
    for (const s of sides) plume('tail-' + s, [-1, .83, -.72], [-1.127 + .18 * s, 1.25, -.87],
      [-1.12 + s * .416, 1.73 + s * .15, -1.08], .14, body, accent);
  } else {
    repeat(3, i => bead('rattle-' + i, accent, [1.073 + i * .105, .608 + i * .079, .813 - i * .03], .109 - i * .018));
  }
  if (head === 'crystal' || head === 'flame') {
    for (const [i, [x, v, z, r]] of tail.entries()) {
      if (i % 2 === 0) continue;
      plume('sail-' + i, [x, v, z], [x - .161, v + r, z - .138],
        [x - .452, v + r + .426, z - .242], .146, body, accent, head === 'crystal' ? 'accent' : 'glow');
    }
  }
  if (mantle === 'thorns' || crown === 'thorns') {
    for (const [i, [x, v, z, r]] of tail.entries()) {
      const s = i % 2 ? 1 : -1;
      twig('spike-' + i, cream, [x, v, z], [x + .396 * s, v + .291 + r, z - .14], .12, .009);
    }
  }
  if (crown === 'chain') {
    repeat(6, i => ring('link-' + i, 'accent', [-.31 + .048 * i, 1.481 + .114 * i, .47 - i * .024],
      .098, [0, i % 2 ? 1 : .1, 0], .028, steel));
  }
  oval('skull', body, [0, y, .414], [w, h, .51], 2);
  oval('muzzle', body, [0, y - .071, .586 + (nose - .586) * .5], [w * .707, h * .552, nose * .43]);
  eyes(.519 * w, y + .086, .851, .112, head === 'flame' ? ruby : amber);
  const front = .293 + nose * .93;
  mouth(p, y - .181, front - .024, .553 * w, .125, 5);
  oval('jaw-chin', cream, [0, y - .29, front - .26], [.62 * w, .103, .329]);
  for (const s of sides) {
    bead('nostril-' + s, ink, [s * .111, y + .013, front - .058], .035, 'dark');
    curve('brow-' + s, accent, [[s * .094, y + .15, .893, .04], [s * .27, y + .193, .842, .078],
      [s * (w + .117), y + .369, .526, .022]], cream);
    if (cobra) twig('fang-' + s, cream, [s * .205, y - .11, front + .05], [s * .239, y - .473, front + .123], .071, .006);
    if (cobra || mantle === 'hood') {
      const x = mantle === 'hood' ? 1.061 : .708;
      curve('hood-' + s, body, [[-.146, 1.53, .066, .176, .092], [s * .421, 2.1, -.026, .412, .137],
        [s * .54, y + .19, -.042, x * .53, .183], [s * .27, y + .423, .073, .166, .106]], accent);
      ring('ocellus-' + s, 'accent', [s * (x * .35 + .29), y - .221, .137], x * .179, [0, 0, 0], .037, amber);
    }
    if (head === 'frill' || head === 'royal') whisker(p, s, y - .11, front + .015);
    if (head === 'blade' || head === 'horn' || head === 'royal') {
      const wide = head === 'blade';
      curve('cheek-' + s, body, [[s * .333, y, .52, .099], [s * .604, y - .047, .38, wide ? .16 : .111],
        [s * (wide ? 1.016 : .749), y + (wide ? .014 : .297), -.188, .011]], wide ? steel : accent);
    }
    if (head === 'flame' || head === 'crystal' || head === 'frill' || crown === 'mane') {
      const count = crown === 'mane' ? 6 : head === 'crystal' ? 3 : 4;
      repeat(count, i => {
        const f = i / (count - 1), up = head === 'flame' ? .81 : .362;
        const tip = [s * (.74 + .23 * sin(f * PI)), y + up - f * (crown === 'mane' ? 1.09 : .774), .023 - .48 * f];
        const base = [s * w * .488, y + .197 - f * .414, .316];
        if (head === 'crystal') twig('gem-' + s + '-' + i, ice, base, tip, .159, .007, 'accent');
        else plume('mane-' + s + '-' + i, base, [s * .552, y + .381 - f * .734, .198], tip, .147, body, accent);
      });
    }
    if (crown === 'horns' || crown === 'royal') {
      curve('antler-' + s, amber, [[s * .212, y + .256, .393, .132], [s * .474, y + .585, .254, .082],
        [s * .581, y + .936, -.132, .011]], cream);
      twig('tine-' + s, amber, [s * .412, y + .482, .287], [s * .837, y + .639, .193], .077, .006);
    }
    if (crown === 'triple') {
      const x = s * 1.054, h2 = y - .425;
      curve('neck-' + s, body, [[-.191, 1.517, 0, .157], [s * .712, 1.374, .125, .157],
        [x, h2, .365, .174]], accent);
      oval('head-' + s, body, [x, h2, .425], [.279, .247, .416]);
      for (const d of sides) {
        bead('eye-' + s + '-' + d, amber, [x + .129 * d, h2 + .061, .758], .061, 'eye');
        twig('horn-' + s + '-' + d, accent, [x + .091 * d, h2 + .158, .386], [x + .239 * d, h2 + .437, .138], .083, .007);
      }
      oval('maw-' + s, ink, [x, h2 - .069, .817], [.146, .062, .037], 0);
    }
    if (mantle === 'wings' || mantle === 'fins' || mantle === 'blade') {
      const wing = mantle === 'wings', fins = mantle === 'fins';
      const key = 'wing-' + s;
      const n = wing ? 6 : fins ? 3 : 2;
      repeat(n, i => {
        const f = i / (n - 1);
        const b = [s * (wing ? .92 : .61), (wing ? 2.264 : 1.878) - f * .548, -.273];
        const tip = [s * (1.498 - f * .264), (wing ? 3.123 : fins ? 2.077 : 2.416) - f * (wing ? 1.73 : .97), -.76 + .31 * f];
        plume(key + '-ray-' + i, [s * .083, 1.817, .066], b, tip, wing ? .184 : .143, body, accent);
        if (wing || !fins) twig(key + '-bone-' + i, accent, b, tip, .052, .009, 'accent');
      });
    }
    if (mantle === 'glow') repeat(4, i => {
      const at = [s * (1.018 + .162 * sin(i * 2)), .923 + .52 * i, .312 - .272 * i];
      bead('wisp-' + s + '-' + i, accent, at, .072, 'eye');
      bead('mist-' + s + '-' + i, accent, at, .148, 'glow');
    });
  }
  if (crown === 'crown' || crown === 'royal') diadem(p, y + h * .78, .359, .28);
  if (crown === 'crest' || head === 'horn') {
    curve('crest', accent, [[0, y + .21, .72, .136], [0, y + .473, .547, .101],
      [0, y + (crown === 'crest' ? .906 : .646), .2, .009]], cream);
  }
  if (mantle === 'halo') {
    ring('halo', 'accent', [0, y - .054, -.414], 1.149, [0, 0, 0], .052, amber);
    repeat(8, (i, a) => bead('star-' + i, cream, [1.148 * sin(a), y - .054 + 1.148 * cos(a), -.414], .075, 'eye'));
  } else if (mantle === 'wind') {
    repeat(3, i => ring('vortex-' + i, 'glow', [0, .986 + .305 * i, 0], 1.09 + i * .172,
      [1.393, -.29 + i * .337, .16], .04, aqua));
  } else if (mantle === 'barb') {
    repeat(3, i => curve('beard-' + i, cream, [[.147 * (i - 1), y - .25, .98, .071],
      [.243 * (i - 1), y - .518, .928, .048], [.354 * (i - 1), y - .837, .712, .009]], accent));
  }
}

// The shoulder height and stance drive all four limbs. Long-bodied forms
// sprawl with elbows outside the ribs, theropods stand on the hind pair.
function runner(p) {
  const { oval, twig, eyes, curve, sculpt, ring, plume, bead, body, accent } = p;
  const [species, crest, tail, hide] = features(p);
  const lizard = species === 'lizard', croc = species === 'croc', tri = species === 'tri';
  const four = lizard || croc || tri, raptor = species === 'raptor', twin = species === 'twin';
  const [w, h, y, rib, hip] = {
    rex: [.612, .551, 2.652, .582, 1.156], tri: [.635, .511, 1.832, .707, .989],
    lizard: [.534, .403, 1.903, .523, .825], croc: [.624, .37, 1.814, .616, .744],
    hammer: [.787, .459, 2.461, .598, 1.167], raptor: [.426, .46, 2.527, .413, 1.251],
    twin: [.398, .394, 2.422, .574, 1.129]
  }[species];
  const shoulder = y - .744;
  const tip = tail === 'curl' ? [1.092, hip + 1.021, -.86] : [1.14, hip * .738, -1.031];
  const root = tail === 'curl' ? [1.232, hip + .331, -.951] : [.73, hip * .592, -1.048];
  sculpt('torso', [[...tip, tail === 'club' ? .141 : .032], [...root, .16], [.183, hip - .144, -.944, .249],
    [0, hip, -.57, rib * .837], [0, hip + .219, -.155, rib, rib * 1.09], [0, shoulder, .133, rib * .883],
    [0, y - .297, .376, w * .669], [0, y, .534, w * .626]], body,
  { steps: 24, radial: 16, ventral: cream, ventralAxis: [0, -.58, .775], tip: accent });
  if (tail === 'club') {
    oval('club', accent, tip, [.291, .242, .266], 1, 'accent');
    repeat(4, (i, a) => twig('knob-' + i, cream, tip, [tip[0] + .387 * sin(a), tip[1] + .381 * cos(a), tip[2]], .12, .01));
  } else if (tail === 'blade') {
    for (const s of sides) plume('blade-' + s, root, [1.119, tip[1] + s * .211, -1.044],
      [1.427, tip[1] + s * .494, -1.173], .175, steel, cream, 'accent');
  } else if (tail === 'whip') {
    curve('lash', body, [[...tip, .046], [1.34, tip[1] + .27, -.76, .027], [1.36, tip[1] + .597, -.576, .009]], accent);
  }
  for (const s of sides) {
    const step = s * .149;
    const fy = hip * .704;
    const foot = four ? .802 : .555, z = (four ? -.457 : .004) + step;
    curve('hind-' + s, body, [[s * rib * .581, hip + .102, -.422, .272],
      [s * foot, fy, z + .154, raptor ? .18 : .261], [s * foot, .362, z - .212, .145],
      [s * foot, .188, z + .102, .112]], accent);
    oval('thigh-' + s, body, [s * (rib * .96), hip, -.268], [.269, hip * .424, .341]);
    oval('heel-' + s, body, [s * foot, .174, z + .17], [.233, .135, .29], 0);
    repeat(3, i => twig('toe-' + s + '-' + i, cream, [s * foot + (i - 1) * .115, .15, z + .352],
      [s * foot + (i - 1) * .176, .066, z + (i === 1 ? .675 : .563)], .085, .005));
    const arm = four ? 'fore-' + s : 'pincer-arm-' + s;
    const claws = hide === 'claws';
    const wrist = four ? [s * .899, .189, .677 - step] : [s * (claws ? 1.047 : .689), shoulder - .355, .717 + step];
    curve(arm, body, [[s * rib * .71, shoulder, .154, .221], [s * (four ? 1.013 : .766), shoulder - .236, .118, .167],
      [s * (four ? 1.041 : .846), shoulder - .445, .459, .126], [...wrist, .112]], accent);
    oval(arm + '-paw', body, wrist, [.196, .146, .194]);
    repeat(3, i => {
      const d = (i - 1) * .111;
      const [x, v, q] = wrist;
      curve(arm + '-claw-' + i, cream, [[x + d, v, q + .092, .061], [x + d * 1.26, v, q + .246, .051],
        [x + d * 1.53, v - (four ? .121 : .207), q + (claws ? .491 : .342), .008]], ice, [1, 0, 0], 6);
    });
    if (hide === 'armor' || hide === 'reactor') {
      oval(arm + '-guard', steel, [s * rib * .931, shoulder + .042, .175], [.316, .304, .288], 0, 'accent');
      ring(arm + '-rim', 'accent', [s * rib * .951, shoulder + .061, .396], .157, [0, 0, 0], .039, ink);
      bead(arm + '-lamp', accent, [s * rib * .951, shoulder + .061, .452], .101, 'eye');
      if (hide === 'reactor') {
        ring(arm + '-coil', 'glow', [s * rib * .951, shoulder + .061, .405], .259, [0, 0, 0], .044, aqua);
        twig(arm + '-rod', steel, [s * .621, shoulder, .123], [s * 1.194, shoulder + .541, -.334], .146, .094, 'accent');
      }
    }
    if (hide === 'spikes' || hide === 'plates' || hide === 'fins') repeat(5, i => {
      const height = shoulder - i * (shoulder - hip) * .26;
      const x = s * (rib * .637 + i * .04), b = .19 - .224 * i;
      if (hide === 'spikes') twig('quill-' + s + '-' + i, cream, [x, height, b], [x + s * .567, height + .479, b - .313], .124, .011);
      else if (hide === 'plates') oval('scale-' + s + '-' + i, accent, [x, height + .174, b], [.246, .209, .164], 0, 'accent');
      else plume('gill-' + s + '-' + i, [x, height, b], [x + s * .338, height + .281, b - .172], [x + s * .611, height + .551 - i * .127, b - .392], .139, body, accent);
    });
    if (hide === 'flames' || hide === 'comet') repeat(4, i => {
      const x = s * (.505 + i * .141);
      const v = hide === 'comet' ? y + .92 - .16 * i : y + .48 - .27 * i;
      if (hide === 'comet') {
        bead('ember-' + s + '-' + i, amber, [x + s * .362, v + .119, -.376], .112 - i * .014, 'eye');
      }
      plume('fire-' + s + '-' + i, [s * .218, shoulder - i * .074, -.141 * i], [x, v - .647, -.13 * i],
        [x + .226 * s, v, -.39 - .151 * i], .19, '#e94026', amber, i % 2 ? 'glow' : 'body');
    });
    if (hide === 'steam') repeat(4, i => bead('cloud-' + s + '-' + i, ice,
      [s * (.79 + .112 * sin(i)), 1.917 + i * .289, -.42], .178 + .043 * i, 'glow'));
  }
  const long = croc || raptor;
  const front = long ? 1.397 : 1.286;
  if (twin) {
    for (const s of sides) {
      const x = s * .49;
      curve('neck-' + s, body, [[0, shoulder, .214, .237], [x, y - .274, .311, .181], [x, y, .478, .204]], accent);
      oval('skull-' + s, body, [x, y, .596], [w, h, .466], 2);
      oval('nose-' + s, accent, [x, y - .108, .936], [.326, .182, .26]);
      oval('jaws-' + s, ink, [x, y - .164, 1.145], [.272, .123, .091]);
      repeat(5, i => twig('fang-' + s + '-' + i, cream, [x + (i - 2) * .084, y - .084, 1.215],
        [x + (i - 2) * .084, y - .201, 1.249], .041, .006));
      for (const t of sides) bead('eye-' + s + '-' + t, amber, [x + .18 * t, y + .109, .993], .084, 'eye');
    }
  } else {
    oval('skull', body, [0, y, .571], [w, h, .551], 2);
    oval('snout', body, [0, y - .092, long ? 1.031 : .964], [w * .788, h * .512, long ? .42 : .378]);
    eyes(w * .539, y + h * .221, 1.048, crest === 'round' ? .149 : .123, amber);
    if (crest === 'round') p.grin(w * .462, y - .143, front + .031);
    else mouth(p, y - .199, front - .014, w * .728, h * .328, long ? 7 : 9);
    oval('chin', cream, [0, y - .315, .94], [w * .724, h * .246, .365]);
    for (const s of sides) {
      bead('nose-' + s, ink, [s * .119, y + .033, front - .019], .037, 'dark');
      if (crest !== 'round') twig('brow-' + s, accent, [s * w * .223, y + .148, 1.078],
        [s * w, y + .376, .686], .062, .113);
    }
  }
  if (crest === 'ridge') repeat(5, i => {
    const z = .813 - .244 * i;
    twig('crest-' + i, accent, [0, y + .124, z], [0, y + h + .354 - i * .074, z - .383], .161, .007);
  });
  if (crest === 'helm') {
    oval('cap', steel, [0, y + .264, .529], [w * 1.071, h * .676, .592], 1, 'accent');
    bead('visor', accent, [0, y + .347, 1.083], .117, 'eye');
    for (const s of sides) twig('ear-' + s, steel, [s * w * .823, y + .314, .539],
      [s * w * 1.436, y + .585, -.07], .181, .012, 'accent');
  }
  if (tri || crest === 'frill') {
    repeat(11, i => {
      const a = (i - 5) * .362;
      const k = tri && crest === 'frill' ? 1.231 : tri ? 1.026 : .94;
      plume('ruff-' + i, [0, y, .27], [.637 * sin(a), y + .637 * cos(a), .204],
        [k * sin(a), y + k * cos(a), .064], .211, body, accent);
    });
  }
  if (tri) twig('nasal', cream, [0, y, 1.17], [0, y + .556, 1.504], .134, .009);
  if (crest === 'horn') {
    for (const s of sides) {
      const x = s * (twin ? .58 : w * .587);
      curve('horn-' + s, cream, [[x, y + .249, .79, .147], [x + s * .137, y + .568, .91, .098],
        [x + s * .291, y + .896, tri ? 1.415 : .781, .012]], amber);
    }
  }
}

// Shoreline species have a shared squat stance. The four controls select
// species, proportions, headgear and a mechanical or natural adaptation.
function shore(p) {
  const { oval, twig, eyes, curve, ring, plume, bead, box, body, accent } = p;
  const [species, build, head, trait] = features(p);
  const penguin = species === 'penguin', frog = species === 'frog', kappa = species === 'kappa';
  const shell = !penguin && !frog;
  const [w, y] = { round: [.69, 2.01], tall: [.58, 2.32], stout: [.815, 1.89], slim: [.472, 2.113] }[build];
  const h = .478 * y;
  const fx = w * .777, z = shell ? .512 : .29, top = y + .47;
  const face = frog ? .697 : penguin ? .561 : .585;
  oval('chest', body, [0, h + .097, -.027], [w, h, .61], 2);
  oval('belly', penguin ? ice : cream, [0, h + .01, .275], [w * .818, .791 * h, .406], 2);
  oval('skull', body, [0, y, z], [face, .535, .521], 2);
  for (const s of sides) {
    const a = 'wing-' + s;
    if (frog) {
      oval('eye-bump-' + s, body, [s * .374, y + .274, z + .14], [.237, .296, .257]);
      oval('haunch-' + s, body, [s * w * .97, .643, -.137], [.326, .488, .503]);
      curve('hock-' + s, accent, [[s * w, .817, -.18, .152], [s * (w + .298), .33, -.339, .164],
        [s * (fx + .17), .117, .273, .077]], body);
      curve(a + '-hand', body, [[s * .398, 1.382, .17, .155], [s * .743, .894, .448, .116],
        [s * .469, .479, .729, .108]], accent);
      repeat(3, i => bead(a + '-pad-' + i, accent, [s * (.354 + i * .109), .422, .787], .076));
    } else {
      curve(a + '-flipper', body, [[s * w * .69, y - .427, .023, .204, .178],
        [s * (w + .293), y - .653, .037, .222, .131],
        [s * 1.309, y - (trait === 'wings' ? .168 : 1.108), .333, .063, .086]], accent, [0, 1, 0]);
      if (penguin) oval('cheek-' + s, ice, [s * .185, y - .049, z + .298], [.266, .37, .214]);
      if (shell) twig('arm-' + s, body, [s * w * .844, .704, -.159], [s * fx, .189, .241], .233, .189);
    }
    const foot = frog ? fx + .169 : fx;
    oval('foot-' + s, penguin ? amber : body, [s * foot, .167, .318], [.273, .139, .363]);
    repeat(3, i => {
      const x = s * foot + (i - 1) * .14;
      const end = [x + (i - 1) * .066, .091, i === 1 ? .84 : .734];
      twig('toe-' + s + '-' + i, penguin ? amber : shell ? cream : accent,
        [x, .142, .49], end, .089, shell ? .009 : .061);
      if (frog) bead('footpad-' + s + '-' + i, accent, end, .071);
    });
    if (trait === 'wings' || trait === 'cloak') repeat(4, i => {
      const cape = trait === 'cloak';
      plume(a + '-plume-' + i, [s * .26, y - .321, -.139], [s * (.74 + i * .071), cape ? 1.07 : y + .022 - i * .157, -.399],
        [s * (1.445 - i * .121), cape ? .282 + i * .066 : y + .565 - i * .376, -.692],
        .229, cape ? ink : ice, accent);
    });
    if (trait === 'engine') {
      twig(a + '-jet', steel, [s * .751, 1.114, -.603], [s * .751, 1.114, .483], .187, .236, 'accent');
      ring(a + '-nozzle', 'dark', [s * .751, 1.114, .482], .185, [0, 0, 0], .041, ink);
      bead(a + '-core', aqua, [s * .751, 1.114, .489], .135, 'eye');
    }
    if (trait === 'spots') repeat(3, i => oval('spot-' + s + '-' + i, accent,
      [s * (w + .102 + i * .052), .821 - i * .143, .29], [.07, .084, .051], 0));
    if (head === 'horn') twig('ear-' + s, accent, [s * .282, y + .34, z], [s * .611, top + .448, z - .189], .147, .013);
    if (trait === 'armor' || trait === 'shield') oval(a + '-pauldron', steel, [s * .668, y - .528, .162], [.303, .282, .281], 1, 'accent');
  }
  if (head === 'visor') box('mask', 'dark', [0, y + .086, z + .459], [.997, .25, .085], [0, 0, 0], ink);
  eyes(frog ? .351 : .21, y + (frog ? .229 : .086), z + (frog ? .424 : .517), frog ? .175 : .115);
  if (penguin || kappa) {
    curve('bill', amber, [[0, y - .089, z + .322, .173, .091], [0, y - .116, z + .534, .238, .122],
      [0, y - .152, z + .799, .041, .024]], '#de6626');
  } else p.grin(.354, y - .101, z + .456, .093);
  if (trait === 'tongue') curve('tongue', ruby, [[0, y - .184, z + .475, .059],
    [.235, y - .432, .99, .081], [.878, y - .236, 1.238, .065], [1.116, y + .101, .852, .032]]);
  if (shell) {
    oval('carapace', ink, [0, h + .257, -.342], [w + .282, h + .11, .721], 2);
    repeat(9, (i, a) => {
      const at = [sin(a) * (w + .169), h + .251 + cos(a) * h, -.277];
      oval('shield-' + i, accent, at, [.257, .219, .303], 0);
      if (trait === 'spikes') twig('spike-' + i, cream, at, [at[0] + sin(a) * .432,
        at[1] + cos(a) * .23, -.713], .147, .006);
    });
  }
  if (trait === 'shield') {
    oval('guard', steel, [1, 1.267, .651], [.456, .61, .136], 1, 'accent');
    ring('crest', 'accent', [1, 1.267, .773], .254, [0, 0, 0], .057, amber);
    bead('stone', accent, [1, 1.267, .79], .163);
  }
  if (trait === 'turret') {
    for (const s of sides) twig('lever-' + s, steel, [s * .585, h, -.707], [s * .308, y + .736, -.731], .119, .092, 'accent');
    oval('bucket', steel, [0, y + .728, -.735], [.642, .163, .477], 1, 'accent');
    bead('boulder', ink, [0, y + .987, -.728], .327);
  }
  if (trait === 'strings') repeat(5, i => twig('string-' + i, amber, [(i - 2) * .085, .48, .696],
    [(i - 2) * .085, 1.553, .696], .018, .018, 'accent'));
  if (head === 'leaf' || head === 'hat') {
    oval('hat', head === 'leaf' ? '#72b159' : accent, [0, top, z], [.721, .092, .657]);
    if (head === 'hat') twig('felt', body, [0, top, z], [0, top + .29, z], .45, .341);
    else twig('stem', '#41744e', [0, top, z], [.173, top + .23, z], .048);
  }
  if (head === 'helm') {
    oval('helm', steel, [0, y + .294, z], [.577, .338, .543], 1, 'accent');
    plume('plume', [0, top, z], [0, top + .426, z - .233], [.376, top + .46, z - .639], .177, ruby, amber);
  }
  if (head === 'crown') diadem(p, top, z, .311);
  if (head === 'halo' || head === 'crescent') ring('aureole', 'accent', [0, top + .178, z], .59, [1.39, .224, 0], .046, amber);
  if (head === 'crest' || head === 'ice') repeat(5, i => twig('crystal-' + i, ice,
    [(i - 2) * .104, y + .253, z], [(i - 2) * .302, top + .643 - Math.abs(i - 2) * .159, z - .229], .141, .01, 'accent'));
  if (trait === 'twin') {
    oval('hatchling', '#84bf5c', [0, top + .197, z], [.393, .327, .336]);
    for (const s of sides) {
      bead('tadpole-' + s, ink, [s * .183, top + .321, z + .268], .081, 'dark');
      bead('spark-' + s, ice, [s * .169, top + .343, z + .334], .026, 'eye');
      oval('palm-' + s, '#84bf5c', [s * .322, top, z + .231], [.154, .083, .161], 0);
    }
    bead('fruit', '#ee9521', [0, top + .643, z], .192);
  }
}

// Free surfaces, caught droplets and suspended aeration bubbles use the
// same five material batches as the hard shells and scales.
function tidal(p) {
  const { oval, sculpt, curve, ring, twig, bead, eyes, body, accent } = p;
  const [form, crest, aura] = features(p);
  const guard = form === 'guard', cup = form === 'cup', drop = form === 'drop';
  const cloud = form === 'cloud', snow = form === 'snow';
  const y = guard ? 2.413 : cloud ? 2.118 : cup ? 1.22 : drop ? 1.532 : snow ? 2.23 : 1.451;
  const z = drop ? .766 : cloud ? .596 : guard ? .562 : cup ? .75 : snow ? .501 : .818;
  const top = cup ? 2.042 : drop ? 2.563 : cloud ? 2.541 : y + .451;
  if (cup) {
    sculpt('cup', [[0, .244, 0, .46], [0, .497, 0, .577], [0, 1.19, 0, .786],
      [0, 1.88, 0, .891], [0, 1.915, 0, .836]], body, { radial: 24, tip: cream });
    ring('rim', 'accent', [0, 1.88, 0], .899, [PI / 2, 0, 0], .059, amber);
    ring('handle', 'body', [.897, 1.187, -.026], .442, [0, 0, 0], .122, body);
    oval('saucer', cream, [0, .175, 0], [1.185, .136, 1.185], 2);
    oval('tea', '#6a352c', [0, 1.909, 0], [.865, .08, .865]);
  } else if (snow || cloud) {
    oval('core', body, [0, y, 0], [.655, .619, .619], 2);
    if (snow) {
      oval('base', ice, [0, .928, 0], [.956, .879, .914], 2);
      repeat(3, i => bead('coal-' + i, ink, [0, 1.386 - i * .381, .782 + (i === 1 ? .121 : 0)], .094, 'dark'));
    } else {
      for (const s of sides) {
        oval('cloud-' + s, body, [s * .685, y - .064, -.071], [.631, .498, .561], 2);
        oval('puff-' + s, accent, [s * .392, y + .216, -.092], [.439, .531, .495]);
        repeat(4, i => {
          const a = [s * (.216 + i * .236), .393 + (i % 3) * .236, .04];
          bead('rain-' + s + '-' + i, aqua, a, .108, 'eye');
          twig('drip-' + s + '-' + i, aqua, a, [a[0] + .121, a[1] + .325, .041], .102, .005, 'eye');
        });
      }
    }
  } else {
    const rows = guard
      ? [[0, .177, 0, .868], [0, .716, 0, .394], [0, 1.36, 0, .48],
        [0, 1.862, 0, .923, .631], [0, 2.204, 0, .398]]
      : drop
        ? [[0, .512, 0, .163], [0, .913, 0, .692], [0, 1.348, 0, .846],
          [0, 1.849, 0, .713], [.166, 2.431, 0, .224], [.557, 2.823, 0, .023]]
        : [[0, .123, 0, 1.06], [0, .437, 0, .933], [0, .971, 0, 1.059],
          [0, 1.613, 0, .751], [.134, 1.973, 0, .329], [.31, 2.114, .04, .044]];
    sculpt('fluid', rows, body, { radial: 20, steps: 19, tip: accent, ventral: cream, ventralAxis: [0, -.23, 1] });
    if (guard) oval('head', body, [0, y, 0], [.589, .576, .563], 2);
    if (!drop) repeat(8, (i, a) => oval('pool-' + i, body, [.891 * sin(a), .226, .891 * cos(a)],
      [.39, .202, .397], 1));
    for (const s of sides) {
      const id = 'pincer-tide-' + s;
      const v = guard ? 1.923 : 1.18;
      curve(id, body, [[s * .532, v, 0, guard ? .314 : .197], [s * .956, v - .256, .216, .213],
        [s * 1.166, v + (guard ? -.428 : .512), .502, .126]], accent);
      bead(id + '-hand', accent, [s * 1.166, v + (guard ? -.428 : .512), .502], guard ? .297 : .168);
      repeat(3, i => bead('bubble-' + s + '-' + i, ice, [s * (.476 + .069 * i), y - .187 - .141 * i,
        z - .183], .056 - .008 * i, 'glow'));
    }
  }
  eyes(.259, y, z, .143, amber);
  if (crest === 'tooth') mouth(p, y - .246, z + .046, .393, .171, 7);
  else p.grin(.257, y - .201, z + (drop || !guard && !cup && !cloud && !snow ? .112 : .014), .083);
  if (crest === 'horn') {
    for (const s of sides) curve('ear-' + s, accent, [[s * .312, top - .312, 0, .198],
      [s * .519, top + .216, 0, .143], [s * .846, top + .611, .13, .012]], ice);
  } else if (crest === 'whirl') {
    repeat(4, i => ring('eddy-' + i, 'accent', [0, top - .234 + .166 * i, 0], .302 + i * .154,
      [1.327 + .073 * i, .19 * i, .146], .072, accent));
  } else if (crest === 'crown') diadem(p, top, 0, .381);
  else if (crest === 'gem') repeat(5, i => twig('prism-' + i, ice,
    [0, top - .173, 0], [(i - 2) * .364, top + .762 - .164 * Math.abs(i - 2), .074], .17, .017, 'accent'));
  else if (crest === 'foam') {
    repeat(9, (i, a) => bead('froth-' + i, cream, [.51 * sin(a), top + .068 * sin(a * 3), .51 * cos(a)], .281, 'body'));
    bead('dollop', ice, [0, top + .154, 0], .429, 'body');
  } else if (crest === 'pearl') {
    bead('bead', accent, [0, top + .164, 0], .247);
    bead('gleam', ice, [-.074, top + .271, .186], .058, 'eye');
  }
  if (aura === 'swirl') {
    repeat(3, i => ring('wave-' + i, 'glow', [0, .425 + .149 * i, 0], 1.037 + i * .184, [1.478, .117 * i, .231], .048, accent));
  } else if (aura === 'mist') {
    for (const s of sides) repeat(6, i => bead('spray-' + s + '-' + i, aqua,
      [s * (1.142 + .241 * cos(i * 2)), .62 + .413 * i, .491 * sin(i)], .094 + .028 * (i % 3), 'glow'));
  } else if (aura === 'halo') ring('halo', 'accent', [0, y + .47, -.814], 1.217, [0, 0, 0], .055, amber);
  else if (aura === 'mirror') {
    for (const s of sides) oval('mirror-' + s, steel, [s * 1.043, 1.774, -.416], [.341, .937, .169], 2, 'accent');
  } else if (aura === 'shield') {
    oval('guard', ink, [0, 1.363, .536], [.775, .739, .204], 2);
    ring('rim', 'accent', [0, 1.363, .656], .587, [0, 0, 0], .067, amber);
    bead('crystal', accent, [0, 1.363, .781], .32);
  } else if (aura === 'twin') {
    for (const s of sides) {
      const v = cloud ? 1.163 : 2.388;
      oval('bud-' + s, body, [s * 1.086, v, .229], [.298, .275, .29]);
      for (const d of sides) bead('speck-' + s + '-' + d, amber, [s * 1.086 + d * .116, v + .05, .492], .057, 'eye');
    }
  }
}

// Reef 9. Floating tails and forelimbs are built around independent curves.
// Appendage names follow the articulated wing and shoulder convention.
function siren(p) {
  const { anatomy, body, accent, bead, curve, eyes, grin, oval, plume, ring, sculpt, twig } = p;
  const princess = anatomy === 'reef9-pearl-princess', herald = anatomy === 'reef9-lagoon-herald';
  const rainbow = anatomy === 'reef9-rainbow', singer = anatomy === 'reef9-lullaby';
  const spectrum = ['#ed5167', '#fe9838', '#ffe575', '#83ea92', '#48dbf6', '#3669c9', '#b257ba'];
  const face = '#ffdac0', hair = herald ? '#38295d' : singer ? '#3a2945' : accent;
  const y = princess ? 2.356 : herald ? 2.782 : singer ? 2.681 : 2.594;
  const r = princess ? .491 : .367;
  const waist = y - .966;
  const caudal = herald || singer ? -1 : 1;
  const fluke = [caudal * .897, .726, -.432];
  sculpt('sea-tail', [[...fluke, .076], [caudal * .733, .351, -.18, .117],
    [caudal * .214, .312, .269, .168], [-caudal * .309, .624, .286, .234],
    [-caudal * .174, waist * .747, .16, .351], [0, waist, .011, .329, .27]],
  body, { steps: 21, radial: 14, tip: accent, ventral: ice, ventralAxis: [0, .043, 1] });
  const rays = princess ? 3 : rainbow ? 7 : singer ? 5 : 4;
  repeat(rays, i => {
    const t = i / (rays - 1), d = .546 * (2 * t - 1);
    plume('fluke-' + i, fluke, [caudal * (.981 + d * .382), 1.077, -.536],
      [caudal * (.94 + d), 1.34 + Math.abs(d) * .68, -.712 - .31 * t],
      rainbow ? .094 : .157, body, rainbow ? spectrum[i] : accent);
  });
  repeat(4, i => {
    const x = -caudal * (.07 + .077 * i), v = waist - .072 - .193 * i;
    repeat(3, j => {
      const at = [x + (j - 1) * .142, v + .052 * (j % 2), .312 + i * .059];
      oval('scale-' + i + '-' + j, (j + i) % 2 ? body : accent, at, [.093, .121, .03], 0, 'accent');
    });
  });
  sculpt('tunic', [[0, waist - .039, .024, .369, .301], [0, waist + .228, .035, .257, .195],
    [0, y - .536, .061, .412, .261], [0, y - .384, .02, .337, .208], [0, y - .328, .082, .144]],
  body, { radial: 12, tip: accent });
  twig('neck', face, [0, y - .389, .09], [0, y - .241, .106], .123, .117);
  oval('hair', hair, [0, y + .038, -.033], [r + .074, r * 1.191, r + .068], 2);
  oval('face', face, [0, y, .158], [r, r * 1.041, r * .959], 2);
  eyes(r * .433, y + .007, .158 + r * .863, princess ? .102 : .082, '#63d8ab');
  if (singer) oval('song', ink, [0, y - .128, .489], [.059, .045, .024], 0);
  else grin(.104, y - .127, .145 + r * .873, .023);
  for (const s of sides) {
    const hand = 'pincer-arm-' + s;
    const raised = herald ? s > 0 : singer ? s < 0 : rainbow;
    const wrist = [s * (raised ? .893 : princess ? .736 : .548), y - (raised ? .087 : .829), .588];
    curve(hand, face, [[s * .287, y - .489, .03, .105], [s * .614, y - .632, .146, .082],
      [...wrist, .061]], cream);
    bead(hand + '-palm', face, wrist, .093, 'body');
    oval(hand + '-sleeve', accent, [s * .393, y - .538, .077], [.167, .151, .182], 0, 'accent');
    plume('fringe-' + s, [0, y + r * .938, .157],
      [s * r * .458, y + r * .731, .38], [s * r * .956, y + .025, .354], .145, hair, hair);
    repeat(singer ? 5 : 3, i => {
      const length = singer ? 1.583 : herald ? .636 : .948;
      curve('lock-' + s + '-' + i, hair, [[s * r * .584, y + .247, .046 - i * .087, .114],
        [s * (r + .085 + .069 * i), y - .184, -.088 * i, .096],
        [s * (.496 + .098 * i), y - length * .73, -.351, .068],
        [s * (.783 + .088 * i), y - length + i * .093, -.426 + .143 * i, .014]], accent);
    });
    bead('earring-' + s, amber, [s * r, y - .145, .213], .064);
    plume('ear-fin-' + s, [s * r * .691, y - .064, .15], [s * (r + .168), y, .036],
      [s * (r + .341), y + .339, -.059], .125, body, accent);
    if (herald && raised) {
      curve(hand + '-shell', cream, [[s * .127, y - .094, .518, .044], [.581, y - .051, .663, .119],
        [1.144, y + .139, .742, .302]], amber);
      ring(hand + '-bell', 'accent', [1.145, y + .139, .742], .316, [0, 1.343, .25], .059, amber);
    }
    if (singer && raised) {
      for (const d of sides) {
        curve(hand + '-harp-' + d, amber, [[-.893, y - .137, .66, .051],
          [-.893 + d * .291, y + .139, .66, .039], [-.893 + d * .254, y + .477, .68, .027]]);
      }
      twig(hand + '-yoke', amber, [-1.167, y + .441, .68], [-.611, y + .441, .68], .042);
      repeat(5, i => twig(hand + '-string-' + i, cream,
        [-1.057 + i * .083, y - .064, .665], [-1.057 + i * .083, y + .441, .677], .009));
    }
  }
  repeat(5, i => bead('necklace-' + i, cream, [(i - 2) * .102, y - .544 + .028 * Math.abs(i - 2), .32 - .025 * Math.abs(i - 2)], .047));
  if (princess || herald) diadem(p, y + r, -.02, princess ? .34 : .218);
  if (princess) {
    repeat(7, i => {
      const a = (i - 3) * .394;
      plume('shell-' + i, [0, .194, -.723], [.413 * sin(a), .434 + .217 * cos(a), -.777],
        [1.399 * sin(a), .891 + .941 * cos(a), -.995], .249, body, accent);
    });
    bead('pearl', ice, [0, waist + .087, .457], .193);
  } else if (rainbow) {
    repeat(7, i => ring('spectrum-' + i, 'glow', [0, 2.09, -.93], 1.138 + i * .061, [0, 0, 0], .032, spectrum[i]));
  } else if (!herald && !singer) {
    repeat(7, (i, a) => plume('petal-' + i, [0, y + .219, .081],
      [.283 * sin(a), y + .387, .081 + .283 * cos(a)], [.572 * sin(a), y + .624, .081 + .502 * cos(a)], .121, accent, cream));
    bead('dew', aqua, [0, waist + .163, .793], .252, 'glow');
    bead('dew-core', ice, [0, waist + .163, .793], .121, 'eye');
  }
}

// Reef sentries have either a caudal trunk, a two-legged stride or a
// low paired stance. The two wardens share a shell and key motif.
function sentry(p) {
  const { anatomy, body, accent, bead, curve, eyes, oval, plume, ring, sculpt, twig } = p;
  const nose = anatomy === 'reef9-saw-nose', helm = anatomy === 'reef9-arena-fish';
  const captain = anatomy === 'reef9-reef-commander', sturgeon = anatomy === 'reef9-sturgeon';
  const sand = anatomy === 'reef9-sand-warden', trench = anatomy === 'reef9-trench-warden';
  const spike = anatomy === 'reef9-spiny-fin', coral = anatomy === 'reef9-coral-guard';
  const piranha = anatomy === 'reef9-biped-piranha', lung = anatomy === 'reef9-bellows';
  const warden = sand || trench, biped = piranha || helm || coral || captain;
  const w = lung ? .781 : piranha ? .846 : captain ? .692 : warden ? .572 : .536;
  const y = piranha ? 1.783 : warden ? 2.434 : captain ? 2.738 : 2.271;
  const z = nose ? .45 : .859;
  if (biped) {
    oval('trunk', body, [0, y - .723, -.119], [w * .822, .754, .451], 2);
    for (const s of sides) {
      const d = s * .157, x = s * (piranha ? .578 : .467);
      curve('leg-' + s, body, [[s * w * .412, y - .832, -.049, .225],
        [x, .696, d + .167, .196], [x * 1.161, .326, d - .056, .121], [x, .172, d + .239, .138]], accent);
      oval('foot-' + s, body, [x, .162, d + .294], [.251, .145, .374]);
      repeat(3, i => twig('spur-' + s + '-' + i, cream, [x + (i - 1) * .13, .176, d + .479],
        [x + (i - 1) * .223, .074, d + .736], .083, .009));
    }
    plume('tail', [0, y - .743, -.083], [-.74, y - 1.102, -.691],
      [-1.319, y - .452, -1.131], .218, body, accent);
  } else {
    const hand = sand || spike ? -1 : 1;
    sculpt('fish-tail', [[hand * .882, .637, -.617, .092], [hand * .492, .331, -.336, .15],
      [-hand * .169, .429, -.072, .213], [-hand * .378, .934, .038, .291],
      [0, 1.414, 0, w * .872, .446], [0, y, .061, w * .88, .456]], body,
    { radial: 14, steps: 18, ventral: cream, ventralAxis: [0, 0, 1] });
    const n = nose ? 2 : warden ? 4 : lung ? 3 : 5;
    repeat(n, i => plume('tail-' + i, [hand * .751, .483, -.526], [hand * (.905 + i * .063), .818, -.811],
      [hand * (.481 + i * .949 / (n - 1)), 1.336 - i * .129, -.904 - .081 * i], .162, body, accent));
  }
  oval('skull', body, [0, y, .169], [w, piranha ? .84 : .58, z - .096], 2);
  eyes(w * .496, y + .091, z - .016, warden ? .164 : .124, trench ? aqua : amber);
  if (nose) {
    twig('beak', steel, [0, y, .31], [.536, y + .098, 1.512], .132, .046, 'accent');
    for (const s of sides) repeat(6, i => twig('saw-' + s + '-' + i, ice,
      [.106 + .07 * i, y + .021 + i * .013, .548 + i * .156], [.127 + .07 * i + s * (.234 - i * .016), y + .029 + i * .013, .601 + i * .156], .064, .008));
  }
  if (!warden) mouth(p, y - .222, z - .038, w * .728, piranha ? .362 : .151, piranha ? 11 : 7);
  else p.grin(.264, y - .163, z + .012);
  for (const s of sides) {
    const id = 'pincer-fore-' + s;
    const v = y - (piranha ? .049 : .645);
    const raised = warden && s < 0 || captain && s > 0;
    const palm = [s * 1.063, v + (raised ? .328 : -.296), .608 + s * .176];
    curve(id, body, [[s * w * .517, v, .023, .23], [s * .899, v - .119, .113, .191],
      [...palm, .135]], accent);
    oval(id + '-palm', accent, palm, [.168, .159, .181], 0);
    if (lung || piranha || sturgeon) {
      repeat(3, i => plume(id + '-web-' + i, palm,
        [palm[0] + (i - 1) * .133, palm[1] - .156, palm[2] + .134],
        [palm[0] + (i - 1) * .246, palm[1] - .328, palm[2] + .357], .082, body, accent));
    } else {
      for (const d of sides) curve(id + '-claw-' + d, accent, [[palm[0], palm[1] + d * .07, palm[2], .066],
        [palm[0], palm[1] + d * .191, palm[2] + .188, .064], [palm[0], palm[1] + d * .092, palm[2] + .371, .009]], cream);
    }
    if (raised) {
      const [x, v, d] = palm;
      twig(id + '-key', amber, [x, v - .91, d], [x, v + .662, d], .052, .042, 'accent');
      if (captain) {
        repeat(3, i => curve(id + '-prong-' + i, amber, [[x, v + .476, d, .063],
          [x + (i - 1) * .191, v + .696, d, .046], [x + (i - 1) * .226, v + .99, d, .009]], cream));
      } else {
        ring(id + '-seal', 'accent', [x, v + .688, d], .203, [0, 0, 0], .047, amber);
        repeat(2, i => twig(id + '-tooth-' + i, amber, [x, v - .54 - i * .171, d],
          [x + .191, v - .54 - i * .171, d], .052));
      }
    }
    if (sturgeon) whisker(p, s, y - .262, z);
    if (helm || coral || captain) {
      oval(id + '-guard', steel, [s * .607, v + .011, .139], [.288, .293, .283], 1, 'accent');
      repeat(3, i => bead(id + '-stud-' + i, amber, [s * (.477 + i * .124), v, .391], .047));
      if (coral) {
        curve('antler-' + s, ruby, [[s * .318, y + .181, .082, .114], [s * .684, y + .566, .011, .098],
          [s * .767, y + 1.144, -.241, .039]], cream);
        repeat(3, i => twig('coral-' + s + '-' + i, ruby, [s * .687, y + .457 + i * .167, .031 - i * .059],
          [s * (1.033 - .066 * i), y + .692 + .167 * i, -.202], .072, .022));
      }
    }
    if (lung) {
      oval('air-sac-' + s, accent, [s * .667, y - .163, -.071], [.432, .551, .443], 2);
      repeat(3, i => ring('rib-' + s + '-' + i, 'accent', [s * .667, y - .37 + i * .212, -.071], .417,
        [1.576, s * .159, 0], .041, steel));
    }
    if (spike || warden || piranha || nose) {
      const n = spike ? 6 : warden ? 4 : 3;
      repeat(n, i => {
        const a = [s * .292, y + .105 - i * .114, -.012];
        const b = [s * (.813 + i * .081), y + 1.006 - i * .262, -.648];
        if (spike) twig('barb-' + s + '-' + i, accent, a, b, .124, .009, 'accent');
        else plume('crest-' + s + '-' + i, a, [s * .601, y + .174 - i * .12, -.191], b, .164, body, accent);
      });
    }
  }
  if (sturgeon || nose || spike || warden) {
    const count = sturgeon ? 5 : spike ? 3 : 4;
    repeat(count, i => {
      const dx = (i - (count - 1) * .5) * .108;
      const v = y + (sturgeon ? .849 - .141 * Math.abs(i - 2) : .677);
      if (nose || sturgeon) {
        plume('comb-' + i, [dx, y + .354, .298], [dx * 1.574, v, .083],
          [dx * 1.751, v + .139, -.508], .131, body, accent);
      } else {
        const x = dx * 1.761;
        twig('crown-' + i, accent, [dx, y + .436, .227], [x, v + (sand ? .039 : .194), .173], .081, .011);
        if (warden) bead('crown-jewel-' + i, sand ? amber : aqua, [x, v + (sand ? .039 : .194), .173], .055, 'eye');
      }
    });
    if (sturgeon || spike) {
      repeat(4, i => {
        const x = (spike ? 1 : -1) * (.065 + i * .095);
        const v = y - .736 - i * .202;
        curve('scute-' + i, accent, [[x - .209, v, .397, .037], [x, v - .069, .434, .053],
          [x + .209, v, .397, .037]], cream, [0, 1, 0], 6);
      });
    }
  }
  if (piranha || helm || coral || captain) {
    const waist = y - (piranha ? 1.09 : .976);
    ring('cinch', 'accent', [0, waist, -.119], w * .762, [1.493, 0, 0], .066, amber);
    if (piranha) {
      repeat(5, i => twig('dorsal-' + i, accent, [0, y + .33, .44 - i * .169],
        [0, y + 1.011 - i * .111, .174 - i * .212], .158, .012));
    } else {
      repeat(5, i => {
        const x = (i - 2) * .114;
        plume('apron-' + i, [x, waist + .034, .287], [x * 1.312, waist - .194, .329],
          [x * 1.562, waist - .57 + .063 * Math.abs(i - 2), .293], .096, i % 2 ? body : ink, accent);
      });
      bead('clasp', amber, [0, waist, .393], .119);
    }
  }
  if (captain) diadem(p, y + .42, .153, .374);
  if (helm) {
    oval('helmet', steel, [0, y + .337, .164], [.593, .395, .693], 1, 'accent');
    repeat(6, i => plume('brush-' + i, [0, y + .565, .551 - i * .141], [0, y + .922, .378 - i * .132],
      [-.194, y + 1.177 - .063 * i, .259 - i * .217], .146, ruby, amber));
  }
  if (warden) {
    ring('medallion', 'accent', [0, y - .703, .473], .211, [0, 0, 0], .047, amber);
    bead('seed', accent, [0, y - .703, .495], .136, 'eye');
    if (trench) repeat(6, (i, a) => {
      const at = [1.321 * sin(a), y - .328 + 1.175 * cos(a), -.754];
      bead('wisp-' + i, aqua, at, .076, 'eye');
      bead('frost-' + i, accent, at, .167, 'glow');
    });
  }
}

// Three wave tips on each side. The long arcs leave the face readable.
function breakers({ curve, plume, bead }, height, spread) {
  for (const s of sides) {
    const foot = [s * .137, .197, .284];
    const crest = [spread * s, height, -.081];
    curve('wave-' + s, '#256494', [[...foot, .142], [s * .781, .267, .159, .196],
      [s * (spread - .08), height * .536, -.012, .15], [...crest, .157],
      [s * (spread - .349), height + .124, .237, .04]], ice, [0, 1, 0], 8, 'glow');
    repeat(3, i => {
      const tip = [(spread - .291 - i * .118) * s, height + .167 - .157 * i, .537 - .024 * i];
      plume('foam-' + s + '-' + i, crest, [(spread - .167) * s, height + .222 - i * .116, .225],
        tip, .076, aqua, ice);
      bead('drop-' + s + '-' + i, ice, [tip[0] - s * .085, tip[1] + .093, tip[2] + .092], .053, 'eye');
    });
  }
}

function abyssal(p) {
  const { anatomy, body, accent, bead, curve, eyes, oval, plume, ring, sculpt, twig } = p;
  if (anatomy === 'reef9-horned-dolphin') {
    sculpt('porpoise', [[-.786, .676, -.516, .074], [-.527, .751, -.876, .151],
      [.028, 1.078, -.822, .306], [.118, 1.674, -.451, .471], [0, 2.234, .112, .564],
      [0, 2.291, .576, .442], [0, 2.189, .882, .235, .142], [0, 2.152, 1.304, .131, .098]],
    body, { radial: 18, steps: 29, tip: ice, ventral: accent, ventralAxis: [0, -.637, .69] });
    eyes(.294, 2.348, .776, .111, '#4f9cd9');
    curve('tusk', cream, [[0, 2.498, .398, .143], [0, 2.843, .502, .107], [0, 3.438, .883, .012]], amber);
    p.grin(.131, 2.168, 1.315, .024);
    for (const s of sides) {
      plume('wing-' + s + '-fin', [s * .213, 2.067, -.127], [s * .719, 1.866, -.012],
        [s * 1.036, 1.553, -.326], .204, body, accent);
      plume('fluke-' + s, [-.721, .712, -.641], [-.814 + s * .281, .568, -.38],
        [-.842 + s * .596, .429, -.234], .207, accent, body);
    }
    plume('dorsal', [.087, 1.813, -.638], [.23, 2.106, -.867], [.337, 2.454, -1.337], .232, body, accent);
    breakers(p, 1.181, 1.385);
    return;
  }
  if (anatomy === 'reef9-propeller-fry') {
    oval('hull', body, [0, 1.968, -.162], [.664, .607, .89], 2, 'accent');
    oval('windscreen', ink, [0, 2.034, .513], [.601, .402, .33], 2);
    eyes(.241, 2.161, .784, .155, accent);
    p.grin(.194, 1.929, .839);
    twig('aerial', steel, [0, 2.471, -.132], [-.173, 3.204, -.422], .04, .014);
    bead('signal', ruby, [-.173, 3.204, -.422], .12, 'eye');
    for (const s of sides) {
      const rotor = 'wing-' + s;
      twig(rotor + '-arm', body, [s * .351, 1.942, .078], [s * .986, 1.86, .032], .133, .149, 'accent');
      twig(rotor + '-motor', steel, [s * .981, 1.859, -.487], [s * .981, 1.859, .374], .188, .173, 'accent');
      ring(rotor + '-rim', 'accent', [s * .981, 1.859, .414], .469, [0, 0, 0], .052, steel);
      repeat(6, (i, a) => plume(rotor + '-fan-' + i, [s * .981, 1.859, .419],
        [s * .981 + .247 * sin(a), 1.859 + .247 * cos(a), .46],
        [s * .981 + .454 * sin(a + .36), 1.859 + .454 * cos(a + .36), .419], .089, body, amber));
      bead(rotor + '-axle', accent, [s * .981, 1.859, .517], .11, 'eye');
      plume('rudder-' + s, [0, 1.951, -.842], [.317 * s, 2.244, -1.157],
        [.69 * s, 2.487, -1.427], .182, body, accent);
    }
    twig('outlet', steel, [0, 1.499, .063], [0, 1.415, 1.006], .227, .169, 'accent');
    ring('vent', 'dark', [0, 1.415, 1.026], .143, [0, 0, 0], .056, ink);
    bead('pulse', accent, [0, 1.415, 1.036], .108, 'eye');
    return;
  }
  if (anatomy === 'reef9-stellar-squid') {
    sculpt('mantle', [[0, 1.839, 0, .563, .424], [0, 2.216, -.034, .674, .526],
      [.004, 2.812, -.258, .372, .298], [-.24, 3.291, -.614, .214], [-.527, 3.438, -.934, .032]],
    body, { radial: 16, steps: 17, tip: accent });
    eyes(.293, 2.127, .447, .176, aqua);
    for (const s of sides) {
      plume('wing-' + s + '-mantle', [0, 2.427, -.261], [s * .68, 2.667, -.519],
        [s * 1.02, 3.142, -.947], .276, body, accent);
      repeat(4, i => {
        const x = s * (.218 + i * .306), h = .262 + i * .198;
        curve('tentacle-' + s + '-' + i, body, [[s * (.088 + i * .091), 1.97, .308 - .192 * i, .106],
          [x * .819, 1.399, .491 - i * .193, .091], [x, h, .764 - .186 * i, .061],
          [x + s * .262, h + .313, .879 - .184 * i, .024]], accent);
        repeat(3, j => bead('sucker-' + s + '-' + i + '-' + j, ice,
          [x * (.863 + j * .054), 1.408 - j * (1.33 - h) / 3, .573 - i * .191 + .087 * j], .04, 'eye'));
      });
    }
    ring('disk', 'glow', [0, 2.429, -.571], 1.229, [.38, .14, 0], .036, accent);
    repeat(9, (i, a) => bead('star-' + i, i % 2 ? ice : accent,
      [1.212 * sin(a), 2.429 + 1.142 * cos(a), -.571 + .463 * cos(a)], .076, 'eye'));
    return;
  }
  const soul = anatomy === 'reef9-soul-lantern', surge = anatomy === 'reef9-root-surge';
  const newt = anatomy === 'reef9-ritual-newt', whale = anatomy === 'reef9-undertow';
  const hunter = anatomy === 'reef9-shore-hunter';
  const y = whale ? 2.109 : soul ? 1.674 : newt ? 1.985 : surge ? 1.779 : 1.562;
  const w = soul ? .759 : whale ? .947 : newt ? .677 : hunter ? .774 : .702;
  sculpt('trunk', [[.854, y - .114, -1.11, .045], [.479, y - .341, -.892, .157],
    [0, y - .381, -.496, .426, .337], [0, y - .164, -.082, w * .93, w * .68],
    [0, y, .461, w, w * .788], [0, y, .919, w * .669, w * .558], [0, y - .098, 1.069, .31, .208]],
  body, { steps: 21, radial: 16, tip: accent, ventral: cream, ventralAxis: [0, -1, 0] });
  eyes(w * .469, y + .123, .993, newt ? .18 : .117, whale ? ruby : amber);
  if (newt) p.grin(.284, y - .118, 1.074);
  else mouth(p, y - .238, 1.059, w * .657, soul || whale ? .322 : .209, whale || hunter ? 11 : 7);
  for (const s of sides) {
    plume('fluke-' + s, [.556, y - .239, -1.037], [.976, y + s * .178, -1.113],
      [1.345, y + s * .572, -1.366], .203, body, accent);
    if (soul || whale) {
      repeat(4, i => plume('wing-' + s + '-ray-' + i, [s * .47, y, .143],
        [s * .917, y + .271 - i * .127, -.051], [s * 1.498, y + .715 - i * .427, -.487 - i * .131], .146, body, accent));
      twig('fang-' + s, ice, [s * .344, y - .107, 1.069], [s * .466, y - .637, 1.354], .093, .009);
    } else {
      for (const f of [-1, 1]) {
        const key = 'leg-' + s + '-' + f;
        const x = s * (f > 0 ? .869 : .636), v = f > 0 ? .779 : -.669;
        curve(key, body, [[s * .379, y - .308, f * .32, .224],
          [x * 1.213, y * .513, v - .159, .193], [x, .211, v, .124]], accent);
        oval(key + '-pad', body, [x, .152, v + .073], [.201, .122, .208], 0);
        repeat(3, i => twig(key + '-toe-' + i, hunter ? cream : accent, [x, .153, v + .086],
          [x + (i - 1) * .283, .073, v + .49 - .081 * Math.abs(i - 1)], .073, hunter ? .008 : .04));
      }
    }
    if (newt) repeat(4, i => {
      const x = s * (1.018 + .179 * sin(i));
      curve('gill-' + s + '-' + i, accent, [[s * .336, y + .23 - i * .114, .367, .098],
        [s * .866, y + .38 - i * .226, .085, .064], [x, y + .669 - i * .356, -.035, .02]], aqua);
      bead('tip-' + s + '-' + i, ice, [x, y + .669 - i * .356, -.035], .068, 'eye');
    });
    if (surge) repeat(3, i => curve('root-' + s + '-' + i, body,
      [[s * .171, y + .201, .31, .142], [s * .389, y + .525, .343 - .278 * i, .082],
        [s * (.452 + i * .157), y + 1.213 - .187 * i, .26 - i * .36, .009]], '#afd668'));
    if (hunter) repeat(4, i => twig('spike-' + s + '-' + i, accent,
      [s * .269, y + .205, .352 - i * .257], [s * (.667 + i * .074), y + .976 - .13 * i, -.047 - i * .258], .126, .009));
  }
  if (surge || whale) breakers(p, surge ? 1.377 : 1.837, 1.369);
  if (newt) ring('sigil', 'accent', [0, 1.461, .97], .197, [0, 0, 0], .036, amber);
  if (soul || hunter || surge) {
    for (const s of sides) repeat(3, i => {
      const x = w * (.861 + .086 * sin(i)) * s;
      const z = .763 - .132 * i;
      curve('gill-' + s + '-' + i, ink, [[x * .816, y + .084, z + .026, .024],
        [x, y - .052, z, .034], [x * .856, y - .226, z - .06, .012]], accent);
      if (soul) {
        curve('tendril-' + s + '-' + i, body, [[s * (.333 + i * .099), y - .21, .428, .047],
          [s * (.615 + i * .13), y - .563, .572 - .174 * i, .031],
          [s * (.918 + i * .161), y - .815 - .061 * i, .716 - .242 * i, .016]], accent);
        bead('ember-' + s + '-' + i, accent,
          [s * (.918 + i * .161), y - .815 - .061 * i, .716 - .242 * i], .076, 'eye');
      }
    });
  }
  if (soul) {
    curve('lure', body, [[0, y + .293, .31, .109], [0, 2.94, .092, .068],
      [-.347, 3.089, .739, .032], [-.492, 2.726, 1.241, .025]], amber);
    bead('lantern', amber, [-.492, 2.66, 1.241], .211, 'eye');
    bead('flare', ruby, [-.492, 2.66, 1.241], .354, 'glow');
  }
}

// A folded leading edge and a web of overlapping patagia follow the wing
// pivot in both stances. Beaks use closed lofts independently of the cranium.
function pterosaur(p) {
  const { anatomy, body, accent, bead, curve, eyes, oval, plume, ring, sculpt, twig } = p;
  const drill = anatomy === 'reef9-corkscrew', long = anatomy === 'reef9-longbill';
  const quill = anatomy === 'reef9-quillwing', kite = anatomy === 'reef9-kitewing';
  const raptor = anatomy === 'reef9-cloud-raptor', cape = anatomy === 'reef9-wind-cape';
  const y = long ? 2.681 : kite ? 2.319 : raptor ? 2.647 : 2.482;
  const w = cape ? .487 : raptor ? .449 : .349;
  const tip = [raptor ? -.73 : .63, raptor ? .36 : .737, -.992];
  sculpt('trunk', [[...tip, .036], [.12, .938, -.896, .113], [0, 1.27, -.301, .29],
    [0, 1.826, .066, w, .372], [0, 2.098, .187, w * .883, .276], [0, y, .448, .207]],
  body, { radial: 14, steps: 17, ventral: cream, ventralAxis: [0, -.305, .87] });
  oval('skull', body, [0, y, .534], [w + .061, .352, .417], 2);
  eyes(w * .644, y + .046, .862, kite ? .141 : .106, long ? ruby : amber);
  const beak = long || quill || drill ? 1.524 : 1.227;
  if (raptor) mouth(p, y - .119, .968, .326, .151, 7);
  else {
    curve('beak', drill ? steel : accent, [[0, y - .071, .762, .231, .14],
      [0, y - .084, 1.064, .154, .118], [0, y - (long ? .681 : quill ? -.153 : .216), beak, .013]], cream);
    if (drill) {
      const threads = Array.from({ length: 19 }, (_, i) => {
        const d = .204 - .009 * i;
        return [d * sin(1.168 * i), y - .048 - i * .009 + d * .764 * cos(i * 1.168), .89 + .032 * i, .026];
      });
      curve('spiral', amber, threads, ice, [1, 0, 0], 6, 'accent');
    }
  }
  for (const s of sides) {
    const id = 'wing-' + s;
    const u = long ? -.092 : raptor ? .394 : cape ? -.21 : kite ? .218 : .091;
    const elbow = [s * .771, 2.371 + u, -.111], wrist = [s * 1.064, 2.723 + u, -.176];
    const peak = [s * 1.473, (cape ? 2.197 : long ? 3.214 : 2.829) + u, -.789];
    curve(id + '-spar', body, [[s * .205, 1.967, .123, .144], [...elbow, .097],
      [...wrist, .068], [...peak, .026]], accent);
    const n = long ? 6 : cape ? 4 : quill ? 7 : 5;
    repeat(n, i => {
      const f = i / (n - 1);
      const a = [s * .225, 1.96 - .548 * f, -.031 - .114 * f];
      const b = [s * (.858 - .144 * f), elbow[1] - .928 * f, -.149 - .19 * f];
      const c = [s * (1.496 - (quill ? .092 : .341) * f), peak[1] - (kite ? 1.231 : 1.552) * f, -.734 - .412 * f];
      plume(id + '-web-' + i, a, b, c, quill ? .127 : cape ? .254 : .224,
        i % 2 === 0 ? body : accent, raptor ? ruby : accent);
      if (!cape) curve(id + '-digit-' + i, body, [[...a, .049], [b[0], b[1], b[2] + .074, .041],
        [c[0], c[1], c[2] + .019, .01]], quill ? cream : accent);
    });
    repeat(3, i => twig(id + '-claw-' + i, cream, wrist,
      [wrist[0] + s * .092 * (i - 1), wrist[1] + .227, wrist[2] + .166 * i], .047, .009));
    const foot = [s * .487, .729 + s * .071, .245];
    curve('leg-' + s, body, [[s * .189, 1.451, -.066, .167], [s * .424, 1.272, .317, .129],
      [s * .437, .999, .032, .083], [...foot, .12]], accent);
    repeat(3, i => curve('talon-' + s + '-' + i, amber, [[...foot, .062],
      [foot[0] + (i - 1) * .125, foot[1] - .058, .43, .063],
      [foot[0] + (i - 1) * .163, foot[1] - .226, .553, .009]], cream));
    if (raptor || cape) {
      oval(id + '-shoulder', steel, [s * .434, 2.148, .134], [.227, .216, .207], 1, 'accent');
      bead(id + '-stud', accent, [s * .434, 2.159, .334], .093, 'eye');
      if (raptor) repeat(3, i => twig('crown-' + s + '-' + i, accent,
        [s * .194, y + .134, .453 - .112 * i], [s * (.384 + i * .107), y + .735 - i * .105, -.185], .114, .01));
    }
    if (quill) plume('blade-' + s, [0, 1.071, -.712], [s * .438, .893, -.97], [s * .821, .316, -1.32], .172, body, cream);
    if (kite) {
      curve('streamer-' + s, accent, [[s * .19, 1.17, -.334, .062], [s * .729, .768, -.231, .042],
        [s * 1.02, .421, -.413, .028]], cream);
      repeat(3, i => plume('bow-' + s + '-' + i, [s * (.431 + .241 * i), 1.026 - i * .248, -.291],
        [s * (.682 + .227 * i), .958 - i * .24, -.286], [s * (.873 + .245 * i), 1.037 - i * .242, -.36], .079, accent, amber));
    }
  }
  if (kite || long || drill || quill) {
    for (const s of sides) repeat(3, i => {
      const x = s * (.713 + .133 * i);
      const v = 2.019 + .144 * i;
      if (kite) {
        ring('wing-' + s + '-spot-' + i, 'accent', [x, v, -.039], .104, [0, 0, 0], .028, amber);
      } else if (long) {
        curve('whisker-' + s + '-' + i, body, [[s * .196, y - .097, .581, .032],
          [s * (.342 + .049 * i), y - .334, .666, .037], [s * (.417 + .089 * i), y - .887 + .151 * i, .731, .012]], accent);
      } else {
        plume('ruff-' + s + '-' + i, [s * .052, 2.036, .411], [s * .217, 1.943 - i * .178, .466],
          [s * (.411 + .044 * i), 1.74 - i * .194, .186], .089, body, accent);
      }
    });
  }
  if (cape) {
    ring('torc', 'accent', [0, 2.247, .249], .334, [1.42, .147, 0], .082, amber);
    for (const s of sides) plume('cape-' + s, [0, 2.25, -.163], [s * .472, 1.271, -.603], [s * .902, .189, -.959], .386, ink, accent);
  } else if (!raptor) {
    curve('crest', body, [[0, y + .109, .555, .119, .147], [0, y + .393, .218, .093, .249],
      [0, y + (kite ? .876 : long ? .576 : .732), long ? -.829 : -.293, .021]], accent);
  }
  if (drill) repeat(3, i => ring('gust-' + i, 'glow', [0, y - .644, 1.163 - i * .232], .245 + .112 * i, [-.234, .057, 0], .018, aqua));
}

// A low platform keeps the rider's legs outside the flanks. The lake
// tour seats a second, smaller passenger behind the canopy.
function cavalry(p) {
  const { anatomy, body, accent, bead, curve, eyes, oval, plume, ring, sculpt, twig, box } = p;
  const lake = anatomy === 'reef9-lake-ferry', steelSaddle = anatomy === 'reef9-steel-saddle';
  const y = lake ? 1.229 : 1.543;
  sculpt('mount', [[-1.101, .888, -.833, .031], [-.463, .774, -1.051, .121],
    [0, .884, -.639, .388, .358], [0, .998, -.054, .619, .488],
    [0, 1.073, .444, .429], [0, y, .821, .337]], body, { steps: 19, radial: 14, tip: accent,
    ventral: cream, ventralAxis: [0, -.82, .461] });
  oval('head', body, [0, y, .862], [lake ? .541 : .431, .372, .426], 2);
  oval('muzzle', body, [0, y - .077, 1.148], [.347, .19, .247]);
  eyes(lake ? .299 : .231, y + .086, 1.193, .104, amber);
  if (lake) p.grin(.242, y - .113, 1.346);
  else mouth(p, y - .14, 1.354, .271, .122, 5);
  for (const s of sides) {
    bead('nose-' + s, ink, [s * .113, y + .021, 1.342], .035, 'dark');
    for (const d of sides) {
      const name = 'mount-' + s + '-' + d;
      const x = s * .624, z = d * .531;
      if (lake) {
        plume(name, [s * .276, .93, z * .656], [s * .82, .626, z * .797], [s * 1.256, .353, z], .249, body, accent);
      } else {
        const toe = z + s * .115;
        curve(name, body, [[s * .308, 1.086, z, .201], [x, .664, z + .18, .172],
          [x * 1.046, .354, z - .064, .138], [x, .187, toe, .12]], accent);
        oval(name + '-sole', body, [x, .161, toe + .109], [.187, .139, .237]);
        repeat(3, i => twig(name + '-claw-' + i, cream,
          [x + (i - 1) * .071, .146, toe + .18], [x + (i - 1) * .144, .053, toe + .376], .068, .006));
      }
    }
    if (!lake) {
      curve('rein-' + s, ink, [[s * .358, y - .094, 1.035, .036], [s * .63, 1.644, .689, .028],
        [s * .493, 1.928, .454, .028]], amber);
      repeat(3, i => plume('mane-' + s + '-' + i, [s * .203, y + .087, .733],
        [s * .426, y + .275 - i * .112, .654], [s * .748, y + .481 - i * .18, .359], .107, body, accent));
    }
  }
  const z = -.182;
  if (lake) {
    box('gondola', 'accent', [0, 1.422, z], [1.41, .176, 1.043], [0, 0, 0], amber);
    for (const s of sides) {
      twig('post-' + s, steel, [s * .664, 1.492, -.652], [s * .664, 2.783, -.652], .043);
      const x = s * .337;
      oval('guest-' + s, s < 0 ? ruby : '#3a57ac', [x, 1.838, z], [.241, .364, .197]);
      bead('guest-head-' + s, cream, [x, 2.264, z], .258, 'body');
      oval('cap-' + s, s < 0 ? amber : body, [x, 2.427, z], [.281, .167, .262]);
      for (const d of sides) bead('guest-eye-' + s + '-' + d, ink, [x + .089 * d, 2.252, .064], .037, 'dark');
      twig('rail-' + s, steel, [s * .624, 1.442, .223], [s * .624, 1.902, .223], .039);
      ring('belt-' + s, 'accent', [s * .699, 1.54, z], .228, [0, 1.51, 0], .073, ruby);
    }
    twig('rail', steel, [-.624, 1.902, .223], [.624, 1.902, .223], .046);
    repeat(7, i => oval('awning-' + i, i % 2 ? ice : accent, [(i - 3) * .248, 2.758, -.211], [.154, .143, .744], 0));
    breakers(p, .856, 1.403);
    return;
  }
  for (const s of sides) {
    oval('ear-' + s, accent, [s * .411, y + .123, .843], [.091, .163, .132], 0);
    ring('bridle-' + s, 'accent', [s * .401, y - .056, 1.083], .078, [0, 0, 0], .019, amber);
  }
  const coat = steelSaddle ? ink : '#37328a';
  oval('saddle', '#763b31', [0, 1.372, z], [.664, .221, .413]);
  curve('rider', coat, [[0, 1.498, z, .296], [0, 1.803, z, .217], [0, 2.256, z, .391, .264],
    [0, 2.354, z, .198]], accent);
  oval('hood', coat, [0, 2.623, z], [.327, .388, .331]);
  oval('faceplate', ink, [0, 2.643, .072], [.29, .139, .14], 0);
  for (const s of sides) {
    bead('rider-eye-' + s, accent, [s * .111, 2.657, .197], .048, 'eye');
    curve('rider-leg-' + s, coat, [[s * .144, 1.606, z, .144], [s * .535, 1.464, .043, .139],
      [s * .731, 1.094, -.172, .106]], ink);
    oval('boot-' + s, ink, [s * .725, 1.005, -.063], [.156, .134, .212], 0);
    const k = 'pincer-rider-' + s;
    const hand = s < 0 ? [-.494, 1.918, .429] : [.894, 2.195, .26];
    curve(k, coat, [[s * .238, 2.213, z, .136], [s * .506, 2.031, -.077, .113], [...hand, .091]], accent);
    bead(k + '-palm', steel, hand, .105);
    if (steelSaddle) {
      repeat(3, i => box(k + '-plate-' + i, 'accent', [s * (.379 + .043 * i), 2.29 - .107 * i, -.103],
        [.221, .112, .42], [0, 0, .29 * s], i % 2 ? accent : steel));
      curve('antler-' + s, amber, [[s * .075, 2.792, .177, .087], [s * .311, 2.924, .194, .067],
        [s * .579, 3.218, .027, .009]], cream);
    } else {
      plume('cape-' + s, [s * .133, 2.278, -.308], [s * .699, 1.793, -.731],
        [s * 1.334, .949, -1.083], .319, coat, accent);
    }
  }
  if (steelSaddle) {
    oval('kabuto', steel, [0, 2.844, z], [.429, .262, .426], 1, 'accent');
    curve('pincer-rider-1-banner', accent, [[.894, 2.195, .26, .07], [1.073, 2.899, .229, .051],
      [1.123, 3.544, .077, .014]], cream);
    plume('pincer-rider-1-silk', [1.112, 3.469, .12], [.828, 3.306, .034], [.453, 3.484, -.078], .177, accent, cream);
  } else {
    curve('hood-tip', coat, [[0, 2.798, z, .353], [-.213, 3.123, z, .204],
      [-.651, 3.249, -.368, .017]], accent);
    ring('pincer-rider-1-orb', 'accent', [.947, 2.433, .261], .237, [0, 0, 0], .041, amber);
    bead('pincer-rider-1-light', aqua, [.947, 2.433, .261], .145, 'eye');
    repeat(5, i => bead('meteor-' + i, accent, [1.091 + i * .083, 2.621 + i * .145, .056 - i * .228], .072 - i * .011, 'glow'));
  }
}

// One forefoot leads the other. Hind feet move in the opposite phase.
function paddedFeet({ body, accent, curve, oval, twig }, hip, span, long, toes) {
  for (const s of sides) for (const d of sides) {
    const id = 'foot-' + s + '-' + d;
    const z = d * .517, x = s * span, stride = d * s * .137;
    curve(id, body, [[x * .71, hip, z, .217], [x, hip * .68, z + .133, .201],
      [x * 1.051, .432, z - (long ? .124 : .014), .166], [x, .184, z + stride, .168]], accent);
    oval(id + '-pad', body, [x, .157, z + stride], [.223, .143, .25], 0);
    repeat(toes, i => {
      const dx = .106 * (i - .5 * (toes - 1));
      twig(id + '-toe-' + i, cream, [x + dx, .159, z + stride + .118],
        [x + dx * 1.228, .076, z + stride + (long ? .437 : .298)], .071, long ? .009 : .044);
    });
  }
}

function mammoth(p) {
  const { body, accent, curve, eyes, oval, plume, twig, bead } = p;
  paddedFeet(p, 1.342, .574, false, 3);
  oval('back', body, [0, 1.573, -.241], [.828, .924, .936], 2);
  oval('forehead', body, [0, 2.167, .373], [.726, .766, .577], 2);
  eyes(.379, 2.196, .879, .134, amber);
  curve('trunk', body, [[0, 2.284, .832, .224], [0, 1.793, .957, .207],
    [-.043, 1.283, 1.115, .156], [.177, .96, 1.295, .113], [.419, 1.101, 1.362, .104]], '#bd856b');
  bead('nostril', ink, [.446, 1.153, 1.387], .064, 'dark');
  for (const s of sides) {
    oval('ear-' + s, body, [s * .794, 2.184, .161], [.413, .512, .155]);
    oval('concha-' + s, '#ab7363', [s * .848, 2.177, .241], [.304, .428, .098]);
    curve('tusk-' + s, cream, [[s * .291, 1.987, .642, .157], [s * .648, 1.413, .946, .119],
      [s * 1.09, 1.552, 1.173, .083], [s * 1.131, 2.079, 1.302, .043],
      [s * .911, 2.246, 1.464, .009]], ice);
    repeat(5, i => {
      const x = s * (.284 + .102 * i);
      plume('fur-' + s + '-' + i, [x * .872, 1.891, .456 - .183 * i], [x, 1.214, .479 - .157 * i],
        [x * 1.26, .793 + .083 * (i % 2), .393 - .181 * i], .139, body, '#593a35');
    });
    repeat(3, i => twig('rib-' + s + '-' + i, accent, [s * .168, 2.223, -.223 - .216 * i],
      [s * .775, 1.907, -.159 - .216 * i], .094, .057));
  }
  repeat(7, i => plume('mane-' + i, [(i - 3) * .113, 2.579, .214],
    [(i - 3) * .164, 2.912, .323], [(i - 3) * .204, 3.126 - .074 * Math.abs(i - 3), .189], .126, body, '#b98651'));
}

function sauropod(p) {
  const { anatomy, body, accent, curve, eyes, sculpt, oval, bead, plume, ring } = p;
  const clone = anatomy === 'reef9-twin-helix', lava = anatomy === 'reef9-lava-strata';
  const stego = anatomy === 'reef9-steel-stego';
  const y = clone ? 3.053 : lava ? 2.433 : stego ? 1.83 : 2.687;
  const z = stego ? .834 : .579;
  const h = stego ? 1.271 : 1.116;
  paddedFeet(p, h, stego || lava ? .695 : .561, !clone, stego ? 3 : 2);
  sculpt('back', [[1.189, 1.414, -1.02, .038], [.843, .939, -.918, .142], [.099, .883, -.746, .389],
    [0, h, -.143, .691, .604], [-.131, h + .173, .347, .514],
    [-.216, h + (y - h) * .586, .382, .289], [0, y, z, .239]], body,
  { radial: 14, steps: 24, ventral: cream, ventralAxis: [0, -.521, .691], tip: accent });
  oval('cranium', body, [0, y, z], [.472, .371, .449], 2);
  oval('muzzle', accent, [0, y - .126, z + .341], [.363, .201, .238]);
  eyes(.249, y + .059, z + .362, .116, lava ? ruby : amber);
  p.grin(.214, y - .158, z + .528);
  for (const s of sides) {
    bead('nostril-' + s, ink, [s * .126, y - .05, z + .541], .031, 'dark');
    if (clone) {
      const strand = Array.from({ length: 15 }, (_, i) => {
        const a = i * .43;
        return [s * (.902 + .219 * sin(a)), 1.292 + .132 * i, -.223 + .298 * cos(a), .047];
      });
      curve('strand-' + s, body, strand, aqua, [1, 0, 0], 6, 'accent');
      curve('strand-b-' + s, accent, strand.map(([x, v, d, r]) => [1.804 * s - x, v, -.446 - d, r]), ice, [1, 0, 0], 6, 'accent');
      repeat(7, i => p.twig('bond-' + s + '-' + i, i % 2 ? steel : ice,
        strand[i * 2].slice(0, 3), [1.804 * s - strand[i * 2][0], strand[i * 2][1], -.446 - strand[i * 2][2]], .026));
    } else if (lava) {
      repeat(5, i => {
        oval('shelf-' + s + '-' + i, i % 2 ? body : '#4e414d', [s * .58, 1.246 + .164 * i, -.317],
          [.562 - i * .065, .139, .597 - i * .077], 0);
        bead('magma-' + s + '-' + i, amber, [s * (.98 - .063 * i), 1.344 + .169 * i, -.136], .062, 'eye');
      });
      repeat(4, i => plume('flare-' + s + '-' + i, [s * .564, 1.89, -.287],
        [s * (.749 + i * .117), 2.35, -.37], [s * (.51 + .262 * i), 3.217 - .149 * i, -.533], .174,
        '#ff5c26', amber, i % 2 ? 'eye' : 'glow'));
    } else if (stego) {
      repeat(6, i => {
        const x = .943 + .309 * sin(i * .61);
        const v = 2.789 - i * .251;
        plume('panel-' + s + '-' + i, [s * .212, h + .227, .309 - .141 * i],
          [s * .792, v - .379, .034 - .192 * i], [s * x, v, -.199 - .172 * i], .197, body, accent, 'accent');
        bead('diode-' + s + '-' + i, accent, [s * x, v, -.199 - .172 * i], .059, 'eye');
      });
      for (const d of sides) p.twig('club-' + s + '-' + d, accent, [1.026, 1.229, -1.016],
        [1.026 + .327 * s, 1.229 + .431 * d, -.741], .101, .01, 'accent');
    } else {
      repeat(3, i => {
        const pos = [s * (.608 + .127 * i), 1.676 + i * .479, -.428];
        ring('relay-' + s + '-' + i, 'accent', pos, .223, [0, 0, 0], .049, steel);
        bead('relay-core-' + s + '-' + i, accent, pos, .152, 'glow');
      });
      curve('antenna-' + s, steel, [[s * .224, y + .165, z, .086], [s * .497, y + .398, z - .152, .056],
        [s * .639, y + .823, z - .376, .015]], accent);
    }
  }
  if (stego || lava) {
    for (const s of sides) {
      curve('brow-' + s, body, [[s * .103, y + .167, z + .402, .044],
        [s * .285, y + .237, z + .331, .078], [s * .579, y + .317, z + .161, .015]], accent);
      if (stego) {
        curve('visor-' + s, steel, [[s * .116, y + .134, z + .401, .039],
          [s * .415, y + .151, z + .323, .089], [s * .594, y - .269, z + .124, .039]], accent);
        oval('earpiece-' + s, ink, [s * .438, y - .006, z + .012], [.154, .223, .173], 0);
        bead('led-' + s, accent, [s * .469, y + .012, z + .153], .073, 'eye');
      }
    }
  }
  if (stego) repeat(5, i => plume('plate-' + i, [0, h + .318, .368 - .178 * i],
    [0, 2.221 - i * .072, .271 - .206 * i], [.15, 3.091 - .17 * i, .11 - .235 * i], .231, body, accent));
  if (clone) ring('torc', 'accent', [-.16, y - .501, .486], .268, [1.383, .122, 0], .059, amber);
}

function fossil(p) {
  const { anatomy, body, accent, bead, curve, eyes, oval, plume, ring, sculpt, twig, box } = p;
  if (anatomy === 'reef9-sentinel-mammoth') return mammoth(p);
  if (['reef9-lava-strata', 'reef9-twin-helix', 'reef9-ultraviolet', 'reef9-steel-stego'].includes(anatomy)) return sauropod(p);
  const king = anatomy === 'reef9-earth-tyrant', dark = anatomy === 'reef9-obsidian-maw';
  const acrobat = anatomy === 'reef9-vaulting-claw', sun = anatomy === 'reef9-ninth-sun';
  const gilt = anatomy === 'reef9-gilt-shadow', titan = anatomy === 'reef9-arena-titan';
  const arena = anatomy === 'reef9-arena-tyrant' || titan;
  const y = acrobat ? 2.194 : king ? 2.739 : sun ? 2.364 : 2.567;
  const rib = king || titan ? .663 : gilt || acrobat ? .374 : .549;
  const w = dark ? .766 : sun ? .648 : rib + .031;
  const torso = y - .804;
  sculpt('pelvis', [[-1.291, .886, -.576, .034], [-.827, .611, -.902, .152],
    [-.101, 1.039, -.647, .322], [0, 1.246, -.154, rib * .926, rib * .826],
    [0, torso, .048, rib, rib * .893], [0, y - .214, .163, w * .614], [0, y, .381, w * .487]], body,
  { steps: 22, radial: 16, ventral: cream, ventralAxis: [0, -.274, 1] });
  oval('skull', body, [0, y, .478], [w, dark ? .591 : .476, .511], 2);
  oval('snout', body, [0, y - .103, .891], [w * .782, .256, .378], 1);
  eyes(w * .551, y + .089, .921, .146, dark ? ruby : amber);
  mouth(p, y - .222, 1.217, .684 * w, dark ? .25 : .178, dark ? 11 : acrobat ? 5 : 7);
  oval('chin', cream, [0, y - (dark ? .431 : .343), .878], [w * .529, .131, .394]);
  for (const s of sides) {
    bead('nostril-' + s, ink, [s * .11, y + .009, 1.195], .038, 'dark');
    curve('ridge-' + s, body, [[s * w * .216, y + .168, .967, .056],
      [s * w * .637, y + .256, .866, .102], [s * (w + .143), y + .371, .383, .024]], accent);
    const key = 'pincer-fore-' + s;
    const x = s * (rib + .053), step = .138 * s;
    const kick = acrobat && s === 1;
    const foot = kick ? [1.221, 1.57, .49] : [x, .164, .191 + step];
    curve('leg-' + s, body, [[s * rib * .612, 1.23, -.144, .248],
      [kick ? .881 : x, kick ? 1.248 : .804, .214 + step, .216],
      [kick ? 1.03 : x * 1.123, kick ? 1.324 : .428, step - .141, .142], [...foot, .136]], accent);
    oval('pad-' + s, body, foot, [.225, .132, .327]);
    repeat(3, i => {
      const a = (i - 1) * .132;
      twig('toe-' + s + '-' + i, cream, [foot[0] + a, foot[1], foot[2] + .182],
        [foot[0] + a * 1.44, foot[1] - .081, foot[2] + (kick ? .727 : .476)], .089, .008);
    });
    const raised = acrobat && s < 0 || gilt && s > 0;
    const hand = [s * (raised ? 1.18 : .831), torso + (raised ? .419 : -.329), .627 - .136 * s];
    curve(key, body, [[s * rib * .767, torso, .137, .196], [s * .789, torso - .061, .112, .137], [...hand, .133]], accent);
    bead(key + '-hand', accent, hand, .182);
    repeat(3, i => {
      const [x, v, z] = hand;
      const dx = .102 * (i - 1);
      curve(key + '-finger-' + i, cream, [[x + dx, v, z + .119, .062],
        [x + dx * 1.19, v + .05, z + .307, .053], [x + dx * 1.301, v - .174, z + .419, .01]], ice);
    });
    if (king || dark) {
      repeat(4, i => {
        const base = [s * (rib - .259), torso + .192 - .157 * i, -.13 * i];
        const point = [s * (1.214 - .065 * i), torso + .783 - i * .283, -.482 - .169 * i];
        if (king) plume('plate-' + s + '-' + i, base, [s * .846, torso + .427 - .27 * i, -.083 * i], point, .231, body, accent);
        else twig('shard-' + s + '-' + i, '#281d36', base, point, .171, .013, 'accent');
      });
      if (dark) curve('fang-' + s, ice, [[s * .317, y - .082, 1.243, .094],
        [s * .382, y - .421, 1.358, .064], [s * .368, y - .743, 1.216, .007]], cream);
    }
    if (arena || acrobat) {
      oval(key + '-guard', steel, [s * rib, torso + .048, .169], [.276, .319, .306], 1, 'accent');
      bead(key + '-stud', accent, [s * rib, torso + .068, .45], .129);
      if (titan) repeat(3, i => twig(key + '-thorn-' + i, ice, [s * rib, torso + .079, .128],
        [s * (1.29 + .042 * i), torso + .594 - i * .233, -.259 - i * .133], .151, .009));
      if (acrobat) {
        ring('knee-' + s, 'accent', [kick ? .881 : x, kick ? 1.248 : .804, .214 + step], .207, [1.146, .133, .052], .041, amber);
        plume('ribbon-' + s, [0, 1.429, .021], [s * .881, 1.187, -.523], [s * 1.431, .645, -.913], .128, ruby, accent);
      }
    }
    if (gilt) {
      plume('wing-' + s + '-scarf', [0, y - .425, .069], [s * .786, y - .149, -.239],
        [s * 1.441, y + .226, -.864], .188, ink, accent);
      repeat(3, i => box('plate-' + s + '-' + i, 'accent', [s * (.482 + .061 * i), torso + .145 - i * .108, .074],
        [.246, .166, .406], [0, 0, s * .294], i % 2 ? amber : ink));
    }
  }
  if (gilt || dark || titan) {
    repeat(3, i => {
      const v = torso - .013 - .139 * i;
      const z = rib * .851 + .061 - .009 * i;
      const x = rib * .657;
      curve('pectoral-' + i, i % 2 ? accent : ink, [[-x, v, z - .118, .061],
        [0, v - .104, z, .073], [x, v, z - .118, .061]], accent, [0, 1, 0], 6, 'accent');
    });
  }
  if (king) diadem(p, y + .329, .329, .429);
  if (arena) {
    oval('galea', steel, [0, y + .339, .381], [w + .074, .336, .553], 1, 'accent');
    repeat(titan ? 7 : 4, i => plume('plume-' + i, [0, y + .534, .657 - .13 * i],
      [0, y + .924, .543 - .151 * i], [.151, y + 1.137 - .043 * i, .224 - .168 * i], .132, ruby, accent));
    ring('belt', 'accent', [0, 1.327, -.061], rib * .947, [1.433, 0, 0], .067, amber);
  }
  if (gilt) {
    ring('cowl', 'body', [0, y - .382, .149], .376, [1.424, .077, 0], .117, ink);
    twig('crest', amber, [0, y + .297, .621], [.094, y + .962, -.477], .143, .008);
  }
  if (sun) {
    repeat(9, (i, a) => {
      const u = a + 2 * PI / 9;
      const pos = [1.232 * sin(a), 2.316 + 1.232 * cos(a), -.347];
      const next = [1.232 * sin(u), 2.316 + 1.232 * cos(u), -.347];
      twig('side-' + i, accent, pos, next, .051, .051, 'accent');
      bead('corner-' + i, amber, pos, .132, 'eye');
      bead('flare-' + i, ruby, pos, .211, 'glow');
    });
  }
}

export const reefBuilders = {
  'reef9-sirens': siren,
  'reef9-sentries': sentry,
  'reef9-depths': abyssal,
  'reef9-wings': pterosaur,
  'reef9-riders': cavalry,
  'reef9-fossils': fossil,
  'reef8-swimmer': swimmer,
  'reef8-serpent': serpent,
  'reef8-pelagic': serpent,
  'reef8-runner': runner,
  'reef8-shore': shore,
  'reef8-tidal': tidal
};
