import { gardenForms } from './HologramWildlifeGardenProfiles.js';

// Plant automata, forest spirits and botanical hybrids. All dimensions are
// board coordinates. No hidden duel state or external images enter the lofts.
const { sin, cos, PI } = Math;
const sides = [-1, 1], xAxis = [1, 0, 0], yAxis = [0, 1, 0];
const leaf = '#6ab742', stem = '#235d48', gold = '#ffbd3d', ivory = '#fff4d3';
const ice = '#dcf9ff', ink = '#26213b', bark = '#864e38', rose = '#d22d5a';
function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i * PI * 2 / n);
}

// Blossom axes follow the projection plane. A calyx, raised pollen and
// concave petals stay legible even when the preview turns to a side view.
function flower(p, key, [x, y, z], r, count, tint = p.body, tip = p.accent, twist = .23) {
  repeat(count, (i, a) => {
    const at = (radius, turn, d) => [x + radius * r * sin(a + turn), y + r * radius * cos(a + turn), z + d * r];
    p.plume(key + '-petal' + i, at(.05, 0, 0), at(.61, twist * .26, .186),
      at(1, twist, i % 2 ? -.061 : .046), r * Math.min(.462, 2.4 / count), tint, tip);
  });
  p.oval(key + '-heart', gold, [x, y, z + r * .136], [r * .277, r * .28, r * .189], 1, 'accent');
}

function roots(p, n, r = 1) {
  repeat(n, (i, a) => {
    const at = (d, y, t, w) => [d * r * cos(a + t), y, d * r * sin(a + t), w];
    p.curve('root-' + i, stem, [at(.05, .69, 0, .134), at(.41, .421, .052, .121),
      at(.721, .281, .293, .093), at(1, .174, .217, .016)], leaf);
  });
}

function stalk(p, top, bend, thickness) {
  p.curve('stem', stem, [[0, .217, 0, thickness * 1.45], [-bend, top * .48, 0, thickness],
    [bend * .68, top * .726, -.039, thickness * .91], [0, top, 0, thickness * 1.133]], leaf);
  for (const s of sides) {
    const y = top * (.475 + .081 * s);
    p.plume('leaf-' + s, [-bend, y, 0], [s * .623, y + .382, .118], [s * 1.243, y + .624, .05], .264, stem, leaf);
    p.curve('vein-' + s, leaf, [[-bend, y, .087, .041], [s * .613, y + .382, .181, .024],
      [s * 1.238, y + .624, .091, .008]], ivory, yAxis, 5);
  }
}

function crownPoints(p, key, n, y, spread, height) {
  repeat(n, i => {
    const t = i / (n - 1) - .5;
    const x = sin(t * PI) * spread, z = cos(t * PI) * spread;
    const tip = y + height * (i % 2 ? .654 : 1);
    p.plume(key + '-blade' + i, [x, y, z], [x * 1.103, y + .105, z],
      [x * 1.572, tip, z * .712], spread * .29, p.accent, ivory, 'accent');
    p.bead(key + '-jewel' + i, gold, [x, y + .058, z + .044], .035, 'eye');
  });
}

function mask(p, y, w, depth, tint = ink) {
  p.oval('kernel-mask', tint, [0, y, .063], [w, w * 1.081, depth], 2);
  for (const s of sides) {
    p.oval('eye-' + s, p.accent, [s * w * .411, y, depth + .047], [w * .109, w * .198, .035], 0, 'eye');
    p.plume('eyelid-' + s, [s * .038, y + .064, depth + .085],
      [s * w * .542, y + .124, depth + .053], [s * w, y + .187, depth * .5], .037, p.body, p.accent);
  }
}

function wings(p, n, start, span, lift, tint = p.body, tip = p.accent) {
  for (const s of sides) repeat(n, i => {
    const t = i / Math.max(1, n - 1), key = 'wing-' + s + '-leaf' + i;
    const a = [s * .221, start, -.192], b = [s * .812, start + lift * .63 - t * .827, -.389];
    const c = [s * (span - t * .272), start + lift - t * 1.464, -.463 + t * .258];
    p.plume(key, a, b, c, .163 + .063 * (1 - t), tint, tip);
    p.curve(key + '-vein', tip, [[...a, .029], [b[0], b[1], b[2] + .065, .019], [...c, .008]], ivory, yAxis, 5);
  });
}

function court(p) {
  const { count, crown, frame, body, accent, curve, oval, plume, bead, twig, ring } = p;
  const bowl = frame === 'bowl', oak = frame === 'oak', snow = frame === 'snow';
  const height = bowl ? 2.854 : oak ? 2.811 : 2.681;
  const flare = bowl ? .324 : oak ? .581 : snow ? .967 : .802;
  curve('mantle', body, [[0, .215, 0, flare, .498], [0, .482, 0, flare * 1.027, .523],
    [0, 1.452, .071, .297, .247], [0, 2.031, .042, .432, .297],
    [0, height - .29, .053, .203]], accent, xAxis, 14);
  mask(p, height, .311, .266);
  crownPoints(p, 'tiara', count, height + .144, .274, snow ? .566 : .386);
  oval('cinch', gold, [0, 1.503, .056], [.338, .086, .291], 1, 'accent');
  if (bowl) {
    roots(p, 4);
    repeat(count, (i, a) => plume('cup-' + i, [0, .27, 0], [sin(a) * .793, .885, cos(a) * .657],
      [sin(a) * 1.286, 1.548, cos(a) * .88], .38, body, accent));
  } else repeat(count, (i, a) => {
    const rim = flare + .365 * (i % 2 ? .572 : 1);
    plume('pleat-' + i, [sin(a) * .208, 1.637, .071 + cos(a) * .221],
      [sin(a + .164) * flare, .944, cos(a + .164) * .574],
      [sin(a + .242) * rim, .123 + .247 * (i % 2), cos(a + .242) * .813], .217, body, accent);
  });
  if (frame === 'dawn' || frame === 'waves') wings(p, count - 2, 2.068, 1.445, frame === 'dawn' ? 1.161 : .653);
  if (frame === 'moon') {
    ring('lunar-ring', 'accent', [0, 2.319, -.451], 1.315, [0, 0, 0], .058, accent);
    repeat(9, (i, a) => bead('lunar-dot-' + i, ice, [sin(a) * 1.313, 2.319 + cos(a) * 1.313, -.451], .067, 'eye'));
  }
  for (const s of sides) {
    if (frame === 'maple') repeat(6, i => {
      const y = 2.447 - i * .257;
      plume('maple-' + s + '-' + i, [s * .291, y, -.094], [s * .837, y + .287, -.341],
        [s * (1.336 - i * .073), y + .459, -.115], .228, body, i % 2 ? rose : gold);
    });
    if (snow) repeat(3, i => {
      const y = 2.698 - i * .541;
      const x = s * (1.239 - i * .079);
      repeat(6, (j, a) => twig('crystal-' + s + '-' + i + '-' + j, ice, [x, y, -.189],
        [x + .202 * cos(a), y + .202 * sin(a), -.183], .027, .011, 'eye'));
    });
    if (oak || frame === 'thorn') {
      curve('bough-' + s, oak ? bark : stem, [[s * .197, 1.216, -.23, .159],
        [s * .881, 2.249, -.46, .109], [s * .798, 3.158, -.212, .053], [s * 1.097, 3.541, -.173, .013]], body);
      repeat(4, i => twig('branch-' + s + '-' + i, oak ? leaf : gold,
        [s * .894, 2.274 + .29 * i, -.36], [s * (1.373 - .07 * i), 2.393 + .306 * i, -.349], oak ? .11 : .079, .008));
    }
    if (frame === 'rose') flower(p, 'shoulder-' + s, [s * .409, 2.143, .184], .399, 7);
    const key = s > 0 ? 'staff-hand' : 'glove';
    const y = s > 0 ? 1.934 : 1.617 + .094 * (count % 4);
    curve(key + '-sleeve', body, [[s * .319, 2.137, 0, .227], [s * .632, 1.723, .192, .176],
      [s * .783, y, .429, .12]], accent);
    bead(key + '-palm', ivory, [s * .794, y, .52], .131);
  }
  if (crown === 'orb' || crown === 'pollen') {
    bead('staff-orb', accent, [.802, 2.226, .544], .188, 'eye');
    repeat(count, (i, a) => bead('staff-pollen-' + i, gold,
      [.791 + .317 * cos(a), 2.27 + .326 * sin(a), .486 + .164 * sin(a)], .036, 'eye'));
  } else if (crown === 'basket') {
    ring('staff-wicker', 'body', [.756, 1.636, .56], .394, [0, 0, 0], .055, bark);
    oval('staff-basket', bark, [.756, 1.449, .559], [.459, .223, .309]);
    flower(p, 'staff-bloom', [.756, 1.647, .769], .319, 8);
  } else if (crown === 'fan') {
    repeat(7, i => plume('staff-fan-' + i, [.794, 1.948, .533],
      [.823 + .118 * (i - 3), 2.226, .674], [.823 + .162 * (i - 3), 2.641 - .034 * (i - 3) ** 2, .709],
      .119, body, accent));
  } else {
    const tall = crown === 'staff';
    twig('staff-post', gold, [.786, tall ? .373 : 1.564, .549], [.952, tall ? 2.919 : 2.555, .548], .039);
    flower(p, 'staff-rosette', [.95, tall ? 2.966 : 2.604, .549], .319, count);
  }
  flower(p, 'brooch', [0, 1.872, .341], .24, 5, accent, ivory);
}

function nymph(p) {
  const { count, frame, crown, body, accent, curve, oval, plume, bead, ring } = p;
  const bird = crown === 'beak', trap = crown === 'trap', floating = frame === 'orbit';
  const h = bird ? 2.472 : floating ? 2.401 : 2.238;
  curve('seed', body, [[0, 1.077, 0, .164], [0, 1.457, 0, .357], [0, 1.881, .05, .225],
    [0, h - .171, .066, .148]], accent);
  mask(p, h, .339, .278, frame === 'glow' ? ink : body);
  if (bird) curve('bill', gold, [[0, h - .041, .314, .112], [0, h - .107, .581, .098], [0, h - .261, .629, .017]]);
  if (floating) {
    ring('orbit', 'accent', [0, 1.871, -.169], 1.295, [0, 0, 0], .036, accent);
    repeat(count, (i, a) => flower(p, 'orbiter-' + i, [1.27 * sin(a), 1.871 + 1.27 * cos(a), -.098], .211, 4));
  }
  if (frame === 'glow') {
    oval('radiance', accent, [0, 1.741, -.491], [.674, .986, .299], 1, 'glow');
    if (count === 5) repeat(5, (i, a) => plume('star-ray-' + i, [0, h, .032],
      [.51 * sin(a), h + .51 * cos(a), .074], [.93 * sin(a), h + .93 * cos(a), .027],
      .147, gold, ivory, 'accent'));
    repeat(count + 2, (i, a) => bead('mote-' + i, ice, [sin(a), 1.86 + cos(a) * .876, sin(2 * a) * .559], .082, 'eye'));
  }
  wings(p, count, 1.854, 1.411, frame === 'veil' ? .664 : 1.177,
    frame === 'leaves' ? stem : body, frame === 'feathers' ? ink : accent);
  if (frame === 'petals' || crown === 'rose') flower(p, 'frill', [0, h - .372, .214], .353, 6);
  if (crown === 'crown') crownPoints(p, 'coronet', 5, h + .173, .301, .362);
  if (crown === 'grape') repeat(7, (i, a) => bead('grape-' + i, accent, [.221 * cos(a), h + .341 + .169 * sin(a), .172], .093));
  if (crown === 'sun') {
    ring('solar-ring', 'accent', [0, h, -.276], .642, [0, 0, 0], .043, gold);
    repeat(9, (i, a) => plume('sunbeam-' + i, [0, h, -.256],
      [.568 * sin(a), h + .568 * cos(a), -.261], [.981 * sin(a), h + .981 * cos(a), -.324],
      .114, gold, ivory));
  }
  for (const s of sides) {
    const l = s < 0 ? .224 : -.11;
    const end = [s * .721, 1.501 + l * count * .489, .359];
    curve('arm-' + s, body, [[s * .161, 1.808, 0, .1], [s * .434, 1.489 + l, .224, .096], [...end, .081]], accent);
    bead('bud-' + s, accent, end, .137);
    if (!bird) {
      curve('foot-' + s, body, [[s * .118, 1.246, 0, .129], [s * .266, .807 + l, .134, .11], [s * .37, .316 + l * .4, .207, .078]], accent);
      oval('slipper-' + s, accent, [s * .37, .311 + l * .4, .281], [.113, .087, .175]);
    } else repeat(4, i => plume('tail-' + s + '-' + i, [0, 1.288, 0], [s * (.117 + i * .141), .89, -.179],
      [s * (.19 + i * .181), .137 + i * .177, -.61], .133, body, accent));
    const crest = [s * .443, h + .748, -.064];
    if (trap) {
      curve('lure-' + s, stem, [[s * .206, h + .093, .048, .071], [s * .557, h + .313, .128, .059], [...crest, .033]], leaf);
      bead('nectar-' + s, accent, crest, .118, 'eye');
      repeat(5, i => p.twig('thorn-' + s + '-' + i, ivory, [s * (.349 + .083 * i), 1.555 + i * .176, -.228],
        [s * (.329 + .108 * i), 1.715 + i * .176, -.072], .054, .007));
    } else if (crown === 'thorn') {
      repeat(4, i => p.twig('thorn-' + s + '-' + i, ivory, [s * .192, h + .186, .126], [s * (.245 + i * .172), h + .74 - i * .108, .134], .064, .006));
    } else if (crown === 'wind') {
      curve('breeze-' + s, accent, [[s * .203, h + .167, 0, .073], [s * .61, h + .559, -.153, .114],
        [s * 1.213, h + .483, -.301, .009]]);
    } else if (crown !== 'crown' && crown !== 'grape') {
      plume('shoot-' + s, [s * .081, h + .192, .025], [s * .241, h + .463, .108], crest, .131,
        crown === 'moss' ? leaf : body, accent);
      if (crown === 'bud' || crown === 'sun') bead('fruit-' + s, accent, crest, .113);
    }
  }
}

function warden(p) {
  const { count, frame, crown, body, accent, curve, oval, plume, twig, bead, plate } = p;
  const skeletal = frame === 'bones', broad = frame === 'rampart';
  curve('torso', skeletal ? ivory : stem, [[0, 1.236, 0, .299], [0, 1.654, .011, .261], [0, 2.196, .074, broad ? .657 : .472, .337], [0, 2.537, 0, .212]], body);
  mask(p, 2.778, .315, .286);
  crownPoints(p, 'helm', count + 1, 2.862, .281, .519);
  if (frame === 'sail') {
    twig('mast', bark, [.294, .586, -.319], [.294, 3.684, -.319], .043);
    plate('sail', ice, [.301, 1.519, -.322], [[0, 0], [1.191, .421], [.083, 2.079]]);
    plate('pennant', rose, [.301, 3.656, -.322], [[0, 0], [.418, -.131], [0, -.217]]);
  }
  if (frame === 'dawn') p.ring('corona', 'accent', [0, 2.335, -.442], 1.137, [0, 0, 0], .061, gold);
  if (frame === 'bloom') flower(p, 'blazon', [0, 2.09, .392], .441, count + 3);
  if (broad && crown === 'thorn') {
    // A climbing briar wraps the far shoulder and opens into a layered rose.
    curve('briar', stem, [[-.259, 2.086, .317, .052], [-.731, 2.343, .223, .069],
      [-1.013, 2.667, .038, .053], [-.817, 2.976, .041, .015]], leaf);
    repeat(4, i => plume('briar-spur-' + i, [-.648, 2.323, .039], [-.966, 2.407 + .119 * i, .018],
      [-1.422 + i * .17, 2.284 + i * .33, -.128], .097, body, ivory));
    flower(p, 'briar-outer', [-.704, 2.366, .34], .398, 8, ink, rose);
    flower(p, 'briar-heart', [-.704, 2.366, .421], .237, 6, rose, accent, -.441);
  }
  for (const s of sides) {
    curve('leg-' + s, stem, [[s * .194, 1.337, 0, .19], [s * .379, .839, s * .19, .171], [s * .509, .271, s * .141, .104]], body);
    oval('boot-' + s, ink, [s * .499, .242, s * .143 + .142], [.212, .146, .298]);
    const key = s > 0 ? 'sword-hand' : 'fist';
    const y = 1.852 + s * .134;
    curve(key + '-arm', body, [[s * .342, 2.214, 0, .218], [s * .701, 1.987, .143, .179], [s * .876, y, .493, .139]], accent);
    bead(key + '-palm', accent, [s * .878, y, .524], .173);
    repeat(count, i => {
      const y = 2.438 - i * .128;
      if (skeletal) curve('rib-' + s + '-' + i, ivory, [[s * .034, y - .162, .361, .041], [s * .361, y - .083, .354, .067],
        [s * .437, y, .058, .044]], gold);
      else if (frame !== 'bloom') plume('mail-' + s + '-' + i, [0, y - .246, .401], [s * .411, y - .057, .349],
        [s * .562, y - .083, .117], .114, ink, accent, 'accent');
      plume('cuirass-' + s + '-' + i, [s * .171, 1.471, .117], [s * (.224 + .069 * i), 1.123, .168],
        [s * (.211 + .112 * i), .851 + .018 * i, .29], .103, body, accent);
    });
    if (crown === 'antler' || crown === 'horn') {
      curve('antler-' + s, body, [[s * .216, 2.984, 0, .102], [s * .541, 3.338, .131, .089], [s * .637, 3.722, .103, .009]], accent);
      if (crown === 'antler') twig('tine-' + s, accent, [s * .539, 3.32, .129], [s * .859, 3.447, .094], .067, .007);
    }
    if (frame === 'leaves') repeat(3, i => plume('plume-' + s + '-' + i, [s * .41, 2.204, 0], [s * .817, 2.322 - i * .1, -.21],
      [s * 1.284, 2.452 - i * .2, -.329], .147, stem, leaf));
    if (frame === 'crystal') repeat(4, i => curve('prism-' + s + '-' + i, body,
      [[s * .468, 2.022, -.026, .096], [s * (.591 + i * .129), 2.442, -.177, .171], [s * (.49 + i * .231), 3.069 - i * .087, -.321, .012]], accent, xAxis, 5, 'accent'));
    if (crown === 'sprout') plume('sprout-' + s, [0, 3.09, .063], [s * .227, 3.372, .045], [s * .553, 3.436, .108], .129, stem, leaf);
  }
  if (crown === 'bow') {
    curve('sword-bow', bark, [[.817, .796, .729, .023], [1.154, 1.216, .663, .053], [.934, 1.991, .544, .08],
      [1.196, 2.624, .669, .062], [.796, 3.229, .719, .016]], gold);
    twig('sword-string', ivory, [.817, .796, .729], [.796, 3.229, .719], .014);
  } else if (crown === 'orb') {
    bead('sword-sun', gold, [.881, 2.348, .508], .273, 'eye');
    p.ring('sword-ring', 'accent', [.881, 2.348, .508], .393, [0, 0, 0], .037, ivory);
  } else if (broad || crown === 'scales') {
    plate('sword-shield', body, [.858, 1.931, .717], [[-.537, .53], [0, .727], [.544, .524], [.441, -.297], [0, -.852], [-.473, -.269]], 1, .174);
    flower(p, 'sword-shield-inlay', [.858, 1.979, .907], .482, count + 3, accent, ivory);
  } else {
    const curved = crown === 'thorn' || crown === 'rib';
    curve('sword-frond', body, [[.879, 1.886, .572, .083], [1.141, 2.552, .696, .183, .061],
      [curved ? .796 : 1.449, 3.394, .664, .014, .012]], accent, xAxis, 7, 'accent');
    if (curved) repeat(count, i => twig('sword-thorn-' + i, ivory, [1.069, 2.36 + i * .151, .708], [.834, 2.488 + i * .15, .714], .056, .005));
  }
}

function shade(p) {
  const { count, frame, crown, body, accent, curve, oval, plume, bead, ring } = p;
  const hat = frame === 'hat', h = hat ? 2.509 : 2.743;
  mask(p, h, .293, .271);
  curve('cloak', ink, [[0, .181, 0, .779, .516], [0, .924, 0, .572, .338], [0, 1.551, .022, .292],
    [0, 2.178, 0, .473, .279], [0, h - .066, -.116, .168]], body);
  if (hat) {
    oval('brim', body, [0, h + .223, .042], [.811, .109, .633], 2);
    curve('spire', body, [[0, h + .173, 0, .386, .369], [-.131, h + .733, 0, .269], [-.497, h + 1.069, -.072, .093],
      [-.877, h + .911, -.167, .018]], ink);
    flower(p, 'hat-pin', [.227, h + .413, .249], .251, count + 2);
  } else if (crown === 'poison') {
    repeat(9, (i, a) => oval('fume-' + i, accent, [sin(a) * 1.016, 1.264 + .552 * sin(a * 2), .523 * cos(a)],
      [.381, .407, .273], 1, 'glow'));
  } else crownPoints(p, 'crown', count, h + .156, .279, .534);
  for (const s of sides) {
    if (frame === 'horns') {
      curve('horn-' + s, body, [[s * .241, h + .061, 0, .117], [s * .566, h + .419, .066, .118], [s * .477, h + .782, -.046, .015]], accent);
      flower(p, 'collar-' + s, [s * .337, 2.235, .189], .372, 6);
    }
    repeat(count, i => plume('hem-' + s + '-' + i, [s * .183, 1.69, .136], [s * (.259 + .14 * i), 1.022, -.21 + i * .077],
      [s * (.469 + .176 * i), .127 + i * .11, .074 * i], .181, ink, body));
    const key = s < 0 ? 'hand' : 'staff-hand';
    curve(key + '-sleeve', body, [[s * .261, 2.124, .025, .177], [s * .654, 1.817, .074, .199],
      [s * .851, 1.937, .308, .309]], ink);
    bead(key + '-bud', accent, [s * .861, 1.963, .573], .128);
    if (crown === 'thorn') repeat(3, i => p.twig(key + '-thorn-' + i, ivory,
      [s * .814, 1.911 + i * .114, .276], [s * 1.201, 2.023 + i * .13, .379], .059, .006));
  }
  curve('staff-vine', stem, [[.746, .283, .579, .049], [.941, 1.012, .496, .057], [.877, 1.953, .586, .048],
    [1.037, 2.68, .628, .052]], gold);
  if (crown === 'rose' || crown === 'bud') flower(p, 'staff-rose', [1.026, 2.851, .65], .411, count + 4);
  else {
    ring('staff-ring', 'accent', [1.029, 2.866, .656], .376, [0, 0, 0], .064, gold);
    bead('staff-flare', accent, [1.029, 2.866, .658], .224, 'eye');
  }
}

// The barracuda's long axis lies across the card. A split tail follows the
// curved flank while the jaw turns into the foreground.
function fish(p) {
  const { curve, plume, oval, twig, body, accent, count } = p;
  curve('flank', body, [[-1.035, 1.127, -.461, .114], [-.671, 1.106, -.313, .299],
    [-.276, 1.429, -.189, .372], [.121, 1.917, .034, .411],
    [.483, 1.909, .388, .382], [.728, 1.814, .816, .212]], accent, yAxis, 12);
  for (const s of sides) {
    plume('caudal-' + s, [-.894, 1.113, -.39], [-1.227, 1.17 + s * .322, -.423],
      [-1.48, 1.209 + s * .827, -.231], .229, body, accent);
    plume('fin-' + s, [.139, 1.756, .191], [.408 + s * .538, 1.535, .557],
      [.217 + s * 1.115, 1.273, .711], .163, body, accent);
    oval('orbit-' + s, gold, [.566 + s * .249, 2.063, .718], [.122, .142, .082]);
    oval('eye-' + s, ink, [.608 + s * .249, 2.054, .791], [.051, .074, .044]);
    repeat(count, i => {
      const x = .515 + .097 * i;
      twig('tooth-' + s + '-' + i, ivory, [x, 1.779 + s * .16, .925],
        [x, 1.778 + s * .039, 1.017], .048, .009);
    });
  }
  oval('jaw', ink, [.755, 1.764, .837], [.343, .221, .131]);
  repeat(count, i => {
    const x = -.623 + .166 * i, y = 1.314 + i * .167;
    plume('dorsal-' + i, [x, y, -.137], [x - .255, y + .403, -.291],
      [x - .456, y + .829, -.307], .153, body, accent);
  });
  repeat(5, i => oval('bubble-' + i, accent, [.844 + .201 * sin(i), 2.35 + .212 * i, .48],
    [.086, .091, .082], 0, 'glow'));
}

function beast(p) {
  if (p.crown === 'fish') return fish(p);
  const { count, crown, frame, body, accent, oval, plume, curve, bead, twig, ring } = p;
  const horse = crown === 'horse', lion = crown === 'lion', seal = crown === 'seal';
  const stag = crown === 'stag', sheep = crown === 'ram', burrow = crown === 'mole';
  const tall = horse || stag, h = tall ? 2.53 : burrow ? 1.57 : seal ? 2.314 : 2.036;
  const r = tall ? .339 : seal ? .537 : .436;
  oval('barrel', body, [0, 1.232, -.194], [sheep ? .681 : .485, .541, .814], 2);
  curve('neck', body, [[0, 1.212, .043, .366], [0, h - .291, .426, .313], [0, h, .431, .312]], accent);
  oval('skull', body, [0, h, .542], [r * 1.11, r, r * 1.061], 2);
  p.eyes(r * .461, h + .047, .47 + r, .111, accent);
  const muzzle = horse ? .423 : .233;
  oval('snout', frame === 'fluff' ? ivory : accent, [0, h - .143, .819], [r * .713, .198, muzzle]);
  oval('nose', ink, [0, h - .061, .804 + muzzle], [.105, .067, .042], 0);
  if (lion) {
    repeat(count, (i, a) => {
      const x = sin(a), y = cos(a);
      plume('mane-' + i, [x * .268, h + y * .291, .49], [x * .619, h + y * .546, .537],
        [x * .932, h + y * .917, .279], .176, body, accent);
      if (frame === 'fluff') {
        twig('tuft-' + i, stem, [x * .439, h + y * .401, .459], [x * .979, h + y * .985, .293], .021, .012);
        oval('fluff-' + i, frame === 'fluff' && count > 12 ? ice : ivory, [x * .951, h + y * .969, .31], [.162, .148, .172], 0);
      }
    });
  }
  if (sheep) {
    repeat(14, (i, a) => oval('wool-' + i, ivory, [.532 * sin(a), 1.44 + .253 * sin(a * 3), -.231 + .613 * cos(a)], [.294, .269, .283]));
    flower(p, 'fleece-bloom', [0, 2.444, .457], .447, count);
  }
  if (seal) {
    repeat(count, (i, a) => plume('ruff-' + i, [0, h - .387, .332],
      [sin(a) * .571, h - .581, .356 + cos(a) * .271], [sin(a) * .737, h - .47, .313 + cos(a) * .517], .161, body, accent));
    repeat(3, i => {
      const x = .662 + i * .341;
      bead('note-' + i, gold, [x, 2.792 - i * .124, .011], .087);
      twig('note-stem-' + i, gold, [x, 2.792 - i * .124, .011], [x + .112, 3.14 - i * .124, .006], .026);
    });
  }
  for (const s of sides) {
    if (tall || lion || crown === 'cat') plume('ear-' + s, [s * .212, h + .146, .413],
      [s * .297, h + .343, .429], [s * .438, h + (tall ? .665 : .522), .308], .138, body, accent);
    if (sheep) ring('horn-' + s, 'accent', [s * .466, h + .191, .527], .271, [.1, s * .314, 0], .096, bark);
    if (stag) {
      curve('antler-' + s, bark, [[s * .263, h + .149, .377, .096], [s * .671, h + .476, .294, .082], [s * 1.081, 3.525, .164, .034]], leaf);
      repeat(4, i => plume('frond-' + s + '-' + i, [s * (.499 + .147 * i), 2.902 + .17 * i, .398],
        [s * (.512 + .162 * i), 3.236 + .136 * i, .413], [s * (.341 + .191 * i), 3.538 + .081 * i, .318], .119, leaf, accent));
    }
    if (crown === 'monkey') {
      oval('ear-' + s, accent, [s * .476, h, .51], [.219, .23, .091]);
      oval('cheek-' + s, rose, [s * .213, h - .134, .892], [.088, .156, .054]);
    }
    if (seal) {
      plume('pincer-fin-' + s, [s * .24, 1.542, .061], [s * .798, 1.692, .04], [s * 1.359, 1.391, -.291], .293, body, accent);
      plume('flipper-' + s, [0, .921, -.437], [s * .393, .613, -.771], [s * .851, .464, -1.098], .234, body, accent);
    } else for (const t of sides) {
      const key = 'paw-' + s + '-' + t, z = t * .6, x = s * (burrow ? .646 : .384);
      curve(key, body, [[s * .242, 1.376, z - .152, .201], [x, .797, z + s * .104, .184], [x, .281, z, .128]], stem);
      oval(key + '-toe', tall ? bark : accent, [x, .251, z + .078], [tall ? .147 : .197, .142, .219]);
      if (burrow && t > 0) repeat(4, i => twig(key + '-claw' + i, ivory, [x + .091 * (i - 1.5), .29, .76], [x + .157 * (i - 1.5), .172, 1.127], .068, .009));
    }
    if (frame === 'roots') repeat(3, i => curve('root-' + s + '-' + i, ivory,
      [[s * .211, 1.103, .18, .111], [s * (.423 + i * .201), .812, .236, .087], [s * (.613 + i * .291), .287, .339, .009]]));
    if (frame === 'vine' || crown === 'dragon') repeat(3, i => plume('sprout-' + s + '-' + i, [0, h + .21, .32],
      [s * (.284 + .174 * i), h + .634, .219], [s * (.427 + .347 * i), h + .77 - i * .173, .064], .143, stem, leaf));
  }
  if (crown === 'cat') {
    oval('corn', gold, [0, 2.624, .463], [.177, .462, .193]);
    repeat(5, i => bead('kernel-' + i, ivory, [0, 2.365 + .135 * i, .645], .067));
  }
  if (burrow) repeat(count, i => plume('eucalyptus-' + i, [0, 1.612, -.113], [.212 * i - .477, 2.012, -.384],
    [i * .548 - .912, 2.536, -.368], .154, stem, leaf));
  curve('tail', body, [[0, 1.469, -.671, .176], [.566, 1.628, -1.124, .119],
    [1.104, 2.091, -.827, .097], [1.314, 2.418, -.518, .028]], accent);
  if (frame === 'fruit') repeat(3, i => bead('fruit-' + i, rose, [1.157 + i * .082, 2.191 + .096 * i, -.579], .126));
  else flower(p, 'tail-bloom', [1.239, 2.36, -.471], .244, 5);
}

function vine(p) {
  const { count, crown, frame, body, accent, curve, plume, twig, oval, bead } = p;
  const many = count > 1, palm = frame === 'palm';
  const r = many ? .231 : .419;
  curve('coil', stem, [[1.185, .221, -.336, .046], [.636, .419, -.831, .18], [-.711, .431, -.681, .229],
    [-.779, .507, .503, .344], [.211, .653, .786, .287], [.412, .928, .065, .292], [0, 1.262, 0, .419]], body, xAxis, 12);
  if (frame === 'wings') wings(p, 5, 1.743, 1.446, 1.038, body, accent);
  repeat(count, i => {
    const x = many ? (i - (count - 1) * .5) * (palm ? .694 : .859) : 0, h = 2.962 - .411 * Math.abs(x);
    const key = 'vine-' + i;
    curve(key, body, [[0, 1.018, 0, .33], [x * .741, 1.853, -.225, r * .918], [x, h - .331, .043, r * .792],
      [x, h, .409, r]], accent, xAxis, 10);
    oval(key + '-mask', body, [x, h, .523], [r * 1.171, r * .856, r * 1.181], 1);
    oval(key + '-maw', ink, [x, h - r * .182, .513 + r], [r * .722, r * .487, .107], 1);
    for (const s of sides) {
      bead(key + '-eye-' + s, gold, [x + s * .544 * r, h + .341 * r, .516 + .935 * r], r * .176, 'eye');
      for (const j of sides) twig(key + '-fang-' + s + '-' + j, ivory,
        [x + s * r * .472, h - r * .146 + j * .329 * r, .561 + r], [x + s * r * .327, h - r * .102, .592 + r], .129 * r, .007);
      if (crown === 'star') plume(key + '-ray-' + s, [x, h + .4 * r, .427], [x + s * .661 * r, h + r, .261],
        [x + s * 1.485 * r, h + 1.698 * r, .249], r * .358, body, accent);
    }
    if (palm) plume(key + '-palm', [x, h, .231], [x * .973, h + .521, .027], [x * .716, h + .631, -.297], .157, stem, leaf);
  });
  for (const s of sides) {
    if (frame === 'hood') repeat(5, i => plume('frill-' + s + '-' + i, [s * .147, 1.776, .032],
      [s * .726, 2.006 + .142 * i, -.294], [s * (1.122 - i * .055), 1.746 + .311 * i, -.481], .199, body, accent));
    if (frame === 'limbs') repeat(2, i => {
      const h = 1.131 + i * .661, key = 'pincer-arm-' + s + '-row' + i;
      curve(key, body, [[s * .136, h, 0, .151], [s * .696, h + .147, .011, .122], [s * .965, h - .111, .438, .11]], accent);
      repeat(3, j => twig(key + '-toe' + j, ivory, [s * .942, h - .12, .422], [s * (.848 + j * .112), h - .289, .748], .064, .005));
    });
    if (crown === 'thorn') repeat(4, i => twig('thorn-' + s + '-' + i, rose,
      [s * .227, 1.526 + i * .253, 0], [s * .656, 1.796 + i * .253, .215], .104, .007));
  }
}

function pitcher(p) {
  const { count, frame, crown, body, accent, oval, twig, plume, curve } = p;
  const insect = frame === 'eight' || frame === 'sickle';
  const h = insect ? 1.936 : frame === 'squat' ? 1.643 : 2.292;
  if (!insect && frame !== 'squat' && frame !== 'box') { roots(p, 5); stalk(p, h, .234, .188); }
  if (frame === 'box') {
    p.box('box', 'body', [0, .576, 0], [1.513, .863, 1.103], undefined, bark);
    p.box('lid', 'accent', [0, 1.191, -.439], [1.599, .239, 1.083], [-1.194, 0, 0], gold);
    curve('neck', stem, [[0, .954, 0, .221], [.181, 1.413, 0, .148], [0, h, 0, .204]], leaf);
    for (const s of sides) {
      p.box('strap-' + s, 'accent', [s * .567, .574, 0], [.114, .902, 1.139], undefined, gold);
      p.box('rim-' + s, 'accent', [0, .584 + s * .364, 0], [1.586, .09, 1.167], undefined, gold);
    }
    oval('clasp', gold, [0, .577, .591], [.185, .207, .044]);
    oval('keyhole', ink, [0, .593, .633], [.047, .081, .026]);
  }
  oval('maw', ink, [0, h, .212], [.634, .494, .39], 2);
  flower(p, 'bait', [0, h, -.071], 1.304, count + 3);
  for (const s of sides) {
    const key = 'pincer-jaw-' + s;
    if (frame === 'squat') {
      oval('haunch-' + s, body, [s * .756, .767, -.064], [.481, .603, .733]);
      oval('orbit-' + s, accent, [s * .531, 2.369, .264], [.337, .361, .273], 2);
      oval('iris-' + s, gold, [s * .531, 2.381, .466], [.217, .233, .131]);
      oval('eye-' + s, ink, [s * .531, 2.381, .574], [.179, .055, .059]);
      repeat(3, i => oval('web-' + s + '-' + i, accent,
        [s * (1.161 + i * .151), .159, .929], [.089, .071, .182]));
    }
    curve(key, body, [[s * .166, h - .383, .201, .185], [s * .668, h - .17, .187, .271],
      [s * .644, h + .292, .136, .252], [s * .258, h + .674, .218, .109]], accent);
    repeat(count, i => {
      const a = .157 + i / count * 2.791;
      const x = .533 * sin(a), y = h - .447 * cos(a);
      twig(key + '-fang' + i, ivory, [s * x, y, .418], [s * x * .644, h - .331 * cos(a), .781], .078, .006);
    });
    if (insect || frame === 'squat') repeat(frame === 'eight' ? 4 : 2, i => {
      const z = .711 - i * .419;
      curve('leg-' + s + '-' + i, body, [[s * .244, h - .409, .063, .164], [s * .918, h - .268, z, .141],
        [s * (1.348 - .103 * i), .342, z, .079], [s * (1.41 - .105 * i), .168, z + .171, .034]], accent);
    });
    if (frame === 'horns' || frame === 'sickle') curve(key + '-hook', body,
      [[s * .589, h + .163, .129, .153], [s * 1.129, h + .663, .069, .138], [s * .736, h + 1.24, .31, .027]], gold);
    if (frame === 'fork') flower(p, 'second-' + s, [s * 1.033, 1.326, .263], .43, count);
    if (crown === 'thorn') repeat(3, i => twig(key + '-thorn' + i, gold, [s * .686, h - .247 + .164 * i, .21],
      [s * 1.093, h - .234 + .211 * i, .162], .078, .01));
  }
  if (crown === 'tongue') curve('nectar', rose, [[0, h, .581, .121], [.079, h - .283, .893, .081], [.486, h - .626, 1.117, .037]]);
}

function blossom(p) {
  const { count, frame, crown, body, accent, curve, plume, bead, oval, twig, ring } = p;
  const h = frame === 'cluster' ? 2.041 : 2.231;
  roots(p, 4);
  stalk(p, h, .147, .103);
  flower(p, 'corolla', [0, h, .079], frame === 'mirror' ? .76 : 1.092, count);
  if (frame === 'mirror') {
    for (const s of sides) {
      curve('clone-stem-' + s, stem, [[0, 1.141, .056, .073], [s * .726, 1.426, .121, .068], [s * .993, 1.866, .234, .053]]);
      flower(p, 'clone-' + s, [s * .993, 1.866, .244], .521, count);
    }
  }
  if (frame === 'cluster') repeat(4, (i, a) => {
    const x = sin(a + .352), y = h + cos(a + .352);
    flower(p, 'satellite-' + i, [x, y, .144], .448, count);
    plume('ember-' + i, [x, y, .179], [x + .187, y + .469, .117], [x - .051, y + .834, .079], .161, rose, gold, 'glow');
  });
  if (frame === 'iron' || frame === 'dusk') {
    repeat(count, (i, a) => {
      const at = r => [r * cos(a), h + r * sin(a), .241];
      plume('sepal-' + i, at(.19), at(.66), at(1.263), .13, frame === 'iron' ? ink : body, accent, 'accent');
    });
    if (frame === 'iron') ring('gear', 'accent', [0, h, .219], .627, [0, 0, 0], .067, ice);
    else oval('shadow', accent, [0, h, -.171], [1.247, 1.247, .191], 2, 'glow');
  }
  if (frame === 'whip') {
    const tint = crown === 'thorn' ? '#3fa0ee' : stem;
    curve('pincer-tendril-1', tint, [[0, 1.268, 0, .104], [.725, .696, .292, .081], [1.343, 1.242, .411, .068],
      [1.194, 2.381, .613, .061], [.606, 2.916, .536, .044], [.432, 2.676, .588, .019]], accent);
    if (crown !== 'thorn') repeat(4, i => twig('pincer-spine-1-row' + i, rose, [1.297, 1.381 + i * .226, .443],
      [1.536, 1.497 + i * .238, .482], .063, .006));
  }
  if (crown === 'smile') {
    oval('face', body, [0, h, .221], [.516, .449, .247], 2);
    p.eyes(.186, h + .088, .448, .1);
    oval('laugh', ink, [0, h - .132, .461], [.214, .117, .036]);
    oval('tongue', rose, [0, h - .173, .493], [.121, .048, .019]);
  }
  if (crown === 'trumpet') {
    curve('throat', body, [[0, h, .119, .191], [0, h, .483, .242], [0, h + .063, .796, .351]], accent, xAxis, 13);
    oval('throat-lining', ink, [0, h + .066, .799], [.279, .28, .039]);
    ring('trumpet-rim', 'accent', [0, h + .066, .803], .313, [0, 0, 0], .047, accent);
  }
  if (crown === 'thorn') repeat(count, (i, a) => twig('spike-' + i, gold, [.273 * cos(a), h + .273 * sin(a), .239],
    [.491 * cos(a), h + .491 * sin(a), .617], .062, .005));
  if (frame === 'pollen') repeat(count, (i, a) => bead('pollen-' + i, ivory, [.452 * cos(a), h + .463 * sin(a), .811 + .269 * cos(a * 2)], .059, 'eye'));
}

function timber(p) {
  const { count, frame, crown, body, accent, oval, bead, twig, curve, plume, ring } = p;
  const jar = crown === 'jar', palm = frame === 'palm';
  const h = jar ? 1.466 : 1.986;
  roots(p, count);
  curve('trunk', jar ? body : bark, [[0, .273, 0, .574], [-.057, .859, 0, jar ? .813 : .463],
    [.084, 1.535, 0, jar ? .723 : .397], [0, 2.031, 0, jar ? .515 : .322]], body, xAxis, 14);
  if (!palm) p.eyes(.21, h - .103, jar ? .669 : .377, .108, accent);
  if (jar) {
    ring('lip', 'accent', [0, 2.038, 0], .527, [PI / 2, 0, 0], .128, accent);
    oval('opening', ink, [0, 2.046, 0], [.527, .059, .527]);
    if (frame === 'maw') {
      oval('maw', ink, [0, .982, .768], [.362, .197, .108]);
      repeat(6, i => twig('tooth-' + i, ivory, [(i - 2.5) * .113, 1.124, .824], [(i - 2.5) * .111, .979, .919], .06, .008));
      flower(p, 'bloom', [0, 2.537, .184], .867, 7);
    } else repeat(8, (i, a) => curve('fiber-' + i, stem, [[0, 1.933, 0, .039],
      [.476 * sin(a), 2.619, .476 * cos(a), .066], [1.094 * sin(a), 2.854 + .416 * cos(a * 2), 1.094 * cos(a), .027]], accent));
  } else {
    repeat(count, (i, a) => {
      const at = (r, y) => [r * cos(a), y, r * sin(a)];
      if (palm) {
        plume('palm-' + i, at(.03, 1.906), at(.612, 2.953), at(1.469, 2.093), .31, stem, leaf);
        oval('coconut-' + i, bark, at(.511, 2.142), [.208, .246, .203]);
      } else {
        curve('limb-' + i, bark, [[...at(.044, 1.582), .199], [...at(.642, 2.15), .151], [...at(.936, 2.546), .076]], stem);
        oval('canopy-' + i, body, at(.871, 2.689 + .183 * sin(a * 2)), [.567, .493, .539]);
        flower(p, 'leaf-' + i, at(1.119, 2.994), .255, 5);
      }
    });
  }
  if (frame === 'beard') repeat(7, i => plume('lichen-' + i, [(i - 3) * .092, 1.631, .388],
    [(i - 3) * .118, 1.222, .541], [(i - 3) * .101, .821 + .053 * Math.abs(i - 3), .47], .093, leaf, ivory));
  if (frame === 'puppet') for (const s of sides) {
    curve('arm-' + s, body, [[s * .311, 1.418, .127, .111], [s * .913, 1.247, .201, .099], [s * 1.042, 1.676, .396, .087]]);
    bead('hand-' + s, bark, [s * 1.041, 1.678, .421], .164);
    twig('thread-' + s, ice, [s * 1.041, 1.678, .421], [s * .724, 2.696, .067], .011);
  }
}

function produce(p) {
  const { count, frame, crown, body, accent, oval, curve, bead, plume, twig } = p;
  const duo = frame === 'chips', cob = crown === 'cob', robot = crown === 'tin';
  repeat(duo ? 2 : 1, i => {
    const key = 'sprout-' + i, x = duo ? (i - .5) * 1.186 : 0, h = duo ? 1.303 + .176 * i : 1.657;
    const w = duo ? .495 : cob ? .563 : .703, d = i ? .207 : .511;
    oval(key, body, [x, h, 0], [w, cob ? 1.069 : .697, d], 2, robot ? 'accent' : 'body');
    if (cob) repeat(6, j => repeat(5, k => {
      const a = (k - 2) * .559;
      oval('kernel-' + j + '-' + k, gold, [.523 * sin(a), h - .628 + j * .263, .452 * cos(a)], [.143, .146, .129], 0);
    }));
    for (const s of sides) {
      const eye = [x + s * w * .364, h + .138, d + .037];
      oval(key + '-eye-' + s, ink, eye, [.077, .118, .048], 0);
      bead(key + '-pupil-' + s, ivory, [eye[0] - .017, eye[1] + .037, eye[2] + .04], .021, 'eye');
      const end = [x + s * w * (duo ? 1.067 : 1.572), h - .183 + s * .119, .571];
      curve(key + '-arm-' + s, stem, [[x + s * w * .78, h, 0, .087], [x + s * w * 1.13, h - .26, .264, .103], [...end, .094]], leaf);
      bead(key + '-hand-' + s, accent, end, .127);
      if (crown !== 'pod') {
        curve(key + '-leg-' + s, stem, [[x + s * .167, h - .416, 0, .121], [x + s * .268, .576, .184, .1], [x + s * .317, .247, .166, .082]]);
        oval(key + '-shoe-' + s, accent, [x + s * .333, .231, .297], [.213, .136, .228]);
      }
    }
    curve(key + '-smile', ink, [[x - .174, h - .092, d + .038, .018], [x, h - .173, d + .062, .023], [x + .174, h - .092, d + .038, .018]], ink, yAxis, 6);
    if (!duo) repeat(count, (j, a) => {
      plume('leaf-' + j, [0, h + .376, 0], [.493 * cos(a), h + .917, .416 * sin(a)],
        [1.039 * cos(a), h + .967 + .441 * sin(a), .674 * sin(a)], .227, stem, leaf);
    });
  });
  if (robot) {
    flower(p, 'rotor', [0, 2.479, .114], .751, count);
    p.ring('housing', 'accent', [0, 1.628, .422], .497, [0, 0, 0], .062, ice);
  }
  if (duo) repeat(5, i => oval('chip-' + i, ivory, [(i - 2) * .162, .406 + .017 * i, .837], [.197, .033, .139], 0));
  if (frame === 'water') repeat(6, (i, a) => oval('bubble-' + i, accent, [1.173 * cos(a), 1.886 + sin(a), -.124], [.222, .222, .222], 1, 'glow'));
  if (crown === 'pod') {
    roots(p, count);
    twig('peduncle', leaf, [0, .38, 0], [0, 1.021, 0], .13, .249);
    oval('light', accent, [0, 1.667, 0], [.801, .81, .628], 2, 'glow');
  }
}

function craft(p) {
  const { count, frame, crown, body, accent, oval, box, ring, curve, twig, plume } = p;
  if (crown === 'coach') {
    repeat(count + 2, (i, a) => oval('pumpkin-' + i, body, [.53 * sin(a), 1.385, .53 * cos(a)], [.397, .826, .394]));
    for (const s of sides) for (const t of sides) {
      const center = [s * .813, .583, t * .659], key = 'wheel-' + s + '-' + t;
      ring(key, 'accent', center, .382, [0, PI / 2, 0], .067, gold);
      repeat(6, (i, a) => twig(key + '-spoke-' + i, bark, center, [center[0], center[1] + .369 * sin(a), center[2] + .369 * cos(a)], .022));
    }
    oval('door', ink, [0, 1.424, .901], [.289, .468, .081]);
    flower(p, 'crest', [0, 2.273, .192], .556, 6, leaf, accent);
    curve('stem', stem, [[0, 1.959, 0, .169], [.107, 2.561, 0, .096], [.363, 2.719, .179, .037]]);
    return;
  }
  curve('hull', body, [[-1.392, 1.134, 0, .115, .084], [-.972, .783, 0, .392, .479], [.283, .704, 0, .489, .611],
    [1.066, .861, 0, .373, .441], [1.431, 1.405, 0, .023, .024]], accent, yAxis, 13);
  box('deck', 'body', [0, 1.055, 0], [2.142, .227, .894], undefined, bark);
  repeat(count, i => {
    const x = (i - (count - 1) * .5) * .846, top = 3.149 - .493 * Math.abs(x);
    twig('mast-' + i, bark, [x, 1.091, 0], [x, top, 0], .079, .039);
    repeat(2, j => {
      const y = 1.179 + j * .656;
      curve('sail-' + i + '-' + j, accent, [[x, y, .119, .328, .074], [x, y + .359, .289, .411, .118], [x, y + .671, .136, .283, .052]], body);
    });
    if (frame === 'cherry') flower(p, 'blossom-' + i, [x, top - .103, .044], .488, 5);
    else repeat(5, j => oval('grain-' + i + '-' + j, gold, [x, top - .598 + j * .129, .314], [.184, .086, .142], 0));
    for (const s of sides) {
      twig('rope-' + i + '-' + s, ivory, [x, top, .103], [x + s * .407, 1.146, .371], .019);
      twig('yard-' + i + '-' + s, bark, [x - .407, 2.183 + s * .344, .179],
        [x + .407, 2.183 + s * .344, .179], .033);
    }
  });
  repeat(6, i => {
    const x = (i - 2.5) * .33, y = .826 + x * x * .121;
    ring('port-' + i, 'accent', [x, y, .572], .092, [0, 0, 0], .019, gold);
    oval('glass-' + i, ink, [x, y, .562], [.091, .091, .021]);
  });
  for (const s of sides) repeat(4, i => plume('wave-' + s + '-' + i, [(i - 2) * .512, .49, s * .296],
    [(i - 1.812) * .514, .296, s * .612], [(i - 1.563) * .547, .169, s * .919], .203, '#3b87b2', ice));
}

const forms = { court, nymph, warden, shade, beast, vine, pitcher, stem : blossom, timber, produce, craft };
export const gardenBuilders = Object.fromEntries(Object.entries(forms).map(([group, make]) =>
  ['garden9-' + group, p => make({ ...p, ...gardenForms.get(p.anatomy) })]));
