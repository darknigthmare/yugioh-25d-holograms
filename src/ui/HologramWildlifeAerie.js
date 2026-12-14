// Winged Beast studies. The card profile chooses each physical feature.
// Wings start at the shoulder pivots of the avian pose shader. The primary
// feathers, coverts and flight hardware all inherit that wing's joint.
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const ink = '#161a32', chalk = '#ffefce', gold = '#ffb536', brass = '#bd7132';
const sky = '#76edfe', iron = '#546584', silver = '#c9e6ef', teal = '#28bbbf';
const rose = '#ed7087', red = '#d43547', flame = '#ff7328', moss = '#6ab958';
const one = (word, ...values) => values.includes(word);
const repeat = (count, f) => {
  for (let i = 0; i < count; i++) f(i, i * 2 * PI / count);
};

// Wrist height, spread, primary tip height, sweep, leading shoulder,
// offset between the two wings, and seated height of the raised foot.
const flight = {
  flare: [2.67, 1.53, 3.13, -.48, .81, 0, .17],
  rise: [2.75, 1.28, 3.69, -.27, .73, .13, .32],
  rush: [2.34, 1.54, 2.67, -1.08, .95, .34, .58],
  down: [2.29, 1.52, 1.17, -.61, 1.03, .05, .09],
  fold: [2.08, .96, .91, -.52, .78, .02, .12],
  drop: [2.58, 1.41, 3.33, -1.06, .69, -.37, .73],
  dive: [2.32, 1.15, 3.13, -1.44, .68, -.17, .81],
  dash: [2.18, 1.51, 2.08, -.84, .83, .46, .71]
};

function wings(p) {
  const { body, accent, species, pose, plan, feature, curve, plume, plate, bead, twig, oval } = p;
  const [height, spread, top, sweep, shoulder, bank] = flight[pose];
  const sharp = one(species, 'swift', 'kite', 'shrike', 'hummer', 'kestrel');
  const short = one(plan, 'puff', 'singer', 'flock');
  const regal = one(plan, 'monarch', 'phoenix', 'colossus', 'idol');
  const span = short ? spread * .92 : spread;
  const slots = regal ? 6 : short ? 4 : sharp ? 5 : 6;
  for (const s of sides) {
    const key = 'wing-' + s + '-';
    const y = height + s * bank * .53 - (short ? .13 : 0);
    const x = shoulder * (short ? .9 : 1);
    const tip = top + s * bank - (short ? .25 : 0);
    const wrist = [s * x, y, -.282];
    curve(key+'arch', p.metal ? iron : body, [
      [s*.28, 1.85, -.2, .138], [s*x*.714, y-.21, -.329, short ? .147 : .194],
      [...wrist, .132], [s*(span*.21+x*.79), y+(tip-y)*.157, -.274, .047]
    ], accent);
    const primaries = p.metal ? silver : plan === 'phoenix' ? gold : accent;
    // The primaries overlap the elbow fan and bend back behind the chest.
    repeat(slots, i => {
      const t = i/(slots-1);
      const hand = (1 - t*.57) * x;
      const extension = sharp ? .776 : .513;
      const outward = span - extension*t*t;
      const down = one(pose, 'down', 'fold');
      const endY = Math.max(.211,tip - (down ? .53 : 1.29)*t - (sharp ? t*.151 : 0));
      const z = sweep + t*.077;
      const mid = [(outward*.52 + hand*.48 + .044)*s, y*.49+endY*.51-.105*t, -.313+z*.237];
      const base = [s*hand, y-.42*t-.06, -.341];
      const end = [s*outward, endY, z];
      const width = down ? .151 : short ? .164 : .172;
      plume(key+'primary-'+i, base, mid, end, width, body, i%3 ? primaries : chalk,
        p.metal ? 'accent' : 'body');
      if (p.metal || regal) {
        twig(key+'shaft-'+i, i%2 ? accent : gold, [mid[0],mid[1],mid[2]+.051],
          [s*outward,endY,z+.018], .029,.007,'accent');
      }
    });
    if (p.metal) {
      plate(key+'housing',body,wrist,[[.053,.237],[.433,.452],[.281,.034],[.347,-.207],
        [.086,-.487],[-.194,-.174],[-.227,.077]],s,.149);
      plate(key+'outer-strip',accent,[s*x,y,-.132],[[.091,.127],[.361,.359],[.194,.036],[-.031,-.223]],s);
      oval(key+'socket',ink,[s*x,y,-.141],[.153,.144,.052],0);
      bead(key+'lamp',accent,[s*x,y,-.092],.087,'eye');
      if (one(plan,'interceptor','colossus') || feature==='jet') {
        twig(key+'turbine',iron,[s*.819,y-.092,-.741],[s*.819,y-.094,.067],.187,.146,'accent');
        twig(key+'inlet',ink,[s*.819,y-.094,.061],[s*.819,y-.094,.091],.136,.135);
        bead(key+'hub',sky,[s*.819,y-.094,.093],.071,'eye');
      }
    } else {
      repeat(short ? 2 : 3,i=>{
        const w=x*(1-.185*i), h=y-i*.126;
        plume(key+'coverts-'+i,[s*w*.739,h-.17,-.207],[s*w,h,-.111],
          [s*(w+.279),h+(tip-y)*.274-.086,-.188],.128,i%2 ? body : accent,primaries);
      });
      if (one(plan,'ronin','knight','harrier')) {
        plate(key+'hinge',ink,[s*x,y,-.126],[[0,.219],[.251,.335],[.147,.073],[.091,-.16],
          [-.189,-.106],[-.147,.065]],s,.128);
        bead(key+'rivet',gold,[s*x,y,.021],.078);
      }
    }
  }
}

function face(p, x, y, z, k, species = p.species, key = 'head') {
  const { body, accent, feature, metal, oval, plume, curve, twig, plate, plan } = p;
  const pt = (a,b,c) => [x+a*k, y+b*k, z+c*k];
  const sphere = (part,color,center,size,detail=0,mat='body') =>
    oval(key+'-'+part,color,pt(...center),size.map(i=>i*k),detail,mat);
  const blade = (part,a,b,c,r,color,end) =>
    plume(key+'-'+part,pt(...a),pt(...b),pt(...c),k*r,color,end);
  const sliver = (part,color,a,b,r,t) =>
    twig(key+'-'+part,color,pt(...a),pt(...b),k*r,k*t);
  const compact = one(plan,'puff','singer','flock');
  const round = one(species,'owl','finch','chick','robin','duck','parrot') || compact;
  const slim = one(species,'crane','stork','egret','ibis','hummer');
  const hook = one(species,'eagle','hawk','condor','parrot','vulture','falcon','kite','kestrel','shrike');
  const beast = one(species,'wyvern','orca','cobra');
  const headTone = one(species,'egret','eagle','crane') && !metal ? chalk :
    one(species,'vulture','condor') ? rose : species==='orca' ? ink : body;
  const size = round ? .47 : slim ? .32 : species==='condor' ? .357 : .391;
  sphere('cranium',headTone,[0,0,0],[size,slim ? .342 : .412,.401],k<.7 || one(plan,'monarch','peacock','colossus') ? 1 : 2);
  if (species==='owl' || species==='orca' || species==='robin') {
    for(const s of sides) sphere('cheek-'+s,species==='robin' ? flame : chalk,
      [s*.218,-.044,.253],[.237,.242,.112],1);
  }
  if (beast) {
    sphere('jaw',species==='orca' ? chalk : body,[0,-.099,.268],[.319,.193,.385],1);
    for(const s of sides) {
      sliver('fang-'+s,chalk,[s*.194,-.141,.51],[s*.178,-.374,.489],.067,.006);
      if(species==='cobra') blade('hood-'+s,[s*.18,-.424,-.103],[s*.511,.058,-.184],
        [s*.431,.418,-.262],.218,body,accent);
      if(species==='wyvern') sliver('horn-'+s,chalk,[s*.247,.211,-.125],[s*.494,.592,-.299],.117,.009);
    }
  } else {
    const length = slim ? species==='hummer' ? 1.133 : 1.013 : species==='duck' ? .775 :
      one(species,'raven','crow','rook','kite') ? .857 : hook ? .737 : .614;
    const shade = metal ? silver : one(species,'crow','raven','hummer','rook') ? ink : gold;
    const w=slim ? .084 : species==='duck' ? .282 : round ? .14 : .168;
    curve(key+'-bill',shade,[[...pt(0,-.051,.259),w*k,w*.63*k],[...pt(0,-.024,length*.76),w*.88*k,w*.676*k],
      [...pt(0,hook ? -.206 : species==='ibis' ? -.162 : -.068,length),.014*k,.014*k]],brass);
    if(k>.7) {
      sliver('lower-beak',brass,[0,-.137,.275],[0,-.115,length*.877],.095,.019);
      if (!slim) for(const s of sides) sphere('naris-'+s,ink,[s*.054,.048,.464],[.023,.018,.032]);
    }
  }
  for(const s of sides) {
    const ex = slim ? .145 : round ? .218 : .188;
    const r = species==='owl' ? .156 : round ? .132 : slim ? .098 : .106;
    sphere('socket-'+s,ink,[s*ex,.069,.311],[r*1.14,r*1.23,.094]);
    sphere('iris-'+s,metal ? red : accent,[s*ex,.067,.381],[r*.81,r*.921,.062],0,'eye');
    if(k>.61) {
      sphere('pupil-'+s,ink,[s*ex,.074,.425],[r*.452,r*.677,.031]);
      sphere('glint-'+s,chalk,[s*ex-.029,.119,.459],[.026,.03,.015],0,'eye');
    }
    if (!compact && !round) {
      sliver('brow-'+s,metal ? silver : headTone,[s*.053,.132,.401],[s*.366,.262,.241],.064,.015);
    }
    if (species==='owl') blade('ear-'+s,[s*.202,.241,0],[s*.394,.401,-.088],[s*.528,.669,-.193],.119,body,accent);
    if (metal || feature==='mask') {
      plate(key+'-visor-'+s,accent,pt(0,.181,.354),[[0,.026],[.449,.235],[.341,.008],
        [.126,-.019],[0,-.103]].map(([a,b])=>[a*k,b*k]),s,.042);
      blade('earpiece-'+s,[s*.306,.041,-.138],[s*.444,.151,-.189],[s*.482,.514,-.431],.091,silver,body);
    }
    if (species==='falcon' || species==='kestrel') blade('stripe-'+s,[s*.222,.01,.309],[s*.245,-.191,.278],
      [s*.307,-.383,.193],.05,ink,body);
    if (one(species,'crow','raven','rook','shrike','hawk','condor','swift','kite','eagle')) {
      const l = one(species,'rook','shrike','hawk','raven','kite') ? .724 : .52;
      blade('tuft-'+s,[s*.174,.073,-.077],[s*.321,-.062,-.228],[s*l,-.191,-.541],.134,headTone,accent);
    }
  }
  if (species==='rooster') {
    repeat(4,i=>sphere('comb-'+i,red,[0,.413-i*.023,.223-i*.166],[.087,.153+i*.033,.126]));
    sphere('wattle',red,[0,-.319,.316],[.082,.141,.064]);
  } else if (one(species,'lark','parrot','starling','robin','wagtail','pipit','thrush','swift','kite','chick','kestrel')) {
    const high = one(species,'lark','starling','parrot','chick');
    const crest = species==='starling' ? 4 : one(species,'pipit','chick') ? 1 : species==='thrush' ? 3 : 2;
    repeat(crest,i=>blade('crest-'+i,[0,.294,.165],[.086*i-.059,.458,-.096],
      [.149*i-.08,(high ? .872 : .47)-.116*i,-.467-i*.092],.089,i%2?body:accent,chalk));
  } else if (species==='crane' || species==='stork') {
    sphere('cap',species==='crane' ? red : ink,[0,.289,-.023],[.203,.107,.243],1);
  }
  if (feature==='crown' || feature==='laurels') {
    sliver('circlet',gold,[0,.273,0],[0,.377,0],.352,.364);
    repeat(7,(i,a)=>{
      const h=feature==='laurels' ? .548 : i%2 ? .592 : .749;
      sliver('point-'+i,feature==='laurels'?moss:gold,
        [.304*cos(a),.353,.304*sin(a)],[.431*cos(a),h,.431*sin(a)],.096,.008);
    });
  }
  if(feature==='horn') sliver('front-horn',gold,[0,.212,.232],[0,.951,.366],.105,.007);
  if(feature==='skull' || feature==='venom') {
    sphere('skull',chalk,[0,.274,.341],[.102,.089,.073]);
    for (const s of sides) sphere('pit-'+s,ink,[s*.041,.282,.397],[.029,.029,.019]);
  }
}

function tail(p) {
  const { feature, plan, species, body, accent, metal, plume, oval, bead, curve } = p;
  if (plan==='peacock') {
    // Each eyespot is convex and has its own dark iris on the fan.
    repeat(9, i=>{
      const a = (i-4)*.358;
      const x = 1.409*sin(a), y = 1.671+2.163*cos(a);
      plume('fan-'+i,[0,1.08,-.381],[x*.69,1.29+(y-1.11)*.631,-.661],[x,y,-.929],
        .233,i%2 ? body : teal,accent);
      oval('ocellus-'+i,gold,[x*.951,y-.108,-.831],[.116,.132,.052],0);
      bead('ocellus-iris-'+i,ink,[x*.941,y-.096,-.786],.072);
    });
  } else if (plan==='wyrm') {
    curve('tail',body,[[0,1.18,-.34,.211],[-.65,.523,-.472,.173],[-.91,.427,-.677,.104],[-1.126,.879,-.786,.039]],accent);
    for(const s of sides) plume('tail-fin-'+s,[-1.126,.861,-.786],
      [-1.093+s*.178,1.141,-.83],[-1.084+s*.419,1.301,-1.056],.16,body,accent);
  } else if (plan==='phoenix') {
    for(let i=-2; i<=2; i++) {
      const t=i*.442;
      curve('tail-streamer-'+i,i%2 ? accent : body,[[0,1.471,-.267,.101,.063],[t*.454,1.03,-.499,.157,.074],
        [t*.849,.629,-.755,.163,.072],[t,.361+.133*Math.abs(i),-1.058,.113,.029],
        [t+.129,.206+.139*Math.abs(i),-1.211,.009,.009]],gold);
    }
  } else {
    const fork = one(species,'swift','wagtail','kite','hummer');
    const slots = fork ? 4 : one(plan,'puff','rook','singer','flock') ? 3 : metal ? 4 : 5;
    const z = feature==='rudder' ? -1.457 : fork ? -1.278 : -.972;
    repeat(slots, i => {
      const f=i*2/(slots-1)-1;
      const y=fork ? .966-.644*Math.abs(f) : metal ? .574+.209*Math.abs(f) : .455+.17*Math.abs(f);
      const x=f*(fork ? .521 : .617);
      plume('tail-'+i,[0,1.416,-.283],[x*.69,1.103,-.77],[x,y,z],metal ? .132 : .219,
        i%2 ? body : accent,i%2 ? accent : chalk,metal ? 'accent' : 'body');
    });
  }
}

function legs(p) {
  const { body, accent, plan, pose, species, metal, oval, curve, twig, plume } = p;
  const tall = one(plan,'knight','ronin','heron','harrier','oracle','monarch','peacock');
  const short = one(plan,'puff','singer','flock');
  const crane = plan==='heron';
  const armored = metal || one(plan,'knight','ronin','monarch');
  const raised = flight[pose][6];
  for (const s of sides) {
    const advance = s===1 ? raised : raised*.32;
    const x = s*(short ? .242 : .308);
    const y = (tall ? .252 : short ? .619 : .427)+advance*(short ? .49 : .73);
    const z = (s===1 ? .234 : -.14)+advance*.321;
    const key='leg-'+s;
    const bone = crane ? ink : metal ? iron : brass;
    const knee = 1.078 + advance*.417;
    curve(key+'-leg',bone,[[x*.67,1.409,-.044,.112],[x*.94,knee,.221,.095],
      [x*1.22,(y+knee)*.5,-.076,crane ? .036 : .069],[x*1.27,y,z,crane ? .033 : .066]],gold);
    if (!crane && !short) {
      oval(key+'-haunch',body,[x*.887,knee+.082,.023],[.192,.299,.221],0);
      plume(key+'-thigh',[x*.836,knee+.221,.069],[x*1.331,knee,.039],[x*1.544,knee-.273,-.223],.126,body,accent);
    }
    if (armored) {
      twig(key+'-greave',accent,[x*1.22,(y+knee)*.5,-.076],[x*1.27,y,z],.138,.089,'accent');
      oval(key+'-knee',silver,[x*.988,knee,.227],[.112,.117,.072],0);
    }
    const foot=x*1.27;
    oval(key+'-foot',bone,[foot,y,z],[.142,.092,.146],0);
    const grasp = p.feature==='claw' || one(plan,'harrier','diver');
    for(let i=-1; i<=1; i++) {
      const claw = i===0 ? .43 : .329;
      const v = i*.144;
      curve(key+'-toe-'+i,grasp ? chalk : gold,[[foot+i*.061,y,z,.052],
        [foot+v*.697,y+.036,z+claw*.589,.048],
        [foot+v,y-(grasp ? .174 : .116),z+claw,.007]],ink,[1,0,0],6);
    }
    if (species==='duck') {
      oval(key+'-web',gold,[foot,y-.014,z+.193],[.206,.038,.232],0);
    }
  }
}

function torso(p) {
  const { body, accent, metal, plan, species, feature, pose, curve, bead, oval, plate, plume, twig } = p;
  const stout = one(plan,'puff','singer','flock');
  const upright = one(plan,'knight','ronin','monarch','harrier','oracle','peacock','rook');
  const dive = pose==='dive';
  const hooked = one(species,'vulture','condor');
  const lead = plan==='heron' || plan==='wyrm';
  const width = stout ? .561 : plan==='heron' ? .369 : metal ? .426 : .471;
  const h=dive ? 2.091 : lead ? 2.742 : upright ? 2.621 : stout ? 2.241 : 2.328;
  const z = dive ? .742 : species==='hummer' ? .249 : upright ? .092 : lead ? .327 : .419;
  const k = stout ? 1.253 : plan==='heron' ? .798 : upright ? .962 : .978;
  const hx = pose==='dash' ? -.217 : pose==='rush' ? .149 : 0;
  if (stout) {
    oval('breast',body,[0,1.571,-.039],[width,.633,.504],2);
    oval('belly',chalk,[0,1.447,.214],[width*.802,.462,.321],1);
    for(const s of sides) plume('fluff-'+s,[s*.311,1.63,.143],[s*.531,1.56,.156],[s*.694,1.324,.114],.156,body,accent);
  } else if (plan==='wyrm') {
    curve('coils',body,[[0,1.085,-.361,.198],[.494,1.178,-.227,.248],
      [.314,1.643,-.107,.351],[-.117,1.896,-.016,.356],[-.171,h-.23,.124,.244],[hx,h,z,.209]],accent);
  } else {
    const belly= species==='vulture' ? ink : chalk;
    p.sculpt('breast',[[0,1.008,-.273,.186,.217],[0,1.262,-.101,width*.743,.331],
      [0,1.702,0,width,.433],[0,1.94,.014,width*.929,.388],[0,2.117,.084,.269,.224]],
    body,{radial:14,steps:9,tip:accent,ventral:belly,ventralAxis:[0,0,1]});
  }
  if (feature==='twin' && plan==='diver') {
    for (const s of sides) {
      curve('neck-'+s,body,[[0,1.856,0,.191],[s*.317,2.203,.172,.143],[s*.405,2.461,.296,.166]],chalk);
      face(p,s*.405,2.461,.296,.784,species,'twin-'+s);
    }
  } else {
    if (!stout && plan!=='wyrm') {
      const r=lead ? .102 : hooked ? .128 : .221;
      const bend = lead ? -.296 : .126;
      curve('neck',hooked ? rose : body,[[0,1.897,.084,.232],[hx*.58,h*.396+1.136,bend,r],
        [hx,h,z,r*1.039]],lead ? chalk : body);
    }
    face(p,hx,h,z,k);
  }
  if (!stout && !metal && plan!=='wyrm') {
    const count = one(plan,'phoenix','monarch') ? 7 : hooked ? 6 : 4;
    repeat(count,i=>{
      const a = i * 2/(count-1)-1;
      const dy = .182*Math.abs(a);
      plume('ruff-'+i,[a*.139,2.007,.214],[a*.354,1.854+dy,.388-.17*Math.abs(a)],
        [a*.573,1.574+dy,.344-.238*Math.abs(a)],.121,i%2 ? body : accent,hooked ? chalk : accent);
    });
  }
  if (metal || one(plan,'ronin','knight','monarch','idol','harrier')) {
    for (const s of sides) {
      const w = plan==='colossus' ? .561 : plan==='harrier' ? .359 : .443;
      plate('cuirass-'+s,metal ? iron : body,[0,1.687,.351],[[0,.221],[w,.354],[w*.799,.068],[w*.374,-.131],[0,-.282]],s,.108);
      plate('keel-'+s,accent,[0,1.682,.464],[[0,.042],[w*.887,.24],[w*.74,.099],[0,-.143]],s);
      if (plan==='ronin') {
        repeat(3,i=>plate('lamella-'+s+'-'+i, i%2 ? ink : body,[0,1.496-i*.144,.391-i*.051],
          [[.011,.023],[.297,.106],[.349,-.036],[.012,-.119]],s,.037));
      }
      if (plan==='interceptor') {
        plate('spoiler-'+s,silver,[s*.556,1.43,-.601],[[0,.208],[.456,.628],[.151,-.421]],s,.114);
      }
      if (plan==='colossus') {
        twig('stabilizer-'+s,iron,[s*.411,1.51,-.14],[s*.849,.827,-.691],.172,.081,'accent');
        plate('fin-'+s,accent,[s*.746,1.02,-.531],[[-.138,.252],[.243,.73],[.092,-.251]],s,.125);
      }
    }
    bead('pectoral',metal?sky:gold,[0,1.704,.534],.097,'eye');
  }
  if (one(plan,'oracle','peacock','harrier','monarch')) {
    // Open robe or flight kilt, split at the front for the talons.
    const short = plan==='harrier';
    repeat(7,(i,a)=>{
      const theta=.622+a*.929;
      const drop=short ? .816 : .426+.241*cos(theta);
      plume('mantle-'+i,[sin(theta)*.209,1.457,cos(theta)*.231],
        [sin(theta)*.409,1.152,cos(theta)*.395],
        [sin(theta)*.721,drop,cos(theta)*.641],.233,i%2 ? body : accent,body);
    });
  }
  if (plan==='knight' || plan==='ronin') {
    for (const s of sides) {
      const key=s>0 ? 'upper-arm-1' : 'forearm';
      const lift=s===1 ? .274 : 0;
      curve(key,ink,[[s*.357,1.914,.033,.128],[s*.552,1.644,.101,.102],
        [s*.659,1.464+lift,.479,.081]],body);
      oval(key+'-glove',accent,[s*.66,1.455+lift,.479],[.125,.132,.115],0);
      oval(key+'-pauldron',body,[s*.419,1.926,.111],[.224,.194,.231],0,'accent');
      plate(key+'-trim',gold,[s*.417,1.981,.361],[[-.122,.013],[.048,.077],[.208,.152],[.086,.034],[-.068,-.079]],s,.039);
    }
  }
}

function gryphon(p) {
  const { body, accent, feature, species, curve, plume, oval, twig, bead } = p;
  oval('flank',body,[0,1.329,-.208],[.478,.487,.794],2);
  curve('chest',accent,[[0,1.22,.21,.361],[0,1.811,.273,.431],[0,2.304,.487,.293]],body);
  face(p,0,2.411,.587,.997);
  curve('lion-tail',body,[[0,1.224,-.827,.11],[.669,1.031,-1.146,.089],
    [1.124,1.341,-1.146,.071],[1.188,1.761,-1.027,.058]]);
  plume('tuft',[1.18,1.723,-1.037],[1.26,1.926,-.986],[1.437,2.105,-.917],.103,body,accent);
  for (const s of sides) {
    for (const t of sides) {
      const out = s===t ? .192 : 0;
      const x = s*.322, z=t*.526;
      const id='leg-'+s+'-'+t;
      curve(id,t>0 ? accent : body,[[x*.618,1.261,z,.175],[x,1.026,z+t*.15,.201],
        [x,.728+out,z-.081,.128],[x,.303+out,z+.157,.108]],t>0 ? gold : body);
      oval(id+'-paw',t>0?brass:body,[x,.28+out,z+.195],[.15,.122,.192],0);
      repeat(3,i=>twig(id+'-talon-'+i,chalk,[x+(i-1)*.067,.29+out,z+.308],[x+(i-1)*.113,.171+out,z+.461],.048,.007));
    }
    plume('mane-'+s,[s*.171,2.144,.518],[s*.34,1.964,.537],[s*.516,1.786,.354],.16,accent,chalk);
  }
  if (feature==='rider') {
    const y = species==='wyvern' ? 3.238 : 3.064;
    oval('saddle',brass,[0,1.784,-.29],[.43,.17,.412],1);
    oval('rider-coat',ink,[0,(y+1.776)*.5,-.32],[.293,(y-1.772)*.5,.267],1);
    oval('rider-helm',silver,[0,y,-.321],[.294,.317,.297],1);
    oval('rider-visor',ink,[0,y,-.042],[.209,.059,.071],0);
    plume('rider-plume',[0,y+.224,-.398],[.126,y+.432,-.491],[.458,y+.477,-.798],.109,red,accent);
    for(const s of sides) {
      curve('rider-leg-'+s,ink,[[s*.174,1.916,-.247,.118],[s*.427,1.63,-.147,.131],[s*.529,1.311,.018,.099]],iron);
      curve('rider-arm-'+s,iron,[[s*.231,y-.358,-.207,.11],[s*.458,y-.59,-.068,.086],[s*.419,2.117,.322,.07]],body);
      bead('rider-hand-'+s,gold,[s*.419,2.117,.322],.086);
    }
  }
}

function flock(p) {
  const { body, accent, feature, pose, oval, plume, twig, bead, box } = p;
  const trio = feature==='trio';
  const shadows = feature==='shadows' || feature==='murder';
  const friends = feature==='murder' ? 4 : 2;
  for (let i=0; i<friends; i++) {
    const s = i%2 ? 1 : -1;
    const high = i>1;
    const k=shadows ? .535 : .728;
    const x=s*(high ? .645 : .939);
    const y=high ? 3.015 : (trio ? 1.324 : feature==='baseball' ? 1.168 : shadows ? 1.077 : 1.202)+s*.145;
    const z=high ? -.321 : .492;
    const id='flock-'+i+'-';
    const friend = shadows ? ink : s>0 ? accent : teal;
    oval(id+'belly',friend,[x,y,z],[k*.397,k*.546,k*.341],0);
    oval(id+'head',friend,[x,y+.442*k,z+.066],[.414*k,.446*k,.391*k],0);
    twig(id+'beak',gold,[x,y+.437*k,z+.262],[x,y+.368*k,z+.457],.083,.01);
    for(const t of sides) {
      bead(id+'eye-'+t,shadows ? red : ink,[x+t*.158*k,y+.492*k,z+k*.404],.047,'eye');
      plume(id+'wing-'+t,[x+t*.124,y,z],[x+t*.347,y+.11,z-.071],
        [x+t*.509,y+.403,z-.181],.116,friend,accent);
      twig(id+'toe-'+t,gold,[x+t*.113,y-k*.409,z],[x+t*.14,y-k*.59,z+.157],.048,.017);
    }
    if (trio) {
      plume(id+'crest',[x,y+.571,z],[x+s*.141,y+.697,z-.2],[x+s*.312,y+.795,z-.264],.124,friend,chalk);
    }
    if (feature==='baseball') {
      oval(id+'cap',red,[x,y+.591,z],[.332,.096,.337],0);
      bead(id+'ball',chalk,[x,y-.191,z+.258],.135);
    }
    if (feature==='tiles') {
      box(id+'tile','accent',[x,y-.173,z+.247],[.398,.514,.116],undefined,chalk);
      repeat(3,n=>bead(id+'pip-'+n,n===0 ? moss : red,[x+.085*(n-1),y-.173+.137*(n-1),z+.314],.057));
    }
  }
}

function featureDetails(p) {
  const { body, accent, plan, feature: f, plume, oval, twig, plate, curve, bead, box } = p;
  const x = .676;
  const h = one(plan,'ronin','knight') ? 1.729 : 1.516;
  const z = .593;
  const crest = [0,1.66,.594];
  const emblem = (name,color,outline,at=crest) => plate(name,color,at,outline,1,.053);
  const orbit = (name,cx,cy,cz,rx,ry,radius,color,interval=2*PI) => {
    const points = [];
    const count=name.startsWith('loop-') ? 8 : 12;
    for (let i=0;i<=count;i++) {
      const t=interval*i/count;
      points.push([cx+rx*cos(t),cy+ry*sin(t),cz+.024*sin(t*2),radius]);
    }
    curve(name,color,points,accent,[0,0,1],6,'accent');
  };
  if (f==='gem' || f==='badge') {
    const r=f==='gem' ? .241 : .172;
    for(const s of sides) {
      plate('breast-medal-'+s,gold,crest,[[0,r],[r*.809,.048],[0,-r*1.152]],s);
      plate('inlay-'+s,accent,[0,1.661,.641],[[0,r*.697],[r*.546,.046],[0,-r*.708]],s,.031,'eye');
    }
    if (f==='badge') for (const s of sides) {
      plume('sash-'+s,[0,1.617,.619],[s*.263,1.432,.61],[s*.43,1.142,.64],.082,red,gold);
    }
  } else if (one(f,'sun','star','sunset','eclipse','moon','clock','orbit')) {
    const crescent=f==='moon', globes=f==='orbit';
    const color=crescent ? silver : f==='sunset' ? flame : gold;
    const cy=f==='clock' ? 1.409 : 2.517;
    const cz=f==='clock' ? .553 : -.611;
    const r=f==='clock' ? .313 : .789;
    orbit('halo',0,cy,cz,r,r,.048,color,crescent ? PI*1.428 : PI*2);
    if(f==='eclipse') oval('occultation',ink,[0,cy,cz],[.728,.728,.136],1);
    if (globes) {
      orbit('ecliptic',0,1.391,.332,1.036,.283,.029,teal);
      for(const s of sides) bead('planet-'+s,accent,[s*.906,1.391+s*.137,.327],.112);
    } else if(f==='clock') {
      oval('dial',chalk,[0,cy,cz],[.293,.293,.051],1);
      twig('hour',ink,[0,cy,cz+.056],[.16,cy+.126,cz+.057],.027);
      twig('minute',ink,[0,cy,cz+.055],[-.182,cy+.17,cz+.053],.016);
      bead('pivot',brass,[0,cy,cz+.057],.047);
    } else if (!crescent) {
      repeat(f==='star' ? 5 : 10,(i,a)=>{
        const r2=f==='star' ? 1.224 : i%2 ? .953 : 1.103;
        twig('ray-'+i,color,[r*sin(a),cy+r*cos(a),cz],[r2*sin(a),cy+r2*cos(a),cz],.081,.008,'accent');
      });
    }
  } else if (one(f,'wind','mist','stream','aurora','wave','rain','frost','ribbon')) {
    for(const s of sides) {
      const rain=f==='rain', frost=f==='frost';
      const tint=f==='ribbon' ? rose : rain ? sky : f==='wave' ? teal : f==='aurora' ? moss : accent;
      if(rain || frost) {
        repeat(4,i=>{
          const a=s*(.597+i*.219);
          const b=.827+i*.267+(i%2 ? .291 : 0);
          if(frost) {
            twig('icicle-'+s+'-'+i,sky,[a,b,.432],[a,b-.537,.492],.088,.009,'accent');
            twig('ice-top-'+s+'-'+i,chalk,[a,b,.432],[a,b+.118,.432],.088,.011);
          } else {
            plume('drop-'+s+'-'+i,[a-.073,b+.391,.573],[a,b,.547],[a+.018,b-.107,.545],.061,sky,teal);
          }
        });
      } else {
        const wide=f==='wind', low=f==='wave', vapor=f==='mist';
        const origin=f==='ribbon'||f==='stream' ? 1.832 : low ? .319 : 1.159;
        const endY=f==='ribbon' ? .939 : f==='aurora' ? 3.113 : vapor ? 1.266 : 1.707;
        const shift=wide ? .391 : .192;
        curve('current-'+s,tint,[[s*.237,origin,.361,.064,.027],[s*.812,origin-.221,.608,.092,.043],
          [s*1.257,origin+shift,-.107,vapor ? .151 : .08,.048],[s*1.214,endY,-.488,.059,.028],
          [s*.84,endY+.232,-.739,.009,.006]],chalk,[0,1,0],6,vapor ? 'glow' : 'body');
        if (vapor || low) repeat(3,i=>bead('cloud-'+s+'-'+i,sky,
          [s*(.861+i*.213),.789+.21*i,.494],.067+i*.021,vapor?'glow':'accent'));
      }
    }
  } else if (one(f,'flame','thunder','petals','stone','thorn','tattoo')) {
    for(const s of sides) {
      if(f==='thunder') {
        plate('bolt-'+s,gold,[s*.539,1.534,.456],
          [[.32,.561],[.634,.603],[.397,.084],[.641,.107],[.122,-.78],[.286,-.027],[.09,-.039]],s,.042,'eye');
      } else if(f==='tattoo') {
        plate('glyph-'+s,accent,[0,1.576,.537],
          [[.029,.146],[.232,.373],[.374,.338],[.279,.207],[.204,.223],[.158,.085],[.316,-.015],
            [.233,-.093],[.082,-.004],[.069,-.331],[.016,-.352]],s,.032,'eye');
      } else {
        repeat(f==='petals' ? 4 : 3,i=>{
          const a=.483+i*.269, y=.726+i*.168;
          if(f==='stone') oval('stone-'+s+'-'+i,iron,[a*s,y,.376],[.159,.191,.132],0);
          if(f==='thorn') twig('spike-'+s+'-'+i,silver,[s*.295,1.618-.137*i,-.126],
            [s*a,y,.074],.112,.008,'accent');
          if(f==='petals' || f==='flame') {
            const hot=f==='flame';
            plume('spark-'+s+'-'+i,[a*s,y,.366],[s*(a+.113),y+.216,.309],
              [s*(a+(hot ? .022 : .151)),y+(hot ? .697 : .428),.368],hot ? .113 : .086,hot ? flame : rose,hot ? gold : chalk);
          }
        });
      }
    }
  } else if (one(f,'dagger','knives','lance','banner','claw','twin')) {
    const long=one(f,'lance','banner');
    const prefix=plan==='knight' || plan==='ronin' ? 'sword-' : 'tool-';
    for (const s of sides) {
      if(s===-1 && !one(f,'knives','twin','claw')) continue;
      const key=s>0 ? prefix+'right' : 'off-hand';
      const grip = h-(s>0?0:.274);
      if(f==='claw') {
        repeat(3,i=>curve(key+'-hook-'+i,silver,[[s*(.548+i*.097),grip,.602,.062],
          [s*(.67+i*.11),grip-.179,.848,.043],[s*(.739+i*.103),grip-.517,.944,.009]],gold));
      } else {
        const len = long ? 1.247 : f==='dagger' ? .47 : .854;
        twig(key+'-haft',brass,[s*.517,grip-.491,z],[s*.814,grip+.481,z],.05,.048);
        twig(key+'-crossbar',gold,[s*.594,grip+.311,z],[s*.973,grip+.178,z],.043);
        plume(key+'-edge',[s*.751,grip+.246,z],[s*.889,grip+len*.744,z],[s*1.129,grip+len+.351,z],.121,silver,chalk,'accent');
        if(f==='banner') plate(key+'-pennant',red,[.911,grip+1.114,z],[[0,0],[.462,.063],[.549,-.361],[.041,-.391]],s);
      }
    }
  } else if (one(f,'shield','mirror','wheel','sight')) {
    const mirror=f==='mirror';
    const r=f==='sight' ? .207 : mirror ? .276 : f==='wheel' ? .379 : .462;
    orbit('rim',x,h,z,r,r,.048,gold);
    if (f==='wheel') {
      repeat(6,(i,a)=>twig('spoke-'+i,silver,[x,h,z],[x+r*cos(a),h+r*sin(a),z],.028));
      bead('hub',ink,[x,h,z],.087);
    } else if(f==='sight') {
      twig('reticle-horizontal',red,[x-.297,h,z],[x+.297,h,z],.017);
      twig('reticle-vertical',red,[x,h-.297,z],[x,h+.297,z],.017);
      bead('lens',sky,[x,h,z],.064,'eye');
    } else {
      oval('disc',mirror ? sky : iron,[x,h,z],[r*.959,r*.946,.11],1,'accent');
      if(mirror) {
        twig('grip',gold,[x,h-.589,z],[x,h-r,z],.047);
        twig('gleam',chalk,[x-.127,h-.083,z+.093],[x+.099,h+.145,z+.093],.029);
      } else {
        emblem('buckler',accent,[[0,.337],[.227,0],[0,-.339],[-.227,0]],[x,h,z+.098]);
        bead('boss',gold,[x,h,z+.154],.079);
      }
    }
  } else if (one(f,'cannon','fortress','satellite')) {
    for (const s of sides) {
      const rail=f==='satellite';
      const a=s*.827;
      const b=f==='fortress' ? 1.496 : 1.802;
      box('pod-'+s,'accent',[a,b,.114],[.346,.383,.781],undefined,iron);
      twig('lens-'+s,ink,[a,b,.475],[a,b,.736],.154,.159);
      bead('pulse-'+s,accent,[a,b,.743],.102,'eye');
      if(rail) {
        twig('panel-'+s,brass,[a,b,-.166],[s*1.135,2.658,-.42],.031);
        box('cell-'+s,'accent',[s*1.23,2.994,-.524],[.298,.981,.156],[0,0,-s*.309],silver);
      } else if (f==='fortress') {
        box('tower-'+s,'accent',[s*.552,2.416,-.624],[.431,1.493,.391],undefined,body);
        for (const t of sides) box('pinnacle-'+s+'-'+t,'accent',[s*.552+t*.131,3.239,-.624],[.156,.184,.396],undefined,accent);
      }
    }
  } else if (one(f,'armor','collar','bridle','chain','cloak')) {
    for(const s of sides) {
      if (f==='cloak') {
        plume('cape-'+s,[s*.121,2.133,-.193],[s*.481,1.523,-.578],[s*.89,.41,-1.02],.353,body,ink);
        plume('hood-'+s,[s*.071,2.743,-.124],[s*.383,2.459,.273],[s*.447,1.974,.302],.229,body,ink);
      } else if (f==='armor') {
        repeat(3,i=>plate('pauldron-'+s+'-'+i, i%2 ? accent : silver,[s*(.372+i*.109),1.993-i*.083,.192],
          [[-.109,.067],[.317,.278],[.448,.061],[.091,-.08]],s,.127));
      } else if (f==='chain') {
        repeat(3,i=>orbit('loop-'+s+'-'+i,s*(.147+.212*i),1.361+i*.137,.534,.152,i%2 ? .114 : .122,.023,silver));
      } else {
        twig('band-'+s,gold,[0,1.817,.537],[s*.421,1.971,.248],.048);
        if(f==='bridle') twig('rein-'+s,brass,[s*.421,1.971,.248],[s*.621,1.471,.553],.031);
        bead('pin-'+s,red,[s*.26,1.918,.356],.062);
      }
    }
  } else if (one(f,'harp','bow','chord','book','parcel','phial','egg','urn')) {
    if (f==='harp' || f==='bow') {
      const arc=f==='harp' ? .936 : 1.216;
      curve('frame',gold,[[.411,1.53-arc*.647,.643,.057],[.932,1.531,.639,.081],
        [.471,1.534+arc*.654,.621,.043]],accent);
      const n=f==='harp' ? 5 : 1;
      repeat(n,i=>{
        const a=.461+i*.093, l=arc*(.622-i*.081);
        twig('string-'+i,chalk,[a,1.54-l,.639],[a,1.54+l,.639],.012);
      });
    } else if (f==='chord') {
      for(const s of sides) {
        const a=s*.791, l=1.583+s*.281;
        oval('note-'+s,gold,[a,l,.517],[.167,.107,.079],1);
        twig('stem-'+s,gold,[a+.121,l,.517],[a+.121,l+.53,.514],.032);
        twig('flag-'+s,accent,[a+.121,l+.53,.514],[a+.344,l+.399,.511],.063,.024);
      }
    } else if (f==='egg') {
      oval('egg',chalk,[0,1.21,.518],[.438,.519,.344],1);
      for (const s of sides) oval('spot-'+s,accent,[s*.182,1.22+s*.116,.814],[.089,.108,.042],0);
    } else if (f==='book' || f==='parcel') {
      if(f==='book') {
        for (const s of sides) {
          box('cover-'+s,'body',[s*.254,1.474,.684],[.526,.521,.092],[0,s*.381,0],brass);
          box('pages-'+s,'accent',[s*.224,1.487,.749],[.455,.443,.078],[0,s*.381,0],chalk);
          repeat(4,i=>twig('line-'+s+'-'+i,ink,[s*.086,1.62-.083*i,.864],
            [s*.384,1.62-.083*i,.751],.009));
        }
      } else {
        box('parcel','body',[0,1.271,.612],[.539,.399,.361],undefined,brass);
        for (const s of sides) box('binding-'+s,'accent',[s*.133,1.27,.618],[.044,.431,.384],undefined,red);
      }
    } else {
      const jar=f==='urn';
      const a=jar ? 0 : .666;
      oval('vessel',jar ? gold : rose,[a,1.289,.537],[.259,.321,.241],1);
      twig('stopper',gold,[a,1.422,.539],[a,1.892,.545],.093,.129);
      bead('seal',jar ? ink : sky,[a,1.269,.763],.093);
    }
  } else if (f==='gate') {
    for(const s of sides) {
      twig('column-'+s,iron,[s*1.061,.188,-.394],[s*1.061,2.741,-.397],.216,.201,'accent');
      box('pediment-'+s,'accent',[s*.527,2.921,-.398],[1.174,.202,.392],[0,0,-s*.26],silver);
    }
  }
}

function build(p) {
  const [,species,pose,feature,plan] = p.anatomy.split('-');
  const metal=one(plan,'jet','interceptor','colossus','crank');
  const model={...p,species,pose,feature,plan,metal};
  wings(model);
  if(plan==='gryphon') gryphon(model);
  else {
    torso(model);
    tail(model);
    if (plan!=='wyrm') legs(model);
    if (plan==='flock') flock(model);
  }
  featureDetails(model);
}

export const aerieBuilders = Object.freeze(Object.fromEntries([
  'colossus','crank','diver','flock','gryphon','harrier','heron','idol','interceptor','jet',
  'knight','monarch','oracle','peacock','phoenix','puff','ronin','rook','singer','wyrm'
].map(plan=>['aerie11-'+plan,build])));
