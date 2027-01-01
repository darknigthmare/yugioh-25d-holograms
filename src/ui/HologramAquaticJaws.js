import { between, sculptor, up } from './HologramSculpt.js';

const { sin, cos, PI } = Math;
const sides = [-1, 1], blue = '#3a5879', steel = '#7294aa', pale = '#b7dbe4';
const navy = '#172d44', carbon = '#111d31', ink = '#050b17', teal = '#0c575f';
const cyan = '#59f2ed', fluor = '#b3fff9', ice = '#f1f3eb';

export function buildTideJaws(build) {
  const craft = sculptor(build);
  spine(craft);
  skull(craft);
  lowerJaw(craft);
  for (const side of sides) {
    teeth(craft, side);
    brow(craft, side);
    fin(craft, side);
  }
  if (!build.facing && !build.projected) background(craft);
}

function scales(p, a) {
  return 1.017 + .32 * sin(a * 2) + .29 * cos(4 * a);
}

function spine({ sweep }) {
  // Start at the hinge and turn away under the neck. As the animal dives,
  // the top of the coil exposes rows of interlocking transverse plates.
  const path = [
    [.036, 2.676, .478, .359, .301], [.109, 2.579, .238, .421, .432],
    [.122, 2.475, -.139, .399, .449], [.204, 2.526, -.493, .433, .431],
    [.24, 2.728, -.829, .388, .41], [.191, 3.032, -.986, .369, .361],
    [-.073, 3.314, -1.001, .306, .329], [-.303, 3.566, -.908, .268, .282],
    [-.601, 3.747, -.758, .223, .238], [-.911, 3.726, -.547, .164, .169],
    [-1.089, 3.614, -.313, .137, .133], [-1.254, 3.521, -.094, .102, .096],
    [-1.379, 3.418, .127, .073, .074], [-1.496, 3.321, .407, .054, .039],
    [-1.553, 3.346, .787, .007, .01]
  ];
  sweep('tide-spine', 'body', blue, path, 12, { shape: (p, a, i) => {
    if (i > 10) return '#8ccbd6';
    if (i > 6) return cos(a) > .52 ? '#aecfdd' : '#446888';
    return cos(a) < -.48 ? '#84aaba' : scales(p, a);
  } });
  for (let i = 1; i < 12; i++) {
    const [x, y, z, width, depth] = path[i];
    const tangent = path[i + 1].slice(0, 3).map((a, j) => a - path[i - 1][j]);
    const tone = i < 3 ? navy : i < 6 ? blue : steel;
    const row = (t, r, color) => [x + tangent[0] * t, y + tangent[1] * t, z + tangent[2] * t,
      width * r, depth * r, color];
    sweep('vertebra-' + i, 'accent', tone, [
      row(-.303, .989, carbon), row(-.221, 1.04, tone), row(.087, 1.133, tone),
      row(.11, 1.149, i < 5 ? steel : pale), row(.172, 1.107, i < 6 ? carbon : blue)
    ], 10, { shape: scales });
  }
  // The tail and the cheek use the same inset turquoise lights.
  for (let i = 0; i < 4; i++) {
    const a = [.424 - .054 * i, 2.901 + .087 * i, [-.457, -.527, -.554, -.638][i]];
    const b = [.521 - .058 * i, 2.994 + .081 * i, [-.56, -.659, -.702, -.681][i]];
    const vent = between(a, b);
    sweep('tide-dorsal-light-' + i, 'eye', cyan, [
      vent(0, .023), vent(.291, .031, .046), vent(.694, .036, .038, fluor), vent(1, .021)
    ], 5);
  }
  sweep('tide-caudal-fin', 'accent', steel, [
    [-.179, 3.492, -.936, .107, .184], [.084, 3.618, -1.052, .148, .276],
    [.023, 3.834, -1.037, .087, .245, pale], [-.184, 4.004, -.952, .052, .178],
    [-.398, 4.117, -.857, .009, .023, ice]
  ], 8, { axis: up, shape: scales });
  sweep('tide-caudal-stripe', 'eye', cyan, [
    [.084, 3.625, -.874, .029], [.091, 3.684, -.801, .045],
    [-.017, 3.795, -.79, .043], [-.098, 3.914, -.829, .013]
  ], 5);
  sweep('tide-caudal-blade', 'accent', steel, [
    [-.309, 3.539, -.87, .109, .211], [-.62, 3.524, -.574, .074, .251],
    [-1.016, 3.411, -.307, .042, .216], [-1.216, 3.379, -.198, .003, .01, pale]
  ], 7, { axis: up, shape: scales });
  for (let i = 0; i < 3; i++) {
    const k = .087 * i;
    sweep('tide-dorsal-blade-' + i, 'body', blue, [
      [-.042 + k, 3.266 - k, -.743, .059, .095, navy],
      [-.193 + k, 3.499 - k, -.553, .06, .105], [-.379 + k, 3.666 - k, -.481, .008, .015, pale]
    ], 6, { axis: up });
  }
}

// The long snout bends from the square socket into a narrow tip.
// The same samples drive the palate, exposed enamel and tooth sockets.
const rostrum = [
  [.171, 2.668, .058, .427, .352], [.092, 2.78, .35, .43, .397],
  [.04, 2.837, .619, .399, .364], [-.062, 2.853, .861, .393, .315],
  [-.171, 2.831, 1.046, .361, .281], [-.313, 2.789, 1.134, .299, .241],
  [-.548, 2.751, 1.192, .252, .216], [-.828, 2.773, 1.217, .231, .197],
  [-1.136, 2.737, 1.236, .207, .192], [-1.327, 2.698, 1.243, .167, .162],
  [-1.481, 2.601, 1.236, .067, .092], [-1.527, 2.562, 1.212, .019, .025]
];

// The lower jaw sits almost vertically at rest. The nose and both rows of
// upper teeth stay on the skull while the entire lower plate closes.
const mandible = [
  [0, 2.733, .558, .319, .254], [.041, 2.448, .589, .339, .237],
  [.119, 2.126, .652, .315, .213], [.169, 1.903, .687, .297, .202],
  [.16, 1.603, .727, .261, .198], [.16, 1.252, .778, .213, .181],
  [.14, .987, .844, .171, .143], [.109, .816, .908, .138, .109],
  [.061, .736, .993, .124, .089], [.026, .72, 1.071, .071, .045]
];

function shelf(row, side, n = 1, t = 0) {
  const section = rostrum[row], next = rostrum[Math.min(row + 1, rostrum.length - 1)];
  const prev = rostrum[Math.max(row - 1, 0)];
  const dx = next[0] - prev[0], dz = next[2] - prev[2];
  const r = side * section[3] * n / Math.hypot(dx, dz);
  return [section[0] + r * dz, section[1] + t, section[2] - r * dx];
}

function skull({ sweep }) {
  // For this bending horizontal jaw the narrow axis is vertical. The
  // bevel of each upper plate blends into the black line over the gum.
  const contour = rostrum.map(([x, y, z, w, h]) => [x, y, z, h, w]);
  sweep('tide-rostrum', 'body', navy, contour, 13, {
    axis: up, shape: (p, a, i) => {
      if (i < 3) return .68 + .291 * sin(3 * a);
      if (sin(a) < -.43) return carbon;
      if (sin(a) > .85) return '#6286a4';
      return 1.37 + .58 * cos(4 * a);
    }
  });
  const gums = rostrum.slice(2).map(([x, y, z, w, h]) => [x, y - .74 * h, z, .087, w * 1.017]);
  sweep('tide-upper-gums', 'accent', steel, gums, 10, { axis: up, shape: scales });
  const palate = gums.map(([x, y, z, , w]) => [x, y - .081, z, .103, w * .841]);
  sweep('tide-palate', 'dark', '#201b24', palate, 9, { axis: up, shape: (p, a) => .99 - .59 * sin(a) });
  sweep('tide-throat', 'dark', ink, [
    [.046, 2.809, .513, .291, .237], [-.042, 2.618, .717, .264, .196, '#322c35'],
    [-.059, 2.446, .772, .229, .147], [-.024, 2.313, .741, .143, .051]
  ], 9);
  sweep('tide-crown', 'accent', blue, [
    [.126, 2.874, .201, .113, .223], [.031, 3.06, .548, .125, .329],
    [-.087, 3.10, .788, .101, .279], [-.206, 3.021, 1.026, .112, .231],
    [-.346, 2.946, 1.136, .087, .162], [-.826, 2.912, 1.22, .081, .134],
    [-1.186, 2.884, 1.231, .057, .121], [-1.45, 2.678, 1.234, .023, .074]
  ], 8, { axis: up, shape: (p, a) => sin(a) > .816 ? '#b9edf8' : scales(p, a) });
}

function lowerJaw({ sweep }) {
  sweep('jaw-shell', 'body', blue, mandible, 13, {
    shape: (p, a) => {
      if (cos(a) > .35) return '#1c344d';
      return cos(a * 3) < -.39 ? '#7193a5' : scales(p, a);
    }
  });
  const gums = mandible.map(([x, y, z, w, d]) => [x - d * .155, y, z + d * .693, w * .942, d * .543]);
  sweep('jaw-gums', 'dark', '#461c20', gums, 9, {
    shape: (p, a) => .72 + .26 * cos(2 * a)
  });
  sweep('jaw-throat', 'dark', '#682a2a', [
    [.017, 2.413, .841, .142, .063, ink], [.079, 2.057, .882, .127, .055],
    [.118, 1.638, .932, .097, .063], [.133, 1.183, .99, .076, .045, '#793734'],
    [.069, .843, 1.026, .071, .039, '#572530']
  ], 7);
  for (const s of sides) {
    const row = (offset, t, u, v) => mandible.map(([x, y, z, w, d]) =>
      [x + w * offset * s, y, z + d * t, u * w, v * d]);
    sweep('jaw-bone-' + s, 'accent', steel, row(.826, .377, .28, .414), 8, { shape: scales });
    sweep('jaw-vent-' + s, 'dark', carbon, row(.934, -.043, .172, .192), 6, { shape: scales });
    for (let i = 0; i < 3; i++) {
      const [x, y, z, w, d] = mandible[3 + i];
      sweep('jaw-scute-' + s + '-' + i, 'body', blue, [
        [x + w * .866 * s, y - .25, z + d * .144, .037, .068],
        [x + w * .982 * s, y - .119, z + d * .031, .052, .095, steel],
        [x + w * 1.017 * s, y + .021, z + d * .233, .057, .078],
        [x + w * 1.061 * s, y + .229, z + d * .769, .006, .013, pale]
      ], 6, { shape: scales });
    }
  }
}

function teeth({ sweep }, s) {
  // Slightly alternating sizes give space for the interleaving rows.
  function tooth(name, start, end, r, color) {
    const k = between(start, end);
    const mid = k(.452, .711 * r);
    mid[0] -= .026;
    mid[2] += .011;
    sweep(name, 'accent', color, [
      k(0, r, r, steel), mid, k(1, .003, .002, pale)
    ], 5);
  }
  // The inside and outside of the bend have different lengths. Space
  // teeth by distance along the gums so their tips never crowd together.
  function row(points, position) {
    const length = [0];
    for (let i = 1; i < points.length; i++) {
      const step = points[i].map((x, j) => x - points[i - 1][j]);
      length.push(length[i - 1] + Math.hypot(...step));
    }
    let j = 0;
    for (let i = 0; i < 15; i++) {
      const d = length.at(-1) * (i + .39) / 14.91;
      while (d > length[j + 1]) j++;
      position(between(points[j], points[j + 1])((d - length[j]) / (length[j + 1] - length[j])), i);
    }
  }
  const maxilla = rostrum.map((section, j) => shelf(j, s, .794, -.741 * section[4] - .022));
  row(maxilla.slice(3, 11), (base, i) => {
    const h = (i % 3 ? .173 : .208) * (i < 5 ? .867 : 1);
    tooth('tide-tooth-' + s + '-' + i, base, [base[0] + .066, base[1] - h, base[2] - .009],
      s < 0 ? .032 : i > 11 ? .043 : .053, '#95aebf');
  });
  const lower = mandible.map(([x, y, z, w, d]) => [x + (s * .801 - .079) * w, y, z + .682 * d]);
  lower[2] = between(lower[2], lower[3])(.427);
  row(lower.slice(2), (base, i) => {
    const h = (i % 4 ? .156 : .193) * (1 - .018 * i);
    tooth('jaw-tooth-' + s + '-' + i, base, [base[0] + (-.35 + .21 * s) * h,
      base[1] + .084, base[2] + .796 * h], .042 - .0011 * i, '#97b5c5');
  });
}

function brow({ sweep, stud }, s) {
  const way = (i, factor, y, ...rest) => [...shelf(i, s, factor, y), ...rest];
  sweep('tide-eye-socket-' + s, 'dark', ink, [
    way(2, .894, .143, .068, .069), way(3, .852, .123, .13, .126),
    way(4, .919, .071, .126, .094), way(5, .874, .031, .081, .071),
    way(6, .854, .018, .013)
  ], 8, { axis: up });
  const a = between(way(3, 1.123, .146), way(4, 1.126, .083));
  const b = between(way(4, 1.126, .083), way(5, 1.043, .048));
  const iris = [
    a(.075, .017, .024, ink), a(.459, .048, .052, teal), a(.757, .069, .058),
    a(1, .076, .061), b(.352, .068, .059), b(.644, .045, .045, teal), b(.896, .017, .023, ink)
  ];
  sweep('tide-eye-' + s, 'eye', '#23d6d3', iris, 9, { axis: up, shape: (p, angle) => .691 + .332 * cos(2 * angle) });
  stud('tide-pupil-' + s, 'eye', fluor, shelf(4, s, 1.263, .09), [.032, .027, .031], 7);
  sweep('tide-brow-' + s, 'accent', navy, [
    way(0, .867, .124, .021), way(1, .904, .241, .086, .056),
    way(2, .684, .283, .088, .116, steel), way(3, .643, .273, .092, .114, blue),
    way(4, .653, .191, .097, .127), way(5, .778, .139, .069, .084),
    way(6, .852, .062, .021)
  ], 8, { axis: up, shape: scales });
  sweep('tide-gill-cover-' + s, 'accent', blue, [
    way(0, .938, -.137, .047), way(1, .847, -.021, .126, .126),
    way(2, .932, -.062, .121, .084), way(3, .982, -.145, .068, .044),
    way(4, .922, -.142, .021)
  ], 7, { axis: up, shape: scales });
  const [x, y, z] = way(8, 1.023, 0);
  sweep('tide-fang-' + s, 'body', navy, [
    [x + .338, y + .081, z - s * .016, .025, .038],
    [x + .211, y + .061, z + s * .018, .068, .069],
    [x + .092, y - .018, z + s * .012, .089, .064],
    [x + .031, y - .106, z + s * .034, .071, .062],
    [x + .014, y - .199, z + s * .044, .058, .047, carbon],
    [x + .048, y - .309, z + s * .021, .034, .029, ink],
    [x + .121, y - .449, z, .003]
  ], 8, { shape: (p, a) => cos(3 * a) > .6 ? blue : carbon });
  for (let i = 0; i < 2; i++) {
    const pos = between(shelf(2, s, 1.029), shelf(3, s, 1.042));
    const [x, y, z] = pos(i * .449);
    sweep('tide-temple-light-' + s + '-' + i, 'eye', cyan, [
      [x, y + .021, z + .026, .018], [x, y + .081, z, .022, .026, fluor],
      [x, y + .153, z - .039, .019]
    ], 5);
  }
  for (let i = 0; i < 3; i++) {
    const n = .033 * i;
    sweep('tide-respirator-' + s + '-' + i, 'body', teal, [
      [s * (.18 + n), 2.423, .766 + n, .017],
      [s * (.215 + n), 2.489, .787 + n, .037, .031, '#2f8d90'],
      [s * (.254 + n), 2.585, .767 + n, .029]
    ], 6);
  }
  // Two overlapping armour plates frame the lower gill vent. Neither
  // belongs to the hinged jaw, which slides behind them.
  sweep('tide-carbon-arc-' + s, 'dark', carbon, [
    [s * .248, 2.267, .49, .018], [s * .349, 2.401, .528, .067, .071],
    [s * .371, 2.512, .599, .089, .087], [s * .364, 2.633, .693, .074, .089],
    [s * .331, 2.729, .793, .061, .041]
  ], 7, { shape: scales });
  sweep('tide-gill-lip-' + s, 'body', steel, [
    [s * .331, 2.351, .507, .009], [s * .396, 2.492, .618, .037, .042],
    [s * .407, 2.583, .724, .027, .046], [s * .323, 2.724, .831, .017, .024]
  ], 7, { shape: scales });
}

// The nearer fin is banked towards the surface. The other cuts down
// below the hull, sharing the same shoulder pivot as the combat rig.
function fin({ sweep }, s) {
  const name = 'wing-' + s;
  if (s < 0) {
    sweep(name + '-foil-0', 'body', navy, [
      [-.071, 2.45, -.249, .18, .227], [-.168, 2.358, -.168, .143, .293],
      [-.366, 2.181, -.1, .121, .354], [-.568, 2.021, .016, .104, .31],
      [-.799, 1.937, .065, .069, .243], [-1.011, 1.89, .106, .058, .136],
      [-1.14, 1.868, .127, .017, .037]
    ], 9, { axis: up, shape: scales });
    sweep(name + '-foil-1', 'accent', blue, [
      [-.233, 2.369, -.147, .056, .091], [-.372, 2.212, .015, .068, .199],
      [-.539, 2.077, .103, .043, .199, steel], [-.71, 2.026, .191, .031, .152],
      [-1.106, 1.87, .171, .013, .029, pale]
    ], 7, { axis: up, shape: scales });
    sweep(name + '-foil-2', 'body', carbon, [
      [-.311, 2.24, -.25, .079, .092], [-.476, 2.091, -.173, .061, .128],
      [-.67, 1.997, -.071, .039, .114], [-.902, 1.941, -.003, .012, .038]
    ], 6, { axis: up });
    return;
  }
  sweep(name + '-foil-0', 'body', blue, [
    [.192, 2.375, -.198, .171, .262, carbon], [.425, 2.358, -.23, .257, .302],
    [.739, 2.445, -.29, .263, .226], [.999, 2.632, -.396, .209, .147, steel],
    [1.24, 2.933, -.487, .173, .092], [1.397, 3.284, -.55, .094, .066, pale],
    [1.481, 3.545, -.563, .008, .015]
  ], 9, { axis: up, shape: scales });
  sweep(name + '-foil-1', 'accent', steel, [
    [.543, 2.401, -.213, .113, .146], [.771, 2.621, -.286, .181, .159],
    [1.01, 2.891, -.324, .228, .126, blue], [1.147, 3.093, -.37, .196, .116],
    [1.277, 3.268, -.409, .091, .083, pale], [1.462, 3.523, -.556, .017, .014]
  ], 9, { axis: up, shape: scales });
  sweep(name + '-foil-2', 'body', navy, [
    [.568, 2.403, -.338, .041, .157], [.685, 2.512, -.243, .083, .138],
    [.801, 2.731, -.235, .084, .121], [.894, 3.039, -.317, .062, .067],
    [1.113, 3.226, -.433, .005]
  ], 7, { axis: up, shape: scales });
  // The turbine is offset from the tapered blade by the shell depth.
  const orbit = (x, y, d, ...r) => [.99 + x * .791 + y * .606, 2.887 - x * .606 + y * .791, -.328 + d - .164 * y, ...r];
  sweep(name + '-intake', 'dark', carbon, [
    orbit(0, -.338, .121, .036, .064), orbit(0, -.152, .137, .152, .069),
    orbit(0, 0, .145, .181, .057), orbit(0, .206, .142, .142, .056),
    orbit(0, .336, .111, .049, .029)
  ], 8, { shape: scales });
  const rim = [];
  for (let i = 0; i <= 14; i++) {
    const a = i * PI / 7;
    rim.push(orbit(.078 * cos(a), .148 * sin(a), .201, .016, .017, i > 5 ? cyan : '#209b9e'));
  }
  sweep(name + '-intake-lamp', 'eye', cyan, rim, 5, { axis: [0, 0, 1], cap: false });
}

// The supplied crop also contains a small, dim silhouette beyond the
// open mouth. This is part of the gallery model only, with no own light,
// identifier or action. Leave it out of the street face-off.
function background({ sweep, stud }) {
  const face = '#264158', far = '#427388';
  sweep('tide-distance-profile', 'dark', face, [
    [-.679, 1.638, .083, .024, .053], [-.973, 1.65, .267, .083, .107],
    [-1.176, 1.607, .424, .147, .12], [-1.311, 1.569, .566, .127, .131],
    [-1.401, 1.555, .629, .073, .101], [-1.562, 1.508, .816, .003]
  ], 7, { axis: up, shape: (p, a) => sin(a) > .492 ? far : face });
  stud('tide-distance-orbit', 'dark', far, [-1.353, 1.582, .681], [.045, .051, .041]);
  stud('tide-distance-eye', 'dark', carbon, [-1.343, 1.583, .707], [.025, .03, .019]);
  sweep('tide-distance-dorsal', 'dark', face, [
    [-1.169, 1.665, .417, .132, .036], [-1.144, 1.759, .386, .084, .027],
    [-1.049, 1.832, .267, .003]
  ], 5);
  sweep('tide-distance-beak', 'dark', face, [
    [-1.356, 1.502, .618, .064], [-1.419, 1.439, .689, .027],
    [-1.506, 1.358, .748, .003]
  ], 5);
  for (const s of sides) {
    sweep('tide-distance-fin-' + s, 'dark', far, [
      [-.809, 1.643, .164, .068, .031], [-.738, 1.64 + .056 * s, .098, .066, .025],
      [-.612, 1.645 + .156 * s, .029, .004]
    ], 5);
  }
}
