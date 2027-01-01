import { Vector3 } from 'three';
import { between, frame, sculptor, up } from './HologramSculpt.js';
import { grip } from './HologramArmour.js';

const sides = [-1, 1];
const { sin, cos, abs, PI } = Math;
const brass = '#b78332', shadow = '#201525', ivory = '#fff5cb';
const helm = '#24204e', ink = '#121428', steel = '#b7c8e5';
const enamel = '#107783', rim = '#39d6bb', amethyst = '#a64dcc';

export function buildObsidian(build) {
  const local = sculptor(build);
  demonHead(build);
  demonTrunk(local);
  demonLegs(local);
  demonArms(build, local);
}

function cabochon(local, id, [x, y, z], radius, metal = amethyst) {
  local.stud(id, 'accent', metal, [x, y, z], [radius, radius * 1.18, radius * .728]);
  local.stud(id + '-glint', 'eye', '#fff189', [x - radius * .167, y + radius * .283, z + radius * .636],
    [radius * .19, radius * .201, radius * .097], 4);
}

function demonHead(build) {
  const local = sculptor(build, frame([.036, 2.942, .197], [.11, build.facing ? .23 * build.facing : -.879, -.031]));
  const { stack, sweep, surface } = local;
  stack('skull', 'body', brass, [
    [0, -.129, .143, .136, .121, .38], [0, -.063, .113, .193, .166, .73],
    [0, -.029, .091, .227, .202, 1.18], [0, .036, .064, .213, .194, .59],
    [0, .097, .046, .24, .21, 1.19], [0, .144, .018, .283, .232],
    [0, .286, 0, .229, .211, .64], [0, .346, -.029, .128, .123, .61]
  ], 14, (p, a) => .83 + .17 * cos(a));
  stack('muzzle', 'body', brass, [
    [0, -.076, .261, .037, .047, .54], [0, -.031, .286, .046, .064, 1.22],
    [0, .031, .229, .043, .063], [0, .101, .202, .051, .071, .89]
  ], 7);
  stack('mouth', 'dark', '#371a2a', [
    [0, -.301, .169, .122, .089], [0, -.224, .175, .143, .117],
    [0, -.143, .149, .156, .123], [0, -.067, .161, .144, .122]
  ], 12);
  stack('jaw-lower', 'body', brass, [
    [0, -.345, .217, .059, .053, .39], [0, -.291, .207, .131, .115, .84],
    [0, -.261, .196, .162, .139, 1.21], [0, -.216, .186, .169, .133, .86],
    [0, -.203, .18, .144, .118, .51]
  ], 10, (p, a) => { p.y += .061 * sin(a) ** 2; });
  stack('helm', 'accent', helm, [
    [0, .081, -.041, .286, .251, ink], [0, .176, .016, .314, .269],
    [0, .27, .018, .377, .291, 1.42], [0, .381, -.007, .331, .28],
    [0, .456, -.027, .203, .18, 1.31], [0, .466, -.044, .103, .14, ink]
  ], 14, (p, a, i) => {
    if (i < 2) p.y -= .113 * abs(sin(a));
    return .78 + .22 * cos(4 * a);
  });
  cabochon(local, 'helm-gem-1', [0, .324, .303], .076);
  sweep('helmet-central-spike', 'accent', steel, [
    [0, .238, .206, .098, .095, '#3a447a'], [0, .193, .299, .089, .09],
    [0, .111, .39, .061, .043], [0, .004, .473, .004, .003]
  ], 9);
  for (const s of sides) {
    // The brow sits inside the flared visor on either side of the nasal horn.
    surface('socket-' + s, 'dark', shadow, 6, 2, (u, v) => [
      s * (.025 + .167 * u), .013 + .077 * u + (v - .5) * (.009 + .108 * sin(PI * u)),
      .284 - .081 * u * u
    ]);
    surface('iris-' + s, 'eye', '#afffc3', 5, 2, (u, v) => [
      s * (.046 + .103 * u), .018 + .049 * u + (v - .5) * (.005 + .032 * sin(PI * u)),
      .294 - .075 * u * u, .61 + .39 * v
    ]);
    sweep('brow-' + s, 'body', brass, [
      [s * .004, .061, .254, .034, .054], [s * .083, .087, .233, .043, .067, 1.32],
      [s * .194, .155, .187, .047, .042], [s * .239, .218, .093, .01]
    ], 6, { axis: up });
    sweep('beak-' + s, 'accent', helm, [
      [s * .263, .316, .076, .12, .142], [s * .247, .173, .093, .086, .126],
      [s * .216, .038, .083, .06, .092, 1.54], [s * .249, -.103, .066, .009]
    ], 7);
    sweep('horn-' + s, 'accent', steel, [
      [s * .181, .273, .101, .131, .117, '#485b9c'],
      [s * .369, .318, .134, .16, .151], [s * .507, .293, .164, .146, .136, 1.34],
      [s * .621, .161, .223, .116, .111], [s * .699, -.028, .287, .064, .057],
      [s * .73, -.241, .332, .004]
    ], 9, { axis: up });
    cabochon(local, 'helm-gem-' + (s + 1), [s * .172, .307, .263], .062);
    for (let i = 0; i < 4; i++) {
      const t = i / 3, x = s * (.022 + i * .04), z = .294 - .075 * t * t;
      sweep(`fang-${s}-${i}`, 'accent', ivory, [
        [x, -.088 + .024 * t, z - .033, .018, .023, .34],
        [x, -.129 + .035 * t, z + .008, .023, .027, .97],
        [x - s * .018, -.186 + .041 * t, z + .031, .004]
      ], 5);
      sweep(`jaw-tooth-${s}-${i}`, 'accent', ivory, [
        [x, -.251 + .059 * t, z - .016, .02, .024, .5],
        [x, -.198 + .062 * t, z + .006, .018, .027],
        [x + s * .019, -.156 + .046 * t, z + .021, .004]
      ], 5);
    }
  }
}

function demonTrunk({ stack, sweep, stud }) {
  stack('back', 'body', brass, [
    [0, 1.177, -.022, .292, .217, .58], [0, 1.452, .009, .35, .218, .51],
    [0, 1.559, .006, .298, .198], [0, 1.645, .018, .311, .243, .92],
    [0, 1.728, .021, .34, .197, .46], [0, 1.831, .017, .373, .264, 1.16],
    [0, 1.918, .023, .401, .238, .58], [0, 2.029, .014, .542, .321],
    [0, 2.183, .025, .631, .349, 1.24], [0, 2.363, .012, .608, .324, .81],
    [0, 2.441, .009, .473, .267, .7], [0, 2.543, .018, .215, .178, .44],
    [0, 2.814, .096, .182, .155, .65], [0, 2.969, .149, .162, .136, .38]
  ], 16, (p, a, i, j) => {
    const z = Math.max(0, cos(a));
    if (i > 2 && i < 11) p.z += j === 0 ? -.046 : .086 * z * sin(a * 2) ** 2;
    if (i > 2 && i < 8) p.y -= .061 * sin(a) ** 2;
    p.z += p.x * .147;
    return j === 0 ? .62 : .82 + .18 * cos(3 * a);
  });
  stack('obsidian-choker', 'accent', ink, [
    [0, 2.339, .017, .454, .423], [0, 2.439, .024, .393, .392],
    [0, 2.561, .033, .351, .311], [0, 2.604, .046, .333, .298, rim],
    [0, 2.631, .046, .319, .269, enamel]
  ], 14, (p, a) => { p.y -= .144 * cos(a); p.z += .149 * p.x; });
  stack('obsidian-girdle', 'accent', ink, [
    [0, 1.154, -.026, .463, .303, rim], [0, 1.223, -.021, .51, .328, enamel],
    [0, 1.421, 0, .448, .296], [0, 1.557, .012, .376, .259],
    [0, 1.583, .012, .367, .272, rim]
  ], 14, (p, a) => { p.y += .081 * cos(a * 3); });
  sweep('obsidian-pendant', 'accent', ivory, [[0, 1.941, .421, .004], [0, 2.107, .439, .044], [0, 2.311, .413, .021]], 7);
  stud('obsidian-charm', 'accent', '#7f1e25', [0, 2.163, .429], [.077, .089, .043]);
  stud('obsidian-clasp', 'accent', steel, [0, 2.304, .414], [.047, .048, .026]);
  for (const s of sides) {
    sweep('lapel-' + s, 'accent', ink, [
      [s * .37, 1.749, .216, .031, .029], [s * .343, 1.927, .289, .148, .106],
      [s * .373, 2.19, .304, .163, .154], [s * .389, 2.398, .229, .18, .173],
      [s * .413, 2.567, .119, .151, .174], [s * .492, 2.683, -.017, .084, .124],
      [s * .626, 2.746, -.139, .008, .006]
    ], 9, { shape: p => { p.z += p.x * .147; } });
    sweep('lapel-rim-' + s, 'accent', rim, [
      [s * .371, 1.757, .233 + s * .056, .016], [s * .245, 1.937, .361 + s * .039, .026],
      [s * .234, 2.197, .391 + s * .04, .025], [s * .234, 2.414, .307 + s * .039, .025],
      [s * .268, 2.599, .136 + s * .041, .018], [s * .402, 2.703, -.011 + s * .063, .011]
    ], 6);
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = [[.385, 2.377, .412], [.367, 2.177, .463], [.345, 1.983, .405]][i];
      cabochon({ stud }, `jewel-${s}-${i}`, [s * x, y, z + x * s * .147], .087);
    }
    cabochon({ stud }, 'clasp-gem-' + s, [s * .146, 1.392, .296], .097);
    for (let i = 0; i < 3; i++) {
      const y = 1.641 + .161 * i, z = [.224, .269, .292][i];
      sweep(`abdomen-${s}-${i}`, 'body', brass, [
        [s * .014, y, z, .044, .017, .58], [s * .104, y + .021, z + .016, .077, .057],
        [s * .161, y + .019, z + .002, .075, .048, 1.16], [s * .245, y - .034, z - .039, .039, .027, .51]
      ], 7, { axis: up, shape: p => { p.z += .147 * p.x; } });
    }
  }
}
function demonLegs({ stack, sweep }) {
  for (const s of sides) {
    const [x, z] = [s * .644, s * .213], h = s * .714, y = z - .147;
    stack('leg-' + s, 'dark', '#246b89', [
      [x, .633, z - .023, .151, .158, .36], [x, .753, z, .185, .196, .67],
      [x, .793, z + .021, .201, .229, 1.14], [x * .941, .831, z + .024, .218, .24, .69],
      [x * .922, .892, z + .047, .237, .24, 1.41], [x * .828, 1.034, z * .86, .239, .26],
      [x * .678, 1.146, z * .548, .247, .264], [x * .494, 1.249, z * .31, .224, .206, .47],
      [x * .364, 1.311, z * .176, .192, .182, .61]
    ], 10, (p, a, i) => {
      p.y += .03 * sin(a * 2 + i * .926);
      return .84 + .16 * cos(4 * a + i);
    });
    stack('knee-' + s, 'accent', helm, [
      [h, .176, y, .151, .152, ink], [h, .244, y, .157, .154, enamel],
      [h, .27, y, .151, .141, rim], [h, .311, y, .156, .161],
      [(x + h) * .5, .52, z - .101, .19, .201, 1.28], [x, .664, z - .047, .199, .226],
      [x, .737, z + .03, .226, .239, enamel], [x, .773, z + .033, .229, .254, rim],
      [x, .797, z + .037, .178, .239, ink]
    ], 10, (p, a, i) => {
      if (i > 4) p.y += .123 * cos(a) ** 3;
      p.z += .048 * Math.max(0, cos(a)) ** 6;
      return .79 + .21 * cos(3 * a);
    });
    stack('foot-' + s, 'accent', ink, [
      [h, .049, y + .111, .162, .233, shadow], [h, .117, y + .122, .177, .243, enamel],
      [h, .167, y + .103, .182, .247], [h, .228, y + .054, .15, .197, 1.23],
      [h, .267, y + .011, .127, .138]
    ], 10);
    for (let i = 0; i < 3; i++) {
      const t = i - 1;
      sweep(`toe-${s}-${i}`, 'accent', ivory, [
        [h + .097 * t, .135, y + .224, .066, .053, '#787a98'],
        [h + .113 * t, .125, y + .337 - .046 * abs(t), .068, .083, .77],
        [h + .127 * t, .085, y + .427 - .04 * abs(t), .046, .053, 1.12],
        [h + .139 * t, .043, y + .498 - .063 * abs(t), .004]
      ], 6);
    }
  }
}

function demonArms(build, { sweep, stud }) {
  for (const s of sides) {
    const left = s < 0, prefix = 'pincer-limb-' + s, weapon = 'pincer-emblem-' + s;
    const shoulder = [s * .421, 2.267, .054], elbow = [s * 1.021, left ? 1.847 : 1.951, .131 + s * .09];
    const handle = frame([s * .892, left ? 1.625 : 2.066, left ? .844 : .966], [.044, s * -.213, -s * .177]);
    const wrist = new Vector3(-.052, .019, -.202).applyMatrix4(handle).toArray();
    const arm = between(shoulder, elbow), cuff = between(elbow, wrist);
    sweep(prefix, 'body', brass, [
      arm(-.182, .161, .164, .51), arm(.064, .225, .232), arm(.263, .276, .244, 1.18),
      arm(.423, .233, .212, .62), arm(.621, .227, .231, 1.15),
      arm(.763, .193, .209, .92), arm(.928, .155, .166, .66),
      arm(1.047, .163, .162, 1.14), arm(1.165, .093, .116, .35)
    ], 11, { axis: up, shape: (p, a, i) => {
      p.y += .038 * sin(3 * a + i * .614);
      return .81 + .19 * cos(3 * a + i * .398);
    } });
    sweep(prefix + '-bicep', 'body', brass, [
      arm(.318, .072, .056, .45), arm(.54, .203, .163, 1.06),
      arm(.758, .187, .147, 1.18), arm(.961, .08, .104, .77)
    ], 8, { axis: up, shape: p => { p.z += .106; } });
    sweep(prefix + '-shoulder-trim', 'accent', enamel, [
      arm(.023, .224, .272, ink), arm(.066, .257, .283, rim),
      arm(.119, .263, .276, .78), arm(.142, .242, .263, ink)
    ], 10, { axis: up, shape: (p, a) => { p.z += .06; p.y += .028 * sin(3 * a); } });
    sweep(prefix + '-vambrace', 'accent', ink, [
      cuff(-.084, .146, .153, enamel), cuff(.013, .208, .209, .8),
      cuff(.225, .222, .219, 1.16), cuff(.312, .244, .246, enamel),
      cuff(.342, .254, .261, rim), cuff(.401, .237, .245, enamel),
      cuff(.768, .198, .199, helm), cuff(.825, .221, .207, rim),
      cuff(.877, .194, .192, enamel), cuff(.904, .165, .174, ink)
    ], 10, { shape: (p, a, i) => {
      if (i >= 3 && i <= 5) p.y += .094 * sin(3 * a);
      return .82 + .18 * cos(4 * a);
    } });
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = cuff(.401 + i * .157);
      cabochon({ stud }, prefix + '-jewel-' + i, [x + s * (.211 - .014 * i), y + .059, z + .069], .064);
    }
    sweep(prefix + '-wrist', 'body', brass, [
      cuff(.779, .129), cuff(.946, .126, .124), cuff(1.147, .117, .109, .83)
    ], 8);
    const clenched = handle.clone().multiply(frame([0, 0, 0], [0, s < 0 ? -.346 : .36, 0]))
      .scale(new Vector3(1.674, 1.612, 1.68));
    grip(sculptor(build, clenched), prefix + '-fist', brass);
    const blade = sculptor(build, handle);
    blade.stack(weapon, 'accent', helm, [
      [0, -.433, 0, .051], [0, -.382, 0, .09, .09, enamel],
      [0, -.314, 0, .085, .084, rim], [0, -.267, 0, .076, .073],
      [0, .19, 0, .074], [0, .278, 0, .087, .074, enamel]
    ]);
    blade.sweep(weapon + '-guard', 'accent', enamel, [
      [-.278, .337, 0, .012], [-.196, .274, 0, .064, .089],
      [-.108, .248, 0, .078, .094], [0, .27, 0, .09, .109],
      [.114, .227, 0, .082, .098], [.196, .252, 0, .073,.069], [.249, .318, 0, .011]
    ], 7, { axis: up });
    for (const side of sides) cabochon(blade, weapon + '-stone-' + (side + 1), [side * .114, .257, .084], .053);
    // Both crescent blades arch clear of the helmet, but the far one
    // extends further upwards from the lower hand, as on the local model.
    const tip = left ? 2.105 : 1.687;
    const rows = [
      [.021, .251, .094, .042], [.125, .429, .152, .061],
      [.195, .698, .19, .068], [.197, tip * .553, .181, .064],
      [.123, tip * .736, .136, .051], [-.046, tip * .87, .091, .037],
      [-.221, tip * .95, .058, .026], [-.437, tip, .004, .003]
    ];
    blade.sweep(weapon + '-arc', 'accent', steel,
      rows.map(([x, y, w, d]) => [s * x, y, .016, w, d]), 8, {
        preserve: true,
        shape: (p, a, i, j) => {
          if (j % 2 === 1) p.x += sin(a) * rows[i][2] * .263;
          return j % 4 === 2 ? 1.23 : j % 4 === 0 ? .43 : .86;
        }
      });
    blade.sweep(weapon + '-fuller', 'accent', helm,
      rows.map(([x, y, w, d]) => [s * (x - .154 * w), y, d + .012, w * .11, d * .144]), 5);
  }
}
