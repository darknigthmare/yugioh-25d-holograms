// Original Sea Serpent silhouettes. The same closed surfaces are posed
// inside the duel column and in the portrait. Only the limbs, jaws and
// paired fins use rig pivots, so attached jewellery follows its parent.
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const ink = '#22213f', steel = '#b2d6df', pearl = '#fff2da', gold = '#e9ae47';
const ice = '#eafffd', ruby = '#fa7269', glow = '#73faff', teal = '#30576f';
const spectrum = ['#ef6578', '#f6a459', '#ffdc6c', '#a0e976', '#50deea', '#5f88ed', '#b681ff'];
const motif = p => p.anatomy.slice('trench9-'.length);

function repeat(n, draw) {
  for (let i = 0; i < n; i++) draw(i, 2 * PI * i / n);
}

function maw({ twig, oval }, x, y, z, w, h, n) {
  oval('maw', ink, [x, y, z], [w, h, .129], 1);
  repeat(n, i => {
    const u = (i / (n - 1) - .5) * 1.577;
    const at = x + w * u, d = z + .115 * Math.sqrt(1 - u * u);
    const a = h * (.59 - .326 * u * u);
    twig('tooth-' + i, pearl, [at, y + a, d], [at, y - a * .92, d + .049], .841 * w / n, .007);
    if (i % 2) twig('tusk-' + i, ice, [at, y - a * 1.34, d], [at, y + a * .167, d + .043], .057, .007);
  });
}

function tiara({ twig, bead, accent }, y, z, radius, count) {
  twig('circlet', gold, [0, y, z], [0, y + .113, z], radius, radius * 1.173, 'accent');
  repeat(count, (i, a) => {
    const x = radius * sin(a), d = radius * cos(a);
    const tip = [1.476 * x, y + .328 + .159 * Number(!i), z + 1.479 * d];
    twig('spire-' + i, gold, [x, y + .098, z + d], tip, .089, .01, 'accent');
    bead('stone-' + i, accent, tip, .042, 'eye');
  });
}

// The tail tip, flukes and broad belly follow the same S curve. Mirroring
// only the lower vertebrae frees space for instruments and off-hand items.
function flukes(p, waist, side, count, type) {
  const { body, accent, plume, sculpt, bead } = p;
  const broad = type === 'broad', long = type === 'silk';
  const tip = [.934 * side, .72, -.553];
  sculpt('tail', [[...tip, .078], [.559 * side, .308, -.214, .151],
    [.056 * side, .335, .292, .185], [-.378 * side, .701, .345, .254],
    [-.338 * side, waist * .728, .138, broad ? .412 : .307],
    [0, waist, -.056, broad ? .391 : .299, .252]], body,
  { steps: 21, radial: 14, ventral: pearl, ventralAxis: [0, .216, .926], tip: accent });
  repeat(count, i => {
    const d = i / (count - 1) - .5;
    const y = long ? 1.847 + d * .802 : 1.272 + Math.abs(d) * .778;
    plume('fluke-' + i, tip, [side * (.979 + d * .557), 1.058, -.743],
      [side * (.912 + d * 1.142), y, -.979 - d * .582], broad ? .218 : .141, body, accent);
  });
  if (long) repeat(3, i => bead('pearl-' + i, ice, [side * (.227 + .218 * i),
    .538 + .061 * i, .103 - .216 * i], .069, 'eye'));
}

function guard(p) {
  const { body, accent, oval, twig, plume, curve, bead, ring, eyes, box } = p;
  const k = motif(p);
  const troop = k === 'convoy' || k === 'mirage', royal = ['heir', 'monarch', 'sovereign'].includes(k);
  const foot = ['midnight', 'gill', 'bulwark', 'builder', 'shadow'].includes(k);
  const heavy = ['bulwark', 'high-tide', 'marshal', 'sovereign'].includes(k);
  const small = ['lookout', 'watch', 'heir'].includes(k);
  const spear = ['sentry', 'marshal', 'sovereign', 'twins'].includes(k);
  const w = heavy ? .597 : small ? .371 : troop ? .396 : .47;
  const y = small ? 2.314 : foot ? 2.59 : heavy ? 2.823 : 2.614;
  const waist = y - 1.162, z = .226;
  if (!foot) flukes(p, waist, spear || troop || k === 'hunter' ? -1 : 1,
    troop ? 2 : royal ? 5 : 3, heavy ? 'broad' : k === 'heir' ? 'silk' : 'short');
  else {
    for (const s of sides) {
      const base = .498 * s, d = .152 * s;
      curve('leg-' + s, body, [[s * .216, waist + .087, -.072, .219], [base, .881, .189 + d, .194],
        [s * .544, .443, d - .106, .137], [base, .159, .152 + d, .132]], accent);
      oval('foot-' + s, body, [base, .159, .268 + d], [.22, .131, .314], 0);
      repeat(3, i => twig('toe-' + s + '-' + i, pearl, [base + (i - 1) * .113, .147, .398 + d],
        [base + (i - 1) * .186, .073, .693 + d - .081 * Math.abs(i - 1)], .077, .008));
    }
    curve('whip', body, [[0, waist, -.143, .189], [-.608, .687, -.545, .137],
      [-1.083, .403, -.603, .093], [-1.378, 1.107, -.284, .009]], accent);
  }
  p.sculpt('chest', [[0, waist - .113, -.027, .353, .281], [0, waist + .247, -.033, w * .74, .289],
    [0, y - .683, .036, w, .349], [0, y - .481, .064, w * .937, .323],
    [0, y - .292, .163, .213]], body, { radial: 14, tip: accent });
  ring('belt', 'accent', [0, waist + .041, -.018], .361, [1.488, 0, 0], .062, gold);
  bead('buckle', accent, [0, waist + .052, .361], .114);
  const r = k === 'gill' || k === 'hunter' ? .491 : small ? .423 : .393;
  oval('head', body, [0, y, z], [r, .446, .421], 2);
  eyes(r * .499, y + .052, .583, small ? .143 : .098, k === 'midnight' ? ruby : gold);
  if (['gill', 'high-tide', 'hunter', 'midnight'].includes(k)) maw(p, 0, y - .167, .624, .311, .136, 7);
  else if (k === 'shadow') oval('mask', ink, [0, y - .133, .503], [.337, .162, .176]);
  else p.grin(.161, y - .112, .625, .049);
  for (const s of sides) {
    const arm = 'pincer-arm-' + s;
    const raised = spear && (s > 0 || k === 'twins') || k === 'builder' && s < 0;
    const palm = [s * (troop ? .716 : raised ? .996 : .828), y - (raised ? .463 : .984), .548 + s * .092];
    curve(arm, body, [[s * w * .68, y - .574, .041, .182], [s * (troop ? .619 : .743),
      y - .791, .113, .137], [...palm, .087]], accent);
    oval(arm + '-palm', steel, palm, [.136, .154, .133], 0, 'accent');
    const x = w * .923;
    oval(arm + '-guard', heavy ? steel : accent, [x * s, y - .576, .067],
      [heavy ? .287 : .211, .202, .266], 1, 'accent');
    if (heavy || k === 'midnight') repeat(3, i => {
      const a = [s * (x + .091), y - .526 - i * .079, .11 - i * .096];
      const b = [s * (x + .406), y - .469 - i * .186, -.17];
      plume(arm + '-scale-' + i, a, b, [s * (x + .565), y - .145 - i * .311, -.416], .134, steel, accent);
    });
    const n = k === 'gill' ? 7 : k === 'watch' ? 4 : k === 'shadow' ? 5 : 3;
    repeat(n, i => {
      const f = i / (n - 1);
      const a = [s * r * .691, y + .17 - f * .32, .19];
      const b = [s * (k === 'gill' ? 1.16 : .749), y + (royal ? .44 : .543) - f * (k === 'gill' ? .91 : .56), -.354];
      if (k === 'gill') twig('gill-' + s + '-' + i, accent, a, b, .091, .013, 'accent');
      else plume('fin-' + s + '-' + i, a, [s * .514, y + .242 - f * .321, -.05], b, .117, body, accent);
    });
    if (spear && raised) {
      const [px, v, d] = palm;
      const base = v - (k === 'twins' ? 1.176 : 1.69);
      twig(arm + '-shaft', steel, [px, base, d], [px, 3.109, d], .049, .041, 'accent');
      const n = k === 'sovereign' ? 3 : k === 'marshal' ? 5 : 1;
      repeat(n, i => {
        const dx = n === 1 ? 0 : .618 * (i / (n - 1) - .5);
        curve(arm + '-prong-' + i, gold, [[px, 2.98, d, .069], [px + dx, 3.237, d, n === 1 ? .127 : .052],
          [px + dx * 1.153, 3.693 - Math.abs(dx) * .764, d, .009]], ice);
      });
      if (k === 'sentry') plume(arm + '-banner', [px, 3.111, d], [.746, 3.001, .513], [.453, 2.893, .217], .144, ruby, accent);
    } else if (k === 'builder' && raised) {
      const [px, v, d] = palm;
      twig(arm + '-handle', '#986546', [px, v - .477, d], [px + .288, v + .521, d], .059);
      box(arm + '-mallet', 'accent', [px + .281, v + .534, d], [.673, .257, .246], [0, 0, -.272], steel);
    } else if (k === 'bulwark' || s < 0 && ['marshal', 'midnight', 'sentry'].includes(k)) {
      const x = s * .714;
      oval(arm + '-shield', ink, [x, y - .958, .72], [.458, .647, .169], 1, 'accent');
      ring(arm + '-rim', 'accent', [x, y - .958, .843], .339, [0, 0, 0], .049, gold);
      bead(arm + '-boss', accent, [x, y - .958, .863], .149);
    } else if (k === 'watch' || k === 'lookout' || k === 'hunter') {
      const [a, v, d] = palm;
      const length = k === 'lookout' ? .617 : .447;
      twig(arm + '-tube', steel, [a, v, d - .27], [a, v + .138, d + length], .227, .147, 'accent');
      ring(arm + '-lens', 'accent', [a, v + .138, d + length], .144, [0, 0, 0], .043, gold);
      bead(arm + '-light', glow, [a, v + .138, d + length], .107, 'eye');
      if (k === 'hunter') for (const d of sides) curve(arm + '-claw-' + d, steel, [[a, v, .567, .097],
        [a + .293 * d, v, .824, .068], [a + .183 * d, v, 1.34, .013]], ice);
    }
    if (troop) {
      const x = s * 1.13, h = k === 'mirage' ? 2.461 : 1.213;
      curve('escort-' + s, body, [[s * 1.424, h - .714, -.562, .018], [s * 1.067, h - .496, -.34, .134],
        [x, h - .219, -.041, .247], [x, h, .046, .167]], accent);
      oval('head-' + s, body, [x, h, .064], [.252, .236, .284]);
      for (const a of sides) {
        bead('eye-' + s + '-' + a, gold, [x + a * .109, h, .302], .046, 'eye');
        plume('ear-' + s + '-' + a, [x, h, -.066], [x + a * .217, h + .176, -.061],
          [x + a * .366, h + .378, -.143], .069, body, accent);
      }
      if (k === 'mirage') bead('spirit-' + s, accent, [x, h - .046, -.119], .392, 'glow');
    }
    if (k === 'shadow' || k === 'monarch' || k === 'heir') {
      const high = k === 'shadow';
      plume('wing-' + s + '-mantle', [0, y - .456, .084], [s * .779, y - (high ? .192 : .889), -.447],
        [s * 1.349, high ? y + .161 : .631, -.836], high ? .117 : .361, ink, body);
    }
  }
  if (k === 'gill' || k === 'twins' || k === 'lookout' || k === 'hunter') {
    const comb = k === 'gill' ? 7 : k === 'twins' ? 2 : 4;
    repeat(comb, i => {
      const t = i / (comb - 1) - .5;
      const x = .564 * t;
      if (k === 'twins') {
        curve('antler-' + i, gold, [[x, y + .251, z, .095], [x * 1.264, y + .554, z, .083],
          [x * 1.727, y + .891, z - .061, .007]], pearl);
      } else plume('crest-' + i, [x * .693, y + .317, z], [x, y + .543, z - .073],
        [x * 1.664, y + .886 - .617 * Math.abs(t), z - .287], .087, body, accent);
    });
  }
  if (k === 'shadow' || k === 'midnight' || k === 'builder' || k === 'monarch') {
    for (const s of sides) {
      const z = k === 'shadow' ? .486 : .397;
      repeat(3, i => curve('chest-' + s + '-' + i, i % 2 ? body : accent, [[s * .023, y - .553 - i * .164, z, .034],
        [s * .163, y - .506 - i * .168, z - .028, .047], [s * .319, y - .436 - i * .186, z - .183, .016]], steel));
      if (k === 'shadow') {
        curve('band-' + s, ink, [[s * .062, y + .124, .646, .044], [s * .279, y + .223, .514, .077],
          [s * .674, y + .496, -.171, .014]], accent);
      }
    }
  }
  if (royal) tiara(p, y + .312, .197, k === 'heir' ? .257 : .362, k === 'monarch' ? 7 : 5);
  if (k === 'builder' || k === 'bulwark' || k === 'marshal') {
    oval('helmet', steel, [0, y + .239, .203], [.49, .294, .466], 1, 'accent');
    if (k === 'builder') ring('goggles', 'accent', [0, y + .343, .594], .132, [0, 0, 0], .044, gold);
    else repeat(4, i => plume('crest-' + i, [0, y + .448, .458 - i * .127], [0, y + .719, .322 - .186 * i],
      [.107, y + .836 - i * .069, .124 - .202 * i], .098, ruby, accent));
  }
  if (k === 'watch') {
    curve('lure', body, [[0, y + .249, .211, .068], [.055, y + .834, .438, .049], [.039, y + .61, .878, .016]], gold);
    bead('lamp', gold, [.039, y + .61, .878], .131, 'eye');
  }
  if (k === 'high-tide' || k === 'monarch') {
    ring('torc', 'accent', [0, y - .466, .132], .334, [1.32, .052, 0], .073, gold);
    bead('stone', glow, [0, y - .579, .424], .117, 'eye');
  }
}

// Different sections of the undersea ensemble use a shared vocal pose.
// Musical instruments have real depth, separate strings and sound boards.
function choir(p) {
  const { body, accent, curve, twig, oval, eyes, bead, plume, ring } = p;
  const k = motif(p);
  const solo = ['solo', 'opera', 'lyre', 'baton'].includes(k);
  const dusk = k === 'dusk' || k === 'echoes', small = k === 'solo' || k === 'clay';
  const y = small ? 2.328 : k === 'opera' ? 2.82 : 2.646;
  const r = small ? .43 : .346, waist = y - .996;
  const face = '#f8d5bc', hair = k === 'crescent' ? '#953943' : dusk ? '#27294c' : k === 'lyre' ? '#ce9246' : accent;
  const tail = ['crescent', 'lyre', 'lagoon', 'clay'].includes(k) ? 1 : -1;
  flukes(p, waist, tail, small ? 3 : k === 'opera' ? 7 : dusk ? 4 : 5, solo ? 'silk' : 'short');
  p.sculpt('gown', [[0, waist - .18, .011, .427, .309], [0, waist + .26, .024, .228, .203],
    [0, y - .553, .052, .363, .256], [0, y - .367, .05, .304, .189],
    [0, y - .319, .073, .142]], body, { radial: 12, tip: accent });
  twig('neck', face, [0, y - .412, .077], [0, y - .25, .084], .117, .128);
  oval('hair', hair, [0, y + .086, -.079], [r + .099, r + .112, r + .12], 2);
  oval('face', face, [0, y, .117], [r, r + .023, r], 2);
  eyes(r * .416, y + .026, .121 + r * .882, small ? .106 : .082, dusk ? glow : '#4cbead');
  if (solo && k !== 'baton') oval('voice', ink, [0, y - .108, .104 + r], [.06, .061, .031], 0);
  else p.grin(.092, y - .109, .073 + r, .025);
  for (const s of sides) {
    const id = 'pincer-arm-' + s;
    const raised = k === 'opera' || k === 'solo' || (k === 'lyre' || k === 'crescent') && s < 0
      || ['baton', 'tide', 'lagoon'].includes(k) && s > 0;
    const inward = ['clay', 'scryer', 'snowdrop'].includes(k);
    const hand = [s * (raised ? .899 : inward ? .289 : .67), y - (raised ? .142 : .817), .547];
    curve(id, face, [[s * .24, y - .443, .038, .1], [s * .58, y - .635, .166, .081],
      [...hand, .059]], pearl);
    bead(id + '-hand', face, hand, .091, 'body');
    oval(id + '-cuff', body, [s * .377, y - .514, .087], [.141, .185, .165], 0);
    plume('fringe-' + s, [0, y + r, .201], [s * r * .57, y + r * .78, .366],
      [s * (r + .037), y - .048, .278], .158, hair, hair);
    const n = k === 'opera' || dusk ? 5 : k === 'clay' ? 2 : 3;
    repeat(n, i => {
      const scale = k === 'tide' ? 1.681 : dusk ? 1.433 : small ? .799 : 1.114;
      curve('hair-' + s + '-' + i, hair, [[s * .217, y + .259, -.068 - .045 * i, .126],
        [s * (r + .092 + .046 * i), y - .286, -.012 - .109 * i, .113],
        [s * (.369 + .115 * i), y - scale * .776, -.362 - i * .091, .083],
        [s * (.691 + .141 * i), y - scale + i * .047, -.296 - .116 * i, .016]], dusk ? body : accent);
    });
    bead('earring-' + s, gold, [s * r, y - .149, .217], .048);
    if (dusk || k === 'lagoon' || k === 'solo') repeat(3, i => {
      const b = k === 'lagoon' ? 1.048 : .736;
      plume('fin-' + s + '-' + i, [s * .21, y + .026, .073], [s * .477, y + .214 - .112 * i, -.041],
        [s * b, y + .472 - .212 * i, -.116], .092, body, accent);
    });
    if (k === 'lyre' && raised) {
      const [x, v, z] = hand;
      for (const d of sides) curve(id + '-frame-' + d, gold, [[x, v, z, .068],
        [x + d * .241, v + .174, z, .059], [x + d * .348, v + .566, z, .037]], pearl);
      twig(id + '-beam', gold, [x - .359, v + .526, z], [x + .359, v + .526, z], .047);
      repeat(5, i => twig(id + '-string-' + i, pearl, [x + (i - 2) * .081, v + .111, z],
        [x + (i - 2) * .122, v + .538, z], .009));
    }
    if (k === 'crescent' && raised) {
      curve(id + '-bow', gold, [[-1.224, 1.634, .476, .029], [-.892, y - .137, .536, .067],
        [-1.221, 3.416, .515, .029]], body);
      twig(id + '-string', pearl, [-1.224, 1.634, .476], [-1.221, 3.416, .515], .018);
    }
    if (['baton', 'tide', 'lagoon'].includes(k) && raised) {
      const x = k === 'baton' ? 1.355 : .98;
      twig(id + '-wand', gold, hand, [x, 3.212, .424], .062, k === 'baton' ? .009 : .038);
      if (k === 'tide') {
        for (const d of sides) plume(id + '-fan-' + d, hand, [.943 + d * .221, y + .213, .496],
          [.947 + d * .368, 3.383, .427], .132, body, accent);
      } else if (k === 'lagoon') {
        ring(id + '-disk', 'accent', [x, 3.286, .424], .244, [0, 0, 0], .039, gold);
        bead(id + '-crystal', accent, [x, 3.286, .424], .122, 'eye');
      }
    }
    if (solo) repeat(2, i => {
      const x = s * (1.049 + i * .224), v = y - .814 + .412 * i;
      oval('note-' + s + '-' + i, gold, [x, v, -.013], [.115, .077, .05], 0, 'eye');
      twig('stem-' + s + '-' + i, gold, [x + .089, v, -.014], [x + .092, v + .322, -.014], .023);
    });
    if (k === 'dusk') {
      ring('halo-' + s, 'glow', [s * .626, y - .407, -.677], .782, [0, 0, s * .23], .047, accent);
      plume('mantle-' + s, [0, y - .383, -.078], [s * .796, y - .892, -.371], [s * 1.321, .944, -.683], .314, body, ink);
    }
  }
  repeat(5, i => bead('collar-' + i, i === 2 ? accent : pearl,
    [(i - 2) * .084, y - .518 + Math.abs(i - 2) * .047, .324 - .02 * Math.abs(i - 2)], i === 2 ? .069 : .041));
  for (const s of sides) repeat(3, i => plume('drape-' + s + '-' + i,
    [s * .137, waist + .128, .131], [s * (.247 + i * .089), waist - .047, .204 - .061 * i],
    [s * (.378 + i * .149), waist - .326 + .071 * i, .164 - i * .101], .076, body, accent));
  if (k === 'scryer') {
    bead('mirror', accent, [0, waist + .313, .586], .297, 'glow');
    ring('astrolabe', 'accent', [0, waist + .313, .586], .361, [.821, .354, .15], .031, gold);
    bead('star', glow, [0, waist + .313, .586], .096, 'eye');
  }
  if (k === 'clay') {
    curve('amphora', '#b56845', [[0, waist - .15, .661, .152], [0, waist + .174, .661, .276],
      [0, waist + .396, .661, .118], [0, waist + .476, .661, .167]], pearl);
    ring('rim', 'accent', [0, waist + .476, .661], .161, [PI / 2, 0, 0], .037, gold);
  }
  if (k === 'snowdrop') {
    repeat(6, (i, a) => {
      const at = [.348 * sin(a), waist + .316 + .348 * cos(a), .677];
      twig('ice-' + i, glow, [0, waist + .316, .677], at, .064, .024, 'eye');
      bead('flake-' + i, ice, at, .072);
    });
    repeat(5, i => twig('icicle-' + i, ice, [(i - 2) * .113, y + .268, .091],
      [(i - 2) * .261, y + .886 - Math.abs(i - 2) * .125, -.044], .117, .007, 'accent'));
  }
  if (k === 'opera' || k === 'echoes' || k === 'tide') tiara(p, y + .349, .029, .264, k === 'opera' ? 7 : 5);
  if (k === 'echoes' || k === 'solo') repeat(3, i => ring('echo-' + i, 'glow',
    [0, y - .576 - i * .415, .274], .646 + .273 * i, [1.447, i * .172, 0], .031, glow));
}

// A sea dragon thrusts its head forward above a counterbalancing coil.
// Scales below follow points on the spine so their roots stay buried.
function leviathan(p) {
  const { body, accent, oval, twig, plume, curve, bead, ring, eyes, sculpt } = p;
  const k = motif(p);
  const compact = ['tortoise', 'magma', 'citadel', 'anchor'].includes(k);
  const dark = k === 'eclipse' || k === 'oracle';
  const y = compact ? 2.516 : k === 'brine' ? 2.378 : 2.741;
  const w = compact ? .621 : dark ? .45 : .532;
  const tail = compact
    ? [[-1.207, .929, -.156, .033], [-.854, .365, .424, .136], [.043, .288, .589, .218],
      [.84, .439, .13, .286], [.548, .931, -.408, .366], [-.267, 1.365, -.172, .414]]
    : [[1.187, 1.13, -.864, .064], [.923, .576, -.551, .119], [.314, .331, -.072, .164],
      [-.643, .529, .084, .269], [-.686, 1.168, -.232, .268], [.041, 1.493, -.077, .327]];
  sculpt('spine', [...tail, [.169, y - .763, .161, .342], [0, y - .197, .236, .378],
    [0, y, .44, .321]], body, { radial: 16, steps: 31, tip: accent, ventral: pearl, ventralAxis: [0, -.123, .958] });
  if (k === 'tortoise' || k === 'citadel') {
    oval('carapace', ink, [0, 1.721, -.433], [1.045, .847, .571], 2);
    repeat(11, (i, a) => oval('scute-' + i, i % 2 ? body : accent, [.869 * sin(a), 1.721 + .711 * cos(a), -.394],
      [.274, .244, .357], 0));
    if (k === 'citadel') repeat(5, i => {
      const x = (i - 2) * .424;
      p.box('turret-' + i, 'accent', [x, 2.438, -.611], [.274, 1.143 - .132 * Math.abs(i - 2), .34], [0, 0, 0], steel);
      twig('roof-' + i, gold, [x, 2.978 - .053 * Math.abs(i - 2), -.611],
        [x, 3.356 - .154 * Math.abs(i - 2), -.611], .232, .011);
    });
  }
  oval('skull', body, [0, y, .386], [w, .473, .532], 2);
  oval('nose', body, [0, y - .094, .867], [w * .762, .239, .39]);
  eyes(.566 * w, y + .096, .842, .127, k === 'magma' ? ruby : gold);
  if (k === 'brine' || k === 'coral' || k === 'glider') p.grin(.212, y - .113, 1.225, .064);
  else maw(p, 0, y - .213, 1.182, .724 * w, .179, compact ? 9 : 7);
  for (const s of sides) {
    bead('nostril-' + s, ink, [s * .114, y + .017, 1.172], .038, 'dark');
    curve('brow-' + s, accent, [[s * .094, y + .137, .888, .054], [s * .347, y + .205, .814, .089],
      [s * (w + .151), y + .467, .281, .019]], pearl);
    if (!compact) plume('fluke-' + s, [.934, .646, -.602], [1.096 + s * .158, 1.029, -.854],
      [1.111 + s * .379, 1.548, -1.063], .142, body, accent);
    if (k === 'brine' || k === 'anchor' || k === 'glider') {
      const n = k === 'glider' ? 7 : k === 'anchor' ? 3 : 4;
      repeat(n, i => {
        const id = 'wing-' + s + '-fin-' + i;
        const f = i / (n - 1), v = k === 'glider' ? 3.133 : 2.188;
        plume(id, [0, y - .768, .017], [s * .771, 2.049 - f * .588, -.16],
          [s * (1.499 - f * .326), v - f * 1.332, -.424 - .709 * f], n === 7 ? .149 : .217, body, accent);
      });
    }
    if (k === 'coral' || k === 'breakers' || k === 'cyclone' || k === 'aurora') {
      curve('antler-' + s, accent, [[s * .211, y + .196, .374, .124], [s * .549, y + .571, .176, .086],
        [s * .617, y + .924, -.128, .011]], ice);
      if (k === 'coral') repeat(4, i => {
        const tip = [s * (.942 - i * .078), y + .627 + i * .112, .246 - i * .127];
        twig('branch-' + s + '-' + i, accent, [s * .514, y + .457 + .083 * i, .184 - .043 * i], tip, .082, .034);
        bead('polyp-' + s + '-' + i, pearl, tip, .062, 'eye');
      });
      const n = k === 'aurora' ? 7 : k === 'breakers' ? 5 : 3;
      repeat(n, i => {
        const f = i / (n - 1);
        plume('wing-' + s + '-crest-' + i, [s * .241, y - .16, .153],
          [s * .773, y + .104 - .624 * f, -.155], [s * (1.332 - f * .274), y + .321 - f * 1.516, -.58],
          .17, body, k === 'aurora' ? spectrum[i] : accent);
      });
    }
    if (dark || k === 'lock' || k === 'magma') {
      curve('tusk-' + s, pearl, [[s * .23, y - .114, 1.229, .071],
        [s * .35, y - .421, 1.362, .061], [s * .358, y - .618, 1.214, .009]], gold);
      repeat(5, i => {
        const point = [s * (1.21 - i * .122), y + .612 - i * .311, -.418 - i * .157];
        plume('mane-' + s + '-' + i, [s * .234, y + .16 - .171 * i, .159],
          [s * .673, y + .314 - i * .235, -.151], point, .198, body, accent);
        if (k === 'magma') bead('ember-' + s + '-' + i, gold, point, .081, 'eye');
      });
    }
    if (k === 'tortoise') repeat(5, i => {
      const at = [s * (1.149 + .146 * sin(i * 2)), 1.291 + i * .428, .361 - .174 * i];
      bead('bubble-' + s + '-' + i, accent, at, .137 + i * .022, 'glow');
      bead('sheen-' + s + '-' + i, ice, [at[0] - .048, at[1] + .073, at[2] + .103], .039, 'eye');
    });
    if (k === 'breakers' || k === 'brine') repeat(2, i => curve('whisker-' + s + '-' + i, pearl,
      [[s * .131, y - .067, 1.116, .046], [s * .641, y - .442 + i * .228, 1.197, .031],
        [s * 1.221, y + .039 - i * .567, .729, .009]], accent));
    if (k === 'anchor') {
      curve('fluke-arm-' + s, steel, [[0, .819, .964, .061], [s * .366, .936, .953, .052],
        [s * .493, 1.236, .934, .009]], pearl);
    }
  }
  if (k === 'aurora' || k === 'coral' || k === 'glider' || k === 'brine') {
    for (const [i, [x, v, d, r]] of tail.entries()) {
      if (i === 0) continue;
      const s = i < 3 ? 1 : -1;
      const at = [x + s * .286, v + .413 + r, d - .212];
      plume('scale-' + i, [x, v, d], [x + s * .236, v + r, d - .128], at,
        .138, body, k === 'aurora' ? spectrum[i] : accent);
      if (k === 'coral') bead('bud-' + i, ice, at, .063, 'eye');
    }
    if (k === 'brine') repeat(5, i => bead('spray-' + i, accent,
      [-1.167 + .129 * sin(i), y + .103 + i * .189, -.416], .119 - i * .016, 'glow'));
  }
  if (k === 'magma' || k === 'anchor') {
    repeat(7, i => ring('link-' + i, 'accent', [k === 'anchor' ? 0 : .154 * sin(.847 * i), 1.146 + i * .129, .868 - i * .055],
      .113, [.078, i % 2 ? .968 : .172, 0], .034, k === 'anchor' ? steel : gold));
    if (k === 'anchor') twig('shank', steel, [0, .813, .96], [0, 1.527, .811], .077);
  } else if (k === 'lock') {
    ring('key', 'accent', [0, 1.801, .78], .302, [0, 0, 0], .064, gold);
    twig('shank', gold, [0, 1.53, .78], [0, .682, .78], .068);
    repeat(2, i => twig('bit-' + i, gold, [0, .731 + .197 * i, .78], [.216, .731 + .197 * i, .78], .048));
  } else if (dark) {
    ring('disk', 'accent', [0, y - .069, -.776], 1.253, [0, 0, 0], .047, accent);
    if (k === 'oracle') {
      oval('third-eye', gold, [0, y + .31, .751], [.13, .122, .064], 0, 'eye');
      bead('pupil', ink, [0, y + .311, .805], .059, 'dark');
    } else oval('eclipse', '#343145', [0, y - .069, -.778], [1.221, 1.221, .116], 2, 'glow');
  } else if (k === 'cyclone') repeat(3, i => ring('current-' + i, 'glow',
    [0, .994 + i * .322, .012], .95 + i * .234, [1.422, -.294 + .306 * i, .154], .036, glow));
  else if (k === 'tortoise' || k === 'citadel') tiara(p, y + .334, .259, .312, 5);
}

// Benthic species. The two cephalopods share a radial frame, but have
// different mantle lengths, suckers and terminal organs.
function tendrils(p) {
  const { body, accent, eyes, bead, curve, oval, twig, plume, sculpt, ring } = p;
  const k = motif(p);
  const octet = k === 'octet', vortex = k === 'whirlpool', arms = k === 'arms';
  const y = octet ? 2.006 : arms ? 1.348 : vortex ? 1.981 : 2.349;
  const n = octet || !vortex && !arms ? 8 : vortex ? 5 : 4;
  if (octet || vortex) {
    oval('mantle', body, [0, y + .133, -.112], [.669, .698, .629], 2);
    oval('face', body, [0, y, .26], [.648, .51, .381]);
    eyes(.267, y + .057, .603, .153, gold);
    ring('siphon', 'accent', [0, y - .138, .674], .149, [0, 0, 0], .069, accent);
    if (vortex) {
      repeat(4, i => ring('whirl-' + i, 'glow', [0, 1.002 + i * .257, -.004],
        .756 + i * .213, [1.481, .059 + i * .033, .141], .053, glow));
      curve('funnel', body, [[0, y + .437, -.043, .344], [.077, y + .878, -.102, .26],
        [.287, y + 1.206, -.362, .518]], accent);
      ring('rim', 'accent', [.287, y + 1.206, -.362], .52, [1.266, -.273, .217], .044, pearl);
    }
  } else {
    sculpt('mantle', [[0, y - .648, .028, .467], [0, y - .216, -.082, .659],
      [0, y + .267, -.031, .47], [-.154, y + .861, -.137, .041]], body, { radial: 16, tip: accent });
    eyes(.289, y - .083, .507, .123, arms ? glow : gold);
    maw(p, 0, y - .321, .608, .316, .182, 7);
    if (!arms) {
      for (const s of sides) repeat(3, i => twig('horn-' + s + '-' + i, accent,
        [s * .157, y + .207 - i * .161, .041], [s * (.596 + .176 * i), y + .817 - .311 * i, -.429], .162, .013));
    }
  }
  repeat(n, (i, a) => {
    const s = i % 2 ? 1 : -1;
    const d = Math.floor(i / 2);
    const x = arms ? s * (.79 + d * .434) : s * (.29 + d * .305);
    const z = 1.116 - d * .467;
    const v = octet ? .479 + .313 * d : vortex ? .919 : .371 + .15 * d;
    const base = [s * .211, y - .291, .21 - d * .141];
    const foot = [x, v, z];
    const end = [x + s * .187, v + (arms ? 1.61 + d * .633 : .157 + .154 * d), z - .138];
    const name = 'tentacle-' + i;
    const rows = vortex
      ? [[...base, .141], [.721 * sin(a + 1.737), 1.274, .72 * cos(a + 1.737), .123],
        [1.069 * sin(a + .729), .758, 1.069 * cos(a + .729), .088], [1.226 * sin(a), .441, 1.226 * cos(a), .021]]
      : [[...base, .154], [x * .716, y - .818, z * .49, .137], [...foot, .101], [...end, arms ? .131 : .037]];
    curve(name, body, rows, accent);
    if (arms) {
      curve(name + '-hook', steel, [[x, v + .197, z, .066], [x - s * .168, v + .481, z + .067, .052],
        [x - s * .236, v + .764, z - .071, .014]], accent);
      repeat(3, j => bead(name + '-scale-' + j, glow,
        [x + s * (.092 + j * .037), v + .645 + j * .298, z + .037 - j * .053], .055, 'eye'));
    }
    if (vortex) {
      bead(name + '-orb', glow, rows.at(-1).slice(0, 3), .127, 'eye');
    } else {
      repeat(3, j => {
        const t = (j + 1) / 4;
        bead(name + '-sucker-' + j, pearl, [x * (.716 + .284 * t), (y - .818) * (1 - t) + v * t,
          z * (.49 + .51 * t) + .103], .052);
      });
      if (arms) {
        oval(name + '-palm', accent, end, [.177, .195, .168], 0);
        for (const sign of sides) curve(name + '-claw-' + sign, accent, [[...end, .091],
          [end[0] - s * .091, end[1] + .247, end[2] + sign * .189, .082],
          [end[0] - .293 * s, end[1] + .439, end[2] + sign * .113, .012]], pearl);
      } else if (octet) {
        oval(name + '-bud', body, end, [.123, .131, .149], 0);
        for (const sign of sides) bead(name + '-eye-' + sign, gold,
          [end[0] + .052 * sign, end[1] + .021, end[2] + .135], .031, 'eye');
      }
    }
  });
  if (octet) for (const s of sides) plume('ear-' + s, [s * .217, y + .249, .086],
    [s * .526, y + .607, .077], [s * .663, y + 1.196, -.259], .207, body, accent);
}

function shark(p) {
  const { body, accent, eyes, bead, curve, oval, twig, plume, sculpt, ring } = p;
  const k = motif(p);
  const cave = k === 'cave', drake = k === 'drake';
  const y = cave ? 1.662 : 2.014;
  const w = cave ? .664 : drake ? .698 : .824;
  sculpt('keel', [[.931, .776, -.936, .112, .167], [.366, .847, -.791, .194],
    [-.112, 1.226, -.603, .434, .481], [0, y - .294, -.101, w, .687],
    [0, y, .576, w * .929, .647], [0, y - .021, 1.021, .439, .396], [0, y - .032, 1.297, .117, .128]],
  body, { radial: 18, steps: 23, tip: accent, ventral: pearl, ventralAxis: [0, -1, 0] });
  eyes(w * .592, y + .059, .939, .116, cave ? glow : ruby);
  oval('jaw-chin', body, [0, y - .528, .699], [w * .791, .239, .58], 2);
  maw(p, 0, y - .327, 1.168, w * .672, .253, drake ? 11 : 9);
  for (const s of sides) {
    const id = 'wing-' + s;
    curve('brow-' + s, body, [[s * .137, y + .112, 1.226, .092], [s * w * .647, y + .193, .957, .102],
      [s * (w + .234), y + .344, .248, .037]], accent);
    repeat(3, i => curve('gill-' + s + '-' + i, ink,
      [[s * w * .779, y + .193, .637 - i * .169, .029], [s * w * .962, y - .071, .553 - .169 * i, .043],
        [s * w * .838, y - .406, .494 - .151 * i, .022]], accent));
    plume('tail-' + s, [.648, .799, -.877], [1.034, .804 + s * .314, -1.058],
      [1.463, .936 + s * .816, -1.292], .228, body, accent);
    if (cave) {
      curve('column-' + s, '#433955', [[s * 1.231, .137, -.427, .294], [s * 1.184, 1.581, -.477, .235],
        [s * .734, 2.802, -.369, .356], [0, 3.134, -.148, .266]], ink);
      repeat(4, i => {
        const x = s * (.329 + i * .259);
        const v = 3.184 - .201 * i;
        twig('stalactite-' + s + '-' + i, steel, [x, v, -.308], [x, v - .537, -.191], .14, .009);
        bead('phosphor-' + s + '-' + i, glow, [s * 1.12, .716 + i * .306, -.221], .061, 'eye');
      });
    } else {
      const n = drake ? 6 : 3;
      repeat(n, i => {
        const f = i / (n - 1);
        const a = [s * .418, y - .209, .107 - .13 * f];
        const b = [s * (w + .309), y + .391 - .736 * f, -.127 - .131 * f];
        const c = [s * (1.453 - f * .319), y + (drake ? 1.236 : .572) - f * 1.649, -.63 - .541 * f];
        plume(id + '-web-' + i, a, b, c, drake ? .194 : .257, body, accent);
        twig(id + '-ray-' + i, steel, b, c, .051, .009, 'accent');
      });
      if (drake) {
        curve('antler-' + s, accent, [[s * .211, y + .332, .417, .13], [s * .409, y + .819, .22, .091],
          [s * .764, y + 1.382, -.264, .008]], pearl);
        twig('fang-' + s, pearl, [s * .302, y - .168, 1.26], [s * .47, y - .779, 1.316], .111, .009);
      }
    }
  }
  if (cave) {
    ring('pool', 'glow', [0, .306, .088], .933, [1.483, .054, .087], .068, glow);
  } else {
    curve('dorsal', body, [[0, y + .216, .11, .126, .386], [0, y + .683, -.134, .073, .219],
      [0, y + (drake ? 1.283 : 1.068), -.797, .012]], accent);
    repeat(4, i => plume('plate-' + i, [0, y + .158, .327 - .154 * i], [0, y + .359, .134 - .263 * i],
      [.134, y + .568 - .214 * i, -.304 - .251 * i], .117, steel, body));
  }
}

function mariner(p) {
  const { body, accent, eyes, bead, curve, oval, twig, plume, sculpt, ring } = p;
  const k = motif(p);
  if (['arms', 'octet', 'whirlpool', 'kraken'].includes(k)) return tendrils(p);
  if (k === 'cave' || k === 'drake' || k === 'reef-shark') return shark(p);
  const cat = k === 'panther', gladiator = k === 'emperor' || k === 'sea-lion', sleepy = k === 'drowsy';
  const y = cat ? 1.933 : sleepy ? 1.862 : gladiator ? 2.582 : 1.648;
  const w = k === 'emperor' ? .738 : cat ? .52 : sleepy ? .662 : .591;
  sculpt('torso', [[1.221, .977, -.949, .046], [.878, .514, -.84, .116], [.11, .709, -.754, .254],
    [0, y - .68, -.19, w, w * .822], [0, y - .326, .286, w * .744], [0, y, .476, .311]],
  body, { radial: 16, steps: 19, ventral: pearl, ventralAxis: [0, -.56, .81] });
  oval('face', body, [0, y, .543], [w, w * .824, .543], 2);
  if (sleepy) {
    for (const s of sides) curve('lid-' + s, ink, [[s * .123, y + .133, 1.084, .024],
      [s * .314, y + .076, 1.031, .029], [s * .45, y + .143, .937, .018]]);
  } else eyes(w * .479, y + .112, .994, .128, gold);
  if (cat || gladiator) maw(p, 0, y - .177, 1.054, w * .616, .176, 7);
  else p.grin(.238, y - .147, 1.037);
  for (const s of sides) {
    const id = 'pincer-foot-' + s;
    const base = s * .627;
    curve('leg-' + s, body, [[s * .324, y - .611, -.388, .263],
      [base, .738, -.117, .232], [base, .372, -.407, .156], [base, .19, -.143, .141]], accent);
    oval('foot-' + s, body, [base, .159, -.087], [.243, .133, .287]);
    const palm = [s * .961, gladiator ? 1.361 : .219, .594];
    curve(id, body, [[s * w * .62, y - .473, .162, .221],
      [s * .91, gladiator ? 1.752 : .84, .308, .179], [...palm, .136]], accent);
    oval(id + '-paw', body, palm, [.206, .141, .212]);
    repeat(3, i => twig(id + '-claw-' + i, pearl, [palm[0] + (i - 1) * .105, palm[1], .722],
      [palm[0] + (i - 1) * .139, palm[1] - .124, .996], .057, .008));
    if (cat) {
      twig('ear-' + s, body, [s * .331, y + .262, .392], [s * .547, y + .849, .247], .169, .012);
      repeat(3, i => curve('whisker-' + s + '-' + i, pearl, [[s * .171, y - .024, 1.114, .023],
        [s * .592, y + .089 - i * .118, 1.037, .016], [s * 1.008, y + .212 - i * .183, .839, .009]]));
      repeat(3, i => oval('spot-' + s + '-' + i, accent, [s * (.143 + .119 * i), y + .307, .829 - i * .066],
        [.07, .046, .057], 0));
    } else if (gladiator) {
      oval(id + '-pauldron', steel, [s * w, y - .617, .197], [.271, .306, .314], 1, 'accent');
      repeat(5, i => plume('frill-' + s + '-' + i, [s * .283, y + .184 - .111 * i, .14],
        [s * .722, y + .342 - i * .159, -.184], [s * (1.259 - i * .091), y + .693 - i * .373, -.603], .161, body, accent));
      if (k === 'emperor') {
        oval(id + '-guard', ink, [s * .948, 1.479, .908], [.413, .604, .163], 1);
        ring(id + '-disk', 'accent', [s * .948, 1.479, 1.024], .311, [0, 0, 0], .047, gold);
        bead(id + '-gem', ruby, [s * .948, 1.479, 1.054], .149);
      } else twig('tusk-' + s, pearl, [s * .294, y - .052, 1.11], [s * .417, y - .637, 1.299], .114, .009);
    } else if (sleepy) {
      repeat(3, i => plume('ear-' + s + '-' + i, [s * .247, y + .136, .266],
        [s * .674, y + .297 - .119 * i, .132], [s * .939, y + .521 - .267 * i, .033], .149, body, accent));
    } else {
      oval('bale-' + s, '#87513b', [s * .734, 1.394, -.358], [.389, .349, .561], 1);
      repeat(2, i => ring('strap-' + s + '-' + i, 'accent', [s * .734, 1.394, -.489 + i * .296],
        .349, [0, 0, 0], .037, gold));
    }
  }
  if (sleepy) {
    for (const s of sides) repeat(4, i => {
      const v = 1.741 - i * .154;
      const z = .263 - i * .324;
      plume('sail-' + s + '-' + i, [s * .171, v, z], [s * .577, v + .474, z - .19],
        [s * .898, v + .889, z - .328], .152, body, accent);
      twig('toe-' + s + '-' + i, pearl, [s * .627, .136, -.093],
        [s * .627 + .102 * (i - 1.5), .074, .296], .054, .007);
    });
  }
  if (sleepy) repeat(3, i => bead('bubble-' + i, glow, [.593 + i * .238, y + .334 + i * .267, .756 - i * .173],
    .079 + .036 * i, 'glow'));
  else if (gladiator) tiara(p, y + .314, .419, .311, k === 'emperor' ? 7 : 3);
  else if (cat) bead('nose', ink, [0, y - .033, 1.115], .104, 'dark');
  else {
    p.box('seat', 'accent', [0, 1.478, -.473], [1.252, .213, .866], [0, 0, 0], steel);
    oval('driver', teal, [0, 1.961, -.447], [.294, .464, .319]);
    oval('hood', steel, [0, 2.391, -.448], [.328, .343, .33]);
    oval('visor', ink, [0, 2.332, -.21], [.276, .19, .138], 0);
    for (const s of sides) {
      bead('driver-eye-' + s, glow, [s * .118, 2.358, -.084], .054, 'eye');
      curve('guide-' + s, body, [[s * .166, 2.118, -.483, .123], [s * .393, 2.02, -.237, .094],
        [s * .416, 1.853, .074, .077]], steel);
      twig('ice-' + s, glow, [s * .183, 2.529, -.48], [s * .45, 2.997, -.68], .091, .011, 'accent');
    }
  }
}

function mounted(p) {
  const { body, accent, curve, plume, bead, oval, twig, ring, eyes } = p;
  const k = motif(p), storm = k === 'storm', patrol = k === 'patrol';
  flukes(p, 1.519, storm ? -1 : 1, storm ? 5 : 3, patrol ? 'broad' : 'short');
  curve('neck', body, [[-.127, 1.121, .028, .331], [0, 1.466, .234, .371],
    [0, 1.792, .647, .242]], accent);
  oval('mount', body, [0, 1.816, .728], [.476, .417, .467], 2);
  eyes(.242, 1.876, 1.117, .119, gold);
  if (storm) maw(p, 0, 1.664, 1.198, .319, .163, 7);
  else p.grin(.23, 1.72, 1.164);
  oval('saddle', ink, [0, 1.649, -.246], [.538, .208, .42]);
  curve('rider', teal, [[0, 1.707, -.279, .236], [0, 2.017, -.242, .263],
    [0, 2.366, -.228, .348], [0, 2.469, -.228, .166]], accent);
  oval('head', ink, [0, 2.731, -.182], [.342, .369, .346]);
  oval('helm', steel, [0, 2.909, -.191], [.404, .244, .415], 1, 'accent');
  for (const s of sides) {
    const id = 'pincer-rider-' + s;
    bead('eye-' + s, accent, [s * .12, 2.737, .144], .067, 'eye');
    curve('leg-' + s, body, [[s * .194, 1.796, -.226, .119],
      [s * .571, 1.683, -.169, .137], [s * .581, 1.173, .107, .099]], ink);
    oval('boot-' + s, ink, [s * .581, 1.162, .173], [.138, .122, .206], 0);
    const hand = [s * .789, 2.127 + .151 * s, .193];
    curve(id, body, [[s * .202, 2.322, -.225, .119], [s * .537, 2.192, -.136, .092], [...hand, .082]], steel);
    bead(id + '-palm', steel, hand, .113);
    const n = storm ? 6 : patrol ? 3 : 4;
    repeat(n, i => {
      const f = i / (n - 1);
      plume('wing-' + s + '-sail-' + i, [s * .182, 1.588, .057], [s * .773, 1.773 - f * .321, -.357],
        [s * (1.442 - f * .114), storm ? 2.572 - f * 1.683 : 1.945 - f * .78, -.736 - f * .198], .189, body, accent);
    });
    if (patrol) {
      twig(id + '-shaft', steel, [s * .686, 1.437, .238], [s * .982, 3.16, .112], .044, .031, 'accent');
      twig(id + '-tip', gold, [s * .969, 3.063, .103], [s * 1.091, 3.563, .027], .128, .008);
    } else if (storm) {
      twig('horn-' + s, pearl, [s * .246, 2.079, .751], [s * .602, 2.529, .439], .124, .013);
      ring(id + '-orb', 'accent', [s * .868, hand[1] + .083, .229], .228, [0, 0, 0], .035, gold);
      bead(id + '-star', glow, [s * .868, hand[1] + .083, .229], .131, 'eye');
    } else {
      curve('strap-' + s, gold, [[s * .361, 1.732, 1.008, .031],
        [s * .799, 1.599, .44, .026], [...hand, .027]]);
      oval('pouch-' + s, '#915338', [s * .66, 1.251, -.093], [.236, .281, .247], 0);
    }
  }
  for (const s of sides) {
    oval('visor-' + s, steel, [s * .258, 2.731, -.024], [.103, .177, .094], 0, 'accent');
    oval('pincer-rider-' + s + '-pauldron', accent, [s * .318, 2.279, -.164], [.159, .147, .186], 0);
    if (patrol) plume('pincer-rider-' + s + '-silk', [s * .969, 3.084, .107],
      [s * 1.161, 2.981, .064], [s * 1.458, 2.834, -.172], .093, ruby, accent);
  }
  if (storm) tiara(p, 3.031, -.17, .244, 5);
  else repeat(4, i => plume('plume-' + i, [0, 3.009, .097 - .126 * i],
    [.026, 3.326, -.099 - .139 * i], [.211, 3.558 - i * .061, -.338 - .116 * i], .115, body, accent));
}

export const trenchBuilders = {
  'trench9-guard': guard,
  'trench9-choir': choir,
  'trench9-serpent': leviathan,
  'trench9-deep': mariner,
  'trench9-mounted': mounted
};
