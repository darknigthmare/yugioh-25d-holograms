import { between, frame, sculptor, up } from './HologramSculpt.js';

const { sin, cos } = Math;
const sides = [-1, 1], forward = [0, 0, 1];
const scale = '#354b24', moss = '#547236', olive = '#798537';
const carbon = '#1c202c', ink = '#100d17', silver = '#c9ccd0', pearl = '#ffeedd';
const gunmetal = '#49576b', steel = '#9096a1', garnet = '#892e47';

// A cold steel shadow and a narrow warm edge stay legible on a small card,
// including under the flat light used by the portable renderer.
function polish(p, a) {
  const rim = cos(4 * a + .15);
  return rim < -.66 ? .174 : rim > .62 ? 1.76 : .89;
}

function alloy(p, a, i, j) {
  if (j === 1) return '#f2cbc0';
  if (j === 2) return '#441a34';
  return 1.17 + .53 * sin(a);
}

function horn({ sweep }, name, rows, radial = 6) {
  sweep(name, 'accent', garnet, rows, radial, { shape: alloy });
}

export function buildPlatedGecko(build) {
  const torso = sculptor(build);
  breast(torso);
  tail(torso);
  // Jaw and cranium turn around the actual hinge, keeping the chin
  // attached to the throat on both sides of the street.
  const turn = build.facing ? .24 * build.facing : .171;
  const head = sculptor(build, frame([0, 2.68, .46], [.042, turn, -.031]));
  visor(head);
  for (const s of sides) {
    shoulder(torso, s);
    arm(torso, s);
    leg(torso, s);
  }
}

function breast({ stack, sweep, stud }) {
  // The pelvis sits behind the forward thigh. The arch of the back
  // continues directly into the high ridge on the skull.
  stack('gecko-trunk', 'body', scale, [
    [0, 1.235, -.207, .172, .196, .49], [0, 1.37, -.196, .36, .256],
    [0, 1.598, -.178, .391, .288], [0, 1.847, -.117, .344, .298, .53],
    [0, 2.058, -.098, .46, .313, .84], [0, 2.228, -.037, .601, .374],
    [0, 2.459, .034, .619, .403], [0, 2.58, .094, .535, .402, .64],
    [0, 2.742, .217, .367, .348], [0, 2.882, .345, .276, .265, moss],
    [0, 2.992, .427, .171, .18, olive]
  ], 12, (p, a) => .87 + .26 * cos(4 * a));
  stack('gecko-cuirass', 'accent', silver, [
    [0, 2.068, -.043, .463, .369, carbon], [0, 2.119, -.043, .512, .397],
    [0, 2.189, -.039, .576, .424, steel], [0, 2.429, .029, .629, .449, .56],
    [0, 2.617, .096, .562, .446, pearl], [0, 2.704, .161, .422, .356, steel]
  ], 12, (p, a, i) => {
    p.y += .093 * cos(2 * a) - p.x * .112;
    p.z += Math.max(0, cos(a)) * (i === 2 ? .017 : .062);
    return polish(p, a);
  });
  stack('gecko-gorget', 'accent', gunmetal, [
    [0, 1.212, -.128, .284, .187, .43], [0, 1.304, -.133, .363, .296],
    [0, 1.477, -.142, .395, .321, pearl], [0, 1.596, -.139, .383, .29, steel]
  ], 10, polish);
  stack('gecko-belt-tongue', 'accent', silver, [
    [0, 1.24, .136, .047, .029, steel], [0, 1.297, .167, .099, .051],
    [0, 1.524, .186, .156, .062, pearl], [0, 1.619, .124, .143, .067, steel]
  ], 7, polish);
  for (const s of sides) {
    sweep('gecko-chest-inlay-' + s, 'accent', pearl, [
      [s * .012, 2.252, .403, .035, .051], [s * .293, 2.233 - .039 * s, .343, .081, .046],
      [s * .466, 2.276 - .055 * s, .253, .083, .055], [s * .472, 2.485 - .082 * s, .113, .045, .063]
    ], 6, { axis: up, shape: polish });
    sweep('gecko-hip-flange-' + s, 'accent', silver, [
      [s * .105, 1.288, .133, .07, .077], [s * .231, 1.458, .086, .091, .124, steel],
      [s * .334, 1.559, -.043, .084, .114], [s * .243, 1.478, -.302, .071, .123, steel]
    ], 6, { axis: up, shape: polish });
    sweep('gecko-abdominal-ridge-' + s, 'body', moss, [
      [s * .059, 1.527, .044, .083], [s * .117, 1.669, .107, .143, .143],
      [s * .142, 1.775, .112, .146, .129], [s * .149, 1.862, .058, .14, .124, .58]
    ], 7);
    for (let i = 0; i < 3; i++) {
      const y = 1.807 + .109 * i;
      sweep('gecko-oblique-' + s + '-' + i, 'body', moss, [
        [s * .041, y, .174 + .018 * i, .047, .035, .48],
        [s * .089, y + .01, .171 + .016 * i, .073, .082], [s * .197, y + .031, .151 + .017 * i, .083, .078],
        [s * (.318 + .042 * i), y + .111, .054, .047, .05, .62]
      ], 6, { axis: up });
    }
  }
  stud('gecko-belt-rivet', 'dark', gunmetal, [0, 1.308, .21], [.035, .043, .02], 5);
}

function tail({ sweep }) {
  const key = 'dragon-tail-band-gecko-';
  sweep(key + 'coil', 'body', scale, [
    [0, 1.418, -.329, .299, .258], [-.118, 1.219, -.631, .278, .266],
    [-.426, 1.04, -.693, .281], [-.837, .937, -.669, .246, .257],
    [-1.184, .987, -.571, .218, .227], [-1.389, 1.027, -.325, .178, .202],
    [-1.352, .947, -.036, .165], [-1.1, .887, .074, .161, .146],
    [-.718, .875, .091, .124], [-.31, .825, -.063, .113, .102],
    [.311, .752, -.365, .093], [.938, .642, -.382, .072],
    [1.223, .591, -.222, .042]
  ], 9, { axis: up, shape: (p, a) => .721 + .316 * sin(a) });
  const a = [-1.308, .933, -.026], b = [-1.121, .891, .056];
  const clips = [between(a, b), between([-.394, .839, -.027], [-.217, .812, -.098]),
    between([.116, .77, -.27], [.288, .751, -.353]), between([.914, .646, -.381], [1.126, .612, -.286])];
  for (let i = 0; i < clips.length; i++) {
    const row = clips[i], r = [.202, .144, .118, .097][i];
    sweep(key + 'bracer-' + i, 'accent', steel, [
      row(0, r * .9), row(.086, r, r, pearl), row(.79, r * .95),
      row(.93, r * .96, r * .96, pearl), row(1, r * .77, r * .77, carbon)
    ], 7, { axis: up, shape: polish });
  }
  horn({ sweep }, key + 'tip', [[1.117, .621, -.286, .083],
    [1.227, .592, -.219, .083], [1.405, .553, -.069, .051], [1.58, .446, .098, .004]]);
}

// The long central shelf shades the eyes. Two independent cheek plates
// flank the moving jaw, so neither the tusks nor the visor sink with it.
function visor({ stack, sweep, stud }) {
  stack('gecko-cranium', 'body', scale, [
    [0, -.078, .008, .155, .155, .37], [0, .029, .114, .249, .198, .53],
    [0, .182, .126, .246, .239], [0, .306, .161, .237, .202, moss],
    [0, .399, .201, .179, .145, olive], [0, .439, .239, .107, .059, 1.33]
  ], 10);
  sweep('gecko-nasal-crest', 'body', olive, [
    [0, .307, .06, .146, .068, .48], [0, .356, .192, .175, .104],
    [0, .369, .296, .167, .089, 1.17], [0, .319, .388, .137, .078],
    [0, .211, .433, .106, .069, .91], [0, .094, .471, .074, .059, .61],
    [0, .027, .478, .067, .053, .31], [0, .009, .429, .064, .034, carbon]
  ], 9, { shape: (p, a) => .83 + .27 * Math.abs(cos(a)) });
  sweep('gecko-palate', 'dark', ink, [
    [0, .025, .078, .18, .085], [0, .008, .28, .148, .065],
    [0, -.029, .417, .098, .031]
  ], 7, { fixed: forward });
  stack('gecko-gullet', 'dark', '#4b121a', [
    [0, -.26, .143, .095, .076, .31], [0, -.209, .225, .123, .087],
    [0, -.096, .235, .146, .087, '#981625'], [0, .037, .203, .163, .075, ink]
  ], 8);
  sweep('jaw-gecko-chin', 'dark', carbon, [
    [0, -.01, .006, .163, .114], [0, -.136, .111, .161, .111],
    [0, -.207, .274, .148, .085], [0, -.236, .421, .127, .056]
  ], 8);
  sweep('jaw-gecko-tongue', 'body', '#ad2830', [
    [0, -.139, .149, .069, .018, .29], [0, -.154, .278, .107, .039],
    [0, -.132, .356, .081, .034, 1.21], [0, -.148, .392, .031, .027, .71]
  ], 6);
  stack('jaw-gecko-beard', 'accent', silver, [
    [0, -.316, .393, .102, .066, carbon], [0, -.285, .42, .143, .084, pearl],
    [0, -.185, .404, .094, .062, steel], [0, -.176, .385, .084, .046, ink]
  ], 7, polish);
  for (const s of sides) {
    sweep('gecko-eye-socket-' + s, 'dark', ink, [
      [s * .058, .07, .391, .042, .057], [s * .145, .143, .345, .089, .087],
      [s * .213, .208, .268, .079, .083], [s * .229, .225, .221, .028]
    ], 7, { axis: up });
    sweep('gecko-eye-' + s, 'eye', '#ff3113', [
      [s * .094, .093, .424, .011, .018], [s * .144, .132, .417, .036, .038],
      [s * .179, .168, .388, .037, .034, '#ff3210'], [s * .217, .21, .334, .008]
    ], 6, { axis: up });
    stud('gecko-iris-' + s, 'eye', '#fff871',
      [s * .156, .142, .445], [.011, .018, .014], 5);
    sweep('gecko-brow-' + s, 'accent', silver, [
      [s * .077, .134, .451, .023, .034, gunmetal],
      [s * .169, .236, .401, .06, .059, pearl], [s * .195, .31, .283, .056, .078],
      [s * .183, .349, .144, .051, .067, steel], [s * .147, .309, .044, .044, .062, carbon]
    ], 6, { axis: up, shape: polish });
    sweep('gecko-cheek-blade-' + s, 'accent', silver, [
      [s * .211, .238, .21, .051, .073, steel], [s * .241, .135, .245, .044, .095, pearl],
      [s * .196, -.014, .273, .062, .107], [s * .243, -.127, .223, .045, .066, steel],
      [s * .281, -.21, .123, .007, .019, pearl]
    ], 6, { shape: polish });
    sweep('gecko-muzzle-' + s, 'accent', pearl, [
      [s * .076, .04, .397, .041, .057], [s * .133, .059, .366, .043, .071, silver],
      [s * .171, .093, .314, .059, .074], [s * .19, .112, .246, .035, .044, gunmetal]
    ], 6, { axis: up, shape: polish });
    sweep('jaw-plate-' + s, 'accent', silver, [
      [s * .14, -.02, .03, .048, .074, carbon], [s * .136, -.139, .147, .054, .091],
      [s * .14, -.194, .277, .051, .073, steel], [s * .1, -.243, .423, .044, .046, pearl]
    ], 6, { shape: polish });
    sweep('gecko-upper-tusk-' + s, 'accent', '#edce8f', [
      [s * .092, .037, .403, .031], [s * .092, -.021, .436, .024],
      [s * .078, -.118, .463, .004]
    ], 5);
    sweep('jaw-gecko-lower-tusk-' + s, 'accent', '#fff1be', [
      [s * .122, -.228, .431, .033], [s * .132, -.161, .419, .025],
      [s * .128, -.077, .37, .004]
    ], 5);
  }
}

function shoulder({ sweep }, s) {
  const name = 'pincer-limb-' + s;
  const level = s > 0 ? 2.277 : 2.439, depth = s > 0 ? -.159 : .101;
  const at = (x, y, z, ...size) => [s * x, level + y, depth + z, ...size];
  sweep(name + '-pauldron', 'accent', silver, [
    at(.263, .042, 0, .205, .178, carbon), at(.405, .093, .015, .253, .31, pearl),
    at(.492, .094, .015, .28, .394, pearl), at(.712, .063, .021, .316, .427, silver),
    at(.923, .018, .017, .286, .378, silver), at(1.024, .003, 0, .248, .345, pearl),
    at(1.057, -.018, -.011, .211, .288, gunmetal)
  ], 13, { axis: up, shape: (p, a, i) => {
    p.y -= .062 * Math.abs(cos(a)) - (i === 3 ? .042 * cos(a) ** 2 : 0);
    return polish(p, a);
  } });
  for (let i = 0; i < 2; i++) {
    const x = .623 + .251 * i, z = (i ? .163 : .047);
    const dir = i ? .98 : -.12, rise = (i ? .235 : .357) + (s > 0 ? .013 : 0);
    sweep(name + '-horn-socket-' + i, 'accent', steel, [
      at(x, rise - .127, z, .094), at(x, rise + .008, z, .124, .124, pearl),
      at(x + dir * .031, rise + .041, z, .106, .101, gunmetal)
    ], 8, { shape: polish });
    horn({ sweep }, name + '-horn-' + i, [
      at(x, rise - .048, z, .091), at(x + dir * .097, rise + .043, z + .019, .089),
      at(x + dir * .197, rise + .196, z + .045, .061),
      at(x + dir * .211 + (i ? .016 : -.062), rise + .289, z + .022, .034),
      at(x + dir * .154 + (i ? .084 : -.157), rise + (i ? .434 : .414), z - .079, .004)
    ], 7);
  }
  sweep(name + '-rib', 'accent', gunmetal, [
    at(.549, .079, .389, .012), at(.611, -.041, .426, .031, .044),
    at(.752, -.083, .425, .034, .043, pearl), at(.984, .051, .349, .008)
  ], 5, { axis: up });
  for (let i = 0; i < 3; i++) {
    const dx = i * .061;
    sweep(name + '-conduit-' + i, 'accent', steel, [
      at(.373 + dx, -.074, .291, .033, .03, carbon),
      at(.291 + dx, -.173, .317, .031, .028), at(.195 + dx, -.25, .264, .027, .041, gunmetal)
    ], 5, { shape: polish });
  }
}

// The circular hinges and cuffs are concentric shells. The sleeve uses
// the same endpoints as its two rivets, including on the turned ankle.
function hinge({ sweep }, name, point, axis, r) {
  const section = (h, width, tint) =>
    [...point.map((x, i) => x + r * h * axis[i]), r * width, r * width, tint];
  sweep(name, 'accent', silver, [
    section(-.73, .92, carbon), section(-.22, 1, steel), section(0, .91, pearl),
    section(.09, .66, gunmetal), section(.018, .59, ink), section(.19, .46, silver)
  ], 7, { fixed: axis, shape: polish });
}

function arm(craft, s) {
  const { sweep } = craft;
  const name = 'pincer-limb-' + s;
  const palm = s > 0 ? [.994, 1.846, .742] : [-.934, 1.389, .647];
  const elbow = s > 0 ? [1.213, 1.683, -.017] : [-1.177, 1.934, .073];
  const start = s > 0 ? [.752, 2.428, -.122] : [-.687, 2.49, .04];
  const upper = between(start, elbow), fore = between(elbow, palm);
  sweep(name + '-bicep', 'body', scale, [
    upper(.07, .178), upper(.284, .213, .19, .54), upper(.535, .177),
    upper(.741, .164, .147, moss), upper(1.08, .123, .103, .43)
  ], 9, { axis: up, shape: (p, a) => .87 + .26 * sin(3 * a) });
  sweep(name + '-bracer', 'accent', steel, [
    fore(-.126, .124, .126, gunmetal), fore(.021, .176, .152, pearl),
    fore(.29, .158, .154), fore(.518, .125, .129, gunmetal),
    fore(.643, .151, .158, pearl), fore(.74, .122, .131, gunmetal),
    fore(.904, .087, .108, carbon), fore(1, .085, .083, silver)
  ], 8, { shape: polish });
  hinge(craft, name + '-elbow', [elbow[0] + .093 * s, elbow[1] + .052, elbow[2] + .146],
    [s * .486, .397, .941], .08);
  const spur = e => [elbow[0] + s * e * .358, elbow[1] + (s > 0 ? -.109 : .374) * e, elbow[2] - .166 * e];
  horn(craft, name + '-spur', [
    [...spur(.142), .102], [...spur(.576), .089], [...spur(.843), .056],
    [elbow[0] + .351 * s, elbow[1] + (s > 0 ? -.077 : .341), elbow[2] - .23, .004]
  ]);
  sweep(name + '-spur-socket', 'accent', silver, [
    [...spur(.129), .122], [...spur(.364), .13, .13, gunmetal],
    [...spur(.481), .121, .121, pearl], [...spur(.492), .104, .104, steel]
  ], 7, { shape: polish });
  const wrist = fore(.806);
  hinge(craft, name + '-wrist', [wrist[0] + .092 * s, wrist[1] + .075, wrist[2] + .071],
    [s * .583, .724, .806], .092);
  const at = (x, y, z, ...size) => [palm[0] + x, palm[1] + y, palm[2] + z, ...size];
  sweep(name + '-palm', 'accent', silver, [
    at(-.041, -.131, .045, .082, .069, gunmetal),
    at(0, -.047, .071, .153, .084, pearl), at(.012, .074, .054, .164, .098),
    at(.034, .121, .028, .102, .058, steel)
  ], 8, { shape: polish });

  // One hand shields the lead leg. The other turns the thumb inwards
  // and fans the three independent knuckles out towards the observer.
  const fingers = s > 0 ? [
    [[-.104,-.055,.052],[-.263,-.057,.135],[-.341,.079,.193],[-.382,.215,.207]],
    [[-.065,.062,.047],[-.203,.163,.136],[-.274,.311,.179],[-.279,.494,.104]],
    [[.042,.059,.046],[.017,.194,.186],[-.022,.359,.231],[-.08,.56,.147]],
    [[.114,.011,.036],[.185,.151,.118],[.161,.282,.159],[.057,.423,.127]]
  ] : [
    [[.093,.012,.051],[.188,-.033,.125],[.233,-.088,.188],[.217,-.216,.255]],
    [[.079,-.067,.056],[.108,-.163,.137],[.115,-.25,.214],[.198,-.374,.283]],
    [[-.029,-.076,.071],[-.002,-.177,.169],[.025,-.257,.25],[.139,-.394,.32]],
    [[-.112,-.043,.056],[-.132,-.161,.112],[-.09,-.249,.188],[-.016,-.336,.253]]
  ];
  fingers.forEach(([base, middle, distal, tip], i) => {
    const digit = between(at(...base), at(...middle));
    const tipRow = between(at(...middle), at(...distal));
    sweep(name + '-cuff-' + i, 'accent', steel, [
      digit(.037, .059), digit(.141, .07, .066, pearl), digit(.78, .052, .049),
      tipRow(.05, .054, .049, carbon), tipRow(.123, .064, .061, pearl),
      tipRow(.824, .051), tipRow(1, .046, .044, gunmetal)
    ], 6, { shape: polish });
    const end = between(at(...distal), at(...tip));
    const edge = end(.504, .033);
    edge[2] += .022;
    sweep(name + '-claw-' + i, 'accent', gunmetal, [
      tipRow(.881, .031), end(.053, .048, .042, silver), edge, end(1, .002, .003, steel)
    ], 5, { shape: polish });
  });
}

function leg(craft, s) {
  const { sweep } = craft;
  const key = 'gecko-greave-' + s;
  const hip = [s * .296, 1.516, -.14];
  const knee = s > 0 ? [.743, .959, .134] : [-.497, 1.008, .561];
  const heel = s > 0 ? [.544, .246, -.176] : [-.858, .241, .537];
  const thigh = between(hip, knee), calf = between(knee, heel);
  sweep(key + '-thigh', 'body', scale, [
    thigh(-.056, .192), thigh(.139, .239), thigh(.327, .281, .234, moss),
    thigh(.593, .273, .228), thigh(.817, .213, .184), thigh(.967, .18, .185, olive),
    thigh(1.041, .16, .138, .48)
  ], 12, { shape: (p, a) => .83 + .33 * sin(5 * a) });
  sweep(key + '-hip-ring', 'accent', steel, [
    thigh(-.023, .221, .237, carbon), thigh(.061, .284, .259, pearl),
    thigh(.174, .312, .289), thigh(.213, .313, .295, pearl), thigh(.232, .292, .281, gunmetal)
  ], 11, { shape: polish });
  sweep(key, 'accent', silver, [
    calf(-.04, .171, .18, carbon), calf(.069, .208, .23, gunmetal),
    calf(.193, .233, .244, pearl), calf(.302, .222, .221, steel),
    calf(.569, .188, .171, pearl), calf(.746, .161, .148, gunmetal),
    calf(.773, .154, .143), calf(1.06, .144, .136, steel)
  ], 10, { shape: polish });
  const along = (i, ...size) => {
    const p = calf(i, ...size);
    p[0] += s > 0 ? .119 : .034;
    p[2] += s > 0 ? .07 : .168;
    return p;
  };
  sweep(key + '-ridge', 'accent', pearl, [
    along(.085, .051, .067), along(.222, .144, .093), along(.368, .098, .069, silver),
    along(.535, .073, .045), along(.731, .047, .031, steel)
  ], 6, { shape: polish });
  const at = (x, y, z, ...size) => [knee[0] + x, knee[1] + y, knee[2] + z, ...size];
  const spur = s > 0 ? [
    at(.168, .002, .051, .106), at(.326, -.011, .098, .094),
    at(.571, -.012, .13, .064), at(.812, .099, .189, .005)
  ] : [
    at(.031, .031, .219, .113), at(.073, .167, .319, .109),
    at(.118, .351, .379, .077), at(.134, .582, .373, .003)
  ];
  const row = between(at(0, 0, 0), spur[1].slice(0, 3));
  sweep(key + '-socket', 'accent', steel, [
    row(.08, .138), row(.46, .161, .163, carbon), row(.724, .134, .149, pearl),
    row(.81, .131, .137), row(.849, .121, .104, gunmetal)
  ], 8, { shape: polish });
  horn(craft, 'knee-spur-' + s, spur, 7);
  hinge(craft, key + '-disc', at(.138 * s, .043, .182), [s * .5, .012, .81], .09);
  const foot = s > 0 ? [.804, .163, .111] : [-.909, .177, .788];
  const ankle = between(heel, foot);
  sweep(key + '-instep', 'accent', steel, [
    ankle(-.18, .123), ankle(.025, .188, .154, pearl), ankle(.286, .167, .128),
    ankle(.676, .159, .122, gunmetal), ankle(1.071, .186, .126, silver)
  ], 8, { shape: polish });
  hinge(craft, key + '-ankle', [heel[0] + .161 * s, heel[1], heel[2] + .069],
    [s, .022, .25], .102);
  for (let i = 0; i < 3; i++) {
    const d = i - 1;
    const toe = s > 0
      ? t => [foot[0] + .57 * t + d * (.073 + .127 * t), .163, foot[2] + .361 * t - d * (.123 + .089 * t)]
      : t => [foot[0] - .143 * t + d * (.139 + .109 * t), .177, foot[2] + .601 * t + d * .031];
    sweep(key + '-toe-' + i, 'accent', silver, [
      [...toe(-.074), .073], [...toe(.087), .087, .097, carbon],
      [...toe(.14), .093, .108, pearl], [...toe(.411), .092, .097, gunmetal],
      [...toe(.527), .103, .104, pearl], [...toe(.599), .081, .085, steel]
    ], 6, { axis: up, shape: polish });
    const tip = toe(1 - .097 * Math.abs(d));
    tip[1] = .039;
    horn(craft, key + '-talon-' + i, [
      [...toe(.517), .071], [...toe(.59), .083], [...toe(.761), .057], [...tip, .004]
    ], 5);
  }
}
