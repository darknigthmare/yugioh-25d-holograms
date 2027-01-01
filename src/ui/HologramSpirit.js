import { Vector3 } from 'three';
import { between, frame, sculptor, soften, up } from './HologramSculpt.js';
import { closedHand } from './HologramGauntlet.js';

const sides = [-1, 1], { sin, cos, abs, PI } = Math;
const blue = '#64b5df', azure = '#46a6dd', contour = '#275077', lash = '#151937';
const goldHair = '#bd8f2b', amber = '#d7a12d', straw = '#ffdc7f', bronze = '#73511a';
const silk = '#477d49', brocade = '#548453', ivory = '#e4e9dc', shade = '#8fa5be';

export function buildPrayingElf(build) {
  const local = sculptor(build);
  elfFace(local);
  elfHair(local);
  elfDiadem(local);
  elfGown(local);
  elfHands(local);
}

function elfFace({ stack, sweep, surface }) {
  // A continuous jaw, cheek planes and shallow sockets. The planes remain
  // broad either side of the nose, curving back towards the hair curtains.
  stack('elf-serene-blue-face', 'body', blue, [
    [0, 2.724, .193, .034, .024, .67], [0, 2.745, .163, .067, .071, .86],
    [0, 2.788, .124, .123, .127], [0, 2.835, .077, .17, .189, 1.11],
    [0, 2.886, .056, .209, .223], [0, 2.951, .04, .242, .253, 1.21],
    [0, 2.996, .038, .257, .267, 1.14], [0, 3.029, .04, .26, .265, 1.03],
    [0, 3.062, .043, .261, .257, .87], [0, 3.106, .045, .264, .254, 1.07],
    [0, 3.149, .045, .263, .258, 1.26], [0, 3.212, .042, .258, .253],
    [0, 3.316, .034, .246, .243, .76], [0, 3.418, .012, .201, .211, .65],
    [0, 3.477, .008, .124, .154, .56]
  ], 32, (p, a, i) => {
    const z = Math.max(0, cos(a)), x = sin(a);
    if (i > 1) p.z += z * x * x * (i > 4 ? .108 : .072);
    if (i > 5 && i < 10) p.z -= .006 * sin(2 * a) ** 2 * z;
    return .69 + .31 * z;
  });
  stack('elf-nasal-bridge', 'body', blue, [
    [0, 2.888, .281, .012, .013, .72], [0, 2.903, .285, .024, .028],
    [0, 2.922, .293, .021, .034, 1.29], [0, 2.957, .291, .016, .029, 1.14],
    [0, 3.016, .288, .013, .023], [0, 3.076, .273, .033, .031, 1.13]
  ], 14, (p, a) => .93 + .07 * cos(2 * a));
  sweep('elf-quiet-mouth', 'dark', contour, [
    [-.042, 2.866, .27, .001], [-.027, 2.867, .274, .004, .003],
    [0, 2.866, .276, .005, .004], [.027, 2.867, .274, .004, .003], [.042, 2.866, .27, .001]
  ], 8, { axis: up });
  sweep('elf-lower-lip', 'body', blue, [
    [-.032, 2.849, .267, .002],[-.016, 2.848, .27, .006, .004, 1.27],
    [0, 2.847, .271, .009, .006, 1.5], [.016, 2.848, .27, .006, .004, 1.27],
    [.031, 2.849, .267, .002]
  ], 8, { axis: up });
  for (const s of sides) {
    surface('elf-blue-closed-lid-' + s, 'body', azure, 10, 5, (u, v) => {
      const x = .06 + .143 * u;
      return [s * x, 3.047 + .011 * cos(2 * PI * u) + .049 * sin(PI * (u * .938 + .032)) * v,
        .303 - .946 * x * x + .012 * sin(u * PI) * sin(v * PI) - .019 * v ** 3, 1 + .21 * sin(v * PI)];
    });
    const row = Array.from({ length: 10 }, (_, i) => {
      const u = i / 9, x = .058 + .149 * u;
      return [s * x, 3.047 + .012 * cos(2 * PI * u) + .014 * u * u,
        .309 - x * x, .0017 + .0071 * sin(PI * u), .002 + .005 * sin(PI * u)];
    });
    sweep('elf-dark-closed-eyelid-' + s, 'dark', lash, row, 6, { axis: up });
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = row[6 + i];
      sweep(`elf-outer-lash-${s}-${i}`, 'dark', lash, [
        [x, y, z, .006], [x + s * .016, y + .004, z + .009, .004],
        [x + s * (.026 + i * .003), y + .016 + .004 * i, z + .013, .0012]
      ], 5, { axis: up });
    }
    sweep('elf-raised-temple-' + s, 'body', '#98e1ff', [
      [s * .157, 3.148, .28, .003], [s * .188, 3.158, .259, .009],
      [s * .211, 3.171, .231, .004]
    ], 6);
    sweep('elf-fine-brow-' + s, 'dark', '#594125', [
      [s * .064, 3.135, .306, .002], [s * .106, 3.157, .298, .006],
      [s * .154, 3.174, .284, .006], [s * .198, 3.176, .251, .004],
      [s * .216, 3.169, .228, .001]
    ], 6, { axis: up });
  }
}

function elfHair({ stack, sweep }) {
  stack('elf-golden-hair-crown', 'dark', goldHair, [
    [0, 2.129, -.23, .438, .146, bronze], [0, 2.323, -.224, .499, .16, .62],
    [0, 2.616, -.183, .452, .198, .86], [0, 2.893, -.096, .406, .228, .8],
    [0, 3.113, -.068, .385, .242, .95], [0, 3.263, -.052, .369, .248],
    [0, 3.369, -.033, .357, .32, .91], [0, 3.456, -.043, .336, .311, 1.21],
    [0, 3.534, -.041, .295, .279, 1.23], [0, 3.593, -.037, .232, .231, 1.4],
    [0, 3.639, -.03, .157, .154, 1.31], [0, 3.665, -.022, .086, .079, 1.07],
    [0, 3.674, -.02, .036, .037, .72]
  ], 40, (p, a, i) => {
    const ripple = cos(17 * a + .344 * i);
    p.z += .009 * ripple * abs(cos(a));
    if (i < 2) p.y += .059 * ripple;
    return i === 5 && a === 0 ? 1 : .82 + .18 * ripple;
  });
  stack('elf-central-blond-fringe', 'dark', amber, [
    [0, 3.008, .326, .006, .006, .6], [0, 3.056, .313, .031, .024, .87],
    [0, 3.122, .286, .077, .077], [0, 3.196, .258, .134, .111, .74],
    [0, 3.293, .197, .245, .158, .97], [0, 3.391, .137, .297, .194, .86],
    [0, 3.503, .092, .27, .189, 1.17], [0, 3.581, .027, .221, .183, 1.21],
    [0, 3.645, -.006, .102, .107, 1.15], [0, 3.669, -.023, .044, .044, .81]
  ], 32, (p, a, i) => {
    const ripple = cos(12 * a - .16 * i);
    p.z += .007 * ripple * Math.max(0, cos(a));
    return .78 + .22 * ripple;
  });
  for (const s of sides) {
    const curtain = [
      [.389, 2.212, -.237, .102, .076], [.383, 2.354, -.234, .146, .081],
      [.369, 2.512, -.116, .139, .132], [.349, 2.69, .014, .135, .165],
      [.323, 2.913, .064, .117, .187], [.315, 3.127, .079, .119, .194],
      [.298, 3.292, .064, .131, .205], [.273, 3.399, .046, .136, .21],
      [.238, 3.502, .029, .109, .193], [.171, 3.599, .021, .082, .141],
      [.089, 3.655, -.002, .051, .069], [.016, 3.67, -.024, .029, .035]
    ];
    stack('elf-long-blond-hair-curtain-' + s, 'dark', goldHair,
      curtain.map(([x, y, z, w, d]) => [s * x, y, z, w, d]), 24, (p, a, i) => {
        if (i < 2) p.y += .051 * cos(7 * a);
        p.z += .023 * cos(6 * a + .197 * i) * abs(cos(a));
        return .72 + .16 * cos(6 * a + .197 * i) + .237 * sin(.218 * i);
      });
    for (let j = 0; j < 6; j++) {
      const f = j / 5;
      const path = curtain.map(([x, y, z, w, d], i) => {
        const a = (f - .5) * 2.52 + .034 * sin(i + j);
        const strand = .031 + .008 * sin(i + j * 2);
        return [s * (x + sin(a) * w), y - (i < 2 ? .027 * cos(j) : 0), z + d * cos(a),
          i ? strand * (i > 8 ? .57 : 1) : .009, i ? .032 * (i > 8 ? .67 : 1) : .011,
          .62 + .24 * sin(.584 * i) + .37 * sin(PI * i / 12)];
      });
      sweep(`elf-golden-lock-${s}-${j}`, 'dark', j % 3 ? amber : '#bb7921', path, 9,
        { fixed: up, shape: (p, a) => .81 + .19 * cos(3 * a) });
      sweep(`elf-fine-front-strand-${s}-${j}`, 'dark', straw,
        path.map(([x, y, z, w, d], i) => [x - w * .126, y, z + d * .942, .003, .005,
          .33 + .47 * sin(PI * i / 11)]), 4, { fixed: up });
    }
  }
}

function elfDiadem({ sweep, surface }) {
  for (const s of sides) {
    // Radial thickness changes independently from the taper of the blade.
    // All parts curve back over the sides of the head, not a flat extrusion.
    const crown = soften([
      [0, 3.107, .411, .007, .01, shade], [.021, 3.136, .409, .024, .018],
      [.074, 3.184, .403, .043, .031], [.151, 3.251, .382, .059, .041],
      [.242, 3.299, .341, .06, .048], [.33, 3.329, .299, .054, .05],
      [.398, 3.311, .243, .084, .054], [.439, 3.268, .173, .095, .072],
      [.452, 3.173, .124, .068, .072], [.442, 3.041, .096, .009, .016]
    ]);
    sweep('elf-swept-ivory-brow-' + s, 'accent', ivory,
      crown.map(([x, ...r]) => [s * x, ...r]), 12, { axis: up });
    sweep('elf-white-swept-crown-horn-' + s, 'accent', ivory, soften([
      [s * .442, 3.038, .111, .006, .008, shade], [s * .47, 3.138, .149, .038, .067],
      [s * .445, 3.253, .183, .078, .089, .96], [s * .417, 3.352, .19, .093, .103],
      [s * .397, 3.443, .176, .091, .096, 1.12], [s * .382, 3.533, .151, .076, .081, 1.14],
      [s * .366, 3.632, .117, .049, .066], [s * .342, 3.731, .073, .027, .051],
      [s * .298, 3.815, .029, .014, .03, 1.16], [s * .259, 3.856, -.014, .003, .004]
    ]), 14, { shape: (p, a) => .84 + .16 * cos(a) });
    sweep('elf-white-inner-crown-prong-' + s, 'accent', ivory, soften([
      [0, 3.164, .389, .026], [s * .057, 3.323, .36, .024],
      [s * .099, 3.459, .313, .023], [s * .147, 3.561, .274, .02],
      [s * .196, 3.626, .224, .018], [s * .229, 3.657, .159, .022],
      [s * .252, 3.643, .094, .023], [s * .243, 3.578, .043, .011]
    ]), 9);
    surface('elf-diadem-shadow-' + s, 'dark', shade, 16, 2, (u, v, i) => {
      const [x, y, z, w, d] = crown[i];
      return [s * x, y - w * (.811 + .422 * v), z + d * (.496 - .607 * v), .91 - .22 * v];
    });
  }
}

function elfGown({ stack, sweep }) {
  // Follow the waist, hip and ankle contours with a heavier train at the
  // back. The hem and the pleats are rings on one mesh with shared normals.
  const sections = [
    [.773, .086, -.092, .596, '#243e35'], [.804, .109, -.099, .617, '#395e3d'],
    [.804, .138, -.102, .618, '#79a558'], [.79, .152, -.097, .611, '#345f41'],
    [.782, .164, -.091, .598, .92], [.727, .244, -.082, .549, 1.14],
    [.683, .361, -.061, .483, 1.16], [.631, .561, -.044, .423],
    [.574, .811, -.028, .378, .91], [.523, 1.064, -.022, .327, .86],
    [.478, 1.238, -.021, .296], [.403, 1.404, -.013, .256, 1.22],
    [.339, 1.531, -.001, .223, .76], [.327, 1.558, .006, .212, '#274734']
  ];
  stack('elf-inferred-green-robe', 'body', silk, sections.map(([w, y, z, d, k]) => [0, y, z, w, d, k]),
    64, (p, a, i) => {
      const fall = 1 - i / (sections.length - 1), fold = a * 12 + .56 * sin(PI * fall);
    const r = (.012 + .062 * fall) * (.79 * cos(fold) + .21 * sin(2 * fold));
      p.x += r * sin(a) + .017 * sin(2 * a) * fall;
      p.z += r * cos(a) - .142 * fall * Math.max(0, -cos(a)) ** 4;
      p.y += .017 * fall * sin(4 * a + .68);
      return i === 10 && a === 0 ? 1 : .79 + .27 * cos(fold + .19) - .08 * sin(2 * fold);
    });
  stack('elf-green-bodice', 'body', brocade, [
    [0, 1.469, 0, .34, .204, .51], [0, 1.501, .007, .357, .22, .71],
    [0, 1.576, .004, .339, .238, 1.14], [0, 1.623, .003, .322, .229, .76],
    [0, 1.728, 0, .339, .246], [0, 1.864, .008, .387, .268, 1.14],
    [0, 1.973, .014, .427, .317, 1.23], [0, 2.084, .012, .447, .314, 1.17],
    [0, 2.178, .004, .433, .269, .81], [0, 2.21, 0, .377, .246, .44]
  ], 48, (p, a, i) => {
    const r = .014 * cos(11 * a - abs(sin(a)) * .39 * i);
    p.z += r * cos(a) - .052 * Math.max(0, cos(a)) ** 8 * Math.max(0, i - 4) * .19;
    p.x += r * sin(a);
    if (i > 6) p.y += .038 * sin(a) ** 2;
    return i === 4 && a === 0 ? 1 : .85 + .15 * cos(11 * a - abs(sin(a)) * .39 * i);
  });
  stack('elf-bare-blue-upper-chest', 'body', blue, [
    [0, 2.061, .01, .305, .197, .51], [0, 2.128, .008, .384, .228, .72],
    [0, 2.201, .007, .558, .238, .95], [0, 2.296, .005, .576, .223, 1.12],
    [0, 2.351, .006, .563, .211, 1.23], [0, 2.394, .009, .538, .193, 1.17],
    [0, 2.428, .01, .483, .176, 1.09], [0, 2.453, .011, .386, .166],
    [0, 2.473, .013, .297, .151], [0, 2.497, .016, .219, .142],
    [0, 2.531, .023, .173, .132], [0, 2.592, .025, .145, .126, 1.08],
    [0, 2.687, .032, .132, .119], [0, 2.776, .042, .127, .116, .71],
    [0, 2.874, .043, .151, .144, .56]
  ], 32, (p, a, i) => {
    p.y += .023 * sin(a) ** 2 * sin(i * PI / 14);
    if (i > 1 && i < 8) p.z += .063 * sin(a) ** 2 * sin(2 * a) * Math.sign(sin(a));
    p.z -= .016 * Math.max(0, cos(a)) ** 11 * sin(i * PI / 14);
    return .94 + .06 * cos(3 * a);
  });
  stack('elf-waist-cord', 'body', '#345f41', [
    [0, 1.443, .006, .422, .297, .54], [0, 1.462, .006, .424, .298, '#96ba70'],
    [0, 1.487, .008, .411, .286, 1.21], [0, 1.538, .007, .381, .261],
    [0, 1.57, .007, .366, .256, .68]
  ], 32, (p, a) => { p.y -= .037 * cos(a) ** 6; });
  for (const s of sides) {
    // The neckline wraps around the body. Its outer ends lift into the
    // smaller crescents on the shoulders, leaving the forearms free to rise.
    const collar = soften([
      [0, 2.104, .314, .046, .044], [.127, 2.128, .339, .069, .056],
      [.247, 2.164, .314, .068, .059], [.371, 2.191, .297, .057, .055],
      [.482, 2.196, .286, .056, .054], [.573, 2.184, .272, .082, .074],
      [.63, 2.185, .242, .103, .077], [.672, 2.254, .119, .108, .089],
      [.67, 2.334, .013, .11, .073], [.64, 2.425, -.019, .074, .054],
      [.609, 2.514, -.027, .031, .031], [.557, 2.576, -.061, .004, .003]
    ]);
    sweep('elf-ivory-shoulder-crescent-' + s, 'body', ivory,
      collar.map(([x, ...r]) => [s * x, ...r]), 18, { axis: up, shape: (p, a, i) => {
        if (i > 10) p.x -= s * .013 * sin(2 * a);
        return .91 + .09 * cos(2 * a);
      } });
    sweep('elf-nacre-edge-' + s, 'accent', '#faf1cb',
      collar.slice(0, 13).map(([x,y,z,w,d], i) => [s * x, y + w * .686, z + d * .655, i ? .009 : .005]), 7);
    sweep('elf-collarbone-' + s, 'body', '#82d1f6', [
      [s * .032, 2.372, .206, .003], [s * .099, 2.38, .206, .006, .005],
      [s * .19, 2.392, .197, .007, .006], [s * .288, 2.401, .184, .006, .005],
      [s * .354, 2.407, .161, .003]
    ], 8, { axis: up });
  }
}

function elfHands({ sweep, stack }) {
  for (const s of sides) {
    const elbow = [s * .29, 1.697, .402];
    const forearm = between(elbow, [s * .081, 2.197, .569]);
    sweep('prayer-upper-arm-' + s, 'body', blue, soften([
      [s * .395, 2.401, .01, .059, .081, .73], [s * .419, 2.366, .007, .094, .106],
      [s * .428, 2.314, .012, .112, .119, 1.14], [s * .455, 2.212, .031, .114, .116, .81],
      [s * .464, 2.101, .073, .119, .119, .92], [s * .484, 2.005, .182, .121, .119],
      [s * .439, 1.872, .31, .118, .106], [s * .362, 1.768, .368, .11, .097, .93],
      [s * .317, 1.709, .391, .099, .11], [s * .283, 1.683, .411, .097, .094, .87],
      [s * .253, 1.676, .426, .069, .074, .61]
    ]), 18, { shape: (p, a, i) => {
      if (i > 4 && i < 16) p.z += .007 * sin(2 * a);
      return .93 + .07 * cos(3 * a);
    } });
    sweep('prayer-forearm-' + s, 'body', blue, [
      forearm(-.113, .067, .065, .76), forearm(-.068, .094, .088),
      forearm(.015, .099, .103, 1.13), forearm(.12, .107, .112, 1.08),
      forearm(.293, .103, .107), forearm(.451, .099, .101),
      forearm(.597, .095, .097), forearm(.841, .075, .082),
      forearm(.913, .073, .081, .92), forearm(.997, .076, .079),
      forearm(1.057, .071, .069, .73)
    ], 18, { shape: (p,a,i) => {
      p.x -= s * .039 * sin(i * PI / 10);
      p.z += .018 * sin(i * PI / 10);
      return .88 + .12 * cos(2 * a);
    } });
    stack('prayer-clasped-palm-' + s, 'body', blue, [
      [s * .089, 2.156, .553, .061, .066, .69],
      [s * .084, 2.193, .566, .071, .079], [s * .077, 2.247, .581, .078, .09],
      [s * .069, 2.315, .575, .074, .096, 1.13], [s * .055, 2.371, .561, .062, .069],
      [s * .046, 2.393, .546, .041, .041, .89]
    ], 16);
    for (let i = 0; i < 4; i++) {
      const y = 2.215 + i * .052 + (s > 0 ? .025 : 0), z = .664 - .011 * i;
      const width = .128 - i * .012;
      sweep(`prayer-interlaced-finger-${s}-${i}`, 'body', blue, [
        [s * width * .872, y - .021, z - .061, .024, .023, .59],
        [s * width, y, z - .014, .028, .024], [s * width * .931, y + .021, z + .016, .024, .026, 1.15],
        [s * width * .687, y + .038, z + .027, .018, .024, 1.18],
        [s * width * .308, y + .056, z + .037, .017, .024],
        [-s * width * .109, y + .061, z + .041, .016, .022],
        [-s * width * .538, y + .048, z + .029, .016, .022, 1.12],
        [-s * width * .813, y + .034, z + .008, .014, .019],
        [-s * width * .919, y + .021, z - .011, .012, .016, .73]
      ], 11, { axis: up });
    }
    sweep('prayer-thumb-' + s, 'body', blue, [
      [s * .119, 2.282, .538, .039, .04, .71], [s * .124, 2.347, .554, .043, .043],
      [s * .101, 2.404, .568, .037, .041, 1.18], [s * .078, 2.429, .582, .033, .035],
      [s * .047, 2.456, .584, .034, .032], [s * .011, 2.463 + s * .012, .591, .028, .026],
      [-s * .022, 2.453 + s * .012, .597, .024, .022], [-s * .046, 2.438 + s * .013, .593, .013, .017]
    ], 12);
    sweep('prayer-palm-heel-' + s, 'body', blue, [
      [s * .024, 2.253 - s * .006, .656, .029, .035, .72],
      [s * .031, 2.228 - s * .004, .688, .041, .041, 1.09],
      [s * .062, 2.212, .692, .036, .037], [s * .083, 2.196, .673, .032, .027, .94],
      [s * .086, 2.19, .647, .019, .017, .78]
    ], 11);
  }
}

const emerald = '#08834e', jade = '#188b54', green = '#36a768', teal = '#064835', ink = '#06170f';
const gold = '#e0bf59', ochre = '#8b5525', mist = '#d9f3ae';

export function buildGenie(build) {
  const local = sculptor(build);
  genieHead(build);
  genieTorso(local, build.facing);
  genieArms(build, local);
  genieMist(local);
}

function genieHead(build) {
  // In the illustration the chin extends over the left shoulder. Bring
  // the head forward with the turn so both hoops clear the neck and torque.
  const pose = build.facing
    ? frame([-.439, 2.976, .644], [.157, .22 * build.facing, -.021])
    : frame([-.674, 2.91, .491], [.164, -1.377, -.021]);
  const local = sculptor(build, pose);
  const { stack, sweep, stud, surface } = local;
  stack('genie-bald-head', 'body', jade, soften([
    [0, -.489, .234, .039, .057, teal], [0, -.457, .214, .102, .096, .82],
    [0, -.391, .183, .157, .139, .96], [0, -.303, .124, .217, .184, 1.16],
    [0, -.198, .057, .256, .239], [0, -.112, .027, .277, .271, 1.08],
    [0, -.017, .009, .279, .269, .81], [0, .04, 0, .281, .282],
    [0, .145, -.018, .276, .286, 1.23], [0, .231, -.031, .261, .28],
    [0, .299, -.043, .225, .234, .87], [0, .347, -.046, .182, .192, .51],
    [0, .379, -.049, .12, .128, teal]
  ]), 24, (p, a, i) => {
    const z = Math.max(0, cos(a));
    p.z += z * sin(a) ** 2 * .082;
    if (i < 9) p.y += .083 * sin(a) ** 2;
    return .83 + z * .17;
  });
  stack('genie-long-angular-nose', 'body', green, soften([
    [0, -.206, .468, .027, .022, .55], [0, -.184, .422, .047, .092],
    [0, -.151, .37, .069, .131, 1.13], [0, -.104, .332, .075, .125, 1.21],
    [0, -.071, .313, .063, .096], [0, -.031, .29, .039, .067, .88],
    [0, .041, .254, .039, .047, .77], [0, .081, .241, .027, .041, .52]
  ]), 13, (p, a) => .86 + .14 * cos(a));
  sweep('genie-long-dry-lip', 'body', green, [
    [-.116, -.211, .275, .001], [-.087, -.242, .306, .018],
    [-.038, -.237, .326, .027], [0, -.249, .324, .028],
    [.038, -.237, .326, .027], [.087, -.242, .306, .018], [.116, -.211, .275, .001]
  ], 9, { axis: up });
  sweep('genie-mouth-corner', 'dark', teal, [
    [-.131, -.181, .28, .003], [-.107, -.212, .303, .007],
    [-.049, -.23, .343, .008], [0, -.234, .352, .006],
    [.049, -.23, .343, .008], [.107, -.212, .303, .007], [.131, -.181, .28, .003]
  ], 7, { axis: up });
  sweep('genie-narrow-black-goatee', 'dark', ink, soften([
    [0, -.426, .298, .018, .014], [.005, -.538, .277, .021, .016],
    [.013, -.623, .298, .014, .012], [.001, -.701, .316, .003]
  ]), 8);
  for (const s of sides) {
    // The closed eyes and recessed brows are wrapped on the skull itself,
    // leaving a sharp profile instead of a separate pair of eye spheres.
    sweep('genie-profile-brow-' + s, 'body', emerald, soften([
      [s * .009, .047, .276, .017, .024, .79], [s * .042, .036, .273, .033, .041],
      [s * .109, .076, .261, .036, .041, 1.18], [s * .166, .094, .225, .032, .027],
      [s * .203, .096, .193, .009, .012]
    ]), 9, { axis: up });
    surface('genie-shadow-eye-' + s, 'dark', teal, 10, 4, (u, v) => {
      const x = .023 + .169 * u;
      return [s * x, .018 * (2 * v - 1) * sin(PI * (u * .938 + .031)) + .014 + .016 * u ** 2,
        .289 - x * x * 1.038 - .006 * abs(2 * v - 1), .37 + .63 * u];
    });
    sweep('genie-narrow-closed-eye-' + s, 'dark', ink, [
      [s * .017, .013, .281, .002], [s * .053, .005, .291, .009],
      [s * .107, .009, .281, .011], [s * .161, .018, .26, .007],
      [s * .197, .034, .241, .002]
    ], 7, { axis: up });
    sweep('genie-temple-crease-' + s, 'dark', teal, soften([
      [s * .157, .083, .239, .006], [s * .114, .148, .254, .009],
      [s * .1, .194, .251, .007], [s * .103, .226, .236, .002]
    ]), 6);
    sweep('genie-nostril-' + s, 'dark', teal, [
      [s * .047, -.169, .417, .004], [s * .064, -.137, .384, .013],
      [s * .073, -.129, .349, .009], [s * .054, -.141, .319, .004]
    ], 7, { axis: up });
    sweep('genie-downward-moustache-' + s, 'dark', ink, soften([
      [0, -.198, .338, .011], [s * .049, -.196, .327, .023],
      [s * .114, -.201, .303, .027], [s * .153, -.197, .287, .031],
      [s * .17, -.265, .314, .022], [s * .177, -.387, .356, .018],
      [s * .18, -.555, .421, .015], [s * .164, -.73, .489, .011],
      [s * .142, -.886, .542, .006], [s * .111, -.998, .564, .001]
    ]), 8, { axis: up });
    sweep('genie-ear-' + s, 'body', jade, soften([
      [s * .248, -.122, -.008, .041, .034, .81], [s * .276, -.1, -.014, .063, .064],
      [s * .286, -.026, -.031, .069, .079], [s * .283, .076, -.038, .084, .092],
      [s * .278, .129, -.031, .061, .07, 1.16], [s * .266, .157, -.024, .022, .021]
    ]), 12, { fixed: up });
    const fold = [
      [.336, -.063, -.018], [.356, .013, -.081], [.362, .085, -.096],
      [.355, .118, -.063], [.355, .127, -.019], [.346, .119, .014], [.344, .067, .048],
      [.35, .036, .02], [.359, .023, -.015], [.352, .01, -.022]
    ];
    sweep('genie-ear-fold-' + s, 'dark', teal, soften(fold.map(([x, y, z]) => [s * x, y, z, .011])), 6);
    sweep('genie-ear-rim-' + s, 'body', green, soften(fold.map(([x, y, z]) => [s * (x - .018), y + .014, z + .004, .02])), 7);
    for (let i = 0; i < 2; i++) {
      const points = Array.from({ length: 19 }, (_, j) => {
        const a = j * PI / 9;
        return [s * (.295 + i * .021), -.126 - i * .018 + .048 * cos(a), -.011 + .044 * sin(a), .011];
      });
      sweep(`genie-ear-gold-hoop-${s}-${i}`, 'accent', gold, points, 7, { cap: false });
    }
  }
  stack('genie-blue-red-gold-cap', 'dark', '#193f75', soften([
    [0, .282, -.051, .214, .243, .47], [0, .334, -.051, .211, .228],
    [0, .374, -.051, .182, .206, 1.21], [0, .413, -.051, .13, .157, 1.38],
    [0, .438, -.051, .071, .087], [0, .445, -.051, .03, .038, .67]
  ]), 24);
  stack('genie-cap-gold-rim', 'accent', gold, [
    [0, .29, -.048, .237, .263, '#8a2822'], [0, .309, -.048, .243, .266, '#ef5733'],
    [0, .322, -.048, .235, .257, ochre], [0, .334, -.048, .236, .258],
    [0, .347, -.048, .234, .256, '#ffdc82'], [0, .358, -.048, .219, .236, ochre]
  ], 24);
  stud('genie-cap-gold-button', 'accent', gold, [0, .448, -.051], [.043, .024, .044], 10);
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    stud('genie-cap-stud-' + i, 'accent', gold, [.194 * sin(a), .374, -.05 + .206 * cos(a)], [.021, .022, .021], 7);
  }
}

function genieTorso({ stack, sweep }, facing) {
  stack('genie-muscular-trunk', 'body', jade, soften([
    [.209, 1.172, -.104, .198, .114, .52], [.161, 1.393, -.062, .372, .233, .81],
    [.117, 1.574, -.019, .397, .311, .94], [.099, 1.706, -.013, .431, .346, 1.1],
    [.079, 1.83, -.009, .476, .319, .87], [.047, 1.965, -.002, .552, .391],
    [.02, 2.148, .003, .63, .403, 1.13], [0, 2.303, .006, .693, .403, 1.21],
    [0, 2.413, .009, .638, .391], [-.012, 2.554, .016, .511, .294, 1.03],
    [-.168, 2.645, .097, .397, .287, 1.09],
    facing ? [-.319, 2.739, .236, .312, .253] : [-.367, 2.733, .249, .324, .261],
    facing ? [-.416, 2.934, .358, .181, .205, .48] : [-.487, 2.917, .423, .183, .178, .48]
  ]), 24, (p, a, i) => {
    const z = Math.max(0, cos(a));
    p.z += .081 * z * sin(2 * a) ** 2 - .029 * z ** 8;
    if (i < 10) p.y += .025 * sin(3 * a + i);
    return .9 + .1 * cos(4 * a);
  });
  for (const s of sides) {
    sweep('genie-pectoral-' + s, 'body', jade, soften([
      [s * .283, 1.987, .256, .096, .094, teal], [s * .291, 2.036, .276, .21, .145, .77],
      [s * .311, 2.143, .296, .297, .194, 1.04], [s * .327, 2.256, .293, .316, .211, 1.23],
      [s * .326, 2.366, .256, .291, .184, 1.21], [s * .304, 2.461, .241, .211, .131],
      [s * .279, 2.529, .188, .088, .067, .63]
    ]), 20, { fixed: up, shape: (p, a) => {
      p.y += s * .176 * p.x;
      return .85 + .15 * cos(a);
    } });
    sweep('genie-shoulder-gold-torque-' + s, 'accent', gold, soften([
      [s * .451, 2.323, -.301, .049, .043, ochre], [s * .498, 2.562, -.234, .06, .058],
      [s * .529, 2.714, -.105, .057, .063, 1.24], [s * .509, 2.756, .021, .049, .059],
      [s * .46, 2.719, .215, .069, .063], [s * .372, 2.542, .419, .068, .062],
      [s * .214, 2.393, .485, .067, .06], [s * .067, 2.353, .495, .061, .06], [0, 2.347, .496, .061, .062]
    ]), 12);
    for (let i = 0; i < 3; i++) {
      const x = .117 - .021 * i, y = 1.521 + .198 * i, z = .282 + .033 * i;
      sweep(`genie-oblique-${s}-${i}`, 'body', jade, soften([
        [x + s * .071, y - .083, z, .056, .048, .7], [x + s * .149, y - .026, z + .011, .084, .081],
        [x + s * .248, y + .014, z - .047, .101, .093, 1.29],
        [x + s * .321, y + .098, z - .104, .092, .066], [x + s * .337, y + .181, z - .111, .049, .061, .61]
      ]), 11, { axis: up });
    }
  }
}

function genieArms(build, { sweep }) {
  for (const s of sides) {
    const forward = s < 0;
    const top = 'upper-arm-' + s + '-genie', bracer = 'gauntlet-' + s + '-genie-', hand = 'hand-' + s + '-genie-';
    const elbow = forward ? [-.784, 1.674, -.113] : [1.144, 2.064, -.137];
    const wrist = forward ? [-.862, 1.568, .537] : [1.04, 1.711, -.05];
    const fist = forward ? [-.935, 1.442, .786] : [.913, 1.471, .096];
    const bicep = between([s * .587, 2.384, forward ? -.13 : .017], elbow), lower = between(elbow, wrist);
    sweep(top, 'body', jade, soften([
      bicep(-.223, .172, .183, .6), bicep(-.141, .237, .233, .84),
      bicep(.034, .297, .261, 1.15), bicep(.232, .312, .287, .94),
      bicep(.417, .26, .274, .67), bicep(.573, .24, .26),
      bicep(.754, .215, .24, 1.16), bicep(.936, .178, .207, .89),
      bicep(1.054, .187, .204), bicep(1.143, .137, .126, .56)
    ]), 16, { shape: (p, a, i) => {
      p.x += s * sin(i * PI / 18) * .104;
      p.z += cos(a * 3) * .011;
      return .85 + .15 * cos(3 * a);
    } });
    sweep('genie-deltoid-' + s, 'body', jade, soften([
      [s * .736, 2.122, .036, .153, .134, .44],
      [s * .728, 2.221, .059, .272, .262, .81],
      [s * .711, 2.361, .086, .331, .314, 1.11],
      [s * .691, 2.534, .063, .333, .323, 1.29],
      [s * .646, 2.676, .043, .261, .248],
      [s * .569, 2.734, .018, .157, .163, .81],
      [s * .544, 2.751, .012, .089, .095, .61]
    ]), 17, { fixed: up, shape: (p, a) => {
      if (forward) { p.z -= .154; p.y -= .061; }
      return .87 + .13 * cos(2 * a);
    } });
    sweep(top + '-biceps', 'body', jade, soften([
      bicep(.371, .094, .126, .57), bicep(.517, .177, .163, .94),
      bicep(.719, .218, .186, 1.27), bicep(.837, .186, .168),
      bicep(.991, .113, .09, .69), bicep(1.016, .05, .051, .56)
    ]), 14, { shape: (p, a, i) => {
      p.z += .112 + .05 * sin(i * PI / 10);
      p.x += s * sin(i * PI / 10) * .078;
      return .9 + .1 * cos(2 * a);
    } });
    sweep(bracer + 'forearm', 'body', jade, soften([
      lower(-.126, .137, .136, .54), lower(.023, .204, .209, .89),
      lower(.137, .247, .251), lower(.317, .26, .271, 1.16),
      lower(.416, .237, .247, 1.08), lower(.558, .213, .216),
      lower(.757, .196, .184), lower(.907, .159, .173, .64),
      lower(1.052, .141, .134, .47)
    ]), 16, { shape: (p, a, i) => {
      p.x += s * .039 * sin(Math.min(i, 11) * PI / 11);
      p.z -= .023 * sin(Math.min(i, 11) * PI / 11);
      return .84 + .16 * cos(3 * a + .127 * i);
    } });
    const near = lower(.684);
    build.rod(bracer + 'cuff-shell', 'accent', wrist, near, .182, .219, gold);
    sweep(bracer + 'gold-cuff', 'accent', gold, [
      lower(.672, .224, .226, ochre), lower(.69, .241, .237, 1.22),
      lower(.717, .244, .239), lower(.751, .223, .222, ochre),
      lower(.802, .219, .214), lower(.903, .208, .212, 1.09),
      lower(.948, .196, .194, ochre), lower(.964, .208, .204, 1.13),
      lower(.996, .21, .209), lower(1.013, .174, .176, ochre)
    ], 18);
    const d = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize();
    const n = new Vector3(1, 0, 0).cross(d).normalize(), u = d.clone().cross(n).normalize();
    const size = forward ? .063 : .041;
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3, outward = u.clone().multiplyScalar(cos(a)).addScaledVector(n, sin(a));
      const center = new Vector3(...lower(.85)).addScaledVector(outward, .209);
      sweep(bracer + 'inlay-' + i, 'accent', '#ffe588', [
        [...center.clone().addScaledVector(d, -size).toArray(), .009],
        [...center.clone().addScaledVector(d, -size * .426).toArray(), .031, .031, .87],
        [...center.clone().addScaledVector(d, size * .326).toArray(), .031, .031, 1.26],
        [...center.clone().addScaledVector(d, size).toArray(), .009]
      ], 7);
    }
    // Keep the original overlap between the heel and its cuff. The sphere
    // only fills the centre of the palm, leaving the knuckles free to bend.
    build.sphere(hand + 'fist', 'body', fist, [.182, .161, .14], 1, emerald);
    build.rod(hand + 'palm-heel', 'body', wrist, fist, .132, .154, emerald);
    const local = sculptor(build, frame(fist, forward ? [.204, -.319, -.386] : [.274, -.543, -.116]));
    closedHand(local, hand, s);
  }
}

function genieMist({ sweep }) {
  // Follow the reference's two curls with a continuous tapered body. Vertex
  // gradients carry the transition into vapour without a transparent pass.
  const tail = [
    [.111, 1.573, -.011, .321, .258, teal], [.177, 1.398, -.059, .398, .284, jade],
    [.212, 1.243, -.076, .367, .277, 1.11], [.275, 1.147, -.055, .271, .252, 1.17],
    [.249, 1.054, .053, .203, .173, .91], [.124, .962, .132, .142, .154, 1.18],
    [-.017, .848, .161, .12, .122, '#62b66b'], [-.012, .745, .189, .08, .091, '#8ac873'],
    [.144, .697, .204, .066, .081, '#71b96a'], [.306, .678, .191, .047, .064, '#5fac60'],
    [.382, .624, .168, .043, .056, '#3e9b55'], [.356, .531, .148, .04, .041, '#77ae4c'],
    [.263, .414, .148, .035, .034, mist], [.13, .334, .187, .032, .027, mist],
    [.031, .264, .221, .044, .051, '#9dc460'], [-.036, .158, .247, .074, .07, mist],
    [-.112, .087, .261, .049, .037, mist], [-.196, .067, .291, .004, .004, '#88c76b']
  ];
  sweep('genie-tapered-green-mist-tail', 'body', jade, soften(tail), 15,
    { shape: (p, a, i) => {
      const ripple = .017 * sin(a * 5 + i * .381) * sin(PI * i / 34);
      p.z += ripple;
      return .87 + .13 * sin(a * 5 + i * .371);
    } });
  const spiral = (name, cx, cy, cz, width, height, twist) => {
    const spine = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27, a = t * 9.9 + twist, r = (1 - t) ** .83;
      return [cx + width * sin(a) * r, cy + height * cos(a) * r, cz + .059 * t * sin(PI * t * 2),
        .042 * r + .0013, .039 * r + .0012, 1.15 - .48 * r];
    });
    sweep(name, 'accent', mist, spine, 9);
  };
  spiral('genie-pale-mist-curl', .053, .411, .181, .164, .098, 2.258);
  spiral('genie-pale-shoulder-mist-curl', .74, 3.32, .513, .218, .185, 3.314);
  sweep('genie-raised-vapour', 'accent', mist, soften([
    [.641, 2.588, .215, .011], [.606, 2.724, .321, .029], [.517, 2.813, .35, .047],
    [.567, 2.871, .38, .052], [.645, 2.974, .41, .061], [.727, 3.016, .44, .034],
    [.684, 3.069, .496, .051], [.702, 3.141, .513, .036]
  ]), 11);
  sweep('genie-spiral-tail-mist', 'accent', mist, soften([
    [-.031, .136, .255, .041], [.073, .103, .278, .042], [.168, .123, .313, .054],
    [.213, .207, .339, .064], [.297, .251, .352, .057], [.386, .239, .335, .031],
    [.438, .192, .301, .017], [.392, .173, .281, .002]
  ]), 9);
}
