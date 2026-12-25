// Flora, arthropods, minerals and elemental forms in board coordinates.
// Each recipe controls the growing points, joints and contours of a named motif.
const { sin, cos, PI } = Math;
const sides = [-1, 1], front = [0, 0, 0], depth = [0, 0, 1];
const ink = '#232134', copper = '#ac643c', steel = '#aacdd8', ivory = '#fff0d5';
const hot = '#ff7037', gold = '#ffcc48', jade = '#277359', leaf = '#88c952';
function around(n, add) {
  for (let i = 0; i < n; i++) add(2 * PI * i / n, i);
}

// Petal count, whorls, petal width, forward cup, stamen count, foliage.
const corollaForms = {
  'amaryllis': [6, 1, .38, .33, 6, 2],
  'angelTrumpet': [5, 2, .41, .71, 5, 3],
  'bergamot': [17, 2, .13, .48, 8, 4],
  'cananga': [6, 2, .18, -.21, 4, 5],
  'jasmine': [5, 1, .35, .15, 3, 6],
  'laurel': [4, 2, .38, .36, 6, 8],
  'marjoram': [7, 2, .27, .41, 5, 7],
  'rosemary': [5, 1, .31, .45, 2, 10],
  'magnolia': [9, 2, .32, .48, 9, 2],
  'rosalina': [7, 3, .44, .37, 5, 3],
  'duskRosemary': [5, 2, .23, .51, 2, 9],
  'angelica': [12, 2, .24, .21, 11, 5],
  'starJasmine': [6, 2, .33, .12, 3, 6],
  'blueRosemary': [5, 2, .45, .25, 2, 10],
  'sweetMarjoram': [8, 2, .27, .64, 4, 7],
  'dianthus': [5, 3, .52, .17, 7, 6],
  'cyclamen': [5, 1, .27, -.55, 5, 4],
  'strelitzia': [3, 2, .19, .18, 4, 5],
  'erica': [4, 2, .43, .64, 8, 8],
  'gardenRose': [8, 3, .43, .47, 5, 4],
  'hellebore': [5, 1, .56, .23, 10, 7],
  'spiderLily': [6, 2, .12, -.37, 7, 4],
  'sunflowerDisc': [16, 2, .19, .09, 10, 3],
  'peony': [9, 3, .39, .34, 6, 4],
  'hydrangea': [4, 3, .53, .22, 4, 6],
  'necroFleur': [8, 1, .27, -.26, 5, 2],
  'spiderOrchid': [6, 1, .15, -.07, 3, 2],
  'primula': [5, 1, .52, .01, 5, 5],
  'rafflesia': [5, 1, .58, .44, 13, 3],
  'regrowth': [6, 3, .46, .43, 6, 5],
  'rikkaPetal': [6, 1, .31, -.25, 5, 2],
  'snowdrop': [3, 2, .31, .57, 6, 2],
  'splendidRose': [11, 3, .32, .28, 5, 5],
  'lotuswain': [8, 2, .23, .79, 8, 2],
  'cherryBlossom': [5, 2, .48, .04, 9, 3],
  'camelliaHeart': [7, 3, .49, .17, 9, 6],
  'gemstoneRose': [6, 3, .37, .39, 3, 3]
};

function stem(p, y, leaves, bend = .21) {
  p.curve('stalk', jade, [[0, .16, 0, .21], [-bend, .68, -.05, .12], [bend, y * .74, -.08, .11], [0, y, 0, .15]], leaf);
  around(leaves, (a, i) => {
    const s = i % 2 ? 1 : -1, h = .27 + i * .84 / leaves;
    const w = 1.27 - .03 * i, z = .57 * cos(a);
    p.plume('blade-' + i, [-.09, h, 0], [s * w * .55, h + .41, z], [s * w, h + .44, z * .7], .24 - .011 * leaves, jade, leaf);
    p.twig('vein-' + i, leaf, [-.09, h, .05], [s * w * .55, h + .41, z + .05], .025, .011);
  });
}

function corolla(p, [petals, whorls, width, cup, stamens, leaves]) {
  const y = 2.08, disk = stamens >= 10 ? .48 : .27;
  stem(p, y, leaves);
  p.oval('receptacle', jade, [0, y, -.12], [.44, .44, .31]);
  for (let j = 0; j < whorls; j++) around(petals, (a, i) => {
    const angle = a + j * PI / petals, r = 1.19 - j * .24;
    const pos = (t, curl, z) => [r * t * sin(angle + curl), y + r * t * cos(angle + curl), .07 + z + j * .16];
    p.plume('petal-' + j + '-' + i, pos(.1, 0, 0), pos(.62, .11, .16 + cup * .46),
      pos(1, .32, cup), width * r, p.body, p.accent);
    p.curve('fold-' + j + '-' + i, ivory, [[...pos(.18, 0, .09), .021],
      [...pos(.62, .11, .217 + cup * .46), .014], [...pos(.91, .27, .08 + cup * .9), .005]], p.accent, depth, 5);
  });
  p.oval('disk', disk > .3 ? copper : gold, [0, y, .35], [disk, disk, .31], 2);
  around(stamens, (a, i) => {
    const x = sin(a), v = cos(a), reach = width < .2 && petals === 6 ? .82 : disk;
    const tip = [x * reach, y + v * reach, .72 + .1 * sin(i * 2)];
    p.twig('filament-' + i, ivory, [x * disk * .56, y + v * disk * .56, .48], tip, .024, .017);
    p.oval('pollen-' + i, gold, tip, [.05, .082, .051], 0, 'accent');
  });
}

// Root or trunk habit, branch tiers, crown, fruiting clusters.
const canopyForms = {
  'cosmicTree': ['twisted', 4, 'star', 7],
  'darkThorns': ['twisted', 5, 'thorn', 0],
  'thornBush': ['bush', 3, 'thorn', 2],
  'grass': ['bush', 6, 'blade', 0],
  'hedge': ['bush', 4, 'broad', 5],
  'horsetail': ['pine', 6, 'twig', 1],
  'ragweed': ['twin', 4, 'twig', 9],
  'vein': ['twisted', 3, 'blade', 2],
  'whiteOak': ['twin', 3, 'broad', 4],
  'nettle': ['pine', 5, 'thorn', 2],
  'dracaena': ['twin', 3, 'blade', 5],
  'roseTentacles': ['twisted', 4, 'thorn', 6],
  'daphne': ['twin', 3, 'star', 4],
  'dryades': ['twin', 4, 'broad', 5],
  'dryanome': ['twisted', 4, 'broad', 3],
  'dryas': ['pine', 3, 'star', 3],
  'dryatrentiay': ['twin', 5, 'star', 6],
  'melias': ['twisted', 3, 'star', 4],
  'guardOak': ['bush', 3, 'broad', 6],
  'hermitree': ['twisted', 3, 'twig', 3],
  'sequoia': ['pine', 6, 'broad', 2],
  'trent': ['twisted', 2, 'broad', 2],
  'ivy': ['twin', 5, 'blade', 0],
  'algae': ['bush', 5, 'blade', 5]
};

function canopy(p, [habit, tiers, crown, berries]) {
  const twisted = habit === 'twisted', low = habit === 'bush', h = low ? 1.94 : 2.78;
  const sway = twisted ? .31 : 0;
  around(6, (a, i) => {
    const x = cos(a), z = sin(a);
    p.curve('root-' + i, p.body, [[0, .71, 0, .23], [.5 * x, .36, z * .5, .17], [x * .92, .15, z * .92, .033]], copper);
  });
  for (const s of habit === 'twin' ? sides : [1]) {
    const w = habit === 'twin' ? .44 * s : 0;
    p.curve('bole-' + s, p.body, [[0, .2, 0, .39], [w - sway, .96, 0, .25],
      [w + sway, h * .71, .04, .24], [w, h, 0, .15]], p.body, [1, 0, 0], 12);
    p.plume('leader-' + s, [w, h - .39, 0], [w + .12, h, .1], [w, h + .56, 0], .26, p.body, p.accent);
  }
  for (let i = 0; i < tiers; i++) for (const s of sides) {
    const t = i / tiers, w = 1.14 - (habit === 'pine' ? .78 : .29) * t;
    const y = h - (1 - t) * (low ? 1.31 : 1.69), z = .35 * cos(i + s), id = i + '-' + s;
    const x = s * w, tip = [x, y + .43, z];
    p.curve('branch-' + id, p.body, [[habit === 'twin' ? .43 * s : 0, y, 0, .15],
      [x * .76, y + .13, z * .83, .105], [...tip, .065]], p.accent);
    if (crown === 'broad') p.oval('crown-' + id, jade, tip, [.38, .35, .43], 1);
    const n = crown === 'star' ? 5 : crown === 'twig' ? 2 : 3;
    around(n, (a, j) => {
      const thorn = crown === 'thorn';
      const b = n === 5 ? a : (j - 1) * .89;
      p.plume('frond-' + id + '-' + j, [x, y + .27, z], [x + .22 * sin(b), y + .45 + .28 * cos(b), z + .15],
        [x + .43 * sin(b), y + .39 + .62 * cos(b), z + .36], thorn ? .074 : .135, jade, p.accent);
    });
  }
  around(berries, (_, i) => {
    const t = (tiers - 1 - (Math.floor(i / 2) % tiers)) / tiers;
    const s = i % 2 ? 1 : -1;
    const x = s * (1.14 - (habit === 'pine' ? .78 : .29) * t);
    const y = h - (1 - t) * (low ? 1.31 : 1.69) + .12;
    p.twig('petiole-' + i, jade, [x, y + .31, .35 * cos(t * tiers + s)], [x, y, .59], .029);
    p.bead('berry-' + i, p.accent, [x, y, .59], .14);
  });
}

// Cross section, partitions, crown and sprouts.
const harvestForms = {
  'bean': ['pod', 1, 'hull', 3],
  'cotton': ['sphere', 5, 'fluff', 3],
  'cherryTomato': ['sphere', 2, 'vine', 5],
  'fig': ['pear', 1, 'vine', 4],
  'mandragora': ['taper', 3, 'fan', 5],
  'pineapple': ['cob', 6, 'fan', 7],
  'corn': ['cob', 7, 'hull', 3],
  'talismandra': ['taper', 2, 'vine', 6],
  'ripeTomato': ['sphere', 7, 'fan', 5],
  'catcherTomato': ['sphere', 6, 'vine', 6],
  'jellyBean': ['pod', 1, 'vine', 2],
  'macrocarpa': ['pear', 3, 'seed', 2],
  'potato': ['root', 2, 'bud', 4],
  'beans': ['pod', 2, 'hull', 4],
  'beet': ['taper', 1, 'fan', 4],
  'chestnut': ['pear', 1, 'seed', 4],
  'phoenixSeed': ['pear', 2, 'ember', 5],
  'pinecone': ['cob', 5, 'seed', 3],
  'evilSeed': ['root', 1, 'seed', 6],
  'flameSeed': ['root', 1, 'ember', 4],
  'saplings': ['root', 3, 'bud', 5],
  'spore': ['mushroom', 8, 'fluff', 3],
  'shadowSeed': ['pear', 1, 'bud', 1],
  'twinSeed': ['pear', 2, 'bud', 2],
  'cherubSprout': ['root', 1, 'fan', 2],
  'mushroom': ['mushroom', 5, 'bud', 1],
  'orange': ['sphere', 1, 'bud', 2],
  'peas': ['pod', 3, 'hull', 2],
  'princessSprout': ['pear', 1, 'fan', 3],
  'carrot': ['taper', 1, 'bud', 7],
  'toxicShroom': ['mushroom', 7, 'vine', 2]
};

function harvest(p, [form, lobes, crown, sprouts]) {
  let top = 2, face = .64;
  if (form === 'mushroom') {
    p.curve('stipe', ivory, [[0, .14, 0, .55], [-.1, .55, -.04, .64], [.11, 1.19, 0, .4], [0, 1.65, 0, .51]], copper, [1, 0, 0], 14);
    p.curve('cap', p.body, [[0, 1.41, 0, 1.15], [0, 1.74, 0, 1.01], [0, 2.2, 0, .58], [0, 2.32, 0, .09]], p.accent, [1, 0, 0], 18);
    around(lobes, (a, i) => {
      p.oval('fleck-' + i, ivory, [.77 * cos(a), 1.99, .77 * sin(a)], [.19, .12, .19], 0);
      p.twig('gill-' + i, ivory, [0, 1.3, 0], [1.06 * cos(a), 1.41, 1.06 * sin(a)], .071, .031);
    });
    top = 2.29;
    face = .4;
  } else if (form === 'cob') {
    p.oval('cob', p.body, [0, 1.22, 0], [.57, .98, .56], 2);
    for (let j = 0; j < lobes; j++) around(9, (a, i) => {
      const t = j / (lobes - 1), r = .37 + .2 * sin(PI * t), b = a + .3 * j;
      p.oval('kernel-' + j + '-' + i, (i + j) % 3 ? p.body : p.accent,
        [r * cos(b), .49 + 1.46 * t, r * sin(b)], [.186, .92 / lobes, .16], 0);
    });
    face = .69;
    top = 2.16;
  } else if (form === 'pod') {
    p.plume('pod', [0, .21, 0], [-.24, 1.22, -.08], [.28, 2.5, 0], .81, jade, leaf);
    for (let i = 0; i < lobes; i++) {
      const t = (i + .5) / lobes;
      p.oval('pea-' + i, p.body, [.17 * cos(6 * t), .33 + 1.76 * t, .27], [.57, .89 / lobes, .45], 2);
    }
    face = .73;
    top = 2.1;
  } else {
    const taper = form === 'taper', pear = form === 'pear';
    const w = lobes === 2 ? .51 : .76, off = lobes === 2 ? .49 : lobes === 1 ? 0 : .24;
    around(lobes, (a, i) => {
      const x = off * cos(a), z = off * sin(a);
      p.curve('lobe-' + i, p.body, [[x, .24, z, taper ? .035 : .21], [x, .63, z, taper ? .29 : w * .88],
        [x, 1.16, z, taper ? .54 : w], [x, 1.62, z, pear ? .47 * w : w * .87],
        [x, 2, z, pear ? .13 : .27]], form === 'sphere' ? p.body : p.accent, [1, 0, 0], 13);
      if (pear || form === 'root') p.curve('hair-' + i, copper,
        [[x, .36, z, .085], [x * 1.5, .19, z + .11, .055], [x * 2.05 + .23, .09, z + .27, .013]]);
    });
    face = lobes === 2 ? .43 : (taper ? .51 : w - .04) + off;
  }
  for (const s of sides) {
    p.plume('husk-' + s, [0, .28, 0], [.81 * s, .64, .19], [1.28 * s, crown === 'hull' ? 2.12 : 1.01, .2], .29, jade, leaf);
    p.oval('foot-' + s, jade, [s * .38, .24, .2], [.34, .16, .38]);
  }
  around(sprouts, (a, i) => {
    const x = sin(a + .7), z = cos(a + .7), h = crown === 'fan' ? 1.09 : crown === 'seed' ? .39 : .69;
    const tip = [x * .94, top + h * (.8 + z * .19), z * .59];
    if (crown === 'fluff') p.oval('tuft-' + i, ivory, [x * .52, top + .24, z * .34], [.44, .48, .42]);
    else if (crown === 'vine') {
      p.curve('tendril-' + i, jade, [[0, top - .17, 0, .11], [x * .5, top + .81, z * .4, .064], [...tip, .03]], leaf);
      p.bead('bud-' + i, p.accent, tip, .11);
    } else p.plume('cotyledon-' + i, [0, top - .16, 0], [.53 * x, top + h * .63, .24 * z], tip,
      crown === 'seed' ? .17 : .24, crown === 'ember' ? hot : jade, crown === 'bud' ? leaf : p.accent);
  });
  if (lobes === 2 && !['cob', 'pod'].includes(form)) {
    // Paired fruit grow a separate face on each half.
    for (const s of sides) for (const d of sides) {
      const id = s + '-' + d, x = .49 * s + .18 * d;
      p.oval('eye-' + id, ink, [x, 1.26, .463], [.12, .15, .062], 1, 'eye');
      p.bead('glint-' + id, ivory, [x + .023, 1.31, .519], .047, 'eye');
    }
  } else {
    const y = form === 'mushroom' ? .91 : 1.21;
    p.eyes(.23, y, face, .143, p.accent);
    if (form !== 'cob') p.grin(.122, y - .193, face + .014);
  }
}

// Feeding head, jaws or lips, teeth, number of stalks, tendrils.
const trapForms = {
  'skyFlower': ['tube', 6, 1, 2],
  'cephalotus': ['cup', 7, 1, 4],
  'clawFruit': ['claw', 3, 1, 2],
  'banksia': ['jaw', 7, 1, 4],
  'rainbowPlant': ['star', 8, 1, 5],
  'chimeraFlower': ['star', 5, 1, 6],
  'sundew': ['star', 12, 1, 4],
  'cordyceps': ['tube', 3, 3, 3],
  'cobraLily': ['cup', 5, 1, 2],
  'dewHydra': ['jaw', 4, 3, 4],
  'sunPitcher': ['cup', 4, 2, 3],
  'moray': ['jaw', 8, 1, 3],
  'scorpionOrchid': ['claw', 5, 1, 5],
  'wingedPitcher': ['cup', 5, 2, 6],
  'trumpetPitcher': ['tube', 4, 1, 3],
  'spinyTrap': ['jaw', 9, 1, 6],
  'squidDrosera': ['star', 7, 1, 8],
  'snapdragon': ['jaw', 3, 2, 2],
  'flytrap': ['jaw', 6, 1, 2],
  'corkscrew': ['tube', 4, 2, 4],
  'nepenthes': ['cup', 6, 1, 3],
  'butterwort': ['star', 5, 1, 3],
  'mimosa': ['star', 7, 2, 2],
  'carrionFlower': ['star', 5, 1, 4],
  'bladderwort': ['cup', 3, 3, 4]
};

function trap(p, [mouth, teeth, heads, vines]) {
  const r = heads === 3 ? .41 : heads === 2 ? .57 : .87;
  for (let i = 0; i < heads; i++) {
    const x = (i - (heads - 1) * .5) * 2.09 * r, y = 2.08 + .19 * sin(i * 3 + 1);
    const at = (a, b, c) => [x + a * r, y + b * r, c * r];
    p.curve('stalk-' + i, jade, [[0, .22, 0, .21], [-.2, .92, -.25, .16], [x, 1.56, -.13, .13], [x, y, 0, .19]], p.body);
    if (mouth === 'cup' || mouth === 'tube') {
      const neck = mouth === 'tube' ? .41 : .75;
      p.curve('pitcher-' + i, jade, [[...at(0, -1.11, 0), .16], [...at(0, -.55, .17), neck * r],
        [...at(0, .14, .47), r * .51], [...at(0, .52, .62), r * .72]], p.body, [1, 0, 0], 16);
      p.oval('well-' + i, ink, at(0, .51, .64), [.66 * r, .11 * r, .64 * r]);
      p.ring('lip-' + i, 'accent', at(0, .54, .64), .68 * r, undefined, .082, p.accent);
      p.plume('lid-' + i, at(0, .33, -.15), at(0, .94, -.18), at(.4, 1.22, .56), r * .57, jade, p.accent);
      around(teeth, (a, j) => p.twig('fringe-' + i + '-' + j, ivory, at(.67 * sin(a), .52, .64 + .67 * cos(a)),
        at(.52 * sin(a), .79, .64 + .52 * cos(a)), .068, .011));
    } else {
      p.oval('bulb-' + i, p.body, at(0, 0, -.1), [r, r, .68 * r], 2);
      p.oval('throat-' + i, ink, at(0, 0, .48), [.86 * r, .63 * r, .24 * r]);
      if (mouth === 'star') around(teeth, (a, j) => {
        const fang = d => at(d * cos(a), d * sin(a), .723);
        p.twig('fang-' + i + '-' + j, ivory, fang(.68), fang(.38), .073 * r, .01);
        const pos = (d, z) => at(d * cos(a), d * sin(a), z);
        p.plume('tongue-' + i + '-' + j, pos(.57, .63), pos(1.09, .66), pos(1.44, .27), r * .3, p.body, p.accent);
        p.bead('dew-' + i + '-' + j, p.accent, pos(1.42, .27), .084);
      });
      else for (const s of sides) {
        const edge = (u, v, z) => mouth === 'claw' ? at(v * s, u, z) : at(u, v * s, z);
        p.curve('jaw-' + i + '-' + s, p.body, [[...edge(-.88, .09, .39), .11],
          [...edge(0, .59, .72), .21 * r], [...edge(.88, .09, .39), .11]], p.accent, depth);
        for (let j = 0; j < teeth; j++) {
          const u = (j / (teeth - 1) - .5) * 1.29, v = .58 - .5 * u * u;
          p.twig('tooth-' + i + '-' + s + '-' + j, ivory, edge(u, v, .75), edge(u, v - .31, 1), .083 * r, .01);
        }
      }
    }
  }
  around(vines, (a, i) => {
    const s = i % 2 ? 1 : -1, z = .87 * cos(a);
    p.curve('runner-' + i, jade, [[0, .22, 0, .105], [s * .78, .34, z * .53, .095],
      [s * 1.31, .68, z, .075], [s * 1.05, 1.12 + .37 * sin(a), z, .015]], p.accent);
  });
}

// Wing plan, paired membranes, abdominal tergites, head, wing markings.
const flyerForms = {
  'buzz': ['bee', 2, 3, 'fork', 2],
  'basicBug': ['fly', 1, 4, 'feeler', 0],
  'stripedBow': ['bee', 2, 5, 'curl', 3],
  'ghostBow': ['moth', 2, 4, 'curl', 2],
  'siegeWasp': ['bee', 3, 5, 'fork', 2],
  'dartWasp': ['bee', 1, 3, 'needle', 1],
  'royalWasp': ['bee', 3, 6, 'fork', 3],
  'halberdWasp': ['bee', 2, 4, 'blade', 0],
  'archerWasp': ['bee', 3, 5, 'curl', 2],
  'pinWasp': ['bee', 1, 2, 'needle', 0],
  'rapierWasp': ['bee', 2, 5, 'needle', 1],
  'ritualWasp': ['bee', 2, 4, 'curl', 3],
  'poisonWasp': ['bee', 1, 4, 'fork', 2],
  'twinBow': ['bee', 2, 3, 'curl', 0],
  'sentryBee': ['bee', 1, 3, 'feeler', 1],
  'bladeFly': ['dragon', 2, 4, 'blade', 1],
  'nightMoth': ['moth', 2, 3, 'feeler', 3],
  'desertGnat': ['fly', 1, 5, 'needle', 0],
  'dreamCicada': ['cicada', 2, 4, 'curl', 2],
  'flyingRoach': ['cicada', 1, 3, 'feeler', 1],
  'dustMoth': ['moth', 3, 6, 'fork', 3],
  'galeWing': ['moth', 1, 5, 'blade', 1],
  'greatFly': ['fly', 2, 4, 'fork', 2],
  'scarletDarter': ['dragon', 2, 7, 'fork', 2],
  'firefly': ['fly', 2, 4, 'light', 2],
  'hornet': ['bee', 2, 5, 'blade', 2],
  'picoMoth': ['moth', 2, 3, 'fork', 2],
  'magneticGnat': ['fly', 2, 5, 'needle', 2],
  'fruitFly': ['fly', 1, 3, 'curl', 3],
  'horneedle': ['bee', 1, 3, 'needle', 3],
  'leafGnat': ['fly', 1, 4, 'needle', 2],
  'newBee': ['bee', 1, 2, 'feeler', 0],
  'noisyGnat': ['fly', 1, 2, 'needle', 1],
  'shadowGnat': ['fly', 2, 6, 'needle', 1],
  'cicadaKing': ['cicada', 2, 5, 'fork', 3],
  'oilyCicada': ['cicada', 1, 5, 'blade', 2],
  'moonButterfly': ['moth', 3, 3, 'curl', 2],
  'smokeGnat': ['fly', 2, 4, 'needle', 3],
  'gearDarter': ['dragon', 2, 6, 'blade', 0],
  'chorusCicada': ['cicada', 2, 4, 'feeler', 1],
  'glowWorm': ['fly', 1, 6, 'light', 0],
  'busyBee': ['bee', 1, 3, 'curl', 3],
  'clockBee': ['bee', 2, 4, 'key', 2],
  'voltDarter': ['dragon', 2, 5, 'light', 3]
};

function flyer(p, [wing, pairs, bands, crown, spots]) {
  const moth = wing === 'moth', bee = wing === 'bee', slim = wing === 'dragon', folded = wing === 'cicada';
  p.oval('thorax', p.body, [0, 1.66, -.04], [.43, .54, .48], 2);
  p.oval('head', p.body, [0, 2.09, .34], [.49, .47, .45], 2);
  p.eyes(.267, 2.15, .69, bee ? .171 : .193, p.accent);
  const end = slim ? .18 : .28, tail = t => [0, 1.41 - (1.41 - end) * t, -.19 - .84 * t + .42 * t * t];
  for (let i = 0; i < bands; i++) {
    const t = (i + .5) / bands, w = slim ? .158 : .28 + .106 * sin(t * PI);
    p.oval('band-' + i, i % 2 ? ink : p.accent, tail(t), [w, .96 / bands, w], 1);
    if (slim) p.twig('tail-spine-' + i, ink, tail(i / bands), tail((i + 1) / bands), .093);
  }
  if (bee) {
    // Thoracic shields fold forward, clear of the articulated wings.
    for (const s of sides) {
      p.plume('guard-' + s, [s * .06, 1.23, .38], [s * .29, 1.58, .47], [s * .54, 1.92, .32], .119, ink, p.accent);
      p.bead('rivet-' + s, p.accent, [s * .29, 1.6, .52], .061);
    }
  }
  if (bee) p.twig('sting', ivory, [0, .43, -.58], [0, .095, -.08], .129, .01);
  if (crown === 'light') p.bead('lamp', gold, [0, end + .15, -.46], .267, 'eye');
  if (crown === 'needle') p.curve('proboscis', ink, [[0, 2, .67, .067], [0, 1.69, 1.05, .044], [0, 1.43, 1.45, .011]], ivory);
  for (const s of sides) {
    const at = (x, y, z) => [x * s, y, z];
    for (let i = 0; i < pairs; i++) {
      const label = 'wing-' + s + '-' + i, angle = (folded ? -.62 : slim ? .33 : .79) - i * (pairs === 2 ? .79 : .59);
      const width = moth ? .4 : folded ? .27 : slim ? .119 : bee ? .203 : .28;
      const pos = (t, u, z) => at(.28 + 1.12 * t * cos(angle) - u * sin(angle),
        1.82 + 1.29 * t * sin(angle) + u * cos(angle), -.07 - .43 * t - .14 * i + z);
      p.plume(label, pos(0, 0, 0), pos(.65, .082, 0), pos(1, 0, 0), width, moth ? p.body : steel, p.accent);
      p.curve(label + '-costa', p.body, [[...pos(0, 0, .025), .06], [...pos(.6, width + .065, .02), .041],
        [...pos(1, 0, .01), .016]], p.accent, depth, 6);
      p.curve(label + '-rib', ivory, [[...pos(.07, 0, .05), .024], [...pos(.61, .08, .05), .018],
        [...pos(.98, 0, .035), .011]], p.accent, depth, 5);
      for (let j = 0; j < spots; j++) {
        const t = .81 - .15 * j, r = width * (.38 - .067 * j);
        p.oval(label + '-ocellus-' + j, j % 2 ? p.accent : ink, pos(t, -.17 * width, .048), [r, r, .032], 0);
        if (moth) p.bead(label + '-spark-' + j, ivory, pos(t, -.17 * width, .08), r * .52);
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 1.76 - .22 * j, d = .39 - .2 * j;
      p.curve('leg-' + j + '-' + s, ink, [[...at(.26, y, d), .062], [...at(.62 + .1 * j, y - .11, d), .057],
        [...at(.52 + .16 * j, y - .46, d + .14), .027]], p.accent, depth, 6);
    }
    const root = at(.16, 2.4, .37), tip = at(.59, 2.94, .36);
    if (crown === 'blade') p.plume('crest-' + s, root, at(.38, 2.68, .37), at(.79, 2.94, .26), .12, p.body, p.accent);
    else {
      p.curve('antenna-' + s, ink, [[...root, .047], [...at(.31, 2.83, .26), .029], [...tip, .021]], p.body);
      if (crown === 'curl' || crown === 'key') p.ring('coil-' + s, 'accent', at(.59, 2.8, .36), .136, front, .032, p.accent);
      else p.bead('sensor-' + s, p.accent, tip, .073);
      if (crown === 'key') p.twig('shaft-' + s, copper, at(.1, 2.34, .28), at(.51, 2.76, .36), .06);
      if (crown === 'fork') p.twig('ramus-' + s, p.accent, at(.31, 2.83, .26), at(.29, 3.15, .44), .044, .016);
    }
  }
}

// Mandibles, carapace, leg stance, antennae and tactile organs.
const beetleForms = {
  'hunterAnt': ['shear', 'waist', 'ant', 'elbow', 0],
  'mountainMantis': ['sickle', 'leaf', 'mantis', 'short', 2],
  'crownBeetle': ['stag', 'crown', 'walk', 'club', 3],
  'beetron': ['horn', 'armor', 'walk', 'short', 2],
  'ironRhino': ['horn', 'armor', 'walk', 'club', 3],
  'dungRoller': ['shear', 'round', 'walk', 'short', 1],
  'saturnBeetle': ['stag', 'armor', 'walk', 'elbow', 2],
  'lightBeetle': ['horn', 'leaf', 'walk', 'short', 3],
  'scaleBeetle': ['drill', 'armor', 'walk', 'short', 4],
  'scoutBug': ['horn', 'round', 'ant', 'club', 1],
  'lancerBug': ['drill', 'leaf', 'walk', 'elbow', 2],
  'bigBug': ['shear', 'leaf', 'walk', 'club', 0],
  'biteBug': ['shear', 'round', 'ant', 'short', 2],
  'armoredRoach': ['shear', 'armor', 'walk', 'elbow', 0],
  'locust': ['shear', 'leaf', 'hop', 'short', 2],
  'infernalMantis': ['sickle', 'crown', 'mantis', 'elbow', 3],
  'coreScarab': ['stag', 'round', 'walk', 'short', 1],
  'digitalLadybug': ['dot', 'round', 'walk', 'short', 3],
  'digitalRhino': ['horn', 'crown', 'walk', 'short', 2],
  'digitalScarab': ['horn', 'armor', 'walk', 'elbow', 1],
  'drillBug': ['drill', 'round', 'walk', 'short', 0],
  'fireAnt': ['shear', 'waist', 'ant', 'short', 2],
  'skyMantis': ['sickle', 'leaf', 'mantis', 'elbow', 1],
  'duskMantis': ['sickle', 'armor', 'mantis', 'short', 2],
  'atlas': ['trident', 'crown', 'walk', 'club', 2],
  'kuwagata': ['stag', 'round', 'walk', 'club', 0],
  'grasshopper': ['shear', 'leaf', 'hop', 'club', 1],
  'shieldMantis': ['sickle', 'armor', 'mantis', 'elbow', 4],
  'hiveLord': ['stag', 'crown', 'walk', 'elbow', 4],
  'ironAnt': ['shear', 'waist', 'ant', 'club', 3],
  'exaBeetle': ['trident', 'armor', 'walk', 'short', 2],
  'exaStag': ['stag', 'armor', 'walk', 'club', 3],
  'greatCricket': ['shear', 'armor', 'hop', 'elbow', 2],
  'greatMantis': ['sickle', 'crown', 'mantis', 'club', 1],
  'weevil': ['drill', 'armor', 'walk', 'elbow', 3],
  'hopper': ['shear', 'leaf', 'hop', 'elbow', 4],
  'ladybug': ['dot', 'round', 'walk', 'club', 4],
  'stagHercules': ['trident', 'round', 'walk', 'elbow', 3],
  'steelBug': ['horn', 'armor', 'walk', 'short', 4],
  'antjaw': ['shear', 'waist', 'ant', 'elbow', 3],
  'leafMantis': ['sickle', 'leaf', 'mantis', 'club', 3],
  'moleCricket': ['shear', 'round', 'hop', 'short', 1],
  'stinkBug': ['dot', 'leaf', 'walk', 'elbow', 2],
  'scarab': ['horn', 'round', 'walk', 'club', 3],
  'bowHopper': ['stag', 'leaf', 'hop', 'club', 2],
  'leverHopper': ['horn', 'round', 'hop', 'elbow', 3],
  'ghostCricket': ['shear', 'waist', 'hop', 'elbow', 2],
  'pinchHopper': ['shear', 'round', 'hop', 'club', 0],
  'prayingMantis': ['sickle', 'waist', 'mantis', 'short', 0],
  'monkMantis': ['sickle', 'crown', 'mantis', 'short', 2],
  'samuraiScarab': ['trident', 'armor', 'walk', 'club', 4],
  'stagKing': ['stag', 'crown', 'walk', 'club', 1],
  'emberAnt': ['shear', 'waist', 'ant', 'short', 4],
  'treeAnt': ['shear', 'waist', 'ant', 'club', 1],
  'petalMantis': ['sickle', 'leaf', 'mantis', 'elbow', 4],
  'giantHercules': ['trident', 'crown', 'walk', 'elbow', 4],
  'voltHopper': ['shear', 'armor', 'hop', 'club', 3]
};

function beetle(p, [horn, shell, stance, antenna, marks]) {
  const ant = stance === 'ant', hop = stance === 'hop', mantis = stance === 'mantis';
  const waist = shell === 'waist', w = waist ? .44 : shell === 'round' ? .84 : .72;
  p.oval('abdomen', ink, [0, 1.13, -.23], [w, .87, .65], 2);
  p.oval('neck', p.body, [0, 1.71, .02], [waist ? .29 : .62, .58, .49]);
  p.oval('head', p.body, [0, 2.04, .39], [.57, .44, .51], 2);
  p.eyes(.31, 2.11, .77, .142, p.accent);
  for (const s of sides) {
    const at = (x, y, z) => [x * s, y, z];
    p.oval('elytron-' + s, p.body, at(w * .5, 1.09, .04), [.49 * w, .74, .59], 2);
    if (shell === 'leaf') p.plume('scute-' + s, at(.1, .56, .21), at(.76, 1.07, .16), at(1.12, 1.78, -.46), .31, p.body, p.accent);
    if (shell === 'armor') for (let j = 0; j < 3; j++) {
      p.box('plate-' + j + '-' + s, 'accent', at(.44, .79 + .27 * j, .54), [.64, .19, .17], [0, s * .24, s * .31], j === 1 ? p.accent : steel);
    }
    if (shell === 'crown') for (let j = 0; j < 3; j++) {
      p.plume('spike-' + j + '-' + s, at(.37, 1.19 + .19 * j, -.38),
        at(.84, 1.44 + .25 * j, -.42), at(1.27 - .15 * j, 1.62 + .43 * j, -.24), .177, p.body, p.accent);
    }
    for (let j = 0; j < marks; j++) {
      const x = .52 + .13 * cos(j * PI), y = .69 + .88 * (j + .45) / marks;
      p.oval('spot-' + j + '-' + s, horn === 'dot' ? ink : p.accent, at(x * w, y, shell === 'armor' ? .6 : .57), [.13, .108, .079], 0);
    }
    const shift = antenna === 'elbow' ? .98 : .52, h = antenna === 'short' ? 2.58 : 2.95;
    p.curve('antenna-' + s, ink, [[...at(.25, 2.34, .33), .053], [...at(shift, h - .17, .19), .047], [...at(.74, h, .38), .026]], p.accent);
    if (antenna === 'club') p.oval('club-' + s, p.accent, at(.74, h, .38), [.082, .16, .092]);
    const stag = horn === 'stag' || horn === 'trident', reach = horn === 'trident' ? .64 : .41;
    if (stag) {
      p.curve('pincer-antler-' + s, p.body, [[...at(.26, 2.17, .61), .143], [...at(reach, 2.69, .93), .113],
        [...at(.19, 3.15, .71), .016]], p.accent);
      p.twig('pincer-spur-' + s, ivory, at(reach, 2.69, .93), at(.13, 2.78, .97), .074, .015);
    } else p.curve('pincer-jaw-' + s, ink, [[...at(.25, 1.93, .58), .131], [...at(.26, 1.76, .98), .083], [...at(.053, 1.83, 1.17), .016]], ivory);
    for (let i = 0; i < 3; i++) {
      const z = -.51 + .47 * i, y = .84 + .37 * i, x = 1.1 + (i % 2) * .29;
      const id = i + '-' + s;
      if (mantis && i === 2) {
        p.curve('pincer-forearm-' + s, p.body, [[...at(.39, y, z), .119], [...at(.97, 1.23, .79), .167], [...at(1.22, 2.18, .81), .09]], p.accent);
        p.plume('pincer-hook-' + s, at(1.21, 2.15, .81), at(.97, 1.98, .96), at(.84, 1.37, 1.1), .111, ivory, p.accent);
        for (let t = 0; t < 3; t++) p.twig('serration-' + t + '-' + s, ivory, at(1.1, 1.48 + .17 * t, .88),
          at(.86, 1.66 + .17 * t, .91), .047, .009);
        continue;
      }
      const knee = at(x - .17, hop && i === 0 ? 2.27 : y + .11, z);
      p.twig('thigh-' + id, p.body, at(ant ? .27 : .44, y, z), knee, hop && i === 0 ? .24 : .14, .072);
      p.bead('knee-' + id, p.accent, knee, .101);
      const ankle = at(x, .24 + .18 * i, z + .23);
      p.twig('shin-' + id, ink, knee, ankle, .077, .038);
      p.twig('claw-' + id, p.accent, ankle, at(x - .2, .106 + .18 * i, z + .55), .068, .015);
    }
  }
  if (['drill', 'horn', 'trident'].includes(horn)) {
    const drill = horn === 'drill';
    p.curve('rhino', p.body, [[0, 2.14, .82, .21], [0, 2.61, drill ? 1.11 : .86, .154],
      [0, drill ? 2.88 : 3.29, drill ? 1.47 : .54, .019]], p.accent);
    if (drill) for (let i = 0; i < 3; i++) p.ring('ridge-' + i, 'accent',
      [0, 2.33 + .15 * i, .93 + .17 * i], .191 - .028 * i, [2.3, 0, 0], .031, steel);
  }
}

// Segment count, head ornament, limbs, dorsal structures.
const crawlerForms = {
  'aztecCreeper': [7, 'fork', 'feet', 'plate'],
  'chrysalis': [5, 'crown', 'none', 'cocoon'],
  'centibit': [8, 'rod', 'feet', 'plate'],
  'condenser': [6, 'rod', 'none', 'cocoon'],
  'burrower': [8, 'tusk', 'none', 'thorn'],
  'bagworm': [5, 'rod', 'stub', 'cocoon'],
  'starWorm': [6, 'crown', 'none', 'bead'],
  'manyFeet': [10, 'fork', 'feet', 'thorn'],
  'redCentipede': [7, 'tusk', 'feet', 'plate'],
  'mothLarva': [5, 'fork', 'stub', 'bead'],
  'needle': [6, 'tusk', 'stub', 'thorn'],
  'frostGrub': [5, 'crown', 'stub', 'thorn'],
  'junkWorm': [7, 'rod', 'none', 'plate'],
  'shieldGrub': [5, 'tusk', 'stub', 'plate'],
  'planarian': [8, 'fork', 'none', 'bead'],
  'treadGrub': [4, 'rod', 'feet', 'plate'],
  'firstInstar': [4, 'fork', 'stub', 'bead'],
  'warmWorm': [6, 'fork', 'stub', 'thorn'],
  'medusaGrub': [7, 'crown', 'none', 'plate']
};

function crawler(p, [count, antenna, limbs, back]) {
  for (let i = 0; i < count; i++) {
    const t = i / count, x = -.63 * cos(4.8 * t), y = .46 + 1.92 * t * t;
    const z = 1.43 * t - .98, r = .31 + .15 * sin(t * PI);
    p.oval('segment-' + i, i % 2 ? p.body : p.accent, [x, y, z], [r, .43, r], 1);
    if (back === 'thorn') p.twig('spine-' + i, ivory, [x, y + .27, z], [x, y + .64, z - .54], .13, .013);
    if (back === 'plate') p.box('armor-' + i, 'body', [x, y, z + r * .84], [1.7 * r, .21, .16], [.21, .25 * cos(4 * t), 0], steel);
    if (back === 'bead') p.bead('dot-' + i, gold, [x, y, z + r], .112);
    if (limbs !== 'none') for (const s of sides) {
      const d = limbs === 'feet' ? .79 : .49;
      p.curve('leg-' + i + '-' + s, p.body, [[x, y, z, .101], [x + s * d * .79, y + .09, z, .083],
        [x + s * d, y - .32, z + .16, .024]], p.accent, depth, 5);
    }
  }
  if (back === 'cocoon') for (let j = 0; j < 6; j++) p.ring('silk-' + j, 'accent',
    [-.06, .45 + .242 * j, -.32], .76 + .23 * sin(.62 * j), [1.4, .19, 0], .121, ivory);
  p.oval('head', p.body, [0, 2.16, .52], [.54, .47, .56], 2);
  p.eyes(.28, 2.22, .96, .155, p.accent);
  for (const s of sides) {
    const horn = antenna === 'tusk';
    p.curve('feeler-' + s, p.body, [[s * .21, horn ? 1.99 : 2.42, .59, .122],
      [s * .47, horn ? 1.8 : 2.77, .83, .071], [s * .61, horn ? 2.06 : 3, 1.13, .021]], ivory);
    if (antenna === 'fork') p.twig('fork-' + s, gold, [s * .47, 2.77, .83], [s * .27, 3.15, .95], .052, .013);
    if (antenna === 'rod') p.bead('sensor-' + s, p.accent, [s * .61, 3, 1.13], .13);
    p.twig('fang-' + s, ivory, [s * .18, 2, .97], [s * .12, 1.74, 1.09], .089, .014);
  }
  if (antenna === 'crown') p.plume('crown', [0, 2.17, .42], [0, 2.83, .45], [0, 3.22, .32], .24, p.body, p.accent);
}

const arachnidForms = {
  'scorpion': [5, 4, 'spike', 3],
  'webSolder': [0, 3, 'chip', 4],
  'redWeb': [0, 3, 'spike', 2],
  'mineSpider': [0, 2, 'star', 3],
  'silkenGiant': [0, 4, 'hair', 3],
  'caveSpider': [0, 2, 'spike', 2],
  'goldScorpion': [6, 2, 'star', 3],
  'greenFang': [0, 2, 'leaf', 2],
  'tarantula': [0, 4, 'hair', 4],
  'mirrorScorpion': [4, 3, 'chip', 2],
  'funnelWeb': [0, 3, 'leaf', 4],
  'purseWeb': [0, 4, 'star', 3],
  'pitSpider': [0, 3, 'hair', 2]
};

function arachnid(p, [segments, eyes, armor, bend]) {
  const y = segments ? 1.32 : 1.85;
  p.oval('abdomen', p.body, [0, y, -.48], [.77, .79, .79], 2);
  p.oval('thorax', p.body, [0, 1.15, .24], [.61, .59, .66], 2);
  around(6, (a, i) => {
    const x = .49 * sin(a), h = y + .51 * cos(a);
    if (armor === 'chip') p.box('pad-' + i, 'accent', [x, h, .08], [.29, .26, .17], [0, 0, -a], p.accent);
    else if (armor === 'spike') p.twig('thorn-' + i, p.accent, [x, h, -.55], [x * 2, h + .46, -.61], .139, .012);
    else p.plume('mark-' + i, [0, y, .32], [x, h, .21], [x * 1.53, y + .92 * cos(a), -.22], armor === 'leaf' ? .21 : .119, p.accent, ivory);
  });
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1), a = PI * t;
    p.oval('tail-' + i, i % 2 ? p.body : p.accent, [.35 * sin(a), 1.72 + 1.25 * sin(a * .62), -.21 - .72 * cos(a)],
      [.21, .29, .33], 1);
  }
  if (segments) p.curve('stinger', p.body, [[0, 2.86, .51, .21], [0, 2.81, 1.1, .164], [0, 2.23, 1.26, .016]], ivory);
  p.eyes(.209, 1.25, .85, .132, p.accent);
  for (const s of sides) {
    for (let j = 1; j < eyes; j++) p.bead('ocellus-' + j + '-' + s, p.accent, [s * (.28 + .066 * j), 1.62 - .1 * j, .69], .067);
    p.twig('fang-' + s, ivory, [s * .19, 1.06, .82], [s * .16, .57, 1.07], .116, .011);
    for (let j = 0; j < 4; j++) {
      const z = -.94 + j * .53, x = .93 + .22 * sin(j), h = .78 + .21 * bend + .24 * cos(j);
      const knee = [s * x, h, z], tag = j + '-' + s;
      p.twig('femur-' + tag, p.body, [s * .34, 1.13, z * .57], knee, .143, .072);
      p.bead('joint-' + tag, p.accent, knee, .122);
      p.curve('tibia-' + tag, p.body, [[...knee, .083], [s * (x + .27), h * .59, z + .19, .075],
        [s * (x + .31), .091, z + .35, .027]], ink);
      if (armor === 'hair') for (let k = 0; k < 3; k++) p.twig('hair-' + k + '-' + tag, copper,
        [s * (x + k * .07), h - k * .16, z + k * .06], [s * (x + .31), h + .23 - k * .16, z], .031, .009);
    }
    if (segments) for (const d of sides) p.curve('pincer-' + d + '-' + s, p.body, [[s * .44, .97, .51, .142],
      [s * (.92 + .19 * d), .91, 1.05, .145], [s * (.97 + .08 * d), 1.41, 1.39, .012]], p.accent);
  }
}

// Stone habits, number of facets, satellite geometry, orbit and base.
const mineralForms = {
  'tideQuartz': [6, 5, 'cluster', 2],
  'lavaQuartz': [5, 3, 'cluster', 1],
  'windQuartz': [7, 4, 'cluster', 3],
  'markedStone': [9, 4, 'core', 1],
  'crystalSkull': [6, 3, 'skull', 2],
  'paleSkull': [8, 4, 'skull', 1],
  'meltStone': [7, 3, 'meteor', 2],
  'boulder': [8, 3, 'core', 2],
  'cliff': [6, 4, 'mesa', 1],
  'livingRock': [7, 3, 'mesa', 2],
  'keystone': [5, 4, 'core', 3],
  'fallingMeteor': [9, 7, 'meteor', 2],
  'prism': [3, 3, 'cluster', 1],
  'pairedJewel': [4, 4, 'cluster', 2],
  'stalagmite': [5, 6, 'cluster', 0],
  'darkHex': [6, 6, 'core', 2],
  'earthHex': [6, 6, 'mesa', 1],
  'lightHex': [6, 6, 'cluster', 2],
  'brightMeteor': [8, 5, 'meteor', 3],
  'vylon': [3, 6, 'core', 2]
};

function mineral(p, [facets, shards, form, rings]) {
  const cluster = form === 'cluster', skull = form === 'skull', mesa = form === 'mesa';
  if (cluster || mesa) p.curve('monolith', p.body, [[0, .13, 0, .6], [.03, 1.62, 0, .71],
    [0, 2.45, 0, .49], [.16, 3.12, 0, mesa ? .46 : .019]], p.accent, [1, 0, 0], facets);
  else {
    p.oval('geode', p.body, [0, 1.56, -.09], [.98, 1.05, .93], 1);
    if (form === 'meteor') for (let i = 0; i < 4; i++) p.plume('trail-' + i,
      [.24 * i - .4, 1.38, -.45], [.21 * i - .3, 2.49, -.38], [.38 * i - .37, 3.21 - .16 * i, -.69], .28, hot, p.accent);
    if (skull) {
      p.box('jaw', 'body', [0, .85, .41], [1.05, .64, .66], front, p.body);
      for (let i = 0; i < 6; i++) p.box('incisor-' + i, 'accent', [.16 * i - .4, .69, .79], [.136, .32, .17], front, ivory);
      for (const s of sides) p.oval('socket-' + s, ink, [s * .36, 1.55, .73], [.29, .34, .18]);
      p.eyes(.36, 1.55, .88, .136, p.accent);
    } else {
      p.curve('heart', p.accent, [[0, 1.07, .79, .041], [0, 1.55, .86, .39], [0, 2.06, .79, .043]], ivory, [1, 0, 0], facets);
      p.ring('halo', 'accent', [0, 1.56, .81], .51, front, .049, p.accent);
    }
  }
  around(shards, (a, i) => {
    const x = sin(a), z = cos(a), h = (cluster || mesa ? 1.62 : .83) + .37 * cos(3 * a + .51);
    const y = form === 'meteor' ? .82 + sin(a) * .42 : .17;
    p.curve('facet-' + i, p.body, [[x * .63, y, z * .57, .17], [x * .91, y + h * .37, z * .81, .31],
      [x * 1.14, y + h * .76, z * .96, .17], [x * 1.29, y + h, z, mesa ? .14 : .014]], p.accent, [1, 0, 0], facets);
    p.oval('ore-' + i, p.accent, [.96 * x, y + .38, z * 1.09], [.146, .194, .11], 0);
  });
  for (let j = 0; j < rings; j++) {
    const r = .91 + .16 * j;
    p.ring('orbit-' + j, 'accent', [0, 1.43 + j * .24, 0], r, [1.58, .61 * cos(j), .32 * j], .039, p.accent);
  }
}


// Ceramic jacket, stacked banks, terminals and specialised instrument.
const powerForms = {
  'squareCell': ['box', 1, 'bolt', 2],
  'doubleA': ['tube', 2, 'pin', 1],
  'tripleA': ['tube', 3, 'pin', 1],
  'cCell': ['tube', 1, 'pin', 2],
  'charger': ['box', 2, 'plug', 3],
  'dCell': ['tube', 1, 'pin', 3],
  'fuelCell': ['tube', 2, 'coil', 2],
  'industrial': ['box', 3, 'bolt', 4],
  'microCell': ['disk', 1, 'pin', 3],
  'solarCell': ['box', 2, 'panel', 4],
  'cube': ['box', 1, 'grid', 3],
  'magnet': ['disk', 2, 'magnet', 1],
  'barMagnet': ['box', 1, 'magnet', 2],
  'transistor': ['box', 1, 'speaker', 4],
  'accumulator': ['tube', 3, 'coil', 3],
  'calculator': ['box', 1, 'keys', 4],
  'calibrator': ['box', 1, 'dial', 3],
  'voltmeter': ['disk', 1, 'dial', 2]
};

function power(p, [housing, cells, device, ribs]) {
  const round = housing !== 'box', coin = housing === 'disk';
  const y = coin ? 1.08 : 1.29, r = .79 / cells, h = coin ? .56 : .92;
  for (let j = 0; j < cells; j++) {
    const x = (2 * j - cells + 1) * r;
    if (round) {
      p.twig('casing-' + j, p.body, [x, y - h, 0], [x, y + h, 0], .96 * r);
      for (const s of sides) {
        p.ring('rim-' + j + '-' + s, 'accent', [x, y + s * h, 0], .93 * r, undefined, .056, steel);
        p.twig('terminal-' + j + '-' + s, steel, [x, y + s * h, 0], [x, y + s * (h + .16), 0], r * .49);
      }
    } else {
      p.box('casing-' + j, 'body', [x, y, 0], [1.93 * r, 2 * h, 1.07], front, p.body);
      p.box('lid-' + j, 'accent', [x, y + h, 0], [1.93 * r, .21, 1.08], front, steel);
      p.box('boot-' + j, 'body', [x, y - h, 0], [1.93 * r, .23, 1.08], front, ink);
    }
    for (let i = 0; i < ribs; i++) {
      const d = y - h + .19 + i * .156;
      if (round) p.ring('band-' + j + '-' + i, 'accent', [x, d, 0], .956 * r, undefined, .046, p.accent);
      else p.box('slot-' + j + '-' + i, 'accent', [x, d, .55], [r * 1.37, .074, .061], front, i % 2 ? steel : p.accent);
    }
  }
  const z = round ? r + .034 : .61;
  for (const s of sides) {
    p.oval('shoe-' + s, ink, [.43 * s, .21, .21], [.31, .164, .47]);
    p.curve('cable-' + s, device === 'magnet' && s < 0 ? p.body : p.accent,
      [[s * .55, y, -.19, .098], [s * 1.15, y - .18, .03, .091], [s * 1.23, y + .53, .41, .084]], steel);
    p.oval('grip-' + s, p.body, [s * 1.23, y + .53, .41], [.214, .26, .21]);
    for (const a of sides) p.twig('contact-' + s + '-' + a, steel, [s * 1.23 + a * .084, y + .68, .44],
      [s * 1.23 + a * .097, y + .95, .44], .057, .044);
    if (device === 'panel') {
      p.box('array-' + s, 'body', [s * 1.08, 2.06, -.36], [.66, 1.54, .116], [0, -.21 * s, 0], p.body);
      for (let i = 0; i < 6; i++) p.box('trace-' + s + '-' + i, 'accent',
        [s * 1.08, 1.43 + .25 * i, -.28], [.641, .034, .058], [0, -.21 * s, 0], steel);
    }
    if (device === 'coil' || device === 'plug' || device === 'bolt') {
      p.twig('post-' + s, steel, [s * .41, 2.19, 0], [s * .41, 2.62, 0], device === 'plug' ? .081 : .15);
      if (device === 'coil') for (let i = 0; i < 3; i++) p.ring('winding-' + s + '-' + i, 'accent',
        [s * .41, 2.33 + .093 * i, 0], .195, undefined, .043, copper);
      if (device === 'bolt') p.ring('washer-' + s, 'accent', [s * .41, 2.62, 0], s > 0 ? .115 : .173, undefined, .043, p.accent);
    }
    if (device === 'magnet') {
      p.box('pole-' + s, 'body', [s * .47, y + h + .34, 0], [.37, .96, .39], front, s > 0 ? p.accent : '#4a86ea');
      p.box('tip-' + s, 'accent', [s * .47, y + h + .82, 0], [.38, .23, .41], front, steel);
    }
  }
  if (device === 'dial' || device === 'speaker') {
    p.oval('dial', ink, [0, y, z], [.59, .59, .094], 2);
    p.ring('frame', 'accent', [0, y, z + .05], .56, front, .057, p.accent);
    if (device === 'dial') {
      around(12, (a, i) => p.twig('tick-' + i, ivory, [.34 * cos(a), y + .34 * sin(a), z + .1],
        [.46 * cos(a), y + .46 * sin(a), z + .1], .021));
      p.twig('needle', hot, [0, y, z + .11], [.34, y + .32, z + .11], .047, .012);
    } else {
      p.ring('driver', 'accent', [0, y, z + .11], .29, front, .069, steel);
      p.twig('aerial', steel, [.54, 2.21, 0], [1.14, 3.21, 0], .052, .018);
    }
    p.bead('hub', p.accent, [0, y, z + .13], .131);
    p.eyes(.21, y + h, z - .16, .11, p.accent);
  } else {
    p.box('screen', 'body', [0, y + .24, z], [1.13, .51, .096], front, ink);
    p.eyes(.263, y + .24, z + .09, .129, p.accent);
    if (device === 'keys' || device === 'grid') {
      for (let i = 0; i < ribs; i++) for (let j = 0; j < 3; j++) p.box('key-' + i + '-' + j,
        'accent', [(i - (ribs - 1) * .5) * .3, y - .181 - .24 * j, z + .05], [.235, .172, .15], front, i === 0 ? p.accent : steel);
    }
  }
}

// The inner flame, its holder and outer tongues are separate closed volumes.
const emberForms = {
  'wax': ['taper', 1, 3],
  'solaria': ['sun', 12, 3],
  'blazingWood': ['log', 5, 4],
  'charcoal': ['log', 2, 3],
  'coals': ['crater', 3, 2],
  'ash': ['crater', 5, 3],
  'pumpkinLight': ['pumpkin', 3, 5],
  'wisp': ['orb', 3, 3],
  'collectiveSoul': ['orb', 7, 4],
  'furnace': ['cage', 4, 2],
  'primordialSun': ['sun', 9, 1],
  'doubleSun': ['sun', 10, 2],
  'tripleSun': ['sun', 11, 3],
  'fireball': ['orb', 4, 2],
  'waxDoll': ['taper', 3, 2],
  'inferno': ['orb', 9, 3],
  'lantern': ['cage', 6, 3],
  'volcano': ['crater', 7, 5],
  'magma': ['cage', 5, 5],
  'flameSprite': ['wing', 4, 2],
  'spiritFire': ['orb', 5, 5],
  'starMine': ['sun', 5, 1],
  'redPlanet': ['sun', 7, 2],
  'crater': ['crater', 4, 6],
  'burningWings': ['wing', 6, 4],
  'chaosCore': ['sun', 8, 2],
  'virus': ['orb', 8, 6],
  'thunderball': ['orb', 6, 2],
  'plasma': ['sun', 6, 3],
  'tribeVirus': ['orb', 9, 6]
};

function ember(p, [holder, flames, sparks]) {
  const solar = holder === 'sun', base = ['crater', 'log', 'taper', 'cage'].includes(holder);
  const y = base ? 1.97 : 1.59, core = holder === 'taper' ? .416 : .72;
  p.oval('core', p.body, [0, y, 0], [core, core, core], 2);
  if (solar || holder === 'orb') {
    around(flames, (a, j) => {
      const at = (r, shift) => [r * cos(a + shift), y + r * sin(a + shift), .28 * cos(2 * a)];
      p.plume('flare-' + j, at(.48, 0), at(1.04, .15), at(1.41, solar ? .24 : .76), solar ? .21 : .31, p.body, p.accent);
      p.curve('arc-' + j, p.accent, [[...at(.56, 0), .038], [...at(.92, -.21), .032], [...at(1.27, .04), .013]], ivory);
    });
    for (let i = 0; i < sparks; i++) {
      const angle = i * PI / sparks;
      p.ring('orbit-' + i, 'accent', [0, y, 0], .84 + i * .053, [solar ? .31 : 1.32, angle, 0], .036, p.accent);
      p.bead('moon-' + i, ivory, [1.31 * cos(2 * angle), y + 1.31 * sin(2 * angle), .46], .121);
    }
  } else {
    around(flames, (a, i) => {
      const x = cos(a), z = sin(a), r = flames === 1 ? 0 : .65;
      p.curve('flame-' + i, p.body, [[x * r, y - .38, r * z, .241], [x * r * 1.19, y + .11, z * r, .354],
        [x * r + .23, y + .69, z * r * .72, .153], [x * r - .03, y + 1.09 + .22 * z, z * r, .021]], p.accent);
    });
    around(sparks, (a, i) => p.bead('spark-' + i, p.accent, [1.11 * cos(a), y + .63 + .31 * sin(a), .58 * sin(a)], .087, 'eye'));
    if (holder === 'wing') for (const s of sides) for (let i = 0; i < sparks; i++) {
      p.plume('wing-' + s + '-' + i, [0, 1.25, 0], [s * 1.12, 1.51 - .22 * i, -.23],
        [s * 1.47, 2.16 - .42 * i, -.48], .171, p.body, p.accent);
    }
    if (holder === 'pumpkin') around(8, (a, i) =>
      p.oval('lobe-' + i, p.body, [.64 * cos(a), 1.12, .64 * sin(a)], [.47, .94, .43], 1));
    if (base) {
      const wax = holder === 'taper';
      p.curve('pedestal', wax ? ivory : p.body, [[0, .14, 0, wax ? .66 : 1.08], [0, .56, 0, wax ? .61 : .92],
        [0, 1.29, 0, .56], [0, 1.57, 0, .64]], p.body, [1, 0, 0], holder === 'log' ? 7 : 14);
      around(7, (a, i) => {
        const x = cos(a), z = sin(a), cage = holder === 'cage';
        p.curve('flute-' + i, cage ? steel : p.body, [[x * (wax ? .61 : .94), .32, z * (wax ? .61 : .94), .104],
          [x * .71, 1, z * .71, .079], [x * .68, cage ? 2.65 : 1.68, z * .68, .046]], cage ? ink : p.accent);
      });
      if (holder === 'cage') {
        p.ring('hood', 'accent', [0, 2.65, 0], .76, undefined, .093, steel);
        p.ring('handle', 'accent', [0, 2.98, 0], .32, front, .076, steel);
      }
    }
  }
  p.eyes(.31, base ? .84 : 1.61, base ? holder === 'taper' ? .56 : .742 : holder === 'pumpkin' ? 1.03 : .63, .159, p.accent);
}

// Stacked blocks, cornices, entrance reliefs and ceremonial masks.
const monumentForms = {
  'sealedCave': ['arch', 3, 'cliff', 0],
  'pillar': ['pillar', 5, 'sun', 1],
  'fortress': ['arch', 6, 'battlement', 2],
  'shabti': ['idol', 4, 'sun', 1],
  'acambaro': ['idol', 3, 'ear', 1],
  'solarMask': ['mask', 3, 'sun', 3],
  'giantHead': ['mask', 2, 'flat', 1],
  'moai': ['mask', 4, 'flat', 0],
  'carrier': ['mask', 3, 'flat', 2],
  'solPillar': ['pillar', 4, 'sun', 3],
  'tula': ['idol', 4, 'flat', 2],
  'clayIdol': ['idol', 3, 'ear', 2],
  'gate': ['arch', 4, 'flat', 0],
  'citadel': ['arch', 5, 'battlement', 3],
  'guardianStatue': ['idol', 5, 'battlement', 1],
  'wall': ['arch', 4, 'cliff', 1],
  'throne': ['arch', 3, 'sun', 2],
  'prison': ['arch', 6, 'sun', 3],
  'aztec': ['mask', 3, 'ear', 3],
  'fiveTotems': ['pillar', 5, 'ear', 2],
  'cryingStone': ['idol', 3, 'flat', 3],
  'leftPillar': ['pillar', 3, 'left', 2],
  'rightPillar': ['pillar', 3, 'right', 2]
};

function monument(p, [shape, layers, crest, bands]) {
  const arch = shape === 'arch', pillar = shape === 'pillar', mask = shape === 'mask';
  const block = (id, x, y, z, w, h, d, tone, angle = 0) =>
    p.box(id, 'body', [x, y, z], [w, h, d], [0, 0, angle], tone);
  block('base', 0, .26, 0, 2.16, .31, 1.41, p.body);
  block('plinth', 0, .45, 0, 1.93, .13, 1.26, p.accent);
  if (arch) {
    block('lintel', 0, 2.38, 0, 2.41, .53, 1.09, p.body);
    p.curve('keystone', p.accent, [[0, 1.89, .52, .12], [0, 2.31, .52, .24], [0, 2.72, .52, .31]], ivory, [1, 0, 0], 4);
    around(10, (a, i) => {
      const t = .16 + i * .309;
      block('vault-' + i, .76 * cos(t), 1.49 + .75 * sin(t), .43, .235, .44, .35, i % 2 ? p.body : p.accent, t - 1.57);
    });
    for (const s of sides) {
      for (let i = 0; i < layers; i++) {
        const h = 1.72 / layers;
        block('pier-' + i + '-' + s, .86 * s, .52 + (i + .5) * h, 0, .59 + .09 * (i % 2), .97 * h, 1.09, p.body);
        p.oval('stud-' + i + '-' + s, p.accent, [.89 * s, .52 + (i + .5) * h, .55], [.116, .109, .1], 0);
      }
      for (let i = 0; i < bands; i++) block('bar-' + i + '-' + s, s * (.1 + .184 * i), 1.26, -.16, .101, 1.64, .16, steel);
    }
  } else {
    for (let i = 0; i < layers; i++) {
      const t = (i + .5) / layers, y = .53 + 2.04 * t;
      const w = mask ? 1.67 : pillar ? 1.04 : 1.17 + .44 * sin(2.3 * t);
      block('course-' + i, 0, y, 0, w, 2.03 / layers, 1.21, p.body);
      block('moulding-' + i, 0, y + .96 / layers, 0, w + .132, .095, 1.29, i % 2 ? p.accent : p.body);
      if (pillar) p.oval('seal-' + i, p.accent, [0, y, .674], [.18, .88 / layers, .093]);
    }
    if (!pillar) {
      const h = mask ? 1.87 : 2.13;
      p.curve('nose', p.body, [[0, h - .52, .87, .245], [0, h, .76, .154], [0, h + .32, .54, .11]], p.accent, [1, 0, 0], 5);
      block('mouth', 0, h - .75, .69, .84, .14, .21, ink);
      for (const s of sides) {
        block('brow-' + s, .39 * s, h + .21, .73, .86, .18, .27, p.body, .19 * s);
        p.oval('socket-' + s, ink, [.41 * s, h, .66], [.247, .17, .148]);
        p.bead('iris-' + s, p.accent, [.41 * s, h, .79], .114, 'eye');
        if (!mask) p.oval('shoulder-' + s, p.body, [.85 * s, 1.29, 0], [.415, .64, .61]);
      }
    }
    for (let i = 0; i < bands; i++) p.ring('inlay-' + i, 'accent', [0, .66 + i * .19, 0],
      mask ? .94 : .79, undefined, .047, p.accent);
  }
  block('cap', 0, 2.64, 0, arch ? 2.37 : 1.83, .18, 1.39, p.accent);
  if (crest === 'sun') {
    p.ring('disk', 'accent', [0, 2.81, .62], .421, front, .114, p.accent);
    p.oval('center', p.body, [0, 2.81, .58], [.343, .343, .153]);
    around(9, (a, i) => p.bead('ray-' + i, p.accent, [.66 * cos(a), 2.81 + .59 * sin(a), .74], .084));
  } else if (crest === 'ear') {
    for (const s of sides) p.ring('ear-' + s, 'accent', [s * .94, 1.87, .39], .39, front, .116, p.accent);
  } else if (crest === 'left' || crest === 'right') {
    const s = crest === 'left' ? -1 : 1;
    p.curve('headstone', p.body, [[0, 2.64, 0, .54], [s * .36, 2.93, 0, .47], [s * .96, 3.27, 0, .12]], p.accent);
  } else if (crest !== 'flat') {
    for (let i = 0; i < 5; i++) {
      const x = .476 * (i - 2);
      if (crest === 'cliff') p.oval('stone-' + i, p.body, [x, 2.71, -.09], [.41, .47 - .12 * cos(i * 2), .58]);
      else block('merlon-' + i, x, 2.88, .18, .355, .47, .81, p.body);
    }
  }
}

export const groveBuilders = {
  'grove8-corolla': p => corolla(p, corollaForms[p.anatomy.slice(7)]),
  'grove8-canopy': p => canopy(p, canopyForms[p.anatomy.slice(7)]),
  'grove8-harvest': p => harvest(p, harvestForms[p.anatomy.slice(7)]),
  'grove8-trap': p => trap(p, trapForms[p.anatomy.slice(7)]),
  'grove8-flyer': p => flyer(p, flyerForms[p.anatomy.slice(7)]),
  'grove8-beetle': p => beetle(p, beetleForms[p.anatomy.slice(7)]),
  'grove8-crawler': p => crawler(p, crawlerForms[p.anatomy.slice(7)]),
  'grove8-arachnid': p => arachnid(p, arachnidForms[p.anatomy.slice(7)]),
  'grove8-mineral': p => mineral(p, mineralForms[p.anatomy.slice(7)]),
  'grove8-power': p => power(p, powerForms[p.anatomy.slice(7)]),
  'grove8-ember': p => ember(p, emberForms[p.anatomy.slice(7)]),
  'grove8-monument': p => monument(p, monumentForms[p.anatomy.slice(7)])
};
