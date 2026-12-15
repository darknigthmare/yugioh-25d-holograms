import { bladeBuilders } from './HologramWildlifeBlade.js';
import { arcanaBuilders } from './HologramWildlifeArcana.js';
import { guardBuilders } from './HologramWildlifeGuard.js';
import { infernoBuilders } from './HologramWildlifeInferno.js';
import { abyssBuilders } from './HologramWildlifeAbyss.js';
import { dracoBuilders } from './HologramWildlifeDraco.js';
import { dawnBuilders } from './HologramWildlifeDawn.js';
import { duskBuilders } from './HologramWildlifeDusk.js';
import { cryptBuilders } from './HologramWildlifeCrypt.js';
import { clanBuilders } from './HologramWildlifeClan.js';
import { psionBuilders } from './HologramWildlifePsion.js';
import { turbineBuilders } from './HologramWildlifeTurbine.js';
import { pistonBuilders } from './HologramWildlifePiston.js';
import { engineBuilders } from './HologramWildlifeEngine.js';
import { cragBuilders } from './HologramWildlifeCrag.js';
import { circuitBuilders } from './HologramWildlifeCircuit.js';
import { aerieBuilders } from './HologramWildlifeAerie.js';
import { emberBuilders } from './HologramWildlifeEmber.js';
import { stormBuilders } from './HologramWildlifeStorm.js';
import { lagoonBuilders } from './HologramWildlifeLagoon.js';
import { faunaBuilders } from './HologramWildlifeFauna.js';
import { mirageBuilders } from './HologramWildlifeMirage.js';
import { scaleBuilders } from './HologramWildlifeScale.js';
import { swarmBuilders } from './HologramWildlifeSwarm.js';
import { gardenBuilders } from './HologramWildlifeGarden.js';
import { trenchBuilders } from './HologramWildlifeTrench.js';
import { wyrmBuilders } from './HologramWildlifeWyrm.js';
import { Shape, ExtrudeGeometry } from 'three';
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

function palette(profile, { sphere, rod, ring, sculpt, plume, eye, box, part }) {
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
  // Raised angular inlays with a closed edge. Use a local origin so mirrored
  // details share their outline and stay attached to the same joint.
  function plate(id, tint, [x, y, z], outline, side = 1, depth = .046, batch = 'accent') {
    const shape = new Shape();
    shape.moveTo(side * outline[0][0], outline[0][1]);
    for (const [u, v] of outline.slice(1)) shape.lineTo(side * u, v);
    shape.closePath();
    part(id, new ExtrudeGeometry(shape, { depth, bevelEnabled: false }), batch, [x, y, z], undefined, undefined, tint);
  }
  return { ...profile, oval, bead, twig, curve, eyes, grin, sculpt, plume, ring, box, plate };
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

function predators({ anatomy: k, stance, body, accent, oval, plume, sculpt, curve, bead, plate }) {
  const tiger = k === 'blaze-tiger' || k === 'snow-tiger';
  const low = k === 'lion', lion = low || k === 'leonine';
  const fox = k === 'foxfire', canine = !tiger && !lion, dog = k === 'watchdog';
  const flame = fox || k === 'blaze-tiger', flower = k === 'rose-wolf';
  const { shoulder: y, head: h, width: w, stride, hingeY, hingeZ } = stance;
  const chest = dog ? .542 : fox ? .37 : lion ? .55 : .476;
  const undercoat = tiger || fox || dog ? ivory : k === 'silver' ? '#729aba' : accent;
  const shade = k === 'silver' ? '#53678b' : k === 'snow-tiger' ? '#27416a' : fox ? '#8e1e23' : '#362132';
  const muzzle = fox ? 1.435 : dog ? 1.322 : canine ? 1.464 : 1.259;

  // The loin narrows between the ribcage and pelvis. A wider near shoulder
  // overlaps the moving foreleg, keeping the scapula attached in profile.
  sculpt('back', [[0,y,-1.153,.145],[0,y+.011,-.835,chest*.89,chest*.94],
    [0,y+.018,-.394,chest*.73,chest*.803],[0,y,.116,chest*.98,chest*1.067],
    [0,y+.061,.382,chest,chest*1.116],[0,h-.223,.574,w*.76],[0,h,.675,w*.74]],
    body, {steps:16, radial:14, ventral:undercoat, ventralAxis:[0,-1,0]});
  sculpt('breast', [[0,y-.32,.51,chest*.17],[0,y-.078,.739,chest*.714,.132],
    [0,y+.206,.818,chest*.691,.149],[0,h-.151,.816,w*.531,.129]],
    undercoat, { steps:7, radial:9, tip:body });
  oval('skull', body, [0,h,.677], [w,w*.92,.418], 2);
  curve('muzzle-bridge', body, [[0,h+.021,.735,w*.79,.265],[0,h-.021,1.034,w*.485,.154],
    [0,h-.086,muzzle-.051,w*.273,.087]], undercoat, [1,0,0], 12);
  oval('nose', shade, [0,h-.069,muzzle], [w*.22,.069,.068], 0, 'dark');
  curve('jaw-mandible', undercoat, [[0,hingeY,hingeZ,w*.515,.119],[0,h-.248,1.051,w*.409,.079],
    [0,h-.241,muzzle-.092,w*.217,.052]], ivory, [1,0,0], 10);
  curve('jaw-tongue', '#75253a', [[0,hingeY,hingeZ,w*.344,.062],[0,h-.157,1.063,w*.39,.061],
    [0,h-.183,muzzle-.091,w*.209,.032]], '#da6e73', [1,0,0], 9, 'dark');

  for (const s of sides) {
    const sx = s * w;
    const hip = chest * .685, elbow = chest * .855;
    const reach = low ? 1.022 + s * stride : .489 + s * stride;
    const rear = low ? -.119 - s*.13 : -.698 - s * stride;
    for (const front of [false, true]) {
      const leg = (front ? 'predator-paw-' : 'hind-') + s;
      const end = front ? reach : rear;
      const x = s * (front ? elbow : low ? .536 : chest*.804);
      const limb = front ? [[s*hip,y,.42,chest*.48],[x,y*.794,low ? .416 : .31,chest*.405],
        [x,y*.584,low ? .468 : .34,chest*.293],[x,.302,end-.057,.102],[x,.203,end,.11]]
        : [[s*hip,y,-.727,chest*.469],[x,y*.798,-.598,chest*.56],
          [x,y*.605,low ? -.21 : -.497,chest*.349],[x,.381,low ? -.593 : rear-.182,.113],[x,.204,end,.102]];
      sculpt(leg, limb, body, { steps:10, radial:9, tip:undercoat });
      oval(leg+'-paw',undercoat,[x,.193,end+.064],[.185,.112,.209],0);
      repeat(3, i => {
        const t = i - 1, z = end + .212 - Math.abs(t)*.032;
        oval(leg+'-toe-'+i,ivory,[x+t*.117,.173,z],[.084,.085,.119],0);
        curve(leg+'-claw-'+i,shade,[[x+t*.117,.18,z+.076,.031],[x+t*.122,.163,z+.139,.022],
          [x+t*.124,.134,z+.162,.003]],ink,[1,0,0],4,'dark');
      });
    }
    oval('haunch-'+s,body,[s*hip,y-.044,-.695],[chest*.511,chest*.762,chest*.683],1);
    oval('shoulder-'+s,body,[s*hip,y+.062,.379],[chest*.477,chest*.813,chest*.595],k==='blaze-tiger' ? 0 : 1);
    const ex = sx * .466, ez = 1.033;
    if (low) {
      curve('sleep-'+s,ink,[[sx*.202,h+.057,1.097,.011],[ex,h+.018,ez+.022,.026],
        [sx*.705,h+.112,.975,.012]],ink,[0,1,0],6);
    } else {
      oval('socket-'+s,shade,[ex,h+.063,ez],[.139,.103,.056],0,'dark');
      oval('iris-'+s,k==='silver' ? '#65e1fe' : honey,[ex,h+.054,ez+.034],[.094,.077,.034],0,'eye');
      oval('pupil-'+s,ink,[ex-s*.011,h+.059,ez+.068],[canine ? .044 : .024,.063,.009],0,'dark');
      bead('glint-'+s,ice,[ex-s*.026,h+.087,ez+.071],.016,'eye');
      curve('brow-'+s,body,[[sx*.122,h+(fox ? .166 : .092),1.082,.022],[ex,h+.154,ez+.04,.071],
        [sx*.798,h+(dog ? .235 : .181),.873,.024]],shade,[0,1,0],7);
    }
    oval('cheek-'+s,ivory,[sx*.215,h-.142,muzzle-.119],[w*.293,.112,canine ? .18 : .138],1);
    if (!low) curve('canine-'+s,ivory,[[sx*.275,h-.167,muzzle-.122,.047],
      [sx*.272,h-.26,muzzle-.084,.036],[sx*.223,h-(tiger || k==='silver' ? .402 : .304),muzzle-.056,.004]],
      '#d7b374',[1,0,0],7);
    repeat(canine ? 2 : 3, i => {
      const root = [sx*.369,h-.159-i*.023,muzzle-.083,.012];
      curve('whisker-'+s+'-'+i,ivory,[root,[sx*.782,h-.117-i*.063,muzzle-.157,.009],
        [sx*1.369,h-.088-i*.105,muzzle-.313,.003]],accent,[0,1,0],4);
    });
    if (canine) {
      const tip = dog ? [s*.627,h-.243,.548] : [s*(fox ? .635 : .46),h+(fox ? .746 : .662),.406];
      plume('ear-'+s,[sx*.35,h+.155,.64],[sx*.834,h+.324,.59],tip,dog ? .237 : .171,body,shade);
      plume('inner-ear-'+s,[sx*.508,h+.235,.697],[sx*.849,h+.352,.636],
        [tip[0]*.908,tip[1]+(dog ? .106 : -.112),tip[2]+.103],.085,undercoat,accent);
      repeat(2,i=>plume('tuft-'+s+'-'+i,[sx*.541,h-.131,.694],[sx*.889,h-.112-i*.122,.696],
        [sx*(1.293-i*.147),h-.201-i*.154,.504],.108,body,undercoat));
    } else {
      oval('ear-'+s,body,[sx*.789,h+.302,.598],[.154,.172,.115],0);
      oval('inner-ear-'+s,shade,[sx*.816,h+.327,.661],[.097,.12,.077],0,'dark');
    }
    if (tiger || k==='timber') repeat(4,i=>plume('stripe-'+s+'-'+i,[s*.107,y+.428,-.704+i*.291],
      [s*chest*.757,y+.294,-.634+i*.288],[s*chest*.914,y-.087+(i%2)*.093,-.701+i*.295],.081,shade,ink));
    if (tiger) repeat(3,i=>plume('cheek-mark-'+s+'-'+i,[sx*.996,h+.092-i*.089,.633],
      [sx*.867,h+.049-i*.086,.833],[sx*.507,h-.036-i*.076,.979],.043,ink,shade));
    if (k==='blaze-tiger') repeat(4,i=>plume('mane-'+s+'-'+i,[sx*.49,h-.363,.466],
      [sx*(.817+i*.161),h+.017,.332-i*.066],[sx*(1.051+i*.159),h+.706-i*.164,-.146],.159,red,honey));
  }
  if (lion || k==='silver' || flower) {
    const n = low ? 13 : lion ? 17 : flower ? 10 : 12;
    around(n,(a,i)=>{
      const reach = low ? .803 : lion ? .993 : .774;
      const point = (r,z) => [sin(a)*r,h+cos(a)*r,z];
      plume('ruff-'+i,point(.21,.656),point(w*.991,.59),point(reach+.073*sin(i*4),.215),
        lion ? .241 : .179,body,accent);
      if (flower) bead('berry-'+i,accent,point(.487,.64),.077);
    });
  }
  repeat(fox ? 3 : 1, i => {
    // Spread the brush tails around the haunches instead of stacking them.
    const side = fox ? i-1 : 1;
    const lift = low ? .682 : dog ? 1.894 : tiger ? 1.878 : fox ? 2.085+(i%2)*.589 : 1.842;
    const x = side * (fox ? 1.069 : 1.137), radius = flame ? .268 : canine && !dog ? .198 : .09;
    sculpt('tail-'+i,[[0,y+.031,-.883,.112],[x*.469,y-.222,-1.172,.121],
      [x,y-.143,-1.061,radius],[x*1.082,lift*.836,-.692,radius*.763],
      [x*.842,lift,-.499,.023]],body,{steps:15,radial:8,axis:[1,0,0],tip:flame ? honey : accent});
    if (lion) oval('tail-plume',accent,[x*.842,lift,-.499],[.145,.204,.132],1);
  });
  if (dog) {
    oval('collar',accent,[0,h-.41,.583],[.493,.117,.458]);
    bead('badge',honey,[0,h-.515,.989],.148);
    plate('badge-sign',shade,[0,h-.514,1.135],[[0,.091],[.064,.01],[0,-.097],[-.064,.01]],1,.018,'dark');
  }
  if (tiger) repeat(3,i=>plume('mark-'+i,[(i-1)*.16,h+.342,.822],[(i-1)*.127,h+.309,.963],
    [(i-1)*.076,h+.155,1.092],.051,ink,ink));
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

function birds({ anatomy: k, flight, body, accent, oval, plume, curve, bead, sculpt }) {
  const { head: h, depth: z, radius: r, width: w, shoulder: y, root, reach, rise, hingeY, hingeZ } = flight;
  const fan = k === 'peacock', owl = k === 'owl', chick = k === 'chick', crane = k === 'crane';
  const crow = k === 'crow', hen = k === 'hen', duck = k === 'duck', sun = k === 'sunbird';
  const penguin = k === 'penguin', webbed = duck || penguin || chick;
  const raptor = k === 'falcon' || k === 'mountain-hawk', hook = owl || raptor;
  const folded = rise < 0;
  const trim = crane || penguin || chick ? ice : crow ? '#625c96' : duck ? '#ae6534' : ivory;
  const shade = sun ? '#942535' : fan ? '#173969' : crow ? '#101528' : ink;
  const length = crane ? .83 : duck ? .553 : crow ? .526 : owl ? .201 : hook ? .264 : .319;
  const bill = crow ? '#686289' : fan ? ivory : honey;
  const floor = crane ? 1.213 : chick || penguin ? .251 : duck ? .554 : .628;
  const back = hen || duck || crane || crow;
  const keel = back ? .708 : .535;

  // A continuous ventral colour follows the breast. There is no second
  // intersecting skin to flicker around the pale belly as the camera moves.
  sculpt('breast', [[0,floor,-.171,w*.241,.193],[0,floor+.145,-.156,w*.688,keel*.717],
    [0,(floor+y)*.544,-.085,w,keel],[0,y,.037,w*.927,.523],
    [0,y+.188,.092,w*.722,.401],[0,y+.257,.115,w*.476,.264]],body,
    { steps:15, radial:20, ventral:trim, ventralAxis:[0,0,1] });
  const nape = crane ? [[0,y-.168,.182,.267],[0,2.211,.217,.167],[0,2.513,.017,.142],
    [0,2.817,.101,.152],[0,h,z,.209]] : [[0,y-.074,.041,w*.463],[0,y+.141,z*.443,w*.527],
    [0,h-.176,z*.848,r*.829],[0,h,z,r*.502]];
  sculpt('nape',nape,body,{steps:10,radial:12,ventral:crane ? ice : trim,ventralAxis:[0,0,1]});
  oval('skull',body,[0,h,z],[r,r*.931,r],2);
  const tip = Math.min(1.556,hingeZ+length);
  const spread = duck ? .221 : crane ? .083 : chick ? .147 : .123;
  const end = hook ? -.254 : duck ? -.139 : -.159;
  // Upper and lower bills share the same root inside the cranium.
  curve('beak',bill,[[0,h-.052,hingeZ,spread,.122],[0,h-.061,hingeZ+length*.381,spread*.987,.101],
    [0,h-.094,tip-.056,spread*(duck ? .917 : .426),.051],[0,h+end,tip,duck ? .126 : .009,.014]],
    crow ? ink : '#b96138',[1,0,0],10);
  curve('jaw-bill',crow ? ink : '#b86434',[[0,hingeY,hingeZ,spread,.081],
    [0,h-.176,hingeZ+length*.446,spread*.846,.043],[0,h-.16,tip-.048,duck ? .143 : .007,.012]],
    bill,[1,0,0],9);
  curve('jaw-lining','#582138',[[0,hingeY,hingeZ,spread*.757,.055],[0,h-.129,hingeZ+length*.398,spread*.88,.034],
    [0,h-.142,tip-.073,.021,.006]],'#b65263',[1,0,0],6,'dark');
  if (fan) repeat(15, i => {
    const a = (i-7)*.183, point = (t,d=0) => [sin(a)*t*1.49,1.053+cos(a)*t*2.49,-.77*t+d];
    plume('train-'+i,point(.068),point(.721),point(1),.205,i%2 ? jade : '#257792',accent);
    oval('ocellus-'+i,honey,point(.911,.036),[.102,.135,.067],0);
    oval('iris-'+i,shade,point(.921,.092),[.067,.101,.037],0,'dark');
  });
  const count = {crow:8,crane:9,falcon:8,sunbird:7,'mountain-hawk':7,penguin:6}[k] || 5;
  for (const s of sides) {
    const eyeX = owl ? .249 : r*.529, eyeZ = z + r*(owl ? .96 : .808);
    if (owl) {
      oval('disk-'+s,ivory,[s*.258,h,z+.419],[.334,.387,.198],1);
      plume('tuft-'+s,[s*.157,h+.15,z+.493],[s*.417,h+.393,z+.284],[s*.635,h+.781,z-.128],.166,body,ink);
      repeat(3,i=>plume('cheek-spot-'+s+'-'+i,[s*(.218+i*.089),h-.221,z+.565],
        [s*(.219+i*.091),h-.261,z+.53],[s*(.256+i*.07),h-.328,z+.428],.042,body,shade));
    }
    const er = owl ? .179 : chick ? .109 : r*.221;
    oval('socket-'+s,shade,[s*eyeX,h+.066,eyeZ],[er*1.246,er*1.314,er*.721],1,'dark');
    oval('iris-'+s,raptor ? '#93e6fe' : crow ? '#cc91fc' : honey,
      [s*eyeX,h+.066,eyeZ+er*.496],[er*.942,er,er*.359],0,'eye');
    oval('pupil-'+s,ink,[s*(eyeX-er*.087),h+.076,eyeZ+er*.74],[er*.549,er*.747,er*.237],0,'dark');
    bead('glint-'+s,ice,[s*(eyeX-er*.29),h+.069+er*.379,eyeZ+er*.959],er*.194,'eye');
    if (raptor || crow || duck) plume('brow-'+s,[s*.033,h+.137,z+r*.987],
      [s*eyeX,h+.198,z+r*.892],[s*r*1.159,h+.304,z-.037],.069,raptor ? ivory : body,accent);
    if (penguin || chick) curve('mask-'+s,ice,[[s*.108,h-.208,z+r*.67,.118],
      [s*eyeX,h-.073,z+r*.712,.154],[s*r*.714,h+.132,z+r*.514,.084]],trim);
    if (duck || crane || penguin) curve('collar-'+s,crane ? ink : ivory,[[0,y+.132,z*.443+w*.586,.049],
      [s*w*.479,y+.151,z*.443+w*.363,.052],[s*w*.56,y+.213,z*.457,.031]],body,[0,1,0],6);
    if (!fan) repeat(3,i=>{
      const x=s*w*(.381+i*.129);
      plume('mantle-'+s+'-'+i,[x*.687,y+.12,.264],[x,y-.081,.502-.064*i],
        [x*1.227,y-.362+.049*i,.388-.087*i],.087,body,i===2 ? accent : trim);
      if (owl || raptor || crow) plume('breast-spot-'+s+'-'+i,[x*.312,y-.115-i*.196,.413],
        [x*.451,y-.226-i*.171,crow ? .589 : .481],[x*.494,y-.264-i*.162,.312],.055,body,shade);
    });
    if (raptor || crow) plume('temple-fan-'+s,[s*r*.591,h+.067,z+r*.61],
      [s*r*.977,h-.114,z+r*.039],[s*r*1.129,h-.25,z-r*.591],.097,body,accent);

    // The humerus reaches the wrist. Long flight feathers fan from it,
    // and a second layer of coverts hides the roots in the folded pose.
    const key = 'wing-'+s+'-';
    const wrist = [s*reach*.726,y+rise*.429,folded ? -.346 : -.218];
    sculpt(key+'shoulder',[[s*root,y,-.124,.159],[s*reach*.54,y+.128,-.143,.236,.191],
      [...wrist,.184,.138],[s*reach*.904,y+rise*.809,-.347,.043]],body,
      { axis:[0,1,0],steps:8,radial:9,tip:accent });
    repeat(count,i=>{
      const t = i/(count-1);
      const x = reach - t*(folded ? .319 : .691);
      const point = [s*x,y+rise-t*(folded ? .308 : 1.491),-.348-t*(folded ? .318 : .147)];
      const mid = [s*x*.809,y+rise*.343-t*(folded ? .348 : .747),-.213-.087*t];
      const base = [s*root,y-.28*t,-.082-t*.044];
      const color = i%3===0 ? (crane ? shade : trim) : accent;
      plume(key+'primary-'+i,base,mid,point,folded ? .18 : .195,body,color);
      if (i%2===0) {
        const q = [s*x*.896,y+rise*.542-t*(folded ? .474 : 1.091),-.236-t*.095];
        plume(key+'covert-'+i,[s*root,y+.037-t*.235,-.04],
          [s*x*.658,y+rise*.242-t*.415,-.109],q,.147,color,body);
      }
    });
    if (!fan) curve(key+'leading-edge',trim,[[s*root,y+.097,-.051,.038],[s*reach*.558,y+.289,-.045,.05],
      [s*reach*.759,y+rise*.451+.119,-.156,.032],[s*reach*.949,y+rise*.951,-.313,.007]],accent,[0,0,1],6);

    const leg = 'leg-'+s, legY = floor+.157, footY = crane && s<0 ? .81 : .206;
    const forward = crane && s<0 ? .359 : (crow || raptor ? s*.137 : s*.052);
    const ankle = webbed ? .301 : crane ? .191 : .269;
    curve(leg,crow ? '#69628f' : '#bc7031',[[s*w*.351,legY,-.046,.106],[s*ankle,(legY+footY)*.55,-.182,.062],
      [s*ankle,footY,forward,.058]],crow ? '#756894' : honey);
    if (!fan) oval(leg+'-breeches',body,[s*w*.379,floor+.073,-.102],[.173,.228,.179],0);
    if (webbed) oval('webbed-'+s,honey,[s*ankle,footY-.05,forward+.183],[.227,.059,.238],1);
    repeat(3,i=>{
      const dx = (i-1)*.188, x=s*ankle;
      curve('claw-'+s+'-'+i,crow ? '#736a9c' : honey,[[x,footY,forward,.057],
        [x+dx*.551,footY-.027,forward+.171,.046],[x+dx,footY-.078,forward+.29,.033],
        [x+dx*1.106,footY-.127,forward+.332,.006]],webbed ? honey : ink,[1,0,0],6);
    });
    if (!webbed && !fan) curve(leg+'-spur',honey,[[s*ankle,footY,forward,.039],
      [s*ankle,footY-.018,forward-.109,.033],[s*ankle,footY-.112,forward-.185,.007]],ink);
    if (hen) oval('wattle-'+s,red,[s*.083,h-.239,.818],[.086,.171,.067],1);
  }
  if (hen || crane || sun) repeat(crane ? 1 : 4, i =>
    oval('comb-'+i,red,[0,h+r*.948,.109+z-.119*i],[.117,crane ? .066 : .196-.011*i,.137],1));
  if (fan || duck || sun || chick) repeat(3,i=>plume('crest-'+i,[0,h+r*.645,z],
    [(i-1)*.12,h+r+.091,z-.149],[(i-1)*.197,h+r+(chick ? .151 : .383),z-.517],
    .088,body,accent));
  if (!fan && !chick) repeat(hen ? 7 : 5,i=>{
    const t = hen ? (i-3)/3 : (i-2)/2;
    const up = hen || duck;
    plume('tail-'+i,[0,floor+.368,-.246],[t*.259,floor+(up ? .958 : .337),-.711],
      [t*.512,up ? floor+1.419-.477*Math.abs(t) : (sun ? .194 : floor*.587)+t*t*.229,
        -1.376+.253*t*t],hen ? .183 : .156,body,i%2 ? accent : shade);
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

// The local side view has an extended throat and closed muzzle. The upper
// and lower arcs of the large silver prop share one outline at all angles.
function alligator({ body, accent, oval, bead, plume, curve, twig, sculpt, plate }) {
  const shadow = '#131a26', lining = '#ffca88', hide = '#41762e';
  sculpt('back', [[0,1.11,-.07,.326],[0,1.62,0,.238],[0,2.069,.022,.469,.3],
    [0,2.271,.066,.527,.282],[0,2.502,.114,.211],[0,2.851,.17,.201],
    [-.079,3.109,.277,.241]], hide, { radial: 14, steps: 17, tip: body, ventral: lining, ventralAxis: [0,0,1] });
  curve('throat', lining, [[0,2.246,.284,.191,.073],[0,2.525,.276,.165,.072],
    [-.017,2.898,.347,.176,.061],[-.108,3.113,.554,.187,.064]], ivory);
  for (let i = 0; i < 4; i++) {
    const y = 2.41 + i*.132, z = .314 + i*i*.009;
    curve('throat-fold-'+i, '#7f5439', [[-.144,y+.034,z,.008],[0,y,z+.035,.011],[.144,y+.034,z,.008]],
      '#7f5439', [0,1,0], 5);
  }
  oval('skull', body, [-.073,3.16,.382], [.382,.392,.397], 1);
  curve('muzzle', body, [[-.059,3.194,.518,.323,.224],[-.125,3.141,.855,.265,.19],
    [-.236,3.038,1.096,.18,.129],[-.316,3.023,1.206,.133,.102]], '#84bb44', [1,0,0], 12);
  curve('jaw-lower', lining, [[-.056,3.071,.456,.294,.217],[-.096,2.96,.715,.259,.224],
    [-.204,2.858,.959,.196,.217],[-.267,2.963,1.12,.163,.066],[-.331,2.971,1.203,.095,.029]], ivory);
  curve('jaw-chin', lining, [[-.154,2.862,.858,.197],[-.207,2.72,.926,.123],[-.251,2.57,.968,.041]], ivory);
  plate('helm-visor', shadow, [-.072,3.307,.616],
    [[-.444,.088],[-.255,.361],[.006,.303],[.298,.388],[.421,.124],[.243,-.098],[0,.066],[-.163,-.041]],1,.082);
  plume('streamer',[-.074,3.539,.294],[.608,3.401,-.321],[1.429,3.012,-.584],.097,ink,shadow);
  for (const s of sides) {
    curve('smirk-'+s,shadow,[[-.07+s*.306,3.177,.585,.007],[-.093+s*.259,3.037,.823,.019],
      [-.185+s*.224,2.937,.991,.016],[-.316+s*.106,2.971,1.204,.009]], shadow, [0,1,0], 6);
    oval('nostril-'+s,shadow,[-.293+s*.077,3.116,1.177],[.036,.028,.03],0,'dark');
    plate('socket-'+s,shadow,[-.129,3.21,.874],
      [[.057,.01],[.103,.088],[.252,.139],[.197,.031],[.109,-.008]],s,.029);
    plate('iris-'+s,'#d0f75d',[-.129,3.21,.901],
      [[.082,.012],[.119,.069],[.227,.117],[.171,.027]],s,.021,'eye');
    plate('pupil-'+s,ink,[-.129,3.21,.919],
      [[.127,.046],[.153,.081],[.154,.023]],s,.009,'dark');
    plume('brow-'+s,[-.095,3.221,.894],[-.102+s*.237,3.415,.739],[-.071+s*.398,3.437,.433],.066,body,hide);
    plate('helmet-flare-'+s,shadow,[-.067,3.235,.473],
      [[.193,.151],[.387,.13],[.526,-.102],[.473,-.087],[.622,-.327],[.411,-.24],[.286,-.287]],s,.082);
    curve('visor-piping-'+s,accent,[[-.079,3.598,.714,.02],[-.085+s*.287,3.584,.686,.03],
      [-.063+s*.391,3.319,.582,.024],[-.04+s*.523,3.126,.559,.013]]);
    bead('temple-gem-'+s,'#7e69fd',[-.046+s*.359,3.254,.633],.087,'eye');
    plume('temple-spur-'+s,[-.061+s*.247,3.434,.667],[-.035+s*.493,3.602,.417],
      [s*.688,3.731,.121],.086,steel,ice,'accent');
    plume('cheek-tusk-'+s,[-.065+s*.377,3.152,.487],[-.082+s*.379,2.986,.626],
      [-.122+s*.229,2.778,.756],.066,steel,ivory,'accent');
    plume('ribbon-'+s,[s*.063,3.493,.266],[.601,3.232+s*.069,-.303],
      [1.384,2.67+s*.257,-.737],.087,shadow,ink);
    plate('brow-silver-'+s,steel,[-.081,3.355,.741],
      [[0,.046],[.194,.126],[.296,.133],[.267,.077],[.113,.064],[.015,-.011]],s,.026);
    plume('crown-glint-'+s,[-.128+s*.187,3.554,.604],[-.293+s*.224,3.521,.839],
      [-.382+s*.271,3.371,1.103],.053,ice,steel);
    plate('vest-'+s,shadow,[0,2.205,.301],[[0,.06],[.213,.181],[.301,.336],[.538,.345],
      [.452,-.021],[.187,-.215],[0,-.308]],s,.084,'dark');
    curve('vest-piping-'+s,accent,[[s*.566,2.493,.293,.022],[s*.267,2.282,.407,.031],
      [0,1.933,.407,.035]],'#ff4828');
    for (let i = 0; i < 4; i++) plate('scute-'+s+'-'+i,lining,[0,1.152+i*.187,.241],
      [[0,.147],[.217,.191],[.182,.018],[0,-.034]],s,.039);
    plate('tailcoat-'+s,shadow,[0,1.187,.284],[[0,.201],[.43,.154],[.301,-.154],[.097,-.26],[0,-.395]],s,.104);
    curve('waist-band-'+s,accent,[[0,.892,.394,.035],[s*.211,1.192,.393,.037],[s*.427,1.299,.262,.027]]);
    const key='pincer-limb-'+s, free=s>0;
    const x=free ? .737 : -.834, y=free ? 1.342 : 1.391;
    const elbow=free ? [1.104,1.827,-.172,.187]:[-.941,1.864,.164,.203];
    sculpt(key,[[s*.402,2.233,.003,.194],[s*.677,2.252,0,.287],elbow,
      [x+s*.186,y+.044,.297,.171],[x,y,.654,.126]], body,
      { radial: 12, steps: 11, tip: hide, ventral: lining, ventralAxis: [0,0,1] });
    oval(key+'-shoulder',hide,[s*.665,2.298,.056],[.302,.28,.301]);
    plate(key+'-rim',shadow,[s*.613,2.358,.299],[[.062,.176],[.192,.219],[.331,.152],[.131,.059],[-.248,-.133],[-.16,.058]],s,.067);
    for (let i=0;i<2;i++) plume(key+'-spur-'+i,[s*(.555+i*.041),2.464-i*.112,.316],
      [s*(.716+i*.051),2.559-i*.119,.382],[s*(.913+i*.065),2.661-i*.131,.435],.063,steel,ice,'accent');
    oval(key+'-fist', body,[x,y,.637],[.297,.24,.232]);
    for (let i=0;i<4;i++) {
      const h=y+.159-i*.098;
      curve(key+'-knuckle-'+i,hide,[[x-s*.174,h,.708,.055],[x,h,.834,.069],
        [x+s*.161,h+.011,.791,.061]],body,[0,1,0],6);
      if (free) {
        plume(key+'-claw-'+i,[x-.127,h,.75],[x-.252,h+.029,.909],[x-.387,h+.12,.948],.049,steel,ivory);
        plate(key+'-scale-'+i,honey,[x+.094,h,.864],[[0,.015],[.067,.061],[.113,.046],[.07,-.004]],1,.029);
      }
    }
    curve(key+'-thumb',body,[[x+s*.194,y+.057,.568,.086],[x+s*.067,y+.217,.702,.083],
      [x-s*.063,y+.177,.852,.048]],hide);
    for (let i=0;i<3;i++) curve(key+'-scale-band-'+i,hide,
      [[s*(.799+i*.081),2.271-i*.119,.177,.009],[s*(.911+i*.077),2.187-i*.124,.21,.017],
        [s*(1.027+i*.049),2.139-i*.114,.035,.009]],'#375021',[0,1,0],5);
    const lift=-.072*s;
    curve('leg-'+s,body,[[s*.199,1.12,-.068,.281],[s*.45,.739+lift,-s*.226,.267],
      [s*.47,.23,.049,.148]],hide);
    oval('foot-'+s,hide,[s*.468,.183,.159],[.251,.126,.287]);
    for(let i=-1;i<=1;i++) twig('toe-'+s+'-'+i,ivory,[s*.467+i*.123,.185,.33],
      [s*.481+i*.153,.122,.581],.067,.011);
  }
  sculpt('tail',[[0,1.153,-.151,.277],[.619,.768,-.553,.282],[1.236,.948,-.627,.226],
    [1.345,1.714,-.634,.228],[1.184,2.185,-.674,.102],[.763,2.351,-.517,.041],[.521,2.236,-.393,.01]],
    hide,{radial:14,steps:20,ventral:lining,ventralAxis:[-1,0,0]});
  for(let i=0;i<3;i++) plume('tail-fin-'+i,[.701+.197*i,.824+.066*i,-.548],
    [.803+.208*i,1.041+.12*i,-.619],[.922+.19*i,1.201+.123*i,-.707],.082,hide,steel);
  const key='pincer-emblem--1';
  twig(key,honey,[-.951,1.043,.743],[-.671,1.772,.831],.062);
  plume(key+'-crossguard',[-1.076,1.975,.821],[-.701,1.774,.865],[-.516,1.462,.921],.112,honey,ivory);
  plate(key+'-sweep',ice,[0,0,.798],[[-.756,1.814],[-.542,1.981],[.188,2.301],
    [.743,2.676],[1.161,3.163],[1.437,3.771],[1.395,3.103],[1.263,2.694],
    [.987,2.332],[.419,1.972],[-.582,1.539]],1,.071,'body');
  plate(key+'-inlay',shadow,[0,0,.869],[[-.756,1.814],[-.542,1.981],[.188,2.301],
    [.743,2.676],[1.161,3.163],[1.437,3.771],[1.196,3.032],[.835,2.508],
    [.278,2.122],[-.666,1.675]],1,.016,'dark');
  plate(key+'-scroll',shadow,[0,0,.87],[[.174,2.168],[.521,2.353],[.627,2.324],
    [.679,2.188],[.624,2.11],[.549,2.092],[.498,2.121],[.581,2.147],
    [.562,2.216],[.486,2.201],[.371,2.134]],1,.018,'dark');
  for(let i=0;i<3;i++) plate(key+'-notch-'+i,shadow,[-.537+i*.197,1.772+i*.091,.868],
    [[-.051,.018],[.033,.067],[.111,-.084]],1,.014,'dark');
  bead(key+'-clasp',honey,[-.718,1.733,.902],.086);
}


// Only this group is informed by the project's five local cropped cards.
function vanguard(tools) {
  const { anatomy: k, body, accent, eyes, oval, bead, plume, curve, twig, sculpt, plate } = tools;
  if (k === 'gator') return alligator(tools);
  if (k === 'tide-jaws') {
    // The supplied pose bends away behind the skull. Keep the coil and its
    // transverse ridges high in the water, clear of the animated lower jaw.
    const spine = [[-1.317,3.326,-.265,.018],[-.864,3.531,-.634,.097],[-.235,3.599,-.829,.189],
      [.301,3.351,-.966,.244],[.577,2.759,-1.022,.318],[.767,2.384,-.744,.393],
      [.648,2.15,-.283,.384],[.324,2.318,.197,.381],[0,2.684,.496,.337]];
    sculpt('scaled-spine', spine, '#1f3850',
      { steps: 25, radial: 12, tip: '#3a5064', ventral: '#101c2b', ventralAxis: [0,1,0] });
    for (let i=1;i<spine.length-1;i++) {
      const [x,y,z,r]=spine[i], [a,b,c]=spine[i-1], [e,f,g]=spine[i+1];
      const section=(t,scale)=>[x+t*(e-a),y+t*(f-b),z+t*(g-c),r*scale];
      curve('armor-'+i,navy,[section(-.192,1.14),section(-.131,1.18),section(.208,1.014)],
        '#111a2a',[0,0,1],9,'dark');
      curve('flange-'+i,steel,[section(-.197,1.156),section(-.128,1.194)],navy,[0,0,1],8,'body');
    }
    oval('skull', body, [0, 2.671, .548], [.419, .347, .369], 1, 'accent');
    curve('rostrum', '#0d1729', [[0,2.714,.558,.402,.266],[-.225,2.737,1.062,.327,.195],
      [-.623,2.741,1.333,.248,.146],[-.939,2.627,1.424,.153,.129]], '#405b72', [1,0,0], 14, 'dark');
    curve('palate','#2d2632', [[.049,2.587,.638,.27,.151],[-.215,2.557,1.116,.311,.074],
      [-.619,2.574,1.353,.18,.073],[-.907,2.501,1.434,.112,.039]]);
    curve('jaw-chin',body,[[0,2.718,.551,.294,.199],[.13,2.27,.611,.287,.175],[.264,1.547,.762,.22,.17],
      [.257,.831,1.015,.152,.144],[.173,.671,1.277,.096,.036]],steel,[1,0,0],12);
    curve('jaw-gums','#471b2d',[[0,2.658,.696,.253,.114],[.118,2.21,.796,.231,.12],[.237,1.518,.928,.179,.133],
      [.202,.829,1.131,.123,.066],[.178,.718,1.269,.081,.037]],'#20101b',[1,0,0],10,'dark');
    for (const s of sides) {
      // Follow the bend in the head with separate rows on both sides.
      repeat(10,i=>{
        const t=i/9;
        const x=.023-.951*t+s*(.288-.202*t);
        const y=2.537-.052*t+.026*sin(PI*t);
        const z=.729+(.73+.103*sin(PI*t))*t;
        const length=i===6 ? .332 : .133+.052*(i%2);
        curve('fang-'+s+'-'+i,steel,[[x,y,z,.057],[x-.021,y-length*.599,z+.022,.037],
          [x+.022,y-length,z+.046,.004]],ivory,[1,0,0],5);
        const j=.073+.161*sin(t*2)+s*(.245-.131*t);
        const h=2.473-1.712*t, d=.763+.363*t+.066*t*t;
        curve('jaw-fang-'+s+'-'+i,'#839fbe',[[j,h,d,.057],[j-.027,h+.037,d+.089,.036],
          [j-.094,h+.024,d+.168-.05*t,.004]],ice,[1,0,0],5);
      });
      curve('jaw-bone-'+s,navy,[[s*.309,2.62,.626,.077],[.174+s*.261,2.129,.693,.079],
        [.244+s*.207,1.511,.823,.063],[.267+s*.121,.823,1.028,.031],[.186+s*.078,.667,1.278,.009]],steel);
      curve('jaw-lip-'+s,'#405666',[[s*.262,2.588,.794,.043],[.109+s*.241,2.179,.818,.041],
        [.22+s*.179,1.499,.959,.029],[.262+s*.124,.824,1.137,.018]],navy);
      curve('brow-ridge-'+s,navy,[[-.817+s*.087,2.753,1.398,.047],[-.388+s*.242,2.944,1.19,.074],
        [.076+s*.336,3.019,.812,.083],[.292+s*.413,2.813,.182,.012]],steel);
      curve('temple-'+s,ink,[[-.17+s*.277,2.712,1.149,.027],[.037+s*.359,2.805,.891,.143],
        [.127+s*.414,2.852,.614,.021]],'#050b16');
      curve('slit-'+s,accent,[[-.134+s*.326,2.729,1.131,.015],[.036+s*.46,2.811,.922,.079],
        [.161+s*.423,2.861,.689,.008]],'#1dc6ba',[0,1,0],9,'eye');
      curve('gill-flute-'+s,navy,[[s*.313,2.605,.752,.058],[.101+s*.436,2.491,.741,.068],
        [.227+s*.463,2.407,.568,.072],[.334+s*.428,2.339,.318,.01]],steel);
      repeat(3,i=>{
        const x=s*(.291+.273*i), y=2.183+.131*i;
        plume('wing-'+s+'-foil-'+i,[.517+x,y,-.102],[.5+x+s*.119,y+.18,-.192],
          [.383+x+s*.223,y+.267,-.362],.144,body,steel,'accent');
        plume('nape-'+s+'-'+i,[.206+s*.207,2.716,.43-i*.116],
          [.228+s*.316,2.96,.31-i*.158],[.343+s*.477,3.021+.044*i,.029-.196*i],.067,navy,steel);
      });
      plume('wing-'+s+'-fin',[.449+s*.241,2.244,-.391],[.364+s*.648,2.398,-.448],
        [.274+s*1.241,3.173,-.317],.24,body,steel);
      plume('wing-'+s+'-light',[.549+s*.253,2.24,-.281],[.439+s*.653,2.412,-.376],
        [.29+s*1.112,3.027,-.308],.036,ice,accent,'eye');
      curve('cheek-fin-'+s,steel,[[s*.301,2.604,.84,.064],[.148+s*.397,2.47,.617,.055],
        [.269+s*.463,2.282,.423,.013]],navy);
      curve('cranium-keel-'+s,steel,[[-.782+s*.16,2.839,1.389,.023],[-.237+s*.232,2.979,1.121,.052],
        [.061+s*.233,3.08,.711,.064],[.496+s*.343,2.846,.312,.005]],body);
      plume('jaw-fluke-'+s,[.197+s*.138,1.433,.687],[.327+s*.398,1.506,.508],
        [.442+s*.612,1.732,.43],.124,body,steel);
      curve('jaw-ridge-'+s,steel,[[.12+s*.252,2.25,.725,.018],[.23+s*.211,1.55,.846,.042],
        [.254+s*.134,.84,1.076,.008]],navy,[1,0,0],6,'accent');
    }
    spine.slice(1,7).forEach(([x,y,z,r],i)=>{
      const a=[1.28,1.68,1.026,.352,-.32,-1.16][i];
      const at=d=>[x+d*cos(a),y+d*sin(a),z-.091];
      plume('vertebra-'+i,at(r*.74),at(r+.091),at(r+.267),.088,body,steel,'accent');
      oval('panel-'+i,accent,[x+r*1.056,y,z+.079],[.051,.109,.052],0,'eye');
    });

    return;
  }
  const tiger = k === 'armored-tiger', demon = k === 'obsidian';
  const armor = tiger ? '#152451' : demon ? '#222039' : accent;
  const gem = demon ? '#bb65de' : ice;
  const trim = demon ? accent : steel;
  const waist = demon ? .466 : tiger ? .447 : .325;
  curve('back', body, [[0, 1.168, -.125, waist], [0, 1.629, -.026, waist * .91],
    [0, 2.228, 0, .593, .367], [0, 2.516, .056, .42], [0, 2.911, .162, .237]], body, [1, 0, 0], 14);
  oval('plate', armor, [0, 2.21, .143], [.623, .386, .343], 1, 'accent');
  oval('skull', body, [0, 2.92, .217], [.402, .413, .394], 1);
  const snout = tiger ? .159 : demon ? .167 : .281;
  oval('mouth', '#86243d', [0, 2.764, .537], [.203,.161,snout], tiger ? 0 : 1);
  oval('muzzle', tiger ? ivory : body, [0, 2.849, .563], [.243, .132, snout], 1);
  oval('jaw-lower', body, [0, 2.618, .544], [.223,.078,snout], tiger ? 0 : 1);
  for (const s of sides) {
    // The two grips on the tiger's diagonal prop move together.
    const key = tiger ? 'sword-tiger-' + s : 'pincer-limb-' + s;
    const x = tiger ? (s < 0 ? -.572 : .341) : s*.989;
    const y = tiger ? 1.734 - .34 * s : s < 0 ? 1.536 : demon ? 2.062 : 1.841;
    const near = [s * .148, 2.991, .591];
    plate('socket-' + s, ink, near, [[-.106,.031],[.154,.107],[.113,-.065],[-.05,-.053]], s, .042);
    plate('iris-' + s, tiger || demon ? ice : red, [near[0],3.002,.635],
      [[-.085,.015],[.108,.052],[.073,-.012],[-.02,-.021]], s, .016,'eye');
    plume('brow-' + s, [0,2.984,.665], [s * .192,3.101,.613], [s * .439,3.186,.349], .068, body, armor);
    const elbow = tiger ? [s*.973,1.859,.125,.281] : [s*1.039,1.872,.171,.201];
    curve(key, body, [[s * .411, 2.249, .035, .258], [s * .694, 2.31, .081, .327],
      elbow, [x, y, .565, tiger ? .226 : .166]], body);
    oval(key + '-shoulder', armor, [s * .682, 2.401, .093], tiger ? [.567, .447, .473] : [.389, .296, .351], 1, 'accent');
    oval(key + '-vambrace', tiger ? '#243224' : armor,
      [tiger ? (x+elbow[0])*.503 : x*1.058,tiger ? (y+elbow[1])*.495 : y+.068,.369],
      tiger ? [.331,.267,.242] : [.279,.274,.211], 1, 'accent');
    plate(key + '-rim', trim, [s * .684, 2.29, .358], [[-.283,.073],[.123,-.117],[.364,.008],[.109,-.192],[-.274,-.029]], s);
    oval(key + '-fist', body, [x, y, .61], [.238, .237, .21]);
    const stride = demon ? .379 : tiger ? .209 : .315;
    const knee = s * (tiger ? .511 : demon ? .72 : .753), lift = (tiger || demon ? .063 : .125)*s;
    curve('leg-' + s, body, [[s*.209,1.358,-.056,.27], [knee,.887+lift,s*stride,.261],
      [s*.584,.291,s*.122,.157]], armor);
    oval('knee-' + s, armor, [knee,.839+lift,s*stride+.146], [.244,.321,.138], 1, 'accent');
    oval('foot-' + s, armor, [s * .592, .244, s * .131 + .096], [.254, .149, .32]);
    repeat(3, i => {
      const t = i - 1;
      twig('toe-' + s + '-' + i, ivory, [s * .596 + t * .129, .273, s * .131 + .313],
        [s * .589 + t * .158, .164, s * .116 + .569], .081, .009);
      if (tiger || demon) {
        curve(key + '-knuckle-' + i, body, [[x - .133, y + t * .099, .713, .056],
          [x, y + t * .101, .814, .064], [x + .167, y + t * .098, .748, .046]], honey, [0,1,0], 6);
      } else twig(key + '-claw-' + i, steel, [x + t * .114, y + .051, .703], [x + t * .148, y - .149, .993], .057, .008);
      twig('fang-' + s + '-' + i, ivory, [s * (.179 - .047 * i), 2.798, .55 + snout * (.546 + .137 * i)],
        [s * (.161 - .042 * i), 2.661, .548 + snout * (.546 + .146 * i)], .03, .004);
      if (demon) {
        bead('jewel-' + s + '-' + i, gem, [s * (.376 - i * .066), 2.351 - .16 * i, .426], .088);
        bead(key + '-jewel-' + i, gem, [s * (1.131 + t * .107), y + .142, .547], .063);
      } else if (tiger) {
        plume('temple-' + s + '-' + i, [s * (.03+.047*i),3.065,.617], [s * (.054+.07*i),3.219,.551],
          [s * (.139+.084*i),3.315,.331], .026, ink, ink);
        plume(key + '-fur-' + i, [x, y, .408], [s*.842, y + .139*t + .08, .551],
          [s*1.174, y + t*.216 + .173, .349], .137, '#17261b', '#a2b058');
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
    if (demon) {
      // Dark sockets, a second row of stones, and a brass edge visible
      // above the inner emerald fold of the collar.
      plate('mask-eye-'+s,honey,[0,3.041,.681],[[.028,.034],[.169,.081],
        [.204,.077],[.114,.018],[.039,.007]],s,.019,'eye');
      plate('gorget-face-'+s,ink,[s*.329,2.204,.486],[[0,.047],[.057,.481],
        [.271,.689],[.231,.361],[.467,.391],[.331,.182],[.157,.117],[.068,-.224]],s,.069);
      plate('gorget-enamel-'+s,accent,[s*.329,2.204,.558],[[.066,.426],[.237,.643],
        [.204,.301],[.37,.346],[.241,.229],[.072,.183]],s,.025);
      repeat(4,i=>plate('jewel-spark-'+s+'-'+i,'#ffd975',[s*(.364-.052*i),2.388-.157*i,.534],
        [[0,.043],[.042,.004],[0,-.037],[-.029,.009]],s,.016,'eye'));
      plate('crest-highlight-'+s,steel,[0,3.387,.476],[[.184,.033],[.231,.141],
        [.506,.206],[.763,.252],[.428,.166],[.317,.064]],s,.051);
      plate(key+'-cuff-stone',gem,[x,y,.667],[[.057,.054],[.19,.134],[.274,.099],
        [.184,-.039],[.118,-.016]],s,.034);
      plate(key+'-cuff-spark',honey,[x,y,.71],[[.093,.06],[.148,.097],[.181,.067],[.154,.022]],s,.022,'eye');
      plume('shadow-crest-' + s, [s*.199,3.364,.251],[s*.496,3.619,.024],
        [s*.994,3.733,-.17],.153,ink,navy,'accent');
      plate('clasp-gem-' + s,gem,[0,1.796,.396],[[0,.143],[.143,.027],[0,-.15]],s);
      plate('beak-' + s, ink, [0,3.284,.497], [[0,.067],[.219,.026],[.267,-.318],[.176,-.183],[.115,-.224],[0,-.352]], s,.107);
      curve('lapel-' + s, jade, [[s * .369,2.724,.161,.093],[s * .558,2.314,.393,.159],[s * .233,1.723,.333,.062]],accent);
      bead('buckle-' + s, gem, [s * .254,1.428,.379],.114);
      plate('crown-guard-' + s,armor,[0,3.261,.592],
        [[0,.087],[.224,.117],[.402,.278],[.334,.022],[.264,-.219],[.166,-.168],[0,-.441]],s,.06);
      plume('mask-sweep-'+s,[s*.027,3.034,.72],[s*.234,3.212,.661],[s*.418,3.479,.448],.042,ivory,honey);
      curve('chest-ridge-'+s,honey,[[s*.116,1.768,.41,.026],[s*.379,2.098,.524,.047],
        [s*.411,2.436,.446,.026],[s*.516,2.636,.18,.013]],ivory);
      plate(key+'-flare',accent,[x,y,.551],[[.091,-.162],[.241,-.213],[.39,.13],[.325,.468],[.175,.242],[-.147,.158]],s,.113);
      curve(key+'-thumb',body,[[x-s*.187,y-.087,.65,.09],[x-s*.19,y+.105,.836,.089],[x+s*.011,y+.143,.83,.051]],honey);
      repeat(3,i=>plate('abdomen-'+s+'-'+i,honey,[0,1.617+i*.143,.449],
        [[0,.063],[.139,.114],[.218,.059],[.151,-.048],[0,-.066]],s,.039));
    } else if (tiger) {
      plate('cheek-' + s, ivory, [s*.153,2.902,.552],[[0,.047],[.116,.091],[.292,.05],[.21,-.019],[.262,-.109],[.062,-.082]],s,.073);
      // The cheek fans frame the little central white patch above the nose.
      plate('muzzle-patch-'+s,ivory,[0,2.849,.711],
        [[0,0],[.157,.066],[.197,.143],[.05,.106],[0,.208]],s,.025);
      plate('eye-ridge-'+s,ink,[0,2.984,.652],
        [[.023,-.011],[.118,.062],[.285,.152],[.217,.066],[.143,.014],[.04,-.038]],s,.025);
      plate('eye-stripe-'+s,honey,[0,2.993,.684],
        [[.064,.006],[.116,.026],[.181,.072],[.144,.021],[.109,.006]],s,.016,'eye');
      repeat(3,i=>{
        const h=2.354-i*.108;
        plate('peacock-scale-'+s+'-'+i,i===0?navy:accent,[0,h,.48+i*.007],
          [[.013,.074],[.126,.135],[.367,.072],[.461,.096],[.353,-.012],[.169,.01],[.047,-.102]],s,.044);
        plate(key+'-forearm-stripe-'+i,ink,[x,y,.558],
          [[.131,.118-i*.107],[.224,.158-i*.108],[.306,.141-i*.107],[.167,.063-i*.107]],s,.032);
      });
      plume('ear-lining-'+s,[s*.235,3.143,.244],[s*.325,3.319,.207],[s*.453,3.448,.226],.054,ink,'#b65a26');
      plume('whisker-flare-'+s,[s*.154,2.92,.611],[s*.359,2.911,.623],
        [s*.529,2.686,.542],.088,ivory,honey);
      curve('muzzle-crease-'+s,ink,[[0,2.881,.758,.013],[s*.108,2.823,.744,.021],[s*.214,2.857,.662,.012]]);
      curve(key+'-thumb',body,[[x-s*.173,y-.084,.674,.082],[x-s*.18,y+.092,.82,.078],[x-s*.032,y+.112,.844,.052]],honey);
      plate(key+'-enamel',ink,[s*.739,2.458,.542],
        [[-.328,.039],[-.209,.272],[.012,.328],[.261,.156],[.359,-.037],[.19,.097],
          [.092,.051],[.121,-.072],[-.037,-.028],[-.15,.083],[-.211,.119]],s,.029);
      plate(key+'-reflection',ice,[s*.739,2.458,.576],
        [[-.291,.138],[-.207,.253],[-.018,.298],[.163,.219],[-.01,.243],[-.127,.201]],s,.019);
      plate('tiger-bib-'+s,'#742137',[0,2.237,.559],[[0,.088],[.141,.066],[.183,-.066],[.088,-.37],[0,-.433]],s,.048);
      curve(key+'-pauldron-band',navy,[[s*.253,2.348,.447,.041],[s*.679,2.146,.421,.047],
        [s*1.058,2.163,.347,.061],[s*1.223,2.328,.147,.028]],ice);
      repeat(3,i=>plate(key+'-cuff-'+i,'#1c1c25',[x,y,.539],[[.054,.129-i*.105],[.183,.178-i*.105],[.48,.147-i*.084],
        [.309,.106-i*.093],[.428,.082-i*.092],[.21,.097-i*.112],[.032,.053-i*.101]],s,.034));
      plume('beard-'+s,[s*.104,2.714,.614],[s*.121,2.495,.63],[s*.076,2.346,.576],.115,ivory,honey);
      curve('saber-tooth-' + s, ivory, [[s * .138,2.821,.693,.062],[s * .159,2.691,.736,.045],[s * .129,2.529,.729,.006]]);
    } else {
      // Recess the red eye under the layered brow. The white dorsal
      // stripes follow each articulated shoulder down to its charcoal hub.
      plate('jaw-inset-'+s,'#37303b',[s*.199,2.999,.598],[[.014,.164],[.126,.223],
        [.086,.012],[.171,-.109],[.06,-.256],[.034,-.073]],s,.043);
      plate('glower-'+s,'#fb292e',[0,3.011,.665],[[.072,.009],[.208,.063],
        [.166,-.012],[.104,-.023]],s,.013,'eye');
      plate('crown-line-'+s,steel,[0,2.959,.594],[[.01,.074],[.093,.326],
        [.213,.344],[.157,.172],[.066,.103]],s,.025);
      curve(key+'-keratin',ink,[[s*.788,2.527,.307,.135],[s*1.057,2.741,.273,.074],
        [s*1.163,2.971,.181,.009]],ivory);
      curve(key+'-hinge-line',ice,[[s*.486,2.461,.544,.018],[s*.603,2.327,.555,.034],
        [s*.855,2.212,.544,.028],[s*1.027,2.196,.39,.013]],steel);
      plate(key+'-lower-shell',ivory,[x,y,.636],[[.002,.411],[.136,.287],[.212,.384],
        [.204,.119],[.061,.044],[-.153,.22],[-.132,.365]],s,.057);
      repeat(3,i=>plate('rib-plate-'+s+'-'+i,ink,[0,1.416+i*.182,.346],
        [[0,.083],[.178,.071],[.295,.137],[.232,.001],[.103,-.061],[.002,-.019]],s,.05));
      plate('shin-railing-'+s,ivory,[knee,.839+lift,s*stride+.364],[[.019,.223],[.182,.032],
        [.083,-.106],[.089,-.315],[-.021,-.109]],s,.057);
      plate('jaw-tusk-'+s,ice,[0,2.819,.826],[[.143,.066],[.222,.093],[.211,-.072],[.176,-.177]],s,.037);
      // Nested plates follow the outside of the bent arm and calf.
      repeat(3,i=>{
        const w=.074*i;
        plate(key+'-shell-'+i,i%2?navy:steel,[s*(.589+w),2.458-w,.43-w*.23],
          [[-.22,.124],[.074,.167],[.328,.054],[.392,-.131],[.143,-.047],[.062,-.115],[-.177,-.018]],s,.096);
        plate('shin-'+s+'-'+i,i%2?navy:steel,[s*(.618+w*.42),.509+w*2.5+lift,s*(.157+1.03*w)+.219],
          [[-.217,.119],[-.132,-.071],[.031,-.166],[.11,-.058],[.348,.037],[.16,.071],[.073,.143]],s,.089);
        twig(key+'-talon-'+i,ink,[x+(i-1)*.127,y-.083,.907],[x+(i-1)*.17,y-.308,1.048],.048,.007);
      });
      curve('cheek-'+s,navy,[[s*.302,3.173,.541,.04],[s*.391,2.877,.436,.085],[s*.289,2.565,.511,.014]],ice);
      curve('sabre-'+s,ice,[[s*.18,2.764,.769,.044],[s*.204,2.662,.787,.032],[s*.192,2.534,.738,.006]]);
      plate('knee-crown-'+s,steel,[knee,.839+lift,s*stride+.274],
        [[-.213,.024],[-.069,.186],[.133,.37],[.174,.084],[.314,.019],[.169,-.063],[.014,-.212]],s,.079);
      oval('outer-nostril-'+s,ink,[s*.094,2.904,.801],[.057,.029,.021],0);
      curve('horn-band-'+s,navy,[[s*.371,3.127,.251,.047],[s*.536,3.396,.251,.065],[s*.758,3.565,.304,.007]],ink);
      oval(key+'-bolt',navy,[s*.737,2.413,.547],[.081,.081,.037],0);
      plate('jaw-plate-' + s, steel, [s*.251,3.139,.468], [[-.104,.196],[.157,.112],[.111,-.278],[0,-.443],[-.117,-.198]], s,.097);
      twig('knee-spur-' + s, steel, [s*.684,.839+lift,s*stride+.189], [s*1.266,.76+lift,s*stride+.54], .152,.009,'accent');
      repeat(3, i => {
        const y = 1.871 + .14*i;
        plate(key+'-cuff-'+i,i%2 ? navy : steel,[s*.982,y-.16+s*.14,.498],
          [[-.247,.039],[-.142,.129],[.055,.05],[.238,.129],[.251,-.002],[.058,-.052]],s,.095);
      });
      bead(key + '-hinge', navy, [s*.98,1.822+s*.14,.63],.121);
    }
  }
  if (demon) {
    // The raised sickle is gripped higher than the one on the trailing arm.
    twig('pincer-emblem-1', ink, [.646,1.467,.828], [1.124,2.346,.757], .077);
    curve('pincer-emblem-1-arc',steel, [[1.077,2.202,.781,.092,.055],[1.312,2.579,.816,.216,.054],
      [1.193,3.253,.747,.159,.039],[.667,3.692,.623,.008,.006]],ice,[1,0,0],9,'accent');
    curve('pincer-emblem-1-fuller',navy,[[1.048,2.246,.834,.03],[1.209,2.617,.876,.059],
      [1.127,3.207,.795,.039],[.667,3.692,.623,.006]],ink);
    for(const s of sides) {
      const px=s>0?1.077:-.807, py=s>0?2.237:1.923;
      plume('pincer-limb-'+s+'-guard',[px-.285,py+.089,.864],[px,py,.862],[px+.281,py-.024,.835],.131,accent,jade);
    }
    bead('pincer-emblem-1-clasp',gem,[1.077,2.256,.932],.108);
    oval('helm', ink, [0, 3.281, .161], [.543, .213, .451], 1, 'accent');
    repeat(3, i => bead('helm-gem-' + i, gem, [(i - 1) * .183, 3.294, .688], .079));
  } else if (!tiger) {
    curve('tail', body, [[0, 1.249, -.27, .294], [.478, .61, -.617, .215],
      [1.07, .649, -.754, .171], [1.354, 1.48, -.704, .098], [1.163, 1.96, -.486, .012]], armor);
  }
  if (tiger || demon) {
    const key = tiger ? 'sword-tiger' : 'pincer-emblem--1';
    if (!tiger) twig(key, honey, [-1.078, 1.268, .767], [-.806, 1.941, .934], .056);
    if (tiger) {
      twig(key + '-shaft', '#785238', [.863,1.003,.643], [-1.303,2.616,.69], .073);
      plate(key + '-edge', steel, [-1.207,2.537,.663], [[-.3,.175],[.071,.316],[.107,-.047],[.279,-.181],[-.118,-.239]],1,.088);
    } else {
      curve(key + '-arc', steel, [[-.849,1.864,.931,.078,.019],
        [-1.19,2.163,.921,.212,.048],[-1.28,2.814,.834,.137,.033],
        [-.945,3.626,.724,.008,.008]],ice,[1,0,0],8,'accent');
      bead(key + '-clasp', gem, [-.807, 1.934, .935], .113);
    }
  }
  if (tiger) oval('nose',ink,[0,2.882,.721],[.084,.052,.04],0);
}


// Remaining illustrated monsters of the sealed card pool. The local images
// define the palette, silhouette and props, no textures are fetched in combat.
function armor({ anatomy: k, body, accent, oval, bead, plume, twig, curve, plate, ring, box, sculpt }) {
  const cape = k === 'scarlet', bronze = k === 'bronze', crescent = k === 'crescent';
  const crested = k === 'midnight', royal = k === 'gold', h = bronze ? 2.413 : 2.92;
  const skin = royal ? '#dd8961' : '#d59974', dark = '#212038';
  const silk = royal ? '#622061' : crescent ? '#333268' : navy;
  const coat = royal ? skin : crested || crescent ? dark : bronze ? '#213447' : silk;
  const metal = cape ? '#351f35' : bronze ? '#303447' : body;
  curve('torso', coat, [[0, h - 1.53, 0, .316, .211], [0, h - 1.203, 0, .286, .211],
    [0, h - .718, 0, .457, .288], [0, h - .384, 0, .19]], body, [1, 0, 0], 14);
  oval('breastplate', metal, [0, h - .746, .151], [.472, .409, .244], 1, 'accent');
  oval('belt', accent, [0, h - 1.397, .034], [.384, .083, .313]);
  bead('buckle', cape || crested ? red : honey, [0, h - 1.388, .326], .112);
  oval('face', crested ? dark : skin, [0, h, .078], [.262,.329,.27], royal ? 1 : 2);
  const helm = cape ? honey : bronze ? ink : body;
  oval('helm', helm, [0, h + .151, -.016], [.308, .289, .318], 1, 'accent');
  if (!bronze && !cape) oval('brow', accent, [0, h + .13, .196], [.341, .092, .195], 1, 'accent');
  if (crested || royal || crescent) {
    plate('visor', crested ? ink : dark, [0,h,.341], [[-.258,.124],[.258,.124],[.213,-.019],[0,-.187],[-.216,-.046]]);
    plate('visor-fin', crested ? accent : body, [0,h,.39], [[-.082,.147],[0,.352],[.065,.158],[0,-.171]]);
    if (royal || crescent) {
      plate('chin',skin,[0,h-.049,.341],[[.136,.045],[.132,-.117],[.043,-.208],[-.039,-.208],[-.121,-.129],[-.154,.019]],
        1,.059,'body');
      curve('expression',ink,[[-.093,h-.154,.406,.011],[.011,h-.162,.415,.012],[.074,h-.147,.413,.009]]);
    }
    if (royal) {
      oval('turban',red,[0,h+.314,.01],[.27,.227,.264]);
      plume('turban-ribbon',[.143,h+.272,-.114],[.567,h+.244,-.234],
        [1.131,h+.587,-.472],.091,silk,'#c692dd');
      plume('turban-knot',[.177,h+.248,-.137],[.681,h+.152,-.347],
        [1.157,h+.424,-.487],.072,silk,'#d4aff1');
    }
  } else {
    curve('lip', cape ? '#952736' : ink, [[-.09,h-.131,.31,.008],[0,h-.139,.333,.018],[.077,h-.12,.307,.009]]);
    plume('fringe', [.031,h+.341,.129], [-.14,h+.247,.239], [-.264,h-.128,.37], .072, helm, bronze ? steel : ivory);
  }
  for (const s of sides) {
    const z = cape || bronze ? .351 : .414;
    plate('eyelid-' + s, ink, [s*.086,h,z], [[-.062,.04],[.143,.082],[.069,-.029],[-.035,-.011]],s,.021);
    plate('gaze-' + s, cape ? '#629fc9' : honey, [s*.086,h,z+.023],
      [[-.043,.016],[.1,.042],[.038,-.004]],s,.012,'eye');
    plate('gorget-' + s, crested || royal ? honey : cape ? '#692236' : crescent ? dark : steel, [0,h-.708,.371],
      [[0,.063],[.436,.266],[.43,.182],[.125,-.033],[.393,.044],[.369,-.029],[0,-.206]],s);
    // The brow sits on the face. The hair, cheek and lower lip are separate
    // volumes so that the face also reads from either side of the gallery.
    if (cape || bronze || crescent) {
      plate('brow-line-' + s, bronze ? ink : '#783520',[s*.073,h+.052,z+.009],
        [[-.04,.006],[.096,.051],[.146,.035],[.063,.01],[.018,-.003]],s,.011);
      plate('sclera-' + s, ivory, [s*.084,h-.004,z+.034], [[-.037,.012],[.07,.03],[.031,-.009]],s,.006,'eye');
      plate('pupil-' + s, cape ? '#124865' : ink,[s*.088,h+.005,z+.043],
        [[-.017,.018],[.022,.025],[.015,-.007],[-.008,-.012]],s,.011);
      plate('nose-' + s, skin, [0,h-.006,.334],[[0,.054],[.038,-.086],[0,-.099]],s,.044,'body');
    }
    if (!cape) plume('faceguard-' + s, [s*.266,h+.069,.214], [s*.207,h-.139,.313],
      [s*.141,h-.321,.275],.065,helm,bronze ? steel : accent);
    repeat(4, i => box('waist-lace-' + s + '-' + i, 'accent', [s*.176,h-1.096-i*.067,.221],
      [.304,.026,.062],[0,0,s*.154],royal ? skin : crested ? honey : body));
    if (bronze) {
      const boot=[-s*.574,.452-s*.083,.518];
      curve('crossed-'+s, ink, [[s*.177,.918,-.075,.281],[s*.549,.834,.011,.307],
        [s*.767,.641,.204,.256],[s*.524,.485-s*.068,.471,.194],
        [s*.171,.491-s*.074,.553,.188],[...boot,.157]],steel);
      oval('foot-'+s,body,boot,[.259,.161,.213],0);
      oval('knee-guard-'+s,'#572f28',[s*.722,.641,.294],[.264,.211,.201],0);
      plate('knee-enamel-'+s,accent,[s*.72,.643,.483],
        [[-.188,.101],[.019,.177],[.217,.081],[.087,.116],[-.037,.117],[-.129,.064]],s,.022);
    } else {
      // Transfer the weight to one foot and fold the opposite knee. The
      // shin and boot share the leg's coordinates, including its depth.
      const bent = crested && s < 0;
      const kneeX = s * (bent ? .839 : crescent ? .826 : cape ? .621 : .469);
      const kneeY = bent ? .886 : .901 + (crescent ? .218 : cape ? -.211 : .064) * s;
      const kneeZ = (crested || cape ? -.422 : crescent ? .472 : .267)*s;
      const footX = s * (bent ? .271 : crescent ? .881 : cape ? .812 : .526);
      const footZ = bent ? -.431 : crescent ? -.193 : .197*s, footY = bent ? .411 : .228;
      curve('leg-' + s, royal ? skin : cape ? dark : silk, [[s*.213,1.476,-.044,.18],
        [s*.322+kneeX*.318,1.11,kneeZ*.59,royal || crescent ? .254 : .184],
        [kneeX,kneeY,kneeZ,crescent ? .259 : .173],[footX,footY+.073,footZ,.111]], crescent ? silk : body);
      curve('greave-' + s, crescent ? '#33295f' : body, [[footX,footY+.114,footZ,.148],
        [(kneeX+footX)*.5,(kneeY+footY)*.5,(kneeZ+footZ)*.5,.183],
        [kneeX,kneeY,kneeZ,.209],[kneeX,kneeY+.176,kneeZ+.172,.021]], accent,[1,0,0],9,'accent');
      oval('shoe-' + s, dark, [footX,footY,footZ+.146],[.182,.134,.274]);
      plate('knee-cap-'+s,crested || royal ? honey : body,[kneeX,kneeY,kneeZ+.159],
        [[-.189,.029],[0,.174],[.172,.029],[.084,-.068],[0,-.212],[-.048,-.068]],s,.054);
      if (crested) {
        plume('knee-spur-'+s,[kneeX,kneeY,kneeZ],[kneeX+s*.168,kneeY+.076,kneeZ+.094],
          [kneeX+s*.327,kneeY+.343,kneeZ+.135],.067,body,accent);
        curve('boot-edge-'+s,accent,[[footX,footY+.173,footZ+.172,.026],
          [(kneeX+footX)*.5,(kneeY+footY)*.5,(kneeZ+footZ)*.5+.199,.029],
          [kneeX,kneeY,kneeZ+.216,.026]],honey);
      }
      if (crescent) repeat(4, i => box('skirt-' + s + '-' + i, 'accent', [s * (.209 + .049 * i), 1.469 - .112 * i, .251],
        [.399, .13, .071], [.09, 0, s * .218], body));
      else plume('tabard-' + s, [s * .113, 1.621, .163], [s * .266, 1.338, .283], [s * .393, .936, .291], .136, body, accent);
    }
    const key = crescent ? 'sword-draw-' + s : 'pincer-gauntlet-' + s;
    const handY = h - (bronze ? .423 - s*.171 : crescent ? 1.481 - s*.075
      : royal ? 1.357 - .263*s : crested ? .956 - s*.121 : .849 + s*.175);
    const x = bronze ? .424 : crescent ? .243 : royal ? .973 : crested && s < 0 ? 1.054 : .847;
    const elbow = [s*(royal ? .929 : .749),h-(royal ? 1.171 : bronze ? 1.048 : .979),.117];
    curve(key, royal ? skin : dark, [[s*.328,h-.532,.013,.185],
      [s*.63,h-.693,.024,royal ? .234 : .172],[...elbow,royal ? .187 : .144],
      [s*x,handY,.613,.131]], body);
    oval(key + '-palm', bronze ? '#603b2b' : royal ? skin : dark, [s * x, handY, .648], [.153, .173, .157]);
    if (crescent) repeat(4, i => oval(key + '-scale-' + i, i % 2 ? body : accent, [s * (.556 + .051 * i), h - .528 - .094 * i, .051], [.261, .113, .31]));
    else oval(key + '-shoulder', body, [s * .54, h - .61, .097], [.303, .244, .26], 1, 'accent');
    curve(key + '-bracer', royal ? '#993036' : body, [[...elbow,.164],[(elbow[0]+s*x)*.5,(handY+elbow[1])*.5,.349,.184],
      [s*x,handY,.559,.149]],accent,[1,0,0],9,'accent');
    repeat(4, i => {
      const open = (royal || cape) && s > 0;
      const u = i - 1.5;
      const finger = open && royal ? [[x+u*.077,handY,.693,.054],
        [x+.063+u*.159,handY-.039,.865,.048],
        [x+.176+u*.221,handY-.118-.041*u*u,1.094-.049*u*u,.031]]
        : open ? [[s*(x+u*.075),handY,.71,.046],
        [s*(x+u*.12),handY+.066,.851,.046],[s*(x+u*.178),handY+.097-.039*u*u,1.073-.049*u*u,.028]]
        : crescent ? [[s*(x+u*.063),handY+.081,.719,.047],[s*(x+u*.081),handY+.027,.841,.045],
          [s*(x+u*.072),handY-.066,.801,.036]]
        : [[s*(x+.088),handY+u*.069,.697,.048],[s*x,handY+u*.076,.838,.048],
          [s*(x-.113),handY+u*.071,.798,.036]];
      curve(key+'-finger-'+i, royal ? skin : dark, finger, royal ? skin : steel,
        open || crescent ? [1,0,0] : [0,1,0],6);
    });
    curve(key+'-thumb',royal ? skin : dark,[[s*(x-.12),handY-.044,.691,.068],
      [s*(x-.166),handY+.067,.808,.059],
      [s*(x-(s>0 && (royal || cape) ? .279 : .048)),handY+.13,.865,.037]],royal ? skin : steel);
    repeat(3, i => bead(key + '-rivet-' + i, accent, [s * (.437 + i * .09), h - .666, .352], .042));
    if (crested) {
      // The gold rim climbs past the helmet and returns to the dark
      // swept-back prongs. Leave the slit between brow and cheek open.
      plate('helm-prong-'+s,'#191640',[s*.243,h+.335,.13],[[0,0],[.143,.263],
        [.474,.581],[.68,.654],[.376,.44],[.356,.378],[.187,.242],[.067,.018]],s,.069);
      plume('helm-glint-'+s,[s*.319,h+.489,.215],[s*.589,h+.787,.209],
        [s*.911,h+.987,.187],.019,accent,ice);
      plate('helm-slit-'+s,ice,[s*.079,h+.016,.472],[[0,.012],[.109,.044],[.059,-.021]],s,.011,'eye');
      plate('waist-flare-'+s,accent,[s*.22,1.481,.297],[[0,.114],[.337,.042],
        [.224,-.113],[.374,-.437],[.212,-.331],[.153,-.617],[-.082,-.144]],s,.057);
      plate('waist-inlay-'+s,body,[s*.22,1.481,.359],[[0,.071],[.254,.019],
        [.153,-.097],[.281,-.349],[.166,-.253],[.129,-.472],[-.031,-.117]],s,.029);
      plate('waist-scroll-'+s,honey,[s*.22,1.481,.394],[[.046,.006],[.157,-.043],
        [.116,-.099],[.142,-.215],[.048,-.123]],s,.018);
      curve(key+'-collar',body,[[s*.22,h-.523,-.102,.074],[s*.269,h-.366,.147,.103],
        [s*.519,h-.224,.043,.132],[s*.698,h-.16,-.057,.008]],accent);
      plate(key+'-wing',accent,[s*.626,h-.532,.287],[[0,.09],[.354,.154],[.746,.328],
        [.541,.072],[.248,-.058],[.101,-.207]],s,.072);
      plate(key+'-wing-inlay',body,[s*.626,h-.532,.364],[[.036,.047],[.341,.108],
        [.635,.254],[.472,.097],[.187,-.071]],s,.017);
      plate('cheek-fin-' + s, accent,[s*.138,h,.336], [[-.047,.049],[.112,.117],[.183,.214],[.117,-.061],
        [.018,-.246],[.026,-.036]],s,.072);
      plume('mask-ridge-'+s,[s*.216,h+.117,.374],[s*.126,h+.104,.474],[0,h-.216,.531],.032,accent,ivory);
      plate('cuirass-'+s,body,[0,h-.644,.421],[[0,.137],[.271,.201],[.426,.087],[.313,-.085],[0,-.215]],s,.045);
      plume('cuirass-scroll-'+s,[s*.061,h-.786,.479],[s*.319,h-.651,.477],[s*.414,h-.457,.301],.039,accent,honey);
      repeat(3,i=>{
        plate(key+'-lame-'+i,body,[s*(.414+i*.092),h-.466-.132*i,.335],
          [[-.111,.053],[.103,.183],[.312,.162],[.424,.237],[.223,-.074],[.049,-.129]],s,.058);
        plume(key+'-flange-'+i,[s*(.426+i*.092),h-.563-.132*i,.394],
          [s*(.599+i*.092),h-.496-.132*i,.407],[s*(.82+i*.092),h-.257-.132*i,.352],.038,accent,ivory);
      });
      plate('antler-' + s, body, [s*.181,h+.188,.13], [[-.082,.033],[.065,.307],[.035,.379],[.431,.81],
        [.161,.373],[.215,.311],[.032,-.054]],s,.12);
      plume('gilt-horn-' + s, [s*.213,h+.209,.246], [s*.311,h+.534,.238],[s*.599,h+.976,.209],.03,accent,ice);
      plume(key + '-spur', [s * .529, h - .591, .211], [s * .834, h - .449, .143],
        [s * 1.205, h - .313, .026], .117, accent, honey);
    } else if (cape) {
      // Curved pauldrons have bright overlapping bands along the rim.
      repeat(3,i=>box(key+'-red-band-'+i,'accent',[s*(.523+i*.068),h-.546-.02*i,.411],
        [.039,.229-i*.022,.057],[.049,.031,-.389*s],i===1 ? honey : red));
      plate('cheek-light-'+s,'#ffd1a4',[0,h-.031,.295],[[.042,.019],[.158,.041],
        [.118,-.071],[.054,-.076]],s,.027,'body');
      repeat(6, i => plume('lock-' + s + '-' + i, [s*.116,h+.271-i*.062,-.095],
        [.526+s*.111,h+.328-.102*i,-.119-.047*i],
        [1.189+s*.266-.031*i,h+.507-.193*i+.147*sin(i*1.5),-.383-.059*i],
        .119,i%2 ? '#ffc949' : '#e8a82e',ivory));
      repeat(3,i=>plume('strand-'+s+'-'+i,[s*.123,h+.391,.089],[s*(.142+i*.059),h+.178,.391-i*.046],
        [s*(.236+i*.061),h-.214-.079*i,.373-.04*i],.056,accent,ivory));
      oval('cuirass-'+s,metal,[s*.182,h-.736,.349],[.237,.211,.174],1,'accent');
      plume('gold-seam-'+s,[0,h-.806,.497],[s*.261,h-.645,.524],[s*.451,h-.451,.338],.036,honey,ivory);
      plate(key+'-pauldron',body,[s*.512,h-.524,.279],[[.01,.227],[.234,.137],[.341,-.062],[.176,-.031],[.008,-.186],[-.091,.028]],s,.107);
      plume('bangs-' + s, [s*.066,h+.353,.181], [s*.214,h+.119,.344], [s*.424,h-.363,.287],.087,accent,honey);
      repeat(5, i => box('scarlet-tasset-' + s + '-' + i, 'accent', [s * (.227 + .034*i), 1.451-.112*i,.31],
        [.359,.097,.101],[0,.065,s*.163],i%2 ? '#97223d' : body));
    } else if (crescent) {
      repeat(4,i=>{
        const a = i*.061;
        plate(key+'-lamella-'+i,body,[s*(.527+a),h-.551-i*.113,.344],
          [[-.171,.063],[.017,.141],[.18,.076],[.27,-.026],[.011,.023],[-.141,-.032]],s,.075);
        for (const t of sides) {
          box(key+'-lace'+t+'-'+i,'body',[s*(.549+t*.095+a),h-.514-i*.113,.427],[.025,.082,.021],[0,0,.136*s],ink);
          box('tasset-lace-'+s+'-'+t+'-'+i,'body',[s*(.209+t*.108+.049*i),1.469-.112*i,.298],
            [.024,.097,.022],[0,0,s*.164],ink);
        }
      });
      // Each upper panel hooks over the next. The two cords terminate at
      // the red belt rather than crossing the moving hands.
      repeat(4,i=>{
        const px=s*(.527+i*.061),py=h-.551-i*.113;
        plate(key+'-lip-'+i,ink,[px,py,.421],
          [[-.171,.05],[.015,.101],[.18,.035],[.27,-.026],[.01,.061],[-.16,.003]],s,.014);
        box('skirt-ridge-'+s+'-'+i,'body',[s*(.209+.049*i),1.421-.112*i,.291],
          [.412,.026,.033],[0,0,s*.218],ink);
      });
      plate('chest-glaze-'+s,'#75b3a4',[0,h-.697,.463],
        [[0,.126],[.239,.163],[.37,.074],[.277,.088],[0,.041]],s,.021);
      plate('sleeve-'+s,'#444e97',[s*.647,h-1.059,.162],
        [[-.169,.096],[.147,.296],[.243,.095],[.154,-.241],[-.122,-.324],[-.248,-.131]],s,.179);
      plate('waist-sash-'+s,'#972d21',[0,1.556,.311],[[0,.101],[.428,.117],[.506,.014],[.361,-.052],[0,-.013]],s,.065);
      plate('collar-'+s,red,[0,h-.335,.296],[[0,-.023],[.216,.115],[.239,.078],[0,-.131]],s,.041);
      plate('visor-flare-'+s, ink,[0,h+.164,.347],[[0,.097],[.263,.043],[.394,-.099],[.154,-.041],[0,-.047]],s,.077);
      curve('chin-cord-'+s,ivory,[[s*.319,h+.073,.322,.024],[s*.252,h-.217,.393,.026],[s*.067,h-.366,.279,.019]],honey);
      oval('cuirass-'+s,'#327763',[s*.187,h-.731,.306],[.226,.289,.153],0,'accent');
      curve('sode-'+s,ink,[[s*.327,h-.917,.271,.039],[s*.29,h-.604,.391,.052],[s*.327,h-.331,.129,.03]],jade);
      repeat(4, i => box('kabuto-' + s + '-' + i, 'accent',[s*(.258+.031*i),h-.061-.081*i,.082],
        [.201,.112,.345],[0,0,s*.206],i%2?body:jade));
      plume('chin-tie-' + s, [s*.229,h-.031,.292],[s*.242,h-.196,.337],[0,h-.37,.252],.035,red,honey);
    } else if (royal) {
      oval(key+'-biceps',skin,[s*.792,h-.929,.145],[.227,.319,.176],1);
      plate(key+'-strap',ink,[s*.476,h-.394,.338],[[0,.011],[.057,.17],[.087,.194],
        [.192,.131],[.146,.052],[.062,.028]],s,.052);
      plate(key+'-vane',honey,[s*.419,h-.563,.338],[[0,.066],[.119,.276],[.291,.332],
        [.416,.296],[.257,.263],[.205,.122],[.051,-.041]],s,.082);
      plate('kerchief-shadow-'+s,'#421457',[s*.674,h-.599,-.078],[[0,.097],[.219,.189],
        [.547,.086],[.398,-.019],[.563,-.162],[.419,-.122],[.416,-.261],[.071,-.138]],s,.166);
      plate('waist-gap-'+s,ink,[0,1.548,.376],[[0,.062],[.227,.111],[.399,.086],
        [.284,.014],[0,-.117]],s,.021);
      plate('helmet-slash-'+s,ink,[0,h+.025,.503],[[.06,.107],[.108,.059],[.235,.109],
        [.168,.037],[.114,-.021]],s,.011);
      plate('helmet-eye-'+s,ivory,[0,h+.025,.518],[[.097,.056],[.174,.069],[.132,.012]],s,.012);
      plate('visor-wing-'+s,honey,[0,h+.032,.413],[[.038,.119],[.262,.142],[.366,.061],[.289,.067],
        [.224,-.055],[.187,.018],[.044,-.121]],s,.064);
      plate('visor-etch-'+s,ink,[0,h+.032,.478],[[.022,.102],[.108,.067],[.206,.069],[.115,.031],[.065,.008]],s,.012);
      plate('chest-curve-'+s,honey,[0,h-.743,.423],[[0,.103],[.168,.172],[.245,.266],[.478,.297],
        [.512,.071],[.428,-.171],[.214,-.11],[0,-.109]],s,.073);
      repeat(4,i=>{
        const x=s*(.062+i*.106),y=h-.793-.051*(i/3)**2;
        plate('cuirass-rivet-'+s+'-'+i,ink,[x,y,.501],[[0,.033],[.034,0],[0,-.041],[-.041,0]],s,.014);
        plate('cuirass-stud-'+s+'-'+i,ivory,[x,y,.517],[[0,.019],[.021,0],[0,-.023],[-.021,0]],s,.01);
      });
      plate('belt-badge-'+s,ivory,[0,1.509,.419],[[0,.066],[.211,.116],[.149,-.052],[0,-.142]],s,.034);
      plate(key+'-rim',honey,[s*.519,h-.549,.363],
        [[-.191,.113],[-.139,.199],[.188,.164],[.227,.235],[.291,.021],[.231,-.101],[-.194,-.174]],s,.083);
      plate(key+'-inset',red,[s*.519,h-.549,.447],
        [[-.141,.079],[-.119,.139],[.165,.102],[.201,.134],[.226,-.012],[-.138,-.095]],s,.021);
      repeat(3,i=>bead(key+'-stud-'+i,ivory,[s*(.447+i*.113),h-.569+i*.012,.47],.032));
      plume('chest-edge-'+s,[0,h-.837,.441],[s*.324,h-.886,.417],[s*.507,h-1.024,.209],.032,ink,honey);
      plate('purple-kilt-' + s,silk,[0,1.427,.312],
        [[0,.032],[.35,.105],[.662,-.239],[.424,-.19],[.487,-.397],[.264,-.293],[.101,-.515],[0,-.406]],s,.102,'body');
      for (let j=0;j<3;j++) oval('abdomen-'+s+'-'+j,skin,[s*.12,1.907-j*.143,.201],[.182,.096,.124],0);
      plate(key+'-enamel',accent,[s*.519,2.349,.327],[[-.141,.084],[-.061,.208],[.167,.173],[.148,.026]],s,.04);
      plume('kerchief-'+s,[s*.17,3.133,.011],[s*.349,2.864,.014],[s*.401,2.482,-.283],.157,silk,'#a139ad');
      repeat(4, i => plume(key + '-fringe-' + i, [s * .496, h - .621, -.012],
        [s * .835, h - .548 - .069 * i, -.117], [s * 1.128, h - .526 - .12 * i, -.33], .094, ink, silk));
      twig('brow-spike-' + s, honey, [s * .222, h + .203, .287], [s * .427, h + .077, .373], .071, .006);
    }
    if (s === 1 && crested) {
      const crest = [[-.51,.367],[-.243,.462],[0,.782],[.216,.446],[.573,.532],[.386,.173],[.441,.052],[0,-.862],[-.342,-.217]];
      for (const scale of [1,.856]) plate(key + '-shield-' + scale, scale === 1 ? accent : body,[.829,1.86,scale === 1 ? .857 : .951],
        crest.map(([x,y])=>[x*scale,y*scale]),1,.096);
      // A second "--1" in the label would bind half the crest to the left arm.
      for (const sign of sides) repeat(3, i => plate(key + '-filigree-half' + sign + '-' + i, accent,
        [.829,2.181-i*.221,1.052], [[0,0],[.273-i*.051,.091],[0,-.16]],sign));
      for (const sign of sides) {
        const half=key+'-leaf'+sign;
        curve(half+'-vine',accent,[[.829,1.161,1.072,.022],[.829+sign*.161,1.591,1.079,.041],
          [.829+sign*.333,1.943,1.08,.029],[.829+sign*.421,2.213,1.056,.011]],ivory);
        repeat(3,i=>plate(half+'-'+i,ink,[.829+sign*(.134+i*.047),1.658+i*.138,1.096],
          [[0,.096],[.119,.174],[.068,.089],[.053,-.034],[0,-.099],[-.036,-.02]],sign,.026,'dark'));
      }
      bead(key + '-ruby', red, [.829,1.945,1.092], .114);
    } else if (royal && s === -1) {
      twig(key + '-staff', body, [-.937,.912,.696],[-1.273,2.427,.687],.057);
      for (const t of sides) {
        plume(key+'-edge-'+t,[-1.214,2.123,.677],[-1.204+t*.176,2.232,.693],
          [-1.204+t*.352,2.129,.707],.182,body,ivory);
        plate(key+'-blade-'+t,steel,[-1.199,2.143,.722],
          [[0,.109],[.196,.213],[.346,.544],[.371,.136],[.301,-.18],[.16,-.328],[.173,-.124],[0,-.051]],t,.066);
      }
      twig(key+'-point',honey,[-1.254,2.328,.713],[-1.34,2.916,.705],.106,.006);
    } else if ((bronze && s < 0) || (crescent && s > 0) || crested || (cape && s < 0)) {
      const tip = bronze ? [.959,h+.823,.275] : crescent ? [1.51,1.611,.817] : [crested ? -.899 : 1.508,h+.449,.806];
      const grip = [s * x, handY, .696];
      const arc = bronze ? [.118,handY+.811,.583] : crescent ? [.916,handY+.044,.819]
        : cape ? [-.214,handY+1.049,.921] : [-1.336,handY+.897,.924];
      const path = [[...grip,.053,.037],[...arc,cape || crested ? .144 : .088,.039],[...tip,.007,.008]];
      sculpt(key+'-edge',path,steel,{ steps: 14, radial: 8, tip:ice, axis:cape ? [1,-1,0] : [1,0,0] },'accent');
      twig(key + '-guard', accent, [grip[0] - .221, grip[1] + .161, .747], [grip[0] + .216, grip[1] + .161, .736], .04);
      if (crescent) {
        plume(key+'-sheath',grip,[-.516,1.317,.714],[-1.497,1.054,.652],.079,navy,steel);
        curve(key+'-tsuka',ink,[[.411,1.461,.719,.073],[.037,1.387,.714,.067],[-.515,1.318,.715,.067]]);
        repeat(7,i=>box(key+'-wrap-'+i,'accent',[.298-i*.108,1.451-i*.017,.749],
          [.037,.125,.11],[0,0,-.459],honey));
        twig(key+'-tsuba',honey,[.419,1.293,.705],[.384,1.641,.716],.041);
      } else {
        const pommel = [s*(x+(bronze ? .251 : -.077)),handY-.361,.675];
        twig(key+'-handle',dark,pommel,grip,.061);
        bead(key+'-pommel',accent,pommel,.087);
      }
    }
    if (cape) {
      plume('sash-'+s,[s*.131,1.793,.197],[s*.57,1.506,.086],[s*.997,.827,-.228],.167,'#66143b',red);
      repeat(4,i=>bead(key+'-cuff-'+i,honey,[s*(.63+i*.064),h-.982+i*.053,.388],.034));
      const width = s > 0 ? .047 : .127;
      curve('sweep-'+s,steel,[[-1.463,1.86,.563,.006],[-.685,1.385,.761,width*.873,.022],
        [.152,1.122,.869,width,.028],[.783,1.065,.91,width*.614,.021],[1.516,1.132,.937,.003]],
      ice,[0,1,0],5,s > 0 ? 'eye' : 'glow');
    }
  }
  if (crested) {
    repeat(3,i=>plume('vermilion-tail-'+i,[.034,h+.369,-.087],[.582,h+.519-i*.077,-.374],
      [.899+i*.126,h-.344-i*.119,-.671],.086,'#be3d28','#792439'));
    plate('frontal-ruby',red,[0,h+.139,.456],[[0,.123],[.059,-.003],[0,-.083],[-.058,-.006]],1,.034,'eye');
  }
  if (crescent) {
    plate('moon',honey,[0,h+.397,.267],[[-.172,.197],[-.144,.092],[-.076,.041],[.019,.033],
      [.098,.089],[.129,.17],[.134,.24],[.197,.153],[.199,.051],[.168,-.038],[.101,-.111],
      [.022,-.141],[-.078,-.112],[-.164,-.027],[-.197,.079]]);
    repeat(3,i=>box('cuirass-clasp-'+i,'body',[(i-1)*.067,h-.706,.462],[.037,.122,.028],[0,0,.046],ink));
  }
  if (bronze || crested) curve('crest', crested ? '#b44239' : ink, [[0, h + .369, -.061, .087], [.187, h + .614, -.29, .129],
    [.603, h + .386, -.531, .092], [.723, h - .102, -.391, .015]]);
  if (bronze) {
    oval('seat', '#a4804c', [0,.212,.091], [1.098,.117,.842],0);
    // Copper stitching around the cuffs and along the two crossed shins.
    for (const s of sides) {
      const key='pincer-gauntlet-'+s;
      plate(key+'-cuff',body,[s*.598,h-.802,.443],[[.177,-.209],[.217,-.093],[.038,.201],
        [-.136,.145],[-.059,-.078]],s,.124);
      repeat(3,i=>{
        box(key+'-forearm-stitch-'+i,'accent',[s*(.552+.039*i),h-.692-i*.091,.577],
          [.149,.023,.032],[0,0,.345*s],honey);
        box('shin-rail-'+s+'-'+i,'accent',[s*.481,.464+i*.047-s*.069,.713],
          [.468,.032,.043],[0,.026,.016],i===1?steel:ink);
        plate('knee-stud-'+s+'-'+i,honey,[s*(.651+.062*i),.601-.042*i,.501],
          [[0,.043],[.039,.017],[.024,-.029],[-.018,-.036],[-.047,0]],s,.042);
      });
      curve('knee-rim-'+s,honey,[[s*.581,.479,.39,.016],[s*.688,.642,.386,.029],
        [s*.837,.591,.348,.031],[s*.873,.394,.326,.009]],body,[1,0,0],6);
      plate('ponytail-knot-'+s,body,[0,h+.448,-.246],[[0,.034],[.152,.083],[.163,.016],[0,-.029]],s,.047);
      plate('cheek-plane-'+s,skin,[0,h-.006,.322],[[0,.014],[.176,.001],[.15,-.143],[.039,-.189]],s,.042,'body');
      curve('wrinkle-'+s,'#884c4c',[[s*.065,h+.157,.265,.009],[s*.135,h+.179,.236,.013],
        [s*.212,h+.147,.189,.008]],skin,[1,0,0],6);
    }
    bead('monocle', honey, [-.129, h + .046, .336], .073, 'eye');
    ring('optical-rim', 'accent', [-.129,h+.052,.396],.089,[0,0,0],.023,'#693421');
    curve('queue',ink,[[0,h+.274,-.075,.133],[.099,h+.464,-.181,.127],
      [.226,h+.409,-.269,.127],[.194,h-.276,-.413,.106]]);
    for (const s of sides) {
      const key = 'pincer-gauntlet-' + s;
      repeat(3,i=>{
        plate(key+'-leather-'+i,body,[s*(.68-.077*i),h-.874+.136*i,.319+.086*i],
          [[-.18,.051],[-.097,.142],[.22,.024],[.17,-.048],[-.113,-.114]],s,.089);
        plate(key+'-brass-'+i,accent,[s*(.68-.077*i),h-.874+.136*i,.411+.086*i],
          [[-.186,.05],[-.113,.091],[.19,-.015],[.169,-.044],[-.076,.042]],s,.027);
        box('chest-harness-'+s+'-'+i,'accent',[s*(.121+i*.071),h-.693-i*.133,.402],
          [.224,.06,.053],[0,0,-s*.547],body);
        plate('shin-cap-'+s+'-'+i,steel,[s*(.271+.157*i),.467-s*.069,.634],
          [[-.124,.031],[-.063,.124],[.09,.091],[.121,-.063],[-.047,-.134]],s,.067);
      });
      plume('whisker-' + s,[0,h-.094,.397],[s*.142,h-.117,.387],[s*.232,h-.367,.326],.039,ink,steel);
      repeat(3, i => ring('copper-join-' + s + '-' + i,'accent',
        [s*(.318+i*.153),.517-s*.069,.662],.087,[0,0,0],.019,body));
    }
  }
}

function magi({ anatomy: k, body, accent, oval, curve, bead, plume, ring, twig, plate, box }) {
  const arcane = k === 'arcane', time = k === 'chrono';
  const stars = !arcane && !time;
  const cloak = arcane ? '#9373c8' : time ? '#a52b49' : '#511368';
  const spark = arcane ? '#d8f85c' : time ? honey : '#52f0ef';
  curve('robe', time ? ink : arcane ? body : ice, [[0, time ? 1.297 : .659, 0, time ? .361 : stars ? .432 : .797, .341], [0, 1.353, 0, .467, .369],
    [0, 1.472, 0, .334, .227], [0, 2.211, 0, .493, .283], [0, 2.453, .013, .224]], body, [1, 0, 0], 15);
  oval('belt', ink, [0,1.532,0], [.389,.096,.249], stars ? 0 : 1);
  bead('clasp', accent, [0, 1.531, .287], .108);
  oval('face', arcane ? '#5a528a' : time ? '#de9263' : '#2b2953',
    [0,2.751,.127],[.261,.312,.233], stars ? 1 : 2);
  if (time) {
    oval('scarf', '#a01027',[0,2.614,.117],[.404,.172,.336],2);
    plume('streaming-scarf',[-.194,2.61,.168],[-.776,2.872,-.191],[-1.463,2.784,-.461],.178,red,'#801537');
  }
  curve('hood', body, [[0, 2.677, .033, .336, .264], [0, 2.946, .041, .354, .311],
    [.063, 3.257, .031, .239], [time ? .266 : -.123, 3.647, .102, .017]], accent, [1, 0, 0], 12);
  for (const s of sides) {
    plate('visor-' + s, ink, [s*.103,2.766,.351], [[-.109,.036],[.143,.081],[.083,-.054],[-.048,-.034]],s);
    plate('light-' + s,spark,[s*.103,2.766,.401], [[-.072,.006],[.102,.043],[.06,-.015]],s,.013,'eye');
    const robe = arcane ? body : time ? ink : ice;
    const raised = time && s > 0;
    const x = s * (time ? raised ? .832 : .519 : stars ? .417 : .326), y = raised ? 1.218 : .768;
    const z = time ? raised ? .476 : -.019 : .29;
    const toe = time ? raised ? .659 : -.947 : x*1.17;
    const floor = raised ? .476 : stars ? .163 : .23;
    curve('thigh-' + s,robe,[[s*.192,1.401,.099,.208],[x,y,z,.179],[toe,floor+.073,z-.11,.113]],body);
    oval('boot-' + s,time ? '#73402d' : body,[toe,floor,z-.032],[.153,.128,.253],stars ? 0 : 1);
    curve('greave-' + s,steel,[[toe,floor+.09,z,.109],[(toe+x)*.5,(floor+y)*.5,z+.091,.128],
      [x,y,z+.105,.157]],robe,[1,0,0],8,'accent');
    bead('greave-gem-' + s,spark,[x,y,z+.232],.074,'eye');
    if (time) {
      // Flared ivory cuff on the crossing arm and a banded dark sleeve
      // on the arm stretched back behind the rotating gold crescent.
      if (s < 0) {
        plate('left-gauntlet',steel,[-.412,2.017,.671],
          [[-.276,.161],[-.21,.261],[.119,.232],[.282,.064],[.123,-.146],[-.172,-.047]],1,.116);
        repeat(4,i=>box('left-rib-'+i,'accent',[-.587+i*.098,2.136-i*.019,.807],
          [.071,.211,.073],[0,.055,-.216],i%2 ? '#70572f' : honey));
        oval('left-clock-cap',honey,[-.308,2.094,.866],[.14,.139,.079],1,'accent');
        oval('left-clock-glint',ivory,[-.346,2.136,.941],[.055,.038,.017],0,'eye');
      } else {
        repeat(5,i=>box('staff-wrap-'+i,'accent',[.67+.037*i,2.168-.033*i,.271+.032*i],
          [.184,.026,.109],[.238,.142,-.228],i%2 ? steel : ink));
      }
      plate('scarf-fold-'+s,'#741c29',[0,2.583,.445],[[0,.107],[.189,.028],[.347,.114],
        [.223,-.046],[0,-.097]],s,.038,'body');
      plate('visor-ridge-'+s,ink,[0,2.848,.417],[[0,.112],[.217,.154],[.341,.251],
        [.203,.017],[.112,-.013],[0,-.11]],s,.035);
      plate('glint-'+s,honey,[0,2.824,.453],[[.027,.017],[.172,.053],
        [.114,.007],[.046,-.012]],s,.018,'eye');
      plume('hood-plait-'+s,[s*.139,3.104,.173],[s*.187,3.377,.044],
        [.28+s*.054,3.877,-.157],.09,'#292538',navy);
      plate('coat-lapel-'+s,'#1e2534',[s*.134,1.554,.242],
        [[0,.033],[.291,.076],[.603,-.226],[1.126,-.526],[.579,-.463],[.112,-.227]],s,.062);
      plate('lining-'+s,'#971e35',[s*.114,1.301,.179],[[0,.066],[.784,-.241],
        [1.168,-.444],[.603,-.418],[.136,-.619]],s,.031,'body');
      repeat(3,i=>{
        const f=.24*i;
        const px=x*(1-f)+toe*f, py=y*(1-f)+floor*f;
        plate('knee-plate-'+s+'-'+i,steel,[px,py,z+.146],
          [[-.139,.052],[-.021,.113],[.16,.045],[.113,-.066],[.036,-.104],[-.127,-.048]],s,.044);
        box('knee-band-'+s+'-'+i,'body',[px,py-.033,z+.196],[.197,.029,.041],[0,0,-s*.228],ink);
      });
      plate('breastplate-'+s,steel,[0,2.218,.268],[[0,.163],[.229,.136],[.312,.077],[.307,-.021],
        [.221,-.101],[0,-.17]],s,.089);
      plume('red-lining-'+s,[s*.196,1.536,.142],[s*.511,1.272,.165],[s*1.173,.484,-.37],.234,red,'#7c142c');
      plume('hood-sweep-'+s,[s*.136,3.073,.292],[s*.311,3.384,.104],
        [s*.252+.237,3.691,-.19],.098,ink,navy);
      plume('scarf-ridge-'+s,[s*.264,2.679,.156],[s*.193,2.528,.409],[0,2.423,.379],.079,'#9b0622',red);
      repeat(5, i=>box('hood-facet-' + s+'-'+i, 'accent', [s*(.043+.068*i),2.968+.034*i,.312],
        [.063,.154,.108],[0,0,-s*.147],honey));
      plate('collar-' + s,'#bf6334',[s*.247,2.573,.011],[[0,0],[.179,.141],[.469,.674],[.073,.439],[-.092,.623]],s,.127);
    } else if (arcane) {
      // Violet chevrons crest the pale cowl. Hair and chin stay inside
      // the opening and follow the projecting cheek guards.
      plate('cowl-chevron-'+s,'#56428b',[0,2.972,.39],[[.01,.048],[.174,.18],[.231,.339],
        [.177,.295],[.063,.169],[.036,.244]],s,.023,'body');
      plate('cowl-ivory-'+s,ivory,[s*.282,3.039,.372],[[.011,.024],[.131,.091],
        [.214,.362],[.192,.123],[.168,-.059],[.101,-.111]],s,.018);
      plate('cowl-hair-'+s,steel,[0,2.834,.422],[[.117,.049],[.237,.143],
        [.236,-.159],[.196,-.078],[.177,-.25],[.122,-.073]],s,.031);
      plate('cheek-rune-'+s,'#8275c3',[0,2.672,.427],[[.007,.047],[.118,.071],
        [.093,-.037],[.016,-.079]],s,.039);
      plate('hood-eye-'+s,'#ff8558',[0,2.772,.435],[[.039,-.004],[.107,.038],
        [.086,-.007],[.044,-.017]],s,.015,'eye');
      plate('sleeve-lining-'+s,'#763924',[s*.787,1.999,s<0 ? .721 : .426],
        [[-.187,.117],[.056,.193],[.293,.148],[.448,-.298],[.177,-.084],[.035,-.021],[-.073,.032]],s,.053);
      plate('belt-tip-'+s,'#362958',[0,1.546,.275],[[.068,.062],[.386,.062],
        [.347,-.118],[.16,-.102]],s,.035);
      plate('gown-trim-'+s,'#56388d',[0,.916,.392],[[.122,.246],[.326,.26],
        [.517,.124],[.671,.008],[.426,.106],[.309,.039]],s,.035);
      plate('cowl-lining-'+s,ink,[0,2.815,.386],[[0,.121],[.134,.135],[.191,.046],[.148,-.124],
        [.091,-.204],[0,-.234]],s,.014,'dark');
      plume('cheek-guard-'+s,[s*.141,2.855,.433],[s*.163,2.668,.341],[s*.087,2.524,.316],.043,'#914325',honey);
      curve('hood-trim-'+s,ice,[[s*.133,2.868,.413,.023],[s*.337,3.036,.328,.043],[s*.504,3.241,.207,.04],
        [s*.521,3.485,.161,.008]],accent);
      curve('hood-panel-'+s,steel,[[s*.063,2.908,.361,.035],[s*.146,3.155,.259,.06],
        [s*.097,3.408,.202,.03],[-.106,3.589,.126,.008]],ice);
      curve('breast-curl-'+s,ice,[[s*.062,2.074,.34,.036],[s*.206,2.008,.333,.092],
        [s*.339,2.179,.283,.079],[s*.321,2.309,.274,.049],[s*.199,2.197,.327,.012]],accent);
      repeat(2,i=>{
        const r=.181*i;
        curve('hem-curl-'+s+'-'+i,ice,[[s*(.113+r),1.413,.311,.063],[s*(.477+r),1.161,.404,.119],
          [s*(.733+r),.956,.389,.12],[s*(.796+r),.69,.294,.041],[s*(.632+r),.838,.326,.009]],body);
        plume('robe-fold-'+s+'-'+i,[s*(.061+r),1.441,.318],[s*(.092+r),.946,.377],
          [s*(.253+r),.451,.131],.072,ink,accent);
      });
      plate('hood-lobe-' + s,body,[s*.241,2.989,.211], [[-.104,-.016],[.132,.072],[.274,.431],[.331,.088],
        [.21,-.131],[.017,-.23]],s,.151);
      plume('robe-swirl-' + s, [s*.168,1.516,.314], [s*.413,1.107,.356], [s*1.041,.472,.304], .232,ice,body);
      curve('robe-piping-' + s, '#b65828', [[0,2.496,.239,.032],[s*.258,2.156,.288,.061],
        [s*.035,1.804,.283,.023]],accent);
    } else {
      // A wide violet lining appears beneath the split white robe and
      // behind the clock face. Two little turquoise clasps sit on the fold.
      plate('mantle-lining-'+s,'#47085b',[0,0,-.166],[[.027,2.462],[.456,2.483],[.838,1.912],
        [1.432,.576],[1.169,.63],[.712,.458],[.237,.544],[.004,.488]],s,.097);
      plate('mantle-fold-'+s,'#451273',[0,0,.133],[[.329,2.444],[.58,2.261],
        [.888,1.596],[1.307,.689],[.831,1.197],[.45,1.624]],s,.082);
      plate('skirt-panel-'+s,ice,[0,0,.281],[[.132,1.574],[.321,1.408],[.741,.886],
        [1.177,.25],[1.087,.054],[.739,.18],[.477,.616],[.258,1.111]],s,.091);
      plate('hem-trim-'+s,steel,[0,0,.378],[[.355,1.157],[.428,1.102],[.773,.292],
        [1.035,.117],[.707,.285],[.489,.742]],s,.036);
      plate('hood-dark-'+s,ink,[0,2.773,.361],[[0,.118],[.195,.049],[.144,-.119],
        [.081,-.176],[0,-.242]],s,.029,'dark');
      plate('heel-'+s,steel,[x,.083,.514],[[.113,.1],[.192,-.048],[.058,-.043],
        [-.076,.012],[-.023,.138]],s,.074);
      plate('winged-collar-'+s,ink,[0,2.263,.314],
        [[0,.033],[.192,.307],[.645,.387],[.452,.174],[.245,.048],[.115,-.097]],s,.061);
      plate('collar-brooch-'+s,spark,[0,2.296,.381],[[.071,.114],[.129,.179],[.211,.143],
        [.196,.05],[.098,.038]],s,.032,'eye');
      plate('trim-'+s,ivory,[0,2.293,.388],[[.081,.178],[.233,.292],[.541,.322],[.316,.267]],s,.024);
      plume('train-'+s,[s*.179,1.471,.247],[s*.589,.792,.449],[s*1.192,.073,.459],.134,ice,steel);
      plate('crest-'+s,honey,[0,3.052,.389],[[0,.219],[.042,.131],[.161,.066],[.11,-.017],
        [.041,.016],[0,-.144]],s,.025);
      curve('crown-rail-'+s,honey,[[s*.151,2.881,.322,.036],[s*.214,3.032,.334,.041],
        [s*.176,3.242,.208,.023],[-.087,3.581,.137,.011]],ivory);
      plate('shoulder-border-'+s,'#482161',[s*.218,2.322,.237],
        [[-.04,.063],[.201,.171],[.53,.243],[.373,.106],[.119,-.039],[.027,-.085]],s,.055);
      plume('mantle-braid-'+s,[s*.197,2.241,.192],[s*.719,1.703,-.164],
        [s*1.322,.347,-.509],.089,honey,ivory);
      repeat(3,i=>{
        const w=i*.079;
        plume('tress-'+s+'-'+i,[s*.107,2.893,.233],[s*(.331+w),2.668,.191],
          [s*(.442+w),2.106-w,.151],.057,ice,steel);
        plate('boot-scroll-'+s+'-'+i,'#7ba3ce',[x,.681+w,.533],
          [[-.096,.029],[.038,.017],[.081,.072],[.049,-.035],[-.044,-.066]],s,.023);
      });
      plume('flowing-hair-' + s, [s*.23,3.137,.133], [s*.74,2.577,-.034], [s*1.369,2.042,-.26],.089,'#f1cda6','#e3cab2');
      plume('split-robe-' + s, [s*.163,1.473,.193],[s*.55,.812,.321],[s*1.054,.139,.289],.248,steel,ice);
      bead('circlet-' + s,accent,[s*.187,3.008,.291],.069,'eye');
    }
    repeat(4, i => plume('mantle-' + s + '-' + i, [s * .171, 2.363, -.119],
      [s * (.411 + i * .154), 1.419, -.437], [s * (.51 + i * .289), .424 + .139 * i, -.738], .253, cloak, body));
    plume('shoulder-' + s, [s * .141, 2.09, 0], [s * .452, 2.331, .083],
      [s * (arcane ? .989 : .786), arcane ? 2.916 : 2.587, -.056], .243, body, accent);
    const key = s > 0 ? 'staff-hand' : 'left';
    const cast = s < 0;
    const hand = stars ? (s > 0 ? [.374,1.735,.771] : [-.827,1.537,.373])
      : cast ? [arcane ? -.858 : -.126,arcane ? 2.193 : 1.993,.879]
      : [s*.863,1.949,.531];
    curve(key + '-sleeve', time ? ink : body, [[s * .341, 2.341, .049, .214], [s * .748, 1.949, .091, .165],
      [hand[0], hand[1], hand[2]-.252, arcane ? .343 : .177]], arcane ? '#714127' : accent);
    bead(key + '-palm', arcane ? '#544684' : time ? ink : steel, hand, .143);
    if (cast) repeat(5,i=>{
      const [x,y,z]=hand, t=i-2, a=(stars ? PI+.179 : time ? 1.277 : .162)+t*(stars ? .268 : .426);
      const at = (d,h,r) => [x+sin(a)*d,y+cos(a)*d,z+h,r];
      const length = stars ? .262-.021*Math.abs(t) : i===4 ? .224 : .417-.029*Math.abs(t);
      curve(key+'-casting-'+i,stars ? steel : arcane?'#524088':ink,[at(.073,.017,.041),at(length*.54,.156,.051),
        at(length*.916,.213,.041),at(length,.162,.026)],stars ? ice : arcane?'#927dd8':navy);
    });
    else repeat(4,i=>{
      const [x,y,z] = hand;
      curve(key+'-grip-'+i,steel,[[x-.099,y-.112+.053*i,z+.046,.038],
        [x,y-.105+.053*i,z+.153,.041],[x+.088,y-.103+.053*i,z+.121,.03]],ice,[0,1,0],6);
    });
    const [hx,hy,hz] = hand;
    if (!cast) curve(key+'-thumb',time ? ink : steel,[[hx-.11,hy-.062,hz+.071,.059],
      [hx-.107,hy+.083,hz+.129,.058],[hx+.011,hy+.121,hz+.161,.037]],time ? navy : ice);
    else curve(key+'-palm-line',arcane ? '#9073ac' : navy,[[hx-.12,hy-.041,hz+.134,.011],
      [hx-.042,hy+.029,hz+.146,.029],[hx+.107,hy+.053,hz+.116,.006]],ink);
    bead('mantle-gem-' + s, spark, [s * .255, 2.284, .29], .093);
    if (arcane || time) curve('ear-' + s, accent, [[s * .23, 2.966, .116, .096],
      [s * .479, 3.074, .085, .111], [s * .536, time ? 3.214 : 3.566, .011, .015]]);
    else plume('stole-' + s, [s * .176, 2.91, .27], [s * .262, 2.54, .396], [s * .224, 2.143, .446], .091, ice, steel);
  }
  if (arcane) {
    ring('staff-halo','glow',[.881,2.921,.506],.283,[0,0,0],.021,'#a9ff88');
    around(10,(a,i)=>box('staff-ray-'+i,'glow',[.881+.324*cos(a),2.921+.324*sin(a),.507],
      [.057,.029,.024],[0,0,a],spark));
    twig('staff-post', navy, [.824, .289, .613], [.891, 2.928, .489], .041);
    bead('staff-gem', spark, [.881, 2.921, .498], .163, 'eye');
    oval('staff-aura',spark,[.881,2.921,.498],[.234,.242,.217],1,'glow');
    repeat(3,i=>ring('staff-collar-'+i,'accent',[.891,2.61+i*.074,.498],.127-i*.019,[PI/2,0,0],.019,jade));
    for (const s of sides) plume('staff-prong-' + s, [.871, 2.677, .496], [.907 + s * .212, 2.908, .549],
      [.883 + s * .117, 3.399, .581], .073, navy, jade);
  } else {
    const cx = time ? -.624 : .39, y = time ? 2.744 : 1.733, r = time ? .804 : .784;
    const n = time ? 17 : 16;
    if (time) {
      const rim = [];
      repeat(22, i=>{
        const a = .59 + i*.193;
        rim.push([cx + r*cos(a),y + r*sin(a),.179,.058+i*.004,.055]);
      });
      curve('staff-clock',honey,rim,ivory,[1,0,0],8,'accent');
      twig('staff-post',ink,[-1.081,2.008,.53],[1.371,1.853,.517],.062);
    } else {
      ring('staff-clock', 'accent', [cx, y, .673], r, [0,0,0], .127, '#e4ebcb');
      ring('staff-bezel','accent',[cx,y,.66],r+.09,[0,0,0],.037,honey);
    }
    repeat(n, i => {
      const a = time ? .617+i*.228 : i * PI * 2 / n;
      const at = radius => [cx + cos(a) * radius, y + sin(a) * radius, time ? .18 : .765];
      if (time) {
        box('staff-tick-'+i,'accent',at(r+.08),[.127,.119,.123],[0,0,a],honey);
        const point = (angle, distance) => [cos(angle)*distance,sin(angle)*distance];
        plate('staff-facet-'+i,i%2 ? honey : '#ffe9a8',[cx,y,.231],
          [point(a-.096,r-.047),point(a,r+.166),point(a+.114,r+.113),point(a+.092,r-.116)],1,.041);
        box('staff-dial-line-'+i,'glow',at(r-.123),[.104,.017,.033],[0,0,a],ivory);
      }
      else if (i%4) twig('staff-tick-' + i,ink, at(r - .095), at(r + .083), .013,.019);
      else {
        bead('staff-boss-'+i,honey,at(r),.1);
        twig('staff-arrow-'+i,honey,at(r),at(r-.354),.064,.007);
      }
    });
    if (!time) {
      repeat(12,i=>{
        const a=i*PI/6;
        box('staff-hour-mark-'+i,'accent',[cx+.729*cos(a),y+.729*sin(a),.796],
          [.087,.018,.025],[0,0,a],ink);
      });
      twig('staff-post', '#292849', [-1.365,3.354,.835], [1.443,.742,.767], .048);
      for(const s of sides)plate('staff-diamond-'+s,honey,[cx+s*.614,y-s*.554,.861],
        [[-.147,.182],[.182,-.111],[.194,-.225],[-.1,.005]],s,.054);
    }
    if (time) {
      bead('chest-jewel',honey,[0,2.251,.394],.113);
      repeat(3,i=>box('buckle-strap-'+i,'body',[.013,1.596+i*.088,.287],[.667,.062,.047],[0,0,i===1 ? .101 : -.071],i===1?steel:ink));
      twig('staff-join',honey,[-.742,1.993,.151],[-.742,1.991,.563],.132,.153);
      repeat(3,i=>plume('tunic-'+i,[-.049,1.751,.182],[-.233-i*.114,1.317-i*.146,.299],
        [-.741-i*.103,.977-i*.193,.191],.173,ink,'#8b2645'));
    } else {
      around(16,(a,i)=>box('staff-inlay-'+i,'accent',[cx+.806*cos(a),y+.806*sin(a),.788],
        [.131,.02,.031],[0,0,.178+a],i%4 ? navy : honey));
      for(const s of sides) {
        plume('staff-petal-'+s,[-1.331,3.313,.843],[-1.282+s*.102,3.426,.855],
          [-1.108+s*.204,3.499,.849],.057,honey,ivory,'accent');
      }
      bead('staff-crown',honey,[-1.305,3.3,.832],.124);
      plume('staff-crown-fin',[-1.306,3.311,.818],[-1.134,3.544,.814],[-.778,3.628,.819],.071,honey,ivory,'accent');
    }
    bead('staff-pivot', honey, time ? [-.748,1.994,.554] : [cx,y,.811], .117);
  }
}

function flyingMachines({ anatomy: k, body, accent, bead, oval, curve, twig, box, ring, plume, plate }) {
  if (k === 'web-robot') {
    // The camera looks down onto the wheel array and the slotted carapace.
    curve('sensor-keel',navy,[[0,1.919,.773,.326,.153],[0,1.537,.828,.462,.153],
      [0,1.267,.758,.371,.076],[0,1.104,.539,.186,.034]],ink);
    for(const s of sides) {
      plate('sensor-shroud-'+s,navy,[0,1.742,.913],
        [[.047,.204],[.33,.143],[.471,-.111],[.368,-.069],[.206,-.297],[.062,-.134]],s,.076);
      plume('scoop-'+s,[s*.412,1.616,.83],[s*.279,1.366,1.003],[s*.041,1.236,.936],.063,steel,navy);
      curve('rail-'+s,steel,[[s*.127,1.937,.772,.023],[s*.379,2.067,.551,.058],
        [s*.381,2.121,-.19,.061],[s*.202,2.064,-.689,.02]],navy);
      repeat(3,i=>{
        box('vent-'+s+'-'+i,'body',[s*(.167+i*.063),1.417+i*.072,.994],[.163,.039,.037],[0,.089,s*.391],ink);
        box('face-light-'+s+'-'+i,'eye',[s*(.148+i*.063),1.442+i*.072,1.019],[.093,.012,.014],[0,.089,s*.391],accent);
      });
    }
    oval('shell', '#0a1025', [0,1.741,0], [.573,.466,.904], 1, 'accent');
    repeat(3,i=>box('dorsal-led-'+i,'eye',[(i-1)*.128,2.15,-.099],[.048,.046,.417],[.093,0,0],accent));
    for (const s of sides) repeat(4, i => {
      const z = .887 - i*.551, x = [.849,1.271,1.287,1.093][i], y=.716+.174*i;
      const key = (i < 2 ? 'pincer-limb-' : 'track-') + s + '-row' + i;
      const joint = [s*(.496+.267*sin(i)), 1.876+.247*i, z*.774];
      const end = [s*x,y,z * 1.33];
      curve(key, '#0b0a1b', [[s*.326,1.816,.47*z,.123],[...joint,.264],
        [s*x,y+.539,z,.279],[...end,.191]],'#14132d',[1,0,0],7);
      curve(key + '-strip', accent, [[s*.422,1.992,.47*z,.023],[joint[0],joint[1]+.073,joint[2]+.242,.049],
        [s*x,y+.532,z+.263,.029],[s*x,y+.104,end[2]+.191,.031]],accent,[1,0,0],6,'eye');
      plate(key+'-cowl','#171133',joint,[[-.219,.016],[.211,.359],[.374,.388],[.183,.148],[.259,-.005],[-.215,-.166]],s,.24);
      // Flat knuckle guards frame the luminous panel on each outer leg.
      plate(key+'-facet',ink,[s*x,y+.433,z+.264],
        [[-.175,.014],[-.105,.281],[.037,.369],[.176,.261],[.151,.038],[.076,.145],[-.032,.173]],s,.073);
      plate(key+'-edge-flash',accent,[s*x,y+.433,z+.342],
        [[-.135,.034],[-.064,.242],[.054,.287],[.146,.188],[.036,.239],[-.037,.203]],s,.019,'eye');
      plate(key+'-underside','#211c43',[s*x,y+.174,z+.172],
        [[-.241,.411],[-.191,.668],[.169,.772],[.246,.516],[.168,.042],[.049,-.071],[-.109,.046]],s,.096);
      plate(key+'-groove',accent,[s*x,y+.174,z+.271],
        [[-.211,.404],[-.19,.555],[-.119,.311],[-.064,.141],[-.133,.238]],s,.022,'eye');
      box(key+'-tire','body',end,[.174,.377,.416],[0,.289*s,0],'#171121');
      ring(key+'-roller','accent',end,.207,[0,1.153*s,0],.072,'#131327');
      bead(key+'-axle',steel,end,.097);
      plate(key+'-hinge',navy,[joint[0],joint[1],joint[2]+.253],
        [[-.178,.045],[.051,.174],[.398,.113],[.222,.034],[.237,-.079],[-.031,-.132]],s,.081);
      plate(key+'-inlay',steel,[joint[0],joint[1],joint[2]+.346],
        [[-.102,.064],[.063,.128],[.296,.092],[.038,.064]],s,.024);
      repeat(3,j=>box(key+'-tread-'+j,'accent',[s*x,y-.102+j*.098,end[2]+.203],
        [.221,.042,.063],[0,-s*.192,0],navy));
      curve(key+'-fork',steel,[[s*x,y+.388,z+.194,.028],
        [s*(x+.112),y+.133,end[2]+.159,.062],[s*(x+.107),y-.066,end[2],.028]],navy);
      const r = .993 - .041 * (i%2);
      oval('sensor-rim-'+s+'-'+i,body,[s*(.112+.182*(i%2)),1.691+.161*Math.floor(i/2),r],[.123,.123,.102],0);
      bead('sensor-' + s + '-' + i, accent, [s*(.112+.182*(i%2)),1.691+.161*Math.floor(i/2),r+.071], .055,'eye');
    });
    return;
  }
  for (const mini of [false, true]) {
    const x = mini ? -.541 : -.189, y = mini ? 2.791 : 1.352, z = mini ? -.611 : .286, r = mini ? .56 : 1;
    const key = mini ? 'escort-' : 'airframe-';
    const at = (dx, dy, dz) => [x + r*(.607*dx-.795*dz), y + r*dy, z + r*(.795*dx+.607*dz)];
    const tint = mini ? '#655b27' : '#343449';
    // Separate windshield facets on both airframes catch the two lights.
    for (const s of sides) {
      curve(key+'visor-'+s,ink,[[...at(s*.044,.126,1.037),.014*r],
        [...at(s*.119,.297,.616),.027*r],[...at(s*.185,.408,.237),.016*r]],steel,[.607,0,.795],6);
      plate(key+'intake-'+s,navy,at(s*.417,.042,.22),[[0,.084],[.134,.031],[.126,-.131],
        [-.045,-.111],[-.117,-.021]].map(pair=>pair.map(v=>v*r)),s,.052*r);
    }
    curve(key+'spine',tint,[[...at(0,.274,.197),r*.147],[...at(0,.357,-.531),r*.171],
      [...at(0,.212,-1.121),r*.075]],navy,[.607,0,.795]);
    twig(key+'hub-cap',navy,at(0,.614,0),at(0,.702,0),r*.167,r*.102);
    for(const s of sides) {
      const rail=(j,x,y,z)=>[...at(s*x,y,z),j*r];
      curve(key+'window-'+s,ink,[rail(.064,.102,.049,1.092),rail(.129,.247,.131,.779),
        rail(.19,.317,.141,.327),rail(.126,.316,.172,-.12)],mini?'#c32916':'#223453',[0,1,0]);
      curve(key+'window-rim-'+s,steel,[rail(.022,.148,.104,1.063),rail(.019,.311,.242,.823),
        rail(.026,.498,.318,.261),rail(.031,.436,.254,-.188)],navy);
      curve(key+'canopy-'+s,ink,[rail(.024,.394,.337,.503),rail(.031,.51,.144,.49),
        rail(.036,.391,-.106,.478)],navy);
      curve(key+'skirt-'+s,tint,[rail(.099,.106,-.246,1.051),rail(.059,.371,-.226,.586),
        rail(.077,.498,-.179,-.083)],navy);
      for(let j=0;j<2;j++) twig(key+'vent-'+s+'-'+j,ink,at(s*.442,.107,-.182-.241*j),
        at(s*.523,-.063,-.149-.241*j),.023*r);
      bead(key+'lamp-'+s,mini?red:ivory,at(s*.191,-.156,1.112),.051*r,'eye');
      twig(key+'fin-'+s,steel,at(s*.089,.271,-1.511),at(s*.324,.276,-1.517),.061*r,.034*r);
    }
    curve(key+'cabin',tint,[[...at(0,.063,-.773),.211*r],[...at(0,0,-.092),.439*r,.367*r],
      [...at(0,-.112,.858),.332*r,.231*r],[...at(0,-.176,1.205),.117*r]],steel,[.607,0,.795],12,'accent');
    curve(key+'glass',mini?'#512416':'#0e101f',[[...at(0,.143,-.383),.252*r],[...at(0,.172,.301),.388*r,.261*r],
      [...at(0,-.073,1.083),.196*r,.092*r]],ink,[.607,0,.795],12);
    twig(key+'tail',tint,at(0,0,-.34),at(0,.329,-1.817),.162*r,.061*r);
    const axle = at(0,.471,-1.793);
    twig(key+'rudder',steel,at(0,.274,-1.721),at(0,.729,-1.859),.082*r,.049*r);
    around(3,(a,i)=>twig(key+'fan-'+i,navy,axle,at(0,.471+.291*sin(a),-1.793+.293*cos(a)),.047*r,.026*r));
    twig(key + 'hub', steel, at(0, .269, 0), at(0, .643, 0), .078 * r);
    around(4,(a,i)=> {
      const blade = d => at(.977*d*cos(a),.619+.033*d,.977*d*sin(a));
      plume(key+'blade-'+i,blade(.02),blade(.863),blade(1.433),.076*r,ink,accent);
      plume(key+'motion-'+i,blade(.246),blade(.871),blade(1.471),.157*r,steel,ice,'glow');
    });
    for (const s of sides) {
      bead(key + 'eye-' + s, mini ? red : honey, at(s * .12, -.047,1.062), .057 * r, 'eye');
      curve(key+'skid-'+s,steel,[[...at(s*.34,-.472,-.634),.033*r],[...at(s*.34,-.5,.815),.042*r],
        [...at(s*.34,-.453,1.003),.021*r]],ink);
      for (const t of sides) twig(key + 'strut-' + s + '-' + t,tint,at(s*.211,-.198,t*.35),at(s*.343,-.499,t*.376),.041*r);
      twig(key+'turbine-'+s,steel,at(s*.39,0,.227),at(s*.39,0,-.636),.183*r,.117*r,'accent');
      bead(key+'exhaust-'+s,ink,at(s*.39,0,-.66),.102*r);
      curve(key+'door-'+s,steel,[[...at(s*.114,.162,.739),.023*r],[...at(s*.37,.134,.401),.032*r],
        [...at(s*.42,-.083,.168),.022*r]]);
    }
  }
  // The three probes trail the airframe at different depths.
  const probes=[[-.587,.559,.794],[1.161,1.039,.137],[-.263,2.357,.166]];
  probes.forEach(([x,y,z],i)=>{
    const key='probe-'+i;
    curve(key+'-body',steel,[[x-.199,y-.051,z+.132,.059],[x,y,z,.106],[x+.157,y+.046,z-.087,.047]],navy);
    for(const s of sides) plate(key+'-fin',steel,[x,y,z],[[0,0],[.176,s*.151],[.119,0]],1,.047);
    bead(key+'-light',honey,[x-.197,y-.05,z+.147],.028,'eye');
    const tails = [[-.068,1.161,.292,.018],[.213,1.214,.157,.018],[.126,1.587,-.052,.014]];
    const bends = [[.617,.263,.69,.018],[1.038,.534,.211,.018],[.912,2.562,-.114,.013]];
    curve(i ? 'tether-'+i : 'tether',ink,[tails[i],bends[i],[x+.147,y+.031,z-.071,.016]],navy,[1,0,0],6);
  });
}

function goblin({ body, accent, oval, curve, twig, plume, plate }) {
  oval('back', jade, [0, 1.402, -.138], [.529, .758, .448], 1);
  oval('belly', '#061715',[0,1.292,.171],[.54,.543,.212],1,'dark');
  oval('nose',jade,[0,2.227,.631],[.143,.065,.052],0);
  plate('horn-highlight',ivory,[0,2.59,.671],[[.061,0],[-.011,.303],[-.039,.02]],1,.024);
  plate('belly-shadow','#061211',[0,1.153,.34], [[-.382,.054],[-.246,.172],[-.207,.339],[-.106,.218],
    [0,.424],[.106,.218],[.207,.339],[.246,.172],[.382,.054],[.296,-.184],[0,-.278],[-.296,-.184]],1,.066,'dark');
  oval('head', body, [0, 2.344, .226], [.524, .396, .408], 2);
  oval('maw', ink, [0, 2.079, .563], [.217, .197, .086]);
  oval('tongue', red, [0,2.005,.629],[.109,.063,.037]);
  twig('horn', accent, [0, 2.55, .54], [0, 2.937, .642], .117, .014);
  for (const s of sides) {
    oval('nostril-'+s,ink,[s*.049,2.221,.688],[.031,.017,.023],0);
    // The long pointed lobes meet in an M-shaped brow. Keep the dark
    // band just below the outer glint, visible under the elevated camera.
    plate('ear-shadow-'+s,'#07291a',[0,2.398,.291],[[.396,.088],[.779,.073],
      [1.435,-.13],[1.209,-.146],[.69,-.061],[.449,-.092]],s,.039,'body');
    plume('ear-shine-'+s,[s*.193,2.51,.506],[s*.623,2.708,.459],[s*1.362,2.341,.207],
      .056,'#61d38d',jade);
    plate('chin-fang-'+s,ivory,[0,2.047,.667],[[.039,0],[.089,-.033],[.071,-.098]],s,.019);
    repeat(3,i=>plate('forehead-mark-'+s+'-'+i,ink,[0,2.322,.671],
      [[.031+i*.017,.046],[.049+i*.023,.109],[.046+i*.017,.041]],s,.016,'dark'));
    plate('pincer-claw-'+s+'-spur',accent,[s*.604,1.182,.428],
      [[-.111,.046],[.016,.074],[.151,.253],[.118,.073],[.021,-.048]],s,.07);
    curve('brow-'+s,body,[[0,2.39,.656,.049],[s*.248,2.524,.617,.085],[s*.433,2.494,.546,.061],
      [s*.618,2.584,.491,.017]],jade);
    curve('cheek-'+s,body,[[s*.163,2.249,.577,.026],[s*.273,2.156,.561,.074],
      [s*.247,1.991,.531,.036],[s*.132,1.865,.416,.011]],jade);
    curve('ear-rim-'+s,body,[[s*.104,2.561,.399,.207,.142],[s*.589,2.721,.317,.238,.145],
      [s*.967,2.637,.254,.212,.124],[s*1.352,2.427,.176,.123,.084],[s*1.534,2.314,.127,.017,.022]],jade,[0,1,0],10);
    curve('lower-lip-'+s,body,[[0,1.911,.589,.049],[s*.153,1.955,.631,.045],
      [s*.184,2.119,.621,.024]],jade);
    twig('incisor-'+s,ivory,[s*.049,2.184,.641],[s*.049,2.114,.664],.033,.003);
    plate('eye-' + s,ink,[0,2.29,.61],[[.02,.081],[.341,.221],[.222,.016],[.114,-.009]],s);
    plate('glare-' + s,ivory,[0,2.29,.658],[[.061,.079],[.304,.187],[.161,.026]],s,.012,'eye');
    oval('pupil-' + s,ink,[s*.172,2.379,.676],[.029,.045,.019],0);
    plume('ear-' + s, [s * .139, 2.479, .351], [s * .728, 2.636, .21], [s * 1.536, 2.25, .102], .337, body, jade);
    plume('ear-lining-' + s,[s*.213,2.403,.361],[s*.729,2.566,.261],[s*1.406,2.287,.128],.128,jade,ink);
    curve('wing-' + s + '-hook',jade,[[s*.877,1.608,-.152,.025],[s*.967,2.191,-.279,.198],[s*.832,2.863,-.282,.239],
      [s*.668,3.272,-.215,.121]],body);
    curve('wing-' + s + '-tip',accent,[[s*.698,3.201,-.196,.093],[s*.497,3.364,-.168,.078],
      [s*.221,3.369,-.154,.006]],ivory);
    repeat(3,i=>plume('ruff-'+s+'-'+i, [s*.204,2.238,.38],[s*.371,2.182-i*.079,.392],
      [s*(.684-i*.111),2.13-i*.159,.309],.099,body,jade));
    twig('tooth-'+s,ivory,[s*.136,2.149,.649],[s*.113,1.984,.683],.054,.006);
    twig('pincer-claw-'+s+'-elbow-spur',accent,[s*.648,1.426,.27],[s*.903,1.653,.123],.092,.006);
    curve('leg-' + s, body, [[s*.096,1.097,0,.269],[s*.928,1.091,-.033,.374],[s*1.253,.939,-.089,.247],
      [s*.73,.555,-.17,.145],[s*.565,.29,-.212,.134]],jade);
    oval('thigh-'+s,body,[s*1.014,1.003,-.076],[.559,.402,.391],1);
    repeat(4,i=>{
      const y=1.029-i*.061;
      plume('thigh-stripe-'+s+'-'+i,[s*.572,y+.145,.114],[s*.802,y,.273],
        [s*1.203,y-.126,.193],.041,ink,jade);
    });
    repeat(4,i=>plate('pincer-claw-'+s+'-spot-'+i,ink,[s*(.509-i*.021),1.083-i*.104,.461+i*.044],
      [[-.111,.055],[.068,-.018],[-.099,.023]],s,.049,'dark'));
    plate('muzzle-mask-'+s,'#76d28d',[0,2.281,.564],[[.055,.01],[.238,.109],[.327,.168],[.637,.136],
      [.462,.043],[.669,-.126],[.408,-.073],[.517,-.219],[.248,-.097],[.185,-.17],[.095,-.059]],s,.038);
    plate('cheek-spike-'+s,body,[0,2.237,.516],[[.161,.019],[.371,.043],[.708,-.213],
      [.437,-.138],[.567,-.309],[.242,-.141]],s,.041);
    const key = 'pincer-claw-' + s;
    curve(key, body, [[s * .418, 1.991, .039, .156], [s * .574, 1.316, .226, .198],
      [s * .446, .307, .642, .148]], jade);
    oval(key + '-palm', body, [s * .469, .247, .739], [.272, .119, .186]);
    curve(key+'-tendon',body,[[s*.646,1.622,.333,.063],[s*.618,1.197,.427,.081],
      [s*.463,.416,.677,.034]],mint);
    oval(key+'-shoulder',body,[s*.565,1.764,.258],[.173,.435,.178],1);
    oval('foot-' + s, body, [s * .743, .266, 0], [.417, .157, .281]);
    repeat(4, i => {
      const u=.185+.158*i;
      curve(key+'-digit-'+i,accent,[[s*u,.254,.775,.074],[s*(u+.053),.261,.907,.081],
        [s*(u+.157),.147,1.026,.009]],ivory);
      curve('toe-'+s+'-'+i,accent,[[s*(.643+.119*i),.256,.112,.081],[s*(.903+.113*i),.313,.213,.073],
        [s*(1.168+.108*i),.153+.037*i,.317,.006]],ivory);
    });
  }
}

function rider({ body, accent, oval, curve, twig, plume, eyes, bead, plate }) {
  const horse = '#84599f';
  oval('horse', horse, [0, 1.176, -.17], [.503, .517, .907], 2);
  curve('neck', horse, [[0, 1.256, .237, .362], [-.14, 1.683, .49, .369], [-.337, 1.78, .802, .339]], horse);
  curve('snout', horse, [[-.312,1.838,.723,.274], [-.481,1.672,.984,.263], [-.674,1.411,1.362,.247]]);
  oval('mask', body, [-.392,1.879,.787],[.351,.207,.386]);
  plume('nose-guard',[-.317,1.973,.768],[-.503,1.877,1.108],[-.721,1.508,1.474],.123,body,steel,'accent');
  repeat(7,i=>plume('mane-'+i,[-.256,1.959,.601-i*.092],[.096,2.139,.538-i*.144],
    [.816,2.014-i*.076,.162-i*.174],.127,honey,ivory));
  plate('chevron',accent,[0,2.905,.206],[[-.313,.219],[0,.081],[.312,.228],[.076,-.175],[0,-.346],[-.092,-.154]]);
  plate('visor',ink,[0,2.909,.268],[[-.213,.121],[0,.069],[.218,.114],[0,-.16]],1,.041,'dark');
  plate('nose-fin',steel,[0,2.903,.323],[[-.052,.099],[0,.171],[.052,.099],[0,-.224]],1,.091);
  plume('streamer',[-.121,3.189,.071],[.367,3.511,-.472],[1.189,3.422,-.683],.082,accent,ink);
  repeat(3,i=>plume('tail-tuft-'+i,[0,1.506,-.854],[.67,1.752-i*.164,-1.109],
    [1.267,1.804-i*.224,-1.267],.121,ivory,honey));
  curve('tail', honey, [[0, 1.476, -.833, .104], [.372, 1.56, -1.136, .175], [1.264, 1.528, -1.226, .032]]);
  oval('rider', body, [0, 2.211, -.089], [.39, .637, .291], 1, 'accent');
  oval('helm', body, [0, 2.932, -.091], [.31, .369, .331], 1, 'accent');
  plume('horse-crest',[-.535,1.992,1.134],[-.321,2.179,.817],[-.213,2.349,.483],.128,accent,honey);
  for (const s of sides) {
    // A raised zigzag links the blue chamfron to the pointed brow band.
    plate('brow-blaze-'+s,body,[-.509,1.977,1.174],[[0,.135],[.162,.18],[.269,.293],
      [.234,.07],[.086,-.034],[0,-.107]],s,.037);
    plate('brow-edge-'+s,honey,[-.501,1.973,1.216],[[0,.013],[.139,.086],
      [.254,.224],[.161,.032],[0,-.087]],s,.018);
    plate('steed-cheek-'+s,body,[-.483+s*.093,1.817,1.236],[[0,.104],[.138,.129],
      [.303,.137],[.222,.032],[.326,-.067],[.073,-.041],[-.004,-.151]],s,.031);
    plate('steed-pupil-'+s,honey,[-.482+s*.089,1.838,1.273],[[0,.013],[.181,.061],
      [.092,-.023],[.034,-.037]],s,.019,'eye');
    plume('steed-lock-'+s,[-.109,1.932,.497],[.388,2.157,.224+s*.089],
      [1.173,1.779+.176*s,-.548],.097,'#f8cc3e',ivory);
    plate('helm-light-'+s,'#89dcfa',[0,3.002,.351],[[0,.163],[.082,.222],
      [.166,.216],[.087,.052],[0,-.077]],s,.019,'eye');
    repeat(4,i=>plate('pincer-rider-'+s+'-wrap-'+i,ice,[s*.796,(s>0 ? 2.412 : 2.042)+.049*i,.349],
      [[-.121,.006],[.073,.075],[.117,.066],[-.08,-.017]],s,.027));
    oval('steed-eye-'+s, honey,[-.438+s*.219,1.782,1.119],[.089,.041,.046],0,'eye');
    curve('barding-'+s,body,[[-.267+s*.217,2.069,.742,.066],[-.449+s*.289,1.904,1.109,.085],
      [-.722+s*.166,1.572,1.415,.019]],steel);
    curve('bridle-'+s,honey,[[-.49+s*.257,1.812,1.026,.028],[-.638+s*.219,1.539,1.302,.041],
      [-.686+s*.089,1.444,1.547,.02]],ivory);
    plate('cheek-guard-'+s,body,[0,2.944,.264],[[.13,.057],[.295,.053],[.266,-.156],
      [.081,-.288],[.152,-.079]],s,.057);
    plate('helm-inlay-'+s,honey,[0,2.877,.327],[[.071,-.006],[.191,.053],
      [.134,-.064],[.076,-.174],[.104,-.061]],s,.021,'eye');
    curve('breast-ridge-'+s,steel,[[s*.106,2.344,.181,.042],[s*.274,2.638,.292,.057],
      [s*.528,2.711,.156,.014]],navy);
    plume('rein-tassel-'+s,[-.578+s*.217,1.861,1.139],[-.26+s*.281,1.932,.927],
      [.318+s*.314,1.989,.68],.085,body,steel);
    plate('visor-frame-'+s,body,[0,3.067,.288],
      [[0,.081],[.147,.168],[.263,.132],[.113,.018],[.076,-.073],[0,-.162]],s,.041);
    curve('boot-ridge-'+s,steel,[[s*.482,1.466,.351,.031],[s*.61,1.287,.279,.043],
      [s*.649,1.131,.134,.021]],navy);
    plume('steed-fin-'+s,[-.461+s*.184,1.939,.816],[-.339+s*.314,2.079,.789],
      [-.168+s*.376,2.191,.617],.089,body,ice);
    plate('steed-visor-'+s,accent,[-.512,1.966,1.121],[[0,.079],[.317,.16],[.208,.013],[.048,-.109]],s,.053);
    plate('breastplate-'+s,steel,[0,2.342,.227],[[0,.116],[.221,.184],[.347,.045],[.172,-.053],
      [0,-.172]],s,.046);
    plate('ridge-'+s,accent,[0,2.369,.281],[[0,.036],[.242,.137],[.318,.086],[.149,.066],[0,-.068]],s,.026);
    curve('temple-'+s,accent,[[0,3.069,.269,.032],[s*.249,3.14,.176,.039],
      [s*.261,2.937,.137,.026],[s*.134,2.658,.147,.008]],steel);
    oval('nostril-'+s,ink,[-.681+s*.093,1.512,1.523],[.043,.057,.028],0);
    curve('reins-'+s,honey,[[-.694+s*.169,1.486,1.34,.039],[-.403+s*.39,1.441,.923,.026],
      [s*.743,s>0 ? 2.539 : 2.011,.453,.025]]);
    plume('ear-'+s,[-.318+s*.203,1.949,.737],[-.306+s*.29,2.061,.701],[-.258+s*.376,2.243,.518],.082,horse,accent);
    curve('boot-'+s,body,[[s*.582,1.421,.228,.161],[s*.545,1.134,-.149,.129],[s*.599,.96,-.024,.093]],steel);
    // Forelegs stagger at the knees. Both hocks fold back under the saddle,
    // leaving four distinct hoof silhouettes against the golden mane.
    for (const t of sides) {
      const front = t>0, x = s*.292, high = t!==s;
      const knee = front ? [x-.19,high ? .876 : .644,1.033,.164]
        : [x+.056,high ? .998 : .744,-.462,.178];
      const hock = front ? [x-.221,high ? .566 : .453,.941,.099]
        : [x+.291,high ? .816 : .544,-1.024,.131];
      const hoof = front ? [x-.427,high ? .492 : .189,1.118]
        : [x+.461,high ? .899 : .402,-1.336];
      curve('steed-'+s+'-'+t,horse,[[x,1.242,t*.494,.207],
        [x-.068,1.047,t*.672,.223],knee,hock,[...hoof,.099]],'#45376b');
      oval('hoof-'+s+'-'+t,ink,hoof,[.131,.124,.166],0,'dark');
      plate('hoof-light-'+s+'-'+t,steel,hoof,
        [[-.113,.051],[.057,.098],[.096,.041],[.022,.059],[-.079,.018]],s,.139);
    }
    plate('eye-rider-'+s,honey,[s*.093,2.903,.319],[[-.067,.016],[.071,.054],[.031,-.018]],s,.022,'eye');
    curve('horn-' + s, accent, [[s * .139, 3.059, .109, .084], [s * .368, 3.214, .16, .061], [s * .366, 3.622, .108, .008]]);
    curve('rider-leg-' + s, ink, [[s * .11, 1.784, -.053, .149], [s * .583, 1.354, .211, .147],
      [s * .553, 1.029, -.163, .117]], body);
    const key = 'pincer-rider-' + s;
    const lift = s>0 ? .573 : .046;
    curve(key,navy,[[s*.284,2.447,.031,.171],[s*.731,2.12+lift*.611,.108,.111],
      [s*.792,1.973+lift,.423,.106]],steel);
    repeat(3,i=>{
      const y=2.431-.084*i;
      plate(key+'-pauldron-band-'+i,body,[s*(.449+.067*i),y,.366],
        [[-.123,.036],[.121,.152],[.394,.129],[.259,.053],[.073,.063],[0,-.068]],s,.035);
      plate('greave-'+s+'-'+i,steel,[s*.551,1.387-.116*i,.34-i*.071],
        [[-.116,.044],[.033,.119],[.17,.029],[.03,-.078]],s,.033);
    });
    curve(key+'-handle',accent,[[s*.756,2.002+lift,.414,.061],[s*.991,2.145+lift,.289,.059],
      [s*1.287,2.281+lift,.164,.043]],ink);
    curve(key+'-thumb',ink,[[s*.754,1.917+lift,.445,.047],[s*.698,2.057+lift,.512,.051],
      [s*.818,2.098+lift,.549,.034]],steel);
    oval(key + '-pauldron', body, [s * .473, 2.45, .074], [.279, .217, .284]);
    plate(key+'-crest',accent,[s*.472,2.473,.312],[[0,.227],[.303,.288],[.143,.175],[.45,.056],[.226,.065],[.359,-.167],[0,-.043]],s);
    const tip = s>0 ? [-.934,1.957,1.233] : [-1.513,1.318,1.218];
    const socket = [s*.85,1.997+lift,.394];
    twig(key+'-lance',accent,socket,tip,.161,.009);
    plume(key+'-ridge',socket,[s > 0 ? .309 : -1.099,s > 0 ? 2.433 : 1.882,.799],
      tip,.077,'#ff3132',ivory,'accent');
    oval(key+'-brace',steel,[s*.801,2.137+lift*.639,.242],[.185,.229,.154]);
    bead(key + '-hand', steel, [s*.845,1.95+lift,.391], .159);
    repeat(3,i=>curve(key + '-finger-' + i,ink,[[s*.932,1.866+lift+.052*i,.456,.033],
      [s*.818,1.873+lift+.051*i,.565,.041],[s*.776,1.878+lift+.059*i,.512,.029]],steel));
  }
}

const builders = {
  ...coastBuilders, ...landBuilders,
  ...skyBuilders,
  ...mechaBuilders,
  ...groveBuilders, ...reefBuilders,
  ...bladeBuilders,
  ...arcanaBuilders,
  ...guardBuilders,
  ...infernoBuilders,
  ...abyssBuilders,
  ...dracoBuilders,
  ...dawnBuilders,
  ...duskBuilders,
  ...cryptBuilders,
  ...clanBuilders,
  ...psionBuilders,
  ...turbineBuilders,
  ...pistonBuilders,
  ...engineBuilders,
  ...cragBuilders,
  ...circuitBuilders,
  ...aerieBuilders,
  ...emberBuilders,
  ...stormBuilders,
  ...lagoonBuilders,
  ...faunaBuilders,
  ...mirageBuilders,
  ...scaleBuilders,
  ...swarmBuilders,
  ...gardenBuilders,
  ...trenchBuilders,
  ...wyrmBuilders,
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
