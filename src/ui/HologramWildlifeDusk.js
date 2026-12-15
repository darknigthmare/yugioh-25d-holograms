// Original sculptures built from the catalogue's Fairy motifs. All parts
// use the creature palette so the renderer can batch across an entire duo.
const { sin, cos, PI } = Math;
const sides = [-1, 1], flat = [0, 0, 0];
const cream = '#fff1d5', gold = '#f3bd54', ink = '#1b1838', white = '#edfcff';
const pale = '#ffdab9', scarlet = '#ff4967', aqua = '#78efff', jade = '#4daf77';
const rainbow = ['#e74968','#ffbe53','#fcf682','#62daa1','#47c2f7','#af8bea','#ffc3f5'];
function circle(n, fn) {
  for (let i = 0; i < n; i++) fn(i, i * PI * 2 / n);
}

// Local coordinates for mounts, paired figures, ornaments and handheld props.
// Prefixes bind every piece of a prop to the same arm as its grip.
function frame(tools, prefix, [x,y,z], scale = 1) {
  const at = ([u,v,w]) => [x + u*scale, y + v*scale, z + w*scale];
  const scaled = arr => arr.map(v => v*scale);
  return {
    ...tools,
    oval: (n,c,p,d,r=0,b) => tools.oval(prefix+n,c,at(p),scaled(d),r,b),
    bead: (n,c,p,r,b) => tools.bead(prefix+n,c,at(p),r*scale,b),
    twig: (n,c,a,b,r,t=r,m) => tools.twig(prefix+n,c,at(a),at(b),r*scale,t*scale,m),
    ring: (n,m,p,r,rot,t,c) => tools.ring(prefix+n,m,at(p),r*scale,rot,t*scale,c),
    plume: (n,a,b,c,r,base,tip,m) => tools.plume(prefix+n,at(a),at(b),at(c),r*scale,base,tip,m),
    curve: (n,c,rows,tip,axis,radial=8,m) => tools.curve(prefix+n,c,
      rows.map(row => [...at(row),...scaled(row.slice(3))]),tip,axis,radial,m),
    plate: (n,c,p,d,s=1,r=.046,m) => tools.plate(prefix+n,c,at(p),d.map(scaled),s,r*scale,m),
    box: (n,m,p,d,rot,c) => tools.box(prefix+n,m,at(p),scaled(d),rot,c)
  };
}

function star(p, id, at, r, count=5, tint=gold) {
  const outline = [];
  circle(count*2,(i,a) => {
    const t = r*(i%2 ? .445 : 1);
    outline.push([sin(a)*t,cos(a)*t]);
  });
  p.plate(id,tint,at,outline,1,.05);
}

function heart(p, id, at, r, c=scarlet) {
  const outline = [[0,-1],[-.93,.14],[-.92,.63],[-.63,.92],[-.24,.84],[0,.55],
    [.24,.84],[.63,.92],[.92,.63],[.93,.14]];
  p.plate(id,c,at,outline.map(([x,y]) => [x*r,y*r]),1,.079);
}

function blossom(p, id, [x,y,z], r, tint, n=6) {
  circle(n,(i,a) => p.plume(id+'-petal-'+i,[x,y,z],[x+.58*r*sin(a),y+.58*r*cos(a),z+.072],
    [x+r*sin(a),y+r*cos(a),z+.043],r*.281,tint,p.accent));
  p.bead(id+'-pollen',gold,[x,y,z+.065],r*.248);
}

function wings(p, y=2.27, size=1) {
  const { wings: style, body, accent } = p;
  if (style==='plain') return;
  const dark = ['bat','shade','raven','ink'].includes(style);
  const down = ['raven','thorn','palm','lace','bud'].includes(style);
  const round = ['glass','petal','bud','rose','leaf','jewel','owl','lace'].includes(style);
  const hard = ['arc','steel','ice','jewel','star'].includes(style);
  const wide = ['arc','fan','sun','quill','rainbow','dawn'].includes(style);
  const n = style==='rainbow' ? 7 : wide ? 6 : round ? 4 : 5;
  const ring = ['clock','coil','sun','lunar','eclipse'].includes(style);
  if (ring) {
    const r = 1.235*size;
    p.ring('orbital-disc','accent',[0,y,-.52],r,flat,.06,gold);
    circle(style==='clock' ? 12 : 8,(i,a) => {
      const at = [r*sin(a),y+r*cos(a),-.489];
      if (style==='sun') star(p,'ray-'+i,at,.224*size,4);
      else p.box('inlay-'+i,'eye',at,[.064,(i%3 ? .133 : .316)*size,.089],[0,0,-a],accent);
    });
    if (style==='clock') {
      p.twig('hour-hand',gold,[0,y,-.512],[-.697*size,y+.397*size,-.512],.045,.083);
      p.twig('minute-hand',gold,[0,y,-.512],[.574*size,y+.943*size,-.512],.032,.062);
    }
    if (style==='eclipse') p.twig('umbra',ink,[0,y,-.71],[0,y,-.58],r*.961);
    if (style==='coil') p.ring('inner-disc','glow',[0,y,-.55],r*.762,[.65,.43,0],.037,accent);
  }
  for (const s of sides) {
    const w = frame(p,'wing-'+s+'-',[0,y,-.23],size);
    const base = style==='split' ? s>0 ? white : ink : style==='flame' ? '#e5482e'
      : style==='leaf'||style==='palm' ? jade : dark ? ink : round || hard ? body : cream;
    const tip = style==='split' ? s>0 ? gold : accent : dark || style==='lace' ? body : accent;
    if (style==='hands') {
      for (let i=0;i<5;i++) {
        const a = i*.51-.97;
        const x = s*(.337+.909*cos(a)), h = 1.244*sin(a);
        w.curve('arm-'+i,body,[[s*.22,0,0,.093],[x*.817,h*.57,-.11,.108],[x,h,-.06,.078]],gold);
        w.oval('palm-'+i,gold,[x,h+.058,0],[.096,.128,.054]);
        for (let j=-1;j<=1;j++) w.box('finger-'+i+'-'+j,'accent',[x+j*.063,h+.18,0],
          [.038,j ? .116 : .166,.047],[0,0,-.219*j],cream);
      }
      continue;
    }
    if (style==='bat'||style==='thorn') {
      w.plate('skin',body,[0,0,-.064],[[.218,.066],[.837,.598],[1.447,.793],[1.173,.254],
        [1.277,-.171],[.891,-.097],[.983,-.685],[.705,-.474],[.538,-.796]],s,.058);
      for (const [i,[x,h]] of [[1.518,.902],[1.281,-.197],[.981,-.708],[.54,-.863]].entries()) {
        w.curve('rib-'+i,ink,[[.213*s,0,.012,.083],[s*.818,.563,.044,.065],[s*x,h,0,.016]],tip);
      }
      w.twig('hook',gold,[s*.828,.562,.061],[s*.92,.862,.068],.089,.009);
      if (style==='thorn') blossom(w,'briar',[s*.856,.47,.089],.245,scarlet,5);
      continue;
    }
    if (style==='ribbon'||style==='gale') {
      for (let i=0;i<3;i++) {
        const rise = style==='gale' ? 1-i*.566 : .458-i*.487;
        w.curve('ribbon-'+i,i===1 ? accent : body,[[s*.221,0,0,.091,.046],
          [s*.805,rise+.105,-.238,.15,.041],[s*1.431,rise-.077,-.186,.109,.036],
          [s*1.158,rise-.535,.062,.071,.029],[s*.913,rise-.351,.275,.015,.013]],white,[0,1,0]);
      }
      continue;
    }
    const span = wide ? 1.534 : down ? 1.276 : 1.455;
    const root = [s*.202,.014,.015];
    for (let i=0;i<n;i++) {
      const t = i/(n-1);
      const rise = (down ? .417 : ring ? .763 : style==='flame' ? 1.23 : 1.044)
        - t*(down ? 1.634 : ring ? 1.331 : wide ? 2.091 : 1.748);
      const x = s*(span-t*t*.663-(round ? .244 : .057)*(1-sin(t*PI)));
      const color = style==='rainbow' ? rainbow[i] : i%2 && hard ? accent : base;
      const bend = down ? -.312 : round ? .08 : style==='flame' ? -.153 : .196;
      const centre = [x*.718,rise*.691+bend,-.147+i*.026];
      const end = [x,rise,-.314+t*.212];
      if (hard) {
        const a = Math.atan2(rise,Math.abs(x)-.221);
        const b = .144*sin(a), d=.144*cos(a);
        w.plate('facet-'+i,color,[0,0,-.24+t*.179],[[.206,.011],[Math.abs(centre[0])-b,rise*.732+d],
          [Math.abs(x),rise],[Math.abs(centre[0])+b,rise*.732-d]],s,.093);
        w.twig('filament-'+i,white,root,[x*.897,rise*.887,-.154+t*.131],.03,.008,'eye');
      } else {
        w.plume('feather-'+i,root,centre,end,round ? .239 : .165,color,tip);
        if (style==='lace'||style==='glass'||style==='owl') {
          w.bead('eyelet-'+i,style==='owl' ? gold : white,[centre[0],centre[1],centre[2]+.05],.062,'eye');
        }
      }
      if (style==='star'||style==='lunar') star(w,'star-'+i,end,.117,4,cream);
    }
    if (style==='rose') blossom(w,'rosette',[s*.701,.021,.171],.345,scarlet,5);
    if (style==='cloud') for (let i=0;i<3;i++) {
      w.oval('puff-'+i,white,[s*(.614+i*.235),.301-i*.174,.067],[.249,.227,.196]);
    }
    if (style==='quill'||style==='dawn'||style==='raven') {
      for(let i=0;i<4;i++) w.plume('cover-'+i,root,[s*.682,.562-i*.253,.044],
        [s*(1.112-.114*i),.601-i*.365,.085],.119,base,i%2 ? tip : cream);
    }
  }
}

function gaze(p, x,y,z, r, sleepy=false) {
  for (const s of sides) {
    const id='eye-'+s;
    if (sleepy) {
      p.curve(id,ink,[[s*(x-r),y+.214*r,z,.015],[s*x,y-.423*r,z+.022,.02],
        [s*(x+r),y+.211*r,z,.012]],ink,[0,1,0],5);
    } else {
      p.oval(id,ink,[s*x,y,z],[r*.824,r*1.12,r*.462],0,'dark');
      p.oval(id+'-iris',p.accent,[s*x,y-r*.193,z+.301*r],[r*.59,r*.732,r*.235],0,'eye');
      p.oval(id+'-core',ink,[s*x,y,z+.497*r],[r*.297,r*.56,r*.18],0,'dark');
      p.bead(id+'-glint',white,[s*x-r*.21,y+r*.35,z+r*.589],r*.218,'eye');
    }
  }
}

function headdress(p) {
  const { cap, body, accent, oval, twig, plate, curve, plume, bead } = p;
  if (cap==='halo') {
    p.ring('halo','eye',[0,.486,-.017],.369,[1.34,0,0],.027,accent);
  } else if (cap==='crown'||cap==='helm'||cap==='thorn') {
    twig('circlet',gold,[0,.181,0],[0,.278,0],.367,.352);
    if(cap==='helm') {
      oval('helm',body,[0,.202,-.021],[.384,.31,.381]);
      plate('visor',gold,[0,.102,.336],[[0,-.137],[-.361,.062],[-.289,.139],[0,.022],[.289,.139],[.361,.062]]);
    } else {
      circle(cap==='crown' ? 7 : 11,(i,a) => {
        twig('coronet-'+i,cap==='thorn' ? ink : gold,[.307*sin(a),.249,.307*cos(a)],
          [.481*sin(a),.518+(i%2)*.173,.481*cos(a)],.099,.009);
      });
      bead('ruby',scarlet,[0,.266,.338],.079,'eye');
    }
  } else if (cap==='hat'||cap==='hood'||cap==='bell') {
    if (cap==='hat') {
      oval('brim',accent,[0,.244,0],[.597,.054,.563]);
      curve('hat',body,[[0,.259,0,.415],[.032,.52,0,.322],[.229,.765,-.09,.16],
        [.549,.614,-.124,.019]],accent);
      star(p,'star',[.556,.569,-.102],.129,4);
    } else if (cap==='hood') {
      curve('cowl',body,[[0,-.401,-.143,.513,.259],[0,.072,-.155,.456,.413],
        [0,.406,-.081,.365,.326],[0,.599,-.174,.026,.07]],accent);
      for(const s of sides) curve('edge-'+s,body,[[0,.364,.196,.081],[s*.33,.211,.189,.085],
        [s*.39,-.167,.134,.083],[s*.253,-.467,.214,.068]],accent);
    } else {
      twig('bell',gold,[0,.183,0],[0,.603,0],.489,.118);
      p.ring('loop','accent',[0,.711,0],.115,flat,.03,gold);
    }
  } else if(cap==='knot'||cap==='bow'||cap==='bells'||cap==='twin') {
    for (const s of sides) {
      if (cap==='knot') {
        bead('knot-'+s,body,[s*.299,.264,-.156],.189);
        twig('hairpin-'+s,gold,[s*.141,.21,0],[s*.63,.32,0],.017);
        bead('hair-gem-'+s,accent,[s*.617,.329,.008],.065);
      } else if (cap==='bow') {
        plate('bow-'+s,accent,[0,.373,-.102],[[0,.041],[.411,.243],[.371,.006],[.416,-.161],[0,-.044]],s,.136);
        bead('knot-'+s,gold,[s*.028,.361,.056],.082);
      } else {
        const bells=cap==='bells';
        curve('twin-'+s,body,[[s*.11,.232,0,.17],[s*.379,.508,-.086,.168],
          [s*.59,.274,-.161,.106],[s*.612,bells ? .01 : -.543,-.077,.039]],accent);
        if (bells) bead('bell-'+s,gold,[s*.612,.001,-.066],.112);
      }
    }
  } else if(cap==='flower'||cap==='rose'||cap==='leaf') {
    blossom(p,'rosette',[-.257,.231,.257],.261,cap==='rose' ? scarlet : cap==='leaf' ? jade : cream);
    plume('spray',[.192,.269,.031],[.357,.398,-.066],[.51,.664,-.133],.12,jade,accent);
  } else if(cap==='nurse') {
    p.box('hat','body',[0,.284,.066],[.601,.261,.367],flat,white);
    for(const s of sides) p.box('sigil-'+s,'accent',[0,.283,.262],[.194,.059,.02],[0,0,s>0 ? 0 : PI/2],scarlet);
  } else if(cap==='crest'||cap==='plume'||cap==='tuft') {
    const plumeTint = cap==='tuft' ? body : accent;
    for(let i=-1;i<=1;i++) plume('plume-'+i,[i*.065,.158,.162],
      [i*.144,.471,.105],[i*.263,.78-.154*Math.abs(i),cap==='plume' ? -.431 : -.106],.112,plumeTint,cream);
    if(cap==='crest') plate('diadem',gold,[0,.111,.322],[[0,-.06],[.167,.09],[0,.293],[-.167,.09]]);
  } else if(cap==='horn'||cap==='antler'||cap==='ram'||cap==='moon') {
    for(const s of sides) {
      if (cap==='ram') {
        curve('curl-'+s,gold,[[.205*s,.227,0,.161],[s*.464,.274,-.046,.148],[s*.631,.073,.014,.117],
          [.552*s,-.137,.142,.086],[s*.407,-.052,.211,.033],[s*.473,.032,.252,.016]],cream,[0,0,1]);
      } else {
        const moon=cap==='moon';
        curve('horn-'+s,moon ? gold : ink,[[s*.204,.203,0,.145],[s*(moon ? .571 : .415),.385,-.04,.114],
          [s*(moon ? .353 : .589),.768,-.152,.019]],accent);
        if (cap==='antler') for(let i=0;i<3;i++) {
          twig('branch-'+s+'-'+i,gold,[s*(.358+.085*i),.361+.134*i,-.087],
            [s*(.674+.073*i),.424+.187*i,-.112],.054,.011);
        }
      }
    }
    if(cap==='moon') star(p,'venus',[0,.555,.122],.196,4,cream);
  } else if(cap==='valk'||cap==='laurel'||cap==='sol') {
    for(const s of sides) {
      for(let i=0;i<3;i++) plume('leaf-'+s+'-'+i,[s*.241,.118,.176],[s*.418,.198+i*.119,.099],
        [s*(.812-i*.139),.263+i*.215,-.036],.101,cap==='laurel' ? jade : gold,cream);
    }
    if (cap==='sol') star(p,'sun',[0,.324,.145],.391,8);
  } else if(cap==='braid'||cap==='veil') {
    if (cap==='veil') curve('veil',body,[[0,.343,-.148,.206,.131],[0,.191,-.254,.408,.171],
      [-.013,-.541,-.338,.536,.177],[.281,-1.346,-.397,.686,.126]],accent);
    for(const s of sides) curve('strand-'+s,accent,[[s*.192,.24,-.166,.131],
      [s*.345,-.171,.113,.107],[s*.371,-.502,.08,.083],[s*.697,-.916,-.164,.014]],cream);
    if (cap==='braid') for (let i=0;i<6;i++) bead('bind-'+i,body,
      [-.339-.014*i+(i%2 ? .039 : 0),.036-i*.124,.136],.106-i*.006);
  } else if(cap==='band'||cap==='mask') {
    p.box('band','accent',[0,.17,.281],[.589,.087,.119],flat,accent);
    if(cap==='mask') for(const s of sides) plate('mask-'+s,body,[0,0,.342],
      [[.003,.077],[.401,.213],[.247,-.009],[.18,.045],[.051,.049],[.009,-.067]],s);
  } else if(cap==='eye'||cap==='iris') {
    oval('eye-gem',white,[0,.22,.307],[.163,.088,.053]);
    bead('pupil',ink,[0,.219,.363],.064,'dark');
  } else if(cap==='ear'||cap==='cat') {
    for(const s of sides) twig('ear-'+s,body,[s*.238,.159,.01],[s*.441,.65,-.054],.179,.013);
  } else if(cap==='skull') {
    for(const s of sides) p.box('tooth-'+s,'accent',[s*.061,-.258,.254],[.092,.097,.039],flat,cream);
    p.bead('nose',ink,[0,-.132,.307],.04);
  } else if(cap==='heart') heart(p,'heart',[0,.369,.107],.24);
  else if (cap==='gem'||cap==='diamond') {
    plate('gem',accent,[0,.231,.321],[[0,-.137],[.125,.04],[0,.224],[-.125,.04]]);
  }
}

function head(p) {
  const { group, cap, body, accent, stance }=p;
  const elder=group==='elder', doll=group==='doll', masked=['time','colossus','sentinel','visitor'].includes(group);
  const dark=group==='fallen'||group==='jester';
  const hair = elder ? white : dark ? ink : ['idol','princess','dancer'].includes(group) ? accent : body;
  const face = cap==='skull'||doll ? cream : masked ? ink : dark ? '#d5c5e9' : pale;
  p.oval('hair',hair,[0,.084,-.07],[.381,.366,.367],1);
  p.oval('face',face,[0,0,.052],[.328,.361,.299],1);
  if (masked) {
    for (const s of sides) {
      p.plate('mask-'+s,body,[0,0,.308],[[0,.249],[.38,.184],[.349,-.163],
        [.091,-.311],[.123,-.132],[.29,.04],[.083,.003],[0,-.154]],s,.07);
      p.box('visor-'+s,'eye',[s*.159,-.009,.371],[.148,.051,.062],[0,0,s*.28],accent);
    }
  } else {
    gaze(p,.132,-.018,.321,doll ? .087 : .061,stance==='stoop');
    if (!elder && cap!=='skull') p.curve('smile',dark ? ink : '#963e50',
      [[-.058,-.171,.298,.011],[0,-.193,.31,.013],[.058,-.171,.298,.011]],scarlet,[0,1,0],5);
    for (const s of sides) {
      p.plume('fringe-'+s,[s*.021,.401,.02],[s*.118,.239,.306],[s*.327,.025,.257],.106,hair,hair);
      p.twig('ear-'+s,face,[s*.292,-.019,.068],[s*.519,.106,.003],.082,.014);
    }
  }
  if (elder) {
    for(let i=-1;i<=1;i++)p.curve('beard-'+i,cream,[[.162*i,-.161,.217,.112],[.137*i,-.366,.349,.118],
      [.137*i,-.691+.093*Math.abs(i),.336,.019]],white);
  }
  headdress(p);
}

// Held objects share the same local unit across all heights and stances.
// X is centred in the palm, positive Z points toward the viewer.
function attribute(p) {
  const { item: k, body, accent, oval, twig, plate, plume, box, bead, curve, ring } = p;
  const origin = [0,0,0];
  const block=(n,c,at,d,roll=0)=>box(n,'body',at,d,[0,0,roll],c);
  const staff=(h=.298)=>twig('handle',gold,[0,-.249,0],[0,h,0],.035);
  const lens=(c,r=.343)=>{
    oval('lens',c,origin,[r,r,.123],1);
    ring('rim','accent',[0,0,.038],r,flat,.043,gold);
  };
  const gem=(c,a=.303,h=.417)=>{
    twig('gem-base',c,[0,-h,0],origin,.012,a);
    twig('gem-tip',accent,origin,[0,h,0],a,.012);
  };
  const notes=()=>{
    oval('dot',body,[-.132,-.133,.047],[.131,.107,.065]);
    twig('stem',gold,[-.043,-.147,.052],[-.043,.417,.052],.036);
    plume('flag',[-.048,.42,.067],[.154,.362,.053],[.256,.132,.016],.082,gold,accent);
  };
  switch(k) {
    case 'heart': case 'lovers':
      heart(p,'heart',origin,.342);
      heart(p,'inlay',[0,.033,.074],.192,cream);
      break;
    case 'scroll': case 'tablets': case 'book': case 'cards': {
      const pages=k==='book'||k==='tablets';
      if(k==='cards') {
        for(let i=-1;i<=1;i++) {
          block('card-'+i,body,[.159*i,.101,.075*i],[.21,.357,.045],-.426*i);
          star(p,'pip-'+i,[.159*i,.107,.075*i+.031],.088,4,accent);
        }
      } else {
        for (const s of sides) {
          if (pages) box('cover-'+s,'body',[s*.163,.114,0],[.339,.464,.073],[0,-s*.315,0],body);
          else twig('roll-'+s,gold,[.304*s,-.142,0],[.304*s,.369,0],.065);
          box('paper-'+s,'body',[s*.148,.114,.046],[.296,.402,.046],[0,pages ? -s*.315 : 0,0],cream);
          for(let i=0;i<4;i++) block('line-'+s+'-'+i,ink,[s*.156,.201-i*.058,.119],[.19,.012,.018]);
        }
      }
      break;
    }
    case 'note': notes();break;
    case 'bell':case 'chime':
      twig('bell',gold,[0,-.178,0],[0,.227,0],.306,.105);
      ring('loop','accent',[0,.271,0],.108,flat,.034,gold);
      bead('tongue',body,[0,-.199,0],.093);
      break;
    case 'harp':
      for(let i=0;i<5;i++) twig('string-'+i,cream,[-.199+i*.1,-.26,0],[-.199+i*.1,.38+i*.054,0],.011);
      curve('harp',gold,[[.232,.664,0,.047],[.316,.267,0,.067],[.207,-.28,0,.088],
        [-.26,-.24,0,.071],[-.262,.419,0,.054],[-.067,.451,0,.054],[.272,.621,0,.056]],accent,[0,0,1]);
      break;
    case 'guitar':
      oval('soundbox',body,[-.061,-.161,0],[.297,.251,.133]);
      oval('shoulder',accent,[-.061,.079,0],[.226,.191,.124]);
      bead('hole',ink,[-.069,-.079,.107],.09);
      block('neck',gold,[.052,.433,.074],[.109,.807,.089],-.221);
      block('peg',body,[.146,.881,.081],[.185,.213,.092],-.221);
      for(const s of sides) twig('string-'+s,white,[s*.024-.098,-.217,.136],[s*.024+.145,.901,.141],.01);
      break;
    case 'drum':
      twig('drum',body,[0,-.164,0],[0,.218,0],.335);
      for(const s of sides){
        ring('rim-'+s,'accent',[0,s*.178+.021,0],.334,undefined,.027,cream);
        twig('stick-'+s,gold,[s*.176,.168,0],[s*.326,.583,.082],.024);
        bead('stick-head-'+s,ink,[s*.32,.585,.083],.054);
      }
      break;
    case 'flute':
      twig('flute',gold,[-.384,.21,.145],[.376,-.171,.115],.067);
      for(let i=0;i<5;i++) bead('key-'+i,ink,[.078*i-.195,.111-.042*i,.191],.022);
      break;
    case 'baton':case 'brush':case 'sceptre':case 'torch':case 'mace':case 'key':
      twig('shaft',gold,[0,-.362,0],[.105,.591,0],.04,.051);
      if(k==='brush') curve('bristles',cream,[[.091,.508,0,.086],[.136,.751,0,.148],[.262,.96,0,.011]],accent);
      if(k==='baton') star(p,'spark',[.111,.606,0],.168,4,cream);
      if(k==='sceptre') {
        ring('sun-disc','accent',[.103,.632,0],.204,flat,.034,gold);
        gemTip(p,[.102,.637,0]);
      }
      if(k==='torch') flame(p,[.115,.576,0]);
      if(k==='mace') {
        bead('head',ink,[.106,.619,0],.227);
        star(p,'points',[.106,.619,0],.345,8,accent);
      }
      if(k==='key') {
        ring('loop','accent',[.103,.703,0],.176,flat,.048,gold);
        for(let i=0;i<2;i++) block('tooth-'+i,gold,[.089,-.2-i*.117,0],[.213,.051,.067]);
      }
      break;
    case 'sabre': case 'sword': case 'rapier': case 'lance':
      if(k==='lance') {
        twig('pole',gold,[0,-.789,0],[0,.779,0],.041);
        plate('nib',white,[0,.651,0],[[0,.682],[.136,.224],[0,0],[-.136,.224]],1,.075);
      } else {
        const w=k==='sword' ? .218 : k==='sabre' ? .126 : .064;
        staff(.179);
        block('guard',gold,[0,.161,0],[.538,.083,.144]);
        plate('edge',white,[0,.151,0],[[-w,0],[-w,.773],[0,1.13],[w,.773],[w,0]],1,.061);
        plate('spine',accent,[0,.153,.071],[[0,.104],[w,.008],[w,.771],[0,1.127]]);
        bead('hilt',body,[0,.148,.128],.093,'eye');
      }
      break;
    case 'hammer':
      staff(.426);
      block('head',body,[0,.439,0],[.592,.307,.269]);
      for(const s of sides) block('cap-'+s,gold,[s*.291,.44,0],[.069,.351,.294]);
      star(p,'rune',[0,.436,.152],.147,4);
      break;
    case 'vajra':
      staff(.45);
      for(const s of sides) for(const t of sides) curve('arch-'+s+'-'+t,gold,[[0,.196*s,0,.045],
        [t*.267,s*.397,0,.051],[0,s*.691,0,.016]],cream);
      bead('centre',accent,origin,.139);
      break;
    case 'caduceus': {
      twig('staff',gold,[0,-.553,0],[0,.716,0],.049);
      for (const s of sides) {
        curve('spiral-'+s,jade,[[0,-.379,0,.032],[s*.156,-.174,s*.063,.041],
          [-s*.132,.116,-s*.065,.051],[s*.169,.323,s*.101,.063],[s*.069,.444,0,.047]],accent);
        plume('wing-'+s,[0,.59,0],[s*.277,.664,0],[s*.527,.918,0],.126,cream,gold);
      }
      bead('orb',accent,[0,.726,0],.119);
      break;
    }
    case 'shield':
      plate('rim',gold,[0,0,.022],[[0,-.518],[-.351,-.13],[-.423,.276],[0,.423],[.423,.276],[.351,-.13]],1,.086);
      plate('face',body,[0,0,.113],[[0,-.407],[-.277,-.093],[-.344,.233],[0,.35],[.344,.233],[.277,-.093]]);
      star(p,'boss',[0,0,.17],.231,4,accent);
      break;
    case 'cross': case 'rune':
      block('vert',gold,[0,.053,.045],[.103,.819,.092]);
      block('horiz',gold,[0,.174,.051],[.486,.091,.086]);
      if(k==='rune') ring('rune','eye',[0,.176,.112],.204,flat,.024,accent);
      bead('jewel',body,[0,.181,.121],.083);
      break;
    case 'return':case 'chakra': case 'gear': case 'seal':
      ring('wheel','accent',origin,.334,flat,.046,gold);
      circle(k==='gear' ? 10 : 6,(i,a) => {
        if(k==='gear')block('tooth-'+i,body,[sin(a)*.378,cos(a)*.378,0],[.091,.098,.096],-a);
        else plume('spiral-'+i,[sin(a)*.315,cos(a)*.315,0],
          [sin(a+.232)*.246,cos(a+.232)*.246,.044],
          [sin(a+.63)*.083,cos(a+.63)*.083,.008],.067,body,accent);
      });
      if(k==='seal') star(p,'seal',origin,.172,6,cream);
      if(k==='return') plate('arrow',accent,[-.349,0,0],[[0,-.124],[-.114,.104],[.131,.172]]);
      break;
    case 'scales':
      staff(.47);
      block('beam',gold,[0,.47,0],[.768,.048,.062]);
      for(const s of sides) {
        for(const t of sides) twig('wire-'+s+'-'+t,gold,[s*.286,.469,0],[s*.286+t*.139,.016,0],.014);
        twig('plate-'+s,accent,[s*.286,-.048,0],[s*.286,.018,0],.056,.159);
      }
      break;
    case 'gate':case 'mirror':case 'eye':case 'lens':case 'dial':case 'eclipse':
      lens(k==='eclipse' ? ink : k==='mirror' ? aqua : cream);
      if (k==='dial') {
        circle(12,(i,a)=>block('tick-'+i,ink,[.261*sin(a),.261*cos(a),.12],[.022,.073,.047],-a));
        twig('hour',body,[0,0,.144],[.139,.097,.141],.028);
        twig('minute',ink,[0,0,.15],[-.123,.184,.147],.016);
      } else if(k==='eye') {
        bead('pupil',ink,[0,0,.13],.113);
        bead('glint',white,[-.026,.055,.223],.021,'eye');
      } else if(k==='mirror') {
        block('glint',white,[-.1,.097,.128],[.034,.231,.022],-.68);
        twig('handle',gold,[0,-.57,0],[0,-.296,0],.04);
      } else ring('light','eye',[0,0,.066],.396,flat,.016,accent);
      break;
    case 'planet':
      oval('planet',body,origin,[.297,.297,.297],1);
      ring('equator','accent',origin,.468,[1.047,.333,.48],.029,gold);
      bead('moon',white,[.243,.245,.214],.079);
      break;
    case 'crystal':case 'gem':case 'prism':case 'diamond':
      gem(k==='crystal' ? white : body);
      if(k==='prism') for(const s of sides) plume('beam-'+s,[s*.089,.051,.149],[s*.172,.264,.2],
        [s*.356,.459,.067],.062,s>0 ? scarlet : aqua,cream,'eye');
      break;
    case 'bloom':case 'lotus':case 'blossom':case 'leaf':case 'maple':case 'sprout':case 'thorn':case 'wheat':
      twig('stem',jade,[0,-.228,0],[0,.331,0],.026);
      for(const s of sides) plume('leaf-'+s,[0,-.079,0],[s*.175,.008,.064],[s*.282,.139,-.094],.078,jade,accent);
      if(k==='leaf'||k==='sprout') plume('top',[0,.133,0],[.051,.365,.015],[.116,.644,0],.132,jade,accent);
      else if(k==='maple') star(p,'leaf',[0,.341,0],.31,7,'#f05930');
      else if(k==='wheat'||k==='thorn') for(let i=0;i<6;i++) twig('spike-'+i,k==='wheat' ? gold : ink,[0,.098*i,0],
        [i%2 ? .105 : -.105,.116+.098*i,0],.067,.012);
      else blossom(p,'flower',[0,.327,.038],.29,k==='lotus' ? white : scarlet,k==='bloom' ? 6 : 5);
      break;
    case 'bolt':
      plate('bolt',accent,origin,[[-.202,.383],[.212,.618],[.054,.154],[.261,.269],[-.203,-.401],[-.081,.068],[-.282,.009]],1,.08,'eye');
      break;
    case 'sun':case 'star':case 'snow':
      star(p,'star',origin,.393,k==='sun' ? 9 : k==='snow' ? 6 : 5,k==='snow' ? white : gold);
      star(p,'inner',[0,0,.055],.197,4,accent);
      break;
    case 'moon':case 'crescent':
      curve('moon',gold,[[.224,-.353,0,.011],[-.209,-.242,0,.107],[-.324,.054,0,.136],
        [-.131,.302,0,.091],[.261,.358,0,.011]],cream,[0,0,1]);
      star(p,'spark',[.064,.036,.088],.145,4,white);
      break;
    case 'chalice':case 'vial':case 'lamp':case 'paddle':
      staff(.188);
      if(k==='vial') {
        oval('bottle',aqua,[0,.162,0],[.193,.201,.173]);
        twig('lip',gold,[0,.263,0],[0,.453,0],.092);
      } else if(k==='lamp') {
        oval('light',accent,[0,.179,0],[.159,.242,.159],0,'eye');
        for(const s of sides) twig('frame-'+s,gold,[s*.169,0,0],[s*.169,.391,0],.022);
        twig('hood',gold,[0,.362,0],[0,.533,0],.242,.017);
      } else if(k==='paddle') oval('paddle',cream,[0,.455,0],[.19,.322,.082]);
      else {
        twig('cup',gold,[0,.068,0],[0,.363,0],.047,.24);
        twig('rim',accent,[0,.367,0],[0,.386,0],.22);
        twig('base',gold,[0,-.264,0],[0,-.206,0],.152,.062);
      }
      break;
    case 'dice':case 'cube':case 'glyph':case 'omega':
      block('cube',k==='dice' ? cream : body,origin,[.437,.437,.437],k==='cube' ? .781 : 0);
      if(k==='dice') for(let i=-1;i<=1;i++) bead('pip-'+i,ink,[.141*i,.141*i,.221],.039);
      else if(k==='omega') ring('glyph','eye',[0,0,.259],.176,flat,.04,accent);
      else star(p,'seal',[0,0,.224],.185,4,accent);
      break;
    case 'ember':case 'flame': flame(p,origin);break;
    case 'mask':
      oval('mask',cream,origin,[.272,.341,.094]);
      for(const s of sides) oval('eye-'+s,ink,[s*.119,.042,.092],[.047,.066,.021]);
      curve('smile',ink,[[-.152,-.117,.066,.012],[0,-.186,.093,.026],[.144,-.106,.071,.012]],ink,[0,1,0]);
      break;
    case 'cake':case 'mushroom':
      twig('trunk',cream,[0,-.027,0],[0,.239,0],k==='cake' ? .291 : .115);
      oval('top',k==='cake' ? gold : scarlet,[0,.241,0],[.322,.119,.322]);
      bead('cherry',k==='cake' ? scarlet : cream,[0,.392,0],.084);
      break;
    case 'rain':case 'cloud':case 'smoke':
      for(let i=-1;i<=1;i++) bead('cloud-'+i,k==='smoke' ? ink : white,[i*.165,.251-Math.abs(i)*.065,.038],.179);
      if(k==='rain') for(let i=-1;i<=1;i++) twig('rain-'+i,aqua,[i*.161,-.196,.042],[i*.161,.054,.043],.046,.008,'eye');
      break;
    case 'chain':
      for (let i=0;i<5;i++) ring('link-'+i,'accent',[.121*sin(i),.29-i*.233,0],.151,[0,i%2 ? 1.18 : 0,0],.037,gold);
      break;
    case 'shoe':case 'pillow':case 'tray':case 'cradle':
      oval('base',cream,origin,[.462,.118,.268]);
      if(k==='shoe') block('heel',aqua,[-.261,-.107,0],[.084,.237,.135]);
      if(k==='pillow') star(p,'quilt',[0,0,.271],.094,4,accent);
      if(k==='tray') twig('cup',gold,[0,.087,0],[0,.339,0],.093,.156);
      if(k==='cradle') plume('arc',[-.47,.051,0],[0,.444,0],[.47,.051,0],.103,body,accent);
      break;
    case 'dove':case 'bear':
      oval('body',cream,[0,.101,0],[.192,.205,.158]);
      bead('head',cream,[0,.323,.048],.156);
      for(const s of sides) {
        if(k==='bear')bead('ear-'+s,body,[s*.119,.467,.041],.068);
        else plume('feather-'+s,[s*.083,.104,0],[s*.229,.226,0],[s*.434,.419,-.06],.097,white,accent);
        bead('eye-'+s,ink,[s*.065,.352,.177],.029);
      }
      if(k==='dove')twig('beak',gold,[0,.292,.15],[0,.249,.353],.062,.012);
      break;
    case 'thread':case 'curtain':case 'fan':case 'pennant':case 'pom':
      if(k==='pennant') {
        twig('post',gold,[0,-.409,0],[0,.746,0],.026);
        plate('pennant',accent,[0,.462,0],[[0,-.115],[.369,.033],[0,.23]]);
      } else if(k==='thread'||k==='curtain') {
        block('rod',gold,[0,.401,0],[.589,.049,.063]);
        for(let i=-2;i<=2;i++) twig('thread-'+i,accent,[i*.107,.401,0],[i*.117,-.47,0],k==='thread' ? .016 : .069);
      } else {
        circle(k==='pom' ? 11 : 7,(i,a)=>{
          const b=k==='fan' ? (i-3)*.356 : a;
          plume('ray-'+i,origin,[.222*sin(b),.222*cos(b),.024],[.422*sin(b),.422*cos(b),0],.089,gold,accent);
        });
      }
      break;
    case 'antenna':
      staff(.48);bead('ball',accent,[0,.497,0],.108,'eye');
      break;
    case 'ball':case 'pearl':case 'sphere':
      oval('sphere',k==='ball' ? '#f48431' : white,origin,[.259,.259,.259],1);
      if(k==='ball') ring('stripe','body',origin,.26,[.414,.337,.332],.016,ink);
      if(k==='sphere') ring('orbit','accent',origin,.379,[.666,.671,0],.032,accent);
      break;
    default: throw new Error('Unknown Fairy attribute '+k);
  }
}
function gemTip(p,at) {
  p.plate('facet',p.accent,at,[[0,.16],[.101,0],[0,-.16],[-.101,0]],1,.058,'eye');
}
function flame(p,[x,y,z]) {
  for(let i=-1;i<=1;i++) p.plume('fire-'+i,[x,y,z],[x+i*.094,y+.179,z],
    [x+i*.196+.064,y+.596-.192*Math.abs(i),z],.102,scarlet,gold,'eye');
}

// The figure's support leg determines its balance. The other leg may
// stretch or fold, independently of the angle of its sleeves.
const poses = {
  // right and left wrist (lateral distance, height, depth), hips and step
  open:      [[1.012,2.248,.32],[1.042,2.226,.291],0,.413,.068],
  lift:      [[.747,2.822,.459],[.647,1.653,.269],.078,.345,.168],
  challenge: [[.706,2.154,.842],[.784,1.729,-.133],-.089,.512,.287],
  rest:      [[.527,1.658,.349],[.437,1.612,.319],0,.193,.037],
  guard:     [[.391,2.044,.709],[.756,1.774,.276],-.054,.47,.252],
  sweep:     [[.862,1.885,.58],[.964,2.412,.091],-.132,.497,-.326],
  skip:      [[.679,2.348,.506],[.816,2.622,.112],.127,.326,.224],
  march:     [[.675,1.812,.399],[.563,2.115,.513],.094,.332,.407],
  spin:      [[.869,2.394,.418],[.779,2.851,.031],-.111,.441,-.259],
  spring:    [[.792,2.704,.325],[.982,2.057,.096],.107,.463,.152],
  stoop:     [[.492,1.636,.566],[.341,1.779,.558],-.074,.274,.136],
  preach:    [[.716,2.302,.542],[.447,2.922,.421],.012,.276,.126],
  welcome:   [[.631,2.019,.631],[.724,2.171,.544],.036,.219,.089],
  hover:     [[.771,1.851,.331],[.738,1.813,.342],0,.273,.076],
  dash:      [[.871,2.438,.46],[.977,2.136,-.308],-.149,.559,.388],
  crouch:    [[.751,1.786,.616],[.858,1.86,.454],-.099,.607,.268]
};

function sleeves(p, broad, sprite, scale=1) {
  const { group, item, stance, body, accent }=p;
  const [a,b] = poses[stance];
  const r = sprite ? .123 : broad ? .158 : .111;
  for(const s of sides) {
    const right=s>0;
    const cuff=right ? a : b;
    const [x,y,z]=cuff;
    const pos=[s*x,y,z];
    const elbow=[s*(.448+x*.273),y*.518+1.034-.17*Math.max(0,y-2.1),z*.311];
    const shoulder=[s*(broad ? .414 : .327),2.326,.007];
    const wrist=pos.map((v,i)=>v*.822+elbow[i]*.178);
    const id=right ? 'staff-' : 'sleeve-';
    p.curve(id+'arm',body,[[...shoulder,r*.933],[...elbow,r*.812],[...wrist,r*.684]],accent,[0,0,1]);
    const flared=['dancer','sage','queen','elder','painter','jester','conductor'].includes(group);
    p.twig(id+'cuff',flared ? body : accent,elbow,wrist,r*.819,flared ? r*1.913 : r*1.117);
    p.twig(id+'brace',gold,wrist,pos,flared ? r*1.912 : r*1.071,.082);
    p.oval(id+'mitt',broad ? cream : pale,pos,[r*.836,r*1.042,r*.971]);
    p.bead(id+'thumb',broad ? cream : pale,[s*(x-.063),y+.033,z+.044],r*.52);
    if (broad) {
      p.oval(id+'pauldron',accent,shoulder,[.238,.187,.224]);
      p.plate(id+'shoulder',body,[s*.289,2.346,.168],[[0,-.137],[.237,-.187],[.497,.257],[.096,.066]],s,.082);
    } else if (['diva','princess','doll','idol'].includes(group)) {
      p.oval(id+'puff',accent,shoulder,[.169,.173,.188]);
    }
    const twin = item==='pom'||item==='chakra';
    if((right||twin)&&item!=='shell'&&item!=='needle'&&item!=='gate'&&item!=='breeze'&&item!=='waltz'&&item!=='lovers'&&group!=='glider'){
      const size=Math.min(scale,(1.521-x)/.569);
      attribute(frame(p,id+'prop-',[pos[0],y+.026,z+.131],size));
    }
  }
}

function dancerLegs(p, stance, hip, spacing, stride, heavy) {
  const { group, body, accent }=p;
  for (const s of sides) {
    const bent = (s<0&&(stance==='skip'||stance==='spring'||stance==='dash'))
      || (s>0&&stance==='spin');
    const up = bent ? .552 : stance==='hover' ? .223 : 0;
    const knee = [s*(spacing*.617+.071),.95+.241*up,s*stride*.721+.172];
    const ankle = [s*spacing+hip,.263+up,bent ? -.464 : s*stride];
    const root = [hip+s*.182,1.589,0];
    const r=heavy ? .165 : group==='sprite' ? .136 : .118;
    const leg = 'leg-'+s+'-';
    p.curve(leg+'tights',heavy ? ink : cream,[[...root,r*1.116],[...knee,r*.891],[...ankle,r*.642]],accent);
    p.twig(leg+'boot',body,knee,ankle,r*1.071,r*.689);
    p.oval(leg+'shoe',body,[ankle[0],ankle[1]-.041,ankle[2]+.094],[r*.991,.117,.211]);
    if (heavy) {
      p.oval(leg+'knee',accent,knee,[r*1.13,r*1.119,r*1.173]);
      p.plate(leg+'greave',gold,[knee[0],knee[1],knee[2]+r],[[.002,.19],[.102,.031],[.003,-.214],[-.102,.031]]);
    } else p.bead(leg+'clasp',gold,[ankle[0],ankle[1]+.017,ankle[2]+.247],.054);
  }
}

function costume(p, hip, broad, width) {
  const { group, body, accent, stance, curve, plate, twig } = p;
  const waist = broad ? .317 : .214;
  const turn = stance==='spin'||stance==='skip'||stance==='sweep';
  const robe = ['queen','elder','sage','diva','fallen','seraph','arcana'].includes(group);
  curve('tunic',body,[[hip,1.432,0,waist*1.211,.239],[hip*.49,1.781,0,waist,.214],
    [0,2.107,.037,width,.29],[0,2.337,0,width*.939,.193],[0,2.416,0,.129,.118]],accent);
  twig('neck',pale,[0,2.315,0],[0,2.672,.038],.119,.127);
  for(const s of sides) {
    plate('lapel-'+s,body,[0,2.207,.269],[[.027,.081],[width+.021,.231],[.226,-.111],[.028,-.344]],s,.046);
    twig('collar-'+s,gold,[s*.31,2.357,.245],[s*.026,2.213,.335],.021,.036);
  }
  gemTip(frame(p,'chest-',[0,2.131,.336],.783),[0,0,0]);
  p.oval('belt',gold,[hip*.63,1.71,0],[waist*1.211,.087,.272]);
  if(robe||['princess','doll','idol','dancer','jester','painter','conductor'].includes(group)) {
    const r = group==='princess' ? .789 : group==='doll' ? .615 : robe ? .673 : .563;
    const hem = group==='diva' ? .513 : robe ? .222 : group==='princess' ? .857 : 1.097;
    const dx = turn ? -.19 : stance==='stoop' ? .173 : .037;
    curve('mantle',body,[[hip*.619,1.695,0,waist,.222],[hip,1.503,-.012,waist*1.31,.297],
      [hip+dx*.611,(1.409+hem)/2,-.085,r*.797,r*.576],
      [hip+dx,hem,-.119,r,r*.693]],body,[1,0,0],14);
    const petals=group==='idol'||group==='dancer'||group==='princess';
    circle(10,(i,a)=>{
      const x=sin(a),z=cos(a);
      const asym=turn ? x*(robe ? .119 : .266) : petals ? .092*cos(5*a) : 0;
      const base=[hip+waist*x,1.615,.243*z];
      const end=[hip+dx+x*(r+.11),hem+asym-.041,-.111+z*(r*.693+.173)];
      p.plume('pleat-'+i,base,[hip+dx*.511+x*r*.716,(1.615+hem)*.5,-.038+z*r*.601],
        end,petals ? .241 : .169,i%2 ? body : accent,i%2 ? gold : cream);
    });
  } else if (broad) {
    for (const s of sides) {
      plate('hip-'+s,body,[hip,1.667,.174],[[.029,-.069],[.342,.105],[.587,-.364],[.22,-.529]],s,.102);
      plate('trim-'+s,accent,[hip,1.679,.281],[[.237,-.218],[.42,-.281],[.229,-.487]],s,.038);
    }
  }
}

function actor(p, mounted=false) {
  const { stance, group, body, accent }=p;
  const broad=['time','arcana','colossus','seraph','sentinel','knight','fallen','elder','rider'].includes(group);
  const sprite=['sprite','doll','visitor'].includes(group);
  const [, , hip, spacing, stride] = poses[stance];
  if(!mounted) wings(p,2.254);
  if (!mounted) {
    if (!['elder','sage','fallen','queen','arcana','seraph'].includes(group)) {
      dancerLegs(p,stance,hip,spacing,stride,broad);
    }
  } else for (const s of sides) {
    p.curve('thigh-'+s,ink,[[s*.16,1.531,0,.149],[s*.437,1.146,.153,.114],
      [s*.514,.702,-.032,.098]],accent);
    p.oval('stirrup-'+s,gold,[s*.53,.674,.042],[.158,.164,.189]);
  }
  costume(p,hip,broad,broad ? .457 : sprite ? .298 : .343);
  if(group==='time' || group==='arcana'||group==='colossus') {
    const y=2.014;
    p.oval('breastplate',ink,[0,y,.224],[.468,.513,.224]);
    p.ring('dial-rim','accent',[0,y,.387],.39,flat,.067,gold);
    circle(group==='time' ? 12 : 6,(i,a)=>p.box('marker-'+i,'eye',[sin(a)*.32,y+cos(a)*.32,.44],
      [.027,.088,.04],[0,0,-a],accent));
    if(group==='time') {
      const angles={gale:.462,cloud:1.413,flame:2.099,sun:3.471,leaf:4.213,eclipse:5.295};
      const a=angles[p.wings];
      p.twig('needle',cream,[0,y,.483],[.304*sin(a),y+.304*cos(a),.483],.041,.011);
      p.twig('second',gold,[0,y,.496],[-.222*cos(a),y+.222*sin(a),.496],.032,.021);
      p.bead('pin',accent,[0,y,.507],.061,'eye');
      if(p.item==='gate')p.ring('gate','glow',[0,y,.479],.537,flat,.037,accent);
    } else star(p,'badge',[0,y,.457],.214,group==='arcana' ? 6 : 4,body);
  }
  const scale = sprite ? 1.311 : broad ? .948 : 1.021;
  head(frame(p,'head-',[stance==='spin' ? .071 : 0,2.73+(scale-1)*.277,stance==='stoop' ? .201 : .044],scale));
  sleeves(p,broad,sprite);
  if(group==='painter'&&p.item!=='brush') {
    const [, [x,y,z]] = poses[stance];
    attribute({...frame(p,'palette-',[-x,y,z+.105],.742),item:'brush'});
  }
  if(group==='sprite'&&p.item==='shell') {
    p.oval('shell',cream,[0,1.319,.164],[.674,.781,.598],1);
    for(let i=-2;i<=2;i++) p.twig('shell-tip-'+i,cream,[.214*i,1.735,.612],
      [.24*i,2.011-.083*Math.abs(i),.547],.165,.013);
  }
  if(group==='glider') {
    for (const s of sides) p.plate('plane-'+s,cream,[0,.201,-.526],[[0,0],[1.494,-.047],[.452,.104],[.128,.471]],s,.987);
    p.curve('nose',body,[[0,.331,.412,.111,.138],[0,.323,.811,.166,.145],[0,.222,1.451,.024,.056]],cream);
    for(const s of sides) p.plume('wake-'+s,[s*.32,.184,-.237],[s*.443,.301,-.858],[s*.558,.356,-1.479],.077,accent,white,'glow');
  }
  if(group==='jester'&&p.cap==='mask') {
    const [, [x,y,z]]=poses[stance];
    p.bead('joker',gold,[-x,y+.142,z],.121);
  }
}

// The paired studies face the same horizon. Their inner arms meet in the
// centre, with wings attached behind the corresponding outer shoulder.
function twins(p) {
  const { item, body, accent } = p;
  for(const s of sides) {
    const x=s*.496, y=s*(item==='waltz' ? .209 : .096);
    const a = { ...frame(p,'pair-'+s+'-',[x,.427+y,0],.713),
      body: s===1 ? body : item==='breeze' ? aqua : accent, accent: s===1 ? accent : cream,
      cap: s===1 ? p.cap : item==='breeze' ? 'plume' : 'bow', group: 'dancer' };
    a.curve('robe',a.body,[[0,.529,0,.516,.357],[0,1.213,0,.311,.246],
      [0,1.621,0,.183,.168],[0,2.037,0,.281,.218],[0,2.29,0,.131,.152]],a.accent);
    for(const t of sides) {
      const f=t===s;
      const end=f ? [t*.842,item==='waltz' ? 2.631 : 1.524,.188] : [t*.68,1.933-y/.713,.284];
      a.curve('arm-'+t,a.body,[[t*.21,2.11,0,.129],[t*.442,1.818,.079,.084],
        [...end,.131]],a.accent);
      a.bead('hand-'+t,pale,end,.115);
      a.curve('leg-'+t,cream,[[t*.173,.802,0,.102],[t*.223,.34,.039,.076],
        [t*.318,.041,t===s ? -.271 : .168,.067]],a.body);
    }
    head(frame(a,'head-',[0,2.544,.046],1.123));
    for(let i=0;i<4;i++) p.plume('wing-'+s+'-quill-'+i,[x,1.891+y,-.127],
      [s*1.216,2.446+y-i*.27,-.367],[s*1.524,2.89+y-.549*i,-.273],.139,a.body,a.accent);
    if (item==='orchid') blossom(a,'orchid',[0,1.031,.303],.412,a.accent,5);
    if (item==='breeze') {
      if(s===1)star(a,'sol',[s*.832,1.321,.387],.413,8);
      else a.curve('gust',white,[[-.788,1.557,.367,.077],[-1.141,1.346,.137,.107],
        [-.836,.821,.401,.059],[-.326,.605,.352,.017]],aqua);
    }
  }
  if(item==='lovers') heart(p,'bond',[0,2.002,.341],.229);
  else star(p,'spark',[0,1.859,.416],.136,4,cream);
}

function familiar(p) {
  const { stance, body, accent, item }=p;
  const rear = stance==='rear'||stance==='dance', low=stance==='crouch';
  const h=rear ? 2.414 : low ? 1.585 : 2.092;
  wings(p,h-.328);
  p.curve('flank',body,[[0,.659,-.117,.417,.489],[0,.961,-.233,.539,.551],
    [0,h-.411,.05,.356,.433],[0,h-.095,.201,.351,.387]],accent);
  for(const s of sides) {
    const up=s===1&&stance==='dance';
    const x=s*(up ? .719 : .491),y=up ? .627 : .36;
    p.oval('haunch-'+s,body,[s*.407,.703,-.212],[.332,.453,.396],1);
    p.oval('hind-'+s,accent,[x,y,-.027],[.237,.21,.379]);
    const wrist=[s*(rear ? .693 : .31),rear ? 1.474+s*.118 : .368,rear ? .711 : .51];
    p.curve('fore-'+s,body,[[s*.274,h-.42,.215,.207],
      [s*.366,h-.771,.411,.159],[...wrist,.119]],accent);
    p.oval('paw-'+s,cream,wrist,[.174,.195,.225]);
    for(let i=-1;i<=1;i++)p.bead('toe-'+s+'-'+i,accent,[wrist[0]+i*.088,wrist[1]-.049,wrist[2]+.173],.053);
    const w=stance==='dance' ? 1.087 : .816;
    p.plume('ear-'+s,[s*.314,h+.204,.196],[s*.506,h+.649,.105],[s*w,h+1.111,.036],.236,body,accent);
    p.plume('ear-'+s+'-lining',[s*.307,h+.254,.263],[s*.49,h+.642,.155],[s*w*.904,h+.972,.117],.136,cream,scarlet);
  }
  p.oval('head',body,[0,h,.258],[.647,.551,.529],2);
  p.oval('snout',cream,[0,h-.19,.68],[.286,.149,.156]);
  gaze(p,.238,h+.037,.747,.116);
  p.bead('nose',ink,[0,h-.117,.823],.053);
  for (const s of sides) for(let i=0;i<2;i++)p.twig('whisker-'+s+'-'+i,cream,[s*.176,h-.171,.759],
    [s*(.649+.138*i),h-.26+.291*i,.829],.016,.007);
  headdress(frame(p,'crest-',[0,h+.142,.641],.745));
  p.curve('tail',body,[[0,.746,-.335,.18],[-.572,.73,-.822,.21],[-1.161,1.013,-.765,.175],
    [-1.299,rear ? 2.023 : 1.687,-.255,.169],[-1.067,rear ? 2.241 : 1.802,.049,.023]],accent);
  if(item==='heart')heart(p,'heart',[0,h-.654,.49],.181);
  if(item==='crystal')gemTip(p,[0,h-.659,.473]);
  if(item==='shadow')for (const s of sides)p.plume('smoke-'+s,[s*.167,.593,-.366],[s*.779,.882,-.671],
    [s*1.249,1.224,-.56],.133,ink,accent,'glow');
}

function plush(p) {
  const { cap, item, stance, body, accent, oval, bead, plume }=p;
  const y=stance==='float' ? 1.862 : stance==='rear' ? 1.976 : stance==='sit' ? 1.316 : 1.603;
  wings(p,y+.185);
  if(cap==='cube') {
    p.box('cube','body',[0,y,0],[1.229,1.217,1.113],[0,0,.081],body);
    p.ring('halo','eye',[0,y+1.012,0],.437,[1.264,0,0],.044,accent);
  } else if(item==='cream') {
    oval('filling',cream,[0,y+.011,0],[.874,.557,.721],2);
    for(const s of sides) oval('meringue-'+s,body,[0,y+s*.512,0],[.997,.371,.857],2);
  } else {
    oval('silhouette',body,[0,y,0],[.791,.776,.682],2);
    if(item==='fog'||item==='mitt'||cap==='ram'||cap==='lion') {
      circle(cap==='lion' ? 14 : 11,(i,a) => {
        if(cap==='lion'||item==='mitt') plume('fur-'+i,[sin(a)*.552,y+.49*cos(a),.085],
          [sin(a)*.831,y+.859*cos(a),-.024],
          [sin(a)*(i%2 ? .957 : 1.161),y+cos(a)*(i%2 ? 1.094 : .968),-.06],.203,body,accent);
        else oval('curl-'+i,i%2 ? cream : accent,[.708*sin(a),y+.679*cos(a),-.044],[.297,.308,.351]);
      });
    }
    if(cap==='owl'||cap==='bear')for(const s of sides) {
      if (cap==='bear') bead('ear-'+s,body,[s*.525,y+.589,-.05],.278);
      else plume('ear-'+s,[s*.277,y+.447,.13],[s*.58,y+.74,.084],[s*.781,y+.959,.008],.171,body,accent);
    }
    headdress(frame(p,'crown-',[0,y+.465,.189],cap==='helm' ? 1.691 : 1.13));
  }
  const front=cap==='cube' ? .567 : item==='cream' ? .697 : .643;
  if (cap==='owl')for(const s of sides) oval('socket-'+s,cream,[s*.258,y+.065,.575],[.309,.328,.141]);
  gaze(p,.251,y+.052,cap==='owl' ? .724 : front,cap==='owl' ? .209 : .143);
  if(cap==='owl')p.twig('beak',gold,[0,y-.073,.684],[0,y-.293,.876],.121,.019);
  else p.curve('mouth',ink,[[-.131,y-.17,front-.039,.016],[0,y-.227,front+.034,.024],
    [.131,y-.17,front-.039,.016]],ink,[0,1,0]);
  for (const s of sides) {
    const q=[s*.438,y-.659,.311];
    oval('paw-'+s,accent,q,[.249,.239,.322]);
    if (item==='mitt')for(let i=-1;i<=1;i++)p.twig('nail-'+s+'-'+i,cream,
      [s*.461+i*.136,y-.657,.524],[s*.477+i*.124,y-.722,.776],.068,.018);
    if (item==='stitch')for(let i=0;i<4;i++) {
      const a=.58+i*.441;
      p.box('seam-'+s+'-'+i,'dark',[s*.548*sin(a),y+.592*cos(a),.537],[.122,.034,.04],[0,0,.53],ink);
    }
  }
  if (item==='gem')gemTip(p,[0,y+.411,.623]);
  if (item==='shadow')p.ring('shadow','glow',[0,y,-.016],1.086,[1.047,.616,.071],.073,accent);
}

function relic(p) {
  const { body, accent, item }=p;
  const blade=['sabre','sword','rapier'].includes(item);
  const y=blade ? 1.044 : 1.657;
  wings(p,1.79);
  p.ring('aureole','accent',[0,1.678,-.094],1.069,flat,.053,gold);
  p.ring('inner-light','glow',[0,1.678,-.094],.984,flat,.013,accent);
  const n=p.stance==='float' ? 8 : 6;
  circle(n,(i,a)=>{
    const x=sin(a),h=cos(a);
    p.plate('facet-'+i,body,[1.082*x,1.678+1.081*h,.044],
      [[0,-.121],[.081,.044],[0,.185],[-.081,.046]],1,.076);
    p.bead('pin-'+i,accent,[1.084*x,1.678+1.081*h,.122],.051,'eye');
  });
  if(item==='throne') {
    for(const s of sides) {
      p.box('throne-'+s,'body',[s*.448,1.688,.264],[.133,1.51,.142],flat,gold);
      p.box('armrest-'+s,'accent',[s*.383,1.36,.496],[.258,.274,.518],flat,accent);
    }
    p.box('back','body',[0,1.761,.144],[.815,1.171,.196],flat,body);
    p.box('seat','body',[0,1.231,.379],[.819,.227,.721],flat,scarlet);
    star(p,'star',[0,1.947,.239],.226,5);
  } else {
    const size=blade ? 1.636 : item==='chain'||item==='caduceus' ? 1.764 : item==='hammer' ? 2.011 : 2.225;
    attribute(frame(p,'relic-',[0,item==='scales' ? 1.287 : y,.209],size));
  }
  if(p.cap==='lock') {
    p.box('lock','body',[0,2.541,.434],[.606,.451,.344],flat,gold);
    p.ring('handle','accent',[0,2.822,.434],.207,flat,.069,cream);
    p.bead('keyhole',ink,[0,2.557,.614],.093);
  } else headdress(frame(p,'crest-',[0,2.816,0],.879));
}

function steed(p) {
  const { body, accent, stance, group }=p;
  const mounted=group==='rider', rear=stance==='rear';
  const coat=mounted ? ['raven','steel'].includes(p.wings) ? ink : cream : body;
  const h=rear ? 1.817 : 1.163;
  const x=mounted ? -.548 : -.306;
  wings(p,1.849);
  p.curve('horse-ribs',coat,[[.327,1.192,-.844,.312,.361],[.161,1.219,-.41,.477,.43],
    [0,1.265,.083,.423,.412],[x*.481,h+.096,.403,.373,.413]],coat);
  p.curve('mane',body,[[x*.388,h+.267,.284,.22],[x*.611,h+.879,.337,.237],
    [x,h+1.083,.58,.164]],accent);
  p.curve('horse-neck',coat,[[x*.453,h+.118,.366,.344,.284],[x*.835,h+.579,.564,.304,.251],
    [x,h+.831,.717,.214,.216]],coat);
  p.curve('horse-head',coat,[[x,h+.813,.541,.221,.207],[x,h+.899,.884,.233,.222],
    [x-.061,h+.649,1.242,.17,.158],[x-.098,h+.59,1.349,.126]],coat);
  for(const s of sides) {
    p.twig('ear-'+s,coat,[x+s*.115,h+.994,.719],[x+s*.209,h+1.292,.643],.097,.017);
    p.bead('eye-'+s,ink,[x+s*.172,h+.939,1.049],.064);
    p.bead('glint-'+s,white,[x+s*.194,h+.951,1.091],.022,'eye');
    p.bead('nostril-'+s,ink,[x-.084+.079*s,h+.63,1.424],.026);
    const f=s===1, lifted=rear||stance==='gallop'&&f||stance==='march'&&!f;
    const knee=[x*.46+s*.236,lifted ? h-.167 : .791,lifted ? .929 : .531+s*.199];
    const toe=[x*.45+s*.307,lifted ? h-.491 : .217,lifted ? .574 : .581+s*.296];
    p.curve('foreleg-'+s,coat,[[x*.42+s*.239,h+.106,.388,.162],
      [...knee,.128],[...toe,.073]],coat);
    p.twig('fore-hoof-'+s,ink,toe,[toe[0],toe[1]-.106,toe[2]+.062],.108,.134);
    const hind=[.276+s*.278,.197,-.688-s*.246];
    p.curve('rearleg-'+s,coat,[[.243+s*.212,1.171,-.684,.219],[.271+s*.287,.783,-.433,.163],
      [.312+s*.282,.481,-.849,.104],[...hind,.081]],coat);
    p.twig('rear-hoof-'+s,ink,hind,[hind[0],.088,hind[2]+.061],.105,.126);
    p.twig('bridle-'+s,gold,[x-.062+s*.122,h+.667,1.241],[x+s*.184,h+.927,.73],.023);
    if(!mounted)for(let i=0;i<4;i++)p.plume('mane-'+s+'-'+i,[x,h+.926-i*.166,.506],
      [x+s*.375,h+1.017-i*.195,.326],[x+s*.626,h+.93-i*.237,.089],.141,accent,gold);
  }
  p.curve('tail',body,[[.347,1.329,-.816,.113],[.584,1.432,-1.028,.212],
    [.992,.94,-1.264,.141],[1.282,.764,-1.091,.023]],accent);
  if(mounted) actor(frame(p,'rider-',[.115,.522,-.315],.735),true);
  else {
    headdress(frame(p,'crest-',[x,h+.894,.926],.782));
    if(p.item==='engine') p.ring('wheel','accent',[0,1.517,.682],.485,flat,.062,accent);
  }
}

function wyrm(p) {
  const { body, accent, curve, plume, twig }=p;
  const h=p.stance==='rear' ? 2.773 : 2.204;
  wings(p,2.17);
  curve('coil',body,[[-1.342,.36,-.479,.029],[-.698,.433,.293,.152],[.496,.48,.578,.292],
    [.809,.772,-.272,.349],[.13,1.182,-.402,.397],[-.265,1.786,.011,.346],[0,h,.531,.276]],accent);
  curve('skull',body,[[0,h,.378,.339],[0,h+.157,.682,.396],[0,h,1.081,.264],[0,h-.033,1.307,.193]],body);
  curve('jaw-lower',accent,[[0,h-.079,.607,.268,.116],[0,h-.29,.9,.222,.091],[0,h-.385,1.302,.144,.068]],cream);
  for(const s of sides) {
    p.bead('eye-'+s,scarlet,[s*.294,h+.186,.942],.08,'eye');
    curve('horn-'+s,gold,[[s*.23,h+.228,.636,.139],[s*.491,h+.604,.524,.09],
      [s*.787,h+.847,.048,.021]],cream);
    for(let i=0;i<4;i++) twig('tooth-'+s+'-'+i,cream,[s*.186,h-.093,.916+.093*i],
      [s*.157,h-.343+.023*i,.971+.094*i],.057,.009);
    for(let i=0;i<5;i++)plume('ridge-'+s+'-'+i,[0,1.104+i*.266,-.346+i*.144],
      [s*.272,1.251+i*.239,-.583+i*.138],[s*.396,1.337+i*.276,-.815+i*.136],.176,body,accent);
  }
  headdress(frame(p,'brow-',[0,h+.26,.738],.767));
  if(p.item==='engine')p.ring('engine','accent',[0,1.625,.198],.331,flat,.058,gold);
  else attribute(frame(p,'eclipse-',[-.284,1.543,.311]));
}

function scorpion(p) {
  const { body, accent, curve, oval, twig } = p;
  oval('hull',body,[0,1.071,0],[.672,.472,.862],2);
  curve('tail',body,[[0,1.047,-.522,.286],[.342,1.341,-.927,.307],[.497,2.173,-.886,.242],
    [.254,2.845,-.29,.207],[-.146,2.884,.31,.111]],accent);
  for (const [i,[x,y,z]] of [[0,1.056,-.521],[.33,1.334,-.91],[.47,1.935,-.93],[.461,2.342,-.8],[.251,2.776,-.313]].entries()){
    p.bead('joint-'+i,accent,[x,y,z],.328-i*.014);
  }
  curve('stinger',ink,[[-.092,2.933,.194,.122],[-.289,2.781,.519,.16],[-.309,2.398,.776,.018]],scarlet);
  for(const s of sides){
    for(let i=0;i<4;i++) {
      const z=.428-i*.324;
      curve('leg-'+s+'-'+i,body,[[s*.412,1.02,z,.123],[s*1.056,.873,z*1.451,.107],
        [s*1.364,.184,z*1.742,.017]],accent);
    }
    curve('arm-'+s,body,[[s*.391,1.143,.43,.177],[s*1.073,1.316,.561,.162],[s*1.007,1.427,.991,.177]],accent);
    for (const t of sides) curve('claw-'+s+'-'+t,body,[[s*1.007,1.34,.907,.171],
      [s*(1.054+.263*t),1.571,1.151,.148],[s*(.964+.052*t),1.863,1.479,.017]],accent);
    for(let i=0;i<3;i++) twig('fang-'+s+'-'+i,cream,[s*(.153+.162*i),1.024,.709],
      [s*(.091+.162*i),.766,1.014],.084,.011);
  }
  gaze(p,.256,1.264,.723,.096);
  headdress(frame(p,'crest-',[0,1.291,.276],.778));
}

const classes = {
  arcana:actor, colossus:actor, conductor:actor, dancer:actor, diva:actor,
  doll:actor, elder:actor, fallen:actor, glider:actor, idol:actor, jester:actor,
  knight:actor, painter:actor, princess:actor, queen:actor, sage:actor,
  sentinel:actor, seraph:actor, sprite:actor, time:actor, visitor:actor,
  rider:steed, familiar, plush, relic, scorpion, steed, twins, wyrm
};

export const duskBuilders = Object.fromEntries(Object.entries(classes).map(([group, build])=>[
  'dusk12-'+group, tools => {
    const [, , wings, cap, item, stance] = tools.anatomy.split('-');
    build({...tools, group, wings, cap, item, stance});
  }
]));
