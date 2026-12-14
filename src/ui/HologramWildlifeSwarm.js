// Original arthropods in board coordinates. Section curves describe the
// thorax, folded anatomy and wing veins. No runtime card text is consumed.
const sides = [-1, 1];
const { cos, sin, PI } = Math;
const ink = '#252038', midnight = '#18304b', bronze = '#ad7244', bone = '#ffedc8';
const gold = '#ffcd56', steel = '#c1dfea', ruby = '#eb4957', mint = '#86e6b3';
const at = (n, fn) => { for (let j = 0; j < n; j++) fn(j, j * 2 * PI / n); };
const direction = [0, 0, 1];

function head(p, y, z, radius, length, crown = 'thread') {
  const { oval, body, accent, curve, bead, eyes, plume } = p;
  oval('head', body, [0,y,z], [radius,radius*.85,radius*.89], 2);
  eyes(radius*.55, y+.043, z+radius*.67, radius*.347, accent);
  for (const s of sides) {
    const tip = [s*(radius*.64+length*.61), y+radius*.54+length, z-.104];
    const start = [s*radius*.42, y+radius*.47, z+.012];
    const center = [s*(radius*.73+length*.087), y+radius*.59+length*.67, z+.064];
    curve('antenna-'+s, ink, [[...start,.042],[...center,.026],[...tip,.015]], accent);
    if (crown === 'feather') {
      plume('antenna-fan-'+s, start, center, tip, .108, body, accent);
      at(5, j => {
        const t=.22+j*.127, x=start[0]*(1-t)+tip[0]*t, h=start[1]*(1-t)+tip[1]*t;
        curve('filament-'+s+'-'+j, accent, [[x,h,z+.022,.019],[x+s*.149,h+.106,z+.025,.006]], bone);
      });
    } else if (crown === 'fork') {
      curve('antenna-fork-'+s, body, [[...center,.031],[tip[0]-s*.243,tip[1]+.099,z,.011]], accent);
    } else bead('antenna-tip-'+s, accent, tip, crown === 'club' ? .083 : .034, 'eye');
    curve('mandible-'+s, bronze, [[s*radius*.48,y-radius*.36,z+radius*.491,.062],
      [s*radius*.52,y-radius*.73,z+radius*.881,.053],[s*radius*.174,y-radius*.787,z+radius*1.026,.009]], bone);
  }
}

// Each leg starts on the thorax and ends on a separate foot. Front and
// hind tarsi fan out in depth so the full stance reads from above.
function legs(p, y, pairs, width, reach, { lift=.16, shin=.057, depth=.89, spread=.17, plated=false, jumping=false } = {}) {
  const { curve, bead, oval, body, accent, plume } = p;
  for (const s of sides) at(pairs, j => {
    const t = pairs === 1 ? 0 : 2*j/(pairs-1)-1;
    const key = 'leg-'+s+'-'+j;
    const spring = jumping && j === 0;
    const z = depth*t, x = (reach-.172*Math.abs(t))*s;
    const foot = [x, lift, z+spread*s*.4];
    const crawling = lift < .4;
    const knee = [x*(crawling ? .793 : .87),y+.139+(spring ? .532 : .143*(1-t*t)),z*.728];
    const shinBend = [x*(crawling?1.047:.77),lift+(y-lift)*.435,z*1.034];
    const root = [s*width*.68,y,depth*.23*t];
    const ankle = [x*.943,lift+.139,z+spread*s*.28];
    curve(key+'-femur', body, [[...root,shin*1.38],[...knee,shin*(spring?2.7:.811)]],accent);
    curve(key+'-tibia', ink, [[...knee,shin],[...shinBend,shin*.81],[...foot,shin*.48],[x-.069*s,lift-.031,foot[2]+.136,.009]],body);

    bead(key+'-joint', accent, knee, shin*1.25);
    if (plated) plume(key+'-plate', knee, [x*.976,lift+(y-lift)*.712,z*.997], ankle, shin*1.46, body, accent, 'accent');
    if (spring) oval(key+'-muscle',body,[x*.75,y+.38,z*.633],[.124,.214,.152]);
  });
}

function wings(p, y, pairs, span, height, width, sweep=.19, markings=0, socket=-.19) {
  const { plume, curve, body, accent, bead } = p;
  for (const s of sides) at(pairs, j=>{
    const t = pairs === 1 ? 0 : j/(pairs-1);
    const root=[s*.148,y-.178*t,socket], z=socket-.254-.122*t;
    const x=s*(span-.241*t), h=y+height-t*(height+.609);
    const bend=[x*.671,y+(h-y)*.604+sweep,z+.163];
    const key='wing-'+s+'-lobe-'+j;
    plume(key,root,bend,[x,h,z],width*(1-.215*t),j%2 ? accent : body,j%2 ? body : accent);
    curve(key+'-vein',ink,[[...root,.022],[bend[0],bend[1],bend[2]+.052,.018],[x,h,z+.011,.009]],accent);
    if (markings) {
      const radius=width*.4;
      bead(key+'-ocellus',ink,[bend[0],bend[1],bend[2]+.032],radius);
      bead(key+'-pupil',accent,[bend[0],bend[1],bend[2]+radius*.88],radius*.623,'eye');
      for (let k=1;k<markings;k++) {
        const u=k/markings;
        bead(key+'-spot-'+k, bone, [bend[0]+(x-bend[0])*u,bend[1]+(h-bend[1])*u,bend[2]+(z-bend[2])*u+.047],radius*(1.24-u)*.48);
      }
    }
  });
}

// Smaller companions occupy their own positions and are complete volumes,
// without additional materials or copies of the primary model.
function broodling(p, key, x, y, z, size, flying=false) {
  const { oval, plume, bead, curve, body, accent } = p;
  const atLocal=(a,b,c)=>[x+a*size,y+b*size,z+c*size];
  oval(key+'-thorax',body,atLocal(0,0,0),[size*.84,size,size*.836]);
  oval(key+'-head',ink,atLocal(0,.6,.57),[size*.598,size*.489,size*.57],0);
  for (const s of sides) {
    bead(key+'-eye-'+s,accent,atLocal(s*.264,.699,1.041),size*.131,'eye');
    if (flying) plume(key+'-wing-'+s,atLocal(0,.41,0),atLocal(s*.994,1,-.091),atLocal(s*1.72,1.29,-.114),size*.345,accent,bone);
    at(3,j=>curve(key+'-limb-'+s+'-'+j,ink,[[...atLocal(s*.4,.32-j*.347,.12),.024],
      [...atLocal(s*1.06,.56-j*.51,.19),.017],[...atLocal(s*1.201,.42-j*.566,.431),.007]],accent,[1,0,0],5));
  }
}

function jaws(p, y, z, length, width, teeth=0) {
  const { curve, twig, accent, body } = p;
  for (const s of sides) {
    const name='pincer-jaw-'+s;
    curve(name,body,[[s*.218,y,z,.104],[s*width,y+.12,z+.211,.143],[s*width*.865,y+length*.784,z+.393,.088],
      [s*width*.336,y+length,z+.493,.008]],accent,direction,10);
    at(teeth, j => {
      const t=j/teeth;
      const x=s*width*(1-.125*t), h=y+.133+t*length*.651;
      twig(name+'-hook-'+j,bone,[x,h,z+.224+t*.163],[x-s*.154,h+.093,z+.285+t*.162],.043,.005);
    });
  }
}

// Krawler studies use different signal collectors, nerve branches and
// carapace cross-sections. The three Link forms expose their vascular fans.
const neuralForms = {
  node: [1.18,.381,3,'rings'], axon:[1.056,.344,6,'cable'],
  synapse:[1.424,.482,3,'bridge'], dendrite:[1.101,.394,4,'tree'],
  glia:[1.222,.509,5,'shield'], cortex:[1.489,.551,6,'crown'],
  soma:[1.272,.572,3,'heart'], neuron:[1.367,.438,5,'halo'],
  receptor:[1.176,.417,4,'dishes'], spine:[1.053,.312,7,'quills'],
  aperture:[1.616,.454,4,'iris']
};

function nerves(p, motif) {
  const { body, accent, curve, bead, oval, ring, plume, plate } = p;
  const [y,r,n,organ]=neuralForms[motif];
  legs(p,y,3,r,1.311,{plated:true,depth:.958,shin:.077});
  oval('ganglion',body,[0,y,0],[r,r*.97,.558],2);
  oval('lens-housing',ink,[0,y+.089,.448],[r*.739,r*.739,.194]);
  ring('lens-ring','accent',[0,y+.089,.612],r*.483,[0,0,0],.028,steel);
  bead('optic',accent,[0,y+.089,.609],r*.431,'eye');
  const yTop=y+.58+n*.086;
  curve('cord',ink,[[0,y,-.22,.171],[0,y+.508,-.402,.177],[0,yTop,-.197,.094]],body);
  at(n,(j,a)=>{
    const t=j/n, h=y+.212+t*.747, z=-.298-.102*sin(t*PI);
    oval('sheath-'+j,body,[0,h,z],[r*(1.18-.746*t),.131,.271],1,'accent');
    bead('signal-'+j,accent,[0,h,z+.252],.054,'eye');
    for (const s of sides) {
      const key='branch-'+j+'-'+s;
      const u=organ==='quills' ? .366+t*.379 : r+.217+.121*sin(a);
      const tip=[s*u,h+(organ==='quills' ? .47 : .182),z+.14*cos(a)];
      curve(key,body,[[s*r*.41,h,z,.061],[s*u*.69,h+.092,z-.128,.041],[...tip,.016]],accent);
      if (organ==='tree' || organ==='bridge') {
        curve(key+'-fork',accent,[[s*u*.69,h+.086,z-.136,.036],[s*(u+.219),h+.384,z+.123,.009]],bone);
      } else if (organ==='shield' || organ==='crown') {
        plate(key+'-fan',body,tip,[[0,-.139],[.381,.082],[.176,.324],[-.109,.111]],s);
      } else bead(key+'-synapse',accent,tip,organ==='heart' ? .089 : .043);
    }
  });
  if (p.digital) wings(p,y+.27,organ==='bridge'?2:3,1.38,1.042,.201,.163,1,-.39);
  if (['rings','iris','halo','heart'].includes(organ)) {
    const upper = organ==='heart' ? y+.36 : yTop;
    for (let j=0;j<(organ==='rings'?3:1);j++) {
      ring('signal-band-'+j,'accent',[0,upper+j*.198,-.17], organ==='iris' ? .566 : .404+j*.094,
        [organ==='rings'?1.461:.117,0,0],.035,accent);
    }
    if (organ==='iris') {
      bead('secondary-optic',accent,[0,yTop,-.146],.271,'eye');
      at(9,(j,a)=>plume('iris-lash-'+j,[.532*cos(a),yTop+.532*sin(a),-.17],[.716*cos(a+.07),yTop+.716*sin(a+.07),-.162],[.872*cos(a+.137),yTop+.872*sin(a+.137),-.19],.089,body,accent));
    }
  }
  for (const s of sides) {
    const z=organ==='cable' ? .11 : -.27;
    curve('nerve-'+s,body,[[0,yTop-.2,-.243,.071],[s*.287,yTop+.136,z-.121,.047],[s*.486,yTop+.571,z,.017]],accent);
    if (organ==='dishes') {
      oval('receiver-'+s,body,[s*.493,yTop+.522,z],[.281,.243,.106]);
      ring('receiver-edge-'+s,'accent',[s*.493,yTop+.522,z+.049],.232,[0,0,0],.034,accent);
      bead('receiver-core-'+s,accent,[s*.493,yTop+.522,z+.121],.068,'eye');
    } else if (organ==='cable') {
      curve('axon-'+s,accent,[[s*.485,yTop+.563,z,.032],[s*1.033,yTop+.173,.267,.043],[s*.921,y+.083,.472,.017]],steel);
    } else if (organ==='crown') {
      plume('fin-'+s,[s*.182,yTop,-.146],[s*.344,yTop+.521,-.227],[s*.869,yTop+.778,-.36],.203,accent,gold);
    }
  }
}

const colonyForms = {
  squad:[1.66,.291,.54,.37], hatchling:[1.29,.462,.49,.409], roller:[1.21,.714,.747,.209],
  sentinel:[1.64,.431,.697,.544], vault:[1.436,.334,.616,.801], stampede:[1.184,.386,.597,.683],
  lurker:[.943,.546,.448,.772], counter:[1.472,.374,.621,.327],
  iron:[1.523,.508,.663,.286], contact:[1.424,.342,.546,.917], lacquer:[1.266,.429,.597,.773]
};

function colony(p, motif) {
  const { oval, body, accent, curve, box, plume, bead } = p;
  const [y,w,h,length]=colonyForms[motif], iron=motif==='iron', roller=motif==='roller';
  const z=roller ? .551 : .294;
  oval('abdomen',ink,[0,y,0],[w,h,roller ? .742 : .404],2);
  legs(p,y-.074,3,w,iron?1.289:1.089,{plated:iron,shin:iron ? .104 : .047,lift:motif==='squad' ? .747 : .172,jumping:motif==='vault'});
  head(p,y+h*.687,z,roller ? .277 : .305,motif==='lurker' ? .252 : length,motif==='hatchling'?'club':'thread');
  for (const s of sides) {
    const x=s*w*.395;
    oval('elytron-'+s,body,[x,y,roller ? .103 : .136],[w*.643,h,roller ? .628 : .328],2);
    curve('ridge-'+s,accent,[[x,y+h*.682,.369,.026],[s*.056,y,roller ? .571 : .418,.032],[s*.04,y-h*.856,.239,.012]],body);
    if (iron) {
      box('guard-'+s,'accent',[s*.573,y+.214,0],[.392,.427,.591],[0,0,s*.212],steel);
      at(4,j=>box('vent-'+s+'-'+j,'dark',[s*.564,y+.062+j*.091,.301],[.291,.046,.045],[0,0,s*.16],ink));
    }
    if (motif==='sentinel' || motif==='counter') {
      const top=motif==='counter'?1.163:.667;
      plume('collar-'+s,[s*.194,y+.023,.146],[s*.633,y+.467,.119],[s*.941,y+top,.038],.214,body,accent,'accent');
    }
    if (motif==='contact') {
      curve('signal-'+s,accent,[[s*.219,y+.89,.268,.046],[s*.56,y+1.216,.224,.026],[s*.643,y+1.46,.181,.017]],bone);
    }
    if (motif!=='squad' && motif!=='stampede') {
      // Thin overlapping sclerites run from the thorax to the rear of each wing case.
      at(4,j=>{
        const angle=.418*j-.609;
        const point=a=>[s*w*(.401+a*.633),y+h*sin(angle),.149+(roller ? .614 : .336)*cos(angle)*Math.sqrt(1-a*a)];
        curve('carapace-seam-'+s+'-'+j,ink,[[...point(-.447),.011],[...point(.152),.016],[...point(.717),.009]],accent,direction,7);
      });
      if (motif==='counter'||motif==='iron') {
        at(3,j=>p.twig('ridge-'+s+'-'+j,accent,[s*.164,y+.041-j*.138,.471],[s*.344,y+.104-j*.138,.483],.035,.014));
      }
    }
    if (motif==='lacquer') at(3,j=>bead('shine-'+s+'-'+j,bone,[s*(.151+.037*j),y+.033+j*.112,.471-.017*j],.046-j*.007,'eye'));
  }
  if (motif==='squad') {
    wings(p,y+.237,2,1.427,.894,.288,.137,2);
    for (const s of sides) broodling(p,'escort-'+s,s*.862,y-.626,.362,.231,true);
  }
  if (motif==='stampede') at(5,(j,a)=>broodling(p,'crowd-'+j,1.067*cos(a),1.436+.968*sin(a),-.211+.352*cos(a*2),.174));
  if (motif==='lurker') {
    box('shelter','body',[0,1.995,-.371],[2.278,.296,1.544],[0,0,-.123],bronze);
    for (const s of sides) box('post-'+s,'body',[s*.984,.997,-.694],[.214,1.946,.338],undefined,bronze);
  }
}

const groundForms = {
  // Height, carapace radius, pairs of walking legs, stride, tail count.
  strider:[1.281,.21,3,1.36,0], register:[1.481,.31,3,1.306,0], skimmer:[1.327,.273,3,1.379,0],
  pain:[1.084,.576,4,1.371,0], malice:[1.289,.49,4,1.46,0], 'web-crab':[1.128,.588,4,1.281,0],
  dunes:[1.054,.478,4,1.24,1], tundra:[1.09,.514,4,1.346,1], nightmare:[1.048,.433,4,1.25,4],
  flea:[1.306,.29,3,.882,0], plush:[1.102,.589,4,1.149,0],
  puppet:[1.326,.377,4,1.106,0], tick:[1.272,.484,4,1.034,0]
};

function ground(p,motif) {
  const { oval, body, accent, curve, bead, plume, twig, ring }=p;
  const [y,r,pairs,reach,tails]=groundForms[motif];
  const skater=['strider','skimmer','register'].includes(motif);
  const arachnid=['pain','malice','web-crab'].includes(motif);
  const pincers=Boolean(tails)||motif==='web-crab';
  const jump=motif==='flea';
  const mechanized=motif==='register';
  legs(p,y,pairs,r,reach,{depth:skater?1.238:.852,shin:skater ? .037 : .073,plated:mechanized||pincers,jumping:jump});
  oval('abdomen',body,[0,y+.132,-.184],[r,skater ? .29 : r*1.16,skater ? .634 : .521],2);
  if (pairs===3) head(p,y+.214,.37,.301,skater ? .761 : .519,mechanized?'fork':'thread');
  else {
    oval('cephalothorax',body,[0,y,.327],[r*.823,.306,.347],2);
    for (const s of sides) {
      at(4,j=>{
        const height=y+.543-j*.127, x=s*(.114+.068*j);
        const ry=(height-y-.132)/(r*1.16), rx=x/r;
        const z=-.184+.521*Math.sqrt(Math.max(.01,1-rx*rx-ry*ry));
        bead('shell-spot-'+s+'-'+j,accent,[x,height,z+.023],.046);
      });
      at(3,j=>bead('oculus-'+s+'-'+j,accent,[s*(.081+j*.088),y+.12-j*.037,.651-j*.017],.071-j*.009,'eye'));
      curve('palp-'+s,ink,[[s*.178,y-.042,.503,.091],[s*.159,y-.182,.741,.076],[s*.073,y-.359,.783,.008]],bone);
    }
  }
  if (skater) {
    for (const s of sides) {
      plume('wing-'+s+'-fin',[s*.166,y+.074,-.18],[s*.486,y+.231,-.469],[s*.842,y+.298,-.831],.143,accent,mint);
      at(3,j=>oval('sole-'+s+'-'+j,accent,[s*(reach-.17*Math.abs(j-1)),.15,(j-1)*1.212],[.121,.048,.242],0));
    }
    if (mechanized) at(5,j=>p.box('data-'+j,'accent',[(j-2)*.146,y+.429,-.277],[.094,.12+j*.069,.108],undefined,accent));
    else at(motif==='skimmer'?3:1,j=>ring('ripple-'+j,'glow',[0,.118,0],.457+j*.357,undefined,.026,accent));
  }
  if (pincers) for (const s of sides) {
    const key='pincer-claw-'+s;
    curve(key+'-elbow',body,[[s*.364,y,.091,.102],[s*.968,y-.033,.758,.108],[s*.77,y+.368,.947,.148]],accent);
    oval(key+'-palm',body,[s*.77,y+.432,.972],[.219,.284,.148]);
    for (const d of sides) {
      curve(key+'-digit-'+d,body,[[s*(.759+d*.115),y+.492,.976,.121],[s*(.747+d*.172),y+.732,1.052,.089],
        [s*(.612+d*.051),y+1.06,1.07,.009]],accent);
    }
  }
  at(tails,j=>{
    const x=(j-(tails-1)*.5)*.719,h=y+2.11-Math.abs(x)*.449;
    const key='tail-'+j;
    const path=t=>[x*sin(t*1.643)+(motif === 'dunes' ? .41*sin(t*PI) : 0),y+(h-y)*sin(t*1.76),-.341-.454*sin(PI*t)+.84*t*t];
    at(6,i=>{
      const a=path(i/6),b=path((i+1)/6);
      twig(key+'-segment-'+i,body,a,b,.139-.007*i,.11-.008*i);
      if (i%2) bead(key+'-ring-'+i,accent,b,.115-.006*i);
    });
    curve(key+'-sting',accent,[[...path(1),.157],[x*.967,h-.162,.75,.128],[x*.886,h-.471,.966,.012]],bone);
  });
  if (arachnid) {
    const n=motif==='web-crab'?8:motif==='pain'?12:7;
    const spot=a=>[1.123*cos(a),1.765+.976*sin(a),-.737];
    at(n,(j,a)=>{
      const key='web-'+j;
      twig(key+'-spoke',accent,[0,1.549,-.527],spot(a),.023,.018);
      if (motif!=='malice') {
        const inner=b=>[.699*cos(b),1.706+.596*sin(b),-.649];
        twig(key+'-edge',steel,spot(a),spot(a+2*PI/n),.019);
        curve(key+'-weave',steel,[[...inner(a),.012],[.613*cos(a+PI/n),1.706+.521*sin(a+PI/n),-.632,.015],[...inner(a+2*PI/n),.012]],accent,direction,6);
      }
      else plume(key+'-thorn',[0,1.541,-.591],spot(a).map((v,i)=>i === 0 ? v*.619 : i === 1 ? .529+v*.641 : v),
        spot(a),.168,body,accent);
    });
  }
  if (motif==='puppet') {
    for (const s of sides) for (const d of sides) {
      twig('thread-'+s+'-'+d,bone,[s*.99,.369,d*.681],[s*.602,2.885,d*.151],.009);
      twig('control-'+s+'-'+d,bronze,[0,2.885,0],[s*.681,2.885,d*.183],.049);
    }
  } else if (motif==='tick'||motif==='plush') {
    at(9,(j,a)=>{
      const x=.459*cos(a), h=y+.31+.53*sin(a);
      plume('fringe-'+j,[x*.541,y,-.184],[x,h,-.147],[x*1.55,h+.299,-.133],.133,body,accent);
    });
    if (motif==='tick') curve('feeding-tube',ink,[[0,y,.586,.076],[0,y-.179,.856,.05],[.119,.799,1.174,.021]],ruby);
  }
}

function snail(p) {
  const { oval, body, accent, curve, twig }=p;
  oval('shell',body,[0,1.425,-.312],[.827,.834,.526],2);
  const path=[];
  at(25,j=>{
    const a=j*.511,r=.083+j*.027;
    path.push([cos(a)*r,1.423+sin(a)*r,.204-r*r*.371,.049]);
  });
  curve('spiral',accent,path,bone,direction);
  at(9,(j,a)=>twig('spike-'+j,accent,[.721*cos(a),1.427+.721*sin(a),-.25],[1.117*cos(a),1.427+1.118*sin(a),-.27],.109,.007));
  curve('neck',midnight,[[0,.894,.176,.242],[0,1.39,.382,.206],[.193,2.213,.242,.193],[0,2.452,.326,.25]],accent);
  head(p,2.524,.352,.372,.614,'club');
  legs(p,.974,1,.236,.386,{shin:.124});
  jaws(p,1.467,.444,.67,1.113,2);
}

const coils = {
  // Segment count, displacement, compression, width, surface ornament.
  myriapod:[11,.291,1.51,.24,'legs'], fusion:[7,.288,1.96,.319,'fork'],
  dart:[6,.534,1.29,.226,'wings'], watcher:[5,.232,1.566,.374,'eyes'],
  burrow:[7,.41,1.38,.302,'hooks'], devour:[6,.196,1.617,.444,'stars'],
  dozer:[8,.223,1.471,.52,'plates'], mist:[7,.399,1.696,.367,'mist'], silk:[8,.352,1.144,.314,'silk']
};

function coil(p,motif) {
  if (motif==='snail') return snail(p);
  const { oval, body, accent, plume, curve, bead, plate }=p;
  const [n,dx,stretch,r,trait]=coils[motif];
  const spot=t=>[dx*sin(PI*2*t),.671+t*stretch,-.61+.98*t];
  // A continuous belly is essential on the wider bends between rings.
  curve('larval-belly',body,Array.from({length:n+1},(_,j)=>[...spot(j/n),r*.591]),accent);
  at(n,j=>{
    const t=j/n, [x,y,z]=spot(t);
    const width=r*(.76+.31*sin(PI*t));
    oval('larval-segment-'+j,j%2?body:accent,[x,y,z],[width,width*.86,width],1);
    for (const s of sides) {
      const key='segment-'+j+'-'+s;
      const b=x+s*width*.793;
      if (trait==='legs'||j<3) {
        curve(key+'-proleg',body,[[b,y,z,.048],[x+s*(width+.143),y-.162,z,.034],[x+s*(width+.301),y-.294,z+.179,.009]],ink);
      }
      if (trait==='plates'||trait==='hooks') {
        plume(key+'-flange',[b,y,z],[b+s*.13,y+.17,z-.06],[b+s*.368,y+.307,z-.273],.114,body,accent,'accent');
      } else if (trait==='eyes') {
        bead(key+'-socket',ink,[b,y,z+.196],.123);
        bead(key+'-eye',accent,[b,y,z+.278],.077,'eye');
      } else if (trait==='stars' && s===1) {
        at(5,(k,a)=>plume(key+'-star-'+k,[x,y,z+width],[x+.047*sin(a),y+.046*cos(a),z+width+.021],
          [x+.126*sin(a),y+.126*cos(a),z+width+.014],.039,gold,bone));
      } else bead(key+'-mark',ink,[x+s*width*.61,y,z+width*.729],.036);
    }
  });
  const h=spot(1)[1];
  head(p,h,.441,r*1.157,.463,trait==='fork'?'fork':'club');
  if (trait==='fork') for (const s of sides)
    curve('split-'+s,body,[[0,1.323,0,.16],[s*.495,1.442,-.109,.179],[s*.785,1.113,.146,.106],[s*1.024,1.563,.071,.022]],accent);
  if (trait==='wings') wings(p,h-.19,2,1.298,.383,.202);
  if (trait==='silk') {
    for (const s of sides) at(3,j=>curve('silk-'+s+'-'+j,bone,[[s*.1,h-.067,.652,.023],[s*.342,h-.418,.922,.016],
      [s*(.733+j*.177),h-.263+j*.289,1.216,.009]],steel));
  }
  if (trait==='mist') {
    for (const s of sides) {
      curve('acid-cloud-'+s,accent,[[s*.07,h-.19,.806,.051],[s*.472,h-.28,.954,.083],[s*.767,h-.084,1.056,.161],[s*.913,h+.176,1.074,.063]],mint,direction,8,'glow');
    }
    at(12,(j,a)=>oval('fume-'+j,accent,[.913*cos(a),h+.142+.486*sin(a),1.026+.152*cos(a*2)],[.142,.132,.136],0,'glow'));
  }
  if (trait==='plates') {
    plate('frontal-plate',bronze,[0,h-.328,.86],[[-.811,.192],[.811,.192],[.683,-.147],[0,-.381],[-.683,-.147]]);
    at(8,j=>p.twig('scoop-'+j,bone,[(j-3.5)*.174,h-.439,.899],[(j-3.5)*.177,h-.761,1.141],.062,.009));
  }
  if (trait==='legs') for (const s of sides) {
    const path=[];
    at(6,j=>{
      const x=s*(.842+.142*sin(j)),y=.483+j*.19,z=.112*cos(j);
      path.push([x,y,z,.115]);
      for (const d of sides) curve('outer-'+s+'-'+j+'-'+d,accent,[[x,y,z,.022],[x+.224*d,y-.128,z+.102,.007]],bone,direction,5);
    });
    curve('companion-'+s,body,path,accent);
  }
}

// Wing case curvature, head height, horn topology and leg armour.
const beetles = {
  harness:[.596,1.92,'bands',true], trident:[.526,2.34,'trident',true],
  scarabs:[.467,1.91,'sun',false], lunar:[.367,2.18,'moon',false],
  miner:[.456,2.029,'pick',false], boulder:[.379,1.467,'sphere',false],
  earwig:[.321,2.284,'forceps',false], bastion:[.646,2.079,'fort',true],
  brilliant:[.521,1.932,'jewel',false], serrata:[.437,2.08,'saw',false],
  serrated:[.421,1.913,'comb',true], cerebral:[.573,1.94,'crest',false],
  drake:[.419,2.31,'wing',false], javelin:[.463,2.27,'lance',true]
};
function beetle(p,motif) {
  const { oval, body, accent, plume, curve, twig, bead, plate, ring }=p;
  const [w,y,trait,plated]=beetles[motif];
  oval('thorax',ink,[0,y-.524,-.06],[w,.633,.48],2);
  legs(p,y-.511,3,w,1.046+w*.426,{shin:plated ? .089 : .064,plated});
  head(p,y,.247,w*.71,.35,trait==='moon'?'club':'thread');
  for (const s of sides) {
    const key='elytron-'+s;
    oval(key,body,[s*w*.466,y-.574,.112],[w*.624,.66,.419],2);
    at(3,j=>{
      const x=s*w*(.212+.246*j);
      curve(key+'-rib-'+j,j===0?accent:ink,[[x*.729,y-.171,.375,.028],[x,y-.576,.515,.024],[x*.653,y-1.124,.31,.015]],body);
    });
    if (trait==='bands'||trait==='fort') {
      at(trait==='fort'?3:5,j=>{
        const h=y-.309-j*.181;
        plate(key+'-armour-'+j, j%2?steel:accent,[s*.052,h,.493],[[0,.023],[w*.641,.136],[w*1.19,.127],[w*.919,-.031],[.091,-.123]],s);
      });
      if (trait==='fort') {
        p.box(key+'-shoulder','body',[s*.633,y-.217,.037],[.46,.456,.674],[0,0,s*.21],body);
        at(3,j=>bead(key+'-boss-'+j,accent,[s*(.496+.147*j),y-.176,.383],.069));
      }
    }
  }
  if (['saw','comb','trident','crest','lance','pick'].includes(trait)) {
    const n=trait==='trident'?3:trait==='pick'?2:1;
    at(n,j=>{
      const d=(j-(n-1)/2)*.297;
      const h=trait==='lance'?1.279:trait==='comb' ? .94 : .736;
      curve('horn-'+j,body,[[d*.521,y+.097,.463,.139],[d,y+.374,.673,.119],[d*1.291,y+h,.562,.043],[d*1.49,y+h+.177,.746,.009]],accent);
      if (trait==='comb'||trait==='saw') {
        for (const s of sides) at(6,k=>twig('serration-'+s+'-'+k,bone,[s*.032,y+.233+.092*k,.625],
          [s*(.16+.049*(k%2)),y+.337+.092*k,.647],.056,.006));
      }
      if (trait==='crest') for (const s of sides) at(4,k=>{
        const x=s*(.107+.101*k);
        oval('lobe-'+s+'-'+k,accent,[x,y+.191-.036*k,.144],[.126,.234,.258]);
      });
    });
    if (trait==='saw'||trait==='crest') jaws(p,y-.372,.464,.757,.69,4);
  } else if (trait==='sphere') {
    oval('rolled-ball','#694333',[0,2.527,.012],[.816,.812,.811],2);
    at(11,(j,a)=>bead('grit-'+j,bronze,[.704*cos(a),2.527+.68*sin(a),.407],.097));
    for (const s of sides) curve('lifting-leg-'+s,body,[[s*.213,y-.398,.076,.107],[s*.892,y+.09,0,.087],[s*.649,2.118,.096,.048]],accent);
  } else if (trait==='forceps') {
    for (const s of sides) curve('caudal-prong-'+s,body,[[s*.12,y-.881,-.047,.117],[s*.546,.656,.136,.099],[s*.132,.347,.582,.01]],accent);
  }
  if (['wing','jewel','moon','sun'].includes(trait)) {
    const wing=trait==='wing';
    wings(p,y-.21,wing?3:1,1.442,wing ? .883 : .718,wing ? .233 : .381,.108,trait==='moon'?2:1);
    if (trait==='jewel'||trait==='sun') {
      bead('sun',accent,[0,y+.62,0],.29,'eye');
      at(trait==='jewel'?8:13,(j,a)=>twig('ray-'+j,gold,[.227*cos(a),y+.62+.227*sin(a),0],[.536*cos(a),y+.62+.536*sin(a),0],.057,.006));
    }
    if (trait==='moon') ring('lunar-halo','glow',[0,y+.299,-.312],.583,[.17,0,0],.059,accent);
    if (trait==='moon'||trait==='sun') for (const s of sides) broodling(p,'drone-'+s,s*.738,.719,.642,.208,trait==='moon');
    if (wing) curve('tail',body,[[0,1.345,-.118,.154],[.41,.771,-.177,.123],[.611,.508,.348,.081],[.344,.32,.897,.012]],accent);
  }
}

function hunt(p,motif) {
  const { oval, curve, body, accent, twig, plume, ring }=p;
  const pit=motif==='pit'||motif==='trap';
  if (pit) {
    const blooming=motif==='trap', y=blooming?1.515:1.251;
    at(6,j=>ring('pit-layer-'+j,'body',[0,.297+j*.143,0],.391+j*.144,undefined,.108,j%2?'#c4934b':'#ecbd82'));
    oval('pit-body',body,[0,.969,0],[.459,.519,.485],2);
    head(p,y,.14,.406,.451);
    jaws(p,y-.327,.318,1.364,.637,6);
    if (blooming) at(10,(j,a)=>plume('corolla-'+j,[0,1.106,0],[.79*sin(a),1.51,.717*cos(a)],[1.19*sin(a),1.865,1.119*cos(a)],.197,body,accent));
    return;
  }
  const [h,reach,hooks,fan] = {
    mantis:[2.696,1.267,4,0], cleaver:[2.268,1.366,2,2], spring:[2.251,.963,3,1],
    eater:[2.114,1.12,6,0], harvest:[2.729,1.369,5,3], mimic:[2.174,1.233,4,1]
  }[motif];
  const short=motif==='eater'||motif==='mimic';
  legs(p,1.137,2,.326,1.082,{jumping:motif==='spring',shin:short ? .088 : .064});
  curve('thorax',body,[[0,1.003,-.851,.132],[0,1.206,-.312,.361],[0,1.397,-.061,short ? .364 : .144],[0,h,.192,.168]],accent);
  head(p,h,.284,short ? .427 : .336,.463,fan===3?'fork':'thread');
  if (fan) wings(p,1.94,fan,1.367,.766,.206,.13,2);
  if (short) jaws(p,h-.23,.436,.672,.49,3);
  for (const s of sides) {
    const key='pincer-raptorial-'+s;
    const y=h-.538;
    curve(key+'-coxa',body,[[s*.157,y,.093,.109],[s*.529,y-.448,.322,.144],[s*reach,y+.33,.522,.091]],accent);
    curve(key+'-tarsus',accent,[[s*reach,y+.31,.524,.052],[s*(reach-.127),y+.51,.839,.143,.079],
      [s*.687,y+.17,1.066,.088,.053],[s*.463,y-.232,1.249,.009]],bone);
    at(hooks,j=>{
      const t=j/hooks;
      twig(key+'-hook-'+j,body,[s*(.687+(reach-.821)*t),y+.176+t*.33,1.049-t*.19],
        [s*(.922+(reach-.886)*t),y-.017+t*.338,.955-t*.216],.043,.007);
    });
    // The visible inner forearm carries the comb, with a separate
    // ventral shield and paired flanges on the elongated neck.
    at(4,j=>{
      const h1=1.415+(h-1.546)*j/4;
      plume('neck-flange-'+s+'-'+j,[s*.094,h1,.061],[s*.186,h1+.07,.182],[s*.318,h1+.166,.052],.074,body,accent);
    });
    curve('carina-'+s,accent,[[s*.167,1.422,.159,.022],[s*.107,h-.632,.228,.033],[s*.174,h-.189,.372,.017]],bone);
    if (motif==='mimic') {
      plume('false-head-'+s,[0,1.131,0],[s*.491,1.692,-.538],[s*.667,2.306,-.526],.321,body,accent);
      p.bead('false-eye-'+s,gold,[s*.491,1.692,-.46],.116);
    }
  }
}

function royal(p,motif) {
  const { oval, body, accent, curve, twig, plume, bead }=p;
  const [h, girth, pairs, marks, points, eggs] = {
    larva:[1.747,.336,0,0,1,0], pupa:[2.136,.461,1,1,3,0],
    ascendant:[2.772,.413,3,3,5,0], princess:[2.411,.323,2,2,3,0],
    queen:[2.571,.545,2,1,6,3], chrysalis:[2.684,.47,3,1,5,5],
    sovereign:[2.731,.556,4,2,7,0], eclosion:[2.387,.274,2,4,0,0]
  }[motif];
  const moth=motif==='eclosion';
  const height=h-.282;
  curve('abdomen',body,[[0,.548,-.09,.121],[0,.911,-.216,girth*.94],[0,1.257,-.162,girth],[0,h-.531,0,girth*.64],[0,h,.094,.168]],accent);
  at(5,j=>{
    const r=girth*(1.016-.049*j);
    oval('abdominal-band-'+j,j%2?body:accent,[0,.798+j*.157,-.092],[r,.124,r*.88]);
  });
  legs(p,height-.226,3,girth,.834,{lift:Math.max(.21,height-.919),depth:.442});
  head(p,h,.181,.303,.547,moth?'feather':'club');
  if (pairs) wings(p,height,pairs,1.415,moth?1.272:.882,moth ? .436 : .264,.093,marks);
  if (motif!=='sovereign') {
    for (const s of sides) at(3,j=>{
      const x=s*girth*(.832-j*.096), y=1.215+j*.211;
      curve('necklace-'+s+'-'+j,accent,[[x,y,.063,.026],[x*.677,y-.046,girth*.673,.02],[0,y-.079,girth*.722,.011]],bone);
    });
  }
  at(points,(j,a)=>{
    const x=.251*cos(a),z=.123+.18*sin(a);
    twig('diadem-'+j,accent,[x,h+.102,z],[x*1.498,h+.48+.073*sin(a),z],.062,.008);
    bead('crown-jewel-'+j,gold,[x*1.478,h+.453+.069*sin(a),z],.038);
  });
  at(eggs,(j,a)=>oval('egg-'+j,bone,[.678*cos(a),.394,.608*sin(a)],[.198,.259,.192]));
  if (motif==='pupa'||moth) for (const s of sides) {
    at(moth?3:5,j=>{
      const y=moth ? .878 : 1.467;
      plume('shroud-'+s+'-'+j,[s*.133,.499,-.13+j*.067],[s*.436,y,-.107+j*.074],[s*(.642+j*.037),y+.653-j*.088,-.18+j*.09],.162,body,bone);
    });
  }
}

function flight(p,motif) {
  const { oval, body, accent, curve, bead, ring, plume }=p;
  const [h,count,spread,r,escorts]={
    riders:[2.539,2,.852,.218,2], lantern:[2.36,2,.768,.279,0], quiet:[2.162,1,.344,.182,0],
    locust:[2.616,1,.521,.176,4], ebony:[2.209,3,.927,.281,0],
    howl:[2.479,2,.66,.244,0], echo:[2.346,2,.912,.27,0]
  }[motif];
  const y=h-.438;
  const glowing=motif==='lantern';
  oval('thorax',body,[0,y,0],[.343,.421,.366],2);
  head(p,h,.306,.33,.47,glowing?'club':'thread');
  curve('abdomen',body,[[0,y,-.121,.216],[0,y-.341,-.32,r],[0,y-.691,-.46,r*1.22],[0,y-1.104,-.438,.044]],accent);
  wings(p,y,count,1.428,spread,.247,.15,2);
  legs(p,y-.091,3,.24,.792,{depth:.512,lift:1.076,jumping:motif==='locust'});
  at(escorts,(j,a)=>broodling(p,'escort-'+j,(j%2?1:-1)*(.973-.062*cos(a)),.529+.285*j,.299,.152,true));
  if (glowing) {
    bead('lantern',gold,[0,.922,-.32],.339,'eye');
    oval('aura',accent,[0,.922,-.32],[.51,.51,.51],1,'glow');
    for (const s of sides) plume('fire-'+s,[0,.663,-.307],[s*.411,1.028,-.403],[s*.532,1.726,-.455],.169,gold,ruby);
  } else if (motif==='howl') {
    oval('mouth',ink,[0,h-.149,.592],[.139,.137,.057]);
    at(3,j=>ring('wave-'+j,'glow',[0,h-.166,.802+j*.21],.201+j*.184,[.06,0,0],.023,accent));
  } else if (motif==='echo') {
    for (const s of sides) at(3,j=>ring('resonance-'+s+'-'+j,'glow',[s*(.418+.275*j),1.742,.065],.29+j*.152,[0,.978,0],.022,accent));
  } else if (motif==='ebony') {
    for (const s of sides) curve('forked-tail-'+s,body,[[0,.79,-.379,.057],[s*.396,.508,-.283,.048],[s*.646,.692,-.161,.007]],accent);
  }
}

function order(p,motif) {
  const { oval, plate, body, accent, curve, box, ring, bead, plume }=p;
  const steed=motif==='cavalry', pack=motif==='supply'||motif==='trader';
  const h=steed?2.792:pack?2.116:2.497;
  const key=motif==='leaf'||motif==='river';
  const thorax=h-.57;
  curve('chest',body,[[0,h-1.031,0,.237],[0,h-.677,.046,.331],[0,h-.362,.076,.406],[0,h-.169,.022,.175]],accent);
  oval('abdomen',ink,[0,h-1.079,-.118],[.29,.303,.37]);
  head(p,h,.145,.338,.417,key?'thread':'fork');
  legs(p,h-1.09,steed?1:2,.244,steed ? .738 : .573,{lift:steed ? .875 : .198,shin:.077,depth:.54});
  for (const s of sides) {
    const name='pincer-arm-'+s;
    const x=s*(pack ? .587 : .838);
    const target=[x,thorax-(s===1 ? .201 : .403),.534];
    curve(name,body,[[s*.245,thorax+.12,0,.121],[s*.636,thorax-.281,.097,.078],[...target,.067]],accent);
    bead(name+'-hand',accent,target,.096);
    at(3,j=>p.twig(name+'-digit-'+j,bone,target,[x+s*(.06+j*.061),target[1]-.066+j*.049,.708],.027,.006));
    if (key) {
      const water=motif==='river';
      plume('wing-'+s+'-cloak',[s*.136,h-.196,-.262],[s*.717,h-.599,-.313],[s*(water ? .887 : 1.184),water?1.278:.611,-.461],
        water ? .267 : .411,body,accent);
      if (water) at(4,j=>bead('droplet-'+s+'-'+j,accent,[s*(.884+.113*sin(j)),.551+j*.213,.181],.078,'eye'));
      else at(3,j=>plume('veil-'+s+'-'+j,[s*.394,h-.433,-.181],[s*.615,h-.77-j*.184,-.286],[s*1.09,h-.87-j*.366,-.314],.094,body,bone));
    }
    if (motif!=='illusion') {
      // Layered neck and breast plates follow the body, independently of the arms.
      at(3,j=>{
        const u=h-.512-j*.147;
        plate('chest-inlay-'+s+'-'+j,j===0?accent:body,[s*.013,u,.367-j*.029],
          [[0,.034],[.308,.137],[.237,.031],[0,-.071]],s);
      });
      const headpiece=key?ink:accent;
      curve('brow-'+s,headpiece,[[0,h+.136,.398,.034],[s*.197,h+.221,.357,.043],[s*.314,h+.26,.186,.019]],body);
    }
    if (pack) {
      const a=motif==='supply'?2:3;
      at(a,j=>{
        const loc=[s*(.486+j*.108),h-1.226+j*.439,-.261];
        box('cargo-'+s+'-'+j,'body',loc,[.528,.419,.687],[0,.13*s,.074*s],j%2?body:bronze);
        box('band-'+s+'-'+j,'accent',loc,[.077,.441,.709],[0,.13*s,.074*s],accent);
      });
      if (motif==='trader') bead('lantern-'+s,gold,[x,1.044,.61],.16,'eye');
    }
    if (steed||motif==='knight') {
      plate('shoulder-'+s,steel,[s*.328,h-.256,.108],[[0,.106],[.266,.22],[.461,-.046],[.212,-.267],[0,-.188]],s);
      plate('waist-'+s,accent,[s*.074,h-.939,.286],[[0,.112],[.247,.062],[.489,-.372],[.132,-.246]],s);
      plume('crest-'+s,[s*.076,h+.251,0],[s*.141,h+.619,-.168],[s*.271,h+.737,-.721],.124,ruby,gold);
    }
  }
  if (steed) {
    oval('mount-thorax',body,[0,1.266,0],[.539,.393,.829],2);
    oval('mount-head',body,[0,1.562,.663],[.377,.329,.386],2);
    for (const s of sides) {
      bead('mount-eye-'+s,accent,[s*.186,1.651,.964],.072,'eye');
      at(3,j=>curve('mount-leg-'+s+'-'+j,bronze,[[s*.276,1.16,(j-1)*.39,.086],[s*.923,1.09,(j-1)*.646,.077],[s*1.079,.19,(j-1)*.739,.026]],accent));
    }
  }
  if (motif==='fairy'||motif==='illusion') {
    const fairy=motif==='fairy';
    wings(p,thorax,fairy?2:3,1.389,.928,.247,.16,3);
    at(fairy?2:4,j=>ring('halo-'+j,'glow',[0,h+.059,-.28],.618+j*.201,[fairy ? .044 : j*.241,0,0],.032,accent));
    if (!fairy) at(5,(j,a)=>plume('train-'+j,[0,1.497,-.35],[.561*sin(a),.876,-.498+.245*cos(a)],[1.147*sin(a),.223,-.671+.482*cos(a)],.189,body,accent));
  }
}

function rite(p,motif) {
  const { body, accent, curve, plume, bead, ring, oval }=p;
  const [count,h,fan,n]={
    zephyr:[3,2.384,.773,7], rain:[1,2.148,.579,4], dawn:[2,2.306,1.043,8],
    blaze:[3,2.57,1.138,5], night:[4,2.547,.895,6]
  }[motif];
  const tall=motif==='blaze'||motif==='night';
  const radius=tall ? .467 : .318;
  head(p,h,.21,radius*.87,.537,tall?'fork':'feather');
  oval('midbody',body,[0,h-.489,.01],[radius,.51,radius*.819],1);
  curve('tapered-abdomen',body,[[0,h-.49,-.097,.273],[0,1.312,-.31,radius],[0,.768,-.356,radius*.671],[0,.324,-.178,.021]],accent);
  wings(p,h-.39,count,1.421,fan,.214,.155,tall?1:2);
  legs(p,h-.623,3,radius,.921,{depth:.442,lift:.751});
  ring('ritual-circle','glow',[0,1.839,-.732],1.198,[0,0,0],.029,accent);
  at(n,(j,a)=>{
    const point=(r,b=0)=>[sin(a+b)*r,1.839+cos(a+b)*r,-.731];
    const tint=motif==='night'?midnight:motif==='blaze'?gold:bone;
    plume('ritual-petal-'+j, point(.917),point(1.19,motif==='zephyr' ? .132 : 0),point(1.449),.137,accent,tint);
    bead('sigil-'+j,accent,point(.912),.054,'eye');
  });
  if (motif==='rain'||motif==='night') for (const s of sides) {
    curve('tail-ribbon-'+s,body,[[0,.778,-.332,.119],[s*.583,.341,-.314,.161],[s*1.136,.891,-.097,.041],[s*.942,1.238,.039,.009]],accent);
  }
  if (tall) jaws(p,h-.417,.296,.624,.683,1);
}

const groups = { nerve:nerves, colony, ground, coil, shell:beetle, hunt, brood:royal, flight, order, rite };
export const swarmBuilders = Object.fromEntries(Object.entries(groups).map(([name,build])=>[
  'swarm9-'+name, p=>build(p,p.anatomy.slice('swarm9-'.length))
]));
