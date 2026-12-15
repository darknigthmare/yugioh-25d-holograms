// Original Beast-Warrior studies. Each animal, gesture, costume and relief
// is authored in the profile table. Position, scale and colors are shared
// by all the local frames of a figure, including its animated parts.
import { clanGroups } from './HologramWildlifeClanProfiles.js';

const { PI, cos, sin } = Math;
const ink = '#182139', ivory = '#fff1d3', gold = '#ffc55c', silver = '#a0c0d7';
const coal = '#3a344b', red = '#e23846', flame = '#ff6429', cyan = '#72edff';
const hair = '#763f32', brass = '#bc743a', peach = '#e9a686', plum = '#8c4477';
const sides = [-1, 1], front = [0, 0, 0];
const is = (x, ...list) => list.includes(x);
const repeat = (n, add) => { for (let i=0; i<n; i++) add(i, 2*PI*i/n); };
const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
const birds = ['cardinal','crane','eagle','hawk','peacock','raven','rooster','swallow','swan','chick'];
const cats = ['cat','lynx','leopard','liger','lion','tiger','panther','puma'];
const dogs = ['wolf','hound','coyote','fox','jackal','shiba','marten'];
const heavy = ['bear','grizzly','panda','boar','warthog','rhino','buffalo','gorilla','elephant','ogre','cyclops'];
const hooves = ['buffalo','bull','ox','ram','goat','stag','eland','sheep','horse','kirin','unicorn'];
const metallic = ['alloy','polar','guard','crystal'];
const light = ['dancer','cat','gale','sprite','circus'];

// Forward is +Z. The nested origins allow the mounted, paired and flanking
// figures to use exactly the same closed surfaces at smaller scales.
function frame(p, origin=front, scale=1, prefix='') {
  const { tools : t } = p;
  const at = (x,y,z) => [origin[0]+scale*x,origin[1]+scale*y,origin[2]+scale*z];
  const size = v => v*scale;
  function oval(name,tint,point,radii,detail=0,material='body') {
    t.oval(prefix+name,tint,at(...point),radii.map(size),detail,material);
  }
  function line(name,tint,rows,tip=tint,axis=[1,0,0],radial=7,material='body') {
    t.sculpt(prefix+name,rows.map(([x,y,z,w,d=w])=>[...at(x,y,z),size(w),size(d)]),
      tint,{tip,axis,radial,steps : Math.max(1,rows.length*2-3)},material);
  }
  function pin(name,tint,a,b,r=.04,end=.009,material='body') {
    line(name,tint,[[...a,r],[...b,end]],tint,[1,0,0],7,material);
  }
  function arc(name,tint,a,b,c,r,tip=ivory) {
    line(name,tint,[[...a,r],[...b,r*.72],[...c,.009]],tip);
  }
  function leaf(name,tint,a,b,c,r,tip=tint) {
    t.plume(prefix+name,at(...a),at(...b),at(...c),size(r),tint,tip);
  }
  function tile(name,tint,point,outline,s=1,depth=.06) {
    t.plate(prefix+name,tint,at(...point),outline.map(pair=>pair.map(size)),s,size(depth));
  }
  function ring(name,tint,point,r,tube=.026,axis=front) {
    t.ring(prefix+name,'accent',at(...point),size(r),axis,size(tube),tint);
  }
  const sub = (point,k,key,opts={}) => frame({...p,...opts},at(...point),scale*k,prefix+key);
  return { ...p, oval, line, pin, arc, leaf, tile, ring, sub };
}

function eyes(p, single) {
  const { oval,pin,style,relief,species } = p;
  const color = is(style,'flame','inferno') ? gold : is(style,'dancer','oracle') ? '#eb61b9' : cyan;
  const large = is(style,'sprite','circus','dancer');
  for (const s of single ? [0] : sides) {
    const k = !s ? 1.63 : large ? 1.18 : 1;
    const x=s*.158;
    const mark=(name,tint,y,z,w,h,d,material='body') =>
      oval(name+s,tint,[x,y,z],[k*w,k*h,k*d],0,material);
    mark('socket',ink,.048,.35,.113,.092,.041);
    if (s===-1 && relief==='eyepatch') {
      pin('patch-band',ink,[-.34,.16,.24],[.25,-.055,.381],.032,.021);
      continue;
    }
    mark('iris',color,.047,.377,.078,.067,.028,'eye');
    mark('pupil',ink,.044,.402,.027,.054,.009);
    if (s) {
      pin('brow'+s,is(species,'panda','badger') ? ink : p.trim,[s*.047,.11,.397],
        [s*.321,large ? .146 : .202,.294],.03,.054);
    }
  }
}

// Fur patterns wrap around the upper head and the outer line of the
// cheek. The muzzle remains readable when seen at the board's elevation.
function markings(p) {
  const { species : b,style : g,stance : t,body,accent,trim,pin,arc,leaf,oval,line }=p;
  if (is(g,'patrol','pair') || p.relief==='triad') return;
  if (is(b,'wyrm','drake','kirin')) {
    for(const s of sides) {
      line('whisker'+s,gold,[[s*.178,-.087,.457,.021],[s*.49,-.009,.507,.026],
        [s*.662,-.113,.42,.018],[s*.847,-.04,.269,.007]],ivory,[0,1,0]);
      leaf('spine'+s,trim,[s*.125,.307,-.023],[s*.231,.522,-.17],[s*.168,.677,-.468],.12,accent);
      leaf('beard'+s,ivory,[s*.229,-.08,.269],[s*.403,-.172,.237],[s*.58,-.366,.011],.108,gold);
    }
  }
  if (is(b,'lion','liger')) {
    repeat(11,(i,a)=>{
      const r=b==='lion' ? .801 : .713;
      leaf('frill'+i,i%2 ? trim : hair,[.327*sin(a),.293*cos(a),-.107],
        [.519*sin(a+.173),.467*cos(a+.173),-.141],[r*sin(a+.391),r*cos(a+.391)-.071,-.286],
        .142,i%2 ? accent : body);
    });
  }
  if (b==='gorilla'||b==='baboon') {
    oval('chin',coal,[0,-.284,.312],[.301,.187,.167]);
    pin('lower-lip',hair,[-.186,-.301,.448],[.191,-.301,.448],.026,.027);
  }
  if (b==='rooster') {
    for (const s of sides) leaf('wattle'+s,red,[s*.06,-.094,.341],[s*.108,-.26,.316],
      [s*.17,-.466,.283],.085,red);
  }
  if (is(b,'wolf','hound','jackal','marten','coyote','shiba','fox')) {
    for(const s of sides) {
      const k='cheek'+s;
      if(b==='marten'||b==='fox') {
        arc(k+'-liner',b==='fox' ? red : ink,[s*.225,.079,.321],[s*.353,.115,.226],[s*.41,.205,.154],.037,ink);
        pin(k+'-accent',ivory,[s*.257,-.054,.318],[s*.335,-.007,.239],.023,.017);
      } else if(b==='shiba'||b==='coyote') {
        oval(k+'-dot',ivory,[s*.165,.182,.306],[.072,.029,.044]);
      } else {
        leaf(k+'-fold',trim,[s*.168,-.144,.183],[s*.373,-.245,.107],[s*.441,-.431,.008],.122,body);
        pin(k+'-crest',b==='jackal' ? gold : ivory,[s*.064,.158,.356],[s*.283,.338,.083],.026,.047);
      }
    }
    if(b==='wolf') repeat(3,i=>leaf('forelock'+i,body,[(i-1)*.115,.372,-.096],[(i-1)*.099,.417,.086],
      [(i-1)*.089,.211+Math.abs(i-1)*.067,.371],.093,ivory));
  }
  if (is(b,'cat','lynx','panther','puma','leopard','tiger','liger','rabbit','lion','seal','rat','marten')) {
    const short=is(b,'seal','rat','marten');
    const color=is(b,'panther','seal','cat','rabbit','marten','rat') ? ivory : ink;
    for(const s of sides) for (const i of [-1,1]) {
      pin('whisker'+s+'-'+i,color,[s*.175,-.119+.031*i,short ? .461 : .395],
        [s*(short ? .461 : .512),-.129+.077*i,.378],.012,.006);
    }
    if(b==='lynx') for(const s of sides) leaf('tuft'+s,trim,[s*.369,.354,-.037],
        [s*.442,.561,.004],[s*.576,.719,-.084],.047,ink);
  }
  if (is(b,'peacock','eagle','hawk','swan','swallow','crane','cardinal','raven')) {
    const tint=b==='raven' ? ink : b==='swan' ? ivory : b==='cardinal' ? red : trim;
    for(const s of sides) repeat(3,i=>leaf('facial-quill'+s+'-'+i,tint,[s*.194,.033,.144],
      [s*.337,.052-i*.067,.163],[s*(.598-i*.057),.179-i*.148,-.067],.056,accent));
    if (b==='cardinal') pin('cap',red,[0,.231,.081],[0,.776,-.081],.205);
  }
  if (g==='dancer' || g==='sprite') {
    for (const s of sides) {
      arc('lash'+s,ink,[s*.061,.089,.392],[s*.201,.141,.357],[s*.382,.162,.22],.029,ink);
      pin('pendant'+s,gold,[s*.351,-.027,.123],[s*.416,-.267,.16],.013,.02);
      oval('pearl'+s,ivory,[s*.416,-.302,.165],[.049,.071,.046],0,'eye');
    }
    if(is(t,'bow','turn','lean')) repeat(3,i=>leaf('bang'+i,trim,[-.07,.341,-.081],
      [-.061+i*.101,.364,.171],[.05+i*.15,.191-i*.018,.361-i*.037],.072,accent));
  }
  if(g==='arena'||g==='marshal'||g==='zodiac') {
    for(const s of sides) {
      const u=g==='arena' ? .401 : .365;
      pin('temple'+s,trim,[s*.26,.298,.131],[s*u,.173,.106],.083,.09);
      if (g==='arena') pin('cheek-guard'+s,gold,[s*.39,.198,.157],[s*.36,-.128,.177],.069,.058);
      else {
        pin('tassel'+s,red,[s*u,.216,.075],[s*(u+.148),-.196,.09],.025,.071);
        oval('tassel-top'+s,gold,[s*u,.202,.123],[.059,.066,.07]);
      }
    }
  }
}

function mantle(p,w) {
  const {style : g,species : b,stance : t,body,accent,trim,pin,line,oval,tile,leaf,arc}=p;
  if (is(g,'patrol','pair')) return;
  if(is(g,'feral','cat','rogue','giant','sphinx','flame','inferno','rider','centaur','tide','wheel','athlete','stellar')) {
    const metal=is(g,'rider','centaur','giant','sphinx','stellar','wheel','tide');
    const color=metal ? (is(g,'giant','rider') ? brass : is(g,'wheel','tide') ? silver : gold) :
      g==='feral' ? hair : g==='cat' ? plum : g==='rogue' ? ink : trim;
    for (const s of sides) {
      const k='collar'+s;
      line(k,color,[[s*w*.477,.121,-.092,.076],[s*w*.83,.021,.194,.105],
        [s*w*.523,-.101,.39,.064],[0,-.258,.428,.048]],accent);
      if(is(g,'tide','centaur','rider','sphinx','wheel','stellar')) {
        tile(k+'-mail',trim,[0,-.08,.381],[[.009,-.143],[w*.851,.088],[w*.75,-.173],[w*.456,-.33],[.039,-.332]],s,.043);
        repeat(2,j=>tile(k+'-scale'+j,color,[0,-.508-.136*j,.283-j*.046],
          [[.016,.05],[w*.624,.144],[w*.692,.012],[.079,-.063]],s,.085));
      }
      if(is(g,'giant','feral','rogue','cat','athlete')) {
        const cols=g==='athlete' ? ivory : g==='giant' ? gold : accent;
        line(k+'-trim',color,[[s*w*.862,-.037,.193,.065],[s*w*.761,-.39,.216,.081],
          [s*w*.372,-.688,.256,.071]],cols);
        for(const v of [0,1]) pin(k+'-bar'+v,cols,[s*w*.746,-.37-v*.185,.268],
          [s*w*.268,-.437-v*.174,.309],.031,.021);
      }
      if(g==='giant'||g==='feral') repeat(b==='wolf' ? 4 : 3,i=>{
        const v=i*.187;
        leaf(k+'-fur'+i,trim,[s*w*(.263+v),.076,.11],[s*w*(.486+v),.194,.094],
          [s*w*(.772+v),.347-i*.121,-.201],.131,i%2 ? accent : body);
      });
      if(g==='inferno'||g==='flame') {
        pin(k+'-belt',gold,[0,-.688,.319],[s*w*.697,-.512,.146],.024,.032);
        pin(k+'-ribbon',red,[0,-.618,.316],[s*w*.646,-.458,.173],.026,.03);
      }
    }
    oval('clasp',color,[0,-.253,.424],[.116,.115,.041]);
    oval('enamel',accent,[0,-.253,.463],[.064,.066,.025],0,'eye');
  } else if (g==='dancer'||g==='circus') {
    for (const s of sides) {
      arc('seam'+s,accent,[s*w*.631,-.092,.267],[s*w*.352,-.495,.281],[s*w*.471,-.811,.152],.034,gold);
      if (g==='dancer') repeat(3,i=>pin('tie'+s+'-'+i,gold,[s*w*.323,-.346-i*.123,.297],
        [-s*w*.298,-.445-i*.124,.297],.012,.013));
      if (g==='circus') repeat(3,i=>pin('stripe'+s+'-'+i,ivory,[s*w*.591,-.208-i*.154,.267],
        [s*w*.124,-.281-i*.154,.3],.021,.021));
    }
  }
  if (is(g,'rider','rogue','guardian','guard','mystic','shogi','cat','dancer','marshal','centaur','oracle')) {
    for (const s of sides) repeat(g==='dancer' ? 2 : 3,i=>{
      const high=t==='leap'||t==='dash',k=s*(.764+i*.249);
      const bottom=high ? -.367-i*.277 : -1.211-i*.154;
      leaf('mantle'+s+'-'+i,i%2 ? trim : body,[s*.19,.037,-.071],
        [k*.72,-.503+i*.171,-.526],[k,bottom,-.742-i*.071],.181,accent);
    });
  }
}

function head(p) {
  const {species : b,style,body,accent,trim,relief : d,oval,line,pin,arc,leaf,ring,tile}=p;
  const bird=birds.includes(b), dog=dogs.includes(b), cat=cats.includes(b);
  const round=is(b,'bear','grizzly','panda','raccoon','rat','badger','tiger','liger','leopard','lion');
  const horns=is(b,'bull','ox','buffalo','goat','eland','stag','wyrm','kirin');
  const equine=is(b,'horse','kirin','unicorn','stag','eland');
  const giant=is(b,'imp','ogre','troll','cyclops','tengu');
  const aquatic=is(b,'shark','ray','seal');
  const wide=heavy.includes(b) ? .48 : dog ? .408 : .428;
  const skin=is(b,'panda','sheep') ? ivory : body;
  oval('cranium',skin,[0,0,0],[wide,.40,.386],1);
  eyes(p,b==='cyclops');
  markings(p);
  if (is(b,'lion','liger','sheep','grizzly','baboon')) {
    const n=b==='liger' ? 7 : 9;
    repeat(n,(i,a)=>{
      const r=b==='lion' ? .716 : b==='liger' ? .619 : .548;
      leaf('mane'+i,b==='sheep' ? ivory : hair,[.202*sin(a),.20*cos(a),-.035],
        [.44*sin(a),.436*cos(a),-.018],[r*sin(a+.15),r*cos(a+.15)-.06,-.17],
        b==='grizzly' ? .106 : .185,b==='sheep' ? skin : accent);
    });
  }
  if (bird || b==='tengu') {
    const hooked=is(b,'eagle','hawk','raven'), long=is(b,'crane','swan','tengu');
    line('beak',b==='tengu' ? red : gold,[[0,-.075,.298,.179,.108],[0,-.092,.509,.138,.091],
      [0,hooked ? -.242 : -.114,long ? .896 : .649,.014,.018]],brass);
    if (is(b,'rooster','cardinal','peacock')) {
      for(const s of [-1,0,1]) leaf('comb'+s,b==='peacock' ? gold : red,[s*.166,.252,.06],
        [s*.188,.508-.062*Math.abs(s),-.024],[s*.235,.636-.111*Math.abs(s),-.226],.099,accent);
      if(b==='rooster') oval('wattle',red,[0,-.245,.368],[.068,.135,.089]);
    } else {
      leaf('poll',trim,[0,.281,.11],[0,.427,-.233],[0,.296,-.708],.152,accent);
    }
  } else if (b==='elephant') {
    line('trunk',body,[[0,-.108,.263,.154],[0,-.223,.546,.107],[.062,-.489,.676,.095],
      [.332,-.529,.689,.079],[.442,-.41,.736,.065]],peach);
    for (const s of sides) {
      oval('fan-ear'+s,body,[s*.474,-.05,-.062],[.285,.427,.125],1);
      oval('fan-ear-lining'+s,peach,[s*.514,-.056,.002],[.181,.301,.097]);
      arc('tusk'+s,ivory,[s*.221,-.197,.212],[s*.264,-.337,.432],[s*.282,-.214,.708],.077);
    }
  } else if (is(b,'cobra','shark','ray','drake','scorpion')) {
    oval('mouth',ink,[0,-.161,.247],[.289,.12,.211]);
    oval('jaw-chin',ivory,[0,-.253,.221],[.271,.072,.217]);
    for(const s of sides) {
      pin('canine'+s,ivory,[s*.175,-.081,.433],[s*.169,-.216,.439],.041);
      if (b==='cobra') oval('hood'+s,accent,[s*.297,-.069,-.189],[.346,.579,.163],1);
      if (aquatic) leaf('fin'+s,body,[s*.227,.066,-.087],[s*.472,.042,-.093],
        [s*(b==='ray' ? .936 : .631),b==='ray' ? .333 : .148,-.364],.148,accent);
      if(b==='scorpion') arc('mandible'+s,trim,[s*.344,-.108,.189],[s*.296,-.181,.504],[s*.206,-.094,.654],.093);
    }
    if (b==='shark'||b==='drake') leaf('dorsal',body,[0,.299,.006],[0,.483,-.106],[0,.687,-.416],.133,accent);
    if (b==='cobra') pin('tongue',red,[0,-.173,.374],[.108,-.256,.761],.035);
  } else {
    const large=is(b,'buffalo','ox','bull','rhino','boar','warthog','gorilla');
    const depth=large ? .472 : dog||equine ? .485 : .344;
    const swell=large ? .292 : equine ? .219 : .151;
    const hide=cat||dog||round||b==='seal'||b==='rabbit' ? ivory : giant ? skin : peach;
    if (cat||dog||b==='rabbit') {
      for (const s of sides) oval('muzzle'+s,hide,[s*.092,-.133,depth],[swell,.11,dog ? .135 : .103]);
    } else oval('muzzle',hide,[0,-.149,depth],[giant ? .249 : swell+.014,.148,.145]);
    if (large || equine) {
      for (const s of sides) oval('nostril'+s,ink,[s*.088,-.13,depth+.131],[.033,.043,.019]);
    } else if(giant) {
      pin('nose',peach,[0,-.012,.321],[0,-.097,.503],.072,.026);
      for(const s of sides) pin('fang'+s,ivory,[s*.178,-.185,.386],[s*.231,-.067,.42],.043);
    } else oval('nose',b==='rabbit' ? peach : ink,[0,-.062,depth+.088],[.073,.048,.046]);
    if (b==='rhino'||b==='unicorn') pin('horn',ivory,[0,b==='rhino' ? -.028 : .267,b==='rhino' ? .497 : .17],
      [0,b==='rhino' ? .302 : .787,b==='rhino' ? .717 : .316],.103);
    if (is(b,'boar','warthog','wyrm')) for (const s of sides) {
      arc('ivory'+s,ivory,[s*.18,-.241,.381],[s*.284,-.178,.555],[s*.327,b==='warthog' ? .17 : .015,.658],.07);
    }
    if (b==='moth') {
      for(const s of sides) {
        arc('feeler'+s,trim,[s*.106,.236,.039],[s*.176,.501,.056],[s*.304,.629,.055],.035,accent);
        oval('sensor'+s,accent,[s*.304,.629,.055],[.068,.066,.057]);
      }
    } else if (b!=='seal') for (const s of sides) {
      if (round) {
        const r=b==='rat' ? .248 : .153;
        oval('ear'+s,b==='panda' ? ink : skin,[s*.337,.318,-.048],[r,r,.096]);
        oval('ear-inner'+s,peach,[s*.348,.314,.017],[r*.622,r*.6,.05]);
      } else if(is(b,'ram','sheep')) {
        ring('curl'+s,brass,[s*.394,.059,.067],.203,.078);
        pin('curl-tip'+s,gold,[s*.594,.008,.1],[s*.399,-.056,.316],.079);
      } else {
        const y=b==='rabbit' ? .943 : b==='jackal' ? .813 : b==='fox' ? .714 : giant ? .211 : b==='hound' ? -.226 : horns ? .24 : .548;
        const x=giant||horns ? .666 : b==='rabbit' ? .371 : b==='hound' ? .639 : .428;
        leaf('ear'+s,skin,[s*.201,.142,-.044],[s*(x+.245)*.5,(y+.155)*.54,.006],[s*x,y,-.052],.138,trim);
        pin('ear-inner'+s,peach,[s*.319,.205,.069],[s*x*.948,y*.922,.012],.054);
      }
      if (horns) {
        const tall=is(b,'stag','eland','goat','kirin');
        const w=tall ? .464 : b==='buffalo' ? .923 : .743;
        const y=tall ? .813 : b==='wyrm' ? .624 : .494;
        arc('horn'+s,brass,[s*.23,.223,.018],[s*w,.308,-.002],[s*(w+.061),y,-.182],
          b==='stag' ? .073 : .125,b==='wyrm' ? accent : ivory);
        if (b==='stag') for (const h of [0,1]) {
          pin('antler'+s+'-'+h,ivory,[s*.483,.36+h*.172,-.042],[s*(.71-.38*h),.532+h*.211,-.026],.048);
        }
      }
      if (is(b,'tiger','liger','leopard','raccoon','badger','shiba')) repeat(b==='leopard' ? 4 : 2,i=>{
        const h=.011-i*.089;
        pin('mark'+s+'-'+i,ink,[s*.394,h,.121],[s*.247,h-.058,.302],b==='leopard' ? .036 : .03,b==='leopard' ? .038 : .016);
      });
      if (b==='panda') oval('patch'+s,ink,[s*.201,.021,.281],[.136,.14,.067]);
      if (b==='lynx'||dog) leaf('ruff'+s,skin,[s*.263,.03,.068],[s*.417,-.108,.036],[s*.592,-.217,-.026],.118,ivory);
    }
    if(is(b,'tiger','liger','leopard','raccoon')) for(const s of [-1,0,1]) {
      pin('stripe'+s,ink,[s*.126,.377,.135],[s*.079,.19,.327],.046);
    }
  }
  if (is(d,'visor','mask')) {
    tile('visor',ink,[0,.032,.429],[[-.402,.165],[0,.083],[.402,.165],[.287,-.054],[0,-.088],[-.287,-.054]]);
    for(const s of sides) pin('slit'+s,cyan,[s*.044,.076,.506],[s*.313,.137,.507],.026,.015,'eye');
  } else if(d==='crown'||d==='crest') {
    const n=d==='crown' ? 5 : 3;
    repeat(n,i=>{
      const x=(i-(n-1)/2)*.127;
      pin('coronet'+i,gold,[x,.307,.247],[x*1.49,.633-Math.abs(x)*.669,.11],.087);
    });
    oval('diadem',accent,[0,.306,.274],[.079,.091,.043],0,'eye');
  } else if (d==='hat') {
    oval('brim',ink,[0,.394,.014],[.635,.067,.466]);
    pin('hat',coal,[0,.415,0],[0,.922,0],.318,.392);
    pin('trim',red,[0,.471,0],[0,.581,0],.342,.368);
  } else if(d==='beard') {
    for (const s of [-1,0,1]) leaf('beard'+s,coal,[s*.112,-.208,.298],
      [s*.129,-.424,.444],[s*.177,-.768+.162*Math.abs(s),.49],.109,hair);
  } else if(d==='plume'||d==='pennant'||style==='arena') {
    leaf('helmet-plume',red,[0,.277,-.042],[0,.629,-.119],[0,.365,-.784],.118,accent);
  }
}

// Each stance specifies lateral shift, hip height, shoulder line, forward
// lean, stride, then wrist heights and extensions in the frontal plane.
const stances = {
  bow:    [-.06,1.24,2.048,.316,.407,2.072,1.735,.728,.538],
  crouch: [ .07, .94,1.887,.211,.709,1.107,1.631,.91,.682],
  dash:   [ .22,1.086,2.105,.314,.643,1.663,2.213,1.043,.783],
  flex:   [0,1.26,2.37,.056,.551,2.749,2.621,.972,.921],
  leap:   [-.14,1.424,2.463,.18,.447,1.875,2.962,1.072,.775],
  lean:   [-.21,1.193,2.109,-.066,.574,2.582,1.48,.897,.91],
  sit:    [ .12, .614,1.568,.049,.421,1.036,1.249,.605,.664],
  stride: [ .08,1.273,2.271,.121,.482,1.45,2.257,.763,.946],
  sweep:  [-.13,1.106,2.051,.201,.642,2.154,1.664,1.14,.956],
  tall:   [0,1.357,2.452,.008,.351,1.57,1.947,.611,.924],
  turn:   [ .182,1.219,2.269,.077,.472,2.429,1.579,.649,.906]
};

function wings(p, y, z, n) {
  const {species : b,style,leaf,oval,arc,body,accent,trim}=p;
  const moth=b==='moth', mechanical=metallic.includes(style);
  for(const s of sides) {
    const k='wing-'+s+'-';
    arc(k+'ridge',trim,[s*.255,y-.121,z],[s*.97,y+.601,z-.161],[s*1.476,y+.923,z-.39],.126,accent);
    repeat(n,i=>{
      const t=i/(n-1), x=1.475-.52*t, high=1.101-1.745*t;
      leaf(k+'quill'+i,i%2 ? trim : body,[s*.271,y-.056-.451*t,z-.093],[s*(x-.442),y+high*.411,z-.224],
        [s*x,y+high,z-.357],moth ? .297 : mechanical ? .104 : .175,accent);
      if (moth||b==='peacock') oval(k+'eye'+i,gold,[s*(x-.433),y+high*.432,z-.137],[.114,.085,.037]);
    });
  }
}

function backdrop(p,x,y,z) {
  const {style : g,relief : d,species : b,body,accent,trim,pin,leaf,oval,arc,ring,line}=p;
  const back=z-.409;
  if (is(g,'sphinx')||d==='wing'||d==='train') wings(p,y,back,b==='moth' ? 3 : b==='peacock' ? 5 : 4);
  if (is(d,'meteor','star','galaxy','sun','moon','wisps','heart','relic','mirror') ||
      is(g,'mirror','stellar','oracle','dancer','zodiac')) {
    const size=g==='stellar' ? 1.167 : d==='star' ? .961 : g==='zodiac' ? .737 : .819;
    const height=y+(g==='zodiac' ? .136 : .36);
    if (d==='moon') {
      const row=[];
      repeat(11,i=>{
        const a=1.028+.438*i;
        row.push([x+size*cos(a),height+size*sin(a),back,.008+.117*sin(i*PI/10),.052]);
      });
      line('lunar-arc',ivory,row,gold);
    } else if (d==='heart') {
      for(const s of sides) line('heart'+s,accent,[[x,height+.483,back,.051],[x+s*.491,height+.696,back,.06],
        [x+s*.821,height+.339,back,.057],[x+s*.662,height-.028,back,.052],[x,height-.731,back,.044]],ivory);
    } else {
      ring('corona',d==='mirror' ? silver : gold,[x,height,back],size,.036);
      if (d==='mirror') oval('mirror',accent,[x,height,back],[.789,.792,.029],1,'glow');
      if (d==='galaxy') ring('orbit',accent,[x,height,back],1.019,.035,[1.244,.248,.31]);
      const n=g==='zodiac' ? 12 : d==='sun' ? 15 : d==='wisps' ? 3 : g==='mirror' ? 8 : 5;
      repeat(n,(i,a)=>{
        const at=(r,v)=>[x+r*cos(a),height+r*sin(a),back+v];
        if (d==='wisps') leaf('spirit'+i,accent,at(size,.085),at(size+.097,.088),at(size+.311,.149),.095,ivory);
        else pin('ray'+i,accent,at(size-.035,.02),at(size+(d==='sun' ? .295 : .135),.023),.061,.009,'eye');
      });
    }
  }
  if (g==='flame'||g==='inferno'||d==='flame') {
    for (const s of sides) repeat(g==='inferno' ? 5 : 3,i=>{
      const a=.407+i*.184, h=y+.844-i*.28;
      leaf('aura'+s+'-'+i,red,[s*.287,y-1,back],[s*a,y-.446,back-.101],[s*(a+.349),h,back-.169],.184,flame);
      arc('spark'+s+'-'+i,gold,[s*(a+.095),h-.34,back],[s*(a+.313),h,back-.076],
        [s*(a+.203),h+.295,back-.13],.061,flame);
    });
  }
  if (is(d,'bolts','spiral')||g==='gale') {
    for (const s of sides) {
      const rows=[];
      repeat(9,i=>{
        const a=i*.628;
        rows.push([s*1.267*cos(a),.539+.255*i,-.139+1.044*sin(a),.018+i*.006]);
      });
      line('wind'+s,accent,rows,ivory,[0,1,0],6,'glow');
      if(d==='bolts') repeat(3,i=>{
        const h=y+.698-i*.433;
        pin('spark'+s+'-'+i,i===1 ? ivory : cyan,[s*1.311,h,back],[s*1.027,h-.482,back],.061,.021,'eye');
        pin('zig'+s+'-'+i,cyan,[s*1.026,h-.482,back],[s*1.357,h-.409,back],.018,.031,'eye');
      });
    }
  }
  if (d==='mountain') for(const s of sides) repeat(3,i=>{
    pin('outcrop'+s+'-'+i,coal,[s*(.89+i*.193),.151,-.051],[s*(.974+i*.113),.444+i*.298,-.462],.182,.045);
  });
  if (is(d,'pennant','scarf','sash','quill') || is(g,'rogue','marshal','banquet')) {
    const high=d==='pennant', tint=g==='marshal' ? body : accent;
    if(high) pin('standard',brass,[-.992,.476,back],[-1.055,3.291,back],.043,.039);
    for (const s of sides) {
      const start=high ? [-1.054,3.231-.143*s,back] : [x,y+.046*s,z];
      leaf('streamer'+s,tint,start,[-.812,high ? 3.582-.174*s : y+.264*s,back-.139],
        [high ? -.236 : -1.399,high ? 3.326-.104*s : y+.439*s,back-.455],high ? .126 : .091,ivory);
    }
  }
  if(g==='crystal'||g==='polar'||d==='triad'||d==='turbine') for (const s of sides) {
    const key='wing-'+s+'-';
    if(g==='polar'||d==='turbine') {
      pin(key+'casing',silver,[s*.813,y-.456,back-.23],[s*.923,y+.283,back],.193,.242);
      pin(key+'core',cyan,[s*.923,y+.286,back],[s*.96,y+.469,back+.015],.161,.102,'eye');
      leaf(key+'jet',cyan,[s*.863,y-.247,back-.24],[s*.97,y-.738,back-.481],[s*1.094,y-1.292,back-.741],.139,ivory);
    }
    if(d!=='turbine') repeat(3,i=>{
      const length=.419+.221*i;
      pin(key+'crystal'+i,i%2 ? accent : ivory,[s*.506,y-.208,back],
        [s*(.782+length*.634),y+.742-i*.504,back-.27],.143);
    });
  }
}

function relic(p) {
  const {accent,trim,relief : d,oval,pin,line,arc,tile,ring,leaf}=p;
  const gem=(name,x,y,z,size,color=accent) => {
    pin(name+'-upper',color,[x,y,z],[x,y+size,z],size*.62);
    pin(name+'-lower',trim,[x,y,z],[x,y-size,z],size*.62);
  };
  if (is(d,'badge','disk','coin','bell','wheel','mirror','yoyo')) {
    const r=d==='disk' ? .462 : d==='wheel' ? .384 : d==='bell' ? .194 : .306;
    if (d==='bell'||d==='yoyo') pin('cord',brass,[0,.002,0],[0,-.392,.055],.017,.016);
    const y=d==='bell'||d==='yoyo' ? -.41 : 0;
    pin('rim',d==='coin' ? gold : trim,[0,y,.089],[0,y,.206],r,r*.963);
    ring('bezel',gold,[0,y,.218],r*.814,.032);
    const n=d==='wheel' ? 9 : d==='disk' ? 6 : 4;
    repeat(n,(i,a)=>pin('spoke'+i,accent,[0,y,.229],[r*.72*sin(a),y+r*.72*cos(a),.231],.056,.021));
    oval('stone',ivory,[0,y,.223],[r*.275,r*.276,.061],0,'eye');
  } else if (is(d,'gem','bead','star','moon','heart','meteor','relic','perfume','pearl','wisps','ball','galaxy','spiral')) {
    if(is(d,'star','gem','relic')) {
      gem('crystal',0,.329,.024,.263);
      if(d==='star') for(const s of sides) pin('ray'+s,gold,[0,.331,.022],[s*.316,.331,0],.067);
    } else {
      const r=d==='pearl' ? .211 : d==='ball' ? .293 : .161;
      oval('sphere',d==='ball' ? hair : accent,[0,.27,.055],[r,r,r],1,d==='wisps' ? 'eye' : 'accent');
      if (d==='perfume') pin('vial',gold,[0,.421,.055],[0,.57,.055],.074,.053);
      if (d==='ball') pin('stripe',ivory,[0,.048,.248],[0,.482,.248],.029,.029);
      if (d==='bead'||d==='spiral') repeat(7,(i,a)=>oval('pearl'+i,trim,[.235*sin(a),.27+.235*cos(a),.081],[.059,.06,.053]));
      if (d==='meteor'||d==='wisps') leaf('fire',accent,[0,.158,.02],[.176,.441,.019],[.31,.753,-.06],.11,ivory);
    }
  } else if (is(d,'cloche','bucket','tureen','corn')) {
    if(d==='corn') {
      oval('corn',gold,[0,.236,.129],[.137,.362,.133],1);
      for (const s of sides) leaf('husk'+s,'#8daf54',[0,-.078,.09],[s*.157,.123,.141],[s*.213,.389,.222],.103,'#bae784');
    } else if(d==='bucket') {
      pin('pail',silver,[0,-.266,.164],[0,.048,.164],.161,.23);
      ring('handle',accent,[0,.075,.168],.202);
    } else {
      oval('dish',silver,[0,.132,.125],[.428,.037,.344]);
      oval('dome',d==='tureen' ? gold : ivory,[0,.145,.121],[.291,.197,.25],1);
      oval('knob',trim,[0,.374,.134],[.061,.076,.063]);
      for(const s of sides) arc('steam'+s,ivory,[s*.166,.261,.102],[s*.064,.44,.118],[s*.189,.634,.142],.017);
    }
  } else if (is(d,'fan','scroll','quill','lyre','twin','cross','crescent','lance','staff','fang','anchor','anvil')) {
    if (d==='fan'||d==='quill') {
      repeat(d==='fan' ? 8 : 3,i=>{
        const a=d==='fan' ? -1.06+i*.301 : (i-1)*.25;
        leaf('fan'+i,i%2 ? accent : ivory,[0,.025,.104],[.279*sin(a),.279*cos(a),.095],
          [.527*sin(a),.582*cos(a),.033],.084,trim);
      });
    } else if(d==='scroll') {
      tile('paper',ivory,[0,.036,.177],[[-.24,0],[-.24,.464],[.24,.464],[.24,0]]);
      for(const s of sides)pin('roller'+s,brass,[s*.236,-.057,.142],[s*.236,.563,.142],.059,.063);
      repeat(4,i=>pin('ink'+i,coal,[-.144,.163+i*.081,.246],[.077,.157+i*.081,.244],.012,.01));
    } else if(d==='lyre'||d==='anchor') {
      for(const s of sides) arc('fork'+s,gold,[0,.014,.126],[s*.24,.289,.143],[s*.237,.612,.093],.069);
      if (d==='lyre') {
        pin('neck',brass,[-.226,.528,.111],[.226,.528,.111],.036,.032);
        repeat(3,i=>pin('string'+i,ivory,[(i-1)*.095,.127,.105],[(i-1)*.095,.523,.111],.009,.011));
      } else pin('stem',gold,[0,.021,.123],[0,.694,.132],.062,.038);
    } else if (d==='anvil') {
      tile('forge',ink,[0,.112,.09],[[-.39,.32],[.418,.32],[.329,.189],[.097,.156],[.135,.052],[.264,0],
        [.283,-.077],[-.198,-.077],[-.114,.065],[-.087,.154],[-.319,.199]],1,.14);
      pin('hot-rim',flame,[-.401,.435,.246],[.413,.436,.244],.019,.023);
    } else {
      const h=d==='staff'||d==='lance' ? 1.04 : .612;
      pin('axis',d==='lance' ? silver : gold,[0,-.67*h,.15],[0,h,.05],.04,.035);
      if(d==='staff') gem('spindle',0,h,.05,.159,cyan);
      else if(d==='lance') tile('fin',cyan,[0,h-.014,.041],[[-.126,.023],[0,.507],[.116,.023],[0,-.104]]);
      else if(d==='cross') for (const s of sides) pin('crossbar'+s,ivory,[s*.317,.233,.071],[-s*.319,.814,.099],.029,.049);
      else {
        arc('curve',silver,[0,h,.056],[.272,h-.17,.124],[.367,h-.624,.128],.136,accent);
        if(d==='twin') arc('inner',gold,[0,h,.056],[-.272,h-.17,.124],[-.367,h-.624,.128],.133);
      }
    }
  } else if (d==='spring') {
    const points=[];
    repeat(22,i=>points.push([.176*cos(i),.045*i-.077,.177*sin(i),.029]));
    line('coil',brass,points,gold);
  } else if(d==='tower') {
    pin('pillar',ivory,[0,.01,.073],[0,.54,.073],.261,.21);
    for (const s of [-1,0,1]) tile('tooth'+s,trim,[s*.182,.5,.127],[[-.061,0],[.063,0],[.063,.155],[-.061,.155]]);
  }
}

// Costume details follow the chest, leaving the muzzle, ears and dorsal
// elements visible. Arms use a separate transform at the shoulder.
function chest(p,w) {
  const { style : g,relief : d,body,accent,trim,line,oval,pin,leaf,tile,ring }=p;
  mantle(p,w);
  const badge = (y,z,tint,r=.126) => {
    tile('clasp',gold,[0,y,z],[[-r,0],[0,r*1.42],[r,0],[0,-r*1.167]]);
    oval('jewel',tint,[0,y,z+.068],[r*.552,r*.891,.023],0,'eye');
  };
  if (is(g,'dancer','circus','sprite')) {
    for (const s of sides) {
      leaf('bow'+s,trim,[0,0,.27],[s*.237,.016,.311],[s*.405,.161,.201],.132,accent);
      leaf('train'+s,trim,[0,-.077,.284],[s*.266,-.247,.272],[s*.404,-.567,.167],.096,ivory);
    }
    if (g==='circus') repeat(3,i=>oval('pom'+i,i===1 ? red : gold,[0,-.258-.201*i,.28],[.061,.061,.055]));
    if (g==='sprite') {
      pin('bib',accent,[0,-.109,.302],[0,-.57,.26],.194,.087);
      pin('lace',ivory,[-.124,-.109,.348],[.124,-.109,.348],.047,.051);
    }
    badge(0,.31,accent,.117);
  } else if (is(g,'crystal','polar','alloy','mirror','guard','guardian','arena')) {
    const tech=metallic.includes(g);
    for(const s of sides) {
      tile('pectoral'+s,trim,[0,-.028,.298],[[.014,.078],[w*.867,.121],[w*.923,-.077],
        [w*.57,-.343],[.042,-.399]],s,.089);
      pin('inlay'+s,tech ? cyan : gold,[s*.076,-.283,.404],[s*w*.819,-.114,.398],.02,.027,'eye');
      if (g==='crystal') for(const j of [0,1]) pin('shard'+s+'-'+j,accent,
        [s*w*.595,-.046,.177],[s*w*(.93+.29*j),.449-j*.167,.23],.076,.011,'accent');
      if (g==='polar') repeat(3,i=>pin('frost'+s+'-'+i,ivory,[s*w*.209,-.187,.413],
        [s*w*.705,-.174*i+.084,.437],.023,.012));
      if (g==='guard') pin('cross'+s,silver,[s*w*.808,-.748,.355],[-s*w*.69,.095,.418],.057,.031);
    }
    if (g==='guardian') ring('gorget',gold,[0,-.252,.409],.215,.035);
    if (g==='mirror') repeat(5,(i,a)=>oval('mirror-bead'+i,ivory,[.182*cos(a),-.173+.182*sin(a),.409],[.033,.032,.034]));
    if (g==='alloy') repeat(3,i=>pin('vent'+i,ink,[-.185,-.449-.083*i,.307],[.185,-.449-.083*i,.307],.025,.028));
    badge(-.174,.418,accent,.153);
  } else if (is(g,'marshal','zodiac','banquet','mystic','gale','oracle','shogi')) {
    for(const s of sides) {
      const key='lapel'+s;
      line(key,trim,[[s*w*.676,.04,.146,.105],[s*w*.368,-.146,.339,.085],
        [0,-.376,.316,.063],[-s*w*.552,-.739,.216,.053]],accent);
      if (is(g,'marshal','zodiac')) repeat(g==='marshal' ? 3 : 2,i=>{
        tile(key+'-scale'+i,g==='marshal' ? brass : gold,[s*w*.249,-.428-i*.154,.256-i*.018],
          [[0,.085],[w*.398,.131],[w*.387,-.022],[w*.139,-.083],[0,-.053]],s);
      });
      if (is(g,'oracle','mystic')) repeat(4,i=>{
        const a=(i+.24)*.357;
        oval(key+'-bead'+i,i%2 ? gold : ivory,[s*w*.651*sin(a),-.272*cos(a),.335-.119*sin(a)],
          [.066,.062,.061]);
      });
      if(g==='gale') leaf(key+'-stole',trim,[s*.096,-.014,.331],[s*.509,-.297,.097],
        [s*.641,-.829,-.133],.111,red);
    }
    if (g==='shogi') {
      tile('tablet',ivory,[0,-.24,.364],[[-.241,-.25],[.241,-.25],[.162,.147],[0,.24],[-.162,.147]]);
      for(const i of [-1,0,1])pin('mark'+i,ink,[-.13,-.289+.097*i,.437],[.13,-.28+.097*i,.437],.019,.022);
      pin('vertical',ink,[0,-.44,.443],[0,-.123,.444],.017,.019);
    } else badge(g==='banquet' ? .021 : -.315,.355,accent);
  } else {
    for (const s of sides) {
      const k='chest'+s;
      const color=g==='athlete' ? trim : body;
      oval(k,color,[s*w*.389,-.161,.201],[w*.523,.208,.169]);
      if (g==='athlete') pin(k+'-stripe',ivory,[s*w*.683,-.049,.313],[s*.096,-.244,.381],.026,.019);
      if (g==='feral'||g==='cat')leaf(k+'-tuft',ivory,[s*.133,.036,.214],
        [s*.236,-.074,.369],[s*.266,-.286,.345],.081,body);
      if (is(g,'giant','flame','inferno')) repeat(2,i=>oval(k+'-rib'+i,body,
        [s*w*.22,-.402-i*.193,.213],[w*.217,.122,.094]));
      if(is(g,'flame','inferno')) {
        leaf(k+'-flare',red,[0,-.438,.379],[s*.211,-.262,.391],[s*.442,.083,.329],.105,gold);
        leaf(k+'-fire',gold,[s*.056,-.442,.396],[s*.236,-.298,.428],[s*.431,-.12,.374],.036,ivory);
      }
    }
    if(is(g,'giant','rogue','rider','pair','patrol','tide','sphinx','wheel'))
      pin('sling',g==='tide' ? cyan : hair,[-w*.713,.032,.288],[w*.56,-.824,.352],.059,.071);
    if (d==='relic'||g==='stellar'||g==='inferno'||d==='triad') badge(-.211,.379,accent,.171);
    if (g==='tide') for(const s of sides) repeat(3,i=>leaf('fin'+s+'-'+i,body,
      [s*.283,-.134,.069],[s*.497,-.224-i*.118,.075],[s*.697,-.172-i*.184,-.037],.056,cyan));
  }
  if(d==='collar'||d==='scarf')pin('collar',trim,[0,-.02,0],[0,.146,0],w*.653,w*.526);
  if (d==='cuff'||d==='claw') badge(-.633,.277,accent,.09);
}

function arms(p,x,y,z,w,r,extra=false) {
  const { style : g,relief : d,species : b,stance,body,accent,trim,sub }=p;
  const [, , , , , ly,ry,lx,rx]=stances[stance];
  for(const s of sides) {
    const side=s===1, k='upper-arm-'+s+'-'+(extra ? 'rear-' : '');
    const raised=is(stance,'flex','leap','turn') ? .085 : 0;
    const origin=[x+s*w*.881,y+(side ? raised : -raised),z];
    const t=sub(origin,1,k);
    const { line,oval,pin,tile,leaf }=t;
    const wrist=[s*(side ? rx : lx)-s*w*.881,extra ? -.778 : (side ? ry : ly)-origin[1],
      (side ? .49 : .381)+(stance==='dash' ? (side ? .164 : -.544) : 0)+(stance==='turn' ? (side ? -.17 : .188) : 0)];
    const elbow=[s*(.328+Math.abs(wrist[0])*.283),wrist[1]*.447-.246,
      (side ? .125 : .061)+(stance==='dash' ? (side ? .084 : -.253) : -.09)];
    const a=heavy.includes(b) ? 1.1 : 1;
    const size=r*a;
    line('deltoid',body,[[0,0,0,size*.93],[...mix(front,elbow,.42),size*1.056],[...elbow,size*.768]],body,[1,0,0],9);
    const armor=metallic.includes(g)||is(g,'marshal','centaur','arena','guardian','zodiac','mirror','stellar');
    oval('pauldron',armor ? trim : body,front,[size*1.31,size*1.14,size*1.21]);
    if(armor&&!extra) {
      const v=size*1.28;
      tile('rim',accent,[0,-.031,size*.828],[[-v*.7,v*.19],[0,v*.93],[v*1.04,v*.571],[v*.927,-v*.333],
        [v*.336,-v*.789],[-v*.717,-v*.4]],s,.061);
      pin('stud',gold,[s*v*.221,-.034,size*.847],[s*v*.221,-.034,size*1.337],.074,.046);
      if(is(g,'arena','guard','guardian','zodiac'))pin('spur',silver,[s*v*.622,.031,-.03],[s*v*1.746,.277,-.177],.086);
    }
    if (g==='marshal'||g==='banquet'||g==='gale'||g==='mystic') {
      const [u,v,h]=elbow;
      leaf('sleeve',trim,[u,v+.065,h],[u+s*.174,v-.267,h-.033],[u+s*.073,v-.623,h-.265],.187,accent);
    }
    line('forearm',armor ? ink : body,[[...elbow,size*.81],[...mix(elbow,wrist,.358),size*1.038],
      [...wrist,size*.668]],trim,[1,0,0],8);
    const cuff=extra ? trim : d==='cuff' ? gold : accent;
    pin('bracer',cuff,mix(elbow,wrist,.571),mix(elbow,wrist,.79),size*1.021,size*.936,'accent');
    const glove=heavy.includes(b)||is(g,'athlete','flame','polar') ? .182 : .135;
    const hand=t.sub(wrist,glove/.155,'hand-');
    hand.oval('palm',g==='athlete' ? accent : body,front,[.158,.169,.154]);
    const claw=extra||is(d,'claw','extra')||is(b,'scorpion','drake');
    for(const i of [-1,0,1]) {
      const v=i*.077;
      hand.pin('finger'+i,is(g,'polar','alloy') ? silver : trim,[v,.061,.088],[v,-.09,.111],.048,.039);
      if (claw) hand.arc('nail'+i,ivory,[v,-.04,.119],[v*1.474,-.114,.266],[v*1.537,-.248,.305],.033);
    }
    if(!extra&&side) relic(t.sub(wrist,Math.min(1,(1.32-z-wrist[2])/.382),'object-'));
    if(!extra&&!side&&d==='twin') relic(t.sub(wrist,.865,'left-'));
    if (!extra && d==='triad') head(t.sub([s*.278,.044,.171],.529,'spirit-',{species : 'wolf',relief : 'triad'}));
  }
}

function hindquarters(p,x,hip,z) {
  const {species : b,body,trim,accent,oval,pin,line,leaf,style:g,stance:t,relief:d}=p;
  if (is(g,'centaur','rider','sphinx')) {
    const rider=g==='rider', horse=g!=='sphinx', hide=rider ? hair : body;

    line('flank',hide,[[x,hip-.209,z+.357,.263,.258],[x,hip-.143,z-.038,.398,.419],
      [-.063,hip-.17,z-.672,.402,.336],[-.111,hip-.168,z-1.145,.441,.466],
      [-.158,hip-.217,z-1.43,.194,.283]],hide,[1,0,0],12);
    if (rider) {
      line('mount-neck',hide,[[.039,hip-.249,z+.194,.249],[-.208,hip+.169,z+.288,.187],
        [-.509,hip+.412,z+.321,.167]],brass);
      head(p.sub([-.53,hip+.411,z+.427],.713,'mount-',{species : b==='wyrm' ? 'drake' : 'horse',body : hide,relief : null}));
    }
    for(const s of sides) for(const hind of [false,true]) {
      const key=(hind ? 'hind' : 'fore')+s;
      const rear=hind ? -.918 : .027;
      const stride=(hind ? -s : s)*.185;
      const lifted=(t==='leap'||t==='dash')&&!hind;
      const u=s*.285+(hind ? -.113 : x),h=hip-.246;
      const hoof=[u+s*.084,lifted ? .569+.187*s : .23,z+rear+stride+(lifted ? .291 : -.017)];
      line(key+'-leg',hide,[[u,h,z+rear,.199],[u+.052*s,h*.648,z+rear+(hind ? -.156 : .161),.109],
        [u+.06*s,.427+(lifted ? .391 : 0),z+rear+stride-.048,.087],[...hoof,.098]],hide);
      oval(key+'-foot',horse ? ink : trim,hoof,[.135,.115,.186]);
      pin(key+'-band',accent,hoof,[hoof[0],hoof[1]+.119,hoof[2]-.025],.131,.118);
    }
    const rear=z-1.31;
    if(d==='scorpion') line('tail-sting',trim,[[-.11,hip,rear,.108],[-.71,hip+.295,rear-.247,.085],
      [-.991,hip+.759,rear-.068,.116],[-1.08,hip+.879,z-.543,.081],[-.858,hip+.559,z-.35,.013]],red);
    else leaf('mane-tail',hair,[-.139,hip,rear],[-.661,hip-.12,rear-.092],[-.817,hip-.804,rear+.278],.147,trim);
    return;
  }
  const spread=stances[t][4];
  const paws=!hooves.includes(b);
  for(const s of sides) {
    const key='leg'+s;
    const bent=t==='leap'&&s===1;
    const stride=t==='sit' ? .617 : s*(t==='stride' ? .388 : t==='dash' ? -.47 : t==='turn' ? .254 : .156);
    const foot=[s*spread+(bent ? .198 : 0),bent ? .697 : .242,z+stride];
    const knee=[s*spread*.841+x*.411,t==='sit' ? .343 : hip*.581+.125+(bent ? .294 : 0),
      z+stride*.795+(t==='sit' ? -.212 : .34)];
    const thick=heavy.includes(b)||g==='giant'||g==='polar' ? .225 : light.includes(g) ? .134 : .18;
    const top=[x*.341+s*.204,hip,z];
    line(key+'-thigh',is(g,'feral','cat') ? body : coal,[[...top,thick*.868],[...mix(top,knee,.335),thick*1.141],
      [...knee,thick*.716]],body,[1,0,0],9);
    oval(key+'-knee',trim,knee,[thick*.851,thick*.79,thick*.854]);
    const heel=[s*spread,foot[1]+.08,foot[2]-.101];
    const calf=mix(knee,heel,.394);
    calf[2]-=.113;
    line(key+'-calf',body,[[...knee,thick*.711],[...calf,thick*.931],[...heel,thick*.539]],trim);
    pin(key+'-greave',accent,mix(knee,heel,.346),mix(knee,heel,.544),thick*.987,thick*.916);
    oval(key+'-shoe',paws ? body : ink,foot,[thick*1.03,.131,.237]);
    if (paws) for(const i of [-1,0,1]) pin(key+'-toe'+i,ivory,
      [foot[0]+i*thick*.513,foot[1]-.023,foot[2]+.161],[foot[0]+i*thick*.594,foot[1]-.065,foot[2]+.289],.052);
  }
  if (g==='wheel') {
    for(const s of sides) {
      const root=[s*.771,.601,.261];
      pin('hub'+s,ink,[root[0],.601,.008],root,.508,.486);
      p.ring('rim'+s,accent,root,.397,.051);
      repeat(6,(i,a)=>pin('spoke'+s+'-'+i,silver,root,[s*.771+.343*cos(a),.601+.343*sin(a),.274],.045,.028));
    }
    pin('axle',trim,[-.786,.631,.157],[.786,.631,.157],.108,.086);
  }
  if (is(g,'dancer','circus','gale','cat','sprite','feral','athlete','zodiac','flame','rogue')) {
    const furry=is(b,'fox','marten','wolf','raccoon','coyote','shiba');
    const bird=birds.includes(b);
    const end=bird ? 1.31 : furry ? 1.14 : .99;
    line('tail',body,[[0,hip,-.22,.081],[-.242,hip-.221,-.448,furry ? .142 : .064],
      [-.737,hip-.272,-.539,furry ? .225 : .073],[-end,hip+.176,-.439,furry ? .141 : .044],
      [-end+.103,hip+.471,-.494,.011]],bird ? trim : ivory);
    if(bird) for (const s of sides) leaf('tail-feather'+s,trim,[-.321,hip,-.542],
      [-.816,hip+.111,-.54],[-1.183,hip+.451*s,-.664],.129,accent);
  }
}

function figure(p) {
  const {style : g,species : b,relief : d,stance,body,accent,trim,line,pin,tile,leaf,sub}=p;
  const [x,base,y,lean]=stances[stance];
  const mounted=is(g,'centaur','rider','sphinx');
  const stocky=heavy.includes(b)||is(g,'giant','polar','guard','inferno','alloy');
  const slim=light.includes(g)||is(g,'gale','mystic','banquet','rogue','tide');
  const w=g==='giant' ? .701 : stocky ? .584 : slim ? .394 : .485;
  const r=stocky ? .216 : slim ? .144 : .177;
  const hip=mounted ? Math.max(1.232,base) : base;
  const z=mounted ? .253 : 0;
  const v=z+lean;
  const h=y+(slim ? .498 : .553);
  const size=g==='sprite' ? 1.236 : g==='giant' ? 1.161 : g==='feral' ? 1.131 : g==='centaur' ? .897 : stocky ? 1.039 : .962;
  hindquarters(p,x,hip,z);
  backdrop(p,x,y,v);
  line('trunk',is(g,'dancer','rogue','gale','circus','arena') ? ink : body,
    [[0,hip-.133,z,w*.578,.245],[x*.264,hip+.083,z,w*.722,.286],
      [x*.565,hip+.294,z+lean*.385,w*.661,.261],[x,y-.21,v,w,.353],
      [x,y,v,w*.916,.292],[x,y+.204,v+.036,w*.321,.167]],body,[1,0,0],12);
  pin('collarbone',body,[x,y+.127,v],[x,h-.11,v+.11],.187,.155);
  pin('belt',trim,[x*.219,hip-.018,z],[x*.302,hip+.087,z+.019],w*.788,w*.767);
  tile('buckle',gold,[x*.274,hip+.014,z+Math.max(.263,w*.771)],
    [[-.101,0],[0,.12],[.101,0],[0,-.117]]);
  if(is(g,'marshal','gale','dancer','oracle','banquet','mystic','circus','mirror','shogi','zodiac')) {
    const skirt=g==='dancer'||g==='circus';
    const length=skirt ? .346 : g==='marshal' ? .714 : Math.min(.89,hip*.827);
    const n=skirt ? 10 : 7;
    repeat(n,(i,a)=>{
      const sinA=sin(a), cosA=cos(a);
      const at=(r,h)=>[x*.247+r*sinA,hip-h,z+r*.794*cosA];
      const span=skirt ? .791 : .634;
      const end=length*(1+sinA*.141);
      leaf('pleat'+i,i%2 ? trim : body,at(.277,-.066),at(span*.742,end*.464),
        at(span,end),skirt ? .171 : .188,accent);
    });
    if (g==='banquet') tile('apron',ivory,[0,hip-.07,z+.412],
      [[-.22,.061],[.218,.061],[.316,-.571],[0,-.717],[-.351,-.573]]);
  }
  chest(sub([x,y,v],1,'chest-'),w);
  if(d==='extra') arms(p,x,y-.452,v-.046,w,r*.869,true);
  arms(p,x,y,v,w,r);
  head(sub([x,h,v+.114],size,'face-'));
}

// Patrol figures are half as high as their leader. Keep the gesture and
// facial structure but omit finger and toe articulation at this scale.
function flanker(p, side) {
  const {line,oval,pin,sub,body,trim,accent} = p;
  const h=side>0 ? 1.986 : 2.273;
  line('uniform',body,[[0,1.134,0,.351,.237],[0,1.719,0,.404,.288],[0,h,0,.497,.289],
    [0,h+.146,0,.172]],trim);
  pin('sash',accent,[-.306,h,.242],[.26,h-.639,.273],.055,.061);
  for (const s of sides) {
    const l=s===side;
    const hoof=[s*.447,.169,l ? .193 : -.188];
    const wrist=[s*(l ? .942 : .584),h-(l ? .168 : .825),l ? .24 : .078];
    line('leg'+s,coal,[[s*.207,1.251,0,.184],[s*.402,.728,l ? .263 : .054,.136],[...hoof,.089]],body);
    oval('shoe'+s,ink,hoof,[.16,.127,.207]);
    line('arm'+s,body,[[s*.419,h,0,.19],[s*.693,h-.381,-.176,.101],[...wrist,.138]],accent);
    oval('glove'+s,trim,wrist,[.183,.16,.152]);
  }
  head(sub([0,h+.524,.112],1.055,'head-'));
}

function build(tools) {
  const [,style,species,stance,relief]=tools.anatomy.split('-');
  const trim = metallic.includes(style) ? silver : is(style,'dancer','rogue','gale') ? plum:
    is(style,'flame','inferno','marshal','arena','circus') ? red : style==='zodiac' ? brass:
    is(style,'oracle','shogi','banquet','stellar') ? ivory : ink;
  const p=frame({tools,style,species,stance,relief,trim,body : tools.body,accent : tools.accent});
  if (style==='pair'||style==='patrol') {
    const trio=style==='patrol';
    if(trio) figure(p.sub([0,.046,-.439],.817,'captain-'));
    for(const s of sides) {
      const options=s>0 ? {stance : 'sweep',relief : trio ? 'cuff' : 'gem',body : p.accent,accent : trim}
        : trio ? {stance : 'bow',relief : 'claw'} : {};
      const high=trio ? .021 : s*.084+.082;
      const companion=p.sub([s*(trio ? .869 : .646),high,trio ? .364 : s*.094],trio ? .499 : .672,'companion'+s+'-',options);
      if (trio) flanker(companion,s);
      else figure(companion);
    }
  } else figure(p);
}

export const clanBuilders = Object.fromEntries(clanGroups.map(([name]) => [name, build]));
