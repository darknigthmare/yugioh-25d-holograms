import { between, frame, sculptor, soften, up } from './HologramSculpt.js';

const { sin, cos, abs, max, sqrt, PI } = Math;
const sides = [-1, 1];
const white = '#dbe4dc', pearl = '#fbfaf4', pewter = '#788689', silver = '#a0acac';
const teal = '#17799c', cyan = '#218cb8', marine = '#214b90', navy = '#09213c';
const purple = '#755396', plum = '#492974', night = '#1f103f', ink = '#100a1d';
const red = '#dc3b4a', wine = '#7d1940', gold = '#e8e66b', brass = '#a27932';
const rose = '#df75a9', lilac = '#ce99d7';

export function buildJester(build) {
  const shape = sculptor(build);
  face(shape);
  smile(shape);
  eyes(shape);
  hat(shape);
  suit(shape);
  for (const s of sides) {
    ear(shape, s);
    collar(shape, s);
    sleeve(shape, s);
    leg(shape, s);
    cast(build, shape, s);
  }
}

// The bicolour mask, its smile, star and eyelid share one chart. Face paint
// follows the cheek all the way around, even when the head turns in battle.
function section(v) {
  const c = sin(v * PI * .757);
  return [
    -.457 + .437 * sin(v * 1.174), 2.541 + 1.237 * v,
    .346 - .314 * v + .026 * c, .018 + .38 * c, .031 + .313 * c
  ];
}

function chart(t, v, lift = 0) {
  const [x, y, z, width, depth] = section(v);
  return [
    x + width * t,
    y + .021 * t * t * sin(v * PI),
    z + depth * sqrt(max(0, 1 - t * t)) + lift
  ];
}

function face({ sweep, stack, stud, surface }) {
  // The seam bends from below the left cheek to the rounded temple.
  const border = v => -.419 + 1.147 * sin(PI * (v + .043)) - .371 * v;
  for (const s of sides) {
    const name = s < 0 ? 'clown-white-left-face-mask' : 'clown-asymmetric-long-mask';
    surface(name, 'body', s < 0 ? white : teal, 16, 24, (u, v) => {
      const t = border(v) + (s - border(v)) * sin(u * PI / 2);
      const fade = 1 - .493 * u ** 1.471 - .218 * (2 * v - 1) ** 2 + .159 * sin(u * PI);
      return [...chart(t, v), fade];
    });
  }
  surface('clown-mask-reverse', 'accent', silver, 20, 24, (u, v) => {
    const [x, y, z, w, d] = section(v), a = u * PI;
    return [
      x + w * cos(a), y + .021 * cos(a) ** 2 * sin(v * PI), z - d * sin(a),
      .473 + .324 * sin(v * PI)
    ];
  });
  const seam = [];
  for (let i = 0; i <= 24; i++) {
    const v = i / 24;
    seam.push([...chart(border(v), v, .003), .004 + .002 * sin(v * PI)]);
  }
  sweep('clown-dark-mask-junction', 'dark', ink, seam, 6);
  stack('clown-sloping-chin', 'accent', pewter, [
    [-.457, 2.536, .348, .007, .008, ink], [-.452, 2.55, .344, .022, .029, .97],
    [-.447, 2.567, .341, .041, .059, 1.11]
  ], 10);
  surface('clown-cyan-jaw-ridge', 'body', teal, 12, 4, (u, v) => {
    const t = -.98 + 1.825 * u;
    return [...chart(t, .088 + .069 * u + .071 * v, .009),
      v === 0 || v === 1 ? ink : .667 + .68 * sin(u * PI)];
  });
  surface('clown-ivory-chin-edge', 'accent', white, 12, 4, (u, v) => {
    const t = -.99 + 1.916 * u;
    return [...chart(t, .004 + v * (.088 + .061 * u), .007), .362 + .653 * sin(PI * u)];
  });
  const nose = chart(-.529, .502, .029);
  const [x, y, z] = nose;
  stack('clown-nose-shadow', 'dark', ink, [
    [x, y - .087, z - .061, .041, .033], [x, y - .067, z - .046, .069, .046],
    [x, y, z - .034, .097, .08], [x, y + .067, z - .053, .062, .038]
  ], 12);
  stack('clown-red-round-nose', 'accent', red, soften([
    [x, y - .083, z, .023, .017, wine], [x, y - .058, z + .009, .067, .071, .82],
    [x, y, z + .009, .087, .084, 1.1], [x, y + .051, z + .001, .071, .07, 1.44],
    [x, y + .079, z - .008, .041, .036, .74], [x, y + .084, z - .023, .017, .011, .44]
  ]), 14);
  stud('clown-nose-glint', 'eye', '#ffb9ab', [x - .018, y + .041, z + .082], [.012, .008, .004], 6);
  sweep('clown-nasal-curl', 'dark', ink, [
    [...chart(-.517, .412, .018), .004], [...chart(-.387, .423, .018), .009],
    [...chart(-.293, .403, .018), .007], [...chart(-.177, .436, .018), .009],
    [...chart(-.145, .474, .016), .008], [...chart(-.266, .467, .019), .004]
  ], 6);
}

function smile({ sweep, surface }) {
  const curve = (u, v, z) => {
    const arc = sin(PI * (.031 + .932 * u)) ** .68;
    const t = -.967 + u * 1.793;
    const h = .217 + .281 * u + .023 * sin(PI * 2 * u) + .064 * arc * v;
    return chart(t, h, z);
  };
  surface('clown-magenta-wide-smile-border', 'dark', ink, 26, 6, (u, v) =>
    curve(u, 2.672 * (v - .5), .011));
  surface('clown-pink-lower-lip', 'body', rose, 28, 8, (u, v) =>
    [...curve(.018 + .968 * u, 2.378 * (v - .5), .021 + .014 * sin(PI * 2 * v) ** 2),
      .683 + .464 * sin(PI * 2 * v) ** 2]);
  surface('clown-mouth-ink', 'dark', ink, 26, 6, (u, v) =>
    curve(.054 + .812 * u, 1.136 * (v - .5), .039));
  surface('clown-wide-white-grinning-teeth', 'accent', white, 24, 4, (u, v) =>
    [...curve(.107 + .748 * u, .828 * (v - .5), .049 + .011 * sin(PI * v)),
      .761 + .461 * sin(PI * v)]);
  // Return the mouth borders into the curved mask. On profile the
  // projecting teeth and lips should be a relief rather than flat layers.
  for (const s of sides) {
    surface('clown-lip-return-' + s, 'dark', ink, 26, 2, (u, v) =>
      curve(u, s * (1.336 - .168 * v), -.008 + .03 * v));
    surface('clown-teeth-return-' + s, 'dark', ink, 24, 2, (u, v) =>
      curve(.107 + .748 * u, s * (.531 - .119 * v), .019 + .031 * v));
  }
  for (let i = 0; i < 9; i++) {
    const w = .123 - i * .008, start = .453 + .046 * i;
    const line = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4;
      line.push([...curve(start + w * .27 * sin(t * PI), .836 * (t - .5), .049 + .011 * sin(t * PI)), .0047]);
    }
    sweep('clown-individual-black-tooth-gap-' + i, 'dark', ink, line, 5);
  }
  const cheek = [
    [.339, .526, .003], [.541, .621, .009], [.715, .614, .012], [.817, .544, .013],
    [.866, .484, .005]
  ];
  sweep('clown-right-cheek-teal-swirl', 'dark', ink, soften(cheek.map(([t, v, r]) =>
    [...chart(t, v, .012), r])), 7);
}

function eyes({ sweep, surface, stud }) {
  // The tip of the pink eye rides beyond the edge of the mask.
  const eye = (t, h, z) => {
    const [x, y, depth] = chart(-.009 + .862 * t, .581 + .131 * t + h, 0);
    return [x + .073 * t ** 3, y, depth + .011 + z + .039 * t ** 4];
  };
  const arch = u => .117 * sin(PI * (.014 + u * .97)) ** .875;
  for (const s of sides) {
    surface('clown-swept-eyelid-return-' + s, 'dark', ink, 18, 2, (u, v) => {
      const [x, y, z] = eye(u, s * arch(u) * (.5 - .14 * v), .003 + .011 * v);
      return [x - .079 * u ** 3 * v, y, z - (.037 + .058 * u ** 4) * v];
    });
  }
  for (const [name, mat, color, size, offset] of [
    ['clown-swept-right-eyelid', 'dark', ink, 1, .003],
    ['clown-pink-slanted-right-eyelid', 'body', rose, .925, .013],
    ['clown-eye-white', 'eye', pearl, .721, .023]
  ]) {
    surface(name, mat, color, 18, 5, (u, v) => {
      const t = .451 * (1 - size) + u * size;
      const h = arch(u) * size ** 1.626;
      return [...eye(t, (v - .5) * h, offset + .009 * sin(PI * v)), .493 + .681 * (1 - v ** 2.147)];
    });
  }
  const [x, y, z] = eye(.417, .002, .033);
  for (const [name, size, lift, tint] of [
    ['clown-eye-inset', .028, 0, ink], ['clown-yellow-right-iris', .021, .008, gold], ['clown-black-right-pupil', .009, .013, ink]
  ]) {
    surface(name, 'eye', tint, 9, 2, (u, v) => {
      const dx = (u * 2 - 1) * size, dy = sin(PI * (.014 + u * .97)) ** .46 * (v * 2 - 1) * size;
      return [x + dx, y + dy, z + lift - dx * .351];
    });
  }
  stud('clown-right-iris-glint', 'eye', pearl, [x - .007, y + .009, z + .017], [.005, .006, .004]);
  const star = [
    [-.461, .846], [-.337, .701], [-.036, .699], [-.227, .641], [-.18, .553],
    [-.471, .574], [-.783, .554], [-.736, .645], [-.93, .69], [-.633, .693]
  ];
  const center = [-.464, .651];
  for (const [name, mat, color, scale, lift] of [
    ['clown-star-border', 'dark', ink, 1.052, .017],
    ['clown-yellow-star-over-left-eye', 'eye', '#ddd538', .962, .029]
  ]) {
    // Radial facets on the mask, with a tiny centre ring for a clean weld.
    surface(name, mat, color, 30, 4, (u, v, j) => {
      const edge = Math.floor(j / 3), w = (j % 3) / 3;
      const rim = between(star[edge % 10], star[(edge + 1) % 10])(w);
      const [t, k] = between(center, rim)(.015 + .985 * v * scale);
      const depth = lift - (mat === 'dark' ? .016 : .008) * v ** 3;
      return [...chart(t, k, depth), .861 + .231 * sin(PI * v)];
    });
  }
  const lashes = [.017, .046, .021, .071, .034, .062, .026, .052, .014];
  surface('clown-star-pupil', 'dark', ink, 16, 3, (u, v, j) => {
    const t = -.781 + .555 * u, lower = j % 2 ? .017 : lashes[j / 2];
    return chart(t, .629 + .017 * cos(PI * 2 * u) + .021 * v - lower * (1 - v), .047);
  });
  sweep('clown-star-lid', 'dark', ink, soften([
    [...chart(-.781, .675, .048), .003], [...chart(-.693, .645, .049), .012],
    [...chart(-.482, .624, .052), .013], [...chart(-.297, .643, .047), .014],
    [...chart(-.211, .671, .048), .002]
  ]), 7);
}

function ear({ sweep }, s) {
  const high = s < 0;
  const path = high ? [
    [-.325, 3.165, .143, .082, .049], [-.495, 3.251, .118, .159, .093],
    [-.528, 3.364, .098, .133, .079], [-.603, 3.457, .114, .073, .051],
    [-.711, 3.537, .139, .009, .008]
  ] : [
    [.073, 3.128, .149, .061, .06], [.216, 3.158, .129, .151, .081],
    [.383, 3.134, .116, .092, .074], [.496, 3.103, .142, .053, .046],
    [.641, 3.079, .163, .009, .008]
  ];
  sweep('clown-large-silver-pointed-ear-' + s, 'accent', silver, soften(path), 12,
    { axis: up, shape: (p, a) => .918 + .46 * cos(3 * a) });
  sweep('clown-dark-ear-inner-' + s, 'dark', navy, soften(path.slice(1).map(([x, y, z, w, d]) =>
    [x - s * .013, y - .016, z + d * .923, w * .617, d * .221])), 8, { axis: up });
  const [x, y, z] = path[1];
  sweep('clown-ear-whorl-' + s, 'accent', pewter, soften([
    [x - s * .037, y - .066, z + .084, .008], [x + s * .02, y - .037, z + .097, .016],
    [x + s * .046, y + .004, z + .107, .026], [x + s * .031, y + .028, z + .113, .018],
    [x + s * .003, y + .02, z + .127, .011], [x + s * .011, y - .009, z + .134, .003]
  ]), 8, { axis: up });
  sweep('clown-ear-helix-' + s, 'accent', white, soften([
    [x - s * .017, y + .096, z + .042, .006],
    [x + s * .076, y + .062 + (high ? .037 : 0), z + .072, .023],
    [x + s * .145, y + .044 + (high ? .108 : 0), z + .068, .013],
    [x + s * .196, y + .017 + (high ? .195 : 0), z + .043, .003]
  ]), 7, { axis: up });
}

function bell({ stack, stud }, name, [x, y, z], r) {
  stack(name, 'accent', gold, [
    [x, y - .967 * r, z, .267 * r, .267 * r, '#4d371e'],
    [x, y - .763 * r, z, .66 * r, .66 * r, brass],
    [x, y - .409 * r, z, .917 * r, .917 * r, .71],
    [x, y, z, r], [x, y + .613 * r, z, .817 * r, .817 * r, 1.423],
    [x, y + .89 * r, z, .465 * r, .465 * r, 1.371],
    [x, y + .982 * r, z, .129 * r, .129 * r, brass]
  ], 13, (p, a) => .716 + .541 * cos(a - .408));
  stud(name + '-reflection', 'eye', '#fffabe', [x + .199 * r, y + .449 * r, z + .845 * r],
    [.243 * r, .272 * r, .141 * r]);
}

function hat(shape) {
  const { sweep, surface } = shape;
  // The brim dips on the right, with a folded return on the reverse side.
  // Its two upturned edges belong to the same shell.
  const stations = [
    [-.832, 4.129, .064, .047, .093], [-.807, 3.991, .086, .073, .16],
    [-.749, 3.851, .104, .093, .219], [-.628, 3.784, .109, .101, .321],
    [-.43, 3.701, .106, .12, .428], [-.213, 3.631, .093, .127, .496],
    [.053, 3.547, .062, .119, .532], [.294, 3.448, .055, .113, .516],
    [.52, 3.307, .06, .109, .456], [.704, 3.159, .076, .097, .339],
    [.843, 3.049, .096, .087, .228], [.949, 3.023, .149, .071, .191],
    [1.046, 3.089, .201, .051, .133], [1.121, 3.249, .246, .021, .04],
    [1.134, 3.331, .262, .004, .011]
  ];
  const contour = [];
  const brim = stations.map(([x, y, z, h, d]) =>
    [x, y + .181 * max(0, 1 - 1.302 * x * x), z + .069, d, h * 1.115]);
  sweep('clown-wide-curved-purple-hat-brim', 'dark', plum, soften(brim), 14, {
    axis: [0, 0, 1], shape: (p, a, i, j) => {
      p.y -= .039 * sin(a) ** 2;
      if (j === 4) contour.push([p.x, p.y, p.z, .007 + .009 * sin(i * .331) ** 2]);
      return .471 + 1.871 * sin(a - .371) ** 6 + .142 * sin(4 * a);
    }
  });
  sweep('clown-purple-left-bare-hat-point', 'dark', plum, [
    [-.803, 4.014, .145, .064, .143, .52], [-.838, 4.139, .139, .058, .097],
    [-.843, 4.262, .123, .042, .046, 1.31], [-.834, 4.374, .091, .008, .006, .83]
  ], 10, { shape: (p, a) => .584 + 1.148 * sin(3 * a) ** 6 });
  sweep('clown-brim-edge-light', 'body', lilac, contour, 7, { axis: up });
  const horn = soften([
    [.017, 3.666, .049, .283, .247, night], [.175, 3.91, .021, .343, .31],
    [.296, 4.081, .014, .293, .278, .938], [.503, 4.229, .023, .23, .216],
    [.759, 4.258, .053, .178, .169, 1.377], [.94, 4.134, .099, .121, .119],
    [1.042, 3.893, .151, .077, .081], [1.093, 3.677, .187, .038, .046],
    [1.117, 3.421, .217, .016, .011, .56]
  ]);
  sweep('clown-purple-right-curved-crown-horn', 'dark', plum, horn, 18, { axis: [0, 0, 1],
    shape: (p, a) => .381 + 1.664 * cos(a - .621) ** 6 + .46 * sin(3 * a) ** 4
  });
  surface('clown-red-sawtooth-hat-crown', 'body', red, 64, 8, (u, v, j) => {
    const a = u * 2 * PI, peak = 1 - abs((j + 4) % 8 - 4) / 4;
    const y = (.216 + .172 * peak) * v;
    return [
      .104 + .389 * sin(a) + y * .583, 3.657 + y - .139 * sin(a),
      .037 + (.371 - y * .139) * cos(a), max(.09, .528 + .541 * cos(a + .472) - .293 * (1 - v) ** 4)
    ];
  });
  bell(shape, 'clown-gold-right-crown-tip-bell', [1.116, 3.475, .209], .101);
}

function suit({ stack, sweep }) {
  // The striped neck follows the forward tilt of the head. All three bands
  // are integral with it and cast a single shadow.
  const base = [-.008, 2.344, .012], tip = [-.156, 2.989, .113];
  const neck = between(base, tip);
  sweep('clown-striped-neck', 'dark', purple, [
    neck(-.057, .123, .146, night), neck(.09, .148, .152), neck(.37, .114, .14, 1.37),
    neck(.679, .121, .12), neck(1, .128, .149, night)
  ], 14);
  for (let i = 0; i < 3; i++) {
    const t = .16 + .253 * i;
    sweep('clown-neck-gold-band-' + i, 'accent', gold, [
      neck(t - .087, .131, .129, ink), neck(t - .067, .144, .153, .818),
      neck(t + .042, .139, .143, 1.23), neck(t + .076, .119, .126, ink)
    ], 14);
  }
  stack('clown-blue-costumed-trunk', 'body', teal, soften([
    [-.101, .817, -.071, .371, .234, navy], [-.123, 1.061, -.056, .416, .264],
    [-.096, 1.349, -.047, .323, .201, .79], [-.067, 1.721, -.053, .421, .254, 1.167],
    [-.039, 1.971, -.035, .467, .291, 1.14], [-.021, 2.207, -.026, .537, .297],
    [-.001, 2.382, -.018, .481, .247, .883], [0, 2.449, .001, .266, .184, .38]
  ]), 16, (p, a, i) => {
    p.y -= .065 * cos(a) ** 8;
    p.z += .021 * cos(a) * cos(6 * a + i * .087);
    return .793 + .328 * cos(4 * a) + .114 * cos(9 * a + i * .023);
  });
  stack('clown-marine-frilled-shoulder-yoke', 'body', marine, [
    [-.04, 1.934, -.019, .459, .311, navy], [-.033, 2.038, -.022, .541, .352],
    [-.024, 2.116, -.018, .579, .346, 1.143], [-.011, 2.143, -.011, .588, .329],
    [-.007, 2.174, -.002, .581, .333, 1.19], [-.004, 2.181, -.001, .582, .332, navy],
    [-.001, 2.19, -.001, .581, .332, cyan], [0, 2.38, -.001, .515, .299, teal],
    [0, 2.429, -.004, .429, .252, '#13547b'], [0, 2.474, -.003, .216, .186, navy]
  ], 36, (p, a, i, j) => {
    p.y += .097 * sin(a) ** 2;
    if (i === 4 || i === 5 || i === 6) {
      p.y += j % 2 === 1 ? .184 : .011;
      p.z -= j % 2 === 1 ? .03 * cos(a) : 0;
    }
    return .837 + .27 * sin(5 * a + i * .194);
  });
  stack('clown-braided-gold-yoke-band', 'accent', gold, [
    [-.04, 1.937, -.018, .452, .314, navy], [-.036, 1.966, -.013, .477, .339],
    [-.033, 2, -.014, .487, .332, 1.41], [-.031, 2.021, -.029, .469, .321, navy]
  ], 18, (p, a) => { p.y += .13 * sin(a) ** 2; });
  // Continue the existing tunic where the archived portrait ends.
  stack('clown-inferred-continuous-blue-tunic-skirt', 'body', teal, [
    [-.173, .687, -.096, .501, .362, navy], [-.167, .724, -.091, .542, .396, marine],
    [-.148, .793, -.083, .531, .381, 1.106], [-.13, .907, -.081, .487, .365],
    [-.107, 1.231, -.067, .397, .264, .773], [-.083, 1.415, -.056, .323, .236, .398]
  ], 28, (p, a, i) => {
    p.x += .037 * sin(a) * cos(a * 7 - i * .18);
    p.z += .037 * cos(a) * cos(a * 7 - i * .18);
    p.y += .039 * cos(a * 5 + i * .069);
    return .817 + .364 * cos(a * 7 - i * .18);
  });
}

function leg({ stack }, s) {
  const x = s * .198 - .117, z = .129 * s - .084;
  stack('clown-inferred-purple-leg-' + s, 'dark', purple, [
    [x + s * .071, .142, z, .101, .085, night], [x + s * .047, .224, z, .079, .091],
    [x + s * .021, .412, z + .016, .124, .102, 1.261], [x, .526, z + .031, .097, .094],
    [x, .594, z + .042, .099, .119], [x - s * .022, .873, z * .743, .144, .138, .621],
    [x - s * .041, 1.027, z * .514, .166, .148, night]
  ], 11);
  stack('clown-inferred-blue-shoe-' + s, 'body', teal, [
    [x + s * .134, .048, z + .122, .131, .177, navy],
    [x + s * .156, .077, z + .151, .152, .241, marine],
    [x + s * .158, .119, z + .147, .163, .25, 1.11],
    [x + s * .126, .177, z + .088, .141, .198],
    [x + s * .079, .231, z + .012, .118, .097, .613]
  ], 14, (p, a) => {
    p.x += s * .109 * cos(a);
    p.y += .072 * max(0, cos(a)) ** 6;
    return .738 + .327 * cos(a * 3);
  });
}

function collar(shape, s) {
  const { sweep } = shape;
  const points = s < 0
    ? [[-.884, 3.312, -.106], [-1.165, 2.931, -.127], [-1.136, 2.574, -.061]]
    : [[.761, 3.274, -.309], [1.103, 2.967, -.234], [1.123, 2.593, -.116]];
  for (let i = 0; i < points.length; i++) {
    const root = [s * .064, 2.568 - .161 * i, -.078], end = points[i];
    const section = between(root, end);
    const rows = [
      section(-.071, .111, .069, wine), section(.062, .211, .064, .881),
      section(.211, .217, .051, 1.126), section(.503, .148, .051),
      section(.77, .071, .031, 1.316), section(.988, .009, .007, .741)
    ];
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      row[1] += .086 * sin(j * .671);
      row[2] -= .138 * sin(j * .612);
    }
    sweep(`clown-red-radial-collar-point-${s}-${i}`, 'body', red, rows, 11,
      { axis: up, shape: (p, a) => .827 + .452 * sin(3 * a + .481) ** 4 });
    bell(shape, `clown-gold-collar-bell-${s}-${i}`, end, .077);
  }
}

function sleeve({ stack, surface }, s) {
  const x = s * .644 - .012, y = 2.184 + s * .049;
  // The zigzag is a stitched edge, rather than a second overlapping sleeve.
  // Compute both colour panels on the same border, including every fold.
  for (const lower of [false, true]) {
    const name = lower ? 'clown-purple-sleeve-zigzag-' : 'clown-blue-puffed-sleeve-';
    surface(name + s, 'body', lower ? marine : cyan, 48, 7, (u, t, j) => {
      const a = u * 2 * PI, peak = 1 - Math.abs((j + 3) % 6 - 3) / 3;
      const seam = -.233 + peak * 1.151;
      const v = lower ? -.989 + t * (seam + .989) : seam + t * (1 - seam);
      const w = .411 * sqrt(1 - (.957 * v) ** 2) + .008 * cos(8 * a - v);
      return [
        x + sin(a) * w, y + .361 * v, .016 + w * .851 * cos(a),
        t === Number(lower) ? '#122045' : .89 - .271 * v * v + .291 * cos(5 * a + v)
      ];
    });
  }
  stack('clown-sleeve-cap-' + s, 'body', cyan, [
    [x, y + .323, .016, .156, .144, .61], [x, y + .36, .016, .138, .117],
    [x, y + .381, .016, .042, .036, .74]
  ], 13);
  stack('clown-sleeve-braid-' + s, 'accent', gold, [
    [x, y - .397, .116, .139, .148, ink], [x, y - .378, .124, .177, .174],
    [x, y - .329, .13, .196, .184, 1.343], [x, y - .293, .128, .167, .152, brass]
  ], 14, (p, a) => { p.y += .089 * cos(a); });
}

function cast(build, shape, s) {
  const { sweep } = shape;
  const near = s > 0;
  const prefix = 'clown-casting-';
  const base = [-s * .644 - .012, 2.071 - s * .049, .029];
  const elbow = near ? [-.404, 1.311, .547] : [.552, 1.412, .329];
  const wrist = near ? [.052, 1.881, 1.029] : [-.314, 1.711, .487];
  const palm = near ? [.132, 2.182, 1.142] : [-.512, 1.941, .652];
  const upper = between(base, elbow), fore = between(elbow, wrist);
  sweep(prefix + 'white-upper-arm-' + s, 'accent', white, soften([
    upper(-.068, .092, .124, pewter), upper(.119, .151, .146, .773),
    upper(.42, .139, .154, 1.071), upper(.712, .113, .137), upper(.973, .118, .106, .917),
    upper(1.043, .092, .081, pewter)
  ]), 12, { shape: (p, a) => .857 + .179 * sin(3 * a) });
  sweep(prefix + 'white-forearm-' + s, 'accent', white, soften([
    fore(-.121, .061, .082, pewter), fore(.021, .134, .128), fore(.192, .128, .141, 1.149),
    fore(.417, .113, .131, 1.112), fore(.667, .089, .087), fore(.913, .064, .071, .716)
  ]), 12, { axis: up, shape: (p, a) => .819 + .291 * sin(3 * a + .09) });
  sweep(prefix + 'gold-elbow-cuff-' + s, 'accent', gold, [
    fore(-.071, .096, .093, brass), fore(-.053, .137, .134),
    fore(.014, .147, .153, 1.379), fore(.051, .133, .127, brass)
  ], 13, { axis: up });
  const lower = near ? [.354, 1.733, 1.12] : [-.034, 1.214, .709];
  const sleeve = between(fore(.536), palm);
  const flare = between(fore(.695), lower);
  sweep(prefix + 'wrist-flare-' + s, 'dark', plum, [
    sleeve(-.041, .136, .131, night), sleeve(.139, .157, .142),
    sleeve(.346, .139, .128), sleeve(.514, .107, .119), sleeve(.734, .097, .112, 1.121),
    sleeve(.914, .108, .117, night)
  ], 12, { axis: up, shape: (p, a) => .612 + 1.31 * sin(2 * a) ** 6 });
  for (let j = 0; j < 3; j++) {
    const t = .464 + j * .104;
    sweep(`${prefix}wrist-ring-${s}-${j}`, 'dark', purple, [
      sleeve(t - .037, .103, .096, night), sleeve(t + .009, .137, .133),
      sleeve(t + .046, .131, .134, 1.412), sleeve(t + .083, .102, .097, night)
    ], 11, { axis: up });
  }
  sweep(prefix + 'purple-wrist-cuff-' + s, 'dark', night, soften([
    flare(-.038, .074, .063, plum), flare(.127, .136, .121, .797),
    flare(.31, .092, .088, 1.531), flare(.61, .061, .063, 1.331),
    flare(.901, .031, .031, 1.371), flare(.966, .021, .023, .636)
  ]), 10, { axis: up, shape: (p, a, i) => {
    p.y -= .113 * sin(PI * i / 10);
    p.x -= s * .091 * sin(PI * i / 10);
    return .758 + 2.16 * sin(a * 2) ** 8;
  } });
  bell(shape, prefix + 'flared-cuff-bell-' + s, lower, .071);
  const local = sculptor(build, frame(palm, near ? [-.081, -.119, -.162] : [-.113, .161, .111]));
  hand(local, s);
}

function hand({ stack, sweep }, s) {
  const near = s > 0;
  const prefix = 'clown-casting-';
  stack(prefix + 'open-purple-palm-' + s, 'dark', purple, soften([
    [0, -.177, -.061, .071, .058, night],
    [0, -.138, -.038, .124, .103, .783],
    [0, -.047, -.013, .174, .123, 1.074],
    [s * .019, .064, -.004, .204, .107],
    [s * .031, .122, -.013, .191, .078, 1.072],
    [s * .036, .168, -.026, .123, .065, .786]
  ]), 14, (p, a) => {
    p.z += .034 * sin(a) ** 2;
    p.y -= .041 * sin(a) ** 2;
    return .847 + .327 * cos(2 * a + .328) ** 4;
  });
  const fingers = near
    ? [[-.064, .534, -.088, .073], [.047, .556, .037, .076], [.14, .382, .083, .058], [.202, .237, .089, .054]]
    : [[-.064, .315, .049, .062], [.034, .493, .097, .066], [.139, .399, .103, .061], [.211, .278, .08, .049]];
  for (let i = 0; i < fingers.length; i++) {
    const [x, h, dx, r] = fingers[i];
    const label = i === 3 ? 'little-finger-' + s : `curled-long-finger-${s}-${i}`;
    const curl = near ? -.158 : -.151;
    const y = .123 - i * .013;
    const rows = [
      [s * x, y - .082, .009, r * .819, r * 1.073, .817],
      [s * (x + .027), y, .01, r, r],
      [s * (x + dx * .462 + .041), y + (h - y) * .331, .036, r * 1.041, r * 1.062],
      [s * (x + dx * .873 + .055), y + (h - y) * .669, .003, r, r * 1.011, 1.194],
      [s * (x + dx), h - .037, curl, r * .903, r * .833, 1.264],
      [s * (x + dx - .046), h + .003, curl - .04, r * .693, r * .701, .932],
      [s * (x + dx - .069), h + .008, curl - .062, r * .311, r * .337, .712]
    ];
    sweep(prefix + label, 'dark', purple, soften(rows), 9, {
      shape: (p, a, i) => 1 + .548 * sin(a) * sin(2 * a - .843 + i * .081) ** 3
    });
  }
  sweep(prefix + 'inward-thumb-' + s, 'dark', purple, soften([
    [-s * .059, -.109, .021, .041, .043, .591],
    [-s * .135, -.044, .017, .083, .093], [-s * .213, .034, .032, .073, .082],
    [-s * .257, .118, .041, .069, .074, 1.091], [-s * .273, .234, .029, .061, .061, 1.131],
    [-s * .241, .298, -.001, .047, .051], [-s * .214, .311, -.027, .011, .012, .729]
  ]), 10, { shape: (p, a) => .746 + .621 * cos(a + .231) ** 4 });
  sweep(prefix + 'palm-crease-' + s, 'dark', plum, [
    [-s * .097, -.092, .094, .003], [-s * .122, .007, .112, .007],
    [-s * .156, .058, .097, .004]
  ], 6);
}
