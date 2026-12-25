// Text-inspired illusions. Their closed solids, inlays and glow accents all
// share the board palette and use the same pose pivots as the other wildlife.
const { sin, cos, PI } = Math;
const sides = [-1, 1], front = [0,0,0], depth = [0,0,1];
const coal = '#211e34', plum = '#50395a', silver = '#bfd8e4', cream = '#fff2d3';
const brass = '#c98636', ruby = '#dc4158', mint = '#6acdb0', gold = '#f7c04b';
const around = (n, add) => {
  for (let i=0; i<n; i++) add(2*PI*i/n, i);
};
const motif = p => p.anatomy.slice('mirage-'.length);

function gem(p, id, at, r, color, facets = 5) {
  const [x,y,z] = at;
  p.curve(id, color, [[x,y-r*1.42,z,.012],[x,y+.14*r,z,r],[x,y+r*1.19,z,.019]],
    cream, [1,0,0], facets, 'accent');
}

function oracle(p, id, at, r, color = p.accent) {
  const [x,y,z] = at;
  p.oval(id+'-sclera',cream,at,[r,r*.68,r*.33],1);
  p.oval(id+'-iris',color,[x,y,z+r*.25],[r*.51,r*.55,r*.149],1,'eye');
  p.oval(id+'-pupil',coal,[x,y,z+r*.39],[r*.136,r*.47,r*.068],0,'dark');
  p.bead(id+'-glint',cream,[x+r*.214,y+r*.243,z+r*.404],r*.091,'eye');
  for (const s of sides) p.curve(id+'-lid-'+s,coal,
    [[x-r*1.134,y,z,.027],[x,y+s*r*.619,z+r*.193,.061],[x+r*1.134,y,z,.011]],p.body,depth,7);
}

// The number and orientation of the fingers express each hand's action.
// All phalanges and the wrist inherit one moving joint per side.
function hand(p, id, [x,y,z], r, angle, curl, tint) {
  const at = (u,v,d) => [x+r*(u*cos(angle)-v*sin(angle)),y+r*(u*sin(angle)+v*cos(angle)),z+r*d];
  p.oval(id+'-heel',tint,[x,y,z],[r*.94,r,r*.482],1);
  for (let j=0; j<4; j++) {
    const u=(j-1.5)*.427, h=2.362-.327*u*u-(j===0?.24:0), tip=at(u*1.506,h-curl,.193+.653*curl);
    p.curve(id+'-digit-'+j,tint,[[...at(u,.476,0),r*.247],[...at(u*1.283,1.232,.021),r*.216],
      [...at(u*1.444,h-.319,.133+.201*curl),r*.175],[...tip,r*.137]],p.accent,depth,7);
    p.oval(id+'-pad-'+j,p.accent,tip,[r*.136,r*.161,r*.143],0,'accent');
  }
  const s=angle>0 ? 1 : -1;
  p.curve(id+'-thumb',tint,[[...at(.663*s,-.231,0),r*.338],[...at(1.209*s,.396,.13),r*.251],
    [...at(1.48*s,.921,.402),r*.126]],p.accent);
}

const handForms = {
  // centre height, spread, curl, number of orbiting seals, crown
  reveal: [1.64, .89, .03, 1, 'lens'],
  enthrall: [1.55, .29, .61, 2, 'chains'],
  excavate: [1.75, 1.98, .11, 3, 'shards'],
  exhume: [1.43, .87, .51, 1, 'bones'],
  ward: [1.63, 1.52, .21, 3, 'ward'],
  retrieve: [1.48, .52, .36, 2, 'lens'],
  join: [1.56, -.31, .12, 2, 'helix'],
  usurp: [1.65, 1.14, .69, 3, 'chains'],
  seal: [1.55, .26, .21, 1, 'ward']
};
function palms(p) {
  const [h,spread,curl,seals,crown]=handForms[motif(p)];
  hand(p,'palm',[0,h,0],.591,0,curl,p.body);
  oracle(p,'palm-sign',[0,h,.281],.399);
  p.curve('wrist',coal,[[0,.221,0,.076],[-.182,.709,-.226,.31],[0,h-.39,0,.394]],p.body);
  p.ring('cuff','accent',[-.116,.884,-.157],.386,undefined,.062,p.accent);
  for (const s of sides) {
    const tag='pincer-echo-'+s, u=spread>1.68 ? .737 : .916;
    const pos=[s*u,h+.164*cos(spread),.27];
    p.curve(tag+'-arm',coal,[[s*.083,.803,-.119,.118],[s*.642,.972,-.14,.156],[...pos,.126]],p.body);
    hand(p,tag,pos,.229,-s*spread,curl,p.body);
    if (crown==='chains') {
      for (let j=0; j<4; j++) p.ring(tag+'-link-'+j,'accent',[s*(.61+.088*j),.8-.141*j,.096],
        .104,[0,j%2?.95:0,0],.032,p.accent);
    } else if (crown==='bones') {
      for(let j=0;j<3;j++) p.curve('rib-'+s+'-'+j,cream,[[0,.55+.147*j,.29,.045],[s*.541,.541+.184*j,.229,.053],
        [s*.627,.777+.21*j,-.078,.027]],silver);
    } else if (crown==='helix') p.curve('twine-'+s,p.accent,[[s*.601,.269,0,.012],[-s*.38,.74,.31,.066],
      [s*.77,1.635,-.153,.049],[-s*.198,2.961,-.248,.015]],cream);
    else if (crown==='shards') for(let j=0;j<3;j++) gem(p,'stone-'+s+'-'+j,[s*(.36+.335*j),.393+.117*j,.167],.157,p.body,4);
  }
  if (crown==='ward') {
    p.ring('halo','accent',[0,1.594,-.242],1.168,front,.063,p.accent);
    around(8,(a,i)=>gem(p,'ward-'+i,[1.169*sin(a),1.594+1.169*cos(a),-.242],.107,p.accent));
  } else if (crown==='lens') {
    p.ring('glass','accent',[0,h,.459],.526,front,.039,brass);
    p.curve('handle',brass,[[.369,h-.373,.467,.067],[.54,h-.578,.481,.078],
      [.693,h-.741,.459,.044]],gold);
    p.curve('reflection',cream,[[-.384,h+.067,.513,.021],[-.338,h+.221,.525,.032],
      [-.167,h+.373,.506,.012]],silver,depth,6,'glow');
  }
  if (motif(p)==='usurp') {
    // Three fused palms; the two outer emblems echo the central gaze.
    for(const s of sides) {
      p.oval('secondary-'+s,plum,[s*.432,1.065,.031],[.213,.265,.264]);
      oracle(p,'secondary-'+s,[s*.432,1.065,.283],.182);
    }
  } else if (motif(p)==='enthrall') {
    p.curve('bond',p.accent,[[-.927,1.593,.473,.026],[-.428,1.071,.448,.028],
      [.434,1.075,.443,.031],[.903,1.574,.453,.028]],cream);
    gem(p,'keystone',[0,1.029,.427],.144,p.accent);
  }
  for (let j=0; j<seals; j++) {
    const x=(j-(seals-1)/2)*.489;
    p.box('seal-'+j,'body',[x,.49+.161*x*x,.571],[.319,.431,.057],[0,0,-x*.46],coal);
    gem(p,'sign-'+j,[x,.49+.161*x*x,.611],.108,p.accent,4);
  }
}

// A torn cloak descends in a ring of separate pointed panels. The angle
// changes which panels overlap at the front.
function mantle(p, y, count, hem, tint, angle=.13) {
  p.curve('bodice',coal,[[0,.57,0,hem*.476],[0,1.287,0,.266],[0,y,0,.394]],p.body,[1,0,0],14);
  around(count,(a,i)=>{
    const tip=a+angle, mid=a+angle*.5, length=.139+(i%3)*.114;
    const x=sin(tip)*hem, z=cos(tip)*hem*.798;
    p.curve('train-'+i,i%2?tint:p.body,[[sin(a)*.246,y-.166,.207*cos(a),.159,.127],
      [sin(mid)*.335,1.251,.296*cos(mid),.177,.128],[.742*x,.688,.863*z,.234,.114],
      [x,length,z,.026,.019]],p.accent,[cos(mid),0,-sin(mid)],7);
  });
  p.ring('belt','accent',[0,1.359,0],.404,undefined,.042,p.accent);
  gem(p,'buckle',[0,1.356,.426],.117,p.accent);
}

function mask(p,h,width,tint) {
  p.curve('mask',tint,[[0,h-.417,.045,.094,.093],[0,h-.031,.086,width,.34],
    [0,h+.267,.019,width*.88,.282],[0,h+.418,.01,.102,.121]],p.body,[1,0,0],12);
  for (const s of sides) {
    p.curve('visor-'+s,coal,[[s*.039,h-.034,.427,.032],[s*.184,h+.003,.396,.057],
      [s*width,h+.101,.236,.014]],coal,depth);
    p.bead('glance-'+s,p.accent,[s*.158,h+.009,.451],.043,'eye');
  }
}

function fan(p,s,from,tip,count,width,tint) {
  const [x,y,z]=from,[u,v,d]=tip;
  for (let j=0; j<count; j++) {
    const tag='wing-'+s+'-feather-'+j, t=j/(count-1), reach=u-.253*t+.091*sin(t*PI);
    const end=[s*reach,v-1.311*t,d-.221*t];
    p.plume(tag,[s*x,y,z],[s*(x*.44+reach*.56),y+.51-.881*t,z-.149],end,width,tint,p.accent);
    p.twig(tag+'-rib',p.accent,[s*x,y,z+.049],end,.029,.011);
  }
}

const eclipseForms = {
  dawn: ['sun','ray',8,7],
  double: ['twin','ray',4,2],
  return: ['antler','feather',5,3],
  noctule: ['ear','bat',3,2],
  consume: ['sun','maw',6,1],
  eclipseQueen: ['spire','feather',6,5],
  sanctuary: ['veil','ray',7,4]
};
function eclipse(p) {
  const [crown,wing,span,points]=eclipseForms[motif(p)], h=2.242;
  mantle(p,1.961,span+1,.814,plum,-.58);
  p.oval('cowl',p.body,[0,h,0],[.462,.537,.394],2);
  oracle(p,'gaze',[0,h,.378],.325);
  p.ring('coronet','accent',[0,h,-.185],.682,front,.056,p.accent);
  for (let i=0; i<points; i++) {
    const t=(i-(points-1)/2)*.337;
    const x=sin(t), y=cos(t);
    p.plume('corona-'+i,[x*.416,h+y*.46,-.181],[x*.747,h+y*.76,-.185],
      [x*1.218,h+y*1.226,-.217],.103,p.body,p.accent);
  }
  for (const s of sides) {
    const name='wing-'+s;
    if (wing==='bat') {
      const root=[s*.27,2.253,-.201], bend=[s*.88,2.796,-.261];
      p.twig(name+'-arm',p.body,root,bend,.105,.071);
      for(let j=0;j<4;j++) {
        const tip=[s*(1.514-j*.18),2.531-.421*j,-.288];
        p.plume(name+'-web-'+j,bend,[s*(1.13-.155*j),2.349-.241*j,-.299],tip,.21,plum,p.body);
        p.twig(name+'-finger-'+j,p.accent,bend,tip,.036,.013);
      }
    } else if (wing==='maw') {
      p.curve(name+'-ridge',p.body,[[s*.266,2.216,-.181,.132],[s*1.219,1.962,.126,.264],
        [s*.891,.816,.377,.14],[s*.432,.698,.434,.032]],p.accent);
      for (let i=0;i<span;i++) p.twig(name+'-fang-'+i,cream,[s*1.124,1.986-.176*i,.211],
        [s*.757,1.846-.173*i,.312],.089,.011);
    } else fan(p,s,[.276,2.23,-.186],[1.459,wing==='ray'?2.971:2.557,-.16],span,wing==='ray'?.133:.219,p.body);
    if (crown==='twin') {
      p.curve('branch-'+s,p.body,[[s*.077,1.441,.043,.128],[s*.649,1.193,.095,.089],[s*.892,1.653,.351,.132]],p.accent);
      oracle(p,'twin-'+s,[s*.892,1.666,.457],.24);
    } else if (crown==='veil') {
      p.curve('scarf-'+s,p.accent,[[s*.249,2.485,.164,.131],[s*.558,1.877,.248,.147],
        [s*.257,1.614,.471,.11],[-s*.841,.523,.579,.009]],cream);
    } else if (crown==='sun') {
      p.ring('sun-'+s,'glow',[0,h,-.173],.863+s*.074,front,.031,p.accent);
    } else {
      p.curve('horn-'+s,p.body,[[s*.204,2.426,.11,.101],[s*.451,2.793,.05,crown==='ear'?.183:.092],
        [s*(crown==='spire'?.263:.641),3.231,-.134,.017]],p.accent);
      if (crown==='antler') for(let j=0;j<2;j++) p.twig('tine-'+s+'-'+j,p.accent,
        [s*(.44+j*.124),2.77+.176*j,.041],[s*(.799+.141*j),2.93+.219*j,.032],.066,.012);
    }
  }
}

const groveForms = {
  forestQueen: ['crown','bud',7,5],
  keeper: ['keys','thorn',5,3],
  whiteWitch: ['hat','ice',6,4],
  blossom: ['petal','bloom',8,3],
  poplar: ['branch','bud',4,6]
};
function grove(p) {
  const [crown,ends,folds,leaves]=groveForms[motif(p)];
  const h=crown==='branch'?1.993:2.273;
  mantle(p,h-.264,folds,.79,'#779e99',.414);
  mask(p,h,.351,cream);
  for(const s of sides) {
    const side=s===1?'staff':'forest', root=[s*.389,1.897,.003], wrist=[s*.799,1.743,.451];
    const branch=crown==='branch';
    p.curve(side+'-sleeve',p.body,[[...root,.164],[s*.688,1.542,.117,.186],[...wrist,.132]],p.accent);
    p.bead(side+'-hand',cream,wrist,.137);
    const path=[[s*.272,h+.061,.047,.116],[s*.493,h+.461,.022,.086],
      [s*.814,h+.584,-.174,.056],[s*1.167,h+.922,-.317,.018]];
    p.curve('bough-'+s,branch?'#77503d':p.body,path,p.accent);
    for(let i=0; i<leaves; i++) {
      const t=i/leaves, x=.347+.701*t, y=h+.234+.521*t, sign=i%2 ? 1 : -1;
      const label='leaf-'+s+'-'+i, z=-.19*t;
      p.plume(label,[s*x,y,z],[s*(x+.119),y+.12+.163*sign,z],
        [s*(x+.208),y+.227+.261*sign,z-.143],.137,p.body,p.accent);
      p.twig(label+'-grain',cream,[s*x,y,z+.043],[s*(x+.176),y+.167+.243*sign,z-.037],.016,.008);
    }
    if (branch) {
      for(let i=0;i<3;i++) p.curve('root-'+s+'-'+i,'#77503d',[[0,1.296,.026,.146],
        [s*(.34+.091*i),.516,.242*i,.113],[s*(.89+.184*i),.167,.32*i,.028]],mint);
    } else {
      for(let i=0;i<3;i++) p.curve('veil-'+s+'-'+i,cream,[[s*.213,h+.211,-.034,.107],
        [s*(.328+.112*i),h-.076,-.133,.12],[s*(.481+.177*i),h-.687,-.289,.083],
        [s*(.215+.193*i),h-1.109,-.263,.012]],p.accent);
    }
    const x=s*.813;
    if (ends==='bud') {
      p.twig(side+'-twig',mint,wrist,[s*1.043,2.042,.568],.049,.028);
      p.oval(side+'-bud',p.accent,[s*1.051,2.124,.568],[.136,.198,.129]);
      for(const u of sides) p.plume(side+'-sepal-'+u,[s*1.031,1.972,.535],[s*1.06+u*.115,2.069,.623],
        [s*1.036+u*.162,2.249,.626],.067,mint,cream);
    } else if (ends==='thorn') {
      p.ring(side+'-keyhead','accent',[x,1.979,.469],.168,front,.057,brass);
      p.twig(side+'-key',brass,[x,1.826,.469],[x,.891,.469],.053,.078);
      for(let i=0;i<(s>0?3:2);i++) p.box(side+'-bit-'+i,'accent',[x+s*.118,.939+.144*i,.469],
        [.234-.049*i,.078,.106],front,p.accent);
    } else if (ends==='bloom') {
      around(5,(a,i)=>p.plume(side+'-petal-'+i,wrist,[x+.199*sin(a),1.756+.188*cos(a),.617],
        [x+.346*sin(a),1.751+.349*cos(a),.576],.113,p.body,p.accent));
      p.bead(side+'-heart',gold,[x,1.75,.689],.11);
    } else {
      for(let i=0;i<3;i++) gem(p,side+'-ice-'+i,[x+s*(.042+.126*i),1.994-.226*i,.694],.131-i*.021,p.accent,4);
    }
  }
  if (crown==='branch') {
    for(let j=-1;j<=1;j++) {
      const x=.261*j;
      p.curve('leader-'+j,p.body,[[x*.476,h+.227,-.113,.061],
        [x,h+.705,-.108,.041],[x*1.12,h+1.148-.147*Math.abs(j),-.168,.013]],cream);
      p.oval('catkin-'+j,p.accent,[x*1.12,h+1.089-.147*Math.abs(j),-.168],[.077,.138,.084],0);
    }
  }
  if(crown==='hat') {
    p.curve('cap',p.body,[[0,2.544,.013,.491],[.089,2.921,-.021,.301],
      [-.167,3.264,.024,.141],[-.394,3.32,.021,.019]],p.accent,[1,0,0],12);
    p.ring('brim','accent',[0,2.51,0],.553,[1.48,.133,0],.079,p.accent);
  } else if(crown==='crown'||crown==='petal') {
    const flower=crown==='petal';
    for(let i=-2;i<=2;i++) {
      const x=i*.176;
      p.plume('tiara-'+i,[x*.5,h+.131,.338],[x*.841,h+.428,.326],
        [x,h+.684-.123*Math.abs(i),.179],flower?.159:.089,p.body,p.accent);
    }
    gem(p,'forehead',[0,h+.253,.394],.092,p.accent);
  } else if(crown==='keys') {
    p.ring('lock','accent',[0,h+.391,.021],.155,front,.051,brass);
    p.box('latch','accent',[0,h+.281,.261],[.29,.204,.169],front,p.accent);
    p.bead('keyhole',coal,[0,h+.28,.347],.062);
  }
}

// The painters carry tools and pigments. A sculptor's armature is exposed
// where parts of the unfinished figure have yet to acquire a surface.
function atelier(p) {
  const k=motif(p), raw=k==='unfinished', beast=k==='shadowCanvas', metal=k==='artifice';
  const maker=k==='creation', n=maker?7:metal?4:raw?3:5;
  p.curve('torso',coal,[[0,.716,-.115,.195],[0,1.304,0,.277],[0,1.892,0,.516],[0,2.156,0,.181]],
    p.body,[1,0,0],12);
  if (beast) {
    p.oval('head',p.body,[0,2.35,.089],[.561,.487,.503],2);
    p.oval('muzzle',coal,[0,2.186,.473],[.371,.206,.244],1);
    p.eyes(.268,2.422,.452,.113,p.accent);
  } else mask(p,2.452,.354,metal?silver:cream);
  for (const s of sides) {
    const tag=s===1?'staff':'studio', wire=raw&&s<0;
    const hip=[s*.176,1.143,.042], knee=[s*.341,.583,.13], foot=[s*.433,.182,.268];
    p.twig('thigh-'+s,wire?brass:p.body,hip,knee,wire?.052:.185,wire?.063:.145);
    p.twig('greave-'+s,wire?brass:p.body,knee,foot,wire?.049:.183,wire?.04:.111);
    p.oval('foot-'+s,wire?brass:coal,foot,[.232,.142,.321]);
    if (wire) {
      for(let i=0;i<4;i++) p.ring('support-'+i,'accent',[s*(.429-i*.046),.284+.181*i,.236-i*.05],.147,undefined,.022,brass);
    } else gem(p,'joint-'+s,[knee[0],knee[1],.298],.109,p.accent);
    const hand=[s*.86,s>0?2.079:1.548,.44];
    p.curve(tag+'-arm',wire?brass:p.body,[[s*.367,1.935,0,wire?.056:.166],[s*.741,1.473,.214,wire?.05:.127],
      [...hand,wire?.058:.102]],p.accent);
    p.bead(tag+'-palm',wire?brass:cream,hand,.143);
    if(beast) {
      p.curve('horn-'+s,coal,[[s*.351,2.524,.084,.149],[s*.689,2.857,.114,.084],[s*.547,3.304,.118,.017]],p.accent);
      p.twig('fang-'+s,cream,[s*.213,2.134,.652],[s*.186,1.858,.701],.079,.013);
      fan(p,s,[.28,2.273,-.19],[1.473,2.748,-.377],4,.197,coal);
    } else if(metal) {
      for(let i=0;i<3;i++) {
        const u=.673+i*.186;
        p.box('fin-'+s+'-'+i,'body',[s*u,2.436-.218*i,-.228],[.231,1.278,.214],[0,0,-s*(.221+.141*i)],i%2?silver:p.body);
        p.bead('hinge-'+s+'-'+i,p.accent,[s*u,2.376-.218*i,-.102],.096);
      }
    } else {
      for(let i=0;i<(maker?3:1); i++) {
        const label='brush-'+s+'-'+i;
        const top=[s*(1.058+.19*i),2.79-.174*i,.521];
        p.twig(label+'-handle',brass,[s*.649,.809,.398],top,.031,.052);
        p.curve(label+'-tip',cream,[[...top,.063],[top[0],top[1]+.147,.539,.124],[top[0]+s*.058,top[1]+.39,.52,.011]],i===1?ruby:p.accent);
      }
    }
  }
  if(metal) {
    p.ring('gear','accent',[0,2.341,-.194],.843,front,.122,brass);
    around(12,(a,i)=>p.box('tooth-'+i,'accent',[.99*sin(a),2.341+.99*cos(a),-.194],[.208,.238,.171],[0,0,-a],p.accent));
  } else if (!beast) {
    p.oval('palette',raw?brass:p.body,[-.709,1.579,.553],[.51,.333,.114],2);
    for(let i=0;i<n;i++) {
      const a=2*PI*i/n;
      p.bead('paint-'+i,[ruby,cream,mint,gold,'#795bd5','#5684cb','#ee7364'][i],[-.71+.327*sin(a),1.57+.196*cos(a),.658],.082);
    }
    if(raw) {
      for(let j=0;j<3;j++){
        p.box('chisel-chip-'+j,'accent',[-.694-.139*j,.221,.219+.121*j],
          [.175,.162,.113],[.391,.396*j,.291*j],cream);
      }
      p.plume('fracture',[-.357,2.497,.258],[-.169,2.316,.376],[-.057,2.097,.211],.044,coal,brass);
    }
    if(maker) {
      p.ring('orbital-frame','accent',[0,2.233,-.27],1.091,front,.053,p.accent);
      around(3,(a,i)=>gem(p,'gem-'+i,[1.091*sin(a),2.233+1.091*cos(a),-.231],.124,p.accent));
    } else if(!raw) {
      p.oval('beret',p.body,[0,2.813,.018],[.529,.222,.429]);
      p.bead('button',brass,[-.151,3.013,.142],.081);
    }
  }
  oracle(p,'heart',[0,1.769,.473],.286);
}

const stageForms = {
  porcelain: ['ruff','bells',4,2],
  masks: ['cloak','faces',5,3],
  juggler: ['fool','balls',6,5],
  masterChanter: ['monk','bells',5,4],
  apprentice: ['hood','wand',4,1],
  nightmare: ['sorcerer','wand',7,3],
  lyricist: ['cowl','lyre',6,5],
  devotee: ['ribbon','fan',7,6],
  chanter: ['monk','chimes',4,3]
};

function stage(p) {
  const [costume,prop,pleats,n]=stageForms[motif(p)];
  const h=2.311, fool=costume==='fool';
  mantle(p,1.937,pleats,fool?.533:.737,plum,.162);
  mask(p,h,.375,costume==='ruff'||fool?cream:p.body);
  for (const s of sides) {
    const x=s*.936, y=s<0?1.791:2.139, tag=s>0?'staff':'sleeve';
    const wrist=[x,y,.418];
    p.curve(tag+'-silk',p.body,[[s*.352,1.976,0,.174],[s*.652,1.517,.081,.178],
      [x*.936,y-.126,.351,.208]],p.accent);
    p.bead(tag+'-hand',cream,wrist,.132);
    for (let i=0;i<3;i++) p.twig(tag+'-finger-'+i,cream,[x+.059*(i-1),y,.467],
      [x+.078*(i-1),y+.178-.03*Math.abs(i-1),.53],.031,.021);
    if (fool || costume==='ruff') {
      p.curve('cap-'+s,p.body,[[s*.066,2.608,.052,.227],[s*.361,2.989,-.006,.174],
        [s*.681,2.976,.094,.074],[s*.831,2.641,.217,.034]],s>0?ruby:p.accent);
      p.bead('bell-'+s,gold,[s*.827,2.588,.214],.089);
      for(let j=0;j<4;j++) p.plume('ruff-'+s+'-'+j,[0,1.976,.181],[s*.426,2.06-.066*j,.248],
        [s*.781,2.389-.147*j,.081],.107,j%2?cream:p.accent,p.body);
      if (fool) {
        const rows=[];
        for (let j=0;j<11;j++) {
          const a=j*.893,r=.013+j*.011;
          rows.push([s*.177+r*cos(a),h+r*sin(a),.494,.016]);
        }
        p.curve('swirl-'+s,cream,rows,p.accent,depth,5);
      }
    } else if (costume==='monk') {
      p.oval('sandal-'+s,brass,[s*.299,.197,.238],[.212,.115,.344]);
      p.plume('shawl-'+s,[s*.322,2.082,0],[s*.302,1.721,.333],[-s*.234,.768,.492],.146,p.accent,cream);
      for(let j=0;j<4;j++) p.bead('bead-'+s+'-'+j,brass,[s*(.06+.09*j),1.62+.061*j,.435-.012*j],.068);
    } else if (costume==='hood'||costume==='sorcerer') {
      p.curve('hood-'+s,coal,[[0,2.708,-.121,.258],[s*.366,2.503,.034,.139],
        [s*.438,2.092,.113,.183],[s*.671,1.833,.26,.033]],p.body);
      if(costume==='sorcerer') p.plume('visor-horn-'+s,[s*.267,2.401,.158],[s*.718,2.732,.03],[s*.661,3.239,-.058],.156,coal,p.accent);
    } else {
      p.plume('scarf-'+s,[s*.158,2.373,-.156],[s*.474,1.803,-.201],[s*1.064,.744,-.31],.191,p.body,p.accent);
      for(let i=0;i<3;i++) p.plume('crest-'+s+'-'+i,[0,2.496,.018],[s*(.114+.071*i),2.809,.048],
        [s*(.173+.163*i),3.176-.116*i,-.111],.093,p.body,p.accent);
    }
    if(prop==='lyre') {
      p.curve('armature-'+s,brass,[[0,1.541,.632,.082],[s*.471,1.847,.686,.109],
        [s*.416,2.167,.61,.057],[s*.528,2.229,.581,.043]],gold);
    }
    if(prop==='fan'||prop==='chimes') for(let j=0;j<n;j++) {
      const a=j*.334-.623;
      const tip=[x+.503*sin(a),y+.599*cos(a),.658];
      if(prop==='fan') {
        p.plume(tag+'-fan-'+j,wrist,[x+.346*sin(a),y+.401*cos(a),.577],tip,.103,p.body,j%2?cream:p.accent);
        p.twig(tag+'-rib-'+j,gold,wrist,tip,.023,.013);
      } else {
        p.twig(tag+'-cord-'+j,cream,wrist,[x+.131*(j-1),y-.318,.499],.018,.011);
        p.twig(tag+'-chime-'+j,brass,[x+.131*(j-1),y-.318,.499],[x+.131*(j-1),y-.627-.19*j,.499],.051,.045);
      }
    }
  }
  if(prop==='lyre') {
    p.twig('bridge',gold,[-.437,2.116,.677],[.437,2.116,.677],.038);
    for(let i=0;i<n;i++) {
      const x=.136*(i-2);
      p.twig('string-'+i,cream,[x,1.517+Math.abs(x)*.487,.664],[x,2.116,.677],.014);
    }
    p.ring('halo','accent',[0,2.283,-.231],.916,front,.039,p.accent);
  } else if(prop==='balls'||prop==='faces'||prop==='bells') {
    const faces=prop==='faces';
    for(let i=0;i<n;i++) {
      const a=PI*i/(n-1), r=faces?1.11:1.231;
      const x=r*cos(a),y=2.061+r*sin(a);
      if (faces) {
        p.oval('mask-'+i,p.accent,[x,y,.452],[.249,.267,.119]);
        oracle(p,'mask-'+i,[x,y,.576],.142,plum);
      } else if(prop==='balls') {
        p.bead('ball-'+i,[ruby,gold,mint,cream,p.accent][i],[x,y,.398],.124);
        p.curve('flight-'+i,p.accent,[[x,y,.359,.041],[x-.216,y+.052,.316,.026],[x-.314,y-.133,.237,.006]],
          cream,depth,6,'glow');
      } else {
        p.curve('chime-'+i,brass,[[x,y-.171,.462,.169],[x,y,.462,.093],[x,y+.147,.462,.063]],gold);
        p.bead('clapper-'+i,p.accent,[x,y-.199,.462],.061);
      }
    }
    if(costume==='monk') p.oval('topknot',coal,[0,2.738,-.03],[.219,.241,.202]);
  } else if (prop==='wand') {
    const h=costume==='sorcerer'?2.894:2.668;
    p.twig('staff-shaft',brass,[.714,.487,.412],[1.036,h-.109,.473],.037,.052);
    p.ring('staff-gate','accent',[1.03,h,.479],.316,front,.051,p.accent);
    oracle(p,'staff-lens',[1.03,h,.49],.195);
    around(n,(a,i)=>gem(p,'staff-crystal-'+i,[1.03+.358*sin(a),h+.358*cos(a),.477],.093,p.accent));
    if (costume==='sorcerer') {
      // Swirling overmantle threaded with small mirrored eyes.
      for (const s of sides) {
        p.curve('mantle-'+s,p.body,[[s*.162,2.326,-.139,.136],[s*.839,1.82,-.321,.227],
          [s*1.074,1.039,-.163,.176],[s*.624,.361,.092,.031]],plum);
        oracle(p,'brooch-'+s,[s*.467,1.961,.261],.193,ruby);
      }
    }
    if (costume==='sorcerer') p.curve('hat',p.body,[[0,2.601,-.124,.358],[.051,2.953,.041,.172],
      [-.344,3.368,.079,.011]],p.accent);
    else {
      p.oval('cap',p.body,[0,2.658,-.132],[.452,.291,.41]);
      p.twig('book-spine',brass,[-.839,1.513,.512],[-.839,1.833,.542],.044);
      for (const s of sides) {
        p.plume('crest-'+s,[s*.148,2.658,.035],[s*.336,2.957,.011],[s*.531,3.151,-.053],.126,p.accent,cream);
        p.box('book-'+s,'accent',[-.839+s*.172,1.727,.578],[.363,.426,.081],[.03,s*.273,0],plum);
        p.box('page-'+s,'body',[-.839+s*.172,1.741,.621],[.323,.387,.044],[.03,s*.273,0],cream);
        for (let i=0;i<4;i++) p.box('line-'+s+'-'+i,'dark',[-.839+s*.172,1.647+.066*i,.654],
          [.159+.029*(i%2),.019,.021],[.03,s*.273,0],brass);
      }
    }
  } else {
    p.ring('headdress','accent',[0,2.511,-.13],.744,front,.045,brass);
    gem(p,'pearl',[0,2.728,.298],.146,p.accent);
  }
}

const sentinelForms = {
  seismic: ['bulk','piston',3],
  phobos: ['mask','orbit',2],
  invocation: ['horns','flame',4],
  underworld: ['skull','bones',5],
  mirrorKnight: ['visor','mirror',2],
  genesis: ['halo','sun',3],
  aftermath: ['crown','eclipse',5]
};
function sentinel(p) {
  const [helm,device,rows]=sentinelForms[motif(p)];
  const heavy=helm==='bulk', dead=helm==='skull', h=heavy?2.206:2.394;
  p.oval('chest',p.body,[0,1.791,0],[heavy?.676:.511,.559,.377],2);
  p.oval('hips',coal,[0,1.194,0],[.374,.31,.311]);
  if (heavy) {
    p.box('cab','body',[0,h,.14],[.651,.634,.541],front,p.body);
    p.box('glass','dark',[0,h+.06,.425],[.561,.181,.061],front,coal);
    p.box('slit','eye',[0,h+.06,.463],[.418,.068,.044],front,p.accent);
  } else mask(p,h,.362,dead?cream:silver);
  for(let i=0;i<rows;i++) {
    const y=1.166+i*.658/rows, r=.301+.171*i/rows;
    for(const s of sides) p.curve('cuirass-'+s+'-'+i,dead?cream:p.accent,[[0,y,.389,.047],
      [s*r*.667,y+.064,.386,.068],[s*r,y+.197,.128,.047]],dead?silver:p.body);
  }
  for(const s of sides) {
    const x=heavy?1.027:.846, label='hand-'+s, arm='upper-arm-'+s, wrist=[s*x,1.437,.41];
    p.twig('thigh-'+s,p.body,[s*.188,1.21,.031],[s*.363,.729,.159],.178,.145);
    p.oval('knee-'+s,p.accent,[s*.372,.743,.196],[.169,.19,.174],1);
    p.curve('shin-'+s,coal,[[s*.36,.697,.18,.182],[s*.463,.413,.093,.145],[s*.475,.188,.137,.117]],p.body);
    p.oval('boot-'+s,p.body,[s*.462,.189,.307],[.219,.141,.354]);
    p.oval('shoulder-'+s,p.body,[s*.541,1.991,0],[heavy?.391:.268,.262,.287]);
    p.twig(arm,coal,[s*.521,1.973,.037],[s*x,1.742,.059],.164,.129);
    p.twig('gauntlet-'+s,p.body,[s*x,1.741,.058],wrist,.201,.142);
    p.bead(label,p.body,wrist,.198);
    for(let i=0;i<3;i++) p.bead(label+'-knuckle-'+i,silver,[s*x+(i-1)*.091,1.401,.574],.064);
    if (heavy) {
      p.box(label+'-hammer','body',[s*x,1.428,.253],[.693,.64,.622],front,p.body);
      for(let i=0;i<4;i++) {
        p.box(label+'-ridge-'+i,'accent',[s*x,1.241+.139*i,.591],[.597,.081,.119],front,i%2?coal:p.accent);
        p.twig('vent-'+s+'-'+i,coal,[s*(.669+.109*i),1.943,-.194],[s*(.681+.093*i),2.57+.113*i,-.19],.061,.047);
      }
    } else if(helm==='horns'||dead) {
      p.curve('horn-'+s,dead?cream:p.body,[[s*.19,h+.103,.014,.111],[s*.571,h+.411,.047,.109],
        [s*.652,h+.771,-.107,.044],[s*.464,h+.912,-.133,.009]],p.accent);
      if(dead) {
        for(let j=0;j<3;j++) p.twig('incisor-'+s+'-'+j,cream,[s*(.037+.067*j),h-.143,.391],
          [s*(.04+.066*j),h-.336,.391],.031,.023);
        p.oval('pauldron-'+s,cream,[s*.558,2.097,.109],[.296,.338,.278]);
        oracle(p,'shoulder-'+s,[s*.563,2.123,.389],.211,coal);
      } else {
        for(let i=0;i<3;i++) p.curve(label+'-flame-'+i,ruby,[[...wrist,.112],[s*(x+.123*i),1.846,.676,.119],
          [s*(x+.133*i-.214),2.031+.174*i,.759,.012]],p.accent);
      }
    } else if(helm==='visor') {
      p.plume('crest-'+s,[s*.143,2.589,.179],[s*.404,2.888,.124],[s*.587,3.212,-.242],.163,p.body,p.accent);
      if(s<0) {
        p.oval(label+'-frame',p.accent,[-x,1.757,.723],[.563,.667,.129],2);
        p.oval(label+'-glass',silver,[-x,1.757,.801],[.464,.576,.107],2);
        p.plume(label+'-glint',[-1.114,1.457,.899],[-.879,1.747,.926],[-.651,2.125,.897],.096,cream,p.accent);
      } else {
        p.twig('sword-grip',brass,[x,1.206,.469],[x,1.794,.469],.054);
        p.twig('sword-hilt',p.accent,[x-.233,1.76,.479],[x+.261,1.76,.479],.06);
        p.curve('sword-reflection',silver,[[x,1.773,.481,.096,.054],[x+.119,2.369,.493,.123,.051],
          [x+.346,3.071,.516,.009,.009]],cream,[1,0,0],4);
      }
    } else if(helm==='mask') {
      p.plume('ear-'+s,[s*.244,h,.061],[s*.417,h+.151,.019],[s*.683,h+.229,-.134],.112,p.body,p.accent);
      p.ring('orbit-'+s,'accent',[0,1.863,-.107],1.198,[1.31,s*.873,0],.035,p.accent);
      p.bead('moon-'+s,coal,[s*.996,1.863+s*.714,.363],.143);
    } else {
      fan(p,s,[.284,2.244,-.182],[1.462,helm==='halo'?2.974:2.694,-.324],rows,.154,p.body);
      p.ring('circle-'+s,'accent',[s*.846,1.478,.583],.275,front,.039,p.accent);
    }
  }
  if (device==='eclipse'||device==='sun') {
    const sun=device==='sun';
    if(!sun) {
      for(let i=-2;i<=2;i++) p.plume('crown-'+i,[i*.091,h+.211,0],[i*.18,h+.541,.028],[i*.235,3.395-.129*Math.abs(i),0],
        .09,coal,p.accent);
    }
    p.ring('aureole','accent',[0,h,-.181],sun?.701:.819,front,.043,p.accent);
    p.oval('source',sun?gold:coal,[0,1.872,.401],[.252,.259,.157],1);
    around(sun?6:8,(a,i)=>p.twig('ray-'+i,p.accent,[.241*cos(a),1.872+.241*sin(a),.451],
      [.449*cos(a),1.872+.449*sin(a),.457],.031,.013));
  } else if (device==='orbit') oracle(p,'cyclops',[0,h,.453],.241);
  else gem(p,'sigil',[0,1.956,.409],.149,p.accent,rows+2);
}

function beasts(p) {
  const k=motif(p), rabbit=k==='silhouette', down=k==='fluff', feather=k==='raptor';
  const serpent=k==='quetzal'||k==='gravewyrm', grave=k==='gravewyrm';
  if (rabbit || down) {
    const h=rabbit?1.954:1.579;
    p.oval('body',p.body,[0,h-.592,0],[.538,.719,.467],2);
    p.oval('cheeks',p.body,[0,h,.066],[.629,.537,.531],2);
    for (const s of sides) {
      p.oval('paw-'+s,p.accent,[s*.372,h-.584,.443],[.164,.209,.17]);
      p.oval('snout-'+s,p.accent,[s*.101,h-.117,.58],[.138,.084,.082]);
      if(rabbit) {
        const a=[s*.232,2.234,.06], b=[s*.417,2.864,.027], c=[s*(s<0?.302:.744),s<0?3.462:3.256,-.193];
        p.curve('ear-'+s,p.body,[[...a,.128,.097],[...b,.204,.142],[...c,.069,.049]],p.accent,[1,0,0],12);
        p.plume('lining-'+s,[a[0],2.322,.161],[b[0],2.853,.177],[c[0],c[1]-.099,-.077],.115,p.accent,cream);
      } else {
        p.oval('leg-'+s,plum,[s*.479,.362,.17],[.302,.179,.41]);
        p.curve('tail-'+s,p.body,[[s*.42,.883,0,.156],[s*1.201,.737,-.244,.219],
          [s*1.319,1.213,-.279,.091],[s*1.15,1.362,-.127,.029]],p.accent);
      }
    }
    p.eyes(.256,h+.038,.543,.126,rabbit?gold:plum);
    p.bead('nose',rabbit?ruby:coal,[0,h-.042,.661],.056);
    if(rabbit) {
      p.curve('silk-hat',coal,[[0,.149,0,.569],[0,.578,0,.64],[0,1.06,0,.739]],plum,[1,0,0],18);
      p.ring('hatband','accent',[0,.822,0],.705,undefined,.079,p.accent);
      p.ring('rim','body',[0,1.096,0],.801,undefined,.13,coal);
      for(let j=0;j<3;j++) gem(p,'spark-'+j,[(j-1)*1.006,2.426+.212*j,-.421],.147,p.accent,4);
    } else {
      around(14,(a,i)=>{
        const x=.758*sin(a), y=1.281+.852*cos(a);
        p.oval('puff-'+i,i%3?p.body:p.accent,[x,y,-.063],[.341,.358,.43]);
        if(i%2===0)p.bead('bubble-'+i,p.accent,[1.401*sin(a),1.41+1.161*cos(a),.481],.087,'glow');
      });
      p.plume('curl',[0,1.918,.311],[-.366,2.317,.291],[-.031,2.613,.103],.219,p.body,p.accent);
    }
    return;
  }
  if(serpent) {
    const coil=[[.787,.276,.417,.017],[1.077,.644,-.039,.092],[.44,.876,-.476,.172],[-.555,.684,-.367,.216],
      [-.776,1.217,-.042,.247],[.048,1.437,.151,.254],[.493,1.853,.017,.21],[.085,2.365,.116,.194]];
    p.curve('coil',p.body,coil,p.accent,[1,0,0],12);
    for(let i=1;i<7;i++) {
      const [x,y,z,r]=coil[i];
      p.oval('scale-'+i,i%2?cream:p.accent,[x,y,z+r],[r*.77,r*.51,.032],0);
      if(grave) p.twig('spike-'+i,cream,[x,y,z],[x+.236,y+.254,z-.391],.085,.014);
    }
    p.oval('skull',grave?cream:p.body,[0,2.397,.207],[.433,.378,.478],2);
    p.oval('snout',grave?silver:p.accent,[0,2.289,.658],[.321,.174,.252]);
    p.oval('jaw-chin',p.body,[0,2.081,.616],[.293,.117,.237]);
    p.eyes(.235,2.48,.602,.113,p.accent);
    for (const s of sides) {
      p.twig('fang-'+s,cream,[s*.179,2.168,.789],[s*.169,1.937,.864],.051,.009);
      if(grave) {
        p.curve('horn-'+s,coal,[[s*.227,2.611,.073,.106],[s*.537,2.841,-.021,.094],[s*.437,3.341,-.102,.016]],cream);
        for(let i=0;i<4;i++) p.curve('wing-'+s+'-bone-'+i,cream,[[s*.215,2.186,-.169,.064],
          [s*.939,2.746,-.122,.081],[s*(1.48-.19*i),2.497-.42*i,-.269,.011]],silver);
      } else {
        fan(p,s,[.271,2.229,-.091],[1.439,2.964,-.23],5,.196,mint);
        for(let j=0;j<3;j++) p.plume('silk-'+s+'-'+j,[s*.095,2.563,-.091],[s*(.148+.141*j),2.894,.011],
          [s*(.163+.141*j),3.382-.111*j,-.094],.096,gold,p.accent);
      }
    }
    if(grave) {
      p.box('slab','body',[-.912,.573,.44],[.661,.86,.151],front,plum);
      p.oval('arch',plum,[-.912,.999,.44],[.329,.289,.081]);
      p.ring('inscription','accent',[-.912,.803,.531],.169,front,.031,p.accent);
    }
    return;
  }
  p.oval('ribcage',p.body,[0,1.517,.011],[.517,.764,.461],2);
  p.oval('head',p.body,[0,2.364,.171],[.422,.429,.441],2);
  p.eyes(.212,2.423,.531,.111,p.accent);
  if(feather) {
    p.curve('beak',gold,[[0,2.292,.497,.189],[0,2.289,.786,.142],[0,2.124,.867,.018]],brass);
    for(let j=0;j<5;j++) p.plume('tail-'+j,[0,1.397,-.271],[(j-2)*.181,.819,-.662],
      [(j-2)*.339,.15,-.896],.156,p.body,p.accent);
  } else {
    p.oval('muzzle',plum,[0,2.196,.548],[.249,.155,.196]);
    p.curve('serpent-tail',coal,[[.174,1.051,-.336,.104],[1.044,.627,-.462,.084],
      [1.233,1.061,-.451,.079],[1.011,1.249,-.351,.127]],p.accent);
  }
  for(const s of sides) {
    const leg='pincer-foot-'+s;
    fan(p,s,[.282,2.201,-.23],[1.429,feather?3.219:2.626,-.421],feather?6:4,.154,p.body);
    const ankle=[s*.513,.574,.546];
    p.twig(leg+'-thigh',p.body,[s*.219,1.268,0],[s*.422,.892,.177],.184,.123);
    p.twig(leg+'-shin',gold,[s*.422,.905,.179],ankle,.117,.089);
    for(let i=0;i<3;i++) {
      const x=s*.513+(i-1)*.176;
      p.curve(leg+'-claw-'+i,brass,[[...ankle,.069],[x,.484,.763,.083],
        [x,.291,.971,.029],[x,.169,.966,.008]],cream);
    }
    if(feather) p.plume('crest-'+s,[s*.086,2.483,.129],[s*.169,2.853,.034],[s*.417,3.197,-.138],.131,p.body,p.accent);
    else {
      p.curve('neck-'+s,p.body,[[s*.151,1.457,.133,.154],[s*.461,1.792,.26,.169],[s*.727,2.024,.32,.157]],p.accent);
      p.oval('side-head-'+s,p.body,[s*.693,2.012,.383],[.281,.281,.278]);
      p.oval('side-muzzle-'+s,cream,[s*.703,1.969,.62],[.175,.101,.137]);
      for(const u of sides) p.bead('eye-'+s+'-'+u,p.accent,[s*.698+u*.104,2.085,.626],.046,'eye');
      p.curve('horn-'+s,brass,[[s*.676,2.13,.282,.114],[s*.811,2.478,.231,.072],[s*.569,2.717,.09,.011]],cream);
    }
  }
}

function apparition(p) {
  const k=motif(p);
  if (k==='saucer') {
    p.oval('hull',p.body,[0,1.849,0],[1.307,.299,1.263],2);
    p.oval('canopy',p.accent,[0,2.102,0],[.663,.516,.641],2);
    p.ring('rim','accent',[0,1.862,0],1.281,undefined,.071,silver);
    p.curve('beam',gold,[[0,.209,0,.986],[0,.896,0,.596],[0,1.592,0,.312]],cream,[1,0,0],16,'glow');
    around(12,(a,i)=>{
      p.bead('light-'+i,i%2?ruby:gold,[1.196*cos(a),1.997,1.196*sin(a)],.078,'eye');
      if(i%3===0)p.twig('strut-'+i,coal,[0,2.63,0],[.719*cos(a),2.069,.719*sin(a)],.043,.058);
    });
    p.twig('aerial',silver,[0,2.548,0],[0,2.965,0],.052,.029);
    p.bead('signal',ruby,[0,3.009,0],.117);
    oracle(p,'port',[0,1.831,1.25],.269);
  } else if (k==='festival') {
    p.oval('balloon',p.body,[0,2.147,0],[.691,.943,.674],2);
    p.eyes(.267,2.254,.612,.129,p.accent);
    p.grin(.216,1.989,.662,.086);
    around(6,(a,i)=>{
      const x=.978*cos(a), y=2.218+.313*sin(a*2), z=.76*sin(a)-.34;
      p.oval('orb-'+i,[mint,gold,silver][i%3],[x,y,z],[.351,.442,.38]);
      p.twig('knot-'+i,cream,[x,y-.433,z],[x,y-.334,z],.052,.087);
      p.curve('cord-'+i,cream,[[x,y-.441,z,.012],[x*.681,1.242,z*.573,.016],[0,.656,0,.014]],brass);
    });
    p.box('basket','body',[0,.493,0],[.671,.481,.559],front,brass);
    for (let j=0; j<3; j++) p.box('band-'+j,'accent',[0,.344+j*.141,0],[.708,.06,.596],front,p.accent);
    p.twig('rope',cream,[0,1.219,0],[0,.71,0],.042);
    for (const s of sides) {
      p.plume('ribbon-'+s,[0,1.29,.116],[s*.219,1.073,.154],[s*.529,.896,.071],.094,p.body,p.accent);
      p.oval('cheek-'+s,p.accent,[s*.398,2.121,.576],[.089,.044,.031],0);
    }
    p.bead('knot',p.accent,[0,1.286,.118],.086);
  } else if(k==='meltingWax') {
    p.curve('candle',p.body,[[0,.185,0,.796],[0,.451,0,.53],[0,1.287,0,.406],[0,2.284,0,.451]],cream,[1,0,0],16);
    around(11,(a,i)=>{
      const x=.423*sin(a), z=.423*cos(a), h=1.639+.29*sin(i*4);
      p.curve('wax-'+i,cream,[[x,2.311,z,.123],[x*1.094,h+.312,z*1.094,.079],[x,h,z,.104]],p.body);
      p.oval('pool-'+i,p.body,[x*1.26,.221,z*1.26],[.446,.131,.419],1);
    });
    p.twig('wick',coal,[0,2.298,0],[0,2.719,0],.058);
    p.curve('flame',ruby,[[0,2.463,0,.077],[.069,2.729,0,.3],[-.166,3.341,0,.015]],gold,[1,0,0],12);
    p.oval('hearth',gold,[.03,2.681,.193],[.144,.197,.136],1,'eye');
    oracle(p,'watch',[0,1.361,.489],.347);
    for (const s of sides) p.curve('arm-'+s,cream,[[s*.262,1.417,.05,.145],
      [s*.819,1.155,.16,.121],[s*1.047,1.87,.521,.066]],p.body);
  } else {
    const moon=k==='moonveil';
    p.oval('back',p.body,[0,1.73,-.18],[.949,1.251,.27],2);
    p.oval('glass',silver,[0,1.73,.031],[.814,1.109,.116],2);
    p.ring('aura','glow',[0,1.731,0],1.221,front,.057,p.accent);
    p.curve('base',brass,[[0,.139,0,.61],[0,.399,0,.216],[0,.656,0,.236]],p.accent);
    if(moon) {
      mask(p,1.902,.357,p.accent);
      p.curve('robe',p.body,[[0,.694,.182,.277,.081],[-.089,1.13,.217,.162,.082],
        [0,1.406,.219,.286,.097],[0,1.644,.196,.126,.088]],p.accent);
      for(const s of sides) {
        p.curve('arm-'+s,p.accent,[[s*.216,1.411,.147,.082],[s*.328,1.24,.224,.064],
          [s*.049,1.32,.447,.059]],cream);
        p.bead('hands-'+s,cream,[s*.055,1.369,.434],.077);
        p.plume('diadem-'+s,[0,2.13,.341],[s*.151,2.296,.321],[s*.302,2.551,.203],.073,p.accent,cream);
      }
      gem(p,'jewel',[0,2.169,.384],.071,gold);
      p.curve('crescent',gold,[[.507,.783,.293,.021],[-.389,1.007,.326,.169],
        [-.734,1.841,.257,.147],[-.496,2.554,.234,.11],[.213,2.826,.187,.019]],cream,[1,0,0],12);
      for(let i=0;i<5;i++) p.plume('veil-'+i,[0,2.183,.143],[.51+.091*i,1.829,.323],
        [.758+.111*i,.479+.145*i,.056],.133,p.body,p.accent);
      around(9,(a,i)=>gem(p,'star-'+i,[1.284*cos(a),1.746+1.327*sin(a),.138],.069,p.accent,4));
    } else {
      oracle(p,'mirror',[0,1.783,.163],.481);
      for(const s of sides) {
        p.curve('horn-'+s,coal,[[s*.37,1.88,.139,.147],[s*.797,2.368,.242,.146],
          [s*.876,3.122,.166,.033]],p.body);
        for(let j=0;j<3;j++) p.twig('fang-'+s+'-'+j,cream,[s*(.107+.164*j),1.35,.197],
          [s*(.114+.164*j),.884+.163*j,.259],.067,.013);
        p.plume('filigree-'+s,[s*.106,.63,.108],[s*.732,.892,.146],[s*1.383,1.577,.001],.17,brass,p.accent);
      }
    }
  }
}

function crows(p) {
  const k=motif(p), grove=k==='snowgrove', flame=k==='firewing', coil=k==='suncoil';
  const n=grove?7:flame?6:coil?4:k==='songwing'?5:3;
  mantle(p,1.99,n+3,grove?1.11:.71,silver,coil?.71:.25);
  mask(p,2.345,.339,cream);
  p.twig('beak',brass,[0,2.247,.354],[0,2.13,.805],.159,.011);
  for(const s of sides) {
    fan(p,s,[.245,1.956,-.198],[1.453,2.268+.114*n,-.254],n,.153,cream);
    p.curve('gauntlet-'+s,silver,[[s*.294,1.892,.014,.192],[s*.603,1.535,.17,.156],
      [s*.842,flame||grove?2.125:1.236,.43,.108]],p.accent);
    if(coil) p.curve('coil-'+s,p.accent,[[s*.84,1.218,.41,.1],[s*1.19,.694,.234,.073],
      [s*.867,.298,.061,.048],[s*.728,.693,.081,.022]],brass);
    for(let j=0;j<n-1;j++) {
      const t=j/(n-2);
      p.plume('crest-'+s+'-'+j,[s*.163,2.592,.053],[s*(.24+t*.229),2.818,.03],
        [s*(.144+t*.733),3.186-t*.534,-.18],.083,grove?mint:p.body,p.accent);
    }
    if(flame||grove) for(let j=-1;j<=1;j++) p.plume('flame-'+s+'-'+j,[s*.849,2.127,.441],
      [s*(.847+j*.151),2.345,.44],[s*(.926+j*.158),2.778-.181*Math.abs(j),.35],.092,p.accent,cream);
    else if(!coil) gem(p,'pendant-'+s,[s*.842,1.024,.426],.163,p.accent,n);
  }
}

function veil(p) {
  const k=motif(p), ink=k==='ink', mage=k==='faceless', eyes=k==='nightEyes';
  const n=ink?5:mage?6:eyes?8:7;
  mantle(p,1.891,n+1,ink?1.125:.789,coal,.48);
  p.oval('hood',p.body,[0,2.14,.02],[.681,.789,.576],2);
  p.oval('void',coal,[0,2.164,.382],[.568,.61,.342],2);
  if(!mage) oracle(p,'focus',[0,2.115,.713],ink?.34:.493);
  else gem(p,'seal',[0,2.646,.619],.168,p.accent);
  around(n,(a,i)=>{
    const x=sin(a),y=cos(a);
    p.curve('tendril-'+i,p.body,[[x*.456,1.928+y*.413,-.14,.171],
      [x*.933+.217*y,1.891+y*.847,.071,.148],[x*1.261,1.838+y*1.268,.211,.063]],p.accent);
    const at=[x*1.261,1.838+y*1.268,.248];
    if(eyes||mage) oracle(p,'watch-'+i,at,.173);
    else if(ink) p.oval('drop-'+i,coal,at,[.176,.224,.13],1);
    else gem(p,'prism-'+i,at,.158,p.accent);
  });
}

export const mirageBuilders = {
  'mirage-crows': crows,
  'mirage-veil': veil,
  'mirage-palms': palms,
  'mirage-eclipse': eclipse,
  'mirage-grove': grove,
  'mirage-atelier': atelier,
  'mirage-stage': stage,
  'mirage-sentinel': sentinel,
  'mirage-beasts': beasts,
  'mirage-apparition': apparition
};
