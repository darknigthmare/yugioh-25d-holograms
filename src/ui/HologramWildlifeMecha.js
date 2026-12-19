import { mechaAssemblies } from './HologramWildlifeMechaProfiles.js';

const { sin, cos, PI } = Math;
const sides = [-1, 1];
const dark = '#17233e', rim = '#465371', silver = '#b8d5e8', ivory = '#fff3d4';
const lamp = '#99fcff', gold = '#ffb638', red = '#ff4947';
const front = [0, 0, 0], axisZ = [0, 0, 1];
function repeat(n, draw) {
  for (let i = 0; i < n; i++) draw(i, i * 2 * PI / n);
}

// Orient all gauges, gears and lamps along +z. A recessed face and a
// projecting bezel keep the silhouette legible even at board scale.
function dial({ twig, ring, bead, box, accent }, id, x, y, z, r, teeth = 0) {
  twig(id, dark, [x, y, z - .14], [x, y, z], r, r * .93);
  ring(id + '-rim', 'accent', [x, y, z], r * .9, front, r * .13, teeth ? silver : accent);
  if (teeth) {
    repeat(teeth, (i, a) => {
      box(id + '-tooth-' + i, 'body', [x + r * sin(a), y + r * cos(a), z - .043],
        [r * 2.6 / teeth, r * .39, .165], [0, 0, -a], silver);
      box(id + '-spoke-' + i, 'accent', [x + r * .52 * sin(a), y + r * .52 * cos(a), z + .01],
        [r * 1.41 / teeth, r * .68, .068], [0, 0, -a], accent);
    });
  }
  bead(id + '-light', teeth ? gold : lamp, [x, y, z + .018], r * (teeth ? .295 : .58), 'eye');
}

function panel({ box, bead, accent }, x, y, z, w, h) {
  box('visor', 'body', [x, y, z], [w, h, .08], front, dark);
  for (const s of sides) {
    const px = x + s * w * .24;
    box('optic-' + s, 'eye', [px, y, z + .049], [w * .18, h * .44, .044], [0, 0, s * .18], lamp);
    bead('screw-' + s, silver, [x + s * w * .45, y, z + .04], .027);
  }
  box('brow', 'accent', [x, y + h * .5, z + .05], [w * 1.1, .065, .12], front, accent);
}

// Roof equipment is anchored to the actual cab height, including on bikes.
function roof(p, kind, y, z) {
  const { box, twig, bead, oval, curve, ring, body, accent } = p;
  switch (kind) {
    case 'beacon':
    case 'signal':
      box('light-bar', 'body', [0, y + .063, z], [1.19, .126, .26], front, rim);
      for (const s of sides) oval('beacon-' + s, s < 0 ? red : kind === 'signal' ? '#61ff94' : '#4299ff',
        [s * .39, y + .19, z], [.21, .19, .15], 1, 'eye');
      break;
    case 'boom':
    case 'ladder': {
      const ladder = kind === 'ladder';
      for (const s of sides) {
        twig('gantry-' + s, silver, [s * .22, y, z - .39], [s * .22, y + .63, z + .78], .058);
        twig('support-' + s, body, [s * .22, y, z + .32], [s * .22, y + .38, z + .32], .067);
      }
      repeat(ladder ? 7 : 3, i => {
        const t = i / (ladder ? 6 : 2);
        box('rung-' + i, 'accent', [0, y + .63 * t, z - .39 + 1.17 * t], [.49, .07, .078], front, accent);
      });
      if (!ladder) {
        twig('tether', dark, [0, y + .64, z + .78], [0, y + .23, z + .78], .031);
        ring('eyelet', 'accent', [0, y + .19, z + .78], .106, front, .034, gold);
      }
      break;
    }
    case 'cargo':
    case 'card':
      for (const s of sides) {
        const flat = kind === 'card';
        box('load-' + s, 'body', [s * .28, y + .24, z], [.52, .62, flat ? .095 : .56], [0, 0, -s * .32], accent);
        box('binding-' + s, 'accent', [s * .28, y + .24, z + (flat ? .055 : .286)], [.32, .44, .036], [0, 0, -s * .32], rim);
      }
      break;
    case 'tipper':
      box('bed-floor', 'body', [0, 2.028, -.894], [1.537, .166, 1.138], [-.814, 0, 0], accent);
      for (const s of sides) {
        box('bed-wall-' + s, 'body', [s * .771, 2.211, -1.019], [.123, .451, 1.115], [-.814, 0, 0], body);
        twig('jack-' + s, silver, [s * .642, 1.317, -.657], [s * .642, 2.148, -.709], .083);
      }
      break;
    case 'mixer':
      twig('mixer', silver, [0, y + .13, z - .42], [0, y + .29, z + .43], .41, .23);
      twig('belt', body, [0, y + .17, z - .22], [0, y + .19, z - .1], .4, .37);
      break;
    case 'wire':
      for (const s of sides) {
        twig('pantograph-' + s, rim, [0, y, z], [s * .46, y + .29, z], .046);
        twig('collector-' + s, silver, [s * .46, y + .29, z], [0, y + .63, z], .037);
      }
      box('shoe', 'accent', [0, y + .63, z], [1.15, .082, .21], front, accent);
      break;
    case 'gear':
    case 'fan':
    case 'star':
      dial(p, kind, 0, y + .257, z, .34, kind === 'gear' ? 9 : kind === 'fan' ? 3 : 5);
      break;
    case 'bell':
    case 'lantern':
      twig('lamp-root', silver, [0, y, z], [0, y + .33, z], .16, .08);
      if (kind === 'bell') {
        twig('chime', gold, [0, y + .26, z], [0, y + .49, z], .31, .115);
        bead('clapper', accent, [0, y + .252, z + .16], .092);
      } else dial(p, 'lamp', 0, y + .32, z + .12, .22);
      break;
    case 'stack':
    case 'stacks':
    case 'whistle':
      for (const s of sides) {
        const x = s * .39, h = kind === 'whistle' ? .41 + s * .14 : .59;
        twig('vent-' + s, rim, [x, y - .12, z], [x, y + h, z], .095, .145);
        twig('vent-lip-' + s, gold, [x, y + h - .1, z], [x, y + h, z], .172);
        twig('vent-hole-' + s, dark, [x, y + h, z], [x, y + h + .012, z], .109);
      }
      break;
    case 'plough':
      for (const s of sides) box('plough-' + s, 'body', [s * .539, .48, 1.267], [1.18, .67, .174], [-.19, s * .32, 0], accent);
      break;
    case 'feathers':
    case 'fins':
      for (const s of sides) {
        const n = kind === 'fins' ? 1 : 4;
        repeat(n, i => curve('wing-' + s + '-blade-' + i, accent, [
          [s * .26, y, z, .19, .1], [s * .86, y + .17 - i * .08, z - .16, .23, .085],
          [s * (1.5 - .11 * i), y + .71 - i * .233, z - .44, .014, .017]
        ], ivory, [0, 1, 0]));
      }
      break;
    case 'ears':
    case 'mane':
    case 'crown':
      repeat(kind === 'mane' ? 7 : kind === 'crown' ? 5 : 2, (i) => {
        const x = kind === 'ears' ? (i ? .46 : -.46) : (i - (kind === 'mane' ? 3 : 2)) * .21;
        const h = y + .67 - Math.abs(x) * .42;
        twig('crest-' + i, accent, [x, y - .08, z], [x * 1.62, h, z - .11], .177, .012);
        if (kind === 'crown') bead('jewel-' + i, gold, [x * 1.62, h, z - .11], .096);
      });
  }
}

function chassis(p, form, n) {
  const { box, body, twig, accent, bead } = p;
  const bike = form === 'bike', tracked = form === 'works';
  const width = bike ? .39 : .87;
  box('chassis', 'body', [0, .733, -.04], [width * 1.95, .48, 2.35], front, rim);
  box('bumper', 'accent', [0, .68, 1.18], [width * 2.29, .21, .23], front, silver);
  for (const s of sides) {
    box('sill-' + s, 'body', [s * width, .934, 0], [.16, .123, 2.43], front, accent);
    if (tracked) {
      box('caterpillar-' + s, 'body', [s * width, .504, 0], [.469, .84, 1.56], front, dark);
      repeat(8, i => box('tread-' + s + '-' + i, 'body', [s * width, .12, -.739 + .211 * i], [.52, .12, .125], front, rim));
    }
    repeat(n, i => {
      const id = 'wheel-' + s + '-' + i;
      const z = (2 * i / (n - 1) - 1) * .79;
      const r = n === 2 ? .45 : .365, h = r + .063;
      const x = bike ? .032 : width;
      twig(id, dark, [s * (x - (bike ? .031 : .196)), h, z], [s * (x + .222), h, z], r);
      twig(id + '-rim', silver, [s * (x + .216), h, z], [s * (x + .263), h, z], r * .72);
      twig(id + '-hub', body, [s * (x + .259), h, z], [s * (x + .301), h, z], r * .55);
      bead(id + '-bolt', gold, [s * (x + .3), h, z], .089);
      repeat(5, (j, a) => box(id + '-spoke-' + j, 'accent',
        [s * (x + .303), h + r * .41 * sin(a), z + r * .41 * cos(a)], [.028, .05, r * .54], [-a, 0, 0], accent));
    });
  }
}

function road(p) {
  const [form, trim, axles] = mechaAssemblies[p.anatomy];
  const { body, accent, box, curve, twig, oval, bead } = p;
  const bike = form === 'bike', van = form === 'van', coupe = form === 'coupe';
  chassis(p, form, axles);
  const y = bike || coupe ? 1.94 : 2.24;
  const z = form === 'lorry' ? .281 : -.29;
  if (bike) {
    oval('saddle', dark, [0, 1.39, -.46], [.399, .211, .66]);
    oval('fairing', body, [0, 1.385, .57], [.485, .595, .579], 2);
    box('dashboard', 'body', [0, 1.86, .231], [1.02, .249, 1.39], front, body);
    for (const s of sides) {
      twig('handle-' + s, silver, [0, 1.7, .34], [s * .821, 1.9, .11], .067);
      twig('grip-' + s, dark, [s * .679, 1.88, .144], [s * .99, 1.938, .031], .115);
      twig('fork-' + s, accent, [s * .37, 1.4, .671], [s * .287, .491, .798], .094);
    }
    dial(p, 'headlight', 0, 1.34, 1.19, .32);
  } else {
    if (coupe) {
      curve('hull', body, [[0, 1.15, -1.21, .71, .226], [0, 1.28, -.58, 1.08, .417],
        [0, 1.135, .55, .87, .31], [0, 1.023, 1.32, .733, .248]], accent, [1, 0, 0], 16);
      oval('glass', dark, [0, 1.48, z], [.721, .511, .78], 2);
      box('spoiler', 'body', [0, 1.59, -1.125], [2.51, .14, .321], [-.26, 0, 0], body);
    } else {
      box('cab', 'body', [0, 1.52, van ? -.02 : .515], [1.746, 1.34, van ? 2.34 : 1.28], front, body);
      if (!van) box('bed', 'body', [0, 1.251, -.674], [1.65, .63, 1.06], [-.19, 0, 0], rim);
      for (const s of sides) {
        box('window-' + s, 'body', [s * .875, 1.74, .43], [.07, .52, .73], front, dark);
        box('mirror-' + s, 'accent', [s * 1.04, 1.71, .97], [.36, .29, .19], front, accent);
      }
    }
    box('roof', 'body', [0, y, z], [coupe ? 1.19 : 1.91, .138, coupe ? .871 : 1.65], front, body);
    panel(p, 0, coupe ? 1.54 : 1.761, coupe ? .447 : 1.165, coupe ? 1.22 : 1.513, .417);
    repeat(4, i => box('grille-' + i, 'body', [0, .875 + i * .081, 1.257], [.749, .049, .227], front, i % 2 ? silver : dark));
    for (const s of sides) bead('headlight-' + s, ivory, [s * .58, 1.028, 1.211], .167, 'eye');
  }
  roof(p, trim, y, z);
}

function rail(p) {
  const [form, trim, axles] = mechaAssemblies[p.anatomy];
  const { body, accent, box, curve, twig, ring, bead } = p;
  chassis(p, form, axles);
  const boiler = form === 'boiler', bullet = form === 'bullet';
  const y = bullet ? 2.083 : 2.327;
  if (boiler) {
    twig('drum', body, [0, 1.413, -.44], [0, 1.413, 1.169], .721);
    for (const z of [-.11, .671, 1.13]) ring('hoop-' + z, 'accent', [0, 1.413, z], .724, front, .043, accent);
    dial(p, 'door', 0, 1.392, 1.268, .529, 9);
    twig('stack', dark, [0, 2.063, .734], [0, 2.483, .734], .156, .289);
    twig('lip', gold, [0, 2.431, .734], [0, 2.503, .734], .316);
  } else if (bullet) {
    curve('shuttle', body, [[0, 1.373, -1.182, .792, .476], [0, 1.422, -.42, .975, .721],
      [0, 1.291, .488, .876, .643], [0, 1.089, 1.399, .628, .251]], accent, [1, 0, 0], 18);
    panel(p, 0, 1.594, .858, 1.277, .415);
  } else {
    box('coach', 'body', [0, 1.546, 0], [1.688, 1.501, 2.33], front, body);
    panel(p, 0, 1.763, 1.17, 1.386, .617);
  }
  if (!bullet) box('cab', 'body', [0, 1.567, -.761], [1.728, 1.423, .883], front, body);
  box('eaves', 'accent', [0, y - .045, -.483], [1.86, .167, boiler ? 1.449 : 1.63], front, accent);
  for (const s of sides) {
    repeat(boiler ? 1 : 3, i => box('glass-' + s + i, 'body', [s * .852, y - .548, -.809 + i * .713], [.082, .501, .538], front, dark));
    twig('linkage-' + s, accent, [s * 1.202, .474, -.792], [s * 1.202, .474, .792], .069);
    bead('buffer-' + s, boiler ? silver : gold, [s * .665, .762, 1.277], .153);
  }
  roof(p, trim, y, -.525);
}

function works(p) {
  const [tool, trim, axles] = mechaAssemblies[p.anatomy];
  const { body, accent, box, twig, bead, curve } = p;
  chassis(p, 'works', axles);
  twig('turntable', dark, [0, .868, -.414], [0, 1.168, -.414], .751);
  box('cabin', 'body', [0, 1.659, -.399], [1.526, 1.14, 1.35], front, body);
  panel(p, 0, 1.7, .285, 1.35, .592);
  box('overhang', 'accent', [0, 2.198, -.379], [1.828, .17, 1.58], front, accent);
  roof(p, trim, 2.257, -.418);
  for (const s of sides) {
    box('hatch-' + s, 'body', [s * .77, 1.701, -.34], [.051, .548, .78], front, dark);
    repeat(3, i => box('stripe-' + s + '-' + i, 'accent', [s * .785, 1.299, -.63 + i * .284],
      [.042, .251, .132], [.41, 0, 0], gold));
    const id = 'pincer-boom-' + s;
    const h = tool === 'claw' ? 1.97 : tool === 'scoop' ? 1.585 : 1.12;
    twig(id, body, [s * .74, 1.331, .102], [s * .98, h, .738], .165, .213);
    twig(id + '-lift', silver, [s * .74, 1.17, .448], [s * .98, h, .738], .059);
    bead(id + '-coupling', accent, [s * .98, h, .738], .228);
    twig(id + '-strut', rim, [s * .98, h, .738], [s * .97, .871, 1.12], .131);
  }
  switch (tool) {
    case 'roller':
    case 'reel':
      twig('drum', tool === 'roller' ? silver : dark, [-1.172, .642, 1.109], [1.172, .642, 1.109], .404);
      for (const s of sides) twig('cap-' + s, accent, [s * 1.161, .642, 1.109], [s * 1.241, .642, 1.109], .295);
      if (tool === 'reel') repeat(7, i => twig('bale-' + i, gold, [-.855 + .28 * i, .642, 1.109],
        [-.789 + .28 * i, .642, 1.109], .482));
      break;
    case 'grader':
    case 'scoop': {
      const high = tool === 'scoop';
      box('bucket', 'body', [0, .796, 1.109], [2.583, high ? 1.184 : .762, .186], [-.216, 0, 0], body);
      box('lip', 'accent', [0, high ? .225 : .431, 1.303], [2.583, .131, .345], front, silver);
      for (const s of sides) box('side-' + s, 'body', [s * 1.195, .844, 1.272], [.123, high ? 1.139 : .744, .37], front, accent);
      if (high) repeat(9, i => box('tooth-' + i, 'body', [(i - 4) * .261, .2, 1.448], [.168, .119, .254], front, rim));
      break;
    }
    case 'wheel':
      box('drive', 'body', [0, .933, 1.104], [2.01, .439, .164], front, dark);
      dial(p, 'wheel', 0, .942, 1.277, .683, 13);
      break;
    case 'claw':
      for (const s of sides) {
        const id = 'pincer-tool-' + s;
        for (const dy of [-.169, .169]) curve(id + '-finger-' + dy, body, [
          [s * .991, .871 + dy, 1.12, .174], [s * .701, 1.11 + dy, 1.271, .19],
          [s * .33, 1.082 + dy, 1.293, .146], [s * .147, .867 + dy, 1.397, .061]
        ], silver, axisZ);
      }
      break;
    case 'drill': {
      box('lifting-bar', 'body', [0, .939, .841], [1.941, .386, .484], front, rim);
      twig('auger', silver, [0, 1.025, .451], [0, 1.025, 1.531], .704, .027);
      const spiral = [];
      repeat(27, i => {
        const t = i / 26, r = .698 - t * .605;
        spiral.push([sin(i * .65) * r, 1.025 + cos(i * .65) * r, .482 + .953 * t, .088 - t * .051]);
      });
      curve('flute', rim, spiral, accent, axisZ, 6);
    }
  }
}

function flight(p) {
  const [wing, nacelles, trim] = mechaAssemblies[p.anatomy];
  const { body, accent, box, ring, oval, bead, twig, curve } = p;
  const rotor = wing === 'rotor', bird = wing === 'feather';
  curve('fuselage', body, [[0, 1.78, -1.427, .142, .166], [0, 1.619, -.921, .237, .229],
    [0, 1.57, -.339, .466, .461], [0, 1.612, .585, .619, .574],
    [0, 1.576, 1.069, .494, .368], [0, 1.551, 1.313, .237, .2]], accent, [1, 0, 0], 16);
  oval('canopy', dark, [0, 1.936, .619], [.477, .396, .574], 2);
  box('tail', 'body', [0, 2.009, -1.159], [.144, .738, .418], [-.392, 0, 0], body);
  box('rudder', 'accent', [0, 2.312, -1.264], [.163, .131, .412], [-.392, 0, 0], accent);
  for (const s of sides) {
    const key = 'wing-' + s;
    oval('optic-' + s, lamp, [s * .204, 1.994, 1.102], [.102, .117, .049], 1, 'eye');
    curve('stabilizer-' + s, body, [[0, 1.783, -1.136, .248, .081],
      [s * .517, 1.858, -1.223, .215, .06], [s * .828, 1.984, -1.381, .051, .027]], accent, axisZ);
    if (bird) {
      curve(key + '-shoulder', body, [[s * .257, 1.642, .151, .367, .188],
        [s * .85, 1.918, .163, .524, .181], [s * 1.454, 2.294, .044, .067, .029]], accent, axisZ);
      repeat(5, i => curve(key + '-quill-' + i, i % 2 ? body : silver, [
        [s * .531, 1.7, .323 - .16 * i, .157, .076],
        [s * .949, 1.938 - .068 * i, .127 - .221 * i, .195, .116],
        [s * (1.53 - i * .086), 2.201 - .125 * i, -.067 - .29 * i, .036, .014]
      ], accent, axisZ));
    } else if (!rotor) {
      const delta = wing === 'delta', sweep = wing === 'swept' || delta;
      repeat(wing === 'double' ? 2 : 1, i => {
        const y = 1.593 + i * .557;
        curve(key + '-foil-' + i, i ? accent : body, [
          [s * .296, y, .106, delta ? 1.05 : .53, .142],
          [s * .781, y + .076, sweep ? -.228 : .078, delta ? .743 : .487, .112],
          [s * 1.248, y + .218, sweep ? -.672 : -.059, delta ? .371 : .328, .077],
          [s * 1.46, y + .365, sweep ? -.924 : -.126, .12, .048]
        ], i ? ivory : accent, axisZ, 12);
        bead(key + '-light-' + i, s < 0 ? red : lamp, [s * 1.452, y + .357, sweep ? -.924 : -.126], .059, 'eye');
      });
      if (wing === 'double') for (const z of [-.198, .227]) {
        twig(key + '-brace-' + z, rim, [s * 1.03, 1.713, z], [s * 1.08, 2.349, z], .041);
      }
    } else {
      twig(key + '-runner', silver, [s * .31, 1.312, .161], [s * .672, .784, .129], .072);
      curve(key + '-skid', dark, [[s * .672, .872, -.583, .059], [s * .672, .769, .092, .066],
        [s * .672, .79, .856, .062], [s * .672, .934, 1.087, .023]], silver);
      twig(key + '-beam', body, [s * .24, 1.46, -.039], [s * 1.06, 1.63, .03], .111);
    }
  }
  if (rotor) {
    twig('shaft', rim, [0, 1.711, -.021], [0, 2.817, -.021], .082);
    bead('hub', accent, [0, 2.831, -.021], .178);
    repeat(4, (i, a) => {
      const t = a + .377;
      box('rotor-' + i, 'body', [.811 * sin(t), 2.827, -.02 + .811 * cos(t)], [.202, .064, 1.37], [0, t, 0], body);
      box('tip-' + i, 'accent', [1.389 * sin(t), 2.829, -.02 + 1.389 * cos(t)], [.212, .075, .123], [0, t, 0], accent);
    });
  }
  const pods = nacelles === 'triple' ? [-1, 0, 1] : nacelles === 'twin' ? sides : [0];
  for (const s of pods) {
    const y = s ? 1.523 : 1.103, x = s * .876;
    twig('pod-' + s, body, [x, y, -.713], [x, y, .466], .173, .266);
    dial(p, 'inlet-' + s, x, y, .508, .221, 6);
  }
  switch (trim) {
    case 'radar':
      twig('mast', silver, [0, 1.873, -.651], [0, 2.39, -.651], .073);
      oval('dish', silver, [0, 2.461, -.651], [.685, .146, .54]);
      bead('radome', red, [0, 2.634, -.651], .118, 'eye');
      break;
    case 'halo':
      ring('aura', 'accent', [0, 1.68, -.456], 1.235, front, .068, accent);
      repeat(6, (i, a) => bead('ion-' + i, ivory, [sin(a) * 1.233, 1.68 + 1.233 * cos(a), -.456], .088, 'eye'));
      break;
    case 'beak':
      curve('bill', gold, [[0, 1.722, 1.038, .291, .168], [0, 1.658, 1.382, .235, .167],
        [0, 1.422, 1.543, .044, .037]], ivory);
      break;
    case 'crest':
      repeat(3, i => curve('crown-' + i, accent, [[(i - 1) * .11, 2.032, .36, .115],
        [(i - 1) * .221, 2.396, .164, .159], [(i - 1) * .4, i === 1 ? 2.751 : 2.597, -.28, .022]], ivory));
      break;
    case 'horns':
    case 'ears':
      roof(p, 'ears', 2.09, .51);
      if (trim === 'horns') for (const s of sides) twig('prong-' + s, ivory, [s * .622, 2.341, .426], [s * .48, 2.782, .599], .076, .012);
      break;
    case 'vane':
      for (const s of sides) box('fin-' + s, 'body', [s * .378, 1.99, -.731], [.099, .677, .559], [-.34, 0, -s * .43], accent);
  }
}

// The orbiting frames follow a plane tangent to the hub. Rods, panels and
// bulbs all use the same polar coordinates so no attachment drifts.
function orbit(p) {
  const [hub, frame, n] = mechaAssemblies[p.anatomy];
  const { box, body, accent, ring, bead, curve, oval, twig } = p;
  const y = 1.718;
  switch (hub) {
    case 'cube':
      box('housing', 'body', [0, y, 0], [1.331, 1.331, 1.14], front, body);
      for (const s of sides) for (const t of sides) {
        box('corner-' + s + t, 'accent', [s * .591, y + t * .591, 0], [.208, .208, 1.295], front, silver);
        bead('stud-' + s + t, gold, [s * .591, y + t * .591, .646], .066);
      }
      dial(p, 'power', 0, y, .663, .423, 6);
      break;
    case 'globe':
      oval('world', body, [0, y, 0], [.822, .822, .822], 2);
      ring('longitude', 'accent', [0, y, 0], .824, [0, .754, 0], .039, silver);
      for (const s of sides) ring('latitude-' + s, 'accent', [0, y + s * .341, 0], .756, undefined, .037, accent);
      dial(p, 'lens', 0, y, .886, .352);
      break;
    case 'prism':
      curve('prism', body, [[0, y - .98, 0, .058], [0, y - .112, 0, .731],
        [0, y + .241, 0, .653], [0, y + 1.006, 0, .069]], accent, [1, 0, 0], 6);
      for (const s of sides) {
        twig('suspension-' + s, silver, [0, y - .878, 0], [s * .684, y, .262], .072);
        twig('sling-' + s, gold, [s * .684, y, .262], [0, y + .921, 0], .058);
      }
      dial(p, 'gem', 0, y, .732, .254);
      break;
    case 'disc':
      curve('saucer', body, [[0, y - .594, 0, .308], [0, y - .216, 0, .686],
        [0, y, 0, .933], [0, y + .167, 0, .718], [0, y + .31, 0, .477]], silver, [1, 0, 0], 20);
      ring('rim', 'accent', [0, y + .013, 0], .912, undefined, .073, accent);
      oval('dome', dark, [0, y + .29, 0], [.549, .407, .549], 2);
      repeat(7, (i, a) => bead('port-' + i, lamp, [.524 * cos(a), y + .378, .524 * sin(a)], .073, 'eye'));
      break;
    case 'gate':
      ring('outer', 'body', [0, y, 0], .682, front, .241, body);
      ring('inner', 'accent', [0, y, .12], .527, front, .094, silver);
      ring('current', 'eye', [0, y, .189], .821, front, .046, accent);
      oval('star', lamp, [0, y, 0], [.261, .315, .253], 2, 'eye');
      repeat(4, (i, a) => box('brace-' + i, 'body', [.715 * cos(a), y + .715 * sin(a), .08],
        [.419, .217, .527], [0, 0, a], rim));
  }
  repeat(n, (i, a) => {
    const id = 'satellite-' + i;
    const at = (r, z, turn = 0) => [r * sin(a + turn), y + r * cos(a + turn), z];
    const flat = [0, 0, -a];
    switch (frame) {
      case 'rings': {
        const t = PI * i / n, r = 1.054 + i * .107;
        ring(id, 'accent', [0, y, 0], r, [t + .214, .388, 0], .044, i % 2 ? silver : accent);
        bead(id + '-moon', i % 2 ? gold : ivory, [0, y + r * cos(t + .214), r * sin(t + .214)], .121, 'eye');
        break;
      }
      case 'spokes':
        twig(id, silver, at(.428, 0), at(1.262, 0), .16, .054);
        box(id + '-brace', 'body', at(1.137, 0), [.312, .223, .293], flat, body);
        bead(id + '-lamp', accent, at(1.382, 0), .149, 'eye');
        break;
      case 'spiral':
        curve(id, body, [[...at(.39, -.16), .222], [...at(.964, -.3, .43), .152],
          [...at(1.273, -.092, .899), .096], [...at(1.387, .384, 1.22), .036]], accent, axisZ);
        bead(id + '-tip', ivory, at(1.387, .384, 1.22), .103, 'eye');
        break;
      case 'petals':
        curve(id, body, [[...at(.371, -.067), .147, .156], [...at(.997, -.289, .077), .214, .349],
          [...at(1.278, -.029, .15), .164, .237], [...at(1.506, .322, .175), .033, .048]], silver, axisZ, 10);
        curve(id + '-vein', accent, [[...at(.784, -.032, .069), .054],
          [...at(1.223, .123, .147), .069], [...at(1.497, .326, .175), .043]], ivory, axisZ, 6, 'eye');
        break;
      case 'towers': {
        const h = i % 2 ? 1.293 : 1.43;
        box(id, 'body', at(.863, 0), [.544, 1.04, .744], flat, body);
        box(id + '-cornice', 'accent', at(h - .079, 0), [.61, .16, .814], flat, accent);
        twig(id + '-dome', silver, at(h, 0), at(h + .147, 0), .242, .057);
        repeat(3, j => box(id + '-hatch-' + j, 'eye', at(.757 + j * .151, .392), [.25, .067, .059], flat, lamp));
        break;
      }
      case 'panels':
        twig(id, silver, at(.316, 0), at(1.031, 0), .083);
        box(id + '-frame', 'body', at(1.146, .043), [.823, .677, .1], flat, silver);
        for (const s of sides) repeat(3, j => box(id + '-cell-' + s + j, 'body',
          [1.146 * sin(a) + s * .191 * cos(a) + (j - 1) * .195 * sin(a),
            y + 1.146 * cos(a) - s * .191 * sin(a) + (j - 1) * .195 * cos(a), .105],
          [.335, .155, .042], flat, j === 2 ? body : dark));
        break;
      case 'radar': {
        twig(id, rim, at(.471, 0), at(1.204, .084), .076, .143);
        const [x, h] = at(1.204, 0);
        twig(id + '-dish', silver, [x, h, -.046], [x, h, .247], .109, .303);
        dial(p, id + '-signal', x, h, .286, .242);
      }
    }
  });
}

function automaton(p, support, width = .724) {
  const { body, accent, curve, box, oval, bead, twig } = p;
  if (support === 'spring') {
    const coils = [];
    repeat(24, i => coils.push([.287 * sin(i * .871), .259 + i * .043, .287 * cos(i * .871), .085]));
    curve('spring', silver, coils, accent, [0, 1, 0], 6);
    twig('foot', body, [0, .091, 0], [0, .314, 0], .579, .449);
  } else {
    const board = support === 'skateboard', tripod = support === 'tripod';
    const feet = tripod ? [-1, 0, 1] : sides;
    const h = board ? .482 : .274;
    if (board) {
      box('skateboard', 'body', [0, .404, 0], [2.319, .147, .893], front, accent);
      for (const s of sides) for (const t of sides) {
        twig('roller-' + s + t, dark, [s * .762, .246, t * .31], [s * .762, .246, t * .51], .185);
        bead('cap-' + s + t, gold, [s * .762, .246, t * .511], .079);
      }
    }
    for (const s of feet) {
      const x = s * (tripod ? .83 : .46), z = tripod ? (s ? -.247 : .609) : .146;
      const knee = [x, .743, z];
      twig('leg-' + s, rim, [x * .63, 1.31, 0], knee, .15, .133);
      bead('hinge-' + s, silver, knee, .176);
      twig('shin-' + s, body, knee, [x, h, z], .156, .217);
      oval('boot-' + s, body, [x, h, z + .057], [.308, .216, .45]);
      box('sole-' + s, 'accent', [x, h - .085, z + .043], [.558, .129, .798], front, accent);
    }
  }
  for (const s of sides) {
    const name = 'pincer-arm-' + s;
    const hand = [s * 1.223, 1.341 + s * .134, .402];
    curve(name, rim, [[s * width * .73, 1.834, .019, .156], [s * 1.03, 1.819, .114, .151],
      [s * 1.137, 1.544 + s * .128, .238, .134], [...hand, .181]], silver);
    bead(name + '-joint', body, [s * .99, 1.818, .132], .223);
    bead(name + '-palm', accent, hand, .208);
    for (const t of sides) curve(name + '-clip-' + t, body, [
      [...hand, .127], [hand[0] + .189 * t, hand[1] - .168, .554, .102],
      [hand[0] + .137 * t, hand[1] - .33, .668, .053]
    ], ivory, axisZ);
  }
}

function robot(p) {
  const [device, fitting, support] = mechaAssemblies[p.anatomy];
  const { body, accent, bead, box, oval, ring, twig, curve } = p;
  automaton(p, support);
  const round = ['lamp', 'wheel', 'drum', 'fan', 'clock', 'coil'].includes(device);
  const wide = ['keys', 'speaker', 'paper', 'book'].includes(device);
  const w = wide ? 1.934 : 1.526;
  if (round) {
    twig('casing', body, [0, 1.843, -.492], [0, 1.843, .451], .863, .791);
    ring('bevel', 'accent', [0, 1.843, .44], .749, front, .084, accent);
  } else {
    box('housing', 'body', [0, 1.799, -.038], [w, 1.545, .967], front, body);
    box('trim', 'accent', [0, 1.099, -.032], [w + .117, .166, 1.012], front, accent);
    for (const s of sides) repeat(4, i => box('slot-' + s + i, 'body',
      [s * (w / 2), 1.32 + i * .224, -.112], [.052, .097, .469], front, dark));
  }
  box('display', 'body', [0, 2.563, .149], [1.193, .516, .728], front, body);
  panel(p, 0, 2.584, .513, 1.064, .334);
  switch (device) {
    case 'speaker':
    case 'keys':
      for (const s of sides) dial(p, 'woofer-' + s, s * .478, 1.883, .555, .369, device === 'keys' ? 0 : 5);
      repeat(11, i => box('piano-' + i, 'accent', [(i - 5) * .149, 1.354, .536],
        [.128, i % 2 ? .215 : .267, .194], front, device === 'speaker' ? accent : i % 2 ? dark : ivory));
      break;
    case 'gauge':
    case 'clock':
      dial(p, 'dial', 0, 1.765, .537, .563);
      repeat(device === 'clock' ? 12 : 7, (i, t) => {
        const a = device === 'clock' ? t : (i - 3) * .457;
        box('notch-' + i, 'accent', [.419 * sin(a), 1.765 + .419 * cos(a), .59], [.061, .132, .05], [0, 0, -a], gold);
      });
      twig('needle', red, [0, 1.765, .842], [.312, 2.078, .842], .049, .021);
      if (device === 'clock') twig('hour', dark, [0, 1.765, .842], [-.297, 1.909, .842], .065, .045);
      break;
    case 'lens':
    case 'drum':
    case 'fan':
    case 'wheel':
      dial(p, 'drum', 0, 1.772, device === 'lens' ? .786 : .582, .53,
        device === 'fan' ? 4 : device === 'wheel' ? 10 : 0);
      if (device === 'lens') {
        twig('focus', rim, [0, 1.772, .435], [0, 1.772, .682], .575);
        bead('flash', ivory, [.53, 2.214, .479], .113, 'eye');
      }
      if (device === 'drum') ring('hatch', 'body', [0, 1.772, .597], .393, front, .061, silver);
      break;
    case 'coil':
    case 'lamp':
      oval('bulb', accent, [0, 1.792, .438], [.484, .547, .421], 2, 'eye');
      repeat(device === 'lamp' ? 2 : 5, i => ring('filament-' + i, 'body', [0, 1.487 + i * (device === 'lamp' ? .589 : .148), .381],
        .497, undefined, .049, silver));
      break;
    case 'paper':
    case 'book':
      box('binding', 'body', [0, 1.841, .481], [1.633, .887, .221], front, dark);
      for (const s of sides) {
        const tilt = device === 'book' ? s * .152 : 0;
        box('page-' + s, 'accent', [s * .39, 1.841, .627], [.769, .774, .133], [0, tilt, 0], ivory);
        repeat(4, i => box('line-' + i + s, 'body', [s * .39, 1.621 + i * .148, .707], [.519, .034, .032], [0, tilt, 0], i ? rim : body));
      }
      if (device === 'paper') box('feed', 'accent', [0, 2.572, -.281], [1.493, .97, .071], [-.37, 0, 0], ivory);
      break;
    case 'socket':
    case 'dial':
      dial(p, 'plug', 0, 1.773, .554, .536, device === 'socket' ? 0 : 9);
      if (device === 'socket') for (const s of sides) box('port-' + s, 'body', [s * .15, 1.786, .836], [.09, .258, .121], front, dark);
      break;
    case 'tablet':
    case 'panel':
    case 'screen':
    case 'slot': {
      const tv = device === 'screen', slot = device === 'slot';
      box('screen', 'body', [0, 1.964, .466], [1.228, tv ? .727 : .452, .113], front, dark);
      repeat(slot ? 3 : 6, i => {
        if (slot) bead('fruit-' + i, [gold, red, lamp][i], [(i - 1) * .359, 1.958, .574], .158, 'eye');
        else box('bar-' + i, 'eye', [(i - 2.5) * .159, 1.948, .542], [.108, (.169 + .124 * sin(i * 3.733)) * (tv ? 1.869 : 1), .039], front, accent);
      });
      const rows = tv ? 1 : 2, columns = device === 'tablet' ? 4 : 3;
      repeat(rows * columns, i => box('key-' + i, 'accent', [(i % columns - (columns - 1) / 2) * .321,
        1.343 + Math.floor(i / columns) * .203, .497], [.263, .145, .16], front, i ? silver : red));
    }
  }
  switch (fitting) {
    case 'cable':
    case 'hose':
      curve('flex', rim, [[.581, 1.4, -.159, .127], [1.327, 1.913, -.199, .118],
        [1.287, 2.731, -.261, .098], [.723, 3.129, -.171, .084], [.426, 2.673, -.144, .135]], silver, axisZ);
      if (fitting === 'hose') {
        twig('nozzle', accent, [1.307, 2.631, -.236], [1.279, 2.353, .301], .146, .268);
        twig('nozzle-end', dark, [1.279, 2.353, .301], [1.276, 2.318, .358], .211);
      }
      break;
    case 'plug':
      for (const s of sides) box('pin-' + s, 'accent', [s * .259, 3.032, .037], [.137, .522, .171], front, silver);
      box('cap', 'body', [0, 2.846, 0], [.881, .11, .45], front, accent);
      break;
    case 'pencil':
      twig('paint', gold, [-.928, 2.518, -.289], [.803, 3.221, -.289], .119);
      twig('wood', ivory, [.803, 3.221, -.289], [1.146, 3.352, -.289], .125, .017);
      bead('point', dark, [1.139, 3.352, -.289], .044);
      twig('rubber', red, [-.921, 2.523, -.289], [-1.149, 2.43, -.289], .131);
      break;
    default:
      roof(p, fitting, 2.793, .091);
  }
}

function clockwork(p) {
  const [shape, teeth, trim] = mechaAssemblies[p.anatomy];
  const { box, body, accent, ring, bead, oval, twig, curve } = p;
  automaton(p, 'feet');
  if (shape === 'box') box('housing', 'body', [0, 1.817, 0], [1.716, 1.481, 1.132], front, body);
  else if (shape === 'ring') ring('rim', 'body', [0, 1.849, 0], .656, front, .282, body);
  else oval('housing', body, [0, 1.878, 0], [.929, .817, .636], 2);
  if (shape === 'twin' || shape === 'triple') {
    for (const s of sides) dial(p, 'cog-' + s, s * .439, 1.738 + s * .11, .655, .398, teeth);
    if (shape === 'triple') dial(p, 'idler', 0, 1.228, .766, .265, 6);
  } else dial(p, 'escapement', 0, 1.739, shape === 'ring' ? .36 : .701, .604, teeth);
  oval('head', body, [0, 2.597, .121], [.657, .463, .543]);
  panel(p, 0, 2.589, .617, 1.046, .373);
  switch (trim) {
    case 'cross':
      for (const s of sides) box('key-' + s, 'accent', [0, 3.174, .001], [.14, .798, .249], [0, 0, .787 * s], gold);
      bead('stud', silver, [0, 3.174, .123], .154);
      break;
    case 'anchor':
      twig('shank', silver, [0, 2.986, -.083], [0, 3.572, -.083], .074);
      ring('loop', 'accent', [0, 3.584, -.083], .14, front, .052, gold);
      curve('arch', rim, [[-.641, 3.551, -.083, .047], [0, 3.198, -.083, .078], [.641, 3.551, -.083, .047]], silver, axisZ);
      break;
    case 'antenna':
      for (const s of sides) {
        twig('stem-' + s, silver, [s * .231, 2.889, .045], [s * .673, 3.39, .045], .044);
        bead('sensor-' + s, accent, [s * .673, 3.39, .045], .139, 'eye');
      }
      break;
    default:
      roof(p, trim, 2.938, .05);
  }
}

// The leg lengths and joint positions follow the shoulder and pelvis heights.
// The face projects beyond the chest toward the player, with the rump and
// tail visible from the high board camera.
function beasts(p) {
  const [form, head, coat] = mechaAssemblies[p.anatomy];
  const { body, accent, bead, oval, twig, curve, ring, box } = p;
  const [chest, width, headY, step] = {
    low: [1.042, .741, 1.589, .28], bunny: [1.226, .592, 2.084, .29],
    heavy: [1.521, .846, 2.056, .321], tall: [1.736, .563, 2.551, .211],
    hound: [1.447, .594, 2.077, .251], feline: [1.337, .666, 1.963, .283]
  }[form];
  const small = form === 'low' || form === 'bunny';
  const long = form === 'tall', stout = form === 'heavy';
  const muzzle = head === 'trunk' ? 1.13 : long || form === 'hound' ? 1.301 : 1.187;
  const xFace = long ? .453 : stout ? .736 : .57;
  curve('fuselage', body, [[0, chest, -1.101, width * .51, .352],
    [0, chest + .035, -.578, width, width * .93], [0, chest, .082, width * .87, width],
    [0, chest + .079, .444, width, width * 1.089], [0, chest + .098, .721, width * .488, .36]],
  silver, [1, 0, 0], 16);
  twig('neck', body, [0, chest, .236], [0, headY, .685], width * .684, xFace * .762);
  oval('skull', body, [0, headY, .721], [xFace, .531, .491], 2);
  oval('chin', silver, [0, headY - .188, muzzle - .108], [xFace * .648, .241, .251]);
  oval('nose', dark, [0, headY - .127, muzzle + .113], [.146, .086, .073]);
  for (const s of sides) {
    for (const t of sides) {
      const key = 'limb-' + s + '-' + t;
      const x = s * width * .789;
      const h = chest + (t < 0 ? .061 : -.027);
      const knee = [x * 1.263, h * .59, .423 * t + s * .116];
      const pad = [x * 1.298, .271, .732 * t + .083 * s];
      twig(key, rim, [x, h, .486 * t], knee, step * 1.21, step * .842);
      bead(key + '-cuff', silver, knee, step * .986);
      twig(key + '-shin', body, knee, pad, step * .713, step * .874);
      oval(key + '-pad', dark, [pad[0], .224, pad[2] + .083], [step * 1.167, .173, step * 1.3], 0);
      if (t > 0) {
        for (const d of sides) box(key + '-toe-' + d, 'accent',
          [pad[0] + d * step * .412, .195, pad[2] + step * 1.293], [step * .582, .168, .196], front, silver);
      }
      twig(key + '-coupler', accent, [x, h, .5 * t], [x * 1.356, h, .5 * t], step * 1.446, step * 1.134);
      bead(key + '-stud', rim, [x * 1.356, h, .5 * t], .115);
    }
    const eyeX = xFace * .521 * s;
    oval('socket-' + s, dark, [eyeX, headY + .061, 1.125], [.164, .141, .082]);
    oval('iris-' + s, lamp, [eyeX, headY + .052, 1.192], [.082, .092, .043], 1, 'eye');
    box('brow-' + s, 'accent', [eyeX, headY + .201, 1.146], [.321, .078, .081], [0, 0, s * .261], accent);
    const ear = 'ear-' + s;
    const base = [s * xFace * .634, headY + .314, .647];
    switch (head) {
      case 'trunk':
      case 'tusks':
        oval(ear, body, [s * .708, headY + .094, .515], [.467, .546, .184]);
        oval(ear + '-inner', accent, [s * .852, headY + .084, .674], [.238, .331, .066]);
        curve('tusk-' + s, ivory, [[s * .309, headY - .183, 1.028, .116], [s * .524, headY - .359, 1.232, .124],
          [s * .708, headY - .256, 1.377, .093], [s * .713, headY + .046, 1.412, .026]], gold, axisZ);
        break;
      case 'curved':
        curve(ear, dark, [[...base, .229], [s * .867, headY + .227, .723, .175],
          [s * 1.234, headY + .357, .816, .131], [s * 1.292, headY + .746, .782, .021]], ivory, axisZ);
        break;
      case 'horns':
      case 'branching':
        curve(ear, accent, [[...base, .126], [s * .622, headY + .632, .583, .104],
          [s * .537, headY + .939, .286, .069], [s * .639, headY + 1.174, .164, .014]], ivory);
        if (head === 'branching') repeat(2, i => twig(ear + '-branch-' + i, gold,
          [s * .582, headY + .511 + .321 * i, .589 - i * .234], [s * (1.053 - .169 * i), headY + .764 + i * .346, .377 - .217 * i], .091, .021));
        break;
      case 'puppy':
      case 'folded':
        curve(ear, body, [[...base, .217, .128], [s * .664, headY + .113, .614, .189, .164],
          [s * .852, headY - .296, .753, .226, .157], [s * .89, headY - .574, .692, .107, .062]], accent, axisZ);
        if (head === 'folded') bead(ear + '-bell', gold, [s * .891, headY - .603, .692], .127);
        break;
      case 'round':
        oval(ear, body, base, [.243, .269, .191]);
        oval(ear + '-pad', accent, [base[0], base[1], .823], [.156, .17, .068]);
        break;
      case 'flat':
        twig(ear, rim, [s * .395, headY, .621], [s * .697, headY, .621], .239);
        bead(ear + '-cap', accent, [s * .691, headY, .621], .135);
        break;
      default: {
        const [spread, length] = {
          long: [.611, 1.38], fox: [1.143, 1.033], wolf: [.748, .989],
          horse: [.513, .726], cat: [.677, .77], horn: [.402, .647]
        }[head];
        const peak = [spread * s, headY + length, .284];
        const mid = [s * (spread * .531 + .203), headY + length * .671, .554];
        curve(ear, body, [[...base, .247, .166], [...mid, .201, .162], [...peak, .047, .022]], accent);
        twig(ear + '-lining', silver, [mid[0], mid[1], .714], [peak[0], peak[1] - .048, .361], .099, .014);
      }
    }
    if (coat === 'plates' || coat === 'stripes' || coat === 'spots') {
      repeat(5, i => {
        const key = 'flank-' + s + '-' + i;
        const z = -.923 + .31 * i;
        if (coat === 'spots') bead(key, accent, [s * width * .843, chest + .288 + i % 2 * .187, z], .143);
        else box(key, 'body', [s * width * .671, chest + width * .658, z],
          [width * 1.09, coat === 'plates' ? .264 : .115, coat === 'plates' ? .289 : .144],
          [.167, 0, -s * .712], coat === 'plates' ? (i % 2 ? silver : body) : dark);
      });
    }
  }
  if (head === 'horn') twig('horn', gold, [0, headY + .268, .976], [0, headY + 1.056, 1.23], .132, .021);
  if (head === 'trunk') curve('trunk', body, [[0, headY - .101, 1.172, .192], [0, 1.468, 1.296, .168],
    [0, .999, 1.336, .141], [.396, .87, 1.335, .109], [.535, 1.132, 1.32, .127]], silver, axisZ);
  if (form === 'bunny') bead('puff', ivory, [0, chest, -1.118], .309);
  else curve('tail', body, [[0, chest + .061, -.856, .121], [.47, chest + .151, -1.154, .104],
    [.919, chest + .533, -1.164, .099], [1.08, chest + .911, -.912, small ? .123 : .201],
    [.813, chest + 1.172, -.68, .048]], accent, axisZ);
  switch (coat) {
    case 'mane':
      repeat(11, (i, a) => twig('mane-' + i, accent, [.402 * sin(a), headY + .417 * cos(a), .491],
        [1.012 * sin(a), headY + .946 * cos(a), .336], .296, .019));
      break;
    case 'halo':
      ring('aurora', 'accent', [0, headY, .219], 1.081, front, .058, accent);
      repeat(8, (i, a) => bead('lumen-' + i, gold, [1.081 * cos(a), headY + 1.081 * sin(a), .22], .088, 'eye'));
      break;
    case 'gear':
      dial(p, 'badge', 0, headY - .581, .874, .27, 8);
      break;
    case 'shell':
      oval('carapace', body, [0, chest + .32, -.372], [1.013, .84, .971], 2);
      ring('carapace-rim', 'accent', [0, chest + .261, -.372], .977, undefined, .093, accent);
      repeat(6, (i, a) => bead('scale-' + i, silver, [.66 * sin(a), chest + .867, -.372 + .632 * cos(a)], .184));
      break;
    case 'quills':
    case 'flame':
    case 'fans':
      for (const s of sides) repeat(coat === 'quills' ? 7 : 4, i => {
        const z = .287 - i * .181;
        const up = coat === 'flame' ? 1.573 : coat === 'fans' ? 1.122 : .715;
        const x = coat === 'fans' ? 1.421 - i * .18 : 1.37 - i * .106;
        curve('wing-' + s + '-plume-' + i, i % 2 ? accent : body, [
          [s * .358, chest + .167, z, .159], [s * .846, chest + up * .515, z - .261, .173],
          [s * x, chest + up + i * .078, z - .497, .019]
        ], coat === 'flame' ? gold : ivory, axisZ);
      });
      break;
    case 'fins':
      roof(p, 'feathers', chest + .215, -.24);
  }
}

export const mechaBuilders = {
  'mecha8-beasts': beasts,
  'mecha8-road': road,
  'mecha8-rail': rail,
  'mecha8-works': works,
  'mecha8-flight': flight,
  'mecha8-orbit': orbit,
  'mecha8-robot': robot,
  'mecha8-clockwork': clockwork
};
