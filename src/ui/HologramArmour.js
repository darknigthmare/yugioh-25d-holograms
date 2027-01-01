import { Vector3 } from 'three';
import { celticSword } from './HologramArms.js';
import { between, frame, sculptor, soften, up } from './HologramSculpt.js';

const sides = [-1, 1];
const { sin, cos, abs, PI } = Math;
const steel = '#e0ead9';
const green = '#13805d', shadow = '#103c36', brass = '#ffc968', flax = '#ebd260';
const tunic = '#853f24', tan = '#f1b58a';

export function buildCelticGuardian(build) {
  guardianHead(build);
  const parts = sculptor(build);
  guardianTorso(parts);
  guardianLegs(parts);
  guardianArms(build, parts);
}

function warriorFace({ stack, sweep, surface, stud }, id, skin, { iris = '#b18730', mask = false } = {}) {
  // The model's local origin sits between the eyes. Flatten the cheeks near
  // the nose, recess the sockets, then curve the eyelids along that surface.
  const guardian = id === 'celtic';
  const face = guardian ? 'celtic-adult-elf-face' : id + '-face';
  stack(face, 'body', skin, [
    [0, -.269, .117, .045, .038, .56], [0, -.247, .092, .082, .083, .92],
    [0, -.19, .053, .14, .135, 1.02], [0, -.124, .03, .17, .165],
    [0, -.062, .016, .194, .188, mask ? '#391d22' : 1.02], [0, .002, .008, .197, .185, mask ? '#17101a' : .71],
    [0, .046, .003, .201, .199, mask ? '#17101a' : .85], [0, .118, 0, .198, .199, .77],
    [0, .202, -.008, .154, .161, .52], [0, .252, -.017, .085, .087, .4]
  ], 20, (p, angle, i) => {
    const x = abs(sin(angle)), z = cos(angle);
    if (i <= 6 && z > 0) p.z += z * x * x * (i > 3 ? .084 : .055);
    return .67 + .33 * Math.max(0, z);
  });
  stack(id + '-small-angular-nose', 'body', skin, [
    [0, -.117, .203, .012, .012, .48], [0, -.101, .212, .031, .024, .79],
    [0, -.085, .224, .021, .034, 1.2], [0, -.02, .189, .012, .033, 1.01],
    [0, .024, .183, .022, .021, .68]
  ], 8);
  sweep(id + '-serious-mouth-line', 'dark', '#51242b', [
    [-.064, -.16, .183, .002],[-.039, -.157, .193, .006],[.004, -.161, .195, .005],
    [.031, -.158, .194, .006],[.058, -.162, .185, .002]
  ], 4, { axis: up });
  sweep(id + '-lower-lip', 'body', skin, [
    [-.035, -.171, .19, .003], [0, -.174, .191, .008, .006, 1.23], [.032, -.171, .19, .002]
  ], 5, { axis: up });
  for (const s of sides) {
    // All four curves share the same almond outline. Using strips lets the
    // black eyelid frame the sclera even on the more oblique street camera.
    if (id === 'raider') continue;
    const eye = t => [.022 + .137 * t, -.013 + .038 * t * t, .205 - .032 * t * t];
    for (const lid of [true, false]) {
      surface((lid ? id + '-eyeliner-' : id + '-white-almond-eye-') + s, 'eye', lid ? '#22121c' : '#fff3d3', 7, 2,
        (u, v) => {
          const t = lid ? u * 1.12 - .06 : u;
          const [x, y, z] = eye(t);
          const height = (.003 + sin(u * PI) * (lid ? .038 : mask ? .015 : .024));
          return [s * x, y + height * (v * 2 - 1) + (lid ? .005 : 0), z - (lid ? .003 : 0) + v * (1 - v) * .01,
            lid ? 1 : 1 - .5 * v ** 4];
        });
    }
    const x = .081 * s;
    stud(id + '-small-gold-iris-' + s, 'eye', iris, [x, -.004, .201], [.025, mask ? .02 : .032, .012], 8);
    stud(id + '-dark-pupil-' + s, 'eye', '#24162c', [x - .003, -.001, .212], [.014, mask ? .016 : .022, .005]);
    stud(id + '-iris-light-' + s, 'eye', '#fffdf5', [x - .008, .005, .217], [.007, .008, .003], 4);
    sweep(id + '-stern-brow-' + s, 'dark', mask ? '#070613' : '#5e371a', [
      [s * .012, .009, .204, .004], [s * .049, .022, .203, .014, .009],
      [s * .127, .057, .179, .013, .009], [s * .174, .063, .129, .003]
    ], 5, { axis: up });
    if (guardian) {
      // The blue marks follow the relief of the cheekbones down to the chin.
      surface('celtic-blue-triangular-cheek-mark-' + s, 'dark', '#253777', 3, 3, (u, v) => {
        const xpos = .102 + (u - .5) * (.005 + .072 * v);
        return [s * xpos, -.16 + v * (.115 + .02 * u), .193 + .017 * v - .65 * xpos * xpos, .72 + .28 * v];
      });
      sweep('celtic-long-pointed-ear-' + s, 'body', skin, [
        [s * .166, -.018, .014, .058, .047, .74], [s * .236, -.004, .01, .076, .042],
        [s * .306, .018, -.01, .061, .031], [s * .407, .07, -.043, .033, .018],
        [s * .489, .1, -.082, .004, .003]
      ], 7, { axis: up });
      sweep('celtic-ear-fold-' + s, 'dark', '#91463a', [
        [s * .203, -.02, .052, .012], [s * .26, -.002, .048, .031, .008],
        [s * .319, .03, .019, .025, .008], [s * .43, .082, -.034, .003]
      ], 5, { axis: up });
      sweep('celtic-ear-helix-' + s, 'body', skin, [
        [s * .195, .004, .056, .012], [s * .243, .037, .049, .022],
        [s * .32, .063, .024, .015], [s * .469, .1, -.06, .003]
      ], 5, { axis: up });
    }
  }
}

function guardianHead(build) {
  const local = sculptor(build, frame([0, 2.912, .068], [.065, build.facing ? .185 * build.facing : .049, -.028]));
  const { sweep, stack, stud, surface } = local;
  warriorFace(local, 'celtic', '#ffd6aa');
  stack('celtic-long-blond-hair-cap', 'dark', flax, [
    [0, -.46, -.141, .328, .087, .58], [0, -.348, -.125, .292, .125, .7],
    [0, -.179, -.091, .224, .149, .81], [0, .028, -.055, .233, .181],
    [0, .143, -.009, .242, .229, .86], [0, .237, -.027, .182, .187, .5]
  ], 16, (p, a, i) => {
    if (i < 3) p.y += .051 * sin(3 * a) * (1 - i / 3);
    return .82 + .18 * cos(8 * a);
  });
  stack('celtic-green-pointed-helmet', 'accent', green, [
    [0, .123, -.027, .278, .294, .46], [0, .176, -.027, .278, .289],
    [0, .256, -.031, .249, .253], [0, .371, -.02, .19, .172, 1.16],
    [0, .494, -.001, .099, .086, 1.28], [0, .589, .031, .006, .005]
  ], 16, (p, a, i) => {
    if (i < 3) p.y += (.058 - .019 * i) * (cos(a) - abs(sin(a)));
    if (i >= 2 && cos(a) > .85) p.z += .014;
    return .74 + .26 * abs(cos(2 * a));
  });
  stack('celtic-fitted-visor', 'accent', steel, [
    [0, .107, -.022, .286, .3, shadow], [0, .122, -.022, .29, .306, .83],
    [0, .193, -.022, .289, .306], [0, .206, -.022, .275, .297, .68],
    [0, .216, -.022, .266, .284, shadow]
  ], 16, (p, a, i) => {
    p.y += .047 * cos(a) - .055 * abs(sin(a)) + (abs(sin(a)) < .1 && cos(a) > 0 ? (i < 2 ? -.06 : .037) : 0);
    return .84 + .16 * cos(5 * a);
  });
  sweep('celtic-helmet-mid-ridge', 'accent', '#70c99a', [
    [0, .279, .238, .014, .011], [0, .381, .167, .011, .008], [0, .581, .043, .003]
  ], 5);
  stud('celtic-helmet-jewel-setting', 'accent', shadow, [0, .204, .288], [.058, .086, .024], 9);
  stud('celtic-red-oval-helmet-jewel', 'accent', '#d31934', [0, .205, .308], [.04, .058, .026], 10);
  stud('celtic-jewel-glint', 'eye', '#fff2d6', [-.01, .226, .331], [.009, .011, .008], 5);
  for (const s of sides) {
    // Sculpt the existing crescent into a high inner cusp and a low, thin tip.
    const crest = [
      [.15, .308, .068, .043], [.227, .335, .064, .061],
      [.26, .421, .056, .08], [.212, .534, .051, .009],
      [.355, .494, .06, .061], [.48, .393, .06, .084],
      [.53, .231, .07, .049], [.5, .127, .08, .003]
    ];
    const lower = [
      [.15, .2, .065, .036], [.228, .212, .06, .045], [.265, .259, .056, .064],
      [.3, .286, .054, .069], [.343, .273, .062, .071], [.417, .227, .065, .053],
      [.471, .175, .073, .027], [.499, .124, .08, .002]
    ];
    surface('celtic-curved-ivory-helmet-horn-' + s, 'accent', steel, 7, 6, (u, v, i) => {
      const [x, y, z, depth] = lower[i], [xx, yy, zz, d] = crest[i];
      const q = .5 - .5 * cos(v * 2 * PI);
      return [s * (x + (xx - x) * q), y + (yy - y) * q, z + (zz - z) * q + (depth + (d - depth) * q) * sin(v * 2 * PI), .63 + .62 * q];
    });
    for (let i = 0; i < 5; i++) {
      const x = .019 + i * .041, y = i * .009, z = .254 - x * x * 2.32;
      sweep(`celtic-gold-fringe-${s}-${i}`, 'dark', i % 2 ? flax : '#fae578', [
        [s * x, .172, z - .057, .044, .035, .26],
        [s * (x + .006), .104, z - .021, .04, .035, .87],
        [s * x, .061 + y, z, .028, .021, 1.13],
        [s * (x - .008), .003 + y + (i % 2) * .017, z, .002, .002, .59]
      ], 5);
    }
    for (let i = 0; i < 4; i++) {
      const x = .214 - .011 * i, z = .087 - .079 * i;
      const flare = s < 0 && i < 2 ? .069 : (s * build.facing < 0 ? .086 : .113);
      sweep(`celtic-long-blond-side-lock-${s}-${i}`, 'dark', i % 2 ? flax : '#cda144', [
        [s * x, .091, z - .018, .045, .065, .59], [s * (x + .006), -.089, z, .036, .056, .92],
        [s * (x + .032), -.219, z - .011, .049, .061, 1.04],
        [s * (x + .059), -.374, z - .045, .055, .061],
        [s * (x + flare), -.509 + .037 * sin(4 * i), z - .087, .011, .01, .6]
      ], 5);
    }
  }
}

function guardianTorso({ stack, sweep, stud, surface }) {
  stack('celtic-brown-tunic-torso', 'dark', tunic, [
    [0, 1.284, -.039, .135, .12, .32], [0, 1.426, -.016, .313, .217, .65],
    [0, 1.586, 0, .314, .204], [0, 1.658, .004, .279, .201, .56],
    [0, 1.723, 0, .31, .213, 1.2], [0, 1.739, 0, .302, .19, .45],
    [0, 1.793, .01, .331, .225], [0, 1.891, .008, .323, .201, .42],
    [0, 2.048, .012, .346, .227, .67], [0, 2.282, 0, .471, .228, .79],
    [0, 2.404, 0, .464, .204, .59], [0, 2.511, 0, .197, .139, .53]
  ], 14, (p, a, i) => {
    p.z += p.x * .1;
    if (i < 9) p.y += .021 * sin(3 * a + i);
    return .89 + .11 * cos(5 * a + i);
  });
  stack('celtic-leather-waist-belt', 'dark', '#87412a', [
    [0, 1.504, 0, .342, .237, .4], [0, 1.516, 0, .35, .241, 1.47],
    [0, 1.602, 0, .341, .233, .79], [0, 1.618, 0, .327, .221, .45]
  ], 12, (p, a) => { p.y += .027 * sin(2 * a + .2); });
  stack('celtic-belt-pouch', 'dark', '#b86b3e', [
    [0, 1.46, .215, .065, .049, .48], [0, 1.507, .218, .128, .06, 1.11],
    [0, 1.61, .213, .119, .056], [0, 1.632, .203, .099, .036, .7]
  ]);
  stud('celtic-round-ivory-belt-clasp', 'accent', brass, [0, 1.549, .276], [.033, .035, .012]);
  stack('celtic-exposed-neck', 'body', tan, [
    [0, 2.381, .004, .182, .178, .44], [0, 2.539, .014, .124, .122, .69],
    [0, 2.727, .044, .111, .102], [0, 2.83, .052, .143, .128, .48]
  ], 10);
  stack('celtic-tall-collar', 'accent', steel, [
    [0, 2.377, .041, .254, .188, .48], [0, 2.414, .045, .211, .181, 1.03],
    [0, 2.463, .041, .194, .174, shadow], [0, 2.563, .028, .179, .174, 1.14],
    [0, 2.583, .028, .164, .162, .61]
  ], 12);
  stack('celtic-angular-green-breastplate', 'accent', green, [
    [0, 1.873, .023, .34, .235, shadow], [0, 1.896, .025, .358, .245, .67],
    [0, 1.982, .026, .375, .268, steel], [0, 2.004, .028, .369, .26, shadow],
    [0, 2.03, .028, .375, .276], [0, 2.213, .022, .434, .306, 1.33],
    [0, 2.337, .019, .42, .268, 1.01], [0, 2.441, 0, .358, .241, .48],
    [0, 2.517, .002, .137, .127, shadow]
  ], 20, (p, a, i) => {
    const z = Math.max(0, cos(a));
    p.z += p.x * .115 + .017 * z ** 7;
    p.y += (i < 5 ? .104 : .048) * sin(a) ** 2 - .052 * z ** 4;
    return .91 + .09 * cos(3 * a);
  });
  const panel = [
    [1.874, .137, .297], [1.928, .16, .319], [2.043, .147, .342], [2.17, .124, .359], [2.27, .104, .337]
  ];
  surface('celtic-chest-leather-panel', 'dark', '#af5833', 8, 4, (u, v, j, i) => {
    const [y, w, d] = panel[i], a = 2 * u - 1, x = a * w;
    return [x, y + .048 * a * a, d + x * .115 - .022 * a * a, j === 0 || j === 8 ? steel : .64 + .43 * sin(v * PI)];
  });
  stud('celtic-gorget-medal', 'accent', steel, [0, 2.327, .322], [.084, .103, .031], 9);
  sweep('celtic-gorget-link', 'accent', brass, [[0, 2.43, .256, .019], [0, 2.41, .326, .019], [0, 2.383, .352, .014]], 5);
  sweep('celtic-gorget-cord', 'dark', '#673631', [
    [-.15, 2.476, .164, .017], [-.116, 2.445, .224, .018], [0, 2.418, .269, .018],
    [.116, 2.445, .224, .018], [.15, 2.476, .164, .017]
  ], 5, { axis: up });
  for (const s of sides) {
    sweep('celtic-high-gorget-' + s, 'accent', steel, [
      [s * .198, 2.587, .142, .052, .031, 1.11], [s * .18, 2.498, .205, .033, .048, .72],
      [s * .152, 2.386, .264, .046, .044], [s * .073, 2.349, .293, .036, .021, .61],
      [0, 2.36, .299, .031, .014]
    ], 7);
    sweep('celtic-plate-border-' + s, 'accent', steel, panel.map(([y, w, d]) => [w * s, y + .047, d - .024 + w * .115 * s, .016]), 5);
    for (let i = 0; i < 2; i++) {
      const x = s * (.041 + i * .086), y = 1.807 + i * .044, z = .302 + x * .115 - .024 * i;
      sweep(`celtic-pendant-link-${s}-${i}`, 'accent', brass, [[x, y + .038, z, .01], [x, y + .119, z + .004, .014]], 5);
      stud(`celtic-pendant-${s}-${i}`, 'accent', steel, [x, y, z], [.036, .064, .023], 6);
    }
    const cape = (u, v) => {
      const flow = sin(v * PI), wave = 6 * PI * u + .56 * v * s;
      const x = s * u * (.544 + .584 * v) - .148 * v * v;
      const y = 2.476 - v * (1.977 + .124 * sin(PI * u) + .064 * cos(wave)) - .084 * u ** 2;
      const z = -.193 - .575 * v - .11 * flow + .124 * u ** 2 + (.036 + v * .087) * cos(wave);
      return [x, y, z, .58 + .28 * cos(wave) + .18 * flow];
    };
    surface('celtic-long-blue-rear-cloak-' + s, 'dark', '#2d4b8e', 14, 6, cape);
    surface('celtic-cloak-seam-' + s, 'dark', '#5278bb', 1, 6, (u, v) => {
      const [x, y, z] = cape(1 - .026 * u, v);
      return [x, y, z + .008];
    });
    const shoulder = (u, v, j, i) => {
      const a = (v - .5) * 4.42, x = [.287, .326, .383, .579, .684, .76, .827][j];
      const y = [2.255, 2.265, 2.269, 2.291, 2.362, 2.474, 2.536][j];
      const r = [.191, .268, .288, .295, .279, .226, .176][j];
      const rim = i === 0 || i === 10 || j === 0 || j === 6;
      const lift = sin(a) > 0 ? (s > 0 ? .127 : .076) * Math.min(j / 3, 1) : 0;
      return [s * (x + .065 * cos(a)), y + r * cos(a), s * .068 + (r + lift) * sin(a),
        rim ? '#cfddbd' : i === 1 || i === 9 || j === 1 || j === 5 ? shadow : .9 + .36 * cos(a)];
    };
    surface(`pauldron-${s}-celtic-green-shell`, 'accent', green, 6, 10, shoulder);
    for (let i = 0; i < 5; i++) {
      // Linear interpolation on the actual triangular patch keeps these
      // narrow seams flush with the sloping metal at street camera distance.
      surface(`pauldron-${s}-vent-${i}`, 'dark', shadow, 1, 1, (u, v) => {
        const x = .088 + i * .158 + u * .056 + .12 * v, y = .123 + v * .269;
        const a = shoulder(0, .8, 2, 8), b = shoulder(0, .8, 3, 8);
        const c = shoulder(0, .9, 2, 9), d = shoulder(0, .9, 3, 9);
        return [0, 1, 2].map(j => (x + y < 1
          ? a[j] * (1 - x - y) + b[j] * x + c[j] * y
          : b[j] * (1 - y) + c[j] * (1 - x) + d[j] * (x + y - 1)) + (j === 2 ? .003 : 0));
      });
    }
    for (const edge of [0, 10]) {
      const path = [0, 1, 2, 3, 4, 5, 6].map(j => [...shoulder(j / 6, edge / 10, j, edge).slice(0, 3), .034, .024]);
      sweep(`pauldron-${s}-celtic-ivory-rim-${edge}`, 'accent', steel, path, 5, { axis: up });
      if (edge) for (const j of [2, 4]) {
        const [x, y, z] = path[j];
        stud(`pauldron-${s}-celtic-ivory-rivet-${j}`, 'accent', '#627c73', [x, y, z + .026], [.024, .023, .014], 5);
      }
    }
    sweep('celtic-raised-shoulder-flange-' + s, 'accent', steel,
      Array.from({ length: 11 }, (_, i) => [...shoulder(1, i / 10, 6, i).slice(0, 3), .034, .03]), 5);
  }
}

function guardianLegs({ stack, stud }) {
  for (const s of sides) {
    // The front leg carries the weight, the rear heel turns out under the cape.
    const z = s > 0 ? .233 : -.181;
    const knee = s * (s > 0 ? .343 : .406);
    const ankle = s * (s > 0 ? .422 : .526);
    stack('celtic-brown-thigh-' + s, 'dark', '#402937', [
      [knee, .726, z + .039, .11, .129, .59], [knee, .87, z + .059, .135, .149],
      [knee, .929, z + .061, .139, .152, .72], [knee * .97, .963, z + .055, .15, .161, 1.19],
      [knee * .944, .998, z + .052, .145, .158, .62], [knee * .897, 1.051, z + .05, .159, .177],
      [knee * .75, 1.181, z * .724, .177, .195, 1.19], [s * .2, 1.323, z * .412, .194, .204, .91],
      [s * .162, 1.437, z * .24, .19, .175, .58], [s * .15, 1.508, z * .176, .164, .16, .48]
    ], 10, (p, a, i) => { if (i < 6) p.y += .016 * sin(2 * a + i); });
    stack('celtic-green-shin-guard-' + s, 'accent', green, [
      [ankle, .15, z, .108, .124, shadow], [ankle, .243, z, .119, .128, 1.21],
      [ankle * .99, .303, z, .107, .11, .58], [ankle * .961, .379, z, .114, .123],
      [(ankle + knee) / 2, .573, z, .145, .168, 1.09], [knee, .705, z + .03, .152, .161],
      [knee, .752, z + .046, .152, .165, shadow], [knee, .764, z + .049, .164, .177, steel],
      [knee, .819, z + .051, .161, .171, '#7f9c91']
    ], 10, (p, a, i) => {
      if (i >= 5) p.y += .081 * cos(a) ** 3;
      p.z += .026 * Math.max(0, cos(a)) ** 9;
      return .84 + .16 * cos(4 * a);
    });
    stud('celtic-clasp-' + s, 'accent', brass, [knee, .871, z + .245], [.034, .036, .017]);
    stack('celtic-green-pointed-boot-' + s, 'dark', '#1d4b40', [
      [ankle, .044, z + .119, .137, .259, '#100f1a'], [ankle, .086, z + .119, .142, .262, '#322433'],
      [ankle, .101, z + .112, .14, .26], [ankle, .146, z + .112, .137, .226, 1.18],
      [ankle, .18, z + .048, .119, .161], [ankle, .227, z, .105, .11]
    ], 12, (p, a, i) => {
      p.x += s * (p.z - z) * (s > 0 ? .223 : .71);
      if (i < 4) p.y += .023 * Math.max(0, cos(a)) ** 6;
    });
  }
}

// Work from the hilt's frame. The fingers close around the same local axis
// that the blade and point guards use, including throughout the attack pose.
export function grip({ sweep, stack }, prefix, skin, detailed = false) {
  const blend = rows => detailed ? soften(rows) : rows;
  stack(prefix + '-skin-glove', 'body', skin, blend([
    [-.021, -.109, -.045, .046, .038, .59], [-.022, -.076, -.047, .084, .054, .83],
    [-.022, .031, -.062, .097, .062], [-.024, .093, -.046, .09, .052],
    [-.021, .117, -.042, .061, .031, .66]
  ]), detailed ? 12 : 8);
  for (let i = 0; i < 4; i++) {
    const y = .087 - i * .056, radius = .031 - .0014 * i;
    sweep(prefix + '-gripping-finger-' + i, 'body', skin, blend([
      [-.085, y, -.043, radius * 1.11, .047, .6], [-.085, y + .001, .02, radius, .033],
      [-.058, y - .001, .062, radius, .034, 1.09], [.019 - .003 * i, y - .01, .073, radius, .026],
      [.053 - .002 * i, y - .017, .045, radius * .94, .025, .81],
      [.063, y - .02, .014, radius * .71, .021, .66]
    ]), detailed ? 9 : 6, { axis: up });
  }
  sweep(prefix + '-thumb', 'body', skin, blend([
    [.046, .013, -.056, .054, .047, .73], [.093, .045, -.017, .048, .043],
    [.099, .072, .029, .042, .038], [.073, .082, .069, .034, .032],
    [.023, .079, .091, .022, .023, .83]
  ]), detailed ? 9 : 7);
}

function guardianArms(build, { sweep }) {
  for (const s of sides) {
    const raised = s > 0;
    const elbow = raised ? [.727, 1.989, .296] : [-.669, 1.891, .075];
    const wrist = raised ? [.794, 2.091, .819] : [-.798, 1.641, .502];
    const prefix = 'gauntlet-' + (raised ? 'rest' : '1') + '-celtic-';
    const sleeve = between([s * .542, 2.371, s * .058], elbow);
    const cuff = between(elbow, wrist);
    sweep(`upper-arm-${-s}-celtic-brown-sleeve`, 'dark', tunic, [
      sleeve(-.14, .117, .109, .41), sleeve(.06, .179, .168, .56),
      sleeve(.29, .166, .163, 1.1), sleeve(.366, .135, .139, .53),
      sleeve(.412, .143, .144, .87), sleeve(.57, .151, .173, 1.26),
      sleeve(.766, .133, .143, .92), sleeve(.872, .119, .123, .49),
      sleeve(.932, .129, .13), sleeve(1.055, .138, .128), sleeve(1.169, .083, .087, .39)
    ], 9, { shape: (p, a, i) => {
      p.y += .014 * sin(2 * a + i);
      return .84 + .16 * cos(4 * a + .66 * i);
    } });
    sweep(prefix + 'ivory-bracer', 'accent', steel, [
      cuff(-.037, .127,.125, shadow), cuff(.06, .16, .157, '#6c9282'),
      cuff(.113, .159, .156, steel), cuff(.135, .143, .144, shadow),
      cuff(.229, .151, .162, 1.18), cuff(.631, .121, .138, .91),
      cuff(.804, .109, .112, .78), cuff(.832, .117, .116, shadow),
      cuff(.864, .122, .118, 1.13), cuff(.93, .12, .108, .91),
      cuff(.957, .104, .105, shadow)
    ], 10, { shape: (p, a, i) => {
      if (i > 3 && i < 7) p.x += s * .018 * abs(sin(a)) ** 6;
      return .89 + .11 * cos(3 * a);
    } });
    sweep(prefix + 'wrist', 'body', tan, [cuff(.888, .08), cuff(1.014, .087), cuff(raised ? 1.149 : 1.073, .069)], 8);
  }
  const hilt = sculptor(build, frame([-.796, 1.594, .628], [.098, .031, .3]));
  grip(hilt, 'hand-1-celtic', tan);
  celticSword(hilt);
  reach(sculptor(build, frame([.81, 2.106, .913], [.023, .124, -.579])), 'hand-rest-celtic', tan);
}

function reach(hand, prefix, skin) {
  hand.sweep(prefix + '-skin-glove', 'body', skin, [
    [-.013, -.014, -.158, .081, .089, .59], [-.011, -.013, -.064, .096, .081, .74],
    [.009, -.026, -.005, .125, .071], [.022, .001, .068, .132, .055, 1.11],
    [.036, .003, .106, .106, .044]
  ], 9);
  for (let i = 0; i < 4; i++) {
    const x = -.071 + .061 * i, end = [.219, .246, .223, .179][i], r = .033 - .0019 * i;
    const splay = (i - 1.5) * .026;
    hand.sweep(prefix + '-outstretched-finger-' + i, 'body', skin, [
      [x, .008, .053, r, .049, .65], [x, .011, .102, r, .036, 1.12],
      [x + splay, -.019, end * .735, r], [x + 1.1 * splay, -.063, end - .011, r * .93, r * .91, 1.04],
      [x + 1.14 * splay, -.119 + .009 * i, end, r * .74, r * .76, .9],
      [x + 1.16 * splay, -.143 + .012 * i, end - .014, r * .42, r * .46, .71]
    ], 6);
  }
  hand.sweep(prefix + '-thumb', 'body', skin, [
    [-.031, -.038, -.072, .065], [-.098, -.035, -.012, .053],
    [-.157, -.061, .026, .046], [-.211, -.093, .094, .034], [-.235, -.106, .118, .017]
  ], 7, {axis: up});
}

const jade = '#148266', lacquer = '#082a30', navy = '#333b87', indigo = '#18172f', knot = '#b42129';

export function buildMasaki(build) {
  masakiHead(build);
  const parts = sculptor(build);
  masakiTorso(parts);
  masakiLegs(parts);
  masakiArms(build, parts);
}

function masakiHead(build) {
  const local = sculptor(build, frame([.035, 2.808, .152], [.089, build.facing ? .224 * build.facing : .737, .028]));
  const { sweep, stack, surface, stud } = local;
  warriorFace(local, 'masaki', '#efab81', { iris: '#e8b52b', mask: true });
  stack('helm', 'accent', jade, [
    [0, .03, -.022, .264, .269, lacquer], [0, .086, -.023, .284, .289, .76],
    [0, .18, -.03, .268, .268, .95], [0, .276, -.034, .217, .231, 1.14],
    [0, .354, -.026, .124, .143, .75], [0, .399, -.018, .035, .031, 1.42]
  ], 16, (p, a, i, j) => {
    if (j % 4 === 0) p.multiplyScalar(1.02);
    return j % 4 === 0 ? .29 : .73 + .33 * sin(4 * a + .2 * i);
  });
  const visor = (u, v) => {
    const a = u * 2 - 1;
    const w = .291 + .008 * v;
    return [w * a, .114 + .036 * a ** 2 - v * .049, .248 + .108 * v - .246 * a * a,
      (v === 1 ? .35 : 1) * (.9 + .35 * cos(11 * a))];
  };
  for (const s of sides) {
    sweep('kabuto-ridge-' + s, 'accent', '#0b4d43', [
      [s * .198, .091, .178, .012], [s * .181, .19, .171, .013],
      [s * .141, .288, .134, .011], [s * .076, .358, .083, .009], [0, .407, 0, .008]
    ], 5);
  }
  surface('visor', 'accent', jade, 12, 4, visor);
  sweep('visor-lip', 'accent', '#91ceae',
    Array.from({ length: 11 }, (_, i) => [...visor(i / 10, 1).slice(0, 3), .01, .012]), 5, { axis: up });
  sweep('moon', 'accent', '#ffd249', [
    [-.118, .366, .239, .003], [-.097, .313, .251, .013, .013, .74],
    [-.064, .269, .258, .027, .026], [.012, .249, .262, .042, .041, 1.27],
    [.075, .272, .253, .045, .041], [.104, .326, .247, .037, .033, 1.31],
    [.096, .387, .24, .026, .024], [.071, .431, .233, .013, .013],
    [.036, .459, .229, .003]
  ], 9);
  sweep('moon-mount', 'accent', lacquer, [
    [0, .149, .232, .026], [0, .234, .221, .04], [0, .261, .251, .026]
  ], 6);
  // Overlapping helmet lames bend around the head to meet behind the nape.
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      surface(`kabuto-${s}-${i}`, 'accent', jade, 8, 3, (u, v, j, k) => {
        const a = 1.057 + 2.085 * u, r = .281 + .026 * (i + v);
        const nape = s < 0 ? .018 * (i + v) : 0;
        return [s * r * sin(a), .085 - .076 * (i + v) - .036 * u - .011 * v + nape,
          r * cos(a) - .034, [lacquer, 1.28, .81, lacquer][k]];
      });
    }
    sweep('kabuto-flare-' + s, 'accent', jade, [
      [s * .244, .074, .146, .055, .045, .48], [s * .291, .119, .151, .064, .047],
      [s * .325, .166, .123, .082, .041, '#addcc7'], [s * .344, .192, .105, .069, .017, .77]
    ], 6);
    stud('kabuto-pin-' + s, 'accent', lacquer, [s * .318, .157, .163], [.019, .025, .014], 5);
    sweep('chin-tie-' + s, 'dark', knot, [
      [s * .215, .021, .126, .022], [s * .174, -.096, .161, .019],
      [s * .125, -.199, .17, .018], [s * .062, -.229, .191, .013], [0, -.237, .202, .011]
    ], 6);
    sweep('cheek-guard-' + s, 'accent', jade, [
      [s * .196, -.068, .089, .058, .047, .55], [s * .166, -.089, .128, .06, .041, 1.37],
      [s * .114, -.095, .171, .049, .033], [s * .07, -.069, .19, .013, .016]
    ], 7, { axis: up });
  }
}

function masakiTorso({ stack, sweep, surface }) {
  stack('torso', 'dark', navy, [
    [0, 1.199, -.057, .192, .142, .46], [0, 1.363, -.048, .351, .256, .7],
    [0, 1.493, -.04, .349, .251, indigo], [0, 1.722, -.022, .309, .216],
    [0, 2.194, .008, .421, .249, .7], [0, 2.326, .008, .472, .231],
    [0, 2.443, .011, .38, .214, .77], [.021, 2.536, .038, .196, .162],
    [.03, 2.651, .072, .165, .144, indigo]
  ], 12, p => { p.z -= p.x * .171; });
  stack('breastplate', 'accent', jade, [
    [0, 1.517, -.02, .309, .261, lacquer], [0, 1.568, -.02, .337, .289, .77],
    [0, 1.948, 0, .391, .332, .93], [0, 2.065, .007, .403, .343, 1.11],
    [0, 2.077, .007, .399, .344, lacquer], [0, 2.098, .007, .403, .347, '#7dc9a7'],
    [0, 2.284, .011, .409, .324, 1.32], [0, 2.309, .011, .416, .327, lacquer],
    [0, 2.41, .011, .393, .234, .84], [0, 2.445, .024, .188, .178, lacquer]
  ], 16, (p, a, i) => {
    p.z -= p.x * .171;
    if (i > 5) p.y += .068 * abs(sin(a)) - .069 * Math.max(0, cos(a)) ** 5;
    return .94 + .24 * sin(4 * a);
  });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .047;
    sweep('cuirass-clasp-' + i, 'dark', lacquer,
      [[x, 2.121, .354 - x * .171, .013], [x, 2.202, .354 - x * .171, .014]], 5);
  }
  stack('waist-sash', 'dark', '#b53826', [
    [0, 1.407, -.04, .474, .388, .86], [0, 1.46, -.04, .511, .404, 1.31],
    [0, 1.49, -.039, .499, .383, .56], [0, 1.551, -.029, .411, .307, 1.35],
    [0, 1.581, -.025, .379, .291, .45], [0, 1.611, -.023, .362, .289, .98],
    [0, 1.631, -.023, .354, .281, .62]
  ], 12, (p, a, i) => { p.y += .032 * sin(a + i * .965); });
  stack('lacquered-collar', 'accent', jade, [
    [0, 2.374, .012, .249, .284, lacquer], [.016, 2.427, .044, .218, .24, .93],
    [.017, 2.516, .055, .185, .19, lacquer], [.031, 2.543, .077, .184, .185, 1.44]
  ], 10, (p, a) => { p.y -= .061 * cos(a); });
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const x = s * (.211 + i * .084);
      sweep(`collar-${s}-${i}`, 'dark', i ? knot : lacquer, [
        [x, 2.447, -.123, .021], [x + s * .053, 2.512, .043, .033],
        [x, 2.466, .177, .03], [x, 2.374, .245 - x * .17, .031],
        [x + s * .014, 2.274, .307 - x * .26, .022]
      ], 6);
    }
    // Four shallow, overlapping lames around the upper arm. Each plate
    // remains anchored to the shoulder as the sleeves move under it.
    for (let i = 0; i < 4; i++) {
      const shell = (u, v, j, k) => {
        const a = (u - .5) * 3.261, l = i + v, w = .214 + .024 * l;
        const lap = Math.max(0, 1 - l);
        const y = 2.356 - .11 * l + w * cos(a) - .092 * lap;
        const x = .336 + .125 * l + .107 * cos(a) - .124 * lap;
        return [s * x, y, -.039 * s + (.301 + .049 * l) * sin(a),
          k === 0 || k === 3 || j === 0 || j === 10 ? lacquer : k === 1 ? 1.52 : .93];
      };
      surface(`sode-${s}-lamella-${i}`, 'accent', jade, 10, 3, shell);
      for (const side of [3, 8]) {
        const a = shell(side / 10, .33), b = shell(side / 10, 1.05);
        sweep(`sode-${s}-lace-${i}-${side}`, 'dark', knot,
          [[a[0], a[1] + .003, a[2], .012], [b[0], b[1] + .003, b[2], .011]], 4);
      }
    }
    sweep('sode-end-' + s, 'accent', lacquer,
      Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10 - .5) * 3.261;
        return [s * (.836 + .107 * cos(a)), 1.916 + .31 * cos(a), -.039 * s + .497 * sin(a), .017];
      }), 5);
  }
}

function masakiLegs({ stack, sweep, surface }) {
  for (const s of sides) {
    const front = s > 0;
    const knee = front ? [.804, .984, .418] : [-.727, .711, -.234];
    const heel = front ? [.873, .19, .129] : [-.918, .19, -.397];
    const [x, y, z] = knee, [h, , d] = heel;
    // Keep the gathered fabric above the greaves, including on the bent leg.
    sweep('leg-' + s, 'dark', '#3c5094', [
      [s * .121, 1.43, -.046, .171, .188, .55], [s * .29, 1.317, .006, .216, .231, .67],
      [x * .621, y * .355 + .792, z * .575, .212, .241, 1.14],
      [x * .768, y + .169, z * .746, .211, .228, .73],
      [x * .861, y + .125, z * .906, .243, .256, 1.13],
      [x, y, z, .227, .231, 1.16], [x * 1.022, y - .093, z - .026, .204, .212, .64],
      [x * 1.035, y - .119, z - .051, .214, .231, 1.03],
      [x * 1.056, y - .173, z - .072, .201, .195, .76],
      [x * 1.086, y - .227, z - .088, .171, .164, .36],
      [x * 1.084, y - .249, z - .097, .127, .136, .53]
    ], 10, { shape: (p, a, i) => {
      p.z += .017 * sin(a * 3 + i);
      return .85 + .15 * cos(4 * a + i);
    } });
    stack('greave-' + s, 'accent', jade, [
      [h, .159, d, .114, .14, lacquer], [h, .239, d, .129, .143],
      [h, .269, d, .121, .137, .57], [(x * 1.07 + h) * .5, y * .49 + .045, (z + d) * .5 - .039, .138, .167],
      [x * 1.085, y - .274, z - .104, .168, .17, 1.16],
      [x * 1.087, y - .246, z - .101, .173, .183, lacquer],
      [x * 1.087, y - .221, z - .096, .176, .187, .83]
    ], 10, (p, a) => .87 + .26 * cos(5 * a));
    stack('shoe-' + s, 'dark', '#172435', [
      [h, .035, d + .102, .139, .244, '#130e21'], [h, .079, d + .11, .143, .249, '#523735'],
      [h, .094, d + .11, .143, .25, 1.14], [h, .162, d + .078, .126, .225],
      [h, .222, d, .113, .118, .61]
    ], 12, p => {
      const a = s * (front ? .714 : .912), delta = p.z - d, width = p.x - h;
      p.x = h + width * cos(a) + delta * sin(a);
      p.z = d + delta * cos(a) - width * sin(a);
    });
    for (const frontPanel of [true, false]) {
      const base = frontPanel ? .479 : 1.322;
      const raised = front && !frontPanel;
      const reach = frontPanel ? (front ? .124 : .087) : (raised ? .188 : .149);
      const lead = front ? (raised ? .063 : .083) : -.028;
      for (let i = 0; i < 4; i++) {
        const edge = (u, v, j, k) => {
          const a = base + (u - .5) * .741, l = i + v;
          // Wrap the outside tasset over the raised thigh, then turn its
          // lower edge down. The inside panel drops in front of the knee.
          const overKnee = raised ? Math.max(0, l - 2) ** 2 : 0;
          const lip = k === 2 ? (frontPanel ? .004 : .012) : 0;
          const radius = .451 + reach * l - .046 * Math.max(0, 1 - l) - .037 * overKnee + lip;
          const y = frontPanel ? 1.456 - .11 * l : 1.52 - (raised ? .037 : .096) * l - .047 * overKnee;
          return [s * sin(a) * radius, y - .016 * cos(a) - (raised ? .038 * l * (u - .46) ** 2 : 0) + .77 * lip,
            cos(a) * radius * .824 + lead * l - .027,
            k === 0 || k === 3 || j === 0 || j === 5 ? lacquer : k === 1 ? 1.43 : .86];
        };
        surface(`skirt-${s}-${base}-${i}`, 'accent', jade, 5, 3, edge);
        if (frontPanel) for (const t of [.2, .8]) {
          const a = edge(t, .36), b = edge(t, 1.03);
          sweep(`tasset-lace-${s}-${t}-${i}`, 'dark', knot,
            [[a[0], a[1], a[2] + .006, .013], [b[0], b[1], b[2] + .006, .009]], 4);
        }
      }
    }
  }
}

function masakiArms(build, { sweep }) {
  // Blade, tsuba and sheath form one continuous line, slightly curved
  // towards its far end. Both wrist sockets are derived from that frame.
  const sword = frame([.202, 1.69, .772], [.108, -.076, -1.556]);
  const katana = sculptor(build, sword);
  const tsuka = 'sword-draw-1-';
  katana.stack(tsuka + 'sheath', 'accent', '#516095', [
    [.154, -1.734, 0, .018, .02, steel], [.141, -1.706, 0, .033, .031, steel],
    [.123, -1.623, 0, .036, .037], [.061, -1.253, 0, .041, .039, 1.24],
    [.022, -.883, 0, .043, .04], [0, -.401, 0, .045, .041, 1.17],
    [0, -.117, 0, .047, .044], [0, -.095, 0, .051, .048, steel],
    [0, -.071, 0, .053, .049, indigo]
  ], 8);
  katana.stack(tsuka + 'edge', 'accent', '#e7edf9', [
    [0, -.089, 0, .036, .013], [0, .153, 0, .041, .013]
  ], 6);
  katana.stack(tsuka + 'tsuba', 'accent', steel, [
    [0, .11, 0, .067, .071, indigo], [0, .124, 0, .138, .144, '#96b5ae'],
    [0, .146, 0, .142, .147, 1.32], [0, .163, 0, .116, .117, '#769488'],
    [0, .17, 0, .055, .061, indigo]
  ], 10);
  katana.stack(tsuka + 'tsuka', 'dark', '#233971', [
    [0, .144, 0, .049], [0, .387, 0, .047], [0, 1.233, 0, .042, .043, 1.42],
    [0, 1.249, 0, .047, .047, steel], [0, 1.326, 0, .043, .045, '#dbe9ff'],
    [0, 1.351, 0, .019, .025, '#84b2ba']
  ], 8);
  for (let i = 0; i < 8; i++) {
    const y = .482 + .096 * i;
    katana.surface(tsuka + 'wrap-' + i, 'accent', brass, 2, 2, (u, v) => {
      const a = (u - .5) * PI;
      return [.049 * sin(a), y + .044 * sin(a) + v * .022, .048 * cos(a)];
    });
  }
  for (const s of sides) {
    const prefix = 'sword-draw-' + s;
    const hand = sword.clone().multiply(frame([0, s < 0 ? -.207 : .298, 0], [0, s < 0 ? -1.07 : -.49, s < 0 ? 0 : PI]));
    grip(sculptor(build, hand), prefix + '-hand', '#e4a178');
    const wrist = new Vector3(-.054, 0, -.117).applyMatrix4(hand).toArray();
    const elbow = s < 0 ? [-.573, 1.667, .382] : [.684, 1.883, .174];
    const sleeve = between([s * .451, 2.354, s * -.053], elbow);
    const wristlet = between(elbow, wrist);
    sweep(prefix + '-sleeve', 'dark', navy, [
      sleeve(-.071, .116, .118, .31), sleeve(.085, .149, .153, .54),
      sleeve(.342, .167, .162), sleeve(.546, .166, .173, .66),
      sleeve(.649, .18, .181, 1.29), sleeve(.728, .168, .18, .57),
      sleeve(.763, .17, .183, .8), sleeve(.921, .191, .188, 1.32),
      sleeve(1.034, .16, .17), sleeve(1.116, .119, .117, .61)
    ], 10, { shape: (p, a, i) => {
      p.z += .021 * sin(3 * a + i);
      return .84 + .16 * cos(4 * a + i);
    } });
    sweep(prefix + '-bracer', 'accent', jade, [
      wristlet(-.011, .154, .156, lacquer), wristlet(.075, .174, .169, 1.33),
      wristlet(.11, .164, .161, lacquer), wristlet(.18, .157, .163, .93),
      wristlet(.38, .151, .146, 1.41), wristlet(.683, .116, .13),
      wristlet(.702, .118, .132, lacquer), wristlet(.737, .126, .132, 1.41),
      wristlet(.783, .113, .126, .88), wristlet(.815, .109, .114, lacquer)
    ], 10, { axis: up, shape: (p, a) => .8 + .2 * cos(3 * a) });
    const glove = sculptor(build, hand);
    glove.stack(prefix + '-hand-backplate', 'accent', jade, [
      [-.11, -.104, -.029, .03, .043, lacquer], [-.11, -.077, -.016, .034, .072, .81],
      [-.108, .074, -.016, .035, .073, 1.33], [-.091, .11, -.016, .032, .046, lacquer]
    ], 7);
    for (let i = 0; i < 3; i++) glove.stud(prefix + '-glove-pin-' + i, 'accent', steel,
      [-.137, -.052 + i * .052, -.012], [.014, .014, .024], 5);
    sweep(prefix + '-hand-wrist', 'body', tan,
      [wristlet(.752, .089), wristlet(.975, .086), wristlet(1.041, .064)], 8);
  }
}

const gold = '#ffcb44', ochre = '#965027', purple = '#642383', red = '#b71136', warm = '#df855e';
const bone = '#fff6db';

export function buildAxeRaider(build) {
  raiderHelmet(build);
  const local = sculptor(build);
  raiderBody(local);
  raiderLimbs(build, local);
}

function raiderHelmet(build) {
  const local = sculptor(build, frame([.036, 2.881, .079], [.008, build.facing ? .23 * build.facing : -.179, .067]));
  const { stack, sweep, stud, surface } = local;
  warriorFace(local, 'raider', warm, { mask: true });
  stack('turban', 'dark', red, [
    [0, .183, .007, .223, .211, .35], [0, .236, -.011, .223, .217, .88],
    [0, .304, -.014, .192, .182, 1.26], [0, .353, -.017, .137, .13, 1.52],
    [0, .381, -.014, .068, .064, .81]
  ], 13, (p, a) => .86 + .15 * cos(4 * a));
  stack('helm', 'accent', gold, [
    [0, .087, -.007, .253, .259, ochre], [0, .102, -.007, .264, .269],
    [0, .196, -.015, .261, .264, 1.13], [0, .222, -.016, .253, .256, 1.14],
    [0, .232, -.016, .208, .216, ochre]
  ], 16, (p, a, i) => {
    if (i < 2) p.y -= .084 * Math.max(0, cos(a)) ** 6;
    return .94 + .24 * cos(a * 3);
  });
  stud('visor-medallion', 'accent', ochre, [0, .2, .238], [.099, .077, .021], 8);
  stud('visor-ruby', 'accent', red, [0, .214, .252], [.079, .062, .021], 8);
  sweep('visor-fin', 'accent', gold, [
    [0, .091, .243, .038], [0, .044, .261, .041, .061],
    [0, -.031, .283, .03, .057], [0, -.121, .318, .004]
  ], 8);
  for (const s of sides) {
    surface('helmet-eye-' + s, 'dark', '#1d1322', 6, 2, (u, v) => {
      const x = .027 + u * .153;
      return [s * x, -.015 + .058 * u * u + (v - .5) * (.009 + .037 * sin(u * PI)), .214 - 1.57 * x * x];
    });
    sweep('visor-spike-' + s, 'accent', gold, [
      [s * .143, .095, .192, .042], [s * .168, .081, .213, .047, .039],
      [s * .231, -.025, .308, .004, .004]
    ], 8);
    sweep('visor-wing-' + s, 'accent', gold, [
      [s * .235, .153, -.01, .029], [s * .261, .153, -.01, .043],
      [s * .419, .153, -.01, .004]
    ], 7, { axis: up });
    sweep('kerchief-' + s, 'dark', purple, [
      [s * .218, .156, -.024, .061, .12, .43], [s * .225, .044, -.014, .044, .167, .59],
      [s * .217, -.102, -.007, .064, .164], [s * .246, -.224, -.022, .054, .131, 1.31],
      [s * .251, -.267, -.059, .037, .081, .67]
    ], 9, { fixed: [0, -1, 0], shape(p, a) { p.z += .05 * sin(a * 2); return .89 + .15 * cos(4 * a); } });
  }
  for (let i = 0; i < 2; i++) {
    surface(i ? 'turban-ribbon' : 'turban-knot', 'dark', purple, 11, 4, (u, v) => {
      const t = (v - .5) * (.02 + .124 * sin(PI * u));
      const y = .026 + .484 * u - i * .112 * u + .076 * sin(PI * (2 * u - 1)) + t;
      return [.112 + .938 * u, y, -.108 - .317 * u + .035 * cos(PI * 2 * v) + .019 * sin(u * PI * 5 + i), u > .78 ? '#d692cb' : .89 + .39 * cos(4 * v * PI)];
    });
  }
  stud('kerchief-knot', 'accent', jade, [.244, .038, -.155], [.054, .071, .051]);
}

function raiderBody({ stack, sweep, stud, surface }) {
  // A single tapered abdominal wall with a linea alba and oblique grooves.
  stack('raider-muscle-torso', 'body', warm, [
    [0, 1.258, -.022, .238, .151, .46], [0, 1.414, -.016, .349, .203, .67],
    [0, 1.612, 0, .276, .178, .56], [0, 1.69, .011, .291, .206, 1.02],
    [0, 1.745, .013, .298, .192, .73], [0, 1.808, .018, .32, .231, 1.14],
    [0, 1.865, .029, .338, .215, .72], [0, 1.929, .04, .37, .249, 1.14],
    [0, 2.016, .029, .398, .234, .58], [0, 2.153, .019, .412, .216, .42],
    [0, 2.327, .007, .446, .194, .7], [0, 2.397, .01, .303, .161, .57],
    [0, 2.514, .019, .151, .127], [.025, 2.752, .031, .136, .136, .68]
  ], 20, (p, a, i, j) => {
    const z = Math.max(0, cos(a)), absX = abs(sin(a));
    if (i < 9) p.z += (.068 * absX * (1 - absX) * 3 - (j === 0 ? .021 : 0)) * z;
    p.z += p.x * .21;
    if (i > 2 && i < 9) p.y -= .046 * absX * z;
    return i > 2 && i < 9 && j === 0 ? .73 : .83 + z * .17;
  });
  stack('raider-short-cuirass', 'accent', gold, [
    [0, 1.956, .034, .394, .262, ochre], [0, 1.991, .036, .439, .296, gold],
    [0, 2.009, .036, .448, .309, 1.27], [0, 2.208, .03, .515, .352, 1.24],
    [0, 2.357, .02, .5, .316], [0, 2.485, .021, .424, .227, .83],
    [0, 2.563, .016, .193, .166, 1.18], [0, 2.554, .016, .17, .156, ochre]
  ], 20, (p, a, i) => {
    p.z += p.x * .212;
    p.y += (i < 3 ? .119 : i > 3 ? -.039 : .019) * cos(a) ** 2;
    return 1 + .21 * cos(3 * a);
  });
  // Partially bury the bevel inside the fitted cuirass.
  stack('chest-red-inset', 'dark', red, [
    [0, 2.308, .326, .087, .016, '#55112b'], [0, 2.322, .328, .093, .022],
    [0, 2.438, .247, .181, .023], [0, 2.446, .236, .177, .016, '#65122c']
  ], 14, p => { p.z += .211 * p.x - .58 * p.x ** 2; });
  sweep('raider-chest-collar', 'accent', '#ffe8a6', [
    [-.195, 2.517, .007, .016],[-.145, 2.514, .109, .022],
    [0, 2.506, .191, .023], [.145, 2.517, .171, .022], [.195, 2.521, .085, .016]
  ], 6);
  stack('raider-gold-belt', 'accent', gold, [
    [0, 1.442, .011, .349, .229, ochre], [0, 1.499, .018, .354, .25, gold],
    [0, 1.597, .021, .335, .232, bone], [0, 1.621, .022, .309, .221, ochre]
  ], 14, (p,a,i) => { if (!i) p.y -= .121 * Math.max(0, cos(a)) ** 9; });
  stack('raider-gold-clasp', 'accent', '#ffe69a', [
    [0, 1.303, .327, .039, .026, ochre], [0, 1.346, .324, .077, .039],
    [0, 1.516, .255, .129, .049], [0, 1.535, .237, .113, .039, ochre]
  ], 8);
  for (const s of sides) {
    sweep('raider-belt-flange-' + s, 'accent', gold, [
      [s * .28, 1.56, .125, .021], [s * .178, 1.533, .223, .027],
      [s * .098, 1.51, .261, .031], [s * .083, 1.398, .313, .021], [s * .044, 1.333, .328, .011]
    ], 5);
    for (let i = 0; i < 4; i++) {
      const a = .171 + i * .239, x = sin(a) * s * .487;
      stud(`cuirass-stud-${s}-${i}`, 'accent', '#ffe8a6',
        [x, 2.096 + .107 * cos(a) ** 2, .036 + .338 * cos(a) + .211 * x], [.027, .027, .025], 5);
    }
    const shoulder = (u, v, j, k) => {
      const a = (v - .5) * 3.641;
      const x = .305 + u * .539;
      const y = 2.277 + (.242 + .062 * u) * cos(a) + .096 * u * u;
      return [s * x, y, s * .103 + (.288 + .018 * u) * sin(a),
        j === 0 || j === 8 || k === 0 || k === 10 ? ochre :
          j <= 1 || j >= 7 || k <= 2 || k >= 9 ? gold : red];
    };
    surface('raider-pauldron-' + s, 'accent', gold, 8, 10, shoulder);
    sweep('raider-cuff-' + s, 'accent', gold,
      Array.from({ length: 11 }, (_, i) => [...shoulder(1, i / 10, 8, i).slice(0, 3), .043]), 6);
    for (let i = 0; i < 4; i++) {
      const x = .422 + i * .123;
      stud(`raider-shoulder-rivet-${s}-${i}`, 'accent', bone, [x * s, 2.308 + .008 * i ** 2, .287 + s * .103 + .005 * i],
        [.029, .028, .026], 5);
    }
    surface('kerchief-shadow-' + s, 'dark', purple, 12, 4, (u, v, j) => {
      const a = (u - .5) * 3.824, x = .711 + .302 * v;
      const y = 2.34 + .234 * cos(a) - (.267 + .159 * (j % 2)) * v;
      return [s * (x + .071 * v * v), y, s * .095 + .264 * sin(a) - .101 * v, .78 + .23 * cos(PI * j + .47 * v)];
    });
    surface('purple-kilt-' + s, 'dark', purple, 22, 6, (u, v, j) => {
      const a = u * PI, hem = j % 2 ? .132 + .071 * sin(7 * a + s) : .016 * cos(5 * a);
      const y = 1.504 - (.328 + hem) * v + .112 * sin(a) ** 2 * v;
      const r = .349 + .392 * v + .052 * cos(8 * a + .63 * v) * v;
      return [s * r * sin(a), y, (.692 * r - .035 * v) * cos(a) + .047 * v * sin(a) * s, .77 + .26 * cos(8 * a + .63 * v)];
    });
  }
}

function raiderLimbs(build, { stack, sweep }) {
  for (const s of sides) {
    const z = .17 * s, x = s * .523, ankle = s * .681;
    stack('raider-muscle-thigh-' + s, 'body', warm, [
      [x, .706, z, .106, .11, .38], [x, .825, z + .026, .145, .148],
      [x, .902, z + .047, .152, .173, 1.17], [x * .941, .939, z + .041, .174, .169, .89],
      [x * .807, 1.047, z * .942, .185, .19, 1.15], [x * .676, 1.176, z * .651, .211, .206],
      [x * .528, 1.303, z * .281, .203, .182, .64], [x * .394, 1.407, .012, .178, .134, .44],
      [x * .272, 1.473, .012, .149, .126, .4]
    ], 12, (p, a, i) => {
      p.z += .021 * cos(3 * a + i * .316);
      return .89 + .12 * cos(3 * a + i * .316);
    });
    stack('raider-greave-' + s, 'accent', gold, [
      [ankle, .148, z - .061, .128, .126, ochre], [ankle, .218, z - .068, .132, .134],
      [ankle * .98, .256, z - .067, .124, .127, ochre],
      [ankle * .959, .339, z - .053, .121, .132, 1.21], [(ankle + x) / 2, .573, z - .041, .159, .167],
      [x * 1.018, .678, z - .021, .162, .162, 1.15],
      [x, .738, z + .02, .153, .178, ochre], [x, .767, z + .023, .173, .178, red],
      [x, .826, z + .033, .17, .186, red], [x, .847, z + .036, .168, .18, gold],
      [x, .862, z + .036, .135, .15, ochre]
    ], 12, (p, a, i) => {
      if (i > 4) p.y += .093 * cos(a) ** 3;
      p.z += .029 * Math.max(0, cos(a)) ** 6;
      return .84 + .16 * cos(3 * a);
    });
    stack('raider-boot-' + s, 'dark', '#512137', [
      [ankle, .028, z + .051, .133, .266, indigo], [ankle, .081, z + .054, .143, .269, '#623a2b'],
      [ankle, .091, z + .056, .147, .264], [ankle, .142, z + .066, .14, .233, 1.26],
      [ankle, .172, z + .022, .124, .189], [ankle, .24, z - .063, .105, .122, .69]
    ], 12, p => { p.x += s * (p.z - z) * (s < 0 ? .536 : .296); });
    sweep('raider-greave-seam-' + s, 'accent', '#fff0bd', [
      [ankle, .194, z + .099, .012], [ankle * .98, .256, z + .093, .019],
      [ankle * .959, .339, z + .104, .019], [(ankle + x) / 2, .573, z + .152, .016],
      [x * 1.018, .769, z + .163, .01]
    ], 6);
    const armed = s < 0;
    const key = armed ? 'upper-arm-1-raider-' : 'upper-arm--1-raider-';
    const elbow = armed ? [-.772, 1.924, .038] : [.776, 1.924, .268];
    const arm = between([s * .5, 2.371, s * .092], elbow);
    const wrist = armed ? [-.821, 1.526, .39] : [.932, 1.899, .729];
    const cuff = between(elbow, wrist);
    sweep(key + 'muscle', 'body', warm, [
      arm(-.198, .082, .106, .41), arm(-.051, .162, .174, .57),
      arm(.093, .2, .212, .87), arm(.231, .188, .181, 1.14),
      arm(.332, .166, .163, .71), arm(.468, .161, .176),
      arm(.615, .158, .182, 1.15), arm(.788, .124, .154, .79),
      arm(.906, .109, .121, .76), arm(1.026, .114, .123, 1.07),
      arm(1.123, .073, .082, .54)
    ], 12, { shape: (p, a, i) => {
      p.z += .018 * sin(a * 3 + i * .19);
      return .82 + .18 * cos(3 * a + i * .19);
    } });
    sweep(key + 'muscle-forearm', 'body', warm, [
      cuff(-.101, .081, .087, .61), cuff(.013, .12, .114, .84), cuff(.134, .129, .142, 1.08),
      cuff(.279, .135, .149), cuff(.512, .117, .109, 1.08), cuff(.783, .09, .087, .73),
      cuff(1.001, .081, .082), cuff(armed ? 1.064 : 1.117, .068, .069)
    ], 11, { shape: (p, a) => .81 + .19 * cos(3 * a) });
    if (armed) {
      sweep(key + 'wristband', 'dark', red, [
        cuff(.621, .122, .107, .37), cuff(.682, .117, .108, 1.26),
        cuff(.742, .112, .104, .65), cuff(.851, .111, .099, 1.33),
        cuff(.922, .098, .094, .63), cuff(.967, .093, .089, .86)
      ], 9);
    }
  }
  const palm = frame([.949, 1.906, .837], [.476, .921, -1.984]);
  reach(sculptor(build, palm.scale(new Vector3(1.213, 1.052, 1.112))), 'hand--1-raider', warm);
  const axe = sculptor(build, frame([-.86, 1.473, .514], [.167, -.164, .279]));
  grip(axe, 'hand-1-raider', warm);
  axe.stack('gauntlet-1-raider-staff', 'accent', gold, [
    [0, -.357, 0, .051], [0, -.336, 0, .081, .083, 1.37],
    [0, -.301, 0, .072, .077, ochre], [0, -.279, 0, .053],
    [0, -.141, 0, .046], [0, .178, 0, .047, .046, 1.32],
    [0, .387, 0, .056], [0, .423, 0, .073, .073, ochre],
    [0, .457, 0, .077, .077, bone], [0, .499, 0, .066, .065, .76],
    [0, .888, 0, .074], [0, .909, 0, .079, .079, ochre],
    [0, .948, 0, .071, .071, 1.39], [0, 1.196, 0, .004]
  ], 9);
  // The opposing blades flare away from the pole and meet at a rolled edge.
  for (const s of sides) {
    axe.surface('gauntlet-1-raider-blade-' + s, 'accent', gold, 8, 12, (u, v, j) => {
      const a = 2 * PI * v, edge = u ** 2.5;
      const x = .044 + u * .343 - .067 * cos(2 * a) * edge;
      const y = .692 + (.132 + .306 * edge) * cos(a);
      const z = (.053 - .046 * u) * sin(a);
      return [s * x, y, z, j === 8 ? bone : j === 7 ? '#ae6f2e' : .95 + .17 * sin(2 * a)];
    });
    axe.surface('gauntlet-1-raider-edge-' + s, 'accent', bone, 2, 12, (u, v) => {
      const a = 2 * PI * v, x = .387 - .067 * cos(2 * a);
      return [s * (x + .014 * u * cos(2 * a)), .692 + (.438 + .031 * u) * cos(a), (.007 - .006 * u) * sin(a)];
    });
  }
}
