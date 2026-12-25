// Marine life and prehistoric animals. Keep each silhouette inside a 2.25
// unit duel column after scaling. The same lofts are used in both stances.
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const cream = '#fff3ce';
const ink = '#202941', ice = '#e7f9ff', brass = '#ffc56c', rose = '#f78488', steel = '#899bb3';
const repeat = (n, add) => { for (let i = 0; i < n; i++) add(i, 2 * PI * i / n); };

function crown({ twig, bead }, y, radius, z, n = 7) {
  twig('diadem', brass, [0, y - .015, z], [0, y + .148, z], radius, radius * 1.16, 'accent');
  repeat(n, (i, a) => {
    const x = radius * sin(a), d = radius * cos(a);
    twig('peak-' + i, brass, [x, y + .12, z + d], [x * 1.36, y + .386, z + d * 1.36], .092, .021, 'accent');
    bead('ruby-' + i, rose, [x * 1.36, y + .386, z + d * 1.36], .051);
  });
}

function key({ twig, ring }, y, z) {
  twig('spring', steel, [0, y, z], [0, y + .54, z], .056, .05, 'accent');
  for (const s of sides) ring('spring-key-' + s, 'accent', [s * .14, y + .55, z], .143, [0, 0, 0], .048, brass);
}

function reef(p) {
  const { anatomy: k, body, accent, eyes, oval, curve, bead, plume, sculpt, twig, ring } = p;
  const tall = ['burrfish', 'ocean-sunfish', 'leaf-fish', 'butterfly-fish'].includes(k);
  const heavy = k === 'drum' || k === 'megalodon', pair = k === 'conjoined';
  const slim = ['sardine', 'spear', 'tripod'].includes(k);
  const w = heavy ? .79 : slim ? .35 : tall ? .47 : .556;
  const h = tall ? .864 : heavy ? .78 : slim ? .37 : .524;
  const y = k === 'tripod' ? 1.94 : 1.683;
  const z = k === 'spear' ? .237 : tall ? .428 : .581;
  sculpt('caudal-peduncle', [[.96, y + .28, -1.01, .098, .146], [.55, y + .047, -.97, .227, .251],
    [.016, y, -.49, .736 * w, .849 * h], [0, y, .054, w, h], [0, y, z + .069, .901 * w, .894 * h],
    [0, y + .064, z + .526, .34 * w, .247 * h]], body,
  { radial: 16, steps: 16, tip: accent, ventral: ice, ventralAxis: [0, -1, 0] });
  for (const s of sides) {
    const d = .76 + s * .101;
    plume('tail-' + s, [.761, y + .183, -.962], [1.054, y + .28 + .37 * s, -1.096],
      [1.47, y + .28 + d * s, -1.245], tall ? .227 : .136, body, accent);
    const large = k === (s < 0 ? 'larboard' : 'starboard');
    const n = large ? 5 : k === 'osprey-shark' ? 6 : k === 'butterfly-fish' ? 3 : 1;
    repeat(n, i => {
      const height = n > 1 ? .851 - i * .337 : tall ? .492 : -.39;
      plume('wing-' + s + '-fin-' + i, [s * w * .69, y, .137], [s * (w + .371), y + height * .42, .041],
        [s * (n > 1 ? 1.471 - .055 * i : 1.19), y + height, -.226 * i - .293], n > 1 ? .159 : .208, body, accent);
    });
    if (k === 'diode' || k === 'turbine') {
      const j = 'wing-' + s + '-rotor';
      twig(j, body, [s * .89, y - .12, -.642], [s * .89, y - .12, .37], .194, .265, 'accent');
      ring(j + '-rim', 'eye', [s * .89, y - .12, .385], .187, [0, 0, 0], .033, accent);
      if (k === 'turbine') repeat(5, (i, a) => twig(j + '-fan-' + i, steel, [s * .89, y - .12, .393],
        [s * .89 + .166 * sin(a), y - .12 + .166 * cos(a), .393], .015, .053));
    }
    if (k === 'tripod') curve('leg-' + s, body, [[s * .18, y, .149, .075], [s * .824, 1.098, .112, .06],
      [s * 1.113, .176, .677, .034]], accent);
    if (k === 'whiskers' || k === 'leopard') {
      twig('ear-' + s, body, [s * .319, y + .317, .291], [s * .511, y + .836, .25], .207, .011);
      repeat(3, i => curve('whisker-' + s + '-' + i, ice, [[s * .182, y, .97, .021],
        [s * .773, y + .176 - i * .146, 1.06, .017], [s * 1.153, y + .352 - i * .286, .897, .011]]));
    }
    if (k === 'leopard' || k === 'deep-shark') repeat(4, i =>
      bead('flank-' + s + '-' + i, accent, [s * (.421 + .079 * (i % 2)), y + .267 - i % 2 * .167, .41 - .208 * i], .075, k === 'leopard' ? 'body' : 'eye'));
    if (k === 'abyss') curve('tendril-' + s, body, [[s * .216, y - .101, .973, .038],
      [s * .476, y - .41, 1.124, .033], [s * .716, y - .863, .913, .067]], accent);
  }
  if (pair) {
    for (const s of sides) {
      oval('twin-jaw-' + s, body, [s * .39, y, .628], [.398, .436, .582], 2);
      repeat(2, i => bead('twin-eye-' + s + '-' + i, brass, [s * .39 + (i - .5) * .394, y + .092, 1.111], .073, 'eye'));
      oval('mouth-' + s, ink, [s * .39, y - .135, 1.132], [.216, .089, .061]);
    }
  } else {
    const cx = w * .478, size = slim ? .086 : k === 'stargazer' ? .219 : .125;
    eyes(cx, y + .13 * h, z + .401, size, k === 'midnight-shark' ? rose : brass);
    const count = k === 'megalodon' ? 11 : k === 'midnight-shark' ? 9 : slim || tall || k === 'sawfish' ? 0 : 5;
    if (count) {
      oval('mouth', ink, [0, y - .161, z + .432], [w * .631, .129, .101]);
      repeat(count, i => {
        const x = (i / (count - 1) - .5) * w;
        const depth = z + .433 + .094 * Math.sqrt(1 - (x / (.631 * w)) ** 2);
        twig('tooth-' + i, ice, [x, y - .113, depth], [x, y - .221, depth + .019], count > 5 ? .039 : .058, .006);
      });
    }
    if (k === 'sabre-fin') for (const s of sides) twig('fang-' + s, ice,
      [s * .31, y - .05, 1.032], [s * .346, y - .664, 1.282], .111, .009);
  }
  const top = y + h * .831;
  if (k === 'regal') crown(p, top, .316, .301);
  else if (k === 'clock-shark') key(p, top, .086);
  else if (k === 'stargazer' || k === 'deep-shark') {
    curve('dorsal-lure', body, [[0, top, 0, .054], [0, top + .699, .463, .038], [0, top + .494, .984, .046]]);
    bead('beacon', accent, [0, top + .476, 1], k === 'stargazer' ? .223 : .116, 'eye');
  } else if (k === 'sawfish') {
    const shaft = y + .493;
    twig('disc', accent, [0, shaft, -.173], [0, shaft, -.023], .514);
    repeat(13, (i, a) => twig('disc-tip-' + i, steel, [.472 * sin(a), shaft + .472 * cos(a), -.116],
      [.694 * sin(a + .148), shaft + .694 * cos(a + .148), -.116], .126, .009));
    ring('bearing', 'accent', [0, shaft, -.009], .228, [0, 0, 0], .053, body);
  } else if (k === 'spear') {
    twig('rostrum', body, [0, y - .039, .659], [0, y - .254, 1.58], .123, .008);
  } else if (k === 'burrfish') {
    repeat(17, (i, a) => twig('spine-' + i, accent, [.389 * cos(a), y + .654 * sin(a), .145],
      [.81 * cos(a), y + 1.182 * sin(a), .257], .087, .011));
  } else if (k === 'leaf-fish' || k === 'flying-carp') {
    for (const s of sides) repeat(5, i => plume('streamer-' + s + '-' + i, [0, y, .445 - .173 * i],
      [s * (.25 + i * .115), top - .21 + i * .081, .49 - .153 * i], [s * (.414 + i * .191), top + (k === 'leaf-fish' ? .648 : .34), .384 - .238 * i], .151, body, accent));
  } else if (k === 'shell-shark' || k === 'scrap') {
    repeat(k === 'scrap' ? 5 : 3, i => {
      const z = .478 - .21 * i;
      curve('plate-' + i, accent, [[-.596, y, z, .091, .13], [0, y + .586, z, .134, .137],
        [.596, y, z, .091, .13]], steel, [0, 0, 1], 8, 'accent');
      if (k === 'scrap') twig('rivet-' + i, body, [0, top, z], [.25 * sin(i), top + .479, z - .172], .132, .072);
    });
  } else plume('dorsal', [0, top - .284, .239], [0, top + .23, -.184], [.073, top + (slim ? .429 : .728), -.546], .23, body, accent);
  if (k === 'tripod') twig('prop', body, [.61, y, -.961], [.778, .169, -1.36], .103, .022);
}

function surf({ anatomy: k, body, accent, eyes, oval, bead, plume, sculpt, twig, ring, curve, box }) {
  const orca = k === 'air-orca' || k === 'blackfish';
  const dolphin = k.includes('dolphin') || k === 'porpoise' || k === 'pup';
  const castle = { citadel: 3, fortress: 4, ramparts: 6, blackfish: 2 }[k];
  const y = castle ? 1.392 : 1.674;
  const r = dolphin ? .492 : orca ? .644 : .736;
  sculpt('fluke-stock', [[.721, y + .741, -1.036, .189, .109], [.476, y + .195, -.917, .279, .196],
    [0, y - .063, -.289, .732 * r, .617 * r], [0, y, .126, r, .897 * r],
    [0, y + .068, .523, r * .996, r], [0, y + .064, .976, r * .704, r * .751],
    [0, y + .05, 1.143, r * .294, .139]], body, { steps: 17, radial: 18, ventral: ice, ventralAxis: [0, -1, 0] });
  eyes(r * .645, y + .146, .973, dolphin ? .104 : .128);
  oval('rostrum', accent, [0, y - .107, 1.034], dolphin ? [.241, .133, .452] : [.497, .156, .219]);
  for (const s of sides) {
    plume('fluke-' + s, [.721, y + .73, -1.033], [.663 + .402 * s, y + .927, -1.28],
      [.62 + .855 * s, y + 1.148, -1.268], .238, body, accent);
    const lift = k === 'air-orca' ? .921 : k === 'porpoise' ? -.797 : -.394;
    plume('wing-' + s + '-flipper', [s * .21, y, .149], [s * .971, y + .282 * lift, -.054],
      [s * (dolphin ? 1.25 : 1.531), y + lift, -.531], dolphin ? .145 : .226, body, accent);
    if (orca) oval('patch-' + s, ice, [s * .513, y + .27, .729], [.103, .106, .207]);
    if (k === 'toy-dolphin') {
      oval('bow-' + s, rose, [s * .185, y + .527, .316], [.239, .162, .175]);
      repeat(5, i => twig('thread-' + s + '-' + i, ink, [s * .444, y + .06, .555 - i * .132],
        [s * .46, y + .147, .473 - i * .132], .016));
    }
  }
  if (castle) {
    box('bastion', 'accent', [0, y + .623, .104], [1, .29, .998], undefined, steel);
    repeat(castle, (i, a) => {
      const x = .424 * cos(a), z = .423 * sin(a) + .104, h = (i % 2) * .163;
      twig('tower-' + i, body, [x, y + .642, z], [x, y + 1.075 + h, z], .184);
      twig('roof-' + i, accent, [x, y + 1.063 + h, z], [x, y + 1.391 + h, z], .223, .009, 'accent');
      bead('light-' + i, brass, [x, y + .962 + h, z + .181], .044, 'eye');
    });
    if (k === 'ramparts') {
      twig('spire', body, [0, y + .638, .092], [0, y + 1.89, .092], .241, .016);
      ring('signal', 'eye', [0, y + 1.569, .092], .314, undefined, .033, brass);
    }
  } else if (k === 'skipper') {
    twig('hat', ink, [0, y + .645, .418], [0, y + 1.09, .418], .386, .434);
    oval('brim', accent, [0, y + .645, .418], [.611, .07, .53]);
  } else if (k === 'pup') {
    repeat(5, i => plume('husk-' + i, [0, .984, 0], [i * .34 - .68, 1.426, .393],
      [i * .406 - .812, 2.201 - i % 2 * .436, .151], .227, accent, ice));
  } else if (k === 'monoceros' || k === 'narwhal') {
    curve('tusk', accent, [[0, y + .41, .745, .157], [0, y + .891, 1.085, .094], [0, y + 1.48, 1.459, .009]], ice);
    repeat(k === 'monoceros' ? 5 : 2, i => ring('band-' + i, 'accent', [0, y + .613 + i * .132, .873 + i * .085],
      .132 - i * .018, [2.13, 0, 0], .021, brass));
    if (k === 'monoceros') ring('nimbus', 'eye', [0, y + 1.25, .141], .689, undefined, .036, accent);
  } else if (k === 'spiral-dolphin') {
    repeat(3, i => ring('vortex-' + i, 'eye', [0, y - .234 + .338 * i, .046], .886 + .122 * i, [1.842, .304, 0], .024, accent));
  } else if (k === 'moon-whale' || k === 'moon-dolphin') {
    repeat(dolphin ? 3 : 6, (i, a) => {
      curve('spray-' + i, accent, [[0, y + .293, .281, .049], [.287 * sin(a), y + 1.194, .286 + .191 * cos(a), .033],
        [.722 * sin(a), y + .884, .286 + .58 * cos(a), .014]], ice);
      bead('drop-' + i, ice, [.811 * sin(a), y + .836, .286 + .65 * cos(a)], .05, 'eye');
    });
  } else plume('dorsal', [0, y, .046], [0, y + .675, -.185], [0, y + 1.234, -.707], .241, body, accent);
}

function tentacles({ anatomy: k, body, accent, eyes, oval, bead, twig, curve, plume, ring }) {
  const bell = { medusa: 9, polyeye: 12, 'volt-nettle': 7, nettle: 11, 'moon-jelly': 8, ephyra: 6 }[k];
  const squid = k === 'squid' || k === 'fiend-squid';
  const r = k === 'ephyra' ? .506 : bell ? .891 : squid ? .549 : .689;
  const y = bell ? 2.233 : 1.897;
  if (bell) {
    curve('bell', body, [[0, y - .132, 0, r], [0, y + .186, 0, r * .951],
      [0, y + .508, 0, r * .617], [0, y + .617, 0, .202]], accent, [1, 0, 0], 22);
    oval('heart', accent, [0, y - .067, 0], [.63 * r, .39, .63 * r], 2);
    ring('rim', 'eye', [0, y - .112, 0], r, undefined, .031, accent);
  } else {
    oval('mantle', body, [0, y + .178, 0], [r, squid ? 1.024 : .752, r], 2);
    oval('siphon', accent, [0, y - .225, r], [.156, .149, .126]);
    bead('mouth', ink, [0, y - .217, r + .095], .09);
  }
  const count = bell || (squid ? 10 : 8);
  repeat(count, (i, a) => {
    const d = bell ? (i % 2 ? 1.169 : .899) : k === 'plush' ? 1.112 : 1.423;
    const s = Math.sin(a) < 0 ? -1 : 1, id = 'pincer-arm-' + s + '-' + i;
    const at = (radius, drop, turn) => [sin(a + turn) * radius, y - drop, cos(a + turn) * radius];
    const lift = i % 2 ? .24 : .026, tip = bell ? 1.92 - lift : .925 + lift;
    const width = bell ? .081 : .171, bend = k === 'shock' ? .482 : .229;
    curve(id, body, [[...at(r * .664, .037, 0), width], [...at(r * .916, .74, bend), width * 1.116],
      [...at(d * .832, 1.293, .064), width * .811], [...at(d, tip, -.165), squid && i % 5 === 0 ? .136 : .036]], accent);
    if (!bell) repeat(3, j => bead(id + '-cup-' + j, accent,
      at(d * (.809 + j * .06), 1.239 + (tip - 1.293) * j * .24, .019 - j * .066), .068));
    if (k === 'polyeye' || k === 'moon-jelly') {
      bead('ocellus-' + i, accent, at(r, -.031, 0), .105, 'eye');
      bead('iris-' + i, ink, at(r + .071, -.031, 0), .056);
    }
    if (k === 'volt-nettle' || k === 'hot-octopus') plume('flare-' + i, at(r * .54, -.145, 0),
      at(r, -.519, -.043), at(1.349, -.859, .153), .138, body, accent, 'accent');
  });
  if (k !== 'polyeye') eyes(r * .42, y + .153, r * .859, bell ? .103 : .149, k === 'skull' ? rose : brass);
  for (const s of sides) {
    if (squid || k === 'fin-octopus') plume('flap-' + s, [s * .198, y + .16, 0], [s * .626, y + .573, -.196],
      [s * (squid ? .302 : 1.219), y + 1.091, -.341], .261, body, accent);
    if (k === 'horned' || k === 'fiend-squid') curve('horn-' + s, accent, [[s * .26, y + .563, 0, .147],
      [s * .744, y + .854, -.064, .103], [s * .653, y + 1.231, -.146, .017]]);
    if (k === 'plush') oval('ear-' + s, ice, [s * .476, y + .818, -.107], [.279, .234, .174]);
    if (k === 'stinger-octopus') twig('spike-' + s, accent, [s * .25, y + .538, .138], [s * .526, y + 1.312, .35], .168, .011);
    if (k === 'skull') {
      oval('bone-' + s, accent, [s * .293, y + .346, .462], [.343, .42, .161]);
      repeat(3, i => twig('tooth-' + s + '-' + i, ice, [s * (.074 + i * .131), y + .126, .641],
        [s * (.074 + i * .131), y - .179, .703], .061));
    }
  }
}

function shell({ curve }, y, z, r, body, stripe, turns = 2) {
  const rows = [];
  repeat(19, i => {
    const a = i / 18 * PI * 2 * turns;
    const reach = (1 - i / 19) * r;
    rows.push([sin(a) * reach, y + cos(a) * reach, z + i * .018, .119 * (1 - i / 22)]);
  });
  curve('whorl', body, rows, stripe, [0, 0, 1]);
}

function tidal(p) {
  const { anatomy: k, body, accent, eyes, oval, bead, twig, curve, plume, ring } = p;
  if (['sand-star', 'shield-star', 'stellar', 'comet'].includes(k)) {
    const broad = k === 'sand-star', y = 1.831;
    const tilt = k === 'comet' ? -.246 : k === 'stellar' ? .184 : 0;
    oval('disc', body, [0, y, 0], [.62, .618, .328], 2);
    repeat(5, (i, a) => {
      const at = (r, z) => [r * sin(a + tilt), y + r * cos(a + tilt), z];
      const arm = k === 'shield-star' ? 1.266 : 1.424;
      curve('arm-' + i, body, [[...at(.332, 0), broad ? .429 : .369, .256], [...at(.741, .058), .272, .196],
        [...at(arm, -.118), .045, .035]], accent, [cos(a), -sin(a), 0], 10);
      if (k === 'shield-star') {
        twig('plate-' + i, accent, at(.363, .166), at(1.131, .103), .181, .129, 'accent');
        bead('stud-' + i, brass, at(.904, .297), .065);
      } else repeat(broad ? 4 : 2, j => bead('nodule-' + i + '-' + j, accent, at(.724 + .107 * j, .246 - .023 * j), .064));
    });
    if (k === 'comet') repeat(3, i => plume('stream-' + i, [0, y, -.138], [.138 * i, .912, -.371],
      [.723 + .288 * i, .269, -.793], .206, body, accent));
    if (k === 'stellar') ring('halo', 'eye', [0, y, 0], .923, [0, 0, 0], .022, accent);
    eyes(.184, y + .03, .299, .103, ice);
    p.grin(.127, y - .104, .316);
    return;
  }
  if (k === 'oyster' || k === 'scallop' || k === 'barnacle') {
    if (k === 'barnacle') {
      twig('cup', body, [0, .317, .012], [0, 1.479, .012], .643, .489);
      ring('lip', 'accent', [0, 1.446, .012], .489, undefined, .057, accent);
      repeat(6, i => twig('spire-' + i, i % 2 ? accent : ice,
        [0, 1.436 + i * .268, 0], [0, 1.728 + i * .268, 0], .513 - i * .079, .408 - i * .078 + .028));
      eyes(.227, 1.112, .491);
    } else {
      const pe = k === 'oyster', n = pe ? 9 : 7;
      for (const s of sides) repeat(n, i => {
        const a = (i / (n - 1) - .5) * 2.418;
        const x = sin(a), r = cos(a);
        curve('valve-' + s + '-' + i, body, [[0, 1.363, -.767, .063], [.729 * x, 1.377 + s * .497, -.326 + .516 * r, .27],
          [1.246 * x, 1.38 + s * (.917 * r + .245), .263 + .437 * r, .119]], accent);
      });
      oval('pearl', pe ? ice : steel, [0, 1.471, .409], [.552, .548, .516], 2, 'accent');
      if (!pe) twig('point', steel, [0, 1.469, .684], [0, 1.611, 1.495], .223, .024);
      eyes(.216, 1.653, .844, .091);
    }
    return;
  }
  if (k.endsWith('-snail')) {
    oval('mantle', body, [0, 1.747, -.176], [.838, .824, .608], 2);
    shell(p, 1.72, .383, .738, accent, brass, k === 'psychic-snail' ? 3 : 1.75);
    curve('foot', body, [[-1.283, .371, .175, .057], [-.63, .512, .04, .346],
      [.726, .595, .04, .369], [1.03, 1.372, .473, .233]], accent);
    for (const s of sides) {
      const x = 1.029 + s * .286;
      twig('stalk-' + s, body, [1.049, 1.327, .422], [x, 1.893, .768], .07, .037);
      bead('socket-' + s, ice, [x, 1.913, .751], .143);
      bead('pupil-' + s, ink, [x, 1.913, .866], .069);
    }
    if (k === 'clock-snail') key(p, 2.452, -.121);
    if (k === 'psychic-snail') repeat(3, i => ring('aura-' + i, 'eye', [0, 2.53 + i * .176, -.104], .679 - i * .168, undefined, .025, accent));
    if (k === 'iron-snail') repeat(12, (i, a) => bead('rivet-' + i, steel, [.804 * sin(a), 1.726 + .804 * cos(a), .019], .116));
    return;
  }
  const prawn = k === 'prawn', long = k === 'lobster' || prawn;
  oval('cephalothorax', body, [0, 1.357, .044], long ? [.481, .641, .697] : [.801, .492, .618], 2);
  if (long) {
    repeat(6, i => {
      const a = 2.69 * i / 5, r = .381 - i * .029;
      oval('abdomen-' + i, i % 2 ? body : accent, [sin(a) * .593, 1.551 + .761 * (1 - cos(a)), -.458 - .584 * sin(a)], [r, r, r]);
    });
    for (const s of sides) plume('fluke-' + s, [.29, 2.832, -.781], [s * .395, 3.121, -.655],
      [s * .713, 3.289, -.731], .165, body, accent);
  } else if (k === 'carbon-crab') {
    repeat(4, (i, a) => bead('carbon-' + i, ink, [.368 * sin(a), 1.94 + .327 * cos(a), -.064], .31));
  } else if (k === 'diamond-crab') {
    curve('diamond', ice, [[0, 1.7, 0, .07], [0, 2.492, 0, .754], [0, 2.874, 0, .391]], body, [1, 0, 0], 6, 'accent');
  } else {
    oval('shell', accent, [0, 2.082, -.32], [.741, .734, .562], 2);
    shell(p, 2.151, .249, .621, body, ice, k === 'hermit' ? 2 : 3.25);
    if (k === 'turban') twig('apex', accent, [0, 2.564, -.291], [0, 3.306, -.381], .478, .033);
  }
  eyes(.254, 1.658, .597);
  for (const s of sides) {
    repeat(4, i => curve('leg-' + s + '-' + i, body, [[s * .317, 1.271, .423 - i * .256, .072],
      [s * (.739 + .188 * i), .838, .677 - i * .417, .085], [s * (.951 + i * .185), .347, .844 - i * .452, .016]], accent));
    const id = 'pincer-claw-' + s;
    if (prawn) curve(id, accent, [[s * .147, 1.639, .411, .034],
      [s * .814, 2.126, .661, .028], [s * 1.245, 2.827, .261, .013]]);
    else {
      curve(id, body, [[s * .367, 1.257, .041, .122], [s * 1.074, 1.148, .283, .161],
        [s * 1.105, 1.848, .376, .221]], accent);
      for (const t of sides) curve(id + '-grip-' + t, body, [[s * 1.108, 1.761, .374, .191],
        [s * (1.094 + t * .208), 2.083, .473, .159], [s * (1.098 + t * .104), 2.463, .642, .022]], accent);
    }
  }
}

function coils(p) {
  const { anatomy: k, body, accent, eyes, oval, bead, twig, curve, plume, ring, sculpt } = p;
  const horse = k.endsWith('-horse') || k === 'spiny', y = horse ? 2.427 : 2.54;
  const hood = k === 'cobra' || k === 'jar-cobra' || k === 'watt';
  const r = k === 'boa' ? .32 : horse ? .28 : k === 'mamba' ? .159 : .229;
  const stripe = { coral: 8, banded: 4, chain: 6, boa: 5, 'sea-snake': 3 }[k];
  if (horse) {
    const rows = [];
    repeat(19, i => {
      const a = i / 18 * PI * 2.687;
      const radius = .048 + .481 * i / 18;
      rows.push([.366 + radius * cos(a), .702 + radius * sin(a), -.048 * cos(a), .024 + i * .009]);
    });
    rows.push([-.381, 1.497, 0, .393, .483], [-.487, 2.126, -.261, .193], [0, y, .212, .275]);
    sculpt('curled-tail', rows, body, { axis: [0, 0, 1], radial: 12, tip: accent, ventral: cream, ventralAxis: [0, 0, 1] });
    twig('snout', body, [0, y, .372], [0, y - .267, 1.106], .169, .134);
    ring('nostril', 'accent', [0, y - .267, 1.106], .123, [0, 0, 0], .036, accent);
    repeat(k === 'spiny' ? 9 : 5, i => plume('dorsal-' + i, [-.456, 1.264 + .132 * i, -.042],
      [-.801, 1.448 + .131 * i, -.314], [-1.211 + .149 * sin(i), 1.728 + .136 * i, -.138], .109, body, accent));
  } else {
    const rows = [], turns = k === 'helix' ? 2.26 : k === 'boa' ? 1.76 : stripe ? 1.55 : 1.33;
    repeat(24, i => {
      const t = i / 23, a = (t - 1) * turns * PI * 2 - PI * .37;
      const reach = 1.107 - t * .508;
      rows.push([reach * sin(a), .212 + t * 1.493, reach * cos(a), r * (.13 + .87 * Math.min(1, t * 2.93))]);
    });
    rows.push([-.327, y - .262, .186, r], [0, y, .347, r * .892]);
    sculpt('coil', rows, body, { radial: 12, steps: 60, ventral: accent, ventralAxis: [0, 0, 1] });
    if (stripe) repeat(stripe, i => {
      const j = 21 - 2 * i, pt = rows[j];
      if (k === 'chain') ring('link-' + i, 'accent', pt.slice(0, 3), r, [0, i % 2 * PI / 2, 0], .091, accent);
      else oval('band-' + i, accent, pt.slice(0, 3), [r * 1.123, r * 1.124, r * 1.121]);
    });
    if (k === 'jar-cobra') {
      curve('vase', accent, [[0, .176, 0, .749], [0, .958, 0, 1.163], [0, 1.426, 0, .664]], brass, [1, 0, 0], 18);
      ring('rim', 'accent', [0, 1.439, 0], .667, undefined, .104, brass);
    }
  }
  oval('head', body, [0, y, .341], [.449, .364, .448], 2);
  eyes(.236, y + .036, .708, .106);
  const fanged = !horse && !['sun-snake', 'galaxy', 'helix'].includes(k);
  if (fanged) {
    oval('mouth', ink, [0, y - .156, .743], [.237, .104, .055]);
    curve('tongue', rose, [[0, y - .176, .741, .037], [0, y - .323, 1.026, .029], [.07, y - .447, 1.167, .019]]);
  }
  for (const s of sides) {
    if (fanged) twig('fang-' + s, ice, [s * .169, y - .084, .761], [s * .181, y - (k === 'viper' ? .522 : .326), .872], .066, .006);
    if (hood) {
      oval('hood-' + s, body, [s * .322, 2.344, .003], [.57, .687, .189], 2);
      oval('pattern-' + s, accent, [s * .621, 2.383, .141], [.149, .334, .061]);
    }
    if (k === 'hydra') {
      curve('neck-' + s, body, [[-.321, 1.309, .041, .217], [s * 1.026, 1.759, -.183, .146],
        [s * .939, 2.226, .286, .181]], accent);
      oval('head-' + s, body, [s * .946, 2.213, .424], [.292, .286, .314]);
      for (const j of sides) bead('eye-' + s + '-' + j, brass, [s * .946 + j * .127, 2.249, .694], .061, 'eye');
    }
    const count = { 'ember-viper': 5, 'ocean-snake': 3, 'storm-horse': 4, 'cloud-snake': 6,
      sinister: 2, 'thunder-snake': 1, 'horn-eel': 1, moray: 3, watt: 2 }[k];
    if (count) repeat(count, i => {
      const d = k === 'horn-eel' ? .129 : k === 'moray' ? -.118 : k === 'storm-horse' ? .051 : .016;
      plume('wing-' + s + '-frill-' + i, [s * .112, y - .162, .221], [s * (.441 + .091 * i), y + .237 - i * .084, .061],
        [s * (.863 + .132 * i - 3 * d), y + .731 - .293 * i + d * 2, -.143 - i * .062], .136, body, accent);
    });
    if (k === 'cloud-snake') repeat(4, i => bead('cloud-' + s + '-' + i, ice, [s * (.832 + .176 * i), 1.31 + .127 * cos(i), .108], .176));
  }
  if (k === 'king-snake' || k === 'crested-horse') crown(p, y + .293, .249, .326, horse ? 5 : 9);
  if (k === 'galaxy' || k === 'sun-snake') {
    ring('halo', 'eye', [0, y, -.119], .814, [0, 0, 0], .032, accent);
    repeat(k === 'galaxy' ? 11 : 16, (i, a) => {
      if (k === 'galaxy') bead('star-' + i, ice, [.929 * cos(a), y + .927 * sin(a), .206], i % 2 ? .037 : .074, 'eye');
      else twig('ray-' + i, brass, [.792 * cos(a), y + .792 * sin(a), -.098], [1.077 * cos(a), y + 1.077 * sin(a), -.164], .079, .013);
    });
  }
}

function shellLegs({ body, accent, curve, oval, twig }, claws) {
  for (const s of sides) for (const t of sides) {
    const k = 'foot-' + s + '-' + t, x = .747 * s, z = .539 * t;
    curve(k, body, [[x * .463, 1.16, z, .166], [x * 1.388, .799, z + s * .089, .206],
      [x, .304, z + t * .192, .144]], accent);
    oval(k + '-pad', body, [x, .263, z + t * .169], [.219, .134, .262]);
    if (claws) repeat(3, i => twig(k + '-toe-' + i, cream, [x + i * .117 - .117, .252, z + t * .169 + .158],
      [x + i * .148 - .148, .153, z + t * .169 + .371], .061, .009));
  }
}

function carapace(p) {
  const { anatomy: k, body, accent, eyes, oval, bead, twig, curve, plume, ring, box } = p;
  const jewel = k === 'emerald' || k === 'onyx-shell' || k === 'glacier';
  shellLegs(p, !jewel);
  oval('underside', cream, [0, .972, -.071], [.893, .436, .947], 2);
  oval('shell', body, [0, 1.22, -.109], [.969, .773, 1.035], 2);
  ring('scute', 'accent', [0, 1.223, -.103], .97, undefined, .081, accent);
  oval('head', body, [0, 1.263, .951], [.416, .439, .472], 2);
  eyes(.217, 1.386, 1.32, .092, brass);
  p.grin(.109, 1.193, 1.407);
  if (jewel) {
    const n = k === 'emerald' ? 5 : k === 'glacier' ? 8 : 7;
    repeat(n, (i, a) => {
      const x = sin(a), z = cos(a), h = 2.421 + .441 * sin(i * 2);
      curve('crystal-' + i, k === 'onyx-shell' ? ink : ice, [[.449 * x, 1.581, .438 * z - .107, .242],
        [.736 * x, h - .339, .751 * z - .112, .287], [.867 * x, h, .832 * z - .086, .019]], accent, [1, 0, 0], 5, 'accent');
    });
    curve('diamond', accent, [[0, 1.758, -.135, .262], [0, 2.524, -.135, .44], [0, 3.034, -.135, .025]], ice, [1, 0, 0], 5, 'accent');
  } else if (k === 'pyramid' || k === 'digital-shell') {
    repeat(6, i => {
      const w = 1.523 - .234 * i;
      box('stair-' + i, 'accent', [0, 1.71 + i * .196, -.129], [w, .224, w], [0, i * (k === 'pyramid' ? 0 : .457), 0], i % 2 ? body : accent);
    });
  } else if (k === 'amphora' || k === 'volcano') {
    const vase = k === 'amphora';
    curve('vessel', body, [[0, 1.683, 0, .669], [0, 2.043, 0, vase ? .757 : .532],
      [0, 2.547, 0, .366]], accent, [1, 0, 0], 16);
    if (vase) {
      ring('lip', 'accent', [0, 2.544, 0], .377, undefined, .067, brass);
      for (const s of sides) curve('handle-' + s, accent, [[s * .381, 2.465, 0, .064], [s * .926, 2.577, 0, .087],
        [s * .669, 2.044, 0, .059]], brass);
    } else repeat(9, i => plume('flame-' + i, [0, 2.37, 0], [sin(i) * .187, 2.689, .193 * cos(i)],
      [.619 * sin(i), 3.182 + .205 * cos(i), .558 * cos(i)], .15, body, accent));
  } else if (k === 'don') {
    twig('brim', ink, [0, 1.84, -.144], [0, 1.947, -.144], .827);
    twig('hat', accent, [0, 1.935, -.144], [0, 2.498, -.144], .524, .452);
  } else if (k === 'mirror-shell') repeat(3, i => ring('mirror-' + i, 'eye', [0, 1.947, 0], .69 + .128 * i, [i * .237, .482 * i, 0], .041, accent));
  else if (k === 'tiger-shell') for (const s of sides) {
    twig('ear-' + s, body, [s * .25, 1.537, .899], [s * .379, 1.887, .951], .174, .021);
    repeat(4, i => curve('stripe-' + s + '-' + i, ink, [[s * .846, 1.411, -.614 + i * .307, .076],
      [s * .613, 1.814, -.639 + i * .307, .104], [s * .109, 1.989, -.521 + i * .307, .012]]));
  } else if (k === 'wing-shell' || k === 'bird-shell') {
    for (const s of sides) repeat(k === 'wing-shell' ? 6 : 4, i => plume('wing-' + s + '-quill-' + i, [s * .457, 1.487, -.167],
      [s * (.676 + .104 * i), 2.135 - .091 * i, -.254], [s * (1.033 + .09 * i), 3.048 - .279 * i, -.545], .163, cream, accent));
    if (k === 'bird-shell') twig('beak', brass, [0, 1.301, 1.205], [0, 1.216, 1.586], .177, .014);
  } else {
    repeat(k === 'ridge' ? 6 : 10, (i, a) => {
      twig('spike-' + i, accent, [.662 * sin(a), 1.683, .686 * cos(a)], [.973 * sin(a), 2.309, .951 * cos(a)], .173, .015);
      if (k === 'gilt-shell') bead('gold-' + i, brass, [.94 * sin(a), 1.236, .972 * cos(a) - .085], .124);
    });
  }
}

function saurian(p) {
  const { anatomy: k, body, accent, eyes, oval, bead, curve, twig, plume, ring } = p;
  const gator = k.endsWith('-alligator'), infant = k === 'young-alligator';
  const tail = k === 'masked' || k === 'electric-gecko';
  shellLegs(p, !infant);
  oval('belly', body, [0, 1.097, -.153], [gator ? .721 : .542, .556, .938], 2);
  curve('tail', body, [[0, 1.128, -.65, .344], [.779, 1.103, -.968, .263], [1.22, 1.715, -1.251, .194],
    [tail ? .561 : 1.291, 2.212, -1.114, .107], [tail ? .482 : .921, tail ? 1.644 : 2.719, -.835, .029]], accent);
  const y = infant ? 1.656 : gator ? 1.498 : 1.897;
  curve('throat', cream, [[0, .878, -.179, .323], [0, 1.339, .401, .411], [0, y, .461, .377]], body);
  oval('head', body, [0, y, .479], [.632, .461, .493], 2);
  const eyesY = y + (gator ? .264 : .107);
  if (k === 'masked') oval('band', ink, [0, eyesY, .758], [.653, .237, .195]);
  eyes(.366, eyesY, .899, infant ? .204 : .139);
  if (gator) {
    oval('muzzle', body, [0, y - .073, .971], [.409, .218, infant ? .438 : .577], 2);
    oval('chin', accent, [0, y - .367, .966], [.384, .144, infant ? .429 : .558]);
    for (const s of sides) {
      bead('nostril-' + s, ink, [s * .123, y + .059, 1.315], .047);
      repeat(infant ? 3 : 6, i => {
        const x = s * (.346 - i * .051);
        const z = 1.027 + .137 * Math.sqrt(i + 1) + (infant ? 0 : .142);
        twig('fang-' + s + '-' + i, ice, [x, y - .185, z], [x, y - .418, z], .056, .008);
      });
    }
    if (k === 'lion-alligator') repeat(17, (i, a) => plume('mane-' + i, [.184 * sin(a), y + .181 * cos(a), .389],
      [.661 * sin(a), y + .671 * cos(a), .284], [1.117 * sin(a), y + 1.184 * cos(a), .12], .214, body, accent));
    if (k === 'spring-alligator') repeat(6, i => ring('joint-' + i, 'accent', [0, 1.12, -.804 + i * .157], .632, [0, 0, 0], .05, accent));
    if (k === 'black-alligator') repeat(6, i => twig('scute-' + i, accent, [0, 1.416, .296 - .23 * i],
      [0, 2.414 - i * .14, .106 - .223 * i], .157, .011));
  } else if (k === 'balloon') {
    oval('vocal-sac', accent, [0, 1.213, .77], [.726, .768, .718], 2);
    bead('glint', ice, [.331, 1.51, 1.324], .084, 'eye');
  } else if (k === 'drool') {
    oval('mouth', ink, [0, y - .134, .929], [.291, .138, .073]);
    repeat(4, i => {
      const x = i * .129 - .188, d = 1.014 + .14 * cos(3 * i);
      twig('droplet-' + i, accent, [x, y - .192, .966], [x, d, 1.091], .041, .017);
      bead('bubble-' + i, accent, [x, d, 1.091], .061);
    });
  } else p.grin(.18, y - .104, .937);
  if (k === 'shadow') {
    repeat(5, i => plume('echo-' + i, [0, 1.586, -.067], [-.629 + i * .136, 2.283, -.241],
      [-1.357 + i * .481, 2.983 + sin(i) * .248, -.311], .234, body, accent, 'glow'));
  } else if (k === 'plated') repeat(5, i => curve('scute-' + i, steel, [[-.519, 1.117, -.863 + .227 * i, .123],
    [0, 1.69, -.84 + .227 * i, .194], [.519, 1.117, -.863 + .227 * i, .123]], accent, [0, 0, 1], 8, 'accent'));
  else if (k === 'wind-gecko' || k === 'electric-gecko' || k === 'prism') {
    const n = k === 'prism' ? 3 : k === 'wind-gecko' ? 6 : 2;
    for (const s of sides) repeat(n, i => {
      const id = 'wing-' + s + '-crest-' + i;
      if (k === 'electric-gecko') curve(id, accent, [[s * .376, y + .217, .233, .081], [s * 1.097, y + .221 - .386 * i, .11, .118],
        [s * .925, y + .611 - i * .224, .156, .089], [s * 1.429, y + .887 - i * .318, .092, .016]], ice, [1, 0, 0], 5, 'eye');
      else plume(id, [s * .236, y, .236], [s * .796, y + .549 - .183 * i, -.098],
        [s * (1.137 + .066 * i), y + 1.027 - .294 * i, -.393], .197, body, accent, k === 'prism' ? 'accent' : 'body');
    });
  } else if (k === 'razor' || k === 'iguana') {
    const n = k === 'iguana' ? 9 : 5;
    repeat(n, i => {
      const t = i / n;
      twig('ridge-' + i, body, [0, 2.087 - t * .943, .472 - 1.444 * t],
        [0, 2.959 - t * 1.101, .251 - 1.531 * t], k === 'iguana' ? .123 : .217, .011);
    });
  }
}

function pterosaur(p) {
  const { anatomy: k, body, accent, eyes, oval, curve, twig, plume } = p;
  const baby = k === 'hatchling', dark = k === 'midnight-ptera';
  oval('chest', body, [0, 1.641, -.137], [.439, .721, .568], 2);
  oval('head', body, [0, 2.318, .377], baby ? [.591, .537, .569] : [.407, .451, .473], 2);
  eyes(baby ? .259 : .203, 2.397, baby ? .878 : .77, baby ? .157 : .101);
  curve('crest', accent, [[0, 2.372, .371, .216], [0, 2.689, -.184, .146],
    [0, baby ? 2.941 : 3.289, baby ? -.62 : -1.163, .02]], body);
  twig('beak', accent, [0, 2.305, .664], [0, baby ? 2.13 : 1.914, baby ? 1.266 : 1.566], .223, .014);
  for (const s of sides) {
    const name = 'wing-' + s + '-';
    const joint = [s * .828, dark ? 2.452 : 2.686, -.17];
    const tip = [s * 1.553, baby ? 2.491 : dark ? 1.347 : 2.873, -.499];
    curve(name + 'spar', body, [[s * .226, 1.81, -.168, .096], [...joint, .107], [...tip, .024]]);
    repeat(5, i => {
      const dx = .139 * i;
      plume(name + 'membrane-' + i, [s * .224, 1.309 + i * .122, -.324],
        [s * (.596 + dx), 1.643 + i * (dark ? .056 : .19), -.237], [s * (.856 + dx), joint[1] + .18 * i * (tip[1] - joint[1]), -.265], .246, body, accent);
    });
    curve('foot-' + s, body, [[s * .119, 1.182, -.098, .134], [s * .327, .873, .188, .086], [s * .299, .626, .19, .067]], accent);
    repeat(3, i => twig('talon-' + s + '-' + i, cream, [s * .297, .679, .197], [s * (.163 + i * .137), .452, .422], .061, .01));
    if (!baby && !dark) repeat(3, i => plume('trail-' + s + '-' + i, [s * .493, 1.726, -.187],
      [s * (.607 + .192 * i), 1.381, -.42], [s * (1.391 - .138 * i), .957 - i * .153, -.978], .186, body, accent));
  }
}

function theropod({ anatomy: k, body, accent, oval, curve, twig, plume, bead, ring }) {
  const twin = k === 'twin-rex', large = k === 'giant-rex';
  oval('flank', body, [0, 1.545, -.143], [large ? .729 : .598, .826, .777], 2);
  curve('tail', body, [[0, 1.498, -.498, .419], [.813, 1.265, -.934, .236], [1.483, 1.839, -1.394, .026]], accent);
  for (const s of sides) {
    const stride = s * .23;
    curve('leg-' + s, body, [[s * .344, 1.579, -.253, .294], [s * .627, 1.071, .176 + stride, .292],
      [s * .606, .583, -.181 + stride, .134], [s * .602, .27, .019 + stride, .158]], accent);
    oval('foot-' + s, body, [s * .631, .226, .187 + stride], [.279, .131, .342]);
    repeat(3, i => twig('talon-' + s + '-' + i, cream, [s * (.402 + i * .197), .241, .31 + stride],
      [s * (.386 + i * .233), .152, stride + .739], .097, .011));
    curve('pincer-forearm-' + s, body, [[s * .31, 1.838, .193, .129], [s * .806, 1.427, .411, .097],
      [s * .777, 1.573, .879, .082]], accent);
    for (const j of sides) twig('pincer-digit-' + s + '-' + j, cream, [s * .763, 1.579, .813],
      [s * .764 + .119 * j, 1.387, 1.082], .077, .007);
  }
  for (const x of twin ? [-.467, .467] : [0]) {
    const w = twin ? .407 : large ? .683 : .519;
    const y = twin ? 2.527 + x * .377 : 2.693;
    curve('neck-' + x, body, [[0, 1.565, -.166, .395], [x, y - .345, .106, .311], [x, y, .489, .326]], accent);
    oval('head-' + x, body, [x, y, .683], [w, .404, .641], 2);
    oval('muzzle-' + x, body, [x, y - .097, .995], [w * .92, .211, .368], 2);
    oval('mouth-' + x, ink, [x, y - .278, .953], [w * .819, .157, .339]);
    oval('jaw-' + x, accent, [x, y - .387, .796], [w * .821, .133, .502]);
    for (const s of sides) {
      const at = [x + s * w * .671, y + .094, 1.129];
      bead('socket-' + x + '-' + s, ink, at, .121);
      bead('iris-' + x + '-' + s, brass, [at[0], at[1], at[2] + .064], .078, 'eye');
      twig('brow-' + x + '-' + s, accent, [x + s * .099, y + .177, 1.123],
        [x + s * w * 1.126, y + .413, .624], .095, .012);
      repeat(4, i => {
        const spread = .096 + i * .196;
        const z = .995 + .329 * Math.sqrt(1 - (spread / .92) ** 2);
        twig('tooth-' + x + '-' + s + '-' + i, ice,
          [x + s * w * spread, y - .156, z], [x + s * w * spread * 1.032, y - .329, z + .071], .088 * w, .006);
      });
    }
  }
  const n = { 'fire-rex': 9, 'frost-rex': 7, 'dark-rex': 3, spinosaurus: 12 }[k];
  if (n) repeat(n, i => {
    const t = i / n, h = 1.327 + sin(PI * t) * (k === 'spinosaurus' ? 1.226 : .316);
    const x = (t - .5) * 1.874, z = -.229 - .951 * t;
    plume('sail-' + i, [0, 1.391, z], [x * .714, 2.327, z], [x, .931 + h, z - .219],
      k === 'frost-rex' ? .131 : .237, body, accent);
  });
  if (k === 'frost-rex' || k === 'fire-rex') {
    for (const s of sides) repeat(k === 'fire-rex' ? 4 : 3, i => {
      const x = (.49 + .21 * i) * s;
      const id = 'crest-' + s + '-' + i;
      if (k === 'frost-rex') curve(id, accent, [[s * .288, 2.618, .393, .157],
        [x * .732, 2.99 - .117 * i, .311, .129], [x, 3.42 - i * .274, .129, .012]], ice, [1, 0, 0], 5, 'accent');
      else plume(id, [s * .304, 2.55, .378], [x * .807, 2.97 - .165 * i, .324],
        [x, 3.386 - i * .171, -.04], .162, body, accent);
    });
  }
  if (k === 'conductor') repeat(3, i => ring('coil-' + i, 'eye', [0, 1.589 + i * .383, -.113], .862 + .156 * i, [1.516, .446, .097 * i], .032, accent));
}

function cretaceous(p) {
  const { anatomy: k, body, accent, eyes, curve, bead, oval, plume, twig, ring } = p;
  if (k.endsWith('-rex') || k === 'conductor' || k === 'spinosaurus') return theropod(p);
  if (k.endsWith('-ptera') || k === 'hatchling') return pterosaur(p);
  if (k.endsWith('-egg')) {
    const forest = k === 'forest-egg';
    curve('egg', body, [[0, .277, 0, .424], [0, .656, 0, .804], [0, 1.342, 0, .964],
      [0, 2.177, 0, .731], [0, 2.785, 0, .33], [0, 2.86, 0, .117]], ice, [1, 0, 0], 22);
    repeat(forest ? 7 : 11, (i, a) => {
      bead('freckle-' + i, accent, [.887 * sin(a), 1.119 + .389 * sin(i * 2), .88 * cos(a)], .123);
      if (forest) plume('nest-' + i, [0, .218, 0], [.768 * sin(a), .394, .791 * cos(a)],
        [1.212 * sin(a), .994, 1.214 * cos(a)], .221, accent, brass);
      else twig('nest-' + i, accent, [1.002 * cos(a), .336, .803 * sin(a)],
        [1.017 * cos(a + 1.716), .168, .899 * sin(a + 1.716)], .097);
    });
    return;
  }
  const long = { 'ember-brachio': .166, brachio: .287, diplo: -.566, sauropod: .443, 'obsidian-brachio': -.237 }[k];
  const stego = k.endsWith('-stego');
  const y = long ? 2.99 : stego ? 1.249 : k === 'calf' ? 1.403 : 1.679;
  const width = long ? .457 : k === 'calf' ? .614 : .562;
  shellLegs(p, !long);
  oval('body', body, [0, 1.16, -.11], [.723, .593, .927], 2);
  curve('tail', body, [[0, 1.216, -.674, .277], [.623, .994, -1.091, .181], [1.392, 1.528, -1.248, .031]], accent);
  curve('neck', body, [[0, 1.021, .236, .329], [long || 0, (1.303 + y) * .48, .465, .236], [0, y, .704, .293]], accent);
  oval('head', body, [0, y, .841], [width, .412, .434], 2);
  oval('nose', accent, [0, y - .103, 1.138], [width * .71, .196, .317]);
  eyes(width * .653, y + .077, 1.134, k === 'calf' ? .166 : .102);
  if (long) {
    const n = { 'ember-brachio': 7, brachio: 3, diplo: 4, sauropod: 6, 'obsidian-brachio': 9 }[k];
    repeat(n, i => {
      const t = i / n, x = long * sin(PI * t);
      for (const s of sides) plume('scale-' + s + '-' + i, [x, 1.398 + t * 1.376, .223],
        [x + s * .238, 1.506 + t * 1.441, .073], [x + s * (.547 + .232 * sin(i)), 1.572 + t * 1.563, -.147], .118, body, accent);
    });
  } else if (stego) {
    const n = { 'igneous-stego': 8, 'black-stego': 5, 'pastel-stego': 4, 'cyber-stego': 9 }[k];
    repeat(n, i => {
      const t = i / (n - 1), x = (t - .5) * 2.263;
      curve('plate-' + i, body, [[x * .431, 1.283, .49 - t, .166], [x * .888, 1.97 + .47 * sin(PI * t), .538 - 1.533 * t, .331],
        [x, 2.092 + .961 * sin(PI * t), .502 - 1.726 * t, .053]], accent, [1, 0, 0], 5, 'accent');
      if (k === 'cyber-stego') bead('led-' + i, accent, [x * .888, 1.991 + .456 * sin(PI * t), .788 - 1.533 * t], .061, 'eye');
    });
  } else {
    const n = { calf: 6, triceratops: 9, 'sabre-horn': 7, cerato: 4, 'gem-horn': 8, 'petal-horn': 11 }[k];
    const radius = k === 'calf' ? .795 : 1.106;
    repeat(n, i => {
      const a = (i / (n - 1) - .5) * PI * 1.236, z = .497 - .352 * cos(a);
      plume('ruff-' + i, [0, y, .453], [.647 * sin(a), y + .659 * cos(a), z],
        [radius * sin(a), y + radius * cos(a), z - .079], k === 'petal-horn' ? .267 : .319, body, accent);
      if (k === 'gem-horn') bead('gem-' + i, accent, [.807 * sin(a), y + .79 * cos(a), z + .084], .093, 'eye');
    });
    if (k !== 'calf' && k !== 'petal-horn') for (const s of sides) twig('horn-' + s, cream, [s * .227, y + .31, .916],
      [s * (k === 'sabre-horn' ? .849 : .496), y + .947, 1.449], .113, .013);
    twig('nasal', cream, [0, y + .016, 1.119], [0, y + (k === 'cerato' ? .853 : .413), 1.494], .135, .014);
    if (k === 'gem-horn') ring('aura', 'eye', [0, y, 0], 1.122, [0, 0, 0], .024, accent);
  }
}

export const coastBuilders = { reef, surf, tentacles, tidal, coils, carapace, saurian, cretaceous };
