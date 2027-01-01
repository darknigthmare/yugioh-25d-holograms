import { Vector3 } from 'three';
import { between, frame, sculptor, up } from './HologramSculpt.js';
import { grip } from './HologramArmour.js';

const { sin, cos, PI, max } = Math;
const sides = [-1, 1];
const stone = '#78909a', edge = '#c9ccc3', shale = '#59677b';
const recess = '#243044', graphite = '#161427';

// The supplied stone model has deliberately angular dressed slabs. Keep the
// flat planes and taper their shoulders, making each bevel an actual facet.
function masonry({ stack, sweep, surface }) {
  // A corner spans two closely spaced vertices so the normal on the broad
  // face is unaffected by the narrow bevel below or beside it.
  function block(name, color, rows, { k = .747, joint, tint = 1 } = {}) {
    const points = [
      [-k, 1], [k, 1], [1, k], [1, -k], [k, -1], [-k, -1], [-1, -k], [-1, k]
    ];
    stack(name, 'body', color, rows, 16, (p, a, i, j) => {
      const col = Math.floor(j / 2), start = points[col], end = points[(col + 1) % 8];
      const t = j % 2 ? .978 : .022, [x, , z, w, d] = rows[i];
      p.x = x + w * (start[0] + (end[0] - start[0]) * t);
      p.z = z + d * (start[1] + (end[1] - start[1]) * t);
      joint?.(p, i, col);
      const shade = [.93, .66, .32, .41, .67, .84, .51, 1.22][col];
      const wear = sin(.854 * i + 1.025 * j);
      return max(.06, tint * (shade + .121 * wear));
    }, { preserve: true });
  }
  function cut(name, a, b, size, highlight) {
    const at = between(a, b);
    sweep(name, 'dark', graphite, [
      at(0, .001), at(.318, size), at(.643, size * .437), at(1, .001)
    ], 4, { shape: (p, _, i) => { if (i === 2) p.x -= size; } });
    if (highlight) {
      surface(name + '-chip', 'body', edge, 1, 1, (u, v) => {
        const [x, y, z] = at(.013 + .568 * v);
        return [x + size * (.71 + .817 * u), y, z + .0013];
      });
    }
  }
  return { block, cut };
}

export function buildStone(build) {
  const shape = sculptor(build), rock = masonry(shape);
  trunk(shape, rock);
  helmet(rock);
  for (const s of sides) {
    neckPipe(shape, s);
    leg(rock, s);
    arm(build, shape, s);
  }
  sword(build);
}

function trunk({ sweep }, { block, cut }) {
  block('stone-broad-carved-block-torso', stone, [
    [0, 1.411, .009, .454, .327, .22], [0, 1.511, .009, .562, .371, .56],
    [0, 1.879, .009, .661, .405, .51], [0, 2.163, .01, .736, .429],
    [0, 2.392, .01, .788, .456, 1.34], [0, 2.522, -.004, .797, .439, edge],
    [0, 2.649, -.083, .647, .362, .81], [0, 2.732, -.148, .411, .291, recess]
  ], { k: .791 });
  block('stone-heavy-angular-waist', shale, [
    [0, 1.177, .031, .527, .373, .31], [0, 1.221, .031, .576, .389, .82],
    [0, 1.264, .031, .559, .373, .46], [0, 1.433, .036, .535, .34, .58],
    [0, 1.531, .03, .488, .322, .21]
  ]);
  block('stone-belt-central-shield', stone, [
    [0, 1.035, .427, .143, .063, .36], [0, 1.147, .41, .149, .103],
    [0, 1.286, .389, .117, .123, 1.14], [0, 1.317, .348, .109, .093, edge]
  ]);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * .084, y = 2.431 + sin(i * 5.42) * .048;
    const h = .183 + .138 * sin(i * 1.93);
    const depth = d => .439 + .119 * (y - d - 2.163);
    cut('stone-fixed-chest-weathering-' + i, [x, y, depth(0)],
      [x - sin(i) * .041, y - h, depth(h)], .008, i % 2);
    const y2 = 2.198 - .048 * sin(7.617 * i), h2 = .126 + .118 * cos(i * 4.93);
    cut('stone-fixed-chest-seam-' + i, [x + .027, y2, .44],
      [x + .041, y2 - h2, .442 - h2 * .064], .005, false);
  }
  for (const s of sides) {
    block('stone-large-angular-shoulder-' + s, stone, [
      [s * .987, 2.126, .011, .249, .246, .22], [s * .966, 2.179, .017, .321, .332, .59],
      [s * .961, 2.326, .042, .357, .383, .53], [s * .981, 2.351, .051, .351, .401, .96],
      [s * .983, 2.704, .057, .311, .356, 1.25], [s * .957, 2.854, .024, .226, .288, edge]
    ], { k: .723, joint: p => { p.y += .26 * (s * p.x - .963); } });
    sweep('stone-shoulder-shadow-' + s, 'dark', recess, [
      [s * .635, 2.234, .301, .003], [s * .697, 2.272, .441, .009],
      [s * 1.23, 2.41, .443, .011], [s * 1.316, 2.467, .253, .004]
    ], 5, { axis: up });
    for (let i = 0; i < 4; i++) {
      const x = .819 + i * .12, y = 2.661 + .26 * (x - .963), h = .137 + .06 * sin(i * 3.27);
      cut(`stone-shoulder-chip-${s}-${i}`, [s * x, y, .421], [s * (x + .027), y - h, .421 + .102 * h], .011, true);
    }
  }
}

function helmet({ block, cut }) {
  block('stone-helmet-dark-gorget', shale, [
    [0, 2.391, .183, .133, .263, .36], [0, 2.474, .157, .298, .331, 1.07],
    [0, 2.593, .107, .394, .386, 1.41], [0, 2.71, .076, .381, .327, edge],
    [0, 2.736, .072, .324, .303, .34]
  ], { k: .481 });
  block('stone-angular-helmet-shell', stone, [
    [0, 2.623, .138, .167, .276, .41], [0, 2.681, .12, .227, .339, .64],
    [0, 2.821, .093, .262, .391, .93], [0, 2.851, .092, .289, .409, 1.31],
    [0, 2.957, .079, .247, .361], [0, 3.033, .117, .197, .258, .68]
  ], { k: .601 });
  block('stone-recessed-dark-face-visor', graphite, [
    [0, 2.683, .442, .139, .032, .37], [0, 2.714, .43, .189, .058],
    [0, 2.839, .431, .226, .069, .89], [0, 2.862, .411, .199, .048, .43]
  ]);
  block('stone-visor-upper-lintel', edge, [
    [0, 2.759, .452, .127, .072, .41], [0, 2.784, .446, .194, .087, .86],
    [0, 2.859, .441, .203, .08, .93], [0, 2.937, .387, .176, .081, .47]
  ]);
  block('stone-carved-lower-jaw-guard', edge, [
    [0, 2.663, .412, .111, .049, .46], [0, 2.704, .437, .171, .069],
    [0, 2.732, .442, .116, .072, 1.09]
  ]);
  block('stone-helmet-central-forehead-block', stone, [
    [0, 2.901, .299, .093, .189, .49], [0, 2.939, .291, .149, .216],
    [0, 3.049, .291, .123, .19, 1.28], [0, 3.083, .256, .091, .164, edge]
  ]);
  for (let i = -1; i < 2; i++) {
    cut('stone-brow-notch-' + i, [i * .052, 3.041, .483], [i * .056, 2.957, .505], .007, false);
  }
}

function neckPipe({ sweep }, s) {
  // Sweep down the outside, turn through the lip and return inside. The
  // recessed end wall is well behind the rim and remains visible in profile.
  const rear = [s * .763, 3.065, -.061], mouth = [s * .431, 2.474, .729];
  const at = between(rear, mouth);
  const axis = mouth.map((x, i) => x - rear[i]);
  // The outside, annular cut face, recessed cavity and its back form one
  // closed shell. Reversing the row order turns the normals inward.
  sweep('stone-long-hollow-neck-cylinder-' + s, 'body', stone, [
    at(-.092, .043, .048, .61), at(-.057, .098, .103, 1.08),
    at(.008, .124, .131), at(.069, .129, .132, 1.12),
    at(.709, .152, .158, .97), at(.934, .162, .167),
    at(.988, .163, .168, 1.23), at(1.002, .154, .161, edge),
    at(1.002, .104, .116, edge), at(.986, .103, .113, recess),
    at(.918, .097, .107, shale), at(.768, .093, .105, graphite)
  ], 16, { fixed: axis, shape: (p, a, i) => .77 + .32 * sin(2 * a + s * .129) - (i < 9 ? 0 : .33) });
  sweep('stone-pipe-socket-' + s, 'body', shale, [
    at(.284, .134, .137, .57), at(.314, .141, .146, 1.26),
    at(.332, .142, .145, edge), at(.36, .132, .141, recess)
  ], 12);
}

function leg({ block, cut }, s) {
  const x = s * .398, z = -.096 * s;
  block('stone-large-block-thigh-' + s, shale, [
    [x, .608, z + .054, .187, .178, .44], [x, .74, z + .042, .214, .216],
    [x * .941, .959, z - .041, .297, .274, 1.31], [x * .823, 1.224, -.013, .286, .281, .73]
  ]);
  block('stone-hip-angular-plate-' + s, stone, [
    [x * 1.313, .741, z + .071, .179, .239, .32],
    [x * 1.24, .848, z + .082, .214, .269],
    [x * 1.118, 1.149, z * .51 + .052, .197, .281, 1.41],
    [x, 1.249, .031, .134, .237, edge]
  ]);
  block('stone-hip-raised-flank-' + s, stone, [
    [x * .56, .834, .292, .142, .113, .34],
    [x * .56, .881, .271, .171, .13, .87],
    [x * .552, 1.24, .254, .119, .151, 1.07],
    [x * .541, 1.275, .231, .103, .114, edge]
  ]);
  block('stone-angular-armored-shin-' + s, stone, [
    [x * 1.19, .187, z, .167, .158, .44], [x * 1.144, .261, z + .021, .236, .23, .86],
    [x * 1.034, .541, z + .042, .223, .236], [x, .724, z + .073, .237, .263, 1.12],
    [x, .796, z + .014, .167, .164, .42]
  ]);
  block('stone-bevelled-knee-' + s, edge, [
    [x * 1.054, .49, z + .262, .093, .052, .42], [x, .62, z + .251, .168, .083, .97],
    [x, .721, z + .246, .193, .113, 1.14], [x, .797, z + .197, .115, .063, .66]
  ]);
  block('stone-broad-square-foot-' + s, shale, [
    [x * 1.203, .052, z + .127, .241, .319, .44], [x * 1.202, .088, z + .129, .291, .363, .86],
    [x * 1.194, .169, z + .12, .284, .347, .78], [x * 1.177, .227, z + .074, .254, .279, stone],
    [x * 1.172, .337, z + .031, .188, .194, .68]
  ]);
  for (let i = -1; i < 2; i++) {
    cut(`stone-knee-cut-${s}-${i}`, [x + i * .079, .721, z + .359], [x + i * .08, .641, z + .341], .009, false);
  }
}

function arm(build, { sweep }, s) {
  const elbow = s === 1 ? [.871, 1.418, .526] : [-.766, 1.756, .667];
  const hand = stoneHand(s), local = sculptor(build, hand);
  const target = new Vector3(-.036, -.008, s > 0 ? -.159 : -.156).applyMatrix4(hand).toArray();
  const at = between([s * .962, 2.343, .031], elbow);
  const cuff = between(elbow, target);
  // Broad flat sections retain a dressed stone cross section even on the
  // moving arm. The crossed wrists are separate in height as well as depth.
  const prism = { shape: (p, a) => .76 + .49 * sin(4 * a), phase: PI / 8, preserve: true };
  sweep('upper-arm-' + s + '-stone-segment', 'body', stone, [
    at(-.047, .184, .185, .54), at(.148, .244, .256, .81), at(.636, .228, .241, 1.08),
    at(.751, .263, .272, edge), at(.861, .245, .251), at(1.036, .197, .21, .71),
    at(1.136, .147, .143, .44)
  ], 10, prism);
  sweep('gauntlet-' + s + '-stone-heavy-forearm', 'body', stone, [
    cuff(-.136, .117, .118, .41), cuff(.043, .196, .204, .63), cuff(.129, .22, .207, 1.31),
    cuff(.481, .187, .19), cuff(.764, .172, .173, edge), cuff(.824, .154, .161, .54),
    cuff(.866, .181, .164, 1.13), cuff(.934, .169, .157), cuff(1.011, .146, .131, .51)
  ], 10, { ...prism, axis: up });
  sweep('gauntlet-' + s + '-stone-wrist', 'body', shale, [
    cuff(.886, .13), cuff(1.019, .123), [...new Vector3(-.026, .004, -.063).applyMatrix4(hand).toArray(), .115]
  ], 8, { axis: up });
  const prefix = 'hand-' + s + '-stone';
  grip(local, prefix, s < 0 ? shale : edge);
  local.stack(prefix + '-large-closed-fist', 'body', stone, [
    [0, -.083, -.046, .078, .067, .41], [0, -.037, -.036, .091, .077],
    [0, .076, -.038, .084, .073], [0, .098, -.041, .061, .041, edge]
  ], 8);
}

function stoneHand(s) {
  const grip = s > 0 ? swordFrame() : frame([.373, 1.89, .687], [-.147, -.231, .289]);
  return grip.multiply(frame([0, 0, 0], [0, s > 0 ? -.701 : 1.431, 0])).scale(new Vector3(1.612, 1.639, 1.612));
}

function swordFrame() {
  return frame([.106, 1.56, 1.321], [0, 0, -.516]);
}

function sword(build) {
  const local = sculptor(build, swordFrame());
  const { block, cut } = masonry(local);
  local.stack('sword-stone-carved-grip', 'body', shale, [
    [0, -.27, 0, .063, .067, .76], [0, -.218, 0, .089, .091],
    [0, -.197, 0, .076, .077], [0, .277, 0, .076, .077],
    [0, .353, 0, .067, .069, .71]
  ], 10);
  block('sword-stone-lower-pommel', stone, [
    [0, -.313, 0, .042, .032, .43], [0, -.273, 0, .104, .098, 1.13],
    [0, -.229, 0, .101, .097, .66]
  ]);
  block('sword-stone-broad-crossguard', edge, [
    [0, .247, 0, .251, .087, .52], [0, .283, 0, .319, .119],
    [0, .351, 0, .309, .118, 1.04], [0, .39, 0, .24, .093, .76]
  ]);
  block('sword-stone-long-chiseled-blade', edge, [
    [0, .354, 0, .117, .086, .51], [0, .449, 0, .116, .083, .81],
    [0, .907, 0, .121, .081], [0, 1.198, 0, .123, .08, 1.17],
    [0, 1.364, 0, .004, .013, 1.29]
  ], { k: .493 });
  for (let i = 0; i < 7; i++) {
    const y = .449 + .119 * i, z = .083 - .003 * i / 6;
    cut('sword-stone-nick-' + i, [-.045, y, z], [.034, y - .022, z], .007, true);
  }
}
