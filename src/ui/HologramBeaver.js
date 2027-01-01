import { Color, ExtrudeGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { beaverSword, shieldContour, shieldCurve as bow } from './HologramArms.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { between, frame, sculptor, soften, up } from './HologramSculpt.js';
import { grip } from './HologramArmour.js';

const { PI, sin, cos, abs, max } = Math;
const sides = [-1, 1];
const fur = '#9883a5', lilac = '#baa6cd', plum = '#4f355a', whisker = '#1f122c';
const blue = '#377bb3', sky = '#76b4e1', navy = '#193867', enamel = '#081630';
const pewter = '#849e8a', grey = '#405650', ivory = '#e5ebda';

export function buildBeaver(build) {
  const shape = sculptor(build);
  const yaw = build.facing ? .214 * build.facing : -.376;
  const local = sculptor(build, frame([-.031, 2.946, .106], [.039, yaw, -.017]).scale(new Vector3(1.054, 1.071, 1.057)));
  face(local);
  helmet(local);
  cuirass(shape);
  tail(shape);
  for (const s of sides) {
    haunch(shape, s);
    arm(build, shape, s);
  }
  beaverSword(sculptor(build, swordFrame()));
  shield(build);
}

function face({ sweep, stack, surface, stud }) {
  // The nose projects forward from a broad wedge. Keep the two incisors
  // separate so their gap remains clear at a three-quarter viewing angle.
  stack('beaver-rounded-purple-head', 'body', fur, [
    [0, -.489, .097, .185, .156, plum], [0, -.441, .104, .289, .272, .84],
    [0, -.359, .093, .364, .329, 1.21], [0, -.271, .041, .443, .381],
    [0, -.126, .008, .487, .437, 1.15], [0, .009, .004, .471, .427, .79],
    [0, .182, .001, .459, .42, .88], [0, .322, -.042, .389, .321, .63],
    [0, .431, -.043, .176, .208, .48]
  ], 20, (p, a) => {
    p.z += max(0, cos(a)) * sin(a) ** 2 * .124;
    return .67 + .33 * sin(1.569 + a);
  });
  stack('beaver-projecting-rodent-muzzle', 'body', lilac, soften([
    [0, -.354, .434, .144, .141, plum], [0, -.317, .477, .22, .21, .79],
    [0, -.263, .529, .257, .249, .91], [0, -.174, .527, .273, .274, 1.08],
    [0, -.073, .475, .242, .263, 1.19], [0, .017, .387, .176, .173],
    [0, .124, .329, .132, .142, .81], [0, .189, .287, .082, .084, plum]
  ]), 16, (p, a, i) => {
    p.y += .079 * sin(a) ** 2;
    p.z += .11 * max(0, cos(a)) ** 4 * sin(PI * i / 14);
    return .79 + .21 * cos(2 * a);
  });
  stack('beaver-black-rodent-nose', 'dark', '#161321', [
    [0, -.197, .889, .042, .038, .56], [0, -.153, .872, .101, .097],
    [0, -.103, .853, .131, .117, 1.14], [0, -.057, .847, .106, .081, 1.32],
    [0, -.037, .819, .051, .059, 1.17]
  ], 12);
  sweep('beaver-nose-gloss', 'accent', '#acb5cd', [
    [-.082, -.103, .942, .003], [-.057, -.083, .953, .012], [-.014, -.075, .956, .008],
    [.036, -.073, .946, .003]
  ], 6, { axis: up });
  stack('beaver-jaw', 'body', fur, [
    [0, -.491, .453, .093, .141, plum], [0, -.467, .439, .186, .207, .89],
    [0, -.398, .446, .231, .244], [0, -.344, .456, .216, .274, 1.21],
    [0, -.306, .425, .182, .224, .66]
  ], 14, (p, a) => { p.y += .083 * sin(a) ** 2; });
  for (const s of sides) {
    stack('beaver-large-incisor-' + s, 'accent', ivory, [
      [s * .047, -.437, .739, .032, .027, .61], [s * .046, -.429, .746, .042, .033],
      [s * .045, -.319, .768, .042, .037, 1.11], [s * .042, -.294, .726, .037, .036, .58]
    ], 8);
    sweep('beaver-mouth-line-' + s, 'dark', whisker, soften([
      [0, -.302, .826, .009], [s * .093, -.282, .78, .013],
      [s * .174, -.246, .733, .014], [s * .22, -.204, .673, .011],
      [s * .276, -.147, .553, .014], [s * .313, -.124, .393, .004]
    ]), 7, { axis: up });
    for (let i = 0; i < 2; i++) {
      const x = .227 + i * .031, y = -.189 + i * .033, z = .624 - i * .079;
      sweep(`beaver-whisker-${s}-${i}`, 'dark', plum, [
        [s * x, y, z, .006], [s * (x + .057), y - .021, z - .061, .012],
        [s * (x + .084), y - .04, z - .139, .002]
      ], 6, { axis: up });
    }
    const eye = (t, v, lift) => {
      const x = .141 + .241 * t;
      return [s * x, -.015 + .123 * t - .034 * sin(t * PI) + v,
        .514 - .151 * t ** 1.37 + lift, .76 + .31 * t];
    };
    for (const outline of [true, false]) {
      const name = outline ? 'beaver-eye-line-' : 'beaver-white-eye-sclera-';
      surface(name + s, 'eye', outline ? whisker : ivory, 12, 4, (u, v) => {
        const t = outline ? u : .056 + .885 * u;
        const h = (outline ? .086 : .071) * sin(PI * (.024 + .949 * u)) ** .6;
        return eye(t, (2 * v - .883) * h, (outline ? 0 : .01) + .008 * sin(v * PI));
      });
    }
    const disk = (name, batch, color, size, offset) =>
      surface(name + s, batch, color, 8, 4, (u, v) => {
        const t = .568 + (2 * u - 1) * size * .201;
        const [x, , z] = eye(t, 0, offset);
        return [x, .045 + (2 * v - 1) * .067 * size * sin(PI * (.019 + .961 * u)) ** .588, z, .691 + .618 * v];
      });
    disk('beaver-red-eye-', 'eye', '#dc2649', 1, .028);
    disk('beaver-black-eye-pupil-', 'eye', '#161327', .612, .032);
    stud('beaver-eye-white-glint-' + s, 'eye', '#fdfbf4', [s * .257, .069, .497], [.014, .02, .014], 7);
    sweep('beaver-dark-angry-brow-' + s, 'dark', whisker, [
      eye(.034, .023, .017).slice(0, 3).concat(.007),
      eye(.341, .084, .017).slice(0, 3).concat(.016),
      eye(.637, .107, .016).slice(0, 3).concat(.022),
      eye(.945, .067, .019).slice(0, 3).concat(.013),
      eye(1.084, .041, .013).slice(0, 3).concat(.003)
    ], 7, { axis: up });
    sweep('beaver-frown-' + s, 'dark', plum, [
      [s * .261, -.076, .43, .005], [s * .334, -.039, .402, .014],
      [s * .386, .042, .341, .005]
    ], 7, { axis: up });
    sweep('beaver-large-pointed-purple-ear-' + s, 'body', fur, soften([
      [s * .321, .197, -.046, .093, .072, .53],
      [s * .471, .243, -.068, .155, .106, .97],
      [s * .59, .319, -.087, .141, .092, 1.18],
      [s * .721, .433, -.064, .091, .061],
      [s * .827, .518, -.027, .058, .042, 1.31],
      [s * .889, .589, .017, .009, .012, .79]
    ]), 10, { axis: up });
    sweep('beaver-ear-inset-' + s, 'dark', plum, [
      [s * .428, .237, .03, .019], [s * .521, .279, .039, .064, .023],
      [s * .644, .373, .021, .049, .021], [s * .781, .483, .014, .021, .014],
      [s * .853, .552, .023, .004, .004]
    ], 8, { axis: up });
    sweep('beaver-ear-pinna-' + s, 'dark', whisker, [
      [s * .457, .244, .038, .008], [s * .562, .317, .048, .037, .017],
      [s * .773, .482, .027, .004]
    ], 7, { axis: up });
  }
}

function helmet({ sweep, stack }) {
  stack('beaver-deep-blue-helmet-crown', 'accent', navy, [
    [0, .138, -.037, .418, .382, enamel], [0, .202, -.039, .503, .456, .84],
    [0, .269, -.069, .521, .469], [0, .393, -.078, .481, .431, 1.11],
    [0, .501, -.064, .382, .324, 1.37], [0, .574, -.04, .219, .207, .93],
    [0, .596, -.032, .086, .11, .71]
  ], 20, (p, a) => { p.y += .043 * sin(a) ** 2; });
  for (const s of sides) {
    const brow = [
      [0, .127, .508, .062, .069], [s * .117, .147, .494, .06, .089, 1.31],
      [s * .287, .201, .431, .061, .086, 1.07], [s * .413, .254, .287, .059, .081],
      [s * .477, .288, .133, .043, .069], [s * .489, .28, -.057, .017, .032, .61]
    ];
    sweep('beaver-blue-helmet-swept-brow-' + s, 'accent', sky, soften(brow), 10, { axis: up });
    sweep('beaver-helmet-brow-liner-' + s, 'dark', enamel,
      brow.map(([x, y, z]) => [x, y + .039, z - .053, .076, .084]), 9, { axis: up });
    sweep('beaver-helmet-top-spike-' + s, 'accent', blue, [
      [s * .012, .349, s * .218, .103, .111, enamel],
      [s * .002, .448, s * .256, .099, .091, .81],
      [s * -.023, .591, s * .354, .067, .055, 1.37],
      [s * -.056, .757, s * .502, .004, .006, .83]
    ], 10, { shape: (p, a) => .566 + .431 * cos(a * 2) });
    stack('beaver-blue-helmet-cheekguard-' + s, 'accent', navy, [
      [s * .449, -.493, .014, .079, .241, enamel],
      [s * .477, -.459, .036, .093, .268, blue],
      [s * .49, -.426, .036, .086, .28, 1.24],
      [s * .503, -.147, .044, .079, .307, .67],
      [s * .493, .094, .046, .071, .303, .89],
      [s * .478, .113, .029, .083, .32, sky],
      [s * .448, .141, .02, .063, .277, enamel]
    ], 9, (p, a, i) => {
      p.y += .054 * sin(a) ** 2;
      if (i < 3) p.x -= s * .068 * cos(a);
      return .74 + .26 * cos(3 * a);
    });
    sweep('beaver-pale-cheekguard-rim-' + s, 'accent', sky, [
      [s * .409, -.463, .297, .021], [s * .447, -.387, .331, .036],
      [s * .468, -.224, .348, .034], [s * .482, .001, .355, .032],
      [s * .477, .114, .352, .023]
    ], 8);
  }
}

function cuirass({ sweep, stack }) {
  stack('beaver-round-purple-body', 'body', fur, [
    [0, .836, -.029, .21, .271, .46], [0, 1.058, -.013, .519, .37, .88],
    [0, 1.299, .014, .607, .411, .78], [0, 1.634, .012, .601, .382, .51],
    [0, 1.862, .03, .529, .331, .61], [0, 2.118, .068, .472, .34],
    [0, 2.331, .062, .358, .296], [0, 2.559, .072, .283, .256, .73]
  ], 14);
  stack('beaver-blue-chest-cuirass', 'accent', blue, soften([
    [0, 1.429, -.014, .546, .386, enamel], [0, 1.517, .021, .654, .452, .61],
    [0, 1.731, .055, .733, .509, .79], [0, 1.939, .057, .771, .564],
    [0, 2.121, .051, .741, .556, 1.31], [0, 2.313, .007, .606, .451],
    [0, 2.398, .002, .476, .356, navy], [0, 2.432, .028, .419, .339, sky],
    [0, 2.461, .055, .334, .27, enamel]
  ]), 24, (p, a) => {
    p.x *= 1 + .112 * max(0, sin((p.y - 1.469) * 3.21));
    return .73 + .33 * cos(3 * a);
  });
  for (const s of sides) {
    sweep('beaver-breastplate-edge-' + s, 'dark', enamel, soften([
      [s * .262, 2.392, .328, .009], [s * .487, 2.279, .368, .021],
      [s * .677, 2.071, .36, .051], [s * .663, 1.884, .388, .083],
      [s * .563, 1.663, .416, .081], [s * .409, 1.56, .441, .009]
    ]), 7);
    stack('beaver-hip-tab-edge-' + s, 'accent', blue, [
      [s * .693, 1.097, .211, .147, .071, navy],
      [s * .689, 1.142, .223, .177, .086, sky],
      [s * .666, 1.199, .203, .161, .079, 1.17],
      [s * .614, 1.33, .221, .138, .081, .85],
      [s * .561, 1.461, .203, .113, .074, enamel]
    ], 12, (p, a) => {
      p.z += .112 - s * .123 * sin(a);
      p.y += .051 * sin(a) ** 2;
      return .84 + .16 * cos(2 * a);
    });
  }
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * .073, y = 1.926 + .04 * abs(i - 3), z = .621 - .471 * x * x;
    sweep('beaver-cuirass-score-' + i, 'dark', navy, [
      [x, y, z, .003], [x + x * .071, y - .043, z, .007],
      [x + x * .218, y - .079, z - .012, .003]
    ], 5);
  }
  stack('beaver-front-waist-guard', 'accent', blue, [
    [0, .901, .513, .021, .041, navy], [0, .958, .509, .131, .043, sky],
    [0, 1.105, .497, .337, .077, 1.22], [0, 1.179, .489, .32, .073],
    [0, 1.428, .461, .248, .069, .91], [0, 1.544, .451, .209, .044, navy]
  ], 10);
  for (const s of sides) {
    sweep('beaver-hip-guard-trim-' + s, 'accent', sky, [
      [0, .939, .558, .028], [s * .153, 1.014, .557, .037],
      [s * .329, 1.12, .532, .036], [s * .241, 1.464, .502, .029]
    ], 8);
    sweep('beaver-hip-guard-enamel-' + s, 'dark', enamel, [
      [0, 1.017, .569, .009], [s * .219, 1.159, .557, .021],
      [s * .168, 1.435, .522, .019]
    ], 6);
  }
  stack('beaver-pale-blue-belt', 'accent', sky, [
    [0, 1.404, .022, .633, .486, enamel], [0, 1.427, .044, .708, .501],
    [0, 1.54, .043, .71, .522, 1.07], [0, 1.56, .038, .659, .472, navy]
  ], 18);
  stack('beaver-black-belt-buckle', 'dark', enamel, [
    [0, 1.368, .556, .114, .048, navy], [0, 1.394, .559, .174, .061],
    [0, 1.581, .559, .172, .066], [0, 1.604, .558, .136, .043, sky]
  ], 8);
  sweep('beaver-buckle-inner-band', 'accent', sky, [
    [.109, 1.546, .603, .017], [-.086, 1.558, .608, .032], [-.109, 1.533, .607, .026],
    [-.109, 1.436, .606, .032], [-.09, 1.412, .606, .032], [.101, 1.416, .599, .017]
  ], 8);
}

function tail({ sweep }) {
  const links = [
    [.052, 1.082, -.303, .131], [.327, .539, -.454, .108],
    [1.017, .569, -.579, .087], [1.361, 1.338, -.583, .066],
    [1.283, 2.644, -.47, .049], [1.545, 3.394, -.371, .004]
  ];
  // Interpolate the five existing links with common endpoint tangents. The
  // seam darkens at each scale and the far tip curves back towards the light.
  for (let i = 0; i < 5; i++) {
    const a = links[i], b = links[i + 1], prev = links[i - 1] ?? a, next = links[i + 2] ?? b;
    const rows = Array.from({ length: 16 }, (_, j) => {
      const t = j / 15;
      const row = a.map((p, k) => {
        const q = b[k], v = (q - prev[k]) * .5, w = (next[k] - p) * .5;
        return p + t * (v + t * (3 * (q - p) - 2 * v - w + t * (2 * (p - q) + v + w)));
      });
      row[3] *= j % 3 ? 1 : .93;
      return [...row, row[3], j % 3 ? 1 : .52];
    });
    sweep('beaver-long-curved-segmented-tail-' + (i + 1), 'body', '#879581', rows, 8);
  }
}

function haunch({ stack }, s) {
  const x = s * .427, z = -.051 * s;
  stack('beaver-purple-haunch-' + s, 'body', fur, [
    [x, .652, z, .163, .153, plum], [x, .703, z, .293, .278, .61],
    [x, .813, z, .364, .329], [x * .948, .992, z, .379, .399, 1.31],
    [x * .919, 1.188, z, .326, .37, 1.13], [x * .866, 1.329, z, .301, .298, .84],
    [x * .82, 1.422, z, .231, .19, .45]
  ], 26, (p, a, i, j) => {
    if (i === 1) p.y -= j % 2 ? .049 + .064 * abs(sin(a * 2.43)) : 0;
    if (i === 2) p.z += j % 2 ? .028 : 0;
    return .86 + .14 * sin(a * 4 + .037 * i);
  });
  stack('beaver-short-fur-shin-' + s, 'body', '#89947a', [
    [x, .33, z, .14, .131, .41], [x, .497, z, .184, .181, 1.11],
    [x, .648, z, .166, .164], [x, .754, z, .174, .179, .51]
  ], 10);
  stack('beaver-blue-rounded-boot-' + s, 'accent', blue, soften([
    [x * 1.376, .052, z + .191, .328, .353, enamel],
    [x * 1.405, .088, z + .217, .493, .508, navy],
    [x * 1.369, .164, z + .212, .517, .526, .84],
    [x * 1.32, .271, z + .184, .459, .467, 1.21],
    [x * 1.21, .373, z + .051, .339, .303, 1.24],
    [x * 1.041, .448, z + .02, .217, .193, .71],
    [x, .471, z, .173, .157, enamel]
  ]), 14, (p, a) => {
    p.x += s * .119 * cos(a);
    return .72 + .28 * cos(2 * a);
  });
}

function arm(build, { sweep, stack }, s) {
  const armed = s === -1, prefix = armed ? 'beaver-sword-' : 'beaver-shield-';
  const hand = (armed ? swordFrame() : shieldFrame().multiply(frame([0, 0, -.361], [0, 0, 0])))
    .multiply(frame([0, 0, 0], [0, armed ? -.056 : -.237, 0]))
    .scale(new Vector3(2.282, 2.236, 2.156));
  const wrist = new Vector3(-.023, -.021, -.124).applyMatrix4(hand).toArray();
  const elbow = [s * .881, 1.879, .193];
  const upper = between([s * .689, 2.385, .014], elbow), lower = between(elbow, wrist);
  sweep(prefix + 'arm-upper', 'body', fur, soften([
    upper(-.246, .121, .132, .46), upper(.134, .193, .21),
    upper(.394, .221, .253, 1.21), upper(.784, .191, .187), upper(1.142, .121, .134, .68)
  ]), 12);
  sweep(prefix + 'arm-forearm', 'body', lilac, soften([
    lower(-.25, .138, .149, .63), lower(-.082, .193, .211),
    lower(.266, .218, .227, 1.17), lower(.63, .162, .178),
    lower(1, .119, .108), [...new Vector3(-.013, 0, -.066).applyMatrix4(hand).toArray(), .079, .091, .63]
  ]), 12);
  stack('beaver-blue-shoulder-' + s, 'accent', blue, [
    [s * .721, 2.165, -.002, .218, .22, enamel], [s * .738, 2.196, .003, .307, .293, sky],
    [s * .746, 2.239, .011, .298, .283], [s * .731, 2.388, .008, .297, .279, 1.19],
    [s * .717, 2.529, 0, .226, .207], [s * .717, 2.586, 0, .089, .087, navy]
  ], 12, (p, a) => { p.y += .041 * cos(a); });
  sweep('beaver-blue-shoulder-spike-' + s, 'accent', blue, [
    [s * .731, 2.523, .002, .071, .112, enamel], [s * .747, 2.59, -.002, .092, .084],
    [s * .807, 2.739, -.019, .064, .052, 1.41], [s * .891, 2.923, -.036, .005, .006, .47]
  ], 9);
  grip(sculptor(build, hand), prefix + 'fist', fur, true);
}

function swordFrame() {
  return frame([-1.061, 1.982, .873], [.069, -.031, .151]);
}

function shieldFrame() {
  return frame([.99, 1.798, 1.086], [.026, .33, -.084]);
}

function shield(build) {
  const matrix = shieldFrame(), { sweep, stack, stud, surface } = sculptor(build, matrix);
  // Curve both faces of the existing cut-out buckler around the same
  // cylinder, including the bevels, engraved emblem and reinforced edge.
  const flat = new ExtrudeGeometry(shieldContour(), {
    depth: .097, bevelEnabled: true, bevelSize: .024, bevelThickness: .022, bevelSegments: 2, curveSegments: 6
  });
  const geometry = new TessellateModifier(.14, 8).modify(flat);
  flat.dispose();
  const point = new Vector3(), color = new Color(), colors = [], { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const { x, y, z } = point;
    color.set(z > .1 ? pewter : z > .083 ? '#51645d' : '#1f3535').multiplyScalar(.79 + .76 * y);
    colors.push(color.r, color.g, color.b);
    position.setZ(i, z + bow(x, y));
    point.fromBufferAttribute(normal, i);
    point.x += .72 * x * point.z;
    point.y += .222 * y * point.z;
    point.normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.applyMatrix4(matrix);
  build.part('beaver-thick-kite-shield-with-cutouts', geometry, 'dark', [0, 0, 0], undefined, undefined, '#51645d');
  const at = (x, y, z = .119) => [x, y, z + bow(x, y)];
  const crest = [
    [-.41, .553, .004], [-.273, .607, .043], [-.091, .608, .069],
    [.181, .561, .071], [.326, .512, .036], [.421, .493, .006]
  ];
  sweep('beaver-shield-brow', 'dark', '#152024', soften(crest.map(([x, y, r]) => [...at(x, y), r, r * .37])), 8, { axis: up });
  for (const s of sides) {
    // Hide the fist behind a thin, recessed liner inside each opening.
    surface('beaver-shield-inlay-' + s, 'dark', grey, 8, 8, (u, v) => {
      const x = .101 + (.211 + .119 * v) * u + .052 * sin(v * PI) * u;
      const y = -.351 + .601 * v + .067 * u * v;
      const z = .029 - .062 * sin(PI * v) * sin(PI * u);
      return [...at(s * x, y, z), .073 + .97 * (1 - v) ** 2 * sin(u * PI)];
    });
    const b = (x, y, w) => [...at(s * x, y), w, w * .731];
    sweep('beaver-shield-etched-line-' + s, 'dark', '#10181a', [
      b(.053, .242, .011), b(.097, .192, .032), b(.067, .144, .037), b(.035, .063, .011)
    ], 8);
    sweep('beaver-shield-window-' + s, 'accent', pewter, [
      b(.128, .267, .009), b(.29, .317, .018), b(.427, .335, .007)
    ], 7, { axis: up });
    for (let i = 0; i < 2; i++) {
      const pos = at(s * (.209 + .153 * i), .414 - .027 * i);
      stud(`beaver-shield-stud-seat-${s}-${i}`, 'dark', '#172724', pos, [.043, .048, .032], 7);
      sweep(`beaver-shield-stud-inset-${s}-${i}`, 'accent', ivory, [
        [...pos, .047, .044], [pos[0] + .026, pos[1] + .081, pos[2] + .093, .003]
      ], 7);
    }
    sweep('beaver-shield-grip-support-' + s, 'dark', grey, [
      [0, s * .33, .037, .059], [0, s * .332, -.172, .062], [0, s * .329, -.364, .068]
    ], 8);
  }
  for (let i = 0; i < 4; i++) {
    const x = -.484 + i * .041, y = .317 + sin(i) * .028;
    sweep('beaver-shield-notching-' + i, 'dark', '#182320', [
      [...at(x, y), .003], [...at(x + .012, y + .021), .008], [...at(x + .041, y + .063), .002]
    ], 5);
  }
  stack('beaver-shield-grip', 'dark', grey, [
    [0, -.386, -.361, .069], [0, -.312, -.361, .103], [0, .304, -.361, .101], [0, .39, -.361, .069]
  ], 10);
  for (let i = 0; i < 3; i++) {
    const [x, y, z] = at(0, -.252 - .166 * i);
    stud('beaver-shield-raised-stud-' + i, 'accent', pewter, [x, y, z], [.057, .061, .044], 9);
  }
  sweep('beaver-shield-sigil', 'dark', whisker, [
    [-.048, -.121, .121, .011], [0, -.071, .127, .029], [.04, -.149, .129, .013]
  ], 6, { axis: up });
}
