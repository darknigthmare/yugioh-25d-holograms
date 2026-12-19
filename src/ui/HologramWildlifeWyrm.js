import { wyrmDetails } from './HologramWildlifeWyrmProfiles.js';

const { sin, cos, PI } = Math;
const sides = [-1, 1];
const front = [0, 0, 0], axisZ = [0, 0, 1];
const ink = '#21213a', gold = '#f7b542', bone = '#fcecd3', pearl = '#fffafd';
const ice = '#99ebff', jade = '#138572', lapis = '#254391', coal = '#3d3652', plum = '#9c496a';

function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i * 2 * PI / n);
}

// A luminous core and a small, off-centre white reflection. The highlight is
// part of the original joint so it remains attached even on a moving wrist.
function jewel({ bead }, key, at, color, r) {
  const [x, y, z] = at;
  bead(key, color, at, r, 'eye');
  bead(key + '-glint', pearl, [x - r * .32, y + r * .392, z + r * .815], .226 * r, 'eye');
}

function crystal({ curve }, key, origin, vector, color, width) {
  const row = (t, r) => [...origin.map((x, i) => x + t * vector[i]), r];
  curve(key, color, [row(0, width * .427), row(.372, width), row(.68, width * .787), row(1, .015)], pearl, axisZ, 5);
}

// Each head uses a relative frame. For the small companion animals this avoids
// a second set of global coordinates and keeps the full crown on the column.
function crown(p, style, x, y, z, scale = 1) {
  const { body, accent, bead, curve, twig, oval, ring, plume } = p;
  function at(u, v, w = 0) {
    return [x + u * scale, y + v * scale, z + w * scale];
  }
  switch (style) {
    case 'horn':
      curve('unicorn', gold, [[...at(0, .1, .21), .168], [...at(0, .411, .283), .126], [...at(0, .992, .446), .014]], bone);
      repeat(3, i => ring('spiral-' + i, 'accent', at(0, .287 + .114 * i, .25 + .03 * i), .132 - i * .019,
        [PI / 2 + .271, 0, 0], .023, accent));
      break;
    case 'star':
      repeat(5, (i, a) => crystal(p, 'star-' + i, at(0, .433, .003), [sin(a) * .531, cos(a) * .52, -.118], accent, .121));
      ring('star-rim', 'accent', at(0, .433, -.053), .304 * scale, front, .037, gold);
      jewel(p, 'star-core', at(0, .424, .041), ice, .12);
      break;
    case 'pearl':
      for (const s of sides) plume('crescent-' + s, at(.353 * s, .101), at(.355 * s, .52), at(.144 * s, .784), .111, gold, accent);
      jewel(p, 'diadem', at(0, .501, .087), ice, .208);
      ring('diadem-rim', 'accent', at(0, .491, .036), .239, front, .032, gold);
      break;
    case 'bun':
      oval('knot', ink, at(0, .363, -.126), [.266, .263, .223]);
      ring('band', 'accent', at(0, .277, -.128), .245, undefined, .052, gold);
      twig('hairpin', bone, at(-.427, .374, -.108), at(.455, .535, -.106), .039, .024);
      bead('clasp', accent, at(.421, .526, -.111), .083);
      break;
    case 'beads':
      repeat(9, (i, a) => bead('circlet-' + i, i % 2 ? gold : jade, at(.372 * cos(a), .216, .309 * sin(a)), .084));
      break;
    case 'crown':
      repeat(7, (i, a) => {
        const h = .571 + .267 * cos(a * 3);
        twig('tip-' + i, gold, at(.289 * sin(a), .113, .221 * cos(a)), at(.538 * sin(a), h, .366 * cos(a)), .117, .021);
        bead('stone-' + i, accent, at(.538 * sin(a), h, .366 * cos(a)), .075, 'eye');
      });
      ring('crown-base', 'accent', at(0, .173), .334 * scale, undefined, .069, gold);
      break;
    case 'horns':
    case 'antlers':
      for (const s of sides) {
        const id = 'horn-' + s;
        curve(id, gold, [[...at(s * .213, .101), .165], [...at(s * .511, .348, -.072), .119],
          [...at(s * .676, .583, -.212), .084], [...at(s * .529, .936, -.368), .023]], bone);
        if (style === 'antlers') {
          twig(id + '-fork', bone, at(s * .601, .455, -.142), at(s * .899, .696, -.181), .074, .016);
          twig(id + '-tine', gold, at(s * .378, .233, -.041), at(s * .329, .679, -.106), .09, .026);
        }
      }
      break;
    case 'spikes':
      repeat(5, i => {
        const f = i - 2;
        crystal(p, 'spire-' + i, at(f * .107, .167, -.117),
          [f * .217, .779 - .174 * Math.abs(f), -.197], i % 2 ? accent : gold, .15);
      });
      break;
    case 'fins':
    case 'leaves':
    case 'flames': {
      const fire = style === 'flames', fin = style === 'fins';
      for (const s of sides) repeat(3, i => {
        const key = 'plume-' + s + '-' + i;
        const height = fin ? .361 - i * .163 : .885 - .245 * i;
        const f = fin ? 1.013 - .059 * i : .25 + i * .255;
        const mid = at(s * (.172 + i * .168), .254 + height * .221 - i * .086, -.074);
        curve(key, fire ? '#ef4632' : body, [[...at(s * .199, .092 - i * .095), .093],
          [...mid, .189, .074], [...at(s * f, height, -.461), .016, .034]], fire ? '#ffcf44' : accent, [0, 1, 0]);
        if (fire) bead(key + '-spark', gold, at(s * f, height + .124, -.42), .055, 'eye');
        if (style === 'leaves') twig(key + '-vein', bone, at(s * .168, .147 - i * .108, .062), mid, .022, .017);
      });
      break;
    }
  }
}

function face(p, form, x, y, z, r) {
  const { body, accent, oval, bead, curve } = p;
  const spirit = ['sage', 'oracle', 'oni'].includes(form);
  const avian = ['hawk', 'lark', 'phoenix', 'owl'].includes(form);
  const fur = ['hare', 'fox', 'wolf', 'lion', 'tiger', 'deer'].includes(form);
  const dark = ['oni', 'abyss', 'bat', 'throne', 'forge'].includes(form);
  const tint = spirit ? form === 'oni' ? coal : '#ffdfbd' : body;
  const d = r * .814;
  oval('head', tint, [x, y, z], [r, r * .93, d], 2);
  for (const s of sides) {
    const eyeX = x + s * r * .449;
    const eyeY = y + r * .045;
    const id = 'eye-' + s;
    oval(id + '-mask', ink, [eyeX, eyeY, z + d * .827], [r * .254, r * .238, r * .149], 1);
    bead(id + '-iris', dark ? '#fa675b' : accent, [eyeX, eyeY, z + d * .975], r * .156, 'eye');
    bead(id + '-catchlight', pearl, [eyeX - r * .06, eyeY + r * .047, z + d * 1.114], r * .055, 'eye');
    if (!fur) curve('brow-' + s, spirit ? coal : accent, [[x + s * r * .16, y + r * .206, z + d, .036],
      [eyeX, eyeY + r * .243, z + d * .935, .058], [x + s * r * .883, y + r * .469, z + d * .375, .012]], dark ? gold : body);
    if (fur || spirit) {
      const h = form === 'hare' ? .963 : fur ? .392 : .136;
      const w = form === 'hare' ? .621 : fur ? .765 : .502;
      curve('ear-' + s, body, [[x + s * .216, y + .102, z, .142], [x + s * w * .751, y + .153 + h * .41, z - .077, .163],
        [x + s * w, y + h + .161, z - .211, .033]], accent);
    }
  }
  if (avian) {
    curve('beak', gold, [[x, y - .056, z + d * .683, .159], [x, y - .112, z + d + .117, .132],
      [x, y - .258, z + d + .238, .014]], bone);
  } else if (spirit) {
    curve('mouth', plum, [[x - .089, y - .146, z + d * .875, .014],
      [x, y - .171, z + d * .898, .018], [x + .087, y - .146, z + d * .874, .012]], ink, [0, 1, 0], 6);
  } else {
    const length = fur ? .131 : .191;
    oval('muzzle', fur ? bone : body, [x, y - r * .328, z + d], [r * .619, r * .322, length]);
    oval('nose', ink, [x, y - r * .206, z + d + length * .857], [.088, .053, .052], 0);
    if (dark) for (const s of sides) {
      curve('tusk-' + s, bone, [[x + s * .147, y - .151, z + d + .071, .052],
        [x + s * .242, y - .062, z + d + .142, .047], [x + s * .272, y + .056, z + d + .142, .009]]);
    }
  }
}

function plumes(p, y, n, spread = .87) {
  const { curve, body, accent } = p;
  for (const s of sides) {
    const id = 'wing-' + s;
    curve(id + '-ridge', body, [[s * .227, y - .066, -.141, .197], [s * .864, y + .363, -.362, .174],
      [s * 1.522, y + spread, -.528, .032]], accent);
    repeat(n, i => {
      const t = i / (n - 1), key = id + '-flight-' + i;
      const u = y + spread - 1.624 * t;
      curve(key, i % 2 ? body : accent, [[s * .371, y - .213 * t, -.203, .114, .052],
        [s * (.926 - t * .129), y + .289 - t * .673, -.299 - t * .244, .231, .124],
        [s * (1.527 - t * .478), u, -.622 - t * .421, .018, .013]], bone, [0, 1, 0], 9);
    });
  }
}

function aura(p, kind) {
  const { body, accent, bead, ring, curve, box, oval, twig, plume } = p;
  switch (kind) {
    case 'eclipse':
    case 'sun':
    case 'halo': {
      const sun = kind === 'sun', dusk = kind === 'eclipse', y = sun ? 2.354 : 2.155;
      ring('aureole', 'accent', [0, y, -.717], 1.19, front, .072, dusk ? plum : gold);
      ring('light', 'eye', [0, y, -.719], 1.084, front, .025, accent);
      if (dusk) oval('shadow', ink, [0, y, -.795], [1.14, 1.14, .144], 2);
      repeat(sun ? 11 : dusk ? 6 : 8, (i, a) => {
        if (sun) crystal(p, 'ray-' + i, [1.133 * cos(a), y + 1.133 * sin(a), -.681],
          [.376 * cos(a), .376 * sin(a), -.016], gold, .124);
        else bead('pearl-' + i, accent, [1.19 * sin(a), y + 1.19 * cos(a), -.677], .115, 'eye');
      });
      break;
    }
    case 'cyclone':
    case 'tide':
    case 'coils':
    case 'storm': {
      const tide = kind === 'tide', fog = kind === 'cyclone';
      const count = kind === 'storm' ? 4 : kind === 'coils' ? 2 : 3;
      repeat(count, (i, a) => {
        const rows = [];
        repeat(16, k => {
          const t = k / 15, q = a + t * (fog ? 4.427 : 3.791), r = .673 + .692 * t;
          rows.push([r * sin(q), .19 + t * (tide ? 1.251 : 2.438), r * cos(q), .026 + .113 * sin(t * PI), fog ? .026 : .068]);
        });
        curve('current-' + i, tide ? lapis : body, rows, tide ? ice : accent, [0, 1, 0], 7);
        for (const k of [10, 14, 15]) bead('drop-' + i + '-' + k, tide ? ice : accent,
          [rows[k][0], rows[k][1] + .131, rows[k][2]], k === 14 ? .102 : .069, 'eye');
      });
      break;
    }
    case 'fan':
      repeat(11, i => {
        const a = (i - 5) * .251;
        const at = r => [r * sin(a), 1.761 + r * cos(a), -.643];
        twig('reed-' + i, gold, at(.18), at(1.417), .037, .023);
        curve('fan-' + i, i % 2 ? body : accent, [[...at(.464), .051, .089],
          [...at(.945), .074, .2], [...at(1.356), .044, .216]], bone, axisZ);
      });
      break;
    case 'lotus':
      repeat(10, (i, a) => plume('petal-' + i, [.062 * sin(a), .316, .088 * cos(a)],
        [.779 * sin(a), .382, .751 * cos(a)], [1.284 * sin(a), .81 + .128 * (i % 2), 1.271 * cos(a)],
        .329, i % 2 ? plum : body, '#ffd4df'));
      break;
    case 'twins':
    case 'triad':
      repeat(kind === 'twins' ? 2 : 3, i => {
        const s = i < 2 ? 2 * i - 1 : 0;
        const x = s * 1.146, y = s ? 2.573 : 3.497;
        const key = 'sprite-' + i;
        curve(key, body, [[s * .57, .818, -.672, .024], [s * 1.311, 1.583, -.709, .14],
          [x, y - .102, -.316, .179]], accent);
        oval(key + '-head', accent, [x, y, -.264], [.217, .184, .26]);
        for (const d of sides) {
          bead(key + '-eye-' + d, ink, [x + d * .095, y + .021, -.026], .042);
          twig(key + '-horn-' + d, gold, [x + d * .087, y + .121, -.301], [x + d * .146, y + .383, -.446], .051, .012);
        }
      });
      break;
    case 'snow':
    case 'crystal':
      for (const s of sides) repeat(4, i => {
        const z = -.606 + i * .309;
        crystal(p, 'geode-' + s + '-' + i, [s * .701, .161, z], [s * (.743 - .128 * i), 1.793 - .364 * i, -.231],
          i % 2 ? ice : accent, .217);
      });
      if (kind === 'snow') repeat(8, (i, a) => box('flake-' + i, 'eye',
        [1.247 * cos(a), 2.456 + .82 * sin(a), -.61], [.119, .119, .119], [a, .566, a], pearl));
      break;
    case 'beads':
      repeat(12, (i, a) => bead('prayer-' + i, i % 3 ? accent : gold, [1.188 * cos(a), 1.761 + 1.257 * sin(a), -.453], .136));
      ring('cord', 'dark', [0, 1.761, -.453], 1.207, front, .028, ink);
      break;
    case 'seals':
      repeat(5, (i, a) => {
        const at = [1.183 * sin(a), 1.422 + .519 * cos(a), 1.054 * cos(a)];
        box('votive-' + i, 'body', at, [.364, .731, .071], [-.201, a, .19], bone);
        curve('inscription-' + i, lapis, [[at[0] + .069 * sin(a), at[1] + .271, at[2] + .066 * cos(a), .024],
          [at[0] + .122 * sin(a), at[1], at[2] + .118 * cos(a), .061],
          [at[0] + .171 * sin(a), at[1] - .26, at[2] + .177 * cos(a), .019]], accent);
      });
      break;
  }
}

function spirit(p) {
  const [form, headdress, auraType] = wyrmDetails[p.anatomy];
  const { body, accent, curve, ring, oval, bead, twig } = p;
  const oni = form === 'oni', oracle = form === 'oracle', seated = auraType === 'lotus';
  const y = seated ? 2.378 : 2.674;
  const mantle = oni ? .668 : oracle ? .413 : .547;
  const hip = y - 1.426;
  if (seated) {
    oval('seat', body, [0, .799, 0], [.814, .263, .642]);
    for (const s of sides) curve('crossed-leg-' + s, body, [[s * .214, 1.121, 0, .232],
      [s * .733, .889, .113, .243], [s * .274, .847, .567, .163], [-s * .272, .862 + s * .111, .554, .111]], accent);
  } else {
    const lower = oracle ? .822 : oni ? .49 : .644;
    curve('robe', body, [[0, hip + .452, -.087, .307, .244], [0, hip - .034, -.075, .384, .312],
      [.061, .792, -.112, lower * .883, .373], [.119, .348, -.129, lower, .491]], ink, [1, 0, 0], 18);
    for (const s of sides) {
      oval('shoe-' + s, ink, [s * .279, .193, .16], [.182, .122, .326]);
      twig('leg-' + s, coal, [s * .248, .278, .129], [s * .251, .631, .044], .106, .16);
      for (const i of [1, 2]) {
        const x = s * .086 * i;
        curve('pleat-' + s + '-' + i, i === 1 ? accent : gold, [[x, hip + .057, .263, .032],
          [x * 1.353, .871, .271, .041], [x * lower * 3.5 + .11, .366, .35 - i * .031, .052]], bone);
      }
    }
  }
  curve('torso', body, [[0, hip, 0, .354, .247], [0, hip + .257, 0, .323, .25],
    [0, y - .741, 0, mantle, .332], [0, y - .419, 0, .192, .192]], accent, [1, 0, 0], 16);
  ring('sash', 'accent', [0, hip + .197, 0], .336, undefined, .069, gold);
  jewel(p, 'brooch', [0, y - .693, .347], accent, .132);
  oval('hair', oni ? ink : oracle ? body : coal, [0, y + .057, -.066], [.414, .447, .387]);
  face(p, form, 0, y, .124, .386);
  crown(p, headdress, 0, y + .096, .062, .941);
  for (const s of sides) {
    const id = 'pincer-sleeve-' + s;
    const shoulder = [s * mantle * .826, y - .642, 0];
    const palm = seated ? [s * .198, 1.662, .679] : oni ? [s * .98, 1.692, .803]
      : oracle ? [s * 1.061, 2.212 + s * .257, .401] : [s * .752, 1.939 + s * .329, .642];
    const elbow = [s * (seated ? .63 : .811), y - 1.076, .128];
    curve(id, body, [[...shoulder, .225], [...elbow, oni ? .231 : .166], [...palm, oni ? .14 : oracle ? .289 : .21]],
      accent, [1, 0, 0], 12);
    bead(id + '-palm', oni ? coal : bone, palm, oni ? .205 : .123);
    if (oni) {
      repeat(3, i => twig(id + '-digit-' + i, gold, [palm[0] + (i - 1) * .118, palm[1] + .102, palm[2] + .079],
        [palm[0] + (i - 1) * .136, palm[1] - .063, palm[2] + .212], .072, .053));
      oval(id + '-ridge', body, shoulder, [.292, .314, .292]);
    } else if (oracle) {
      jewel(p, id + '-orb', [palm[0], palm[1] + .337, palm[2] + .012], accent, .143);
      curve('braid-' + s, coal, [[s * .263, y + .246, -.079, .132], [s * .428, y - .067, .048, .092],
        [s * .631, y - .255, -.235, .115], [s * .912, y - .081, -.453, .03]], body);
    } else {
      repeat(4, i => bead('beard-' + s + '-' + i, i % 2 ? bone : gold, [s * (.077 + .066 * i),
        y - .568 + .048 * i, .334 - .023 * i], .063));
      curve('stole-' + s, accent, [[s * .178, y - .431, -.115, .088],
        [s * .534, y - .737, -.332, .163], [s * .621, hip + .107, -.512, .125],
        [s * .982, hip - .231, -.702, .059]], bone, axisZ);
    }
  }
  aura(p, auraType);
}

function warden(p) {
  const [form, horns, motif] = wyrmDetails[p.anatomy];
  const { body, accent, curve, oval, box, ring, bead, twig } = p;
  const forge = form === 'forge', sovereign = form === 'throne';
  const seated = motif === 'rider';
  const y = seated ? 2.655 : sovereign ? 2.842 : 2.69;
  const shoulder = forge ? .711 : sovereign ? .616 : .543;
  const foot = seated ? .842 : .267;
  if (seated) {
    oval('mount', body, [0, 1.089, -.204], [.617, .448, .907], 2);
    curve('mount-neck', body, [[0, 1.121, .291, .291], [0, 1.498, .699, .254], [0, 1.537, 1.019, .266]], accent);
    oval('mount-muzzle', bone, [0, 1.461, 1.273], [.227, .174, .217]);
    for (const s of sides) {
      bead('mount-eye-' + s, ink, [s * .153, 1.629, 1.221], .047);
      twig('mount-ear-' + s, accent, [s * .134, 1.661, .916], [s * .292, 1.978, .802], .11, .021);
      for (const t of sides) curve('mount-leg-' + s + t, body,
        [[s * .332, 1.074, t * .54 - .126, .193], [s * .529, .612, t * .492 - .231, .158],
          [s * .566, .11, t * .672 - .219, .121]], ink);
    }
  }
  curve('corselet', body, [[0, 1.212, 0, .256, .201], [0, 1.539, 0, .384, .271],
    [0, 1.876, .01, .371, .268], [0, y - .611, .017, shoulder, .383],
    [0, y - .337, .026, .211, .196]], accent, [1, 0, 0], forge ? 8 : 16);
  for (const s of sides) {
    const id = 'pincer-scale-' + s;
    const x = shoulder * s;
    const wrist = [s * (forge ? 1.107 : .917), 1.464 + .142 * s, .555];
    const joint = [s * .92, 1.771, .2];
    twig(id + '-arm', ink, [x * .731, y - .654, 0], joint, .197, .148);
    bead(id + '-elbow', gold, joint, .182);
    curve(id + '-bracer', body, [[...joint, .193], [wrist[0], 1.621 + .074 * s, .391, .241], [...wrist, .157]], accent);
    bead(id + '-gauntlet', ink, wrist, .15);
    oval('shoulder-' + s, body, [x, y - .593, .01], [.333, .276, .297]);
    repeat(forge ? 3 : 2, i => {
      const px = x + s * i * .063;
      box('plate-' + s + '-' + i, 'body', [px, y - .69 + .126 * i, .168], [.58, .18, .317], [.107, 0, s * .24],
        i % 2 ? accent : body);
    });
    crystal(p, 'spur-' + s, [x, y - .449, 0], [s * .491, sovereign ? .921 : .492, -.237], accent, .185);
    const knee = [s * (seated ? .689 : .471), seated ? 1.043 : .863, .197];
    twig('thigh-' + s, ink, [s * .215, 1.421, 0], knee, .212, .182);
    oval('knee-' + s, accent, knee, [.174, .172, .195]);
    twig('boot-' + s, body, knee, [s * .602, foot, .093], .191, .132);
    oval('foot-' + s, body, [s * .612, foot - .061, .213], [.191, .133, .333]);
    if (sovereign) {
      curve('cape-' + s, plum, [[x * .728, y - .597, -.218, .331, .167], [x * 1.141, 1.612, -.573, .409, .184],
        [s * .834, .521, -.817, .426, .117], [s * 1.08, .202, -1.163, .224, .061]], ink);
    }
    twig('clasp-' + s, gold, [x * .471, y - .458, .219], [0, y - .856, .418], .073, .039);
  }
  face(p, form, 0, y, .036, .416);
  crown(p, horns, 0, y + .137, 0, .93);
  jewel(p, 'breastplate', [0, y - .794, .411], accent, .144);
  ring('filigree', 'accent', [0, y - .794, .373], .175, front, .031, gold);
  if (motif === 'plumes') plumes(p, y - .421, 5);
  else if (motif === 'cave') {
    for (const s of sides) repeat(3, i => crystal(p, 'spire-' + s + '-' + i,
      [s * (.82 + .154 * i), .133, -.452], [s * .146, 1.821 - .398 * i, -.322], i % 2 ? accent : coal, .231));
  } else aura(p, motif);
}

function avian(p) {
  const [form, crest, tail] = wyrmDetails[p.anatomy];
  const { body, accent, curve, oval, bead, twig, ring } = p;
  const owl = form === 'owl', fire = form === 'phoenix', hawk = form === 'hawk';
  const y = owl ? 2.289 : fire ? 2.607 : 2.461;
  curve('body', body, [[0, 1.011, -.529, .239, .194], [0, 1.43, -.203, .423, .417],
    [0, 1.817, .061, owl ? .616 : .492, .509], [0, y - .056, .254, fire ? .187 : .296, .212]], accent, [1, 0, 0], 16);
  face(p, form, 0, y, .383, owl ? .527 : .399);
  plumes(p, 2.047, owl ? 5 : hawk ? 6 : fire ? 8 : 4, fire ? 1.167 : owl ? .494 : .875);
  for (const s of sides) {
    if (owl) ring('mask-' + s, 'accent', [s * .242, y + .021, .784], .189, front, .042, gold);
    const x = s * .298;
    twig('ankle-' + s, gold, [x, 1.383, 0], [x, 1.061, .246], .088, .047);
    repeat(3, i => twig('digit-' + s + '-' + i, bone, [x, 1.061, .246],
      [x + (i - 1) * .142, .912 + .017 * i, .497], .058, .017));
    repeat(4, i => {
      const top = 1.776 - i * .121;
      curve('bib-' + s + '-' + i, i % 2 ? bone : accent,
        [[s * .358, top + .182, .341, .094], [s * .147, top, .52 - .074 * i, .071], [0, top - .09, .534 - .081 * i, .019]], pearl);
    });
  }
  const spread = tail === 'ribbons' ? 2 : tail === 'fan' ? 4 : tail === 'circuit' ? 3 : 1;
  repeat(2 * spread + 1, i => {
    const f = (i - spread) / spread;
    const end = [f * 1.117, .151 + .381 * Math.abs(f), tail === 'stream' ? -.376 : -1.131];
    curve('train-' + i, i % 2 ? body : accent, [[0, 1.294, -.246, .162],
      [f * .481, .919, -.708, .191, .084], [f * .882, .392 + .224 * Math.abs(f), -.911, .17, .091],
      [...end, .032, .019]], bone, [1, 0, 0]);
    if (tail === 'circuit') bead('beacon-' + i, ice, end, .096, 'eye');
  });
  if (crest === 'sun' || crest === 'eclipse') aura(p, crest);
  else crown(p, crest, 0, y + .151, .319, .842);
}

function guardian(p) {
  const [form, horns, garb] = wyrmDetails[p.anatomy];
  const { body, accent, curve, oval, bead, box, ring, twig } = p;
  const shell = form === 'turtle', deer = form === 'deer', hare = form === 'hare', lion = form === 'lion';
  const tiger = form === 'tiger', wolf = form === 'wolf', fox = form === 'fox';
  const y = deer ? 2.426 : shell ? 1.628 : hare ? 2.163 : 2.04;
  const h = deer ? 1.483 : shell ? .949 : 1.192;
  const w = deer ? .541 : shell ? .875 : hare ? .571 : .682;
  curve('trunk', body, [[0, h, -.947, .27, .254], [0, h, -.464, w, w * .891],
    [0, h, .129, w * .937, w * .814], [0, h + .113, .465, w * .82, w * .864],
    [0, y - .113, .686, .294, .259]], accent, [1, 0, 0], 14);
  face(p, form, 0, y, .701, lion || tiger || hare ? .531 : .449);
  crown(p, horns, 0, y + .17, .669, shell ? .694 : .866);
  for (const s of sides) {
    for (const t of sides) {
      const key = 'leg-' + s + '-' + t;
      const lift = hare && t > 0 ? .559 : deer && s * t < 0 ? .176 : 0;
      const hip = [s * w * .632, h, t * .496];
      const knee = [s * w, h * .61 + lift * .59, t * .327 + s * .083];
      const hoof = [s * w * 1.084, .248 + lift, t * .631 + .088 * s];
      curve(key, body, [[...hip, deer ? .169 : .248], [...knee, deer ? .121 : .167],
        [...hoof, deer ? .084 : .148]], accent);
      oval(key + '-foot', deer ? ink : bone, [hoof[0], hoof[1] - .057, hoof[2] + .117],
        deer ? [.118, .127, .184] : [.229, .141, .256]);
      if (hare && t < 0) oval(key + '-haunch', body, [s * .471, .884, -.32], [.376, .481, .413]);
      if (garb === 'circuit') {
        box(key + '-plate', 'body', knee, [.291, .301, .263], [.236 * t, 0, s * .19], coal);
        bead(key + '-stud', ice, [knee[0], knee[1], knee[2] + .159], .068, 'eye');
      }
    }
    if (tiger || wolf) repeat(4, i => {
      const z = -.743 + .278 * i;
      curve('stripe-' + s + '-' + i, wolf ? gold : ink, [[s * .187, h + .58, z, .024],
        [s * .592, h + .317, z + .074, .094], [s * .649, h - .109, z + .191, .02]], ink, axisZ);
    });
    if (fox) curve('fox-cheek-' + s, bone, [[s * .217, y - .093, 1.067, .082],
      [s * .418, y - .123, .913, .124], [s * .741, y + .054, .764, .015]], accent);
    if (deer) repeat(3, i => bead('dapple-' + s + '-' + i, bone,
      [s * .516, 1.583 + (i % 2) * .122, -.506 + i * .229], .072));
  }
  if (lion) repeat(11, (i, a) => {
    const at = (r, z) => [r * sin(a), y + r * cos(a), z];
    curve('mane-' + i, i % 2 ? body : accent, [[...at(.343, .614), .185],
      [...at(.638, .45), .237], [...at(.893, .142), .039]], garb === 'fire' ? gold : jade, axisZ);
  });
  if (shell) {
    oval('carapace', body, [0, 1.274, -.291], [1.067, .85, 1.011], 2);
    ring('edge', 'accent', [0, 1.19, -.289], 1.043, undefined, .081, accent);
    repeat(8, (i, a) => {
      const x = sin(a), z = cos(a);
      curve('scute-' + i, i % 2 ? body : accent, [[x * .382, 1.866, z * .373 - .293, .227],
        [x * .689, 1.792, z * .662 - .293, .268], [x * .896, 1.387, z * .864 - .293, .129]], accent, [1, 0, 0], 6);
    });
    if (garb === 'shell') repeat(5, (i, a) => crystal(p, 'reef-' + i, [.438 * sin(a), 1.941, .319 * cos(a) - .388],
      [.311 * sin(a), .484, .266 * cos(a)], accent, .165));
  } else if (hare) {
    bead('tuft', bone, [0, h + .249, -.936], .281);
  } else {
    repeat(fox ? 3 : 1, i => {
      const key = 'tail-' + i, t = i === 0 ? 1 : -.82;
      curve(key, body, [[0, h, -.716, .121], [t * .693, h + .149, -1.173, .167],
        [t * (1.166 - i * .101), h + .683, -.893 + i * .213, fox ? .257 : .198],
        [t * (.876 + i * .219), h + 1.106 - i * .189, -.671 + i * .151, .036]], bone);
    });
  }
  switch (garb) {
    case 'leaves':
      for (const s of sides) repeat(3, i => curve('leaf-' + s + '-' + i, jade,
        [[s * .466, .121, -.552 + i * .223, .113], [s * .882, .431 + i * .212, -.79 + i * .328, .218, .103],
          [s * 1.413, .352 + i * .521, -.723, .019]], '#d5fc95', [0, 1, 0]));
      break;
    case 'dowsing':
      for (const s of sides) {
        twig('fork-' + s, gold, [s * 1.073, .151, .462], [s * 1.121, 1.191, .551], .084, .061);
        for (const t of sides) twig('branch-' + s + t, gold, [s * 1.121, 1.191, .551],
          [s * 1.121 + t * .201, 1.558, .571], .059, .037);
        jewel(p, 'drop-' + s, [s * 1.121, 1.554, .571], ice, .113);
      }
      break;
    case 'bloom':
      repeat(7, (i, a) => {
        const x = 1.161 * sin(a), z = .936 * cos(a);
        twig('stem-' + i, jade, [x, .12, z], [x, .339, z], .049, .038);
        repeat(5, (j, b) => oval('bud-' + i + '-' + j, '#ff8fbc', [x + .106 * cos(b), .345, z + .106 * sin(b)], [.089, .124, .087], 0));
        bead('pollen-' + i, gold, [x, .422, z], .071);
      });
      break;
    case 'clouds':
    case 'fire':
      for (const s of sides) repeat(5, i => {
        const x = s * (1.038 + .041 * i), z = -.826 + .396 * i;
        if (garb === 'clouds') oval('mist-' + s + i, bone, [x, .496 + .189 * cos(i), z], [.331, .269, .382], 1);
        else curve('fire-' + s + i, '#f3461d', [[x, .14, z, .243], [x * .867, .497, z, .182],
          [x * 1.078, .776 + i * .099, z - .139, .019]], gold);
      });
      break;
    case 'crystal':
      aura(p, garb);
      break;
    case 'circuit':
      for (const s of sides) {
        curve('wing-' + s + '-circuit', ink, [[s * .402, h + .238, -.266, .082], [s * 1.216, h + .344, -.436, .093],
          [s * 1.285, h + .875, -.624, .062]], coal);
        const key = 'wing-' + s + '-node';
        box(key, 'accent', [s * 1.281, h + .886, -.633], [.29, .29, .29], [.331, .761, .44], accent);
        jewel(p, key + '-light', [s * 1.281, h + .886, -.468], ice, .076);
      }
  }
}

function serpent(p) {
  const [form, horns, mantle] = wyrmDetails[p.anatomy];
  const { body, accent, curve, oval, bead, ring, plume, twig } = p;
  const bat = form === 'bat', abyss = form === 'abyss';
  const y = bat ? 2.311 : abyss ? 2.502 : 2.692;
  const r = abyss ? .484 : .381;
  const spine = [[-.931, .802, -.811, .041], [-1.158, .498, -.293, .201],
    [-.811, .331, .463, .238], [.087, .396, .735, .314], [.85, .508, .313, .362],
    [.546, .789, -.316, .389], [-.18, .983, -.287, .379], [-.474, 1.366, .09, .34],
    [-.269, y - .681, .314, abyss ? .448 : .302], [.121, y - .392, .305, .269],
    [0, y - .04, .41, .261]];
  curve('spine', body, spine, accent, axisZ, 16);
  curve('ventral', bone, [[-.359, .437, .98, .094], [.167, .442, 1.002, .129],
    [.814, .627, .512, .14], [.736, .776, -.261, .073]], gold, [0, 1, 0]);
  for (let i = 2; i < 10; i++) {
    const [x, h, z, radius] = spine[i];
    const k = 'scale-' + i;
    crystal(p, k, [x, h + radius * .467, z - radius * .522], [-.163, .293, -.316], accent, radius * .536);
    if (i >= 6 && i < 9) oval(k + '-belly', bone, [x, h, z + radius * .869], [radius * .697, .153, .132], 0);
  }
  face(p, form, 0, y, .459, r);
  crown(p, horns, 0, y + .111, .316, .877);
  for (const s of sides) {
    const id = 'pincer-claw-' + s;
    const wrist = [s * .732, y - .846, .825];
    curve(id, body, [[s * .178, y - .656, .267, .147], [s * .686, y - .696, .446, .125],
      [...wrist, .161]], accent);
    repeat(3, i => curve(id + '-finger-' + i, accent, [[...wrist, .074],
      [wrist[0] + (i - 1) * .13, wrist[1] + .05, .976, .062],
      [wrist[0] + (i - 1) * .191, wrist[1] - .07, 1.137, .013]], bone, [1, 0, 0], 6));
    if (bat) {
      const key = 'wing-' + s;
      curve(key + '-wrist', accent, [[s * .232, y - .632, -.099, .156],
        [s * 1.19, y + .349, -.411, .104], [s * 1.47, y - .697, -.713, .029]], body);
      repeat(5, i => {
        const x = s * (1.484 - i * .192);
        curve(key + '-web-' + i, body, [[s * 1.09, y + .238, -.382, .041, .087],
          [s * .681 + x * .393, y - .389, -.597, .054, .26],
          [x, y - .916 + (i % 2) * .208, -.741, .037, .035]], plum, axisZ);
      });
    } else {
      curve('barbel-' + s, gold, [[s * .223, y - .059, .891, .048],
        [s * .611, y - .314, 1.018, .037], [s * .974, y - .156, 1.069, .024],
        [s * .846, y + .187, .911, .009]], bone);
    }
  }
  if (mantle === 'skulls') {
    repeat(5, (i, a) => {
      const x = 1.142 * cos(a), h = 1.966 + 1.074 * sin(a), z = -.631;
      oval('mask-' + i, bone, [x, h, z], [.289, .332, .241]);
      for (const s of sides) {
        bead('mask-eye-' + i + s, ink, [x + s * .118, h, z + .205], .087);
        twig('mask-horn-' + i + s, accent, [x + s * .134, h + .118, z], [x + s * .226, h + .418, z - .064], .079, .012);
      }
      oval('chin-' + i, bone, [x, h - .236, z + .064], [.156, .151, .143], 0);
    });
    ring('wreath', 'accent', [0, 1.966, -.636], 1.104, front, .099, gold);
  } else if (mantle === 'jaws') {
    for (const s of sides) {
      curve('pincer-side-' + s, body, [[s * .311, 1.204, -.376, .169], [s * 1.194, 1.393, -.629, .223],
        [s * 1.356, 2.124, -.589, .19], [s * .967, 2.443, -.327, .028]], accent);
      repeat(3, i => twig('pincer-side-' + s + '-tooth-' + i, bone,
        [s * 1.323, 1.645 + i * .211, -.583], [s * .927, 1.804 + i * .169, -.526], .106, .018));
    }
  } else if (mantle === 'crescent') {
    curve('moon', gold, [[.469, 3.415, -.791, .024], [-.504, 3.229, -.794, .158],
      [-.957, 2.386, -.843, .216], [-.633, 1.361, -.919, .171], [.296, .913, -.824, .022]], bone, axisZ, 14);
    repeat(5, i => plume('droplet-' + i, [.906, 3.189 - i * .362, -.442], [.972, 3.088 - i * .362, -.482],
      [1.018, 2.936 - i * .362, -.471], .098, plum, accent));
  } else if (mantle === 'plumes') plumes(p, 2.092, 6, 1.231);
  else aura(p, mantle);
}

function coffer(p) {
  const { body, accent, curve, box, oval, bead, ring } = p;
  box('chest', 'body', [0, .868, 0], [1.873, .972, 1.272], front, body);
  box('velvet', 'dark', [0, 1.378, 0], [1.859, .143, 1.261], front, plum);
  box('lid', 'body', [0, 1.974, -.762], [1.966, 1.307, .231], [-.311, 0, 0], body);
  ring('mirror-frame', 'accent', [0, 2.017, -.62], .545, [-.311, 0, 0], .063, gold);
  oval('mirror', ice, [0, 2.017, -.636], [.493, .493, .071], 2);
  for (const s of sides) {
    for (const t of sides) {
      box('brace-' + s + t, 'accent', [s * .892, .881, t * .618], [.17, 1.162, .147], front, gold);
      bead('foot-' + s + t, gold, [s * .786, .258, t * .48], .163);
    }
    box('edge-' + s, 'accent', [0, .895 + s * .438, 0], [1.944, .097, 1.349], front, gold);
    curve('cord-' + s, accent, [[s * .591, 1.446, .183, .042], [s * 1.014, 1.41, .421, .033],
      [s * 1.231, 1.054, .639, .039], [s * 1.189, .732, .553, .029]], gold);
    crystal(p, 'drop-' + s, [s * 1.189, .732, .553], [0, -.39, .03], jade, .129);
  }
  jewel(p, 'lock', [0, .926, .716], accent, .145);
  ring('locket', 'accent', [0, .926, .697], .224, front, .054, gold);
  repeat(11, (i, a) => crystal(p, 'jewel-' + i, [.602 * cos(a), 1.416, .331 * sin(a)],
    [.213 * cos(a), .306 + .194 * sin(3 * a), .166 * sin(a)], i % 2 ? ice : accent, .134));
  curve('spirit', body, [[0, 1.464, 0, .183], [-.302, 1.919, .169, .134],
    [.216, 2.451, .21, .173], [0, 2.872, .371, .244]], accent);
  face(p, 'wyrm', 0, 2.926, .408, .381);
  crown(p, 'pearl', 0, 3.072, .251, .788);
}

export const wyrmBuilders = {
  'wyrm9-spirit': spirit,
  'wyrm9-warden': warden,
  'wyrm9-avian': avian,
  'wyrm9-guardian': guardian,
  'wyrm9-serpent': serpent,
  'wyrm9-coffer': coffer
};
