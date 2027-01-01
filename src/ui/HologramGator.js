import { Vector3 } from 'three';
import { between, frame, sculptor, up } from './HologramSculpt.js';
import { grip } from './HologramArmour.js';

const sides = [-1, 1];
const { sin, cos, PI, abs, max } = Math;
const leaf = '#77ac35', moss = '#41762e', deep = '#28411a', jade = '#5c9223';
const sand = '#ffca88', tan = '#da8255', rust = '#864637';
const shadow = '#131a26', night = '#100a15', red = '#e93029', gold = '#e4ae35';
const violet = '#8562f2', silver = '#d1c1e6', ice = '#faffff', steel = '#8b90ac';

export function buildGator(build) {
  const shape = sculptor(build);
  const localHead = sculptor(build, frame([-.144, 3.147, .367], [.091, build.facing ? .19 * build.facing : -1.104, .066]));
  head(localHead);
  helm(localHead);
  back(shape);
  tail(shape);
  for (const s of sides) {
    shoulder(shape, s);
    leg(shape, s);
  }
  sword(build);
  claw(shape);
}

function head({ stack, sweep, surface, stud }) {
  // Profiled wedge with a raised supraorbital ridge. The lower jaw and
  // throat have separate roots so the chin can open with the existing rig.
  sweep('skull', 'body', moss, [
    [0, .051, -.241, .14, .143, .46], [0, .064, -.035, .291, .241, .71],
    [0, .11, .129, .298, .269], [0, .087, .309, .284, .213, 1.31],
    [0, .029, .453, .219, .216, 1.124], [0, -.076, .533, .162, .154, leaf],
    [0, -.121, .659, .116, .111], [0, -.153, .709, .068, .059, deep]
  ], 13, { fixed: [0, 0, 1], shape: (p, a) => .772 + .499 * sin(2 * a) ** 2 });
  sweep('jaw-lower', 'body', sand, [
    [0, -.028, -.081, .173, .169, rust], [0, -.012, .089, .29, .207, .758],
    [0, -.079, .229, .296, .214, 1.13], [0, -.186, .369, .249, .197],
    [0, -.246, .498, .186, .151, 1.124], [0, -.239, .593, .133, .094],
    [0, -.207, .685, .089, .056, .78], [0, -.181, .701, .053, .02, rust]
  ], 12, { fixed: [0, 0, 1], shape: (p, a) => .74 + .28 * sin(a) ** 2 });
  stack('jaw-chin', 'body', sand, [
    [0, -.512, .491, .023, .027, rust], [0, -.463, .494, .101, .081, 1.137],
    [0, -.362, .469, .163, .139], [0, -.296, .427, .209, .225],
    [0, -.155, .359, .166, .184, tan]
  ], 12, (p, a) => .74 + .26 * cos(a));
  for (const s of sides) {
    sweep('smirk-' + s, 'dark', deep, [
      [s * .254, .163, .163, .007], [s * .293, .081, .239, .013],
      [s * .276, -.039, .348, .012], [s * .217, -.09, .471, .009],
      [s * .163, -.147, .573, .008], [s * .081, -.198, .691, .004]
    ], 5, { axis: up });
    stud('nostril-' + s, 'dark', night, [s * .077, -.097, .686], [.021, .023, .026]);
    const eye = (t, h, z) => [s * (.239 + .052 * t + z), .048 + .113 * t + h, .482 - .213 * t];
    for (const [label, batch, pigment, r] of [['socket-', 'dark', shadow, 1], ['iris-', 'eye', '#8cc3ed', .67]]) {
      surface(label + s, batch, pigment, 7, 3, (u, v) => {
        const t = .427 * (1 - r) + r * u;
        return [...eye(t, (v - .5) * .091 * r * sin(PI * (.021 + .958 * u)) ** .63, -.037 * r + .052),
          .647 + .347 * sin(u * PI)];
      });
    }
    stud('pupil-' + s, 'dark', night, eye(.461, 0, .031), [.016, .026, .027], 5);
    stud('glare-' + s, 'eye', ice, eye(.412, .009, .049), [.006, .011, .009], 5);
    sweep('brow-' + s, 'body', jade, [
      [s * .186, .071, .509, .029, .041, deep], [s * .231, .151, .431, .054, .061],
      [s * .274, .197, .33, .061, .071, 1.32], [s * .289, .256, .219, .082, .063],
      [s * .274, .272, .109, .017, .026, deep]
    ], 8, { axis: up });
    sweep('brow-silver-' + s, 'accent', silver, [
      [s * .281, .163, .211, .038], [s * .328, .224, .279, .023],
      [s * .356, .267, .344, .004]
    ], 6);
  }
}

function helm({ sweep, stack, stud }) {
  stack('helm-visor', 'dark', shadow, [
    [0, -.05, -.126, .26, .154], [0, .129, -.096, .337, .239],
    [0, .245, .007, .353, .316, .511], [0, .314, .059, .344, .329],
    [0, .397, .066, .269, .289, 1.161], [0, .401, .048, .104, .291, .71]
  ], 11, (p, a) => { p.y += .029 * cos(2 * a); });
  sweep('crown-glint', 'accent', silver, [
    [0, .323, .17, .091], [0, .397, .334, .101],
    [0, .341, .516, .073], [0, .24, .668, .036], [0, .15, .81, .004]
  ], 9, { shape: (p, a) => .621 + .759 * sin(2 * a) ** 4 });
  for (const s of sides) {
    sweep('helmet-flare-' + s, 'dark', shadow, [
      [s * .241, .138, .023, .073, .08], [s * .269, .054, -.114, .139, .102],
      [s * .246, -.053, -.243, .128, .093], [s * .236, -.139, -.354, .116, .066],
      [s * .19, -.22, -.494, .009, .011]
    ], 7, { axis: up });
    sweep('visor-piping-' + s, 'accent', red, [
      [s * .252, .382, .267, .013], [s * .332, .285, .192, .02],
      [s * .339, .163, .101, .021], [s * .341, .045, .023, .023],
      [s * .32, -.071, -.122, .017], [s * .289, -.151, -.278, .024],
      [s * .19, -.22, -.494, .006]
    ], 6);
    stud('temple-gem-seat-' + s, 'accent', red, [s * .344, .093, .006], [.063, .113, .094], 7);
    sweep('temple-gem-' + s, 'eye', violet, [
      [s * .357, .093, .015, .048, .043, .538], [s * .398, .093, .015, .067, .056],
      [s * .424, .093, .015, .056, .04, 1.21], [s * .437, .093, .015, .017, .013]
    ], 10, { axis: up, shape: (p, a) => .716 + .452 * sin(a) });
    stud('temple-glint-' + s, 'eye', ice, [s * .435, .11, .024], [.011, .016, .013], 5);
    for (let i = 0; i < 2; i++) {
      const y = .199 - .173 * i, z = -.013 - .093 * i;
      sweep(`helmet-lame-${s}-${i}`, 'dark', shadow, [
        [s * .219, y, z + .119, .113], [s * .293, y - .021, z - .11, .083],
        [s * .241, y - .066, z - .336, .009]
      ], 6, { axis: up });
      sweep(`helm-edge-${s}-${i}`, 'accent', red, [
        [s * .314, y, z, .009], [s * .342, y - .003, z - .116, .017],
        [s * .244, y - .056, z - .322, .004]
      ], 5, { axis: up });
    }
    sweep('temple-spur-' + s, 'accent', silver, [
      [s * .239, .259, .207, .053, .061], [s * .343, .308, .077, .069, .081],
      [s * .46, .379, -.107, .052, .047, 1.32], [s * .544, .417, -.284, .023, .017],
      [s * .619, .433, -.459, .004, .003]
    ], 7, { axis: up });
    sweep('cheek-tusk-' + s, 'accent', silver, [
      [s * .329, .042, .023, .049], [s * .41, -.073, -.024, .077],
      [s * .434, -.199, .034, .047], [s * .402, -.331, .166, .031],
      [s * .358, -.414, .269, .003]
    ], 7);
    sweep('crest-piping-' + s, 'accent', red, [
      [s * .027, .419, .367, .009], [s * .239, .396, .24, .018],
      [s * .31, .362, .121, .019], [s * .289, .329, -.113, .021],
      [s * .19, .369, -.234, .011]
    ], 6);
  }
}

function back({ stack, sweep }) {
  stack('back', 'body', moss, [
    [0, .923, -.034, .289, .216, deep], [0, 1.121, -.074, .373, .261],
    [0, 1.341, -.04, .237, .202, .816], [-.013, 1.634, -.023, .271, .211],
    [-.011, 1.876, .016, .352, .247, 1.143], [0, 2.141, .017, .517, .338],
    [.031, 2.297, .049, .511, .32, leaf], [.006, 2.391, .073, .29, .212],
    [-.031, 2.564, .069, .198, .187], [-.05, 2.826, .114, .177, .167],
    [-.116, 3.055, .204, .214, .196, .764], [-.137, 3.218, .331, .174, .128, deep]
  ], 14, (p, a) => .713 + .507 * cos(2 * a + .634) ** 8);
  stack('throat', 'body', sand, [
    [-.115, 2.094, .194, .108, .081, rust], [-.131, 2.26, .222, .194, .117],
    [-.133, 2.436, .198, .166, .139], [-.137, 2.659, .196, .137, .127, 1.183],
    [-.127, 2.841, .252, .127, .138], [-.166, 2.996, .348, .146, .121, .621],
    [-.192, 3.124, .388, .113, .09, rust]
  ], 11, (p, a) => .607 + .528 * cos(a));
  for (let i = 0; i < 4; i++) {
    const y = 2.334 + i * .143, z = [.343, .342, .329, .36][i];
    sweep('throat-fold-' + i, 'dark', rust, [
      [-.276, y + .039, z - .101, .005], [-.198, y + .007, z - .016, .007],
      [-.113, y, z, .007], [-.02, y + .042, z - .059, .004]
    ], 5, { axis: up });
  }
  stack('vest', 'dark', night, [
    [0, 1.751, .031, .217, .154], [0, 1.879, .044, .437, .262],
    [0, 2.103, .071, .536, .342], [.013, 2.269, .028, .581, .334],
    [.014, 2.393, .009, .443, .279, .67]
  ], 12, (p, a, i) => { p.y += .093 * abs(sin(a)) - (i === 4 ? .33 : .153) * max(0, cos(a)) ** 4; });
  stack('scute', 'body', sand, [
    [0, .742, .112, .184, .064, rust], [0, .981, .141, .258, .097, .65],
    [0, 1.231, .119, .199, .121], [0, 1.521, .133, .211, .128],
    [0, 1.774, .15, .27, .146, tan]
  ], 10, (p, a) => .741 + .214 * cos(2 * a));
  for (let i = 0; i < 4; i++) {
    const y = 1.096 + i * .151;
    sweep('abdomen-row-' + i, 'dark', rust, [
      [-.211, y + .074, .191, .009], [0, y, .266, .012], [.211, y + .074, .191, .009]
    ], 5, { axis: up });
  }
  for (const s of sides) {
    sweep('vest-piping-' + s, 'accent', red, [
      [s * .589, 2.453, .192, .029], [s * .438, 2.308, .297, .049],
      [s * .253, 2.129, .384, .043], [s * .134, 1.993, .417, .046], [0, 1.853, .364, .036]
    ], 6);
    sweep('tailcoat-' + s, 'dark', shadow, [
      [s * .364, 1.234, .072, .086, .163], [s * .267, 1.202, .201, .114, .096],
      [s * .131, 1.058, .244, .089, .047], [0, .855, .243, .013]
    ], 7);
    sweep('waist-band-' + s, 'accent', red, [
      [s * .417, 1.251, .103, .011], [s * .271, 1.253, .259, .031],
      [s * .133, 1.082, .297, .036], [0, .86, .257, .024]
    ], 6);
  }
  const ribbon = [
    [-.014, 3.454, .19, .076, .068], [.124, 3.429, -.059, .136, .047],
    [.473, 3.239, -.379, .112, .041], [.786, 2.886, -.471, .088, .031],
    [1.124, 2.669, -.474, .066, .024], [1.54, 2.486, -.471, .009, .011]
  ];
  sweep('streamer', 'dark', night, ribbon, 7, { axis: up });
  sweep('ribbon-1', 'dark', night, ribbon.map(([x, y, z, w, d], i) =>
    [x + .02, y - .183 * sin(i * .631), z + .022, w * .581, d * .769]), 6, { axis: up });
}

function tail({ sweep }) {
  const rows = [
    [0, 1.084, -.153, .277], [.367, .824, -.434, .296], [.661, .717, -.592, .269],
    [1.022, .834, -.624, .251], [1.253, 1.09, -.593, .223],
    [1.327, 1.444, -.551, .202], [1.302, 1.744, -.518, .171],
    [1.201, 1.971, -.412, .154], [1.016, 2.093, -.279, .117],
    [.82, 2.081, -.365, .061], [.717, 1.948, -.356, .009]
  ];
  sweep('tail', 'body', moss, rows, 11, { axis: [0, 0, 1], shape: (p, a, i) => {
    if (i > 3 && i < 10 && cos(a) > .791) return i % 2 ? tan : rust;
    return .647 + .529 * cos(a * 2 + .338) ** 8;
  } });
}

// Inset the copper scales into the inner curve of either arm. A pair of
// close rows marks each crease and keeps the shading on the rotating limb.
function scales(s) {
  return { axis: [0, 0, 1], shape(p, angle, i) {
    const inside = sin(angle - s * .421);
    if (inside > .559) return i === 4 || i === 7 ? rust : inside > .841 && i < 9 ? sand : tan;
    return .733 + .417 * sin(3 * angle) ** 4;
  } };
}

function shoulder({ sweep, stack }, s) {
  const part = 'pincer-limb-' + s;
  const reach = s < 0;
  const elbow = reach ? [-.94, 1.719, .033] : [.979, 1.788, .049];
  const upper = between([s * .537, 2.197, .001], elbow);
  sweep(part + '-upper', 'body', moss, [
    upper(-.176, .166, .173, .49), upper(.146, .234, .227),
    upper(.394, .238, .243, 1.266), upper(.51, .223, .217), upper(.529, .219, .216),
    upper(.563, .213, .211), upper(.747, .164, .164), upper(.78, .162, .153),
    upper(.817, .158, .154), upper(.941, .151, .146), upper(1.089, .129, .107, deep)
  ], 9, scales(s));
  stack(part + '-shoulder', 'body', moss, [
    [s * .554, 2.022, .009, .147, .146, deep],
    [s * .58, 2.219, .017, .274, .246], [s * .576, 2.393, .008, .237, .224, 1.33],
    [s * .491, 2.49, -.016, .121, .138, .614]
  ], 10, (p, a) => .757 + .357 * cos(a * 2) ** 4);
  sweep(part + '-rim', 'accent', red, [
    [s * .319, 2.391, .078, .019], [s * .421, 2.424, .169, .039],
    [s * .612, 2.357, .213, .026], [s * .798, 2.279, .196, .014]
  ], 6);
  for (let i = 0; i < 2; i++) {
    sweep(part + '-spur-' + i, 'accent', silver, [
      [s * (.466 + .062 * i), 2.351 - .109 * i, .197, .054],
      [s * (.636 + .068 * i), 2.449 - .111 * i, .224, .061],
      [s * (.806 + .072 * i), 2.459 - .132 * i, .27, .036],
      [s * (.949 + .079 * i), 2.436 - .124 * i, .302, .003]
    ], 6, { axis: up });
  }
  const wrist = reach ? [-1.132, 1.391, .734] : [.658, 1.347, .562];
  const fore = between(elbow, wrist);
  sweep(part, 'body', jade, [
    fore(-.106, .079, .077, deep), fore(.041, .151, .146),
    fore(.187, .167, .179, 1.141), fore(.273, .168, .17), fore(.302, .162, .159),
    fore(.337, .162, .153), fore(.487, .142, .14), fore(.519, .132, .131),
    fore(.548, .131, .131), fore(.736, .107, .113), fore(.866, .099, .103),
    fore(1, .098, .096), fore(1.079, .064, .071, .86)
  ], 9, scales(s));
  sweep(part + '-forearm-spur', 'accent', silver, [
    fore(.451, .076, .049),
    [s * 1.129, 1.591, .307, .058], [s * 1.27, 1.686, .441, .004]
  ], 7);
}

function leg({ stack, sweep }, s) {
  const x = s * .437, z = -.161 * s;
  stack('leg-' + s, 'body', moss, [
    [x, .184, z, .103, .091, deep], [x, .242, z, .137, .131],
    [x, .392, z, .17, .157, 1.201], [x * 1.063, .565, z, .149, .162],
    [x * 1.041, .619, z + .039, .179, .163], [x * .846, .873, z * .547, .232, .241],
    [x * .481, 1.167, -.066, .16, .181, .66]
  ], 10, (p, a) => .81 + .218 * sin(a * 3));
  stack('foot-' + s, 'body', moss, [
    [x, .047, z + .161, .198, .244, deep], [x, .096, z + .193, .218, .299],
    [x, .179, z + .139, .203, .241], [x, .284, z, .122, .107, .581]
  ], 10, (p, a) => { p.x += s * .073 * cos(a); });
  for (let i = 0; i < 3; i++) {
    const d = (i - 1) * .112;
    sweep(`toe-${s}-${i}`, 'accent', silver, [
      [x + d, .169, z + .249, .067], [x + d * 1.201, .16, z + .421, .064],
      [x + d * 1.417, .083, z + .577, .006]
    ], 6);
  }
}

function sword(build) {
  // The hilt, claws and blade share the same frame and arm joint. At rest
  // the blade points diagonally up. The motion rig swings it around the left shoulder.
  const key = 'pincer-emblem--1';
  const matrix = frame([-1.047, 1.414, .912], [.071, -.091, -.691]);
  const { sweep, stack, surface, stud } = sculptor(build, matrix);
  const glove = matrix.clone().scale(new Vector3(1.794, 1.685, 1.587));
  grip(sculptor(build, glove), 'pincer-limb--1-fist', moss);
  stack(key, 'dark', deep, [
    [0, -.364, 0, .084], [0, -.21, 0, .076], [0, .243, 0, .073], [0, .414, 0, .096]
  ], 9);
  sweep(key + '-crossguard', 'accent', gold, [
    [-.461, .464, 0, .038], [-.381, .387, 0, .086],
    [-.313, .328, 0, .062], [-.166, .296, 0, .109], [0, .293, 0, .127],
    [.163, .32, 0, .098], [.271, .279, 0, .054], [.387, .21, 0, .076],
    [.481, .217, 0, .056]
  ], 8, { axis: up, shape: (p, a) => .683 + .597 * cos(2 * a) ** 4 });
  for (const [j, s] of sides.entries()) {
    sweep(key + '-quillon-' + j, 'accent', silver, [
      [s * .251, .299, .029, .061], [s * .308, .478, .032, .046],
      [s * .421, .633, .027, .004]
    ], 6);
  }
  for (let j = 0; j < 3; j++) {
    const x = .326 + j * .069;
    sweep(key + '-guard-tooth-' + j, 'accent', silver, [
      [x, .219, .002, .033], [x + .036, .153, .007, .031],
      [x + .062, .069, .004, .003]
    ], 5);
  }
  stack(key + '-pommel', 'accent', gold, [
    [0, -.451, -.003, .061, .041, '#835629'], [0, -.391, -.011, .112, .076],
    [0, -.332, 0, .117, .112, 1.381], [0, -.237, 0, .052, .057]
  ], 8);
  sweep(key + '-pommel-spur', 'accent', silver, [
    [0, -.431, 0, .041], [.041, -.511, .009, .031], [.096, -.583, 0, .003]
  ], 6);
  const edge = [
    [.358, -.168, .17], [.589, -.089, .302], [.927, .046, .49],
    [1.341, .175, .633], [1.76, .269, .812], [2.197, .27, .786],
    [2.567, .149, .632], [2.903, -.004, .381], [3.133, -.158, .098], [3.336, -.368, -.362]
  ];
  const sample = (i, t, lift) => {
    const [y, a, b] = edge[i];
    return [a + (b - a) * t, y, (1 - .091 * i) * (.006 + .061 * sin(PI * t)) + lift];
  };
  surface(key + '-sweep', 'accent', silver, 8, 9, (u, v, j, i) =>
    [...sample(i, u, 0), .336 + v * 1.381 + .481 * sin(PI * u) ** 4]);
  surface(key + '-reverse', 'accent', steel, 8, 9, (u, v, j, i) => {
    const [x, y, z] = sample(i, u, 0);
    return [x, y, -z, .357 + .807 * v + .311 * sin(PI * u) ** 4];
  });
  for (const t of [0, 1]) {
    surface(key + '-edge-' + t, t ? 'accent' : 'dark', t ? ice : shadow, 1, 9, (u, v, j, i) => {
      const [x, y, z] = sample(i, t, 0);
      return [x, y, j ? z : -z];
    });
  }
  surface(key + '-inlay', 'dark', night, 3, 9, (u, v, j, i) =>
    sample(i, u * (.234 + .416 * v), .004));
  for (let j = 0; j < 3; j++) {
    const i = j + 1;
    const a = sample(i, .239, -.003), b = between(a, sample(i - 1, .226, -.004))(.232);
    const c = between(sample(i, .758, .022), sample(i - 1, .758, .02))(.204);
    surface(key + '-notch-' + j, 'dark', night, 1, 2, (u, v) => {
      const [x, y, z] = between(u ? a : b, c)(v * .931);
      return [x, y, z + .018 * sin(PI * v)];
    });
  }
  const center = sample(5, .571, .021), curl = [];
  for (let j = 0; j <= 17; j++) {
    const a = PI - j * .316, r = .124 - j * .004;
    curl.push([center[0] + r * cos(a), center[1] + r * sin(a), center[2], .036 - j * .001]);
  }
  sweep(key + '-scroll', 'dark', night, curl, 5, { axis: [0, 0, 1] });
  stud(key + '-clasp', 'accent', gold, [0, .297, .1], [.106, .064, .061]);
}

function claw({ sweep, stack, stud }) {
  const prefix = 'pincer-limb-1-';
  stack(prefix + 'fist', 'body', moss, [
    [.527, 1.168, .701, .116, .101, deep], [.561, 1.288, .701, .177, .139],
    [.559, 1.419, .711, .171, .134, 1.244], [.497, 1.491, .656, .094, .117]
  ], 9, (p, a) => .71 + .328 * sin(2 * a) ** 2);
  for (let i = 0; i < 4; i++) {
    const y = 1.437 - i * .089;
    sweep(prefix + 'knuckle-' + i, 'body', jade, [
      [.599, y + .021, .776, .046], [.502, y, .824, .059],
      [.331, y - .018, .828, .052], [.231, y + .006, .762, .044],
      [.231, y + .033, .677, .037]
    ], 6, { axis: up });
    sweep(prefix + 'claw-' + i, 'accent', silver, [
      [.244, y, .786, .021], [.193, y + .02, .793, .035],
      [.084, y + .088, .787, .004]
    ], 6, { axis: up });
    stud(prefix + 'scale-' + i, 'accent', gold, [.527, y + .006, .872], [.069, .029, .034], 6);
  }
  sweep(prefix + 'thumb', 'body', leaf, [
    [.59, 1.424, .626, .076], [.479, 1.561, .703, .107],
    [.371, 1.649, .742, .081], [.263, 1.653, .761, .061], [.216, 1.616, .772, .034]
  ], 7, { axis: up });
  sweep(prefix + 'thumb-claw', 'accent', silver, [
    [.253, 1.641, .761, .043], [.208, 1.616, .769, .049], [.154, 1.56, .794, .004]
  ], 7, { axis: up });
}
