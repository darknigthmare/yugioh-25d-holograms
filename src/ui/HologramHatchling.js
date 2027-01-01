import { frame, sculptor, soften, up } from './HologramSculpt.js';

const sides = [-1, 1];
const { sin, cos, abs, max, PI } = Math;
const amber = '#e06b25', honey = '#fd992f', lemon = '#ffcb53', rust = '#ac381c';
const blush = '#dc9082', milk = '#ffdac0', cream = '#fff3de', lip = '#742b2a', ink = '#301220';
const tongue = '#e86269', red = '#ae373d';
const steel = '#343b50', pewter = '#373f54', gunmetal = '#101b30', silver = '#a4bdd2', ice = '#faffff';

// Dark keratin takes a broad highlight on the ridge, tapering to a narrow
// glint towards the tips. Keep the horn in the matte body batch so its
// hard/soft boundary is shared by the main pass and both shadow passes.
function horn({ sweep }, name, rows, s) {
  sweep(name, 'body', steel, rows, 11, {
    preserve: true,
    shape(p, a, i, j) {
      if (i === 0) return gunmetal;
      const light = cos(a + s * .541);
      if (j === 0) return i === 1 ? steel : pewter;
      if (light > .956) return i === 2 ? ice : silver;
      if (light < -.17) return gunmetal;
      return .439 + 2.13 * max(0, light) ** 3;
    }
  });
}

export function buildHatchling(build) {
  const shape = sculptor(build);
  const local = sculptor(build, frame([.007, 3.033, .302], [.119, build.facing ? .164 * build.facing : .414, .037]));
  torso(shape);
  tail(shape);
  face(local);
  for (const s of sides) {
    wing(shape, s);
    fist(shape, s);
    foot(shape, s);
  }
}

function torso({ stack }) {
  stack('dragon-breast', 'body', amber, [
    [0, .536, -.041, .236, .19, rust], [0, .624, -.097, .464, .261],
    [0, .858, -.079, .648, .443], [0, 1.163, -.037, .711, .557],
    [0, 1.386, .011, .69, .527], [0, 1.61, -.021, .599, .436],
    [0, 1.799, -.063, .541, .398, honey], [0, 1.991, -.091, .586, .409],
    [0, 2.136, -.064, .397, .327, .631], [0, 2.204, -.079, .287, .312, lip]
  ], 18, (p, a) => .486 + .679 * sin(a * 2) ** 4);
  stack('neck-0', 'body', amber, [
    [0, 1.96, -.071, .279, .248, rust], [-.029, 2.204, .023, .34, .324],
    [-.061, 2.346, .071, .362, .319, honey], [-.108, 2.529, .139, .399, .364],
    [-.071, 2.781, .184, .49, .393, .597], [-.049, 2.973, .209, .433, .367, rust]
  ], 13, (p, a) => .697 + .374 * cos(2 * a) ** 4);
  const scales = [
    [.617, .237, .177], [.778, .401, .366], [1.01, .507, .414],
    [1.231, .528, .449], [1.463, .525, .431], [1.649, .462, .431],
    [1.831, .471, .409], [2.019, .456, .411], [2.186, .303, .381],
    [2.313, .273, .416], [2.443, .277, .49], [2.556, .297, .563]
  ];
  // Construct all the scutes along a single contour, with dark narrow seams
  // at the folds. Their common centre line follows the curve of the neck.
  const plates = [];
  for (let i = 0; i < scales.length - 1; i++) {
    const [y, w, z] = scales[i], [ny, nw, nz] = scales[i + 1];
    const x = .011 - .024 * max(0, i - 6), d = i < 9 ? .237 : .156;
    const r = i < 3 ? blush : milk;
    plates.push([x, y, w, z, d, lip], [x, y + .021, w, z + .016, d, r],
      [x, y * .461 + ny * .539, (w + nw) * .514, (z + nz) * .549, d, r],
      [x, ny - .007, nw, nz + .011, d, blush]);
  }
  stack('belly-scales', 'body', milk, plates.map(([x, y, w, z, d, shade]) =>
    [x, y, z - d * .528, w, d, shade]), 16, (p, a, i) => {
    p.y += .041 * abs(sin(a)) - .043 * sin(a * 2) ** 2;
    if (i > 20 && i < 32) p.z += .074 * sin(2 * a) ** 2 * sin((i - 20) * PI / 12);
    return .437 + .577 * max(0, cos(a - .363)) ** 2;
  });
}

function tail({ sweep }) {
  const bend = [
    [.033, .966, -.127, .37, .334], [-.319, .831, -.429, .416, .321],
    [-.737, .704, -.586, .382, .286], [-1.093, .749, -.637, .34, .281],
    [-1.298, .956, -.657, .274, .236], [-1.458, 1.279, -.626, .234, .219],
    [-1.583, 1.518, -.573, .186, .187], [-1.751, 1.671, -.466, .137, .126],
    [-1.936, 1.724, -.398, .073, .09], [-2.143, 1.691, -.336, .009, .008]
  ];
  sweep('tail-curl', 'body', amber, soften(bend), 13, { axis: up, shape(p, a, i) {
    if (sin(a) < -.648) return lip;
    if (sin(a) < -.14) return rust;
    return i > 14 ? 1.456 : .873 + .561 * sin(a) ** 2;
  } });
  for (let i = 0; i < 7; i++) {
    const t = i / 6, x = -1.019 - .861 * t;
    const y = 1.112 + .751 * sin(PI * .538 * t), z = -.672 + .26 * t * t;
    const r = .113 - .053 * t;
    sweep('tail-ivory-saw-' + i, 'accent', blush, [
      [x - .119 + .071 * t, y - .188, z, r * .846, r * .864, rust],
      [x - .064 + .031 * t, y - .076, z, r, r * .899],
      [x + .017, y + .108 - .064 * t, z + .047, .005, .006, cream]
    ], 8);
  }
}

function face(shape) {
  const { sweep, stack } = shape;
  stack('dragon-head-0', 'body', amber, soften([
    [0, -.53, .026, .204, .196, rust], [0, -.417, .047, .467, .403],
    [0, -.223, .046, .592, .534, honey], [0, -.023, .017, .645, .643],
    [0, .183, .022, .666, .631], [0, .382, .018, .607, .537],
    [0, .531, .021, .498, .404], [0, .642, .007, .331, .286, rust],
    [0, .697, .009, .153, .119, .569]
  ]), 21, (p, a, i) => {
    p.z += cos(a) > .3 && i > 7 ? .023 * sin(3 * a) ** 2 : 0;
    return .52 + .618 * cos(2 * a + .191) ** 4;
  });
  sweep('dragon-muzzle-0', 'body', honey, soften([
    [0, .054, .261, .442, .36, amber], [0, -.052, .479, .426, .28],
    [0, -.093, .663, .331, .238, 1.137], [0, -.129, .839, .292, .203, lemon],
    [0, -.166, .939, .321, .174], [0, -.209, 1.056, .276, .129],
    [0, -.209, 1.152, .223, .102], [0, -.218, 1.219, .168, .053, amber],
    [0, -.223, 1.244, .093, .032, rust]
  ]), 18, { fixed: [0, 0, 1], shape(p, a) {
    if (cos(a) > .7) return .468;
    return .781 + .317 * sin(a * 2) ** 4;
  } });
  for (const s of sides) {
    sweep('horn-crown-' + s, 'body', rust, [
      [s * .381, .441, .009, .176, .207], [s * .401, .562, -.021, .193, .203],
      [s * .419, .633, -.047, .167, .157], [s * .43, .667, -.074, .146, .134, lip]
    ], 12);
    horn(shape, 'dragon-horn-0-' + s, [
      [s * .404, .579, -.049, .16, .143], [s * .417, .644, -.083, .163, .145],
      [s * .448, .754, -.134, .117, .109], [s * .514, .884, -.201, .065, .064],
      [s * .619, 1, -.287, .004, .005]
    ], s);
    sweep('nostril-ridge-' + s, 'body', lemon, [
      [s * .159, -.142, .988, .043, .048], [s * .204, -.131, 1.032, .058, .07],
      [s * .21, -.154, 1.106, .066, .068], [s * .216, -.184, 1.153, .049, .066],
      [s * .196, -.214, 1.188, .034, .034, amber]
    ], 10, { fixed: [0, 0, 1] });
    sweep('nostril-' + s, 'dark', ink, [
      [s * .139, -.236, 1.21, .007], [s * .162, -.207, 1.209, .022],
      [s * .197, -.201, 1.193, .018], [s * .232, -.238, 1.169, .005]
    ], 7, { axis: up });
    sweep('nostril-fold-' + s, 'dark', lip, [
      [s * .14, -.152, 1.151, .004], [s * .159, -.128, 1.155, .012],
      [s * .194, -.111, 1.136, .008], [s * .238, -.16, 1.126, .003]
    ], 6);
    sweep('cheek-' + s, 'body', honey, [
      [s * .53, .042, .283, .121, .137, amber],
      [s * .528, -.077, .317, .113, .137],
      [s * .46, -.203, .416, .094, .117, lemon],
      [s * .343, -.271, .574, .094, .116],
      [s * .286, -.304, .77, .05, .079, rust]
    ], 11);
    for (let i = 0; i < 4; i++) {
      const t = i / 3, x = s * (.138 + .158 * t);
      sweep(`forehead-crease-${s}-${i}`, 'dark', lip, [
        [x, .527 + .041 * t, .367 - .087 * t, .003],
        [x + s * .017, .565 + .017 * t, .396 - .073 * t, .009],
        [x + s * .044, .607 - .014 * t, .312 - .088 * t, .003]
      ], 5);
      const y = .123 - i * .061;
      sweep(`cheek-crease-${s}-${i}`, 'dark', rust, [
        [s * .599, y + .091, .197, .004], [s * .632, y + .057, .243, .011],
        [s * .648, y, .304, .003]
      ], 5);
    }
    eye(shape, s);
  }
  for (let i = 0; i < 4; i++) {
    const y = .286 - i * .256, z = i < 3 ? -.518 : -.304;
    sweep('crown-ivory-saw-' + i, 'accent', blush, [
      [0, y + .083, z + .196, .103, .092, rust], [0, y, z, .126, .124],
      [0, y + .027, z - .148 + i * .013, .106, .074, milk],
      [0, y + .123, z - .281 + i * .013, .005, .006, cream]
    ], 9);
  }
  sweep('nose-crease', 'dark', rust, [
    [-.064, .104, .724, .004], [0, .139, .779, .011], [.064, .104, .724, .004]
  ], 6, { axis: up });
  jaw(shape);
}

function eye({ sweep, surface, stud }, s) {
  // Sample the sclera, iris and reflections on one convex lens. Advancing
  // only along its normal stops the pupils separating at grazing angles.
  const point = (t, h, d) => {
    const lift = .089 * (1 - t * t - (h / .217) ** 2) + d;
    return [s * (.356 + .164 * t + .609 * lift),
      .166 + .106 * t + h, .579 - .131 * t + .792 * lift];
  };
  for (const [label, batch, pigment, k] of [['dragon-eye-socket-', 'dark', ink, 1], ['dragon-eye-0-', 'eye', '#fffbf6', .889]]) {
    surface(label + s, batch, pigment, 13, 9, (u, v) => {
      const t = (u - .5) * 1.989, bulge = (1 - t * t) ** .526;
      const h = (v - .542) * .437 * bulge;
      return [...point(t * k, k * h, k === 1 ? 0 : .006), .628 + .372 * sin(PI * v)];
    });
  }
  const lens = (label, batch, pigment, t, h, d, w, height) => {
    surface(label + s, batch, pigment, 12, 6, (u, v) => {
      const a = u * 2 * PI, r = .013 + .987 * v;
      const x = t + r * cos(a) * w;
      const y = h + r * sin(a) * height - r * cos(a) * w * .089;
      return [...point(x, y, d), .713 + .267 * sin(a) ** 2];
    });
  };
  lens('baby-dragon-iris-', 'dark', gunmetal, -.091, .037, .011, .5, .117);
  lens('baby-dragon-color-', 'eye', '#2179c7', -.091, .034, .016, .427, .101);
  lens('baby-dragon-pupil-', 'eye', '#131939', -.131, .049, .021, .324, .077);
  stud('baby-dragon-glossy-eye-highlight-' + s, 'eye', ice, point(-.217, .091, .022), [.042, .046, .022], 9);
  stud('baby-dragon-secondary-glint-' + s, 'eye', '#7fe0ff', point(-.225, -.002, .02), [.016, .017, .015], 6);
  sweep('dragon-brow-' + s, 'body', amber, [
    [s * .166, .09, .69, .012, .019, honey],
    [s * .247, .207, .644, .026, .035],
    [s * .353, .334, .536, .044, .058],
    [s * .473, .407, .401, .047, .051],
    [s * .544, .351, .261, .013, .016, rust]
  ], 9, { axis: up, shape: (p, a) => .527 + .64 * sin(a * 2) ** 4 });
}

function jaw({ sweep, stack, surface }) {
  // The throat, mouth and lower lip share the jaw hinge from the rig. The
  // upper lip and two small upper teeth remain fixed to the muzzle.
  stack('jaw-open', 'dark', lip, [
    [0, -.729, .592, .114, .171, '#8a3343'], [0, -.628, .579, .211, .256, red],
    [0, -.495, .469, .263, .276, '#932d42'], [0, -.357, .497, .337, .249, ink],
    [0, -.233, .489, .366, .272, ink], [0, -.081, .381, .327, .194, ink]
  ], 13, (p, a) => .398 + .587 * cos(a) ** 2);
  stack('jaw-chin', 'body', amber, [
    [0, -.751, .561, .079, .097, rust], [0, -.699, .578, .204, .227],
    [0, -.631, .553, .253, .259, honey], [0, -.487, .459, .278, .242, rust],
    [0, -.35, .371, .293, .132, lip]
  ], 14, (p, a) => { p.z -= .34 * max(0, p.y + .68) * cos(a); });
  stack('jaw-tongue', 'body', tongue, [
    [0, -.679, .768, .112, .073, red], [0, -.634, .774, .184, .082, 1.124],
    [0, -.573, .743, .177, .079], [0, -.493, .716, .101, .044, '#ac384a'],
    [0, -.474, .703, .026, .037, red]
  ], 12, (p, a) => { p.y += .041 * sin(a) ** 2; });
  sweep('jaw-tongue-crease', 'dark', red, [
    [0, -.484, .734, .004], [0, -.533, .794, .011], [0, -.579, .821, .003]
  ], 5);
  for (const s of sides) {
    sweep('jaw-lip-' + s, 'body', amber, [
      [s * .517, -.047, .392, .031], [s * .408, -.216, .427, .067],
      [s * .333, -.308, .519, .069, .089, honey], [s * .289, -.446, .606, .067, .071],
      [s * .249, -.57, .723, .059, .064], [s * .163, -.679, .824, .044, .049],
      [0, -.696, .833, .04, .047, honey]
    ], 9);
    sweep('smile-' + s, 'dark', lip, [
      [s * .61, .004, .396, .01], [s * .586, -.082, .453, .018],
      [s * .463, -.181, .596, .017], [s * .36, -.278, .775, .021],
      [s * .246, -.324, .973, .017], [s * .126, -.314, 1.109, .012],
      [0, -.273, 1.193, .009]
    ], 7, { axis: up });
    sweep('fang-0-' + s, 'accent', cream, [
      [s * .273, -.271, .936, .091, .061, blush], [s * .257, -.326, .923, .071, .054],
      [s * .247, -.424, .906, .033, .031], [s * .239, -.466, .89, .004]
    ], 9, { axis: up });
    sweep('jaw-fang-' + s, 'accent', cream, [
      [s * .143, -.693, .812, .056, .064, blush],
      [s * .138, -.636, .851, .047, .043], [s * .149, -.528, .876, .004]
    ], 9);
    surface('jaw-cheek-' + s, 'dark', lip, 7, 5, (u, v) => {
      const t = sin(u * PI);
      return [s * (.524 * (1 - u) + .194 * u - .069 * v * t),
        -.061 - .277 * u - v * (.219 * t + .297 * u + .007), .375 + .473 * u - .067 * t,
        .474 + .397 * v];
    });
  }
}

function wing(shape, s) {
  const { sweep, surface } = shape;
  const key = 'wing-' + s + '-';
  const y = s < 0 ? .086 : -.127;
  sweep(key + 'shoulder', 'body', amber, soften([
    [s * .262, 2.179, -.146, .172, .191, rust],
    [s * .647, 2.29 + y, -.219, .184, .143],
    [s * .984, 2.661 + y, -.291, .124, .143, honey],
    [s * 1.194, 3.05 + y, -.309, .084, .093],
    [s * 1.277, 3.391 + y, -.279, .118, .139],
    [s * 1.321, 3.601 + y, -.199, .17, .179, rust]
  ]), 12, { shape: (p, a) => .539 + .786 * cos(a) ** 4 });
  sweep(key + 'arm', 'body', amber, soften([
    [s * 1.147, 3.556 + y, -.219, .101, .141, rust],
    [s * 1.282, 3.609 + y, -.157, .182, .193, honey],
    [s * 1.396, 3.537 + y, -.108, .196, .179],
    [s * 1.644, 3.316 + y, -.102, .129, .142],
    [s * 1.967, 2.931 + y, -.137, .102, .109, honey],
    [s * 2.128, 2.632 + y, -.106, .065, .072],
    [s * 2.219, 2.381 + y, -.087, .007, .01, rust]
  ]), 11, { axis: up, shape: (p, a) => .681 + .447 * sin(a * 2) ** 2 });
  horn(shape, key + 'spur-' + s, [
    [s * 1.378, 3.591 + y, -.122, .16, .167], [s * 1.304, 3.689 + y, -.069, .151, .148],
    [s * 1.241, 3.779 + y, -.031, .103, .11],
    [s * 1.124, 3.912 + y, .039, .046, .054], [s * .996, 3.993 + y, .087, .004]
  ], s);
  const folds = [
    [.691, 2.224, -.199, .116], [1.112, 2.331, -.106, .171],
    [1.627, 2.07, -.183, .411], [2.216, 2.386, -.091, .227]
  ];
  // The three fans share a curved lower edge and fold towards the wrist;
  // changing their incidence gives each a distinct highlight in flight.
  const web = (u, v) => {
    const i = Math.min(2, Math.floor(u * 3)), t = u * 3 - i;
    const [x0, y0, z0, dy] = folds[i], [x1, y1, z1] = folds[i + 1];
    const centre = 1.242 + .134 * u;
    const bow = sin(t * PI);
    const x = (1 - v) * (x0 + t * (x1 - x0)) + v * centre;
    const h = (1 - v) * (y0 + t * (y1 - y0) + dy * bow) + v * 3.554;
    return [s * (x + .233 * (u - .467) * sin(v * PI)), h + y,
      (1 - v) * (z0 + t * (z1 - z0)) - v * .173 - .176 * bow * sin(.49 + v * 2.654)];
  };
  surface(key + 'scalloped-hide', 'body', '#bf451d', 21, 8, (u, v) =>
    [...web(u, v), .377 + .71 * cos(PI * v / 2) + .114 * sin(u * 9 * PI)]);
  for (let i = 1; i < 3; i++) {
    const line = [];
    for (let n = 0; n <= 6; n++) line.push([...web(i / 3, n / 6), .016 + n * .008, .016 + n * .007]);
    sweep(key + 'rib-' + i, 'body', rust, line, 7, { shape: (p, a) => sin(a) > .27 ? lip : .716 + .911 * cos(a) ** 4 });
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .064;
    sweep(key + 'knot-' + i, 'dark', rust, [
      [s * (1.232 + x), 3.479 + y - x, -.152, .012], [s * (1.267 + x), 3.451 + y - x, -.003, .014],
      [s * (1.304 + x), 3.413 + y - x, -.028, .004]
    ], 5);
  }
}

function fist(shape, s) {
  const { sweep, stack } = shape;
  const y = s < 0 ? .069 : -.077;
  sweep('foreleg-' + s, 'body', amber, soften([
    [s * .264, 1.993, -.059, .162, .169, rust], [s * .537, 1.972, -.049, .213, .216],
    [s * .842, 2.079, .032, .237, .202, honey],
    [s * 1.082, 2.204 + y, .13, .169, .182],
    [s * 1.229, 2.224 + y, .246, .216, .231],
    [s * 1.31, 2.358 + y, .354, .223, .236, amber],
    [s * 1.381, 2.431 + y, .477, .176, .187, lip]
  ]), 12, { axis: up, shape: (p, a) => .579 + .74 * sin(2 * a + .368) ** 2 });
  stack('hatchling-raised-fist-' + s, 'body', honey, soften([
    [s * 1.328, 2.104 + y, .541, .114, .139, rust], [s * 1.424, 2.157 + y, .597, .232, .229],
    [s * 1.473, 2.337 + y, .573, .322, .257],
    [s * 1.497, 2.536 + y, .569, .339, .281, lemon],
    [s * 1.484, 2.799 + y, .527, .293, .257],
    [s * 1.426, 2.928 + y, .47, .211, .197],
    [s * 1.387, 2.961 + y, .473, .099, .121, amber]
  ]), 14, (p, a) => .617 + .443 * cos(2 * a + s * .674) ** 4);
  for (let i = 0; i < 3; i++) {
    const h = 2.283 + y + i * .211, x = 1.302 + .039 * sin(i * 1.671), z = .805 - .076 * (i - 1) ** 2;
    sweep(`fist-curled-finger-${s}-${i}`, 'body', honey, [
      [s * (x + .378), h + .063, z - .187, .064, .071, amber],
      [s * (x + .306), h + .039, z + .026, .126, .119, 1.069],
      [s * (x + .137), h + .009, z + .069, .142, .121],
      [s * x, h + .007, z + .032, .139, .144],
      [s * (x - .066), h + .017, z - .069, .111, .124],
      [s * (x - .028), h + .009, z - .188, .069, .074, rust]
    ], 10, { axis: up, shape: (p, a) => .48 + .583 * cos(a) ** 2 });
    if (i < 2) sweep(`finger-crease-${s}-${i}`, 'dark', lip, [
      [s * (x - .038), h + .1, z + .079, .012],
      [s * (x + .124), h + .118, z + (i ? .122 : .188), .011],
      [s * (x + .234), h + .147, z + (i ? .089 : .133), .004]
    ], 6, { axis: up });
  }
  sweep('hatchling-thumb-' + s, 'body', honey, [
    [s * 1.363, 2.643 + y, .497, .149, .153, amber],
    [s * 1.204, 2.729 + y, .641, .181, .171],
    [s * 1.123, 2.678 + y, .781, .137, .162, lemon],
    [s * 1.134, 2.623 + y, .894, .123, .139],
    [s * 1.181, 2.544 + y, .961, .072, .077, rust]
  ], 11, { axis: up, shape: (p, a) => .639 + .541 * sin(a) ** 2 });
  horn(shape, 'fist-claw-' + s, [
    [s * 1.146, 2.615 + y, .837, .116, .121], [s * 1.154, 2.597 + y, .948, .113, .117],
    [s * 1.189, 2.513 + y, 1.014, .093, .079], [s * 1.186, 2.377 + y, 1.077, .042, .046],
    [s * 1.147, 2.258 + y, 1.107, .005, .006]
  ], s);
  for (let i = 0; i < 3; i++) {
    const x = s * (.636 + .057 * i);
    sweep(`dragon-wrist-fold-${s}-${i}`, 'dark', rust, [
      [x, 2.031 + i * .042, .121, .006], [x + s * .054, 2.094 + i * .023, .216, .01],
      [x + s * .107, 2.144 + i * .013, .149, .003]
    ], 5);
    const h = 2.776 + y + .044 * i;
    sweep(`thumb-crease-${s}-${i}`, 'dark', rust, [
      [s * 1.371, h, .72 - i * .026, .004], [s * 1.431, h + .017, .896 - i * .044, .011],
      [s * 1.559, h - .024, .79 - i * .052, .004]
    ], 5, { axis: up });
  }
}

function foot(shape, s) {
  const { sweep, stack } = shape;
  const lift = s < 0 ? .074 : -.053;
  stack('haunch-' + s, 'body', amber, soften([
    [s * .749, .564, -.029, .233, .241, rust],
    [s * .856, .686, .001, .338, .384], [s * .87, .984, .062, .412, .414],
    [s * .849, 1.2, .158, .413, .396, honey], [s * .818, 1.511, .249, .369, .357],
    [s * .802, 1.709 + lift, .306, .261, .257, lemon],
    [s * .867, 1.761 + lift, .312, .098, .103, amber]
  ]), 14, (p, a) => .634 + .461 * sin(2 * a + s * .776) ** 2);
  for (let i = 0; i < 4; i++) {
    const x = s * (.72 + i * .067), h = 1.554 - i * .023 + lift;
    sweep(`knee-fold-${s}-${i}`, 'dark', rust, [
      [x, h + .142, .472, .004], [x, h + .031, .596 + .007 * i, .011],
      [x + s * .012, h - .019, .56, .004]
    ], 6);
  }
  stack('dragon-foot-' + s, 'body', honey, soften([
    [s * .758, .242, .797, .154, .127, lip], [s * .768, .329, .858, .307, .236, rust],
    [s * .783, .573, .841, .463, .369], [s * .859, .851, .824, .524, .407, lemon],
    [s * .901, 1.061, .842, .557, .367], [s * .929, 1.217, .932, .541, .312],
    [s * .957, 1.309, 1.047, .38, .131, rust]
  ]), 16, (p, a, i) => {
    p.y -= s * sin(a) * i * .006;
    return .532 + .451 * cos(a) + .239 * sin(2 * a) ** 4;
  });
  sweep('dragon-heel-pad-' + s, 'body', blush, [
    [s * .757, .551, 1.063, .191, .201, rust], [s * .766, .584, 1.151, .249, .246],
    [s * .773, .61, 1.229, .241, .245], [s * .781, .627, 1.251, .179, .181, 1.141],
    [s * .791, .631, 1.262, .076, .071]
  ], 15, { fixed: [0, 0, 1], shape: (p, a) => .657 + .311 * cos(a) ** 2 });
  for (let i = -1; i <= 1; i++) {
    const x = .934 + i * .333, y = 1.191 - i * .037;
    sweep(`dragon-toe-${s}-${i}`, 'body', honey, [
      [s * (x - .073), y - .227, .853, .143, .159, amber],
      [s * (x - .037), y - .096, .991, .183, .191], [s * x, y, 1.049, .193, .166],
      [s * (x + .037), y + .093, 1.103, .139, .139, rust]
    ], 11, { shape: (p, a) => .511 + .461 * cos(a) ** 2 });
    horn(shape, `claw-${i}-${s}`, [
      [s * x, y - .061, 1.077, .127, .141], [s * x, y + .013, 1.124, .169, .161],
      [s * (x + .039), y + .111, 1.163, .166, .164],
      [s * (x + .104 + .037 * i), y + .222, 1.199, .129, .121],
      [s * (x + .172 + .076 * i), y + .336 - .043 * i, 1.236, .074, .063],
      [s * (x + .266 + .123 * i), y + .431 - .092 * i, 1.272, .003, .004]
    ], s);
  }
}
