import { Vector3 } from 'three';
import { between, frame, sculptor, soften, up } from './HologramSculpt.js';
import { grip } from './HologramArmour.js';

const { abs, sin, cos, PI, max } = Math;
const sides = [-1, 1];
const brown = '#76503a', dun = '#93694f', umber = '#583423', shadow = '#241515';
const red = '#d62031', redShade = '#5d0b19', black = '#141523';
const gold = '#c8b337', light = '#ffee89', bronze = '#694016';

export function buildBull(build) {
  const shape = sculptor(build);
  const local = sculptor(build, frame([.036, 3.088, .054], [.137, -.017, -.026]));
  oxFace(local);
  oxHelmet(local);
  oxChest(shape);
  for (const s of sides) {
    oxHorn(local, s);
    oxPauldron(shape, s);
    oxLeg(shape, s);
  }
  oxAxe(build, shape);
}

// A faceted nose pad, slotted nostrils, heavy jowls and narrowed eyes keep
// the face readable through the V in the existing helmet.
function oxFace({ stack, sweep, surface }) {
  stack('ox-heavy-bovine-head', 'body', brown, soften([
    [0, -.446, .128, .123, .136, shadow],
    [0, -.368, .089, .187, .204, .74], [0, -.283, .037, .237, .252],
    [0, -.187, .009, .279, .269, 1.21], [0, -.049, 0, .298, .286],
    [0, .048, -.006, .282, .309, .66], [0, .227, -.032, .277, .286, .42],
    [0, .324, -.017, .226, .226, .28]
  ]), 16, (p, a) => .58 + .42 * cos(4 * a) ** 2);
  stack('ox-long-brown-muzzle', 'body', brown, soften([
    [0, -.394, .371, .084, .073, .49], [0, -.338, .362, .164, .138, .77],
    [0, -.263, .337, .193, .186, 1.23], [0, -.192, .301, .171, .194, .9],
    [0, -.097, .253, .118, .168, 1.22], [0, .008, .238, .103, .14],
    [0, .104, .201, .077, .117, .61]
  ]), 16, (p, a, i) => {
    p.z += .027 * sin(2 * a) ** 2;
    if (i > 8) p.y += .051 * sin(a) ** 2;
    return .57 + .42 * cos(4 * a);
  });
  stack('ox-blunt-nasal-pad', 'body', umber, [
    [0, -.361, .472, .056, .031, .44], [0, -.324, .475, .117, .079],
    [0, -.265, .479, .159, .097, 1.17], [0, -.208, .48, .131, .069, .91],
    [0, -.175, .453, .071, .054, .56]
  ], 16, (p, a, i) => {
    p.z += sin(2 * a) ** 2 * .013;
    p.y += sin(a) ** 2 * (i > 2 ? .017 : .036);
    return .78 + .22 * cos(a * 2);
  });
  stack('ox-lower-jowl', 'body', brown, [
    [0, -.488, .244, .067, .056, shadow], [0, -.451, .241, .135, .111, .74],
    [0, -.413, .269, .166, .173, .94], [0, -.385, .309, .162, .154, 1.1],
    [0, -.349, .313, .136, .127, .46]
  ], 14);
  sweep('ox-dark-bovine-mouth', 'dark', shadow, soften([
    [-.162, -.333, .352, .004], [-.118, -.359, .449, .018],
    [-.057, -.377, .47, .013], [0, -.391, .475, .017],
    [.057, -.377, .47, .013], [.118, -.359, .449, .018],
    [.162, -.333, .352, .004]
  ]), 7, { axis: up });
  sweep('ox-central-nose-fold', 'dark', shadow, [
    [0, -.193, .522, .004], [0, -.269, .576, .008],
    [0, -.326, .557, .009], [0, -.354, .503, .002]
  ], 6);
  for (const s of sides) {
    sweep('ox-black-nostril-' + s, 'dark', '#200e0a', soften([
      [s * .047, -.308, .555, .007], [s * .067, -.283, .563, .026, .016],
      [s * .088, -.239, .554, .027, .018], [s * .118, -.218, .531, .018, .014],
      [s * .139, -.211, .51, .004, .008]
    ]), 8);
    sweep('ox-nostril-arc-' + s, 'body', dun, [
      [s * .062, -.301, .558, .003], [s * .117, -.27, .545, .012],
      [s * .132, -.231, .53, .014], [s * .118, -.208, .514, .009],
      [s * .076, -.207, .536, .004]
    ], 7);
    sweep('ox-bovine-facial-fold-' + s, 'body', brown, soften([
      [s * .116, -.283, .371, .038, .064, .65],
      [s * .142, -.193, .298, .061, .128, 1.24],
      [s * .171, -.103, .244, .057, .109, .94],
      [s * .224, -.022, .164, .038, .078, .59]
    ]), 9);
    sweep('ox-dark-eye-socket-' + s, 'dark', shadow, [
      [s * .059, -.051, .354, .013], [s * .105, -.019, .332, .042, .027],
      [s * .167, .019, .292, .067, .041],
      [s * .22, .074, .233, .039, .057], [s * .234, .111, .203, .006, .027]
    ], 8, { axis: up });
    surface('ox-narrow-red-eye-' + s, 'eye', '#f32c20', 8, 3, (u, v) => {
      const t = .042 + .958 * u;
      return [s * (.076 + .142 * t), -.036 + .129 * t ** 1.61 - .037 * sin(PI * (t - .006)) * (1 - v),
        .376 - .108 * t ** 1.18 + .01 * sin(PI * v), .64 + .594 * v];
    });
    sweep('ox-glowing-pupil-' + s, 'eye', '#ffec9c', [
      [s * .136, -.029, .344, .004], [s * .157, -.002, .332, .011, .012],
      [s * .168, .021, .314, .005]
    ], 7);
    sweep('ox-sloping-brow-' + s, 'body', brown, [
      [s * .041, -.023, .347, .029, .033, .73], [s * .139, .069, .302, .036, .054, 1.24],
      [s * .24, .148, .214, .053, .071, .71], [s * .261, .213, .139, .012, .031, .38]
    ], 8, { axis: up });
  }
}

function oxHelmet({ stack, sweep, surface, stud }) {
  stack('ox-red-high-helmet-crown', 'accent', red, soften([
    [0, -.156, -.038, .311, .32, redShade], [0, -.06, -.036, .353, .354, .73],
    [0, .137, -.036, .382, .364, .64], [0, .278, -.043, .392, .371, 1.04],
    [0, .424, -.061, .376, .356, 1.28], [0, .537, -.074, .32, .326, .96],
    [0, .63, -.073, .236, .269, 1.14], [0, .682, -.046, .143, .173],
    [0, .698, -.02, .071, .1, .61]
  ]), 20, (p, a, i) => {
    if (i < 9) p.y += .346 * max(0, cos(a)) ** 4;
    return .69 + .31 * cos(4 * a);
  });
  const point = (s, u, v) => {
    const x = .302 * u * (1 - .761 * v ** 3);
    return [s * x, .04 + .284 * u + v * (.664 - .337 * u),
      .438 - .121 * u * u - .286 * v ** 2 + .038 * sin(PI * u) * sin(PI * v),
      u < .09 ? .49 : .76 + .52 * sin(3 * PI * u + .56 * v)];
  };
  for (const s of sides) {
    surface('ox-russet-helmet-face-' + s, 'accent', red, 12, 9, (u, v) => point(s, u, v));
    const rim = (t, y, z, w, shade) => {
      const [x0, y0, z0] = point(s, t, 0);
      return [x0, y0 + y + .021 * sin(PI * t), z0 + z, w, w * .69, shade];
    };
    sweep('ox-black-visor-inset-' + s, 'dark', shadow, [
      rim(0, -.067, -.019, .036, .55), rim(.37, -.046, -.027, .064),
      rim(.742, -.039, -.029, .074), rim(1, -.043, -.041, .043)
    ], 8, { axis: up });
    sweep('ox-visor-lining-' + s, 'body', '#ebce55', [
      rim(0, -.061, .003, .026), rim(.289, -.021, .016, .056),
      rim(.677, -.002, .014, .053), rim(.935, -.008, .009, .042),
      rim(1, -.021, -.003, .011)
    ], 11, { axis: up });
    sweep('ox-gold-v-shaped-visor-' + s, 'accent', gold, [
      rim(0, -.037, .01, .043, bronze), rim(.174, -.031, .038, .058, 1.34),
      rim(.372, -.012, .034, .056), rim(.581, -.006, .029, .052),
      rim(.836, .001, .026, .053, 1.23), rim(.98, .003, .012, .042, .87),
      rim(1, .006, -.004, .024, bronze)
    ], 11, { axis: up });
    sweep('ox-helmet-inset-' + s, 'dark', redShade, [
      [s * .009, .128, .441, .009], [s * .059, .277, .418, .019],
      [s * .083, .395, .368, .022], [s * .119, .579, .291, .004]
    ], 7);
    sweep('ox-red-helmet-cheek-' + s, 'accent', red, soften([
      [s * .183, -.384, .134, .071, .154, .41], [s * .259, -.32, .113, .106, .222],
      [s * .316, -.212, .091, .124, .257, 1.28], [s * .34, -.091, .036, .106, .259],
      [s * .354, .096, -.017, .093, .293, .92], [s * .343, .254, -.03, .099, .316, .71],
      [s * .313, .359, -.027, .084, .241, .54]
    ]), 12, { fixed: up, shape: (p, a) => .67 + .33 * sin(2 * a + s * .47) });
    const guard = [
      [s * .129, -.366, .351, .026, .051, bronze], [s * .184, -.309, .354, .038, .063],
      [s * .217, -.199, .348, .044, .058, 1.14], [s * .223, -.064, .32, .039, .049],
      [s * .239, .051, .308, .044, .053], [s * .263, .183, .306, .046, .054, 1.22],
      [s * .273, .295, .302, .061, .053, .86], [s * .283, .379, .242, .053, .049],
      [s * .254, .483, .189, .041, .062, 1.26], [s * .157, .611, .147, .049, .047],
      [s * .049, .686, .121, .059, .039, bronze]
    ];
    sweep('ox-gold-cheek-rim-' + s, 'accent', gold, soften(guard), 11);
    for (const i of [1, 4, 6, 8, 9]) {
      const [x, y, z, , r] = guard[i];
      rivet(stud, `ox-guard-stud-${s}-${i}`, [x, y, z + r], i === 6 ? .029 : .02);
    }
    sweep('ox-gold-cheek-guard-' + s, 'accent', gold, [
      [s * .173, -.339, .282, .026, .069, .72],
      [s * .326, -.239, .281, .044, .071],
      [s * .418, -.123, .223, .039, .064, 1.21],
      [s * .441, -.089, .087, .016, .044, .67]
    ], 8, { axis: up });
  }
  stack('ox-gold-crown-kite', 'accent', gold, [
    [0, .268, .454, .016, .011, bronze], [0, .316, .431, .079, .051],
    [0, .537, .338, .156, .062, 1.26], [0, .622, .261, .122, .067],
    [0, .704, .151, .058, .042, bronze]
  ], 8, (p, a) => .71 + .42 * cos(2 * a));
  stack('ox-helmet-central-gold-spike', 'accent', light, [
    [0, .394, .439, .017, .012, bronze], [0, .468, .414, .071, .073, gold],
    [0, .557, .392, .09, .101, 1.11], [0, .694, .379, .059, .072],
    [0, .842, .371, .033, .038, 1.29], [0, .957, .39, .003, .004, .77]
  ], 10, (p, a) => .63 + .52 * sin(a + .671));
  sweep('ox-helmet-spike-shadow', 'dark', bronze, [
    [0, .477, .479, .007], [0, .557, .492, .015], [0, .687, .452, .013],
    [0, .819, .414, .006], [0, .921, .397, .001]
  ], 5);
  rivet(stud, 'ox-helmet-central-rivet', [0, .334, .483], .036);
  rivet(stud, 'ox-helmet-visor-rivet', [0, .007, .495], .039);
}

function rivet(stud, label, [x, y, z], r) {
  stud(label + '-seat', 'dark', bronze, [x, y, z], [r * 1.32, r * 1.32, r * .54], 7);
  stud(label + '-nail', 'accent', light, [x, y + r * .14, z + r * .28], [r, r, r * .72], 7);
}

function oxHorn({ sweep, stud }, s) {
  const horn = soften([
    [.324, .323, -.043, .134, .146, .51], [.423, .351, -.048, .131, .137, 1.06],
    [.559, .354, -.056, .127, .129, .53], [.819, .38, -.078, .112, .121, 1.16],
    [1.07, .433, -.091, .091, .107, 1.12], [1.288, .513, -.091, .058, .073, 1.21],
    [1.45, .589, -.067, .034, .046, .93], [1.537, .657, -.024, .004, .005, light]
  ]).map(([x, ...row]) => [s * x, ...row]);
  sweep('ox-long-swept-gold-horn-' + s, 'accent', gold, horn, 15, {
    axis: up, shape: (p, a) => .634 + .48 * sin(a) + .1 * cos(2 * a)
  });
  sweep('ox-horn-groove-' + s, 'dark', bronze, horn.map(([x, y, z, r, d]) =>
    [x, y - .481 * r, z + .871 * d, .112 * r, .116 * d]), 6, { axis: up });
  sweep('ox-horn-reflection-' + s, 'accent', light, horn.map(([x, y, z, r, d]) =>
    [x, y + .617 * r, z + .776 * d, .068 * r, .104 * d]), 5, { axis: up });
  sweep('ox-gold-horn-collar-' + s, 'accent', gold, [
    [s * .31, .346, -.044, .124, .149, bronze], [s * .361, .346, -.044, .191, .201],
    [s * .415, .346, -.044, .189, .197, 1.14], [s * .447, .346, -.044, .137, .15, bronze],
    [s * .493, .346, -.044, .136, .147, red], [s * .559, .346, -.044, .139, .143, red],
    [s * .567, .346, -.044, .136, .14, bronze], [s * .579, .346, -.044, .167, .168, 1.29],
    [s * .633, .346, -.044, .16, .161], [s * .655, .346, -.044, .127, .126, bronze]
  ], 14, { axis: up });
  for (const [j, x] of [.389, .601].entries()) for (let i = 0; i < 3; i++) {
    const a = i * .876 - .876, r = .189 - j * .031;
    rivet(stud, `ox-horn-ferrule-${s}-${j}-${i}`, [s * x, .346 + r * sin(a), -.044 + r * cos(a)], .025);
  }
}

function oxChest({ stack, sweep }) {
  stack('ox-massive-brown-trunk', 'body', brown, [
    [0, 1.031, -.062, .233, .181, shadow], [0, 1.177, -.061, .437, .286, .72],
    [0, 1.421, -.044, .473, .334], [0, 1.621, -.024, .471, .333, .67],
    [0, 1.847, .016, .548, .409, .81], [0, 2.146, .046, .685, .442, 1.13],
    [0, 2.353, .094, .798, .414], [0, 2.529, .104, .721, .339, .74],
    [0, 2.666, .106, .576, .296], [0, 2.764, .117, .347, .214, .62],
    [0, 2.914, .143, .249, .198, .41]
  ], 16, (p, a) => .87 + .13 * cos(4 * a));
  stack('ox-red-chest-cuirass', 'accent', red, [
    [0, 1.527, -.031, .439, .321, bronze], [0, 1.551, -.029, .502, .354, gold],
    [0, 1.631, -.021, .529, .396, redShade], [0, 1.795, -.014, .597, .461],
    [0, 2.022, .027, .71, .513, .77], [0, 2.311, .053, .742, .548, 1.27],
    [0, 2.46, .084, .757, .495, 1.04], [0, 2.539, .083, .677, .452, .87],
    [0, 2.608, .081, .499, .398, redShade], [0, 2.665, .078, .41, .367, gold],
    [0, 2.668, .078, .361, .297, bronze]
  ], 20, (p, a, i) => {
    p.z += max(0, cos(a)) * .153 * sin(a * 2) ** 2 * sin(PI * i / 10);
    p.y += .067 * sin(a) ** 2;
    return .66 + .42 * cos(4 * a);
  });
  sweep('ox-gold-chest-border', 'accent', gold, soften([
    [-.556, 2.647, .251, .024], [-.438, 2.637, .418, .052], [-.267, 2.56, .517, .061],
    [0, 2.512, .571, .068], [.267, 2.56, .517, .061], [.438, 2.637, .418, .052],
    [.556, 2.647, .251, .024]
  ]), 10, { axis: up });
  stack('ox-inferred-red-belt', 'accent', red, [
    [0, 1.206, -.052, .424, .316, bronze], [0, 1.24, -.051, .501, .353, gold],
    [0, 1.296, -.048, .527, .361, 1.15], [0, 1.382, -.04, .524, .362],
    [0, 1.419, -.035, .522, .361, gold], [0, 1.448, -.031, .453, .318, bronze]
  ], 16);
  stack('ox-inferred-gold-belt-buckle', 'accent', gold, [
    [0, 1.172, .331, .037, .043, bronze], [0, 1.284, .306, .16, .081, 1.11],
    [0, 1.386, .309, .142, .079], [0, 1.45, .34, .071, .052, bronze]
  ], 8);
}

function oxPauldron({ stack, sweep, stud }, s) {
  const x = s * .781, y = 2.691, z = .226 - s * .022;
  stack('ox-red-shoulder-pauldron-' + s, 'accent', red, [
    [x, y - .169, z, .324, .312, .21], [x, y - .154, z, .411, .384, redShade],
    [x, y - .103, z, .448, .423, .71], [x, y + .021, z, .452, .448],
    [x, y + .199, z, .423, .408, 1.23], [x, y + .336, z, .366, .354],
    [x, y + .436, z, .273, .293, 1.14], [x, y + .483, z, .212, .216, .81],
    [x, y + .51, z, .124, .143, redShade], [x, y + .526, z, .054, .069, bronze]
  ], 20, (p, a, i) => {
    const t = i / 9;
    p.x -= s * .098 * t ** 3;
    p.y += (.159 * cos(a) - .142 * s * sin(a)) * (1 - t);
    return .786 + .27 * sin(a * 3);
  });
  const point = (a, h = 0, d = .445) => [
    x + s * d * sin(a), y - .11 + .159 * cos(a) - .143 * sin(a) + h, z + d * cos(a)
  ];
  const path = Array.from({ length: 25 }, (_, i) => [...point(i * PI / 12), .074, .063, 1.08]);
  sweep('ox-flared-gold-trim-' + s, 'body', '#ddb646',
    path.map(([x, y, z]) => [x, y, z, .079, .058]), 8, { cap: false });
  sweep('ox-pauldron-rolled-edge-' + s, 'accent', gold, path, 9,
    { axis: up, cap: false, shape: (p, a) => .84 + .36 * sin(a) });
  for (let i = 0; i < 6; i++) {
    const a = i * .386 - .914;
    rivet(stud, `ox-pauldron-rivet-${s}-${i}`, point(a, .007, .502), .033);
  }
  sweep('ox-gold-trim-ridge-' + s, 'accent', gold, soften([
    [s * .381, 2.62, z + .19, .052], [s * .474, 2.734, z + .266, .086],
    [s * .536, 2.874, z + .267, .083], [s * .677, 2.973, z + .223, .091],
    [s * .763, 3.041, z + .079, .087], [s * .83, 3.018, z - .169, .082],
    [s * .9, 2.912, z - .284, .051]
  ]), 8, { shape: (p, a) => { p.y += .137; return .68 + .41 * sin(a); } });
  for (const [j, [dx, dy, dz]] of [[.476, 2.886, .345], [.564, 3.024, .334], [.664, 3.124, .316]].entries()) {
    rivet(stud, `ox-shoulder-rivet-${s}-${j}`, [s * dx, dy, z + dz], .032);
  }
  sweep('ox-pauldron-upper-flare-' + s, 'accent', light, [
    [s * .748, 3.019, z + .071, .11, .131, bronze],
    [s * .764, 3.085, z + .064, .093, .108, gold],
    [s * .787, 3.219, z + .036, .052, .063, 1.12],
    [s * .764, 3.334, z, .003, .005, .74]
  ], 10, { shape: (p, a) => { p.y += .137; return .71 + .42 * cos(a * 2 + s * .394); } });
}

// Preserve the lower body already present beyond the cropped bust, including
// the brown hide, red greaves and the two lobes of each dark hoof.
function oxLeg({ sweep, stack }, s) {
  const x = .501 * s, z = -.204 * s;
  sweep('ox-inferred-brown-thigh-' + s, 'body', brown, soften([
    [s * .218, 1.372, -.061, .166, .161, .41],
    [s * .283, 1.21, -.079, .258, .277, .76],
    [s * .361, 1.041, .019 + z * .61, .282, .292, 1.08],
    [s * .427, .837, .116 + z, .231, .224], [x, .708, .131 + z, .174, .169, .61]
  ]), 12, { shape: (p, a, i) => {
    p.z += .021 * cos(3 * a + i * .178);
    return .76 + .24 * cos(a * 3);
  } });
  stack('ox-inferred-brown-shin-' + s, 'body', brown, [
    [x * 1.182, .173, z - .127, .099, .148, .48],
    [x * 1.152, .267, z - .097, .134, .124],
    [x * 1.129, .363, z - .176, .151, .146, .93],
    [x * 1.087, .539, z - .096, .194, .211, 1.11],
    [x * 1.013, .644, z + .021, .206, .224, .77],
    [x, .78, z + .081, .158, .163, .49]
  ], 10);
  stack('ox-inferred-red-greave-' + s, 'accent', red, [
    [x * 1.195, .219, z - .054, .114, .14, bronze],
    [x * 1.162, .278, z - .064, .163, .186, gold],
    [x * 1.152, .317, z - .083, .169, .189, redShade],
    [x * 1.115, .437, z - .06, .228, .25, 1.26],
    [x * 1.072, .573, z + .021, .246, .264],
    [x * 1.054, .616, z + .036, .259, .261, bronze],
    [x, .652, z + .083, .248, .274, gold],
    [x, .714, z + .091, .249, .284],
    [x, .794, z + .116, .231, .271, 1.28],
    [x, .872, z + .181, .126, .187, redShade],
    [x, .891, z + .239, .102, .139, gold],
    [x, .923, z + .283, .023, .079, bronze]
  ], 12, (p, a, i) => {
    p.y += cos(a) * sin(PI * i / 11) * .046;
    return .71 + .29 * cos(2 * a);
  });
  for (const lobe of sides) {
    const cx = x * 1.196 + lobe * .114;
    stack(`ox-inferred-dark-hoof-${s}-${lobe}`, 'dark', '#352922', [
      [cx, .039, z + .113, .089, .201, .47], [cx, .053, z + .123, .114, .238, .74],
      [cx, .114, z + .134, .127, .242, 1.16], [cx, .177, z + .082, .119, .216],
      [cx - lobe * .039, .213, z - .016, .113, .198, .89],
      [cx - lobe * .043, .261, z - .089, .084, .129, .43]
    ], 12, (p, a) => {
      p.x += s * .078 * cos(a) + lobe * .018;
      return .86 + .21 * cos(a * 2);
    });
  }
}

function oxAxe(build, { sweep }) {
  // The axis is shared by the shaft, the hands and the wrist anchors. At full
  // extension the swing clears both the muzzle and the curved horn collars.
  const basis = frame([-.19, 1.978, 1.271], [.287, .019, -.827]);
  const shaft = sculptor(build, basis);
  shaft.stack('axe-ox-green-handle', 'body', '#2c6541', [
    [0, -.677, 0, .051, .058, shadow], [0, -.641, 0, .101, .097, .76],
    [0, -.583, 0, .094, .087, 1.34], [0, -.524, 0, .079, .081],
    [0, .397, 0, .081, .079], [0, .467, 0, .103, .091, .67],
    [0, .576, 0, .079, .08, .56]
  ], 12);
  for (const s of sides) {
    const elbow = s < 0 ? [-.873, 1.607, .569] : [.932, 1.747, .467];
    const hand = basis.clone().multiply(frame([0, s < 0 ? -.269 : .145, 0], [0, s < 0 ? .609 : -.851, 0]))
      .scale(new Vector3(1.702, 1.673, 1.711));
    const wrist = new Vector3(-.022, -.018, s < 0 ? -.152 : -.126).applyMatrix4(hand).toArray();
    const at = between([s * .717, 2.414, .018], elbow), lower = between(elbow, wrist);
    const prefix = 'ox-gripping-';
    sweep(prefix + 'upper-muscle-' + s, 'body', brown, soften([
      at(-.137, .154, .183, .44), at(.037, .234, .238, .83),
      at(.176, .273, .289, 1.23), at(.358, .277, .263, .97),
      at(.549, .267, .249), at(.702, .246, .235, 1.12),
      at(.831, .211, .213, .78), at(1, .204, .197, .69),
      at(1.121, .137, .166, .41)
    ]), 20, { shape: (p, a, i) => {
      const t = sin(PI * i / 16), belly = max(0, -cos(a)) ** 3;
      p.x += s * t * (.071 - .045 * belly);
      p.z += (.068 * belly + .019 * cos(a * 2)) * t * t;
      p.y += .017 * t * sin(2 * a);
      return .71 + .26 * cos(3 * a) + .53 * belly * t;
    } });
    sweep(prefix + 'forearm-' + s, 'body', brown, soften([
      lower(-.166, .094, .123, .38), lower(-.092, .187, .204, .57),
      lower(.047, .251, .261), lower(.202, .263, .274, 1.07),
      lower(.331, .278, .293, 1.23), lower(.442, .256, .261),
      lower(.617, .226, .238), lower(.761, .179, .192, .67),
      lower(.932, .129, .147, .59)
    ]), 14, { shape: (p, a, i) => {
      p.y -= .088 * sin(PI * i / 16);
      p.z += .064 * sin(PI * i / 16);
      return .61 + .39 * cos(3 * a);
    } });
    sweep(prefix + 'forearm-ridge-' + s, 'body', brown, [
      lower(.024, .061, .031, .43), lower(.163, .101, .097, .71),
      lower(.331, .148, .124, 1.14), lower(.539, .091, .109, .93),
      lower(.712, .057, .078, .41)
    ], 8, { shape: (p, a, i) => {
      p.z += .145;
      p.y -= .097 * sin(i * PI / 4);
      p.x += s * .061;
    } });
    sweep(prefix + 'gold-wrist-cuff-' + s, 'accent', red, [
      lower(.581, .247, .259, bronze), lower(.609, .28, .293, light),
      lower(.644, .284, .292, gold), lower(.679, .264, .278, redShade),
      lower(.734, .257, .272), lower(.85, .229, .241, 1.34),
      lower(.892, .21, .22, redShade), lower(.91, .224, .226, gold),
      lower(.939, .221, .224, light), lower(.973, .179, .187, bronze)
    ], 14, { shape: (p, a, i) => {
      p.y -= .067 * (1 - i / 9);
      p.z += .054 * (1 - i / 9);
      return .73 + .36 * cos(2 * a);
    } });
    const [x, y, z] = wrist;
    const palm = new Vector3(-.026, -.009, -.067).applyMatrix4(hand);
    sweep(prefix + 'wrist-' + s, 'body', dun, [
      lower(.76, .121, .121, .61), lower(.91, .14, .138, .78),
      [x, y, z, .131, .13], [...palm.toArray(), .115, .121, .76]
    ], 9);
    grip(sculptor(build, hand), prefix + 'fist-' + s, brown);
  }
  shaft.stack('axe-ox-green-guard', 'dark', '#28683e', [
    [0, .373, 0, .106, .089, shadow], [0, .404, 0, .312, .112],
    [0, .432, 0, .354, .116, 1.53], [0, .464, 0, .31, .117],
    [0, .481, 0, .105, .096, .52]
  ], 12);
  shaft.stud('axe-ox-guard-boss', 'accent', '#184c35', [0, .426, .104], [.078, .077, .042], 10);
  shaft.stud('axe-ox-guard-nail', 'accent', '#4b8651', [0, .426, .143], [.038, .036, .021], 9);
  const blade = sculptor(build, frame([-.047, -.038, .132], [.004, .008, .002]));
  blade.stack('axe-ox-dark-angular-socket', 'dark', black, [
    [.22, 2.181, 1.292, .012, .073, .49], [.228, 2.244, 1.29, .137, .093],
    [.26, 2.311, 1.284, .229, .121, 1.46], [.214, 2.462, 1.267, .232, .127, .81],
    [.201, 2.567, 1.251, .173, .121, .74], [.109, 2.66, 1.244, .047, .067, .51]
  ], 7, (p, a, i) => { if (i === 0 || i > 3) p.y -= .081 * sin(a); });
  blade.sweep('axe-ox-raised-socket-spur', 'accent', '#dae7f0', [
    [.331, 2.112, 1.398, .006, .004, .63], [.271, 2.241, 1.386, .042, .023],
    [.109, 2.377, 1.386, .038, .034, 1.26], [.061, 2.542, 1.351, .026, .049],
    [.049, 2.67, 1.341, .007, .01, .78]
  ], 8);
  blade.sweep('axe-ox-silver-socket-boss', 'accent', '#bccdd5', [
    [.282, 2.206, 1.377, .041, .016, black], [.241, 2.311, 1.399, .113, .058],
    [.23, 2.431, 1.372, .109, .071, 1.41], [.246, 2.474, 1.371, .03, .014, black]
  ], 11);
  // A pair of chisel-ground blades. Separate bevels and a recessed black
  // fuller follow the curved edge all the way to its point on either face.
  for (const upper of [true, false]) {
    const curve = upper ? [
      [.247, 2.416, 1.259, .241, .088, .46], [.403, 2.602, 1.277, .216, .096],
      [.632, 2.811, 1.298, .207, .093, 1.19], [.943, 3.032, 1.32, .156, .076, 1.09],
      [1.231, 3.202, 1.296, .091, .053], [1.447, 3.295, 1.287, .061, .026],
      [1.573, 3.331, 1.268, .004, .004, 1.23]
    ] : [
      [.363, 2.353, 1.219, .163, .071, .68], [.641, 2.411, 1.222, .176, .081, 1.16],
      [.958, 2.517, 1.235, .159, .076, 1.24], [1.294, 2.617, 1.251, .131, .053],
      [1.477, 2.698, 1.259, .068, .028], [1.613, 2.782, 1.232, .003, .005, 1.15]
    ];
    const name = upper ? 'axe-ox-double-swept-silver-blade' : 'axe-ox-lower-silver-edge';
    blade.sweep(name, 'accent', '#dceefa', soften(curve), 16, { axis: up, shape: (p, a) => {
      const ridge = abs(sin(a));
      return ridge < .16 ? .089 : ridge < .56 ? .47 : 1.5;
    } });
    blade.sweep(name + '-flute', 'dark', '#171824', soften(curve.map(([x, y, z, w, d]) => [
      x, y, z + d, .126 * w, .127 * d
    ])), 5, { axis: up });
  }
}
