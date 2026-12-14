import { coastBuilders } from './HologramWildlifeCoast.js';
import { skyBuilders } from './HologramWildlifeSky.js';
import { mechaBuilders } from './HologramWildlifeMecha.js';
import { groveBuilders } from './HologramWildlifeGrove.js';
import { reefBuilders } from './HologramWildlifeReef.js';
import { landBuilders } from './HologramWildlifeLand.js';

// Closed volumes use the creature loft's parallel-transported rings. Moving
// appendages are attached to the same pivots as HologramPoseAnimation.
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const ink = '#20213d', ice = '#ebfaff', ivory = '#ffecd1', honey = '#ffc354';
const fern = '#529552', mint = '#bde477', jade = '#1b7057', red = '#d5454c';
const coal = '#393554', steel = '#c3daea', navy = '#334662';
const spectrum = ['#be4352', '#e88742', '#ffd752', '#6cc775', '#3ab8dc', '#4776cc', '#a26ec8'];
const around = (count, add) => {
  for (let i = 0; i < count; i++) add(i * 2 * PI / count, i);
};
const repeat = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
const unit = [1, 1, 1];

function palette(profile, { sphere, rod, ring, sculpt, plume, eye, box }) {
  function oval(id, tint, at, scale, detail = 1, batch = 'body') {
    sphere(id, batch, at, scale, detail, tint);
  }
  function bead(id, tint, at, size, batch = 'accent') {
    oval(id, tint, at, unit.map(v => v * size), 0, batch);
  }
  function twig(id, tint, a, b, r, end = r, batch = 'body') {
    rod(id, batch, a, b, r, end, tint);
  }
  function curve(id, tint, rows, tip = tint, axis = [1, 0, 0], radial = 8, batch = 'body') {
    sculpt(id, rows, tint, { tip, radial, axis }, batch);
  }
  function eyes(x, y, z, size = .117, iris = honey) {
    for (const s of sides) eye(s, x, y, z, size, iris);
  }
  function grin(x, y, z, dip = .049) {
    curve('smile', ink, [[-x, y, z, .013], [0, y - dip, z + .03, .021], [x, y, z, .013]], ink, [0, 1, 0], 6);
  }
  return { ...profile, oval, bead, twig, curve, eyes, grin, sculpt, plume, ring, box };
}

function stem({ curve, plume }, y, width = .095, bend = .125) {
  curve('stalk', jade, [[0, .17, 0, width * 1.9], [-bend, y * .4, 0, width],
    [bend * .24, y * .7, 0, width], [0, y, 0, width * 1.15]], fern);
  for (const s of sides) {
    const height = s > 0 ? .72 : .38;
    plume('leaf-' + s, [-bend, height, 0], [s * .62, height + .44, .17],
      [s * 1.23, height + .63, 0], .305, jade, mint);
    plume('root-' + s, [0, .24, 0], [s * .46, .32, -.13], [s * .97, .15, -.29], .14, fern, mint);
  }
}

function flowers(p) {
  const { anatomy: k, body, accent, plume, oval, curve, twig, bead, eyes } = p;
  const rose = k === 'wild-rose' || k === 'crystal-rose';
  const snap = k === 'trap' || k === 'carnivore';
  const y = k === 'lotus' ? 1.74 : snap ? 2.09 : 2.21;
  stem(p, y, k === 'carnivore' ? .17 : .097, k === 'orchid' ? -.32 : .17);
  if (snap) {
    const carnivore = k === 'carnivore';
    const width = carnivore ? .86 : .73;
    oval('calyx', jade, [0, y, -.17], [.64, .67, .4], 2);
    for (const s of sides) {
      const key = 'pincer-valve-' + s;
      oval(key, body, [s * width * .66, y, .073], [width * .53, .91, .4], 2);
      oval(key + '-lining', accent, [s * width * .58, y, .28], [width * .44, .79, .24], 1);
      repeat(9, i => {
        const a = -1.39 + i * .347;
        const x = s * (width * .53 - .203 * cos(a));
        const h = y + .79 * sin(a);
        twig(key + '-tooth-' + i, ivory, [x, h, .386], [x - s * .198, h - sin(a) * .06, .691], .072, .006);
      });
      for (const sign of sides) {
        const h = y + .29 * sign;
        plume(key + '-sepal-' + sign, [s * .41, h, -.13], [s * 1.04, h + sign * .26, -.24],
          [s * 1.34, h + sign * .67, -.27], .171, jade, mint);
      }
    }
    if (carnivore) {
      repeat(5, i => bead('crown-' + i, honey, [(i - 2) * .26, y + .81 - Math.abs(i - 2) * .012, .05], .115));
      curve('nectar', red, [[0, y - .21, -.04, .133], [0, y - .41, .664, .096], [.362, y - .26, .91, .035]]);
    } else {
      for (const s of sides) repeat(3, i => bead('lure-' + s + '-' + i, honey, [s * .57, y - .4 + i * .35, .519], .077));
    }
    return;
  }
  if (k === 'tulip') {
    // Six deep, cupped petals form a bell around a raised pollen cluster.
    oval('cup', red, [0, y + .092, 0], [.536, .529, .526], 2);
    around(6, (a, i) => {
      const at = (r, lift) => [sin(a) * r, y + lift, cos(a) * r];
      plume('petal-' + i, at(.08, -.376), at(.531, .196), at(.473, i % 2 ? .855 : .726),
        .313, body, i % 2 ? accent : '#ed8195');
      twig('filament-' + i, ivory, at(.116, .227), at(.191, .92), .021, .014);
      bead('anther-' + i, honey, at(.192, .936), .057);
    });
    for (const side of sides) plume('sepal-' + side, [0, y - .443, 0],
      [side * .379, y - .377, -.176], [side * .72, y + .096, -.193], .096, jade, mint);
    return;
  }
  // Outer and inner petals overlap in depth. Variation in petal axis
  // changes the cup of the flower as seen from the elevated duel camera.
  const [n, layers, radius, broad, rise, twist] = {
    'crystal-rose': [6, 4, 1.07, .386, .16, .64], 'wild-rose': [7, 4, 1.09, .46, .11, .87],
    sunflower: [17, 2, 1.14, .173, .05, .156],
    'rainbow-flower': [7, 1, 1.25, .407, .08, .025], lotus: [9, 3, 1.32, .32, .53, .03],
    orchid: [5, 1, 1.21, .49, .2, .23], camellia: [8, 3, 1.05, .371, .2, .47],
    'ember-flower': [11, 2, 1.06, .214, .16, -.41]
  }[k];
  repeat(layers, j => {
    const r = radius * (1 - .18 * j);
    around(n, (angle, i) => {
      const a = angle + j * PI / n;
      const point = (t, b, z) => [sin(a + b) * r * t, y + cos(a + b) * r * t * (1 - rise) + rise * r * t + .084 * j,
        z + j * .164 - rise * cos(a) * .6];
      const tint = k === 'rainbow-flower' ? spectrum[i] : j % 2 === 0 ? body : accent;
      plume('petal-' + j + '-' + i, [0, y, j * .109], point(.69, twist * .41, rose ? .34 : .06),
        point(1, twist, -.096), broad * (1 - .153 * j), tint,
        k === 'rainbow-flower' ? spectrum[(i + 1) % 7] : j % 2 ? body : accent, k === 'crystal-rose' ? 'accent' : 'body');
    });
  });
  const core = k === 'sunflower' ? .51 : k === 'rainbow-flower' ? .47 : .327;
  const center = y + rise * .37, depth = .18 + (layers - 1) * .155;
  oval('corolla', k === 'sunflower' ? '#7a4731' : rose ? body : honey,
    [0, center, depth - .1], [core, core, .28], 2);
  if (rose || k === 'camellia') {
    around(9, (a, i) => bead('anther-' + i, honey, [sin(a) * .19, center + cos(a) * .19, depth + .144], .047));
  } else eyes(core * .43, center + .05, depth + .13, core * .234, ice);
  if (k === 'sunflower') around(21, (a, i) => bead('seed-' + i, honey, [sin(a) * .409, center + cos(a) * .409, depth + .069], .038));
  if (k === 'orchid') for (const s of sides) {
    plume('orchid-lip-' + s, [0, y, .27], [s * .21, y - .248, .59], [s * .059, y - .538, .683], .18, body, red);
    twig('orchid-tusk-' + s, ivory, [s * .269, y, .45], [s * .242, y - .391, .614], .076, .009);
  }
  if (k === 'ember-flower') around(8, (a, i) => bead('ember-' + i, honey, [sin(a) * 1.17, y + cos(a) * 1.17, .1], .033, 'eye'));
}

function garden(p) {
  const { anatomy: k, body, accent, oval, bead, curve, twig, plume, eyes, grin } = p;
  if (k === 'flame-grass' || k === 'bamboo' || k === 'saguaro' || k === 'prickly-pear') {
    if (k === 'flame-grass') {
      repeat(15, i => {
        const x = (i - 7) * .16, h = 3.16 - Math.abs(x) * 1.5 + sin(i) * .25;
        const z = .22 * sin(i * 7);
        plume('fire-blade-' + i, [x * .38, .15, 0], [x * .91 - .16, h * .51, z], [x * 1.18 + .12, h, z - .17],
          .162, i % 2 ? red : body, accent);
      });
      oval('spark', body, [0, 1.19, .12], [.512, .676, .29], 2);
      eyes(.187, 1.28, .387);
    } else if (k === 'bamboo') {
      repeat(5, i => {
        const y = .22 + i * .532;
        twig('culm-' + i, body, [0, y, 0], [0, y + .552, 0], .376 - .041 * i, .321 - .032 * i);
        twig('node-' + i, accent, [0, y, 0], [0, y + .077, 0], .406 - .041 * i);
        const s = i % 2 ? -1 : 1;
        plume('shoot-' + i, [0, y + .07, 0], [s * .69, y + .29, -.13], [s * (1.37 - i * .11), y + .76, -.26], .165, jade, mint);
      });
      eyes(.146, 1.67, .216, .093);
    } else {
      const pads = k === 'prickly-pear';
      oval('cactus', body, [0, 1.45, 0], [.497, 1.316, .494], 2);
      for (const s of sides) {
        const y = 2.015 + s * .367;
        const key = 'pincer-cactus-' + s;
        if (pads) {
          oval(key, fern, [s * .731, 1.86, .008], [.354, .543, .237], 2);
          oval(key + '-glove', body, [s * 1.019, 2.361, .188], [.403, .493, .369], 2);
        } else {
          curve(key, body, [[s * .337, 1.49, 0, .23], [s * .884, 1.36, 0, .221],
            [s * 1.008, 1.56, .04, .206], [s * 1.008, y, .045, .19]], fern, [0, 0, 1], 12);
          bead(key + '-cap', fern, [s * 1.008, y, .045], .191, 'body');
        }
        repeat(5, i => twig('needle-' + s + '-' + i, ivory, [s * .421, .89 + i * .29, .07],
          [s * .62, 1.08 + i * .29, .129], .041, .004));
      }
      around(7, (a, i) => oval('flower-' + i, accent, [sin(a) * .184, 2.74, cos(a) * .18], [.123, .138, .128], 0));
      eyes(.175, 1.991, .4);
      grin(.144, 1.71, .472, -.043);
    }
    return;
  }
  const pineapple = k === 'pineapple', dual = k === 'cherries', corn = k === 'corn';
  const y = dual ? 1.287 : 1.602;
  const [w, h, d] = {
    tomato: [.893, .74, .78], cherries: [.573, .605, .59], pineapple: [.647, .868, .624],
    strawberry: [.762, .918, .691], pumpkin: [.86, .736, .761], eggplant: [.579, 1.093, .552],
    acorn: [.689, .89, .665], corn: [.482, 1.048, .47], bulb: [.63, .67, .64],
    seed: [.608, .768, .598], spore: [.667, .667, .667], toadstool: [.456, .74, .458]
  }[k];
  const cap = y + h;
  if (dual) {
    for (const s of sides) {
      oval('cherry-' + s, body, [s * .565, y + s * .066, 0], [w, h, d], 2);
      curve('petiole-' + s, jade, [[s * .565, y + .53, 0, .053], [s * .29, 2.5, -.074, .056], [0, 2.94, 0, .061]], fern);
      plume('blade-' + s, [0, 2.94, 0], [s * .53, 3.044, 0], [s * .94, 2.751, 0], .19, fern, mint);
      for (const i of sides) oval('pupil-' + s + '-' + i, ink, [s * .565 + i * .182, y + s * .066, .552], [.061, .124, .055]);
    }
  } else if (k === 'pumpkin') {
    around(10, (a, i) => oval('ridge-' + i, i % 2 ? body : '#ee8b2c', [w * sin(a) * .639, y, d * cos(a) * .632], [.311, h, .302]));
    curve('stalk', jade, [[0, cap - .12, 0, .138], [-.139, cap + .13, .028, .104], [.104, cap + .36, -.01, .077]], mint);
  } else if (k === 'strawberry') {
    curve('berry', body, [[0, y - h, 0, .086], [0, y - .39, 0, .593], [0, y + .14, 0, w],
      [0, y + .561, 0, .69], [0, cap, 0, .173]], red, [1, 0, 0], 18);
    repeat(4, i => around(9, (a, j) => {
      const r = [.476, .626, .727, .669][i], t = a + i * .39;
      bead('pip-' + i + '-' + j, honey, [sin(t) * r, 1.085 + .362 * i, cos(t) * r], .042);
    }));
  } else {
    oval('pod', k === 'toadstool' ? ivory : body, [0, y, 0], [w, h, d], 2);
  }
  if (!dual) {
    if (pineapple || corn) {
      repeat(7, i => {
        const dy = (i - 3) * .245;
        const r = w * Math.sqrt(1 - (dy / h) ** 2);
        around(10, (a, j) => {
          if (i >= 3 && i <= 4 && cos(a) > .58) return;
          const t = a + i * (pineapple ? .314 : 0);
          oval('kernels-' + i + '-' + j, j % 2 ? honey : '#ebbc42', [r * sin(t), y + dy, r * cos(t)], [.107, .109, .118], 0);
        });
      });
    }
    if (k === 'spore') {
      repeat(28, i => {
        const az = 2.4 * i, a = Math.acos(1 - .071 * i);
        const pos = r => [r * sin(a) * cos(az), y + r * cos(a), r * sin(a) * sin(az)];
        if (pos(1)[2] > .46) return;
        twig('filament-' + i, ivory, pos(.59), pos(1.19), .023, .013);
        bead('puff-' + i, accent, pos(1.19), .141);
      });
    } else if (k === 'toadstool' || k === 'acorn') {
      const mushroom = k === 'toadstool';
      const radius = mushroom ? 1.13 : .78;
      curve('cap', mushroom ? body : accent, [[0, cap - .32, 0, radius * .91], [0, cap - .18, 0, radius],
        [0, cap + .18, 0, radius * .77], [0, cap + .37, 0, .15]], mushroom ? '#fb9c77' : body, [1, 0, 0], 18);
      if (mushroom) around(9, (a, i) => oval('spot-' + i, ivory,
        [sin(a) * .817, cap + .139, cos(a) * .817], [.147, .085, .142], 0));
      else twig('cap-tip', accent, [0, cap + .288, 0], [.165, cap + .58, 0], .08, .052);
    } else {
      const sprout = k === 'seed' || k === 'bulb';
      const count = pineapple ? 9 : sprout ? 3 : 6;
      around(count, (a, i) => {
        const x = sin(a), z = cos(a);
        const tip = pineapple || sprout ? .8 + .235 * cos(i * 3) : .076 + .218 * sin(i * 3);
        plume('crown-' + i, [0, cap - .117, 0], [x * .328, cap + tip * .47, z * .219],
          [x * .643, cap + tip, z * .634], .194, jade, mint);
      });
      if (k === 'bulb') oval('luminescence', accent, [0, y, 0], [.744, .782, .752], 1, 'glow');
    }
    eyes(w * .383, y + .119, d * .929, .113);
    grin(w * .242, y - .128, d * .978);
  }
  for (const s of sides) {
    const x = s * (dual ? .57 : .281);
    curve('root-' + s, jade, [[x, y - .232, 0, .137], [x, .583, 0, .132], [x * 1.26, .212, .18, .082]], fern);
    oval('bud-' + s, fern, [x * 1.25, .211, .203], [.224, .127, .269]);
    plume('side-leaf-' + s, [s * .353, y - .335, 0], [s * .936, 1.339, .09],
      [s * 1.29, corn ? 2.34 : 1.862, -.078], .197, jade, mint);
  }
}

function predators({ anatomy: k, body, accent, oval, plume, eyes, curve, twig, bead }) {
  const tiger = k === 'blaze-tiger' || k === 'snow-tiger';
  const lion = k === 'lion' || k === 'leonine', fire = k === 'foxfire' || k === 'blaze-tiger';
  const low = k === 'lion', striped = tiger || k === 'timber';
  const y = low ? .706 : 1.174, h = low ? 1.251 : k === 'watchdog' ? 1.86 : 2.073;
  const head = lion ? .562 : k === 'foxfire' ? .422 : .474;
  curve('back', body, [[0, y, -1.012, .152], [0, y, -.66, .49], [0, y, .106, .466, .528],
    [0, y + .158, .44, .55], [0, h, .582, .367]], accent, [1, 0, 0], 16);
  oval('skull', body, [0, h, .626], [head, .486, .461], 2);
  const muzzle = tiger || lion ? .139 : .238;
  oval('muzzle', ivory, [0, h - .136, 1.037], [.261, .156, muzzle], 1);
  oval('nose', ink, [0, h - .056, 1.026 + muzzle], [.111, .069, .072]);
  if (low) {
    for (const s of sides) curve('sleep-' + s, ink, [[s * .077, h + .097, 1.069, .013],
      [s * .21, h + .049, 1.058, .022], [s * .332, h + .111, .98, .014]], ink, [0, 1, 0]);
  } else eyes(head * .431, h + .11, 1.007, .096, k === 'silver' ? '#72e1ff' : honey);
  for (const s of sides) {
    for (const front of [false, true]) {
      const stride = s * (front ? .178 : -.21);
      const leg = (front ? 'fore-' : 'hind-') + s;
      const z = front ? .43 : -.621, toe = low ? z + .556 : z + .172 + stride;
      curve(leg, body, [[s * .321, y + .16, z, .24], [s * .469, .73, z + (front ? -.072 : .18), .18],
        [s * .47, .47, z + (front ? 0 : -.079), .121], [s * .458, .21, toe, .108]], accent);
      oval(leg + '-paw', ivory, [s * .456, .227, toe + .062], [.183, .131, .229]);
      repeat(3, i => bead(leg + '-toe-' + i, ivory, [s * .462 + (i - 1) * .1, .18, toe + .226], .071));
    }
    if (lion || tiger) {
      oval('ear-' + s, body, [s * .379, h + .351, .58], [.15, .184, .118]);
      bead('inner-ear-' + s, ink, [s * .379, h + .386, .66], .079);
    } else {
      const tip = k === 'watchdog' ? [s * .666, h - .117, .51] : [s * (fire ? .614 : .403), h + (fire ? .96 : .767), .45];
      plume('ear-' + s, [s * .169, h + .12, .539], [s * .367, h + .39, .551], tip, .172, body, accent);
      if (k !== 'watchdog') plume('inner-ear-' + s, [s * .21, h + .262, .609],
        [s * .359, h + .425, .61], [tip[0], tip[1] - .123, .527], .086, ivory, accent);
    }
    repeat(3, i => plume('whisker-' + s + '-' + i, [s * .169, h - .158, 1.099],
      [s * .388, h - .121 - i * .045, .992], [s * .691, h - .066 - i * .113, .913], .026, ivory, accent));
    if (striped) repeat(4, i => plume('stripe-' + s + '-' + i, [s * .105, y + .472, -.66 + i * .223],
      [s * .358, y + .294, -.59 + i * .223], [s * .471, y - .055, -.649 + i * .223], .084, ink, coal));
    if (tiger || k === 'silver') twig('canine-' + s, ivory, [s * .169, h - .22, 1.135],
      [s * .155, h - (tiger ? .388 : .486), 1.158], .059, .003);
  }
  if (lion || k === 'silver' || k === 'rose-wolf') {
    const n = low ? 15 : k === 'leonine' ? 21 : 13;
    around(n, (a, i) => {
      const reach = k === 'leonine' ? .97 : k === 'silver' ? .699 : .812;
      const point = (r, z) => [sin(a) * r, h + cos(a) * r, z];
      plume('ruff-' + i, point(.22, .576), point(.582, .51), point(reach + .053 * sin(i * 4), .344), .176, body, accent);
      if (k === 'rose-wolf') bead('berry-' + i, accent, point(.559, .611), .086);
    });
  }
  const tails = k === 'foxfire' ? 3 : 1;
  repeat(tails, i => {
    const x = 1.19 - i * .386, end = low ? 1.363 : 2.1 + i * .39;
    curve('tail-' + i, body, [[0, y + .076, -.85, .133], [.54, y - .219, -1.169, .124],
      [x, y, -.89, fire ? .263 : .112], [x, end - .35, -.53, fire ? .226 : .099],
      [x - .116, end, -.351, .012]], fire ? honey : accent, [0, 0, 1]);
    if (lion) bead('tail-plume', accent, [x - .115, end, -.351], .163);
  });
  if (k === 'blaze-tiger') {
    // Narrow upward tips break the outline of the flame tiger's mane and tail.
    for (const s of sides) repeat(5, i => {
      const x = s * (.316 + .079 * i);
      plume('mane-' + s + '-' + i, [x * .68, h - .367, .401], [x, h + .006, .303 - .063 * i],
        [x + s * .161, h + .759 - i * .164, -.149], .156, red, honey);
    });
  }
  if (k === 'watchdog') {
    oval('collar', accent, [0, h - .408, .551], [.495, .112, .451]);
    bead('badge', honey, [0, h - .529, .974], .142);
  }
  if (tiger) repeat(3, i => plume('mark-' + i, [(i - 1) * .163, h + .367, .815],
    [(i - 1) * .123, h + .31, .969], [(i - 1) * .077, h + .167, 1.069], .049, ink, ink));
}

function mammals({ anatomy: k, body, accent, oval, plume, eyes, curve, bead, twig }) {
  const elephant = k === 'elephant' || k === 'mammoth';
  const round = ['koala', 'panda', 'hamster', 'rat'].includes(k);
  const h = elephant ? 2.08 : k === 'hare' ? 1.84 : 2.033;
  const width = elephant ? .711 : round ? .753 : .614;
  oval('belly', body, [0, 1.093, -.149], [width, .921, elephant ? .913 : .64], 2);
  oval('bib', ivory, [0, 1.106, .187], [width * .776, .727, .409], 2);
  oval('head', body, [0, h, .275], [width, .629, .594], 2);
  const mask = k === 'raccoon' || k === 'panda';
  if (k === 'raccoon') plume('cap-leaf', [-.102, h + .506, .317], [.17, h + .74, .392], [.76, h + .87, .22], .167, jade, accent);
  for (const s of sides) {
    const paw = k === 'panda' ? ink : body;
    const key = 'pincer-fore-' + s;
    if (elephant) {
      oval('ear-' + s, body, [s * .957, h, .032], [.468, .711, .182], 2);
      oval('ear-skin-' + s, accent, [s * .982, h, .178], [.31, .52, .086]);
      curve('tusk-' + s, ivory, [[s * .278, h - .315, .63, .113], [s * .583, h - .648, .82, .103],
        [s * .796, h - .464, 1.12, .072], [s * .853, h - .11, 1.196, .009]]);
      if (k === 'elephant') repeat(5, i => plume('wing-' + s + '-fan-' + i, [s * .359, h, -.21],
        [s * .88, h + .661 - i * .108, -.384], [s * (1.024 + .115 * i), 3.642 - i * .197, -.38], .171, accent, ice));
      else repeat(4, i => plume('bang-' + s + '-' + i, [0, h + .657, .241],
        [s * .134 * i, h + .52, .641], [s * (.136 * i + .082), h + .266, .82], .112, body, accent));
    } else if (k === 'ram') {
      const spiral = Array.from({ length: 14 }, (_, i) => {
        const t = i * .468, r = .491 - .028 * i;
        return [s * (.834 + sin(t) * r), h + .229 + r * cos(t), .156 + i * .028, .157 - i * .011];
      });
      curve('horn-' + s, accent, spiral, ivory, [0, 0, 1], 10);
      repeat(7, i => bead('wool-' + s + '-' + i, body, [s * .492 * sin(i * .393), h + .549 * cos(i * .393), .288], .245, 'body'));
    } else if (k === 'hare') {
      for (const outside of [true, false]) {
        const z = outside ? .196 : .309;
        plume((outside ? 'ear-' : 'inner-') + s, [s * .25, h + .402, z], [s * .504, h + 1.029, z],
          [s * .64, h + (outside ? 1.76 : 1.57) - s * .16, z - .213], outside ? .24 : .141, outside ? ivory : accent, outside ? body : red);
      }
    } else {
      const r = k === 'koala' ? .4 : k === 'rat' ? .309 : k === 'raccoon' ? .187 : .24;
      oval('ear-' + s, paw, [s * width * .84, h + .472, .21], [r, r, r * .617]);
      oval('inner-ear-' + s, accent, [s * width * .84, h + .487, .203 + .43 * r], [r * .65, r * .68, r * .277]);
    }
    if (mask) oval('mask-' + s, ink, [s * .324, h + .048, .74], [k === 'raccoon' ? .283 : .207, .215, .12]);
    if (k === 'hamster') oval('cheek-' + s, ivory, [s * .419, h - .244, .688], [.329, .291, .24]);
    const raised = k === 'panda' || k === 'hare';
    curve(key, paw, [[s * .413, 1.609, .05, .209], [s * .743, 1.29, .207, .183],
      [s * (raised ? .96 : .639), raised ? 1.872 : .911, .452, .159]], accent);
    bead(key + '-pad', paw, [s * (raised ? .96 : .639), raised ? 1.872 : .911, .452], .19, 'body');
    oval('foot-' + s, paw, [s * .448, .351, .139], [.302, .25, k === 'hare' ? .624 : .383]);
    repeat(3, i => bead('toe-' + s + '-' + i, ivory, [s * .451 + (i - 1) * .127, .247, k === 'hare' ? .671 : .451], .068));
  }
  eyes(.296, h + .04, mask ? .84 : .794, .121, k === 'rat' ? red : honey);
  if (elephant) {
    curve('trunk', body, [[0, h - .156, .691, .22], [0, 1.386, .981, .177],
      [-.066, .763, 1.036, .115], [.148, .561, 1.194, .104], [.293, .825, 1.313, .14]], accent, [1, 0, 0], 12);
    bead('gem', k === 'mammoth' ? honey : ice, [0, h + .324, .762], .119);
  } else {
    oval('muzzle', ivory, [0, h - .153, .833], [.269, .152, .155]);
    oval('nose', ink, [0, h - .08, .956], k === 'koala' ? [.17, .227, .102] : [.115, .078, .057]);
    if (k === 'beaver' || k === 'rat' || k === 'hare') {
      for (const s of sides) twig('incisor-' + s, ivory, [s * .056, h - .21, .976], [s * .061, h - .397, .979], .052);
    }
  }
  if (k === 'raccoon' || k === 'squirrel' || k === 'rat') {
    const r = k === 'rat' ? .066 : k === 'squirrel' ? .373 : .263;
    curve('tail', body, [[0, .868, -.553, r * .6], [.71, .72, -.899, r * .8],
      [1.068, 1.641, -.86, r], [.932, 2.622, -.622, r * .712], [.48, 2.729, -.49, .046]], accent, [0, 0, 1], 12);
    if (k === 'raccoon') repeat(3, i => oval('band-' + i, ink, [1.05, 1.342 + i * .337, -.876 + .07 * i], [.271, .093, .261]));
  } else if (k === 'beaver') {
    curve('paddle', ink, [[0, .704, -.56, .18], [.537, .398, -.81, .316, .107],
      [1.086, .357, -.861, .386, .163], [1.409, .51, -.862, .095]], body, [0, 0, 1]);
  }
}

function birds({ anatomy: k, body, accent, oval, plume, curve, eyes, bead, twig }) {
  const sea = k === 'penguin' || k === 'chick', white = sea || k === 'crane';
  const fan = k === 'peacock', crane = k === 'crane';
  const owl = k === 'owl', chick = k === 'chick';
  const y = crane ? 2.865 : chick ? 1.839 : fan ? 2.262 : 2.388;
  const width = owl ? .657 : sea ? .563 : .457;
  const breast = crane ? 1.85 : sea ? 1.158 : 1.407;
  oval('breast', body, [0, breast, 0], [width, chick ? .63 : .877, .538], 2);
  oval('bib', white ? ice : ivory, [0, breast - .025, .215], [width * .801, chick ? .446 : .621, .356], 1);
  curve('nape', body, [[0, breast, 0, .323], [0, y - .347, .059, crane ? .147 : .302], [0, y, .208, .238]], body);
  const radius = owl || chick ? .543 : crane ? .317 : .401;
  oval('skull', body, [0, y, .219], [radius, radius * .936, radius], 2);
  const bill = crane ? .936 : k === 'duck' || k === 'crow' ? .568 : .32;
  const z = .17 + radius;
  const beak = k === 'crow' ? coal : honey;
  curve('beak', beak, [[0, y - .106, z - .093, .13], [0, y - .139, z + bill * .517, k === 'duck' ? .22 : .121, .082],
    [0, y - .211, z + bill, k === 'duck' ? .121 : .009, .018]], k === 'duck' ? '#de9345' : '#875239');
  if (fan) repeat(15, i => {
    const a = -1.248 + i * .178, point = t => [sin(a) * t * 1.49, 1.074 + cos(a) * t * 2.521, -.782 * t];
    plume('train-' + i, point(.07), point(.72), point(1), .19, jade, accent);
    oval('ocellus-' + i, honey, point(.909), [.111, .146, .106], 0);
    bead('iris-' + i, body, [point(.909)[0], point(.909)[1], -.606], .073);
  });
  const n = { crow: 8, crane: 10, falcon: 9, sunbird: 7, 'mountain-hawk': 6, penguin: 4 }[k] || 5;
  const rise = { crow: .82, crane: .439, falcon: 1.154, sunbird: 1.33, 'mountain-hawk': .596, penguin: .614 }[k] || 0;
  for (const s of sides) {
    if (owl) {
      oval('disk-' + s, ivory, [s * .247, y, .626], [.32, .352, .114]);
      plume('tuft-' + s, [s * .072, y + .133, .677], [s * .374, y + .373, .506], [s * .556, y + .839, .283], .139, body, ink);
    }
    const wing = 'wing-' + s + '-';
    repeat(n, i => {
      const t = i / (n - 1);
      const x = rise ? 1.509 - t * .645 : (chick ? .794 : .924) - t * .379;
      plume(wing + i, [s * .262, 1.845 - .368 * t, -.174],
        [s * x * .811, 1.447 + rise * .76 - t * .273, -.184],
        [s * x, (rise ? 1.821 + rise - t * 1.86 : 1.096 - t * .417), -.24 - .109 * t],
        .176, body, i % 3 ? accent : white ? ivory : ink);
    });
    const legY = crane ? 1.42 : chick ? .741 : 1.029;
    const footY = crane && s < 0 ? .797 : .187;
    curve('leg-' + s, k === 'crow' ? ink : '#bb7232', [[s * .226, legY, 0, .09],
      [s * .255, legY * .642, -.085, .057], [s * .282, footY, .114, .052]], honey);
    if (sea || k === 'duck') {
      oval('webbed-' + s, honey, [s * .313, footY, .288], [.197, .059, .249], 1);
    }
    repeat(3, i => twig('claw-' + s + '-' + i, honey, [s * .282, footY, .111], [s * .3 + (i - 1) * .154, footY - .066, .429], .051, .018));
    if (k === 'falcon' || k === 'mountain-hawk') plume('brow-' + s, [0, y + .133, z], [s * .268, y + .239, z - .059],
      [s * .616, y + .265, .042], .081, ivory, accent);
  }
  eyes(radius * .483, y + .053, owl ? .757 : z - .043, owl ? .185 : .107);
  if (k === 'hen' || crane || k === 'sunbird') repeat(crane ? 1 : 4, i =>
    oval('comb-' + i, red, [0, y + radius - .011, .252 - .152 * i], [.122, crane ? .078 : .219, .147], 1));
  if (fan || k === 'duck' || k === 'sunbird' || k === 'chick') repeat(3, i =>
    plume('crest-' + i, [0, y + .314, .184], [(i - 1) * .14, y + .571, .062],
      [(i - 1) * .206, y + (chick ? .738 : .834), -.274], .079, body, accent));
  if (rise && !sea) repeat(n - 2, i => {
    const x = (i / (n - 3) - .5) * .98;
    plume('tail-' + i, [0, 1.228, -.31], [x, .83, -.723], [x * 1.25, k === 'sunbird' ? .177 : .529, -1.217], .128, body, i % 2 ? accent : ink);
  });
}

function fish({ anatomy: k, body, accent, oval, bead, curve, plume, twig, eyes, sculpt }) {
  const ray = k === 'manta' || k === 'stingray';
  const lure = k === 'angler' || k === 'lantern';
  const shark = ['white-shark', 'hammerhead', 'quartz', 'twin-fin', 'lantern'].includes(k);
  const whale = k === 'whale', flying = k === 'flying-fish', rainbow = k === 'rainbow';
  const [w, h] = {
    rainbow: [.447, .696], 'white-shark': [.568, .489], hammerhead: [.399, .417],
    quartz: [.506, .543], 'twin-fin': [.494, .454], lantern: [.444, .418],
    angler: [.762, .734], salmon: [.395, .466], boxfish: [.688, .656], sunfish: [.439, .847],
    'flying-fish': [.325, .398], whale: [.701, .613], manta: [.616, .247], stingray: [.563, .176], eel: [.276, .276]
  }[k];
  const y = ray ? 1.849 : 1.764;
  const eyeZ = k === 'eel' ? .986 : .793;
  if (k === 'eel') {
    sculpt('coil', [[.857, .683, -.753, .018], [.396, .45, -.37, .103],
      [-.892, .566, -.136, .167], [-.663, 1.019, .011, .219], [.525, 1.163, -.346, .226],
      [.856, 1.9, -.581, .226], [0, 2.357, -.316, .258], [-.121, 1.927, .427, .283],
      [0, y, .799, w], [0, y, 1.234, .102]], body, { radial: 12, steps: 40, tip: accent, ventral: ivory });
    eyes(.182, y + .124, eyeZ, .085);
    for (const s of sides) {
      curve('barbel-' + s, accent, [[s * .093, y, 1.143, .037], [s * .538, 1.52, 1.306, .028], [s * .777, 1.719, 1.19, .008]]);
      plume('pincer-flare-' + s, [s * .203, 2.133, -.064], [s * .529, 2.467, -.19],
        [s * .706, 2.998, -.28], .145, body, mint);
    }
    return;
  }
  const rear = ray ? .117 : .38;
  sculpt('hull', [[.474, 1.177, -1.193, .119], [.369, 1.29, -.86, w * .54, h * .65],
    [.106, 1.58, -.32, w * .92, h * .94], [0, y, .332, w, h], [0, y, .743, w * .893, h * .876],
    [0, y - .043, 1.105, w * (shark ? .346 : .64), h * .412], [0, y - .047, 1.27, .077, .043]],
  body, { radial: 16, steps: 19, ventral: ivory, ventralAxis: [0, -1, 0], tip: accent });
  if (ray) {
    curve('whip', body, [[.461, 1.2, -1.151, .116], [.737, .824, -1.284, .079],
      [.362, .393, -.824, .056], [-.417, .542, -.726, .031], [-.768, .787, -.684, .009]], accent);
  } else if (whale) {
    for (const s of sides) plume('fluke-' + s, [.434, 1.2, -1.143],
      [.399 + s * .487, 1.22, -1.35], [.354 + s * .988, 1.568, -1.307], .213, body, accent);
  } else for (const s of sides) {
    plume('tail-' + s, [.466, 1.185, -1.145], [.68, 1.08 + s * rear, -1.307],
      [.908, 1.2 + s * (shark ? .769 : .626), -1.334], shark ? .153 : .242, body, accent);
  }
  if (shark || rainbow || k === 'salmon' || k === 'sunfish') {
    const n = k === 'twin-fin' ? 2 : rainbow ? 7 : 1;
    repeat(n, i => {
      const z = .349 - i * (rainbow ? .113 : .61);
      const rise = k === 'sunfish' ? .751 : shark ? .597 : .271;
      plume('dorsal-' + i, [0, y + h * .427 - i * .046, z], [.151, y + h + .094 - i * .07, z - .224],
        [.352, y + h + rise - i * .123, z - .477], .168, body, rainbow ? spectrum[i] : accent);
    });
  }
  const teeth = shark || k === 'angler';
  if (teeth) {
    oval('mouth', ink, [0, y - .115, 1.043], [w * .591, h * .373, .144]);
    for (const s of sides) repeat(7, i => {
      const x = w * (i - 3) * .138, edge = y - .111 + s * h * .294;
      twig('tooth-' + s + '-' + i, ivory, [x, edge, 1.147], [x, edge - s * h * .228, 1.184], .027, .003);
    });
  } else oval('lip', ink, [0, y - .087, 1.227], [w * .328, .032, .049]);
  if (k === 'hammerhead') {
    oval('bar', body, [0, y + .049, .724], [1.062, .228, .306], 2);
    eyes(.913, y + .083, .907, .116);
  } else if (ray) {
    for (const s of sides) bead('orbit-' + s, body, [s * .292, y + h * .866, .599], .154, 'body');
    eyes(.292, y + h * .866 + .046, .722, .084);
  } else eyes(w * .737, y + h * .342, eyeZ, .094);
  for (const s of sides) {
    const n = flying ? 6 : ray ? 8 : 1;
    const base = 'pincer-fin-' + s;
    repeat(n, i => {
      const t = i / n;
      const tip = ray || flying ? 1.524 - t * .69 : 1.064;
      const rise = ray ? (k === 'manta' ? .893 : .348) : flying ? 1.222 : -.389;
      plume(base + '-' + i, [s * .303, y - t * .127, .217 - t * .567],
        [s * tip * .762, y + rise * .353 - t * .478, -.049 - t * .638],
        [s * tip, y + rise - t * 1.02, -.314 - t * .724], n === 1 ? .204 : .144,
        body, i % 2 ? ice : accent);
    });
    if (ray) {
      if (k === 'manta') curve('horn-' + s, body, [[s * .347, y, .618, .162],
        [s * .61, y + .169, 1.143, .087], [s * .505, y + .313, 1.289, .02]], ice);
      repeat(4, i => bead('ray-spot-' + s + '-' + i, accent, [s * (.63 + i * .116), y + .078 + i * .042, -.121], .049));
    } else if (whale) {
      curve('spout-' + s, accent, [[0, 2.273, .155, .076], [s * .073, 2.947, .155, .051],
        [s * .316, 3.209, .182, .046], [s * .526, 3.096, .251, .012]], ice);
      repeat(3, i => bead('spray-' + s + '-' + i, accent, [s * (.386 + i * .134), 3.004 - i * .099, .181], .052, 'eye'));
    } else if (shark) {
      repeat(3, i => {
        const z = .478 - .108 * i;
        curve('gill-' + s + '-' + i, ink, [[s * w * .748, y + h * .622, z, .011],
          [s * (w + .031), y, z - .044, .022], [s * w * .789, y - h * .585, z, .013]], navy);
        if (k === 'quartz') twig('shard-' + s + '-' + i, accent, [s * .137, y + .238, z - .239],
          [s * (.524 + i * .16), 2.863 - i * .111, z - .622], .133, .007, 'accent');
      });
    } else if (rainbow) {
      repeat(7, i => {
        const z = .563 - i * .146, x = w * .866 + s * .042 * i, b = y - .015 * i;
        curve('rainbow-' + s + '-' + i, spectrum[i], [[s * x * .515, b + .463, z, .067],
          [s * x, b, z, .089], [s * x * .49, b - .488, z, .073]], spectrum[i]);
      });
    } else if (k === 'boxfish' || k === 'salmon') {
      repeat(5, i => bead('scale-' + s + '-' + i, accent, [s * (w + .025 * i), y - .048 * i, .491 - .157 * i], .066));
      if (k === 'boxfish') for (const sign of sides) twig('thorn-' + sign + '-' + s, accent,
        [s * .357, y + sign * .339, .734], [s * .723, y + sign * .837, .82], .131, .012);
    }
  }
  if (lure) {
    curve('lantern', body, [[0, y + h * .806, .404, .046], [0, y + h + .448, .467, .042],
      [.097, y + h + .629, .912, .036], [.185, y + h + .317, 1.156, .034]], accent);
    bead('lamp', accent, [.185, y + h + .317, 1.156], .167, 'eye');
    bead('bloom', accent, [.185, y + h + .317, 1.156], .246, 'glow');
  }
}

function pond({ anatomy: k, body, accent, eyes, oval, ring, bead, curve, plume, twig, grin }) {
  const turtle = ['island', 'gem-turtle', 'crab-turtle'].includes(k);
  if (turtle) {
    oval('shell', body, [0, 1.192, -.217], [.844, .556, .947], 2);
    oval('plastron', honey, [0, 1.017, -.209], [.834, .279, .969]);
    oval('head', body, [0, 1.407, .806], [.386, .308, .417], 2);
    eyes(.214, 1.494, 1.115, .092);
    for (const s of sides) for (const front of [true, false]) {
      const z = front ? .401 : -.716;
      const key = (front ? 'pincer-paddle-' : 'paddle-') + s;
      if (front && k === 'crab-turtle') {
        curve(key, accent, [[s * .463, 1.26, .294, .195], [s * 1.114, 1.274, .381, .153],
          [s * 1.151, 1.94, .676, .284]]);
        for (const t of sides) plume(key + '-claw-' + t, [s * 1.124, 1.875, .611],
          [s * (1.096 + .233 * t), 2.167, .736], [s * (1.027 + .153 * t), 2.583, .88], .143, accent, ivory);
      } else plume(key, [s * .386, 1.163, z], [s * .963, .886, z], [s * 1.349, .66, z + .178], .236, body, accent);
    }
    around(8, (a, i) => oval('scute-' + i, i % 2 ? jade : accent, [.549 * cos(a), 1.536, -.197 + .59 * sin(a)], [.207, .135, .224]));
    if (k === 'island') {
      curve('palm', '#8a6143', [[0, 1.707, -.282, .142], [.186, 2.284, -.157, .092], [.074, 2.869, -.223, .078]]);
      around(7, (a, i) => plume('frond-' + i, [.074, 2.841, -.223], [cos(a) * .494, 3.099, sin(a) * .481 - .17],
        [cos(a) * 1.003, 2.743, sin(a) - .169], .176, jade, mint));
    } else if (k === 'gem-turtle') repeat(5, i => {
      const x = (i - 2) * .229;
      twig('gem-' + i, i % 2 ? accent : ice, [x, 1.458, -.169], [x * 1.66, 2.913 - Math.abs(x) * 1.411, -.256], .211, .018, 'accent');
    });
    return;
  }
  if (k === 'tadpole') {
    curve('tail', body, [[0, 1.057, 0, .289], [.31, .527, -.259, .137], [1.007, .584, -.401, .091],
      [1.132, 1.319, -.573, .024]], accent);
    oval('head', body, [0, 1.56, 0], [.702, .742, .66], 2);
    eyes(.273, 1.711, .581, .164);
    grin(.19, 1.463, .638);
    repeat(4, i => bead('bubble-' + i, accent, [-.708 - sin(i) * .417, 1.636 + .406 * i, -.254], .154 - i * .022, 'glow'));
    return;
  }
  const high = k === 'tree-frog', y = high ? 2.002 : k === 'dart-frog' ? 1.571 : 1.762;
  oval('haunch', body, [0, y - .661, -.21], [.584, .588, .617], 2);
  oval('belly', ivory, [0, y - .581, .141], [.484, .522, .429], 1);
  oval('head', body, [0, y, .211], [.728, .444, .588], 2);
  for (const s of sides) {
    bead('orbit-' + s, body, [s * .428, y + .344, .493], .273, 'body');
    oval('thigh-' + s, body, [s * .569, y - .733, -.331], [.384, .359, .573]);
    curve('hind-' + s, body, [[s * .575, y - .83, -.424, .191], [s * .892, .364, -.588, .17],
      [s * .747, .207, -.184, .102]], accent);
    const key = 'pincer-arm-' + s;
    curve(key, body, [[s * .396, y - .258, .184, .127], [s * .714, .973, .213, .111],
      [s * .537, .298, .62, .093]], accent);
    repeat(3, i => {
      const tip = [s * (.514 + (i - 1) * .161), .214, .857 + (i === 1 ? .123 : 0)];
      twig(key + '-digit-' + i, accent, [s * .528, .309, .61], tip, .046, .034);
      bead(key + '-pad-' + i, accent, tip, .072);
    });
    if (high) repeat(5, i => plume('wing-' + s + '-quill-' + i, [s * .32, 1.739, -.331],
      [s * 1.053, 2.28 - .097 * i, -.394], [s * (1.259 + .059 * i), 2.962 - .246 * i, -.44], .162, accent, ice));
    else if (k === 'poison-frog') repeat(5, i => bead('spot-' + s + '-' + i, accent,
      [s * (.806 + .076 * sin(i)), y - .526 - i * .078, -.094 + .109 * sin(i * 1.36)], .083));
    else if (k === 'mirror-frog') ring('mirror-' + s, 'glow', [s * .786, 1.632, -.337], .614, [.407, s * .366, 0], .048, accent);
  }
  eyes(.433, y + .364, .703, .171);
  grin(.303, y - .041, .751, k === 'dart-frog' ? .103 : .037);
  if (high) ring('halo', 'accent', [0, 2.929, .049], .393, [1.37, 0, 0], .033, honey);
}

function insects({ anatomy: k, body, accent, oval, bead, eyes, plume, curve, twig, ring }) {
  const grub = k === 'grub';
  if (grub || k === 'cocoon') {
    repeat(8, i => {
      const x = grub ? .256 * sin(i * .823) : 0;
      const y = .479 + i * .307;
      const r = grub ? .359 : .273 + .432 * sin(i * .454);
      oval('segment-' + i, i % 2 ? body : accent, [x, y, -.33 * sin(i * .54)], [r, grub ? .247 : .36, r], 1);
      if (grub) for (const s of sides) bead('leg-' + s + '-' + i, ink, [x + s * .327, y, .134 - .33 * sin(i * .54)], .098);
      else ring('silk-' + i, 'accent', [0, y, -.33 * sin(i * .54)], r + .009,
        [PI * .5 + .095 * sin(i), 0, .022], .034, ivory);
    });
    oval('mask', body, [0, 2.692, .315], [.423, .369, .407], 2);
    eyes(.205, 2.732, .665, .121);
    return;
  }
  const spider = k === 'spider', scorpion = k === 'scorpion', mantis = k === 'mantis';
  const beetle = ['stag', 'rhinoceros', 'ladybug'].includes(k);
  const moth = ['moth', 'moonwing', 'firewing', 'leafwing'].includes(k);
  const abdomen = spider || scorpion ? .94 : k === 'dragonfly' ? .916 : 1.278;
  const h = spider || scorpion ? 1.868 : mantis ? 2.763 : moth ? 2.491 : 2.277;
  const r = beetle || spider ? .638 : k === 'dragonfly' || mantis ? .192 : moth ? .305 : .481;
  oval('abdomen', k === 'firefly' ? accent : body, [0, abdomen, -.171],
    [r, k === 'dragonfly' ? .791 : .667, r], 2, k === 'firefly' ? 'eye' : 'body');
  curve('thorax', ink, [[0, abdomen, -.111, r * .614], [0, h - .527, 0, mantis ? .174 : .351],
    [0, h, .142, .244]], body, [1, 0, 0], 12);
  oval('mask', body, [0, h, .211], [.412, .316, .369], 2);
  eyes(.271, h + .065, .477, mantis ? .153 : .13, k === 'firefly' ? honey : accent);
  for (const s of sides) {
    if (!scorpion && !spider) {
      const tip = [s * (moth ? .813 : .472), h + (mantis ? .625 : .771), -.025];
      curve('feeler-' + s, ink, [[s * .133, h + .163, .211, .049], [s * .28, h + .511, .113, .034],
        [...tip, .021]], accent);
      bead('antenna-' + s, accent, tip, moth ? .089 : .041);
    } else if (spider) repeat(3, i => bead('ocellus-' + s + '-' + i, accent, [s * (.101 + .086 * i), h + .221, .454], .041, 'eye'));
    const pairs = spider || scorpion ? 4 : mantis ? 2 : 3;
    repeat(pairs, i => {
      const y = h - .441 - .19 * i;
      const x = (spider ? 1.322 : .97) - .106 * i;
      const z = .477 - .367 * i;
      curve('leg-' + s + '-' + i, body, [[s * .214, y, .038, .074],
        [s * (x - .147), y + .161, z, .065], [s * x, y - .276, z + .071, .038],
        [s * (x + .183), spider || scorpion ? .161 : y - .72, z + .17, .011]], ink);
    });
    if (scorpion || mantis || spider) {
      const key = 'pincer-arm-' + s;
      const x = spider ? .653 : 1.104;
      curve(key, body, [[s * .294, h - .319, .151, .115], [s * x, h - .567, .341, .117],
        [s * x, h - .027, .662, mantis ? .16 : .187]], accent);
      if (mantis || spider) {
        plume(key + '-talon', [s * x, h - .187, .578], [s * (x - .164), h + .133, .75],
          [s * (x - .416), h - .33, .976], .104, accent, ivory);
        if (mantis) repeat(5, i => twig(key + '-thorn-' + i, ivory,
          [s * (.748 + .071 * i), h - .156 + i * .037, .825 - i * .041],
          [s * (.772 + .061 * i), h - .281 + i * .035, .863 - i * .031], .039, .005));
      } else for (const t of sides) {
        plume(key + '-claw-' + t, [s * x, h - .078, .65],
          [s * (x + t * .244), h + .284, .714], [s * (x + t * .102), h + .649, .791], .143, accent, ivory);
      }
    } else if (beetle) {
      oval('elytron-' + s, body, [s * .281, 1.429, .175], [.341, .654, .296], 2);
      if (k === 'ladybug') repeat(3, i => bead('mark-' + s + '-' + i, ink, [s * (.262 + sin(i * 2) * .099), 1.164 + i * .261, .438], .095));
      if (k === 'stag') curve('pincer-mandible-' + s, accent, [[s * .239, h, .41, .126],
        [s * .568, h + .213, .576, .138], [s * .499, h + .649, .722, .086],
        [s * .214, h + .836, .818, .02]], ivory);
    } else if (moth) {
      const n = { moth: 7, firewing: 6, moonwing: 5, leafwing: 8 }[k];
      repeat(n, i => {
        const u = i / (n - 1);
        const reach = k === 'leafwing' ? 1.33 - u * .19 : 1.496 - u * .317;
        const tipY = k === 'moth' ? 3.117 : k === 'moonwing' ? 3.382 : 3.569;
        const y = tipY - 1.372 * u + .082 * sin(i * 2.1);
        const key = 'wing-' + s + '-vein-' + i;
        plume(key, [s * .196, 2.185, -.164], [s * .892, 2.641 - u * .614, -.179],
          [s * reach, y, -.326], .211, body, i % 2 ? accent : ivory);
        const tail = k === 'moonwing' ? .185 : .507;
        plume('pincer-fan-' + s + '-' + i, [s * .137, 1.918, .019], [s * (.762 - u * .394), 1.373 - .365 * u, -.106],
          [s * (1.358 - u * .727), 1.608 - u * (1.602 - tail), -.263], .194, body, accent);
      });
      oval('wing-' + s + '-spot', ink, [s * .936, 2.513, -.123], [.168, .224, .067]);
      bead('wing-' + s + '-core', honey, [s * .936, 2.513, -.051], .085, 'eye');
    } else {
      const rise = k === 'dragonfly' ? .442 : k === 'wasp' ? 1.027 : k === 'bee' ? .765 : .613;
      for (const t of sides) {
        const key = 'wing-' + s + '-foil-' + t;
        const y = 1.936 + rise + (t - 1) * .419;
        const tip = [s * (1.337 + t * .12), y, -.492];
        plume(key, [s * .187, 2.06, -.123], [s * .777, 1.966 + rise * .711 + t * .213, -.227], tip, .223, body, ice);
        twig(key + '-rib', accent, [s * .233, 2.102, -.072], tip, .029, .008);
      }
      if (k === 'bee') oval('shield-' + s, accent, [s * .426, 1.993, .239], [.243, .284, .145], 1, 'accent');
    }
  }
  if (k === 'rhinoceros') {
    curve('horn', body, [[0, 2.194, .519, .15], [0, 2.561, .757, .117], [0, 3.149, .624, .071]], accent);
    for (const s of sides) twig('fork-' + s, accent, [0, 3.115, .621], [s * .258, 3.371, .496], .077, .007);
  } else if (scorpion) {
    const rows = [[0, .781, -.499, .217], [-.353, 1.257, -.946, .164], [-.479, 2.248, -.699, .145],
      [-.137, 2.911, -.524, .117], [.426, 3.211, -.165, .124], [.732, 2.836, .218, .191], [.621, 2.408, .407, .013]];
    curve('tail', body, rows, accent);
    rows.slice(1, -1).forEach(([x, y, z, radius], i) => bead('joint-' + i, accent, [x, y, z], radius * 1.149));
  } else if (k === 'wasp' || k === 'bee' || k === 'dragonfly') {
    repeat(4, i => ring('band-' + i, 'dark', [0, abdomen - .387 + .192 * i, -.171], r * (1 - .057 * (i - 2) ** 2),
      [PI / 2, 0, 0], k === 'dragonfly' ? .021 : .062, ink));
    if (k === 'wasp') twig('stinger', ink, [0, .732, -.047], [0, .207, .484], .129, .008);
  }
}

function stone({ anatomy: k, body, accent, oval, bead, box, twig, eyes, curve }) {
  function block(name, tint, at, size) { box(name, 'body', at, size, undefined, tint); }
  if (k === 'maze') {
    for (const s of sides) {
      repeat(9, i => {
        for (const t of sides) block('rampart-' + s + '-' + t + '-' + i, i % 2 ? '#827997' : body,
          [s * 1.079 + t * .209, .353 + .276 * i, .125], [.401, .251, .872]);
      });
      repeat(3, i => block('merlon-' + s + '-' + i, body, [s * 1.079 + (i - 1) * .307, 2.926, .117], [.257, .348, .89]));
      repeat(4, i => block('vault-' + s + '-' + i, accent, [s * .161 * (i + .5), 2.122 - .045 * i * i, .278], [.146, .289, .466]));
      repeat(3, i => block('gate-' + s + '-' + i, ink, [s * .179 * (i + .5), .981, .203], [.061, 1.8, .068]));
    }
    block('wall', body, [0, 2.427, -.165], [1.56, .947, .516]);
    block('door', ink, [0, 1.044, -.342], [1.361, 1.79, .12]);
    bead('keystone', accent, [0, 2.568, .14], .202, 'eye');
    return;
  }
  if (k === 'moai') {
    block('stone-base', navy, [0, .285, 0], [1.926, .357, 1.235]);
    block('neck', body, [0, .789, 0], [1.097, .831, .754]);
    block('head', body, [0, 2.064, .041], [1.234, 2.231, .882]);
    for (const s of sides) {
      block('ear-' + s, body, [s * .665, 1.88, .134], [.163, 1.036, .272]);
      box('brow-' + s, 'body', [s * .292, 2.499, .488], [.72, .263, .319], [0, 0, s * .187], navy);
      oval('eye-' + s, accent, [s * .319, 2.246, .482], [.184, .063, .036], 0, 'eye');
    }
    block('chin', body, [0, 1.227, .321], [1.249, .555, .554]);
    block('mouth', ink, [0, 1.424, .626], [.638, .043, .07]);
    twig('nose', body, [0, 1.707, .653], [0, 2.546, .496], .217, .098);
  } else if (k === 'clay-idol') {
    curve('bell', body, [[0, .208, 0, .869], [0, .499, 0, .689], [0, 1.996, 0, .4],
      [0, 2.606, 0, .476], [0, 2.889, 0, .169]], accent, [1, 0, 0], 16);
    for (const s of sides) {
      const h = 1.68 + s * .698;
      curve('pincer-tube-' + s, body, [[s * .339, 1.694, 0, .168], [s * .911, 1.673, 0, .159],
        [s * 1.067, h, 0, .131]], accent, [0, 0, 1]);
      oval('slot-' + s, ink, [s * .177, 2.429, .417], [.066, .138, .076], 1);
    }
    oval('mouth', ink, [0, 2.074, .406], [.104, .159, .054]);
    repeat(9, i => bead('band-' + i, accent, [.59 * sin(i * .363 - 1.452), .959, .59 * cos(i * .363 - 1.452)], .07));
  } else {
    oval('core', accent, [0, 1.66, 0], [.625, .919, .526], 2, 'eye');
    oval('cranium', body, [0, 2.766, 0], [.419, .569, .429], 1);
    eyes(.156, 2.863, .399, .084, honey);
    for (const s of sides) {
      const key = 'pincer-arm-' + s;
      oval(key + '-basalt', body, [s * .743, 2.147, 0], [.463, .438, .406]);
      curve(key, accent, [[s * .397, 2.137, .018, .313], [s * 1.12, 1.689, .027, .213],
        [s * 1.011, 1.232, .288, .266]], red);
      oval(key + '-fist', body, [s * 1.093, 1.201, .271], [.408, .47, .511]);
      oval('leg-' + s, body, [s * .362, .754, 0], [.337, .698, .426]);
      repeat(4, i => oval('crust-' + s + '-' + i, i % 2 ? body : coal, [s * .289, 1.25 + i * .291, .386],
        [.261 + .051 * sin(i), .155, .156]));
      repeat(3, i => twig(key + '-spike-' + i, accent, [s * (.581 + i * .194), 2.407, 0], [s * (.676 + i * .238), 2.833 + .114 * sin(i), 0], .111, .009));
    }
  }
}

// Only this group is informed by the project's five local cropped cards.
function vanguard({ anatomy: k, body, accent, eyes, oval, bead, plume, curve, twig, sculpt }) {
  if (k === 'tide-jaws') {
    const spine = [[1.21, 3.306, -.654, .017], [.336, 3.476, -.844, .183],
      [-.826, 3.136, -.849, .244], [-.923, 2.209, -.691, .308],
      [-.546, 1.283, -.196, .381], [.296, .965, .072, .453], [.57, 1.689, .299, .526],
      [.153, 2.463, .422, .461], [0, 2.784, .537, .394]];
    sculpt('scaled-spine', spine, steel, { steps: 37, radial: 14, tip: body, ventral: navy, ventralAxis: [0, 0, 1] });
    spine.slice(1, -1).forEach(([x, y, z, r], i) => oval('armor-' + i, body, [x, y, z], [r * 1.049, r * 1.08, r * 1.02], 1, 'accent'));
    oval('skull', body, [0, 2.896, .551], [.428, .344, .379], 2, 'accent');
    oval('rostrum', navy, [0, 2.934, .972], [.347, .174, .568], 2, 'accent');
    curve('jaw-chin', body, [[0, 2.862, .546, .307, .18], [0, 2.578, .959, .324, .135],
      [0, 2.323, 1.329, .217, .082]], steel);
    eyes(.308, 3.04, .746, .079, accent);
    for (const s of sides) {
      repeat(7, i => {
        const x = s * (.269 - i * .016);
        twig('fang-' + s + '-' + i, ivory, [x, 2.869, .783 + .106 * i], [x, 2.684, .826 + .109 * i], .048, .004);
        twig('jaw-fang-' + s + '-' + i, ice, [x * .859, 2.753 - i * .061, .726 + .093 * i],
          [x * .793, 2.874 - i * .065, .772 + .091 * i], .039, .004);
      });
      plume('wing-' + s + '-fin', [.096 + s * .211, 2.233, .303],
        [.14 + s * .902, 2.054, .53], [s * 1.484, 2.671, .39], .219, body, steel);
      plume('wing-' + s + '-light', [.096 + s * .427, 2.168, .396],
        [.14 + s * .924, 2.036, .584], [s * 1.339, 2.497, .499], .037, ice, accent, 'eye');
    }
    repeat(6, i => oval('panel-' + i, accent, [.284 + .254 * sin(i * .714), 1.122 + i * .183, .606 + .014 * i], [.065, .042, .023], 0, 'eye'));
    return;
  }
  const tiger = k === 'armored-tiger', demon = k === 'obsidian', gator = k === 'gator';
  const armor = gator ? ink : demon ? '#222039' : accent;
  const gem = demon ? '#bb65de' : gator ? red : ice;
  const trim = demon ? accent : gator ? red : steel;
  const waist = demon ? .466 : .325;
  curve('back', body, [[0, 1.168, -.125, waist], [0, 1.629, -.026, waist * .91],
    [0, 2.228, 0, .593, .367], [0, 2.516, .056, .42], [0, 2.911, .162, .237]], body, [1, 0, 0], 14);
  oval('plate', armor, [0, 2.21, .143], [.623, .386, .343], 2, 'accent');
  oval('skull', body, [0, 2.92, .217], [.402, .413, .394], 2);
  const snout = tiger ? .159 : demon ? .167 : gator ? .419 : .281;
  oval('mouth', '#86243d', [0, 2.764, .537], [.203, .161, snout]);
  oval('muzzle', tiger ? ivory : body, [0, 2.849, .563], [.243, .132, snout], 1);
  oval('jaw-lower', gator ? ivory : body, [0, 2.618, .544], [.223, .078, snout]);
  eyes(.177, 3.015, .576, .078, tiger || demon ? ice : red);
  for (const s of sides) {
    const key = 'pincer-limb-' + s;
    const x = s * .989, y = s === -1 ? 1.536 : 1.841;
    curve(key, body, [[s * .411, 2.249, .035, .258], [s * .694, 2.31, .081, .327],
      [s * 1.039, 1.872, .171, .187], [x, y, .565, .166]], body);
    oval(key + '-shoulder', armor, [s * .682, 2.401, .093], [.389, .296, .351], 2, 'accent');
    oval(key + '-vambrace', armor, [s * 1.046, y + .068, .369], [.279, .274, .211], 1, 'accent');
    oval(key + '-fist', body, [x, y, .61], [.238, .237, .21]);
    curve('leg-' + s, body, [[s * .209, 1.358, -.056, .27], [s * .542, .887, s * .209, .234],
      [s * .584, .291, s * .122, .157]], armor);
    oval('knee-' + s, armor, [s * .533, .839, s * .202 + .146], [.244, .321, .138], 1, 'accent');
    oval('foot-' + s, armor, [s * .592, .244, s * .131 + .096], [.254, .149, .32]);
    repeat(3, i => {
      const t = i - 1;
      twig('toe-' + s + '-' + i, ivory, [s * .596 + t * .129, .273, s * .131 + .313],
        [s * .589 + t * .158, .164, s * .116 + .569], .081, .009);
      twig(key + '-claw-' + i, steel, [x + t * .114, y + .051, .703], [x + t * .148, y - .149, .993], .057, .008);
      twig('fang-' + s + '-' + i, ivory, [s * (.179 - .047 * i), 2.798, .55 + snout * (.546 + .137 * i)],
        [s * (.161 - .042 * i), 2.661, .548 + snout * (.546 + .146 * i)], .03, .004);
      if (demon) {
        bead('jewel-' + s + '-' + i, gem, [s * (.376 - i * .066), 2.351 - .16 * i, .426], .088);
        bead(key + '-jewel-' + i, gem, [s * (1.131 + t * .107), y + .142, .547], .063);
      } else if (tiger) {
        plume('stripe-' + s + '-' + i, [s * .34, 3.186 - i * .13, .292],
          [s * .327, 3.129 - i * .117, .489], [s * .249, 3.112 - i * .102, .576], .034, ink, ink);
        plume('ruff-' + s + '-' + i, [s * .308, 2.943, .377],
          [s * .427, 3.004 - i * .107, .421], [s * .617, 3.097 - i * .186, .351], .081, ivory, honey);
      } else {
        twig(key + '-spine-' + i, i % 2 ? trim : steel, [s * (.575 + i * .167), 2.596, .052],
          [s * (.689 + i * .218), 2.924 - i * .09, .079], .073, .007, 'accent');
        plume('scute-' + s + '-' + i, [s * .017, 1.383 + .175 * i, .241],
          [s * .253, 1.471 + .175 * i, .194], [s * .362, 1.547 + .175 * i, .094], .103, ivory, body);
      }
    });
    plume('pauldron-' + s, [0, 1.854, .41], [s * .407, 2.26, .459], [s * .807, 2.657, .277], .073, trim, armor, 'accent');
    if (tiger) plume('ear-' + s, [s * .229, 3.119, .189], [s * .321, 3.31, .162], [s * .508, 3.508, .173], .11, body, ink);
    else curve('horn-' + s, armor, [[s * .276, 3.173, .169, .136], [s * .612, 3.409, .116, .13],
      [s * .81, demon ? 3.248 : 3.663, .227, .017]], steel);
  }
  if (demon) {
    oval('helm', ink, [0, 3.281, .161], [.543, .213, .451], 2, 'accent');
    repeat(3, i => bead('helm-gem-' + i, gem, [(i - 1) * .183, 3.294, .576], .079));
  } else if (!tiger) {
    curve('tail', body, [[0, 1.249, -.27, .294], [.478, .61, -.617, .215],
      [1.07, .649, -.754, .171], [1.354, 1.48, -.704, .098], [1.163, 1.96, -.486, .012]], armor);
    if (gator) repeat(4, i => plume('crest-' + i, [0, 2.937, .116 - .112 * i],
      [0, 3.309, .187 - .184 * i], [0, 3.721 - .101 * i, -.189 - .274 * i], .167, armor, trim));
  }
  if (tiger || gator || demon) {
    const key = 'pincer-emblem--1';
    twig(key, honey, [-1.078, 1.268, .767], [-.806, 1.941, .934], .056);
    if (tiger) {
      twig(key + '-shaft', '#785238', [-.967, 1.586, .779], [-1.206, 2.658, .949], .054);
      plume(key + '-edge', [-1.04, 2.328, .957], [-1.224, 2.595, .938], [-1.427, 2.939, .916], .27, navy, steel, 'accent');
    } else {
      plume(key + '-arc', [-.849, 1.864, .931], [demon ? -1.31 : .103, 2.137, 1.018],
        [demon ? -1.178 : .904, 3.077, 1.065], .158, navy, ice, 'accent');
      bead(key + '-clasp', gem, [-.807, 1.934, .935], .113);
    }
  }
}


// Remaining illustrated monsters of the sealed card pool. The local images
// define the palette, silhouette and props, no textures are fetched in combat.
function armor({ anatomy: k, body, accent, oval, bead, plume, twig, curve, eyes, ring, box }) {
  const cape = k === 'scarlet', bronze = k === 'bronze', crescent = k === 'crescent';
  const crested = k === 'midnight', royal = k === 'gold', h = bronze ? 2.413 : 2.92;
  const skin = '#d59974', dark = '#212038', silk = royal ? '#71408b' : navy;
  const coat = royal ? body : silk;
  curve('torso', coat, [[0, h - 1.53, 0, .316, .211], [0, h - 1.203, 0, .286, .211],
    [0, h - .718, 0, .457, .288], [0, h - .384, 0, .19]], body, [1, 0, 0], 14);
  oval('breastplate', body, [0, h - .746, .151], [.472, .409, .244], 2, 'accent');
  oval('belt', accent, [0, h - 1.397, .034], [.384, .083, .313]);
  bead('buckle', cape || crested ? red : honey, [0, h - 1.388, .326], .112);
  oval('face', crested ? dark : skin, [0, h, .078], [.262, .329, .27], 2);
  eyes(.109, h + .026, .321, .051, crested || bronze ? honey : '#6cb8ea');
  oval('helm', cape ? honey : bronze ? ink : body, [0, h + .151, -.016], [.308, .289, .318], 2, 'accent');
  if (!bronze && !cape) oval('brow', accent, [0, h + .13, .196], [.341, .092, .195], 1, 'accent');
  for (const s of sides) {
    if (bronze) {
      curve('crossed-' + s, body, [[s * .214, .907, 0, .21], [s * .771, .503, .199, .186],
        [s * .194, .487, .567, .143], [-s * .51, .463 - s * .138, .524, .116]], steel);
      oval('foot-' + s, body, [-s * .601, .421 - s * .097, .496], [.226, .157, .187]);
    } else {
      curve('leg-' + s, royal ? skin : cape ? dark : silk, [[s * .213, 1.476, -.044, .18], [s * .422, .931, s * .188, .171],
        [s * .492, .301, s * .102, .11]], body);
      oval('greave-' + s, body, [s * .449, .692, s * .144 + .065], [.179, .326, .149], 1, 'accent');
      oval('shoe-' + s, dark, [s * .493, .228, s * .111 + .146], [.182, .134, .274]);
      if (crescent) repeat(4, i => box('skirt-' + s + '-' + i, 'accent', [s * (.209 + .049 * i), 1.469 - .112 * i, .251],
        [.399, .13, .071], [.09, 0, s * .218], body));
      else plume('tabard-' + s, [s * .113, 1.621, .163], [s * .266, 1.338, .283], [s * .393, .936, .291], .136, body, accent);
    }
    const key = 'pincer-gauntlet-' + s;
    const handY = h - (bronze ? .453 : .849 + s * .175);
    const x = bronze ? .346 : .847;
    curve(key, royal ? skin : dark, [[s * .328, h - .532, .013, .185], [s * .749, h - .979, .117, .144],
      [s * x, handY, .613, .131]], body);
    oval(key + '-palm', bronze ? steel : dark, [s * x, handY, .648], [.153, .173, .157]);
    if (crescent) repeat(4, i => oval(key + '-scale-' + i, i % 2 ? body : accent, [s * (.556 + .051 * i), h - .528 - .094 * i, .051], [.261, .113, .31]));
    else oval(key + '-shoulder', body, [s * .54, h - .61, .097], [.303, .244, .26], 2, 'accent');
    repeat(3, i => bead(key + '-rivet-' + i, accent, [s * (.437 + i * .09), h - .666, .352], .042));
    if (crested) {
      curve('antler-' + s, ink, [[s * .116, h + .228, .031, .072], [s * .365, h + .483, -.081, .068],
        [s * .436, h + .918, -.242, .009]], accent);
      plume(key + '-spur', [s * .529, h - .591, .211], [s * .834, h - .449, .143],
        [s * 1.205, h - .313, .026], .117, accent, honey);
    } else if (cape) {
      repeat(4, i => plume('lock-' + s + '-' + i, [s * .045, h + .281, .207],
        [s * .363, h + .344 - .082 * i, .055], [s * (.731 + .068 * i), h + .182 - .16 * i, -.511], .098, accent, honey));
    } else if (royal) {
      repeat(4, i => plume(key + '-fringe-' + i, [s * .496, h - .621, -.012],
        [s * .835, h - .548 - .069 * i, -.117], [s * 1.128, h - .526 - .12 * i, -.33], .094, ink, silk));
      twig('brow-spike-' + s, honey, [s * .222, h + .203, .287], [s * .427, h + .077, .373], .071, .006);
    }
    if (s === -1 && crested) {
      for (const back of [true, false]) oval(key + '-shield-' + back, back ? accent : body, [-.839, 1.924, back ? .809 : .861],
        back ? [.503, .669, .121] : [.419, .579, .102], 2, 'accent');
      bead(key + '-ruby', red, [-.83, 1.931, .972], .148);
    } else if (royal && s === -1) {
      twig(key + '-staff', body, [-.96, 1.247, .696], [-.779, 2.726, .687], .057);
      for (const t of sides) plume(key + '-edge-' + t, [-.83, 2.534, .677], [-.81 + t * .186, 2.609, .693],
        [-.81 + t * .399, 2.416, .707], .182, body, ivory);
    } else if (s === 1 || cape) {
      const reach = cape ? 1.413 : crested ? 1.092 : .916;
      const tip = bronze ? [-.98, h + .791, .841] : [s * reach, h + .449, .806];
      const grip = [s * x, handY, .696];
      plume(key + '-edge', grip, [s * x * (bronze ? -.5 : 1.219), handY + .71, .852], tip, cape ? .112 : .091, steel, ice, 'accent');
      twig(key + '-guard', accent, [grip[0] - .221, grip[1] + .161, .747], [grip[0] + .216, grip[1] + .161, .736], .04);
    }
  }
  if (crescent) ring('moon', 'accent', [0, h + .409, .219], .137, [0, 0, 0], .037, honey);
  if (bronze || crested) curve('crest', crested ? '#b44239' : ink, [[0, h + .369, -.061, .087], [.187, h + .614, -.29, .129],
    [.603, h + .386, -.531, .092], [.723, h - .102, -.391, .015]]);
  if (bronze) {
    oval('seat', honey, [0, .212, .091], [.962, .111, .753]);
    bead('monocle', honey, [-.129, h + .046, .336], .073, 'eye');
  }
}

function magi({ anatomy: k, body, accent, oval, curve, bead, plume, eyes, ring, twig }) {
  const arcane = k === 'arcane', time = k === 'chrono';
  const cloak = arcane ? '#9373c8' : time ? '#a52b49' : '#522482';
  const spark = arcane ? '#d8f85c' : time ? honey : '#52f0ef';
  curve('robe', cloak, [[0, .381, 0, .838, .437], [0, .649, 0, .724, .442],
    [0, 1.472, 0, .334, .227], [0, 2.211, 0, .493, .283], [0, 2.453, .013, .224]], body, [1, 0, 0], 15);
  oval('belt', ink, [0, 1.532, 0], [.389, .096, .249]);
  bead('clasp', accent, [0, 1.531, .287], .108);
  oval('face', arcane ? '#5a528a' : time ? '#de9263' : steel, [0, 2.751, .127], [.261, .312, .233], 2);
  eyes(.107, 2.759, .344, .05, spark);
  curve('hood', body, [[0, 2.677, .033, .336, .264], [0, 2.946, .041, .354, .311],
    [.063, 3.257, .031, .239], [time ? .266 : -.123, 3.647, .102, .017]], accent, [1, 0, 0], 12);
  for (const s of sides) {
    repeat(4, i => plume('mantle-' + s + '-' + i, [s * .171, 2.363, -.119],
      [s * (.411 + i * .154), 1.419, -.437], [s * (.51 + i * .289), .424 + .139 * i, -.738], .253, cloak, body));
    plume('shoulder-' + s, [s * .141, 2.09, 0], [s * .452, 2.331, .083],
      [s * (arcane ? .989 : .786), arcane ? 2.916 : 2.587, -.056], .243, body, accent);
    const key = s > 0 ? 'staff-hand' : 'left';
    curve(key + '-sleeve', body, [[s * .341, 2.341, .049, .214], [s * .748, 1.949, .091, .165],
      [s * .863, 1.947, .427, arcane ? .34 : .177]], accent);
    bead(key + '-palm', steel, [s * .863, 1.949, .531], .14);
    bead('mantle-gem-' + s, spark, [s * .255, 2.284, .29], .093);
    if (arcane || time) curve('ear-' + s, accent, [[s * .23, 2.966, .116, .096],
      [s * .479, 3.074, .085, .111], [s * .536, time ? 3.214 : 3.566, .011, .015]]);
    else plume('stole-' + s, [s * .176, 2.91, .27], [s * .262, 2.54, .396], [s * .224, 2.143, .446], .091, ice, steel);
  }
  if (arcane) {
    twig('staff-post', navy, [.824, .289, .613], [.891, 2.928, .489], .041);
    bead('staff-gem', spark, [.881, 2.921, .498], .143, 'eye');
    for (const s of sides) plume('staff-prong-' + s, [.871, 2.677, .496], [.907 + s * .212, 2.908, .549],
      [.883 + s * .117, 3.399, .581], .073, navy, jade);
  } else {
    const cx = time ? .362 : .448, y = time ? 2.431 : 1.706, r = time ? .836 : .618;
    const n = time ? 19 : 16;
    ring('staff-clock', 'accent', [cx, y, .673], r, [0, 0, 0], time ? .066 : .109, time ? honey : ivory);
    repeat(n, i => {
      const a = i * PI * 2 / n;
      const at = radius => [cx + cos(a) * radius, y + sin(a) * radius, .729];
      twig('staff-tick-' + i, time ? honey : ink, at(r - .04), at(r + (time ? .167 : .083)), time ? .078 : .012, .019);
    });
    if (!time) twig('staff-post', navy, [-.924, 1.033, .788], [1.342, 2.182, .633], .051);
    bead('staff-pivot', honey, [cx, y, .682], .117);
  }
}

function flyingMachines({ anatomy: k, body, accent, bead, oval, curve, twig, box, ring, plume }) {
  if (k === 'web-robot') {
    oval('shell', body, [0, 1.741, 0], [.497, .37, .651], 2, 'accent');
    for (const s of sides) repeat(4, i => {
      const z = .699 - i * .438, x = 1.144 + .117 * sin(i);
      const key = (i < 2 ? 'pincer-limb-' : 'track-') + s + '-' + i;
      curve(key, body, [[s * .326, 1.816, .47 * z, .11], [s * .767, 2.167, z * .715, .223],
        [s * x, 1.373, z, .197], [s * (x + .146), .626, 1.316 * z, .143]], navy);
      curve(key + '-strip', accent, [[s * .397, 1.956, .47 * z, .019], [s * .844, 2.146, .717 * z + .183, .036],
        [s * x, 1.34, z + .193, .029], [s * (x + .136), .711, 1.3 * z + .126, .031]], accent, [1, 0, 0], 6, 'eye');
      ring(key + '-roller', 'accent', [s * (x + .151), .527, z * 1.307], .196, [0, PI / 2, 0], .079, ink);
      bead('sensor-' + s + '-' + i, accent, [s * (.135 + .087 * i), 1.78 + i * .065, .621 - i * .112], .062, 'eye');
    });
    return;
  }
  for (const mini of [false, true]) {
    const x = mini ? -.627 : .047, y = mini ? 2.817 : 1.448, z = mini ? -.747 : .261, r = mini ? .485 : 1;
    const key = mini ? 'wing--1-drone-' : 'airframe-';
    const at = (dx, dy, dz) => [x + r * dx, y + r * dy, z + r * dz];
    const tint = mini ? accent : body;
    oval(key + 'cabin', tint, at(0, 0, .091), [.444 * r, .34 * r, .764 * r], 2, 'accent');
    oval(key + 'glass', mini ? honey : ink, at(0, .14, .471), [.397 * r, .224 * r, .351 * r], 1);
    twig(key + 'tail', tint, at(0, -.057, -.337), at(.614, .274, -1.431), .139 * r, .044 * r);
    twig(key + 'hub', steel, at(0, .269, 0), at(0, .643, 0), .078 * r);
    for (const s of sides) {
      plume(key + 'blade-' + s, at(0, .639, 0), at(s * .693, .644, s * .116), at(s * 1.452, .637, s * .253), .067 * r, ink, accent);
      bead(key + 'eye-' + s, mini ? red : honey, at(s * .15, -.027, .798), .057 * r, 'eye');
      box(key + 'skid-' + s, 'accent', at(s * .28, -.337, 0), [.059 * r, .094 * r, 1.074 * r], undefined, steel);
      twig(key + 'strut-' + s, tint, at(s * .226, -.199, 0), at(s * .277, -.328, 0), .036 * r);
    }
  }
  curve('tether', steel, [[0, 1.228, .063, .026], [.261, .42, .173, .019], [1.077, .342, .099, .017],
    [1.219, 1.617, -.077, .016], [.733, 2.479, -.337, .014], [-.61, 2.787, -.746, .019]]);
}

function goblin({ body, accent, oval, curve, twig, plume, eyes }) {
  oval('back', body, [0, 1.402, -.138], [.478, .834, .484], 2);
  oval('head', body, [0, 2.344, .226], [.569, .416, .408], 2);
  eyes(.202, 2.359, .58, .116, honey);
  oval('maw', ink, [0, 2.105, .581], [.123, .129, .072]);
  twig('horn', accent, [0, 2.55, .54], [0, 2.937, .642], .117, .014);
  for (const s of sides) {
    plume('ear-' + s, [s * .196, 2.394, .251], [s * .728, 2.576, .066], [s * 1.518, 2.254, .102], .221, body, jade);
    plume('wing-' + s + '-hook', [s * .264, 2.019, -.168], [s * .887, 2.526, -.341], [s * .708, 3.26, -.182], .182, ink, accent);
    curve('leg-' + s, body, [[s * .096, 1.097, 0, .269], [s * 1.071, 1.112, 0, .341], [s * .565, .29, -.212, .134]]);
    const key = 'pincer-claw-' + s;
    curve(key, body, [[s * .418, 1.991, .039, .156], [s * .642, 1.489, .249, .173],
      [s * .416, .307, .642, .093]], jade);
    oval(key + '-palm', body, [s * .469, .247, .739], [.272, .119, .186]);
    oval('foot-' + s, body, [s * .743, .266, 0], [.369, .147, .246]);
    repeat(4, i => {
      twig(key + '-digit-' + i, accent, [s * (.26 + .137 * i), .246, .784], [s * (.203 + .166 * i), .15, 1.123], .073, .007);
      twig('toe-' + s + '-' + i, accent, [s * (.493 + .14 * i), .249, .166], [s * (.539 + .198 * i), .166, .502], .082, .006);
    });
  }
}

function rider({ body, accent, oval, curve, twig, plume, eyes, bead }) {
  const horse = '#735595';
  oval('horse', horse, [0, 1.176, -.17], [.451, .477, .883], 2);
  curve('neck', horse, [[0, 1.256, .237, .362], [0, 1.685, .49, .272], [0, 1.819, .802, .262]], horse);
  curve('snout', horse, [[0, 1.838, .723, .274], [0, 1.698, .984, .263], [0, 1.459, 1.362, .167]]);
  oval('mask', body, [0, 1.879, .787], [.297, .189, .316]);
  eyes(.196, 1.816, 1.047, .065, honey);
  curve('tail', honey, [[0, 1.476, -.833, .104], [.372, 1.56, -1.136, .175], [.898, 1.088, -1.226, .032]]);
  oval('rider', body, [0, 2.211, -.089], [.412, .65, .312], 2, 'accent');
  oval('helm', body, [0, 2.932, -.091], [.282, .369, .314], 2, 'accent');
  plume('horse-crest', [0, 1.947, .8], [0, 2.081, .582], [0, 2.146, .331], .112, accent, honey);
  for (const s of sides) {
    for (const t of sides) {
      const z = t * .608, x = s * .32;
      const dz = s * t * .174;
      curve('steed-' + s + '-' + t, horse, [[x, 1.242, z - .096, .186], [x, .768, z + .15 * t + dz, .133],
        [x, .269, z + dz, .077]], ink);
      oval('hoof-' + s + '-' + t, ink, [x, .213, z + dz], [.12, .126, .142]);
    }
    bead('eye-rider-' + s, honey, [s * .107, 2.881, .19], .043, 'eye');
    curve('horn-' + s, accent, [[s * .139, 3.059, .109, .084], [s * .368, 3.214, .16, .061], [s * .444, 3.573, .142, .008]]);
    curve('rider-leg-' + s, ink, [[s * .11, 1.784, -.053, .149], [s * .583, 1.354, .211, .147],
      [s * .553, 1.029, -.163, .117]], body);
    const key = 'pincer-rider-' + s;
    curve(key, navy, [[s * .284, 2.447, .031, .171], [s * .731, 2.12, .108, .111], [s * .792, 1.973, .423, .106]], steel);
    oval(key + '-pauldron', body, [s * .473, 2.45, .074], [.279, .217, .284]);
    twig(key + '-lance', accent, [s * .693, 2.404, -.42], [s * 1.129, 1.49, 1.449], .153, .007);
    bead(key + '-hand', steel, [s * .845, 1.95, .391], .139);
  }
}

const builders = {
  ...coastBuilders, ...landBuilders,
  ...skyBuilders,
  ...mechaBuilders,
  ...groveBuilders, ...reefBuilders,
  armor, magi, mechanical: flyingMachines, rider, goblin, vanguard, stone,
  predator: predators, mammal: mammals, bird: birds, fish, pond, insect: insects,
  flower: flowers, garden
};

export function buildWildlife(profile, tools) {
  const build = builders[profile.wildlifeGroup];
  if (!build) return false;
  build(palette(profile, tools));
  return true;
}
