import { between, frame, sculptor, soften, up } from './HologramSculpt.js';

const { abs, sin, cos, PI, max } = Math;
const sides = [-1, 1];
const shell = '#becab9', bone = '#a6b4a1', ivory = '#e4ecd8', ash = '#607362';
const hollow = '#130f21', plum = '#66246a', tendon = '#943578', wing = '#254487';
const claw = '#313241';

export function buildSkull(build) {
  const shape = sculptor(build);
  const local = sculptor(build, frame([-.03, 2.98, .21], [.117, -.056, -.017]));
  skullFace(local);
  skullCore(shape);
  for (const s of sides) {
    ramHorn(local, s);
    shoulder(shape, s);
    arm(shape, s);
    leg(shape, s);
    foldedWing(shape, s);
  }
}

// The eye sockets, cheek arches and mandibles share the same tapered core.
// A raised ridge runs from the fork in the forehead to the nasal notch.
function skullFace({ stack, sweep, surface }) {
  stack('skull-small-angular-cranium', 'body', shell, [
    [0, -.364, .195, .031, .032, .56], [0, -.307, .158, .081, .086, .82],
    [0, -.238, .126, .119, .108, .57], [0, -.159, .097, .127, .116, ash],
    [0, -.083, .069, .163, .129, .59], [0, -.021, .049, .193, .143, .39],
    [0, .057, .028, .222, .187, .74], [0, .135, -.006, .258, .231],
    [0, .202, -.039, .272, .251, 1.16], [0, .26, -.061, .245, .232],
    [0, .317, -.074, .197, .163, .73], [0, .339, -.075, .089, .113, .45]
  ], 16, (p, a, i) => {
    p.z += max(0, cos(a)) ** 6 * (i > 5 ? .046 : .014);
    p.y += max(0, cos(a)) ** 2 * (i < 9 && i > 4 ? -.065 : .009);
    return .77 + .23 * cos(4 * a);
  });
  stack('skull-pointed-chin', 'body', bone, [
    [0, -.41, .232, .006, .011, .38], [0, -.368, .236, .048, .038, .91],
    [0, -.329, .232, .076, .042, 1.25], [0, -.302, .222, .083, .037, .48]
  ], 8);
  stack('skull-dark-grinning-mouth', 'dark', hollow, [
    [0, -.333, .231, .054, .033], [0, -.285, .224, .123, .061],
    [0, -.233, .214, .116, .068], [0, -.183, .216, .071, .049]
  ], 10);
  // Individual uneven incisors leave a dark slit even at duel distance.
  for (let i = -3; i <= 3; i++) {
    const f = i / 3, x = f * .088, z = .289 - .032 * f * f;
    const end = -.281 + .011 * f * f, w = i === 0 ? .013 : .0125;
    stack('skull-visible-small-tooth-' + (i + 3), 'body', ivory, [
      [x, end, z, w * .79, .009, .68], [x, end + .018, z, w, .013, 1.04],
      [x * .88, -.204 - .016 * abs(f), z - .011, w * .94, .017, .64]
    ], 5);
    stack('skull-mandible-tooth-' + (i + 3), 'body', bone, [
      [x * .861, -.318 + .012 * abs(f), z - .017, w * .8, .017, .56],
      [x, end - .009, z, w * .94, .011, 1.12]
    ], 5);
  }
  stack('skull-nasal-cavity', 'dark', hollow, [
    [0, -.211, .274, .039, .018], [0, -.169, .255, .033, .031],
    [0, -.112, .231, .011, .023]
  ], 8);
  for (const s of sides) {
    sweep('skull-cheekbone-' + s, 'body', ivory, [
      [s * .167, .036, .081, .032], [s * .156, -.038, .137, .061, .04],
      [s * .129, -.11, .195, .044, .031], [s * .078, -.169, .239, .02, .024],
      [s * .054, -.186, .264, .009, .011]
    ], 8, { shape: (p, a) => .79 + .21 * cos(2 * a) });
    sweep('skull-jowl-' + s, 'body', bone, [
      [s * .154, -.107, .128, .032, .042, .67], [s * .132, -.161, .171, .029, .058],
      [s * .117, -.213, .213, .022, .036], [s * .103, -.282, .215, .024, .031],
      [s * .069, -.331, .218, .023, .034, 1.08], [s * .019, -.357, .221, .028, .043, .71]
    ], 7);
    sweep('skull-pointed-nasal-mask-' + s, 'body', shell, [
      [s * .005, -.104, .243, .011, .021, .48], [s * .029, -.132, .254, .019, .026],
      [s * .051, -.163, .255, .027, .031, 1.2], [s * .108, -.209, .24, .023, .022]
    ], 7);
    const socket = (name, batch, color, spacing, opening, depth) =>
      surface(name + s, batch, color, 7, 3, (u, v) => {
        const t = spacing + (1 - 2 * spacing) * u;
        const x = .013 + t * .158;
        return [s * x, -.095 + .118 * t ** 1.54 - (1 - v) * opening * sin(.107 + u * 2.92),
          .281 - .099 * t ** 1.53 + depth + .009 * sin(PI * v), .61 + .75 * v];
      });
    socket('skull-hollow-socket-', 'dark', hollow, 0, .079, 0);
    socket('skull-small-fierce-green-eye-', 'eye', '#15e074', .122, .052, .006);
    socket('skull-green-iris-glare-', 'eye', '#c4ffe1', .322, .032, .009);
    sweep('skull-raked-brow-' + s, 'body', ivory, [
      [s * .003, -.107, .291, .009, .019, .52], [s * .045, -.051, .269, .027, .041, 1.13],
      [s * .102, .013, .237, .054, .043], [s * .153, .066, .18, .082, .056],
      [s * .188, .141, .116, .069, .067], [s * .159, .221, .081, .041, .063, ash]
    ], 8);
    sweep('skull-high-pointed-cranial-fin-' + s, 'body', shell, [
      [s * .132, .084, .132, .071, .047, .74], [s * .161, .163, .105, .086, .089],
      [s * .174, .251, .046, .078, .128, 1.29], [s * .162, .338, -.013, .053, .104],
      [s * .12, .405, -.047, .013, .038, ash]
    ], 9);
    sweep('skull-brow-groove-' + s, 'dark', '#344138', [
      [s * .004, .032, .257, .003], [s * .031, .097, .261, .011],
      [s * .092, .137, .215, .014], [s * .121, .231, .182, .002]
    ], 5);
  }
  stack('skull-raised-bridge', 'body', ivory, [
    [0, -.092, .282, .014, .022, ash], [0, -.031, .262, .028, .035, 1.1],
    [0, .079, .232, .029, .046, .69], [0, .153, .188, .091, .065, .74],
    [0, .245, .156, .103, .077, 1.24], [0, .309, .082, .064, .052, .76]
  ], 9);
}

function ramHorn({ sweep }, s) {
  // Corrugation is part of the continuous horn. The ridges taper as the arc
  // turns toward the shoulder, so caps cannot float after a pose change.
  const path = Array.from({ length: 34 }, (_, i) => {
    const t = i / 33, a = 2.41 * t - .677;
    const r = .169 * (1 - t ** 1.25) + .002;
    const x = .481 + .361 * sin(a);
    const y = -.018 + .302 * cos(a);
    const z = -.034 + .386 * t ** 1.57;
    const groove = i % 3 === 0 ? 1 : 0;
    return [s * x, y, z, r * (1 - groove * .066), r * (.97 - groove * .049),
      groove ? .131 : 1 + .36 * sin(t * PI)];
  });
  sweep('skull-long-curved-ram-horn-' + s, 'body', bone, path, 12, {
    axis: up, shape: (p, a, i) => {
      p.x += s * sin(2 * a) * .028 * sin(i * PI / 33);
      return .36 + .64 * sin(a + 1.28) ** 2;
    }
  });
  sweep('skull-horn-root-' + s, 'body', ash, [
    [s * .135, .166, -.056, .114, .128, .54], [s * .218, .176, -.041, .179, .18, 1.19],
    [s * .26, .191, -.043, .184, .185, shell], [s * .281, .213, -.038, .139, .159, .53]
  ], 12, { axis: up });
}

function skullCore({ stack, sweep }) {
  // The chest leans over the pelvis and twists toward the raised shoulder.
  // Shallow parallel dark striations follow the tension of the purple fibres.
  const flesh = (p, a, i) => {
    p.z += .035 * cos(4 * a + i * .171);
    p.y += .067 * sin(2 * a + i * .129);
    return .42 + .58 * sin(4 * a - i * .386) ** 2;
  };
  stack('skull-purple-muscular-torso', 'dark', tendon, [
    [.124, 1.153, -.064, .241, .123, .52], [.124, 1.277, -.08, .323, .195],
    [.164, 1.478, -.057, .306, .197, 1.27], [.137, 1.691, -.047, .357, .214, .72],
    [.097, 1.912, -.009, .543, .297, 1.08], [.063, 2.176, .034, .609, .321],
    [.032, 2.383, .048, .572, .273, .91], [0, 2.535, .046, .373, .211, .56],
    [-.021, 2.661, -.024, .193, .116, .42]
  ], 20, flesh);
  stack('skull-purple-muscular-pelvis', 'dark', plum, [
    [.093, .997, -.061, .197, .151, .43], [.087, 1.147, -.071, .357, .217],
    [.117, 1.282, -.07, .357, .229, 1.18], [.123, 1.373, -.063, .282, .184, .65]
  ], 14, flesh);
  stack('skull-purple-corded-neck', 'dark', plum, [
    [.03, 2.298, -.024, .378, .26], [0, 2.507, -.048, .364, .21, 1.1],
    [-.026, 2.624, -.032, .279, .181], [-.029, 2.747, .031, .172, .142, .61],
    [-.041, 2.864, .102, .149, .15, .28]
  ], 14);
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = t => s * (.141 + .067 * i + t * (.084 + i * .073));
      sweep(`skull-neck-tendon-${s}-${i}`, 'dark', i === 1 ? plum : tendon, [
        [s * .095, 2.816, .143 - i * .037, .034, .034, .52], [x(0), 2.664, .136 - i * .042, .047],
        [x(.38), 2.549, .183 - i * .034, .061, .052, 1.38],
        [x(1), 2.377, .269 - i * .072, .057, .051, .47]
      ], 6);
    }
    sweep('skull-oblique-' + s, 'dark', tendon, [
      [.097 + s * .227, 1.197, .057, .082, .093, .42],
      [.123 + s * .236, 1.418, .089, .107, .138, 1.11],
      [.129 + s * .283, 1.684, .055, .082, .116, 1.37],
      [.091 + s * .353, 1.912, .025, .121, .092, .49]
    ], 8);
  }
  for (let i = 0; i < 5; i++) {
    const x = -.23 + .121 * i;
    sweep('skull-abdominal-fibre-' + i, 'dark', tendon, [
      [x * .66, 1.061, .031, .057, .044, .51], [x + .016, 1.242, .103, .066, .057],
      [x + .082, 1.536, .155, .09, .071, 1.08], [x + .093, 1.72, .192, .102, .081, .71],
      [x * .971, 1.943, .231, .119, .066, 1.12], [x - .06, 2.118, .249, .103, .089, 1.41],
      [x - .07, 2.291, .249, .114, .091], [x - .162, 2.429, .221, .078, .058, .51]
    ], 8, { shape: (p, a, j) => {
      p.z += .033 * sin(i * .591) - .077 * (x * 3.8) ** 2 + .039 * cos(j * .281);
      return .56 + .44 * cos(4 * a + j);
    } });
  }
  // An exposed stack of vertebrae joins both halves of the cage. A single
  // cross-section per boundary keeps the dark articulation lines welded.
  stack('spinal-column', 'body', bone, Array.from({ length: 19 }, (_, i) => {
    const t = i / 18, f = sin(t * PI);
    return [.179 + .061 * f - .028 * t, 1.299 + t * .912, .16 + .117 * t + .097 * f,
      .063 + i % 2 * .013, .058 + i % 2 * .008, i % 2 ? 1.23 : .45];
  }), 9);
  for (let rib = 0; rib < 5; rib++) {
    const t = rib / 4, h = [1.211, 1.451, 1.902, 2.145, 2.367][rib], w = .484 + .192 * t;
    const c = .138 + .057 * t, z = .203 + .187 * t;
    const curl = rib === 2 ? -.115 : 0;
    const r = rib === 2 ? .091 : rib === 4 ? .069 : .057;
    sweep('rib-' + rib, 'body', rib === 4 ? ivory : shell, soften([
      [c - w * .776, h + .191, -.043, .019, .026, .51],
      [c - w, h + .146, .023, r * .79, r * .84, .89],
      [c - w * .862, h + .079 + curl, z * .73, r, r * .96],
      [c - w * .714, h + .048 + curl, z * 1.026, r * 1.11, r, 1.22],
      [c - w * .508, h + .065 + curl * .57, z * 1.16, r, r * .92],
      [c - w * .238, h + .063 + curl * .17, z * 1.176, r * .84, r * .86, .86],
      [c - w * .052, h + .044, z * 1.271, r * .93, r * .97],
      [c + w * .048, h + .092, z * 1.236, r * 1.112, r * 1.113, .84],
      [c + w * .149, h + .131, z * 1.146, r, r * 1.026, 1.24],
      [c + w * .274, h + .083, z * 1.105, r * .897, r, 1.16],
      [c + w * .546, h + .009 + curl, z * .813, r, r, .88],
      [c + w * .614, h + .037 + curl, z * .531, r * .97, r * .96],
      [c + w * .696, h + .127, .039, r * .794, r * .813, .9],
      [c + w * .434, h + .153, -.044, .023, .017, .51]
    ]), 9, { axis: up, shape: (p, a, i) => {
      p.y += .023 * sin(i * .831 + .054) + (i < 9 ? .031 : 0);
      return .67 + .456 * cos(a + .246) + .205 * cos(a * 2);
    } });
  }
  for (let i = 0; i < 6; i++) {
    const y = 1.958 + i * .095, z = .474 + .032 * sin(i * PI / 5);
    sweep('skull-sternum-' + i, 'body', bone, [
      [.105, y - .089, z - .067, .009, .041, .46], [.172, y - .039, z - .011, .037, .059],
      [.237, y + .031, z, .061, .041, 1.48], [.294, y + .047, z - .024, .043, .071],
      [.36, y + .024, z - .117, .011, .037, .43]
    ], 7, { axis: up });
  }
}

function shoulder({ stack, sweep }, s) {
  // A low flared lip overhangs the upper arm. It dips at the lateral cusp
  // and rises towards the neck, leaving the sockets clear from every view.
  const x = s * .781, z = -.013 - s * .072, h = 2.411;
  stack('skull-massive-bone-shoulder-shell-' + s, 'body', shell, [
    [x, h - .24, z, .281, .224, .11], [x, h - .213, z, .39, .359, .41],
    [x, h - .164, z, .443, .386, .84], [x, h - .096, z, .447, .399, 1.43],
    [x, h - .053, z, .412, .36, .38], [x, h + .063, z, .381, .327, .55],
    [x, h + .217, z, .359, .309, .91], [x, h + .344, z, .273, .235, 1.41],
    [x, h + .441, z, .174, .158, 1.19], [x, h + .479, z, .08, .067, 1.08],
    [x, h + .491, z, .025, .028, .87]
  ], 24, (p, a, i) => {
    const ridge = abs(sin(a * 2.5)) ** .63;
    p.y += i < 5 ? .074 * cos(a * 3 - s * 1.06) + s * (.767 - s * p.x) * .064 : 0;
    p.z += .047 * ridge * sin(PI * i / 10);
    p.x -= s * .109 * sin(PI * i / 20) ** 4;
    return i === 4 ? .081 + .288 * ridge : .327 + .83 * ridge;
  });
  sweep('skull-scapular-cusp-' + s, 'body', bone, [
    [s * .568, 2.391, z + .191, .123, .12, .48],
    [s * .531, 2.477, z + .231, .119, .127, .85],
    [s * .466, 2.551, z + .248, .091, .083, 1.28],
    [s * .374, 2.611, z + .218, .043, .048],
    [s * .297, 2.608, z + .201, .004, .011, .66]
  ], 9);
  for (let i = 0; i < 8; i++) {
    const a = i * .21 - .79, at = (u, r) =>
      [x + s * sin(a + u * .076) * (.411 - u * .053), h + .006 + u * .136 - .019 * i / 7,
        z + cos(a + u * .076) * (.364 - u * .047) + .044 * abs(sin(a * 2.5)) ** .63, r];
    sweep(`skull-shoulder-score-${s}-${i}`, 'dark', '#465448',
      [at(-.283, .003), at(.032, .012), at(.891, .001)], 4);
  }
}

function arm({ sweep }, s) {
  const upper = `upper-arm-${s}-skull-`, lower = `gauntlet-${s}-skull-`, hand = `hand-${s}-skull-`;
  const front = s === -1;
  const elbow = [s * .913, 1.777, front ? .204 : -.131];
  const wrist = [s * .853, 1.117, front ? .533 : .204];
  const bicep = between([s * .717, 2.329, 0], elbow), shellAt = between(wrist, elbow);
  sweep(upper + 'purple-bicep', 'dark', plum, [
    bicep(-.14, .117, .143, .46), bicep(.128, .166, .184, .69),
    bicep(.451, .189, .208, .78), bicep(.659, .171, .194, 1.21),
    bicep(.834, .141, .153), bicep(1, .132, .14, .59)
  ], 10, { shape: (p, a, i) => {
    p.z += .019 * sin(a * 3 + i * .708);
    return .67 + .33 * sin(5 * a + i);
  } });
  for (const edge of sides) {
    sweep(upper + 'sinew-' + edge, 'dark', tendon, [
      bicep(.141, .062, .047, .37), bicep(.352, .087, .069, .83),
      bicep(.571, .077, .081, 1.11), bicep(.81, .052, .063), bicep(1.047, .043, .048, .43)
    ], 6, { shape: (p, a, i) => {
      p.x += edge * .081;
      p.z += .096 + sin(PI * i / 4) * .052;
      return .8 + .2 * cos(2 * a);
    } });
  }
  sweep(lower + 'long-skeletal-shell', 'body', bone, [
    shellAt(-.138, .084, .092, .49), shellAt(.013, .123, .128, .73),
    shellAt(.221, .137, .131, 1.07), shellAt(.421, .161, .148, 1.21),
    shellAt(.573, .179, .151, 1.11), shellAt(.713, .214, .169),
    shellAt(.807, .207, .171, .68), shellAt(.974, .182, .152, 1.19),
    shellAt(1.087, .117, .119, .55)
  ], 12, { shape: (p, a, i) => {
    p.x += s * .013 * sin(i * .942 + a);
    p.y += .038 * sin(3 * a + .481) * i / 8;
    return .73 + .27 * sin(3 * a - i * .243);
  } });
  for (const edge of sides) {
    const start = shellAt(.538 + edge * .12);
    sweep(lower + 'outer-hook-' + edge, 'body', shell, [
      [start[0] + edge * .058, start[1] - .083, start[2], .036, .081, .67],
      [start[0] + edge * .131, start[1] + .065, start[2], .078, .152],
      [start[0] + edge * .163, start[1] + .147, start[2] - .039, .074, .131, 1.23],
      [start[0] + edge * .227, start[1] + .257, start[2] - .091, .043, .063],
      [start[0] + edge * .249, start[1] + .379, start[2] - .116, .003, .005, .42]
    ], 7);
  }
  sweep(lower + 'recess', 'dark', plum, [
    shellAt(.073, .027, .031, .53), shellAt(.381, .047, .052),
    shellAt(.747, .093, .079, 1.24), shellAt(.938, .103, .077, .79),
    shellAt(1.047, .062, .034, .37)
  ], 8, { shape: (p, a, i) => { p.z += .123; p.x -= s * (.069 * sin(i * .715)); } });
  sweep(lower + 'raised-ulna', 'body', ivory, [
    shellAt(.141, .016), shellAt(.398, .041), shellAt(.688, .08),
    shellAt(.846, .049), shellAt(.913, .017)
  ], 7, { shape: (p, a, i) => {
    p.z += .149;
    p.x += s * (.024 + .037 * sin(i * .841));
    return .83 + .17 * sin(3 * a);
  } });
  const yoke = shellAt(.673);
  const hook = [
    [s * .787, yoke[1] + .129, yoke[2] + .143, .024, .023, .56],
    [s * .833, yoke[1] + .083, yoke[2] + .181, .032, .041, 1.13],
    [s * .927, yoke[1] - .014, yoke[2] + .183, .041, .043, 1.29],
    [s * .928, yoke[1] - .084, yoke[2] + .213, .043, .048],
    [s * .89, yoke[1] - .112, yoke[2] + .229, .044, .042, .74],
    [s * .863, yoke[1] - .064, yoke[2] + .226, .018, .027, .61]
  ];
  sweep(lower + 'spiral', 'body', shell, soften(hook), 8);
  const [x, y, z] = wrist;
  sweep(hand + 'palm', 'body', shell, [
    [x, y + .048, z - .026, .093, .098, .48],
    [x, y - .053, z + .064, .147, .093],
    [x - s * .019, y - .142, z + .112, .178, .099, 1.13],
    [x - s * .027, y - .22, z + .105, .121, .061, .5]
  ], 8);
  for (let i = -1; i < 2; i++) {
    const offset = (i - .221) * .106;
    sweep(hand + 'long-dark-claw-' + (i + 1), 'dark', claw, [
      [x + offset, y - .128, z + .123, .043, .054, .51],
      [x + offset * 1.12, y - .19, z + .137, .052, .061, 1.22],
      [x + offset * 1.31, y - .285, z + .131, .043, .047],
      [x + offset * 1.32, y - .362, z + .073, .026, .033, .63],
      [x + offset * 1.12, y - .408, z + .004, .002, .003, .39]
    ], 6);
  }
}

function leg({ stack, sweep }, s) {
  const h = s === -1 ? .194 : -.066, x = s * .378;
  sweep('skull-purple-thigh-' + s, 'dark', tendon, [
    [.126 + x * .32, 1.307, -.047, .131, .149, .48], [.092 + x * .486, 1.158, -.014, .19, .212],
    [.042 + x * .763, .993, h * .571, .208, .223, 1.24],
    [.031 + x * .873, .84, h * .963, .184, .176], [x, .696, h, .132, .129, .42]
  ], 12, { shape: (p, a, i) => {
    p.z += .028 * sin(3 * a + .53 * i);
    return .64 + .36 * sin(a * 4 + .537 * i);
  } });
  stack('skull-long-ivory-shin-armor-' + s, 'body', bone, [
    [x * 1.23, .171, h - .134, .103, .112, .49], [x * 1.211, .257, h - .126, .144, .147],
    [x * 1.142, .362, h - .095, .138, .139, .83], [x * 1.104, .487, h - .052, .164, .184, 1.14],
    [x * 1.064, .574, h - .026, .181, .183], [x, .631, h, .144, .158, .57],
    [x, .69, h + .028, .179, .159], [x, .77, h + .062, .161, .137, 1.19],
    [x, .829, h + .103, .094, .066], [x, .897, h + .155, .011, .023, .43]
  ], 10, (p, a, i) => {
    p.z += .035 * cos(3 * a);
    p.y += sin(3 * a + .43) * .053 * sin(PI * i / 9);
    return .71 + .29 * cos(3 * a);
  });
  stack('skull-long-bone-foot-' + s, 'body', bone, [
    [x * 1.24, .056, h + .071, .162, .251, .51],
    [x * 1.238, .104, h + .062, .201, .279, .84],
    [x * 1.212, .183, h + .049, .167, .263, 1.08],
    [x * 1.216, .231, h - .043, .131, .173, .94],
    [x * 1.214, .274, h - .107, .086, .124, .56]
  ], 10);
  for (let i = -1; i <= 1; i++) {
    sweep('skull-dark-foot-claw-' + s + '-' + (i + 1), 'dark', claw, [
      [x * 1.22 + i * .093, .121, h + .182, .047, .066],
      [x * 1.232 + i * .114, .148, h + .321, .063, .073, 1.17],
      [x * 1.262 + i * .129, .112, h + .416, .039, .048],
      [x * 1.317 + i * .147, .043, h + .462, .002, .004, .47]
    ], 6);
  }
}

// Curved opaque folds stay behind both shoulders as the original wing rig
// spreads them out. Every border comes from the same parametric membrane.
function foldedWing({ sweep, surface }, s) {
  const name = 'wing-' + s + '-skull-';
  const point = (u, v) => {
    const tip = .364, t = sin(v * PI * .5), bulge = sin(PI * u) * sin(PI * v);
    const x = .273 + u * .811 - t * u * .702 + t * .164 + .118 * bulge;
    const y = 2.132 + t * 1.457 - u * .043 * t - u * (1 - v) * (.63 + .27 * sin(PI * u)) + tip * (1 - u) * bulge;
    // At the apex of a beat, one folded hook passes behind the other.
    const z = -.197 - u * (.451 - .262 * t) - t * (.353 + s * .108) - .155 * bulge + .052 * sin(4 * PI * u) * (1 - t);
    return [s * x, y, z, .65 + .35 * sin(u * PI * 5 + v)];
  };
  surface(name + 'solid-blue-membrane', 'dark', wing, 12, 9, point);
  const border = (key, u, width) => {
    const path = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      return [...point(u, t).slice(0, 3), width * (.67 - .33 * t + .53 * sin(t * PI))];
    });
    sweep(name + key, 'dark', '#1b3474', path, 6);
  };
  border('long-blue-spar', 0, .057);
  border('outer-vein', 1, .053);
  sweep(name + 'upper-ivory-wing-hook', 'body', shell, soften([
    [s * .54, 3.471, -.693, .082, .098, .47], [s * .494, 3.552, -.68, .098, .101],
    [s * .426, 3.61, -.597, .088, .09, .71], [s * .337, 3.638, -.548, .061, .052, 1.33],
    [s * .233, 3.633, -.51, .043, .041], [s * .122, 3.594, -.448, .003, .004, .44]
  ]), 9, { axis: up, shape: (p, a, i) => {
    p.z -= s * .108;
    return (.77 + .23 * cos(3 * a)) * (i % 2 ? .54 : 1.15);
  } });
}
