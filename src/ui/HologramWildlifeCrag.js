// Stone, mineral and fossil studies. Profile names encode a subject, a
// silhouette and a pose or attachment. Details follow the same joints as
// the larger parts, including the raised arm, mandible and paired wings.
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const basalt = '#322e46', clay = '#8b533c', bone = '#f2dfb6', gold = '#eaba53';
const iron = '#606679', silver = '#c1d5e0', ice = '#f3fdff', ink = '#161a32';
const rose = '#e74552', sky = '#5098ef', grass = '#429561';
const rainbow = [rose, gold, sky, grass, '#cc6aba'];
const front = [0, 0, 0];
const cross = [0, PI / 2, 0];
const up = [0, 1, 0];

function repeat(n, add) {
  for (let i = 0; i < n; i++) add(i, i * 2 * PI / n);
}

// Shoulder, girdle and long tapered cap of a cut stone.
function gem(p, key, [x, y, z], h, r, tint = p.accent, dx = 0) {
  p.curve(key, tint, [[x, y, z, .013], [x + dx * .28, y + h * .28, z, r],
    [x + dx * .69, y + h * .69, z, r * .89], [x + dx, y + h, z, .007]], ice, [1, 0, 0], 5);
  p.twig(key + '-gleam', ice, [x + dx * .31, y + h * .31, z + r * .91],
    [x + dx * .6, y + h * .6, z + r * .82], r * .082, .004, 'eye');
}

function disk(p, key, [x, y, z], r, tint = p.accent) {
  p.twig(key + '-boss', tint, [x, y, z - .084], [x, y, z], r, r * .91, 'accent');
  p.ring(key + '-trim', 'accent', [x, y, z], r * .85, front, r * .084, gold);
  p.bead(key + '-light', ice, [x, y, z], r * .28, 'eye');
}

function feathers(p, y, stone = false) {
  for (const s of sides) {
    const k = 'wing-' + s + '-';
    const elbow = [s * .879, y + .42, -.517];
    p.twig(k + 'root', basalt, [s * .159, y, -.12], elbow, .125, .087);
    repeat(5, i => {
      const tip = [s * (1.51 - .107 * i), y + .99 - .452 * i, -.69 - .164 * i];
      const start = [s * (.82 - i * .109), y + .399 - i * .084, -.47];
      if (stone) p.twig(k + 'column-' + i, i%2 ? p.accent : p.body, start, tip, .173, .025);
      else p.plume(k + 'feather-' + i, start, [s * (1.136 - .122 * i), y + .44 - .241 * i, -.631],
        tip, .149, p.body, i%2 ? ice : p.accent);
    });
  }
}

function legs(p, bulky = false, shift = 0) {
  const { oval, twig, body, accent, box } = p;
  const w = bulky ? .462 : .329, r = bulky ? .268 : .162;
  for (const s of sides) {
    const knee = [s * w, .822, .149 + shift * s];
    const ankle = [s * (w + .076), .279, -.047 + shift * s];
    twig('thigh-' + s, basalt, [s * w * .6, 1.442, 0], knee, r, r * .75);
    oval('joint-' + s, accent, knee, [r, r, r]);
    twig('shin-' + s, body, knee, ankle, r * 1.114, r * .809);
    oval('boot-' + s, body, [ankle[0], .214, ankle[2] + .14], [r * 1.384, .156, r + .156]);
    box('tread-' + s, 'dark', [ankle[0], .094, ankle[2] + .14], [r * 2.343, .085, r + .319], front, basalt);
    twig('shin-inlay-' + s, accent, [knee[0], .757, knee[2] + r], [ankle[0], .292, ankle[2] + r], .057, .025);
  }
}

function mask(p, [x, y, z], w, variant = 'visor') {
  const { oval, bead, twig, body, accent } = p;
  oval('face', body, [x, y, z], [w, w * 1.081, w * .952]);
  oval('eye-recess', ink, [x, y, z + w * .752], [w * .864, w * .426, w * .292]);
  for (const s of sides) {
    oval('eye-' + s, accent, [x + s * w * .388, y, z + w], [w * .263, w * .163, w * .108], 0, 'eye');
    if (variant === 'visor') twig('brow-' + s, silver, [x, y + w * .187, z + w],
      [x + s * w * .815, y + w * .472, z + w * .729], w * .153, w * .075);
    if (variant === 'fang') twig('tusk-' + s, bone, [x + s * w * .45, y - w * .691, z + w * .576],
      [x + s * w * .622, y - w * .066, z + w * 1.259], w * .179, .009);
  }
  bead('diadem', gold, [x, y + .587 * w, z + .741 * w], w * .156);
}

function gauntlet(p, s, shoulder, elbow, [x, y, z], r, cuff = p.body) {
  p.twig('upper-arm-' + s, basalt, shoulder, elbow, r * .69, r * .58);
  p.bead('upper-arm-' + s + '-hinge', silver, elbow, r * .693);
  p.twig('gauntlet-' + s, cuff, elbow, [x, y, z], r * .98, r * .705);
  p.oval('hand-' + s, p.body, [x, y, z], [r, r, r]);
  repeat(3, i => p.oval('hand-' + s + '-digit-' + i, cuff, [x + (i - 1) * r * .597, y, z + r * .689],
    [r * .311, r * .637, r * .39], 0));
}

function giants(p) {
  const { form, detail, name, body, accent, twig, oval, bead, box, curve, ring } = p;
  const crouch = detail === 'slam', lean = detail === 'lean', rising = detail === 'rise';
  const w = crouch ? .927 : lean ? .643 : .802;
  const h = crouch ? 1.811 : rising ? 1.978 : lean ? 2.124 : 2.375;
  const z = crouch ? .54 : lean ? .424 : .03;
  const head = h + .501;
  if (!rising) legs(p, true, crouch ? .32 : .11);
  else repeat(8, (i, a) => gem(p, 'spirit-' + i, [.573 * sin(a), .11, .562 * cos(a)], 1.438, .247, body, -.23 * sin(a)));
  curve('abdomen', basalt, [[0, 1.086, 0, .332], [0, 1.387, .07, .407], [0, h, z, w * .841, .401]], body);
  oval('chest', body, [0, h - .204, z], [w, .542, .479], 2);
  if (form === 'void') {
    oval('portal', ink, [0, h - .3, z + .443], [.385, .399, .111]);
    ring('event-horizon', 'eye', [0, h - .3, z + .483], .405, front, .046, accent);
    ring('spacetime', 'accent', [0, h - .3, z + .532], .276, [.82, .382, .7], .03, silver);
  } else disk(p, 'chest', [0, h - .3, z + .505], .221);
  mask(p, [0, head, z + .079], .395, form);
  for (const s of sides) {
    const x = w * s, shoulder = [x, h, z], elbow = [s * (lean ? .82 : 1.074), h - .461, z + .041];
    oval('shoulder-' + s, body, shoulder, [.417, .383, .389]);
    const lifts = detail === 'roar' || (detail === 'salute' && s > 0) || (detail === 'mallet' && s < 0);
    const hand = lifts ? [s * 1.148, h + .649, z + .347]
      : detail === 'thrust' && s > 0 ? [.549, h - .192, 1.114]
      : detail === 'guard' ? [s * .535, h - .711, .702]
      : [s * (crouch ? 1.029 : .946), crouch ? .516 : h - 1.163, z + .364];
    if (lifts) elbow[1] = h + .068;
    gauntlet(p, s, shoulder, elbow, hand, .357, form === 'flint' || name === 'gold' ? accent : body);
    if (detail === 'mallet' && s < 0) {
      twig('haft', clay, [hand[0], hand[1] - .36, .409], [-.953, 3.731, .443], .074);
      box('iron-head', 'body', [-.953, 3.683, .407], [1.01, .437, .444], [0, 0, -.19], iron);
    }
    if (detail === 'extra') gauntlet(p, s, [x*.7, h-.412, 0], [x*1.352, h-.611, .484],
      [s*.755, h+.16, .887], .252, accent);
    if (form === 'tower') {
      box('turret-' + s, 'body', [x, h + .295, z], [.53, .568, .501], front, body);
      repeat(3, i => box('merlon-' + s + '-' + i, 'accent', [x + (i-1)*.178, h+.631, z], [.127,.126,.433], front, accent));
    } else if (form === 'peaks' || form === 'crystal' || form === 'thorns') {
      const n = form === 'thorns' ? 5 : form === 'peaks' ? 3 : 2;
      repeat(n, i => gem(p, 'shoulder-' + s + '-' + i, [x, h+.116, z-.174+i*.11],
        .46 + .468*i/n, .163, i%2 ? body : accent, s*(.554-i*.689/n)));
    } else if (form === 'gear') {
      disk(p, 'bearing-' + s, [x, h, z+.38], .281);
      repeat(8, (i, a) => box('cog-' + s + '-' + i, 'accent', [x+.287*sin(a),h+.287*cos(a),z+.341],
        [.1,.164,.128],[0,0,-a],iron));
    } else if (form === 'goggles') disk(p, 'goggle-' + s, [s*.189,head,z+.503],.194,silver);
    else if (form === 'mask') p.plate('temple-' + s, gold, [s*.311,head,z+.133],
      [[-.029,.341],[.295,.262],[.411,-.633],[.116,-.493]], s);
    else if (form === 'flint') twig('flint-' + s, accent, [x,h+.079,z+.033], [x*1.701,h+.57,z],.234,.014);
    else if (form === 'horns') curve('horn-' + s, bone, [[s*.23,head+.21,z,.171],[s*.564,head+.332,z,.102],[s*.735,head+.83,z+.185,.012]],gold);
    else if (form === 'stump') box('pillar-' + s, 'body', [x,h,z], [.721,.691,.732], [0,0,s*.128],body);
    else if (form === 'mud') repeat(4, i => oval('drip-' + s + '-' + i, clay, [x+s*(i-2)*.111,h-.153-.107*(i%2),z+.293], [.085,.279,.091],0));
  }
  if (form === 'crown' || form === 'crest') {
    const t = form === 'crown' ? 2 : 1;
    for (let i = -t; i <= t; i++) gem(p, 'crest-' + i, [i*.122,head+.288,z],.66-.131*Math.abs(i),.113,accent,i*.201);
  }
}

function crest(p, form, y, z) {
  const { body, accent, twig, plume, curve, ring, bead, box } = p;
  if (form === 'halo' || form === 'rotor' || form === 'crown' || form === 'diamond') {
    ring('circlet','accent',[0,y-.137,z-.456],.631,front,.053,gold);
    const n = { halo:12, rotor:3, crown:7, diamond:4 }[form];
    repeat(n,(i,a) => {
      const x = sin(a), v = cos(a);
      twig('sun-'+i,accent,[x*.579,y-.137+v*.579,z-.456],
        [x*.899,y-.137+v*.899,z-.456],form === 'rotor' ? .162 : .095,.022);
    });
  } else if (['crystal','crest','thorns','fins','jackal','horns'].includes(form)) {
    const n = { crystal:2, crest:0, thorns:3, fins:1, jackal:1, horns:1 }[form];
    for (let i=-n;i<=n;i++) {
      if (form==='fins' || form==='horns' || form==='jackal') {
        if (i===0) continue;
        const tip = form==='horns' ? .8 : form==='jackal' ? .43 : .624;
        plume('fin-'+i,[i*.249,y-.176,z],[i*(tip+.253)*.5,y+.117,z+.076],
          [i*tip,y+(form==='jackal' ? .59 : .471),z-.16],form==='horns' ? .103 : .163,body,accent);
      } else gem(p,'crown-'+i,[i*.086,y-.122,z],.711-.082*Math.abs(i),.113,accent,i*.18);
    }
  } else if (form === 'beard' || form === 'braid' || form === 'pony') {
    const beard = form === 'beard';
    for (const s of beard ? [-1,0,1] : form==='braid' ? sides : [1]) {
      const x = s*(beard ? .124 : .277), f = z+(beard ? .296 : -.109), h = y-(beard ? .502 : .029);
      curve('braid-'+s,clay,[[x,h,f,.093],[x+s*.186,h-.279,f+.07,.142],
        [x+s*.365,h-.54,f,.117],[x+s*.452,h-.743,f-.165,.012]],gold);
      bead('knot-'+s,gold,[x+s*.336,h-.494,f+.016],.119);
    }
  } else if (form === 'visor' || form === 'bars' || form === 'mask') {
    if (form === 'bars') repeat(5,i => box('grate-'+i,'accent',[(i-2)*.103,y-.383,z+.297],[.051,.292,.111],front,silver));
    else if (form === 'mask') {
      box('tie','body',[0,y-.124,z],[.662,.123,.472],front,rose);
      for(const s of sides) plume('trail-'+s,[-.231,y-.129,z],[-.511,y-.038,z-.267],[-1.056,y-.228+s*.301,z-.672],.094,rose,body);
    } else box('faceplate','eye',[0,y-.231,z+.32],[.446,.062,.047],front,accent);
  } else if (form === 'poles' || form === 'turret') {
    const u = form === 'poles';
    for(const s of sides) {
      const x = s*(u ? .283 : .181);
      box('antenna-'+s,'body',[x,y+.114,z],[.151,u ? .822 : .412,.238],front,body);
      box('terminal-'+s,'accent',[x,y+(u ? .539 : .267),z],[.166,.152,.246],front,s>0 ? rose : sky);
    }
  } else if (form === 'shell' || form === 'helm' || form === 'cap' || form === 'queen') {
    const shell = form==='shell';
    p.oval('dome',body,[0,y-.076,z],[shell ? .472 : .356,.228,.359]);
    ring('brim','accent',[0,y-.12,z],form==='cap' ? .486 : .347,undefined,.048,accent);
    if (form==='queen') {
      repeat(5,i => gem(p,'tiara-'+i,[(i-2)*.097,y+.029,z+.216],.42-.089*Math.abs(i-2),.084,gold,(i-2)*.038));
      for(const s of sides) plume('hair-'+s,[s*.153,y,z-.09],[s*.383,y-.44,z-.36],[s*.549,y-1.383,z-.413],.169,body,silver);
    } else if (shell) repeat(4,i => ring('ridge-'+i,'accent',[0,y-.047+i*.048,z],.426-.043*i,undefined,.024,gold));
    else if(form==='helm') bead('crest',accent,[0,y+.153,z],.116);
  }
}

// Separate pose anchors keep the instrument and right hand together throughout
// the attack animation. The left arm can brace a shield independently.
function equipment(p, [x, y, z], kind) {
  const { twig, plate, box, ring, bead, accent, body, oval } = p;
  const handle = (h, tilt = -.132) => twig('hand-1-handle',clay,[x-tilt*.57,y-.552,z],[x+tilt,y+h,z],.051,.039);
  if (kind==='lens' || kind==='lamp' || kind==='baton' || kind==='pick' || kind==='hammer') {
    handle(.925);
    const q = x-.132;
    if (kind==='lens') {
      ring('hand-1-lens','accent',[q,y+1,z],.302,front,.058,gold);
      oval('hand-1-glass',accent,[q,y+1,z],[.268,.265,.042],1,'glow');
    } else if (kind==='lamp') {
      gem(p,'hand-1-lamp',[q,y+.694,z],.535,.156,accent);
      for(const s of sides) twig('hand-1-housing-'+s,gold,[q+s*.189,y+.67,z],[q+s*.141,y+1.23,z],.029);
      for(const h of [.681,1.235]) ring('hand-1-rim-'+h,'accent',[q,y+h,z],.182,undefined,.034,gold);
    } else if(kind==='pick') {
      p.curve('hand-1-pick',iron,[[q-.439,y+.678,z,.019],[q,y+.908,z,.095],[q+.419,y+.779,z,.028]],silver,up);
    } else if(kind==='hammer') box('hand-1-hammer','body',[q,y+.919,z],[.691,.403,.346],[0,0,.177],iron);
    else gem(p,'hand-1-prism',[q,y+.855,z],.511,.152);
  } else if (kind==='sword' || kind==='lance' || kind==='blade') {
    const long = kind==='lance';
    handle(long ? 1.418 : .435,.108);
    if (!long) twig('sword-guard',gold,[x-.198,y+.307,z],[x+.318,y+.252,z],.049);
    gem(p,'sword-point',[x+.082,y+(long ? 1.127 : .173),z],long ? .694 : 1.32,long ? .131 : .182,accent,long ? .065 : .404);
  } else if(kind==='bow') {
    p.curve('hand-1-bow',gold,[[x-.327,y-.848,z,.033],[x+.072,y-.42,z,.067],[x,y,z,.04],
      [x+.072,y+.427,z,.067],[x-.327,y+.851,z,.033]],accent);
    twig('hand-1-string',bone,[x-.327,y-.848,z],[x-.327,y+.851,z],.012);
  } else if(kind==='lute') {
    for(const s of sides) oval('hand-1-soundbox-'+s,body,[x+s*.157,y-.196,z+.154],[.274,.303,.092]);
    disk(p,'hand-1-rosette',[x,y-.143,z+.273],.119);
    box('hand-1-neck','body',[x-.24,y+.461,z+.162],[.144,1.344,.141],[0,0,.476],clay);
    repeat(4,i => twig('hand-1-string-'+i,silver,[x+.139+i*.027,y-.327,z+.284],[x-.568+i*.027,y+1.042,z+.27],.008));
  } else if(kind==='shield' || kind==='buckler') {
    const shield = kind==='shield';
    if(shield) plate('hand-1-shield',body,[x,y,z+.217],[[0,.691],[.495,.362],[.391,-.377],[0,-.753],[-.391,-.377],[-.495,.362]],1,.157);
    disk(p,'hand-1-boss',[x,y,z+.396],shield ? .315 : .412);
  }
}

function guardians(p) {
  const { form, detail, name, body, accent, curve, oval, bead, plate, twig } = p;
  const heavy = form==='bars' || form==='shell' || detail==='fist';
  const regal = form==='queen' || form==='braid';
  const tall = form==='crown' || form==='queen';
  const w = heavy ? .589 : regal ? .363 : .482;
  const h = tall ? 2.393 : heavy ? 2.188 : 2.281;
  legs(p,heavy,detail==='sword' ? -.338 : .171);
  curve('tunic',body,[[0,1.167,0,.392,.332],[0,1.651,0,w*.691,.248],[0,h-.107,0,w,.381],[0,h+.191,0,.216]],accent);
  if (detail==='wing') feathers(p,h,form==='thorns');
  if (regal) curve('skirt',body,[[0,1.44,0,.282],[0,1.17,-.015,.405],[0,.733,-.037,.637,.532]],accent);
  const ahead = detail==='shield' || detail==='fist';
  for(const s of sides) {
    const x = s*w;
    oval('shoulder-'+s,body,[x,h,0],[.261,.235,.254]);
    plate('pauldron-'+s,accent,[x,h,.118],[[0,.295],[.496,.471],[.298,-.117],[-.073,-.254]],s);
    twig('lapel-'+s,gold,[x*.986,h+.032,.209],[0,h-.348,.358],.067,.056);
    const hand = s>0 ? [ahead ? .529 : .83,ahead ? 1.936 : 1.563,ahead ? .825 : .643] : [-.727,1.261,.211];
    gauntlet(p,s,[x,h,0],[s*.763,h-.36,.082],hand,heavy ? .239 : .183,accent);
    if (s>0) equipment(p,hand,detail);
  }
  gem(p,'heart',[0,h-.604,.339],.573,.146);
  mask(p,[0,h+.481,.036],.318);
  crest(p,form,h+.747,.036);
  if (name==='grysta' || name==='tohushaddoll' || name==='core') {
    for(const s of sides) twig('puppet-'+s,rose,[s*.79,1.472,.139],[s*.893,h+1.285,-.092],.012);
  }
}

function prospectors(p) {
  const { form, detail, body, accent, oval, box, twig, curve } = p;
  legs(p,false,.217);
  curve('field-jacket',body,[[0,1.143,-.081,.541,.422],[0,1.598,0,.312],[0,2.139,0,.471,.329],[0,2.379,0,.244]],clay);
  box('pack','body',[0,1.901,-.436],[.715,.787,.366],front,clay);
  for(const s of sides) {
    curve('strap-'+s,gold,[[s*.258,2.036,-.516,.044],[s*.33,2.369,-.085,.054],[s*.236,2.08,.267,.062],[s*.221,1.578,.273,.041]]);
    gem(p,'sample-'+s,[s*.194,2.042,-.497],.811,.134,accent,s*.339);
    const hand = [s*.799,s>0 ? 1.653 : 1.31,s>0 ? .513 : .107];
    gauntlet(p,s,[s*.389,2.207,0],[s*.668,1.964,.025],hand,.187,clay);
    if (s>0) equipment(p,hand,detail);
  }
  mask(p,[0,2.666,.018],.349);
  crest(p,form,2.951,.018);
  disk(p,'compass',[0,1.615,.364],.144);
}

function magnetic(p) {
  const { form, detail, body, accent, box, bead, twig, ring } = p;
  const twin = detail==='twin', poles = detail==='plus' || detail==='minus';
  legs(p,true,twin ? -.179 : .174);
  box('chassis','body',[0,1.866,0],[1.058,.823,.622],front,body);
  box('belt','accent',[0,1.458,0],[.787,.197,.704],front,iron);
  disk(p,'flux',[0,1.945,.361],.293);
  for (const s of sides) {
    const x=s*.651;
    box('motor-'+s,'body',[x,2.219,0],[.452,.543,.576],[0,0,s*.197],body);
    const h=twin || (detail==='coil' && s>0) ? 2.362 : 1.534;
    const hand=[s*.887,h,.642];
    gauntlet(p,s,[x,2.218,0],[s*1.022,1.826,.008],hand,.244,iron);
    const side=s>0 ? rose : sky;
    if (twin || poles || detail==='fist') {
      for (const j of sides) {
        const a=hand[0]+j*.153;
        box('gauntlet-'+s+'-magnet-'+j,'accent',[a,h,.997],[.129,.224,.563],front,s>0 ? rose : sky);
        box('gauntlet-'+s+'-cap-'+j,'accent',[a,h,1.292],[.135,.23,.087],front,silver);
      }
      if(poles) {
        box('sign-'+s,'eye',[x,2.279,.312],[.246,.041,.045],front,side);
        if(detail==='plus') box('cross-'+s,'eye',[x,2.279,.312],[.041,.246,.045],front,side);
      }
    } else if (detail==='jet') {
      twig('thruster-'+s,silver,[x,1.739,-.417],[x,2.839,-.417],.173,.137);
      gem(p,'jet-'+s,[x,.736,-.417],1.003,.166,s>0 ? sky : rose);
    } else if (detail==='rail') {
      for(const j of sides) twig('rail-'+s+'-'+j,iron,[hand[0]+j*.113,h,.621],[hand[0]+j*.113,h+.397,1.514],.065);
    } else if (detail==='coil') {
      repeat(4,i => ring('coil-'+s+'-'+i,'accent',[hand[0],h,.697+i*.139],.267,front,.043,i%2 ? side : silver));
    } else if(detail==='orb') {
      bead('charge-'+s,side,hand,.335,'eye');
      ring('orbit-'+s,'accent',hand,.441,[.352,s*.75,.25],.042,accent);
    } else if(s>0) equipment(p, hand,detail);
    if(twin) twig('blade-'+s,accent,[s*.39,2.109,-.061],[s*1.464,3.257,-.353],.193,.014);
  }
  mask(p,[0,2.618,.094],.334);
  crest(p,form,2.871,.094);
}

function wyrms(p) {
  const { form, detail, body, accent, oval, bead, twig, curve, box, plume } = p;
  const fossil=detail==='rib', block=form==='bricks';
  if(block) {
    repeat(8,i => box('segment-'+i,'body',[0,.382+.294*i,.288*cos(i*.922)],
      [.742,.314,.601],[0,.124*i,0],rainbow[i%4]));
  } else {
    curve('dragon',body,[[-1.28,.176,.317,.028],[-.87,.279,-.667,.144],[0,.583,-.724,.367],
      [0,1.176,-.439,.601,.576],[0,1.902,.013,.471],[0,2.489,.232,.236],[0,2.832,.485,.308]],accent);
    for(const s of sides) {
      repeat(5,i => {
        const y=.841+i*.286,z=(i-2)*.154;
        const x=sin(.457*(i+1))*.472+.052;
        curve('rib-'+s+'-'+i,fossil ? bone : body,[[0,y,z-.543,.066],[s*x,y+.117,z,.124],[s*.263,y-.087,z+.376,.076],
          [s*.123,y-.145,z+.465,.018]],accent);
      });
      if(detail==='peaks') repeat(4,i => gem(p,'peak-'+s+'-'+i,[s*.227,.586+i*.269,-.638],.799+i*.159,.229,body,s*(.971-.212*i)));
    }
  }
  if(detail==='eclipse') disk(p,'eclipse',[0,2.356,-.712],1.213,ink);
  else if(detail!=='peaks') feathers(p,1.783,detail==='obsidian' || block);
  oval('skull',fossil ? bone : body,[0,2.834,.554],[.437,.402,.495]);
  oval('snout',fossil ? bone : body,[0,2.764,1.025],[.367,.176,.387]);
  oval('jaw-lower',body,[0,2.419,1.003],[.32,.128,.372]);
  for(const s of sides) {
    const x=s*.357;
    bead('eye-'+s,accent,[s*.292,2.908,.917],.094,'eye');
    if(form==='saw' || form==='skull') {
      const n=form==='saw'?4:2;
      repeat(n,i => twig('crown-'+s+'-'+i, bone,[x*.67,2.948,.351+i*.103],[s*(.578+i*.067),3.29+i*.072,-.21+i*.142],.109,.007));
    } else if(form==='horns') curve('horn-'+s,accent,[[x,2.949,.454,.126],[x*2,3.015,.423,.172],[x*2.35,3.648,.195,.017]],gold);
    else if(form==='split') plume('crest-'+s,[x*.731,2.94,.604],[x,3.26,.36],[x*2.516,3.598,-.23],.198,body,accent);
    else gem(p,'crown-'+s,[x*.501,3.046,.511],.593,.163,accent,s*.189);
    repeat(4,i => twig('tooth-'+s+'-'+i,bone,[s*.241,2.677,.842+i*.119],[s*.225,2.537,.867+i*.119],.049,.011));
    const foot = [s*.591,.262,.376];
    oval('leg-'+s,body,[x,.793,-.046],[.314,.461,.395]);
    twig('ankle-'+s,body,[s*.451,.791,.011],foot,.197,.143);
    oval('paw-'+s,body,foot,[.239,.182,.323]);
    curve('arm-'+s,body,[[x,1.872,.163,.186],[x*2.042,1.472,.247,.114],[x*2.256,1.631,.72,.182]],accent);
    repeat(3,i => {
      const a=i-1;
      twig('nail-'+s+'-'+i,bone,[foot[0]+a*.123,.259,.592],[foot[0]+a*.173,.129,.946],.086,.008);
      twig('claw-'+s+'-'+i,accent,[x*2.25+a*.107,1.657,.723],[x*2.32+a*.123,1.551,1.075],.066,.008);
    });
  }
}

function chimeras(p) {
  const { form, detail, body, accent, bead, oval, twig, curve, plume, ring } = p;
  const ape=form==='ape', low=['shell','mole','scale'].includes(form), sphinx=['ram','royal','beak'].includes(form);
  const h=ape ? 1.693 : low ? 1.054 : sphinx ? 1.338 : 1.452;
  const y=h+(low ? .211 : sphinx ? .679 : .357);
  oval('barrel',body,[0,h,-.259],[.658,.631,.879],2);
  curve('neck',body,[[0,h-.19,.067,.377],[0,h,.391,.439],[0,y,.594,.314]],accent);
  curve('tail',body,[[0,h,-.947,.183],[-.491,h-.188,-1.171,.122],[-.978,h+.29,-.881,.079],[-1.034,h+.888,-.641,.047]],accent);
  bead('tail-tuft',accent,[-1.034,h+.888,-.641],.143);
  const triple=detail==='triple';
  for(const i of triple ? [-1,0,1] : [0]) {
    const x=i*.732,b=y-(i===0?0:.196),z=.684-(i===0?0:.23);
    mask(p,[x,b,z],triple ? .368 : .494,form==='boar'?'fang':'visor');
    if(i!==0) twig('neck-'+i,body,[0,h,.046],[x,b,z],.234,.252);
    if(form==='beak') twig('beak',gold,[0,b-.077,z+.365],[0,b-.307,1.539],.193,.009);
    else if(form==='tusk') curve('trunk',body,[[0,b-.113,1.039,.176],[0,b-.685,1.196,.134],[.161,b-.967,1.351,.084],[.358,b-.753,1.381,.063]],accent);
    else oval('muzzle-'+i,accent,[x,b-.174,z+.356],[.248,.152,.227]);
    if(form==='cat' || form==='mole') bead('nose',rose,[0,b-.133,1.244],.078);
  }
  for(const s of sides) {
    for(const f of sides) {
      const fore=f>0;
      const x=s*(ape && fore ? .87 : .464),z=fore ? .267 : -.838;
      const arm=ape && fore;
      const paw=[x,.243,z+.19];
      curve('leg-'+s+'-'+f,body,[[x*.731,h,z,.29],[x,h*.631,z+.131*f,.232],[x,.37,z,.141],[...paw,.214]],body);
      oval('paw-'+s+'-'+f,body,paw,[arm ? .441 : .224,.185,arm ? .397 : .286]);
      repeat(3,i => twig('talon-'+s+'-'+f+'-'+i,bone,[x+(i-1)*.118,.224,z+.341],[x+(i-1)*.139,.148,z+.657],.062,.006));
    }
    if(form==='tusk' || form==='boar') curve('ivory-'+s,bone,[[.217*s,y-.201,.969,.107],[.391*s,y-.391,1.233,.074],[.566*s,y-.213,1.455,.038],[.568*s,y+.094,1.454,.008]]);
    if(form==='ram') ring('ram-horn-'+s,'accent',[s*.549,y+.099,.793],.314,front,.113,gold);
    if(form==='royal') p.plate('nemes-'+s,accent,[s*.313,y,.612],[[0,.44],[.468,.383],[.387,-.686],[.09,-.734]],s);
    if(form==='tusk') oval('ear-'+s,accent,[s*.57,y+.018,.53],[.411,.476,.164]);
    if(form==='cat' || form==='hound') twig('ear-'+s,body,[s*.292,y+.229,.604],[s*.517,y+.802,.398],.195,.017);
    if(form==='mane') repeat(6,i => {
      const a=(i+.5)*.51;
      plume('mane-'+s+'-'+i,[0,y,.393],[.428*sin(a)*s,y+.495*cos(a),.471],
        [.863*sin(a)*s,y+.867*cos(a),.213],.177,body,accent);
    });
    if(form==='mole') oval('digger-'+s,accent,[s*.479,.656,.741],[.348,.231,.304]);
    if(form==='ape') oval('bicep-'+s,body,[s*.779,h-.095,.148],[.416,.397,.379]);
  }
  if(form==='dome') oval('dome',bone,[0,y+.397,.701],[.436,.479,.445],2);
  if(form==='rhino') twig('horn',bone,[0,y-.123,1.211],[0,y+.784,1.46],.13,.013);
  if(form==='shell' || form==='scale' || detail==='cocoon') {
    const n=form==='shell' ? 3 : form==='scale' ? 6 : 8;
    repeat(n,i=>oval('scute-'+i,i%2 ? body : accent,[0,h+.179,-.981+i*1.178/n],
      [.762-.106*cos(i*PI*2/n),.665,.238]));
  }
  if (detail==='quartz' || detail==='thorns') {
    repeat(5,i => gem(p,'spur-'+i,[(i-2)*.169,h+.322,-.324],.982-.139*Math.abs(i-2),
      .156,accent,(i-2)*(detail==='thorns' ? .423 : .22)));
  } else if(detail==='wings') feathers(p,h+.163);
  else if(detail==='halo') ring('halo','accent',[0,y+.967,.551],.633,undefined,.059,gold);
  else if(detail==='drill') {
    twig('drill',iron,[0,y+.199,1.012],[0,y+.762,1.502],.197,.008);
    repeat(3,i=>ring('thread-'+i,'accent',[0,y+.216+i*.105,1.041+i*.106],.186-.039*i,[-.748,0,0],.024,silver));
  } else if(detail==='garden') {
    repeat(7,(i,a) => plume('petal-'+i,[0,h+.573,-.372],[.42*sin(a),h+.752,-.372+.356*cos(a)],
      [.781*sin(a),h+.921,-.372+.737*cos(a)],.179,grass,accent));
    bead('flower',gold,[0,h+.911,-.372],.244);
  } else if(detail==='prism') gem(p,'prism',[0,y+.329,.688],.862,.291);
  else if(detail==='fossil') repeat(4,i => ring('bone-'+i,'accent',[0,h,-.914+i*.303],.651,front,.038,bone));
  else if(detail==='stone') oval('boulder',accent,[0,h+.558,-.336],[.573,.631,.56],1);
  else if(detail==='spark') {
    for(const s of sides) p.plate('spark-'+s,gold,[s*.664,h+.829,.163],[[0,0],[.419,.631],[.322,.135],[.55,.186],[.068,-.606],[.155,-.074]],s);
  } else if(detail==='crown' || detail==='crest') crest(p,detail,y+.442,.684);
}

function rituals(p) {
  const { form, detail, body, accent, curve, plume, twig, ring, bead, plate } = p;
  const bird=form==='bird', broad=form==='giant' || form==='emperor';
  const w=broad ? .733 : form==='spirit' ? .362 : .439;
  const h=bird ? 2.141 : broad ? 2.429 : 2.263;
  curve('drapery',body,[[0,.214,-.196,w*1.413,.591],[0,.527,-.138,w*1.24,.553],[0,1.428,0,w*.583,.244],[0,h-.213,0,w,.424],[0,h,.073,.23]],accent,[1,0,0],12);
  for(const s of sides) {
    repeat(4,i => {
      const x=(i+.22)*w*.291*s;
      plume('fold-'+s+'-'+i,[0,1.69,.251],[x*.611,.878,.333],[x,.194,.426-.117*i],.102,i%2?body : accent,gold);
    });
    const high=detail==='aureole'||(detail==='storm' && s>0);
    const hand=[s*(broad ? 1.168 : .849),high?h+.429:h-.591,.329];
    gauntlet(p,s,[w*.774*s,h-.122,0],[s*(w+.307),h-.379,.044],hand,broad ? .206 : .141,gold);
    plate('mantle-'+s,accent,[s*w*.49,h-.141,.141],[[0,0],[w*1.053,.212],[w*.581,-.318],[-.097,-.31]],s);
    if (form==='lady') curve('tress-'+s,body,[[s*.21,h+.638,.063,.151],[s*.376,h+.096,.088,.123],
      [s*.317,h-.335,.163,.095],[s*.594,h-.731,.306,.02]],gold);
  }
  mask(p,[0,h+.393,.101],broad ? .39 : .303);
  if (bird) {
    feathers(p,h+.194);
    twig('beak',gold,[0,h+.393,.366],[0,h+.183,.849],.143,.011);
  }
  if(form==='emperor') crest(p,'crown',h+.71,.123);
  if(form==='monk') {
    ring('collar','accent',[0,h+.144,0],.34,undefined,.067,gold);
    crest(p,'beard',h+.608,.146);
  }
  if(detail==='peaks' || detail==='stone') {
    const n=detail==='peaks'?5:3;
    repeat(n,i => gem(p,'boulder-'+i,[(i-(n-1)*.5)*.473,.115,-.764],1.724+1.481*(i%2),.277,body));
  } else if(detail==='moon') {
    disk(p,'moon',[0,h-.336,-.873],1.284,silver);
    repeat(5,(i,a) => bead('star-'+i,accent,[1.229*sin(a),h-.336+1.229*cos(a),-.562],.118,'eye'));
  } else if(detail==='prism') {
    plate('triangle',accent,[0,1.204,-.54],[[0,2.627],[1.384,-.553],[-1.384,-.553]],1,.115);
    disk(p,'pendant',[0,h-.387,.447],.213);
  } else if(detail==='aureole') crest(p,'halo',h+.516,.17);
  else if(detail==='storm') {
    ring('storm','accent',[0,h-.29,0],1.248,[.988,-.349,.17],.047,gold);
    for(const s of sides) gem(p,'bolt-'+s,[s*.752,.901,.81],1.396,.087,accent,s*.474);
  }
}

function spirits(p) {
  const { form, detail, body, accent, oval, curve, ring, bead, twig } = p;
  const sand=form==='mud' || form==='sand', w=form==='mud'?.897:form==='shadow'?.684:.534;
  const h=sand?1.204:1.829;
  oval('core',body,[0,h,0],[w,w*1.284,w]);
  if(form==='ray') feathers(p,h,true);
  if(form==='mask') {
    for(const s of sides) p.plate('mask-'+s,accent,[s*.314,h+.241,w*.733],[[0,.362],[.547,.973],[.311,-.061],[0,-.441]],s);
  }
  mask(p,[0,h+.352,w*.483],w*.865);
  const n=detail==='tendrils'?8:5;
  repeat(n,(i,a)=>{
    const x=sin(a),z=cos(a);
    curve('coil-'+i,body,[[.204*x,h,.203*z,.215],[.411*x,.716,.407*z,.163],
      [1.029*x,.236,1.041*z,.134],[1.28*x,.627,1.307*z,.089],[1.359*x,detail==='tendrils'?1.882+.443*x:.921,1.437*z,.017]],accent);
  });
  if(detail==='halo') ring('halo','accent',[0,h+.893,-.28],.918,front,.082,gold);
  if(detail==='bars') {
    repeat(10,(i,a)=>twig('bar-'+i,iron,[.973*sin(a),.283,.97*cos(a)],[.824*sin(a),3.286,.82*cos(a)],.033));
    ring('rail','accent',[0,3.281,0],.824,undefined,.061,gold);
  }
  if(detail==='jaws') {
    oval('maw',ink,[0,h-.23,w*.942],[.526,.347,.148]);
    for(const s of sides) repeat(6,i=>twig('fang-'+s+'-'+i,bone,[(i-2.5)*.13,h-.22+s*.221,w+.066],
      [(i-2.5)*.128,h-.22+s*.014,w+.171],.059,.006));
  }
  if(detail==='erupt') {
    ring('caldera','accent',[0,h+.691,0],.481,undefined,.062,rose);
    repeat(8,(i,a)=>bead('lava-'+i,i%2?basalt:accent,[.666*sin(a),h+1.063+(i%3)*.361,.573*cos(a)],.164-(i%3)*.027));
  }
}

function hollows(p) {
  const { form, detail, name, body, accent, oval, bead, twig, curve, ring, box } = p;
  if(form==='knot') {
    for(const s of [-1,0,1]) {
      ring('loop-'+s,'body',[s*.303,1.651,0],.799,[s*.95,s*.943,s*.583],.179,s?body:accent);
      ring('link-'+s,'accent',[s*.303,1.651,0],.799,[s*.95,s*.943,s*.583],.189,gold);
    }
    gem(p,'key',[0,.386,.847],2.273,.218);
    return;
  }
  if(form==='chest') {
    box('case','body',[0,.743,0],[1.889,1.126,1.292],front,body);
    box('lid','body',[0,1.962,-.421],[1.924,.587,1.392],[1.125,0,0],body);
    for(const s of sides) {
      box('trim'+s,'accent',[s*.773,.741,0],[.169,1.168,1.322],front,gold);
      twig('horn-'+s,accent,[s*.619,2.284,-.357],[s*1.196,2.965,-.325],.172,.006);
    }
    repeat(8,i=>twig('tooth-'+i,bone,[(i-3.5)*.216,1.211,.506],[(i-3.5)*.217,1.626,.547],.107,.018));
    mask(p,[0,1.749,.197],.482);
    disk(p,'lock',[0,.864,.729],.242);
    return;
  }
  if(form==='shell') {
    const split=detail==='split';
    for (const s of split ? sides : [0]) {
      const x=s*.511;
      curve('egg-'+s,body,[[x,.152,0,.311],[x,1.073,0,s?.401:.869,.911],[x,1.64,.046,s?.351:.687,.703],
        [x,2.434,.103,.119]],accent,[1,0,0],10);
    }
    if(detail==='pearl') {
      ring('rim','accent',[0,1.247,.707],.599,front,.085,accent);
      oval('shell',basalt,[0,1.26,.671],[.625,.627,.313]);
      bead('pearl',ice,[0,1.26,.927],.428);
    } else repeat(5,i=>gem(p,'crystal-'+i,[(i-2)*.176,1.321,.719],1.61-.328*Math.abs(i-2),.181,accent,(i-2)*.38));
    return;
  }
  if (form==='puzzle') {
    box('piece','body',[0,1.47,0],[1.512,1.551,.516],front,body);
    for(const s of sides) bead('tip-'+s,body,[0,1.47+s*.819,0],.361);
    crest(p,'halo',1.714,0);
    mask(p,[0,1.47,.138],.513);
    return;
  }
  const jar=form==='jar'||form==='vase', rocket=form==='rocket';
  const w=form==='drum'?.894:rocket?.473:.721;
  const h=rocket ? 2.163 : jar ? 2.139 : 2.066;
  curve('cavity',body,[[0,.274,0,w*.69],[0,.58,0,w*.94],[0,1.146,0,w],
    [0,h-.232,0,w*(jar?.609:.982)],[0,h,0,w*.926]],accent,[1,0,0],12);
  for(const height of [.307,h]) ring('rim-'+height,'accent',[0,height,0],w*(height<1?.774:.942),undefined,.087,gold);
  oval('opening',ink,[0,h+.026,0],[w*.829,.035,w*.823]);
  for(const s of sides) {
    bead('eye-'+s,ice,[s*w*.358,1.264,w*.896],.132,'eye');
    bead('pupil-'+s,basalt,[s*w*.352,1.27,w*.988],.078);
    if(detail==='arms') {
      gauntlet(p,s,[s*w*.672,1.528,0],[s*1.02,1.323,.073],[s*1.191,name==='trick'?1.778:.778,.419],.241,body);
    } else if(rocket) {
      oval('shoe-'+s,body,[s*.362,.254,.081],[.394,.209,.536]);
      twig('jet-'+s,rose,[s*.36,1.266,.071],[s*.803,.476,.066],.123,.041);
    } else if(detail==='hearts') {
      for(const j of sides) bead('heart-'+s+'-'+j,rose,[s*1.168+j*.082,1.987,.11],.132);
      twig('heart-tip-'+s,rose,[s*1.168,1.974,.111],[s*1.168,1.71,.111],.192,.007);
    } else ring('handle-'+s,'accent',[s*.723,1.533,0],.257,front,.06,body);
  }
  if(form==='cask') repeat(12,(i,a)=>twig('stave-'+i,clay,[w*sin(a),.532,w*cos(a)],[w*sin(a),1.862,w*cos(a)],.034));
  if(rocket) twig('nose',accent,[0,h,0],[0,2.921,0],w,.018);
  p.grin(.27,.991,w+.044,.129);
}

function blocks(p) {
  const { form, detail, body, accent, box, twig, bead, oval } = p;
  const team=detail==='duo'|| detail==='trio';
  const deck=form==='deck', brick=form==='brick';
  const faces=team ? detail==='duo' ? sides : [-1,0,1] : [0];
  const r=team ? faces.length===2?.35:.259:.511;
  for(const i of faces) {
    const x=i*(faces.length===3?.914:.721),z=team&&!i?.517:-.137,y=team?2.104:2.39;
    const pos=(u,h,d=0)=>[x+u*r,h,z+d*r];
    if (deck) {
      for(const j of [-1,0,1]) {
        box('card-'+j,'accent',pos(.483*j,1.37,.154*j),[.932,1.775,.109],[0,0,-.303*j],j===0?accent:body);
        disk(p,'sigil-'+j,pos(.541*j,1.377,.166*j+.107),.213,body);
      }
    } else {
      const n=detail==='tower'?4:2;
      repeat(n,j => {
        const c = brick?rainbow[(j+i+5)%5]:j%2?body:accent;
        box('stack-'+i+'-'+j,'body',pos(0,.63+(j+.5)*(y-.63)/n),[r*2,(y-.63)/n-.017,r*1.574],[0,j*.101,0],c);
      });
      if(brick) for(const s of sides) twig('stud-'+i+'-'+s,body,pos(s*.523,y),pos(s*.523,y+.153),r*.248);
      if(form==='gear') disk(p,'gear-'+i,pos(0,y-.364,.828),.274);
      mask(p,pos(0,y-.19,.647),r*.677);
    }
    for(const s of sides) {
      const foot=pos(s*.632,.194,s*.373);
      twig('leg-'+i+'-'+s,iron,pos(s*.41,.778),foot,.109);
      box('boot-'+i+'-'+s,'body',foot,[r*.888,.232,r*1.167],front,body);
      const hand=pos(s*(team?1.354:1.817),y-(detail==='fist'&&s>0?-.283:.715),.713);
      twig('arm-'+i+'-'+s,body,pos(s*.922,y-.474),hand,.106);
      box('fist-'+i+'-'+s,'accent',hand,[r*.871,r*.892,r*.864],[.33,0,.434],accent);
    }
  }
  if(detail==='flanks') feathers(p,1.936,true);
  if(detail==='ring') p.ring('arena','accent',[0,1.542,-.449],1.249,front,.163,gold);
}

function ancients(p) {
  const { form, detail, body, accent, oval, twig, curve, ring, bead, box } = p;
  for(const s of sides) {
    const knee=[s*.384,.821,.226], heel=[s*.394,.224,-.017];
    twig('leg-'+s,accent,[s*.237,1.349,.024],knee,.099,.085);
    bead('knee-'+s,body,knee,.125);
    twig('shin-'+s,body,knee,heel,.081,.099);
    oval('foot-'+s,body,heel,[.207,.128,.362]);
    const hand=[s*.912,detail==='arms'?2.536:1.535,.537];
    twig('upper-arm-'+s,body,[s*.441,2.221,0],[s*.827,1.969,.174],.114,.091);
    twig('gauntlet-'+s,accent,[s*.827,1.969,.174],hand,.096,.078);
    bead('hand-'+s,body,hand,.166);
    if(s>0) equipment(p,hand,detail);
    repeat(4,i=>curve('rib-'+s+'-'+i,accent,[[0,1.533+.19*i,-.126,.067],[s*(.274+.063*i),1.481+.193*i,.019,.071],[s*.026,1.492+.191*i,.289,.027]],bone));
  }
  oval('pelvis',body,[0,1.295,0],[.427,.207,.281]);
  twig('spine',body,[0,1.193,0],[0,2.543,0],.123,.132);
  if(form==='mask') {
    mask(p,[0,2.622,.099],.441,'fang');
    ring('aura','accent',[0,2.121,-.484],.976,front,.049,accent);
  } else {
    oval('cranium',form==='skull'?bone:body,[0,2.673,0],[.443,.427,.416]);
    for(const s of sides) {
      oval('socket-'+s,ink,[s*.173,2.637,.339],[.145,.136,.096]);
      bead('gleam-'+s,accent,[s*.172,2.641,.421],.054,'eye');
    }
    repeat(6,i=>box('tooth-'+i,'body',[(i-2.5)*.078,2.346,.271],[.069,.186,.134],front,bone));
  }
  if(detail==='crown') crest(p,form==='skull'?'crown':'diamond',2.994,0);
  if(detail==='bars') repeat(6,i => box('post-'+i,'body',[(i-2.5)*.447,1.264,-.677],[.305,2.403,.315],front,body));
}

function machines(p) {
  const { detail, body, accent, box, twig, oval, ring, bead } = p;
  const convoy=detail==='convoy', wagon=detail==='wagon', n=convoy?6:wagon?4:2;
  box('frame','body',[0,.794,0],[1.694,.385,convoy?2.667:1.884],front,body);
  for(const s of sides) {
    for(let i=0;i<n/2;i++) {
      const z=convoy?(i-1)*.887:wagon?(i-.5)*1.084:0;
      ring('wheel-'+s+'-'+i,'body',[s*.909,.541,z],.361,cross,.108,ink);
      twig('hub-'+s+'-'+i,accent,[s*.824,.541,z],[s*1.067,.541,z],.258,.249);
    }
  }
  if(detail==='sling') {
    for(const s of sides) {
      twig('strut-'+s,clay,[s*.75,.821,.36],[0,1.924,0],.126,.136);
      twig('beam-'+s,body,[0,1.924,0],[s*.749,1.052,-.665],.135,.091);
    }
    twig('arm',clay,[-.292,1.463,.548],[.398,2.809,-.721],.118,.074);
    bead('stone',iron,[.389,2.879,-.711],.32);
  } else if(detail==='rocket') {
    twig('tube',body,[0,.887,0],[0,2.47,0],.577,.386);
    twig('cap',accent,[0,2.47,0],[0,3.349,0],.388,.016);
    for(const s of sides) p.plate('tail-'+s,accent,[s*.362,1.023,0],[[0,0],[.621,-.124],[.497,.566],[0,1.103]],s);
    disk(p,'port',[0,1.89,.496],.177);
  } else if(detail==='tower') {
    box('stone','body',[0,1.945,-.082],[1.092,2.185,1.041],front,body);
    box('nose','accent',[0,1.982,.512],[.258,.929,.469],front,accent);
    for(const s of sides) {
      oval('eye-'+s,ink,[s*.287,2.182,.452],[.199,.099,.084]);
      twig('port-'+s,iron,[s*.652,1.428,.282],[s*.652,1.428,1.251],.192,.171);
    }
  } else {
    if(convoy||wagon) box('cab','body',[0,1.501,-.493],[1.314,1.194,1.211],front,body);
    if(convoy) for(const s of sides) twig('exhaust-'+s,iron,[s*.759,.86,-.192],[s*.759,2.553,-.192],.102,.089);
    oval('skull',bone,[0,1.453,.529],[.747,.689,.597]);
    for(const s of sides) oval('eye-'+s,ink,[s*.287,1.594,1.005],[.214,.196,.113]);
    repeat(7,i => twig('fang-'+i,bone,[(i-3)*.153,1.391,1.049],[(i-3)*.158,.693,1.255],.067,.012));
  }
}

function monks(p) {
  const { body, accent, form, detail, curve, twig, bead, oval } = p;
  legs(p,false,.363);
  curve('robe',body,[[0,1.158,0,.527,.454],[0,1.628,0,.33],[0,2.037,0,.499,.316],[0,2.316,0,.313]],accent);
  mask(p,[0,2.614,.082],.363);
  if (form==='beard') crest(p,'beard',2.972,.122);
  else p.ring('band','accent',[0,2.831,.081],.319,undefined,.05,rose);
  for(const s of sides) {
    const hand=s>0?[.357,2.24,1.038]:[-.826,1.48,.359];
    gauntlet(p,s,[s*.379,2.181,0],[s*.729,1.916,.282],hand,.21,body);
    if(s>0 && detail==='open') repeat(4,i=>twig('hand-1-open-'+i,accent,[.23+.082*i,2.251,1.087],[.136+.144*i,2.692,1.149],.059,.047));
  }
  repeat(10,(i,a)=>bead('collar-'+i,clay,[.409*sin(a),2.241-.177*cos(a),.322*cos(a)],.092));
}

function hands(p) {
  const { body, detail, accent, curve, oval, twig, ring } = p;
  const closed=detail==='fist';
  curve('wrist',body,[[0,.209,-.429,.349],[0,.762,-.226,.491],[0,1.423,0,.772,.406]],accent);
  oval('palm',body,[0,1.641,.066],[.803,.651,.471],2);
  ring('bracelet','accent',[0,.673,-.25],.494,[1.34,0,0],.086,gold);
  disk(p,'palm-eye',[0,1.41,.483],.371);
  repeat(4,i=>{
    const x=(i-1.5)*.359,h=closed?2.569:3.474-.188*(i-1.6)**2;
    const tip=closed?[x,1.956,.629]:[x*1.395,h,.313];
    const knuckle=[x*1.19,2.096,.036],joint=[x*1.296,h-.233,closed?.359:.06];
    twig('finger-'+i,body,knuckle,joint,.209,.173);
    oval('knuckle-'+i,accent,joint,[.181,.203,.19]);
    twig('fingertip-'+i,body,joint,tip,.174,.159);
    oval('pad-'+i,accent,tip,[.152,.168,.14]);
  });
  curve('thumb',body,[[-.463,1.188,.123,.247],[-.991,1.683,.398,.219],
    closed?[-.444,2.01,.851,.182]:[-1.28,2.32,.445,.152]],accent);
}

const builders = {
  giants, guardians, prospectors, magnetic, wyrms, chimeras, rituals,
  spirits, hollows, blocks, ancients, machines, monks, hands
};
export const cragBuilders = Object.fromEntries(Object.entries(builders).map(([group, build]) => [
  'crag11-' + group, tools => {
    const [, , name, form, detail] = tools.anatomy.split('-');
    build({ ...tools, name, form, detail });
  }
]));
