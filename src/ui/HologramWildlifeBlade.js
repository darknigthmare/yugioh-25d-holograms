// Original miniatures for the Warrior catalogue. A uniform local transform
// keeps equipment, mounts and companions within the same five material bins.
const { PI, sin, cos } = Math;
const sides = [-1,1], flat = [0,0,0];
const ink='#161932', steel='#9bb6d2', gold='#f9bf4e', white='#f3f5ff';
const green='#57ae66', red='#eb4346', blue='#5af8ff', cream='#f6e2b7', hide='#854526';
const colors=['#fc4662','#ff9a3c','#ffde59','#62e58e','#59cffe','#8464ef','#ed89f2'];
function radial(n, fn) {
  for (let i=0;i<n;i++) fn(i,2*PI*i/n);
}
function local(p,key,[x,y,z],r=1,mirror=1) {
  const a=([u,v,w])=>[x+r*u*mirror,y+r*v,z+r*w];
  const scale=q=>q.map(n=>n*r);
  return {
    ...p,
    ball:(n,c,pos,w,bin='body')=>p.bead(key+n,c,a(pos),r*w,bin),
    egg:(n,c,pos,d,level=0,bin='body')=>p.oval(key+n,c,a(pos),scale(d),level,bin),
    edge:(n,c,pos,end,w,t=w,bin='body')=>p.twig(key+n,c,a(pos),a(end),r*w,r*t,bin),
    line:(n,c,path,tip=c,axis=[1,0,0],m=7)=>p.curve(key+n,c,path.map(q=>[...a(q),...scale(q.slice(3))]),tip,axis,m),
    fin:(n,c,q,b,t,w,tip,bin)=>p.plume(key+n,a(q),a(b),a(t),r*w,c,tip,bin),
    slab:(n,c,pos,d,rot=0,bin='body')=>p.box(key+n,bin,a(pos),scale(d),[0,0,mirror*rot],c),
    plate2:(n,c,pos,d,side=1,h=.051,bin='accent')=>p.plate(key+n,c,a(pos),d.map(scale),side*mirror,r*h,bin),
    hoop:(n,c,pos,w,f=.034,rot=flat,bin='accent')=>p.ring(key+n,bin,a(pos),w*r,rot,r*f,c)
  };
}
const gem=[[0,-.217],[.141,.015],[0,.237],[-.141,.015]];
function burst(q,k,x,y,z,r,n=5,c=gold) {
  const line=[];
  radial(n*2,(i,a)=>{
    const w=r*(i%2 ? .426 : 1);
    line.push([sin(a)*w,cos(a)*w]);
  });
  q.plate2(k,c,[x,y,z],line);
}
function bloom(q,x,y,z,r,c) {
  radial(6,(i,a)=>q.fin('bud-'+i,c,[x,y,z],[x+sin(a)*r*.646,y+cos(a)*r*.646,z+.063],
    [x+r*sin(a),y+r*cos(a),z+.028],r*.265,white));
  q.ball('center',gold,[x,y,z+.09],r*.252);
}
function flame(q,x,y,z,r=1) {
  for(let i=-2;i<=2;i++) q.fin('flame-'+i,red,[x+i*r*.046,y,z],
    [x+i*.121*r,y+.226*r,z+.047],[x+i*r*.153+.056,y+r*(.792-.204*Math.abs(i)),z-.04],r*.117,gold,'eye');
}

function face(q) {
  const { group, helm:k, body, accent, egg, ball, edge, plate2, slab, line, fin }=q;
  const beast=['lion','tiger','bear','cat','wolf','tusk','dragon','ram','rabbit','bull','cobra'].includes(k);
  const machine=['mask','knight','mech','bastion','robot','armor','valiant','astral'].includes(group);
  const bone=k==='skull'||group==='ghost';
  const visor=machine||['visor','helm','mask','dome','box','turret','scarf'].includes(k);
  const skin=beast ? body : bone ? cream : visor ? ink : group==='fiend' ? '#aa7cba' : '#ffcea1';
  const hair=k==='beard' ? white : k==='hair'||k==='mane'||k==='braid' ? hide : body;
  if(k==='box'||k==='turret')slab('head',skin,[0,0,0],[.731,.681,.658]);
  else egg('head',skin,[0,0,0],[.342,.394,.313],q.support ? 0 : 1);
  egg('cap',hair,[0,.136,-.061],[.376,.337,.357],q.support ? 0 : 1);
  if(k==='eye') {
    egg('eye',cream,[0,.012,.236],[.26,.185,.104]);
    ball('pupil',ink,[0,.012,.329],.111);
    ball('glint',white,[-.027,.058,.407],.033,'eye');
  } else for (const s of sides) {
    if (visor) {
      slab('visor-'+s,accent,[s*.132,.031,.324],[.191,.058,.083],s*.29,'eye');
      plate2('cheek-'+s,body,[0,-.034,.279],[[.029,-.068],[.338,.037],[.25,-.196],[.071,-.316]],s,.064);
      slab('grill-'+s,ink,[s*.061,-.186,.346],[.021,.127,.036],-.14*s);
    } else {
      egg('socket-'+s,bone ? ink : white,[s*.144,.016,.289],[.082,.062,.044]);
      egg('iris-'+s,bone ? accent : ink,[s*.135,.019,.332],[.044,.061,.022],0,bone ? 'eye' : 'dark');
      ball('glint-'+s,white,[s*.121,.043,.347],.016,'eye');
      slab('brow-'+s,ink,[s*.136,.099,.307],[.173,.027,.033],s*.252);
      if (!beast)egg('ear-'+s,skin,[s*.327,-.038,0],[.057,.09,.065]);
    }
  }
  if (beast) {
    egg('muzzle',cream,[0,-.149,.241],[.223,.136,.201]);
    egg('snout',ink,[0,-.081,.414],[.114,.061,.042]);
    for(const s of sides) {
      edge('ear-'+s,body,[s*.258,.222,-.012],[s*.401,k==='rabbit' ? .985 : .566,-.109],.132,.029);
      if (k==='tusk'||k==='bull'||k==='ram') line('tusk-'+s,cream,
        [[s*.172,-.183,.264,.076],[s*.259,-.08,.372,.048],[s*.223,.121,.389,.013]],gold);
      if(k==='tiger')for(let i=0;i<3;i++)slab('stripe-'+s+'-'+i,ink,[s*.256,.108-i*.091,.224],[.131,.033,.031],s*.276);
    }
  } else if(bone) {
    for(let i=-2;i<=2;i++)slab('fang-'+i,cream,[i*.062,-.276,.227],[.046,.154,.067]);
  } else if(!visor) {
    edge('nose',skin,[0,-.041,.296],[0,-.103,.353],.044,.027);
    slab('lip','#9e4843',[0,-.189,.283],[.122,.017,.025],.071);
  }
  if(k==='beard'||k==='mane'||k==='hair'||k==='lion'||k==='tiger') {
    const beard=k==='beard';
    for(let i=-3;i<=3;i++) {
      const u=i*.503,x=sin(u),y=cos(u)*(beard ? -1 : 1);
      fin('lock-'+i,hair,[x*.21,y*.233,.035],[x*.419,y*.381,beard ? .272 : .099],
        [x*.7+.037,y*(beard ? .776 : .612)+(Math.abs(i)%2 ? .081 : 0),beard ? .349 : -.098],.121,beard ? white : accent);
    }
  } else if(k==='flame')flame(q,0,.212,-.036,.852);
  else if(k==='rose')bloom(q,-.228,.269,.281,.242,red);
  else if(['plume','feather','leaf','swan','spike','crest','thunder','sun','star','spire'].includes(k)) {
    const count=k==='spire' ? 0 : k==='crest' ? 1 : 2;
    for(let i=-count;i<=count;i++) {
      fin('crest-'+i,k==='leaf' ? green : body,[i*.061,.179,.129],[i*.153,.43,.047],
        [i*(k==='swan' ? .338 : .254),.827-Math.abs(i)*.166,k==='feather' ? -.517 : -.193],.139,accent);
    }
    if(k==='sun'||k==='star'||k==='thunder')burst(q,'diadem',0,.274,.237,.223,k==='sun' ? 8 : 4,accent);
    if(k==='spire')edge('spire',gold,[0,.246,.081],[0,.911,.023],.211,.017);
  } else if (['horn','scorpion','fang','bull','dragon','moon','ram','tentacle','antenna','bells'].includes(k)) {
    for (const s of sides) {
      const tip=k==='moon' ? .307 : k==='antenna' ? .81 : .642;
      line('horn-'+s,k==='antenna' ? ink : gold,[[s*.249,.209,-.021,.123],
        [s*.503,.373,-.136,.102],[s*tip,k==='bells' ? .133 : .75,-.241,.021]],accent);
      if(k==='bells'||k==='antenna')ball('bell-'+s,gold,[s*tip,k==='bells' ? .133 : .75,-.241],.082);
    }
    if(k==='moon')burst(q,'moon-spark',0,.562,0,.155,4);
  } else if (k==='crown'||k==='helm'||k==='mask') {
    edge('band',gold,[0,.138,0],[0,.198,0],.38);
    if (k==='crown')radial(7,(i,a)=>edge('point-'+i,gold,[.326*sin(a),.181,.326*cos(a)],
      [.428*sin(a),.511+(i%2)*.098,.428*cos(a)],.101,.011));
    else plate2('ridge',accent,[0,.211,.338],[[0,.264],[.112,.091],[0,-.219],[-.112,.091]]);
    if(k==='helm')for (const s of sides)slab('guard-'+s,body,[s*.353,.021,0],[.111,.439,.321],s*.116);
  } else if(k==='band'||k==='knot'||k==='braid'||k==='scarf') {
    edge('band',accent,[0,.131,0],[0,.243,0],.37);
    if(k==='knot')ball('knot',ink,[0,.518,-.123],.19);
    if(k==='braid')for(let i=0;i<7;i++)ball('braid-'+i,hair,
      [-.241-.051*i+(i%2)*.06,.144-i*.147,-.134+i*.037],.137-i*.008);
    else fin('band-tail',accent,[-.213,.2,-.248],[-.515,.131,-.504],[-.796,-.119,-.671],.092,body);
  } else if(k==='cap'||k==='chef'||k==='hat'||k==='mushroom') {
    egg('brim',k==='chef' ? white : accent,[0,.19,k==='cap' ? .19 : 0],[k==='cap' ? .346 : .619,.066,.527]);
    if(k==='hat')edge('hat',body,[0,.207,0],[0,.625,0],.43,.223);
    if(k==='chef') {
      edge('hat',white,[0,.203,0],[0,.571,0],.341,.29);
      for(let i=-1;i<=1;i++)ball('puff-'+i,white,[i*.236,.634,0],.241);
    }
    if(k==='mushroom') {
      egg('cap-top',red,[0,.288,0],[.655,.313,.605]);
      radial(6,(i,a)=>ball('spot-'+i,cream,[.419*sin(a),.479,.4*cos(a)],.081));
    }
  } else if(k==='hood'||k==='veil') {
    line('hood',body,[[0,-.451,-.211,.522,.213],[0,.109,-.157,.469,.338],[0,.493,-.133,.291,.246],
      [0,.634,-.316,.049,.098]],accent);
    for(const s of sides) line('edge-'+s,body,[[0,.397,.153,.059],[s*.33,.211,.18,.085],
      [s*.412,-.219,.106,.117],[s*.267,-.471,.136,.064]],accent);
  } else if(k==='goggles'||k==='dome') {
    for(const s of sides)q.hoop('goggle-'+s,gold,[s*.166,.042,.316],.131,.031);
    if(k==='dome')egg('glass',blue,[0,0,0],[.416,.47,.422],1,'glow');
  } else if(k==='turret') {
    for(let i=-1;i<=1;i++)slab('brick-'+i,steel,[i*.252,.468,0],[.188,.256,.514]);
  } else if(k==='fin'||k==='cobra'||k==='turtle'){
    for(const s of sides)plate2('fin-'+s,accent,[0,.01,-.128],[[.147,.345],[.733,.488],[.523,-.247],[.192,-.093]],s,.104);
  } else if(k==='key') {
    edge('key',gold,[0,.192,0],[0,.638,0],.039);
    for(const s of sides)q.hoop('loop-'+s,gold,[s*.122,.653,0],.126,.039);
  }
}

function accessory(q,k=q.prop) {
  const { body, accent, group, line, edge, ball, slab, egg, hoop, plate2, fin }=q;
  const o=[0,0,0];
  const shaft=(h=.559)=>edge('grip',gold,[0,-.358,0],[0,h,0],.042,.053);
  const disc=(tint,r=.348)=>{
    edge('disc',tint,[0,0,-.026],[0,0,.099],r);
    hoop('rim',gold,[0,0,.1],r,.032);
  };
  switch(k) {
    case 'blade':case 'great':case 'sword':case 'katana':case 'sabre':case 'broken':case 'knife':
    case 'dagger':case 'needle':case 'twin':case 'cleaver':{
      const length={great:1.457,dagger:.561,knife:.386,needle:.864,broken:.603,cleaver:.918}[k]||1.098;
      const w={great:.201,blade:.151,katana:.048,sabre:.079,needle:.039,cleaver:.239}[k]||.103;
      const bend=k==='sabre' ? .323 : k==='katana' ? .165 : k==='blade' ? -.139 : 0;
      shaft(.183);
      const edge=k==='broken' ? [[-w,length],[0,length-.194],[w,length-.048]] :
        [[bend-w,length*.829],[bend,length],[bend+w,length*.747]];
      plate2('blade',white,[0,.177,0],[[-w,0],...edge,[w,0]],1,.083);
      plate2('spine',accent,[0,.188,.091],[[-w*.771,0],[bend-w*.649,length*.701],[bend,length*.923],[0,.182]]);
      slab('guard',gold,[0,.167,0],[k==='katana' ? .221 : .437,.076,.132]);
      ball('guard-gem',body,[0,.159,.108],.082,'eye');
      break;
    }
    case 'lance':case 'spear':case 'fork':
      edge('shaft',gold,[0,-1.012,0],[0,.989,0],.042,.036);
      if(k==='lance')edge('tip',white,[0,.276,0],[0,1.466,0],.157,.012);
      else plate2('tip',steel,[0,.764,0],[[0,.737],[.128,.231],[0,0],[-.128,.231]],1,.083);
      if(k==='fork')for(const s of sides)line('side-'+s,accent,[[0,.712,0,.051],[s*.186,.847,0,.044],[s*.212,1.253,0,.021]]);
      if(q.group==='guard')fin('ribbon',body,[0,.817,0],[.222,.721,0],[.41,.577,-.15],.062,accent);
      break;
    case 'glove':case 'claw':case 'fist': {
      const size=k==='glove' ? .318 : group==='grappler' ? .284 : .208;
      egg('fist',body,o,[size,size*.917,size*.933],1);
      for(let i=-1;i<=1;i++) {
        slab('knuckle-'+i,accent,[i*size*.572,size*.312,size*.774],[size*.49,size*.77,.114]);
        if(k==='claw') line('talon-'+i,steel,[[i*.119,.059,.194,.043],[i*.133,.301,.329,.046],
          [i*.158,.507,.487,.013]],cream);
      }
      ball('thumb',body,[-size*.838,-.031,.063],size*.469);
      break;
    }
    case 'shield':
      if(['bastion','guard'].includes(group)) {
        plate2('tower',gold,[0,0,0],[[0,-.89],[.539,-.511],[.49,.686],[0,.792],[-.49,.686],[-.539,-.511]],1,.139);
        plate2('face',body,[0,0,.144],[[0,-.767],[.463,-.492],[.414,.618],[0,.721],[-.414,.618],[-.463,-.492]]);
      } else disc(body,.479);
      burst(q,'crest',0,0,.205,.314,4,accent);
      break;
    case 'bow':
      line('bow',hide,[[0,-.981,.314,.021],[.241,-.543,.208,.073],[0,0,0,.067],
        [.241,.548,.212,.073],[0,.981,.314,.021]],accent);
      for (const s of sides)edge('cord-'+s,cream,[0,s*.976,.304],[-.79,0,-.322],.014);
      edge('arrow',cream,[-.793,.011,-.321],[.214,.025,.422],.032);
      edge('tip',steel,[.214,.025,.422],[.392,.03,.572],.08,.013);
      break;
    case 'hammer':case 'axe':case 'club':case 'bat':case 'paddle':
      shaft(.761);
      if(k==='hammer') {
        slab('hammer',steel,[0,.771,0],[.751,.384,.38]);
        for(const s of sides)slab('cap-'+s,gold,[s*.329,.761,0],[.092,.456,.409]);
      } else if(k==='axe'){
        plate2('arc',steel,[0,.761,0],[[0,-.116],[.368,-.429],[.446,.077],[.346,.36],[0,.117]],1,.132);
        ball('pin',accent,[0,.769,.111],.068);
      } else {
        edge('club',k==='bat' ? cream : hide,[0,.288,0],[0,1.199,0],.049,.156);
        if(k==='club')for(let i=0;i<3;i++)slab('stud-'+i,steel,[0,.782+i*.144,0],[.397,.053,.069]);
        if(k==='paddle')egg('paddle',white,[0,.734,0],[.263,.415,.171]);
      }
      break;
    case 'whip':case 'hook':case 'chain':
      shaft(.231);
      line('hook',steel,[[0,.167,0,.048],[.344,.491,0,.066],[.21,.826,.119,.059],
        [-.288,.778,.198,.044],[-.404,.396,.286,.021]],accent);
      if(k==='chain')for(let i=0;i<6;i++)hoop('link-'+i,gold,[-.397,.297-i*.157,.297],.096,.024,[0,i%2 ? 1.06 : 0,0]);
      if(k==='whip')line('whip',hide,[[-.406,.396,.286,.036],[-.542,-.062,.124,.038],
        [-.205,-.667,0,.026],[.441,-.74,-.116,.014]],gold);
      break;
    case 'staff':case 'cane':case 'key':case 'flag':
      edge('rod',gold,[0,-.994,0],[0,.811,0],.041);
      if (k==='flag')plate2('flag',body,[0,.553,0],[[0,.311],[.47,.169],[.388,-.23],[0,-.119]]);
      else if(k==='key'){
        hoop('key',gold,[0,.885,0],.195,.054);
        slab('tooth',gold,[.118,-.858,0],[.213,.091,.103]);
      } else {
        ball('orb',accent,[0,.871,0],.129,'eye');
        if(k==='staff')hoop('crest',gold,[0,.821,0],.244,.039);
      }
      break;
    case 'fire':case 'flare':flame(q,0,0,0,1.075);break;
    case 'bolt':case 'ray':
      plate2('bolt',accent,o,[[-.297,.281],[.259,.636],[.082,.172],[.437,.202],[-.152,-.431],[-.017,.018],[-.362,-.016]],1,.116,'eye');break;
    case 'star':case 'sun':case 'shard':case 'comet':
      burst(q,'star',0,.064,.106,.425,k==='sun' ? 9 : k==='star' ? 5 : 4,accent);
      if(k==='comet')for(let i=-1;i<=1;i++)fin('trail-'+i,white,o,[-.166,i*.092+.296,.071],[-.464,.683+i*.115,.051],.057,accent);
      break;
    case 'leaf':case 'lotus':case 'thorn':
      bloom(q,0,.194,0,.312,k==='leaf' ? green : red);
      if(k==='thorn')for(let i=0;i<3;i++)edge('spike-'+i,green,o,[i*.144-.144,.777,.156],.071,.018);
      break;
    case 'gem':case 'crystal':case 'relic':
      for(const s of sides)edge('prism-'+s,s>0 ? accent : body,o,[0,.468*s,0],.258,.016);
      if(k==='relic')hoop('relic',gold,o,.487,.039);
      break;
    case 'wave':case 'bubble':case 'mist':case 'doom':
      for(let i=-1;i<=1;i++) {
        if(k==='bubble')ball('bubble-'+i,blue,[i*.26,.262-.171*i,.106],.166,'glow');
        else fin('vortex-'+i,k==='wave' ? blue : body,[i*.106,-.132,.01],[i*.241,.22,.08],[.192+i*.17,.693,.237],.119,accent,'glow');
      }
      if(k==='doom')ball('umbra',ink,[0,.259,0],.209);
      break;
    case 'orb':case 'planet':case 'sphere':case 'rock':case 'ball':case 'heart':
      if(k==='heart')plate2('heart',red,o,[[0,-.299],[.304,.052],[.222,.291],[0,.19],[-.227,.288],[-.301,.011]],1,.099);
      else egg('orb',k==='rock' ? hide : k==='ball' ? '#f18741' : accent,o,[.281,.281,.281],1);
      if(k==='planet'||k==='ball')hoop('equator',k==='ball' ? ink : gold,o,k==='ball' ? .281 : .444,.022,[1.13,-.52,.1]);
      break;
    case 'cross':
      slab('long',gold,o,[.118,.874,.093]);slab('short',gold,[0,.161,0],[.581,.118,.093]);ball('gem',accent,[0,.164,.055],.086);break;
    case 'book':case 'ticket':case 'cards':case 'scroll':
      if(k==='cards')for(let i=-1;i<=1;i++){
        slab('card-'+i,cream,[i*.206,.136,.071*i],[.234,.401,.022],-i*.276);
        burst(q,'pip-'+i,.206*i,.136,.071*i+.016,.079,4,red);
      } else {
        slab('leaf',cream,o,[k==='ticket' ? .319 : .502,.49,.071]);
        for(let i=-1;i<=1;i++)slab('line-'+i,ink,[0,.081*i,.041],[.255,.025,.018]);
        if(k!=='ticket') for(const s of sides)edge('roll-'+s,body,[s*.263,-.294,0],[s*.263,.282,0],.048);
      }
      break;
    case 'mask':case 'pillow':case 'bowl':case 'pan':case 'tray':case 'cone':
      if(k==='cone'){
        edge('wafer',hide,[0,-.203,0],[0,.267,0],.021,.222);
        ball('sorbet',cream,[0,.308,0],.197);
      } else if(k==='mask'){
        egg('mask',cream,o,[.229,.337,.098]);
        for(const s of sides)egg('eye-'+s,ink,[s*.097,.054,.098],[.055,.089,.032]);
      } else {
        egg('bowl',k==='pan' ? ink : cream,o,[.411,k==='pillow' ? .229 : .107,.323]);
        if(k==='pan')edge('handle',steel,[-.442,-.014,0],[0,0,0],.059);
        if(k==='tray')ball('lid',gold,[0,.122,0],.192);
      }
      break;
    case 'cup':case 'lamp':case 'vial':case 'canister':case 'case':
      if(k==='case')slab('case',hide,o,[.664,.531,.277]);
      else {
        edge('flask',k==='vial' ? green : accent,[0,-.122,0],[0,.271,0],.121,k==='cup' ? .245 : .147);
        edge('stopper',gold,[0,.268,0],[0,.401,0],.071);
        if(k==='lamp')hoop('arch',gold,[0,.208,0],.231,.022);
      }
      break;
    case 'note':case 'harp':case 'flute':case 'whistle':case 'strings':
      if(k==='flute'||k==='whistle'){
        edge('pipe',gold,[-.373,.184,0],[.348,-.096,0],.053);
        for(let i=0;i<4;i++)ball('hole-'+i,ink,[i*.109-.181,.111-i*.044,.031],.026);
      } else if(k==='note') {
        ball('dot',gold,o,.115);slab('stem',gold,[.069,.188,0],[.058,.449,.049]);
        fin('flag',gold,[.066,.402,0],[.187,.352,0],[.316,.198,0],.061,white);
      } else {
        hoop('frame',gold,o,.381,.047);
        for(let i=-2;i<=2;i++)edge('string-'+i,cream,[i*.091,-.331,0],[i*.091,.329,0],.011);
      }
      break;
    case 'drill':case 'cannon':
      edge('barrel',steel,[0,0,-.164],[0,0,.478],.283,k==='drill' ? .021 : .192);
      if(k==='drill')for(let i=0;i<3;i++)hoop('spiral-'+i,ink,[0,0,.132*i],.222-.057*i,.019);
      else edge('lens',accent,[0,0,.472],[0,0,.491],.166,.169,'eye');
      break;
    case 'disk':case 'coin':case 'compass':case 'gear':case 'mirror':
    case 'wheel':case 'hoop':case 'clock':case 'dial':case 'scales':case 'eclipse':case 'moon':
      if(k==='hoop')hoop('ring',gold,o,.467,.037);
      else {
        disc(k==='mirror' ? blue : k==='eclipse' ? ink : body);
        const ticks=['clock','compass','gear','dial','wheel'].includes(k);
        if(ticks)radial(k==='dial' ? 6 : 12,(i,a)=>{
          const r=k==='gear' ? .378 : .264;
          slab('tick-'+i,cream,[r*sin(a),r*cos(a),.109],[.041,.113,.069],-a);
        });
        if(k==='clock'||k==='compass')edge('needle',red,[0,0,.13],[.136,.158,.136],.038,.013);
        else if(k==='scales')for(const s of sides)edge('cup-'+s,gold,[s*.258,-.182,.179],[s*.258,-.096,.181],.057,.156);
        else if(k==='moon')ball('moon',ink,[.103,.081,.107],.249);
        else if(k!=='mirror')burst(q,'hub',0,0,.143,.153,4,accent);
      }
      break;
    case 'stitch':
      for(const s of sides)slab('stitch-'+s,cream,o,[.058,.331,.046],s*.785);break;
    default:throw Error('Unknown Warrior prop '+k);
  }
}

function rear(q) {
  const { back:k, body, accent, edge, line, egg, fin, ball, plate2, hoop, slab }=q;
  const aura=['arc','jewel','moon','light','sun','sunrise','eclipse','night','coin','doom','grid','stars','gem'];
  const wings=['quill','wing','wings','moth','bat','phoenix','rainbow','gale','blades','cross','split','fins','flare','magnet'];
  if(wings.includes(k)) {
    const n=k==='rainbow' ? 7 : ['blades','cross','magnet'].includes(k) ? 3 : 5;
    for(const s of sides) {
      const name='wing-'+s+'-';
      if(k==='bat')plate2(name+'web',body,[0,2.189,-.484],[[.218,.034],[.989,.761],[1.434,.921],[1.269,.258],
        [1.379,-.226],[1.063,-.117],[.984,-.478],[.694,-.287],[.417,-.683]],s,.107);
      for(let i=0;i<n;i++) {
        const t=i/(n-1),x=1.489-.583*t*t,h=3.21-2.075*t;
        const a=[s*.219,2.246,-.186],b=[s*x*.684,h*.761+.621,-.219],c=[s*x,h,-.446];
        const shade=k==='rainbow' ? colors[i] : k==='split'&&s===1 ? ink : k==='phoenix' ? red : i%2 ? body : accent;
        if(['magnet','cross','blades','fins'].includes(k)){
          const r=i*.898-.841;
          plate2(name+'blade-'+i,shade,[0,2.247,-.418+.071*i],[[.234,0],[.891+.157*sin(r),.562-.639*i+.105*cos(r)],
            [x,h-2.23],[.897-.141*sin(r),.437-.627*i-.091*cos(r)]],s,.089);
          edge(name+'inlay-'+i,cream,a,c,.031,.021,'eye');
        } else if(k==='bat')edge(name+'rib-'+i,ink,a,c,.087,.014);
        else {
          fin(name+'plume-'+i,shade,a,b,c,k==='moth' ? .301 : .178,k==='phoenix' ? gold : white);
          if(k==='moth'||k==='quill')ball(name+'eye-'+i,gold,b,.093,'eye');
        }
      }
    }
  } else if(aura.includes(k)) {
    const y=k==='sunrise' ? 1.67 : 2.163;
    const radius=k==='coin' ? .892 : k==='eclipse' ? 1.368 : 1.182;
    hoop('aura',accent,[0,y,-.435],radius,.037,flat,'eye');
    if(k==='eclipse'||k==='night')edge('eclipse',ink,[0,y,-.63],[0,y,-.531],1.09);
    if(k==='grid') {
      for(let i=-2;i<=2;i++){
        slab('bar-'+i,accent,[.427*i,y,-.502],[.023,2.027,.043],0,'eye');
        slab('rule-'+i,accent,[0,y+.427*i,-.51],[2.027,.023,.043],0,'eye');
      }
    } else if(k==='arc') {
      for(const s of sides)line('arc-'+s,blue,[[.461*s,.519,-.291,.017],[1.197*s,1.488,-.189,.067],
        [.983*s,1.949,-.152,.028],[1.339*s,2.624,-.098,.048],[.785*s,3.286,-.273,.021]],accent);
    } else radial(k==='stars' ? 7 : 10,(i,a)=>{
      const x=sin(a)*radius,h=y+cos(a)*radius;
      if (k==='sun'||k==='light'||k==='sunrise')edge('ray-'+i,gold,[x*.845,y+cos(a),-.379],
        [x*1.27,y+1.485*cos(a),-.254],.093,.009);
      else if(k==='jewel'||k==='gem')plate2('facet-'+i,body,[x,h,-.394],gem);
      else burst(q,'spark-'+i,x,h,-.29,.15,k==='stars' ? 5 : 4,cream);
    });
  } else if(['cloak','cape','mantle','ribbon','trail','shade','scarf','curtain'].includes(k)) {
    const flow=['trail','ribbon','scarf'].includes(k);
    for(const s of sides){
      const x=s*(k==='mantle' ? 1.348 : .902);
      const y=k==='cloak' ? .191 : flow ? 1.397 : k==='shade' ? .447 : .373;
      if(flow) {
        line('ribbon-'+s,body,[[.221*s,2.437,-.172,.121,.056],[s*.732,2.566,-.463,.191,.061],
          [s*1.366,2.151,-.852,.168,.072],[x,y,-1.143,.083,.037]],accent,[0,1,0]);
      }else {
        for(let i=0;i<3;i++){
          const mid=x*(.267+i*.339);
          line('cape-'+s+'-'+i,k==='shade' ? ink : body,[[s*.128,2.456,-.138,.15,.061],[s*.26,2.166,-.281,.243,.052],
            [mid*.763,1.299,-.578,.329,.072],[mid,y+.121*i,-.906,.267,.061]],i%2 ? accent : body);
        }
      }
    }
  } else if(['hatchling','hawk','boar','dragon','doll'].includes(k)) {
    // Small companion perched off-centre, outside the foreground face.
    const x=-.965,y=2.708;
    const tint=k==='boar' ? hide : k==='hawk' ? steel : accent;
    egg('pet-torso',tint,[x,y,-.192],[.234,.284,.249]);
    egg('pet-head',tint,[x,y+.245,-.012],[.221,.193,.217]);
    for(const s of sides) {
      const px=x+s*.122;
      ball('pet-eye-'+s,ink,[px,y+.256,.162],.039);
      edge('pet-ear-'+s,body,[px,y+.325,.012],[x+s*.197,y+.612,-.078],.069,.015);
      if(k==='boar')edge('tusk-'+s,white,[px,y+.165,.172],[x+s*.178,y+.267,.296],.051,.011);
      else for(let i=0;i<3;i++)fin('pet-quill-'+s+'-'+i,body,[px,y,-.279],
        [x+s*.394,y+.207-i*.086,-.293],[x+s*.558,y+.487-i*.203,-.357],.084,accent);
    }
    edge('beak',gold,[x,y+.219,.098],[x,y+.115,.409],.091,.018);
    line('pet-tail',tint,[[x,y-.147,-.18,.11],[x-.193,y-.532,-.454,.077],
      [x-.321,y-.923,-.117,.012]],gold);
  } else if(['wall','gear','jets','tank','cannon','drill','furnace','cube','shell','pouch','sack','key','quiver'].includes(k)) {
    if(k==='wall'||k==='cube'){
      for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)slab('brick-'+i+'-'+j,i%2 ? steel : body,
        [j*.499+(i%2 ? .167 : 0),1.483+i*.46,-.496],[.47,.411,.402]);
    } else if(k==='shell') egg('shell',green,[0,1.941,-.57],[.937,1.214,.593],2);
    else if(k==='pouch'||k==='sack'||k==='quiver'){
      line('pack',hide,[[-.236,1.264,-.31,.277],[-.552,1.791,-.419,.388],[-.764,2.477,-.407,.248]],gold);
      if(k==='quiver') for(let i=0;i<4;i++)edge('shaft-'+i,cream,[-.683,2.186,-.415],[-.88-i*.09,3.181-i*.119,-.427],.022);
      else slab('fastener',gold,[-.831,2.167,-.193],[.285,.178,.064]);
    } else for(const s of sides){
      const x=s*.731;
      if(k==='gear'||k==='key') {
        hoop('gear-'+s,gold,[x,2.146,-.341],.488,.066);
        radial(10,(i,a)=>slab('tooth-'+s+'-'+i,body,[x+.498*sin(a),2.146+.498*cos(a),-.337],[.103,.193,.149],-a));
      } else {
        edge('power-'+s,ink,[x,1.601,-.424],[x,2.641,-.416],.212,.175);
        edge('trim-'+s,accent,[x,1.708,-.426],[x,2.475,-.416],.221,.214);
        if(k==='tank')ball('valve-'+s,steel,[x,2.656,-.423],.117);
        if(k==='cannon'||k==='drill')edge('pod-'+s,steel,[x,2.393,-.418],[x,3.168,-.14],.156,k==='drill' ? .014 : .113);
        if(k==='jets'||k==='furnace')fin('jet-'+s,blue,[x,1.639,-.426],[x+ .168*s,1.207,-.467],[1.269*s,.456,-.736],.147,white,'eye');
      }
    }
  } else if(k==='kite'||k==='round'){
    if(k==='kite')plate2('shield',accent,[-.816,1.849,.386],[[0,-.723],[-.417,-.18],[-.459,.427],[0,.619],[.439,.427],[.417,-.18]],1,.103);
    else edge('shield',accent,[-.807,1.859,.327],[-.807,1.859,.451],.484);
    burst(q,'insignia',-.807,1.867,.497,.295,5,body);
  } else if(k==='tail'||k==='chain') {
    line('tail',body,[[.012,1.453,-.144,.112],[-.513,.63,-.562,.197],[-1.239,1.204,-.353,.168],
      [-1.299,2.121,-.411,.091],[-1.156,2.526,-.169,.023]],accent);
    if(q.helm==='horn')edge('tip',steel,[-1.211,2.527,-.151],[-1.322,3.074,.113],.097,.012);
    if(k==='chain')for(let i=0;i<6;i++)hoop('link-'+i,steel,[-1.269,1.213+.161*i,-.223],.115,.032,[0,i%2 ? .681 : 0,0]);
  } else if(k==='arms') {
    for(const s of sides)for(let i=0;i<2;i++) {
      line('arm-'+s+'-'+i,body,[[s*.229,2.214,-.211,.15],[s*.871,2.313-i*.641,-.46,.169],
        [s*1.29,2.844-i*1.537,-.148,.113]],accent);
      ball('fist-'+s+'-'+i,accent,[s*1.294,2.858-i*1.544,-.189],.171);
    }
  } else if(k==='straps'||k==='spring'||k==='fan'||k==='bones'||k==='net'||k==='flag'||k==='strings'||k==='brush'||k==='cards'){
    const n=k==='fan' ? 13 : 6;
    for(let i=0;i<n;i++){
      const t=i/(n-1),a=(t-.5)*2.298;
      if(k==='fan')fin('fan-'+i,body,[0,1.458,-.486],[sin(a),1.712+.741*cos(a),-.473],
        [1.412*sin(a),1.873+1.344*cos(a),-.491],.169,i%2 ? accent : gold);
      if(k==='bones'||k==='strings'||k==='net')edge('strut-'+i,k==='bones' ? cream : gold,[-1.319,1.572+i*.187,-.369],
        [1.319,1.448+i*.217,-.369],k==='bones' ? .069 : .017);
      if(k==='cards')slab('card-'+i,cream,[1.157*sin(a),1.968+1.14*cos(a),-.258],[.24,.36,.039],-a);
    }
    if(k==='flag'||k==='brush') {
      edge('pole',hide,[-.604,.81,-.411],[-.934,3.468,-.416],.047);
      plate2('cloth',accent,[-.921,2.801,-.411],[[0,.59],[-.563,.532],[-.447,.236],[-.551,-.057],[.081,.049]]);
    }
    if(k==='straps')for(const s of sides)slab('strap-'+s,hide,[0,1.994,.316],[.076,.871,.043],s*.79);
    if(k==='spring')hoop('spring',steel,[0,.482,-.434],.637,.073,[1.41,0,0]);
  } else {
    for (const s of sides) {
      if(k==='leaf'||k==='petals'||k==='bark'||k==='thorn') {
        if(k==='petals') bloom(q,s*1.004,2.637,-.218,.29,red);
        for(let i=0;i<4;i++)fin('leaf-'+s+'-'+i,k==='thorn' ? ink : green,[0,1.193,-.367],
          [s*.743,1.741+i*.227,-.273],[s*(1.391-i*.134),1.519+.443*i,-.177],.143,accent);
      } else if(k==='cloud'||k==='mud'||k==='stone'){
        for(let i=0;i<4;i++)ball('pebble-'+s+'-'+i,k==='cloud' ? cream : body,
          [s*(.93+.241*sin(i)),1.12+.407*i,-.152],.132+.047*i);
      } else {
        const cold=k==='ice';
        for(let i=0;i<4;i++)fin('spark-'+s+'-'+i,cold ? blue : red,[s*.28,1.104,-.491],
          [s*(.567+i*.179),1.675,-.404],[s*(.727+i*.23),3.299-i*.349,-.301],.176,cold ? white : gold);
      }
    }
  }
}

// Wrist positions, foot separation and depth of the leading step.
const poses = {
  march:[[.71,1.83,.38],[.54,2.134,.516],.364,.326],
  guard:[[.493,2.063,.627],[.683,1.823,.349],.453,.194],
  high:[[.856,2.483,.521],[.771,1.72,.194],.479,-.166],
  rush:[[.807,2.025,.761],[.804,1.941,-.211],.631,.414],
  stride:[[.734,1.774,.358],[.484,1.974,.52],.45,.367],
  hover:[[.954,1.898,.37],[.928,1.984,.267],.292,.077],
  rest:[[.541,1.577,.337],[.487,1.611,.248],.223,.043],
  dance:[[.889,2.365,.373],[.817,2.749,.122],.457,-.312],
  crouch:[[.743,1.419,.542],[.816,1.671,.37],.649,.254],
  draw:[[.82,2.329,.49],[.139,2.314,.23],.492,.163],
  open:[[1.024,2.231,.25],[1.057,2.201,.197],.344,.063],
  stoop:[[.563,1.54,.51],[.449,1.737,.529],.336,.209],
  raise:[[.676,2.813,.268],[.628,1.724,.129],.443,.13],
  run:[[.625,2.264,.724],[.756,1.852,-.336],.526,.354],
  lift:[[.462,2.962,.355],[.886,2.112,.25],.277,.213],
  skip:[[.771,2.629,.37],[.881,2.491,.13],.314,.152],
  stand:[[.636,1.701,.313],[.607,1.695,.21],.381,.069],
  rise:[[.731,2.567,.425],[.917,2.274,.161],.412,.267],
  stance:[[.712,2.166,.651],[.49,2.294,.484],.548,.246],
  cross:[[.213,2.039,.699],[.232,2.05,.411],.421,.284],
  jump:[[.737,2.807,.524],[.659,2.767,.112],.433,.386],
  sweep:[[.881,1.943,.573],[.941,2.357,.146],.526,-.353]
};

function actor(p,prefix='',at=[0,0,0],size=1,mirror=1,mounted=false) {
  const q=local(p,prefix,at,size,mirror);
  const { body, accent, group, stance:pose, prop, egg, ball, line, slab, plate2, edge }=q;
  const [right,left,span,step]=poses[pose];
  const massive=['giant','grappler','bastion','mech'].includes(group);
  const heavy=massive||['knight','monarch','samurai','guard','astral','robot','fiend','shade','rider'].includes(group);
  const robe=['monarch','mystic','samurai','shade'].includes(group);
  const slim=['ranger','ninja','huntress','athlete','duelist','rogue'].includes(group);
  const small=group==='toy'||group==='page';
  const w=massive ? .528 : heavy ? .422 : small ? .315 : slim ? .291 : .354;
  const width=massive ? .201 : heavy ? .155 : .128;
  const height=pose==='crouch' ? .244 : pose==='stoop' ? .173 : 0;
  const up=pose==='hover'||pose==='rise'||pose==='jump' ? .221 : 0;
  const shift=(pose==='rush'||pose==='run') ? .113 : pose==='dance' ? -.104 : 0;
  const h=2.344-height;
  const mid=1.482-height;
  const skin=group==='grappler'||group==='huntress'||group==='boxer' ? '#bf7652' : ink;
  const relative=(key,x,y,z,r=1,t=1)=>local(p,prefix+key,[at[0]+x*size*mirror,at[1]+y*size,at[2]+z*size],size*r,t*mirror);
  if(!mounted)rear(q);
  if(group!=='ghost')for(const s of sides) {
    const bent=s===-1&&['run','skip','jump','dance','rush'].includes(pose);
    const x=s*span+shift;
    const ankle=mounted ? [s*.582,.695,-.015] : [x,.264+up+(bent ? .411 : 0),bent ? -.53 : s*step];
    const knee=mounted ? [s*.538,1.09,.228] : [x*.833,.924+up-height*.497,s*step*.613+.182+height];
    const key='leg-'+s+'-';
    line(key+'thigh',skin,[[s*.211,mid,0,width*1.179],[...knee,width*.913],[...ankle,width*.705]],body);
    edge(key+'greave',body,knee,ankle,width*1.143,width*.821);
    egg(key+'boot',heavy ? ink : body,[ankle[0],ankle[1]-.047,ankle[2]+.085],[width*1.159,.123,.239]);
    if(group==='athlete'&&prop==='wheel')for(const t of sides)ball(key+'wheel-'+t,accent,
      [ankle[0],ankle[1]-.157,ankle[2]+t*.117],.073);
    if(heavy) {
      egg(key+'joint',accent,knee,[width*1.174,width*1.161,width*1.218]);
      plate2(key+'ridge',body,[knee[0],knee[1],knee[2]+width],gem);
    } else slab(key+'band',accent,[ankle[0],ankle[1]+.053,ankle[2]+.117],[.168,.051,.067]);
  }
  if(group==='bastion'||group==='robot'||group==='mech') {
    slab('hull',body,[0,mid+.495,0],[w*1.831,.842,.528]);
    for(let i=0;i<3;i++)slab('vent-'+i,ink,[0,mid+.701-i*.106,.273],[.365,.048,.039]);
  } else line('coat',body,[[0,mid-.056,0,w*.9,.238],[-shift,mid+.246,0,w*.691,.229],
    [0,h-.257,.037,w,.288],[0,h,.013,w*.952,.229],[0,h+.117,0,.156,.131]],accent,[1,0,0],12);
  egg('belt',ink,[0,mid+.184,0],[w*.93,.107,.269]);
  slab('buckle',gold,[0,mid+.179,.261],[.166,.129,.067]);
  if(robe||group==='huntress'||group==='chef'){
    const length=robe ? 1.141 : .591;
    line('robe',body,[[0,mid+.067,.016,.31,.212],[0,mid-.326,-.035,.466,.333],
      [shift,mid-length,-.124,.669,.488]],accent,[1,0,0],12);
    for(let i=-2;i<=2;i++)q.fin('panel-'+i,i%2 ? body : accent,[i*.115,mid,.171],
      [i*.181,mid-.279,.279],[i*.296+shift,mid-length+.012,.407],.127,gold);
  }
  if(group==='ghost')line('wisp',ink,[[0,mid,.013,.299],[.287,mid-.46,-.031,.241],[-.354,.622,-.112,.177],
    [-.159,.236,.037,.027]],body);
  for (const s of sides) {
    plate2('chest-'+s,body,[0,h-.104,.288],[[0,.021],[w,.118],[w*.684,-.159],[.017,-.344]],s,.047);
    edge('collar-'+s,gold,[s*w*.803,h,.245],[0,h-.114,.351],.027,.031);
  }
  if(['champion','valiant','astral'].includes(group))burst(q,'chest-star',0,h-.216,.353,.167,4,accent);
  else if(group==='explorer'||group==='rogue')slab('sash',hide,[0,h-.329,.348],[.106,.898,.061],.716);
  else if (group==='samurai')for(let i=0;i<3;i++)slab('armor-'+i,accent,[0,h-.267-.078*i,.361],[.481,.034,.059]);
  else plate2('pendant',accent,[0,h-.196,.346],gem);
  edge('neck',ink,[0,h-.064,0],[0,h+.27,.02],.156);
  const scale=small ? 1.347 : massive ? .952 : slim ? .977 : 1.014;
  face(relative('head-',shift*.631,h+.389+(scale-1)*.188,.024+height,scale));
  for(const s of sides) {
    const a=s>0 ? right : left;
    const id=s>0 ? 'upper-arm-1-' : 'sleeve-';
    const shoulder=[s*w,h-.018,.012];
    const elbow=[s*(w*.847+.221+a[0]*.176),.493*(h+a[1])-.208,a[2]*.297];
    const palm=[s*a[0],a[1],a[2]];
    const cuff=palm.map((v,i)=>v*.763+elbow[i]*.237);
    line(id+'arm',skin,[[...shoulder,width],[...elbow,width*.845],[...cuff,width*.672]],accent,[0,0,1]);
    edge(id+'brace',body,elbow,cuff,width*.912,width*1.141);
    edge(id+'band',accent,cuff,palm,width*1.182,width*.734);
    const paired=prop==='twin'||prop==='glove'||prop==='claw'||group==='grappler'||group==='boxer';
    egg(id+'hand',ink,palm,[width*.882,width*.97,width*.981]);
    if((s>0||paired) && !p.support) {
      const scale=Math.min(1,(1.561-a[0])/.579,(1.556-a[2])/.661,
        ['great','lance','spear','blade','sword','sabre','katana','twin','cleaver','fork'].includes(prop) ? (3.799-a[1])/1.671 : 1);
      accessory(relative(id+'held-',palm[0],palm[1],palm[2]+.077,scale,s),
        s<0&&prop!=='twin'&&prop!=='claw' ? 'glove' : prop);
    }
    if(heavy||group==='champion'||group==='mask') {
      egg(id+'pauldron',accent,shoulder,[w*.631,width*1.37,width*1.377]);
      plate2(id+'ridge',body,[s*(w-.106),h,.151],[[0,.062],[.253,.114],[.473,.242],[.309,-.166],[.074,-.231]],s,.086);
      if(massive)edge(id+'spike',cream,[s*(w+.168),h,.029],[s*(w+.44),h+.276,.06],.114,.014);
    }
  }
}

function mounted(p) {
  const q=local(p,'mount-',[0,0,0]);
  const { body,accent,line,ball,egg,edge }=q;
  const coat=['shade','bat'].includes(p.back) ? ink : ['stone','petals'].includes(p.back) ? hide : cream;
  rear(q);
  line('body',coat,[[.313,1.197,-.816,.352,.373],[.132,1.267,-.373,.466,.488],
    [-.109,1.281,.196,.437,.418],[-.257,1.311,.439,.363,.39]],coat);
  line('neck',coat,[[-.187,1.438,.378,.331],[-.413,1.837,.591,.29],[-.526,2.126,.717,.25]]);
  line('head',coat,[[-.506,2.062,.586,.241],[-.532,2.178,.906,.228],[-.591,1.977,1.18,.188],[-.638,1.897,1.337,.161]]);
  for(const s of sides) {
    const raised=p.stance==='rush'||p.stance==='hover'||p.stance==='run'&&s===1;
    const f=[-.224+s*.257,raised ? .771 : .229,raised ? .517 : .472+s*.324];
    const b=[.265+s*.284,.224,-.703-s*.216];
    line('fore-'+s,coat,[[-.19+s*.24,1.331,.439,.166],[-.209+s*.222,raised ? 1.193 : .829,raised ? .866 : .646,.133],[...f,.089]]);
    line('hind-'+s,coat,[[.242+s*.226,1.237,-.557,.204],[.275+s*.287,.813,-.503,.143],
      [.319+s*.257,.467,-.827,.119],[...b,.086]]);
    for(const toe of [f,b])edge('hoof-'+s,ink,toe,[toe[0],toe[1]-.115,toe[2]+.036],.119,.144);
    edge('ear-'+s,coat,[-.537+s*.142,2.278,.749],[-.53+s*.233,2.594,.634],.111,.011);
    ball('eye-'+s,ink,[-.542+s*.189,2.203,1.02],.068);
    ball('nostril-'+s,ink,[-.636+s*.089,1.934,1.438],.036);
    edge('bridle-'+s,gold,[-.601+s*.133,1.977,1.262],[-.433+s*.233,2.093,.538],.026);
    for(let i=0;i<4;i++)q.fin('mane-'+s+'-'+i,body,[-.472,2.193-.159*i,.558],
      [-.477+s*.251,2.288-.169*i,.272],[-.407+s*.331,2.22-.184*i,.067],.127,accent);
  }
  line('tail',body,[[.388,1.326,-.849,.128],[.612,1.41,-1.132,.231],[.892,.846,-1.183,.156],[1.201,.476,-1.055,.024]],accent);
  if(p.helm==='dragon'||p.helm==='horn')edge('horn',gold,[-.56,2.279,.917],[-.631,2.637,1.354],.133,.013);
  actor(p,'rider-',[.126,.563,-.301],.713,1,true);
}

function party(p) {
  const triple=p.group==='squad';
  for(const s of sides) {
    const second=s===-1;
    const q={...p,support:triple,body : second ? p.accent : p.body,accent : second ? p.body : p.accent,stance : second ? 'stance' : p.stance};
    actor(q,'ally-'+s+'-',[s*(triple ? .732 : .583),.181+(second ? .123 : 0),second ? -.193 : .124],triple ? .532 : .639,s,true);
  }
  if (triple)actor({...p,stance:'guard'},'leader-',[0,.128,.623],.587,1,true);
  else if(p.back==='petals')bloom(local(p,'shared-',[0,0,0]),0,2.721,0,.211,red);
}

function emblem(p) {
  const q=local(p,'armor-',[0,0,0]);
  const { body,accent,prop,ball,edge,line,egg,plate2,slab }=q;
  rear(q);
  if(prop==='boots'||prop==='greaves') {
    for(const s of sides) {
      line('boot-'+s,body,[[s*.457,2.485,0,.37,.341],[s*.427,1.913,.032,.293,.296],
        [s*.423,.772,.154,.193],[s*.437,.562,.586,.279]],accent);
      egg('toe-'+s,ink,[s*.435,.536,.737],[.346,.244,.451]);
      plate2('plate-'+s,accent,[s*.437,2.133,.342],gem);
      if(prop==='greaves')edge('spur-'+s,gold,[s*.591,1.879,0],[s*1.016,2.208,.137],.164,.019);
      for(let i=0;i<3;i++)slab('buckle-'+s+'-'+i,steel,[s*.409,1.104+i*.276,.33],[.452,.097,.081]);
    }
  }else if(prop==='gloves'||prop==='hand') {
    for(const s of prop==='gloves' ? sides : [0]){
      const x=s*.574;
      edge('bracer-'+s,body,[x,.714,0],[x,1.573,0],.359,.244);
      egg('hand-'+s,accent,[x,1.961,.087],[.423,.558,.258],1);
      for(let i=-2;i<=2;i++)line('finger-'+s+'-'+i,body,[[x+.152*i,2.22,.063,.104],
        [x+.172*i,2.672-.047*Math.abs(i),.137,.079],[x+.226*i,2.751-.076*Math.abs(i),.341,.052]],accent);
    }
  } else if (prop==='helm'||prop==='cloak') {
    if(prop==='cloak')line('cloak',body,[[0,.417,0,1.254,.716],[0,1.601,0,.813,.474],[0,2.294,0,.531,.332]],ink);
    face({...local(p,'mask-',[0,prop==='cloak' ? 2.45 : 1.687,0],prop==='cloak' ? 1.112 : 1.991),group : 'armor'});
  } else {
    accessory(local(p,'relic-',[0,prop==='hook' ? 1.407 : 1.924,0],2.093));
    q.hoop('light',accent,[0,1.878,-.151],1.021,.071);
    if(p.helm==='eye')ball('eye',blue,[0,2.051,.463],.318,'eye');
  }
}

function screen(p) {
  const q=local(p,'screen-',[0,0,0]);
  const { body,accent,prop,slab,edge,ball }=q;
  for(let i=-1;i<=1;i++) {
    slab('panel-'+i,body,[i*.704,1.691,-.127],[.679,2.683,.224],i*.11);
    for(const s of sides)slab('bar-'+i+'-'+s,gold,[i*.701+s*.29,1.693,-.031],[.043,2.741,.087],i*.11);
  }
  ball('moon',gold,[.31,2.14,.072],.574,'eye');
  if(prop==='flare')burst(q,'flare',0,1.756,.181,1.119,9,cream);
  else {
    for(const s of sides) {
      q.line('trunk-'+s,hide,[[s*.851,.322,.181,.15],[s*.593,1.669,.101,.101],[s*.927,2.713,.141,.062]],ink);
      for(let i=0;i<4;i++) {
        const x=s*(.263+i*.197);
        if(prop==='willow')q.line('leaf-'+s+'-'+i,green,[[x,2.464,.171,.061],[x+.092,1.927,.211,.047],[x,1.104+i*.169,.199,.018]],accent);
        else if(prop==='peony'||prop==='clover')bloom(q,x,1.923+i*.175,.183,.236,prop==='clover' ? green : red);
        else if(prop==='paulownia')bloom(q,x,1.731+i*.227,.214,.184,accent);
        else q.fin('leaf-'+s+'-'+i,green,[s*.677,1.178+.374*i,.233],[x,1.48+.331*i,.156],[s*1.201,1.319+.369*i,.239],.168,accent);
      }
    }
    if(p.back==='brush')edge('brush',gold,[-.671,.87,.328],[.213,2.415,.341],.082);
    if(p.back==='boar'||p.back==='moth')rear(q);
  }
  for(const s of sides)edge('foot-'+s,ink,[s*.736,.221,.031],[s*.736,.692,.048],.124);
}

const groups='huntress explorer athlete bastion boxer chef fiend shade pair beast screen guard giant champion knight monarch mystic mech mask ninja armor ghost pilot ranger rider robot page sailor duelist samurai astral rogue toy squad valiant grappler'.split(' ');
export const bladeBuilders=Object.fromEntries(groups.map(group=>[
  'blade13-'+group, tools=>{
    const [, , helm, prop, stance, back] = tools.anatomy.split('-');
    const p={...tools,group,helm,prop,stance,back};
    if(group==='rider')mounted(p);
    else if(group==='pair'||group==='squad')party(p);
    else if(group==='armor')emblem(p);
    else if(group==='screen')screen(p);
    else actor(p);
  }
]));
