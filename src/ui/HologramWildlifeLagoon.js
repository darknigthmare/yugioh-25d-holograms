import { lagoonForms } from './HologramWildlifeLagoonProfiles.js';

// Original sculptures for the Aqua catalogue. The transported cross sections
// of the creature loft keep coils, limbs and fins solid at all viewing angles.
const { PI, cos, sin } = Math;
const sides = [-1, 1], up = [0, 1, 0], front = [0, 0, 0], flat = [PI / 2, 0, 0];
const ink = '#18243e', sea = '#226887', snow = '#e6f9ff', pearl = '#f6e8c9';
const gold = '#eab963', ember = '#fc8364', jade = '#56d5c3', azure = '#90ebff';
function repeat(n, add) {
  for (let i = 0; i < n; i++) add(i, i * 2 * PI / n);
}

function crystal(p, id, pt, tip, radius, tint = p.accent) {
  const centre = pt.map((v, i) => .69 * v + .31 * tip[i]);
  p.sculpt(id, [[...pt, radius * .62], [...centre, radius], [...tip, .014]],
    tint, { radial: 5, steps: 3, tip: snow }, 'accent');
}

function halo(p, id, [x, y, z], r, n, tint = p.accent) {
  p.ring(id, 'accent', [x, y, z], r, front, .032, tint);
  repeat(n, (i, a) => crystal(p, id + '-ray-' + i, [x + r * cos(a), y + r * sin(a), z],
    [x + (r + .19) * cos(a), y + (r + .19) * sin(a), z], .077, tint));
}

function crown(p, y, z, count, h, spread, tint = gold) {
  p.ring('diadem', 'accent', [0, y, z], spread, flat, .049, tint);
  repeat(count, (i, a) => {
    const height = h * (.72 + .28 * cos(2 * a));
    crystal(p, 'tiara-' + i, [spread * sin(a), y, z + spread * cos(a)],
      [spread * 1.4 * sin(a), y + height, z + spread * 1.4 * cos(a)], spread * .34, tint);
  });
}

function plumeFan(p, side, n, root, span, top, bottom, tint = p.body) {
  repeat(n, i => {
    const t = i / Math.max(1, n - 1);
    const y = top + t * (bottom - top);
    const x = side * (span - .32 * t);
    p.plume('wing-' + side + '-fan-' + i, root, [x * .76, y + .14, root[2] - .12],
      [x, y, root[2] - .44], .166, tint, i % 2 ? p.accent : pearl);
  });
}

function whirl(p, id, y, h, radius, tint, turns = 1.25, phase = 0) {
  const rows = [];
  repeat(17, i => {
    const t = i / 16, a = phase + 2 * PI * t * turns;
    const r = radius * (.66 + t * .34);
    rows.push([r * cos(a), y + h * t, r * sin(a), .017 + .093 * sin(PI * t), .027]);
  });
  p.curve(id, tint, rows, snow, up, 6);
}

function shell(p) {
  const { shape, body, accent, oval, curve, twig, plume } = p;
  const raccoon = shape === 'ringtail', stone = shape === 'stone', spike = shape === 'spikes';
  const carapace = raccoon ? '#537448' : body;
  oval('carapace', carapace, [0,1.44,-.27], [1.035,1.052,.596], 2);
  oval('plastron', pearl, [0,1.229,.042], [.824,.802,.564]);
  p.ring('shell-edging','accent',[0,1.444,-.17],.981,front,.083,accent);
  repeat(10, (i, a) => {
    const x=.86*cos(a), y=1.44+.88*sin(a);
    oval('scute-'+i, i%2 ? carapace : accent, [x,y,-.379],[.181,.175,.245],0);
    if(spike || stone) crystal(p,'spire-'+i,[x,y,-.356],[x*1.48,1.44+1.32*sin(a),-.666],stone?.255:.141);
    else if(!raccoon && i<6) plume('moss-'+i,[x,y,-.352],[x+.175,y+.33,-.538],[x+.069,y+.567,-.427],.114,'#549989',jade);
  });
  repeat(4,i=>curve('belly-'+i,'#ae805e',[[-.527,.762+.242*i,.379,.014],[0,.712+i*.242,.596,.027],[.527,.762+i*.242,.379,.015]]));
  oval('skull',body,[0,1.973,.599],[.559,.504,.494],2);
  oval('beak',pearl,[0,1.802,.991],[.393,.247,.257]);
  for(const s of sides) {
    if(raccoon) {
      oval('mask-'+s,ink,[s*.317,2.053,.925],[.255,.162,.09]);
      crystal(p,'ear-'+s,[s*.385,2.216,.499],[s*.512,2.679,.547],.203,body);
    }
    const wrist = [s*1.129,raccoon ? 1.803 : spike ? 1.293 : .868,.429];
    curve('forelimb-'+s,body,[[s*.589,1.436,.11,.203],[s*.931,1.369,.23,.26],[...wrist,.126]],accent);
    oval('palm-'+s,body,wrist,[.224,.197,.243]);
    oval('foot-'+s,body,[s*.577,.411,.059],[.319,.268,.419]);
    repeat(3,i=>twig('toe-'+s+'-'+i,pearl,[s*.577+.123*(i-1),.341,.371],
      [s*.577+.161*(i-1),.231,.599],.062,.019));
  }
  p.eyes(.293,2.064,1.005,.124,spike?ember:gold);
  p.grin(.262,1.787,1.214,spike ? -.068:.076);
  if(raccoon) {
    oval('nose',ink,[0,1.924,1.204],[.12,.071,.058]);
    repeat(7,i=>oval('tail-'+i,i%2?ink:body,[.21+sin(i*.367)*.992,.81+i*.17,-.681-.069*i],[.222,.222,.241],0));
  } else if(!spike && !stone) {
    p.box('shrine','body',[0,2.504,-.34],[.706,.339,.439],front,'#b46845');
    p.plate('shrine-roof',sea,[0,2.61,-.636],[[-.554,0],[0,.337],[.554,0]],1,.595);
    p.box('gate','dark',[0,2.49,-.104],[.175,.242,.067],front,ink);
  }
}

function beast(p) {
  const { shape,feature,body,accent,oval,curve,twig,plume }=p;
  const horned = ['bull','bovine'].includes(shape), canine = ['wolf','dog'].includes(shape);
  const reptile = shape==='lizard', feline = shape==='saber';
  const y=canine?2.176:reptile?1.833:1.955;
  const w=horned?.761:canine?.53:.657;
  curve('barrel',body,[[0,1.196,-.943,.327],[0,1.366,-.517,w*.86,.52],[0,1.397,.192,w,.68],[0,y-.31,.468,w*.73,.47]],pearl);
  oval('head',body,[0,y,.567],[w*.84,.463,.465],2);
  oval('muzzle',pearl,[0,y-.147,.933],[canine?.244:.329,.195,.305]);
  oval('nose',ink,[0,y-.081,1.19],[horned?.22:.133,.077,.085],0);
  for(const s of sides) {
    for(const f of [-1,1]) {
      const stride = s*f*(canine?.227:.129), x=s*w*.714, z=f*.533+stride;
      const key = (f===1?'fore':'hind')+s;
      curve(key+'-leg',body,[[x,1.378,f*.423,.201],[x*1.25,.911,z+.179,.229],
        [x*1.32,.56,z-.115,.142],[x*1.35,.266,z,.118]],accent);
      oval(key+'-paw',horned?ink:body,[x*1.35,.243,z+.061],[.211,.148,.247],1);
      if(!horned) repeat(3,i=>twig(key+'-nail-'+i,pearl,[x*1.35+(i-1)*.103,.229,z+.207],
        [x*1.35+(i-1)*.123,.163,z+.381],.054,.008));
    }
    if(horned) curve('horn-'+s,pearl,[[s*.393,y+.176,.497,.176],[s*.923,y+.259,.579,.134],
      [s*(shape==='bull'?1.299:.868),y+(shape==='bull'?.887:.784),.619,.019]],gold);
    else if(!reptile) plume('ear-'+s,[s*.207,y+.288,.633],[s*.394,y+.469,.551],
      [s*.399,y+(canine?.849:.626),.428],.171,body,accent);
    if(feline) {
      twig('fang-'+s,pearl,[s*.269,y-.176,1.135],[s*.232,y-.651,1.211],.088,.009);
      repeat(4,i=>plume('stripe-'+s+'-'+i,[s*.124,y+.34,.582-i*.292],[s*.418,y+.206,.519-i*.267],
        [s*.612,y-.094,.444-i*.238],.093,ink,sea));
    }
    if(feature==='plumes')plumeFan(p,s,4,[s*.338,1.766,.316],1.491,2.554,1.414);
    if(feature==='visor') {
      p.box('visor-'+s,'dark',[s*.207,y+.031,.974],[.402,.234,.119],[0,0,s*.188],ink);
      p.box('sensor-'+s,'eye',[s*.207,y+.031,1.041],[.284,.049,.043],[0,0,s*.188],ember);
    }
  }
  if(feature!=='visor') p.eyes(.246,y+.037,.966,.109,feline?ember:gold);
  if(['cluster','glacier','crest'].includes(feature)) repeat(6,i=>{
    const side=i%2?1:-1;
    crystal(p,'shard-'+i,[side*.19,1.681,.05-.149*i],[side*(reptile?.517:.794),2.896-.143*i,-.096-.18*i],
      reptile?.127:.191);
  });
  if(feature==='shield') halo(p,'crest',[0,1.21,.892],.248,6);
  curve('curl',body,[[0,1.184,-.756,.178],[.51,.989,-1.041,.168],[1.026,1.318,-1.108,.163],
    [1.203,1.813,-.943,canine?.223:.116],[1.131,2.117,-.766,.031]],accent,up);
}

function swimmer(p) {
  const {shape,feature,body,accent,curve,twig,oval,plume}=p;
  const whale=shape==='whale', horned=shape==='drake', bite=['jaws','gulper'].includes(shape);
  const y=whale?1.68:horned?2.72:2.39;
  const w=whale?.949:bite?.727:.513;
  p.sculpt('coil',[[-1.147,.691,-.358,.029],[-.554,.412,.592,.174],[.872,.529,.298,.285],
    [.709,.899,-.589,.278],[-.318,1.182,-.508,.381],[-.529,y-.328,-.16,.313],[0,y,.221,w*.744]],
    body,{ventral:pearl,tip:accent,axis:[0,0,1],radial:12,steps:24});
  oval('head',body,[0,y,.433],[w,w*.812,.645],2);
  for(const s of sides){
    plume('fin-'+s,[s*w*.611,y,.216],[s*(w+.284),y+.116,.099],[s*1.494,y+(whale?-.61:.55),-.189],.238,body,accent);
    if(horned)curve('horn-'+s,pearl,[[s*.192,y+.281,.448,.126],[s*.427,y+.665,.29,.118],[s*.747,y+.729,-.059,.011]],gold);
    if(feature==='limbs')curve('limb-'+s,body,[[s*.261,y-.268,.114,.19],[s*.908,y-.777,.379,.163],
      [s*1.131,y-.433,.703,.231]],accent);
    if(feature==='hood')plume('hood-'+s,[0,1.29,-.331],[s*.636,2.063,-.243],[s*.516,2.712,-.161],.434,accent,body);
    if(whale)plume('tail-'+s,[-1.1,.68,-.358],[-1.185,.84,-.361+s*.304],[-1.432,1.218,-.357+s*.689],.216,body,accent);
    if(feature==='jagged')repeat(4,i=>crystal(p,'quill-'+s+'-'+i,[s*.393,1.63+i*.207,-.089],
      [s*(.817+.154*i),1.81+i*.256,-.33],.112));
  }
  p.eyes(w*.441,y+w*.316,.947,.135);
  if(bite) {
    oval('maw',ink,[0,y-.197,1.001],[w*.82,.381,.137]);
    for(const s of sides)repeat(7,i=>{
      const x=(i-3)*.131, h=.213*(1-(x*x));
      twig('fang-'+s+'-'+i,pearl,[x,y-.191+s*h,1.08],[x,y-.191+s*h*.341,1.208],.055,.009);
    });
  } else if(shape==='siphon') {
    curve('tube',body,[[0,y,.754,.244],[0,y-.304,1.079,.138],[0,y-.61,1.206,.266]],pearl);
    oval('opening',ink,[0,y-.629,1.27],[.214,.111,.145]);
    repeat(6,i=>crystal(p,'rib-'+i,[(i-3)*.193,.46,.551],[(i-3)*.203,.853,.673],.058,pearl));
  } else p.grin(w*.52,y-.147,1.048);
  if(whale)repeat(5,i=>plume('spray-'+i,[0,2.327,.445],[(i-2)*.133,2.884,.396],
    [(i-2)*.258,3.073-.115*Math.abs(i-2),.221],.111,azure,snow));
  if(shape==='lure') {
    p.bead('lure',gold,[-1.148,.707,-.343],.217,'eye');
    halo(p,'lure-field',[-1.148,.707,-.343],.283,5);
  }
  if(feature==='clock')halo(p,'five-turns',[0,y+.912,.15],.434,5,gold);
  if(feature==='bulb') {
    curve('stalk',accent,[[0,y+.448,.494,.064],[0,y+.927,.768,.053],[0,y+.812,1.169,.04]]);
    p.bead('lamp',gold,[0,y+.807,1.172],.117,'eye');
  }
  if(feature==='mirror')halo(p,'ritual',[0,y+.093,-.473],.906,8);
  if(feature==='mist')whirl(p,'miasma',.647,2.373,1.147,accent,1.7);
}

function pool(p) {
  const {shape,feature,body,accent,oval,curve,bead,twig}=p;
  const newt=shape==='newt', toad=shape==='toad', frog=shape==='frog';
  const w=newt?.488:toad?.781:.623, h=newt?2.237:1.961;
  oval('body',body,[0,1.203,0],[w,.88,.536],2);
  oval('throat',pearl,[0,1.248,.236],[w*.83,.693,.393]);
  oval('head',body,[0,h,.159],[w+.181,.531,.605],2);
  oval('muzzle',accent,[0,h-.136,.48],[w,.238,.354]);
  for(const s of sides) {
    oval('eyelid-'+s,body,[s*w*.686,h+.239,.406],[.238,.305,.237]);
    bead('nostril-'+s,ink,[s*.105,h-.059,.797],.027);
    oval('thigh-'+s,body,[s*w,.786,-.082],[.372,.545,.494]);
    curve('ankle-'+s,accent,[[s*w,.863,-.214,.196],[s*(w+.268),.372,.094,.133],[s*w,.286,.45,.12]],body);
    const handY=feature==='frill' ? 1.583+s*.506 : feature==='tadpoles' ? 1.75 : .936;
    curve('forelimb-'+s,body,[[s*.43,1.451,.217,.175],[s*.801,1.465,.247,.161],[s*.94,handY,.731,.087]],accent);
    if(feature==='whips') {
      curve('whip-'+s,accent,[[s*.94,handY,.731,.094],[s*1.277,1.54,.87,.073],[s*1.163,2.426,.762,.051],[s*1.451,2.947,.348,.01]],pearl);
    }
    repeat(3,i=>{
      const d=(i-1)*.164;
      twig('finger-'+s+'-'+i,accent,[s*.94,handY,.731],[s*(.94+d),handY-.104,.979],.057,.027);
      bead('pad-'+s+'-'+i,accent,[s*(.94+d),handY-.104,.979],.055);
      twig('toe-'+s+'-'+i,body,[s*w,.294,.388],[s*(w+d),.173,.842-d],.094,.036);
      if(toad)bead('wart-'+s+'-'+i,accent,[s*(w+.352),.583+.154*i,-.023],.081);
    });
    if(feature==='tails')curve('tail-'+s,body,[[s*.092,.693,-.143,.256],[s*.918,.562,-.692,.189],[s*1.264,1.325,-.826,.139],[s*.962,2.344,-.727,.084],[s*1.42,2.985,-.712,.016]],accent);
    if(feature==='frill')plumeFan(p,s,5,[s*.525,h,.12],1.358,2.984,1.612);
    if(feature==='stars')halo(p,'star-'+s,[s*1.014,h+s*.229,-.238],.292,5);
    if(feature==='tadpoles') {
      bead('fry-'+s,body,[s*1.066,2.113,.442],.206);
      bead('fry-eye-'+s,ink,[s*.986,2.169,.591],.05);
      curve('fry-tail-'+s,accent,[[s*1.171,2.125,.378,.122],[s*1.289,2.34,.225,.063],[s*1.099,2.702,.133,.008]]);
    }
  }
  p.eyes(w*.686,h+.283,.59,.19,toad?ember:gold);
  p.grin(w*.743,h-.161,.808,.079);
  if(!frog&&!toad&&!newt) {
    oval('shell',sea,[0,1.358,-.485],[.903,1.067,.435]);
    oval('dish',jade,[0,h+.501,.109],[.475,.081,.428]);
    p.ring('rim','accent',[0,h+.527,.109],.435,flat,.05,gold);
  }
  if(feature==='smog')whirl(p,'fumes',.527,2.073,1.338,accent,1.65);
  if(feature==='crown')crown(p,h+.491,.057,6,.562,.341);
  if(feature==='hat') {
    oval('brim',gold,[0,h+.519,.114],[1.098,.089,.852]);
    twig('cap',pearl,[0,h+.511,.106],[0,h+1.062,.112],1.087,.058);
  }
}

function bell(p) {
  const {shape,feature,body,accent,curve,oval,bead}=p;
  const shell=shape==='shell',jelly=shape==='jelly',squid=shape==='squid';
  const w=jelly?1.029:squid?.55:.759;
  const h=feature==='dark'?1.687:squid?2.14:1.976;
  if(shell) {
    oval('mantle',body,[0,h,-.152],[.971,1.017,.526],2);
    const spiral=[];
    repeat(24,i=>{
      const t=i/23, a=PI*(t*3.47-.43), r=.985-.867*t;
      spiral.push([r*cos(a),h+r*sin(a),.214+t*.228,.214-.147*t]);
    });
    curve('spiral',accent,spiral,pearl,up);
  } else {
    curve('mantle',body,[[0,h-.45,0,w*.71],[0,h-.192,0,w],[0,h+.317,-.086,w*.831],[0,h+(squid?1.119:.624),-.298,squid?.022:w*.256]],accent);
    p.ring('brim','accent',[0,h-.215,0],w*.981,flat,.062,accent);
  }
  const count=squid?10:jelly?12:8;
  repeat(count,(i,a)=>{
    const x=cos(a),z=sin(a),span=1.179+.143*sin(3*a),lift=.256+.493*(i%2);
    curve('tentacle-'+i,body,[[w*x*.472,h-.187,w*z*.472,.14],
      [w*x*.777,h-.722,w*z*.783,.127],[x*span,lift,z*span,.063],
      [1.328*x+.129*z,lift+.22,1.336*z-.139*x,.016]],accent,up,7);
    if(!jelly)bead('sucker-'+i,pearl,[x*(span-.129),lift+.038,z*(span-.129)],.073);
  });
  const z=shell?.57:w*.79;
  oval('face',feature==='bone'?pearl:body,[0,h-.253,z],[.494,.428,.27]);
  p.eyes(.207,h-.197,z+.204,.122,feature==='dark'?ember:gold);
  p.grin(.176,h-.365,z+.248);
  if(feature==='children') {
    for(const s of sides) {
      oval('medusa-'+s,accent,[s*1.128,h+.613,.146],[.303,.215,.286]);
      repeat(4,i=>p.twig('fry-'+s+'-'+i,body,[s*1.128+.104*(i-1.5),h+.569,.147],[s*1.146+.151*(i-1.5),h+.247,.219],.041,.014));
    }
  }
  if(feature==='orbs')repeat(3,i=>bead('pearl-'+i,accent,[(i-1)*.892,h+1.018+.409*sin(i*PI*.5),0],.186,'eye'));
  if(feature==='helm')crown(p,h+.893,0,4,.529,.446);
  if(feature==='wizard') {
    oval('visor',ink,[0,h+.377,0],[1,.095,.771]);
    curve('hood',ink,[[0,h+.38,0,.574],[0,h+.806,0,.389],[-.238,h+1.086,-.113,.245],[-.767,h+1.297,.113,.025]],accent);
  }
  if(feature==='moon')halo(p,'luna',[.451,h+.487,-.516],.831,7,gold);
  if(feature==='storm')whirl(p,'spout',.475,2.305,1.332,accent,2.1);
  if(feature==='canopy')repeat(8,(i,a)=>p.plume('canopy-'+i,[0,h+.562,-.173],[.962*cos(a),h+.432,.964*sin(a)],[1.239*cos(a),h-.344,1.239*sin(a)],.283,body,accent));
  if(feature==='bone')for(const s of sides) {
    crystal(p,'horn-'+s,[s*.39,h+.235,.129],[s*.969,h+1.057,.044],.203,pearl);
    p.twig('tusk-'+s,pearl,[s*.235,h-.436,z+.17],[s*.183,h-.786,z+.212],.082,.015);
  }
}

function fossil(p) {
  const {shape,feature,body,accent,curve,oval,bead,twig}=p;
  const crab=shape==='crab',ray=shape==='ray',louse=shape==='louse',prawn=shape==='prawn';
  const h=crab?1.366:ray?2.047:2.17,w=crab||ray?.946:louse?.746:.478;
  oval('cephalon',body,[0,h,.292],[w,crab?.535:.653,.586],2);
  const segments=crab?3:louse?6:8;
  repeat(segments,i=>{
    const f=i/segments, x=(ray?.422:prawn?.765:.314)*sin(f*3.59);
    const y=h-.296-f*(h-.632),z=.113-f*.995,r=w*(.884-f*.463);
    oval('tergite-'+i,i%3===1?accent:body,[x,y,z],[r,.289,r*.711],0);
    for(const s of sides) {
      if(ray||feature==='fins'||feature==='coin')p.plume('fin-'+i+'-'+s,[x,y,z],[x+s*r,y+.092,z-.144],[x+s*(r+.396),y-.132,z-.271],.169,body,accent);
      else {
        const joint=[x+s*(r+.229),y+.116,z+.143];
        twig('leg-'+i+'-'+s,body,[x,y,z],joint,.092,.063);
        twig('tip-'+i+'-'+s,accent,joint,[x+s*(r+.347),y-.241,z+.287],.066,.014);
      }
    }
  });
  for(const s of sides) {
    curve('feeler-'+s,accent,[[s*w*.492,h+.238,.705,.061],[s*.735,h+.833,.41,.035],[s*1.25,h+.982,-.396,.012]]);
    if(crab||shape==='cray'||feature==='rake'||feature==='fins') {
      const cy=h+(crab?.622:-.274),cx=1.077;
      curve('claw-arm-'+s,body,[[s*w*.56,h-.165,.394,.174],[s*.962,h-.407,.549,.133],[s*cx,cy,.784,.168]]);
      oval('pincer-'+s,body,[s*cx,cy,.788],[.29,.349,.299]);
      repeat(feature==='rake'?5:2,i=>{
        const d=feature==='rake'?.094*(i-2):.216*(2*i-1);
        curve('pincer-finger-'+i+'-'+s,body,[[s*(cx+d*.629),cy+.147,.808,.099],[s*(cx+d),cy+.434,.888,.081],[s*(cx+d*.396),cy+.727,.949,.01]],accent);
      });
    }
  }
  const eyes=feature==='snout'?5:2;
  repeat(eyes,i=>{
    const x=(i/(eyes-1)-.5)*w*1.206;
    const y=h+(crab?.53:.27)-.117*x*x;
    twig('eye-stalk-'+i,accent,[x*.764,h,.536],[x,y,.825],.073,.087);
    bead('eye-'+i,ink,[x,y,.876],eyes===5?.095:.157);
    bead('iris-'+i,gold,[x,y+.025,eyes===5?.948:1.007],.057,'eye');
  });
  p.grin(.172,h-.148,.854);
  if(feature==='snout')curve('proboscis',accent,[[0,h-.198,.708,.125],[-.403,h-.619,1.092,.087],[-.172,h-1.144,1.166,.061],[.405,h-1.21,.932,.138]]);
  if(feature==='moon'||feature==='sun')halo(p,'celestial',[feature==='moon'?-.394:0,h+.462,-.679],.807,feature==='moon'?5:14);
  if(feature==='coin') {
    twig('medal',gold,[-.76,1.521,.751],[-.76,1.521,.906],.541);
    halo(p,'seal',[-.76,1.521,.921],.352,6,pearl);
  }
  if(feature==='mantle')repeat(5,i=>crystal(p,'telson-'+i,[(i-2)*.318,h+.292,.27],[(i-2)*.62,h+.97-.067*(i-2)**2,-.273],.242));
  if(feature==='tail')for(const s of sides)plumeFan(p,s,3,[0,.318,-.846],.951,1.043,.252);
}


function wake(p) {
  for(const s of sides) {
    p.curve('spray-'+s,sea,[[0,.443,1.161,.163],[.819*s,.598,.533,.268],[1.098*s,.469,-.228,.191],[s*1.41,.84,-1.168,.021]],snow,up);
    repeat(4,i=>p.bead('foam-'+s+'-'+i,azure,[s*(.771+.156*i),.851+.093*sin(i*2),.521-.425*i],.083-.012*i));
  }
}

function harbor(p) {
  const {shape,feature,body,accent,box,oval,twig,ring,curve}=p;
  const suit=shape==='suit',washer=feature==='cloud',ark=shape==='ark',ship=shape==='ship';
  wake(p);
  if(shape==='appliance'||suit) {
    const y=suit?1.649:1.393;
    if(suit) {
      oval('helmet',body,[0,2.127,0],[.703,.699,.612],2);
      oval('torso',accent,[0,1.201,-.15],[.559,.741,.474]);
      for(const s of sides) {
        twig('leg-'+s,body,[s*.298,.948,0],[s*.414,.392,.324],.186,.155);
        oval('shoe-'+s,ink,[s*.398,.337,.448],[.282,.192,.443]);
        twig('tanks-'+s,ink,[.268*s,.686,-.66],[.268*s,2.064,-.674],.254);
      }
      oval('lamp',pearl,[0,2.711,.251],[.202,.24,.247]);
    } else {
      box('case','body',[0,1.454,0],[1.605,1.692,1.124],front,body);
      box('controls','accent',[0,2.134,.531],[1.603,.324,.178],front,accent);
      repeat(4,i=>twig('knob-'+i,ink,[.329*(i-1.5),2.141,.544],[.329*(i-1.5),2.141,.752],.085));
      if(washer)repeat(7,i=>oval('suds-'+i,snow,[.278*(i-3),2.403+.372*cos(i-3),-.136],[.363,.279,.36],0));
      else {
        twig('vent',ink,[.413,2.186,-.228],[.413,2.591,-.228],.146,.212);
        whirl(p,'steam',2.59,.861,.488,snow,1.526);
      }
    }
    const pane=suit?2.104:y;
    oval('window',washer?sea:ink,[0,pane,.52],[.524,.521,.164]);
    ring('rim','accent',[0,pane,.594],.526,front,.064,suit?gold:pearl);
    p.eyes(.199,pane+.045,.686,.114,accent);
    for(const s of sides) {
      const cy=1.5+s*.563;
      curve('hose-'+s,ink,[[s*.358,1.694,0,.148],[s*1.044,1.56,0,.12],[s*1.232,cy,.531,.119]],body);
      oval('mitt-'+s,body,[s*1.214,cy,.532],[.235,.218,.2]);
    }
    return;
  }
  curve('keel',body,[[0,1.475,-1.175,.424,.296],[0,1.115,-.397,.801,.609],[0,1.116,.591,.713,.52],[0,1.485,1.373,.062,.197]],accent);
  oval('deck',accent,[0,1.563,-.017],[.796,.176,1.235]);
  if(ship) {
    twig('mast',gold,[0,1.12,-.381],[0,3.257,-.381],.093,.043);
    repeat(3,i=>{
      const w=1.049-i*.244;
      box('yard-'+i,'accent',[0,2.272+i*.44,-.392],[2.25*w,.092,.102],front,pearl);
      p.plate('sail-'+i,body,[0,2.229+i*.44,-.38],[[-w,0],[-w*.797,-.413],[0,-.309],[w*.797,-.413],[w,0]],1,.09);
    });
    oval('skull',pearl,[0,1.609,1.127],[.339,.381,.237]);
    for(const s of sides)oval('socket-'+s,ink,[s*.131,1.68,1.309],[.101,.129,.067],0);
  } else {
    oval('bridge',body,[0,1.866,-.364],[.489,.484,.668]);
    oval('glass',ink,[0,1.922,.141],[.42,.258,.225]);
    p.eyes(.172,1.931,.328,.088,accent);
    if(feature==='dome')halo(p,'orbit',[0,2.076,-.817],1.091,9);
    if(feature==='wheels')crown(p,2.257,-.324,6,.698,.336);
  }
  for(const s of sides) {
    if(ark) {
      const high=feature==='fins'?2.907:feature==='claws'?2.361:1.979;
      plumeFan(p,s,4,[s*.493,1.397,-.094],1.492,high,1.226,body);
      crystal(p,'prow-'+s,[s*.632,1.405,-.429],[s*1.185,high-.889,1.247],.283);
      if(feature==='claws')curve('claw-'+s,body,[[s*.509,1.61,.297,.226],[s*1.093,1.739,.404,.209],[s*1.291,2.436,.108,.103],[s*.759,3.217,-.129,.017]],accent);
    } else {
      const tracks=feature==='tracks';
      if(tracks)box('tread-'+s,'dark',[s*.98,.968,-.003],[.496,.653,2.014],front,ink);
      repeat(tracks?3:1,i=>{
        const z=tracks?.658*(i-1):0,r=tracks?.274:.743;
        twig('wheel-'+s+'-'+i,body,[s*.768,.991,z],[s*1.244,.991,z],r);
        twig('hub-'+s+'-'+i,accent,[s*1.231,.991,z],[s*1.366,.991,z],r*.532,r*.392);
      });
      if(ship)repeat(4,i=>p.bead('port-'+i+'-'+s,gold,[s*.782,1.326,.372*i-.631],.083));
      else if(tracks)crystal(p,'aerial-'+s,[s*.341,1.907,-.396],[s*.763,2.961,-.817],.131);
      else plumeFan(p,s,4,[s*.81,1.217,-.202],1.443,2.679,1.51);
    }
  }
}

function fleet(p) {
  const {shape,feature,accent,body,oval,twig,box,curve}=p;
  const bare=shape==='rice'||shape==='crimson',row=feature==='runway';
  const base=bare?body:pearl;
  wake(p);
  oval('rice-ball',base,[0,.966,0],[.856,.695,1.219],2);
  if(!bare) {
    oval('nori','#163f45',[0,1.004,0],[.892,.524,1.238]);
    box('trim','accent',[0,1.306,0],[1.682,.099,1.769],front,gold);
  }
  repeat(15,(i,a)=>oval('grain-'+i,base,[.763*cos(a),bare?1.233:1.427,1.012*sin(a)],[.149,.122,.201],0));
  if(shape==='roe')repeat(16,(i,a)=>{
    const r=i<8?.521:.243,b=2*a+.163;
    p.bead('roe-'+i,i%3?body:accent,[r*cos(b),i<8?1.61:1.822,r*1.576*sin(b)],.226);
  });
  if(shape==='fry')repeat(7,i=>{
    const x=(i-3)*.204;
    curve('whitebait-'+i,body,[[x,1.605,.762,.049],[x,1.613,.574,.108],[x,1.57,-.289,.071],[x,1.822,-.934,.013]],snow);
    p.bead('eye-'+i,ink,[x,1.658,.631],.038);
  });
  if(shape==='urchin')repeat(14,(i,a)=>crystal(p,'spine-'+i,[.506*cos(a),1.33,.719*sin(a)],[1.017*cos(a),1.837+.194*sin(5*a),1.061*sin(a)],.222,i%2?body:accent));
  if(feature==='tower'||feature==='deck'||row) {
    box('platform','body',[0,1.881,0],row?[1.856,.131,2.307]:[1.283,.126,1.587],front,ink);
    if(row)repeat(5,i=>box('line-'+i,'accent',[0,1.948,.393*(i-2)],[.084,.013,.231],front,snow));
    const x=row?.692:0;
    repeat(feature==='tower'?4:2,i=>box('cabin-'+i,'body',[x,2.044+i*.25,-.425],[.55-.08*i,.219,.688-.103*i],front,i%2?accent:body));
    twig('mast',gold,[x,2.351,-.473],[x,feature==='tower'?3.411:2.913,-.473],.046);
    for(const s of sides)crystal(p,'prow-'+s,[s*.721,.869,.339],[s*1.154,1.78,1.166],.202);
  } else {
    const masts=feature==='twin'?[-.41,.41]:[0];
    masts.forEach(x=>{
      twig('mast-'+x,ink,[x,1.306,-.315],[x,3.121,-.315],.059,.028);
      if(feature==='kite')p.plate('kite',body,[0,2.539,-.264],[[0,.736],[.67,.147],[0,-.569],[-.67,.147]]);
      else if(feature==='canopy') {
        oval('parasol',body,[0,2.651,-.325],[1.169,.336,.815]);
        crown(p,2.901,-.325,7,.457,.328);
      } else if(feature==='flag')p.plate('flag',accent,[0,2.656,-.268],[[0,.411],[1.062,.279],[.749,.038],[1.048,-.257],[0,-.18]]);
      else {
        const w=x?.314:.781;
        curve('sail-'+x,accent,[[x,1.77,-.289,w,.065],[x,2.373,.021,w*.941,.089],[x,3.017,-.289,w*.628,.046]],snow);
      }
    });
    for(const s of sides)twig('oar-'+s,ink,[s*.565,1.396,.118],[s*1.447,.571,.594],.037,.101);
  }
}


// The torso is shared at the shoulders. The hand sockets below follow the
// selected gesture, so a held object moves together with its owner's arm.
function companion(p,s,h,colour=p.body) {
  const x=s*1.012;
  p.curve('escort-'+s,colour,[[x,.292,-.443,.403],[x,h*.611,-.458,.222],[x,h-.297,-.473,.293]],p.accent);
  p.oval('hood-'+s,colour,[x,h,-.446],[.323,.357,.319]);
  p.oval('visor-'+s,ink,[x,h,-.168],[.245,.126,.085],0);
  for(const d of sides)p.bead('spark-'+s+'-'+d,p.accent,[x+d*.089,h,-.091],.042,'eye');
}

function guard(p,x,y,z) {
  p.plate('buckler',p.accent,[x,y,z],[[-.432,.328],[0,.552],[.432,.328],[.382,-.245],[0,-.654],[-.382,-.245]],1,.141);
  p.plate('crest',p.body,[x,y,z+.141],[[-.331,.273],[0,.417],[.331,.273],[.274,-.173],[0,-.508],[-.274,-.173]],1,.042);
  crystal(p,'seal',[x,y-.297,z+.184],[x,y+.299,z+.26],.149,gold);
}

function knight(p) {
  const {shape,feature,body,accent,oval,twig,curve,bead}=p;
  const shark=shape==='shark',gills=shape==='gills',crouch=feature==='crouch';
  const low=crouch||feature==='lunge', strike=feature==='strike',cross=feature==='cross',salute=feature==='salute';
  const y=low?1.272:1.55,h=y+.866;
  curve('corselet',body,[[0,y-.533,-.008,.364,.26],[0,y-.176,0,.329,.28],[0,y+.281,.047,.547,.363],[0,y+.477,.034,.272,.219]],accent);
  p.ring('belt','accent',[0,y-.334,.009],.349,flat,.067,gold);
  crystal(p,'emblem',[0,y-.082,.316],[0,y+.405,.477],.139);
  oval('helm',body,[0,h,.074],[.403,.469,.404],2);
  oval('visor',ink,[0,h-.05,.332],[.36,.174,.198]);
  p.eyes(.16,h-.033,.486,.086,accent);
  if(shark) {
    curve('dorsal',body,[[0,h+.164,-.072,.166,.279],[0,h+.591,-.168,.101,.243],[0,h+.934,-.541,.012,.034]],accent);
    oval('jaw',pearl,[0,h-.261,.312],[.31,.152,.246]);
    repeat(5,i=>twig('fang-'+i,snow,[(i-2)*.103,h-.259,.489],[(i-2)*.114,h-.104,.511],.053,.009));
  } else if(shape==='veil') {
    oval('scarf',accent,[0,h-.271,.176],[.435,.193,.431]);
    curve('ribbon',accent,[[.146,h-.312,-.106,.151,.078],[-.612,h-.187,-.427,.173,.064],[-1.171,h+.286,-.496,.153,.064],[-1.466,h+.159,-.546,.014,.032]],snow,up);
  } else if(shape==='crest') {
    repeat(5,i=>p.plume('comb-'+i,[0,h+.214,0],[0,h+.58,-.161*i],[.042,h+.846-.147*i,-.229*i],.142,accent,ember));
  } else if(shape==='glacier')crown(p,h+.347,.051,5,.659,.32,snow);
  else if(shape==='quartz')halo(p,'amethyst',[0,h,-.511],.689,6);
  else if(!gills)crystal(p,'circlet',[0,h+.108,.418],[0,h+.855,.184],.271);
  for(const s of sides) {
    const fore=low?s===1:s<0,ankle=[s*(low?.754:.427),.306,fore?.552:-.449];
    const knee=[s*(low?.655:.392),low?.589:.747,fore?.49:-.133];
    curve('leg-'+s,ink,[[s*.212,y-.389,0,.224],[...knee,.167],[...ankle,.149]],body);
    twig('greave-'+s,body,ankle,knee,.169,.217);
    oval('sabaton-'+s,body,[ankle[0],.243,ankle[2]+.129],[.226,.143,.345]);
    if(gills)plumeFan(p,s,4,[s*.311,h,.01],1.061,h+.57,h-.33);
    else crystal(p,'temple-'+s,[s*.302,h-.109,.072],[s*.616,h+.472,-.331],.144);
    const arm=[s*.501,y+.281,.071];
    const x=cross?-s*.167:salute&&s>0?-.239:feature==='guard'?s*.693:s*.992;
    const hy=y+(cross?.191:salute&&s>0?.317:feature==='lunge'?.119*s:strike?.487*s:feature==='guard'?.067:-.066);
    const hz=cross?.727+s*.124:low&&s>0?.984:.582;
    const hand=[x,hy,hz],elbow=[s*.772,y-.084,.183];
    twig('upper-arm-'+s,ink,arm,elbow,.179,.146);
    twig('gauntlet-'+s,body,elbow,hand,.209,.132);
    bead('hand-'+s,accent,hand,.153);
    oval('pauldron-'+s,body,arm,[.342,.282,.346]);
    crystal(p,'spaulding-'+s,arm,[s*(shark?1.026:.833),y+(shark?.802:.575),-.148],.191);
    if(feature==='guard'&&s<0)guard(p,x,hy,hz+.087);
    if(feature==='claws'||strike)repeat(3,i=>crystal(p,'talon-'+s+'-'+i,hand,[x+s*(.131+i*.123),hy+.237*i,hz+.614],.109));
    if(feature==='cross'||(feature==='lunge'&&s>0)||feature==='crouch') {
      crystal(p,'flare-'+s,hand,[x+s*(cross?1.128:.357),hy+(low?s*1.047:.981),hz+.18],.139,snow);
    }
    if(feature==='escort')companion(p,s,1.34);
  }
  if(feature==='lance'||feature==='crescent') {
    twig('staff',accent,[.845,.221,.58],[1.139,2.739,.58],.048);
    if(feature==='crescent')curve('crescent',gold,[[1.402,2.411,.582,.023],[1.093,2.649,.582,.143],[.481,3.019,.52,.139],[-.366,3.087,.442,.008]],accent,up);
    else crystal(p,'staff-finial',[1.109,2.476,.581],[1.201,3.536,.591],.147,snow);
  }
  if(feature==='net') {
    p.ring('net-rim','accent',[-.981,1.352,.785],.537,front,.046,gold);
    repeat(5,i=>{
      const a=.167*(i-2),b=Math.sqrt(.2916-a*a);
      twig('mesh-x-'+i,pearl,[-.981+a,1.352-b,.785],[-.981+a,1.352+b,.785],.016);
      twig('mesh-y-'+i,pearl,[-.981-b,1.352+a,.788],[-.981+b,1.352+a,.788],.016);
    });
  }
}

function ornament(p,[x,y,z]) {
  const {feature,accent,body,bead,twig}=p;
  const cy=y+.496,pt=[x,cy,z];
  switch(feature) {
    case 'mirror':
      p.oval('mirror',azure,pt,[.433,.448,.097]);
      halo(p,'frame',pt,.437,6,gold);
      break;
    case 'tablet':
      p.box('tablet','accent',pt,[.664,.816,.128],front,pearl);
      repeat(4,i=>p.box('glyph-'+i,'body',[x,cy+.214-.137*i,z+.071],[.392-.043*i,.057,.032],front,body));
      break;
    case 'current':
    case 'wave':
      whirl(p,'current',.372,feature==='wave'?2.423:1.702,1.342,accent,1.47);
      if(feature==='wave')crown(p,2.122,.023,7,.448,.56,snow);
      break;
    case 'planets':
      halo(p,'orbit',pt,.435,3);
      repeat(3,(i,a)=>bead('planet-'+i,i%2?gold:azure,[x+.379*cos(a),cy+.379*sin(a),z+.12],.112));
      break;
    case 'star':
    case 'wheel': {
      const n=feature==='wheel'?8:5;
      halo(p,'spokes',pt,.414,n,gold);
      repeat(n,(i,a)=>twig('spoke-'+i,accent,pt,[x+.405*cos(a),cy+.405*sin(a),z],.052,.029));
      bead('hub',gold,pt,.12);
      break;
    }
    case 'staff':
    case 'fork':
      twig('staff-shaft',gold,[x,.286,z],[x,2.574,z],.05);
      if(feature==='fork') {
        repeat(3,i=>p.curve('staff-prong-'+i,gold,[[x,2.239,z,.067],[x+.249*(i-1),2.521,z,.076],[x+.317*(i-1),3.147-.214*Math.abs(i-1),z,.016]],accent));
      } else {
        halo(p,'staff-halo',[x,2.873,z],.312,4,gold);
        bead('staff-jewel',accent,[x,2.873,z],.169,'eye');
      }
      break;
    case 'lantern':
      twig('lamp',azure,[x,cy-.24,z],[x,cy+.24,z],.204,.207,'eye');
      for(const s of sides) {
        twig('bars-'+s,gold,[x+s*.201,cy-.26,z+.113],[x+s*.201,cy+.26,z+.113],.035);
        twig('cap-'+s,ink,[x,cy+s*.218,z],[x,cy+s*.327,z],.282,.139);
      }
      break;
    case 'flame':
      repeat(5,i=>p.plume('flame-'+i,[x,y,z],[x+.132*(i-2),cy-.137,z+.067],[x+.189*(i-2)-.083,y+.929-.144*Math.abs(i-2),z],.135,ember,gold));
      break;
    case 'orb':
      bead('moon',accent,pt,.282,'eye');
      p.ring('equator','accent',pt,.467,[1.362,.617,.1],.031,pearl);
      break;
  }
}

function sages(p) {
  const {shape,feature,body,accent,oval,curve,bead,twig}=p;
  const hood=shape==='hood'||shape==='veil', sovereign=shape==='crown', scales=feature==='scales';
  const h=sovereign?2.624:hood?2.412:2.536;
  curve('robe',body,[[0,.31,0,.833,.565],[-.064,.601,-.153,.647,.506],[0,1.345,0,.349,.268],[0,h-.66,0,.487,.348],[0,h-.392,0,.201,.167]],accent);
  repeat(7,i=>{
    const a=PI*(i/6-.5);
    curve('pleat-'+i,i===3?accent:body,[[.641*sin(a),.219,.532*cos(a),.138],[.463*sin(a),.816,.294*cos(a),.123],[.265*sin(a),1.344,.214*cos(a),.054]],accent);
  });
  p.ring('sash','accent',[0,1.312,0],.359,flat,.06,gold);
  oval('cowl',body,[0,h,-.082],[hood?.528:.417,hood?.564:.477,.439],2);
  oval('face',hood?ink:pearl,[0,h-.07,.165],[.316,.337,.282]);
  p.eyes(.144,h-.044,.403,.078,hood?accent:sea);
  crystal(p,'pendant',[0,h-.802,.36],[0,h-.493,.371],.13,gold);
  for(const s of sides) {
    const hand=[s*.907,s<0&&!scales?1.277:1.781,.477];
    if(feature==='duo'||feature==='trio')hand[1]=1.64+s*.325;
    if(feature==='palm')hand[1]=2.078;
    curve('sleeve-'+s,body,[[s*.348,h-.678,-.024,.221],[s*.716,1.468,.013,.254],[s*.826,hand[1]-.063,.331,.312]],accent);
    bead('hand-'+s,pearl,hand,.166);
    if(feature==='palm')repeat(4,i=>twig('digit-'+s+'-'+i,pearl,hand,[hand[0]+(i-1.5)*.11,hand[1]+.374-.044*Math.abs(1.5-i),.582],.057,.029));
    if(scales) {
      if(s>0)twig('yoke',gold,[-1.17,1.822,.681],[1.17,1.822,.681],.041);
      for(const d of sides)twig('line-'+s+'-'+d,gold,[s*1.056,1.822,.687],[s*1.056+d*.337,.93,.687],.021);
      oval('pan-'+s,gold,[s*1.056,.914,.687],[.369,.069,.327]);
    }
    if(feature==='duo'||feature==='trio')plumeFan(p,s,feature==='trio'?3:2,[s*.487,h-.546,-.263],1.484,3.678,2.772);
    if(shape==='frost')repeat(3,i=>crystal(p,'spike-'+s+'-'+i,[s*.273,h+.067,.006],[s*(.582+.231*i),h+.833-.427*i,-.415],.169));
    if(shape==='ears')crystal(p,'ear-'+s,[s*.218,h+.207,0],[s*.512,h+.766,.107],.226,body);
    if(shape==='crest'||shape==='veil')p.plume('veil-'+s,[s*.202,h+.316,-.023],[s*.623,h-.075,-.207],[s*.763,h-.911,-.459],.289,accent,body);
    if(sovereign)plumeFan(p,s,3,[s*.204,h-.578,-.108],1.168,h+.115,h-.465);
    if(s>0)ornament(p,hand);
  }
  if(sovereign)crown(p,h+.371,.009,7,.59,.312);
  if(shape==='pirate') {
    oval('brim',ink,[0,h+.348,0],[.946,.107,.547]);
    p.plate('hat',ink,[0,h+.247,-.365],[[-.881,0],[-.734,.26],[0,.57],[.734,.26],[.881,0]],1,.681);
    bead('badge',pearl,[0,h+.532,.317],.147);
  }
  if(shape==='snout') {
    oval('snout',body,[0,h-.209,.518],[.361,.193,.419]);
    repeat(5,i=>crystal(p,'fang-'+i,[(i-2)*.124,h-.265,.821],[(i-2)*.131,h-.435,.82],.061,pearl));
  }
}


function siren(p) {
  const {shape,feature,body,accent,oval,curve,bead,plume,twig}=p;
  const helmet=shape==='helmet',drops=shape==='droplets',arc=shape==='arc',shell=feature==='shell';
  const d=helmet||arc?-1:1, h=helmet?2.54:drops?2.378:2.435;
  curve('tail',body,[[0,1.473,0,.331],[0,.973,.13,.373],[-d*.273,.553,.202,.274],[-d*.113,.304,.402,.181],[d*.563,.329,.368,.134],[d*.887,.646,-.035,.112]],accent);
  for(const s of sides) {
    plume('fluke-'+s,[d*.854,.642,.012],[d*(.932+s*.223),.957,-.262],[d*(.851+s*.563),1.27+s*.18,-.21],.192,body,accent);
    repeat(4,i=>oval('scale-'+s+'-'+i,accent,[-d*i*.051+s*.108,1.206-.202*i,.384+.033*i],[.121,.122,.056],0));
  }
  curve('tunic',accent,[[0,1.258,.003,.369,.306],[0,1.474,.008,.256,.249],[0,h-.652,0,.427,.309],[0,h-.343,-.038,.169,.16]],body);
  oval('hair',body,[0,h,-.108],[.462,.483,.422],2);
  oval('face',pearl,[0,h-.022,.106],[.338,.39,.331]);
  p.eyes(.16,h-.007,.399,.084,body);
  p.grin(.084,h-.171,.401,.018);
  if(helmet) {
    oval('casque',body,[0,h+.273,.088],[.479,.286,.479]);
    crystal(p,'comb',[0,h+.211,.471],[0,h+.958,-.173],.155);
  } else if(arc)halo(p,'halo',[0,h+.171,-.517],.807,5);
  else if(drops)repeat(5,i=>curve('teardrop-'+i,accent,[[.569*(i-2),2.059+.405*sin(PI*i*.25),-.538,.019],[.569*(i-2),2.202+.405*sin(PI*i*.25),-.536,.092],[.56*(i-2),2.503+.405*sin(PI*i*.25),-.632,.008]],snow));
  if(feature==='crown')crown(p,h+.33,.008,7,.633,.406,snow);
  if(feature==='current')ornament(p,[.971,1.413,.371]);
  if(shell)repeat(11,i=>{
    const a=PI*(i/10-.5);
    curve('scallop-'+i,i%2?accent:pearl,[[0,.337,-.284,.124],[1.226*sin(a),1.643+.529*cos(a),-.666,.239],[1.342*sin(a),1.913+1.247*cos(a),-.601,.143]],body);
  });
  for(const s of sides) {
    const x=s*(feature==='harp'?.746:.921),y=feature==='blades'?1.61+s*.315:feature==='harp'?1.476:1.689+s*.171;
    const hand=[x,y,.499];
    curve('arm-'+s,body,[[s*.345,h-.679,0,.142],[s*.616,1.493,.141,.129],[...hand,.079]],accent);
    bead('hand-'+s,pearl,hand,.119);
    plume('curl-'+s,[s*.134,h+.379,.097],[s*.393,h-.022,.153],[s*.643,h-.688,-.27],.194,body,accent);
    if(shape==='pearl')repeat(4,i=>bead('beads-'+s+'-'+i,pearl,[s*(.203+.161*i),h+.397-.087*i*i,.195],.096));
    if(shape==='plume')plumeFan(p,s,4,[s*.356,h-.251,-.123],1.321,h+.777,h-.452);
    if(shape==='spines'||feature==='thorns')repeat(feature==='thorns'?7:4,i=>crystal(p,'thorn-'+s+'-'+i,[s*.152,h-.634,-.198],[s*(.624+i*.134),h+.844-.28*i,-.613],.121));
    if(feature==='harp') {
      curve('lyre-'+s,gold,[[0,1.197,.672,.067],[x,y,.575,.089],[x*1.028,2.087,.58,.104],[x*.749,2.23,.587,.042]]);
      twig('bridge-'+s,gold,[x*.797,2.22,.58],[0,2.213,.58],.038);
      repeat(4,i=>twig('string-'+s+'-'+i,pearl,[s*(.062+i*.146),1.214+i*.027,.639],[s*(.062+i*.146),2.213,.597],.013));
    }
    if(feature==='blades')crystal(p,'blade-'+s,hand,[s*1.419,y+.994,.517],.129,snow);
    if(feature==='stars')halo(p,'star-'+s,[x,y+.488,.509],.245,5,gold);
    if(feature==='horn')curve('horn-'+s,gold,[[s*.21,h+.273,.072,.096],[s*.52,h+.662,.023,.118],[s*.31,h+.949,.154,.019]]);
    if(feature==='shoal')repeat(3,i=>{
      const x=s*(.841+.207*i),y=.654+.601*i;
      oval('fish-'+s+'-'+i,accent,[x,y,.661],[.198,.099,.085],0);
      crystal(p,'fin-'+s+'-'+i,[x+s*.131,y,.661],[x+s*.278,y+.127,.648],.07);
    });
    if(s>0) {
      if(feature==='shield')guard(p,x,y,.575);
      else if(feature!=='current')ornament(p,hand);
    }
  }
}

function spirit(p) {
  const {shape,feature,body,accent,oval,curve,bead}=p;
  const crowd=shape==='crowd',pool=shape==='pool',arc=shape==='arc',spring=shape==='spring';
  const h=pool?2.124:arc?2.395:2.513;
  curve('stream',body,[[-.342,.19,.04,.282],[-.493,.548,.073,.178],[.107,1.074,-.105,.409],[0,1.468,0,.255],[0,h-.678,-.036,.486],[0,h-.361,.017,.201]],accent);
  oval('head',body,[0,h,-.078],[.447,.469,.465],2);
  oval('mask',ink,[0,h-.063,.219],[.331,.237,.238]);
  p.eyes(.128,h-.011,.421,.089,accent);
  if(crowd||pool||spring) {
    oval('source',body,[0,.297,0],[1.29,.138,.953]);
    p.ring('pool','accent',[0,.321,0],.934,flat,.063,snow);
  }
  if(shape==='cascade')repeat(7,i=>curve('fall-'+i,i%2?body:accent,[[.124*(i-3),h+.211,-.074,.159],[.247*(i-3),h-.351,-.455,.171],[.344*(i-3),.253,-.62,.057]],azure));
  if(arc)halo(p,'arc',[0,h,-.51],.849,11);
  if(shape==='lilies')repeat(9,(i,a)=>p.plume('lily-'+i,[0,.251,0],[.762*cos(a),.31,.762*sin(a)],[1.274*cos(a),.854,1.274*sin(a)],.304,jade,snow));
  for(const s of sides) {
    const hand=[s*.939,(crowd?2.342:1.547)+s*.27,.42];
    curve('rivulet-'+s,body,[[s*.319,h-.619,-.04,.201],[s*.627,1.437,.039,.127],[...hand,.099]],accent);
    bead('hand-'+s,pearl,hand,.139);
    if(crowd)companion(p,s,1.229+s*.231,s>0?jade:sea);
    if(feature==='wings')plumeFan(p,s,6,[s*.316,1.736,-.362],1.49,3.151,1.133);
    if(feature==='rotor') {
      const centre=[s*.924,1.986,-.392];
      halo(p,'cog-'+s,centre,.433,9);
      repeat(5,(i,a)=>crystal(p,'rotor-'+s+'-'+i,centre,[centre[0]+.442*cos(a),centre[1]+.442*sin(a),-.392],.085,gold));
    }
    if(feature==='ice')repeat(4,i=>crystal(p,'ice-'+s+'-'+i,[s*.667,.218,.173],[s*(.739+i*.205),1.076+.523*i,-.437],.148));
    if(feature==='serpent'||feature==='jar'&&s>0) {
      curve('serpent-'+s,azure,[[s*.515,.349,.415,.174],[s*1.214,.842,.377,.214],[s*1.062,1.681,-.441,.123],[s*1.263,2.634,-.381,.14],[s*.949,2.882,.186,.21]],body);
      oval('snout-'+s,accent,[s*.867,2.874,.344],[.243,.137,.229]);
      bead('eye-'+s,ink,[s*.926,2.973,.369],.069);
      crystal(p,'horn-'+s,[s*1.161,2.773,-.049],[s*1.381,3.388,-.228],.087,gold);
    }
    if(feature==='sword'&&s>0)crystal(p,'blade',hand,[.663,3.586,.435],.168,pearl);
  }
  if(feature==='ring') {
    halo(p,'ripple',[0,h-.104,-.738],1.138,7,gold);
    whirl(p,'spray',.389,1.036,1.138,snow);
  }
  if(feature==='jar') {
    curve('vessel',gold,[[-.743,.696,.504,.206],[-.826,1.052,.593,.438],[-.934,1.492,.616,.184],[-.985,1.613,.675,.297]],pearl);
    p.ring('lip','accent',[-.985,1.612,.675],.266,flat,.058,gold);
  }
  if(feature==='mist'||feature==='smoke') {
    const smoke=feature==='smoke';
    whirl(p,'vapour',.458,smoke?2.575:1.772,1.329,smoke?ink:snow,smoke?1.77:1.08);
    if(smoke)repeat(5,i=>p.plume('flame-'+i,[0,h+.114,.133],[.186*(i-2),h+.608,.036],[.286*(i-2),h+.991-.131*Math.abs(i-2),-.129],.189,body,ember));
  }
  if(feature==='planets')ornament(p,[.888,1.764,.493]);
}

function mineral(p) {
  const {shape,feature,body,accent,curve,oval,bead}=p;
  const flower=shape==='flower',fan=shape==='fan',h=fan?2.49:flower?2.109:2.579;
  curve('spindle',body,[[0,.236,.077,.489],[.134,.851,-.113,.351],[-.082,1.275,0,.241],[0,h-.636,0,.385],[0,h-.351,0,.147]],accent);
  oval('hood',body,[0,h,-.134],[.448,.471,.417],2);
  oval('face',pearl,[0,h-.074,.079],[.294,.345,.264]);
  p.eyes(.123,h-.055,.307,.077,jade);
  repeat(10,(i,a)=>{
    const x=cos(a),z=sin(a);
    crystal(p,'facet-'+i,[.154*x,1.277,.154*z],[(flower?1.173:.77)*x,.182+.171*(i%2),.797*z],.208,i%2?accent:body);
    if(flower)p.plume('petal-'+i,[0,h,-.251],[.681*x,h+.727*z,-.292],[1.221*x,h+1.209*z,-.366],.297,body,accent);
  });
  if(!flower&&!fan)crown(p,h+.297,-.093,7,.69,.403,accent);
  if(feature==='arc'||feature==='ring')halo(p,'prism',[0,feature==='arc'?2.185:1.521,-.754],1.19,feature==='arc'?6:12);
  for(const s of sides) {
    const raised=feature==='arc'||feature==='leaves';
    const hand=[s*.792,raised?h-.142:h-.972,.389];
    curve('arm-'+s,body,[[s*.243,h-.608,0,.161],[s*.697,h-.832,.085,.136],[...hand,.081]],accent);
    bead('hand-'+s,accent,hand,.128);
    if(fan||feature==='wings')plumeFan(p,s,fan?7:5,[s*.271,h-.759,-.279],1.469,h+.821,fan?h-1.383:h-.39);
    if(feature==='ice')repeat(5,i=>crystal(p,'shard-'+s+'-'+i,[s*.627,.219,0],[s*(.624+.214*i),.991+.344*i,-.424],.169,body));
    if(feature==='leaves')p.plume('leaf-'+s,hand,[s*1.109,h+.178,.468],[s*.901,h+.614,.41],.237,jade,accent);
  }
  if(feature==='spring')whirl(p,'spring',.369,2.166,1.341,azure,1.389);
}


function relic(p) {
  const {shape,feature,body,accent,oval,curve,bead,twig,box}=p;
  const idol=shape==='idol',spiral=shape==='spiral',hand=shape==='hand',star=shape==='star';
  const h=star?1.494:spiral?2.176:idol?2.284:1.886;
  if(star) {
    repeat(5,i=>{
      const a=i*2*PI/5;
      curve('ray-'+i,body,[[0,h,0,.443],[.673*sin(a),h+.673*cos(a),.081,.336],[1.467*sin(a),h+1.467*cos(a),-.25,.031]],accent);
      repeat(3,j=>bead('spot-'+i+'-'+j,accent,[(.413+.221*j)*sin(a),h+(.413+.221*j)*cos(a),.348-.069*j],.083-.01*j));
    });
    oval('mouth',ink,[0,h,.276],[.351,.354,.217]);
    repeat(8,(i,a)=>crystal(p,'fang-'+i,[.289*cos(a),h+.289*sin(a),.392],[.154*cos(a),h+.154*sin(a),.611],.065,pearl));
    curve('acid',accent,[[0,h,.448,.126],[.081,h-.345,.798,.099],[-.261,.596,1.051,.068]],jade);
    oval('pool',accent,[-.212,.35,1.026],[.529,.103,.341]);
    return;
  }
  if(hand) {
    curve('wrist',body,[[0,.211,0,.544],[0,.883,0,.391],[0,1.375,0,.529]],accent);
    oval('palm',body,[0,1.534,0],[.733,.813,.422],2);
    repeat(5,i=>{
      const x=.223*(i-2),t=i===0,y=t?1.332:1.914;
      const end=t?-1.368:x*1.927,tip=t?1.941:3.486-.218*Math.abs(i-2);
      curve('finger-'+i,body,[[x,y,.073,.197],[end*.814,y+.565,.101,.157],[end,tip-.174,.32,.124],[end*.949,tip,.557,.024]],accent);
      crystal(p,'knuckle-'+i,[x,y,.199],[end*.912,y+.472,-.238],.214);
    });
    halo(p,'palm-sigil',[0,1.39,.417],.324,6);
    return;
  }
  if(idol||shape==='gate') {
    box('base','body',[0,.349,0],[1.739,.347,.941],front,ink);
    box('shrine','body',[0,1.241,0],[1.248,1.749,.659],front,body);
    box('lintel','accent',[0,2.733,0],[1.918,.247,.898],front,accent);
    for(const s of sides) {
      twig('column-'+s,body,[s*.924,.387,.022],[s*.924,2.646,.022],.212,.197);
      crystal(p,'obelisk-'+s,[s*.898,2.789,.017],[s*1.177,3.54,.043],.207);
    }
    if(idol)repeat(5,i=>curve('cascade-'+i,i%2?azure:sea,[[.184*(i-2),1.934,.334,.14],[.165*(i-2),.932,.551,.131],[.303*(i-2),.291,1.091,.086]],snow));
  } else if(spiral) {
    whirl(p,'vortex',.221,2.466,1.069,body,2.512);
    whirl(p,'wind',.278,1.864,.843,accent,1.714,PI);
  } else if(shape==='shield') {
    p.plate('aegis',body,[0,1.394,-.267],[[0,-1.272],[-1.137,-.187],[-1.239,.943],[0,1.633],[1.239,.943],[1.137,-.187]],1,.457);
    halo(p,'seal',[0,h,.242],.827,feature==='core'?6:5);
    for(const s of sides)crystal(p,'trim-'+s,[s*1.081,1.427,.126],[0,.264,.217],.152,gold);
  } else {
    crystal(p,'obelisk',[0,.204,0],[0,3.579,-.211],.679,body);
    repeat(6,(i,a)=>crystal(p,'fragment-'+i,[.606*cos(a),.522+.276*sin(a),.394*sin(a)],[1.09*cos(a),1.467+.37*cos(3*a),.66*sin(a)],.212,i%2?accent:body));
  }
  oval('mask',body,[0,h,.224],[.616,.562,.411],2);
  oval('visor',ink,[0,h,.501],[.481,.222,.227]);
  p.eyes(.199,h,.668,.117,accent);
  for(const s of sides) {
    if(feature==='lightning'||feature==='storm')curve('bolt-'+s,gold,[[s*.786,3.127,.075,.016],[s*1.322,2.117,.181,.113],[s*.921,2.168,.229,.062],[s*1.341,.576,.353,.011]],snow);
    if(feature==='wings'||feature==='crest')plumeFan(p,s,5,[s*.426,h-.243,-.179],1.461,h+1.318,h-.279);
    if(feature==='shards'||feature==='rain')repeat(5,i=>crystal(p,'rain-'+s+'-'+i,[s*(.634+.187*i),2.472+.566*cos(3*i),.207],[s*(.511+.181*i),1.712+.611*cos(3*i),.021],feature==='rain'?.066:.167));
  }
  if(feature==='flame'||feature==='mist')whirl(p,'cirrus',.363,2.916,1.226,feature==='flame'?ember:accent,feature==='mist'?2.246:1.568);
  if(feature==='halo'||feature==='arc')halo(p,'orbit',[0,h+.209,-.466],1.166,feature==='halo'?12:5);
  if(feature==='star'||feature==='core')halo(p,'medallion',[0,.993,.317],.273,feature==='star'?5:9,gold);
}

function ogre(p) {
  const {shape,feature,body,accent,oval,curve,twig,bead}=p;
  const twin=feature==='four',horns=shape==='horns';
  oval('body',body,[0,1.581,0],[.77,.883,.484],2);
  oval('head',body,[0,2.347,.142],[.612,.557,.544],2);
  oval('socket',ink,[0,2.381,.521],[.407,.314,.204]);
  bead('iris',accent,[0,2.383,.629],.222,'eye');
  oval('pupil',ink,[0,2.383,.827],[.066,.146,.039],0);
  p.grin(.234,2.089,.644,-.067);
  if(!horns)crown(p,2.782,.093,5,.569,.439);
  if(feature==='vortex')whirl(p,'vortex',.431,2.576,1.427,accent,1.793);
  if(feature==='orb')ornament(p,[.919,2.102,.771]);
  for(const s of sides) {
    twig('leg-'+s,body,[s*.366,1.236,0],[s*.556,.442,.152],.317,.217);
    oval('foot-'+s,accent,[s*.554,.342,.251],[.393,.201,.491]);
    if(horns)curve('horn-'+s,pearl,[[s*.25,2.517,.009,.202],[s*.728,2.738,.033,.165],[s*.929,3.129,.224,.128],[s*.719,3.546,.293,.015]],accent);
    crystal(p,'tusk-'+s,[s*.212,1.976,.529],[s*.427,2.317,.759],.103,pearl);
    repeat(twin?2:1,i=>{
      const y=1.986-i*.636,hy=i?.832:horns?1.506:2.237;
      const hand=[s*1.024,hy,.717];
      curve('arm-'+s+'-'+i,body,[[s*.473,y,0,.364],[s*1.016,y-.29,.127,.271],[...hand,.214]],accent);
      oval('fist-'+s+'-'+i,body,hand,[.317,.352,.351]);
      repeat(3,j=>bead('knuckle-'+s+'-'+i+'-'+j,accent,[hand[0]+.142*(j-1),hy+.074,.953],.108));
    });
  }
}

function birds(p) {
  const {shape,body,accent,oval,curve,twig,plume}=p;
  const owl=shape==='owl',eagle=shape==='eagle',small=shape==='sparrow',long=shape==='kingfisher';
  const h=small?1.956:2.294;
  oval('breast',body,[0,1.287,0],[owl?.739:.577,.886,.545],2);
  oval('bib',pearl,[0,1.27,.174],[.488,.731,.464]);
  oval('head',body,[0,h,.178],[owl?.736:.566,.556,.539],2);
  curve('bill',long?ink:gold,[[0,h-.107,.531,.177],[0,h-.13,.798,.116],[0,h-(eagle?.421:.164),long?1.48:.999,.013]],accent);
  for(const s of sides) {
    if(owl) {
      oval('mask-'+s,pearl,[s*.269,h+.071,.527],[.339,.317,.15]);
      crystal(p,'ear-'+s,[s*.407,h+.349,.082],[s*.651,h+.908,.006],.183,body);
    }
    plumeFan(p,s,7,[s*.358,1.52,-.082],1.477,eagle?3.274:owl?1.962:2.502,owl?.627:.851);
    repeat(3,i=>{
      const x=s*(.203+i*.092);
      twig('toe-'+s+'-'+i,gold,[x,.647,.062],[x,.363,.41+i*.067],.074,.022);
      plume('tail-'+s+'-'+i,[s*.112,1.036,-.112],[x,.529,-.684],[x*1.947,.24,-1.357+i*.197],.162,body,accent);
      if(eagle)p.bead('drop-'+s+'-'+i,azure,[s*(.791+.251*i),.329+.341*i,-.058],.098);
    });
    if(small)crystal(p,'ice-'+s,[s*.671,.206,-.34],[s*1.211,1.841,-.531],.246);
  }
  p.eyes(.245,h+.055,.674,owl?.188:.129,gold);
  if(owl)crystal(p,'gem',[0,1.176,.626],[0,1.842,.658],.204);
  if(long)repeat(4,i=>plume('crest-'+i,[0,h+.246,0],[.066*i,h+.752,-.312],[.078*i,h+.891-.184*i,-.811],.129,body,accent));
}

const forms = { shell, beast, swimmer, pool, bell, fossil, harbor, fleet, knight, sages, siren, spirit, jade: mineral, relic, ogre, birds };
export const lagoonBuilders = Object.fromEntries(Object.entries(forms).map(([group,make])=>
  ['lagoon10-'+group,p=>make({...p,...lagoonForms.get(p.anatomy)})]));
