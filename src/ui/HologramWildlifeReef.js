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

export const reefBuilders = {
  'reef8-swimmer': swimmer,
  'reef8-serpent': serpent,
  'reef8-pelagic': serpent,
  'reef8-runner': runner,
  'reef8-shore': shore,
  'reef8-tidal': tidal
};
