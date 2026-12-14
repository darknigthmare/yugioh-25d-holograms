// Anatomical variations are driven by public motifs in StormProfiles.
// All points use the same local space as the joint pivots in the duel.
const { sin, cos, PI } = Math;
const sides = [-1, 1], front = [0, 0, 0], vertical = [0, 1, 0];
const ink = '#18223d', light = '#fbf6db', brass = '#efb34b', steel = '#9eb6cd';
const red = '#ee523d', ice = '#8afffd', lemon = '#fff083';
const repeat = (count, draw) => {
  for (let i = 0; i < count; i++) draw(i, 2 * PI * i / count);
};

// Broken, beveled lightning strokes follow the local tangent of the body.
function arc(p, name, start, end, size = .113, tint = p.accent) {
  const [x,y,z] = start;
  const [dx,dy,dz] = end.map((v, i) => v - start[i]);
  const l = Math.hypot(dx, dy) || 1;
  const point = (t, h) => [x + dx*t + size*h*dy/l, y + dy*t - size*h*dx/l, z + dz*t];
  const points = [start, point(.43, .85), point(.57, -.85), end];
  for (let i=0; i<3; i++) {
    p.twig(name + '-' + i, tint, points[i], points[i+1], size*.34, i === 2 ? .009 : size*.35, 'eye');
  }
}

function spark(p, name, pos, r, count, tint = p.accent) {
  p.oval(name + '-core', tint, pos, [r*.46, r*.46, r*.29], 1, 'eye');
  repeat(count, (i, a) => {
    p.plume(name + '-spoke-' + i, pos,
      [pos[0]+sin(a)*r*.46, pos[1]+cos(a)*r*.46, pos[2]],
      [pos[0]+sin(a)*r, pos[1]+cos(a)*r, pos[2]], r*.15, tint, light, 'eye');
  });
}

function pupils(p, name, x, y, z, size, iris = p.accent) {
  for (const s of sides) {
    const at = (u, v, w) => [s*(x + u*size), y + v*size, z + w*size];
    p.oval(name + '-eye-' + s, ink, at(0,0,0), [size,size*1.1,size*.64], 1, 'dark');
    p.oval(name + '-iris-' + s, iris, at(.018,.035,.43), [size*.69,size*.79,size*.33], 0, 'eye');
    p.oval(name + '-pupil-' + s, ink, at(.018,.064,.71), [size*.26,size*.57,size*.127], 0, 'dark');
    p.bead(name + '-glint-' + s, light, at(-.255,.352,.79), size*.184, 'eye');
  }
}

function conductorWings(p, y, n, rise, length, width = 1.43) {
  for (const s of sides) {
    const name = 'wing-' + s + '-storm-';
    const elbow = [s*.991, y+rise*.64, -.41];
    p.curve(name + 'leading-edge', p.body, [[s*.223,y,-.195,.132], [...elbow,.128],
      [s*width, y+rise, -.53,.025]], p.accent);
    repeat(n, i => {
      const t = i/(n-1);
      const x = .371 + .945*t;
      p.plume(name + 'vane-' + i, [s*x,y+rise*(.08+t*.75),-.34-.13*t],
        [s*(x+.127),y+rise*t-length*.36,-.599],
        [s*(x+.188),y+rise*t-length*(1-.41*t),-.756+.038*t],
        .149, i%2 ? p.accent : p.body, light);
    });
  }
}

function pilot(p, y, z, color) {
  const { oval, twig, plume } = p;
  oval('pilot-jacket', color, [0,y+.34,z], [.221,.319,.164]);
  twig('pilot-collar',color,[0,y+.469,z],[-.132,y+.736,z],.119);
  oval('pilot-helmet', ink, [-.142,y+.798,z+.052],[.209,.235,.213]);
  oval('pilot-visor', ice, [-.142,y+.804,z+.214],[.186,.066,.059],1,'eye');
  plume('pilot-scarf', [0,y+.56,z], [.264,y+.561,z-.24], [.727,y+.607,z-.584], .077, red, brass);
  for (const s of sides) {
    twig('pilot-knee-' + s, ink, [s*.1,y+.15,z], [s*.351,y-.111,z+.25], .127,.101);
    twig('pilot-boot-' + s, color, [s*.351,y-.111,z+.25], [s*.412,y-.368,z+.158],.105,.072);
    twig('pilot-sleeve-' + s, color,[s*.157,y+.467,z],[s*.221,y+.321,z+.378],.082,.054);
    p.curve('pilot-rein-' + s, brass, [[s*.221,y+.321,z+.378,.023],[s*.326,y+.209,z+.567,.022],
      [s*.238,y+.101,z+.805,.027]]);
  }
}

function wild(p) {
  const { is, has, oval, plume, curve, body, accent, twig, bead, ring, box } = p;
  const tall = is('giraffe'), hoof = tall || is('horse'), cat = is('tiger','lion'), squat = is('lizard','puppy');
  const h = tall ? 1.61 : hoof ? 1.487 : squat ? 1.046 : cat ? 1.368 : 1.256;
  const y = tall ? 3.13 : hoof ? 2.371 : squat ? 1.729 : cat ? 1.956 : 1.875;
  const foot = hoof ? .116 : squat ? .195 : .147;
  const w = cat ? .541 : squat ? .508 : .439;
  const head = hoof ? .335 : .448;
  curve('arched-back', body, [[0,h,-.894,w*.41],[0,h-.047,-.533,w],[0,h,.024,w*.825],
    [0,h+.033,.438,w*1.042],[0,h+.277,.618,w*.781]],body,undefined,14);
  curve('raised-neck', body, [[0,h+.028,.433,w*.752],[0,(y+h)*.5,.516,tall ? .178 : .314],
    [0,y,.683,head*.726]], accent, undefined,12);
  for (const s of sides) {
    for (const fore of [true,false]) {
      const z = fore ? .485 : -.599;
      const key = (fore ? 'fore-' : 'hind-') + s;
      const pawX = s*(squat ? .657 : .444);
      const pawZ = z + (s === 1 ? .178 : -.161) + (fore ? .16 : -.053);
      const kick = fore && s === 1 && (is('horse','wolf','tiger','fox') || has('beacon')) ? .34 : 0;
      curve(key + '-limb', body, [[s*.237,h,z,fore ? .231:.27],[pawX*.92,h*.648,z+(fore?-.104:.21),.153],
        [pawX,h*.367+kick*.67,z+(fore ? .118:-.163),foot*.757],[pawX,.168+kick,pawZ,foot*.72]], ink, vertical,10);
      oval(key + '-pad', hoof?ink:accent,[pawX,.184+kick,pawZ+.061],[foot*1.21,.121,foot*1.27]);
      if (!hoof) repeat(3, j => bead(key+'-toe-'+j, light,[pawX+(j-1)*foot*.604,.162+kick,pawZ+foot*1.38],.054));
    }
    const ear = [s*head*.646, y+.173, .593];
    plume('ear-' + s, ear, [s*head,y+.304,.527], [s*(tall ? .665:.496), y+(is('jackal','fox') ? .692:.444),.46],
      has('beacon') ? .241:.126,body,accent);
    if (tall) {
      twig('ossicone-' + s,brass,[s*.161,y+.162,.648],[s*.197,y+.563,.581],.064,.043);
      bead('ossicone-tip-' + s,ink,[s*.197,y+.563,.581],.081);
      repeat(6, i => oval('patch-'+s+'-'+i,accent,[s*.162,1.869+i*.186,.543+.04*(i%2)],[.046,.078,.082],0));
    }
    if (is('tiger','wolf') || has('wire')) {
      repeat(4, i => plume('flank-'+s+'-'+i,[s*w*.611,h+.273,-.479+i*.229],
        [s*w*.939,h+.038,-.546+i*.229],[s*w*.78,h-.249,-.574+i*.229],.066,is('tiger')?ink:accent,accent));
    }
    if (is('lizard')) {
      repeat(6, i => plume('basalt-'+s+'-'+i,[s*.21,h+.155,-.682+i*.185],
        [s*.501,h+.666,-.685+i*.185],[s*.788,h+1.037-i*.061,-.842+i*.196],.163, ink, accent));
      arc(p,'fault-'+s,[s*.426,h,.51],[s*1.32,.196,.736],.132);
    }
    if (has('wire')) {
      curve('electrode-loop-'+s,steel,[[s*.34,h+.152,.39,.042],[s*.941,2.1,.287,.05],
        [s*1.173,1.33,-.184,.054],[s*.345,1.142,-.592,.038]],accent);
      arc(p,'field-'+s,[s*.765,1.956,.508],[s*1.368,.837,-.246]);
    }
  }
  oval('skull',body,[0,y,.753],[head,head*.952,.344],2);
  pupils(p,'wild',head*.539,y+.013,1.022,.114);
  oval('snout',light,[0,y-.171,1.074],[head*.711,hoof ? .226:.149,hoof ? .278:.184]);
  oval('nose',ink,[0,y-.102,hoof?1.336:1.248],[.107,.071,.061]);
  if (is('lion')) repeat(13,(i,a) => {
    const at = (r,dz) => [sin(a)*r, y+cos(a)*r, .62+dz];
    plume('mane-'+i,at(.231,0),at(.566,-.115),at(i%2 ? .72:.848,-.224),.171,i%2?brass:body,accent);
  });
  if (has('negative','positive')) {
    box('ionic-sign-horizontal','eye',[0,y+.239,1.051],[.276,.053,.045],front,lemon);
    if (has('positive')) box('ionic-sign-vertical','eye',[0,y+.239,1.051],[.053,.241,.045],front,lemon);
  }
  if (has('star','beacon')) spark(p,'signal',[0,y+.502,.78],.314,has('star')?5:7);
  if (has('coils')) repeat(4,i=>ring('mane-band-'+i,'accent',[0,1.723+i*.142,.56],.285,undefined,.037,brass));
  if (has('rider')) pilot(p,h+.528,-.211,brass);
  if (has('wings','drake')) conductorWings(p,1.839,has('drake')?5:8,.871,.773);
  const plumeTail = is('fox','puppy');
  curve('waving-tail', body, [[0,h,-.702,.139],[.477,h+.091,-1.088,plumeTail ? .247:.127],
    [.864,h+.59,-1.174,plumeTail ? .287:.112],[1.113,h+.911,-.89,.083],[1.26,h+1.081,-.63,.011]], accent);
  if (!tall && y<=1.956 && !is('lizard')) arc(p,'spark',[1.1,h+.875,-.89],[.726,h+1.353,-.728],.083,lemon);
}

function burrow(p) {
  const { is, has, body, accent, oval, curve, twig, ring, plume, bead } = p;
  const mole=is('mole'), squirrel=is('squirrel'), y = mole ? 1.556 : squirrel ? 1.78 : 1.913;
  oval('haunches', body,[0,.86,-.068],[.605,.689,.488],2);
  oval('tummy',light,[0,.941,.243],[.434,.511,.258],1);
  oval('round-head',body,[0,y,.127],[.668,.58,.553],2);
  if (is('lemur','cat')) for(const s of sides) oval('dark-mask-'+s,ink,[s*.293,y,.521],[.276,.219,.146]);
  pupils(p,'kit',.28,y+.01,.612,.138);
  oval('muzzle',light,[0,y-.211,.599],[.305,.164,.183]);
  bead('snout',mole?'#ee8989':ink,[0,y-.157,.76],mole ? .133:.092);
  for (const s of sides) {
    if (is('cat')) {
      plume('feline-ear-'+s,[s*.278,y+.213,.115],[s*.457,y+.521,.115],[s*.611,y+.924,.088],.216,body,accent);
      repeat(3,i=>twig('whisker-'+s+'-'+i,ink,[s*.229,y-.202,.716],[s*.779,y-.057-i*.122,.664],.015,.009));
      bead('bell-'+s,brass,[s*.274,y-.475,.448],.141);
    } else {
      const height=is('pika') ? .373:.252;
      oval('auricle-'+s,body,[s*.473,y+.372,.012],[.237,height,.132]);
      oval('inner-ear-'+s,accent,[s*.473,y+.371,.108],[.16,height*.715,.076],0);
    }
    if (has('glide')) plume('wing-'+s+'-web',[s*.303,1.79,-.193],[s*.818,1.708,-.167],
      [s*1.266,.652,-.188],.354,body,accent);
    const hand = [s*(mole ? .734:.506),mole?1.191:is('pika')?1.532:1.049,.541];
    twig('forearm-'+s, body, [s*.414,1.271,.086], hand, .163,.127);
    oval('palm-'+s,accent,hand,[.215,.218,.193]);
    repeat(3,i=>twig('talon-'+s+'-'+i,light,[hand[0]+.116*(i-1),hand[1],.646],
      [hand[0]+.16*(i-1),hand[1]-(mole ? .359:.159),.831],.064,.011));
    oval('foot-'+s,body,[s*.369,.24,.167],[.242,.171,.344]);
    if (has('tuft')) for(let i=0;i<3;i++) plume('tuft-'+s+'-'+i,[s*.122,y+.451,.143],[s*.251,y+.617,.041],
      [s*(.147+i*.088),y+.864,-.14],.101,accent,light);
  }
  if (mole) arc(p,'tunnel',[0,.397,.376],[-1.331,.159,.372],.212);
  else {
    const thick = squirrel ? .325 : .116;
    curve('curled-tail', body, [[0,.716,-.29,.156],[.747,.434,-.686,thick],
      [1.124,1.288,-.941,thick],[.979,2.282,-.665,thick*.92],[.744,2.583,-.482,.032]], accent);
    if (has('bands')) repeat(6,i=>ring('tail-band-'+i,'dark',[1.11,1.186+i*.153,-.926+i*.024],.111,undefined,.031,ink));
    if (has('bush')) repeat(6,i=>plume('tail-tuft-'+i,[.994,.82+i*.204,-.762],
      [1.291,.969+i*.204,-.786],[1.464,1.169+i*.204,-.663],.111,body,light));
  }
}

function sky(p) {
  const { is, has, body, accent, oval, plume, curve, twig, bead, ring } = p;
  const ground = is('kiwi','penguin','dodo','pheasant');
  const h = ground ? 1.174 : 1.794, y = ground ? 1.91 : 2.269;
  const bill = is('kiwi','woodpecker') ? 1.395 : is('dodo') ? 1.284 : .987;
  const down = is('kiwi') ? .546 : is('falcon','crow','dodo') ? .375 : .163;
  const w = is('penguin','dodo') ? .583 : .424;
  oval('breast', body,[0,h,.04],[w,.67,.491],2);
  oval('bib',light,[0,h-.028,.335],[w*.727,.536,.262]);
  oval('head',body,[0,y,.291],[w*.866,.428,.442],2);
  pupils(p,'bird',w*.463,y+.071,.62,.107);
  curve('bill', is('kiwi') ? light : brass,[[0,y,.483,.149],[0,y-.036,.752,is('dodo') ? .29:.153],
    [0,y-.064,bill-.101,.126],[0,y-down,bill,.011]],ink,vertical,12);
  for (const s of sides) {
    const z = .128 + s*.154;
    curve('ankle-'+s,brass,[[s*.212,h-.37,-.112,.105],[s*.288,h-.657,-.16,.077],
      [s*.299,ground ? .183:h-.792,z,.057]],brass);
    repeat(3,i=>curve('claw-'+s+'-'+i,brass,[[s*.299,ground ? .183:h-.792,z,.057],
      [s*.302+(i-1)*.117,ground ? .141:h-.777,z+.169,.038],
      [s*.286+(i-1)*.167,ground ? .099:h-.912,z+.282,.012]],ink,vertical,6));
    if (ground) {
      const key='wing-'+s+'-flipper';
      curve(key,body,[[s*.24,h+.38,-.212,.161],[s*.667,h+.18,.024,.196,.112],
        [s*.897,h-.274,.278,.043]],accent,vertical);
      if (has('whips')) {
        const points = [[s*.887,h-.261,.264],[s*1.369,h-.354,.475],[s*1.381,h+.611,.257],[s*.957,h+.993,.055]];
        for (let i=0;i<3;i++) arc(p,key+'-whip-'+i,points[i],points[i+1],.112,lemon);
      }
    }
    if (has('scythe')) plume('sickle-'+s,[s*.243,2.38,.127],[s*.624,2.801,.031],[s*.93,3.126,-.348],.153,accent,ice);
    if (has('darts')) repeat(3,i=>arc(p,'darts-'+s+'-'+i,[s*(.437+i*.238),1.713,-.582],
      [s*(.612+i*.26),1.023,.824],.083,lemon));
    if (has('scroll')) {
      twig('scroll-'+s,light,[s*.398,1.034,.456],[s*.328,1.688,.512],.078,.084);
      plume('crest-'+s,[s*.132,2.134,.222],[s*.208,2.522,.061],[s*.337,2.652,-.197],.122,accent,brass);
    }
    if (has('protect')) ring('ward-'+s,'glow',[0,1.133,0],1.076,[PI/2,s*.427,0],.062,accent);
  }
  if (!ground) conductorWings(p,1.85,is('falcon')?7:5,has('fog') ? .253:has('scythe')?1.029:.685,.769);
  const n = has('fan') ? 15 : is('crow') ? 7 : 5;
  repeat(n,i=>{
    const f=i*2/(n-1)-1;
    const spread = has('fan') ? 1.359 : .56;
    const yTip = has('fan') ? 2.917-.987*f*f : h-.53+.238*f*f;
    plume('tail-'+i,[0,h,-.213],[f*spread*.489,(yTip+h)*.5,-.759],
      [f*spread,yTip,-1.318],.143,i%2?body:accent,light);
    if (has('fan')) bead('tail-eye-'+i,brass,[f*spread*.86,yTip-.216,-1.098],.068);
  });
  if (has('rider')) pilot(p,2.389,-.51,red);
  if (has('fog')) repeat(4,i=>ring('mist-'+i,'glow',[0,.448+i*.136,0],.681+i*.197,[1.49,.12*i,.022],.066,light));
  if (has('stripes','plumes')) repeat(6,i=>plume('crest-'+i,[0,2.484,.235],[.065*i-.156,2.761,.085],
    [i*.125-.316,3.021-.064*i,-.41],.117,i%2?body:accent,red));
}

function current(p) {
  const { is, body, accent, oval, plume, curve, twig, bead, ring } = p;
  if (is('snail')) {
    oval('foot',body,[0,.517,.142],[.574,.36,1.117],2);
    oval('shell', accent, [0,1.318,-.278],[.686,.824,.839],2);
    curve('neck',body,[[0,.478,.616,.37],[0,1.121,.828,.251],[0,1.574,.834,.315]],light);
    for(const s of sides) {
      const coil=[];
      repeat(25,i=>{
        const t=i/24,a=11*t,r=.051+.724*t;
        coil.push([s*(.699-.416*t*t),1.318+r*sin(a),-.278+r*cos(a),.038+.037*t]);
      });
      curve('spiral-'+s,brass,coil,ink,[1,0,0],7);
      twig('eyestalk-'+s,body,[s*.154,1.54,.858],[s*.471,2.31,.96],.089,.061);
      bead('snail-eye-'+s,ink,[s*.471,2.31,.96],.151);
      bead('snail-iris-'+s,lemon,[s*.471,2.311,1.058],.098,'eye');
      arc(p,'slime-'+s,[s*.271,.483,1.057],[s*.838,.222,1.334],.092);
    }
    p.grin(.172,1.436,1.091);
    return;
  }
  const eel = is('eel'), veil = is('betta'), h=eel?2.185:1.662;
  if(eel) {
    curve('muscular-body',body,[[0,h,.736,.326],[-.637,1.757,.098,.286],[-.404,1.246,-.483,.241],
      [.581,1.06,-.617,.193],[.868,.633,-.308,.155],[.424,.274,.566,.083],[-.619,.285,.789,.021]],accent,vertical,13);
    repeat(7,i=>plume('ridge-'+i,[-.34-i*.034,1.945-i*.101,.332-i*.115],
      [-.834,2.132-i*.143,.138-i*.132],[-1.135,2.391-i*.163,.021-i*.128],.12,body,accent));
  } else {
    const w=veil ? .368:.497;
    curve('fusiform-body',body,[[0,h,.739,w*.59],[0,h,.326,w,.62],[.143,h-.11,-.144,w*.772,.41],
      [.515,h-.212,-.665,.112,.128]],accent,undefined,16);
    const count=veil?11:is('tuna')?5:7;
    repeat(count,i=>{
      const t=2*i/(count-1)-1;
      const end=veil?1.09-.174*t*t:is('tuna') ? .762+.542*t*t:1.117;
      plume('tail-fin-'+i,[.513,h-.214,-.65],[.845,h-.133+t*.532,-.894],
        [end,h-.203+t*.871,-1.239],.159,i%2?accent:body,ice);
    });
    repeat(6,i=>plume('dorsal-'+i,[.03+.041*i,h+.459-i*.087,.462-i*.181],
      [.071*i,h+.66-i*.074,.342-i*.187],[.032+.124*i,h+(is('beryx')?1.16:.92)-i*.095,.187-i*.183],
      .104,body,accent));
  }
  oval('head',body,[0,h,.738],[.437,.409,.433],2);
  pupils(p,'fish',.273,h+.066,1.038,.106);
  oval('lip',ink,[0,h-.116,1.119],[.199,.068,.071],1);
  for(const s of sides) {
    repeat(veil?6:3,i=>plume('fin-'+s+'-'+i,[s*.268,h-.083,.633],
      [s*.694,h-.202-i*.064,.221],[s*(veil?1.274:.894),h-.148-i*.137,-.339],.101,body,accent));
    if(eel) arc(p,'eel-discharge-'+s,[s*.352,h+.087,.67],[s*1.281,1.214,.689],.179,lemon);
    if(!eel) repeat(4,i=>bead('lateral-line-'+s+'-'+i,light,[s*(.463-.01*i)+i*.017,h+.059-i*.05,.463-i*.176],.069,'eye'));
  }
}

function wyrm(p) {
  const { is, has, body, accent, oval, curve, plume, ring, bead, twig } = p;
  const many=is('trine','twin'), count=is('trine')?3:is('twin')?2:1;
  const big=is('giant'), winged=has('feather','night','jet','bolts','crown','fork','regal');
  const w=big ? .673:many ? .569:.466;
  const h = is('hatch') ? 1.194 : big ? 1.546 : 1.458;
  curve('wyrm-trunk', body, [[-.21,.441,-.381,.214],[0,h-.579,-.211,w*.887],
    [0,h,.036,w],[0,h+.474,.068,w*.747]],accent,undefined,13);
  curve('coil-tail', body, [[-.151,.577,-.276,.276],[-.772,.388,-.271,.242],
    [-.541,.347,.671,.204],[.557,.366,.852,.155],[1.046,.681,.374,.101],[.964,.914,-.461,.023]],accent,vertical,11);
  repeat(5,i=>oval('scute-'+i,i%2 ? accent : light,[0,h-.495+i*.186,w*.876-.046*Math.abs(i-2)],
    [w*(.44+.055*i),.134,.121],0));
  if (winged) conductorWings(p,2.25,has('feather')?8:5,has('night')?1.119:.726,.937);
  for(const s of sides) {
    if(!is('mist','hatch')) {
      curve('front-leg-'+s,body,[[s*w*.754,h+.131,.038,.214],[s*.789,h-.213,.278,.142],[s*.77,h-.334,.752,.149]],accent);
      repeat(3,i=>twig('talon-'+s+'-'+i,light,[s*.767+(i-1)*.085,h-.311,.693],
        [s*.758+(i-1)*.15,h-.545,.98],.063,.008));
    }
    if(has('fortress','kaiju')) repeat(5,i=>plume('spine-'+s+'-'+i,[s*.412,h-.371+i*.214,-.183],
      [s*(.682+i*.081),h+i*.285,-.391],[s*(1.051+i*.102),h+.172+i*.382,-.483],
      has('kaiju') ? .237:.147,has('kaiju')?accent:ink,steel));
    if(has('ribbon','roar')) repeat(3,i=>curve('wisp-'+s+'-'+i,accent,[[s*.192,1.754+i*.144,-.141,.053],
      [s*.89,1.736+i*.249,-.222,.088],[s*1.203,2.144+i*.277,-.41,.054],[s*1.369,2.157+i*.291,-.842,.008]],light));
  }
  repeat(count,i=>{
    const f=i-(count-1)/2;
    const x=f*(count===2?1.153:.819);
    const y=h+(big?1.521:is('hatch') ? .947:1.31)-.312*Math.abs(f);
    const z=.551-.183*Math.abs(f), key='head-'+i;
    const shade=has('split')&&i===1?light:body;
    const r=many ? .336:big ? .518:.439;
    curve(key+'-neck',shade,[[x*.236,h+.139,.075,.264],[x*.647,h+.579,.003,.228],
      [x,y-.336,.136,.207],[x,y,z,.231]],shade,undefined,11);
    oval(key+'-brow',shade,[x,y,z],[r,.328,.318],1);
    oval(key+'-snout',has('bone')?light:shade,[x,y-.096,z+.272],[r*.64,.168,.337],1);
    const gape=has('roar') ? .467:.231;
    oval(key+'-mouth',ink,[x,y-gape*.72,z+.349],[r*.538,gape*.416,.211],0);
    oval(key+'-chin',accent,[x,y-gape-.043,z+.241],[r*.571,.086,.371],0);
    for(const s of sides) {
      bead(key+'-socket-'+s,ink,[x+s*r*.631,y+.044,z+.228],.101);
      bead(key+'-iris-'+s,lemon,[x+s*r*.623,y+.045,z+.302],.062,'eye');
      twig(key+'-fang-'+s,light,[x+s*r*.356,y-.177,z+.459],[x+s*r*.359,y-.315,z+.471],.041,.006);
      plume(key+'-horn-'+s,[x+s*r*.427,y+.176,z-.051],[x+s*r*.823,y+.454,z-.272],
        [x+s*r*1.276,y+(has('fork','kaiju') ? .831:.582),z-.498],.116,accent,light);
      if(has('hydra','split','bolts')) arc(p,key+'-whisker-'+s,[x+s*r*.521,y-.091,z+.353],
        [x+s*.571,y-.325,z+.845],.061);
      if(has('bone')) twig(key+'-rib-'+s,light,[x*.37+s*.107,h+.316,.249],[x+s*.22,y-.212,.356],.072,.044);
    }
    if (has('crown','regal')) {
      ring(key+'-diadem','accent',[x,y+.186,z],.234,undefined,.039,brass);
      repeat(5,(k,a)=>twig(key+'-jewel-'+k,brass,[x+.208*sin(a),y+.192,z+.208*cos(a)],
        [x+.287*sin(a),y+.481,z+.287*cos(a)],.064,.008));
    }
    if(has('helm','jet')) repeat(4,j=>ring('coil-'+j,'accent',[0,h+.465+j*.151,.1],.271,undefined,.043,j%2?steel:accent));
  });
  if (has('cube')) repeat(4,i=>p.box('frame-'+i,'eye',[0,1.39,.015],[1.604,.026,.057],[0,0,i*PI/4],accent));
  if (has('roar')) spark(p,'blast',[0,h+1.207,1.204],.276,7,lemon);
}


function liveWire(p) {
  const {oval,bead,twig,curve,plume,ring,body,accent,is,has} = p;
  const twins = has('twins'), wide = is('cloud','puff');
  const offsets = twins ? [-.562,.562] : [0];
  for (const x of offsets) {
    const k=twins ? .58:1, h=1.77+x*.48, tag='plasma-'+x+'-';
    const at = (u,v,z) => [x+u*k,h+v*k,z*k];
    const radius=wide ? .822:.593;
    oval(tag+'sheath',body,at(0,0,0),[radius*k,.733*k,.547*k],2);
    oval(tag+'mask',ink,at(0,.05,.318),[.532*k,.414*k,.267*k],1,'dark');
    curve(tag+'plasma',body,[[...at(-.079,-.26,0),.392*k],[...at(.1,-.77,0),.247*k],
      [...at(-.196,-1.13,-.186),.124*k],[...at(.232,-1.468,-.353),.012]],accent);
    for(const s of sides) {
      const n=tag+s;
      oval(n+'-eye',accent,at(s*.201,.124,.561),[.091*k,.133*k,.058*k],1,'eye');
      bead(n+'-glint',light,at(s*.217,.175,.608),.033*k,'eye');
      const elbow=at(s*.787,-.354,.062);
      const hand=at(s*(wide ? .861:1.034),is('reactor') ? .513:.01+s*.172,.454);
      arc(p,n+'-pulse',at(s*.41,-.034,0),elbow,.089*k);
      twig(n+'-arm',body,elbow,hand,.117*k,.193*k);
      bead(n+'-palm',accent,hand,k*(is('reactor') ? .315:.197));
      if(!twins) for(const j of [-1,0,1]) {
        const height=has('fin') ? .484:has('ears') ? .818:has('jet')?-.274:.251;
        plume(n+'-flare-'+j,at(s*.291,.193,-.136),at(s*.676,.413+j*.206,-.16),
          at(s*(1.145-.128*j*j),height+j*.395,-.283),.135,body,accent);
      }
    }
    if (has('horns','bolt','charge','giant')||twins) for(const s of sides) {
      curve(tag+'-crest-'+s,accent,[[...at(s*.213,.47,0),.185*k],[...at(s*.552,.937,.165),.114*k],
        [...at(s*(has('charge') ? .91:.461),has('horns')?1.68:1.226,-.169),.008]],light);
    }
    if(twins) spark(p,tag+'magic',at(0,.753,.281),.147,5);
  }
  if (has('rain','capacitor','fan')) {
    repeat(has('fan')?7:5,(i,a)=>{
      if(has('fan')) plume('foil-'+i,[0,2.38,-.373],[sin(a)*.614,2.56+cos(a)*.452,-.281],[sin(a)*1.224,2.56+cos(a)*1.082,-.18],.29,accent,ice);
      else if(has('rain')){
        oval('cloud-'+i,light,[sin(a)*.68,2.373+cos(a)*.283,-.072],[.414,.351,.322],1);
        plume('drop-'+i,[(i-2)*.337,1.086,.16],[(i-2)*.337,.683,.23],[(i-2)*.337,.291+.156*sin(a),.28],.059,ice,accent,'eye');
      }else {
        twig('battery-'+i,steel,[sin(a)*.39,2.308,cos(a)*.309],[sin(a)*.39,2.786,cos(a)*.309],.132);
        bead('tip-'+i,accent,[sin(a)*.39,2.786,cos(a)*.309],.101);
      }
    });
  } else if(has('spring','lens','cage')) {
    repeat(has('cage')?5:3,i=>ring('coil-'+i,'accent',[0,has('spring')?2.54+.228*i:1.82,has('lens') ? .521+.145*i:0],
      has('spring') ? .481-i*.085:has('lens') ? .354:.949,has('spring')?undefined:has('lens')?front:[0,.629*i,0],.042,accent));
    if(has('lens')) bead('lens',lemon,[0,1.842,.831],.272,'eye');
  } else if(!twins) {
    if(has('leaf','ears','fin')) repeat(has('leaf')?5:3,i=>plume('crown-'+i,[0,2.289,.022],
      [.191*(i-1),2.82,-.027],[(i-1)*.339,3.349-i*.117,has('fin')?-.883:.021],.162,accent,light));
    if(has('jet')) for(const s of sides) twig('exhaust-'+s,steel,[s*.304,2.297,-.21],[s*.842,2.72,-.422],.121,.264);
    if(has('bolt','giant')) spark(p,'power',[0,2.529,.177],has('giant') ? .516:.263,has('giant')?8:4);
  }
}

function apparatus(p) {
  const {box,bead,oval,twig,ring,body,accent,is,has} = p;
  if (is('palm')) {
    const tilt=has('jolt') ? .263:-.171;
    twig('cuff',ink,[0,.215,-.332],[0,1.321,0],.508,.293);
    repeat(4,i=>ring('band-'+i,'accent',[0,.36+.22*i,-.308+.066*i],.494-.037*i,[1.26,0,0],.059,i%2?steel:accent));
    oval('palm',body,[0,1.731,0],[.75,.766,.369],2);
    ring('emblem','accent',[0,1.716,.347],.383,front,.053,steel);
    spark(p,'emitter',[0,1.716,.416],.363,has('jolt')?6:4);
    repeat(5,i=>{
      const thumb=i===4, x=thumb?-.566:(i-1.5)*.352;
      const base=[x,thumb?1.478:2.132,0], joint=[x*1.35+(thumb?-.319:tilt),thumb?1.835:2.735-.117*x*x,.089];
      const tip=[joint[0]+(thumb?-.057:tilt*.766),joint[1]+(thumb ? .31:.508-.414*x*x),thumb ? .629:has('conduit') ? .56:.226];
      twig('finger-'+i,body,base,joint,.201,.147);
      bead('joint-'+i,steel,joint,.168);
      twig('pad-'+i,body,joint,tip,.128,.145);
      bead('contact-'+i,accent,tip,.126);
      arc(p,'static-'+i,tip,[tip[0]-.143,tip[1]+.395,tip[2]+.133],.071);
    });
    return;
  }
  const twin=is('speaker','motor'), portal=is('portal');
  const width=portal ? .911:twin ? .412:.562;
  for (const x of twin?[-.614,.614]:[0]) {
    const y=1.71+x*(is('motor') ? .455:.132);
    if(!portal) box('chassis-'+x,'body',[x,y,-.041],[width*2,1.625,.689],front,body);
    const rows=is('speaker')?2:1;
    repeat(rows,i=>{
      const h=y+(rows>1 ? .389-.762*i:0);
      if(!portal) twig('driver-'+x+i,ink,[x,h,.293],[x,h,.449],width*.97,width*.76,'dark');
      repeat(3,j=>ring('loop-'+x+i+j,'accent',[x,h,.435-j*.052],width*(.928-.155*j),front,.034,j%2?steel:accent));
      spark(p,'signal-'+x+i,[x,h,.474],width*.439,5);
    });
    if(is('clip')) {
      repeat(3,i=>box('meter-'+i,'accent',[(i-1)*.196,1.082,.418],[.121,.306-.047*i,.096],front,accent));
      twig('stem',steel,[.392,2.45,0],[.392,3.349,0],.062);
      p.plume('flag',[.392,3.349,0],[.96,3.084,.163],[.989,2.699,.261],.226,body,accent);
    }
    if(is('motor')) repeat(6,(i,a)=>box('tooth-'+x+i,'accent',[x+.377*sin(a),y+.377*cos(a),.354],[.132,.216,.122],[0,0,-a],steel));
  }
  for(const s of sides) {
    const end=[s*1.129,is('effigy')?2.426:1.231+s*.369,-.168];
    twig('lever-'+s,body,[0,2.09,-.18],end,.151,.117);
    bead('joint-'+s,accent,end,.179);
    arc(p,'wire-'+s,end,[s*.601,.346,.305],.126);
    if(portal||is('node','effigy'))repeat(4,i=>{
      const a=i*.821+.259;
      const pos=[s*1.103*sin(a),1.71+1.12*cos(a),.173];
      twig('rail-'+s+i,steel,[s*.39*sin(a),1.71+.476*cos(a),-.051],pos,.046);
      if(portal)bead('relay-'+s+i,accent,pos,.139);
      else box('coupler-'+s+i,'body',pos,[.382,is('node') ? .336:.127,.218],[0,0,is('node')?0:s*a],body);
    });
    if(is('effigy')) twig('pole-'+s,brass,[0,.116,0],[s*.168,3.222,0],.091,.056);
    if(is('saber')) p.plume('rail-'+s,end,[s*.957,2.397,.084],[s*.736,3.786,.041],.227,steel,accent);
  }
}


function relay(p) {
  const {oval,bead,plume,curve,ring,twig,body,accent,is} = p;
  const tall=is('ferret','lynx'), round=is('hamster'), h=tall?2.135:1.824;
  oval('torso',body,[0,1.103,-.183],[round ? .737:.492,tall ? .947:.772,.541],2);
  oval('bib',light,[0,.991,.113],[round ? .561:.369,tall ? .717:.566,.301],1);
  oval('head',body,[0,h,.163],[.766,.671,.682],2);
  pupils(p,'relay',.298,h+.089,.748,.149);
  bead('nose',ink,[0,h-.107,.929],.092,'dark');
  p.grin(0,h-.209,.926);
  for(const s of sides) {
    oval('cheek-'+s,light,[s*.209,h-.196,.706],[.284,.221,.243],1);
    const ear=[s*.583,h+.487,.084];
    if(is('lynx')) {
      plume('pinna-'+s,[s*.35,h+.21,.097],ear,[s*.897,h+1.106,-.113],.298,body,ink);
      repeat(3,i=>twig('whisker-'+s+i,accent,[s*.367,h-.18,.778],[s*1.163,h-.437+i*.23,.932],.025,.007,'eye'));
    } else {
      const r=is('mouse') ? .416:round ? .213:.283;
      oval('pinna-'+s,body,ear,[r,r,.173],1);
      oval('lining-'+s,accent,[ear[0],ear[1],.216],[r*.774,r*.766,.064],1);
    }
    const foot=[s*.367,.207,.064+s*(tall ? .282:.064)];
    oval('paw-'+s,body,foot,[.272,.185,.347],1);
    repeat(3,i=>bead('toe-'+s+i,light,[foot[0]+(i-1)*.111,.178,foot[2]+.272],.083));
    const hand=[s*(round ? .288:.872),h-.651+s*(round?0:.267),.583];
    curve('limb-'+s,body,[[s*.358,h-.378,.025,.173],[s*.633,h-.687,.122,.151],[...hand,.123]],light);
    bead('fingers-'+s,light,hand,.166);
    if(is('mouse'))ring('radar-'+s,'accent',ear,.484,front,.033,accent);
    if(is('ferret'))arc(p,'pulse-'+s,hand,[s*1.321,h+.191,.571]);
  }
  if(round)repeat(5,i=>plume('grain-'+i,[0,.795,.687],[.081*(i-2),1.136,.743],[(i-2)*.192,1.468-.066*Math.abs(i-2),.711],.102,brass,accent));
  else {
    curve('collector',body,[[0,.669,-.453,.138],[-.691,.476,-.593,.141],
      [-1.065,1.161,-.517,tall ? .248:.115],[-1.199,h-.099,-.473,.094],[-.988,h+.233,-.392,.023]],accent);
    if(is('rat'))spark(p,'crackle',[-1.118,h+.316,-.275],.379,7);
  }
}

// The same articulated skeleton supports soft clothing and plated armour.
// Endpoints are returned so that props follow the hand holding them.
function figure(p, h, width, reach, left, robe=false) {
  const {body,accent,bead,oval,twig,curve,plume,is} = p;
  const hands={};
  curve('tunic',body,[[0,1.073,0,width*.599,.277],[0,1.516,0,width*.472,.239],
    [0,2.057,0,width,.387],[0,2.357,0,width*.862,.349],[0,2.485,0,.224,.205]],body,[1,0,0],12);
  twig('belt',ink,[0,1.286,0],[0,1.439,0],width*.644,width*.622,'dark');
  bead('clasp',accent,[0,1.368,width*.635],.134);
  twig('neck',ink,[0,2.383,0],[0,h,0],.168);
  oval('hood',body,[0,h,-.072],[.429,.506,.382],2);
  oval('visor',ink,[0,h-.023,.126],[.349,.343,.266],1,'dark');
  if (is('cyclops')) {
    bead('iris',accent,[0,h,.331],.21,'eye');
    oval('pupil',ink,[0,h,.513],[.062,.133,.035],1,'dark');
  } else pupils(p,'visor',.151,h+.041,.362,.069);
  if(robe) curve('mantle',body,[[0,.207,-.093,.762,.504],[0,.661,-.084,.59,.433],
    [0,1.216,0,width*.593,.312],[0,1.317,0,width*.548,.288]],accent,[1,0,0],12);
  for(const s of sides) {
    const foot=[s*width*.716,.188,.176*s+.084], knee=[s*width*.646,.764,.137+s*.143];
    twig('leg-'+s,ink,[s*.211,1.334,0],knee,.2,.168);
    twig('boot-'+s,body,knee,foot,.183,.137);
    oval('shoe-'+s,ink,foot,[.206,.173,.319],1);
    if(!robe)bead('knee-'+s,accent,knee,.181);
    const shoulder=[s*width,2.249,0], elbow=[s*(width+.243),1.867,.127];
    const hand=hands[s]=s===1?reach:left;
    const prefix = s === 1 ? 'upper-arm-1-' : 'sleeve-';
    twig(prefix+'bicep',body,shoulder,elbow,.177,.155);
    twig(prefix+'cuff',accent,elbow,hand,.193,.112);
    oval(prefix+'guard',body,shoulder,[.288,.237,.274],1);
    bead(prefix+'palm',ink,hand,.151);
    repeat(3,i=>bead(prefix+'knuckle-'+i,steel,[hand[0]+.073*(i-1),hand[1]+.028,hand[2]+.105],.06));
    plume('lapel-'+s,[s*width*.684,2.391,.192],[s*.268,2.163,.394],[0,1.766,.352],.134,accent,light);
    plume('brow-'+s,[0,h+.153,.332],[s*.226,h+.218,.282],[s*.399,h+.164,.167],.094,body,accent);
    if(robe)plume('hem-'+s,[s*.136,1.279,.309],[s*.231,.803,.417],[s*.471,.174,.389],.071,accent,light);
  }
  return hands;
}

function crest(p,h,n,scale,spread=1) {
  repeat(n,i=>{
    const f=i/(n-1)*2-1;
    p.plume('crest-'+i,[f*.253,h+.201,.092],[f*.463*spread,h+.473,.081],
      [f*.711*spread,h+.453+scale*(1-.448*f*f),-.253],.139,p.body,p.accent);
  });
}

function court(p) {
  const {body,accent,is,has,plume,ring,bead,oval}=p;
  const h=is('overlord')?2.994:2.801;
  const width=is('regent') ? .614:.746;
  const raised=has('thunder','bolt','sun','feathers');
  const hands=figure(p,h,width,raised?[1.083,2.616,.392]:[.909,1.566,.582],
    has('maw','gust')?[-.523,2.06,.762]:[-1.055,1.455,.221]);
  crest(p,h,is('cyclops')?3:has('maw')?7:5,raised ? .671:.426);
  if(is('overlord','highland')) {
    conductorWings(p,2.25,has('sun')?5:7,has('eclipse')?1.671:1.182,1.663);
    ring('solar','accent',[0,h,-.408],has('sun') ? .993:.763,front,.061,has('eclipse')?red:accent);
  }
  if(is('gate','cyclops')) {
    repeat(has('clock')?12:6,(i,a)=>{
      const pos=[1.221*sin(a),2.245+1.22*cos(a),-.467];
      if(has('clock'))p.box('dial-'+i,'accent',pos,[.064,.248,.084],[0,0,-a],accent);
      else if(raised)bead('charge-'+i,accent,pos,.151);
      else plume('turbine-'+i,[0,2.24,-.446],[.76*sin(a+.399),2.245+.76*cos(a+.399),-.396],pos,.246,body,accent);
    });
    ring('gate','body',[0,2.245,-.483],1.22,front,.075,body);
  }
  for(const s of sides) {
    const hand=hands[s];
    plume('pauldron-'+s,[s*.519,2.156,0],[s*.798,2.472,.064],[s*1.213,has('cape')?3.064:2.608,-.107],.263,body,accent);
    if(is('regent'))repeat(has('cape')?4:2,i=>{
      const x=.187+i*.196;
      plume('cloak-'+s+i,[s*.412,2.299,-.158],[s*x,1.292,-.422],[s*x*1.379,.17+.121*i,-.716],.313,body,steel);
    });
    if(has('maw'))repeat(4,i=>plume('fang-'+s+i,[s*.566,2.451-i*.132,.321],
      [s*.377,2.239-i*.162,.498],[s*.057,2.21-i*.197,.471],.091,steel,light));
    if(has('bolt','thunder','eclipse'))arc(p,'bolt-'+s,hand,[s*1.322,hand[1]+(raised ? .924:-.985),1.027],.179);
    else oval('fist-'+s,accent,hand,[.215,.218,.221],1);
  }
}

function prism(p) {
  const {is,has,accent,body,plume,twig,ring,plate,bead}=p;
  const h=has('chain','pike')?2.831:2.735;
  const dual=is('topaz','torch','highland'), thrust=is('vigil','peak');
  const hands=figure(p,h,is('citrine','peak') ? .645:.542,thrust?[.593,2.362,1.071]:[.877,1.848,.489],
    dual?[-.894,is('torch')?2.452:1.541,.453]:[-.506,1.856,.753]);
  crest(p,h,is('helm')?7:dual?3:5,is('torch','vigil') ? .356:.583,is('lock')?1.414:.934);
  for (const s of sides) {
    const hand=hands[s];
    if(s===1||dual) {
      const dir=has('double')||is('highland') ? .426:.127;
      const end=[hand[0]+s*dir,hand[1]+(dual?1.303:1.638),hand[2]-.147];
      if (has('pike'))twig('staff',brass,[.728,.151,.647],end,.068);
      if (has('chain')) {
        repeat(7,i=>ring('chain-'+i,'accent',[hand[0]+i*.073,hand[1]-.239*i,hand[2]],.142,[0,i%2,0],.031,steel));
        spark(p,'shock',[1.286,.592,.687],.283,5);
      } else if(thrust)spark(p,'shock',[hand[0],hand[1],1.274],is('peak') ? .512:.343,is('peak')?7:4);
      else if(is('highland'))repeat(3,i=>plume('claw-'+s+i,hand,[hand[0]+s*.232,hand[1]-.314,.651],
        [s*(1.193-.138*i),hand[1]-.799,1.034],.104,steel,accent));
      else {
        const name=s===1?'sword-edge':'blade';
        const start=is('tourmaline')?[.94,2.853,.386]:hand;
        plume(name,start,[hand[0]+s*dir*.65,(start[1]+end[1])*.5,.436],end,is('torch') ? .17:.116,steel,accent);
        twig(name+'-cross',brass,[start[0]-.226,start[1]+.12,start[2]],[start[0]+.226,start[1]+.12,start[2]],.054);
      }
    }
    if(is('lock','helm')) plume('horn-'+s,[s*.288,h+.116,.059],[s*.722,h+.386,.193],
      [s*(is('lock') ? .621:1.162),h+1.091,-.083],.136,brass,accent);
    if(is('prism','peak','highland'))repeat(is('peak')?3:4,i=>plume('fan-'+s+i,[s*.347,2.223,-.183],[s*.924,2.439-i*.23,-.369],
      [s*(1.46-i*.084),3.149-i*.566,-.537],.208,body,accent));
  }
  const facets=is('citrine')?6:is('prism')?8:is('tourmaline')?4:5;
  repeat(facets,(i,a)=>{
    const point=t=>[.238*sin(t),.262*cos(t)];
    plate('jewel-'+i,i%2?accent:light,[0,2.044,.428],[[0,0],point(a+2*PI/facets),point(a)],1,.047);
  });
  if(is('citrine','prism')) {
    const pos=hands[-1];
    ring('lens','accent',pos,is('prism') ? .317:.523,front,.069,accent);
    bead('gem',accent,[pos[0],pos[1],.921],is('prism') ? .163:.319,'eye');
  }
}


function ritual(p) {
  const {body,accent,is,has,ring,twig,bead,plume}=p;
  const h=is('oracle','moon')?2.871:2.748;
  const prayer=has('prayer'), cast=is('maker','sun','wing');
  const hands=figure(p,h,is('drum','monk') ? .551:.443,prayer?[.087,2.214,.689]:[.872,cast?2.384:1.85,.419],
    prayer?[-.087,2.214,.689]:[-.861,has('wind','shade','pendant','circle')?2.541:1.707,.462],true);
  if(is('oracle','rod','maker'))crest(p,h,has('triad')?3:has('thorns')?8:5,has('stars') ? .832:.538);
  if(is('wing')) {
    conductorWings(p,2.25,has('rise')?7:5,has('rise')?1.683:1.091,1.311);
    if(has('pendant'))spark(p,'pendant',[0,1.904,.512],.289,5);
  }
  if(is('moon','sun','monk')) {
    const r=prayer ? .606:has('veil') ? .796:1.125;
    ring('halo','accent',[0,h,-.434],r,front,.061,accent);
    repeat(is('sun')?12:9,(i,a)=>{
      const x=r*sin(a), y=h+r*cos(a);
      if(is('sun')) plume('ray-'+i,[x,y,-.436],[x*1.14,y+.172*cos(a),-.273],[x*1.24,y+.273*cos(a),-.16],.094,brass,accent);
      else if(prayer)bead('mala-'+i,accent,[x*.526,1.993+.342*cos(a),.434],.067);
      else bead('star-'+i,accent,[x,y,-.423],.086);
    });
    if(is('sun'))for(const s of sides)arc(p,'flow-'+s,[0,.233,.456],[s*1.359,.699,-.322],.173,ice);
    if(has('veil'))for(const s of sides)plume('veil-'+s,[s*.193,h+.296,-.21],[s*.39,h-.196,.011],[s*.729,1.276,-.174],.261,body,ice);
  }
  if(is('drum')) {
    const single=has('single');
    if (!single) ring('drum-rack','accent',[0,2.493,-.563],1.151,front,.052,brass);
    repeat(single?1:5,(i,a)=>{
      const x=single?0:1.143*cos(a*.714-.216),y=single?1.322:2.493+1.175*sin(a*.714-.216);
      const z=single ? .796:-.396, r=single ? .541:.356;
      twig('drum-'+i,body,[x,y,z-.301],[x,y,z+.124],r,r);
      twig('drumhead-'+i,light,[x,y,z+.124],[x,y,z+.157],r*.881);
      ring('rim-'+i,'accent',[x,y,z+.157],r,front,.035,brass);
      bead('pin-'+i,accent,[x,y,z+.17],r*.31);
    });
    for(const s of sides){
      const tip=[s*.604,h-.312,.826];
      twig('mallet-'+s,brass,hands[s],tip,.042);
      bead('drumstick-'+s,steel,tip,.11);
    }
  }
  if(is('maker')) {
    for(const s of sides) {
      const pos=hands[s];
      const tint=s===1&&has('balance')?ice:accent;
      ring('orbit-'+s,'accent',[pos[0],pos[1]+.259,pos[2]],.398,[.321,-.265*s,.67],.023,tint);
      if(has('seed'))repeat(3,i=>plume('leaf-'+s+i,pos,[pos[0]+(i-1)*.178,pos[1]+.317,.412],
        [pos[0]+(i-1)*.338,pos[1]+.547,.256],.127,body,tint));
      else spark(p,'orb-'+s,[pos[0],pos[1]+.267,.482],.356,has('shade')?7:4,tint);
    }
  }
  if(is('oracle','rod')) {
    twig('staff-stem',brass,[.773,.106,.461],[.945,3.126,.386],.05);
    ring('staff-cap','accent',[.945,3.189,.386],.341,front,.041,accent);
    if(has('thorns'))repeat(7,i=>plume('staff-thorn-'+i,[.874,1.743+i*.19,.407],
      [1.124,1.86+i*.19,.402],[1.359,2.194+i*.19,.36],.099,body,accent));
    else spark(p,'staff-orb',[.945,3.189,.391],.295,has('triad')?3:has('wind')?6:5);
    if(has('triad'))for(const s of sides)bead('charm-'+s,accent,[.948+s*.259,2.853,.399],.1);
  }
}

function house(p) {
  const {body,accent,is,has,ring,twig,bead,plume,box,oval,curve}=p;
  const h=is('porter','butler')?2.918:2.701;
  const hands=figure(p,h,is('porter') ? .621:.461,has('tray')?[.902,2.426,.466]:[.821,1.476,.358],
    is('courier','rally')?[-.872,2.537,.193]:[-.424,1.866,.666],is('weaver','sentry'));
  if(is('courier','porter','butler')) {
    const tall=is('butler');
    twig('hat',body,[0,h+.281,-.042],[0,h+(tall ? .901:.495),-.104],.397,tall ? .427:.232);
    oval('brim',ink,[0,h+.318,.04],[.593,.073,.521],1);
    bead('badge',accent,[0,h+.441,.343],.118);
    if(tall) {
      const [x,y,z]=hands[1];
      twig('hand-1-tray',steel,[x,y+.107,z],[x,y+.16,z],.508);
      ring('hand-1-rim','accent',[x,y+.176,z],.501,undefined,.027,brass);
      spark(p,'hand-1-dessert',[x,y+.473,z],.306,6);
      for(const s of sides)plume('tie-'+s,[0,2.364,.363],[s*.154,2.394,.452],[s*.251,2.412,.433],.104,ink,accent);
    }else if(has('horn')){
      twig('horn',brass,hands[-1],[-1.092,2.893,.827],.104,.374);
      twig('bell',ink,[-1.066,2.882,.809],[-1.103,2.922,.878],.324);
    }else{
      box('case','body',[0,1.984,-.542],[is('porter')?1.628:1.021,1.346,.572],front,body);
      for(const s of sides){
        twig('strap-'+s,brass,[s*.211,1.287,.367],[s*.364,2.394,.316],.061);
        if(is('porter'))repeat(3,i=>ring('coil-'+s+i,'accent',[s*.807,1.667+i*.236,-.449],.276,undefined,.047,accent));
      }
    }
  } else if(is('rally')) {
    // A formation of three, with a standard bearer at the centre.
    for(const s of sides) {
      const x=.956*s;
      oval('scout-head-'+s,steel,[x,1.686,-.367],[.258,.311,.254],1);
      oval('scout-mask-'+s,ink,[x,1.721,-.176],[.225,.112,.103],1);
      twig('scout-jacket-'+s,body,[x,.661,-.393],[x,1.468,-.372],.269,.302);
      for(const j of sides) {
        bead('scout-eye-'+s+j,accent,[x+.101*j,1.727,-.087],.042,'eye');
        twig('scout-boot-'+s+j,ink,[x+.117*j,.689,-.374],[x+.173*j,.132,-.326],.104,.135);
        twig('scout-sleeve-'+s+j,body,[x+.206*j,1.31,-.381],[x+.317*j,.962,.081],.117,.089);
      }
    }
    twig('banner-pole',steel,[-.834,.264,.141],[-.918,3.761,.218],.042);
    plume('flag',[-.918,3.463,.213],[-.256,3.549,.177],[.672,3.421,.089],.324,body,accent);
  } else {
    crest(p,h,has('tails')?3:4,.364);
    for(const s of sides){
      if(is('sentry')) {
        plume('cloak-'+s,[s*.238,2.41,-.169],[s*.592,1.388,-.471],[s*1.108,.258,-.816],.452,body,accent);
        ring('guard-'+s,'accent',hands[s],.36,front,.049,accent);
      }else if(has('tails'))repeat(3,i=>curve('ribbon-'+s+i,body,
        [[s*.236,h+.243,-.13,.091],[s*.681,h+.341,.013,.124],[s*(1.021+i*.117),h-.05,-.271,.105],
          [s*(1.114-.149*i),h-.947+i*.214,-.45,.012]],accent));
      else repeat(8,i=>bead('braid-'+s+i,i%2?body:accent,[s*(.441+.147*sin(i*.45)),h+.167-i*.171,.146+i*.039],.129-i*.005));
    }
  }
}

const stormForms = { wild, burrow, sky, current, wyrm, light: liveWire, apparatus, relay, court, prism, ritual, house };
export const stormBuilders = Object.fromEntries(Object.entries(stormForms).map(([group, build]) => [
  'storm10-' + group, p => {
    const [form, detail] = p.anatomy.slice('storm10-'.length).split('-');
    build({ ...p, is: (...names) => names.includes(form), has: (...names) => names.includes(detail) });
  }
]));
