// Original Cyberse figures. Hard panels and illuminated inlays sit above
// flexible lofted joints. Moving parts retain the common pose rig prefixes.
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const ink = '#161e38', iron = '#41526d', gold = '#ffcb56', snow = '#d9faff';
const scarlet = '#ed4f3f', cyan = '#5cfbfa';
const front = [0, 0, 0];
const vertical = [0, 1, 0];
function around(n, add) {
  for (let i=0; i<n; i++) add(i, i*PI*2/n);
}

function flame(p, name, [x,y,z], h, bend = .21) {
  p.curve(name,scarlet,[[x,y,z,.097],[x-.1,y+h*.32,z,.174,.104],
    [x+bend,y+h*.63,z-.041,.107],[x+bend*.6,y+h,z-.097,.008]],gold);
  p.plume(name+'-core',[x,y,z+.064],[x-.061,y+h*.286,z+.117],
    [x+bend,y+h*.65,z+.056],.094,snow,gold,'eye');
}

function gem(p, name, [x,y,z], size, sides = 6) {
  const shape = [];
  around(sides, (i,a) => shape.push([size*sin(a),size*cos(a)]));
  p.plate(name+'-mount',ink,[x,y,z],shape,1,.053);
  p.plate(name,p.accent,[x,y,z+.047],shape.map(([u,v])=>[u*.79,v*.79]),1,.037,'eye');
  p.bead(name+'-light',snow,[x-size*.22,y+size*.22,z+.081],size*.134,'eye');
}

function gear(p, name, [x,y,z], r, n=10) {
  p.ring(name+'-rim','accent',[x,y,z],r,front,.052,gold);
  around(n,(i,a) => {
    p.box(name+'-cog-'+i,'body',[x+sin(a)*r,y+cos(a)*r,z],
      [.129,r*.397,.125],[0,0,-a],p.accent);
  });
  p.twig(name+'-minute',snow,[x,y,z],[x+.48*r,y+.807*r,z],.024);
  p.twig(name+'-hour',gold,[x,y,z],[x-.584*r,y+.184*r,z],.036);
  p.bead(name+'-hub',p.accent,[x,y,z+.027],.068,'eye');
}

// The upper band bends as a unit with the flight feathers in the GPU rig.
function wings(p, kind, height=2.19) {
  const { body,accent,curve,plume,plate,twig } = p;
  const n = kind==='wings' ? 5 : kind==='rays' ? 7 : kind==='jets' ? 2 : 3;
  for (const s of sides) {
    const k='wing-'+s+'-';
    curve(k+'spar',iron,[[s*.21,height,-.248,.143],[s*.873,height+.365,-.437,.121],
      [s*1.335,height+.632,-.58,.018]],accent,vertical);
    if (kind==='jets') {
      twig(k+'engine',ink,[s*.917,height-.314,-.483],[s*.927,height+.57,-.353],.24,.178);
      flame(p,k+'exhaust',[s*.923,height+.534,-.384],.559,s*.167);
    }
    for (let i=0;i<n;i++) {
      const t=i/(n-1), key=k+i;
      const x=kind==='fins' ? 1.39-.3*t : 1.516-.44*t*t;
      const up=kind==='stream' ? .531 : kind==='rays' ? 1.448 : 1.178;
      const apex=height+up-t*(kind==='fins'?1.354:1.961);
      const base=[s*(.47+.234*(1-t)),height+.247-t*.369,-.422];
      const tip=[s*x,apex,-.61-.489*t];
      plume(key,base,[s*(x-.282),height+(apex-height)*.45,-.517-.29*t],tip,
        kind==='rays'?.093:.166,body,i%2?accent:snow);
      twig(key+'-vein',accent,base,tip,.037,.006,'eye');
    }
    if (kind==='blades') plate(k+'sail',accent,[s*.46,height,-.863],
      [[0,.238],[1.04,1.498],[.875,.301],[.426,-.71],[.481,.078]],s);
  }
}

function crown(p, form, y=3.04, z=0) {
  const { body,accent,curve,plume,twig,ring,oval,plate } = p;
  if (form==='flame') flame(p,'crest-fire',[0,y,z],.787);
  else if (form==='gear') gear(p,'temporal',[0,y-.141,z-.378],.581);
  else if (form==='hat') {
    ring('brim','accent',[0,y,z],.544,undefined,.074,accent);
    oval('shade',body,[0,y,z],[.612,.078,.587]);
    curve('hat',body,[[0,y,z,.353],[-.066,y+.326,z,.26],[.114,y+.628,z-.116,.123],
      [.46,y+.705,z-.156,.018]],accent);
  } else if (form==='hood') {
    curve('cowl',body,[[0,y-.65,z-.16,.473],[0,y-.15,z-.127,.463],[0,y+.245,z-.062,.177],
      [0,y+.337,z-.012,.018]],iron);
    for(const s of sides)plume('cowl-edge-'+s,[0,y+.26,z+.167],[s*.31,y-.107,z+.202],
      [s*.283,y-.774,z+.31],.084,body,accent);
  } else if (form==='cat') {
    for(const s of sides) {
      plate('ear-'+s,body,[0,y,z],[[.061,0],[.419,.464],[.351,-.21]],s,.197);
      plate('liner-'+s,accent,[0,y,z+.21],[[.152,0],[.359,.287],[.29,-.111]],s);
    }
  } else if (form==='headset') {
    ring('bridge','accent',[0,y-.267,z],.369,front,.05,iron);
    for (const s of sides) {
      oval('earpiece-'+s,body,[s*.357,y-.293,z],[.128,.175,.16]);
      twig('signal-'+s,accent,[s*.388,y-.314,z],[s*.486,y+.374,z-.114],.052,.014,'eye');
    }
    curve('microphone',gold,[[.411,y-.273,z,.033],[.37,y-.424,z+.32,.024],[.137,y-.455,z+.399,.053]]);
  } else if (form==='crown') {
    ring('coronet','accent',[0,y,z],.302,undefined,.049,gold);
    around(7,(i,a) => {
      const h=y+.369+.144*cos(a);
      twig('spire-'+i,gold,[.263*sin(a),y-.046,z+.266*cos(a)],
        [.43*sin(a),h,z+.43*cos(a)],.098,.009);
    });
  } else if (form==='crest') {
    for(let i=0;i<5;i++)plume('mohawk-'+i,[0,y-.05,z+.19-i*.106],
      [0,y+.266,z+.161-i*.167],[0,y+.575-i*.049,z+.044-i*.229],.109,body,accent);
  } else {
    if (form==='spire') twig('spire',accent,[0,y-.058,z+.217],[0,y+.718,z+.155],.173,.005,'eye');
    for (const s of sides) {
      if (form==='twin') curve('antenna-'+s,snow,[[s*.221,y-.226,z,.088],[s*.37,y+.088,z,.132],
        [s*.322,y+.528,z-.136,.039],[s*.261,y+.604,z-.09,.009]],accent);
      else {
        const n=form==='wing'?4:2;
        for(let i=0;i<n;i++)plume('fins-'+s+i,[s*.197,y-.188,z+.08],
          [s*.349,y+.012-i*.068,z-.059],[s*(.574+i*.042),y+.468-i*.166,z-.281],
          form==='wing'?.09:.144,body,i%2?snow:accent);
      }
    }
  }
}

function head(p, form) {
  const { body,accent,oval,plate } = p;
  oval('nape',body,[0,2.822,-.022],[.369,.361,.355]);
  oval('mask',ink,[0,2.743,.122],[.302,.269,.274],1,'dark');
  crown(p,form);
  for (const s of sides) {
    plate('eye-'+s,accent,[0,2.816,.39],[[.034,0],[.229,.045],[.185,-.04],[.053,-.071]],s,.019,'eye');
    plate('cheek-'+s,body,[s*.136,2.688,.312],[[0,-.166],[.158,-.037],[.19,.175],[.116,.122]],s);
  }
  gem(p,'forehead',[0,2.988,.324],.083,4);
}

function boots(p, stance) {
  const { body,accent,curve,plate,oval }=p;
  const wide=stance==='guard', step=stance==='agent';
  for(const s of sides) {
    const x=s*(wide?.561:step?.291:.424), z=s*(step?.378:.208);
    curve('shank-'+s,ink,[[s*.204,1.54,0,.189],[x*.737,1.068,z+.234,.149],
      [x,.716,z+.054,wide?.236:.169],[x,.296,z,.127]],body);
    oval('boot-'+s,body,[x,.211,z+.092],[wide?.281:.219,.164,.311]);
    plate('greave-'+s,body,[x,.754,z+.22],[[0,.451],[.184,.174],[.111,-.263],
      [0,-.426],[-.117,-.223],[-.152,.113]],s,.113);
    plate('stripe-'+s,accent,[x,.74,z+.34],[[0,.301],[.072,.154],[0,-.267],[-.056,.106]],s,.029,'eye');
    oval('kneecap-'+s,iron,[x*.816,1.046,z+.269],[.154,.154,.149]);
  }
}

function mantle(p, stance) {
  const {body,accent,oval,curve,plate,plume}=p;
  const heavy=stance==='guard', agile=stance==='agent';
  const w=heavy?.652:agile?.374:.497;
  curve('bodice',ink,[[0,1.232,0,.357,.256],[0,1.657,0,w*.715,.217],
    [0,2.172,0,w,.332],[0,2.439,0,w*.84,.229],[0,2.567,0,.154]],body,[1,0,0],14);
  oval('belt',body,[0,1.446,0],[.417,.141,.327]);
  gem(p,'belt-gem',[0,1.447,.323],.084,4);
  for (const s of sides) {
    oval('shoulder-'+s,body,[s*w,2.346,0],[heavy?.357:.236,.228,.245]);
    if (agile) plume('scarf-'+s,[0,2.5,-.096],[s*.727,2.345,-.15],[s*.892,1.304,-.652],.159,body,accent);
    else plate('pauldron-'+s,body,[s*w,2.312,.078],[[0,.123],[.473,heavy?.49:.267],
      [.372,.032],[.534,-.141],[.257,-.066],[.343,-.257],[0,-.132]],s,.167);
    plume('lapel-'+s,[s*w,2.471,.129],[s*w*.606,2.229,.329],[0,1.874,.317],.148,body,accent);
    p.twig('wire-'+s,accent,[s*w,2.434,.218],[0,1.907,.354],.027,.017,'eye');
    plate('skirt-'+s,body,[s*.186,1.368,.224],[[0,.121],[.219,.132],[.462,-.414],[.097,-.261]],s,.108);
  }
}

function arm(p, s, end, type, wide=false) {
  const key=s>0 ? type==='staff'?'mage-arm-1':'upper-arm-1' : 'off-arm';
  const base=type==='staff'?.423:wide?.638:.498;
  const [x,y,z]=end;
  p.curve(key,p.body,[[s*base,2.345,.052,.171],[s*(wide?.912:.738),1.928,.109,.116],
    [x*.594+s*.341,y*.625+.691,z*.54+.079,wide?.217:.158],[...end,.088]],p.accent);
  p.oval(key+'-fist',iron,end,[.14,.149,.124]);
}

function knight(p, form, item, stance) {
  const {body,accent,plate,twig,box,oval,ring}=p;
  const wide=stance==='guard', dual=item==='blades';
  boots(p,stance);
  mantle(p,stance);
  head(p,form);
  gem(p,'chest',[0,2.203,.35],wide?.254:.182,4);
  const x=wide?.943:.862, y=item==='fist'?2.333:1.68, z=item==='fist'?1.132:.662;
  arm(p,-1,[-x,dual?y:1.568,dual?z:.314],'sword',wide);
  arm(p,1,[x,y,z],'sword',wide);
  if (dual || item==='saber'||item==='lance') {
    for (const s of dual?sides:[1]) {
      const k=s>0?'sword-':'off-';
      const h=item==='lance'?2.141:dual?1.312:1.774;
      twig(k+'grip',ink,[s*x,item==='lance'?.162:1.319,z],[s*x,2.15,z],.054);
      plate(k+'blade',snow,[s*x,y+.242,z],[[0,-.12],[.187,.161],[.238,h],
        [-.133,.318]],s,.063);
      plate(k+'inlay',accent,[s*x,y+.256,z+.068],[[.036,0],[.128,.234],[.197,h*.786]],s,.019,'eye');
      box(k+'guard','accent',[s*x,1.978,z],[.562,.129,.139],[0,0,s*.113],gold);
    }
  } else if(item==='shield') {
    plate('sword-buckler',body,[x,1.88,.787],[[0,-.881],[-.529,-.132],[-.486,.61],
      [0,.802],[.501,.61],[.514,-.121]],1,.157);
    for(const s of sides)plate('sword-rim-'+s,accent,[x,1.88,.943],[[0,-.761],[.473,-.094],
      [.438,.509],[.37,.437],[.354,-.089]],s,.039);
    gem(p,'sword-shield',[x,1.927,.95],.269);
  } else if(item==='blaster') {
    twig('sword-barrel',iron,[x,1.69,.13],[x,1.912,1.247],.261,.302);
    ring('sword-coil','accent',[x,1.912,1.247],.267,front,.057,accent);
    gem(p,'sword-light',[x,1.903,1.289],.184);
  } else if(item==='hammer') {
    twig('sword-pole',ink,[x,.503,z],[x,2.612,z],.069);
    box('sword-block','body',[x,2.631,z],[1.062,.61,.486],undefined,body);
    for (const s of sides)box('sword-slab-'+s,'accent',[x+s*.43,2.631,z],[.16,.711,.55],undefined,gold);
  } else if(item==='fist') {
    oval('sword-bracer',body,[x,2.3,z-.154],[.342,.346,.321]);
    for(let i=0;i<4;i++)oval('sword-knuckle-'+i,accent,[x-.221+i*.146,y,z+.126],[.097,.21,.122]);
  } else if(item==='key') {
    twig('sword-key',gold,[x,1.282,z],[x,3.257,z],.082);
    ring('sword-handle','accent',[x,3.229,z],.287,front,.068,accent);
    for(let i=0;i<3;i++)box('sword-tooth-'+i,'body',[x+.177,2.368+i*.193,z],[.486,.111,.169],undefined,gold);
  } else {
    ring('sword-array','accent',[x,y+.426,z],.346,front,.036,accent);
    p.bead('sword-orb',accent,[x,y+.424,z],.239,'eye');
    if(item==='orbit')wings(p,'rays');
    if(item==='balance'){
      twig('sword-balance',gold,[.28,2.723,z],[1.426,2.723,z],.027);
      for(const s of sides){
        const xx=x+s*.509;
        twig('sword-hanger-'+s,gold,[xx,2.723,z],[xx,2.262,z],.02);
        oval('sword-tray-'+s,body,[xx,2.262,z],[.177,.069,.18]);
      }
    }
  }
}

function equation(p, form, symbol) {
  const {body,accent,box,twig,ring,oval}=p;
  boots(p,'guard');
  mantle(p,'equation');
  head(p,form);
  // A backlit mathematical sigil is assembled from raised strokes.
  const y=2.063,z=.633;
  oval('lens',ink,[0,y,.399],[.51,.497,.176]);
  ring('dial','accent',[0,y,.559],.455,front,.046,accent);
  const stroke=(k,x1,y1,x2,y2)=>twig('sign-'+k,snow,[x1,y+y1,z],[x2,y+y2,z],.042,.042,'eye');
  if (['sigma','final'].includes(symbol)) {
    const path=[[.226,.281],[-.211,.281],[.023,0],[-.211,-.281],[.226,-.281]];
    path.slice(1).forEach((q,i)=>stroke(i,...path[i],...q));
    if (symbol==='final') wings(p,'blades');
  } else if (['delta','nabla','laplace'].includes(symbol)) {
    const s=symbol==='delta'?1:-1;
    for(const dir of sides)stroke(dir,0,s*.341,dir*.289,-s*.2);
    stroke('base',-.289,-s*.2,.289,-s*.2);
    if(symbol==='laplace')p.bead('focus',accent,[0,y,z],.074,'eye');
  } else if (['circle','diameter','box'].includes(symbol)) {
    if(symbol==='box') {
      for(const s of sides) {
        stroke('v'+s,s*.23,-.23,s*.23,.23);
        stroke('h'+s,-.23,s*.23,.23,s*.23);
      }
    } else ring('circle','eye',[0,y,z],.266,front,.038,snow);
    if(symbol==='diameter')stroke('d',-.213,-.213,.213,.213);
  } else if (symbol==='cross') {
    for(const s of sides)stroke(s,-.214,s*.214,.214,-s*.214);
  } else {
    stroke('bar',-.306,0,.306,0);
    if (symbol==='plus')stroke('sum',0,-.306,0,.306);
    if (symbol==='divide')for(const s of sides)p.bead('dot-'+s,snow,[0,y+s*.194,z],.067,'eye');
  }
  for(const s of sides) {
    const elevated=['plus','circle','final','cross'].includes(symbol);
    const x=s*(elevated?.964:.839), h=elevated?2.379:1.381;
    arm(p,s,[x,h,.552],'sword');
    const k=s===1?'sword-':'off-';
    box(k+'matrix','body',[x,h,.371],[.434,.467,.529],[.18,0,s*.186],body);
    for(let i=0;i<3;i++)box(k+'strip-'+i,'eye',[x,h-.139+i*.106,.663],[.261,.037,.039],[0,0,s*.181],accent);
  }
}

function ornament(p, kind, key, at, size = 1) {
  const [x,y,z]=at;
  const {body,accent,plume,plate,oval,twig,ring,box,curve}=p;
  const point=(u,v,w=0)=>[x+size*u,y+size*v,z+w*size];
  if (kind==='tablet' || kind==='scroll') {
    box(key+'-book','body',at,[.649*size,.739*size,.096],undefined,ink);
    for (let i=0;i<4;i++) box(key+'-line-'+i,'eye',point(-.018,.209-i*.126,.056),
      [(i===3?.197:.405)*size,.032,.016],undefined,accent);
    for(const s of sides) {
      if(kind==='scroll')twig(key+'-seal-'+s,gold,point(-.398,s*.356),point(.398,s*.356),.063);
      else box(key+'-frame-'+s,'accent',point(s*.314,0),[.049,size*.75,.113],undefined,snow);
    }
  } else if(kind==='sphere'||kind==='disk'||kind==='halo'||kind==='orbit') {
    const radius=kind==='halo'?.467:.311;
    oval(key+'-core',kind==='disk'?ink:accent,at,[size*.271,size*.271,size*(kind==='disk'?.087:.276)]);
    ring(key+'-rim','accent',at,size*radius,front,.04,accent);
    if(kind==='orbit')ring(key+'-pole','eye',at,.407*size,[.923,0,.689],.027,snow);
    if(kind==='disk') {
      for(let i=0;i<4;i++)ring(key+'-groove-'+i,'body',point(0,0,.081),(.127+i*.035)*size,front,.011,iron);
      p.bead(key+'-label',accent,point(0,0,.078),size*.077);
    } else gem(p,key+'-sigil',point(0,0,.25),.113*size,4);
  } else if(kind==='gates') {
    for(let i=-1;i<=1;i++) {
      const centre=point(.328*i,.11-.12*Math.abs(i));
      ring(key+'-portal-'+i,'accent',centre,.247*size,front,.046,accent);
      gem(p,key+'-symbol-'+i,centre,.119*size,i===0?3:6);
    }
  } else if(kind==='flame')flame(p,key+'-fire',point(0,-.312),.812*size);
  else if(kind==='moon') {
    curve(key+'-moon',gold,[[...point(.163,-.379),.016],[...point(-.231,-.217),.098],
      [...point(-.29,.194),.135],[...point(.144,.457),.017]],accent);
    gem(p,key+'-star',point(.118,.063),.121*size,4);
  } else if(kind==='star') {
    const shape=[];
    around(10,(i,a)=>{ const r=(i%2?.183:.429)*size;shape.push([r*sin(a),r*cos(a)]); });
    plate(key+'-star',gold,at,shape,1,.081);
    gem(p,key+'-gem',point(0,0,.079),.133*size,5);
  } else if(kind==='heart') {
    for(const s of sides)curve(key+'-lobe-'+s,accent,[[...point(0,.134),.048],
      [...point(s*.155,.304),.101],[...point(s*.334,.084),.12],[...point(0,-.346),.013]],scarlet);
  } else if(kind==='key') {
    ring(key+'-handle','accent',point(0,.289),.178*size,front,.044,gold);
    twig(key+'-shaft',accent,point(0,.147),point(0,-.396),.051);
    for(const s of sides)twig(key+'-bit-'+s,gold,point(0,-.253+s*.085),point(.207,-.253+s*.085),.036);
  } else if(kind==='cross') {
    for(const s of sides)box(key+'-sign-'+s,'eye',at,[.663*size,.117*size,.064],[0,0,s*PI/4],accent);
  } else if(kind==='water') {
    curve(key+'-drop',accent,[[...point(0,-.338),.043],[...point(0,-.173),.248],[...point(.03,.068),.193],
      [...point(.166,.464),.012]],cyan);
    p.bead(key+'-bubble',snow,point(.074,-.111,.225),.051,'eye');
  } else if(kind==='blades') {
    for(const s of sides)plume(key+'-blade-'+s,point(0,-.36),point(s*.253,.25),point(s*.33,.686),.106,snow,accent);
  } else if(kind==='wings') wings(p,'wings');
  else if(kind==='twin') {
    for(const s of sides) {
      ring(key+'-loop-'+s,'accent',point(s*.177,0),.224,front,.044,accent);
      gem(p,key+'-sign-'+s,point(s*.179,0),.101,4);
    }
  }
}

function caster(p, form, detail, stance) {
  const { body,accent,curve,plume,twig,ring }=p;
  const court=stance==='court', wizard=stance==='wizard';
  if (!wizard&&!court)boots(p,'agent');
  else {
    const w=court?.887:.697;
    curve('robe',body,[[0,.245,-.219,w,.559],[0,.463,-.117,.699,.492],[0,1.083,0,.439,.323],
      [0,1.575,0,.298,.218]],iron,[1,0,0],16);
    for(let i=-3;i<=3;i++) {
      const x=w*sin(i*.431);
      plume('fold-'+i,[x*.422,1.527,.173],[x*.75,.666,.388-x*x*.241],
        [x,.135+.063*Math.abs(i),.369-x*x*.374],.089,i%2?body:accent,i%2?iron:snow);
    }
  }
  mantle(p,stance);
  head(p,form);
  arm(p,-1,[-.806,court?2.152:1.736,.565],wizard?'staff':'sword');
  if(wizard) {
    arm(p,1,[.797,1.747,.531],'staff');
    twig('staff-rod',gold,[.797,.169,.531],[.797,2.964,.531],.047,.063);
    ring('staff-ring','accent',[.797,3.126,.537],.421,front,.039,body);
    ornament(p,detail,'staff-head',[.797,3.127,.59],detail==='gates'?.881:1);
    gem(p,'pendant',[0,2.28,.354],.107,4);
  } else {
    arm(p,1,[.754,2.051,.647],'sword');
    ornament(p,detail,'sword-facet',[.756,2.423,.712]);
    if(court) {
      ring('regalia','accent',[0,2.356,-.576],1.28,front,.04,gold);
      around(8,(i,a)=>gem(p,'charm-'+i,[1.263*sin(a),2.356+1.263*cos(a),-.56],.114,4));
    }
    if(!court) for(const s of sides) {
      curve('braid-'+s,body,[[s*.239,2.883,-.153,.111],[s*.414,2.487,-.328,.137],
        [s*.583,2.151,-.401,.136],[s*.466,1.684,-.355,.051]],accent);
    }
    gem(p,'heart',[0,2.209,.361],.133);
  }
}

function sprite(p, form, detail) {
  const {body,accent,oval,plate,curve,twig,box,grin,bead,ring}=p;
  const cube=form==='box', drop=form==='drop';
  const w=cube?.592:drop?.544:.657;
  if(cube) {
    box('enclosure','body',[0,1.814,0],[1.212,1.072,.924],undefined,body);
    box('screen','dark',[0,1.771,.45],[1.011,.651,.109],undefined,ink);
    for(let j=0;j<4;j++)box('pixel-'+j,'accent',[j*.196-.286,2.242,.461],[.093,.064,.05],undefined,accent);
  } else if(drop) {
    curve('jelly',body,[[0,1.12,0,.177],[0,1.539,0,.669,.487],[0,1.942,0,.568,.413],
      [-.131,2.26,0,.378],[.12,2.639,0,.124],[.07,2.861,0,.017]],accent,[1,0,0],16);
  } else {
    oval('head',body,[0,1.746,0],[w,.698,.527],2);
    if(form==='flame')flame(p,'head-fire',[0,2.194,0],.791);
    if(form==='apple') {
      twig('stem',iron,[0,2.28,0],[.191,2.741,0],.069,.044);
      p.plume('leaf',[.077,2.44,0],[-.261,2.771,-.123],[-.682,2.846,0],.171,'#189763','#c6f188');
    }
  }
  p.eyes(.209,1.881,cube?.529:.449,.149,accent);
  if(detail==='tongue')oval('tongue',scarlet,[0,1.439,.556],[.11,.22,.069]);
  grin(.127,1.616,cube?.508:.513);
  for(const s of sides) {
    const name='pincer-hand-'+s+'-';
    const end=[s*.949,detail==='wings'?1.408:1.606+s*.221,.19];
    curve(name+'arm',ink,[[s*w*.727,1.805,0,.093],[s*.786,1.667,.083,.061],[...end,.111]],body);
    oval(name+'glove',accent,end,[.163,.141,.174]);
    oval('foot-'+s,body,[s*.319,.989,.132],[.243,.186,.251]);
    bead('heel-'+s,snow,[s*.329,.991,.348],.086);
    if(detail==='horns')crownHorn(p,s,2.193,0);
    if(detail==='chain')for(let j=0;j<4;j++)ring('loop-'+s+j,'accent',[s*(.386+j*.188),2.123+j*.128,0],.145,
      [0,j%2?.98:0,.07],.029,gold);
    if(detail==='breeze')curve('swirl-'+s,cyan,[[s*.284,1.168,.392,.018],
      [s*1.023,1.485,.512,.083],[s*1.113,2.058,-.084,.132],[s*.806,2.224,-.11,.01]],snow);
    if(detail==='bubbles')for(let i=0;i<3;i++)bead('bubble-'+s+i,cyan,[s*(.721+i*.153),2.017+i*.291,-.196],.119-i*.021);
    if(detail==='sparkle')ornament(p,'star','glint-'+s,[s*.861,2.544,.042],.626);
    if(detail==='blaze')flame(p,'palm-fire-'+s,end,.562,s*.212);
    if(detail==='cloud')for(let i=0;i<3;i++)oval('tuft-'+s+i,snow,[s*(.176+i*.418),.718+i*.117,.007],[.351,.301,.393]);
    if(detail==='boulder')box('rock-'+s,'body',[s*.957,1.568,.21],[.623,.557,.638],[s*.23,.189,.457],body);
  }
  if(detail==='wings')wings(p,'fins',1.927);
  if(detail==='ring'||detail==='orbit')ring('orbit','accent',[0,1.716,0],1.135,[1.259,.454,.218],.069,gold);
  if(detail==='orbit')around(4,(i,a)=>bead('satellite-'+i,accent,[1.103*cos(a),1.724+sin(a)*.475,1.132*sin(a)],.116));
  if(['halo','cross','heart','key','tablet','moon'].includes(detail))
    ornament(p,detail,'charm',[0,drop||form==='flame'?3.162:2.739,.174],.832);
}
function crownHorn(p,s,y,z) {
  p.curve('horn-'+s,p.body,[[s*.274,y,z,.135],[s*.521,y+.239,z-.051,.163],
    [s*.587,y+.526,z-.202,.087],[s*.366,y+.799,z-.252,.007]],p.accent);
}

function drone(p, frame, tool) {
  const {body,accent,ring,twig,oval,curve,box,plate,bead}=p;
  const tower=frame==='tower', hover=frame==='jet', walker=frame==='walker';
  const hub=[0,1.976,.095];
  if(tower) {
    for(let i=0;i<4;i++) {
      const w=1.006+.155*(i%2);
      box('bay-'+i,'body',[0,.429+.369*i,0],[w,.329,.781],undefined,body);
      for(let j=0;j<3;j++)box('led-'+i+j,'eye',[-.313+j*.12,.441+i*.369,.4],[.081,.101,.031],undefined,accent);
    }
    for(const s of sides)twig('mast-'+s,iron,[s*.396,1.343,0],[s*.696,2.921,0],.083,.022);
  } else if (hover) {
    curve('hull',body,[[0,1.94,-1.161,.058],[0,2.052,-.599,.29],[0,1.707,.31,.513],
      [0,1.539,1.218,.072]],accent,[1,0,0],12);
    for(const s of sides) {
      const key='wing-'+s+'-';
      plate(key+'foil',body,[0,1.682,-.39],[[.179,.233],[1.458,.883],[1.283,.165],
        [.694,-.284],[.138,-.144]],s,.307);
      twig(key+'rotor',iron,[s*.833,1.891,-.701],[s*.833,1.891,.498],.242,.194);
      ring(key+'vent','eye',[s*.833,1.891,.498],.153,front,.029,accent);
    }
  } else if(walker) {
    for(const s of sides) {
      const h=tool==='legs'?.54:.281;
      curve('leg-'+s,iron,[[s*.228,1.721,0,.172],[s*.552,.917,s*.176,.124],[s*.549,h,-.052,.199]],body);
      box('foot-'+s,'body',[s*.536,h,.1],[.476,h*1.438,.553],[0,s*.179,0],body);
      const k='pincer-hand-'+s+'-';
      twig(k+'arm',body,[s*.433,1.92,.048],[s*.871,1.23,.412],.124,.083);
      oval(k+'glove',accent,[s*.871,1.23,.412],[.201,.239,.21]);
      if(tool==='sweep') {
        twig(k+'rod',iron,[s*.871,1.23,.412],[s*.92,.309,.711],.06);
        box(k+'head','accent',[s*.92,.241,.711],[.656,.205,.251],undefined,gold);
      }
    }
  } else {
    oval('body',iron,[0,1.424,-.138],[.73,.693,.639],2);
    around(6,(i,a)=>{
      const x=sin(a),z=cos(a);
      curve('skirt-'+i,body,[[x*.414,1.619,z*.376,.218],[x*.69,1.31,z*.613,.232],
        [x*.651,.619,z*.549,.095],[x*.811,.337,z*.718,.017]],accent);
    });
  }
  oval('enclosure',body,hub,[.621,.479,.568],2);
  oval('lens',ink,[0,1.956,.564],[.436,.316,.171]);
  gem(p,'sensor',[0,1.956,.726],.203,6);
  for(const s of sides)twig('diode-'+s,accent,[s*.228,1.93,.711],[s*.34,1.93,.659],.032,.04,'eye');
  const top=[0,2.84,.057];
  switch(tool) {
    case 'cable':
      for(const s of sides) {
        curve('cable-'+s,iron,[[s*.363,1.264,0,.06],[s*1.12,1.145,-.311,.092],
          [s*1.216,2.636,-.354,.066],[s*.747,2.881,.033,.091]],accent);
        bead('tip-'+s,accent,[s*.747,2.881,.033],.132,'eye');
      }
      break;
    case 'coil':
      twig('mast',gold,[0,2.16,0],[0,3.407,0],.111,.041);
      for(let i=0;i<4;i++)ring('insulator-'+i,'accent',[0,2.519+.172*i,0],.354-.045*i,undefined,.048,accent);
      bead('spark',snow,[0,3.407,0],.119,'eye');
      break;
    case 'swarm':
      around(6,(i,a)=>{
        const x=sin(a)*1.146,y=2.201+cos(a)*1.151;
        oval('orb-'+i,body,[x,y,0],[.197,.176,.208]);
        bead('orb-light-'+i,accent,[x,y,.158],.096,'eye');
      });
      break;
    case 'fan':
      ring('rim','accent',top,.453,front,.033,snow);
      around(5,(i,a)=>box('blade-'+i,'body',[.254*sin(a),2.84+.254*cos(a),.04],
        [.149,.393,.059],[0,0,-a+.238],accent));
      bead('hub',gold,top,.137);
      break;
    case 'fins': case 'freeze':
      for(let i=-2;i<=2;i++)twig('ray-'+i,tool==='freeze'?cyan:accent,[i*.139,2.212,0],
        [i*.571,3.238-Math.abs(i)*.187,-.414],.201,.012);
      if(tool==='freeze')ring('polar','eye',[0,1.512,0],.966,[1.011,.133,0],.028,snow);
      break;
    case 'bell':
      curve('bell',gold,[[0,2.469,.069,.555,.437],[0,2.624,0,.327],[0,3.021,0,.262],
        [0,3.179,0,.048]],accent);
      bead('cap',snow,[0,3.186,0],.127);
      break;
    case 'traffic':
      box('housing','dark',top,[1.465,.509,.421],undefined,iron);
      [scarlet,gold,cyan].forEach((col,i)=>bead('lamp-'+i,col,[(i-1)*.471,2.845,.238],.177,'eye'));
      break;
    case 'blaze': flame(p,'fire',[0,2.32,0],.934);break;
    case 'clock': gear(p,'clock',top,.477);break;
    case 'swing':
      twig('pendulum',gold,[0,2.222,0],[.64,3.137,.103],.033);
      ring('pendant','accent',[.64,3.137,.103],.206,front,.062,accent);
      break;
    case 'track': case 'shell':
      for(const s of sides) {
        const at=[s*.991,1.513,.071];
        if(tool==='track')ring('tread-'+s,'body',at,.411,[0,PI/2,0],.123,ink);
        else oval('shell-'+s,body,at,[.287,.426,.482]);
      }
      break;
    case 'swap':
      for(const s of sides)plate('axis-'+s,accent,[0,2.732+s*.163,.146],
        [[-.613,-.054],[.361,-.054],[.361,-.169],[.632,0],[.361,.169],[.361,.059],[-.613,.059]],s);
      break;
    case 'legs': case 'sweep': break;
    default: ornament(p,tool,'tool',top);
  }
}

function dragonHead(p, k, x,y,z, scale, jaws) {
  const {body,accent,oval,twig,plate}=p;
  const at=(u,v,w)=>[x+u*scale,y+v*scale,z+w*scale];
  oval(k+'cranium',body,[x,y,z],[.337*scale,.294*scale,.426*scale]);
  oval(k+'snout',iron,at(0,-.076,.311),[.245*scale,.126*scale,.283*scale]);
  const key=jaws?'jaw-':k+'lower-';
  oval(key+'fangbase',accent,at(0,-.282,.257),[.221*scale,.082*scale,.296*scale]);
  for(const s of sides) {
    plate(k+'eye-'+s,accent,at(0,.049,.368),[[.054*scale,.017],[.289*scale,.116],
      [.239*scale,.005],[.118*scale,-.026]],s,.023,'eye');
    twig(k+'sensor-'+s,snow,at(s*.176,.121,-.141),at(s*.503,.557,-.511),.095*scale,.008);
    twig(k+'fang-'+s,snow,at(s*.149,-.127,.454),at(s*.159,-.269,.434),.049*scale,.007);
    twig(key+'tusk-'+s,snow,at(s*.161,-.274,.293),at(s*.149,-.143,.329),.048*scale,.008);
  }
}

function wyrm(p, form, wingspan) {
  const {body,accent,twig,curve,plume,oval,ring}=p;
  curve('column',body,[[-1.28,.281,.766,.019],[-.864,.34,-.279,.152],
    [.193,.513,-.999,.264],[.371,.92,-.38,.397],[0,1.921,-.032,.476],
    [0,2.589,-.161,.194],[0,2.944,.241,.206],[0,3.011,.578,.194]],accent,[1,0,0],12);
  for (let i=0;i<5;i++)oval('ventral-'+i,iron,[.174-i*.044,1.101+.225*i,.12+.049*i],
    [.344+.036*i,.159,.186]);
  dragonHead(p,'wyrm-',0,3.046,.56,1,true);
  for(const s of sides) {
    curve('leg-'+s,iron,[[s*.276,1.211,-.201,.206],[s*.544,.807,.341,.202],
      [s*.586,.299,.192,.149]],body);
    oval('foot-'+s,body,[s*.586,.191,.317],[.232,.149,.297]);
    const key='pincer-arm-'+s+'-';
    curve(key+'limb',body,[[s*.274,2.049,.021,.176],[s*.698,1.682,.237,.12],
      [s*.817,1.867,.733,.137]],iron);
    for(let j=-1;j<=1;j++) {
      twig('claw-'+s+j,snow,[s*.586+j*.121,.207,.526],[s*.586+j*.181,.11,.853],.081,.009);
      twig(key+'tip-'+j,accent,[s*.817+j*.069,1.869,.732],[s*.817+j*.161,1.744,1.132],.067,.006);
    }
    if(form==='spike')for(let j=0;j<3;j++)twig('thorn-'+s+j,accent,[s*.214,2.213+j*.181,.027],
      [s*(.477+j*.076),2.423+j*.183,.096],.092,.006);
    if(form==='twin')for(let j=0;j<2;j++)ring('paired-'+s+j,'accent',[s*.669,2.637,.044],.284+j*.089,front,.034,accent);
    if(form==='storm')plume('lightning-'+s,[s*.114,2.04,.482],[s*.816,2.725,.489],[s*1.373,3.667,.062],.13,accent,snow);
  }
  if(form==='clock')gear(p,'dial',[0,2.941,-.683],.793);
  if(form==='helix')for(let i=0;i<6;i++)ring('coil-'+i,'accent',[0,2.177+i*.122,-.04],
    .432-i*.041,[1.43,0,.319],.027,accent);
  if(form==='flame')flame(p,'fire',[0,3.19,.47],.819);
  if(form==='rune') {
    ring('glyph','eye',[0,2.381,-.619],1.107,front,.026,accent);
    around(5,(i,a)=>gem(p,'sign-'+i,[1.098*sin(a),2.381+1.098*cos(a),-.628],.148,4));
  }
  if(wingspan==='crest')crown(p,'crest',3.249,.493);
  else if(wingspan==='void') {
    ring('void','accent',[0,1.843,.529],.469,front,.053,accent);
    oval('core',ink,[0,1.843,.603],[.411,.411,.296]);
    around(7,(i,a)=>p.bead('spark-'+i,accent,[.439*sin(a),1.843+.439*cos(a),.591],.061,'eye'));
  } else wings(p,wingspan);
}

function serpent(p, form, detail) {
  const {body,accent,curve,ring,oval}=p;
  const heads=form==='triple'?[-1,0,1]:form==='double'?sides:[0];
  if(form==='hoop') {
    ring('serpent','body',[0,1.682,0],1.183,front,.217,body);
    ring('inner','accent',[0,1.682,0],.976,front,.068,accent);
    around(14,(i,a)=>p.bead('stud-'+i,accent,[1.176*sin(a),1.682+1.176*cos(a),.219],.089,'eye'));
    ornament(p,'sphere','void',[0,1.68,0],1.82);
  } else {
    curve('coil',body,[[1.143,.346,.818,.013],[.81,.281,-.68,.207],[-.631,.374,-.671,.311],
      [-.717,.677,.449,.321],[.437,.941,.266,.374],[0,1.38,-.264,.421]],accent,[1,0,0],12);
    for(const s of sides) {
      for(let i=0;i<3;i++) {
        const h=1.201+i*.273;
        p.plume('fin-'+s+i,[s*.137,h,0],[s*.673,h+.108,-.18],[s*1.067,h+.636,-.361],.143,body,accent);
      }
    }
  }
  for(const i of heads) {
    const x=i*.868,y=3.123-.524*Math.abs(i);
    if(form!=='hoop')curve('neck-'+i,body,[[0,1.286,-.227,.247],[x*.807,1.912,-.343,.184],
      [x,y-.269,-.027,.149],[x,y,.484,.194]],accent);
    dragonHead(p,'head-'+i+'-',x,y,.497,i===0?1:.857,i===0);
    if(detail==='spire'&&i===0)crown(p,'spire',y+.149,.402);
    if(detail==='shell')oval('shield-'+i,body,[x,y+.152,.286],[.403,.29,.444]);
  }
  if(detail==='lock')ornament(p,'key','lock',[0,2.051,.367]);
  if(detail==='fins'||detail==='wings')wings(p,detail,1.945);
}

function pet(p, species, item) {
  const {body,accent,oval,curve,twig,ring,plume,bead,plate}=p;
  const bug=species==='beetle'||species==='bee', horse=species==='steed';
  const compact=['hare','mouse','cat'].includes(species);
  const gecko=species==='gecko', lion=species==='lion';
  const h=gecko?1.546:horse?2.611:compact?1.959:1.886;
  oval('torso',body,[0,1.017,-.169],[.554,compact?.628:.557,.796],2);
  if(horse) {
    curve('mane',body,[[0,1.063,.232,.389],[0,1.812,.32,.377],[0,2.411,.376,.267]],accent);
    for(let i=0;i<5;i++)plume('mane-tuft-'+i,[0,1.569+i*.191,.098],
      [0,1.769+i*.211,-.186],[0,1.699+i*.206,-.557],.202,accent,snow);
  }
  if(lion)around(13,(i,a)=>{
    const x=sin(a), y=cos(a);
    plume('mane-'+i,[x*.232,h+y*.201,.317],[x*.614,h+y*.629,.21],
      [x*.836,h+y*.897,.102],.178,body,i%2?accent:gold);
  });
  const w=gecko?.693:horse?.31:.508;
  oval('head',body,[0,h,.469],[w,gecko?.349:.461,.463],2);
  p.eyes(w*.451,h+.051,.857,bug?.193:.123,accent);
  if(bug) {
    for(let i=0;i<3;i++)oval('segment-'+i,i%2?iron:accent,[0,1.076,-.728+i*.364],
      [.578,.551,.257]);
  } else {
    oval('muzzle',snow,[0,h-.136,.918],[horse?.246:.281,.173,horse?.341:.211]);
    oval('nose',ink,[0,h-.084,horse?1.224:1.123],[.098,.068,.061]);
  }
  for(const s of sides) {
    if(species==='mouse') {
      oval('outer-ear-'+s,body,[s*.459,h+.303,.298],[.351,.352,.163]);
      oval('inner-ear-'+s,accent,[s*.481,h+.334,.394],[.243,.245,.091]);
    } else if(species==='hare') {
      const bent=item==='clock'&&s<0;
      curve('ear-'+s,body,[[s*.212,h+.202,.413,.136],[s*.322,h+.611,.322,.205,.117],
        [s*.44,h+1,.276,.162,.126],[s*(bent?.761:.521),h+(bent?.82:1.34),.226,.016]],accent);
      plume('ear-inner-'+s,[s*.222,h+.311,.525],[s*.352,h+.724,.452],[s*.421,h+1.063,.369],.097,accent,snow);
    } else if(species==='ram') {
      curve('spiral-'+s,gold,[[s*.207,h+.257,.263,.124],[s*.626,h+.562,.267,.178],
        [s*.882,h+.028,.483,.132],[s*.759,h-.276,.533,.087],[s*.58,h-.183,.647,.017]],accent);
    } else if(bug) {
      const key='pincer-edge-'+s+'-';
      curve(key+'mandible',iron,[[s*.19,h-.224,.734,.068],[s*.326,h-.281,.971,.133],
        [s*.129,h-.109,1.223,.012]],gold);
      twig('feeler-'+s,accent,[s*.176,h+.341,.485],[s*.463,h+.886,.087],.057,.011);
    } else if(gecko) {
      for(let j=0;j<4;j++)bead('spot-'+s+j,accent,[s*.638,h-.063,.425+j*.099],.049);
    } else {
      plate('ear-'+s,body,[0,h+.191,.398],[[.117,.076],[.494,.614],[.436,-.131]],s,.142);
      plate('ear-inlay-'+s,accent,[0,h+.191,.547],[[.239,.073],[.449,.412],[.372,-.034]],s);
      if(species==='cat')for(let j=0;j<3;j++)twig('whisker-'+s+j,snow,[s*.167,h-.141,1.048],
        [s*.564,h-.212+j*.084,.993],.016,.005);
    }
    const legs=bug?[-1,0,1]:sides;
    for(const i of legs) {
      const key=s+'-'+i,x=s*(gecko?.967:bug?.809:.423),z=i*.594+s*.086;
      curve('paw-'+key,body,[[s*.36,1.044,z*.757,.161],[x,.686,z+.126*i,.119],[x,.211,z,.08]],iron);
      oval('foot-'+key,horse?iron:accent,[x,.161,z+.087],[.182,.126,compact&&i<0?.341:.232]);
      if(!bug)for(let f=-1;f<=1;f++)twig('toe-'+key+f,snow,[x+f*.092,.183,z+.214],
        [x+f*.144,.11,z+.423],.046,.009);
    }
    if(item==='split'||item==='stripes')for(let j=0;j<3;j++)plume('band-'+s+j,
      [0,1.572,-.75+j*.266],[s*.476,1.297,-.67+j*.266],[s*.521,.952,-.584+j*.266],.092,ink,accent);
    if(item==='sparks')plate('spark-'+s,accent,[s*.616,h-.174,.556],
      [[0,0],[.28,.217],[.31,.071],[.725,.494],[.45,-.077],[.307,-.021]],s);
    if(item==='cloud')for (let j=0;j<3;j++)oval('cloud-'+s+j,snow,
      [s*(.582+.281*j),1.201+j*.106,-.209],[.312,.359,.381]);
  }
  if(!bug)curve('tail',body,[[0,1.061,-.722,.191],[.213,1.345,-1.186,.146],
    [.633,1.457,-1.322,.12],[1.041,1.822,-1.068,.084],[1.021,2.159,-.762,.012]],accent);
  if(item==='fins'||item==='wings')wings(p,item,1.567);
  if(item==='blaze')flame(p,'fire',[.996,1.91,-.912],.874);
  if(item==='clock')gear(p,'watch',[0,1.079,.774],.277,8);
  if(item==='star')ornament(p,'star','medal',[0,1.059,.674],.794);
  if(item==='cup') {
    curve('cup',snow,[[0,.547,.822,.224],[0,.91,.822,.394],[0,1.083,.822,.417]],body);
    oval('coffee',ink,[0,1.082,.822],[.368,.038,.368]);
    ring('handle','accent',[.38,.895,.817],.168,front,.058,gold);
  }
  if(item==='cable')ring('mouse-cable','accent',[.69,1.783,-.881],.691,front,.048,accent);
  if(item==='shell')oval('shell',iron,[0,1.361,-.349],[.619,.571,.639],2);
  if(item==='crest'||item==='crown')crown(p,item,h+.359,.477);
  if(item==='horn')curve('horn',gold,[[0,h+.307,.678,.116],[0,h+.596,.792,.154],
    [0,h+1.021,.651,.006]],accent);
}

function plume(p, species, detail) {
  const {body,accent,oval,curve,twig}=p;
  const long=species==='crane', phoenix=species==='phoenix';
  const h=long?3.194:phoenix?2.871:2.578;
  wings(p,detail==='rays'?'rays':'wings',2.073);
  oval('body',body,[0,1.749,.011],[.483,.679,.516],2);
  curve('neck',body,[[0,1.919,.089,.242],[-.209,h-.461,.241,.179],
    [0,h-.167,.444,.151]],accent);
  oval('skull',body,[0,h,.459],[.346,.316,.37],2);
  p.eyes(.16,h+.051,.781,.109,accent);
  const end=long?1.439:species==='parrot'?1.031:1.147;
  curve('beak',gold,[[0,h-.012,.719,.161],[0,h-.052,end-.108,.121],
    [0,h-(long?.054:species==='parrot'?.414:.276),end,.009]],iron);
  for(const s of sides) {
    const y=species==='hen'?.261:.711+s*.135;
    twig('leg-'+s,iron,[s*.201,1.377,.036],[s*.341,y,.283],.111,.087);
    for(let i=-1;i<=1;i++)twig('talon-'+s+i,gold,[s*.341,y,.282],
      [s*.344+i*.146,y-.119,.704],.061,.009);
  }
  for(let i=-3;i<=3;i++) {
    p.plume('tail-'+i,[0,1.782,-.321],[i*.202,1.091,-.723],
      [i*.398,(phoenix?.141:.471)+Math.abs(i)*.138,-1.162],.164,body,i%2?accent:gold);
  }
  if(detail==='blaze')flame(p,'fire',[0,h+.19,.359],.652);
  else if(detail==='gems')around(7,(i,a)=>gem(p,'collar-'+i,[sin(a)*.401,1.856+cos(a)*.461,.464],.109,4));
  else crown(p,species==='falcon'?'wing':'crest',h+.24,.316);
}

function tide(p, form, detail) {
  const {body,accent,oval,curve,plume,ring,bead,twig}=p;
  const horse=form==='horse', slug=form==='slug', star=form==='star';
  const y=slug?1.767:2.472;
  if(horse) {
    curve('curl',body,[[.711,.631,.051,.041],[.662,.431,.16,.09],[.946,.497,.13,.114],
      [.884,.954,.001,.136],[.122,.561,0,.25],[-.17,1.313,0,.379],[.123,y,.074,.144]],accent);
    curve('snout',accent,[[0,y,.392,.136],[0,y-.116,.773,.132],[0,y-.12,1.103,.196]]);
  } else if(slug) {
    oval('mantle',body,[0,.868,0],[.692,.581,1.193],2);
    for(const s of sides) {
      curve('feeler-'+s,body,[[s*.249,y+.174,.111,.063],[s*.49,2.311,.018,.062],[s*.731,2.42,.251,.049]],accent);
      bead('tip-'+s,accent,[s*.731,2.42,.251],.131);
    }
  } else if(star) {
    around(5,(i,a)=>{
      curve('ray-'+i,body,[[0,1.821,0,.243],[sin(a)*.834,1.821+cos(a)*.823,0,.278],
        [sin(a)*1.484,1.821+cos(a)*1.417,.201,.017]],accent);
    });
  } else {
    curve('tail',body,[[.714,.411,.077,.062],[.288,.55,-.094,.131],[-.126,1.133,-.071,.39],
      [0,1.498,0,.256],[0,1.984,0,.437],[0,y-.182,0,.139]],accent,[1,0,0],14);
    for(const s of sides) {
      plume('fluke-'+s,[.471,.432,.082],[.864+s*.064,.52+s*.186,.126],[1.454,.717+s*.507,.081],.149,body,accent);
      curve('pincer-fin-'+s,body,[[s*.217,1.953,.026,.172],[s*.622,1.681,.206,.103],
        [s*.854,1.953,.418,.078]],accent);
      plume('streamer-'+s,[s*.287,y,-.132],[s*.673,1.899,-.437],[s*1.082,.746,-.462],.188,body,accent);
    }
  }
  const h=star?1.812:y;
  oval('face',body,[0,h,.114],[.454,.433,.398],2);
  p.eyes(horse?.261:.188,h+.043,.476,.112,accent);
  if(!horse)p.grin(.124,h-.114,.481);
  if(form==='wing') wings(p,'fins',1.973);
  else if(form==='helm') {
    oval('helmet',iron,[0,y+.254,.029],[.486,.294,.443]);
    gem(p,'beacon',[0,y+.371,.438],.156,4);
  } else if(form==='crown')crown(p,'crown',y+.334,.121);
  else if(form==='fins') {
    for(const s of sides)for(let j=0;j<3;j++)plume('fan-'+s+j,[s*.292,y,.103],
      [s*.637,y+.136-j*.113,0],[s*.886,y+.587-j*.241,-.293],.104,body,accent);
  }
  switch(detail){
    case 'pearl': ornament(p,'sphere','pearl',[0,y-.652,.607],.799);break;
    case 'heart': ornament(p,'heart','heart',[0,1.831,.566],.957);break;
    case 'tablet': ornament(p,'tablet','tablet',[-.553,1.462,.347],.861);break;
    case 'helm': gear(p,'helm',[0,1.582,.706],.507,8);break;
    case 'triangle': gem(p,'triangle',[0,1.607,.406],.321,3);break;
    case 'rock': around(6,(i,a)=>p.box('stone-'+i,'body',[1.097*sin(a),.657+.169*sin(a),.953*cos(a)],
      [.366,.428,.392],[.135,i*.74,i*.41],i%2?body:iron));break;
    case 'fan': case 'tail': case 'fins':
      for(let i=-3;i<=3;i++) {
        const rise=detail==='tail'?1.024:detail==='fan'?.465:.727;
        plume('fin-'+i,[0,1.472,-.283],[i*.249,1.867,-.493],
          [i*.438,2.099+rise*cos(.458*i),-.749],.199,body,i%2?accent:snow);
      }
      break;
    case 'stripe':
      for(let i=0;i<4;i++)ring('belt-'+i,'accent',[-.074,1.153+i*.129,-.04],.41-.037*i,undefined,.027,accent);
      break;
    case 'bubbles': case 'flare':
      around(11,(i,a)=> {
        const at=[1.239*sin(a),1.835+1.388*cos(a),-.023];
        if(detail==='flare')gem(p,'spark-'+i,at,.074,4);
        else ring('bubble-'+i,'accent',at,i%2?.121:.172,front,.021,accent);
      });
      break;
    case 'coral': case 'buds':
      for(const s of sides) {
        const x=s*1.132;
        curve('stem-'+s,accent,[[x,.566,0,.124],[x-s*.114,1.133,.128,.09],[x,2.284,.211,.066]]);
        for(let i=0;i<4;i++) {
          const end=[x+s*(i%2?.29:-.34),1.124+i*.433,.137];
          twig('sprout-'+s+i,accent,[x,.703+i*.438,.122],end,.062,.032);
          if(detail==='buds')bead('bud-'+s+i,gold,end,.104);
        }
      }
      break;
  }
}

const builders = { knight, guard: knight, equation, wizard: caster, agent: caster, court: caster, sprite, drone, wyrm, serpent, pet, plume, tide };
export const circuitBuilders = Object.fromEntries(Object.entries(builders).map(([group, build]) => [
  'circuit11-'+group, p => {
    const [, , form, detail] = p.anatomy.split('-');
    build(p, form, detail, group);
  }
]));
