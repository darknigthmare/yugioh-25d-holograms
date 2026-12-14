// Modular, original machines in the same footprint and pose rig as the
// smaller creatures. A frame's named sockets determine the articulation.
const { PI, sin, cos } = Math;
const steel = '#9fb6d3', gold = '#ffb943', dark = '#151d37', iron = '#475774';
const light = '#8ffaff', red = '#ef4149', white = '#fff4d8';
const sides = [-1, 1], front = [0, 0, 0];
function around(n, add) {
  for (let i = 0; i < n; i++) add(i, i * PI * 2 / n);
}

function dial(p, name, [x, y, z], r, teeth = 0, color = p.accent) {
  p.twig(name, dark, [x,y,z-.112], [x,y,z], r, r*.98);
  p.ring(name+'-rim', 'accent', [x,y,z], r*.87, front, r*.123, color);
  if (teeth) {
    around(teeth, (i, a) => {
      p.block(name+'-tooth-'+i, steel, [x+r*sin(a),y+r*cos(a),z-.051], [r*.27,r*.41,.123], -a);
      p.block(name+'-spoke-'+i, iron, [x+r*.471*sin(a),y+r*.471*cos(a),z+.003], [r*.177,r*.59,.043], -a);
    });
  }
  p.bead(name+'-lens', light, [x,y,z+.016], r*(teeth ? .226 : .524), 'eye');
}

function key(p, x, y, z, size = 1) {
  p.twig('clockwork-pin',gold,[x,y,z],[x,y+.438*size,z],.054);
  for (const s of sides) p.ring('clockwork-loop-'+s,'accent',[x+s*.127*size,y+.456*size,z],.139*size,front,.042*size,gold);
}

function star(p, name, [x,y,z], r, n = 5, tint = gold) {
  const shape = [];
  around(n*2, (i,a) => {
    const length = i%2 ? r*.482 : r;
    shape.push([length*sin(a),length*cos(a)]);
  });
  p.plate(name,tint,[x,y,z],shape,1,.087);
  p.bead(name+'-heart',white,[x,y,z+.099],r*.186,'eye');
}

function visor(p, name, [x,y,z], w, goldEyes = false) {
  p.block(name+'-glass',dark,[x,y,z],[w,w*.316,.123]);
  for (const s of sides) {
    p.box(name+'-lit-'+s,'eye',[x+s*w*.231,y,z+.073],[w*.278,w*.086,.051],
      [0,0,s*.188],goldEyes ? gold : light);
  }
  p.block(name+'-brow',p.accent,[x,y+w*.192,z],[w*1.065,.047,.154]);
}

function fins(p, y, z, kind, n = 2) {
  for (const s of sides) {
    const id = 'wing-'+s+'-';
    const rise = kind === 'sweep' ? -.4 : kind === 'angle' ? .85 : .49;
    p.twig(id+'hinge',iron,[s*.196,y,z],[s*.981,y+.17,z-.273],.14,.085);
    for (let i=0;i<n;i++) {
      const w = 1.461 - .183*i;
      const t = y+rise-i*.391;
      p.plate(id+'fin-'+i,i%2 ? steel : p.body,[0,y-i*.071,z-.193-i*.106],
        [[.23,.143],[w,t-y+.336],[w-.064,t-y-.076],[.741,t-y-.321],[.24,-.166]],s,.13);
      p.twig(id+'spar-'+i,p.accent,[s*.379,y-.085*i,z-.079-.106*i],
        [s*(w-.038),t+.126-.071*i,z-.083-.106*i],.083,.028);
    }
    if (kind==='tails' || kind==='wings') {
      p.plume(id+'flare',[s*.4,y-.022,z],[s*.867,y-.674,z-.146],[s*1.264,y-1.103,z-.331],.168,iron,p.accent);
    }
  }
}

function helmet(p, y) {
  const {hull,body,accent,twig,block,oval,plate,bead} = p;
  block('faceplate',iron,[0,y-.082,.087],[.441,.37,.391]);
  oval('cranial-armor',body,[0,y+.078,.02],[.347,.313,.349]);
  visor(p,'mask',[0,y,.303],.539);
  for(const s of sides) {
    plate('cheek-'+s,steel,[0,y,.349],[[.233,-.082],[.174,-.267],[.064,-.292],[.137,-.098]],s,.031);
    block('chin-'+s,dark,[s*.037,y-.214,.322],[.039,.109,.074]);
  }
  if (hull==='straw') {
    twig('conical-hat',gold,[0,y+.175,.021],[0,y+.511,.021],.685,.034);
    p.ring('brim','accent',[0,y+.174,.021],.657,undefined,.037,body);
  } else if (hull==='crescent') {
    for (const s of sides) p.curve('moon-'+s,gold,[[0,y+.188,.38,.079],[s*.329,y+.201,.26,.11],
      [s*.532,y+.457,.166,.078],[s*.479,y+.737,.111,.008]],white);
  } else if (hull==='pipe' || hull==='junk' || hull==='trunk') {
    const bark = hull==='trunk';
    for (const s of sides) {
      const h=y+.336+s*.163;
      twig('chimney-'+s,bark ? body : steel,[s*.312,y-.093,-.132],[s*.347,h,-.153],.105,.136);
      twig('cap-'+s,dark,[s*.347,h,-.153],[s*.347,h+.013,-.153],.097);
      if (bark) for (const t of sides) twig('branch-'+s+'-'+t,body,[s*.341,y+.18,-.153],[s*.674,h+.133,t*.206],.071,.029);
    }
  } else if (hull==='flame' || hull==='piper' || hull==='eagle') {
    for (let i=-1;i<=1;i++) p.plume('plumes-'+i,[i*.126,y+.205,.171],[i*.216,y+.416,.033],
      [i*.344,y+.781-Math.abs(i)*.19,-.399],.132,accent,hull==='flame' ? red : white);
    if (hull==='eagle') twig('beak',gold,[0,y-.093,.278],[0,y-.261,.548],.102,.015);
  } else if (hull==='crown' || hull==='spikes' || hull==='lion') {
    const lion=hull==='lion',n=lion ? 12 : 5;
    around(n,(i,a)=>{
      const x=lion ? sin(a) : .286*sin(a),v=lion ? cos(a) : 1;
      const z=lion ? -.083 : cos(a)*.259;
      twig('crown-'+i,hull==='spikes' ? steel : gold,[x*(lion?.299:1),y+v*.246,z],
        [x*(lion?.712:1.591),y+v*(.676+(i%2)*.103),z*1.282],.12,.011);
    });
    if (lion) block('lion-muzzle',steel,[0,y-.212,.383],[.397,.189,.224]);
  } else if (hull==='wheel' || hull==='gear' || hull==='lamp') {
    dial(p,'helmet-lens',[0,y+.154,.376],hull==='lamp' ? .341 : .221,hull==='lamp'?0:8);
  } else if (hull==='star' || hull==='pearl') {
    if (hull==='star') star(p,'forehead',[0,y+.297,.248],.291);
    else bead('forehead',white,[0,y+.306,.181],.149);
    for (const s of sides) plate('halo-'+s,accent,[0,y+.202,.102],[[.061,0],[.527,.367],[.341,-.034]],s);
  } else if (hull==='cat' || hull==='bear' || hull==='horns') {
    for (const s of sides) {
      if (hull==='bear') bead('ear-'+s,body,[s*.302,y+.251,.009],.174);
      else twig('ear-'+s,hull==='cat' ? body : gold,[s*.234,y+.202,.021],
        [s*(hull==='cat'?.351:.558),y+(hull==='cat'?.562:.771),-.112],.169,.012);
    }
  } else {
    for (const s of sides) {
      block('headset-'+s,accent,[s*.341,y,.038],[.113,.282,.242]);
      if (hull==='pilot') twig('aerial-'+s,steel,[s*.341,y,.02],[s*.447,y+.537,-.208],.047,.018);
      if (hull==='agent') block('apparatus-'+s,body,[s*.207,y-.164,.332],[.206,.143,.129]);
    }
    if (hull==='visor') plate('crest',accent,[0,y,.276],[[-.074,.146],[.03,.633],[.14,.113]]);
  }
}

function jumpJet(p, id, x, y, z, h) {
  p.twig(id+'-shell',p.body,[x,y,z],[x,y+h,z],.203,.163);
  p.twig(id+'-cap',p.accent,[x,y+h,z],[x,y+h+.264,z],.164,.012);
  p.twig(id+'-nozzle',iron,[x,y+.089,z],[x,y-.128,z],.141,.186);
  p.twig(id+'-exhaust',light,[x,y-.108,z],[x,y-.452,z],.119,.012,'eye');
}

function fittings(p, x, y, z) {
  const {trim:k,twig,block,plate,bead,body,accent,oval,curve} = p;
  const n='hand-1-module-';
  if (['blade','pair','lance','axe','fork','staff','hammer','wrench','crown','trumpet','torch'].includes(k)) {
    const paired=k==='pair', shaft=k==='lance'||k==='fork'||k==='staff';
    for (const s of paired ? sides : [1]) {
      const label=s===1?n:'offhand-';
      const bottom=shaft ? .181 : y-.249;
      const head=y+(shaft ? 1.339 : .874);
      const u=x*s, v=s===1 ? z : .544;
      twig(label+'handle',steel,[u,bottom,v],[u,head,v],.056);
      if (k==='blade'||paired) {
        block(label+'guard',gold,[u,y+.163,v],[.491,.101,.208]);
        plate(label+'edge',accent,[u,y+.234,v-.072],[[-.124,0],[.114,0],[.071,1.046],[-.111,1.367]],s,.125);
        twig(label+'spine',white,[u,y+.291,v+.059],[u+s*.014,y+1.231,v+.067],.031,.016);
      } else if (k==='staff'||k==='crown') {
        p.ring(label+'chime','accent',[u,head,v],.236,front,.043,gold);
        around(5,(i,a)=>bead(label+'pearl-'+i,accent,[u+.241*sin(a),head+.241*cos(a),v],.066));
      } else if (k==='wrench') {
        for(const t of sides) curve(label+'fork-'+t,steel,[[u,head-.146,v,.112],[u+t*.192,head,v,.061],[u+t*.149,head+.236,v,.034]]);
      } else if (k==='hammer') {
        block(label+'mallet',body,[u,head,v],[.794,.462,.488]);
        for (const t of sides) block(label+'band-'+t,steel,[u+t*.228,head,v],[.083,.488,.509]);
      } else if (k==='axe') {
        for(const t of sides) plate(label+'edge-'+t,steel,[u,head,v-.074],[[0,.121],[.341,.351],[.46,-.22],[0,-.076]],t,.151);
      } else if (k==='torch'||k==='trumpet') {
        twig(label+'flare',gold,[u,head-.498,v],[u,head,v],.057,.246);
        if(k==='torch') p.plume(label+'fire',[u,head,v],[u-.109,head+.257,v],[u+.073,head+.561,v],.154,red,gold,'eye');
      } else {
        for(const t of (k==='fork'?[-1,0,1]:[0])) {
          twig(label+'tip-'+t,accent,[u,head-.321,v],[u+t*.239,head+.447-Math.abs(t)*.175,v],.118,.009);
        }
      }
    }
  } else if (k==='shield'||k==='fan'||k==='scales'||k==='flute'||k==='scroll') {
    if (k==='shield') {
      plate(n+'buckler',body,[x,y,z+.138],[[-.471,.474],[.031,.667],[.476,.449],[.408,-.291],[0,-.733],[-.388,-.311]],1,.161);
      dial(p,n+'boss',[x,y,z+.324],.232);
    } else if(k==='flute'||k==='scroll') {
      const r=k==='scroll'?.132:.051;
      twig(n+'bar',gold,[x,y,z+.064],[x-1.437,y+.416,z+.197],r);
      around(6,i=>bead(n+'port-'+i,dark,[x-.189*(i+1),y+.055*(i+1),z+.084+.018*i+r],.036));
    } else if(k==='scales') {
      block(n+'bar',gold,[x,y+.701,z],[1.026,.061,.092]);
      twig(n+'fulcrum',gold,[x,y,z],[x,y+.747,z],.049);
      for (const s of sides) {
        twig(n+'line-'+s,steel,[x+s*.491,y+.699,z],[x+s*.491,y+.227,z],.016);
        oval(n+'pan-'+s,gold,[x+s*.491,y+.231,z],[.194,.058,.179]);
      }
    } else {
      around(9,i=>{
        const a=(i-4)*.26;
        const tip=[x+.707*sin(a),y+.81*cos(a),z];
        twig(n+'fan-'+i,i%2 ? gold : accent,[x,y,z],tip,.021,.129);
      });
    }
  } else if (['coil','magnet','wheel','saw','key','lens'].includes(k)) {
    if (k==='key') key(p,0,3.047,-.128);
    else if(k==='magnet') curve(n+'magnet',red,[[x-.23,y+.431,z,.087],[x-.23,y,z,.096],
      [x,y-.059,z,.096],[x+.23,y,z,.096],[x+.23,y+.431,z,.096]]);
    else if(k==='coil') {
      twig(n+'stem',steel,[x,y,z],[x,y+.762,z],.073);
      around(4,i=>p.ring(n+'coil-'+i,'accent',[x,y+.196*i,z],.216-.024*i,undefined,.042,gold));
      bead(n+'ball',light,[x,y+.812,z],.131,'eye');
    } else dial(p,n+k,[x,y,z+.238],k==='lens'?.291:.402,k==='saw'?14:0);
  } else if (k==='gauntlet'||k==='claw'||k==='fist') {
    block(n+'palm',body,[x,y,z+.116],[.59,.465,.429]);
    for (let i=-1;i<=1;i++) {
      const a=x+i*.172;
      if (k==='claw') curve(n+'claw-'+i,steel,[[a,y+.119,z+.224,.076],[a+i*.061,y+.049,z+.493,.07],[a+i*.073,y-.189,z+.552,.012]]);
      else block(n+'finger-'+i,accent,[a,y,z+.356],[.152,.386,.159],i*.154);
      if(k==='gauntlet') twig(n+'bolt-'+i,gold,[a,y+.204,z+.281],[a,y+.458,z+.419],.072,.009);
    }
  } else if(k==='orb'||k==='prism'||k==='gem'||k==='star'||k==='loot'||k==='beads') {
    if(k==='star') star(p,n+'flare',[x,y+.236,z+.135],.436);
    if(k==='orb') oval(n+'orb',accent,[x,y+.264,z],[.31,.31,.31],2,'eye');
    if(k==='loot') {
      oval(n+'bundle',gold,[x,y-.227,z],[.362,.416,.351]);
      twig(n+'seal',accent,[x,y,z],[x,y+.261,z],.083,.192);
    }
    if(k==='beads') around(14,(i,a)=>bead('beads-'+i,gold,[.449*sin(a),2.371+.472*cos(a),.694],.099));
    if(k==='prism'||k==='gem') for (const s of sides) twig(n+'crystal-'+s,accent,[x,y+.173,z],[x,y+.173+s*.333,z],.207,.011,'eye');
  } else if(k==='jet'||k==='wings'||k==='cape'||k==='wheels'||k==='cargo') {
    if (k==='jet') for (const s of sides) jumpJet(p,'back-'+s,s*.694,1.491,-.59,1.322);
    if (k==='wings') fins(p,2.351,-.309,'wings',3);
    if (k==='cape') for (const s of sides) plate('mantle-'+s,red,[0,2.529,-.492],[[0,0],[.489,-.024],[1.272,-2.067],[0,-1.815]],s,.104);
    if (k==='wheels') for (const s of sides) dial(p,'knee-'+s,[s*.461,.728,.538],.27,8);
    if (k==='cargo') {
      block('backpack',body,[0,1.807,-.634],[1.43,1.407,.72]);
      for(const s of sides) block('strap-'+s,gold,[s*.571,1.816,-.642],[.12,1.468,.79]);
    }
  } else if (k==='cross'||k==='antenna'||k==='tuning'||k==='bow') {
    if(k==='cross') {
      for(const s of sides) block('cross-'+s,accent,[0,2.319,-.486],[.174,3.42,.164],s*.895);
    } else if(k==='bow') {
      const ends=[ [x-.168,y-1.1,z+.133],[x-.168,y+1.111,z+.133] ];
      curve(n+'arc',accent,[[...ends[0],.022],[x+.217,y,z+.196,.079],[...ends[1],.022]]);
      twig(n+'string',steel,...ends,.011);
    } else {
      for(const s of sides) {
        const a=x+s*.163, t=y+(k==='antenna'?1.136:.734);
        twig(n+'fork-'+s,steel,[x,y,z],[a,y+.289,z],.059);
        twig(n+'tine-'+s,accent,[a,y+.289,z],[a,t,z],.061,.043);
        if(k==='antenna') bead(n+'tip-'+s,red,[a,t,z],.088);
      }
    }
  } else if (k==='siren'||k==='steam'||k==='rotor'||k==='flame'||k==='beam') {
    if(k==='siren') {
      block('bar',steel,[0,3.424,.019],[1.209,.09,.241]);
      for(const s of sides) bead('siren-'+s,s===1?red:light,[s*.46,3.555,.019],.145,'eye');
    }
    if(k==='steam'||k==='flame') for(const s of sides) {
      for(let i=0;i<3;i++) {
        const v=s*(.466+i*.175);
        if(k==='steam') bead('steam-'+s+'-'+i,white,[v,3.424+i*.23,-.183],.112+i*.033);
        else p.plume('fire-'+s+'-'+i,[v,2.297,-.04],[v,2.887,.144],[v+s*.191,3.397-i*.172,-.235],.124,red,gold,'eye');
      }
    }
    if(k==='rotor') {
      twig('mast',steel,[0,3.194,0],[0,3.659,0],.079);
      for(const s of sides) block('blade-'+s,accent,[s*.59,3.665,0],[1.095,.071,.241]);
    }
    if(k==='beam') {
      twig(n+'rail',iron,[x,y,z-.119],[x,y,z+.569],.262);
      dial(p,n+'beam',[x,y,z+.55],.264);
    }
  }
}

function android(p) {
  const {group:g,trim:k,body,accent,block,plate,twig,bead,oval,curve} = p;
  const heavy=['giant','heavy','shogun','titan'].includes(g);
  const armored=['shogun','ronin','ninja'].includes(g);
  const floating=['ace','sage'].includes(g);
  const w={worker:.417,knight:.565,heavy:.676,giant:.724,titan:.626,ace:.37,ninja:.436,shogun:.693,ronin:.549,sage:.389}[g];
  const hip=heavy?1.293:1.482;
  const handX=k==='fan'?.749:k==='scales'?.796:Math.min(.967,w+.421);
  const handY=floating?2.283:heavy?1.773:g==='ninja'?2.246:1.915;
  const handZ=g==='titan'?.793:.604;
  const z=heavy?.394:.26;
  curve('engine-block',body,[[0,hip-.084,0,w*.68,z],[0,hip+.182,0,w*.518,z*.75],
    [0,2.271,0,w,z*1.193],[0,2.438,0,w*.781,z],[0,2.584,0,.172,.177]],steel,[1,0,0],12);
  block('belt',iron,[0,hip+.133,0],[w*1.629,.184,z*2.091]);
  helmet(p,2.884);
  if(g==='worker') {
    block('tool-pack',body,[0,2.192,-.247],[.751,.914,.496]);
    for(const s of sides) block('belt-pack-'+s,accent,[s*.336,1.591,.131],[.246,.212,.274]);
  } else if (g==='ace') fins(p,2.281,-.219,k==='pair'?'sweep':'tails',k==='orb'?3:2);
  else if(g==='sage') {
    curve('robe',body,[[0,.211,-.106,.84,.587],[0,.946,.083,.466,.404],[0,1.498,0,.292,.23]],accent);
    for(let i=-2;i<=2;i++) p.plume('brocade-'+i,[i*.072,1.394,.203],[i*.168,.761,.407],[i*.32,.182,.449],.11,body,gold);
    p.ring('halo','accent',[0,2.656,-.347],.871,front,.042,gold);
  } else if(g==='titan') {
    for (const s of sides) {
      plate('shoulder-fin-'+s,steel,[0,2.4,-.23],[[.181,0],[1.029,.13],[1.409,1.013],[.622,.434]],s,.126);
      twig('fin-tip-'+s,accent,[s*.622,2.819,-.14],[s*1.39,3.396,-.14],.067,.019);
    }
  } else if(g==='ninja') {
    p.ring('collar','accent',[0,2.581,.017],.34,undefined,.095,red);
    p.plume('scarf',[0,2.581,0],[-.666,2.753,-.481],[-1.445,2.99,-.323],.161,red,accent);
  } else if (g==='giant') {
    block('upper-shell',body,[0,2.012,-.066],[1.262,.711,.983]);
    for(let i=-2;i<=2;i++) block('vent-'+i,dark,[i*.116,1.914,.435],[.055,.231,.067]);
  }
  for(const s of sides) {
    plate('breastplate-'+s,accent,[0,2.227,z*1.207],[[.018,.113],[w*.974,.312],[w*.804,.052],[.023,-.182]],s,.092);
    const arm='upper-arm-'+s+'-', v=w+.071;
    const hand=[s*handX,s===1||k==='pair'?handY:armored?1.536:1.771,s===1?handZ:.544];
    const elbow=[s*(v+(s===1?.259:.217)),2.007+s*.13,s*.131];
    const shoulder=[s*v,2.381,0];
    const r=heavy?.196:.128;
    twig(arm+'bicep',iron,shoulder,elbow,r,r*.733);
    bead(arm+'elbow',steel,elbow,r);
    twig(arm+'forearm',body,elbow,hand,r,r*1.303);
    block(arm+'grip',dark,hand,[r*2,r*1.783,r*2]);
    for(let i=0;i<3;i++) block(arm+'finger-'+i,steel,[hand[0]+(i-1)*r*.58,hand[1],hand[2]+r],[r*.496,r*1.301,r*.741]);
    for(let i=0;i<3;i++) {
      const t=.187+i*.217;
      const at = hand.map((v,j)=>v+(elbow[j]-v)*t);
      const rim = at.map((v,j)=>v+(elbow[j]-hand[j])*.043);
      twig(arm+'rib-'+i,i===1?accent:steel,at,rim,r*(1.391-t*.3));
    }
    if (armored) {
      for(let i=0;i<3;i++) {
        const a=s*(v+.055*i);
        block(arm+'pauldron-'+i,i%2?accent:body,[a,2.543-i*.132,.028],[.494,.154,.629],s*.164);
        block('skirt-'+s+'-'+i,i%2?body:iron,[s*(w*.534+.046*i),hip-.154*i,.24],[w*.89,.148,.3],s*.233);
      }
    } else {
      const giant=heavy&&g!=='titan';
      const r=giant?.361:g==='worker'?.211:.268;
      oval(arm+'hinge',body,shoulder,[r*1.148,r,r*1.112]);
      plate(arm+'cover',accent,[s*v,2.427,.358],[[-r,.144],[r+.071,.227],[r,-.139],[-r,-.042]],s);
      bead(arm+'screw',steel,[s*v,2.426,.419],.062);
    }
    if(g==='sage') continue;
    const wLeg=heavy?.26:floating?.119:.181;
    const reach=heavy?.413:g==='ninja'?.683:g==='worker'?.307:.451;
    const step=g==='ninja'?.431:s===1&&floating?.222:0;
    const heel=[s*reach,.243+step,s*(floating?.422:.257)];
    const knee=[s*(reach-.039),.852+step*.819,.217+s*.146];
    twig('leg-'+s,iron,[s*w*.429,hip,0],knee,wLeg*.93,wLeg*.723);
    bead('joint-'+s,steel,knee,wLeg);
    twig('cuff-'+s,body,heel,knee,wLeg*.731,wLeg*1.132);
    block('greave-'+s,accent,[knee[0],knee[1]-.061,knee[2]+wLeg],[wLeg*1.509,wLeg*1.017,.122]);
    block('boot-'+s,body,[heel[0],heel[1]-.019,heel[2]+.096],[wLeg*2.061,.25,wLeg*2.862]);
    block('sole-'+s,dark,[heel[0],heel[1]-.151,heel[2]+.096],[wLeg*2.202,.092,wLeg*3.037]);
    if(k==='sandals') for(let i=0;i<3;i++) block('binding-'+s+'-'+i,gold,[heel[0],.247,heel[2]+.252+i*.064],[.436,.188,.041]);
  }
  if(g==='giant'||g==='heavy') dial(p,'heart',[0,2.212,.612],.218,g==='giant'?9:0);
  else bead('heart',light,[0,2.217,z*1.207+.093],.098,'eye');
  fittings(p,handX,handY,handZ);
}

function beast(p) {
  const {hull:h,trim:k,body,accent,block,plate,twig,bead,oval,curve} = p;
  const insect=h==='scorpion',low=['rhino','trike','stego','elephant'].includes(h);
  const w=low?.671:insect?.577:.457;
  const y=low?1.083:insect?.869:1.341;
  const head=low?1.649:insect?1.072:h==='monkey'?2.211:1.936;
  const nose=h==='elephant'?.899:1.219;
  curve('hull',body,[[0,y,-.879,w*.514],[0,y,-.536,w],[0,y+.021,.332,w*1.094],[0,y+.15,.657,w*.716]],accent);
  twig('neck',iron,[0,y,.336],[0,head,.672],w*.512,w*.732);
  oval('skull',body,[0,head,.771],[w*1.029,.48,.429],2);
  visor(p,'optic',[0,head+.091,1.14],low?.79:.685);
  if(h==='elephant') {
    curve('trunk',steel,[[0,head,1.094,.181],[0,head-.539,1.231,.141],[.18,.719,1.242,.109],[.37,.751,1.419,.08]],dark);
  } else block('snout',steel,[0,head-.143,nose],[w*1.18,.246,.348]);
  if(h==='rhino'||h==='trike') twig('nasal-horn',gold,[0,head-.049,1.32],[0,head+(h==='trike'?.326:.641),1.52],.127,.011);
  if(h==='lion') around(12,(i,a)=>{
    const at=r=>[sin(a)*r,head+cos(a)*r,.63-r*.133];
    twig('mane-'+i,i%2?gold:accent,at(.437),at(.871),.151,.011);
  });
  for (const s of sides) {
    if(h==='trike') twig('horn-'+s,white,[s*.318,head+.167,1.028],[s*.386,head+.839,1.412],.178,.012);
    else if(h==='bear'||h==='monkey') bead('ear-'+s,accent,[s*.42,head+(h==='bear'?.361:.059),.729],h==='bear'?.194:.284);
    else if(h==='elephant') plate('ear-'+s,body,[0,head,.618],[[.304,.159],[.961,.612],[1.222,.371],[1.139,-.532],[.581,-.241]],s,.171);
    else if(!insect) twig('ear-'+s,accent,[s*.274,head+.258,.673],[s*.483,head+(h==='hound'?.412:.719),.476],.163,.015);
    if(k==='tank') {
      block('guard-'+s,iron,[s*.713,.436,0],[.399,.582,1.953]);
      for(let i=-1;i<=1;i++) twig('wheel-'+s+'-'+i,dark,[s*.693,.39,i*.666],[s*1.013,.39,i*.666],.306);
    } else {
      const n=insect?4:2;
      for(let i=0;i<n;i++) {
        const t=i/(n-1)*2-1;
        const x=s*(w+(insect?.739:.179)),z=t*.556;
        const r=insect?.101:low?.234:.171;
        const foot=[x,r+.054,z+t*.144+s*.127];
        const knee=[x*.814,y*.677,z+.326*t];
        twig('leg-'+s+'-'+i,steel,[s*w*.577,y,z],knee,r*1.31,r*.91);
        twig('shin-'+s+'-'+i,body,knee,foot,r,r*.694);
        block('foot-'+s+'-'+i,iron,foot,[r*1.967,r*1.322,r*2.691]);
      }
    }
    if(insect) {
      const name='pincer-claw-'+s+'-';
      twig(name+'arm',body,[s*.241,y,.33],[s*.939,1.41,.917],.211,.148);
      for(const t of sides) curve(name+'tip-'+t,accent,[[s*.939,1.41,.917,.164],[s*.939+t*.238,1.633,1.196,.136],[s*.939+t*.079,1.73,1.476,.016]],steel);
    }
    if(k==='shield') plate('shield-'+s,body,[s*w,y,.565],[[-.133,.491],[.381,.427],[.422,-.061],[.115,-.49],[-.143,-.18]],s,.14);
    if(k==='fins') twig('dorsal-'+s,accent,[s*.311,y+.194,-.13],[s*.574,y+.932,-.761],.231,.023);
  }
  if (k==='cargo') {
    block('freight',iron,[0,1.837,-.246],[1.16,.577,.972]);
    for(let i=-2;i<=2;i++) plate('ridge-'+i,accent,[0,2.09,-.346+i*.167],[[-.219,0],[0,.426-.079*Math.abs(i)],[.219,0]],1,.098);
  }
  if(k==='tag') plate('tag',gold,[0,1.417,.891],[[-.131,0],[.131,0],[.089,-.271],[-.093,-.271]]);
  if(k==='star') star(p,'crystal',[0,1.387,.782],.307);
  if(k==='flame') for(const s of sides) jumpJet(p,'side-'+s,s*.574,1.413,-.429,.666);
  if(k==='tails') {
    for(let i=-4;i<=4;i++) p.plume('fan-'+i,[0,y,-.427],[i*.29,2.147,-.812],[i*.347,3.3-.307*Math.abs(i),-1.228],.238,body,gold);
  } else {
    const scorpion=insect||h==='monkey';
    curve('tail',body,[[0,y,-.537,.162],[-.141,y+.223,-1.025,.133],[-.313,y+.724,-1.262,.133],
      [scorpion?0:-.561,y+(scorpion?1.654:.967),-.929,.114],[scorpion?.328:-.807,y+(scorpion?1.543:1.128),-.49,.018]],accent);
    if(insect) twig('venom',gold,[.219,2.491,-.642],[.361,2.091,-.181],.213,.009);
  }
}

function dragon(p) {
  const {group:g,hull:h,trim:k,body,accent,twig,plate,block,bead,oval,curve} = p;
  const snake=g==='serpent', floater=h==='head', broad=h==='titan';
  const base=snake?.361:floater?.864:1.213;
  const neck=snake?.517:floater?0:broad?.114:-.221;
  curve('spine',body,[[.86,base,-.49,.045],[-.382,base,-.938,.262],[-.537,base+.159,-.109,.317],
    [0,snake?1.391:1.57,.026,broad?.734:snake?.317:.488],[neck,2.173,-.13,snake?.262:.379],[0,2.931,.479,.259]],steel,[1,0,0],12);
  oval('head',body,[0,3.059,.527],[.426,.381,.449]);
  block('snout',body,[0,2.934,.982],[.554,.261,.581]);
  block('jaw-base',steel,[0,2.679,.931],[.511,.126,.623]);
  for(const s of sides) {
    const horn=h==='dark'?.657:h==='jet'?.439:h==='comic'?.218:.766;
    twig('horn-'+s,accent,[s*.247,3.211,.48],[s*.52,3.198+horn,-.133],.145,.011);
    block('eye-'+s,light,[s*.221,3.108,.905],[.198,.091,.069],s*.321,'eye');
    for(let i=0;i<3;i++) twig('fang-'+s+'-'+i,white,[s*.231,2.814,.937+i*.126],[s*.231,2.707,.956+i*.126],.037,.005);
    if (!floater && !snake) {
      const thigh=[s*(broad?.636:.466),1.009,.381+s*.123];
      const heel=[s*.596,.273,-.032+s*.156];
      twig('thigh-'+s,body,[0,1.384,.01],thigh,.276,broad?.372:.26);
      twig('leg-'+s,iron,thigh,heel,.18,.145);
      block('heel-'+s,body,heel,[.463,.312,.423]);
      for(let i=-1;i<=1;i++) twig('talon-'+s+'-'+i,steel,[heel[0]+i*.134,.226,heel[2]+.142],[heel[0]+i*.207,.132,heel[2]+.556],.092,.007);
    }
    for(let i=0;i<(snake?4:6);i++) {
      const a=i/5, x=s*.241;
      const y=1.766-.123*i;
      if(!snake&&!floater) plate('breast-scale-'+s+'-'+i,steel,[0,y,.548-.084*a],[[0,.087],[.279,.171],[.191,.019],[0,-.071]],s,.031);
      if(snake) twig('vertebra-'+s+'-'+i,accent,[neck*.69+x,2.073-.172*i,-.133],[neck*.69+x*1.941,2.212-.172*i,-.352],.061,.012);
    }
    if(!snake) {
      const op='upper-arm-'+s+'-';
      const wrist=[s*.873,1.973+s*.192,.824];
      twig(op+'lever',steel,[s*.261,2.224,.01],[s*.736,1.866,.137],.199,.132);
      twig(op+'wrist',body,[s*.736,1.866,.137],wrist,.143,.212);
      if(k==='twin'||k==='triple'||k==='full') dial(p,op+'coil',[wrist[0],wrist[1],1.061],.239,7);
      else for(let j=-1;j<=1;j++) twig(op+'claw-'+j,accent,[wrist[0]+.128*j,wrist[1],.864],[wrist[0]+.153*j,wrist[1]-.174,1.184],.083,.015);
    }
    if(k==='horns') twig('cheek-horn-'+s,gold,[s*.307,3.004,.564],[s*.782,3.443,.517],.154,.019);
    if(k==='spires') for(let i=0;i<3;i++) twig('spike-'+s+'-'+i,accent,[s*(.113+i*.141),2.289,.023],
      [s*(.473+.185*i),3.774-.226*i,-.454],.137,.018);
    if(k==='fins') plate('temple-'+s,accent,[0,3.002,.383],[[.226,0],[.734,.357],[.547,-.133]],s,.079);
  }
  if(!floater && (k!=='coils'&&k!=='saw')) fins(p,2.246,-.217,broad?'wings':h==='jet'?'angle':'sweep',h==='dark'?3:2);
  if(k==='star'||k==='crown') star(p,'gem',[0,3.389,.719],k==='star'?.435:.316,k==='star'?5:8);
  if(k==='coils'||k==='saw') for(let i=0;i<6;i++) p.ring('coil-'+i,'accent',[neck*(1-Math.abs(4-i)*.179),.991+.278*i,-.096],
    .363,undefined,.057,accent);
  if(k==='saw'||k==='triple') dial(p,'reactor',[0,1.637,.587],.439,k==='saw'?14:0);
}

function rail(p) {
  const {hull:h,trim:k,twig,block,plate,body,accent} = p;
  const bike=h==='cycle', long=h==='carriage',twin=h==='twin';
  const w=bike?.306:long?.792:twin?.671:.53;
  const height=bike?1.158:long?1.425:twin?1.222:1.027;
  block('chassis',iron,[0,.761,0],[w*1.973,.463,bike?1.144:1.996]);
  block('cab',body,[0,height,.021],[w*1.931,.745,long?1.694:1.337]);
  const z=long?.911:.734;
  visor(p,'cab',[0,height+.076,z],w*1.61);
  for(const s of sides) {
    const n=bike?1:long?4:3;
    around(n,(i)=>{
      const x=s*w;
      const v=n===1?0:(i/(n-1)-.5)*1.532;
      twig('wheel-'+s+'-'+i,dark,[x*.73,.421,v],[x+s*.21,.421,v],n===1?.392:.293);
      twig('rim-'+s+'-'+i,steel,[x+s*.181,.421,v],[x+s*.264,.421,v],.204,.183);
      twig('hub-'+s+'-'+i,accent,[x+s*.236,.421,v],[x+s*.28,.421,v],.089,.075);
    });
    block('trim-'+s,accent,[s*w,height-.18,0],[.112,.162,long?1.883:1.332]);
    if(long) {
      block('bridge-'+s,steel,[s*.651,1.942,-.33],[.169,.442,1.007]);
      for(let i=0;i<5;i++) block('vent-'+s+'-'+i,iron,[s*.827,1.452,i*.247-.55],[.116,.467,.116]);
    }
    if(twin||k==='triple') {
      const x=s*(twin?.692:.666);
      twig('pod-'+s,steel,[x,1.612,-.439],[x,1.84,.591],.211,.301);
      dial(p,'pod-lens-'+s,[x,1.841,.664],.273);
    }
    if(k==='rider') twig('handle-'+s,steel,[0,1.422,.634],[s*.696,1.717,.499],.078);
  }
  block('bumper',accent,[0,.757,1.056],[w*2.347,.172,.177]);
  const y=height+.372;
  if(k==='cargo'||k==='lift') {
    block('crate',body,[0,y+.406,-.201],[.904,.913,.85]);
    for(const s of sides) {
      block('strap-'+s,accent,[s*.306,y+.403,-.201],[.081,.946,.896]);
      if(k==='lift') twig('gantry-'+s,steel,[s*.386,y,.746],[s*.386,2.994,.64],.094);
    }
    if(k==='lift') block('frame',gold,[0,2.992,.64],[1.16,.169,.212]);
  } else if(k==='dragon') {
    p.curve('neck',body,[[0,y,0,.255],[0,2.183,-.313,.192],[0,2.507,.284,.293]],steel);
    block('skull',body,[0,2.561,.38],[.698,.541,.889]);
    visor(p,'eyes',[0,2.59,.861],.657);
    for(const s of sides) twig('ear-'+s,accent,[s*.199,2.767,.303],[s*.464,3.376,-.252],.156,.009);
  } else if(k==='rider'||k==='single'||k==='visor'||k==='star') {
    twig('pilot',body,[0,y,0],[0,y+.652,.112],.331,.273);
    visor(p,'face',[0,y+.441,.39],.534);
    if(k==='star') star(p,'flag',[0,y+.88,.141],.298);
    if(k==='single') dial(p,'gauge',[0,y+.68,.292],.237,8);
    if(k==='rider') helmet({...p,hull:'pilot'},2.414);
    if(k==='visor') for(const s of sides) twig('mast-'+s,steel,[s*.221,1.93,0],[s*.317,2.661,0],.053);
  } else {
    const rise=k==='nose'?.914:k==='beam'?.401:.668;
    const r=long?.433:.311;
    const end=[0,y+.476+rise,1.221];
    twig('emitter',body,[0,y+.062,-.592],end,r,r*.733);
    dial(p,'core',end,r*.799,k==='crest'?10:0);
    if(k==='wings') fins(p,y+.321,-.26,'angle');
    if(k==='nose') twig('spire',accent,end,[0,end[1]+.391,1.544],.23,.009);
    if(k==='cross') for(const s of sides) block('cross-'+s,gold,[0,2.297,-.165],[.198,2.666,.126],s*.981);
    if(k==='crest') star(p,'crest',[0,2.684,-.25],.507);
  }
}

function aircraft(p) {
  const {group:g,hull:h,trim:k,body,accent,twig,plate,block,curve,oval,bead} = p;
  if(g==='rocket') {
    const n=k==='pair'?2:1, point=h==='nose';
    for(let i=0;i<n;i++) {
      const x=n===1?0:i-.5, r=n===1?.502:.317;
      twig('hull-'+i,body,[x,.736,0],[x,2.031,0],r,r);
      twig('dome-'+i,accent,[x,2.031,0],[x,point?3.136:2.683,0],r,.012);
      dial(p,'gauge-'+i,[x,1.627,r],r*.557,point?0:6);
      twig('exhaust-'+i,light,[x,.767,0],[x,.113,0],r*.711,.011,'eye');
      for(const s of sides) plate('stabilizer-'+i+'-'+s,steel,[x,1.104,-.098],[[r*.75,.612],[r+.393,-.407],[r+.329,-.646],[r*.75,-.401]],s,.131);
    }
    if(n===1) p.ring('seam','accent',[0,1.049,0],.5,undefined,.054,steel);
    if(k==='star')star(p,'mark',[0,2.147,.494],.371);
    if(k==='fins')fins(p,1.521,-.33,'sweep');
    if(k==='jet') for(const s of sides)jumpJet(p,'thrust-'+s,s*.583,1.023,-.081,.849);
    if(k==='rotor')for(const s of sides)block('rotor-'+s,steel,[s*.643,2.612,0],[1.225,.112,.187]);
    return;
  }
  const boat=g==='carrier',wide=(h==='submarine'||h==='saucer');
  const w=boat?.853:wide?.73:h==='viper'?.319:.493;
  const y=boat?1.021:1.523;
  curve('keel',body,[[0,y,-1.303,w*.448,.253],[0,y,-.572,w,w*.791],[0,y+.029,.441,w*.876,w*.689],
    [0,y+.036,1.127,w*.481,.211],[0,y+.147,1.444,.077,.077]],accent,[1,0,0],12);
  for(const s of sides) {
    const x=s*w*.954;
    twig('nacelle-'+s,iron,[x,y,-1.033],[x,y+.027,.857],.264,.162);
    bead('light-'+s,light,[x,y+.028,.872],.123,'eye');
    if(k==='rail') {
      block('track-'+s,steel,[x,y+.346,-.235],[.129,.137,2.267]);
      block('stanchion-'+s,body,[x,y+.218,-.223],[.12,.311,.336]);
    }
    if(boat) {
      block('gunwale-'+s,steel,[s*.76,y+.316,-.173],[.114,.206,1.576]);
      for(let i=0;i<5;i++) bead('lamp-'+s+'-'+i,accent,[s*.832,y+.318,.434-i*.291],.064,'eye');
    }
    if(h==='saucer') oval('disc-'+s,steel,[s*.612,y,0],[.882,.287,.885]);
    if(k==='swarm') for(let i=0;i<2;i++) {
      const b=s*(1.027+i*.319),t=y+.631+i*.371;
      oval('drone-'+s+'-'+i,accent,[b,t,.246],[.241,.166,.337]);
      bead('drone-eye-'+s+'-'+i,light,[b,t,.511],.081);
    }
    if(h==='submarine') around(4,i=>bead('port-'+s+'-'+i,accent,[s*.743,y+.159,i*.379-.519],.112));
    if(k==='solar') for(let i=0;i<3;i++) block('panel-'+s+'-'+i,iron,[s*(.624+i*.327),y,-.189],[.303,.139,1.295]);
    if(k==='coils') for(let i=0;i<4;i++) p.ring('loop-'+s+'-'+i,'accent',[x,y,.296-i*.296],.281,front,.041,accent);
    if(k==='engine') jumpJet(p,'thrust-'+s,x,y+.094,-.658,.662);
    if(k==='rune') star(p,'seal-'+s,[x,y+.109,.901],.254,6);
    if(h==='tiger') for(let i=0;i<3;i++) plate('stripe-'+s+'-'+i,dark,[0,y+.203,.813+i*.091],[[.091,.056],[.354,.102],[.207,-.238]],s);
  }
  if(boat) {
    const palace=h==='palace', towers=palace?5:h==='fortress'?4:h==='ship'?2:1;
    block('deck',steel,[0,1.462,-.23],[1.34,.192,1.341]);
    around(towers,(i)=>{
      const x=(i-(towers-1)/2)*.34, t=2.504-Math.abs(x)*.713;
      const r=towers===1?.486:towers===2?.292:.161;
      twig('citadel-'+i,body,[x,1.498,-.271],[x,t,-.277],r,r*.861);
      twig('tip-'+i,accent,[x,t,-.277],[x,t+(palace?.683:.296),-.278],r,.013);
      bead('eye-'+i,light,[x,t-.161,r-.281],.081,'eye');
    });
    if(k==='key') key(p,0,2.631,-.271);
    if(k==='star') star(p,'cosmos',[0,2.531,.081],h==='saucer'?.556:.403);
    if(k==='halo') p.ring('halo','accent',[0,2.073,-.841],1.223,front,.065,gold);
    if(k==='festival') for(let i=-1;i<=1;i++)star(p,'festival-'+i,[i*.462,1.637,.482],.253);
    if(h==='cruiser') fins(p,1.379,-.592,'angle',1);
  } else {
    if(k!=='solar'&&!wide) fins(p,y,-.183,k,k==='wings'?3:k==='sweep'?1:2);
    oval('cockpit',dark,[0,y+.264,.244],[.338,.351,.576],2);
    visor(p,'visor',[0,y+.369,.768],.447);
    if(h==='tiger')for(const s of sides) twig('ear-'+s,accent,[s*.213,y+.411,.298],[s*.389,y+.846,.017],.174,.014);
    if(h==='saber') twig('edge',steel,[0,y+.197,-.475],[0,y+.907,-1.086],.214,.018);
    if(h==='submarine') {
      twig('periscope',steel,[0,y+.373,0],[0,y+1.009,0],.109);
      dial(p,'sonar',[0,y+1.009,.193],.152);
    }
  }
}

function aquatic(p) {
  const goldfish=p.hull==='goldfish',whale=p.hull==='whale';
  const {body,accent,curve,oval,plume,bead} = p;
  const y=1.473;
  curve('fish',body,[[-.651,2.216,-1.092,.106],[-.61,y,-.716,.346],[-.1,y-.059,-.029,.609,.652],
    [.24,y,.71,.731,whale?.661:.523],[.23,y,1.312,.264,.217]],accent);
  for(const s of sides) {
    plume('wing-'+s+'-flipper',[s*.45,y,.137],[s*1.033,y-.263,-.333],[s*1.434,y-.386,-.969],.255,accent,body);
    plume('tail-'+s,[-.651,2.216,-1.092],[-.59+s*.389,2.439,-1.108],[-.58+s*.777,2.77,-1.174],.276,body,accent);
    bead('eye-'+s,dark,[.236+s*.399,1.601,1.085],.106);
    bead('light-'+s,white,[.236+s*.399,1.636,1.166],.048,'eye');
  }
  if(whale) dial(p,'clock',[.157,y+.748,.489],.461,12);
  else plume('dorsal',[0,1.848,-.241],[-.151,2.376,-.333],[-.146,goldfish?2.583:2.896,-.709],.249,body,accent);
  if(goldfish) for(let i=-1;i<=1;i++)p.ring('bubble-'+i,'accent',[.506+i*.37,2.461+i*.21,.944],.093+i*.028,front,.029,light);
}

function toy(p) {
  const {hull:h,trim:k,body,accent,twig,bead,block,plate,oval} = p;
  const y=1.617;
  if(h==='reels'||h==='blocks'||h==='cube') {
    const count=h==='cube'?1:3;
    around(count,i=>{
      const x=(i-(count-1)/2)*.674;
      const t=y+(h==='blocks'?.409*(i-1):0);
      block('block-'+i,body,[x,t,0],[count===1?1.372:.643,h==='blocks'?.663:1.324,.943]);
      if(h==='cube') {
        for(const t of sides)for(const d of sides) for(const v of sides) {
          block('corner-'+t+'-'+d+'-'+v,steel,[t*.61,y+d*.578,v*.401],[.17,.179,.168]);
        }
        around(k==='ruby'?1:3,(j)=>{
          const a=(j-(k==='ruby'?0:1))*.371;
          dial(p,'eye-'+j,[a,t+a,.487],k==='ruby'?.381:.164,0,k==='ruby'?red:accent);
        });
        for(const s of sides)for(const d of sides)bead('pip-'+s+'-'+d,accent,[s*.561,t+d*.531,.477],.069);
      } else star(p,'jackpot-'+i,[x,t,.491],.231,i+4);
    });
    if(k==='moon')p.ring('halo','accent',[0,1.966,-.423],1.103,front,.086,gold);
    if(k==='wheel')dial(p,'roller',[0,.811,.277],.443,8);
  } else if(h==='globe') {
    oval('sphere',body,[0,y,0],[.782,.782,.782],2);
    p.ring('rim','accent',[0,y,.289],.747,front,.049,steel);
    if(k==='skull') {
      for (const s of sides) oval('socket-'+s,dark,[s*.242,y+.114,.694],[.198,.209,.106]);
      for(let i=-2;i<=2;i++)block('tooth-'+i,white,[i*.126,y-.452,.591],[.094,.263,.124]);
    } else {
      around(k==='gum'?9:6,(i,a)=>bead('marble-'+i,i%2?accent:white,[sin(a)*.485,y+cos(a)*.485,.597],.163));
      if(k==='gum') {
        twig('pedestal',red,[0,.184,0],[0,1.022,0],.737,.472);
        block('drawer',iron,[0,.569,.618],[.63,.336,.15]);
      } else for(const s of sides)p.ring('orbit-'+s,'accent',[0,y,0],1.081,[1.311,s*.478,.46],.046,accent);
    }
  } else if(h==='magnet') {
    p.curve('horseshoe',red,[[-.679,2.447,0,.257],[-.679,1.246,0,.257],[0,.693,0,.261],[.679,1.246,0,.257],[.679,2.447,0,.257]],body);
    for(const s of sides)block('pole-'+s,steel,[s*.679,2.437,0],[.57,.493,.564]);
    dial(p,'eye',[0,1.552,.282],.497);
  } else if(h==='clacker'||h==='yo') {
    const yo=h==='yo';
    for (const s of sides) {
      const t=y+s*(yo?.343:.118);
      p.curve('thread-'+s,steel,[[0,2.923,-.066,.037],[s*.276,2.561,.067,.041],[s*.633,t,.081,.041]]);
      if(yo) {
        twig('wheel-'+s,body,[s*.633,t,-.303],[s*.633,t,.273],.489);
        dial(p,'spindle-'+s,[s*.633,t,.353],.41,7);
      } else oval('clacker-'+s,body,[s*.633,t,.052],[.574,.574,.574],2);
    }
    p.ring('clasp','accent',[0,2.924,-.066],.231,front,.071,gold);
  } else if(h==='top'||h==='doll') {
    around(4,i=>twig('layer-'+i,i%2 ? accent:body,[0,.342+i*.378,0],[0,.713+i*.378,0],
      h==='top'?.059+i*.246:.567,h==='top'?.281+i*.246:.566));
    if(h==='top') {
      p.ring('rim','accent',[0,1.766,0],.931,undefined,.072,steel);
      around(9,(i,a)=>bead('rivets-'+i,white,[.837*sin(a),1.566,.837*cos(a)],.064));
      twig('spindle',iron,[0,1.767,0],[0,2.669,0],.187,.11);
      around(3,(i,a)=>p.box('vane-'+i,'body',[.64*sin(a),2.021,.64*cos(a)],[.418,.113,1.274],[0,a,0],accent));
    } else {
      oval('doll',body,[0,2.192,0],[.56,.566,.536]);
      visor(p,'mask',[0,2.234,.514],.784);
      twig('mallet',gold,[.783,.579,0],[.783,2.187,0],.086);
      block('hammer',steel,[.783,2.187,0],[.807,.42,.471]);
    }
  } else {
    const disc=h==='chip';
    twig('drum',body,[0,y,-.436],[0,y,.438],.874,.858);
    p.ring('rim','accent',[0,y,.431],.849,front,.071,accent);
    if(disc) around(12,(i,a)=>block('tooth-'+i,steel,[.914*sin(a),y+.914*cos(a),0],[.172,.174,.893],-a));
    if(disc)star(p,'stamp',[0,y,.462],.692,7);
    else {
      around(10,(i,a)=>bead('stud-'+i,gold,[.691*sin(a),y+.691*cos(a),.448],.067));
      if(k==='dice')around(6,(i,a)=>bead('pip-'+i,white,[.403*sin(a),y+.403*cos(a),.466],.082));
      else for(const s of sides) {
        twig('thread-'+s,steel,[.728*s,y,0],[s*1.229,y+.199,0],.043);
        bead('tip-'+s,accent,[s*1.229,y+.199,0],.157);
      }
    }
  }
}

function bot(p) {
  const {hull:h,trim:k,body,accent,block,bead,plate,oval,twig} = p;
  if(p.group==='pair') {
    for(const s of sides) {
      const x=s*.581,y=1.838+.169*s;
      twig('robe-'+s,body,[x,.699,0],[x,y,0],h==='doll'?.513:.383,.214);
      oval('head-'+s,steel,[x,y,0],[.434,.453,.421]);
      visor(p,'mask-'+s,[x,y,.373],.631);
      if(h==='doll') for(const t of sides) p.plume('bow-'+s+'-'+t,[x,y+.312,0],[x+t*.229,y+.513,.078],[x+t*.389,y+.613,.094],.143,accent,red);
      else twig('cap-'+s,accent,[x,y+.276,0],[x,y+.943,0],.381,.013);
      for(const t of sides) {
        twig('leg-'+s+'-'+t,iron,[x+t*.139,.827,0],[x+t*.207,.17,t*.14],.114);
        twig('arm-'+s+'-'+t,accent,[x+t*.19,y-.363,0],[x+t*.438,y-.363+.52*s*t,.185],.109);
      }
    }
    return;
  }
  const round=['snow','ball','marble','rotor','wheel'].includes(h);
  const y=1.43;
  if(round) oval('cab',body,[0,y,0],[.771,.761,.743],2);
  else if(['cube','scrap','tuning','key'].includes(h)) block('cab',body,[0,y,0],[1.173,1.298,1.006]);
  else twig('cab',body,[0,.672,0],[0,2.091,0],.593,.606);
  visor(p,'eyes',[0,y+.224,round?.697:h==='cube'?.49:.557],.927);
  for(const s of sides) {
    const tip=[s*1.049,1.387+s*.334,.366];
    twig('upper-arm-'+s+'-lever',iron,[s*.406,1.489,0],tip,.119,.078);
    bead('hand-'+s+'-clamp',accent,tip,.188);
    if(k==='blade')twig('hand-'+s+'-edge',steel,tip,[s*1.282,2.487,.599],.193,.009);
    block('shoe-'+s,iron,[s*.373,.231,s*.133],[.425,.288,.517]);
    twig('leg-'+s,steel,[s*.284,.799,0],[s*.373,.245,s*.133],.118);
    if(h==='hydrant')twig('port-'+s,body,[s*.509,1.482,0],[s*.874,1.482,0],.225,.246);
    if(h==='magnet')block('pole-'+s,red,[s*.386,2.076,0],[.306,.927,.31]);
    if(k==='antenna')twig('aerial-'+s,steel,[s*.309,1.959,0],[s*.512,2.832,-.223],.041);
    if(k==='jet'||k==='pair')jumpJet(p,'jet-'+s,s*.619,1.147,-.37,k==='jet'?1.081:.674);
    if(k==='ring'||k==='coil')p.ring('ring-'+s,'accent',[0,y,0],.962,[1.292,s*.693,.11],.053,accent);
    if(k==='visor')plate('fin-'+s,accent,[0,2.013,0],[[.129,0],[.671,.601],[.572,-.12]],s);
    if(k==='mask')plate('mask-'+s,accent,[0,1.687,.779],[[0,.087],[.663,.318],[.511,.062],[0,-.013]],s);
  }
  if(!round) {
    for(let i=-1;i<=1;i++) block('grille-'+i,dark,[0,1.031+i*.088,.563],[.481-Math.abs(i)*.089,.041,.161]);
    for(const s of sides) bead('rivet-'+s,steel,[s*.393,1.055,.456],.074);
  }
  if(h==='rocket')twig('dome',accent,[0,2.033,0],[0,2.868,0],.614,.014);
  if(h==='drum')dial(p,'drum',[0,1.106,.546],.427,10);
  if(h==='tuning')for(const s of sides)twig('tine-'+s,accent,[s*.117,2.069,0],[s*.117,2.81,.062],.054);
  if(h==='rotor')block('rotor',accent,[0,2.228,0],[2.385,.097,.326]);
  if(k==='key'||h==='key')key(p,0,2.084,0);
  if(k==='hat'||k==='siren') {
    twig('brim',iron,[0,2.027,0],[0,2.147,0],.732);
    twig('cap',k==='hat'?dark:red,[0,2.129,0],[0,2.628,0],.447,.391);
    if(k==='siren')bead('siren',light,[0,2.642,0],.162,'eye');
    if(k==='hat')twig('nose',gold,[0,1.441,.719],[0,1.359,1.144],.102,.008);
  }
  if(k==='unknown')p.curve('question',white,[[-.251,2.663,.214,.057],[0,2.916,.183,.081],[.236,2.711,.163,.077],[0,2.367,.21,.062]]);
  if(k==='festival'||k==='star') star(p,'gem',[0,1.062,.689],.359,k==='star'?5:8);
}

function relic(p) {
  const {hull:h,trim:k,body,accent,twig,plate,block,bead,oval,curve} = p;
  const y=1.647;
  if(['lance','wand','blade','key','tube'].includes(h)) {
    twig('staff-column',body,[-.473,.278,0],[.263,2.411,0],h==='tube'?.312:.117,h==='tube'?.207:.103);
    if(h==='blade') {
      plate('staff-edge',steel,[0,0,-.076],[[-.343,.963],[.079,.921],[.661,2.898],[.434,3.682]],1,.161);
      block('staff-crossguard',gold,[-.21,.942,.066],[1.047,.179,.261],-.332);
    } else if(h==='key'||h==='wand') {
      p.ring('staff-loop','accent',[.321,2.656,0],.509,front,.118,accent);
      if(h==='key') for(let i=0;i<3;i++) block('staff-tooth-'+i,steel,[-.519+.081*i,.493+.186*i,0],[.53-i*.092,.112,.166],-.32);
      else star(p,'staff-star',[.321,2.656,.189],.417,7);
    } else if (h==='lance') {
      twig('staff-tip',accent,[.149,1.971,0],[.647,3.633,0],.299,.009);
      for(const s of sides)plate('staff-wing-'+s,steel,[.116,2.012,-.066],[[0,.163],[.648,-.456],[.362,.221],[0,.352]],s,.149);
    }
    for(let i=0;i<5;i++) {
      const t=.139+i*.061;
      const a=[-.473+.736*t,.278+2.133*t,0], b=[a[0]+.019,a[1]+.055,0];
      twig('staff-binding-'+i,i%2 ? accent : steel,a,b,h==='tube'?.35:.163);
    }
    if(h==='tube') {
      dial(p,'staff-furnace',[.104,1.928,.31],.242,9);
      for(const s of sides)plate('staff-flange-'+s,accent,[.091,1.901,0],[[0,.221],[.712,.467],[.503,-.419],[0,-.254]],s,.174);
    }
    if(k==='gear')dial(p,'staff-gear',[.016,1.614,.173],.411,10);
    if(k==='sun') around(9,(i,a)=>twig('staff-ray-'+i,gold,[.364+.576*sin(a),2.547+.576*cos(a),-.153],[.364+.716*sin(a),2.547+.716*cos(a),-.153],.067,.01));
  } else if(h==='shield'||h==='chest'||h==='charm') {
    const shield=h==='shield';
    for (const s of sides) {
      plate('armor-'+s,body,[0,y,-.217],[[0,.679],[.946,.912],[1.077,.14],[.858,-.503],[0,shield?-1.325:-.778]],s,.448);
      plate('chevron-'+s,accent,[0,y,.247],[[0,.276],[.991,.783],[.791,.327],[0,-.057]],s,.082);
      if(h==='chest')oval('pauldron-'+s,steel,[s*.973,2.374,-.021],[.419,.387,.463]);
      if(k==='wall')block('flank-'+s,steel,[s*1.168,1.378,0],[.374,2.113,.328]);
      if(k==='cracked')curve('crack-'+s,red,[[s*.742,2.524,.381,.043],[s*.559,1.985,.381,.043],[s*.722,1.815,.381,.043],[s*.309,1.233,.381,.021]]);
      if(k==='rune'||k==='peace')star(p,'rune-'+s,[s*.647,1.503,.334],.211,k==='peace'?5:8);
    }
    dial(p,'boss',[0,y,.389],.336,7);
  } else if(h==='cup'||h==='crown'||h==='necklace') {
    if(h==='cup') {
      twig('base',accent,[0,.318,0],[0,.524,0],.637,.179);
      twig('stem',steel,[0,.418,0],[0,1.424,0],.147);
      twig('chalice',body,[0,1.232,0],[0,2.39,0],.259,.811);
      p.ring('lip','accent',[0,2.398,0],.82,undefined,.074,gold);
    } else if(h==='crown') {
      p.ring('circlet','accent',[0,1.37,0],.823,undefined,.13,gold);
      around(9,(i,a)=>{
        twig('spire-'+i,body,[.802*sin(a),1.386,.802*cos(a)],[1.104*sin(a),2.591+.296*cos(a),1.104*cos(a)],.26,.014);
        bead('gem-'+i,accent,[.851*sin(a),1.492,.851*cos(a)],.126);
      });
      p.ring('halo','accent',[0,1.897,-.749],1.272,front,.051,accent);
    } else {
      around(17,(i,a)=>bead('bead-'+i,i%2?body:accent,[.942*sin(a),1.837-1.144*cos(a),.391*cos(a)],.19));
      star(p,'pendant',[0,.565,.629],.392);
    }
  } else if(h==='horns'||h==='jet') {
    for(const s of sides) {
      if(h==='jet')jumpJet(p,'jet-'+s,s*.443,.869,0,1.434);
      else curve('horn-'+s,body,[[0,1.251,0,.235],[s*.713,1.661,0,.198],[s*1.018,2.541,-.073,.148],[s*.661,3.078,-.171,.016]],gold);
    }
    dial(p,'heart',[0,1.381,.164],.481,8);
  } else {
    block('palm',body,[0,1.241,0],[1.429,.987,.842]);
    const claw=h==='claw';
    around(claw?3:4,i=>{
      const x=claw?(i-1)*.517:(i-1.5)*.381;
      curve('digit-'+i,accent,[[x,1.638,0,.149],[x*1.23,2.186,.088,.173],[x*1.33,2.677,.376,.143],[x*1.135,claw?2.894:2.332,.794,claw?.017:.141]],steel);
    });
    dial(p,'heart',[0,1.274,.479],.342);
  }
  if(k==='moon')p.ring('orbit','accent',[0,1.631,-.612],1.241,front,.081,white);
  if(k==='fire')for(let i=-1;i<=1;i++)p.plume('fire-'+i,[.263+i*.238,2.166,0],[.127+i*.308,2.873,.056],[.427+i*.451,3.598-.461*Math.abs(i),0],.203,red,gold,'eye');
}

function satellite(p) {
  const {hull:h,body,accent,bead,block,plate,twig,oval} = p;
  const y=1.812;
  if(h==='clock') {
    dial(p,'clock',[0,y,.227],.819,12);
    block('hour',white,[0,y+.224,.469],[.068,.516,.071]);
    block('minute',red,[.221,y-.137,.469],[.589,.067,.067],-.54);
    for(const s of sides)for(let i=-2;i<=2;i++)twig('tooth-'+s+'-'+i,steel,[.267*i,y+s*.673,.536],[.213*i,y+s*.439,.681],.097,.009);
  } else if(h==='bat'||h==='bow'||h==='domino'||h==='crescent') {
    for(const s of sides) {
      const n='wing-'+s+'-';
      if(h==='domino') {
        block(n+'tile',white,[s*.796,y+.236,0],[.854,1.596,.216],-s*.341);
        for(let i=0;i<4;i++)bead(n+'pip-'+i,dark,[s*(.669+i*.084),y-.224+i*.291,.111],.086);
      } else if(h==='bow') {
        plate(n+'tie',body,[0,y,-.109],[[0,0],[1.193,.761],[1.329,-.711]],s,.366);
        for(let i=0;i<3;i++)twig(n+'pleat-'+i,accent,[s*.172,y,.219],[s*1.211,y+(i-1)*.407,.266],.03);
      } else if(h==='bat') {
        plate(n+'membrane',body,[0,y,-.126],[[0,0],[1.339,.924],[1.457,-.249],[1.061,-.133],[.811,-.477],[.432,-.438],[.233,-.824]],s,.182);
        twig(n+'ear',accent,[s*.116,y+.166,0],[s*.387,y+.724,.016],.132,.008);
      } else {
        p.curve(n+'return',body,[[0,y,0,.211],[s*.705,y-.119,0,.176],[s*1.159,y+.472,-.161,.123],[s*1.33,y+.93,-.308,.017]],steel);
      }
    }
    dial(p,'heart',[0,y,.284],.319);
    if(h==='bat') key(p,0,2.068,0);
  } else {
    if(h==='solar'||h==='cube'||h==='star') {
      p.ring('orbiter','accent',[0,y,-.211],1.062,[.256,.43,.031],.053,steel);
      around(6,(i,a)=>bead('node-'+i,accent,[.967*sin(a),y+1.031*cos(a),-.21-.46*sin(a)+.266*cos(a)],.091));
    }
    if(h==='star') star(p,'seal',[0,y,0],1.421,7,body);
    if(h==='disc'||h==='orb') {
      oval('core',body,[0,y,0],[.741,h==='disc'?.354:.741,.741],2);
      for(const s of sides)p.ring('orbit-'+s,'accent',[0,y,0],1.167,[1.229,s*.568,s*.537],.08,accent);
      if(h==='disc')for(const s of sides)block('cross-'+s,red,[0,y,.944],[.144,1.294,.211],s*.787);
    } else if(h==='cube') {
      block('core',body,[0,y,0],[1.388,1.388,1.388],.594);
      for(const s of sides)block('trim-'+s,accent,[s*.375,y-.277*s,0],[.127,1.575,1.461],.594);
    } else if(h==='shell') {
      for(const s of sides) oval('shell-'+s,body,[s*.438,y,0],[.432,.992,.63]);
      p.ring('halo','accent',[0,y,0],1.27,front,.055,gold);
    } else if(h==='solar') {
      twig('mast',steel,[0,.624,0],[0,2.963,0],.132);
      for(const s of sides)for(let i=0;i<3;i++)block('array-'+s+'-'+i,iron,[s*(.644+i*.349),y,0],[.311,1.266,.151]);
    } else if(h==='dish') {
      twig('shroud',steel,[0,y,-.562],[0,y,.173],.21,1.041);
      p.ring('rim','accent',[0,y,.179],1.034,front,.064,accent);
    }
    dial(p,'lens',[0,y,h==='cube'?.794:h==='orb'?.71:.348],.464,h==='dish'?9:0);
  }
}

const builders = {
  worker:android, knight:android, heavy:android, giant:android, shogun:android,
  ronin:android, ninja:android, titan:android, sage:android, ace:android, beast, dragon, serpent:dragon,
  rail, rocket:aircraft, jet:aircraft, carrier:aircraft, aquatic, bot, pair:bot, arcade:toy, relic, satellite
};

export const turbineBuilders = Object.fromEntries(Object.entries(builders).map(([group, build]) => [
  'turbine11-' + group, tools => {
    const [, , hull, trim] = tools.anatomy.split('-');
    function block(id, tint, point, size, angle = 0, batch = 'body') {
      tools.box(id, batch, point, size, [0, 0, angle], tint);
    }
    build({ ...tools, group, hull, trim, block });
  }
]));
