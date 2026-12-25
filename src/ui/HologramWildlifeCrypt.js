import { cryptGroups } from './HologramWildlifeCryptProfiles.js';

// Bone, spectral cloth and enamel are modelled separately so that the same
// portrait can sit on a figure, a mount, a boat or a smaller companion.
const { sin, cos, PI } = Math;
const sides = [-1, 1];
const ink = '#19132e', dusk = '#382e51', bone = '#f1dbb6', cream = '#fff3d1';
const bronze = '#a85732', gold = '#ffc453', steel = '#b4c9dd', ember = '#f44730';
const wine = '#9a293d', leaf = '#5d9b63', jade = '#a2c6a1', frost = '#b4e8ff';
const orange = '#ef8529', pink = '#ffc2b1';
function radial(n, fn) {
  for (let i = 0; i < n; i++) fn(i, 2 * i * PI / n);
}

// Transform local portrait units without creating nested Three.js scene nodes.
function socket(p, key, [x,y,z], size) {
  const at = ([a,b,c]) => [x + a*size, y + b*size, z + c*size];
  const lens = row => row.map(v => v*size);
  return {
    orb: (n, color, a, r, lit = false, detail = 0) =>
      p.oval(key+n, color, at(a), lens(typeof r === 'number' ? [r,r,r] : r), detail, lit ? 'eye' : 'body'),
    block: (n, color, a, r, angle = 0) => p.box(key+n, 'body', at(a), lens(r), [0,0,angle], color),
    bar: (n, color, a, b, w, t = w) => p.twig(key+n, color, at(a), at(b), w*size, t*size),
    leaf: (n, color, a, b, c, w, t) => p.plume(key+n, at(a), at(b), at(c), w*size, color, t),
    path: (n, color, rows, tip = color) =>
      p.curve(key+n, color, rows.map(row => [...at(row), ...lens(row.slice(3))]), tip),
    pane: (n, color, a, points, side = 1, w = .04) =>
      p.plate(key+n, color, at(a), points.map(lens), side, w*size)
  };
}

function portrait(p, pos, size, key = 'face-', headdress = p.hat, type = p.form) {
  const { body, accent } = p;
  const { orb, block, bar, leaf, path, pane } = socket(p, key, pos, size);
  const regal = ['dancer','oracle','vampire'].includes(type);
  const bare = ['skull','wight','reaper','twins','legion','tower','portal'].includes(type)
    || ['bone','skull','hood'].includes(headdress);
  const skin = bare ? bone : regal ? '#ffdece' : ['plague','jester'].includes(type) ? jade
    : type==='ronin' || type==='oni' ? '#d79f77' : body;
  const hair = type === 'vampire' ? ink : type === 'dancer' ? dusk : body;
  const mask = ['mask','half','helm','visor','fox','beak'].includes(headdress);
  const bigJaw = ['titan','oni','beast'].includes(type);
  const wrap = type === 'mummy' || headdress === 'wraps';
  const sockets = bare || type === 'plague' || headdress === 'void';
  if (regal || headdress === 'mane') {
    orb('hair',hair,[0,.075,-.09],[.384,.393,.34],false,1);
    for (const s of sides) {
      path('lock'+s,hair,[[s*.093,.311,.044,.102],[s*.321,.166,.08,.09],[s*.333,-.196,.072,.115],
        [s*.426,-.646,-.204,.034]],body);
      leaf('bang'+s,hair,[s*.24,.204,.251],[s*.156,.288,.22],[s*.03,.103,.351],.099,body);
    }
  }
  path('head',skin,[[0,-.332,.063,.146,.163],[0,-.211,.039,.239,.245],[0,.026,0,.317,.323],
    [0,.232,-.028,.293,.281],[0,.349,-.014,.149,.155],[0,.377,0,.044,.049]],skin);
  if (bigJaw) orb('mandible',skin,[0,-.251,.145],[.294,.161,.209]);
  if (wrap) for (let i=0;i<4;i++) {
    const h = -.221 + i*.158;
    block('band'+i,i%2 ? bone : '#c6a68a',[0,h,.238],[.493,.104,.083],.18-i*.104);
  }
  if (headdress === 'void') orb('veil',ink,[0,-.03,.15],[.285,.34,.231]);
  for (const s of sides) {
    if (mask && (s===1 || headdress!=='half')) {
      pane('mask'+s,bare || headdress==='fox' ? cream : steel,[0,0,.303],
        [[0,.144],[.34,.266],[.258,-.098],[.139,-.251],[.074,-.101],[0,-.12]],s,.058);
    }
    const depth = mask || headdress==='void' ? .379 : .308;
    const width = sockets ? .119 : .099;
    orb('eye-recess'+s,ink,[s*.135,.005,depth-.027],[width,sockets ? .105 : .066,.058]);
    orb('iris'+s,accent,[s*.135,.002,depth+.023],[sockets ? .037 : .045,.05,.026],true);
    orb('glint'+s,cream,[s*.126,.024,depth+.041],.016,true);
    block('brow'+s,mask ? gold : sockets ? skin : hair,[s*.146,.087,depth-.007],
      [.221,.046,.062],s*(type==='jester' ? -.276 : .307));
    if (bare) orb('cheek'+s,bone,[s*.211,-.106,.215],[.09,.065,.083]);
    if (headdress==='ears'||headdress==='cat'||headdress==='bat'||headdress==='fox'||type==='vampire') {
      const cat = headdress==='cat' || headdress==='fox';
      const a = cat ? .195 : .276, u = cat ? .39 : .586;
      const b = cat ? .215 : -.02, v = cat ? .643 : .307;
      bar('point'+s,cat ? body : skin,[s*a,b,0],[s*u,v,-.022],.128,.01);
      bar('inner'+s,pink,[s*a,b,.073],[s*(u-.033),v-.044,.008],.061,.006);
    }
  }
  if (bare || bigJaw || headdress==='teeth') {
    if (bare) pane('nose',ink,[0,0,.281],[[-.049,-.145],[0,-.059],[.05,-.145]],1,.028);
    const d=bigJaw ? .371 : .287;
    block('grin',ink,[0,-.231,d-.021],[.316,.128,.041]);
    for (let i=-2;i<=2;i++) block('tooth'+i,cream,[i*.06,-.213,d],[.045,.076,.021]);
  } else if (!mask) {
    block('mouth',regal ? wine : ink,[0,-.191,.289],[.125,.022,.034]);
    if (regal) bar('nose',skin,[0,-.039,.293],[0,-.125,.341],.032,.017);
  }
  if (type==='vampire'||headdress==='fangs'||headdress==='tusks'||bigJaw) {
    for (const s of sides) bar('fang'+s,cream,[s*(bigJaw ? .21 : .049),-.204,bigJaw ? .31 : .298],
      [s*(bigJaw ? .301 : .061),bigJaw ? -.034 : -.284,bigJaw ? .45 : .321],bigJaw ? .07 : .029,.004);
  }
  const h = headdress;
  if (type==='ronin') {
    for (const s of sides) {
      leaf('sideburn'+s,ink,[s*.211,.191,0],[s*.31,.137,.128],[s*.334,-.212,.099],.103,dusk);
      bar('ponytail'+s,hair,[0,.258,-.074],[s*.346,.739,-.704],.111,.056);
    }
    orb('hair-knot',dusk,[0,.394,-.162],.159);
  }
  if (['horns','bull','dragon','beast','horse'].includes(h)) {
    const ox = h==='bull', tip = ox ? .798 : .569;
    for (const s of sides) {
      path('horn'+s,ox ? ink : bone,[[s*.21,.208,-.045,.149],[s*(ox ? .573 : .49),.322,-.091,.089],
        [s*tip,ox ? .532 : .79,-.256,.009]],gold);
      if (h==='dragon') leaf('fin'+s,body,[s*.2,.125,.017],[s*.452,.049,-.096],[s*.604,.276,-.136],.127,accent);
    }
    if (ox||h==='horse') {
      orb('muzzle',body,[0,-.166,.38],[.241,.192,.224]);
      for (const s of sides) orb('nostril'+s,ink,[s*.096,-.128,.568],[.046,.06,.024]);
    }
  } else if (h==='hood'||h==='veil'||h==='ghost') {
    path('cowl',h==='veil' ? cream : body,[[0,-.513,-.233,.489,.214],[0,.075,-.201,.453,.302],
      [0,.338,-.127,.349,.285],[.075,.513,-.141,.094],[.141,.56,-.18,.015]],accent);
    for (const s of sides) path('trail'+s,h==='veil' ? cream : body,[[s*.009,.379,.23,.092],
      [s*.323,.191,.227,.106],[s*.374,-.266,.235,.088],[s*.529,-.613,.119,.029]],accent);
  } else if (h==='tiara'||h==='crown'||h==='wreath'||h==='mitre') {
    const flower=h==='wreath';
    bar('circlet',gold,[0,.26,0],[0,.362,0],.334,.302);
    radial(flower ? 10 : 7,(i,a)=>{
      const x=sin(a), z=cos(a);
      if (flower) orb('bud'+i,i%2 ? accent : pink,[.342*x,.342,.342*z],.099);
      else bar('spire'+i,gold,[x*.258,.303,z*.258],
        [x*.35,h==='tiara' ? .521 : h==='mitre' ? .9-.22*Math.abs(x) : .766-.191*(i%2),z*.35],.109,.01);
    });
    orb('gem',accent,[0,.33,.329],.084,true);
  } else if (h==='helmet'||h==='helm'||h==='crest') {
    bar('helm',body,[0,.128,0],[0,.412,-.036],.403,.228);
    for(const s of sides) {
      block('guard'+s,bronze,[s*.329,-.054,.104],[.106,.477,.301],s*.167);
      if (h==='crest') path('crescent'+s,gold,[[0,.196,.398,.093],[s*.355,.334,.28,.068],[s*.634,.777,.162,.014]]);
    }
    if (h!=='crest') leaf('crest',accent,[0,.366,.025],[0,.719,-.218],[0,.524,-.671],.186,wine);
  } else if (h==='nemes'||h==='snake'||h==='snakes') {
    if(h==='nemes') {
      for (const s of sides) {
        pane('headdress'+s,body,[0,0,-.031],[[.013,.49],[.329,.438],[.651,.136],[.452,-.267],[.524,-.69],[.282,-.663],[.308,.055],[.016,.159]],s,.235);
        for (let i=0;i<5;i++)block('stripe'+s+i,i%2 ? gold : '#2b749f',[s*.414,.044-i*.144,.222],[.208,.075,.072],s*.021);
      }
      block('band',gold,[0,.264,.309],[.583,.095,.069]);
    }
    const serpentTint=h==='snakes' ? leaf : gold;
    const count=h==='snakes' ? 7 : 1;
    for (let i=0;i<count;i++) {
      const a = count===1 ? 0 : (i-3)*.618;
      const x=sin(a), y=cos(a), z=count===1 ? .386 : .072;
      path('cobra'+i,serpentTint,[[.26*x,.28*y,z,.049],[.489*x+.092*y,.491*y,z-.029,.065],
        [.673*x,.673*y,z+.107,.038]],accent);
      orb('hood'+i,serpentTint,[.673*x,.674*y,z+.1],[.102,.087,.123]);
      for(const s of sides)orb('cobra-eye'+s+i,ember,[.667*x+s*.039,.693*y,z+.195],.021,true);
    }
  } else if (h==='straw'||h==='tall'||h==='beret'||h==='tag'||h==='chef') {
    const straw=h==='straw', chef=h==='chef';
    bar('brim',straw ? bone : body,[0,.211,0],[0,.263,0],straw ? .695 : .48);
    bar('hat',straw ? bronze : chef ? cream : body,[0,.252,0],[0,h==='tall'||chef ? .77 : .483,0],.316,straw ? .025 : chef ? .346 : .255);
    if (chef) for(let i=-1;i<=1;i++)orb('puff'+i,cream,[.224*i,.746,0],[.224,.218,.282]);
    if (h==='tag') {
      block('label',bone,[0,.181,.372],[.143,.575,.025]);
      for(let i=0;i<4;i++)block('ink'+i,ember,[0,.321-i*.092,.396],[.09,.035,.024],.36-i*.164);
    }
    if (h==='beret') orb('pompom',accent,[.165,.482,0],.099);
  } else if (['curls','braids','bun','beard','bells'].includes(h)) {
    for(const s of sides) {
      if (h==='bells') {
        path('jester'+s,body,[[s*.134,.22,0,.222],[s*.345,.571,0,.148],[s*.607,.267,.058,.023]],accent);
        orb('bell'+s,gold,[s*.619,.218,.065],.093);
      } else if (h==='bun') orb('knot'+s,hair,[s*.25,.375,0],.184);
      else for(let i=0;i<5;i++) {
        const beard=h==='beard', curl=h==='curls';
        orb('lock'+s+i,beard ? bone : hair,[s*((beard ? .135 : .329)+(curl ? .1 : .039)*sin(i*2)),
          (beard ? -.178 : .159)-i*.153,.201],.153-i*.013);
      }
    }
  } else if (h==='bolts'||h==='visor'||h==='goggles') {
    for(const s of sides) {
      if (h==='bolts')bar('electrode'+s,steel,[s*.209,.135,0],[s*.497,.135,0],.055,.126);
      else orb('lens'+s,accent,[s*.132,.018,.377],[.116,.074,.049],true);
    }
  } else if (h==='scarf'||h==='cloth') {
    bar('bandana',wine,[0,h==='cloth' ? .229 : -.284,0],[0,h==='cloth' ? .333 : -.132,0],.33,.357);
    leaf('end',wine,[-.256,-.252,0],[-.673,-.157,-.239],[-1.173,.1,-.49],.142,accent);
  } else if (h==='stitches'||h==='scar'||h==='tears') {
    for(let i=0;i<4;i++)block('stitch'+i,h==='tears' ? accent : wine,[.199-.024*i,.185-.096*i,.276],[.077,.027,.056],.481);
  } else if (h==='beak') {
    bar('bill',gold,[0,-.057,.334],[0,-.152,.689],.117,.021);
  } else if (h==='flame'||h==='star'||h==='bark'||h==='stone'||h==='fur'||h==='slime') {
    for(let i=-2;i<=2;i++)leaf('mane'+i,h==='flame' ? ember : body,[i*.093,.214,0],
      [i*.178,.502,-.051],[i*.258,.856-Math.abs(i)*.125,-.111],.13,accent);
  }
}

// Both the membranes and their ribs use the same side-specific wing joint.
function wings(p, feathered = false, reach = 1.51) {
  const { body, accent, twig, plate, plume } = p;
  for(const s of sides) {
    const k='wing-'+s+'-';
    twig(k+'elbow',bone,[s*.254,2.213,-.204],[s*.873,2.793,-.461],.104,.066);
    twig(k+'finger',body,[s*.873,2.793,-.461],[s*reach,3.061,-.554],.086,.017);
    if (feathered) {
      for (let i=0;i<7;i++) {
        const x=.731+.79*cos(i*.209), y=3.173-i*.261;
        plume(k+'plume'+i,[s*.371,2.217,-.241],[s*(x-.276),y-.07,-.421],[s*x,y,-.641],
          .173,i%2 ? body : dusk,accent);
      }
    } else {
      plate(k+'sail',body,[0,0,-.487],[[.348,2.336],[.864,2.83],[reach,3.06],[reach-.164,2.704],
        [reach-.066,2.11],[1.024,2.35],[1.133,1.75],[.786,1.968],[.634,1.586],[.298,1.956]],s,.067);
      for(const [i,x,y] of [[1,reach-.066,2.11],[2,1.133,1.75],[3,.634,1.586]]) {
        twig(k+'rib'+i,accent,[s*.873,2.793,-.39],[s*x,y,-.394],.041,.017);
      }
    }
  }
}

function soul(p, name, pos, size, shade = p.accent) {
  const { path, orb } = socket(p,name,pos,size);
  path('wisp',shade,[[0,0,0,.034],[0,.147,0,.155],[-.061,.341,.02,.077],[.078,.592,.041,.008]],cream);
  for (const s of sides)orb('eye'+s,ink,[s*.058,.17,.138],[.023,.047,.022]);
}

function entourage(p) {
  const { form, body, accent, detail : d, twig, bead, ring, plume, curve, plate, block } = p;
  if (d==='wings') wings(p, form==='oracle'||form==='ronin'||form==='sphinx'||form==='spirit');
  if (d==='moon'||d==='sun'||d==='disk'||d==='halo'||d==='clock') {
    const y=d==='halo' ? (form==='pig' ? 2.733 : 3.58) : 2.45;
    const r=d==='halo' ? .584 : 1.043;
    const color=d==='moon' ? frost : gold;
    ring('aureole','accent',[0,y,-.64],r,d==='halo' ? [1.17,0,0] : [0,0,0],.054,color);
    if(d==='moon') {
      curve('crescent',frost,[[.399,1.554,-.607,.011],[-.455,1.656,-.607,.156],[-.904,2.364,-.607,.23],
        [-.66,3.091,-.607,.142],[-.087,3.449,-.607,.017]],cream);
    } else if(d!=='halo') {
      radial(12,(i,a)=>{
        const b=sin(a), c=cos(a);
        if (d==='clock') block('tick'+i,accent,[b*.951,y+c*.951,-.62],[.059,.164,.051],-a);
        else twig('ray'+i,color,[b*.955,y+c*.955,-.639],[b*1.282,y+c*1.282,-.645],.089,.007);
      });
      if(d==='disk')twig('eclipse',bronze,[0,y,-.771],[0,y,-.709],.968);
    }
  }
  if(d==='cloak'||d==='mantle'||form==='vampire'||d==='throne'||d==='rags') {
    const col=d==='mantle' ? body : form==='vampire' ? wine : dusk;
    for(const s of sides) {
      plate('cloak'+s,col,[0,0,-.427],[[.005,2.376],[.356,2.269],[.876,1.225],
        [1.132,.414],[.745,.584],[.623,.295],[.317,.38],[.012,.225]],s,.13);
      for(let i=0;i<3;i++)plume('pleat'+s+i,[s*.276,2.226,-.317],
        [s*(.361+i*.187),1.197,-.351],[s*(.426+i*.351),.266+i*.093,-.611],.137,col,i===2 ? accent : body);
      if(form==='vampire') plate('collar'+s,ink,[0,0,-.054],
        [[.177,2.145],[.388,2.785],[.837,2.837],[.624,2.311]],s,.069);
    }
  }
  if(d==='throne'||d==='manor'||d==='pagoda'||d==='grave'||d==='graves'||d==='stones'||d==='blocks') {
    const tall=d==='throne'||d==='pagoda'||d==='manor', stone=d==='grave'||d==='graves';
    for (const s of sides) {
      const y=tall ? 2.826 : stone ? 1.177 : 1.937+s*.285;
      const x=s*(stone ? 1.046 : .928);
      block('pillar'+s,stone ? steel : dusk,[x,y*.5+.084,-.63],[.492,y,.367]);
      block('pillar-base'+s,body,[x,.212,-.63],[.681,.256,.619]);
      if (tall) {
        const floors=d==='pagoda' ? 4 : 2;
        for(let i=0;i<floors;i++) {
          const v=.715+(i+1)*2.16/floors;
          twig('canopy'+s+i,body,[x,v,-.613],[x,v+.283,-.613],.411,.172);
          block('window'+s+i,accent,[x,v-.245,-.415],[.087,.263,.045]);
        }
        twig('spire'+s,gold,[x,3.096,-.634],[x,3.573,-.627],.158,.008);
      } else if(stone) {
        block('slab'+s,ink,[x,.757,-.414],[.069,.676,.045]);
        block('cross'+s,ink,[x,.906,-.397],[.314,.069,.039]);
      } else for(let i=0;i<4;i++)block('gap'+s+i,accent,[x,.645+i*.313,-.437],[.35,.044,.058]);
    }
    if (tall) block('lintel',body,[0,2.473,-.728],[1.97,.318,.276]);
    if (d==='grave') {
      block('one',bone,[-1.127,.392,-.421],[.044,.187,.052]);
      for(let i=0;i<3;i++)block('three'+i,bone,[-.968,.304+i*.089,-.421],[.139,.029,.052]);
      block('edge',bone,[-.906,.395,-.421],[.03,.193,.052]);
    }
  }
  if(d==='wheel'||d==='webs'||d==='gears'||d==='maze') {
    const webs=d==='webs';
    const count=webs ? 3 : 1;
    for(let i=0;i<count;i++)ring('rim'+i,'accent',[0,1.88,-.642],1.273-i*.388,[0,0,0],webs ? .019 : .103,accent);
    radial(d==='gears' ? 14 : 9,(i,a)=>{
      const x=sin(a),y=cos(a);
      if(d==='gears')block('cog'+i,steel,[x*1.317,1.88+y*1.317,-.639],[.251,.319,.191],-a);
      if(d==='maze')block('turn'+i,accent,[x*.876,1.88+y*.876,-.598],[.538,.088,.119],-a+.523);
      twig('spoke'+i,webs ? steel : body,[0,1.88,-.64],[x*1.273,1.88+y*1.273,-.64],webs ? .019 : .059);
    });
  }
  if(d==='petals'||d==='roses'||d==='leaves'||d==='sand'||d==='drops'||d==='bubbles'||d==='pearls'||d==='coins'||d==='gems') {
    radial(d==='roses' ? 7 : 11,(i,a)=>{
      const x=1.187*sin(a),y=1.856+1.322*cos(a),z=.471*sin(2*a);
      if(d==='petals'||d==='leaves'||d==='sand')plume('leaf'+i,[x-.153,y-.118,z],[x,y,z+.033],
        [x+.165,y+.127,z+.098],.086,d==='leaves' ? leaf : d==='sand' ? gold : pink,cream);
      if(d==='roses') {
        radial(4,(j,b)=>bead('bud'+i+'-'+j,wine,[x+sin(b)*.064,y+cos(b)*.064,z],.066));
        bead('heart'+i,gold,[x,y,z+.07],.041);
      }
      if(d==='pearls'||d==='bubbles')bead('drop'+i,d==='bubbles' ? frost : bone,[x,y,z],.092+(i%2)*.052);
      if(d==='coins')twig('piece'+i,gold,[x,y,z],[x+.023,y,z+.054],.143);
      if(d==='gems'||d==='drops')curve('crystal'+i,d==='gems' ? accent : wine,[[x,y-.139,z,.017],[x,y,z,.092],[x,y+.195,z,.012]],accent);
    });
  }
  if(d==='fire'||d==='inferno'||d==='blaze'||d==='wisps'||d==='miasma'||d==='swarm'||d==='storm'||d==='eyes') {
    const n=d==='inferno' ? 8 : d==='swarm' ? 6 : 4;
    radial(n,(i,a)=>{
      const x=1.087*sin(a+PI/4),y=1.357+cos(a+PI/4)*1.103,z=.751*cos(a);
      if (d==='eyes') {
        p.oval('orb'+i,ink,[x,y,z],[.212,.153,.147]);
        bead('gaze'+i,accent,[x,y,z+.139],.079,'eye');
      } else soul(p,'spirit'+i,[x,y,z],d==='blaze'||d==='fire' ? 1.38 : .975,
        d==='inferno'||d==='fire'||d==='blaze' ? ember : d==='miasma' ? leaf : accent);
    });
  }
  if(['icicles','crystals','frost','snow','roots','vines','spikes','tentacles','arc','chains','ribbons','scream'].includes(d)) {
    const ice=['icicles','crystals','frost','snow'].includes(d);
    const hanging=d==='icicles', lightning=d==='arc', t=d==='chains';
    const n=d==='crystals' ? 5 : d==='snow' ? 4 : 3;
    for(const s of sides) for(let i=0;i<n;i++) {
      const x=s*(.45+i*.171), y=(hanging ? 2.931 : .182)+i*.172;
      const h=(hanging ? -1 : 1)*(.574+i*(d==='frost' ? .367 : .514));
      const u=x+s*.336, z=-.464+i*.135;
      if (lightning) {
        plate('arc'+s+i,accent,[x,y,z],[[0,0],[.337,.795],[.23,.78],[.421,h+.343],[.139,.612],[.235,.624]],s);
      } else if (t) {
        for(let j=0;j<4;j++)block('chain'+s+i+'-'+j,steel,[x+s*j*.082,y+j*.21,z],[.083,.269,.09],j%2 ? .534 : -.574);
      } else {
        const tint=ice ? frost : d==='roots' ? bronze : d==='vines' ? leaf : body;
        curve('tendril'+s+i,tint,[[x*.69,y,z,.131],[u,y+h*.356,z+.09,.116],
          [ice ? u : x,y+h*.68,z-.119,.072],[u+s*.11,y+h,z-.191,.009]],ice ? cream : accent);
        if(d==='snow')for(const a of sides)twig('flake'+s+i+a,cream,[u,y+h*.576,z],[u+a*.109,y+h*.714,z],.044,.011);
      }
    }
  }
}

// Grip-space coordinates keep props on the right arm throughout its attack.
function held(p, at) {
  const { accent, body, detail : d }=p;
  const { block, bar, orb, pane, path, leaf }=socket(p,'hand-1-prop-',at,1);
  if(['sword','knife','axe','sickle','hammer','spear','lance','baton','club','staff','crook','brush','blades','stalks','banner','bow'].includes(d)) {
    const tall=['staff','crook','spear','lance','banner','brush','sickle','stalks'].includes(d);
    bar('shaft',bronze,[0,tall ? -1.036 : -.273,0],[0,tall ? .857 : .647,0],.056,.044);
    if(d==='sickle'||d==='axe'||d==='crook') {
      const axe=d==='axe';
      pane('crescent',d==='crook' ? gold : steel,[0,.646,0],[[.253,.051],[.188,.514],[-.228,.609],
        [axe ? -.417 : -.768,axe ? .015 : .278],[-.204,.304],[.01,.252]],1,.081);
    } else if (d==='spear'||d==='lance'||d==='sword'||d==='knife'||d==='blades') {
      const tip=d==='knife' ? .881 : d==='lance' ? 1.669 : 1.343;
      const start=tall ? .791 : .258;
      block('hilt',gold,[0,start,0],[.484,.076,.156]);
      for(const s of sides)pane('edge'+s,s>0 ? accent : steel,[0,0,0],
        [[0,start],[.087,start],[.14,start+.163],[.01,tip],[0,tip-.087]],s,.074);
      if(d==='blades')bar('reverse',steel,[0,-.213,0],[0,-1.315,.052],.114,.018);
    } else if(d==='hammer')block('hammer',steel,[0,.592,0],[.616,.355,.337]);
    else if(d==='club')bar('club',dusk,[0,.144,0],[0,1.068,0],.097,.234);
    else if(d==='brush')path('tip',cream,[[0,.791,0,.079],[0,1.049,0,.163],[.117,1.267,0,.022]],wine);
    else if(d==='stalks')for(let i=-2;i<=2;i++)leaf('wheat'+i,gold,[0,.294,0],[i*.139,.817,.042],[i*.154,1.183,.133],.103,bone);
    else if(d==='banner') {
      pane('flag',wine,[0,.267,0],[[0,0],[.462,-.136],[.344,.196],[.535,.723],[0,.796]],1,.045);
      block('flag-band',gold,[.182,.734,.063],[.063,.58,.046]);
    } else if (d==='bow')path('arc',gold,[[0,-.731,0,.031],[.211,0,0,.067],[0,.737,0,.031]],ember);
    else orb('end',accent,[0,d==='baton' ? .66 : .938,0],d==='baton' ? .083 : .202,true);
  } else if(d==='shield'||d==='mirror') {
    orb('guard',d==='shield' ? body : steel,[0,0,.13],[.411,.518,.093],false,1);
    orb('boss',gold,[0,0,.241],[.193,.199,.07]);
    orb('jewel',accent,[0,0,.308],.084,true);
  } else if(d==='barrel'||d==='bowl'||d==='goblet'||d==='lantern') {
    const jar=d==='barrel'||d==='lantern';
    bar('stem',gold,[0,0,0],[0,.339,0],.058,.071);
    bar('cup',jar ? body : gold,[0,.217,0],[0,.636,0],jar ? .246 : .068,.244);
    for(const side of [.236,.599])bar('rim'+side,gold,[0,side,0],[0,side+.052,0],.258);
    orb('contents',d==='lantern' ? accent : wine,[0,.624,0],[.196,.081,.196],true);
  } else if(d==='book'||d==='cards'||d==='scales') {
    for(const s of sides){
      block('pages'+s,bone,[s*.175,.179,.128],[.334,.446,.058],s*.161);
      for(let i=0;i<3;i++)block('text'+i+s,d==='cards' ? wine : ink,[s*.177,.121+i*.066,.173],[.216,.024,.016],s*.161);
      if(d==='scales')bar('chain'+s,gold,[s*.221,.334,.181],[0,.695,.137],.029);
    }
  } else if(d==='fan'||d==='umbrella') {
    const big=d==='umbrella';
    if(big)bar('stem',ink,[0,0,0],[0,1.067,0],.041);
    for(let i=-4;i<=4;i++) {
      const a=i*.321;
      const x=.514*sin(a), y=.514*cos(a);
      leaf('fan'+i,i%2 ? body : accent,[0,big ? 1 : 0,.026],[x*.69,(big ? 1 : 0)+y*.66,.076],[x,(big ? 1 : 0)+y,.045],.104,gold);
    }
  } else if(d==='bread'||d==='sweets'||d==='cherries'||d==='beads') {
    if (d==='bread') {
      orb('loaf',bronze,[0,.182,0],[.371,.205,.164],false,1);
      for(let i=-1;i<=1;i++)block('score'+i,bone,[i*.155,.236,.152],[.032,.103,.038],-.464);
    } else radial(7,(i,a)=>orb('bead'+i,d==='cherries' ? wine : i%2 ? gold : accent,[.194*sin(a),.167+.191*cos(a),.065],.103));
  } else if(d==='timer'||d==='chest') {
    if (d==='timer') {
      for(const s of sides)bar('glass'+s,frost,[0,.356,0],[0,.356+s*.299,0],.027,.194);
    } else block('wood',bronze,[0,.31,0],[.498,.493,.379]);
    for(const s of sides)block('base'+s,gold,[0,.354+.291*s,0],[.506,.061,.414]);
  } else if(d==='lute') {
    block('body',cream,[0,.026,.144],[.421,.415,.175],.241);
    bar('fingerboard',bronze,[0,.022,.114],[.33,1.422,.114],.067);
    for(let i=-1;i<=1;i++)bar('string'+i,gold,[i*.038,-.069,.247],[.31+i*.038,1.396,.228],.011);
  } else if(d==='pistol') {
    block('flare',steel,[0,.21,.166],[.139,.196,.621]);
    orb('flash',accent,[0,.204,.487],.071,true);
  } else if(d==='beam') {
    for(const s of sides)bar('ray'+s,accent,[-.876+s*.128,.701,-.533],[-.876+s*.202,.423,.449],.028,.081);
  } else if(d==='dragon') {
    portrait(p,[.916,2.179,.489],.671,'hand-1-familiar-','dragon','beast');
  }
}

function bones(p, pos, scale) {
  const { path, bar }=socket(p,'ribs-',pos,scale);
  bar('sternum',bone,[0,-.366,.294],[0,.262,.374],.041,.089);
  for (const s of sides) for(let i=0;i<5;i++) {
    const h=.247-i*.122, w=.443-i*.035;
    path('arch'+s+i,bone,[[0,h,-.192,.054],[s*w,h-.064,.065,.044],[s*w*.694,h-.139,.314,.046],
      [0,h-.053,.371-i*.014,.023]],cream);
  }
}

function human(p) {
  const { form : f, body, accent, detail : d, hat, curve, twig, oval, plume, block, bead, plate }=p;
  const strong=['titan','oni','automaton','guard'].includes(f);
  const wide=f==='titan'||f==='oni';
  const spectral=['phantom','ghost','djinn','spirit'].includes(f);
  const dress=['reaper','oracle','dancer'].includes(f);
  const short=f==='jester';
  const skull=f==='wight';
  const shroud=f==='mummy';
  const ronin=f==='ronin';
  const shoulder=f==='titan' ? .617 : f==='oni' ? .532 : strong ? .508 : skull ? .347 : .392;
  const waist=f==='titan' ? .502 : f==='oni' ? .402 : skull ? .148 : .266;
  const y=short ? 1.633 : 2.216;
  const k=short ? 1.408 : f==='titan' ? 1.222 : f==='oni' ? 1.075 : f==='plague' ? .984 : 1.026;
  const lean=f==='plague' ? .223 : spectral ? .126 : .013;
  const z=lean*.784;
  if (spectral) {
    curve('spiral',accent,[[.502,.242,-.336,.011],[.114,.437,.201,.129],
      [-.262,.894,.072,.272],[0,1.293,0,.361],[0,1.551,0,.291]],body);
    for(const s of sides)for(let i=0;i<3;i++){
      const n=i*.176;
      plume('shroud'+s+i,[s*.173,1.888,-n],[s*(.359+n),1.328,-n],
        [s*(.614+n),.443+n,-n-.55],.184,body,accent);
    }
    if (f==='djinn')for(let i=0;i<2;i++)p.ring('wind'+i,'accent',[0,.76+i*.385,0],.641+i*.135,[1.463,.113,i*.167],.041,accent);
    if (d==='sleep')for(const s of sides)oval('pillow'+s,bone,[s*.381,.434,0],[.522,.276,.613]);
  } else if (dress) {
    curve('robe',body,[[0,.186,0,.805,.526],[0,.463,0,.739,.502],[0,1.177,0,.446,.365],
      [0,1.556,0,.274,.212]],dusk);
    for(let i=-3;i<=3;i++) {
      const a=i*.49;
      plume('train'+i,[.248*sin(a),1.486,.241*cos(a)],
        [.51*sin(a),.769,.465*cos(a)],[.852*sin(a),.109,.562*cos(a)],.157,i%2 ? body : dusk,accent);
    }
    for (const s of sides)curve('fold'+s,gold,[[s*.184,1.509,.192,.028],[s*.222,1.165,.365,.031],
      [s*.29,.695,.446,.027],[s*.32,.203,.512,.046]],accent);
  } else {
    const stance=wide ? .569 : ronin ? .617 : short ? .354 : .462;
    for(const s of sides) {
      const kick=d==='kick'&&s===1;
      const hip=[s*waist*.671,y*.604,0];
      const knee=[s*(kick ? .778 : stance*.852),kick ? 1.304 : y*.338,s*.15];
      const ankle=[s*(kick ? 1.326 : stance),kick ? 1.627 : .266,s*.104-.104];
      const w=skull ? .083 : wide ? .252 : strong||ronin ? .188 : .144;
      const col=skull ? bone : shroud ? body : dusk;
      twig('thigh'+s,col,hip,knee,w*1.166,w);
      twig('shin'+s,col,knee,ankle,w*.945,w*.705);
      oval('joint'+s,skull ? bone : body,knee,[w*1.125,w*1.183,w*1.146],0);
      const boot=kick ? [1.339,1.631,.176] : [ankle[0]+s*.032,.218,ankle[2]+.087];
      oval('foot'+s,skull ? bone : ink,boot,[w*.657+.082,Math.min(.171,w*.711+.043),.295],1);
      if(strong||shroud)block('shin-band'+s,shroud ? cream : accent,[s*stance*.935,.504,s*.123-.025],[w*1.816,.068,w*1.992],-s*.141);
      if(ronin)plate('skirt'+s,body,[0,1.348,.159],[[.049,.138],[.279,.201],[.634,-.409],[.113,-.502]],s,.127);
    }
  }
  curve('chest',skull ? dusk : body,[[0,y*.552,0,waist+.079,waist*.843],
    [0,y*.696,0,waist,.226],[0,y-.215,z,shoulder+.09,strong ? .374 : .288],
    [0,y+.022,z,shoulder,.266],[0,y+.164,lean,.146,.143]],f==='vampire' ? ink : body);
  if(skull||d==='ribs')bones(p,[0,y-.261,z],wide ? 1.248 : 1);
  if (f==='guard'||f==='automaton'||ronin) {
    for (const s of sides)for(let i=0;i<3;i++) {
      const v=y-.275-i*.138;
      block('lamellar'+s+i,i%2 ? body : dusk,[s*.203,v,z+.286],[.431,.163,.181],.328*s);
      block('trim'+s+i,accent,[s*.214,v-.049,z+.383],[.412,.037,.027],.328*s);
    }
  } else if(shroud||hat==='stitches') {
    for(let i=0;i<8;i++)block('wrap'+i,shroud ? (i%2 ? bone : cream) : dusk,
      [0,1.373+i*.112,z+.197],[.69+i*.019,.085,.182],i%2 ? .275 : -.149);
  } else if(d==='maw'||d==='belly') {
    oval('belly',d==='maw' ? ink : gold,[0,1.654,.152],[.489,.447,.296]);
    for(let i=-3;i<=3;i++)twig('belly-tooth'+i,bone,[i*.104,1.882,.415],[i*.084,1.637,.441],.06,.008);
  } else if(d==='core'||d==='scar'||d==='scarab') {
    oval('core',accent,[0,y-.18,z+.287],[.141,.198,.124],1,'eye');
    for (const s of sides)for(let i=0;i<3;i++)twig('ridge'+s+i,steel,[s*.073,y-.231-i*.076,z+.336],
      [s*.332,y-.097-i*.113,z+.231],.042,.013);
  } else if(!spectral) {
    for (const s of sides)plume('lapel'+s,[s*.209,y+.122,z+.097],[s*.151,y-.121,z+.296],
      [0,y-.536,z+.263],.082,cream,accent);
  }
  const belt=y*.644;
  twig('belt',dusk,[0,belt-.093,0],[0,belt+.026,0],waist+.104);
  block('buckle',gold,[0,belt-.051,waist+.086],[.234,.158,.068]);
  bead('setting',accent,[0,belt-.054,waist+.147],.057,'eye');
  twig('neck',skull ? bone : body,[0,y+.016,lean],[0,y+.404,lean+.061],.156,.147);
  portrait(p,[0,y+.481,lean+.064],k);
  for(const s of sides) {
    const armed=s===1, heavy=wide||strong;
    const low=short ? .439 : .559;
    const flourish = d==='scream' || d==='swarm' || d==='moon' || d==='stars';
    const h=y-(armed ? low : flourish ? -.147 : .726);
    const extend=['tag','wraps'].includes(hat)||d==='fists'||f==='plague';
    const spread=d==='wings'||flourish;
    const pos=[s*(shoulder+.079),y-.034,z];
    const elbow=[s*(shoulder+.244),y-.364,z+(extend ? .503 : .199)];
    const grip=[s*(armed ? .876 : spread ? 1.2 : .74),extend ? y-.133 : h,z+(extend ? .913 : .478)];
    if (!armed && dress) {
      grip[0]=flourish ? -1.133 : -.585;
      grip[1]=flourish ? y+.233 : y-.184;
      grip[2]=.644;
    }
    const w=wide ? .222 : skull ? .063 : strong ? .177 : .117;
    const col=skull ? bone : shroud ? cream : body;
    const name='upper-arm-'+s+'-';
    twig(name+'sleeve',col,pos,elbow,w*1.122,w);
    twig(name+'elbow',col,elbow,grip,dress ? .238 : w,skull ? w*.755 : w*.902);
    if (dress) plume(name+'silk',elbow,[elbow[0]+s*.099,1.353,.083],[s*.911,.587,-.295],.197,body,accent);
    if(heavy||f==='ronin') {
      oval(name+'armor',body,pos,[w+.079,w+.038,w+.104],1);
      block(name+'gilt',gold,[pos[0],pos[1]-.084,pos[2]],[2*w+.164,.073,2*w+.221]);
    }
    oval(name+'hand',skull ? bone : heavy ? dusk : dress ? pink : jade,grip,[.138,.168,.123]);
    const [gx,gy,gz]=grip;
    for(let i=-1;i<=1;i++) {
      const claw=d==='claws';
      twig(name+'digit'+i,claw ? cream : skull ? bone : strong ? steel : body,
        [gx+i*.061,gy+.024,gz+.096],[gx+i*.088,gy-(claw ? .325 : .122),gz+(claw ? .316 : .171)],.044,.016);
    }
    if(armed)held(p,grip);
    if(!armed && f==='vampire') {
      bead(name+'seal',accent,[gx,gy+.221,gz],.115,'eye');
      for (const j of sides)plume(name+'bat'+j,[gx,gy+.192,gz],
        [gx+j*.156,gy+.318,gz],[gx+j*.306,gy+.258,gz-.196],.084,dusk,wine);
    }
  }
}

// Processions occupy three planes. A bound pair gets two outer legs and one shared leg.
function crowd(p) {
  const { body, accent, detail : d, form, hat, curve, twig, oval, block, bead }=p;
  const legion=form==='legion', shared=d==='legs';
  const count=legion ? 3 : 2;
  for(let i=0;i<count;i++){
    const s=legion ? i-1 : i*2-1;
    const x=s*(legion ? .894 : .562), z=legion && s!==0 ? -.347 : .067;
    const y=legion ? s===0 ? 2.288 : 1.712 : 2.14+s*.188;
    const w=shared ? s<0 ? .173 : .397 : .308;
    const k='figure'+i+'-';
    const col=shared ? bone : i===1 ? body : dusk;
    portrait(p,[x,y+.361,z+.076],legion ? .765 : .888,k,hat,form);
    curve(k+'chest',col,[[x,1.047,z,w,.215],[x,y-.393,z,w*1.197,.312],
      [x,y,z,w,.24],[x,y+.172,z,.122,.138]],body);
    for (const j of sides) {
      const a=x+j*w;
      if(!shared||j===s){
        twig(k+'leg'+j,col,[x+j*w*.455,1.075,z],[a,.261,z],.137,.088);
        oval(k+'shoe'+j,ink,[a,.168,z+.074],[.145,.097,.233],0);
      }
      const elbow=[a+j*.107,y-.409,z+.174];
      const wrist=[a+j*.043,y-.671,z+.485];
      twig(k+'arm'+j,col,[a,y,z],elbow,.106);
      twig(k+'elbow'+j,col,elbow,wrist,.084);
      bead(k+'hand'+j,bone,wrist,.131);
    }
    if (shared) for(let j=0;j<4;j++)block(k+'rib'+j,bone,[x,y-.263-.13*j,z+.26],[2*w,.067,.112],s*.095);
  }
  if(shared) {
    for(const s of sides)twig('hip'+s,bone,[s*.424,1.141,0],[0,.817,0],.111,.087);
    twig('shared-leg',bone,[0,.86,0],[0,.223,.031],.12,.088);
    oval('center-foot',ink,[0,.194,.086],[.142,.118,.253]);
  } else if (d==='heart'||d==='bouquet') {
    for(const s of sides) {
      p.plate('heart'+s,wine,[0,1.531,.731],[[0,0],[.225,.099],[.349,-.038],[.294,-.212],[0,-.453]],s,.085);
      if(d==='bouquet')for(let i=0;i<3;i++)bead('rose'+s+i,pink,[s*(i*.159+.042),1.62,.793],.099);
    }
  } else if (d==='music'||d==='stars') {
    for(let i=0;i<4;i++){
      const x=-.914+i*.607,y=2.796+(i%2)*.216;
      bead('note'+i,accent,[x,y,.29],.112,'eye');
      twig('stem'+i,accent,[x+.073,y,.29],[x+.073,y+.304,.29],.029);
    }
  } else if(legion)held(p,[.864,1.626,.518]);
}

function beast(p) {
  const { form : f, body, accent, detail : d, hat, curve, twig, oval, plume, bead, block, plate }=p;
  const mount=f==='horse'||f==='camel'||f==='stag', long=f==='mammoth', mouse=f==='mouse';
  const stand=mount ? 1.33 : long ? 1.282 : .979;
  const r=long ? .774 : mount ? .418 : mouse ? .617 : .533;
  oval('body',body,[0,stand,-.148],[r,r*.89,.839],2);
  oval('chest',body,[0,stand+.059,.347],[r*.815,r,.463],1);
  for(const s of sides)for(const j of sides) {
    const h=[s*r*.759,stand-.077,j*.502-.096];
    const knee=[s*r*.82,stand*.571,j*.622-.039+s*.127];
    const hoof=[s*r*.925,.179,j*.584-.106+s*.125];
    twig('upper'+s+j,body,h,knee,r*.327,r*.261);
    twig('leg'+s+j,hat==='skull' ? bone : body,knee,hoof,r*.263,r*.203);
    oval('hoof'+s+j,dusk,hoof,[r*.305,.138,.204]);
    if(d==='claws')for(let k=-1;k<=1;k++)twig('claw'+s+j+k,bone,
      [hoof[0]+k*.092,.145,hoof[2]+.084],[hoof[0]+k*.104,.076,hoof[2]+.31],.044,.008);
  }
  const faceY=mount ? 2.412 : long ? 1.854 : 1.732;
  const scale=long ? 1.65 : mount ? 1.036 : 1.326;
  curve('nape',body,[[0,stand,.274,r*.825],[0,stand+.51,.29,r*.693],[0,faceY,.561,r*.569]],accent);
  portrait(p,[0,faceY,.54],scale,'face-',hat,f);
  for (const s of sides) {
    const ear=['pig','mouse','sheep','mole','mammoth'].includes(f);
    if(ear) {
      oval('ear'+s,body,[s*.437,faceY+.221,.368],long ? [.515,.524,.133] : [.234,.222,.121],1);
      oval('ear-lining'+s,pink,[s*.466,faceY+.245,.495],[.146,.149,.045],0);
    } else {
      twig('ear'+s,body,[s*.241,faceY+.261,.501],[s*.54,faceY+.783,.372],.166,.017);
      twig('inner-ear'+s,accent,[s*.251,faceY+.266,.601],[s*.471,faceY+.694,.476],.077,.014);
    }
    if(long)curve('tusk'+s,bone,[[s*.194,1.614,.726,.134],[s*.573,1.161,1.031,.105],
      [s*.861,1.216,1.175,.075],[s*1.064,1.672,1.304,.011]],cream);
    if(f==='sheep')p.ring('horn'+s,'accent',[s*.502,faceY+.097,.611],.227,[0,0,0],.094,bone);
    if (f==='stag')for(let i=0;i<3;i++)twig('antler'+s+i,bone,[s*.463,faceY+.333,.341],
      [s*(.672+i*.172),faceY+.989-i*.194,.188],.092,.012);
    if(f==='tiger'||d==='chain'||f==='pig')for(let i=0;i<3;i++) {
      const z=-.52+i*.348;
      twig('stripe'+s+i,f==='pig' ? pink : dusk,[s*.385,stand+.407,z],[s*.519,stand-.124,z+.113],.087,.023);
    }
  }
  if (f==='wolf'||f==='fox'||f==='dog'||f==='tiger') {
    for(const s of sides)for(let i=0;i<3;i++) {
      plume('ruff'+s+i,[s*.165,faceY-.23,.547],[s*.391,faceY-.263+i*.125,.474],
        [s*(.661+i*.056),faceY-.509+i*.198,.317],.117,body,hat==='skull' ? bone : accent);
      if (f==='tiger') twig('whisker'+s+i,bone,[s*.186,faceY-.241,.99],
        [s*.683,faceY-.129-i*.094,1.014],.019,.008);
    }
  }
  if (long) {
    curve('trunk',body,[[0,1.764,.904,.226],[0,1.036,1.084,.193],[.184,.581,1.16,.121],[.497,.712,1.329,.096]],accent);
    for (let i=0;i<4;i++)twig('fold'+i,dusk,[0,1.303-.149*i,1.242],[.176,.999-.077*i,1.264],.028);
  } else if(f==='sphinx') {
    block('bib',gold,[0,1.194,.784],[.619,.352,.071]);
  } else {
    const snout=mount ? .281 : .151;
    oval('muzzle',f==='pig' ? pink : hat==='skull' ? bone : body,[0,faceY-.195,.956],[.265,snout,.197],1);
    for(const s of sides)bead('nostril'+s,ink,[s*.068,faceY-.135,1.134],.036);
  }
  if (f==='sheep') {
    radial(10,(i,a)=>oval('fleece'+i,body,[.512*sin(a),1.062+.395*cos(a),-.217],[.244,.277,.532],0));
  }
  if (d==='nine') {
    for(let i=-4;i<=4;i++){
      const a=i*.324;
      curve('tail'+i,body,[[0,stand,-.675,.129],[.775*sin(a),stand+.881*cos(a),-.978,.138],
        [1.353*sin(a),1.568+1.346*cos(a),-.735,.143],[1.474*sin(a),1.843+1.492*cos(a),-.482,.024]],accent);
    }
  } else {
    curve('tail',body,[[0,stand,-.683,.158],[.404,stand+.19,-1.206,.127],
      [.813,stand+.863,-1.116,.146],[.997,stand+1.332,-.752,.033]],accent);
  }
  if(f==='horse'||f==='camel') {
    for(let i=0;i<6;i++)plume('mane'+i,[0,faceY+i*.025-.639,.041],[i*.096,faceY+i*.075-.46,-.074],
      [i*.151,faceY+i*.089-.628,-.375],.099,dusk,accent);
    for(const s of sides)curve('rein'+s,bronze,[[s*.187,faceY-.221,1.013,.043],
      [s*.361,faceY-.102,.517,.045],[s*.615,stand+.174,-.27,.039]],gold);
  }
  if (f==='camel') {
    oval('hump',body,[0,1.671,-.343],[.395,.448,.433]);
    for(const s of sides)bead('bell'+s,gold,[s*.532,1.353,.579],.139);
  }
  if(d==='tassels') for(const s of sides)for(let i=0;i<3;i++)plume('tassel'+s+i,
    [s*.245,2.241,.33],[s*(.493+i*.136),1.889,.041],[s*(.72+i*.16),1.051,-.443],.094,dusk,accent);
  if(d==='drills')for(const s of sides){
    twig('drill'+s,steel,[s*.482,.941,.279],[s*.676,.733,1.419],.243,.019);
    for(let i=0;i<4;i++)twig('ring'+s+i,bronze,[s*.53,.897,.486+i*.166],[s*.785,.688,.531+i*.166],.066);
  }
  if(d==='bone') {
    twig('bone',bone,[-.438,faceY-.283,1.083],[.438,faceY-.283,1.083],.062);
    for (const s of sides)for (const j of sides)bead('knob'+s+j,bone,[s*.432,faceY-.283+j*.072,1.078],.085);
  }
  if(d==='cheese')plate('cheese',gold,[0,.151,.929],[[-.414,0],[.434,0],[.311,.406]],1,.215);
  if(d==='core')bead('core',accent,[0,1.607,.694],.196,'eye');
  if(d==='rider') {
    curve('rider-coat',dusk,[[0,1.584,-.417,.461],[0,2.306,-.427,.256],[0,2.678,-.439,.121]]);
    portrait(p,[0,2.955,-.441],1.108,'rider-','hood','reaper');
    held({...p,detail : 'sickle'},[.733,1.91,-.257]);
    for(const s of sides)twig('rider-sleeve'+s,ink,[0,2.261,-.422],[s*.732,1.893,-.217],.141);
  }
}

function reptile(p) {
  const { form : f,body,accent,detail : d,hat,curve,plume,oval,twig,plate,bead }=p;
  const fish=f==='shark', coil=f==='wyrm', winged=f==='dragon';
  const boneHead=hat==='bone'||hat==='skull'||d==='ribs';
  const tint=boneHead ? bone : body;
  if(coil) {
    curve('serpent',body,[[1.304,1.302,-.739,.017],[.641,.41,-.612,.193],
      [-.641,.432,.086,.274],[-.892,.851,.413,.313],[.232,1.366,.15,.395],
      [.454,2.022,-.319,.325],[0,2.524,.13,.254]],accent);
    for(let i=0;i<7;i++) {
      const x=.632-.135*i,y=1.752+.115*i;
      plume('frill'+i,[x,y,-.406],[x+.251,y+.13,-.637],[x+.539,y+.137,-.672],.067,body,accent);
    }
  } else {
    curve('back',body,[[.942,1.526,-1.123,.023],[.561,.497,-1.072,.129],[0,.807,-.492,.292],
      [0,1.53,.008,.561,.463],[0,2.048,-.068,.529,.457],[0,2.62,.114,.27]],accent);
    for (const s of sides) {
      const k='limb'+s;
      if(fish) {
        plate('fin'+s,accent,[0,.234,.09],[[.308,1.678],[1.411,1.427],[.691,1.288],[.377,1.067]],s,.135);
      } else {
        curve(k+'hip',body,[[s*.332,1.352,-.041,.219],[s*.641,.834,.199,.232],[s*.581,.41,-.061,.123],[s*.635,.198,.235,.156]]);
        curve(k+'arm',body,[[s*.402,2.066,0,.183],[s*.668,1.795,.301,.119],[s*.718,1.868,.675,.128]]);
        for(let i=-1;i<=1;i++){
          twig(k+'claw'+i,bone,[s*.718+i*.063,1.851,.689],[s*.797+i*.127,1.565,.901],.062,.01);
          twig(k+'toe'+i,bone,[s*.651+i*.088,.202,.235],[s*.702+i*.168,.104,.574],.074,.015);
        }
      }
    }
    if (winged&&d!=='wings')wings(p);
    if (fish)plate('tail',tint,[0,0,-1.074],[[.393,.212],[.91,1.431],[1.478,1.77],[1.09,.82],[1.052,.174],[.674,.496]]);
  }
  if (d==='ribs'||boneHead)bones(p,[coil ? .254 : 0,1.723,coil ? -.093 : .044],1.133);
  if (d==='spines'||d==='armor')for(const s of sides)for(let i=0;i<5;i++){
    if (d==='armor')plate('scute'+s+i,steel,[0,2.196-i*.212,.429-i*.01],
      [[.003,0],[.471,.113],[.407,-.063],[.015,-.192]],s,.081);
    else twig('spike'+s+i,accent,[s*.334,2.133-i*.222,-.093],[s*.818,2.359-i*.222,-.313],.148,.012);
  }
  if(winged && d==='wings')for(const s of sides) {
    for(let i=0;i<2;i++)plume('veil'+s+i,[s*.323,2.197,-.211],[s*.819,1.907-i*.133,-.463],
      [s*(1.424-i*.165),1.606-i*.33,-.441],.125,dusk,accent);
  }
  if(d==='blades')for(const s of sides)plume('edge'+s,[s*.733,1.844,.682],[s*1.036,1.169,.709],[s*1.294,.383,.46],.088,steel,accent);
  const h=fish ? 2.386 : 2.639;
  portrait(p,[0,h,.236],1.269,'face-',hat,f);
  oval('snout',tint,[0,h-.121,.781],[fish ? .499 : .342,.183,.41],1);
  oval('mouth',ink,[0,h-.304,.759],[.323,.131,.359]);
  oval('chin',tint,[0,h-.418,.792],[.313,.088,.341]);
  for(let i=-3;i<=3;i++){
    const x=i*.088,z=1.147-.221*x*x*9;
    twig('tooth'+i,cream,[x,h-.204,z],[x,h-.354+(i%2)*.024,z-.011],.039,.005);
  }
  for(const s of sides) {
    bead('vent'+s,dusk,[s*.142,h-.029,1.093],.054);
    if(hat==='fins'||fish)for(let i=0;i<3;i++)plume('fan'+s+i,[s*.313,h,.143],
      [s*.692,h+.229-i*.177,-.002],[s*.957,h+.446-i*.278,-.136],.112,body,accent);
  }
}

function bird(p) {
  const { form,body,accent,twig,curve,plume,detail : d }=p;
  const bat=form==='bat';
  wings(p,!bat);
  curve('crop',body,[[0,1.043,-.324,.157],[0,1.594,0,.435,.392],[0,2.074,0,.492,.463],
    [0,2.443,.086,.217]],accent);
  portrait(p,[0,2.554,.219],1.011);
  if(!bat)twig('beak',gold,[0,2.503,.473],[0,2.337,.991],.135,.016);
  for(let i=-3;i<=3;i++)plume('tail'+i,[0,1.592,0],[i*.173,1.057,-.129],
    [i*.226,.14+Math.abs(i)*.14,-.692],.14,body,accent);
  for(const s of sides) {
    twig('tarsus'+s,bronze,[s*.231,1.712,0],[s*.297,1.143,.311],.114,.059);
    for(let j=-1;j<=1;j++)curve('talon'+s+j,d==='claws' ? bone : gold,[[s*.308,1.135,.322,.053],
      [s*.354+j*.083,1.063,.507,.039],[s*.378+j*.128,.916,.487,.009]]);
  }
  if(d==='fan')held(p,[.681,1.273,.57]);
}

// Monuments and vehicles have their own foundations, central volumes and upper decks.
function edifice(p) {
  const { form,body,accent,hat,block,twig,plate,ring,bead,plume }=p;
  if (form==='wheel') {
    const rider=p.detail==='rider';
    const y=rider ? .878 : 1.437,r=rider ? .671 : 1.182;
    ring('rim','body',[0,y,.05],r,[0,0,0],.16,dusk);
    ring('band','accent',[0,y,.19],r,[0,0,0],.048,accent);
    radial(12,(i,a)=>{
      const x=r*sin(a),v=r*cos(a);
      twig('axle'+i,body,[0,y,0],[x,y+v,0],.047);
      block('tread'+i,steel,[x*1.059,y+v*1.059,0],[.176,.251,.354],-a);
    });
    if(rider) {
      portrait(p,[0,2.493,-.138],1.159,'rider-',hat,'wight');
      bones(p,[0,1.924,-.179],1.023);
      twig('steer',steel,[-.721,1.453,.331],[.721,1.453,.331],.062);
      for(const s of sides)twig('arm'+s,bone,[s*.324,2.131,-.09],[s*.574,1.449,.313],.093);
    } else {
      portrait(p,[0,y,.257],1.714);
      if(p.detail==='carriage')block('roof',body,[0,2.69,-.173],[2.365,.17,.704]);
    }
    return;
  }
  if(form==='ship'){
    const sailing=p.detail==='sails';
    plate('hull',bronze,[0,.084,-.624],[[-1.427,1.307],[-.29,.945],[1.02,.909],[1.487,1.099],
      [1.133,.302],[-.532,.277],[-1.081,.65]],1,1.046);
    block('deck',body,[0,1.117,-.123],[2.345,.169,1.017]);
    for(let i=-2;i<=2;i++)bead('porthole'+i,accent,[i*.395,.782,.431],.116,'eye');
    if(sailing){
      block('mast',gold,[0,2.169,-.425],[.093,2.714,.101]);
      for(let i=0;i<2;i++) {
        const y=1.316+i*.955,w=1.102-i*.341;
        plate('sail'+i,body,[0,y,-.239],[[-w,.082],[-w+.198,.855],[w,.855],[w-.122,.042],[.37,.234],[.02,.071],[-.281,.201]],1,.085);
        block('boom'+i,bone,[0,y+.824,-.26],[2*w+.196,.114,.112]);
      }
      portrait(p,[0,1.773,-.024],.99,'figurehead-','skull','wight');
    } else {
      portrait(p,[-.513,2.312,-.056],1.172);
      twig('cloak',dusk,[-.518,1.166,0],[-.517,2.119,0],.433,.207);
      twig('paddle',bone,[-.85,2.728,.527],[1.194,.312,.539],.062);
      soul(p,'passenger',[.744,1.187,.124],1.619);
    }
    return;
  }
  if(form==='wall') {
    for(let i=0;i<7;i++) for(let j=-1;j<=1;j++)block('stone'+i+j,i%2 ? dusk : body,[j*.775+.126*(i%2),.316+i*.377,0],[.759,.356,.72]);
    portrait(p,[0,2.186,.331],1.143);
    return;
  }
  const gate=form==='portal';
  const width=gate ? 1.023 : .509;
  for(const s of sides) {
    const x=s*width;
    twig('column'+s,body,[x,.262,0],[x,2.667,0],.231,.172);
    for(let i=0;i<5;i++)twig('band'+s+i,bone,[x,.351+i*.498,0],[x,.486+i*.498,0],.256);
    block('base'+s,steel,[x,.219,0],[.706,.22,.812]);
    if(!gate)for(let i=0;i<3;i++) {
      const h=.703+i*.75;
      block('floor'+i+s,body,[s*.425,h,-.014],[.991,.211,1.039]);
      if(p.detail==='bells')bead('bell'+s+i,gold,[s*.911,h-.183,.382],.131);
      else portrait(p,[s*.545,h+.298,.157],.584,'skull'+s+i,'skull','wight');
    }
  }
  block('roof',body,[0,2.691,0],[gate ? 2.874 : 1.775,.254,.963]);
  block('lintel',accent,[0,2.537,0],[gate ? 2.516 : 1.951,.065,.816]);
  portrait(p,[0,2.729,.478],1.133);
  if (gate) {
    ring('gate','accent',[0,1.387,-.184],.821,[0,0,0],.064,accent);
    for(const s of sides)plume('stream'+s,[0,.418,-.18],[s*.412,1.456,-.232],[0,2.267,-.237],.424,dusk,body);
  }
}

// Non-humanoid objects and miniature scenes, grouped by their silhouette.
function curio(p) {
  const { form : f, body, accent, detail : d, hat, twig, block, ring, plate, curve, bead, oval, plume }=p;
  if(f==='bloom'||f==='pumpkin') {
    const pumpkin=f==='pumpkin';
    if(pumpkin){
      radial(9,(i,a)=>oval('lobe'+i,i%2 ? orange : body,[sin(a)*.658,1.514,.672*cos(a)],[.387,.895,.377],1));
      twig('stalk',leaf,[0,2.324,0],[.117,2.797,-.066],.116,.093);
      portrait(p,[0,1.678,.871],1.368);
      for(const s of sides)plume('leaf'+s,[0,2.424,-.033],[s*.563,2.731,.076],[s*.917,2.484,.062],.166,leaf,accent);
      for(const s of sides)for(let i=0;i<2;i++)curve('root'+s+i,leaf,[[s*.33,.91,0,.149],[s*.714,.339,.617-i*.821,.124],
        [s*1.127,.207,.836-i*1.163,.026]]);
    } else {
      curve('stem',leaf,[[.176,.187,-.131,.208],[-.298,1.074,.068,.151],[0,2.091,0,.191]]);
      radial(11,(i,a)=>plume('petal'+i,[0,2.076,0],[.791*sin(a),2.076+.79*cos(a),.226],
        [1.288*sin(a),2.076+1.278*cos(a),-.421],.253,i%2 ? body : leaf,accent));
      portrait(p,[0,2.143,.196],1.414);
    }
  } else if (f==='chest'||f==='tome'||f==='coffin'||f==='barrel') {
    if(f==='chest') {
      block('chest',bronze,[0,.686,-.03],[2.139,.983,1.424]);
      block('lid',body,[0,1.881,-.284],[2.184,.34,1.063]);
      for(const s of sides) {
        block('hinge'+s,gold,[s*.863,.688,.697],[.117,.969,.072]);
        twig('support'+s,bronze,[s*.893,1.041,-.566],[s*.893,1.792,-.561],.078);
      }
      for(let i=-4;i<=4;i++)twig('tooth'+i,cream,[i*.21,1.17,.614],[i*.21,1.509,.512],.091,.014);
      portrait(p,[0,1.734,.382],1.241);
    } else if(f==='barrel') {
      twig('body',bronze,[0,.251,0],[0,2.271,0],.746,.683);
      for (let i=0;i<4;i++)ring('hoop'+i,'accent',[0,.397+i*.552,0],.723,undefined,.067,steel);
      portrait(p,[0,2.399,.387],1.233);
    } else if(f==='coffin'){
      plate('sarcophagus',body,[0,.212,-.596],[[-.451,0],[-.879,2.247],[-.514,2.944],[.514,2.944],[.879,2.247],[.451,0]],1,.947);
      portrait(p,[0,2.184,.486],1.127);
      block('mouth',ink,[0,1.243,.376],[1.126,.713,.066]);
      for(let i=-3;i<=3;i++)for(const s of sides)twig('tooth'+i+s,bone,
        [i*.144,1.241+s*.319,.49],[i*.144,1.241+s*.104,.564],.062,.012);
    } else {
      for (const s of sides) {
        block('cover'+s,body,[s*.598,1.718,-.194],[1.174,1.949,.431],s*.167);
        block('parchment'+s,bone,[s*.591,1.731,.102],[1.047,1.764,.163],s*.167);
        for(let i=0;i<6;i++)block('verse'+s+i,ink,[s*.707,1.189+i*.185,.203],[.622,.057,.045],s*.167);
        ring('key'+s,'accent',[s*.938,.781,.12],.144,[0,0,0],.045,gold);
        block('stem'+s,gold,[s*.938,.421,.116],[.08,.484,.134]);
      }
      portrait(p,[0,1.98,.236],1.257);
    }
  } else if(f==='hands') {
    for(const s of sides){
      const x=s*.531,y=1.784+.217*s;
      curve('arm'+s,body,[[s*.283,.231,-.182,.271],[s*.713,.871,.09,.181],[x,y,.296,.118]]);
      oval('palm'+s,body,[x,y,.326],[.317,.395,.191]);
      for(let i=-2;i<=2;i++){
        const dx=s*.138*i,v=.834-.143*Math.abs(i);
        curve('digit'+s+i,body,[[x+dx*.81,y+.191,.317,.079],[x+dx*1.461,y+v,.404,.067],
          [x+dx*1.286,y+v-.082,.664,.017]],bone);
      }
    }
    if(d==='marker'){
      block('stone',steel,[0,.857,-.357],[1.085,1.446,.41]);
      portrait(p,[0,1.285,-.096],.99,'stone-','skull','wight');
    }else for(let i=0;i<2;i++)ring('ripple'+i,'accent',[0,.17+i*.127,0],.959+i*.351,undefined,.043,accent);
  } else if(f==='relic') {
    const n=d==='twins' ? 2 : 1;
    for(let i=0;i<n;i++) {
      const x=n===1 ? 0 : i-.5;
      block('hilt'+i,gold,[x,2.127,0],[1.029,.101,.171]);
      twig('hilt-wrap'+i,body,[x,2.089,0],[x,3.103,0],.081);
      for(const s of sides)plate('edge'+s+i,s===1 ? accent : steel,[x,.317,.042],[[0,0],[.121,.457],[.108,1.755],[0,1.854]],s,.107);
      portrait(p,[x,2.141,.149],.67,'gem'+i,hat,'wight');
    }
  } else if(f==='spider'){
    oval('thorax',body,[0,1.114,0],[.546,.577,1.036],2);
    for(const s of sides)for(let i=0;i<4;i++){
      const x=s*(.943+.135*i),z=(i-1.5)*.717;
      curve('leg'+i+s,dusk,[[s*.285,1.163,z*.55,.136],[x,1.576,z*.893,.135],[x+.047*s,.824,z,.077],[x*.946,.071,z,.014]],accent);
    }
    portrait(p,[0,1.498,.761],1.274);
  } else if(f==='leech') {
    curve('trunk',body,[[.419,.189,-.412,.087],[-.391,.482,-.269,.337],[-.616,1.616,-.152,.499],
      [0,2.161,.236,.444],[.035,2.171,.549,.681]]);
    oval('maw',ink,[0,2.146,.624],[.637,.622,.156],1);
    radial(14,(i,a)=>twig('tooth'+i,cream,[.588*sin(a),2.151+.588*cos(a),.744],[.311*sin(a),2.151+.311*cos(a),.916],.089,.008));
  } else if(f==='egg') {
    oval('shell',bone,[0,1.556,0],[.782,1.174,.768],2);
    for(const s of sides){
      oval('boot'+s,body,[s*.382,.274,.183],[.389,.194,.421]);
      for(let i=0;i<4;i++)block('split'+s+i,dusk,[s*.48,1.555+i*.147,.589],[.043,.217,.107],i%2 ? .601 : -.616);
    }
    portrait(p,[0,1.78,.671],1.142);
  } else {
    if(f==='skull') {
      portrait(p,[0,1.757,0],2.097);
    } else {
      if(f==='heart') {
        for(const s of sides)oval('valve'+s,body,[s*.241,1.97,.06],[.392,.631,.398]);
        bead('light',accent,[0,1.904,.421],.136,'eye');
      } else portrait(p,[0,1.982,.05],1.645);
      radial(10,(i,a)=>curve('tentacle'+i,i%2 ? dusk : body,[[.413*sin(a),1.914+.412*cos(a),-.037,.144],
        [.835*sin(a),1.83+.806*cos(a),.241,.116],[1.059*sin(a+.32),1.797+1.257*cos(a+.32),.091,.059],
        [1.377*sin(a+.499),1.633+1.508*cos(a+.499),-.316,.016]],accent));
    }
  }
}

const figures = {
  automaton : human, dancer : human, djinn : human, ghost : human, guard : human, jester : human,
  mummy : human, oni : human, oracle : human, phantom : human, plague : human, reaper : human,
  ronin : human, spirit : human, titan : human, vampire : human, wight : human,
  legion : crowd, twins : crowd, bat : bird, crow : bird,
  beast, camel : beast, dog : beast, fox : beast, horse : beast, jackal : beast, mammoth : beast,
  mole : beast, mouse : beast, pig : beast, sheep : beast, sphinx : beast, stag : beast, tiger : beast, wolf : beast,
  dragon : reptile, raptor : reptile, shark : reptile, wyrm : reptile,
  portal : edifice, ship : edifice, tower : edifice, wall : edifice, wheel : edifice,
  barrel : curio, bloom : curio, chest : curio, coffin : curio, egg : curio, hands : curio,
  heart : curio, leech : curio, mask : curio, pumpkin : curio, relic : curio, skull : curio, spider : curio, tome : curio
};

export const cryptBuilders = Object.fromEntries(cryptGroups.map(([group]) => [
  group, tools => {
    const [, form, hat, detail] = tools.anatomy.split('-');
    const block = (name, tint, pos, size, a = 0) => tools.box(name, 'body', pos, size, [0,0,a], tint);
    const p = { ...tools, form, hat, detail, block };
    figures[form](p);
    entourage(p);
  }
]));
