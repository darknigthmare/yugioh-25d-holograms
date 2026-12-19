// Sculptures for Beast entries with no local image. Each component keeps
// the same joint name as its parent, including the independent wing rigs.
const { cos, sin, PI } = Math;
const sides = [-1, 1];
const ink = '#18223a', bone = '#fff2d6', gold = '#ffbd4b', rose = '#ed818b';
const jade = '#61bf72', steel = '#9bbed4', glow = '#8ff7ff', plum = '#6e467c';
const leather = '#59392e', dark = '#3e3348', red = '#d63751', blue = '#407ace';
const front = [0, 0, 0];
const repeat = (n, f) => { for (let i=0; i<n; i++) f(i, i*2*PI/n); };
const oneOf = (item, ...list) => list.includes(item);
const avian = s => oneOf(s, 'ibis', 'rooster', 'chick', 'owl', 'pelican', 'penguin', 'griffin');
const simian = s => oneOf(s, 'ape', 'gorilla', 'gibbon', 'baboon', 'yeti');
const feline = s => oneOf(s, 'cat', 'lion', 'lynx', 'leopard', 'panther');
const equine = s => oneOf(s, 'horse', 'pony', 'doe', 'goat');
const conical = s => oneOf(s, 'wolf', 'hound', 'jackal', 'fox', 'weasel', 'raccoon', 'squirrel');
const flame = '#ff622a';

function sculpt(p, builder) {
  // The final rig suffix disambiguates related motifs on different body plans.
  const [, species, pose, detail] = p.anatomy.split('-');
  builder({ ...p, species, pose, detail });
}

// Head coordinates are local to the cranium. Baby animals and the several
// heads of one creature can use their own scale and muzzle shape.
function head(p, x, y, z, k = 1, species = p.species, key = 'face') {
  const { oval, curve, plume, twig, body, accent, detail, pose } = p;
  const round = oneOf(species,'bear','cub','polar','panda','grizzly','mouse','rat','koala','puff');
  const long = equine(species);
  const primate = simian(species);
  const bird = avian(species);
  const center = (a,b,c) => [x+a*k,y+b*k,z+c*k];
  const mark = (id, tint, a, b, c, u, v, w, mat = 'body', level = 0) =>
    oval(key+'-'+id,tint,center(a,b,c),[u*k,v*k,w*k],level,mat);
  const spike = (id, tint, start, end, size, tip=.009) =>
    twig(key+'-'+id,tint,center(...start),center(...end),size*k,tip*k);
  const lock = (id, a, b, c, width, tint, end) =>
    plume(key+'-'+id, center(...a),center(...b),center(...c),width*k,tint,end);
  const low = species==='toad' || species==='seal';
  const w = low ? .598 : primate ? .476 : long ? .417 : .512;
  const h = low ? .339 : long ? .536 : .456;
  const skull = oneOf(species,'panda','penguin') ? bone : body;
  mark('skull',skull,0,0,0,w,h,.417,'body',k > .85 ? 2 : k < .71 ? 0 : 1);
  if (species==='lion' || species==='yeti' || species==='puff') {
    const n = species==='puff' ? 16 : k<.8 ? 7 : 10;
    repeat(n,(i,a) => {
      const r = i%2 ? .77 : .689;
      lock('ruff-'+i,[cos(a)*.26,sin(a)*.288,-.062],[cos(a)*.53,sin(a)*.52,-.126],
        [cos(a+.12)*r,sin(a+.12)*r-.06,-.135],.201, species==='lion' ? leather : body,accent);
    });
  }
  if (species==='cyclops') {
    mark('sclera',bone,0,.048,.314,.332,.327,.134);
    mark('iris',accent,0,.042,.431,.201,.232,.043,'eye');
    mark('pupil',ink,0,.036,.471,.071,.172,.028);
    mark('reflection',bone,-.06,.146,.489,.048,.05,.024,'eye');
  }
  const short = round || feline(species);
  for(const s of sides) {
    if (oneOf(species,'rabbit','wallaby','kangaroo','jackal','bat','doe')) {
      const length = species==='rabbit' ? 1.28 : species==='jackal' ? 1.055 : .884;
      const spread = species==='doe' ? .78 : s===1 && pose==='dance' ? .983 : .501;
      const mid = (.205+spread)/2;
      lock('ear-'+s,[s*.217,.236,0],[s*mid,length*.716,-.029],[s*spread,length,-.091],.166,skull,body);
      lock('ear-inner-'+s,[s*.241,.334,.036],[s*mid,length*.713,.022],[s*spread*.952,length*.907,-.03],.092,rose,bone);
    } else if (species==='elephant' || detail==='ears') {
      mark('ear-'+s,body,s*.605,.067,-.087,.391,.517,.142,'body',1);
      mark('ear-lobe-'+s,accent,s*.694,.06,-.019,.256,.395,.092);
    } else if (round || primate || species==='beaver') {
      const r = species==='mouse' ? .329 : species==='koala' ? .31 : primate ? .152 : .201;
      mark('ear-'+s,species==='panda' ? ink : body,s*.422,primate ? .027 : .29,-.006,r,r*1.075,r*.495);
      mark('ear-lining-'+s,primate ? leather : rose,s*.424,primate ? .023 : .292,r*.354,r*.647,r*.661,r*.231);
    } else if (!low && !oneOf(species,'bug','mantis','cyclops') && (!bird || species==='owl')) {
      const l = oneOf(species,'lynx','fox','wolf','devil') ? .794 : .616;
      const tip = species==='hound' ? -.291 : l;
      const t = species==='hound' ? .307 : l*.633;
      lock('ear-'+s,[s*.19,.279,-.009],[s*.392,t,.023],[s*.589,tip,-.108],.181,body,ink);
      lock('ear-fur-'+s,[s*.232,.286,.031],[s*.39,t,.074],[s*.537,tip*.907,-.039],.097,rose,bone);
      if (species==='lynx') spike('ear-brush-'+s,ink,[s*.514,.682,-.036],[s*.663,.943,-.11],.069);
    }
    const ex = low ? .326 : .213, ey = low ? .266 : .073;
    if (species!=='cyclops') {
      if (oneOf(species,'raccoon','panda','owl','baboon','fox','badger') || primate) {
        mark('mask-'+s,primate ? leather : species==='owl' ? bone : ink,s*ex,ey,.291,.212,.214,.11);
      }
      const iris = detail==='sapphire' ? '#267cef' : primate ? gold : species==='cat' ? '#71d9b2' : accent;
      if(pose==='sleep') {
        curve(key+'-sleep-'+s,ink,[[...center(s*.116,.05,.401),k*.022],
          [...center(s*.229,.017,.378),k*.023],[...center(s*.311,.061,.302),k*.016]]);
      } else {
        const r = bird ? .17 : .118;
        mark('socket-'+s,ink,s*ex,ey,.345,r*1.17,r*1.23,.091);
        mark('iris-'+s,iris,s*ex,ey,.412,r*.819,r*.954,.058,'eye');
        mark('pupil-'+s,ink,s*ex,ey,.464,r*(feline(species) ? .213 : .463),r*.81,.027);
        mark('glint-'+s,bone,s*ex-.034,ey+.048,.489,.029,.036,.018,'eye');
      }
      if (!round && !low && !long && species!=='rabbit') {
        spike('brow-'+s,body,[s*.062,.167,.406],[s*.41,.291,.275],.067,.038);
      }
    }
    if (oneOf(species,'boar','elephant','devil','drake','mutant') || detail==='tusks' || detail==='fangs') {
      const a=species==='elephant' ? .692 : .492;
      curve(key+'-tusk-'+s,bone,[[...center(s*.238,-.224,.286),.072*k],
        [...center(s*.341,-.353,a),.061*k],[...center(s*.496,-.091,a+.134),.008*k]],gold);
    }
    if (oneOf(species,'buffalo','bull','goat') || detail==='horns') {
      const curl = species==='goat';
      curve(key+'-curled-horn-'+s,bone,[[...center(s*.249,.262,-.079),.101*k],
        [...center(s*.601,.383,-.088),.099*k],[...center(s*.727,curl ? .691 : .494,-.062),.061*k],
        [...center(s*(curl ? .467 : .825),curl ? .729 : .763,.093),.009*k]],accent);
    }
    if (k>.71 && oneOf(species,'leopard','panther','fox','lynx','wolf','weasel','raccoon')) {
      for(let i=0;i<3;i++) lock('cheek-'+s+'-'+i,[s*.298,.028-i*.063,.25],
        [s*.483,-.024-i*.09,.224],[s*(.688-.029*i),-.062-i*.125,.153],.078,body,bone);
    }
  }
  if (bird || detail==='beak') {
    const l=species==='pelican' ? .871 : species==='ibis' ? .746 : .611;
    const breadth=species==='pelican' ? .38 : .181;
    curve(key+'-bill',gold,[[...center(0,.026,.228),breadth*k,.098*k],
      [...center(0,-.071,.443),breadth*k,.155*k],[...center(0,-.16,l),.096*k,.098*k],
      [...center(0,-.278,l-.014),k*.011]],leather);
    if(species==='pelican')mark('pouch',accent,0,-.359,.433,.343,.332,.373,'body',1);
  } else if (species==='elephant' || species==='tapir') {
    const t=species==='elephant' ? 1 : .459;
    curve(key+'-trunk',body,[[...center(0,-.026,.321),k*.171],[...center(0,-t*.54,.588),k*.125],
      [...center(.189,-t*.82,.673),k*.111],[...center(.346,-t*.628,.664),k*.092]],accent);
  } else if (low) {
    curve(key+'-smile',ink,[[...center(-.384,-.019,.293),k*.014],[...center(0,-.104,.391),k*.022],
      [...center(.384,-.019,.293),k*.015]]);
  } else if (oneOf(species,'bug','mantis')) {
    for(const s of sides) {
      spike('feeler-'+s,accent,[s*.217,.324,0],[s*.424,.911,-.146],.041,.027);
      mark('tip-'+s,glow,s*.424,.911,-.146,.071,.071,.071,'eye');
      lock('mandible-'+s,[s*.271,-.149,.215],[s*.2,-.328,.531],[s*.011,-.408,.614],.106,accent,bone);
    }
  } else if (species!=='cyclops') {
    const length = conical(species) ? .617 : long ? .677 : short ? .533 : .592;
    const height=long ? -.286 : -.152;
    if(pose==='roar') {
      mark('mouth',dark,0,-.201,.378,.186,.212,.132);
      mark('tongue',rose,0,-.311,.484,.116,.068,.045);
      for(const s of sides)spike('tooth-'+s,bone,[s*.129,-.054,.488],[s*.123,-.204,.529],.047);
    } else {
      mark('muzzle',primate ? '#d39874' : bone,0,height,.369,long ? .251 : .231,long ? .241 : .154,length-.369);
      const n = species==='koala' ? .151 : .089;
      mark('nose',species==='rabbit' ? rose : ink,0,height+.053,length,n,n*.741,.045);
      if (oneOf(species,'beaver','rat','rabbit','mouse'))for(const s of sides)
        mark('incisor-'+s,bone,s*.045,-.296,length-.08,.043,.08,.042);
    }
  }
  if (species==='rhino' || detail==='horn') spike('nose-horn',bone,[0,.037,.407],[0,.808,.73],.136);
  if (species==='rooster')for(let i=0;i<3;i++)mark('comb-'+i,red,0,.457+.055*i,.09-.176*i,.117,.263-.023*i,.13);
  if (species==='baboon')mark('red-snout',red,0,-.029,.493,.093,.173,.066);
}

function tail(p, base, long = false) {
  const { pose, species, detail, body, accent, curve, plume } = p;
  const [x,y,z] = base;
  const fan = oneOf(species,'squirrel','fox','weasel','raccoon','beaver');
  const tip = pose==='leap' ? 1.14 : pose==='crouch' ? 1.262 : .784;
  const width = fan ? .251 : long ? .112 : .067;
  const end = [1.207,y+tip,-1.086];
  const points = [[...base,width],[.594,y-.028,z-.397,width*1.161],
    [1.092,y+.304,-1.196,width],[...end,.041]];
  curve('tail',body,points,accent);
  if(species==='lion' || long)plume('tail-tuft',[1.097,y+.302,-1.196],end,[1.016,y+tip+.282,-.963],.148,body,accent);
  if (detail==='stinger') {
    curve('venom',accent,[[...end,.167],[1.257,y+tip+.443,-.825,.187],[.939,y+tip+.652,-.55,.026]],red);
  }
  if (species==='raccoon') repeat(3,i=>p.oval('stripe-'+i,ink,[.816+i*.18,y+.067+i*.136,-1.128],[.166,.218,.221],0));
}

function wings(p,y, type) {
  const { oval, curve, plume, body, accent, pose } = p;
  const down=oneOf(pose,'dive','swoop'), bat=oneOf(type,'bat','drake');
  const lift=pose==='glide' ? .126 : pose==='lift' ? 1.282 : down ? -.649 : .896;
  for(const s of sides) {
    const key='wing-'+s+'-';
    const elbow=[s*.858,y+.427,-.352];
    curve(key+'bone',body,[[s*.21,y,-.102,.157],[...elbow,.126],[s*1.404,y+lift,-.502,.035]],accent);
    oval(key+'joint',accent,elbow,[.143,.131,.14],0);
    for(let i=0;i<6;i++) {
      const f=i/5, start=[s*(.326+.534*f),y+.36*f,-.236-.11*f];
      const tip=[s*(.752+f*.79), y+lift*f+(1-f)*(down ? -.911 : -.46), -.416-.254*(1-f)];
      const mid=[s*(.631+f*.533),y+.142+f*lift*.383,-.525];
      plume(key+'quill-'+i,start,mid,tip,bat ? .233 : .182,i%2 ? body : accent,bat ? plum : bone);
      if (bat)curve(key+'ray-'+i,bone,[[...elbow,.035],[...mid,.027],[...tip,.014]],accent);
    }
  }
}

function forepaw(p,key,at,k,claws=true) {
  const { oval, twig, body, detail }=p;
  const [x,y,z]=at;
  oval(key+'-pad',body,at,[.207*k,.168*k,.241*k],1);
  if (claws) for(let d=-1;d<=1;d++) {
    const r=detail==='claws' ? .32 : .193;
    twig(key+'-hook-'+d,bone,[x+.101*d*k,y,z+.124*k],[x+.138*d*k,y-.083*k,z+(.147+r)*k],.049*k,.008);
  }
}

function limbs(p, bulk, h, stance, cap = false) {
  const { body, accent, pose, species, curve, oval, plume, twig, detail } = p;
  const gallop=oneOf(pose,'gallop','leap','crush','rear');
  const high = oneOf(pose,'leap','rear','crush');
  const laid = pose==='rest' || pose==='curl';
  const count=detail==='eight' ? 4 : 2;
  for (let pair=0;pair<count;pair++) for (const s of sides) {
    const fore=pair<count/2, z=.568-1.11*pair/(count-1), x=s*bulk;
    const key='paw-'+pair+'-'+s;
    const step=(fore ? s : -s)*(gallop ? .276 : stance);
    const bend=(fore ? -.171 : .145);
    const lifted=(high && fore) || (s<0 && fore && pose==='stride');
    const toe=[x+s*(laid ? .207 : .085),.239+(lifted ? .468 : laid ? -.01 : .003),z+step+(fore ? .137 : .034)];
    const knee=[x+s*.147,h*(laid ? .663 : .74),z+step*.462+bend];
    const wrist = [toe[0], toe[1]+(laid ? .132 : .264), toe[2]-.109];
    curve(key,body,[[x*.742,h,z,.219*bulk+.116],[...knee,.198],[...wrist,.111],[...toe,.117]],cap ? ink : body);
    oval(key+'-bicep',body,[x,h-.121,z],[.202,.328,.269],0);
    if (cap) {
      oval(key+'-hoof',ink,toe,[.161,.161,.212],0);
      twig(key+'-rim',accent,wrist,[toe[0],toe[1]+.077,toe[2]],.13,.14);
    } else forepaw(p,key,toe,bulk+.48,detail!=='eight' && p.wildlifeGroup!=='fauna-hydra');
    if(oneOf(detail,'armor','scrap','bracer','wheels')) {
      oval(key+'-brace',accent,knee,[.238,.201,.215],0);
      if (detail==='wheels') p.ring(key+'-wheel','accent',[x+s*.312,.551,z],.421,[0,PI/2,0],.073,leather);
      else plume(key+'-edge',knee,[x+s*.281,h*.781,z],[x+s*.491,h*.987,z-.122],.12,steel,accent);
    }
  }
}

// Accessories are placed at the current shoulder, brow or paw anchors. Keep
// the body readable by reserving the space in front of the eyes for masks.
function accents(p, y, z, chest, depth, hands) {
  const { body, accent, species, pose, detail:d, oval, plume, curve, ring, bead, twig, box } = p;
  const brow=y+.383, belt=chest-.311;
  const crown=[0,brow,z];
  const frontLoop=(id,at,r,t=.044,c=accent)=>ring(id,'accent',at,r,front,t,c);
  const relief=(id,tint,at,scale,rot=front)=>box(id,'accent',at,scale,rot,tint);
  const crystal=(id,tint,at,w,h)=>{
    const [x,t,a]=at;
    curve(id,tint,[[x,t-h,a,.017],[x,t,a,w],[x,t+h,a,.014]],bone,[1,0,0],5);
  };
  const floral=(id,cx,cy,cz,n,petal,r)=>{
    repeat(n,(i,a)=>plume(id+i,[cx,cy,cz],[cx+r*cos(a),cy+r*sin(a),cz+.084],
      [cx+r*1.7*cos(a),cy+r*1.7*sin(a),cz+.026],r*.493,petal,bone));
    bead(id+'-pollen',gold,[cx,cy,cz+.076],.107);
  };
  const right=hands?.[1] || [.774,belt,.653];
  switch(d) {
    case 'crown':
    case 'royal':
      ring('diadem','accent',crown,.327,undefined,.053,gold);
      repeat(d==='royal'?9:5,(i,a)=>{
        const x=sin(a)*.283, t=cos(a)*.28;
        twig('prong-'+i,gold,[x,brow,z+t],[x*1.28,brow+.244+.138*(i%2),z+t*1.32],.111,.013);
      });
      crystal('jewel',rose,[0,brow+.093,z+.273],.104,.181);
      if(d==='royal')cape(p,chest);
      break;
    case 'plumes':
      oval('helmet',steel,[0,y+.254,z],[.481,.249,.398],1);
      repeat(6,i=>plume('plume-'+i,[0,brow,z],[0,brow+.275,z-.143*i],
        [0,brow+.512-i*.085,z-.251*i],.111,accent,red));
      break;
    case 'hat':
      oval('wide-brim',accent,[0,brow,z],[.687,.062,.61],1);
      oval('felt',ink,[0,brow+.143,z],[.311,.312,.301],1);
      ring('hatband','accent',[0,brow+.117,z],.314,undefined,.065,rose);
      plume('ostrich',[.205,brow+.073,z+.176],[.578,brow+.239,z+.31],
        [.717,brow+.569,z+.104],.139,bone,accent);
      break;
    case 'sun':
    case 'suns':
    case 'halo':
    case 'moon':
    case 'eclipse':
    case 'rift':
    case 'relic': {
      const r=d==='halo' ? .457 : d==='suns' ? .476 : d==='eclipse' ? .874 : .742;
      const at = d==='halo' ? [0,brow+.414,z] : [0,y+.184,z-.58];
      if(d==='halo') ring('aureole','glow',at,r,[PI/2-.117,0,0],.073,gold);
      else {
        const orbit=d==='eclipse' || d==='rift';
        oval('disk',orbit ? dark : d==='moon' ? steel : gold,at,[r,r,.1],1);
        frontLoop('disk-rim',at,r,.049,orbit ? accent : bone);
        if(d==='moon')oval('shadow',plum,[.208,at[1]+.118,at[2]+.105],[.547,.553,.095],1);
        else repeat(12,(i,a)=>{
          const length = i%2 ? r+.183 : r+.317;
          twig('sunray-'+i,accent,[cos(a)*r,at[1]+sin(a)*r,at[2]],
            [cos(a)*length,at[1]+sin(a)*length,at[2]],.071,.009);
        });
      }
      break;
    }
    case 'orbit':
    case 'stars': {
      const stars=d==='stars';
      ring('orbit','glow',[0,chest,0],1.273,[PI*.5,.087,.293],.025,accent);
      repeat(stars?7:4,(i,a)=>{
        const x=cos(a)*1.261, t=chest+sin(a)*.421, b=-1.195*sin(a);
        bead('orb-'+i,stars ? gold : accent,[x,t,b],stars ? .067 : .143);
        if(stars) repeat(4,(j,theta)=>twig('star-'+i+'-'+j,accent,[x,t,b],
          [x+.19*cos(theta),t+.221*sin(theta),b],.066,.006));
      });
      break;
    }
    case 'bolts':
    case 'beam':
    case 'beams':
      for(const s of sides) {
        const pts=[[s*.048,y+.079,z+.513],[s*.734,y+.422,z+.643],
          [s*.655,y+.166,z+.757],[s*1.257,y+.477,.974]];
        for(let i=0;i<3;i++)twig('shock-'+s+'-'+i,glow,pts[i],pts[i+1],.026,.041,'eye');
        crystal('arc-'+s,accent,pts[3],.108,.199);
      }
      break;
    case 'fruit':
    case 'sprouts':
    case 'leaves':
    case 'bloom':
    case 'flowers':
    case 'blossoms':
    case 'petals': {
      const bloom=oneOf(d,'bloom','flowers','blossoms','petals');
      for(const s of sides) {
        const root = [s*.16,brow-.137,z];
        const high = [s*.431,brow+.279,z+.103];
        curve('stem-'+s,jade,[[...root,.044],[s*.334,brow+.061,z,.036],[...high,.024]]);
        for(let i=0;i<(d==='sprouts'?1:3);i++)plume('leaf-'+s+'-'+i,root,
          [s*.516,brow+.136-i*.087,z-.151],[s*(.746+i*.067),brow+.273-i*.161,z-.241],.139,jade,accent);
        if (bloom) floral('flower-'+s,...high,d==='blossoms'?6:5,d==='flowers' ? rose : accent,.129);
        if (d==='fruit') for(let i=0;i<3;i++)bead('fruit-'+s+'-'+i,i%2 ? red : gold,
          [s*(.441+.147*i),brow+.069-.122*i,z+.174],.126);
      }
      break;
    }
    case 'fire':
    case 'hair':
    case 'beard':
    case 'fur':
      repeat(9,i=>{
        const f=(i-4)/4;
        const beard=d==='beard', base=beard ? y-.338 : y+.261;
        const z0=z+(beard ? .211:-.163);
        const length=(beard?-.677 : .582)*(1-.597*Math.abs(f));
        plume('tuft-'+i,[f*.412,base,z0],[f*.527+.089,base+length*.64,z0-.073],
          [f*.653,base+length,z0-.227],.134,d==='fire'?flame:body,d==='fire'?gold:accent);
      });
      break;
    case 'drop':
      curve('teardrop',blue,[[-.567,y-.248,z+.582,.054],[-.568,y-.143,z+.583,.103],
        [-.559,y+.079,z+.556,.01]],glow);
      bead('sparkle',bone,[-.591,y-.113,z+.674],.023,'eye');
      break;
    case 'cocoon':
      for(let i=0;i<7;i++)ring('web-'+i,'body',[0,chest-.55+i*.155,0],
        .601-Math.abs(2-i)*.025,[PI/2+.102*(i%2),0,.072],.081,i%2 ? bone : accent);
      break;
    case 'bell':
    case 'lucky':
    case 'lute':
    case 'key':
    case 'book':
    case 'drum':
    case 'piano':
    case 'music':
    case 'trumpet':
    case 'bow':
    case 'staff':
    case 'lens':
      prop(p,chest,depth,right);
      break;
    case 'mask':
    case 'goggles':
    case 'sapphire':
      for(const s of sides) {
        const cx=s*.211;
        frontLoop('lens-'+s,[cx,y+.097,z+.421],d==='mask' ? .19 : .161,.035,d==='sapphire'?blue:accent);
        if(d==='goggles')oval('glass-'+s,glow,[cx,y+.112,z+.443],[.163,.144,.076],0,'glow');
        if(d==='mask')crystal('fang-'+s,bone,[s*.331,y-.138,z+.432],.062,.193);
        if(d==='sapphire')crystal('sapphire-'+s,blue,[s*.168,brow-.016,z+.273],.117,.169);
      }
      break;
    case 'scarf':
    case 'ribbons':
    case 'rags':
      ring('scarf','body',[0,y-.376,z-.117],.395,[PI/2+.087,0,.204],.099,d==='scarf'?red:accent);
      for(const s of sides)plume('trailing-'+s,[-.175,y-.384,z-.196],
        [-.774,y-.159+s*.15,-.448],[-1.331,y+.273+s*.32,-.874],.136,accent,d==='rags'?ink:red);
      break;
    case 'cloak':
    case 'blanket':
    case 'pillow':
      cape(p,chest);
      if(d==='pillow')oval('pillow',bone,[0,.299,.537],[.886,.235,.537],2);
      if(d==='blanket')repeat(5,i=>relief('quilt-'+i,accent,[(i-2)*.154,chest-.137,depth],
        [.168,.478,.104],[.02,0,.22]));
      break;
    case 'bracer':
    case 'bandage':
    case 'belt':
      if(hands)for(const [i,[x,b,c]] of hands.entries())repeat(3,j=>ring('wrap-'+i+'-'+j,
        'body',[x,b+.05*j,c-.097],.214,[PI/2,0,.17],.038,j%2 ? bone : accent));
      if(d==='belt') {
        ring('belt','accent',[0,belt,0],.515,undefined,.071,leather);
        frontLoop('buckle',[0,belt,.557],.151,.053,gold);
      }
      break;
    case 'mirror':
    case 'portal':
    case 'chains':
    case 'ruby': {
      const r=d==='portal' ? .417 : .322;
      const tint=d==='ruby' ? red : d==='portal' ? plum : glow;
      oval('gem',tint,[0,chest,depth],[r,r,.121],1);
      frontLoop('frame',[0,chest,depth+.024],r,.056,d==='chains'?steel:gold);
      repeat(9,(i,a)=>bead('rim-'+i,accent,[cos(a)*r,chest+sin(a)*r,depth+.113],.044));
      if(d==='portal')frontLoop('vortex',[0,chest,depth+.123],.23,.023,ink);
      if(d==='chains')for(const s of sides)repeat(6,i=>relief('chain-'+s+'-'+i,steel,
        [s*(.238+.141*i),chest-.062*i,depth-.075*i],[.208,.073,.064],[i*.326,0,i%2 ? .2:-.86]));
      break;
    }
    case 'skull':
      oval('skull',bone,[0,chest,depth],[.246,.258,.141],1);
      for(const s of sides) {
        oval('eye-cavity-'+s,ink,[s*.091,chest+.05,depth+.115],[.077,.091,.045],0);
        twig('fang-'+s,bone,[s*.102,chest-.066,depth+.076],[s*.113,chest-.327,depth+.124],.054,.011);
      }
      break;
    case 'fins':
    case 'sails':
    case 'wings':
    case 'carpet':
    case 'gust':
      if(p.wildlifeGroup!=='fauna-flight') wings(p,chest+.255,d==='sails'?'bat':species);
      if(d==='gust')for (const s of sides) curve('draft-'+s,glow,[[s*.21,.201,1.284,.016],
        [s*1.184,.568,.307,.077],[s*1.302,1.241,-.475,.039],[s*.911,1.231,-.856,.021]],accent);
      if(d==='carpet') {
        relief('rug',red,[0,.911,-.192],[2.011,.086,1.493],[.08,.32,0]);
        for(const s of sides)repeat(8,i=>twig('fringe-'+s+'-'+i,gold,[s*.93,.878,.52-i*.164],
          [s*1.231,.828,.49-i*.163],.028,.051));
      }
      break;
    case 'spikes':
    case 'thorn':
    case 'pods':
    case 'shell':
    case 'plates':
      for(const s of sides)repeat(6,i=>{
        const x=s*(.41+.219*sin(i*.671)),r=.861+.096*i;
        const root = [x*.58,chest-.646+.145*i,-.102];
        const tip = [s*r,chest-.556+.242*i,-.455];
        if (d==='pods') oval('pod-'+s+'-'+i,i%2?accent:body,tip,[.151,.19,.146],0);
        if (d==='shell' || d==='plates')oval('scute-'+s+'-'+i,i%2 ? body : steel,
          [x,chest-.546+.139*i,-.195],[.26,.146,.271],0);
        else plume('spike-'+s+'-'+i,root,[x,chest-.577+.209*i,-.302],tip,.104,body,accent);
      });
      break;
    case 'cards':
    case 'tickets':
      repeat(4,i=>{
        const a=i/3*PI-.31;
        relief('card-'+i,i%2 ? bone : gold,[cos(a)*1.077,y+.544*sin(a),-.104],
          [.31,.482,.044],[0,.18,-a*.227]);
        relief('trim-'+i,accent,[cos(a)*1.077,y+.544*sin(a),-.076],[.109,.213,.023],[0,.18,-a*.227]);
      });
      break;
    case 'gear':
    case 'jet':
    case 'scrap':
    case 'armor':
    case 'claws':
    case 'sabers':
      for(const s of sides) {
        const f = oneOf(d,'claws','sabers');
        const anchor = hands?.[s<0?0:1] ?? [s*.559,chest,.227];
        const [x,b,c] = anchor;
        if(f) {
          repeat(d==='sabers'?1:3,i=>curve('sickle-'+s+'-'+i,steel,[[x,b,c,.089],
            [s*(.998+i*.149),b+.199,c+.21,.131,.039],[s*(1.231+i*.108),b+.923-.173*i,c+.415,.009]],accent));
        } else if (d==='jet') {
          curve('exhaust-'+s,steel,[[s*.43,chest+.517,-.203,.083],[s*.659,chest+.073,-.147,.239],
            [s*.803,chest-.492,-.228,.191]],ink);
          plume('jet-'+s,[s*.81,chest-.407,-.21],[s*.878,chest-.668,-.223],
            [s*.976,chest-1.071,-.33],.153,gold,flame,'eye');
        } else {
          oval('plate-'+s,steel,[s*.528,chest+.041,.132],[.386,.278,.363],0);
          frontLoop('rotor-'+s,[s*.553,chest+.067,.421],.157,.041,accent);
          if(d==='gear'||d==='scrap')repeat(7,(i,a)=>relief('gear-'+s+'-'+i,accent,
            [s*.553+.205*cos(a),chest+.067+.205*sin(a),.417],[.112,.101,.104],[0,0,a]));
        }
      }
      break;
  }
}

function cape({ plume, body, accent }, y) {
  for(const s of sides) repeat(5,i=>{
    const f=i/4;
    plume('cloak-'+s+'-'+i,[s*.246,y+.222,-.023],[s*(.267+f*.509),y-.265,-.364],
      [s*(.19+f*.998),.259+.372*f,-.751],.199,i%2?accent:body,ink);
  });
}

function prop(p,y,z,at) {
  const { detail:d, body, accent, oval, bead, box, curve, ring, twig } = p;
  const [x,h,b]=at;
  if(oneOf(d,'lucky','bell')) {
    oval('charm',gold,[0,y,z],[.211,.222,.205],1);
    ring('charm-rim','body',[0,y-.048,z],.203,undefined,.027,accent);
    for(const s of sides)bead('dimples-'+s,ink,[s*.081,y-.079,z+.173],.033);
  } else if(d==='key') {
    ring('key-bow','accent',[0,y+.159,z+.148],.156,front,.049,gold);
    twig('key-shaft',gold,[0,y+.028,z+.148],[0,y-.452,z+.148],.052);
    for(let i=0;i<2;i++)box('key-bit-'+i,'accent',[.089,y-.413+i*.126,z+.148],
      [.204-.073*i,.081,.099],front,gold);
    for(const s of sides) twig('cord-'+s,leather,[s*.328,y+.401,z-.163],
      [s*.073,y+.272,z+.143],.024);
  } else if(d==='music') {
    for(const s of sides) {
      curve('stem-'+s,accent,[[s*.921,y-.171,.417,.031],[s*.987,y+.592,.283,.044],
        [s*1.247,y+.439,.182,.098]],gold);
      oval('note-'+s,gold,[s*.801,y-.232,.417],[.178,.121,.092],0);
    }
  } else if(d==='staff'||d==='lens') {
    twig('staff-stem',gold,[x-.034,.204,b],[x+.047,2.733,b],.043);
    ring('staff-lens','accent',[x+.048,2.852,b],.237,front,.057,accent);
    oval('staff-glass',glow,[x+.048,2.852,b],[.204,.21,.066],1,'glow');
  } else if(d==='book') {
    for(const s of sides) {
      box('cover-'+s,'body',[s*.244,y,z+.291],[.516,.513,.121],[.219,-s*.379,0],leather);
      box('pages-'+s,'accent',[s*.244,y,z+.368],[.473,.452,.083],[.219,-s*.379,0],bone);
    }
  } else if(d==='bow') {
    curve('arch',gold,[[x-.353,h-.784,b,.033],[x+.112,h-.37,b,.072],[x,h,b,.083],
      [x+.202,h+.412,b,.072],[x-.222,h+.851,b,.027]],bone);
    twig('cord',bone,[x-.353,h-.784,b],[x-.222,h+.851,b],.013);
  } else if(d==='drum') {
    twig('drum',red,[0,.821,.831],[0,1.311,.831],.543);
    for(const t of [.831,1.292])ring('rim-'+t,'accent',[0,t,.831],.544,undefined,.028,bone);
    repeat(8,(i,a)=>twig('cord-'+i,gold,[cos(a)*.546,.821,.831+sin(a)*.546],
      [cos(a+.381)*.546,1.29,.831+sin(a+.381)*.546],.021));
    for(const s of sides)twig('drumstick-'+s,bone,[s*.791,h,b],[s*.261,1.339,.912],.031);
  } else if(d==='piano') {
    box('keys','dark',[0,1.225,.749],[1.584,.368,.166],front,ink);
    repeat(12,i=>{
      const dx=(i-5.5)*.123;
      box('ivory-'+i,'body',[dx,1.222,.842],[.11,.31,.043],front,bone);
      if(i%4)box('black-'+i,'dark',[dx-.059,1.281,.88],[.072,.157,.047],front,ink);
    });
  } else if(d==='trumpet') {
    curve('horn',gold,[[0,y+.442,.547,.051],[.137,y+.046,.841,.069],[.654,y,.953,.079],[1.186,y+.408,1.188,.286]]);
    ring('slide','accent',[.387,y-.077,.929],.183,front,.056,gold);
  } else if(d==='lute') {
    oval('soundbox',accent,[-.253,y-.108,.788],[.391,.349,.089],1);
    bead('soundhole',ink,[-.201,y-.064,.867],.108);
    twig('neck',leather,[-.203,y-.073,.798],[1.021,y+.527,.824],.077,.099);
    for(let i=-1;i<=1;i++)twig('string-'+i,bone,[-.366,y-.156+i*.037,.927],[1.01,y+.519+i*.034,.881],.009);
  }
}

function hunter(p) {
  const {pose, species, body, accent, oval, plume, curve, detail, bead}=p;
  const crouch=oneOf(pose,'crouch','stalk'), flying=pose==='leap';
  const y=pose==='leap' ? 1.722 : pose==='gallop' ? 1.373 : crouch ? 1.19 : 1.408;
  const w=species==='bear' ? .617 : species==='weasel' ? .364 : .471;
  const hy=pose==='stalk' ? 1.836 : pose==='crouch' ? 1.784 : pose==='stride' ? 2.163 : y+.519;
  const z = crouch ? .901 : .754;
  curve('barrel',body,[[0,y-.06,-.908,w*.58],[0,y,-.572,w,.497],[0,y-.024,-.023,w*.783,w],
    [0,y+.016,.419,w*1.04,.581],[0,hy-.144,z,.329]],accent,[1,0,0],14);
  oval('breast',bone,[0,y+.017,.726],[w*.66,.431,.237],1);
  limbs(p,w,y,pose==='stalk' ? .217 : .119);
  tail(p,[0,y,-.686]);
  head(p,0,hy,z,species==='bear'?1.022 : .89);
  for(const s of sides) {
    for(let i=0;i<4;i++)plume('ruff-'+s+'-'+i,[s*.173,hy-.203,z-.146],
      [s*.438,hy-.376-i*.043,z-.138],[s*(.753-i*.087),hy-.291-i*.147,z-.243],.141,
      i%2 ? accent : body,bone);
    if(species==='leopard')repeat(6,i=>bead('spot-'+s+'-'+i,ink,
      [s*(w*.91),y+.173*cos(i),-.431+i*.184],.083));
    if(species==='seal')plume('fin-'+s,[s*.283,y,-.324],[s*.69,y-.174,-.431],
      [s*1.141,y-.329,-.568],.15,body,accent);
    if(flying && !oneOf(detail,'armor','wings'))p.twig('speedline-'+s,accent,
      [s*.64,.726,-.893],[s*.674,.176,.559],.029,.008,'glow');
  }
  accents(p,hy,z,y,.903);
}

function hoof(p) {
  const {body,accent,pose,species,detail,curve,oval,plume,twig}=p;
  const height = pose==='rear' ? 1.712 : pose==='leap' ? 1.587 : 1.482;
  const y = height+(pose==='pace' ? .831 : pose==='gallop' ? .663 : 1.038);
  const x = pose==='gallop' ? .112 : -.067;
  const width = oneOf(species,'buffalo','rhino') ? .578 : .419;
  curve('torso',body,[[0,height,-.967,.198],[0,height,-.608,width,.503],[0,height,-.041,width,.467],
    [0,height+.116,.464,width,.463],[x*.5,y-.316,.556,.267,.301],[x,y,.655,.228]],accent,[1,0,0],12);
  for(let i=0;i<6;i++) {
    const d=i*.109;
    plume('mane-'+i,[x,y-d,.577],[x-.027,y+.069-d,.223],[x-.096,y+.044-d,-.137],.16,body,accent);
  }
  limbs(p,width,height,pose==='stride' ? .153 : .099,true);
  tail(p,[0,height,-.769],true);
  if(detail==='centaur') {
    oval('breast',body,[0,2.411,.531],[.421,.513,.319],1);
    for(const s of sides)curve('arm-'+s,accent,[[s*.239,2.61,.511,.147],
      [s*.713,2.31,.378,.132],[s*.719,2.061,.841,.088]],bone);
    head(p,0,3.027,.509,.79,'jackal');
    return;
  }
  head(p,x,y,.728,species==='pony' ? .751 : .879);
  if(species==='goat')repeat(3,i=>plume('goatee-'+i,[x,y-.373,1.083],
    [x+(i-1)*.056,y-.591,1.11],[x+.071*(i-1),y-.827,1.167],.074,bone,accent));
  if (species==='doe') for (const s of sides) {
    const base=[x+s*.207,y+.294,.642];
    curve('antler-'+s,gold,[[...base,.063],[x+s*.511,y+.692,.583,.054],[x+s*.564,y+1.072,.281,.011]]);
    twig('tine-'+s,gold,[x+s*.477,y+.668,.597],[x+s*.834,y+.909,.493],.049,.011);
  }
  accents(p,y,.713,height,.831);
}

function sphinx(p) {
  const {body,accent,pose,oval,plume,detail,twig,ring}=p;
  const y=pose==='rest' ? 1.079 : 1.427, hy=y+1.073;
  oval('body',body,[0,y,-.061],[.536,.548,.948],2);
  oval('mane',accent,[0,y+.573,.411],[.582,.695,.393],1);
  limbs(p,.521,y,.148);
  for(const s of sides)repeat(6,i=>{
    const f=i/5;
    plume('nemes-'+s+'-'+i,[s*.207,hy+.362,.477],[s*(.481+.282*f),hy-.087,.402],
      [s*(.509+.146*f),hy-.891,.536],.132,i%2 ? blue : gold,accent);
  });
  ring('torc','accent',[0,hy-.513,.513],.461,[PI/2-.133,0,0],.083,gold);
  head(p,0,hy,.621);
  twig('uraeus',gold,[0,hy+.289,.917],[0,hy+.731,.873],.083,.062);
  if(detail==='wings')wings(p,hy-.591,'hawk');
  else accents(p,hy,.571,y,.813);
  tail(p,[0,y,-.563]);
}

function giant(p) {
  const {body,accent,pose,oval,species,curve,detail,plume}=p;
  const high=pose==='rear' || pose==='stand';
  const curl=pose==='curl';
  const y=high ? 1.571 : pose==='crouch' ? 1.176 : 1.352;
  const z=high ? .346 : species==='elephant' ? .653 : .728;
  const hy=high ? 2.363 : y+(pose==='crush' ? .784 : .562);
  const r=curl ? .908:species==='elephant' ? .803 : .678;
  oval('trunk',body,[0,y,0],[r,high?1.06 : .797,.964],2);
  oval('hump',accent,[0,y+.347,-.236],[r*.961,.587,.597],1);
  limbs(p,.629,y,.113,oneOf(species,'bull','buffalo','rhino'));
  if(curl) {
    repeat(8,i=>p.ring('scale-'+i,'body',[0,y,-.793+i*.179],
      .931-.033*(i-4)**2,front,.098,i%2 ? body : steel));
  } else tail(p,[0,y,-.688]);
  for(const s of sides) {
    const v=s*.616;
    curve('pauldron-'+s,body,[[v*.407,y+.416,.454,.251],[v,y+.627,.324,.337],
      [v*1.249,y+.32,.105,.254]],accent);
    if(detail!=='wings')plume('fin-'+s,[v,y+.512,.281],
      [v*1.351,y+.665,.024],[v*1.637,y+.878,-.269],.167,accent,bone);
  }
  head(p,0,hy,z,species==='pelican' ? .923:1.079);
  accents(p,hy,z,y,.887);
}

function hydra(p) {
  const {body,accent,pose,detail,species,oval,curve,twig}=p;
  const twin=pose==='twins', small=pose==='cub';
  const y=small ? 1.102 : pose==='leap' ? 1.532 : 1.352;
  const hy=y+(small ? .844:1.123);
  const r=small ? .431 : .534;
  oval('body',body,[0,y,-.034],[r,.585,.802],1);
  limbs(p,r,y,.137);
  const others=species==='goat' || species==='lion' || species==='cat';
  const types = twin ? [species,species] : others ? ['goat',species,'drake'] : [species,species,species];
  types.forEach((face,i)=>{
    const a= twin ? 2*i-1 : i-1;
    const x=a*(twin ? .464 : .782);
    const high=hy-.296*Math.abs(a)+(twin ? .154:0);
    const z= .618-.193*Math.abs(a);
    curve('neck-'+i,body,[[0,y,.027,.263],[x*.621,high-.503,.321,.241],[x,high,z,.227]],accent);
    head(p,x,high,z,twin ? .754:small ? .612 : .669,face,'head-'+i);
    if(detail==='tongue')curve('tongue-'+i,rose,[[x,high-.158,z+.273,.075],
      [x+.088,high-.461,z+.432,.069],[x-.018,high-.55,z+.518,.017]]);
    if(detail==='beams')twig('ray-'+i,glow,[x,high-.091,z+.312],[x*1.439,high+.013,1.428],.018,.043,'eye');
  });
  tail(p,[0,y,-.603]);
  if(detail!=='beams')accents(p,hy,.613,y,.808);
}

function upright(p) {
  const {body,accent,pose,detail,species,oval,curve,twig,bead,plume,wildlifeGroup:group}=p;
  const ape=group==='fauna-primate', heavy=ape || group==='fauna-bear';
  const quick=pose==='sprint' || pose==='leap', lean=oneOf(pose,'kneel','bow','lunge','crouch');
  const sitting=oneOf(pose,'sit','sleep','squat');
  const h=sitting?1.233:lean?1.577:quick?1.86:pose==='rise'?2.26:1.948;
  const hip=h-(sitting ? .547 : .739);
  const x=pose==='lean' || pose==='dance' ? -.191 : quick ? .158 : 0;
  const r=species==='gorilla' ? .685 : heavy ? .589 : group==='fauna-jester' ? .471 : .403;
  const hy=h+(pose==='sleep' ? .446:ape ? .578 : .691);
  const z=pose==='sleep' ? .392:lean ? .382 : .173;
  const headSize=group==='fauna-jester'?1.327:ape ? .891:heavy?1.041 : .924;
  curve('spine',body,[[0,hip-.204,-.019,.194],[x*.19,hip,.015,r*.809,.367],
    [x*.677,h-.431,.037,r*.777,.371],[x,h,.071,r,.437],
    [x,hy-.161,z,.229,.241]],body,[1,0,0],14);
  oval('bib',species==='panda' ? bone : accent,[x*.82,h-.244,.368],[r*.591,.519,.111],1);
  const hands=[];
  for(const s of sides) {
    const foot = [s*(lean ? .684 : .441),quick&&s===1 ? .651 : .207,s*(quick ? .661 : .157)+(sitting ? .581 : .124)];
    const knee = [s*(sitting ? .632 : .482),hip*.644,.257+s*.133];
    curve('leg-'+s,body,[[s*r*.447,hip,.037,.242],[...knee,.207],
      [foot[0],foot[1]+.201,foot[2]-.039,.129],[...foot,.119]],species==='panda'?ink:body);
    forepaw(p,'toe-'+s,foot,1, !oneOf(species,'ape','panda','puff'));
    const up = pose==='roar'||pose==='boast'||(s===1 && oneOf(pose,'wave','cast','dance','rise'));
    const raised=pose==='guard'||pose==='box'||(pose==='lunge'&&s>0);
    const spread=up?1.216:raised ? .526:quick?1.253:ape ? .906 : .785;
    const drop=up ? .897:raised ? .113:quick?s*.258:pose==='beat'?-.476:ape?-.952:-.59;
    const handZ=raised?1.005:quick?s*.494:pose==='beat' ? .786 : .457;
    const hand=[s*spread+x*.3,h+drop,handZ];
    const elbow=[s*(raised ? .921:up?1.131:ape ? .988 : .827),h+(up ? .274:-.351),handZ*.517-.187];
    hands.push(hand);
    const key='pincer-hand-'+s;
    const cuff=species==='panda'?ink:body;
    const w=ape ? .267:heavy ? .212 : .149;
    curve(key,cuff,[[x+s*r*.69,h,.048,w],[...elbow,w*.831],[...hand,w*.729]],cuff);
    oval(key+'-shoulder',body,[x+s*r*.822,h,.06],[w*1.232,w*1.19,w*1.269],1);
    if (oneOf(detail,'bracer','armor','gear') || group==='fauna-imp') {
      plume(key+'-ruff',elbow,[s*(Math.abs(elbow[0])+.129),h-.042,elbow[2]-.041],
        [s*(Math.abs(elbow[0])+.211),h+.173,elbow[2]],.164,steel,accent);
    }
    const a=ape ? .242:heavy ? .183 : .149;
    oval(key+'-palm',cuff,hand,[a,a*.984,a*.975],1);
    for(let i=0;i<3;i++) {
      const fx=hand[0]+(i-1)*a*.578;
      const tip=[fx,h+drop+(up ? .077:-.031),handZ+a*1.081];
      oval(key+'-knuckle-'+i,ape ? leather : cuff,tip,[a*.311,a*.482,a*.413],0);
      if(!ape)twig(key+'-nail-'+i,bone,tip,[fx,h+drop-.139,tip[2]+.112],.039,.009);
    }
  }
  head(p,x,hy,z,headSize);
  if (oneOf(group,'fauna-imp','fauna-jester'))tail(p,[0,hip,-.183]);
  if (group==='fauna-jester') {
    oval('mantle',accent,[x,h-.121,.091],[.641,.287,.471],1);
    for(const s of sides)repeat(3,i=>bead('jingle-'+s+'-'+i,gold,
      [x+s*(.251+.126*i),h-.091*i,.496-i*.035],.063));
  }
  accents(p,hy,z,h-.239,.471,hands);
}

function kicker(p) {
  const {body,accent,pose,curve,oval,twig}=p;
  const kick=pose==='kick';
  curve('body',body,[[0,.951,0,.369],[0,1.319,0,.602,.427],[-.182,1.867,.109,.339],[-.239,2.429,.278,.3]],accent);
  curve('tail',body,[[0,1.101,-.162,.258],[.299,.653,-.536,.197],[.94,.274,-1.082,.141],[1.458,.211,-1.269,.013]],accent);
  head(p,-.263,2.518,.249,.916);
  const hands=[];
  for (const s of sides) {
    const jump=kick&&s>0;
    const foot=jump?[1.083,1.427,.563]:[s*.476,.218,.193];
    const knee=jump?[.693,1.641,.519]:[s*.582,.937,.416];
    curve('thigh-'+s,body,[[s*.249,1.169,.016,.249],[...knee,.229],[...foot,.1]],accent);
    oval('foot-'+s,accent,[foot[0],foot[1],foot[2]+.281],[.196,.153,.547],1);
    const glove=[s*.793-.101,s>0?2.395:2.023,.731];
    hands.push(glove);
    curve('pincer-arm-'+s,body,[[-.183+s*.24,1.949,.118,.145],
      [s*.622-.117,1.752,.232,.124],[...glove,.137]]);
    oval('pincer-fist-'+s,red,glove,[.264,.309,.276],1);
    twig('pincer-cuff-'+s,bone,[glove[0],glove[1]-.207,glove[2]-.042],glove,.201);
  }
  accents(p,2.511,.269,1.819,.477,hands);
}

function tiny(p) {
  const {body,accent,pose,detail,species,curve,oval,twig,plume}=p;
  const sit=pose==='sit',bow=pose==='bow',dancing=pose==='dance';
  const y=sit ? 1.641 : dancing ? 2.071 : bow ? 1.803 : 1.914;
  const z=bow ? .439 : .138;
  const h=y-.791;
  oval('body',body,[0,h,-.086],[.536,.736,.529],2);
  oval('bib',bone,[0,h,.276],[.388,.478,.217],1);
  head(p,dancing ? -.126 : 0,y,z,sit ? 1.176 : 1.106);
  const hands=[];
  for(const s of sides) {
    const lifted=dancing && s<0;
    const foot=[s*(lifted ? .851 : .408),lifted ? .691 : .232,sit ? .587 : .222];
    const hand=[s*(bow ? .327 : .762),h+(dancing ? .419+s*.117:pose==='wave'&&s>0 ? .893 : .097),bow ? .717 : .418];
    hands.push(hand);
    curve('hind-'+s,body,[[s*.239,h,0,.215],[s*.448,h-.335,.156,.246],[...foot,.123]],accent);
    oval('pad-'+s,accent,foot,[.244,.191,.379],1);
    curve('pincer-'+s,body,[[s*.308,h+.271,.023,.174],[s*.541,h+.134,.144,.139],[...hand,.096]]);
    const big=detail==='claw'&&s<0;
    forepaw(p,'pincer-'+s,hand,big ? 1.684 : 1,big);
    if(detail==='candles') {
      twig('candle-'+s,bone,hand,[hand[0],h+.504,.731],.073);
      plume('flame-'+s,[hand[0],h+.494,.732],[hand[0],h+.636,.763],
        [hand[0]+s*.054,h+.787,.708],.062,flame,gold,'eye');
    }
  }
  if(oneOf(species,'fox','cat','rat','wallaby','devil'))tail(p,[0,h-.173,-.348]);
  accents(p,y,z,h,.498,hands);
}

function pair(p) {
  const {body,accent,pose,species,detail,oval,plume,twig,curve,bead}=p;
  const master=pose==='master';
  const twins=oneOf(pose,'twins','highfive','master');
  const trio=oneOf(pose,'trio','brood');
  const h=master ? 2.344 : twins ? 1.86 : trio ? 2.119 : 2.332;
  const x=twins ? -.423 : 0;
  oval('lead',body,[x,h-.851,-.117],[.473,master ? .924 : .723,.433],1);
  oval('apron',bone,[x,h-.729,.172],[.349,.461,.22],1);
  head(p,x,h,.109,.931);
  const hands=[];
  for (const s of sides) {
    const out=s>0 && pose==='highfive';
    const hand=[x+s*.526,h-(out ? .066 : .846),out ? .551 : .443];
    hands.push(hand);
    twig('arm-'+s,body,[x+s*.261,h-.53,.041],hand,.14,.109);
    oval('paw-'+s,accent,hand,[.14,.167,.138],0);
    const foot=[x+s*.336,.23,.231];
    twig('leg-'+s,body,[x+s*.262,h-.941,0],foot,.166,.131);
    oval('foot-'+s,accent,foot,[.224,.178,.296],0);
  }
  const guests=master ? ['hound'] : twins ? [species] : trio ? ['rabbit','cat'] : ['fox','cub','rabbit'];
  guests.forEach((g,i)=>{
    const a=twins ? .629 : i===2 ? 0 : (2*i-1)*.774;
    const b=twins ? 1.213 : i===2 ? .938 : pose==='brood' ? .917 : 1.121;
    const c=twins ? .378 : i===2 ? 1.003 : .422;
    const tint=i===1 ? rose : i===2 ? bone : accent;
    const id='pup-'+i;
    oval(id+'-trunk',tint,[a,b-.44,c-.136],[.321,.437,.289],0);
    oval(id+'-head',tint,[a,b,c],[.387,.332,.311],1);
    for(const s of sides) {
      const px=a+s*.154;
      const l=g==='rabbit' ? .913 : g==='hound' ? -.176 : .497;
      plume(id+'-ear-'+s,[px,b+.171,c],[a+s*.291,b+.329,c-.005],
        [a+s*.429,b+l,c-.062],.13,tint,rose);
      oval(id+'-eye-'+s,ink,[px,b+.057,c+.251],[.059,.091,.047],0);
      bead(id+'-light-'+s,bone,[px-.023,b+.098,c+.286],.022,'eye');
      oval(id+'-foot-'+s,tint,[px,.174,c+.023],[.133,.118,.139],0);
    }
    oval(id+'-muzzle',bone,[a,b-.077,c+.262],[.151,.113,.104],0);
    bead(id+'-nose',ink,[a,b-.039,c+.356],.042);
    if(pose==='highfive')twig('pup-arm',tint,[a,b-.322,c],[.178,h-.079,.55],.087,.119);
  });
  if(detail==='tree') {
    curve('trunk',leather,[[.256,.115,-.646,.224],[.503,1.71,-.778,.156],[.888,2.973,-.768,.114]]);
    repeat(5,i=>oval('canopy-'+i,jade,[.883+.278*cos(i*1.257),2.947+.442*sin(i*1.257),-.726],[.334,.387,.417],0));
  }
  accents(p,h,.109,h-.628,.437,hands);
}

function sweets(p) {
  const {body,accent,species,pose,detail:d,oval,bead,twig,ring,curve}=p;
  const leap=pose==='leaps', bird=avian(species);
  const y=leap ? 2.398 : pose==='bow' ? 1.927 : pose==='sit' ? 1.789 : 2.132;
  const bowl=oneOf(d,'cup','parfait','saucer','nest');
  oval('body',body,[0,y-.633,-.053],[.521,.623,.422],2);
  oval('bib',bone,[0,y-.743,.203],[.386,.382,.23],1);
  head(p,0,y,pose==='bow' ? .306 : .168,1.088);
  for(const s of sides) {
    const hand=[s*.609,y-(leap ? .201 : .677),leap ? .294 : .483];
    twig('arm-'+s,body,[s*.219,y-.561,-.016],hand,.193,.119);
    forepaw(p,'hand-'+s,hand,.887,false);
    if(!bowl) {
      const foot=[s*.349,.629+(leap ? .511+s*.176:0),leap ? .043 : .511];
      twig('leg-'+s,body,[s*.214,y-.918,-.066],foot,.174,.146);
      oval('foot-'+s,accent,foot,[.217,.163,.281],1);
    }
  }
  if(!bird)tail(p,[0,y-.786,-.234]);
  if(d==='biscuit')repeat(9,(i,a)=>bead('cocoa-'+i,leather,[.612*cos(a),.378,.613*sin(a)],.064));
  const n=d==='stack' ? 4 : d==='marshmallow' ? 2 : 1;
  for(let i=0;i<n;i++) {
    const t=.147+i*.169;
    const tint=d==='marshmallow' ? rose : i%2 ? gold : '#c9874c';
    curve('wafer-'+i,tint,[[0,t,0,.679],[0,t+.077,0,.853],[0,t+.22,0,.81]],bone,[1,0,0],24);
    ring('cream-'+i,'body',[0,t+.184,0],.826,[PI/2,0,0],.044,bone);
  }
  if(bowl) {
    const r=d==='parfait' ? .264 : d==='nest' ? .819 : .618;
    curve('cup',accent,[[0,.331,0,r],[0,.684,0,(r+.822)/2],[0,.947,0,.844]],bone,[1,0,0],24);
    ring('rim','body',[0,.942,0],.825,[PI/2,0,0],.085,gold);
    if(d==='cup')ring('handle','accent',[.858,.727,0],.303,front,.098,accent);
    repeat(12,(i,a)=>bead('icing-'+i,i%3 ? bone : rose,[.737*cos(a),.943,.732*sin(a)],.116));
  } else if(oneOf(d,'spiral','candy')) {
    twig('stick',bone,[.751,.257,.324],[1.028,2.021,.441],.044);
    oval('candy',rose,[1.029,2.084,.438],[.41,.41,.122],1);
    const path=[];
    repeat(20,(i,a)=>path.push([1.029+.017*i*cos(2*a),2.084+.017*i*sin(2*a),.543,.042]));
    curve('swirl',bone,path,accent);
  } else repeat(12,(i,a)=>bead('chips-'+i,d==='crumbs' ? leather : accent,
      [.991*cos(a),.452+(i%3)*.131,.898*sin(a)],.093));
}


function flight(p) {
  const {species,body,accent,pose,detail,oval,twig,plume,curve}=p;
  const dive=pose==='dive'||pose==='swoop';
  const h=dive ? 1.964 : pose==='glide' ? 1.568 : 1.807;
  const y=h+(dive ? -.119 : pose==='lift' ? .583 : .417);
  const z=dive ? .732 : .493;
  const bird=avian(species);
  oval('body',body,[0,h,-.155],[.464,dive ? .466 : .637,.702],2);
  oval('belly',bone,[0,h-.259,.048],[.343,.451,.509],1);
  head(p,0,y,z,dive ? .901 : 1.006);
  wings(p,h+.234,species);
  if(!bird)tail(p,[0,h-.172,-.562]);
  else for(let i=-2;i<=2;i++)plume('tail-'+i,[0,h,-.416],[i*.168,h-.098,-.938],
    [i*.316,h+(dive ? .461:-.489),-1.42+.069*Math.abs(i)],.146,body,accent);
  for(const s of sides) {
    const foot=[s*.317,h-.553,dive ? .727 : -.292];
    twig('leg-'+s,body,[s*.196,h-.218,-.11],foot,.166,.094);
    if(bird) for(let d=-1;d<=1;d++) {
      const fx=foot[0]+d*.096;
      curve('talon-'+s+'-'+d,gold,[[...foot,.048],[fx,h-.631,foot[2]+.16,.038],
        [fx+d*.037,h-.761,foot[2]+.186,.011]],ink);
    } else forepaw(p,'paw-'+s,foot,.681);
    if(detail==='fingers') {
      const wrist=[s*.831,y-.619,.789];
      curve('hand-'+s,body,[[s*.187,h-.076,.074,.144],[s*.769,h-.414,.251,.116],[...wrist,.143]]);
      for(let d=-2;d<=2;d++) {
        const f=d*.127;
        curve('digit-'+s+'-'+d,accent,[[...wrist,.062],[wrist[0]+f,y-.576+f,1.169,.049],
          [wrist[0]+f*1.806,y-.461+f,1.351,.014]],bone);
      }
    }
  }
  accents(p,y,z,h-.319,.476);
}

function prism(p) {
  const {body,accent,pose,species,curve,box,bead,ring}=p;
  const y=pose==='tall' ? 2.317 : pose==='orbit' ? 1.978 : 1.79;
  const cut=(id,tint,at,r,a)=>box(id,'body',at,[r,r,r],[.334,a,PI/4],tint);
  cut('core',body,[0,y-.564,0],.931,.129);
  head(p,0,y,.459,.883);
  ring('iris','accent',[0,y-.634,.581],.287,front,.068,gold);
  bead('gem',accent,[0,y-.634,.59],.234,'eye');
  const hands=[];
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const x=s*(.518+.281*i);
      const h=y-.616+(species==='mantis' ? .183:-.128)*i;
      cut('orbit-'+s+'-'+i,i%2 ? accent : body,[x,h,-.124],.462-.041*i,s*i*.427);
    }
    const foot=[s*.552,.321,.394];
    curve('leg-'+s,ink,[[s*.172,y-.799,0,.137],[s*.661,.687,-.103,.174],[...foot,.081]],accent);
    cut('hoof-'+s,accent,foot,.366,.133);
    hands.push([s*1.083,y-.251,.062]);
  }
  accents(p,y,.452,y-.601,.52,hands);
}

function serpent(p) {
  const {body,accent,species,pose,oval,plume,curve}=p;
  const y=pose==='rise' ? 2.673 : pose==='curve' ? 2.011 : pose==='coil' ? 2.396 : 2.282;
  const x=pose==='curve' ? -.281 : .091;
  const track=[];
  repeat(18,(i,a)=>{
    const r=1.117-.022*i;
    track.push([r*cos(1.452*a),.291+.018*i,r*sin(1.452*a),.036+.017*i]);
  });
  track.push([-.59,.997,-.252,.362],[.019,1.231,-.028,.418],[.243,y-.547,.232,.311],[x,y,.491,.24]);
  curve('coil',body,track,accent,[0,1,0],14);
  head(p,x,y,.515,1.085);
  for(let i=0;i<5;i++) {
    const f=i/5;
    oval('plate-'+i,i%2 ? bone : accent,[.057+.122*sin(f*PI),1.077+(y-1.353)*f,.383+.232*f],
      [.369-.141*f,.136,.083],0);
  }
  for(const s of sides)repeat(species==='bug' ? 7 : 4,i=>{
    const f=i/7, base=[s*.215,1.021+.137*i,.121];
    if(species==='bug') curve('hook-'+s+'-'+i,ink,[[...base,.067],
      [s*(.752+f*.509),.86+.194*i,.214,.073],[s*(.822+f*.659),.341+.124*i,.568,.011]],gold);
    else plume('frill-'+s+'-'+i,base,[s*.521,1.147+.167*i,-.058],
      [s*(.703+.076*i),1.352+.242*i,-.367],.131,body,accent);
  });
  accents(p,y,.495,1.391,.598);
}

const forms = { hunter,tiny,primate:upright,hoof,sphinx,bear:upright,imp:upright,
  flight,giant,prism,serpent,hydra,sweets,pair,kicker,jester:upright };

export const faunaBuilders=Object.fromEntries(
  Object.entries(forms).map(([group,make])=>['fauna-'+group,p=>sculpt(p,make)])
);
