import { emberForms } from './HologramWildlifeEmberProfiles.js';

const sides = [-1, 1];
const { sin, cos, PI } = Math;
const gold = '#fac554', pearl = '#fff2bf', red = '#ec4323', night = '#2c1f3a';
const iron = '#4c4a60', silver = '#bcdce0', hot = '#ffef83', dark = '#1f172e';
const face = [0, 0, 0];
function repeat(n, add) {
  for (let i = 0; i < n; i++) add(i, i * 2 * PI / n);
}

// Inner gold quill and darker outer lick. A slim solid core keeps flames
// legible from the side, even when additive light is very bright.
function flame(p, label, [x, y, z], h, bend = 0, tint = p.accent) {
  const b = h * .22;
  p.curve(label, p.body, [[x, y, z, .028], [x + bend * .32, y + h * .29, z, b, b * .72],
    [x + bend * .64 - h * .113, y + h * .61, z - b * .55, b * .62],
    [x + bend, y + h, z + b * .12, .009]], tint);
  p.plume(label + '-core', [x, y + .02, z], [x + bend * .31, y + h * .31, z + .7 * b],
    [x + bend * .73, y + h * .68, z], b * .53, hot, tint, 'eye');
}

function crest(p, [x, y, z], kind, size = 1) {
  const { twig, curve, ring, bead, plume, plate, body, accent } = p;
  const pos = (u, v, w = 0) => [x + u * size, y + v * size, z + w * size];
  const arc = (u, v, w, r) => [...pos(u, v, w), r * size];
  if (kind === 'star' || kind === 'sun') {
    ring('sun-disc', 'accent', pos(0, -.09, -.38), size * .526, face, .044, gold);
    repeat(kind === 'star' ? 5 : 12, (i, a) => {
      const r = kind === 'star' ? .85 : .746;
      twig('sun-ray-' + i, accent, pos(.486 * sin(a), .486 * cos(a) - .09, -.38),
        pos(r * sin(a), r * cos(a) - .09, -.38), .078 * size, .008, 'accent');
    });
    bead('coronal-jewel', hot, pos(0, -.027, .221), .075 * size, 'eye');
  } else if (kind === 'egg' || kind === 'turban') {
    p.oval('shell', accent, pos(0, .051), [.369 * size, (kind === 'egg' ? .39 : .191) * size, .367 * size]);
    for (const s of sides) ring('wrapped-' + s, 'accent', pos(0, .011), .341 * size, [PI/2, s * .23, 0], .046, gold);
    if (kind === 'turban') plume('feather', pos(.11, .13), pos(.21, .415), pos(.59, .66), .135, body, accent);
    else repeat(5, (i,a) => bead('egg-spot-' + i, body, pos(.312*sin(a), .179, .312*cos(a)), .063 * size));
  } else if (kind === 'visor') {
    p.box('smoked-glass','dark',pos(0, -.133, .256), [.646*size,.117*size,.086],undefined,night);
    p.box('visor-band','eye',pos(0,-.121,.306), [.55*size,.036,.045],undefined,accent);
    for (const s of sides) twig('radio-' + s, silver, pos(s*.311,-.123), pos(s*.401,.478,-.18), .051,.021);
  } else if (kind === 'crest' || kind === 'torch' || kind === 'blaze') {
    const n = kind === 'torch' ? 0 : kind === 'crest' ? 1 : 2;
    for (let i = -n; i <= n; i++) flame(p, 'ignite-' + i, pos(i*.137,-.065), size*(.789-.136*Math.abs(i)),
      (kind === 'crest' ? -.29 : i*.133)*size);
  } else if (kind === 'crescent') {
    for (const s of sides) curve('crescent-' + s, gold, [arc(0,-.01,.213,.047),arc(s*.361,.072,.149,.103),
      arc(s*.561,.304,-.057,.068),arc(s*.491,.578,-.2,.01)], pearl);
  } else if (kind === 'spires' || kind === 'tiara') {
    const n = kind === 'spires' ? 4 : 7;
    repeat(n, (i, a) => {
      const h = (kind === 'spires' ? .493 : .274) + .153 * cos(a);
      twig('turret-' + i, body,pos(.226*sin(a),-.08,.224*cos(a)),
        pos(.406*sin(a),h,.404*cos(a)),.105*size,.011,'accent');
      bead('turret-tip-' + i,accent,pos(.39*sin(a),h-.042,.392*cos(a)),.044*size,'eye');
    });
    ring('coronet','accent',pos(0,.01),.31*size,undefined,.039,gold);
  } else {
    for (const s of sides) {
      curve('horn-' + s,body,[arc(s*.186,-.094,0,.098), arc(s*.396,.14,.026,.13),
        arc(s*.42,.421,.009,.083), arc(s*.28,.667,-.109,.011)], accent);
      plate('brow-' + s, gold,pos(0,-.133,.262),[[0,.041],[.318*size,.138],[.287*size,.042],[0,-.044]],s);
    }
  }
}

function torso(p, kind, helmet) {
  const { body, accent, curve, oval, bead, twig, plume } = p;
  const raised = kind === 'court', draped = kind === 'shrine';
  const w = raised ? .602 : draped ? .368 : .509;
  curve('bodice',body,[[0,1.19,0,.361,.271],[0,1.61,0,w*.71,.244],
    [0,2.25,0,w,.351],[0,2.445,0,w*.81,.264],[0,2.536,0,.169]],accent,[1,0,0],14);
  oval('mask',dark,[0,2.791,0],[.333,.369,.315],1);
  oval('helm',body,[0,2.99,-.049],[.359,.261,.349]);
  crest(p,[0,3.124,-.01],helmet);
  for (const s of sides) {
    oval('incision-' + s,hot,[s*.113,2.826,.291],[.078,.034,.026],0,'eye');
    twig('chin-' + s, accent, [s*.26,2.834,.193],[s*.082,2.509,.264],.047,.083);
    oval('shoulder-' + s,raised ? gold : accent,[s*w,2.346,0],[raised ? .319 : .207,.225,.261]);
    plume('lapel-' + s,[s*w,2.44,.149],[s*w*.611,2.175,.372],[0,1.794,.286],.118,accent,gold);
    if (kind === 'guard') {
      const heel = [s*.392,.251,s*.255];
      curve('bent-leg-' + s,night,[[s*.21,1.381,0,.191],[s*.388,.901,.225+s*.182,.169],
        [s*.402,.612,s*.239,.211],[...heel,.124]],body);
      oval('boot-' + s,body,[heel[0],.212,heel[2]+.12],[.222,.16,.35]);
      p.plate('kneepad-' + s,gold,[s*.387,.862,.363+s*.197],[[0,.251],[.161,.036],[0,-.141],[-.161,.036]],s);
    } else {
      const flare = raised ? .836 : .633;
      curve('robe-' + s,body,[[s*.119,1.576,0,.24,.21],[s*.234,.998,0,flare*.412,.376],
        [s*flare*.562,.19,-.139,flare*.591,.528]],night,[1,0,0],12);
      for (let i = 0;i<3;i++) {
        const x = s*flare*(i+.33)/3;
        plume('fold-'+s+'-'+i,[s*.122,1.523,.232],[x*.687,.729,.383],[x,.113,.295],.1,body,i === 1 ? accent : gold);
      }
    }
  }
  bead('pectoral',accent,[0,2.139,.372],.123,'eye');
  p.ring('waist','accent',[0,1.509,0],w*.786,undefined,.064,gold);
}

function arm(p, s, end, grip = false) {
  const key = s === 1 ? 'upper-arm-1-' : 'sleeve-left-';
  const x = end[0], y = end[1], z = end[2];
  const elbow = [s*.777,1.929,.139];
  p.curve(key+'bent',p.body,[[s*.461,2.357,.034,.173],[...elbow,.134],
    [x*.63+s*.29,y*.63+.762,z*.694,.185],[...end,.088]],p.accent);
  p.oval(key+'hand',gold,end,[.126,.133,.119]);
  if (!grip) {
    for (let i = -1;i<=1;i++) p.twig(key+'digit-'+i,pearl,[x+i*.061,y,z+.03],
      [x+i*.098+s*.042,y+.087,z+.182],.043,.021);
  }
}

function guard(p) {
  const { body, accent, detail: k, oval, twig, ring, curve, bead, plate } = p;
  torso(p,'guard',p.form);
  const x = .842, y = k === 'fist' ? 2.084 : 1.666, z = k === 'fist' ? .962 : .669;
  arm(p,-1,k === 'bow' ? [-.372,2.072,.753] : [-.826,1.629,.411]);
  arm(p,1,[x,y,z],true);
  if (k === 'shield' || k === 'buckler') {
    const r = k === 'shield' ? .716 : .435;
    oval('sword-boss',body,[x,y,z+.153],[r,r,.123]);
    ring('sword-rim','accent',[x,y,z+.181],r*.925,face,.04,gold);
    repeat(8,(i,a) => bead('sword-inlay-'+i,accent,[x+.71*r*cos(a),y+.71*r*sin(a),z+.238],.049));
    flame(p,'sword-sigil',[x,y-.342,z+.27],r*1.073);
  } else if (k === 'fist' || k === 'hammer') {
    if (k === 'hammer') {
      twig('sword-shaft',iron,[x,.917,z],[x,2.566,z],.05);
      p.box('sword-head','body',[x,2.442,z],[.991,.479,.381],[0,0,-.093],body);
      for (const s of sides) p.box('sword-edge-'+s,'accent',[x+s*.401,2.442-s*.042,z],[.138,.524,.436],undefined,accent);
    } else {
      oval('hand-1-gauntlet',body,[x,y,z],[.391,.414,.366]);
      repeat(4,i => oval('hand-1-knuckle-'+i,gold,[x+(i-1.5)*.167,y+.093,z+.278],[.108,.158,.092],0));
      flame(p,'hand-1-trail',[x,y+.124,z],.749,.238);
    }
  } else if (k === 'flask') {
    oval('sword-flask',night,[x,y+.155,z],[.293,.344,.298]);
    ring('sword-belt','accent',[x,y+.195,z],.291,undefined,.058,accent);
    flame(p,'sword-fuse',[x,y+.399,z],.578,.131);
  } else if (k === 'bow') {
    for (const s of sides) {
      const tip = [x+.207,y+s*1.016,z-.187];
      curve('sword-arc-'+s,accent,[[x,y,z,.082],[x+.315,y+s*.463,z,.101],[...tip,.034]],gold);
      twig('sword-line-'+s,pearl,tip,[x-.267,y,z+.261],.012);
    }
    flame(p,'sword-star',[x,y-.184,z+.238],.807,-.101);
  } else {
    const long = k !== 'blade';
    twig('sword-grip',night,[x,long ? .211 : 1.291,z],[x,2.877,z],.061);
    if (k === 'flag') {
      plate('sword-banner',body,[x,2.533,z],[[0,.323],[-1.147,.646],[-.987,.23],[-1.255,-.192],[0,-.259]],1);
      bead('sword-standard',hot,[x,2.937,z],.129);
    } else {
      const bottom = long ? 2.67 : 1.943;
      plate('sword-crystal',silver,[x,bottom,z],[[0,0],[.202,.211],[long ? .053 : .496,long ? .896 : 1.549],[-.127,.254]],1,.09);
      twig('sword-guard',gold,[x-.32,bottom,z],[x+.324,bottom,z],.054);
      flame(p,'sword-flame',[x,bottom+.078,z+.098],.649,.097);
    }
  }
}

function court(p) {
  const { body, accent, detail: k, oval, twig, plume, bead, ring, plate } = p;
  torso(p,'court',p.form);
  for (const s of sides) {
    const at = [s*1.032,s>0 ? 2.028 : 1.77,.473];
    arm(p,s,at);
    for (let j = 0;j<3;j++) {
      const x = s*(.521+j*.337);
      plume('mantle-'+s+'-'+j,[s*.39,2.416,-.145],[x*.921,1.491,-.419],[x,.172+j*.211,-.848],.264,body,j === 2 ? accent : night);
    }
    if (k === 'relics' || k === 'twin') flame(p,'firebrand-'+s,[at[0],at[1]+.117,.616],s>0 ? 1.289 : .763,s*.16);
    if (k === 'city') repeat(4,i => {
      const x = s*(.639+i*.258),h = 1.094+.475*(i%2);
      p.box('tower-'+s+'-'+i,'dark',[x,h*.5+.116,-.35],[.226,h,.241],undefined,iron);
      twig('spire-'+s+'-'+i,accent,[x,h+.07,-.35],[x,h+.52,-.35],.162,.017);
    });
    if (k === 'stream' || k === 'storm') repeat(3,i => p.curve('stream-'+s+'-'+i,accent,
      [[s*.961,1.921,.378,.02],[s*(1.119+i*.094),2.377,.328,.085],
        [s*(1.321+i*.067),2.765,-.216,.099],[s*.878,3.517-i*.249,-.693,.013]],gold));
    if (k === 'ashes' || k === 'flare' || k === 'storm') repeat(6,(i,a) => bead('ash-'+s+'-'+i,accent,
      [s*(1.163+.28*cos(a)),.552+i*.43,.46*sin(a)],.064,'eye'));
  }
  if (k === 'relics') {
    ring('chain','accent',[0,2.235,.222],.421,[.913,0,0],.038,gold);
    plate('relic',gold,[0,1.74,.412],[[0,.246],[.226,.114],[.114,-.179],[-.147,-.228],[-.195,.089]],1);
  }
  if (k === 'sun' || k === 'eclipse') {
    ring('halo','accent',[0,2.495,-.576],1.103,face,.064,k === 'sun' ? gold : accent);
    repeat(11,(i,a) => plume('corona-'+i,[sin(a),2.495+cos(a),-.575],
      [1.187*sin(a+.089),2.495+1.187*cos(a+.089),-.631],[1.443*sin(a+.146),2.495+1.443*cos(a+.146),-.686],
      .119,body,accent));
    if (k === 'eclipse') oval('occultation',night,[0,2.495,-.784],[1.097,1.095,.135]);
  }
}

function shrine(p) {
  const { body, accent, detail: k, ring, bead, twig, plume, curve, plate } = p;
  torso(p,'shrine',p.form);
  for (const s of sides) {
    const hand = [s*(k === 'ribbon' ? 1.048 : .572),k === 'ribbon' ? 2.347 : 1.886,.651];
    arm(p,s,hand,true);
    curve('veil-'+s,accent,[[s*.116,3.124,-.124,.126,.069],[s*.38,2.664,-.145,.24,.1],
      [s*.583,1.841,-.319,.276,.066],[s*.803,.937,-.494,.136,.047],[s*1.173,.368,-.319,.027]],body);
    if (k === 'ribbon') {
      curve('ribbon-'+s,gold,[[...hand,.043],[s*1.384,2.865,.223,.071],
        [s*1.481,2.343,-.178,.08],[s*.87,1.367,-.481,.057],[s*1.132,.561,.044,.043],
        [s*1.492,.637,.417,.019]],body);
      flame(p,'tail-'+s,[s*1.298,.564,.196],.713,s*.139);
    } else if (k === 'blades') {
      plume('steel-'+s,hand,[s*.796,2.324,.586],[s*1.262,2.879,.235],.124,silver,pearl,'accent');
      twig('crossbar-'+s,gold,[hand[0]-.143,1.99,.64],[hand[0]+.143,1.99,.64],.046);
    } else if (k === 'fire') flame(p,'flame-'+s,hand,.868,s*.298);
    else if (k === 'leaves') repeat(5,i => plume('leaf-'+s+'-'+i,[s*.214,2.277,-.176],
      [s*.927,2.454-i*.192,-.509],[s*(1.556-i*.105),3.037-i*.439,-.316],.139,body,accent));
    else if (k === 'lyre') curve('lyre-arm-'+s,gold,[[0,1.513,.82,.057],[s*.467,1.717,.84,.082],
      [s*.332,2.19,.86,.036],[s*.495,2.556,.864,.057]],pearl);
    else if (k === 'heart') p.oval('heart-'+s,'#f64765',[s*.152,2.044,.819],[.214,.238,.166]);
    else if (k === 'mask') {
      plate('mask-'+s,pearl,[0,2.038,.827],[[0,.312],[.384,.426],[.313,-.057],[0,-.483]],s,.046);
      p.oval('slit-'+s,night,[s*.137,2.081,.872],[.087,.035,.035],0);
      plume('horn-'+s,[s*.221,2.26,.775],[s*.468,2.464,.788],[s*.432,2.729,.739],.087,body,accent);
    }
  }
  if (k === 'lyre') {
    twig('strings-bar',gold,[-.472,2.444,.85],[.472,2.444,.85],.042);
    repeat(5,i => twig('string-'+i,pearl,[(i-2)*.124,2.451,.851],[(i-2)*.124,1.527,.838],.012));
  } else if (k === 'wheel') {
    ring('rim','accent',[0,1.957,.786],.621,face,.068,accent);
    repeat(7,(i,a) => twig('wheel-'+i,silver,[0,1.957,.796],[.615*sin(a),1.957+.615*cos(a),.791],.023));
    bead('wheel-hub',accent,[0,1.957,.805],.17,'eye');
  } else if (k === 'heart') {
    plate('heartpoint','#f64765',[0,2.018,.734],[[-.343,-.025],[.345,-.025],[0,-.466]],1,.259,'body');
  }
}

function wisps(p) {
  const { body, accent, detail: k, form, curve, plume, twig, bead, oval } = p;
  const r = k === 'bloom' ? .612 : k === 'spiral' ? .539 : .732;
  const lift = k === 'rising' ? 2.269 : 1.937;
  oval('flame-head',body,[0,lift,.047],[r,r*1.137,r*.91],2);
  p.eyes(r*.465,lift+.072,r*.837,.143,hot);
  p.grin(.23,lift-.177,r*.958);
  const coil = k === 'spiral';
  curve('tapering-trail',accent,[[0,lift-.123,0,r*.841],[-.32,1.163,-.17,.399],
    [coil ? -.431 : .068,.689,-.23,.27],[.402,.382,-.103,.161],
    [coil ? .859 : .311,.283,.461,.107],[coil ? .528 : -.567,coil ? .751 : .222,.782,.018]],red);
  if (form === 'cat') {
    for (const s of sides) {
      twig('ear-'+s,body,[s*r*.612,lift+.309,0],[s*r*1.12,lift+.977,-.109],.249,.013);
      plume('lining-'+s,[s*r*.592,lift+.316,.167],[s*r*.826,lift+.508,.173],
        [s*r*1.109,lift+.926,-.064],.091,hot,accent);
      repeat(3,i => twig('whisker-'+s+'-'+i,pearl,[s*r*.696,lift-.133,r*.671],
        [s*r*1.574,lift-.296+i*.161,r*.538],.012));
    }
  } else {
    crest(p,[0,lift+r*.975,0],form,1.139);
    if (form === 'fang') for (const s of sides) twig('fang-'+s,pearl,[s*.148,lift-.199,r*.967],
      [s*.162,lift-.405,r*1.079],.064,.006);
  }
  for (const s of sides) {
    const hand = [s*(r+.303),lift-.213,.455];
    curve('arm-'+s,body,[[s*r*.676,lift-.114,0,.219],[s*(r+.133),lift-.487,.199,.122],[...hand,.134]],accent);
    bead('palm-'+s,accent,hand,.171);
    flame(p,'spark-'+s,hand,k === 'rising' ? 1.285 : .555,s*.173);
    if (k === 'swarm') repeat(3,i => flame(p,'mote-'+s+'-'+i,[s*(.961+i*.207),.414+i*.34,-.131],.381,-s*.169));
    if (k === 'bloom') repeat(4,i => plume('bud-'+s+'-'+i,[0,1.237,0],[s*(.276+i*.132),1.297,.433-i*.3],
      [s*(.937+i*.142),.835+i*.033,.582-i*.34],.19,body,gold));
  }
}

function fan(p, base, n, lean, span, metal = false) {
  const { body, accent, curve, plume, twig } = p;
  for (const s of sides) {
    const prefix = 'wing-'+s+'-';
    const root = [s*.263,base,-.121];
    const wrist = [s*.931,base+.34+lean,-.354];
    curve(prefix+'spar',body,[[...root,.136],[...wrist,.109],[s*span,base+.598+lean,-.447,.021]],accent);
    for (let i = 0;i<n;i++) {
      const t = i/(n-1);
      const tip = [s*(span-.497*t*t),base+lean+.78-t*1.526,-.511-.211*t];
      plume(prefix+'primary-'+i,root,[s*(.924-.181*t),base+.291+lean*.551-t*.421,-.388],tip,
        metal ? .109 : .152,metal ? iron : body,i%2 ? gold : accent,metal ? 'accent' : 'body');
      if (metal) twig(prefix+'rib-'+i,gold,wrist,tip,.047,.012,'accent');
      else plume(prefix+'covert-'+i,root,[s*.607,base+.15+lean*.41-t*.233,-.21],
        [s*(1.063-.22*t),base+.421+lean*.711-t*.854,-.33],.09,body,i%2 ? accent : pearl);
    }
  }
}

function muzzle(p, key, kind, [x,y,z], size) {
  const { body, accent, oval, plume, twig } = p;
  const pt = (a,b,c) => [x+a*size,y+b*size,z+c*size];
  const shape = (label,color,at,w,h,d) => oval(key+'-'+label,color,at,[w*size,h*size,d*size],0);
  shape('skull',body,pt(0,0,0),.413,.414,.359);
  const beak = kind === 'beak';
  if (beak) p.curve(key+'-beak',gold,[[...pt(0,0,.198),.213*size],
    [...pt(0,-.076,.449),.164*size],[...pt(0,-.311,.52),.011]],pearl);
  else {
    shape('snout',accent,pt(0,-.114,.316),.247,.166,.242);
    shape('nose',night,pt(0,-.081,.517),.107,.073,.064);
    shape('chin',body,pt(0,-.261,.318),.191,.094,.182);
  }
  for (const s of sides) {
    shape('socket-'+s,night,pt(s*.181,.075,.293),.11,.102,.069);
    oval(key+'-eye-'+s,hot,pt(s*.195,.093,.341),[.062*size,.047*size,.031*size],0,'eye');
    if (kind === 'stag') {
      twig(key+'-antler-'+s,gold,pt(s*.203,.271,0),pt(s*.636,1.237,-.13),.076,.013);
      repeat(3,i => twig(key+'-branch-'+s+'-'+i,pearl,pt(s*(.29+i*.117),.506+i*.242,-.053),
        pt(s*(.573+i*.123),.696+i*.263,.095),.051,.012));
    } else if (kind === 'boar') {
      twig(key+'-tusk-'+s,pearl,pt(s*.157,-.213,.338),pt(s*.34,.13,.494),.081,.019);
    } else if (!beak) {
      const tip = pt(s*(kind === 'hound' ? .666 : .496),kind === 'hound' ? .401 : .824,-.169);
      twig(key+'-ear-'+s,body,pt(s*.239,.218,.019),tip,.143*size,.009);
      plume(key+'-inner-'+s,pt(s*.249,.256,.1),pt(s*.372,.383,.043),tip,.071*size,accent,pearl);
    }
    plume(key+'-cheek-'+s,pt(s*.288,.087,.141),pt(s*.429,-.141,.121),
      pt(s*.561,-.371,-.123),.128*size,body,accent);
  }
}

function pack(p) {
  const { body, accent, detail: k, form, curve, plume, oval, bead, ring, twig } = p;
  const squat = k === 'bristle', height = squat ? 1.061 : 1.279;
  curve('barrel',body,[[0,height,-.967,.113],[0,height,-.539,.535,.512],[0,height,.01,.418,.378],
    [0,height+.15,.397,.551,.571],[0,height+.341,.603,.269,.273]],accent,[1,0,0],12);
  for (const s of sides) for (const front of [true,false]) {
    const z = front ? .502 : -.533, stride = front ? s*.184 : -s*.12;
    const prefix = (front ? 'fore-' : 'hind-')+s;
    const leg = [s*.394,.223,z+stride];
    const bend = (front ? -.183 : .296);
    curve(prefix,body,[[s*.25,height+.053,z,.245],[s*.373,.878,z+bend,.183],
      [s*.388,.539,z-bend*.42,.116],[...leg,.102]],accent);
    oval(prefix+'-paw',accent,[leg[0],.207,leg[2]+.08],[.188,.141,.231],0);
    if (k !== 'triple') repeat(3,i => twig(prefix+'-claw-'+i,pearl,[leg[0]+(i-1)*.081,.196,leg[2]+.141],
      [leg[0]+(i-1)*.104,.112,leg[2]+.328],.046,.009));
  }
  const neck = height+(squat ? .472 : .757);
  curve('neck',body,[[0,height,.45,.344],[0,neck-.23,.62,.301],[0,neck,.649,.273]],accent);
  muzzle(p,'main',form,[0,neck,.657],k === 'triple' ? .883 : 1.14);
  if (k === 'triple') for (const s of sides) {
    curve('short-neck-'+s,body,[[s*.21,1.455,.151,.241],[s*.589,1.756,.303,.203],[s*.785,1.792,.557,.191]],accent);
    muzzle(p,'aux-'+s,form,[s*.785,1.792,.557],.804);
  }
  if (k === 'flight') fan(p,1.772,6,.426,1.502);
  if (k === 'bristle') repeat(7,i => {
    const z = .355-i*.184;
    for (const s of sides) plume('spike-'+s+'-'+i,[s*.177,1.247,z],[s*.42,1.702,z-.076],
      [s*(.69+.126*sin(i)),2.069+.231*sin(i),z-.331],.114,body,accent);
  });
  const n = k === 'nine' ? 9 : k === 'plume' ? 4 : 1;
  repeat(n,i => {
    const t = n === 1 ? .59 : (i-(n-1)/2)*2/(n-1);
    curve('tail-'+i,body,[[0,height,-.642,.161],[t*.612,height+.187,-1.051,.189],
      [t*1.206,height+.671,-.954,.239,.174],[t*1.414,height+1.273-.357*t*t,-.636,.124],
      [t*1.253,height+1.942-t*t*.561,-.436,.017]],pearl);
  });
  if (form === 'lion') repeat(11,(i,a) => plume('mane-'+i,[.193*cos(a),neck+.193*sin(a),.493],
    [.463*cos(a),neck+.457*sin(a),.491],[.8*cos(a+.216),neck+.694*sin(a+.216),.33],.169,body,gold));
  if (k === 'rider') {
    oval('rider-coat',iron,[0,2.091,-.378],[.321,.483,.234]);
    oval('rider-mask',pearl,[0,2.608,-.331],[.226,.267,.217]);
    for (const s of sides) {
      twig('rider-leg-'+s,iron,[s*.182,1.914,-.461],[s*.571,1.134,-.166],.131,.079);
      twig('rider-hand-'+s,body,[s*.206,2.282,-.231],[s*.464,1.932,.294],.093,.053);
      bead('rider-eye-'+s,night,[s*.103,2.657,-.151],.036);
    }
    crest(p,[0,2.786,-.318],'crest',.7);
  }
  if (k === 'collar' || k === 'hour') {
    ring('collar','accent',[0,1.743,.51],.435,undefined,.074,gold);
    if (k === 'hour') {
      ring('dial','accent',[0,1.383,1.097],.319,face,.036,gold);
      oval('face',night,[0,1.383,1.061],[.32,.32,.059],0);
      twig('minute',pearl,[0,1.382,1.136],[.126,1.606,1.136],.019);
      twig('hour',pearl,[0,1.382,1.136],[-.139,1.421,1.136],.026);
    } else repeat(5,(i,a) => bead('stud-'+i,accent,[.411*sin(a),1.738,.51+.429*cos(a)],.074,'eye'));
  }
  flame(p,'brow-flare',[0,neck+.209,.761],squat ? .813 : .527,.117);
}

function birds(p) {
  const { body, accent, detail: k, form, curve, plume, twig, oval } = p;
  const n = k === 'raven' ? 8 : k === 'split' ? 5 : 7;
  fan(p,1.836,n,k === 'plume' ? .725 : k === 'metal' ? .143 : k === 'split' ? .456 : .279,1.517,k === 'metal');
  curve('breast',body,[[0,1.136,-.418,.121],[0,1.543,-.107,.467,.502],[0,1.977,.124,.431,.347],
    [0,2.233,.316,.231]],accent,[1,0,0],12);
  muzzle(p,'eagle','beak',[0,2.417,.431],.95);
  if (form === 'plume') for (const s of sides) plume('swept-'+s,[0,2.676,.516],[s*.166,3.059,.114],[s*.597,3.22,-.304],.134,body,accent);
  else crest(p,[0,2.689,.294],form,.925);
  repeat(k === 'split' ? 2 : 5,i => {
    const x = k === 'split' ? i*2-1 : (i-2)*.5;
    plume('train-'+i,[0,1.445,-.311],[x*.609,.934,-.643],[x*1.13,.144+Math.abs(x)*.307,-.911],
      k === 'split' ? .239 : .157,body,i%2 ? accent : pearl);
  });
  for (const s of sides) {
    oval('thigh-'+s,body,[s*.291,1.488,.092],[.21,.32,.229]);
    const tip = [s*.328,.961,.497];
    twig('shank-'+s,gold,[s*.291,1.413,.118],tip,.104,.057);
    repeat(3,i => curve('talon-'+s+'-'+i,gold,[[...tip,.046],[s*.329+(i-1)*.111,.952,.677,.041],
      [s*.322+(i-1)*.143,.79,.721,.009]],pearl));
  }
  if (k === 'furnace' || k === 'metal') flame(p,'flame-heart',[0,1.447,.328],.819,.081);
}

function wyrms(p) {
  const { body, accent, detail: k, form, curve, plume, twig, oval, ring } = p;
  const twin = k === 'twins';
  const base = [[.856,.271,.312,.019],[1.113,.364,-.434,.12],[.456,.457,-.976,.219],
    [-.601,.62,-.651,.324],[-.493,.789,.232,.311],[.283,.947,.491,.278],
    [.623,1.256,-.254,.329],[.081,1.729,-.465,.413],[-.259,2.139,-.086,.306],[0,2.39,.208,.271]];
  p.sculpt('serpentine-body',base,body,{ventral: gold,tip: accent,axis: [0,-1,0],radial: 12,steps: 39});
  for (let i = 3;i<base.length-1;i++) {
    const [x,y,z,r] = base[i];
    plume('spine-'+i,[x,y,z],[x+.037,y+.126,z-r],[x+.159,y+.362,z-.524],.131,body,accent);
    if (k === 'plates') ring('plate-'+i,'accent',[x,y,z],r,undefined,.053,iron);
  }
  for (const s of twin ? sides : [1]) {
    const x = twin ? s*.526 : 0,y = twin ? (2.634+s*.172) : 2.784,z = .547;
    curve('neck-'+s,body,[[0,2.351,.079,.257],[x*.719,y-.195,.26,.176],[x,y,z,.233]],accent);
    oval('head-'+s,body,[x,y,z],[.371,.296,.393]);
    oval('snout-'+s,body,[x,y-.091,z+.335],[.239,.156,.289]);
    oval('jaw-'+s,night,[x,y-.267,z+.308],[.215,.096,.292]);
    for (const t of sides) {
      oval('eye-'+s+'-'+t,hot,[x+t*.219,y+.043,z+.286],[.089,.046,.066],0,'eye');
      twig('tooth-'+s+'-'+t,pearl,[x+t*.168,y-.177,z+.468],[x+t*.154,y-.342,z+.486],.041,.006);
      plume('cheek-'+s+'-'+t,[x+t*.176,y-.06,z],[x+t*.329,y+.052,z-.203],[x+t*.57,y+.224,z-.422],
        .137,body,accent);
    }
    if (form === 'plume') repeat(4,i => plume('fan-'+i,[x,y+.224,z],[x+.079*i,y+.537,z-.157],[x+.24*i,y+.814,z-.559],.094,gold,accent));
    else crest(p,[x,y+.263,z-.019],form,twin ? .72 : .927);
  }
  if (k !== 'plates') fan(p,2.05,k === 'fins' ? 7 : 5,k === 'fins' ? .272 : .613,1.509,form === 'horns' && !twin);
  for (const s of sides) {
    const key = 'pincer-claw-'+s;
    curve(key,body,[[s*.127,1.976,-.162,.166],[s*.593,1.584,.056,.127],
      [s*.657,1.57,.628,.115]],accent);
    repeat(3,i => twig(key+'-nail-'+i,pearl,[s*.662,1.567,.638],[s*.651+(i-1)*.142,1.379,.871],.057,.011));
  }
}

function giants(p) {
  const { body, accent, form, detail: k, oval, plume, curve, twig, plate, box } = p;
  const raised = k === 'flare', big = k === 'rock';
  curve('slag-core',night,[[0,.808,0,.406],[0,1.373,0,.465,.396],
    [0,2.035,0,.817,.464],[0,2.51,-.08,.67,.324],[0,2.609,.036,.331]],body,[1,0,0],11);
  oval('golem-head',body,[0,2.676,.183],[.453,.397,.318]);
  crest(p,[0,2.963,.122],form);
  p.eyes(.177,2.708,.449,.079,hot);
  flame(p,'heart',[0,1.279,.438],1.041,.127);
  for (const s of sides) {
    curve('leg-'+s,body,[[s*.343,1.333,.031,.244],[s*.582,.794,s*.205,.281],[s*.694,.276,s*.272,.195]],iron);
    box('tread-'+s,'dark',[s*.674,.201,s*.264+.133],[.584,.261,.679],[0,s*.164,0],iron);
    const hand = [s*(raised ? 1.132 : 1.034),raised ? 2.708 : big && s === 1 ? 1.616 : .867,big && s === 1 ? .976 : .383];
    const key = s>0 ? 'upper-arm-1-' : 'left-';
    curve(key+'bracer',body,[[s*.541,2.295,0,.271],[s*.907,2.083,.062,.243],
      [s*1.152,raised ? 2.266 : 1.672,hand[2]*.551,.32],[...hand,.221]],accent);
    box(key+'fist','body',hand,[.694,.741,.557],[0,-s*.246,-s*.083],body);
    repeat(4,i => oval(key+'finger-'+i,iron,[hand[0]+(i-1.5)*.136,hand[1]+.026,hand[2]+.257],[.087,.205,.117],0));
    repeat(3,i => {
      const y = 2.192-i*.24;
      plate('breast-'+s+'-'+i,body,[s*.076,y,.399],[[0,0],[.456,.278],[.554,.086],[.112,-.16]],s,.107);
      twig('seam-'+s+'-'+i,accent,[s*.19,y-.136,.527],[s*.588,y+.091,.527],.024,.016,'eye');
      plume('basalt-'+s+'-'+i,[s*.599,2.18,-.126],[s*(.731+i*.135),2.539,-.137],
        [s*(.873+i*.318),2.873+(k === 'ridge' ? .403 : .097)-.186*i,-.041],.194,body,accent);
    });
    if (raised) flame(p,key+'jet',hand,.983,s*.125);
    if (k === 'ridge') repeat(4,i => twig('seismic-'+s+'-'+i,iron,[s*.856,.187,-.419+i*.246],
      [s*(1.042+i*.133),.872+i*.213,-.219+i*.199],.196,.012));
  }
}

function forge(p) {
  const { body, accent, detail: k, form, ring, box, twig, oval, bead, plume, curve } = p;
  const legs = k === 'legs';
  const y = legs ? 2.034 : k === 'jets' ? 1.967 : 1.68;
  oval('chamber',body,[0,y,0],[.768,.794,.583],2);
  ring('inlet','accent',[0,y,.459],.49,face,.093,iron);
  ring('inlet-light','eye',[0,y,.535],.378,face,.031,accent);
  oval('laser',dark,[0,y,.517],[.35,.35,.116]);
  bead('beacon',hot,[0,y,.593],.144,'eye');
  repeat(10,(i,a) => box('collar-'+i,'accent',[.554*cos(a),y+.554*sin(a),.505],
    [.148,.197,.09],[0,0,a],i%2 ? body : silver));
  if (form === 'cross' || form === 'snow') {
    const n = form === 'snow' ? 6 : 4;
    repeat(n,(i,a) => {
      const x = sin(a),z = cos(a);
      twig('spire-'+i,silver,[.486*x,y+.486*z,-.041],[1.381*x,y+1.381*z,-.041],.112,.014);
      for (const s of sides) twig('prong-'+i+'-'+s,accent,[.882*x,y+.882*z,-.041],
        [1.124*x+s*.199*z,y+1.124*z-s*.199*x,-.041],.076,.016);
    });
  } else if (form === 'rocket') {
    twig('nose',body,[0,y+.406,0],[0,y+1.771,0],.526,.018);
    ring('mark','accent',[0,y+.941,0],.329,undefined,.046,accent);
  } else crest(p,[0,y+.709,0],form,1.244);
  for (const s of sides) {
    const axis = [s*.937,y-.122,-.042];
    box('clamp-'+s,'dark',[s*.698,y,-.132],[.673,.241,.439],undefined,night);
    twig('booster-'+s,body,[axis[0],y-.478,-.109],[axis[0],y+.447,-.109],.227,.296,'accent');
    ring('headlight-'+s,'accent',[axis[0],y-.358,-.109],.258,undefined,.064,silver);
    if (legs) {
      curve('hose-'+s,night,[[s*.332,y-.316,-.183,.176],[s*.631,.9,.133,.244],[s*.743,.333,.032,.141]],silver);
      box('foot-'+s,'body',[s*.711,.239,.102],[.621,.322,.837],undefined,body);
      for (let j = 0;j<3;j++) box('footlight-'+s+'-'+j,'eye',[s*.711+(j-1)*.16,.22,.528],[.085,.057,.039],undefined,accent);
    } else {
      curve('jet-'+s,accent,[[axis[0],y-.443,-.106,.198],[axis[0]*.967,y-.809,-.171,.162],
        [axis[0]*.826,.191,-.112,.011]],pearl);
      if (k === 'fins') repeat(4,i => plume('fin-'+s+'-'+i,axis,[s*1.219,y+.314-i*.142,-.142],
        [s*1.529,y+.681-i*.326,-.296],.126,body,accent,'accent'));
      else {
        for (let i = 0;i<3;i++) box('vent-'+s+'-'+i,'accent',[axis[0],y+.11+i*.106,.177],
          [.34,.041,.067],[0,0,.049],iron);
        flame(p,'wake-'+s,[s*.643,.274,-.481],.639,-s*.257);
      }
    }
  }
}

function relics(p) {
  const { body, accent, form, detail: k, oval, ring, curve, bead, box, plate, twig } = p;
  const hand = form === 'hand';
  repeat(3,i => ring('base-'+i,i === 1 ? 'eye' : 'accent',[0,.129+.141*i,0],.748-i*.127,undefined,.075,i === 1 ? accent : iron));
  repeat(6,(i,a) => flame(p,'jet-'+i,[.511*sin(a),.343,.51*cos(a)],.752+.249*cos(2*a),.151*sin(a)));
  if (hand) {
    const closed = k === 'closed';
    curve('wrist',night,[[0,.257,0,.322],[.02,.746,-.071,.366],[.056,1.267,.049,.443]],body,[1,0,0],12);
    oval('palm',body,[0,1.601,0],[.711,.811,.378],2);
    ring('furnace','accent',[0,1.706,.361],.312,face,.045,gold);
    flame(p,'flame-eye',[0,1.396,.38],.692,.119);
    repeat(4,i => {
      const x = (i-1.5)*.303;
      const tip = closed ? [x,1.955,.568] : [x*1.761,3.456-.176*Math.abs(i-1),.341];
      curve('finger-'+i,body,[[x,2.021,0,.174],[x*1.246,2.634,0,.155],
        [x*1.347,closed ? 2.633 : 2.969,.304,.129],[...tip,.102]],accent);
      oval('fingertip-'+i,accent,tip,[.1,.132,.093],0);
      if (!closed) flame(p,'firetip-'+i,tip,.493,x*.543);
    });
    curve('thumb',body,[[-.492,1.581,.115,.203],[-.89,1.759,.296,.177],
      [-1.028,2.083,.362,.151],[closed ? -.536 : -1.394,2.241,.493,.122]],accent);
  } else if (form === 'eye' || form === 'clock' || form === 'mask') {
    const wide = form === 'mask';
    oval('lens',body,[0,1.829,0],[wide ? 1.137 : .791,wide ? .624 : .797,.564],2);
    oval('glass',dark,[0,1.879,.489],[wide ? .987 : .617,wide ? .374 : .628,.184],1);
    ring('rim','accent',[0,1.867,.56],.591,face,.065,gold);
    if (form === 'eye') {
      fan(p,1.785,6,.681,1.509);
      oval('iris',accent,[0,1.872,.611],[.44,.446,.14],1,'eye');
      oval('slit',night,[0,1.872,.714],[.074,.322,.084]);
      bead('spark',pearl,[-.128,2.049,.77],.073,'eye');
    } else if (wide) {
      for (const s of sides) {
        box('laser-'+s,'eye',[s*.391,1.924,.681],[.573,.126,.041],[0,0,s*.206],accent);
        twig('ear-'+s,iron,[s*.861,1.777,0],[s*1.364,2.715,-.05],.192,.048);
      }
    } else {
      repeat(12,(i,a) => box('mark-'+i,'eye',[.477*cos(a),1.867+.477*sin(a),.683],[.094,.036,.045],[0,0,a],silver));
      twig('minute',gold,[0,1.867,.674],[.264,2.223,.696],.029);
      twig('hour',gold,[0,1.867,.674],[-.284,1.783,.696],.039);
      bead('pivot',accent,[0,1.867,.709],.069);
    }
    for (let i = -2;i<=2;i++) flame(p,'corona-'+i,[i*.228,2.162,.026],1.337-.224*Math.abs(i),i*.151);
  } else if (form === 'statue') {
    box('plinth','body',[0,.588,0],[1.407,.489,.932],undefined,iron);
    curve('obelisk',body,[[0,.717,0,.636,.412],[0,2.514,0,.437,.362],[0,3.232,0,.211],[0,3.527,0,.015]],
      accent,[1,0,0],6);
    for (const s of sides) {
      plate('panel-'+s,iron,[s*.279,.914,.041],[[0,0],[.834,.632],[.911,2.253],[.445,1.846],[0,1.172]],s,.231);
      flame(p,'beacon-'+s,[s*.929,2.811,.152],.893,s*.112);
      for (let i = 0;i<4;i++) twig('ward-'+s+'-'+i,gold,[0,1.025+i*.277,.414],[s*.571,1.383+i*.271,.327],.051,.028);
    }
    ring('seal','accent',[0,2.571,.412],.328,face,.049,gold);
    bead('seal-eye',hot,[0,2.571,.439],.167,'eye');
  } else {
    curve('vase',body,[[0,.329,0,.432],[0,.917,0,.874],[0,1.567,0,.716],[0,1.904,0,.374],[0,2.227,0,.412]],
      gold,[1,0,0],14);
    ring('lip','accent',[0,2.236,0],.438,undefined,.092,accent);
    muzzle(p,'piper','beak',[0,2.643,0],1.094);
    twig('pipe',gold,[-.563,2.624,.656],[1.369,2.168,.668],.049,.079);
    for (const s of sides) curve('arm-'+s,body,[[s*.516,1.568,0,.15],[s*.957,1.847,.277,.106],
      [s*.494,2.491-s*.117,.664,.137]],gold);
    repeat(6,i => bead('key-'+i,night,[.016+i*.211,2.494-i*.05,.715],.029));
    flame(p,'top',[0,2.811,-.014],.747,.243);
  }
}

function gems(p) {
  const { body, accent, form, detail: k, plate, curve, ring } = p;
  const ruby = form === 'ruby';
  torso(p,'guard',ruby ? 'crescent' : form === 'star' ? 'star' : 'spires');
  arm(p,-1,[-.664,k === 'halo' ? 2.744 : 1.524,.417]);
  const fist = k === 'fist', x = k === 'halo' ? .597 : .819, y = fist ? 2.185 : k === 'halo' ? 2.738 : 1.757;
  arm(p,1,[x,y,.727],fist);
  for (const s of sides) {
    plate('quartz-'+s,accent,[s*.486,2.273,.22],[[0,0],[.393,-.207],[.554,.524],[.107,.194]],s,.16);
    plate('belt-'+s,gold,[s*.088,1.633,.271],[[0,0],[.417,-.061],[.445,-.581],[.063,-.192]],s);
  }
  if (k === 'halo') ring('orbit','accent',[0,2.29,-.359],1.169,face,.073,accent);
  const r = fist ? .479 : ruby ? .368 : .332,cy = fist ? y : y+.49;
  curve('crystal',body,[[x,cy-r,.916,.014],[x,cy-.024,.916,r],[x,cy+.216,.916,r*.776],
    [x,cy+r,.916,.018]],accent,[1,0,0],ruby ? 5 : 6);
  if (k === 'palm') for (const s of sides) ring('brace-'+s,'accent',[x,cy+s*.128,.916],r,undefined,.046,gold);
  if (k === 'gem') repeat(ruby ? 4 : 6,(i,a) => p.bead('shard-'+i,pearl,[x+.503*cos(a),cy+.503*sin(a),.951],.075));
}

function wood(p) {
  const { body, accent, form, detail: k, curve, twig, bead, oval } = p;
  const wide = k === 'roots', fork = form === 'fork', tall = form === 'plume';
  const w = wide ? .642 : fork ? .479 : .396;
  curve('trunk',body,[[0,.312,0,w*1.217],[.1,1.018,0,w*.81],[-.085,1.677,0,w],
    [0,2.193,0,w*1.09],[0,2.469,-.058,.237]],accent);
  repeat(wide ? 8 : 5,(i,a) => {
    const x = cos(a), z = sin(a);
    curve('root-'+i,body,[[x*w*.741,.802,z*w*.661,.172],[x*.687,.296,z*.637,.139],
      [x*(wide ? 1.363 : 1.017),.121,z*1.095,.026]],night);
  });
  for (const s of sides) {
    const y = k === 'strike' && s === 1 ? 1.358 : 2.516;
    curve('bough-'+s,body,[[s*.21,1.477,0,.255],[s*.738,1.691,.133,.178],[s*.962,y,.338,.097]],accent);
    for (let i = -1;i<=1;i++) {
      const key = s+'-'+i,tip = [s*(1.027+i*.207),y+.232,.617-i*.112];
      twig('branch-'+key,body,[s*.962,y,.338],tip,.073,.035);
      flame(p,'leaf-'+key,tip,.413+i*.074,s*.112);
    }
    flame(p,'canopy-'+s,[s*.169,2.109,-.13],fork ? 1.598 : 1.115,s*(fork ? .613 : .324));
  }
  if (!fork) flame(p,'leader',[0,2.349,0],tall ? 1.686 : 1.163,.101);
  oval('socket',night,[0,1.951,w*.884],[.259,.311,.176]);
  bead('iris',hot,[0,1.95,w+.083],.187,'eye');
  oval('pupil',dark,[.015,1.945,w+.248],[.053,.13,.033],0);
  if (form === 'stripe') repeat(4,i => twig('stripe-'+i,pearl,[-.228,.69+i*.231,.318],[.277,.851+i*.231,.282],.036));
  if (form === 'knot') p.ring('bark','accent',[0,1.086,.576],.289,face,.059,gold);
}

function crawlers(p) {
  const { body, accent, form, detail: k, twig, oval, plume, curve, ring, bead } = p;
  const wheels = k === 'wheels', gecko = k === 'gecko', club = form === 'club';
  oval('carapace',body,[0,1.03,-.256],[gecko ? .444 : .691,.581,.917],2);
  oval('skull',body,[0,1.253,.642],[.495,.459,.495]);
  p.eyes(.209,1.348,1.025,.092,hot);
  curve('tail',body,[[0,.967,-.772,.216],[0,1.356,-1.216,.164],
    [.184,1.953,-1.217,.125],[.107,2.347,-.668,.079]],accent);
  if (club) oval('mallet',iron,[.104,2.364,-.689],[.422,.301,.354]);
  else flame(p,'ember',[.107,2.347,-.668],gecko ? 1.011 : .748,gecko ? -.412 : .115);
  for (const s of sides) {
    curve('mandible-'+s,gold,[[s*.317,1.087,.795,.147],[s*.408,.994,1.183,.12],[s*.198,1.131,1.374,.012]],pearl);
    const n = gecko ? 2 : 3;
    repeat(n,i => {
      const z = (i-(n-1)/2)*(gecko ? .961 : .603), a = s+'-'+i;
      if (wheels) {
        ring('wheel-'+a,'dark',[s*.61,.386,z],.234,[0,PI/2,0],.086,iron);
        twig('axle-'+a,accent,[s*.241,.632,z],[s*.609,.386,z],.107);
        bead('hub-'+a,gold,[s*.61,.386,z],.156);
      } else {
        const heel = [s*(gecko ? 1.251 : 1.021),.179,z*1.578];
        curve('limb-'+a,iron,[[s*.296,1.041,z,.137],[s*.861,gecko ? .629 : 1.064,z*1.29,.145],[...heel,.098]],body);
        oval('foot-'+a,accent,heel,[.146,.089,.215],0);
        if (gecko) for (let j = -1;j<=1;j++)twig('toe-'+a+'-'+j,pearl,heel,[heel[0]+j*.115,.105,heel[2]+.297],.044,.022);
      }
    });
    if (form === 'jets') flame(p,'jet-'+s,[s*.417,1.203,-.731],1.323,s*.486);
    if (form === 'fan' || form === 'blades') repeat(form === 'fan' ? 5 : 2,i => plume('sail-'+s+'-'+i,[s*.267,1.021,.17],
      [s*.822,1.538,.099-i*.174],[s*(1.447-i*.194),1.694+i*.191,-.038-i*.22],.191,
      form === 'fan' ? accent : iron,pearl));
    if (form === 'scales' || form === 'vents') repeat(5,i => {
      const z = .278-i*.259;
      if (form === 'scales') oval('tile-'+s+'-'+i,accent,[s*.269,1.473,z],[.261,.107,.253]);
      else twig('vent-'+s+'-'+i,iron,[s*.341,1.049,z],[s*(.667+.088*i),1.683,z],.139,.091);
    });
  }
}

function retinue(p) {
  const { body, accent, detail, twig, oval, curve, bead } = p;
  const march = detail === 'march';
  for (const i of march ? [-1,0,1] : sides) {
    const x = i*(march ? .811 : .547), z = march && i === 0 ? .621 : -.243, h = i === 0 ? 2.191 : 1.867;
    const pos = (u,y,v) => [x+u,y,z+v];
    curve('coat-'+i,body,[[...pos(0,.742,0),.321],[...pos(0,1.166,0),.217],[...pos(0,h-.19,.112),.286]],accent);
    oval('head-'+i,night,pos(0,h,.197),[.292,.321,.278]);
    oval('hat-'+i,body,pos(0,h+.179,.184),[.341,.188,.308]);
    flame(p,'fire-'+i,pos(0,h+.295,.133),.669,-.21);
    for (const s of sides) {
      const k = i+'-'+s;
      const foot = pos(s*.231,.179,march ? s*.417 : s*.177);
      bead('eye-'+k,hot,pos(s*.098,h,.441),.058,'eye');
      twig('leg-'+k,iron,pos(s*.139,.804,0),foot,.129,.097);
      oval('boot-'+k,body,foot,[.155,.109,.213],0);
      const hand = pos(s*.479,march ? h-.363+s*.597 : 1.163,s*-.331);
      twig('arm-'+k,body,pos(s*.163,h-.313,.053),hand,.136,.096);
      bead('mitten-'+k,gold,hand,.131);
    }
    if (!march) {
      twig('staff-'+i,iron,pos(i*.497,.094,.111),pos(i*.497,2.713,.111),.046);
      flame(p,'watch-'+i,pos(i*.497,2.516,.114),.727,i*.272);
    }
  }
}

function phantoms(p) {
  const { body, accent, form, curve, oval, twig, bead } = p;
  const skull = form === 'skull',triple = form === 'triple';
  const n = skull ? 6 : 9;
  repeat(n,(i,a) => {
    const x = sin(a),z = cos(a);
    curve('coil-'+i,body,[[x*.367,1.998,z*.387,.144],[x*.558,1.119,z*.588,.157],
      [x*.697,.317,z*.727,.107],[x*1.131,.21,z*1.177,.053],[x*1.257,skull ? .552 : .981+.339*x,z*1.264,.014]],accent);
  });
  for (const i of triple ? [-1,0,1] : [0]) {
    const x = i*.611,y = i === 0 ? 2.368 : 1.826,z = i === 0 ? .186 : -.1;
    const r = triple ? .421 : .683;
    oval('hood-'+i,body,[x,y,z],[r,r*1.139,r]);
    flame(p,'wisp-'+i,[x,y+r*.721,z],1.077,.33*i);
    if (!skull) {
      oval('eye-'+i,hot,[x,y,z+r*.861],[r*.719,r*.392,.136],1,'eye');
      oval('pupil-'+i,dark,[x,y,z+r*.861+.117],[r*.124,r*.361,.064],1);
    } else {
      for (const s of sides) {
        oval('socket-'+s,night,[s*.279,y,z+.591],[.204,.199,.109]);
        bead('ember-'+s,accent,[s*.247,y,z+.683],.073,'eye');
      }
      repeat(6,j => twig('tooth-'+j,pearl,[(j-2.5)*.117,y-.241,z+.426],[(j-2.5)*.126,y-.718,z+.592],.067,.044));
    }
  }
}

const builders = { court, guards: guard, shrine, wisps, pack, birds, wyrms, giants, forge, relics, gems, wood, crawlers, retinue, phantoms };
export const emberBuilders = Object.fromEntries(Object.entries(builders).map(([group, build]) => [
  'ember10-' + group, tools => build({ ...tools, ...emberForms.get(tools.anatomy) })
]));
