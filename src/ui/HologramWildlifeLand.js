// Each builder works in the same board-local space as the wildlife palette.
// All paired appendages use the side suffixes recognized by the pose rig.
const { sin, cos, PI } = Math;
const sides = [-1, 1];
const front = [0, 0, 0], sagittal = [0, 0, 1];
const ink = '#21233b', cream = '#fff1d6', gold = '#fdb942', rose = '#ec8893', fern = '#529964';
function orbit(n, draw) {
  for (let i = 0; i < n; i++) draw(2 * PI * i / n, i);
}

function ceramics({ anatomy: k, body, accent, curve, oval, ring, twig, box, bead }) {
  const [waist, rim, height, foot] = {
    dice: [.81, .64, 1.99, .48], vortex: [.69, 1.07, 2.17, .28], incense: [.95, .39, 1.85, .47],
    'plastic-clay': [.85, .63, 2.44, .41], circuits: [.8, .72, 2.33, .75],
    inverted: [.91, .35, 2.06, .85], portal: [.75, .46, 2.12, .36], treasure: [.96, .73, 1.78, .59],
    'double-clay': [.84, .48, 2.17, .56], 'sealed-urn': [.88, .61, 2.65, .3], tea: [1.01, .53, 1.86, .49]
  }[k];
  // The base, glaze, rim, and recessed opening follow a single lathed profile.
  const h = height * .51;
  curve('glaze', body, [[0, .15, 0, foot], [0, .37, 0, foot * .94], [0, h, 0, waist],
    [0, height * .79, 0, (rim + waist) * .48], [0, height, 0, rim * .9]], accent, [1, 0, 0], 24);
  for (const [id, y, r] of [['mouth', height, rim], ['foot', .21, foot]]) {
    ring(id, 'accent', [0, y, 0], r, undefined, .081, accent);
  }
  oval('hollow', ink, [0, height, 0], [rim, .052, rim]);
  if (k === 'dice') {
    box('die', 'body', [0, 2.43, 0], [.94, .94, .94], front, cream);
    for (const s of sides) for (const t of sides) {
      bead('pip-' + s + '-' + t, ink, [s * .24, 2.43 + t * .24, .457], .093);
      bead('pip-side-' + s + '-' + t, ink, [s * .45, 2.43 + t * .24, t * .23], .093);
    }
    bead('ace', body, [0, 2.889, 0], .141);
    bead('spot', ink, [0, 2.43, .471], .088);
  } else if (k === 'portal' || k === 'vortex') {
    const space = k === 'portal';
    oval('singularity', ink, [0, h, waist], [.399, .398, .116]);
    ring('gateway', 'accent', [0, h, waist], .397, front, .066, accent);
    orbit(space ? 3 : 1, (a, i) => {
      const rows = [];
      for (let j = 0; j < 17; j++) {
        const q = a + j * .53, r = .06 + j * (space ? .048 : .067);
        rows.push([sin(q) * r, height + .04 * j, cos(q) * r, .022 + .003 * j]);
      }
      curve('eddy-' + i, accent, rows, cream, sagittal, 6, 'eye');
      bead('debris-' + i, accent, rows[16].slice(0, 3), .122);
    });
  } else if (k === 'incense' || k === 'tea') {
    if (k === 'tea') {
      ring('handle', 'body', [-.89, 1.09, 0], .49, front, .101, body);
      curve('spout', body, [[.67, .83, 0, .29], [1.12, 1.09, 0, .21], [1.38, 1.83, 0, .149]], accent, sagittal, 12);
    }
    oval('cap', body, [0, height + .059, 0], [rim, .17, rim]);
    bead('stopper', accent, [0, height + .19, 0], .148);
    orbit(k === 'tea' ? 2 : 4, (a, i) => {
      const x = cos(a) * .26, z = sin(a) * .29;
      curve('mist-' + i, cream, [[x, height + .086, z, .026], [x + .22, 2.42, z, .09],
        [x - .16, 2.92, z * 1.6, .062], [x + .23, 3.31, z, .015]], accent, sagittal, 8, 'glow');
    });
  } else if (k === 'treasure') {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .32;
      for (let j = 0; j < [3, 6, 4, 2][i]; j++) {
        const y = height + j * .136;
        twig('coin-' + i + '-' + j, j % 2 ? gold : accent, [x, y, .05], [x, y + .12, .05], .181);
      }
    }
  } else if (k === 'circuits' || k === 'sealed-urn') {
    orbit(10, (a, i) => {
      const stripe = [[.71, .51], [1, h], [.9, height * .79], [rim / waist, height]]
        .map(([r, y]) => [cos(a) * r * waist, y, sin(a) * r * waist, .043]);
      curve('seal-' + i, accent, stripe, cream, sagittal, 6, 'accent');
    });
    bead('crystal', accent, [0, height + .18, 0], rim * .67, 'eye');
  } else {
    const twin = k === 'double-clay', reverse = k === 'inverted';
    for (const x of twin ? [-.37, .37] : [0]) {
      oval('mask-' + x, ink, [x, h, waist * .92], [twin ? .289 : .495, .355, .197]);
      for (let j = -2; j <= 2; j++) {
        const dx = j * (twin ? .098 : .165), y = h + (reverse ? -1 : 1) * (.26 - j * j * .036);
        twig('peg-' + x + '-' + j, cream, [x + dx, y, waist + .024], [x + dx, h, waist + .14], twin ? .051 : .087, .026);
      }
    }
    if (reverse) {
      for (const s of sides) ring('loop-' + s, 'body', [s * .782, 1.14, 0], .374, front, .108, body);
    } else orbit(twin ? 8 : 6, (a, i) => bead('crest-' + i, accent, [rim * sin(a), height + .092, rim * cos(a)], .095));
  }
}

function arachnids({ anatomy: k, body, accent, oval, bead, box, curve, twig, eyes, ring }) {
  const [breadth, height, span, reach] = {
    brood: [.76, 1.63, 1.42, .97], fork: [.49, 1.75, 1.23, 1.12], spiderling: [.56, 1.49, 1.06, .74],
    widow: [.59, 1.98, 1.51, .96], burrow: [.72, 1.45, 1.53, 1.27], scout: [.55, 1.61, 1.31, .87],
    hypnotic: [.7, 1.87, 1.34, 1.16], bricks: [.67, 1.7, 1.24, .94], optic: [.48, 1.66, 1.43, 1.06],
    thrusters: [.51, 1.72, 1.22, 1.21], clockwork: [.66, 1.79, 1.36, 1], crawler: [.78, 1.52, 1.54, 1.14]
  }[k];
  const mech = ['clockwork', 'thrusters', 'crawler'].includes(k);
  const baby = k === 'spiderling';
  const y = height - .43;
  if (k === 'bricks') {
    box('thorax', 'body', [0, height, -.346], [1.34, 1.16, 1.23], front, body);
    for (const s of sides) for (const t of sides) {
      twig('stud-' + s + '-' + t, accent, [s * .35, 2.26, -.34 + t * .34], [s * .35, 2.45, -.34 + t * .34], .187);
    }
  } else if (k === 'fork') {
    for (const s of sides) oval('abdomen-' + s, body, [s * .38, height, -.35], [breadth, .67, .655], 2);
  } else oval('abdomen', body, [0, height, -.41], [breadth, breadth * 1.13, .826], 2);
  oval('face', body, [0, y, .464], [baby ? .674 : .548, .461, .48], 2);
  eyes(baby ? .265 : .211, y + .086, .847, baby ? .227 : .155, accent);
  for (const s of sides) {
    curve('pincer-fang-' + s, ink, [[s * .303, y - .131, .742, .122], [s * .264, y - .28, 1, .106],
      [s * .105, y - .43, 1.1, .013]], cream);
    for (let i = 0; i < 4; i++) {
      const id = s + '-' + i, z = (i - 1.5) * reach * .54;
      const peak = y + .58 - Math.abs(z) * .39;
      const joint = [s * (span - .208), peak, z];
      const leg = [[s * .292, y, z * .54, mech ? .134 : .084], [...joint, mech ? .12 : .064],
        [s * (span - Math.abs(z) * .111), .16, z * 1.3, mech ? .051 : .012]];
      curve('leg-' + id, body, leg, accent, sagittal, 8);
      if (mech || k === 'burrow') bead('hinge-' + id, accent, joint, mech ? .137 : .085);
      if (k === 'brood') bead('egg-' + id, accent, [s * (.28 + sin(i) * .26), height + .624, -.873 + i * .246], .142);
    }
    if (k === 'scout' || k === 'optic') {
      const stem = [s * (k === 'scout' ? .561 : .272), height + .772, .499];
      twig('stalk-' + s, body, [s * .221, y, .5], stem, .058);
      bead('lens-' + s, accent, stem, .15, 'eye');
    }
    if (k === 'widow') twig('hourglass-' + s, accent, [0, height + .44 + s * .24, .246], [0, height + .44, .246], .179, .035);
    if (k === 'clockwork' || k === 'hypnotic') {
      ring('winder-' + s, 'accent', [s * .296, height + .91, -.23], .305, front, .058, accent);
    }
    if (k === 'crawler' || k === 'thrusters') {
      const x = s * (k === 'crawler' ? .386 : .613);
      const a = [x, height + .499, -.817], b = [x, height + .75, .208];
      twig('pod-' + s, ink, a, b, .255, .19);
      bead('signal-' + s, accent, b, .153, 'eye');
    }
  }
}

function scarabs({ anatomy: k, body, accent, oval, bead, curve, plume, eyes, ring, box, twig }) {
  // The elytra open around the central seam. The two upper horns occupy
  // different elevation planes on crossed mandibles so they can overlap.
  const [r, spread, rise, hook, points] = {
    dew: [.49, .58, .313, .161, 1], marrow: [.52, .681, .32, .5, 0],
    chrome: [.477, .562, .271, .65, 1], 'four-stars': [.54, .675, .293, .66, 2],
    inferno: [.442, .493, .816, .61, 2], 'oak-stag': [.477, .464, .933, .156, 3],
    'acorn-stag': [.463, .411, .618, .087, 2], sabre: [.402, .431, 1.029, .768, 0],
    trident: [.446, .513, .761, .394, 1], reversal: [.443, .578, .628, .701, 0],
    javelin: [.497, .457, .49, .512, 1], scissors: [.432, .532, .929, -.5, 0],
    bombardier: [.412, .587, .434, .781, 1], keyhole: [.392, .514, .721, .352, 2],
    alloy: [.449, .432, .842, .864, 3]
  }[k];
  const spotted = ['dew', 'marrow', 'chrome', 'four-stars'].includes(k);
  const central = ['javelin', 'trident', 'alloy'].includes(k);
  const y = spotted ? 2.365 : 2.183;
  oval('abdomen', ink, [0, 1.371, -.132], [.538, .978, .457], 2);
  oval('head', ink, [0, y, .04], [.528, .383, .387], 2);
  eyes(.238, y, .348, .106, accent);
  for (const s of sides) {
    const x = s * spread;
    const wing = 'wing-' + s;
    const tint = k === 'reversal' && s > 0 ? accent : body;
    curve(wing + '-cover', tint, [[s * .211, y - .183, .219, .173, .119], [x, 1.556, .25, r, .333],
      [x * .85, .821, .181, r * .89, .297], [x * .48, .472, .033, .086, .069]], tint, [1, 0, 0], 14);
    plume(wing + '-lining', [s * .29, 1.94, .05], [s * .957, 1.461, -.138],
      [s * (spotted ? 1.09 : 1.47), .67, -.329], .208, ink, accent);
    if (spotted) {
      curve('antenna-' + s, ink, [[s * .212, y + .142, 0, .044], [s * .359, y + .38, 0, .028],
        [s * hook, y + .33 + rise, .08, .026]]);
      bead('bulb-' + s, accent, [s * hook, y + .33 + rise, .08], .088);
      if (k === 'chrome') {
        ring(wing + '-mirror', 'accent', [x, 1.361, .552], .31, front, .044, cream);
        oval(wing + '-glass', accent, [x, 1.361, .552], [.3, .3, .086], 1, 'eye');
      } else if (k === 'marrow') {
        oval(wing + '-skull', cream, [x, 1.39, .542], [.328, .263, .096]);
        box(wing + '-teeth', 'body', [x, 1.113, .511], [.316, .267, .116], front, cream);
        for (const t of sides) bead(wing + '-socket-' + t, ink, [x + t * .114, 1.364, .629], .071);
      } else if (k === 'dew') {
        for (const t of sides) plume(wing + '-leaf-' + t, [x, 1, .56], [x + t * .19, 1.416, .667],
          [x + t * .237, 1.659, .578], .143, fern, accent);
        bead(wing + '-drop', accent, [x, 1.147, .597], .123);
      } else {
        for (const t of sides) orbit(5, (a, i) => {
          const center = [x, 1.37 + t * .304, .567];
          twig(wing + '-star-' + t + '-' + i, gold, center, [x + .251 * sin(a), center[1] + .251 * cos(a), .58], .114, .015);
        });
      }
    } else {
      const key = 'pincer-horn-' + s, top = y + .245 + rise;
      const offset = k === 'scissors' ? .1 + s * .097 : .13;
      curve(key, body, [[s * .284, y + .189, offset, .139], [s * .502, top - .371, offset, .121],
        [s * hook, top, offset + .138, .009]], accent, sagittal, 10, 'accent');
      for (let i = 0; i < points; i++) {
        const h = y + .304 + i * .168;
        twig(key + '-spur-' + i, accent, [s * .413, h, offset], [s * .209, h + .132, offset + .077], .077, .007);
      }
      if (k === 'keyhole') {
        ring(wing + '-bow', 'accent', [x, 1.616, .577], .153, front, .043, gold);
        box(wing + '-bit', 'accent', [x, 1.137, .559], [.102, .746, .093], front, gold);
      } else if (k === 'inferno' || k === 'oak-stag') {
        for (let j = 0; j < 3; j++) plume(wing + '-tuft-' + j, [x, 1.42 - j * .24, .532],
          [x * 1.41, 1.7 - j * .248, .55], [x * 1.72, 1.972 - j * .285, .434], .112, accent, cream);
      } else if (k === 'bombardier' || k === 'alloy') {
        for (let j = 0; j < 3; j++) box(wing + '-plate-' + j, 'accent', [x, .968 + j * .314, .528],
          [.543, .093, .106], [0, 0, s * .234], accent);
      } else {
        plume(wing + '-stripe', [x * .67, .693, .423], [x, 1.319, .59], [x * .746, 1.872, .505],
          k === 'reversal' ? .199 : .092, k === 'reversal' && s > 0 ? body : accent, cream);
      }
    }
    for (let j = 0; j < 3; j++) {
      const h = 1.664 - j * .538;
      curve('leg-' + s + '-' + j, ink, [[s * .346, h, -.067, .068],
        [s * (1.019 - j * .053), h + .321, -.024, .049], [s * (1.293 - j * .172), h - .375, .219, .017]], body);
    }
  }
  if (central) curve('crest', body, [[0, y + .138, .297, .163], [0, 2.836, .554, .117],
    [0, k === 'javelin' ? 3.618 : 3.288, .863, .01]], accent, [1, 0, 0], 12);
}

function moths({ anatomy: k, body, accent, plume, bead, curve, oval, eyes, ring, twig }) {
  // Fan-shaped and tapered lobes are attached at the same shoulder. The
  // markings follow their individual lobe's depth and move with it.
  const [lobes, upper, lower, width, tip, spots] = {
    dunes: [5, 3.03, .82, 1.45, .305, 2], swallowtail: [6, 3.34, .38, 1.49, .236, 3],
    thorns: [7, 3.24, .67, 1.47, .173, 4], titan: [4, 3.48, .74, 1.43, .431, 1],
    monarch: [6, 3.17, .878, 1.41, .298, 6], gossamer: [5, 3.019, .57, 1.29, .356, 1],
    owlwing: [4, 2.942, .88, 1.42, .446, 2], reedwing: [3, 3.39, .83, 1.22, .321, 0],
    rosewing: [7, 3.15, 1.021, 1.33, .331, 5], amberwing: [4, 3.271, .91, 1.48, .32, 4]
  }[k];
  const fur = k === 'gossamer';
  const rootY = 2.229;
  curve('thorax', body, [[0, .691, -.217, .05], [0, 1.35, -.041, fur ? .36 : .21],
    [0, 1.734, -.08, .179], [0, 2.182, -.081, .266], [0, 2.457, .033, .17]], accent, [1, 0, 0], 12);
  oval('head', body, [0, 2.548, .071], [.298, .275, .269], 2);
  eyes(.148, 2.572, .25, .122, accent);
  for (const s of sides) {
    const id = 'wing-' + s + '-';
    curve('antenna-' + s, body, [[s * .104, 2.701, 0, .037], [s * .217, 3.02, .063, .026],
      [s * .496, 3.143, .041, .021]], accent);
    bead('tip-' + s, accent, [s * .496, 3.143, .041], .068);
    for (let i = 0; i < lobes; i++) {
      const t = i / (lobes - 1), h = upper + (lower - upper) * t;
      const extent = width - t * .457 + .17 * sin(t * PI);
      const base = [s * .124, rootY, -.159], mid = [s * extent * .674, h * .856 + rootY * .144, -.144 + t * .22];
      const end = [s * extent, h, -.416 + t * .29];
      plume(id + 'lobe-' + i, base, mid, end, tip, body, k === 'monarch' ? ink : accent);
      plume(id + 'field-' + i, [s * .214, rootY, -.049], [mid[0], mid[1], mid[2] + .081],
        [end[0] * .893, h * .958, end[2] + .156], tip * .629, accent, k === 'owlwing' ? body : accent);
      if (i < spots && k !== 'owlwing') bead(id + 'spot-' + i, i % 2 ? cream : ink,
        [mid[0], mid[1], mid[2] + .123], .062);
      if (k === 'thorns') twig(id + 'spur-' + i, body, mid, [end[0] + s * .089, h + .17, end[2]], .056, .003);
    }
    if (k === 'owlwing' || k === 'titan') {
      for (const t of sides) {
        const point = [s * (t > 0 ? .923 : .68), 1.97 + t * .47, .134];
        bead(id + 'pupil-' + t, ink, point, t > 0 ? .22 : .151);
        bead(id + 'glint-' + t, cream, [point[0] + .07, point[1] + .074, .297], .049, 'eye');
        ring(id + 'rim-' + t, 'accent', point, t > 0 ? .23 : .16, front, .046, gold);
      }
    }
    if (k === 'swallowtail' || k === 'reedwing') plume(id + 'tail', [s * .382, 1.899, 0],
      [s * .677, .852, .229], [s * 1.068, .209, .058], .16, accent, body);
    for (let j = 0; j < 3; j++) curve('leg-' + s + '-' + j, ink, [[s * .129, 2.23 - j * .289, .04, .04],
      [s * .29, 2.23 - j * .289, .363, .028], [s * .424, 2.089 - j * .318, .491, .019]], accent);
  }
}

// The small mammals share a seated skeleton. Their proportions are set from
// the ground up so the paws keep contact when the head or chest changes size.
function seated(p, hips, height, cheeks, head, reach, scarf, lifted = 0) {
  const { body, accent, oval, curve, eyes, bead, twig } = p;
  const face = height + head * .585;
  const nose = .336 + cheeks * .827;
  const inner = hips * .77;
  curve('chest', body, [[0, .326, -.184, hips * .633], [0, .647, -.158, hips, hips * 1.115],
    [0, height * .712, .017, inner, hips * .857], [0, height, .223, hips * .653]],
  body, [1, 0, 0], 16);
  oval('bib', scarf, [0, height * .68, hips * .573], [hips * .611, height * .41, hips * .323]);
  oval('head', body, [0, face, .336], [cheeks, head, cheeks * .827], 2);
  eyes(cheeks * .413, face + head * .051, nose - cheeks * .103, cheeks * .196, accent);
  for (const s of sides) {
    const at = s * (hips - .067);
    oval('haunch-' + s, body, [at, .529, -.098], [hips * .529, .439, hips * .71]);
    oval('foot-' + s, scarf, [s * (hips + .077), .28, .224], [hips * .477, .164, hips * .672]);
    const raised = s === lifted;
    const paw = raised ? [at * 1.579, height + .362, reach * .822] : [s * hips * .448, .31, reach];
    const key = raised ? 'pincer-wave-' + s : 'paw-' + s;
    curve(key + '-wrist', body, [[at * .765, height * .876, .23, hips * .38],
      [raised ? at * 1.638 : at * .771, raised ? height * .77 : .835, reach * .655, hips * .361],
      [...paw, hips * .31]], body);
    oval(key + '-mitt', scarf, paw, [hips * .391, hips * .373, hips * .491]);
    for (let j = -1; j <= 1; j++) {
      bead(key + '-pad-' + j, rose, [paw[0] + j * hips * .186,
        paw[1] + (raised ? .106 : -.034), paw[2] + hips * (.449 - Math.abs(j) * .046)], hips * .071);
    }
    const x = cheeks * .141;
    oval('muzzle-' + s, scarf, [s * x, face - head * .322, nose - .035], [x * 1.467, head * .222, .113]);
    if (!raised) twig('toe-' + s, scarf, [at, .247, .436], [at, .211, .526], .091, .032);
  }
  oval('nose', ink, [0, face - head * .227, nose + .067], [.088, .059, .062], 0);
  return { face, nose, top: face + head };
}

function windUp({ ring, twig, accent, box }, mount, up) {
  const origin = [mount * .18, .979, -.128], tip = [mount, up, -.219];
  twig('axle', accent, origin, tip, .076);
  box('clockwork-block', 'accent', tip, [.169, .376, .154], front, accent);
  for (const s of sides) ring('clockwork-loop-' + s, 'accent', [mount, up + s * .23, -.203],
    .213, front, .056, gold);
}

function kittens(p) {
  const { anatomy: k, body, accent, curve, plume, oval, twig, ring, box, bead } = p;
  const [hips, h, cheeks, depth, ear, angle, tails, curl, lift] = {
    omen: [.489, 1.764, .682, .563, .601, .703, 1, 3.224, 0],
    onyx: [.469, 1.571, .573, .571, .54, .893, 1, 1.862, 1],
    amethyst: [.523, 1.386, .687, .582, .597, .779, 1, 2.387, 0],
    padlock: [.57, 1.689, .614, .603, .355, .746, 1, 2.146, 0],
    timekeeper: [.488, 1.731, .647, .619, .326, .793, 1, 2.493, -1],
    'white-tail': [.548, 1.578, .597, .519, .518, .615, 1, 2.881, 0],
    lucky: [.624, 1.542, .798, .738, .324, .683, 1, 1.216, 1],
    'nine-tails': [.391, 1.434, .634, .519, .577, .783, 9, 2.862, 0],
    calico: [.517, 1.547, .79, .682, .421, .744, 1, 1.587, 0],
    kitten: [.583, 1.439, .894, .733, .229, .678, 1, 1.716, 0],
    catnip: [.513, 1.563, .653, .622, .412, .583, 1, 2.137, 0]
  }[k];
  const { top, face, nose } = seated(p, hips, h, cheeks, depth, .717, cream, lift);
  for (const s of sides) {
    const x = cheeks * .53;
    const tip = [s * angle, top + ear, .197];
    const fur = k === 'calico' && s > 0 ? ink : body;
    curve('ear-' + s, fur, [[s * x, top - .302, .303, .313, .192],
      [s * (x + angle) / 2, top + ear * .25, .319, .207, .116], [...tip, .024, .02]], fur);
    plume('ear-inner-' + s, [s * x, top - .233, .502], [s * (x + angle) / 2, top + ear * .142, .454],
      [s * angle, top + ear * .837, .262], .103, rose, accent);
    for (let j = -1; j <= 1; j++) {
      const from = [s * cheeks * .261, face - .162 + .046 * j, nose + .012];
      const to = [s * (cheeks + .297), face - .191 + j * .159, nose - .153];
      twig('whisker-' + s + '-' + j, k === 'lucky' ? ink : cream, from, to, .016, .004);
    }
  }
  for (let i = 0; i < tails; i++) {
    const a = tails > 1 ? (i - 4) * .336 : (lift > 0 ? -1 : 1);
    const x = tails > 1 ? 1.34 * sin(a) : a * 1.029;
    const cap = tails > 1 ? .94 + 2.43 * cos(a) : curl;
    const width = tails > 1 ? .113 : k === 'white-tail' ? .237 : .141;
    const tail = k === 'white-tail' ? cream : body;
    const rows = [[0, .588, -.417, .118], [x * .712, .72 + Math.abs(a) * .174, -.778, .107],
      [x, cap * .838, -.621, width], [x * .934, cap, -.346, width * .688]];
    curve('tail-' + i, tail, rows, accent, sagittal, 10);
    bead('tuft-' + i, accent, rows[3].slice(0, 3), width * .708);
  }
  const pendant = [0, h - .237, hips * .977];
  if (k === 'padlock') {
    ring('buckle', 'accent', pendant, .152, front, .043, gold);
    box('padlock', 'accent', [0, h - .408, pendant[2]], [.412, .314, .183], front, gold);
    bead('keyhole', ink, [0, h - .407, pendant[2] + .079], .064);
  } else if (k === 'timekeeper') {
    const [x, y] = pendant, z = .694;
    ring('watch-case', 'accent', [x, y, z], .279, front, .043, gold);
    oval('dial', cream, [x, y, z], [.284, .28, .055]);
    for (const s of sides) twig('hand-clock-' + s, ink, [x, y, z + .053], [x + s * .16, y + .117, z + .044], .024);
  } else if (k === 'amethyst' || k === 'onyx') {
    const count = k === 'onyx' ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * .161;
      curve('gem-' + i, accent, [[x, top - .362, .796, .021], [x, top + .023, .692, .157],
        [x * 1.273, top + .409 - Math.abs(x) * .976, .511, .017]], cream, [1, 0, 0], 5, 'accent');
    }
  } else if (k === 'omen') {
    ring('crescent', 'accent', [0, top + .297, .36], .267, front, .058, gold);
    bead('new-moon', accent, [0, top + .227, .378], .111, 'eye');
  } else if (k === 'catnip') {
    for (const s of sides) plume('sprig-' + s, [0, face - .237, nose], [s * .357, face - .526, nose + .118],
      [s * .574, face - .494, nose + .24], .129, fern, accent);
  } else if (k === 'lucky' || k === 'calico') {
    ring('collar', 'accent', [0, h - .092, .161], hips * .808, undefined, .061, accent);
    bead('bell', gold, [0, pendant[1], pendant[2] + .131], .148);
  } else if (k === 'kitten') {
    for (const s of sides) oval('blush-' + s, rose, [s * cheeks * .633, face - .103, nose - .177], [.157, .081, .066]);
  }
}

function hounds(p) {
  const { anatomy: k, body, accent, oval, curve, ring, twig, bead, box } = p;
  const [hips, h, cheeks, head, length, droop, tail, lift] = {
    doberman: [.477, 1.848, .512, .554, .472, -.86, .72, 0],
    springer: [.542, 1.44, .614, .649, .243, .94, .82, 0],
    bulldog: [.711, 1.635, .779, .581, .329, -.321, .25, 0],
    mastiff: [.68, 1.71, .709, .63, .396, .652, .85, 0],
    'ghost-hound': [.485, 1.704, .547, .579, .405, -.579, 1.125, 0],
    chestnut: [.514, 1.457, .663, .69, .311, .512, 1.33, -1],
    spaniel: [.488, 1.638, .641, .609, .269, 1.283, .974, 1],
    'steel-pup': [.519, 1.482, .627, .651, .255, .697, 1.161, 0],
    puppy: [.571, 1.319, .748, .696, .227, .838, .861, -1],
    beagle: [.543, 1.517, .742, .684, .292, .982, 1.256, 0]
  }[k];
  const metal = k === 'steel-pup';
  const fur = metal ? '#cfe7ee' : cream;
  const { face, nose } = seated(p, hips, h, cheeks, head, .764, fur, lift);
  oval('snout', fur, [0, face - head * .341, nose + length * .371], [cheeks * .544, .198, length * .626], 2);
  oval('sniffer', ink, [0, face - head * .21, nose + length * .912], [.165, .116, .095]);
  if (k !== 'ghost-hound') oval('tongue', rose, [0, face - head * .738, nose + length * .72], [.1, .148, .062]);
  const dir = lift > 0 ? -1 : 1;
  curve('wag', body, [[0, .681, -.473, .161], [dir * .731, .812, -.579, .142],
    [dir * 1.087, .923 + tail * .45, -.459, .111], [dir * .973, .896 + tail, -.516, .061]],
  fur, sagittal, 10);
  for (const s of sides) {
    const x = cheeks * .83;
    const color = k === 'beagle' ? accent : body;
    const upright = droop < 0;
    if (metal) {
      box('ear-' + s, 'accent', [s * (x + .139), face - .118, .041], [.344, .874, .345], [0, 0, s * .234], ink);
      bead('led-' + s, accent, [s * (x + .143), face + .064, .233], .117, 'eye');
    } else {
      curve('ear-' + s, color, [[s * x * .68, face + .284, .233, .217, .174],
        [s * (x + .173), face + (upright ? .407 : .159), .25, .223, .207],
        [s * (x + .291), face + .19 - droop * .606, .34, upright ? .135 : .296, .18],
        [s * (x + .268), face + .054 - droop, .416, upright ? .009 : .105]], upright ? accent : color);
    }
    if (k === 'bulldog' || k === 'doberman') {
      twig('canine-' + s, cream, [s * .231, face - .414, nose + length * .874],
        [s * .286, face - .19, nose + length * .797], .067, .007);
      oval('brow-' + s, accent, [s * cheeks * .447, face + .231, nose - .12], [.116, .063, .056]);
    }
    if (k === 'ghost-hound') {
      oval('bone-' + s, fur, [s * .411, face + .387, .464], [.227, .184, .216]);
      curve('bone-mark-' + s, fur, [[s * .313, face + .427, .431, .084], [0, face + .387, nose - .086, .084],
        [-s * .419, face + .125, nose - .148, .065]]);
    }
    if (k === 'spaniel') oval('bow-' + s, accent, [s * .903, face + .11, .499], [.214, .117, .128]);
  }
  if (k === 'mastiff') {
    orbit(12, (a, i) => ring('chain-' + i, 'accent', [.518 * sin(a), h - .127, .18 + .515 * cos(a)],
      .156, [i % 2 ? 1.213 : 0, a, 0], .048, accent));
  } else if (k === 'springer') windUp(p, 1.299, 1.38);
  else if (metal) {
    ring('port', 'accent', [0, h - .319, .53], .225, front, .05, ink);
    bead('cell', accent, [0, h - .313, .536], .183, 'eye');
  } else {
    ring('collar', 'accent', [0, h - .128, .169], hips * .809, undefined, .066, accent);
    bead('badge', gold, [0, h - .221, hips + .097], .129);
  }
}

function burrowers(p) {
  const { anatomy: k, body, accent, oval, curve, ring, box, plume, twig, bead } = p;
  const [hips, h, cheeks, head, ear, spread, lift] = {
    jackrabbit: [.51, 1.484, .571, .517, 1.184, 1.146, 1],
    'sickle-ear': [.447, 1.509, .536, .486, 1.247, .879, 0],
    snowshoe: [.557, 1.416, .641, .526, 1.202, .429, 0],
    lop: [.543, 1.464, .788, .641, -.88, 1.02, -1],
    'spring-hare': [.496, 1.312, .616, .55, 1.221, .673, 0],
    'spring-rat': [.544, 1.359, .611, .498, 0, .614, 0],
    'quill-rat': [.648, 1.51, .619, .577, 0, .328, 0],
    'brass-mouse': [.481, 1.633, .608, .487, 0, .568, 1],
    ingot: [.524, 1.511, .579, .59, 0, .463, 0],
    cinder: [.461, 1.344, .532, .519, 0, .346, 0],
    dormouse: [.498, 1.259, .733, .613, 0, .573, -1]
  }[k];
  const { face, top, nose } = seated(p, hips, h, cheeks, head, .762, cream, lift);
  for (const s of sides) {
    const baseX = cheeks * .393;
    if (ear > 0) {
      const hooked = k === 'sickle-ear';
      const height = top + ear - (s > 0 && k === 'spring-hare' ? .331 : 0);
      const midX = hooked ? 1.077 : spread * .834;
      const endX = hooked ? .427 : spread;
      curve('ear-' + s, body, [[s * baseX, top - .124, .321, .129],
        [s * midX, top + ear * .468, .102, .249, .133],
        [s * endX, height, -.121, hooked ? .013 : .067]], hooked ? cream : body, [1, 0, 0], 12);
      plume('ear-lobe-' + s, [s * baseX, top - .184, .448], [s * midX, top + ear * .468, .262],
        [s * endX, height - .037, -.054], .146, accent, rose);
    } else if (ear < 0) {
      curve('lop-' + s, body, [[s * baseX, top - .2, .203, .171],
        [s * spread, top - .411, .304, .272, .133], [s * spread, face + ear, .167, .198, .094]], accent);
    } else {
      const x = s * cheeks * .873;
      oval('ear-' + s, body, [x, top - .149, .049], [spread, spread, .184], 2);
      oval('lobe-' + s, accent, [x, top - .149, .178], [spread * .823, spread * .823, .093]);
      for (let j = 0; j < 2; j++) {
        twig('whisker-' + s + '-' + j, cream, [s * .157, face - .217, nose + .046],
          [s * (cheeks + .36), face - .307 + j * .27, nose + .071], .016, .006);
      }
    }
    box('incisor-' + s, 'body', [s * .046, face - .292, nose], [.082, .167, .076], front, cream);
  }
  if (!ear) {
    const tail = [[0, .54, -.424, .106], [.737, .411, -.78, .093],
      [1.171, .938, -.534, .076], [1.136, h + .187, -.374, .057], [.844, h + .096, -.306, .034]];
    curve('tail', body, tail, accent, sagittal, 10);
  } else bead('cottontail', cream, [hips * .863, .857, -.633], .326, 'body');
  if (k === 'spring-hare' || k === 'spring-rat') windUp(p, -1.272, k === 'spring-hare' ? 1.638 : 1.249);
  if (k === 'brass-mouse') {
    ring('bow', 'accent', [.858, 1.871, .749], .212, front, .065, gold);
    twig('key-shaft', gold, [.852, 1.728, .761], [1.251, .739, .763], .064);
    for (let i = 0; i < 2; i++) box('bit-' + i, 'accent', [1.083 - i * .081, .804 + i * .179, .778],
      [.239, .106, .103], [0, 0, .403], gold);
  } else if (k === 'quill-rat' || k === 'cinder') {
    const fire = k === 'cinder';
    for (let i = -6; i <= 6; i++) {
      const x = sin(i * .267), y = cos(i * .267), length = 1.205 + (i % 2 === 0 ? .212 : 0);
      plume('ridge-' + i, [0, h, -.186], [x * .918, h + y, -.419],
        [x * length + (fire ? .142 : 0), h + y * length + .544, -.288],
        fire ? .267 : .119, fire ? '#b23326' : body, accent);
    }
  } else if (k === 'ingot') {
    box('treasure', 'accent', [0, .627, .921], [.898, .233, .399], front, gold);
    for (const s of sides) box('coin-' + s, 'accent', [s * .158, .804, .948], [.323, .119, .221], front, cream);
  } else if (k === 'snowshoe') {
    for (let i = 0; i < 3; i++) bead('snowball-' + i, cream, [1.008, .356 + i * .376, .081], .251 - i * .037);
  }
}

export const landBuilders = { ceramics, arachnids, scarabs, moths, kittens, hounds, burrowers };
