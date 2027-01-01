import { between, frame, sculptor, soften, up } from './HologramSculpt.js';

const { sin, cos, PI, max } = Math;
const sides = [-1, 1];
const violet = '#713886', iris = '#483171', plum = '#2c123f', indigo = '#32316f';
const night = '#120e25', lilac = '#9b74c8', rose = '#dfa5e5', satin = '#f9dafe';
const skin = '#d7b896', cheek = '#ae7156', shadow = '#60333e', ink = '#110d20';
const jade = '#178866', emerald = '#07524d', mint = '#84f9d9';

export function buildMage(build) {
  const shape = sculptor(build);
  const localHead = sculptor(build, frame([-.556, 2.839, .188], [.213, .089, -.211]));
  seal(shape);
  face(localHead);
  visor(localHead);
  hat(shape);
  trunk(shape);
  for (const s of sides) {
    leg(shape, s);
    arm(shape, s);
  }
  fist(shape);
  palm(sculptor(build, frame([-.194, 3.579, .461], [.062, -.107, -.106])));
  staff(build, shape);
}

// The old seal, inscription by inscription. A turned edge and curved strokes
// use the same unlit batch as the eyes, and leave the centre open in a duel.
function seal({ surface }) {
  const glow = '#f4f279', x0 = -.053, y0 = 1.972, z0 = -.742;
  const rings = [
    [1.454, -.02, '#145649'], [1.466, .018, glow], [1.528, .019, '#faf89c'],
    [1.54, .006, '#092d18'], [1.863, .006, '#0f381e'],
    [1.871, .019, glow], [1.922, .018, glow], [1.935, -.02, '#175951']
  ];
  surface('casting-circle-double-rim', 'eye', glow, 94, rings.length - 1, (u, v, col, row) => {
    const [r, z, tint] = rings[row], a = u * 2 * PI;
    return [x0 + r * cos(a), y0 + r * sin(a), z0 + z, tint];
  });
  for (let i = 0; i < 36; i++) {
    const glyph = (key, bend, width, n) => surface(`casting-inscription-${i}-${key}`, 'eye', glow, n, 1, (u, v) => {
      const [x, dy, orientation] = bend(u), h = (2 * v - 1) * width * (.76 + .24 * sin(PI * u));
      const a = i * PI / 18 + 1.171 * (x + h * cos(orientation)) / 1.697;
      const r = 1.697 + 1.19 * (dy + h * sin(orientation));
      return [x0 + r * sin(a), y0 + r * cos(a), z0 + .024 + .003 * cos(u * PI), 1];
    });
    const turn = i % 2 ? 1 : -1;
    const stem = i % 3 ? -.054 : -.009;
    glyph('bar', u => [stem + turn * .022 * sin(u * PI), .095 - .177 * u, 0], .021, 4);
    glyph('cap', u => [stem - .041 + (i % 5 ? .139 : .072) * u,
      .067 + (i % 3 ? -.022 : .022) * cos(4 * u), 1.55], .018, 4);
    glyph('foot', u => [stem + turn * u * .066, -.071 - .014 * turn * u, 1.55], .017, 2);
    glyph('hook', u => {
      const a = u * (i % 5 ? 4.132 : 6.181) + .43;
      return [.059 + cos(a) * .032, -.026 + sin(a) * .038, a];
    }, .017, 8);
  }
}

function face({ sweep, stack, stud, surface }) {
  // A single continuous chin, cheek and temple surface. The two eyes follow
  // its cross section and stay inside the cutout in the visor at any angle.
  stack('mage-face', 'body', skin, [
    [0, -.265, .111, .032, .046, cheek], [0, -.23, .097, .086, .088],
    [0, -.156, .044, .156, .156], [0, -.084, .011, .199, .188],
    [0, -.031, .005, .209, .199], [0, .027, .001, .214, .196],
    [0, .092, .007, .218, .192], [0, .168, .007, .222, .177, .46],
    [0, .253, -.012, .194, .13, .52]
  ], 20, (p, a, i) => {
    if (i < 4) p.y += .037 * sin(a) ** 2;
    p.z += .063 * sin(a) ** 2 * max(0, cos(a));
    return cos(a) < -.051 ? .52 : 1;
  });
  stack('mage-nose', 'body', skin, [
    [0, -.095, .196, .016, .008, shadow], [0, -.083, .208, .031, .03, cheek],
    [0, -.059, .226, .027, .034], [0, .006, .199, .022, .027],
    [0, .047, .186, .024, .012, .77]
  ], 9, (p, a, i) => {
    if (i === 2) p.y -= .012 * cos(a);
    return p.x > .007 ? .83 : 1;
  });
  sweep('mage-mouth', 'dark', shadow, [
    [-.061, -.142, .196, .002], [-.029, -.136, .202, .006],
    [.006, -.134, .206, .007], [.036, -.137, .2, .005], [.062, -.144, .191, .002]
  ], 6, { axis: up });
  sweep('mage-lower-lip', 'body', '#e3b295', [
    [-.023, -.154, .199, .002], [.003, -.156, .201, .007], [.027, -.153, .196, .002]
  ], 6, { axis: up });
  sweep('mage-chin-crease', 'dark', cheek, [
    [-.021, -.169, .195, .003], [.001, -.171, .196, .004], [.024, -.169, .194, .002]
  ], 5, { axis: up });
  for (const s of sides) {
    const eye = (t, h, z) => {
      const x = .031 + .147 * t;
      return [s * x, .032 + .036 * t + h, .203 + z - 1.006 * x * x - 11.6 * x ** 4];
    };
    surface('mage-sclera-' + s, 'eye', '#f1fafa', 10, 4, (u, v) => {
      const arc = sin(PI * (.024 + .941 * u)) ** .73;
      return [...eye(u, (.061 * v - .029) * arc, .007 * sin(v * PI)), 1.032 - .281 * v ** 3];
    });
    for (const outer of [true, false]) {
      const size = outer ? 1 : .543;
      surface((outer ? 'eye-' : 'eye-pupil-') + s, 'eye', outer ? '#2fbcca' : '#0e172a', 8, 4, (u, v) => {
        const t = .426 - .057 * s + .201 * (2 * u - 1) * size;
        return [...eye(t, (2 * v - .968) * .029 * size * sin(PI * (.036 + .935 * u)) ** .634,
          outer ? .012 : .014), 1.231 - .988 * v];
      });
    }
    stud('mage-catchlight-' + s, 'eye', '#f5ffff', eye(.38, .011, .016), [.007, .009, .004], 6);
    sweep('mage-curved-upper-eyelid-' + s, 'dark', ink, [
      [...eye(-.051, -.009, .013), .003], [...eye(.192, .019, .011), .008],
      [...eye(.481, .034, .012), .012], [...eye(.771, .031, .011), .012],
      [...eye(1, .014, .009), .009], [...eye(1.142, .019, .008), .002]
    ], 6, { axis: up });
    sweep('mage-fine-lower-lid-' + s, 'dark', ink, [
      [...eye(.196, -.019, .007), .003], [...eye(.524, -.029, .008), .006],
      [...eye(.854, -.019, .009), .004], [...eye(.989, .011, .012), .005]
    ], 6, { axis: up });
    sweep('mage-adult-slanted-brow-' + s, 'dark', night, [
      [...eye(-.083, .002, .013), .003], [...eye(.273, .048, .014), .011],
      [...eye(.772, .064, .016), .014], [...eye(1.137, .07, .017), .004]
    ], 6, { axis: up });
    sweep('mage-flared-cheek-' + s, 'dark', cheek, [
      [s * .163, .01, .172, .002], [s * .136, -.013, .188, .005],
      [s * .109, -.024, .196, .002]
    ], 5, { axis: up });
  }
}

function visor({ sweep, stack }) {
  stack('mage-helmet-liner', 'dark', night, [
    [0, -.263, -.084, .142, .097], [0, -.123, -.095, .243, .167],
    [0, .023, -.087, .245, .214], [0, .21, -.028, .231, .226]
  ], 12);
  for (const s of sides) {
    sweep('helmet-cheekguard-' + s, 'body', indigo, [
      [s * .139, -.261, -.031, .071, .109, .51], [s * .193, -.217, -.021, .072, .186],
      [s * .221, -.118, .005, .061, .197, 1.5], [s * .227, .036, .005, .052, .178],
      [s * .203, .133, 0, .06, .163, .49]
    ], 9, { fixed: up, shape: (p, a) => .74 + .666 * sin(a * 2) ** 4 });
    sweep('helmet-angular-violet-edging-' + s, 'accent', lilac, [
      [s * .07, -.242, .132, .011], [s * .176, -.173, .183, .022],
      [s * .206, -.117, .201, .021], [s * .208, .041, .161, .017],
      [s * .192, .117, .141, .012]
    ], 7);
  }
  stack('mage-helmet-overhang', 'body', iris, [
    [0, .041, .008, .238, .237, night], [0, .067, .015, .281, .261, indigo],
    [0, .084, .022, .287, .263, lilac], [0, .111, .013, .294, .26],
    [0, .271, -.011, .289, .262, 1.4], [0, .399, -.038, .253, .226, .63]
  ], 24, (p, a, i) => {
    p.y += .108 * sin(a) ** 2 * (1 - i * .203);
    return .94 + .87 * cos(2 * a + .414) ** 6;
  });
  sweep('mage-visor-rim', 'accent', lilac, [
    [-.272, .179, .041, .007], [-.218, .134, .186, .017],
    [-.133, .092, .251, .018], [0, .068, .282, .013],
    [.133, .092, .251, .018], [.218, .134, .186, .017], [.272, .179, .041, .007]
  ], 7, { axis: up });
}

function hat({ sweep, surface }) {
  // The pointed crown grows out of the brow, changing direction before it
  // tapers. Each raised rim follows the same cross-section as the crown.
  const path = soften([
    [-.547, 2.993, .166, .268, .253, indigo], [-.587, 3.125, .139, .329, .297, violet],
    [-.55, 3.354, .048, .331, .293, 1.21], [-.458, 3.537, -.023, .288, .246],
    [-.227, 3.671, -.108, .211, .206, 1.38], [.039, 3.768, -.152, .137, .146],
    [.278, 3.84, -.159, .079, .083, 1.26], [.524, 3.906, -.148, .004, .005, satin]
  ]);
  const rim = new Map([[3, []], [7, []], [10, []]]);
  sweep('pointed-hat', 'body', violet, path, 18, { shape: (p, a, i) => {
    const ring = rim.get(i);
    if (ring) ring.push([p.x, p.y, p.z, i === 10 ? .016 : .024, i === 10 ? .018 : .025, 1 + .21 * cos(a)]);
    return .69 + 1.46 * cos(2 * a + .93) ** 6 + .25 * cos(a);
  } });
  for (const [i, points] of rim) {
    sweep('hat-gilding-' + i, 'accent', rose, points.concat([points[0]]), 7, { cap: false });
  }
  const ridge = [
    [-.741, 2.677, .162, -.542, 2.401, .301],
    [-.959, 2.799, .084, -.844, 2.55, .307],
    [-1.135, 2.938, -.058, -1.032, 2.745, .186],
    [-1.14, 3.054, -.121, -1.008, 2.945, .223],
    [-1.05, 3.294, -.092, -.952, 3.147, .169],
    [-.881, 3.627, -.035, -.778, 3.484, .197],
    [-.629, 3.959, -.006, -.624, 3.96, .011]
  ];
  // The shield-shaped side of the hat folds out behind the tall spine.
  surface('mage-tall-helmet-spine', 'body', indigo, 6, 6, (u, v, j, i) => {
    const [x, y, z, endX, endY, endZ] = ridge[i];
    return [
      x + u * (endX - x) - .081 * sin(PI * u) * (1 - v),
      y + u * (endY - y), z + u * (endZ - z),
      j === 0 || j === 6 ? .57 : .49 + 3.11 * sin(PI * u) ** 8
    ];
  });
  sweep('mage-tall-spine-band', 'accent', rose,
    ridge.map(([,,, x, y, z], i) => [x, y, z, i === 6 ? .006 : .016]), 8);
  sweep('mage-tall-spine-shadow', 'dark', night,
    ridge.map(([x, y, z], i) => [x, y, z, i === 6 ? .006 : .031]), 6);
  surface('mage-crown-side-flange', 'body', indigo, 6, 6, (u, v, j, i) => {
    const [,,, x, y, z] = ridge[i];
    return [
      x + (.143 + .163 * sin(v * PI)) * u, y + .064 * u * cos(PI * v), z - .224 * u,
      .354 + 2.058 * cos(PI * u) ** 8
    ];
  });
}

function trunk({ sweep, stack }) {
  stack('mage-neck', 'dark', night, [
    [-.384, 2.281, .012, .178, .194], [-.419, 2.504, .023, .202, .184],
    [-.496, 2.741, .093, .176, .158]
  ], 10);
  stack('mage-torso', 'body', indigo, [
    [-.214, 1.414, .034, .341, .262, night], [-.202, 1.642, .046, .312, .214, .51],
    [-.245, 1.779, .021, .257, .216], [-.289, 1.978, .01, .303, .249, 1.64],
    [-.366, 2.199, .001, .39, .313, .83], [-.391, 2.314, .016, .42, .302],
    [-.428, 2.441, .009, .338, .257, .64], [-.451, 2.507, .004, .194, .194, night]
  ], 16, (p, a) => .77 + .71 * cos(3 * a) ** 6);
  for (const s of sides) {
    sweep('mage-angular-breastplate-' + s, 'body', indigo, [
      [-.188, 1.317, .267, .014, .017, night], [-.208 + s * .086, 1.476, .258, .123, .07, .79],
      [-.231 + s * .144, 1.768, .211, .16, .076, 1.47], [-.302 + s * .18, 2.01, .196, .178, .118, 1.52],
      [-.358 + s * .176, 2.198, .218, .227, .09], [-.386 + s * .164, 2.35, .199, .241, .103],
      [-.415 + s * .248, 2.51, .117, .143, .136, .67]
    ], 9, { fixed: up, shape: (p, a) => {
      p.z -= .088 * s * sin(a);
      return .82 + 2.067 * sin(a - .316) ** 8;
    } });
    sweep('mage-breastplate-curved-trim-' + s, 'dark', night, [
      [-.236, 1.728, .31, .024], [-.31 + s * .197, 1.995, .297, .019],
      [-.385 + s * .227, 2.23, .332, .011]
    ], 6);
  }
  const collar = [
    [-.91, 2.653, .039, .017], [-.802, 2.551, .211, .026], [-.682, 2.503, .349, .026],
    [-.552, 2.459, .388, .028], [-.381, 2.427, .365, .032], [-.258, 2.417, .353, .027],
    [-.171, 2.646, .327, .029], [-.134, 2.847, .245, .019]
  ];
  sweep('mage-collar', 'accent', rose, collar, 8, { axis: up });
  sweep('mage-collar-lining', 'body', indigo,
    collar.map(([x, y, z], i) => [x + .036, y - .06, z - .086, i < 6 ? .091 : .054, .104]),
    9, { axis: up, shape: (p, a) => .51 + 1.519 * sin(3 * a) ** 8 });
  stack('layered-robe', 'body', violet, [
    [-.177, .904, -.084, .103, .144, plum], [-.183, .987, -.034, .251, .261],
    [-.196, 1.182, -.036, .343, .31, 1.41], [-.227, 1.381, -.007, .329, .304],
    [-.196, 1.559, .041, .313, .26, .64], [-.182, 1.722, .064, .212, .205, night]
  ], 14, (p, a) => .71 + .74 * cos(3 * a) ** 4);
  sweep('mage-long-rear-split-armor-tail--1', 'body', indigo, [
    [-.209, 1.693, -.174, .091, .124, .78], [-.274, 1.373, -.311, .166, .097],
    [-.186, .99, -.472, .196, .072, 1.749], [-.237, .648, -.507, .168, .061],
    [-.33, .372, -.487, .199, .067], [-.67, .146, -.449, .014, .013, .54]
  ], 10, { shape: (p, a) => .71 + 1.51 * sin(2 * a) ** 8 });
  sweep('mage-long-rear-split-armor-tail-1', 'body', indigo, [
    [.039, 1.568, -.219, .088, .078], [.204, 1.219, -.349, .177, .104],
    [.294, .83, -.494, .174, .061], [.224, .51, -.521, .193, .081, 1.64],
    [.113, .231, -.582, .187, .044], [.071, .076, -.573, .018, .013, .59]
  ], 10, { shape: (p, a) => .68 + 1.766 * cos(3 * a) ** 8 });
}

function leg({ sweep, surface }, s) {
  const near = s > 0;
  const hip = near ? [-.219, 1.203, .071] : [-.163, 1.121, -.172];
  const knee = near ? [.721, 1.075, .674] : [1.368, .236, -.011];
  const ankle = near ? [-.683, .566, .705] : [.084, .402, .287];
  const toe = near ? [-1.01, .219, .449] : [-.214, .084, .094];
  const boot = between(ankle, toe);
  // The knees are tightly folded. The thighs travel behind the greaves,
  // then roll forward under the raised roundels at either knee.
  const thigh = (t, ...args) => {
    const row = between(hip, knee)(t, ...args), curve = sin(PI * max(0, t));
    row[1] += curve * (near ? .097 : .084);
    row[2] -= curve * (near ? .123 : .157);
    return row;
  };
  const shin = (t, ...args) => {
    const row = between(knee, ankle)(t, ...args);
    row[2] += sin(PI * max(0, t)) * (near ? .121 : .161);
    return row;
  };
  sweep('mage-thigh-' + s, 'body', violet, soften([
    thigh(-.061, .166, .157, plum), thigh(.043, .237, .208, .61),
    thigh(.325, near ? .287 : .226, near ? .269 : .171, 1.46), thigh(.551, .244, .184),
    thigh(.738, .204, .147, 1.36), thigh(.899, .152, .113), thigh(.982, .121, .106, .51)
  ]), 14, { axis: up, shape: (p, a) => .766 + 1.931 * cos(a * 2 - .601) ** 6 });
  const radius = t => (near ? .178 : .144) + .035 * cos(PI * t * 1.65) - .054 * t;
  const plates = [.208, .433, .634, .823];
  const path = [shin(-.023, .177, .164, plum)];
  for (const t of plates) {
    const r = radius(t);
    path.push(shin(t - .062, r - .01, r - .017, .72), shin(t - .014, r, r, 1.41),
      shin(t + .042, r - .017, r - .011, .53));
  }
  path.push(shin(.961, .132, .106), shin(1.09, .088, .071, plum));
  sweep('mage-shin-' + s, 'body', violet, path, 12, {
    axis: up, shape: (p, a) => .66 + 1.72 * sin(a * 2 + .75) ** 6
  });
  for (let i = 0; i < plates.length; i++) {
    const t = plates[i], name = i === 3 ? 'mage-boot-band-' + s : `mage-shin-inlay-${s}-${i}`;
    const r = radius(t) + .008;
    sweep(name, 'accent', rose, [
      shin(t - .044, r * .821, r * .847, .61), shin(t - .022, r, r, 1.071),
      shin(t + .004, r, r, 1.238), shin(t + .021, r * .856, r * .858, .64)
    ], 12, { axis: up });
  }
  const knob = near ? .247 : .166;
  const [kx, ky, kz] = knee;
  sweep('mage-round-knee-' + s, 'body', violet, [
    [kx, ky, kz - .153, .119], [kx, ky, kz + .037, knob * 1.13],
    [kx, ky, kz + .144, knob, knob, 1.363], [kx, ky, kz + .207, knob * .807, knob * .809, .72],
    [kx, ky, kz + .229, knob * .322, knob * .322, .418]
  ], 16);
  const spiral = [];
  for (let i = 0; i <= 33; i++) {
    const angle = -.136 - i * .319, t = i / 33;
    const r = .037 + t * (knob - .041);
    spiral.push([kx + r * cos(angle), ky + r * sin(angle), kz + .247 - .059 * t * t,
      .018 + .016 * sin(PI * t), .016 + .017 * sin(PI * t), .97 + .41 * sin(PI * t)]);
  }
  sweep('robe-spiral-' + s, 'accent', rose, spiral, 7, { axis: [0, 0, 1] });
  sweep('mage-pointed-boot-' + s, 'body', violet, soften([
    boot(-.199, .064, .067, plum), boot(.016, .133, .107),
    boot(.343, .151, .158, 1.32), boot(.761, .081, .079), boot(1, .011, .009, .36)
  ]), 10, { shape: (p, a, i) => {
    p.y -= .019 * sin(PI * i / 8);
    return .78 + 1.244 * sin(a - .28) ** 8;
  } });
  if (near) {
    const ridge = [
      [.017, 1.575, .365], [.216, 1.558, .534], [.423, 1.546, .711],
      [.681, 1.533, .868], [.824, 1.493, .94], [.913, 1.416, .963],
      [.984, 1.269, .969], [1.107, .89, .946], [1.204, .581, .914],
      [1.175, .49, .897], [1.104, .408, .88], [.973, .234, .809], [.862, .093, .727]
    ];
    const outside = [
      [-.042, 1.597, .153], [.243, 1.61, .184], [.529, 1.642, .253],
      [.893, 1.621, .29], [1.042, 1.602, .312], [1.158, 1.52, .336],
      [1.239, 1.38, .334], [1.406, .946, .337], [1.564, .521, .357],
      [1.623, .33, .408], [1.519, .349, .482], [1.171, .271, .587], [.874, .082, .701]
    ];
    const inside = [
      [-.041, 1.418, .313], [.213, 1.422, .44], [.416, 1.392, .617],
      [.707, 1.356, .791], [.788, 1.327, .843], [.841, 1.291, .899],
      [.908, 1.193, .939], [.984, .824, .861], [1.093, .522, .791],
      [1.071, .459, .765], [1.003, .343, .739], [.922, .214, .693], [.863, .075, .699]
    ];
    // Both sides of the navy over-robe share the same raised central ridge.
    // Keep this knee guard one folded shell, even in a lateral view.
    const connect = (name, a, b, depth, shade) => surface(name, 'body', indigo, 9, ridge.length - 1,
      (u, v, j, i) => {
        const [x, y, z] = between(a[i], b[i])(u);
        const h = depth * sin(PI * u) * sin(PI * (.093 + .884 * v));
        return [x + h * v, y + h * (1 - v), z + h, shade(u, v)];
      });
    connect('layered-skirt-plate-' + s, ridge, outside, .103, u => .59 + 3.08 * (1 - u) ** 5);
    connect('mage-overlapping-knee-flap', inside, ridge, .019, u => .66 + 2.927 * u ** 5);
    connect('mage-hem-lining', outside, inside, -.017, u => .374 + .142 * cos(4 * u));
    sweep('mage-flared-robe-edging-' + s, 'body', '#6f68a0', ridge.map((p, i) =>
      [...p, .002 + .023 * sin(PI * i / (ridge.length - 1))]), 8, { axis: up });
    const hem = [
      [.286, 1.848, .334, .009], [.151, 1.784, .476, .032], [.127, 1.683, .559, .046],
      [.115, 1.49, .671, .041], [.222, 1.557, .716, .029], [.519, 1.733, .808, .018]
    ];
    sweep('robe-hem', 'accent', rose, hem, 9);
    surface('robe-fold', 'body', indigo, 7, 5, (u, v, j, i) => {
      const [x, y, z] = between(hem[i], [.197, 1.73, .358])(u * .968);
      return [x, y + .091 * sin(PI * u), z, .791 + .671 * sin(u * PI) ** 4];
    });
    surface('robe-waist-fold', 'body', violet, 7, 5, (u, v, j, i) => {
      const [x, y, z] = between(hem[i], [.062, 1.557, .259])(u * .967);
      return [x, y, z, .117 + .932 * cos(u * PI) ** 4];
    });
  }
}

function arm({ sweep, stack }, s) {
  const casts = s === 1;
  const shoulder = casts ? [-.897, 2.412, .002] : [-.042, 2.409, .006];
  const elbow = casts ? [-.953, 2.259, .659] : [.154, 2.994, .241];
  const wrist = casts ? [-.096, 2.241, .766] : [-.209, 3.369, .411];
  const palm = casts ? [.037, 2.172, .831] : [-.209, 3.471, .463];
  const upper = between(shoulder, elbow), fore = between(elbow, wrist);
  const glove = 'mage-glove-' + s;
  sweep('mage-arm-' + s, 'body', violet, soften([
    upper(-.176, .118, .116, plum), upper(.032, .194, .203, .89),
    upper(.29, .217, .21, 1.19), upper(.601, .183, .186), upper(.864, .152, .169, .67),
    upper(1.038, .103, .096, plum)
  ]), 11, { shape: (p, a) => .61 + 1.746 * cos(2 * a + .891) ** 6 });
  stack(glove + '-elbow', 'body', violet, [
    [elbow[0], elbow[1] - .168, elbow[2], .062, .068, plum],
    [elbow[0], elbow[1] - .121, elbow[2], .146, .132],
    [...elbow, .186, .188, 1.163],
    [elbow[0], elbow[1] + .117, elbow[2], .143, .119],
    [elbow[0], elbow[1] + .161, elbow[2], .064, .053, plum]
  ], 12);
  sweep(glove, 'body', violet, [
    fore(-.173, .084, .088, .52), fore(-.083, .179, .164),
    fore(.08, .206, .196, 1.31), fore(.277, .198, .18), fore(.422, .186, .161, .69),
    fore(.475, .209, .193), fore(.623, .191, .179, 1.19), fore(.883, .148, .147),
    fore(.941, .151, .158, .57), fore(1, .133, .143), fore(1.019, .089, .08, .418)
  ], 14, { axis: up, shape: (p, a) => .793 + 1.322 * sin(a * 2 + .676) ** 8 });
  for (const [label, t, r] of [['-spiral-trim', .966, .163], ['-flared-gauntlet', .476, .211], ['-band', .02, .212]]) {
    sweep(glove + label, 'accent', rose, [
      fore(t - .037, r * .786, r * .742, .51), fore(t - .024, r, r, .84),
      fore(t + .002, r + .012, r + .012, 1.43), fore(t + .026, r, r),
      fore(t + .039, r * .781, r * .741, .49)
    ], 12, { axis: up });
  }
  sweep(glove + '-wrist', 'body', skin, [
    fore(.873, .088), fore(.979, .104), fore(1.036, .107), [...palm, casts ? .067 : .093, casts ? .058 : .084]
  ], 10, { axis: up });
  if (casts) {
    sweep(glove + '-cupped-opening', 'body', violet, [
      fore(.783, .124, .127, .714), fore(.91, .158, .157, 1.358),
      fore(1.004, .164, .148), fore(1.031, .141, .131, rose), fore(1.056, .114, .118, .671)
    ], 14, { axis: up, shape: (p, a, i) => {
      p.x += i * .051 * max(0, sin(a)) ** 2;
      return .84 + 1.058 * cos(3 * a) ** 6;
    } });
  }
  if (casts) {
    stack('pauldron-' + s, 'body', violet, [
      [-.901, 2.112, .091, .164, .251, .51], [-.936, 2.223, .089, .249, .29, .71],
      [-.972, 2.346, .076, .328, .326, .87], [-.96, 2.513, .041, .309, .337, 1.14],
      [-.924, 2.636, .003, .26, .31, .931], [-.89, 2.768, .007, .112, .158, .42]
    ], 14, (p, a, i) => {
      p.y += .093 * sin(a) * (1 - i * .219);
      return .64 + 2.211 * sin(2 * a - .345) ** 6;
    });
    const rim = [
      [-.488, 2.39, .313, .021], [-.653, 2.485, .321, .025],
      [-.804, 2.567, .369, .032], [-.971, 2.556, .369, .036],
      [-1.078, 2.561, .339, .039], [-1.193, 2.508, .267, .034],
      [-1.284, 2.415, .069, .022]
    ];
    sweep('pauldron-trim-' + s, 'accent', rose, soften(rim), 7, { axis: up });
    sweep('pauldron-' + s + '-high-flared-armored-shell', 'body', violet, soften([
      [-.493, 2.411, .249, .03, .04, plum], [-.683, 2.529, .257, .131, .159],
      [-.902, 2.619, .203, .159, .177, 1.618], [-1.09, 2.617, .111, .133, .143],
      [-1.216, 2.514, .041, .033, .045, .67]
    ]), 10, { axis: up, shape: (p, a) => .74 + 1.451 * sin(3 * a) ** 6 });
    sweep('pauldron-' + s + '-swept-upper-rose-rim', 'accent', rose, soften([
      [-.681, 2.458, .347, .013], [-.906, 2.342, .399, .027],
      [-1.063, 2.186, .367, .036], [-1.136, 2.12, .319, .025],
      [-1.228, 2.222, .243, .029], [-1.287, 2.396, .076, .022]
    ]), 8, { axis: up });
  } else {
    stack('pauldron-' + s, 'body', indigo, [
      [-.181, 2.217, .011, .176, .194], [-.076, 2.328, .012, .249, .231, .66],
      [.016, 2.573, .061, .201, .183, 1.34], [.103, 2.729, .087, .122, .131, .54]
    ], 10, (p, a) => .61 + 1.467 * cos(3 * a) ** 8);
    const trim = [
      [-.279, 2.318, .213, .021], [-.111, 2.292, .239, .026], [.047, 2.239, .219, .024],
      [.117, 2.204, .193, .023], [.161, 2.324, .16, .025], [.227, 2.489, .097, .019]
    ];
    sweep('pauldron-trim-' + s, 'accent', rose, trim, 7, { axis: up });
    sweep('pauldron-' + s + '-underfold', 'body', indigo, trim.map(([x, y, z]) =>
      [x - .018, y + .047, z - .063, .113, .089]), 9, { axis: up });
  }
}

function fist({ sweep, stack }) {
  // A hollow fist around the staff. Sweep the knuckles together above it,
  // then wrap each phalanx from the near side all the way underneath.
  stack('mage-hand-1', 'body', skin, [
    [.087, 1.921, .867, .122, .056, .66],
    [.109, 2.014, .868, .141, .066], [.113, 2.099, .871, .144, .07],
    [.082, 2.184, .922, .157, .092], [.074, 2.241, .935, .121, .061, .92]
  ], 12, (p, a) => { p.y += .053 * sin(a); });
  for (let i = 0; i < 4; i++) {
    const x = .255 - i * .097;
    const r = .06 - .0032 * i, y = 2.057 + x * .057;
    sweep('mage-hand-1-sculpted-finger-' + i, 'body', skin, soften([
      [x - .031, y + .16, .929, r * .817, r * .801, .71],
      [x, y + .192 - .029 * i, .963, r, r * 1.179],
      [x - .004, y + .13 - .018 * i, 1.014 - .003 * i, r * 1.087, r],
      [x - .012, y + .016, 1.043, r, r],
      [x + .011, y - .09, 1.024, r * .939, r],
      [x + .006, y - .11, .965, r * .861, r * .846, .874],
      [x, y - .069, .906, r * .671, r * .641, .59]
    ]), 10);
    sweep('mage-hand-1-skin-crease-' + i, 'dark', cheek, [
      [x - .041, y + .026, 1.031 + r, .002], [x - .009, y + .029, 1.043 + r, .003],
      [x + .023, y + .028, 1.033 + r, .002]
    ], 5, { axis: up });
  }
  sweep('mage-hand-1-thumb', 'body', skin, soften([
    [.164, 2.199, .898, .071, .061, .78], [.251, 2.191, .877, .077, .057],
    [.316, 2.141, .896, .052, .048], [.344, 2.101, .917, .039, .041, .86],
    [.359, 2.077, .939, .024, .031, .69]
  ]), 9, { axis: up });
}

function palm({ stack, sweep }) {
  stack('mage-hand--1', 'body', skin, [
    [0, -.171, -.009, .062, .044, cheek], [-.011, -.116, .003, .13, .057],
    [0, -.034, 0, .151, .071], [.014, .036, -.011, .146, .063],
    [.016, .073, -.024, .142, .037, .913]
  ], 12, (p, a) => {
    p.z += .039 * sin(a) ** 2;
    p.y += .021 * sin(a);
  });
  for (let i = 0; i < 4; i++) {
    const x = .127 - i * .071, dx = .137 - i * .079;
    const h = [.304, .322, .286, .219][i], r = [.033, .037, .034, .028][i];
    sweep('mage-hand--1-sculpted-finger-' + i, 'body', skin, soften([
      [x, .011, -.012, r * 1.179, .038, .82], [x, .057, .002, r * 1.122, .044],
      [x + dx * .378, h * .512, -.009, r, r],
      [x + dx * .773, h * .822, .006, r * .84, r * .917],
      [x + dx, h - .017, .021, r * .772, r * .741], [x + dx, h, .023, .009, .011]
    ]), 7);
  }
  sweep('mage-hand--1-thumb', 'body', skin, soften([
    [-.073, -.079, .027, .067, .056, .78], [-.143, -.04, .023, .053, .048],
    [-.193, .027, .021, .04, .043], [-.239, .111, .029, .034, .031],
    [-.236, .159, .054, .009, .012]
  ]), 8, { axis: up });
  sweep('mage-hand--1-palm-fold', 'dark', cheek, [
    [-.117, .011, .055, .002], [-.051, .009, .061, .003],
    [.03, .027, .054, .003], [.117, .029, .049, .002]
  ], 5, { axis: up });
  sweep('mage-hand--1-thenar', 'body', skin, [
    [-.112, .012, .066, .021, .013], [-.099, -.038, .07, .047, .026, 1.148],
    [-.043, -.109, .053, .022, .019, .77]
  ], 8);
}

function staff({ rod }, { sweep, stud }) {
  const at = x => [x, 2.057 + .057 * x, .935];
  rod('staff', 'body', at(-1.492), at(.974), .033, .073, jade);
  sweep('staff-point', 'accent', jade, [
    [-1.949, 1.784, .935, .008], [-1.807, 1.891, .935, .037],
    [-1.632, 1.978, .935, .054], [-1.488, 1.998, .935, .048], [...at(-1.352), .028]
  ], 10, { axis: up, shape: (p, a) => 1.26 + .839 * sin(a) });
  for (const x of [-1.094, -.948, -.801, .541, .815]) {
    const r = x < 0 ? .057 : x > .76 ? .133 : .121;
    const band = (t, h, color) => [...at(x + t * r), h * r, h * r, color];
    sweep('staff-band-' + x, 'accent', mint, [
      band(-.744, .396, emerald), band(-.451, .901, jade), band(-.189, 1, mint),
      band(-.017, 1.022, '#bbffee'), band(.166, .989, '#48817c'), band(.376, .544, emerald)
    ], 12, { axis: up });
  }
  const crown = [
    [.74, .054, .057], [.943, .164, .119], [1.09, .191, .136], [1.281, .163, .114],
    [1.592, .111, .081], [1.846, .063, .043], [1.986, .009, .012]
  ];
  sweep('staff-crown', 'body', jade, crown.map(([x, v, d]) => [...at(x), v, d]), 12, {
    axis: up, shape: (p, a) => {
      p.y -= .064 * max(0, p.x - 1.12) ** 2;
      return .41 + .66 * sin(2 * a) ** 2;
    }
  });
  for (const s of sides) {
    const rim = [
      [.835, .021, 1.014, .017], [.926, .127, 1.038, .023],
      [1.093, .163, 1.007, .026], [1.299, .14, 1.012, .021],
      [1.618, .084, .986, .021], [1.893, .04, .958, .021], [1.984, 0, .942, .011]
    ];
    const line = rim.map(([x, dy, z, r]) => [x, at(x)[1] + s * dy - .065 * max(0, x - 1.113) ** 2, z, r]);
    sweep('staff-crown-border-' + s, 'eye', '#95ffe7', soften(line), 7, { axis: up, shape: (p, a) => .661 + .41 * sin(a) ** 2 });
    sweep('staff-crown-scroll-' + s, 'eye', '#50c7b7', [
      [1.066, 2.113 + s * .134, 1.037, .013], [1.264, 2.116 + s * .094, 1.051, .013],
      [1.567, 2.129 + s * .024, 1.011, .016], [1.653, 2.13, .996, .008]
    ], 7, { axis: up });
  }
  const mount = (name, batch, tint, z, r) => sweep(name, batch, tint, [
    [1.029, 2.11, z - .043, r * .845], [1.029, 2.11, z, r],
    [1.029, 2.11, z + .026, r * .87, r * .87, 1.412], [1.029, 2.11, z + .05, r * .456]
  ], 12, { axis: up, shape: (p, a) => .538 + .765 * sin(a + .689) ** 2 });
  mount('staff-crystal-rim', 'eye', mint, 1.067, .132);
  mount('staff-crystal-bezel', 'dark', night, 1.099, .121);
  mount('staff-crystal', 'body', '#bccd51', 1.147, .093);
  stud('staff-crystal-glint', 'eye', '#fbffe2', [1.002, 2.144, 1.197], [.031, .026, .014], 7);
}
