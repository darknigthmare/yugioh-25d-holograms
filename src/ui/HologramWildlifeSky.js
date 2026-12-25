// All dimensions are local to the pedestal. An animal's head centre (y,z),
// forehead height (h), and sternum (u,v) anchor its individual features.
const { PI, sin, cos } = Math;
const sides = [-1, 1];
const ink = '#1b203a', cream = '#ffefcf', pearl = '#ecfcff', gold = '#f4b646';
const rose = '#ef767d', green = '#609842', steel = '#a5bad7', sky = '#7aeafa';
function times(count, fn) {
  for (let i = 0; i < count; i++) fn(i, 2 * PI * i / count);
}

function features(p) {
  const [species, ...traits] = p.anatomy.slice('sky8-'.length).split('-');
  return { ...p, species, has: t => traits.includes(t), is: (...names) => names.includes(species) };
}

function headwear({ body, accent, has, is, ring, plume, curve, oval, twig, bead }, { y, z, h }) {
  if (has('crown')) {
    ring('circlet', 'accent', [0, h, z], .302, undefined, .06, gold);
    times(7, (i, a) => {
      const at = (r, dy) => [r * sin(a), h + dy, z + r * cos(a)];
      twig('spire-' + i, gold, at(.28, -.04), at(.37, i ? .24 : .32), .129, .017);
      bead('cabochon-' + i, i ? accent : rose, at(.355, .045), .052);
    });
  }
  if (has('helmet')) {
    oval('helm', steel, [0, h - .13, z], [.61, .34, .465]);
    ring('rim', 'accent', [0, h - .157, z], .55, undefined, .046, ink);
    plume('horsehair', [0, h, z], [0, h + .405, z - .015], [.1, h + .45, z - .667], .16, rose, accent);
  }
  if (has('horn')) {
    const nose = is('rhino');
    twig('horn', cream, [0, nose ? y - .05 : h - .157, z + (nose ? .536 : .22)],
      [0, h + (nose ? .23 : .683), z + (nose ? .781 : .595)], .146, .008);
  }
  if (has('halo')) ring('halo', 'eye', [0, h + .522, z], .47, [1.21, 0, -.26], .036, gold);
  if (has('jewel')) oval('diadem', sky, [0, h - .148, z + .37], [.081, .122, .079], 0, 'eye');
  if (has('tear')) oval('teardrop', sky, [.321, y - .138, z + .38], [.055, .091, .06], 0, 'eye');
  if (has('plume') || has('crest') || has('tuft')) {
    const tall = has('plume'), n = tall ? 3 : has('tuft') ? 2 : 5;
    times(n, i => {
      const t = (i - n / 2 + .5) / n;
      plume('comb-' + i, [t * .39, h - .18, z + .19], [t * .8, h + .204, z],
        [t * (tall ? 1.39 : .85), h + (tall ? .752 : .414) - t * t, z - (tall ? .7 : .265)], .11, body, accent);
    });
  }
  for (const s of sides) {
    if (has('horns')) {
      const dx = is('ox', 'ram') ? 1.202 : .802;
      curve('horn-' + s, gold, [[s * .24, h - .145, z, .14], [s * dx * .8, h + .082, z - .14, .093],
        [s * dx, h + .52, z - .269, .008]], cream, [0, 1, 0]);
    }
    if (has('antlers')) {
      curve('antler-' + s, cream, [[s * .21, h - .167, z, .101], [s * .502, h + .352, z, .079],
        [s * .965, h + .583, z - .07, .063], [s * 1.166, h + .99, z - .22, .013]], gold);
      times(3, i => {
        const x = .382 + .266 * i;
        twig('tine-' + s + '-' + i, cream, [s * x, h + .16 + i * .18, z - .023],
          [s * (x - .1), h + .71 + i * .161, z + .1], .069, .007);
      });
    }
    if (has('curl')) {
      curve('spiral-' + s, cream, Array.from({ length: 12 }, (_, i) => {
        const a = i * .675, radius = .418 - i * .027;
        return [s * (.584 - radius * cos(a)), y + .145 + radius * sin(a), z - .078 + .027 * i, .139 - .009 * i];
      }), gold, [0, 0, 1]);
    }
    if (has('earrings')) ring('hoop-' + s, 'accent', [s * .536, y + .063, z + .161], .138, [0, 0, 0], .03, gold);
  }
}

function regalia({ accent, has, ring, box, plume, oval, bead, twig }, { u, v }) {
  if (has('scarf') || has('collar') || has('bell')) {
    ring('collar', 'body', [0, u + .158, v - .383], .431, undefined, has('scarf') ? .115 : .068, has('scarf') ? rose : ink);
    if (has('scarf')) plume('streamer', [.23, u + .15, v - .41], [.88, u + .29, -.355], [1.353, u + .694, -.88], .141, rose, accent);
    if (has('bell')) {
      bead('bell', gold, [0, u - .012, v + .087], .176);
      ring('lip', 'accent', [0, u - .105, v + .087], .159, undefined, .03, gold);
      bead('clapper', ink, [0, u - .194, v + .087], .048);
    }
  }
  if (has('ribbon') || has('bow')) {
    const c = has('ribbon') ? accent : rose;
    bead('knot', c, [0, u, v + .081], .116);
    for (const s of sides) {
      twig('bow-' + s, c, [s * .055, u, v + .05], [s * .316, u + .053, v + .041], .053, .153);
      if (has('ribbon')) plume('tie-' + s, [0, u, v + .076], [s * .3, u - .294, v + .104],
        [s * .646, u - .502, v + .018], .103, c, rose);
    }
  }
  if (has('shield') || has('gear') || has('wafer')) {
    const gear = has('gear'), wafer = has('wafer');
    const c = gear ? steel : wafer ? '#d99651' : gold;
    twig('disc', c, [0, u - .151, v - .142], [0, u - .151, v + .155], .383, .38);
    ring('edge', 'accent', [0, u - .151, v + .154], .326, [0, 0, 0], .04, cream);
    if (gear) times(10, (i, a) => box('cog-' + i, 'body', [.394 * sin(a), u - .151 + .394 * cos(a), v + .084],
      [.13, .18, .124], [0, 0, -a], steel));
    if (wafer) for (const s of sides) times(3, i => box('grid-' + s + '-' + i, 'body',
      [.084 * (i - 1), u - .151 + s * .084 * (i - 1), v + .165], [.033, .474, .023], [0, 0, s * PI / 4], gold));
    else bead('boss', gear ? ink : accent, [0, u - .151, v + .171], .138);
  }
  if (has('plates') || has('scales')) {
    for (const s of sides) times(3, i => {
      plume('plate-' + s + '-' + i, [s * .07, u + .265 - .134 * i, v - .203],
        [s * .497, u + .113 - .142 * i, v - .25], [s * (.826 - .062 * i), u + .14 - .245 * i, v - .36], .186, steel, accent);
      bead('stud-' + s + '-' + i, gold, [s * .521, u + .124 - .145 * i, v - .19], .044);
    });
    times(3, i => oval('scale-' + i, i % 2 ? ink : steel, [0, u - .143 * i, v], [.364 - .053 * i, .133, .074], 0));
  }
  if (has('patch')) for (const s of sides) box('stitch-' + s, 'body', [.225, u - .338, v], [.064, .293, .04], [0, 0, s * .785], ink);
  if (has('bone')) {
    twig('bone', cream, [-.287, u, v + .104], [.287, u, v + .104], .074);
    for (const s of sides) for (const t of sides) bead('knob-' + s + t, cream, [s * .278, u + t * .061, v + .104], .071);
  }
  if (has('roll')) {
    ring('roll', 'body', [0, u, v + .088], .249, [0, 0, 0], .114, '#cb7b4e');
    bead('icing', cream, [0, u, v + .131], .162);
  }
}

function aura({ has, accent, ring, twig, plume, curve, bead, oval }, { h, y, z }) {
  if (has('moon')) curve('crescent', gold, Array.from({ length: 11 }, (_, i) => {
    const a = 2.36 - i * .472;
    return [.342 + .509 * sin(a), h + .623 - .509 * cos(a), -.598, .012 + .146 * sin(i * PI / 10)];
  }), cream, [0, 0, 1]);
  if (has('star') || has('snow')) {
    const n = has('snow') ? 6 : 5;
    times(n, (i, a) => {
      const at = (r, dx = 0) => [r * sin(a) + dx * cos(a), h + .574 + r * cos(a) - dx * sin(a), z];
      twig('ray-' + i, n === 6 ? sky : gold, at(.018), at(.383), n === 6 ? .044 : .129, .009, 'eye');
      if (n === 6) for (const s of sides) twig('ice-' + i + s, pearl, at(.174), at(.273, s * .101), .026, .009);
    });
  }
  if (has('orbits') || has('whorl') || has('rune') || has('ring')) {
    const rune = has('rune'), wind = has('whorl');
    times(wind ? 3 : rune ? 1 : 2, i => {
      const at = rune ? [0, y, -.666] : [0, wind ? .586 + i * .532 : 1.634, -.05];
      const axis = rune ? [0, 0, 0] : [1.48, (i ? 1 : -1) * (wind ? .194 : .502), 0];
      const r = wind ? .925 + .226 * i : has('ring') ? .954 : 1.255;
      ring('orbit-' + i, 'glow', at, r, axis, .024, accent);
      if (has('orbits')) bead('satellite-' + i, i ? gold : sky, [r * .877, at[1] + (i ? .6 : -.6), -.038], .141);
    });
    if (rune) times(8, (i, a) => twig('glyph-' + i, accent,
      [1.214 * sin(a), y + 1.214 * cos(a), -.666], [1.414 * sin(a + .095), y + 1.414 * cos(a + .095), -.666], .076, .014, 'eye'));
  }
  if (has('bubbles') || has('wisp')) times(8, (i, a) => {
    const x = (i % 2 ? 1 : -1) * (1.077 + .16 * sin(a * 3)), b = .58 + .336 * i;
    bead('bubble-' + i, sky, [x, b, .1 + cos(a)], .108 + .079 * (1 + sin(a)), 'glow');
    bead('glint-' + i, pearl, [x - .058, b + .065, .243 + cos(a)], .033, 'eye');
    if (has('wisp')) plume('wick-' + i, [x, b, .1 + cos(a)], [x + .145, b + .226, .1 + cos(a)],
      [x, b + .419, .1 + cos(a)], .101, accent, sky);
  });
  if (has('mud')) {
    oval('pool', accent, [0, .108, 0], [1.304, .077, 1.099]);
    times(9, (i, a) => {
      const x = 1.083 * sin(a), z = .964 * cos(a);
      twig('splash-' + i, accent, [x * .73, .122, z * .73], [x, .407 + .167 * sin(3 * a), z], .117, .021);
      bead('droplet-' + i, accent, [x * 1.146, .562 + .167 * sin(3 * a), z * 1.146], .072);
    });
  }
  if (has('cloud') || has('stone')) times(has('stone') ? 7 : 11, (i, a) => {
    const cloud = has('cloud');
    oval('base-' + i, cloud ? pearl : accent, [1.064 * sin(a), .312 + .191 * sin(a * 4), .864 * cos(a)],
      [.357, .187 + .093 * sin(a * 4), .338], 0);
    if (has('stone')) twig('crag-' + i, ink, [1.02 * sin(a), .293, .826 * cos(a)],
      [1.36 * sin(a), .835 + .302 * sin(a * 3), 1.185 * cos(a)], .171, .067);
  });
  if (has('flower')) {
    times(7, (i, a) => plume('petal-' + i, [.375, h - .064, z + .281],
      [.375 + .161 * sin(a), h - .064 + .161 * cos(a), z + .3],
      [.375 + .274 * sin(a), h - .064 + .274 * cos(a), z + .428], .102, rose, pearl));
    bead('pollen', gold, [.375, h - .064, z + .342], .104);
  }
  for (const s of sides) {
    if (has('bolt')) {
      const path = [[1.268, h + .533], [.851, y], [1.243, y + .172], [.938, y - .796]];
      times(3, i => twig('bolt-' + s + '-' + i, gold, [s * path[i][0], path[i][1], .288],
        [s * path[i + 1][0], path[i + 1][1], .288], .097, .025, 'eye'));
    }
    const rays = has('snow') ? 3 : has('crystal') || has('stone') ? 4 : 5;
    if (has('leaves') || has('crystal') || has('flare')) times(rays, i => {
      const t = i / (rays - 1), x = s * (.832 + .64 * t), b = h + .487 - t * 1.67;
      const key = 'spray-' + s + '-' + i;
      if (has('crystal') && (!has('flare') || s < 0)) {
        twig(key, sky, [s * .24, 1.116, -.334], [x * .85, b - .253, -.482], .077, .156);
        twig(key + '-peak', pearl, [x * .85, b - .253, -.482], [x, b + .165, -.547], .156, .009);
      } else {
        const hot = has('flare');
        plume(key, [s * .425, .903 + .146 * i, -.383], [x * .855, .5 * b + .642, -.42],
          [x, b, -.545], hot ? .205 : .154, hot ? '#e44931' : green, hot ? gold : accent);
      }
    });
  }
}

function finish(p, y, z, h, u, v) {
  const anchors = { y, z, h, u, v };
  headwear(p, anchors);
  regalia(p, anchors);
  aura(p, anchors);
}

// Each primary and covert shares the shoulder joint. Membranes have longer
// finger spars, while feathered wings overlap in two layers.
function wings({ body, accent, plume, curve, has }, base, reach, lift, count, membrane = false) {
  for (const s of sides) {
    const key = 'wing-' + s + '-';
    const shoulder = [s * .267, base, -.246];
    const wrist = [s * reach * .76, base + lift * .72, -.521];
    const end = [s * reach, base + lift, -.242];
    curve(key + 'leading', body, [[...shoulder, .157], [...wrist, .117], [...end, .018]], accent, [0, 1, 0]);
    times(count, i => {
      const t = i / (count - 1);
      const x = reach * (1 - .377 * t * t);
      const y = base + lift * (1 - t) - t * (membrane ? .82 : .604);
      const a = [s * (.305 + .262 * (1 - t)), base + lift * .236, -.331];
      const b = [s * x * .781, y * .559 + (base + .163) * .441, -.521];
      const c = [s * x, y, -.242 - .634 * t];
      if (membrane) {
        plume(key + 'web-' + i, a, b, c, .31, accent, body);
        curve(key + 'finger-' + i, body, [[...wrist, .065], [s * x * .915, y + .123, -.333 - t * .387, .059],
          [s * x, y - .168, -.233 - t * .634, .009]], cream);
      } else {
        plume(key + 'quill-' + i, a, b, c, .189, i % 2 ? body : accent, has('flare') ? gold : cream);
        plume(key + 'cover-' + i, shoulder, [s * x * .534, base + .22 - t * .188, -.321],
          [b[0], b[1] - .02, b[2] + .147], .146, body, i % 2 ? accent : body);
      }
    });
  }
}

function face({ body, accent, has, is, oval, eyes, twig, plume }, x, y, z, r, lip, front) {
  for (const s of sides) {
    if (has('mask')) {
      oval('mask-' + s, ink, [s * x, y, z - .062], [2.07 * r, 1.56 * r, r], 1);
      plume('mask-tip-' + s, [s * x, y, z], [s * (x + .198), y + .107, z - .097],
        [s * (x + .402), y + .289, z - .244], .101, ink, accent);
    }
    if (has('fang')) twig('canine-' + s, cream, [s * .147, lip, front], [s * .162, lip - .234, front + .052], .054, .008);
    if (is('warg', 'wolf', 'tiger', 'lion', 'panther', 'eagle', 'hawk', 'glider', 'wyrm')) {
      plume('brow-' + s, [s * (x - r), y + .049, z + .024], [s * (x + .066), y + .151, z + .02],
        [s * (x + .287), y + .258, z - .188], .062, body, accent);
    }
  }
  if (has('tongue')) oval('tongue', rose, [0, lip - .083, front + .024], [.089, .15, .058], 0);
  eyes(x, y, z, r);
}

function mane({ body, accent, plume, is, has }, y, z, radius) {
  const n = is('lion') ? 15 : 11;
  times(n, (i, a) => {
    const at = (r, dz) => [r * sin(a), y + r * cos(a), z + dz];
    plume('mane-' + i, at(.231, .04), at(radius * .667, .112), at(radius * (i % 2 ? 1 : .89), -.103),
      radius * .229, i % 2 ? body : accent, has('flare') ? gold : accent);
  });
}

function markings({ has, accent, plume, bead }, y, z) {
  for (const s of sides) {
    if (has('stripes')) {
      times(3, i => {
        plume('chevron-' + s + '-' + i, [0, y + .403 - i * .091, z + .216 + i * .094],
          [s * .134, y + .404 - i * .094, z + .247 + .079 * i],
          [s * (.365 - .064 * i), y + .339 - i * .055, z + .208 + .049 * i], .033, ink, accent);
        plume('stripe-' + s + '-' + i, [s * .511, y + .098 - .095 * i, z],
          [s * .484, y + .059 - i * .098, z + .224], [s * .34, y - .044 - i * .08, z + .414], .05, ink, ink);
      });
    }
    if (has('spots')) times(5, i => {
      bead('spot-' + s + '-' + i, ink, [s * (.37 + .076 * sin(i * 2)), y + .26 - .127 * i, z + .261], .062 - .007 * i);
    });
  }
}

function legs({ body, accent, has, is, oval, twig, ring, curve }, y, width, radius, hoof = false) {
  const wide = is('mammoth', 'elephant', 'hippo', 'rhino');
  for (const s of sides) for (const t of sides) times(has('eight') ? 2 : 1, i => {
    const key = 'leg-' + s + '-' + t + '-' + i;
    const x = s * (width + .14 * i), z = t * (.542 - .286 * i);
    const stagger = s * t * (wide ? .069 : .162);
    const heel = z - .014 + stagger;
    const hock = t === -1 && !wide;
    const px = x + s * (hoof ? .016 : .107);
    curve(key, body, [[x, y + .119, z, radius * 1.34], [x, y * .763, z + (hock ? .194 : .025), radius * 1.267],
      [px, y * .48, heel - (hock ? .147 : .046), radius * .72], [px, .223, heel, radius * .586]], has('brace') ? steel : body);
    if (has('brace') && t > 0) ring('bracer-' + s, 'accent', [px, .454, heel], radius * .679, undefined, .052, gold);
    if (hoof) twig('hoof-' + key, wide ? accent : ink, [px, .099, heel + .044], [px, .343, heel], radius, radius * .682);
    else {
      oval('paw-' + key, body, [px, .238, heel + .109], [radius * 1.103, .145, .245], 0);
      if (t > 0) times(3, j => oval('toe-' + key + j, accent, [px + (j - 1) * .113, .179, heel + .295 - .045 * Math.abs(j - 1)],
        [.078, .084, .103], 0));
    }
  });
}

function tail({ body, accent, has, is, curve, plume, bead, ring }, y) {
  if (has('ninetails')) {
    times(9, i => {
      const a = (i - 4) * .308;
      curve('brush-' + i, body, [[0, y, -.743, .113], [1.118 * sin(a), 1.2 + cos(a), -1.096, .232],
        [1.367 * sin(a), 1.464 + 1.514 * cos(a), -.922, .188], [1.521 * sin(a), 1.79 + 1.766 * cos(a), -.69, .013]], cream);
    });
    return;
  }
  if (has('loop') || has('tailrings') || is('squirrel', 'possum', 'rat', 'mouse')) {
    const fluffy = is('squirrel', 'raccoon', 'weasel');
    const r = fluffy ? .217 : .067;
    curve('coil', body, [[0, y, -.393, r], [.735, y - .169, -.941, r], [1.108, y + .626, -.831, r * 1.49],
      [.883, y + 1.215, -.644, r * 1.291], [.512, y + .92, -.575, r * .401]], accent);
    if (has('tailrings')) times(3, i => ring('tail-band-' + i, 'body',
      [.91 + .083 * i, y + .035 + .224 * i, -.91 + .022 * i], .247 + i * .028, [1.51, 0, .475 - i * .15], .061, ink));
    return;
  }
  if (is('horse', 'pony', 'donkey', 'stag', 'camel', 'ox', 'giraffe')) {
    times(4, i => plume('stream-' + i, [0, y + .19, -.659], [.469, y + .063 - .071 * i, -1.222],
      [1.082 - .084 * i, y - .511 - .083 * i, -.923], .11, body, accent));
    return;
  }
  const bush = is('wolf', 'warg', 'fox', 'dog', 'mastiff', 'hyena');
  curve('tail', body, [[0, y, -.695, .132], [.759, y + .202, -1.021, bush ? .243 : .101],
    [1.103, y + .897, -.844, bush ? .194 : .079], [.85, y + 1.282, -.71, .035]], accent);
  if (is('lion')) bead('tail-tip', accent, [.868, y + 1.261, -.701], .125);
}

function crest({ has, body, accent, plume }, y, z) {
  if (has('spine')) times(7, i => {
    const b = y - .114 * i;
    plume('spike-' + i, [0, b - .16, z - .128 * i], [0, b + .19, z - .156 * i],
      [0, b + .562 - .048 * i, z - .37 - .158 * i], .141, body, accent);
  });
}

function paws(raw) {
  const p = features(raw);
  const { body, accent, has, is, oval, curve, plume, twig, box, ring, bead } = p;
  const cat = p.wildlifeGroup === 'sky8-cats', big = is('warg', 'lion', 'tiger', 'mastiff');
  const young = is('cub', 'cat', 'dog'), short = is('weasel', 'possum');
  const y = big ? 1.972 : short ? 1.675 : 1.791, z = cat ? .643 : .573;
  const base = young ? .892 : big ? 1.205 : 1.047;
  const broad = big ? .557 : young ? .453 : .397;
  oval('torso', body, [0, base, -.086], [broad, broad, .921], 2);
  curve('chest', body, [[0, base, .224, broad], [0, y - .37, .39, broad * .941], [0, y, z, .316]], accent);
  legs(p, base, broad * .664, big ? .221 : .185);
  tail(p, base);
  if (has('wings')) wings(p, 1.493, 1.49, 1.362, 5);
  if (has('ruff') || is('lynx') || (is('lion') && !has('wings'))) mane(p, y, z - .063, is('lion') ? .942 : .748);
  crest(p, y + .26, z - .181);
  oval('skull', body, [0, y, z], [.553, .467, .502], 2);
  const long = is('wolf', 'fox', 'warg', 'weasel', 'possum', 'hyena');
  const front = z + (long ? .773 : .639);
  for (const s of sides) {
    if (is('lion', 'cub', 'mastiff', 'dog', 'possum', 'hyena', 'weasel')) {
      const drop = is('mastiff', 'dog');
      oval('ear-' + s, body, [s * .459, y + (drop ? .038 : .308), z], [.197, drop ? .368 : .196, .117]);
      oval('lining-' + s, accent, [s * .473, y + (drop ? .016 : .315), z + .077], [.119, drop ? .264 : .109, .069], 0);
    } else {
      const height = is('fox', 'lynx') ? .815 : .614;
      curve('ear-' + s, body, [[s * .298, y + .226, z, .216, .124], [s * .409, y + .463, z, .136, .082],
        [s * .507, y + height, z - .136, .009]], is('lynx') ? ink : body);
      plume('inner-' + s, [s * .309, y + .279, z + .119], [s * .397, y + .428, z + .101],
        [s * .473, y + height * .903, z - .063], .095, rose, accent);
    }
    oval('jowl-' + s, cream, [s * .122, y - .164, front - .213], [.197, .136, long ? .254 : .173]);
    if (cat) times(3, i => twig('whisker-' + s + '-' + i, cream,
      [s * .202, y - .159, front - .116], [s * (.759 - .071 * i), y - .069 - .152 * i, front - .089], .015, .005));
  }
  oval('nose', ink, [0, y - .094, front], [.114, .087, .061]);
  face(p, .234, y + .056, z + .437, young ? .133 : .104, y - .234, front - .097);
  markings(p, y, z);
  if (has('key')) {
    twig('key', gold, [0, y, z - .228], [0, y + .81, z - .268], .052);
    for (const s of sides) ring('loop-' + s, 'accent', [s * .16, y + .853, z - .268], .167, [0, 0, 0], .04, gold);
  }
  if (has('fuse')) {
    box('pack', 'body', [0, base + .428, -.438], [.7, .413, .486], [0, .19, 0], ink);
    bead('spark', gold, [0, base + .793, -.395], .112, 'eye');
  }
  finish(p, y, z, y + .455, y - .551, .846);
}

function ungulate(raw) {
  const p = features(raw);
  const { has, is, body, accent, oval, twig, box, bead, curve, plume } = p;
  const giant = p.wildlifeGroup === 'sky8-giants';
  const wool = is('sheep', 'ram', 'alpaca');
  const trunk = is('mammoth', 'elephant', 'tapir');
  const horse = is('horse', 'pony', 'donkey');
  const long = is('giraffe', 'camel', 'alpaca');
  const tall = is('horse', 'stag', 'giraffe');
  const width = giant ? .671 : wool ? .585 : .468;
  const base = tall ? 1.375 : giant ? 1.204 : 1.069;
  const y = is('giraffe') ? 2.868 : long ? 2.464 : tall ? 2.205 : giant ? 1.776 : 1.841;
  const z = trunk ? .557 : .624;
  const r = giant ? .594 : wool ? .482 : .427;
  oval('flank', body, [0, base, -.081], [width, width, .96], 2);
  curve('neck', body, [[0, base, .237, width], [0, (base + y) * .5, .474, width * (long ? .552 : .801)],
    [0, y, z, r * .678]], wool ? cream : body);
  legs(p, base, width * .706, giant ? .268 : tall ? .149 : .184, true);
  if (!giant) tail(p, base);
  if (has('wings')) wings(p, base + .305, 1.51, 1.608, has('plates') ? 5 : 6);
  if (has('ruff')) mane(p, y, z - .062, giant ? .935 : .716);
  if (horse) times(7, i => {
    const height = y - .108 * i;
    plume('mane-' + i, [0, height + .155, z - .04 * i], [.23, height + .249, z - .347 - .05 * i],
      [.376, height + .283 - i * .023, -.192 - .077 * i], .164, body, accent);
  });
  if (has('planks')) times(7, i => box('plank-' + i, 'body', [0, base, .479 - .18 * i], [.922, .84, .17], [0, 0, 0], i % 2 ? body : accent));
  if (has('dice')) {
    box('die', 'body', [-.94, .486, .741], [.649, .649, .649], [0, 0, -.21], cream);
    for (const s of sides) for (const t of sides) bead('pip-' + s + t, ink, [-.94 + .134 * s, .486 + .134 * t, 1.059], .067);
  }
  if (is('camel')) times(has('triple') ? 3 : 2, i =>
    oval('hump-' + i, accent, [0, base + .414, .173 - .415 * i], [.326, .442, .241]));
  if (wool) times(12, (i, a) => {
    bead('fleece-' + i, body, [.515 * sin(a), base + .244, .791 * cos(a) - .129], .256, 'body');
    bead('wool-' + i, cream, [.394 * sin(a), y + .276, z + .289 * cos(a)], .139, 'body');
  });
  crest(p, y + .229, z - .132);
  oval('head', body, [0, y, z], [r * 1.029, r * .96, .422], 2);
  for (const s of sides) {
    if (trunk && giant) {
      oval('ear-' + s, body, [s * .693, y - .078, z - .117], [.488, .61, .135]);
      oval('fan-' + s, accent, [s * .711, y - .075, z - .058], [.359, .472, .103]);
      times(3, i => twig('vein-' + s + i, body, [s * .498, y, z + .027],
        [s * .968, y + .223 - .297 * i, z + .028], .043, .011));
    } else {
      const high = is('donkey') ? .813 : horse ? .593 : .406;
      plume('ear-' + s, [s * .138, y + .159, z], [s * .42, y + .363, z + .042],
        [s * (horse ? .522 : .74), y + high, z - .096], .157, body, accent);
    }
    if (has('tusk')) {
      const length = trunk ? 1 : .541;
      curve('tusk-' + s, cream, [[s * .188, y - .259, z + .218, .128],
        [s * .461, y - .472 * length, z + .537, .104],
        [s * .754 * length, y - .188 * length, z + .79, .067],
        [s * .715 * length, y + .202, z + .872, .008]], gold);
    }
    if (is('giraffe')) times(6, i => bead('lozenge-' + s + i, accent, [s * .218, base + .372 + i * .157, .545 - .078 * (i % 2)], .085));
  }
  if (trunk) {
    const length = giant ? 1 : .63;
    curve('trunk', body, [[0, y - .042, z + .226, .234], [0, y - .327, z + .547, .184],
      [-.032, y - .831 * length, z + .641, .128], [.174, y - 1.013 * length, z + .796, .105],
      [.345, y - .778 * length, z + .871, .124]], accent);
    oval('nostril', ink, [.345, y - .746 * length, z + .893], [.079, .061, .042], 0);
  } else {
    const w = is('hippo') ? .547 : is('boar', 'ox', 'rhino') ? .331 : .253;
    curve('bridge', body, [[0, y + .085, z + .057, r * .719], [0, y - .169, z + .411, w * .912],
      [0, y - .327, z + .571, w, .196]], accent);
    oval('muzzle', accent, [0, y - .335, z + .56], [w * 1.08, .21, .226]);
    for (const s of sides) oval('nostril-' + s, ink, [s * w * .527, y - .306, z + .747], [.05, .058, .039], 0);
  }
  face(p, r * .552, y + .067, z + .361, giant ? .104 : .089, y - .393, z + .653);
  markings(p, y, z);
  finish(p, y, z, y + r * .871, y - .568, giant ? .99 : .758);
}

function companion({ is, body, accent, oval, bead, twig }, s, y) {
  const x = .844 * s, z = .672;
  oval('companion-' + s, accent, [x, y, z], [.269, .316, .243], 0);
  oval('chick-' + s, body, [x, y + .287, z + .108], [.262, .219, .235]);
  for (const t of sides) {
    bead('eye-' + s + '-' + t, ink, [x + t * .103, y + .313, z + .322], .045);
    if (is('koala')) bead('cub-ear-' + s + '-' + t, cream, [x + t * .229, y + .399, z + .091], .107);
    else oval('flipper-' + s + '-' + t, body, [x + t * .231, y + .045, z], [.079, .143, .139], 0);
  }
  if (is('koala')) bead('nose-' + s, ink, [x, y + .21, z + .325], .079);
  else twig('bill-' + s, gold, [x, y + .204, z + .249], [x, y + .176, z + .473], .093, .011);
}

function pocket(raw) {
  const p = features(raw);
  const { body, accent, is, has, curve, oval, twig, bead, ring, plume } = p;
  const broad = is('bear', 'panda', 'koala', 'marmot'), slender = is('rat', 'otter', 'mouse', 'squirrel');
  const round = is('hamster', 'hedgehog', 'mole');
  const y = broad ? 2.164 : round ? 1.73 : 1.947;
  const z = .226;
  const w = slender ? .455 : broad ? .661 : .59;
  oval('belly', body, [0, 1.017, -.035], [w, round ? .677 : .845, .529], 2);
  oval('bib', accent, [0, .988, .307], [w * .777, .609, .244]);
  if (is('squirrel', 'raccoon', 'rat', 'mouse')) tail(p, .844);
  if (has('wings')) wings(p, 1.339, 1.512, 1.32, 5);
  if (has('spines')) times(26, (i, a) => {
    const len = i % 2 ? .923 : 1;
    twig('quill-' + i, i % 3 ? body : accent, [.406 * sin(a), 1.332 + .591 * cos(a), -.159],
      [len * 1.217 * sin(a), 1.581 + len * 1.451 * cos(a), -.565], .205, .012);
  });
  if (has('ruff')) mane(p, y, z - .064, .854);
  oval('head', body, [0, y, z], [.636, .538, .519], 2);
  for (const s of sides) {
    if (is('rabbit')) {
      const x = s * .376;
      curve('ear-' + s, body, [[s * .239, y + .31, z, .096], [x, y + .784, z - .044, .187, .128],
        [s * .556, y + 1.209, z - .144, .145, .1], [s * .575, y + 1.359, z - .156, .022]], cream);
      plume('inner-ear-' + s, [s * .311, y + .381, z + .093], [x, y + .796, z + .089],
        [s * .56, y + 1.268, z - .024], .116, rose, cream);
    } else if (!is('penguin', 'mole', 'hedgehog')) {
      const size = is('mouse', 'koala') ? .298 : is('rat', 'panda', 'bear') ? .205 : .155;
      bead('pinna-' + s, body, [s * .542, y + .334, z - .071], size, 'body');
      bead('inside-' + s, rose, [s * .542, y + .334, z + .024], size * .751);
      if (is('koala')) times(6, (i, a) => bead('fuzz-' + s + i, cream,
        [s * .542 + .244 * sin(a), y + .334 + .244 * cos(a), z - .042], .107));
    }
    const leg = s * w * .654;
    oval('haunch-' + s, body, [leg, .488, .067], [.267, .388, .296]);
    oval('foot-' + s, accent, [leg, .217, .349], [.217, .148, .321]);
    times(3, i => bead('pad-' + s + i, rose, [leg + .098 * (i - 1), .25, .642 - .037 * Math.abs(i - 1)], .053));
    const x = s * (has('nut') || has('shell') ? .289 : w + .121);
    const hand = has('claws') ? .576 : .467;
    curve('arm-' + s, body, [[s * w * .616, 1.398, .06, .197], [s * (w + .145), 1.156, .159, .169],
      [x, 1.079 + .124 * s, hand, .137]], accent);
    if (has('brace')) ring('cuff-' + s, 'accent', [x, 1.091 + .124 * s, hand - .058], .159, [0, 0, 0], .056, gold);
    bead('paw-' + s, accent, [x, 1.079 + .124 * s, hand], .168);
    if (has('claws')) times(3, i => twig('talon-' + s + i, steel, [x + .097 * (i - 1), 1.076 + .124 * s, hand + .065],
      [x + .151 * (i - 1), .819 + .124 * s, hand + .37], .076, .013));
  }
  if (has('nut')) {
    oval('acorn', '#ab6746', [0, 1.023, .689], [.284, .338, .254]);
    oval('cupule', '#66433b', [0, 1.234, .678], [.347, .12, .297]);
    twig('stem', green, [0, 1.233, .635], [.141, 1.492, .712], .041);
  }
  if (has('shell')) times(9, i => {
    const a = (i - 4) * .258;
    twig('flute-' + i, i % 2 ? rose : cream, [0, .819, .612], [.46 * sin(a), .91 + .426 * cos(a), .681], .022, .086);
  });
  if (has('twin')) companion(p, 1, .513);
  if (has('fuse')) curve('fuse', ink, [[0, y + .413, z, .061], [.388, y + .694, z, .049], [.633, y + .93, z, .04]], gold);
  const beak = is('penguin');
  if (beak) twig('bill', gold, [0, y - .088, .629], [0, y - .17, 1.023], .158, .028);
  else {
    const h = is('koala') ? .204 : .097;
    oval('muzzle', cream, [0, y - .171, .648], [.283, .194, .171]);
    oval('snout', is('mole', 'rat', 'mouse') ? rose : ink, [0, y - .084, .824], [.126, h, .087]);
    if (!is('koala')) p.grin(.139, y - .212, .8);
  }
  face(p, .277, y + .049, .689, is('mole') ? .066 : .129, y - .221, .768);
  finish(p, y, z, y + .514, 1.282, .525);
}

// Tail fans, forked retrices, and long covert feathers have independent
// meridians. Their roots sit behind the pelvis, away from the wing pivots.
function fan({ is, accent, body, plume, bead }, base) {
  const peacock = is('peacock', 'turkey'), split = is('swallow'), fire = is('phoenix');
  const n = peacock ? 11 : fire ? 7 : split ? 2 : 5;
  times(n, i => {
    const t = (i / (n - 1) - .5) * 2;
    const x = peacock ? 1.481 * sin(1.38 * t) : t * (fire ? 1.334 : split ? .881 : .55);
    const y = peacock ? 1.236 + (is('turkey') ? 1.551 : 2.117) * cos(1.38 * t)
      : fire ? .706 + .258 * t * t : split ? .195 : .43 + .224 * Math.abs(t);
    const tail = peacock ? -.831 : -1.397;
    plume('train-' + i, [0, base, -.312], [x * .614, .5 * (base + y), -.874],
      [x, y, tail], peacock ? .266 : .138, i % 2 ? body : accent, fire ? gold : accent);
    if (peacock) {
      const b = y * .84 + base * .16;
      bead('rim-' + i, gold, [.858 * x, b, -.821], .117);
      bead('ocellus-' + i, ink, [.858 * x, b, -.744], .077);
    }
  });
}

function bird(raw) {
  const p = features(raw);
  const { is, has, body, accent, oval, twig, curve, plume, ring, bead } = p;
  const bat = is('bat'), round = is('owl', 'chick', 'penguin', 'robin', 'puffin');
  const stilt = is('crane', 'ibis', 'ostrich'), neck = stilt || is('goose', 'condor', 'peacock');
  const large = is('eagle', 'hawk', 'condor', 'phoenix');
  const small = is('chick', 'penguin', 'puffin', 'ostrich', 'turkey', 'peacock');
  const broad = round || is('turkey');
  const base = stilt ? 1.485 : small ? .952 : round ? 1.161 : 1.453;
  const y = base + (neck ? 1.255 : large ? .866 : .778);
  const z = neck ? .381 : .255;
  const r = round ? .547 : stilt ? .331 : large ? .411 : .45;
  const w = stilt ? .425 : broad ? .585 : .46;
  const angle = small ? (is('penguin') ? -.282 : .424) : large ? 1.561 : is('dove', 'jay') ? 1.152 : .84;
  const wingCount = small ? 4 : is('hawk') ? 5 : large ? 7 : 6;
  if (is('hawk')) {
    for (const s of sides) times(3, i => plume('malar-' + s + i, [s * .113, y - .022, z + .264],
      [s * .229, y - .18, z + .322 - .034 * i], [s * (.352 + i * .117), y - .532 + i * .126, z + .176], .083, ink, accent));
  }
  oval('breast', body, [0, base, -.054], [w, is('penguin') ? .796 : .675, .545], 2);
  oval('bib', accent, [0, base, .218], [w * .782, .585, .311]);
  if (neck) {
    curve('neck', body, [[0, base, .028, .258], [0, base + .521, .296, .197],
      [0, y - .345, .142, .157], [0, y, z, .237]], accent);
    if (has('coil')) times(5, i => ring('coil-' + i, 'accent', [0, base + .314 + .157 * i, .224], .237, undefined, .043, steel));
  }
  if (is('condor') || has('ruff')) mane(p, y - .332, z - .132, .658);
  if (!bat) fan(p, base);
  wings(p, base + .223, small ? 1.165 : 1.51, angle, wingCount, bat);
  crest(p, y + r * .628, z - .055);
  for (const s of sides) {
    if (bat || is('owl')) plume('ear-' + s, [s * .126, y + .168, z], [s * .457, y + .36, z],
      [s * .601, y + (bat ? .857 : .558), z - .129], .177, body, accent);
    const x = s * w * .48;
    const foot = stilt ? .161 : small ? .167 : base - .851;
    curve('leg-' + s, body, [[x, base - .31, -.04, .124], [x, (base + foot) * .447, -.129, .082],
      [x, foot, .137, .07]], gold);
    times(3, i => {
      const dx = i - 1;
      curve('digit-' + s + '-' + i, gold, [[x, foot, .113, .056],
        [x + dx * .083, foot + .028, .291, .051], [x + dx * .142, foot - .063, .461 - Math.abs(dx) * .097, .01]], ink);
    });
    if (has('twin')) companion(p, s, .45 + .096 * s);
  }
  oval('head', body, [0, y, z], [r, r * .931, r * .931], 2);
  const x = r * .47, front = z + r * .785;
  if (is('owl', 'puffin', 'penguin')) {
    for (const s of sides) oval('disc-' + s, cream, [x * s, y, front - .121], [.269, .289, .169]);
  }
  const bill = is('toucan') ? .815 : stilt ? .674 : is('raven', 'goose', 'duck', 'puffin') ? .515 : .314;
  const depth = is('toucan', 'puffin') ? .211 : is('duck') ? .061 : stilt ? .074 : .126;
  const span = is('duck', 'goose') ? .211 : is('toucan') ? .18 : stilt ? .067 : .115;
  const hook = large || is('parrot', 'ibis', 'owl', 'toucan');
  const hue = is('raven', 'swallow', 'bat') ? ink : gold;
  curve('bill', hue, [[0, y - .065, front - .104, span, depth], [0, y - .071, front + .386 * bill, span, depth],
    [0, y - .115, front + .885 * bill, span * .56, depth * .665],
    [0, y - (hook ? .267 : .144), front + bill, .012]], hook ? ink : accent);
  if (!bat) twig('mandible', rose, [0, y - .193, front - .06], [0, y - .171, front + bill * .845], span * .814, .019);
  if (is('rooster', 'turkey')) oval('wattle', rose, [0, y - .338, front], [.094, .179, .077]);
  face(p, x, y + .062, front + (is('owl', 'puffin', 'penguin') ? .052 : 0),
    is('owl') ? .167 : round ? .132 : .093, y - .148, front + .114);
  finish(p, y, z, y + r * .896, base + .189, .509);
}

function dragon(raw) {
  const p = features(raw);
  const { is, has, body, accent, oval, curve, sculpt, plume, twig } = p;
  const serpent = is('wyrm'), baby = is('squat');
  const y = serpent ? 2.706 : baby ? 1.812 : 2.309;
  const z = baby ? .339 : .396;
  if (serpent) {
    sculpt('coil', [[1.091, .409, .324, .03], [.961, .29, -.623, .133], [-.229, .348, -.884, .183],
      [-.927, .399, .242, .275], [.011, .488, .667, .344], [.722, .932, .082, .359],
      [.03, 1.328, -.269, .354], [-.464, 1.788, -.035, .302], [-.098, 2.113, .193, .279],
      [0, y, z, .245]], body, { radial: 14, steps: 29, tip: accent, ventral: cream, ventralAxis: [0, 0, 1] });
    times(7, i => {
      const a = i * .589;
      plume('dorsal-' + i, [.19 + .568 * cos(a), .639 + .211 * i, -.244],
        [.295 + .756 * cos(a), .702 + .219 * i, -.465], [.345 + 1.056 * cos(a), .796 + .216 * i, -.641], .147, body, accent);
    });
  } else {
    oval('thorax', body, [0, 1.062, 0], [baby ? .671 : .546, baby ? .722 : .846, .575], 2);
    curve('neck', body, [[0, 1.246, .038, .469], [0, y - .452, z - .083, .346], [0, y, z, .316]], accent);
    times(5, i => oval('ventral-' + i, i % 2 ? cream : accent, [0, .689 + .17 * i, .424 + .048 * sin(i * .78)],
      [.374 - .032 * i, .151, .146], 0));
    curve('tail', body, [[0, .887, -.236, .367], [-.36, .491, -.773, .283], [-1.073, .271, -.457, .169],
      [-1.227, .433, .456, .084], [-.943, .651, .839, .026]], accent);
    wings(p, baby ? 1.332 : 1.618, 1.491, baby ? 1.044 : 1.491, baby || has('snow') ? 4 : 5, true);
  }
  for (const s of sides) {
    if (!serpent) {
      oval('thigh-' + s, body, [s * .463, .631, .063], [.288, .434, .359]);
      oval('foot-' + s, body, [s * .487, .222, .302], [.287, .138, .335]);
      times(3, i => twig('toe-' + s + '-' + i, cream, [s * .472 + .147 * (i - 1), .233, .498],
        [s * .511 + .185 * (i - 1), .125, .857 - .094 * Math.abs(i - 1)], .097, .009));
    }
    const a = serpent ? 1.683 : baby ? 1.138 : 1.562;
    curve('arm-' + s, body, [[s * .226, a, 0, .197], [s * .751, a - .293, .115, .134],
      [s * .733, a - .246, .633, .151]], accent);
    times(3, i => twig('digit-' + s + '-' + i, cream, [s * .725 + .096 * (i - 1), a - .239, .626],
      [s * .678 + .157 * (i - 1), a - .356 - .043 * i, .906], .079, .008));
    times(has('fin') ? 5 : 3, i => {
      const fin = has('fin'), f = fin ? 1.116 : .815;
      plume('frill-' + s + '-' + i, [s * .252, y + .111 - .065 * i, z - .071],
        [s * f * .688, y + .243 - .162 * i, z - .211],
        [s * (f - .05 * i), y + .514 - .257 * i, z - .424], fin ? .213 : .124, body, accent);
    });
    if (serpent) curve('barbel-' + s, cream, [[s * .239, y - .178, z + .594, .035],
      [s * .716, y - .307, z + .567, .03], [s * 1.07, y + .035, z + .224, .008]], accent, [0, 1, 0]);
  }
  crest(p, y + .358, z);
  if (has('ruff')) mane(p, y - .248, z - .107, .841);
  oval('cranium', body, [0, y, z], [baby ? .631 : .513, .466, .481], 1);
  const front = z + (baby ? .672 : .852);
  curve('jaw', body, [[0, y, z, .416, .31], [0, y - .168, z + .41, .308, .212],
    [0, y - .145, front, .213, .114]], accent);
  oval('chin', cream, [0, y - .314, front - .228], [.241, .106, .281]);
  for (const s of sides) {
    oval('nostril-' + s, ink, [s * .105, y - .071, front], [.042, .034, .049], 0);
    twig('fang-' + s, cream, [s * .201, y - .183, front - .04], [s * .177, y - .384, front], .057, .009);
  }
  face(p, .278, y + .047, z + .395, baby ? .144 : .103, y - .256, front);
  finish(p, y, z, y + .441, y - .73, serpent ? .323 : .546);
}

export const skyBuilders = {
  'sky8-paws': paws, 'sky8-cats': paws,
  'sky8-pasture': ungulate, 'sky8-equine': ungulate, 'sky8-giants': ungulate,
  'sky8-pocket': pocket, 'sky8-flight': bird, 'sky8-drake': dragon
};
