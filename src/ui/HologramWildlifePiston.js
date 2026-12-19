import { pistonPlans } from './HologramWildlifePistonProfiles.js';

const sides = [-1, 1];
const { PI, sin, cos } = Math;
const clay = '#8f5d47', steel = '#9fb5cf', black = '#19233c', brass = '#efb244', white = '#ebf5f8';
const red = '#eb474a', ink = '#263454', jade = '#34cbc0', light = '#92faff';
const front = [0, 0, 0], vertical = [PI / 2, 0, 0];
function radial(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i * 2 * PI / n);
}

// Cylindrical bearings can be mounted on a housing or directly on the
// moving assembly. Retain the joint prefix on every piece of its hub.
function hub(p, name, x, y, z, r, teeth = 0, tint = p.accent) {
  p.twig(name, black, [x, y, z - .12], [x, y, z], r, r);
  p.ring(name + '-bezel', 'accent', [x, y, z], r * .83, front, r * .128, tint);
  p.oval(name + '-lens', tint, [x, y, z + .01], [r * .54, r * .54, r * .3], 0, 'eye');
  p.bead(name + '-spark', white, [x - r * .24, y + r * .2, z + r * .25], r * .126, 'eye');
  radial(teeth, (i, a) => {
    p.box(name + '-tooth-' + i, 'body', [x + r * sin(a), y + r * cos(a), z - .03],
      [2.4 * r / teeth, .41 * r, .12], [0, 0, -a], steel);
  });
}

function vents(p, x, y, z, n, w, tint = steel) {
  p.box('grille', 'dark', [x, y, z], [w+.048, .09*n+.015, .055], front, black);
  radial(n, i => p.box('slat-' + i, 'accent', [x, y+(i-(n-1)/2)*.09, z+.039],
    [w, .041, .046], [.33, 0, 0], tint));
}

function face(p, x, y, z, r, mask = 'visor') {
  const { body, accent, oval, box, twig } = p;
  oval('helmet', body, [x, y, z], [r, r*.981, r*.898], 2);
  if (mask === 'lens') {
    hub(p, 'lens', x, y, z+r*.821, r*.565);
  } else {
    box('visor', 'dark', [x, y, z+r*.743], [r*1.72, r*.637, r*.5], front, black);
    for (const s of sides) {
      const pupil = mask === 'doll';
      oval('eye-'+s, pupil ? white : accent, [x+s*r*.392, y, z+r*.979],
        [r*(pupil ? .296 : .334), r*(pupil ? .294 : .128), r*.101], 0, 'eye');
      if (pupil) oval('iris-'+s, black, [x+s*r*.385, y-.017, z+r*1.045], [r*.14, r*.19, r*.084], 0);
      if (mask === 'cowl') twig('ear-'+s, accent, [x+s*r*.73, y+r*.24, z], [x+s*r*1.24, y+r*1.28, z-.102], r*.25, .008);
    }
    box('chin', 'accent', [x, y-r*.562, z+r*.739], [r*.671, r*.281, r*.295], [-.18, 0, 0], steel);
  }
  for (const s of sides) twig('servo-'+s, steel, [x+s*.781*r, y, z], [x+s*r*1.075, y, z], r*.338, r*.27);
}

// Attachment points remain local to the model. The same raised claw can
// clasp a wheel on a loader, a winding key on a toy or a pair of shears.
function fitting(p, y, z = 0) {
  const { trim, body, accent, twig, ring, bead, oval, box, plate, curve } = p;
  const at = (x, h, d = 0) => [x, y+h, z+d];
  const arc = (n, r, offset = 0) => radial(n, (i, a) => {
    a += offset;
    box('ray-'+i, 'accent', at(sin(a)*r, cos(a)*r), [.068, .252, .088], [0, 0, -a], accent);
  });
  const wheel = (s, h, size) => {
    twig('tire-'+s, black, at(s*.72, h), at(s*.985, h), size, size);
    twig('rim-'+s, accent, at(s*.97, h), at(s*1.016, h), size*.69, size*.63);
  };
  switch (trim) {
    case 'halo': case 'sun': case 'portal': case 'orbits': case 'storm': {
      const radius = trim === 'halo' ? .516 : trim === 'sun' ? .703 : 1.091;
      const lift = trim === 'halo' ? .554 : trim === 'sun' ? .071 : -.396;
      const pivot = at(0, lift, -.521);
      ring('aureole', 'accent', pivot, radius, trim === 'halo' ? vertical : front, .062, accent);
      ring('inner-halo', 'glow', pivot, radius*.817, front, .042, accent);
      if (trim === 'orbits') ring('orbit', 'accent', pivot, 1.24, [.65, .134, .73], .053, steel);
      if (trim === 'storm') for (const s of sides) plate('spark-'+s, accent, at(s*.82, -.67, -.306),
        [[0, .78], [.301, .837], [.096, .18], [.314, .263], [-.069, -.537], [.052, -.014], [-.112, -.071]], s);
      radial(trim === 'sun' ? 15 : 6, (i, a) => {
        const x = radius*sin(a), h = lift+radius*cos(a);
        if (trim === 'sun') twig('sun-'+i, brass, at(x, h, -.501), at(x*1.404, h*1.404, -.507), .083, .009);
        else bead('satellite-'+i, white, at(x, h, -.49), trim === 'portal' ? .101 : .062, 'eye');
      });
      return;
    }
    case 'orbs': case 'bubbles': case 'beads': case 'pins':
      for (const s of sides) radial(4, (i, a) => {
        const h = -.8+i*.35;
        const x = s*(.953+.16*sin(a));
        if (trim === 'pins') twig('pin-'+s+i, white, at(x, h-.324), at(x, h+.027), .111, .032);
        bead('orb-'+s+i, trim === 'beads' ? brass : trim === 'pins' ? red : accent,
          at(x, h, .183*cos(a)), trim === 'beads' ? .103 : .166, trim === 'bubbles' ? 'glow' : 'accent');
      });
      return;
    case 'prism': case 'triangle': case 'star': case 'cross':
      if (trim === 'triangle') {
        radial(3, (i, a) => twig('tri-'+i, accent, at(.573*sin(a), .348+.573*cos(a)),
          at(.573*sin(a+2*PI/3), .348+.573*cos(a+2*PI/3)), .056));
      } else if (trim === 'prism') {
        twig('prism', accent, at(0, .224), at(0, .598), .238, .01);
        twig('prism-base', white, at(0, .236), at(0, -.045), .23, .013);
      } else {
        const n = trim === 'star' ? 5 : 4;
        radial(n, (i, a) => twig('star-'+i, brass, at(0, .258), at(sin(a)*.487, .258+.487*cos(a)), .154, .009));
      }
      return;
    case 'crown': case 'crest': case 'bonnet':
      twig('coronet', trim === 'bonnet' ? white : brass, at(0, -.124), at(0, .136), .319, trim === 'bonnet' ? .553 : .38);
      radial(trim === 'crest' ? 3 : 7, (i, a) => {
        const x = .356*sin(a), d = .356*cos(a);
        twig('crest-'+i, trim === 'bonnet' ? accent : brass, at(x, .096, d), at(x*1.28, .393, d*1.27), .118, .014);
        bead('pearl-'+i, accent, at(x*1.28, .393, d*1.27), .053, 'eye');
      });
      return;
    case 'petals': case 'rotor': case 'fan': case 'shuriken': case 'lotus':
      radial(trim === 'fan' ? 5 : trim === 'rotor' ? 3 : trim === 'shuriken' ? 4 : 8, (i, a) => {
        if (trim === 'fan') a = (i-2)*.4;
        const pt = (r, t = 0) => at(sin(a+t)*r, .181+cos(a+t)*r, -.302);
        if (trim === 'petals' || trim === 'lotus') p.plume('petal-'+i, pt(0), pt(.363, .16), pt(.625), .163, body, accent);
        else twig('blade-'+i, accent, pt(.018), pt(.804, .16), .139, trim === 'shuriken' ? .012 : .063);
      });
      hub(p, 'rotor', 0, y+.183, z-.23, .179);
      return;
    case 'retinue':
      for (const s of sides) {
        const x = s*1.182;
        face(p, x, y-.424, z+.16, .224, 'lens');
        twig('satellite-body-'+s, body, at(x, -.619, .156), at(x, -.911, .156), .169, .234);
        for (const t of sides) bead('satellite-foot-'+s+t, steel, at(x+t*.133, -.938, .236), .103);
      }
      return;
    case 'fire': case 'plume':
      for (const s of sides) radial(3, i => {
        const x = s*(.522+.332*i), h = i === 1 ? .774 : .451;
        p.plume('flare-'+s+i, at(x, -.65, -.354), at(x+s*.134, -.026, -.431),
          at(x-s*.091, h, -.391), .193, trim === 'fire' ? red : body, accent);
      });
      return;
    case 'strings': case 'chains':
      twig('bar', steel, at(-1.23, .603), at(1.23, .603), .055);
      for (const s of sides) for (const n of [0, 1]) {
        const x = s*(n ? .91 : .415);
        twig('string-'+s+n, white, at(x, .589), at(s*(n ? .989 : .349), -.862, n ? .226 : .032), .019);
        if (trim === 'chains') radial(4, i => oval('link-'+s+n+i, steel, at(x, .37-.318*i), [.073, .115, .063], 0));
      }
      return;
    case 'rider':
      twig('pilot-body', ink, at(0, -.147), at(0, .211), .183, .236);
      face(p, 0, y+.377, z, .219);
      for (const s of sides) twig('pilot-arm-'+s, steel, at(s*.164, .137), at(s*.298, -.136, .273), .061);
      return;
    case 'capsule':
      for (const s of sides) {
        oval('pod-'+s, red, at(s*.973, -.131, .132), [.199, .263, .335], 1);
        ring('band-'+s, 'accent', at(s*.973, -.136, .132), .221, front, .033, white);
      }
      return;
    case 'sprocket': case 'lens': case 'lamp': case 'beacon':
      hub(p, 'beacon', 0, y+.131, z, .32, trim === 'sprocket' ? 10 : 0, trim === 'lamp' ? brass : accent);
      if (trim === 'lens') ring('optics', 'body', at(0, .131, .086), .329, front, .044, steel);
      if (trim === 'beacon') arc(8, .419);
      return;
    case 'wheels': case 'rollers':
      for (const s of sides) wheel(s, -1.01, trim === 'wheels' ? .421 : .283);
      return;
    case 'pendulum':
      twig('arm', steel, at(.042, .307, .251), at(.361, -.943, .651), .044);
      plate('pendulum', accent, at(.374, -.927, .606), [[-.449, -.19], [0, .098], [.491, -.116], [.224, -.312], [-.147, -.366]], 1, .145);
      bead('pendulum-hinge', brass, at(.042, .311, .235), .152);
      return;
    case 'horns': case 'ears': case 'forks': case 'thorn': case 'branches':
      for (const s of sides) {
        const x = trim === 'thorn' ? .141 : trim === 'ears' ? .214 : .296;
        const w = trim === 'ears' ? .499 : trim === 'forks' ? 1.061 : .863;
        curve('horn-'+s, trim === 'branches' ? body : brass, [[s*x, y-.202, z, .153], [s*w*.84, y+.047, z, .129],
          [s*w, y+.457, z-.143, .018]], accent);
        if (trim === 'branches' || trim === 'forks') twig('twig-'+s, accent, at(s*w*.838, .022), at(s*w*1.38, .327), .079, .023);
      }
      return;
    case 'bat': case 'feathers': case 'wings': case 'fins': case 'flippers': case 'sail':
      for (const s of sides) {
        const wing = 'wing-'+s+'-';
        const height = trim === 'bat' ? .659 : trim === 'feathers' ? .891 : trim === 'fins' ? .038 : trim === 'flippers' ? -.49 : .47;
        const pt = (x, h, d) => [s*x, y-.494+height*x+h, z+d-.386];
        if (trim === 'bat' || trim === 'sail') plate(wing+'membrane', body, at(s*.24, -.523, -.472),
          [[0, 0], [.74, 1.301], [1.194, .621], [1.22, -.157], [.77, .091], [.58, -.324], [.238, -.151]], s);
        radial(trim === 'feathers' ? 6 : 4, i => {
          p.plume(wing+i, pt(.234, -.283, -.056), pt(.922, .244-i*.185, -.184),
            pt(1.482-i*.076, .166-i*.286, -.307), .151, i%2 ? steel : body, accent);
        });
      }
      return;
    case 'boosters': case 'pods': case 'plasma': case 'pipes':
      for (const s of sides) radial(trim === 'pipes' ? 3 : trim === 'boosters' ? 2 : 1, i => {
        const x = s*(.682+i*.252);
        twig('cell-'+s+i, steel, at(x, -.876, -.389), at(x, .346-.183*i, -.41), .153, .125);
        bead('signal-'+s+i, accent, at(x, .329-.183*i, -.404), .126, 'eye');
        if (trim === 'plasma' || trim === 'pods') hub(p, 'pod-'+s, x, y-.236, z+.122, .246);
      });
      return;
    case 'coils': case 'waves': case 'cables': case 'cascade':
      for (const s of sides) {
        const points = Array.from({length : 8}, (_, i) => [
          s*(.753+.389*sin(i*.645)), y+.223-i*.239, z-.113+.281*cos(i*1.34), .091-i*.008
        ]);
        curve('sweep-'+s, trim === 'cables' ? ink : steel, points, accent);
        if (trim === 'coils' || trim === 'waves') radial(3, i => ring('pulse-'+s+i, 'accent', at(s*.915, -.123-i*.287), .273, vertical, .036, accent));
      }
      return;
  }
  tool(p, y, z);
}

// Secondary tools attach to the same chassis. Tapered shapes and closed
// profiles keep their silhouettes from the side in the rotatable gallery.
function tool(p, y, z) {
  const { trim, accent, body, twig, plate, box, bead, oval, ring } = p;
  const at = (x, h, d = 0) => [x, y+h, z+d];
  switch(trim) {
    case 'board':
      box('deck', 'body', [0, .204, .059], [1.68, .105, .874], [0, .369, 0], body);
      for (const s of sides) {
        box('rail-'+s, 'accent', [s*.733, .267, -s*.287], [.227, .133, .816], [0, .369, -s*.324], steel);
        for (const t of sides) twig('wheel-'+s+t, accent,
          [s*.453, .123, t*.162-s*.17], [s*.54, .123, t*.363-s*.17], .103);
      }
      break;
    case 'dice': case 'cork': case 'ball': case 'globe':
      if (trim === 'dice') {
        box('die', 'accent', at(0, .224), [.573, .573, .573], front, white);
        bead('pip', red, at(0, .224, .287), .109);
        for (const s of sides) bead('pip-side-'+s, black, at(.281, .224+s*.122, .069), .056);
      } else if (trim === 'cork') twig('stopper', brass, at(0, .092), at(0, .578), .229, .269);
      else {
        const r = trim === 'ball' ? .346 : .602;
        oval('globe', body, at(0, r-.066), [r, r, r], 2);
        for (const a of [0, .9, -.9]) ring('meridian-'+a, 'accent', at(0, r-.066), r, [.34, a, .44], .033, accent);
      }
      break;
    case 'spikes': case 'shards': case 'quartz': case 'cracks':
      radial(trim === 'spikes' ? 12 : 7, (i, a) => {
        const h = trim === 'cracks' ? .294 : .765;
        twig('cluster-root-'+i, ink, at(.311*sin(a), -.419+.311*cos(a)),
          at(.741*sin(a), -.419+.741*cos(a)), .044, .079);
        twig('cluster-'+i, trim === 'shards' ? accent : steel, at(.741*sin(a), -.419+.741*cos(a)),
          at((.669+h)*sin(a), -.419+(.669+h)*cos(a), .149), .153, .014);
      });
      break;
    case 'drill': case 'hook': case 'ram': case 'key': case 'wedge':
    case 'wrench': case 'spanner': case 'left': case 'scroll': case 'fist': case 'satchel': {
      const s = trim === 'left' ? -1 : 1;
      const arm = (h, d = 0) => at(s*.922, h, .548+d);
      twig('tool-link', ink, at(s*.241, -.857, .047), arm(-.946), .117, .084);
      bead('tool-lock', accent, arm(-.946), .142);
      twig('tool-post', steel, arm(-1.178), arm(.322), .083, .076);
      if (trim === 'drill' || trim === 'ram') {
        radial(5, i => twig('bit-'+i, i%2 ? steel : accent, arm(-.122+i*.174), arm(.092+i*.174),
          .349-(trim === 'drill' ? i*.063 : 0), trim === 'drill' ? .227-i*.05 : .322));
      } else if (trim === 'hook') {
        p.curve('hook', brass, [[.922, y-.886, z+.545, .117], [.768, y-1.355, z+.533, .083], [.45, y-1.219, z+.57, .022]], steel);
      } else if (trim === 'key') {
        ring('key-bow', 'accent', arm(.452), .209, front, .074, brass);
        for (const h of [-.903, -1.104]) box('bit-'+h, 'accent', arm(h), [.499, .132, .125], front, brass);
      } else if (trim === 'wedge') {
        plate('wedge', steel, arm(.043), [[-.274, .183], [.332, .435], [.558, .14], [.452, -.367], [-.182, -.159]], 1, .133);
      } else if (trim === 'wrench' || trim === 'spanner') {
        for (const sign of sides) p.curve('spanner-'+sign, steel,
          [[.922, y+.108, z+.531, .093], [.922+sign*.243, y+.369, z+.548, .126],
            [.922+sign*.151, y+.58, z+.553, .046]], accent);
      } else if (trim === 'scroll') {
        box('scroll', 'body', arm(-.284, .073), [.732, 1.121, .076], front, white);
        for (const h of [-.831, .257]) twig('roll-'+h, clay, at(.466, h, .623), at(1.364, h, .623), .103);
        vents(p, .914, y-.116, z+.675, 4, .361, ink);
      } else {
        box('case', 'body', arm(-.314), [.556, .582, .48], front, trim === 'satchel' ? clay : body);
        if (trim === 'satchel') hub(p, 'lock', .922, y-.336, z+.818, .129);
        else radial(4, i => box('digit-'+i, 'accent', at(s*(.718+i*.134), -.206, .827), [.112, .281, .237], front, steel));
      }
      break;
    }
    case 'recycling': case 'crescent': case 'magnet': case 'harp':
      if (trim === 'crescent') {
        oval('moon', accent, at(0, .176), [.47, .47, .13]);
        oval('shadow', ink, at(.12, .272, .131), [.399, .412, .092]);
      } else {
        for (const s of sides) {
          const tint = trim === 'magnet' ? (s === 1 ? red : steel) : brass;
          p.curve('arch-'+s, tint, [[0, y-.178, z, .113], [s*.335, y-.012, z, .137], [s*.379, y+.483, z, .102]], tint);
        }
        if (trim === 'harp') radial(5, i => twig('string-'+i, brass, at(.125*i-.25, -.144), at(.125*i-.25, .438), .015));
        if (trim === 'recycling') radial(3, (i, a) => twig('return-'+i, jade, at(.441*sin(a), .167+.441*cos(a)),
          at(.431*sin(a+.708), .16+.441*cos(a+.708)), .123, .013));
      }
      break;
    case 'ribbon': case 'scarf': case 'oil':
      for (const s of sides) p.plume('stream-'+s, at(0, .053), at(s*.547, .29, -.112),
        at(s*1.092, trim === 'scarf' ? .47 : -.413, -.231), trim === 'ribbon' ? .251 : .139, trim === 'oil' ? ink : red, accent);
      break;
    case 'siren': case 'bars': case 'labyrinth': case 'elastic': case 'iron':
      box('bar', 'dark', at(0, .106), [1.141, .163, .301], front, steel);
      if (trim === 'siren') for (const s of sides) oval('lamp-'+s, s === 1 ? red : light, at(s*.288, .211), [.181, .153, .151], 0, 'eye');
      else if (trim === 'bars' || trim === 'labyrinth') vents(p, 0, y+.137, z+.161, 3, .678, accent);
      else for (const s of sides) twig('band-'+s, accent, at(s*.572, .08), at(0, -.644, .297), .029);
      break;
    case 'throne': case 'columns': case 'towers': case 'terraces': case 'citadel': case 'rampart':
      for (const s of sides) {
        const h = trim === 'throne' ? .698 : trim === 'citadel' ? .463 : .212;
        box('keep-'+s, 'body', at(s*.879, -.312, -.394), [.553, 1.04+h, .691], front, body);
        radial(3, i => box('battlement-'+s+i, 'accent', at(s*(.681+.2*i), .301+h*.5, -.206),
          [.161, .304, .239], front, i === 1 ? accent : steel));
        vents(p, s*.879, y-.284, z-.025, 5, .31);
      }
      break;
    case 'bones': case 'drum': case 'bells': case 'lanterns': case 'bamboo':
      for (const s of sides) {
        const x = s*.913;
        twig('mount-'+s, steel, at(s*.239, -.274, -.131), at(x, -.236), .073);
        const r = trim === 'drum' ? .311 : trim === 'bamboo' ? .121 : .177;
        twig('pipe-'+s, trim === 'bamboo' ? jade : brass, at(x, -.694), at(x, .231), r, trim === 'bells' ? .057 : r);
        for (const h of [-.711, -.168, .238]) twig('lip-'+s+h, white, at(x, h), at(x, h+.062), r*1.153);
        if (trim === 'lanterns' || trim === 'bells') bead('bulb-'+s, accent, at(x, -.747), r, 'eye');
      }
      break;
    case 'shears': case 'jaws': case 'blades': case 'scoops': case 'trap':
      for (const s of sides) {
        const x = s*(trim === 'trap' ? .362 : .821);
        const w = trim === 'scoops' ? .239 : .093;
        for (const t of sides) {
          const key = 'pincer-cutter-'+s+'-blade-'+(t<0 ? 'inner' : 'outer');
          const h = trim === 'shears' ? .326 : trim === 'blades' ? .646 : -.98;
          const sign = trim === 'jaws' ? -1 : 1;
          plate(key, steel, at(x, -.76, .467),
            [[-w, 0], [.059, -.096], [.267, sign*h*.66], [.336, sign*h], [.127, sign*h*.661]], t, .109);
        }
        hub(p, 'pincer-bolt-'+s, x, y-.746, z+.564, .154);
      }
      break;
    case 'arms': case 'paws': case 'struts':
      for (const s of sides) radial(trim === 'arms' ? 3 : 1, i => {
        const pt = at(s*(1.106+.153*i), .104-.436*i, .12);
        twig('limb-'+s+i, steel, at(s*.269, -.693), pt, .123, .093);
        bead('paw-'+s+i, body, pt, .171);
        radial(3, n => twig('nail-'+s+i+n, accent, [pt[0]+(n-1)*.064, pt[1], pt[2]],
          [pt[0]+(n-1)*.13, pt[1]-.098, pt[2]+.334], .051, .012));
      });
      break;
    case 'puzzle': case 'panels': case 'chariot': case 'banners': case 'shield': case 'plates':
      for (const s of sides) {
        const x = s*.942;
        if (trim === 'plates' || trim === 'shield' || trim === 'chariot') {
          hub(p, 'disk-'+s, x, y-.452, z+.46, .418, trim === 'chariot' ? 8 : 0);
        } else {
          const sign = trim === 'banners' ? 1 : -1;
          twig('post-'+s, steel, at(x, -1.337), at(x, .478), .039);
          plate('panel-'+s, trim === 'banners' ? red : body, at(x, 0, .033), [
            [-.12, .392], [.407, .322], [.227, -.04], [.451, -.446], [.038, -.308*sign], [-.117, -.414]], s, .107);
          bead('rivet-'+s, accent, at(x+.089*s, .156, .141), .071, 'eye');
        }
      }
      break;
  }
}

// Different gaits place solid joints, not a scale transform of an idle pose.
// Feet stay flat on the field. The arm prefix binds to the shared shader pivot.
function legs(p, waist, width, heavy = false) {
  const { pose, body, accent, twig, box, bead } = p;
  const walking = ['stride', 'march', 'launch', 'reach', 'surge'].includes(pose);
  const hover = ['hover', 'flight', 'lift'].includes(pose);
  for (const s of sides) {
    const x = width*s;
    const foot = [x*(pose === 'brace' || pose === 'crouch' ? 1.66 : 1.209), hover ? .57 : .279, walking ? s*.381 : .066];
    const hip = [x, waist, 0];
    const knee = [x*(pose === 'crouch' ? 1.826 : 1.318), (waist+foot[1])*.489+(walking ? .182*s : 0),
      foot[2]+(pose === 'crouch' ? .389 : .163)];
    twig('femur-'+s, steel, hip, knee, heavy ? .221 : .134, .113);
    bead('pivot-'+s, black, knee, heavy ? .251 : .172);
    twig('boot-'+s, body, knee, foot, heavy ? .274 : .198, heavy ? .188 : .126);
    box('foot-'+s, 'body', [foot[0], foot[1]-.067, foot[2]+.103],
      [heavy ? .491 : .379, .273, .602], [0, -s*.145, 0], body);
    box('insole-'+s, 'accent', [foot[0], foot[1]-.173, foot[2]+.134],
      [heavy ? .532 : .399, .079, .589], [0, -s*.145, 0], accent);
    box('knee-cap-'+s, 'accent', [knee[0], knee[1], knee[2]+.179], [.213, .236, .153], [.236, 0, 0], accent);
  }
}

function arms(p, y, span, heavy = false) {
  const {pose, accent, body, twig, bead, box} = p;
  for (const s of sides) {
    const key = 'upper-arm-'+s;
    const shoulder = [span*s, y, 0];
    const spread = ['open', 'hover', 'flight'].includes(pose);
    const raised = pose === 'lift' || (pose === 'launch' && s>0);
    const reach = pose === 'reach' && (p.trim === 'left' ? s<0 : s>0);
    const elbow = [s*(spread ? 1.062 : span+.199), y+(raised ? .206 : spread ? -.091 : -.448), reach ? .44 : .114];
    const wrist = spread ? [s*1.282, y+.181, .465] : raised ? [s*.771, y+.738, .466]:
      reach ? [s*.727, y-.237, 1.055] : [s*(pose === 'brace' ? .367 : pose === 'curtsy' ? .306 : .914),
        y-(pose === 'droop' ? .987 : pose === 'brace' ? .4 : .779), pose === 'droop' ? .173 : .553];
    twig(key+'-sleeve', black, shoulder, elbow, .128, .116);
    bead(key+'-hinge', steel, shoulder, heavy ? .265 : .192);
    box(key+'-cap', 'body', shoulder, [heavy ? .594 : .414, .323, .571], [.061, 0, -s*.178], body);
    bead(key+'-elbow', accent, elbow, .144);
    twig(key+'-shell', body, elbow, wrist, heavy ? .231 : .164, heavy ? .24 : .113);
    box(key+'-hand', 'body', wrist, [heavy ? .355 : .232, .282, .271], front, black);
    radial(3, i => box(key+'-finger-'+i, 'accent', [wrist[0]+(i-1)*.077, wrist[1], wrist[2]+.131],
      [.063, .176, .102], front, accent));
  }
}

function biped(p) {
  const {kind, form, pose, body, accent, box, twig, oval, plate} = p;
  const giant = kind === 'giant' || kind === 'sovereign' || kind === 'sentinel';
  const low = pose === 'crouch' || pose === 'curtsy';
  const high = pose === 'hover' || pose === 'flight';
  const waist = low ? .956 : high ? 1.548 : 1.318;
  const y = waist+.907;
  const w = giant ? .622 : kind === 'doll' ? .286 : kind === 'psychic' ? .341 : .433;
  legs(p, waist, w*.716, giant);
  twig('spine', black, [0, waist-.041, 0], [0, y+.453, 0], w*.537, w*.447);
  twig('pelvis', body, [0, waist-.137, 0], [0, waist+.15, 0], w*.576, w);
  p.ring('belt', 'accent', [0, waist+.105, 0], w, vertical, .049, steel);
  const chest = [0, y-.205, 0];
  const slender = kind === 'doll' || kind === 'recital' || kind === 'automaton';
  if (slender) {
    twig('tunic', body, [0, waist+.091, 0], [0, y+.016, 0], w*.69, w*1.087);
    const flare = ['porcelain', 'marquis', 'chief', 'dancer', 'merchant', 'sage'].includes(form);
    if (flare) {
      twig('robe', body, [0, waist+.122, 0], [0, waist-.451, 0], w*.793, w*1.709);
      p.ring('hem', 'accent', [0, waist-.431, 0], w*1.663, vertical, .059, accent);
      radial(8, (i, a) => twig('pleat-'+i, i%2 ? steel : accent,
        [sin(a)*w*.77, waist+.093, cos(a)*w*.77], [sin(a)*w*1.74, waist-.431, cos(a)*w*1.74], .032, .043));
    }
  } else {
    box('chest', 'body', chest, [w*2, .695, .731], [.136, 0, 0], body);
    for (const s of sides)plate('collar-'+s, accent, [0, y-.11, .345],
      [[0, .106], [w, .357], [w, .063], [0, -.214]], s, .065);
  }
  arms(p, y, w+.143, giant);
  const r = form === 'egg' ? .551 : kind === 'doll' ? .393 : form === 'probe' ? .271 : form === 'master' ? .428 : .341;
  const top = y+.411;
  const animal = ['lion', 'bull', 'chimera'].includes(form);
  if (form === 'chest') {
    box('coffer', 'body', [0, top, 0], [.937, .632, .625], front, body);
    box('lid', 'accent', [0, top+.276, -.173], [.968, .17, .666], [-.65, 0, 0], steel);
    vents(p, 0, top, .312, 3, .776, accent);
  } else {
    face(p, 0, top, .053, r, kind === 'doll' ? 'doll' : kind === 'psychic' || ['scout', 'furnace', 'overlord'].includes(form) ? 'lens':
      ['medic', 'sage', 'marshal', 'gauntlet'].includes(form) ? 'visor' : 'cowl');
    if (animal) {
      oval('muzzle', white, [0, top-.176, .423], [.279, .207, .241]);
      p.bead('nose', black, [0, top-.096, .641], .108);
    }
  }
  hub(p, 'chest-circuit', 0, y-.295, slender ? w+.04 : .451, giant ? .299 : .183,
    ['scrap', 'harness', 'knight', 'sage', 'monarch', 'master'].includes(form) ? 8 : 0);
  if (kind === 'doll') {
    for (const s of sides) twig('thread-'+s, brass, [s*.731, y-.34, .091], [s*.531, top+.76, -.063], .014);
    twig('marionette', steel, [-.806, top+.76, -.063], [.806, top+.76, -.063], .044);
    if (form === 'marquis') for (const s of sides) oval('frill-'+s, accent, [s*.211, top-.249, .306], [.226, .112, .12]);
  } else if (kind === 'automaton') {
    for (const s of sides)radial(form === 'chief' ? 5 : 3, i => box('lamella-'+s+i, 'body',
      [s*(w+.051*i), waist+.05-i*.123, .124], [.226, .146, .543], [0, 0, s*.138], i%2 ? body : brass));
    twig('brim', clay, [0, top+.277, 0], [0, top+.397, 0], .581, .224);
  } else if (kind === 'psychic') {
    for (const s of sides) {
      p.curve('feed-'+s, black, [[s*.212, top+.123, 0, .063], [s*.521, top+.025, -.111, .059],
        [s*.618, y-.219, -.153, .063], [s*.257, waist+.318, .193, .057]], accent);
    }
    vents(p, 0, waist+.246, .302, 2, .359);
  } else if (kind === 'recital') {
    for (const s of sides) {
      twig('resonator-'+s, brass, [s*.424, y-.354, -.377], [s*.843, top+.196, -.446], .081, .317);
      p.ring('mouth-'+s, 'accent', [s*.844, top+.196, -.446], .319, [PI/2, 0, -s*.397], .031, accent);
    }
  } else if (kind === 'sovereign' || kind === 'celestial') {
    for (const s of sides) plate('wing-'+s+'-cloak', kind === 'celestial' ? accent : body, [0, y, -.572],
      [[.053, .066], [.978, .373], [1.317, -1.629], [.471, -1.196], [.093, -1.331]], s, .086);
  } else if (giant) {
    for (const s of sides) vents(p, s*.599, y+.037, .293, 3, .349);
  }
  if (form === 'triad' || form === 'cluster')for (const s of sides)hub(p, 'side-core-'+s, s*.558, y-.35, .383, .166);
  if (form === 'furnace' || form === 'marshal' || form === 'tower')for (const s of sides)twig('stack-'+s, steel,
    [s*.518, y-.196, -.227], [s*.518, top+.306, -.284], .146, .107);
  if (form === 'seraph')for (const s of sides)radial(4, i => p.plume('wing-'+s+'-'+i,
    [s*.263, y, -.267], [s*.922, top-.162*i, -.404], [s*1.463, top+.598-.365*i, -.611], .152, body, accent));
  fitting(p, top+r*.826);
}

function compact(p) {
  const { kind, form, pose, body, accent, box, oval, twig, plate } = p;
  const y = pose === 'roll' ? (form === 'iron' ? 1.527 : 1.324) : pose === 'eclipsed' ? 1.291 : pose === 'hover' ? 1.896 : 1.613;
  const round = kind === 'orb', r = round ? .787 : .588;
  if (form === 'barrel' || form === 'keg') {
    twig('barrel', body, [0, y-.663, 0], [0, y+.622, 0], r, r);
    for (const sign of sides) p.ring('band-'+sign, 'accent', [0, y+.489*sign, 0], r, vertical, .055, steel);
    for (const s of sides) vents(p, s*.28, y-.308, .537, 2, .243);
  } else if (form === 'cube' || form === 'helper') {
    box('case', 'body', [0, y, 0], [1.111, 1.035, .836], [.087, 0, 0], body);
    box('bumper', 'dark', [0, y-.383, 0], [1.26, .209, .972], front, black);
    vents(p, 0, y-.293, .48, 2, .534);
  } else {
    oval('sphere', body, [0, y, 0], [r, r, r], 2);
    for (const a of [-.78, .78])p.ring('seam-'+a, 'accent', [0, y, 0], r, [a, .316, .514], .043, steel);
    if (form === 'tuft') radial(21, (i, a) => twig('tuft-'+i, body, [r*.826*sin(a), y+r*.829*cos(a), 0],
      [r*1.278*sin(a+.214), y+r*1.242*cos(a+.214), .151], .162, .007));
    if (form === 'comet')twig('tail', accent, [0, y, -.131], [0, y+.487, -1.387], .411, .012);
  }
  const screen = form === 'cube' || form === 'helper';
  hub(p, 'optics', 0, y+.097, screen ? .527 : r+.032, round ? .367 : .251, form === 'iron' ? 12 : 0);
  if (!round || kind === 'swarm') {
    for (const s of sides) {
      const key = 'pincer-hand-'+s;
      const wrist = [s*(pose === 'open' ? 1.277 : .897), y+(pose === 'launch' ? .669 : pose === 'reach' ? .231 : -.243), .294];
      twig(key+'-arm', black, [s*.37, y+.138, 0], wrist, .081);
      p.bead(key+'-hand', body, wrist, .198);
      for (const t of sides)twig(key+'-pad-'+t, steel, [wrist[0], wrist[1]+t*.093, .316],
        [wrist[0]+s*.077, wrist[1]+t*.149, .695], .079, .024);
      if (pose !== 'roll') {
        twig('shin-'+s, steel, [s*.221, y-.381, 0], [s*.316, y-1.026, 0], .116, .074);
        oval('shoe-'+s, body, [s*.325, y-1.076, .105], [.276, .169, .409]);
      }
    }
  }
  if (kind === 'swarm')for (const s of sides)plate('satellite-'+s, steel, [s*.59, y+.206, -.313],
    [[-.131, .198], [.531, .812], [.842, .639], [.568, .083]], s, .133);
  fitting(p, y+r*.861);
}

// Underframes are real axle pairs. The cabin, venting and front assembly
// stay aligned whether the body runs on exposed wheels, treads or legs.
function vehicle(p) {
  const {kind, form, pose, body, accent, box, twig, plate} = p;
  const crane = kind === 'industrial', ship = kind === 'vessel';
  const low = form === 'racer' || form === 'rover', stilt = form === 'walker' || form === 'amphibian';
  const h = stilt ? 1.372 : ship ? 1.379 : low ? .929 : 1.051;
  const l = ship ? 1.303 : low ? 1.166 : 1.047;
  box('chassis', 'dark', [0, h-.201, 0], [1.624, .348, 2*l], front, ink);
  box('body', 'body', [0, h+.053, .056], [1.744, low ? .341 : .511, 1.81*l], front, body);
  for (const s of sides) {
    if (stilt)for (const d of sides) {
      const knee = [s*(pose === 'drive' ? .957 : 1.186), .803, d*.894];
      const foot = [s*.978, .271, d*.804+.174*s];
      twig('stride-'+s+d, black, [s*.667, h, d*.716], knee, .154);
      p.bead('joint-'+s+d, accent, knee, .207);
      twig('leg-'+s+d, body, knee, foot, .206, .122);
      box('heel-'+s+d, 'accent', foot, [.46, .269, .724], front, steel);
    } else if (ship) {
      plate('gunwale-'+s, body, [0, h-.387, .932], [[.014, -.34], [.966, -.052], [1.238, .588], [.036, .788]], s, .354);
      radial(4, i => twig('chimney-'+s+i, steel, [s*.69, h, .738-.441*i], [s*.821, h+.57+.124*i, .746-.46*i], .111));
    } else {
      const n = low ? 2 : 4;
      if (!low)box('tread-'+s, 'dark', [s*.941, .483, 0], [.437, .648, l*2.236], front, black);
      radial(n, i => {
        const z = low ? (i ? .691 : -.703) : (i-1.5)*.546;
        const r = low ? .374 : .267;
        const x = s*(low ? .936 : 1.113);
        twig('axle-'+s+i, black, [s*.706, .489, z], [x+s*.177, .489, z], r);
        twig('rim-'+s+i, steel, [x+s*.159, .489, z], [x+s*.239, .489, z], r*.72);
        twig('cap-'+s+i, accent, [x+s*.226, .489, z], [x+s*.251, .489, z], r*.43);
      });
      if (!low)radial(10, i => box('tread-pad-'+s+i, 'body', [s*1.173, .49, -.984+i*.22], [.074, .604, .102], front, steel));
    }
    const x = s*.669;
    hub(p, 'headlamp-'+s, x, h+.059, l*.952+.136, .132);
    box('bumper-'+s, 'accent', [s*.643, h-.186, l+.024], [.746, .11, .142], front, steel);
    if (form === 'dozer') plate('bucket-'+s, brass, [0, h-.246, 1.176],
      [[0, -.469], [1.434, -.344], [1.309, .212], [0, .109]], s, .134);
  }
  vents(p, 0, h, l+.056, 3, .761);
  const y = h+(low ? .462 : .756);
  box('cabin', 'body', [0, y-.131, -.283], [1.15, .537, 1.011], [-.094, 0, 0], body);
  box('windscreen', 'dark', [0, y-.071, .239], [1.02, .246, .093], [-.094, 0, 0], black);
  box('glint', 'eye', [0, y, .287], [.846, .056, .025], front, accent);
  box('top', 'accent', [0, y+.151, -.294], [1.218, .101, 1.099], front, steel);
  const roof = y+.23;
  if (low) {
    twig('antenna', steel, [-.386, roof-.169, -.51], [-.396, roof+.574, -.688], .028);
    p.bead('led', accent, [-.396, roof+.583, -.684], .077, 'eye');
  }
  if (crane) {
    const tip = form === 'crane' ? [.846, 3.346, .433] : [.997, 2.671, .311];
    const pivot = [-.57, roof+.711, -.549];
    twig('boom', brass, [-.39, y, -.378], pivot, .154);
    twig('jib', body, pivot, tip, .176, .121);
    for (const s of sides)twig('rope-'+s, black, tip, [.914+s*.071, roof+.223, .409], .019);
    p.bead('pivot', steel, pivot, .221);
  }
  if (ship || form === 'crawler') {
    const m = form === 'fortress' ? 4 : ship ? 3 : 2;
    radial(m, i => twig('tower-'+i, i%2 ? steel : body, [(i-(m-1)*.5)*.441, y, -.553],
      [(i-(m-1)*.5)*.441, y+.652+.157*i, -.583], .142, .109));
  }
  fitting(p, crane ? roof+.502 : roof, -.064);
}

function aircraft(p) {
  const { form, pose, body, accent, box, twig, plate, oval } = p;
  const y = pose === 'dive' ? 1.551 : pose === 'drive' ? 1.188 : 1.848;
  const heavy = form === 'cruiser', narrow = form === 'arrow';
  const r = heavy ? .58 : narrow ? .284 : .425;
  const pitch = pose === 'dive' ? -.36 : pose === 'launch' ? .456 : .073;
  p.curve('hull', body, [[0, y-pitch, -1.207, r*.545], [0, y, -.363, r, r*.726],
    [0, y+.438*pitch, .683, r*.717, r*.662], [0, y+pitch, 1.469, .043]], steel, [1, 0, 0], 12);
  oval('canopy', ink, [0, y+.247, .193], [r*.719, .281, .513], 2);
  oval('glass', accent, [0, y+.31, .271], [r*.637, .237, .439], 1);
  hub(p, 'nose', 0, y+pitch*.598, .866, r*.409);
  for (const s of sides) {
    const key = 'wing-'+s+'-';
    const base = heavy ? .776 : .493;
    const dx = narrow ? 1.451 : 1.433;
    const rise = pose === 'lift' ? .546 : pose === 'hover' ? .256 : .069;
    // Overlapping spars form a swept wing in x/z; the leading and trailing
    // edges change independently with the wing chord.
    radial(6, i => {
      const z = base-i*(heavy ? .278 : .222);
      twig(key+'spar-'+i, i === 0 ? accent : i === 5 ? steel : body, [s*.131, y, z],
        [s*(dx-i*.036), y+rise, z*.356-(narrow ? .544 : .253)], .152, .061);
    });
    twig(key+'rail', black, [s*.851, y+rise*.64, .677], [s*.851, y+rise*.64, -1.052], .163, .239);
    hub(p, key+'intake', s*.851, y+rise*.64, .706, .167, 0, accent);
    plate(key+'tail', body, [0, y, -.969], [[.188, -.142], [.276, .456], [.644, .858], [.603, .322], [.481, -.154]], s, .328);
    box(key+'stripe', 'accent', [s*1.26, y+rise, -.392], [.121, .153, .462], front, accent);
  }
  if (form === 'rotor') {
    twig('shaft', steel, [0, y, 0], [0, y+.888, 0], .075);
    radial(4, (i, a) => twig('rotor-'+i, ink, [0, y+.856, 0], [1.523*sin(a), y+.849, 1.523*cos(a)], .098, .041));
  }
  fitting(p, y+.542);
}

function beast(p) {
  const { kind, form, pose, body, accent, plate, twig, oval } = p;
  const avian = form === 'rooster' || form === 'crow', fish = kind === 'fish', low = form === 'toad' || form === 'beetle';
  const y = low ? 1.242 : pose === 'flight' ? 1.856 : fish ? 1.543 : 1.234;
  oval('plating', body, [0, y, -.163], [low ? .847 : .588, low ? .432 : .667, fish ? .975 : .787], 2);
  const top = y+(avian ? .966 : low ? .411 : fish ? .133 : .637);
  const z = avian ? .243 : fish ? .628 : .557;
  if (avian) twig('neck', steel, [0, y, 0], [0, top, z], .234, .163);
  face(p, 0, top, z, low ? .4 : .429, low ? 'lens' : 'visor');
  if (form === 'lion') radial(11, (i, a) => twig('mane-'+i, brass, [.319*sin(a), top+.315*cos(a), z+.076],
    [.712*sin(a), top+.698*cos(a), z-.06], .138, .018));
  for (const s of sides) {
    if (!fish) for (const d of avian ? [1] : sides) {
      const key = s+'-'+d;
      const lift = pose === 'flight' ? .62 : pose === 'crouch' ? .031 : .1;
      const knee = [s*(low ? .946 : .642), .719+lift, d*.654-.144];
      const foot = [s*(low ? .893 : .467), .144+lift, d*.586+(pose === 'stride' ? s*.191 : .059)];
      twig('leg-'+key, body, [s*.328, y, d*.424], knee, .231, .158);
      p.bead('knee-'+key, steel, knee, .164);
      twig('shin-'+key, ink, knee, foot, .126, .079);
      oval('paw-'+key, body, foot, [.222, .143, .321]);
      radial(3, i => twig('claw-'+key+i, accent, [foot[0]+(i-1)*.097, foot[1], foot[2]+.191],
        [foot[0]+(i-1)*.134, foot[1]-.041, foot[2]+.367], .049, .011));
    }
    if (fish || avian) {
      p.plume('wing-'+s+'-fin', [s*.232, y+.061, 0], [s*.93, y+.109, -.256],
        [s*1.139, y+.447, -.869], .247, body, accent);
      plate('fluke-'+s, accent, [0, y, -1.313], [[0, .046], [.677, .597], [.481, -.106], [.063, -.403]], s, .197);
    } else if (low) {
      p.bead('optic-'+s, accent, [s*.379, top+.128, z+.172], .172, 'eye');
    } else {
      plate('ear-'+s, body, [0, top, .49], [[.073, .156], [.476, .726], [.496, .153]], s, .142);
    }
  }
  if (avian) twig('beak', brass, [0, top-.074, z+.313], [0, top-.196, z+.873], .155, .012);
  else if (!low && !fish) {
    oval('muzzle', steel, [0, top-.174, z+.497], [.252, .209, .31]);
    p.bead('nose', black, [0, top-.124, z+.783], .092);
    p.curve('tail', body, [[0, y, -.595, .173], [.441, y+.347, -1.093, .138], [.497, y+.894, -1.363, .045]], accent);
  }
  fitting(p, top+.251, low ? .031 : 0);
}

function drake(p) {
  const {kind, form, pose, body, accent, trim, twig, oval, box, curve} = p;
  const long = kind === 'snake', young = form === 'hatchling';
  const high = pose === 'surge' || pose === 'flight';
  const y = young ? 1.352 : high ? 1.888 : 1.581;
  if (!long) {
    legs(p, y-.305, .437);
    oval('thorax', body, [0, y, 0], [.632, .757, .578], 2);
    hub(p, 'core', 0, y, .562, .331, 6);
    for (const s of sides) {
      const key = 'pincer-arm-'+s;
      twig(key, steel, [s*.391, y+.138, 0], [s*.806, y+.023, .456], .166, .126);
      p.bead(key+'-hand', body, [s*.806, y+.023, .456], .184);
      for (const d of sides)twig(key+'-claw-'+(d<0 ? 'inner' : 'outer'), accent, [s*.804, y+.066*d, .524],
        [s*.907, y+.146*d, .913], .061, .014);
      if (form === 'wyvern' || pose === 'flight') radial(3, i => p.plume('wing-'+s+'-'+i,
        [s*.261, y+.217, -.261], [s*.936, y+.896-i*.258, -.411],
        [s*(1.448-i*.142), y+1.399-i*.438, -.905], .197, body, accent));
    }
    curve('tail', ink, [[0, y-.189, -.206, .261], [-.192, .692, -.968, .213], [-.831, .843, -1.191, .096],
      [-1.124, 1.389, -.886, .012]], accent);
  } else {
    const loops = form === 'coil' ? 2.248 : form === 'worm' ? 1.078 : 1.654;
    const pt = t => [.843*(1-t*.582)*cos(t*loops*2*PI), .438+t*(y-.421), .79*sin(t*loops*2*PI)];
    const n = form === 'coil' ? 24 : 17;
    radial(n, i => {
      const a = pt(i/n), b = pt((i+1)/n);
      twig('tail-link-'+i, i%2 ? steel : body, a, b, .194, .204);
      p.bead('coupling-'+i, ink, a, .208);
    });
    twig('nape', steel, pt(1), [0, y, 0], .234, .176);
  }
  const multiple = form === 'trine' || form === 'hydra';
  const top = y+(young ? .684 : 1.054);
  for (const s of multiple ? [-1, 0, 1] : [0]) {
    const x = s*.809, h = top-.368*Math.abs(s);
    const r = multiple ? .273 : .387;
    curve('neck-'+s, body, [[s*.212, y+.071, -.059, r*.77], [s*.553, y+.63, -.206, r*.661],
      [x, h, .313, r*.594]], steel);
    face(p, x, h, .386, r, form === 'comic' ? 'doll' : 'cowl');
    box('muzzle-'+s, 'body', [x, h-.097, .834], [r*1.42, .19, .433], [-.139, 0, 0], body);
    box('jaw-lower-'+s, 'accent', [x, h-.267, .82], [r*1.219, .118, .414], [.142, 0, 0], steel);
    for (const d of sides) twig('tooth-'+s+d, white, [x+d*r*.534, h-.158, .966], [x+d*r*.557, h-.304, .985], .052, .008);
  }
  if (trim === 'drum') hub(p, 'drum', 0, y, .814, .428, 10, brass);
  fitting(p, top+.228);
}

function apparatus(p) {
  const {kind, form, pose, body, accent, box, twig, oval} = p;
  const y = pose === 'hover' ? 1.823 : pose === 'lift' ? 1.646 : 1.291;
  if (kind === 'monument' || form === 'arena' || form === 'platform') {
    const n = form === 'temple' ? 5 : form === 'city' ? 4 : 3;
    radial(n, i => {
      const w = 2.14-i*.258;
      box('step-'+i, 'body', [0, y-.369+i*.243, 0], [w, .279, w], [0, i*.085, 0], i%2 ? steel : body);
      for (const s of sides) vents(p, s*.389, y-.379+i*.238, w*.51, 2, .415);
    });
    for (const s of sides)for (const d of sides) {
      const x = s*.834, z = d*.761;
      twig('spire-'+s+d, body, [x, y-.302, z], [x, y+.813, z], .179, .136);
      twig('cap-'+s+d, accent, [x, y+.786, z], [x, y+1.106, z], .201, .014);
    }
    hub(p, 'keystone', 0, y-.055, 1.103, .214);
    p.ring('levitation', 'glow', [0, y-.692, 0], .847, vertical, .056, accent);
    fitting(p, y+.247*(n-1)-.113);
    return;
  }
  if (kind === 'toy') {
    if (form === 'sumo') {
      legs(p, 1.121, .496, true);
      oval('tummy', body, [0, 1.576, 0], [.824, .731, .709], 2);
      face(p, 0, 2.273, .186, .381);
      arms(p, 1.966, .717, true);
      fitting(p, 2.727);
      return;
    }
    for (const s of sides) {
      const cross = pose === 'cross';
      const x = s*(form === 'sticks' ? .773 : .486);
      const start = [cross ? -x : x*.853, .423, .204*s], end = [x, 2.244, .186*s];
      twig('grip-'+s, steel, start, end, .086, .164);
      if (form === 'paddle') oval('paddle-'+s, body, end, [.393, .578, .163]);
      else if (form === 'cups' || form === 'bottle')twig('cup-'+s, body, end, [x, 2.685, .177*s], .166, .379);
      else if (form === 'arch')p.curve('arc-'+s, body, [[0, .643, 0, .139], [s*.866, 1.412, 0, .147], [s*.671, 2.653, 0, .078]], accent);
      else box('tile-'+s, 'body', end, [.371, .568, .317], [.172, 0, s*.381], body);
    }
    hub(p, 'bearing', 0, 1.481, .342, .413, 9);
    fitting(p, 2.208);
    return;
  }
  if (form === 'gate') {
    for (const s of sides) {
      box('pillar-'+s, 'body', [s*.637, 1.262, 0], [.249, 2.134, .453], front, body);
      box('plinth-'+s, 'accent', [s*.637, .298, 0], [.537, .231, .542], front, steel);
    }
    box('lintel', 'accent', [0, 2.434, 0], [1.874, .379, .451], front, accent);
    hub(p, 'pivot', 0, 2.412, .271, .237, 9);
    fitting(p, 2.291);
    return;
  }
  if (form === 'cube') box('cell', 'body', [0, y, 0], [1.297, 1.297, 1.297], [.237, .752, .342], body);
  else oval('case', body, [0, y, 0], [.778, .716, .531], 2);
  hub(p, 'aperture', 0, y, .708, .573, form === 'turbine' ? 12 : 0);
  radial(form === 'nest' ? 9 : 5, (i, a) => {
    const x = sin(a), h = cos(a);
    twig('vane-'+i, steel, [x*.594, y+h*.591, 0], [x*1.082, y+h*1.078, -.303], .114, .061);
    p.bead('emitter-'+i, accent, [x*1.092, y+h*1.081, -.328], .123, 'eye');
  });
  fitting(p, y+.636);
}

const chassis = {
  guard: biped, giant: biped, doll: biped, psychic: biped, automaton: biped, recital: biped,
  sovereign: biped, sentinel: biped, celestial: biped, bots: compact, swarm: compact, orb: compact,
  beast, fish: beast, snake: drake, drake, vehicle, industrial: vehicle, vessel: vehicle,
  aero: aircraft, monument: apparatus, toy: apparatus, device: apparatus
};
export const pistonBuilders = Object.fromEntries(Object.entries(chassis).map(([kind, build]) => [
  'piston11-' + kind, tools => build({ ...tools, kind, ...pistonPlans[tools.anatomy] })
]));
