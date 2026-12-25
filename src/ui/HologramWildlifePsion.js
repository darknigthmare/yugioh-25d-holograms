// Psychic figures. The plan names come from PsionProfiles. Volumes are
// in the same local coordinates as the articulated duel and gallery rigs.
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const front = [0, 0, 0], up = [0, 1, 0];
const ink = '#1a1a34', slate = '#465079', gold = '#ffc353', ivory = '#f9e7c9';
const blush = '#efb189', snow = '#f2fcff', cyan = '#5cf4ff', scarlet = '#f34545';
const leaf = '#7acb6d', ember = '#f57539';
const around = (count, fn, phase = 0) => {
  for (let i = 0; i < count; i++) fn(phase + i * 2 * PI / count, i);
};
const mix = (a, b, t) => a.map((v,i) => v + (b[i] - v) * t);

function facet(p, key, [x,y,z], r, tint = p.accent, points = 4) {
  const face = [];
  around(points, a => face.push([sin(a)*r, cos(a)*r*1.17]));
  p.plate(key+'-seat', ink, [x,y,z], face, 1, .038);
  p.plate(key+'-stone', tint, [x,y,z+.037], face.map(([u,v]) => [u*.79,v*.79]), 1, .03, 'eye');
  p.plate(key+'-flash', snow, [x,y,z+.067], [[0,0],[0,r*.76],[-r*.52,r*.11]], 1, .009);
}

function bloom(p, k, [x,y,z], r, n, tint = p.body) {
  around(n, (a,i) => p.plume(k+i,[x,y,z],[x+sin(a)*r*.59,y+cos(a)*r*.59,z+.099],
    [x+sin(a)*r,y+cos(a)*r,z-.06],r*1.6/n,tint,p.accent));
  p.bead(k+'-pollen',gold,[x,y,z+.057],r*.29,'eye');
}

function clock(p, key, x,y,z,r) {
  p.oval(key+'-face',ivory,[x,y,z],[r,r,.057]);
  p.ring(key+'-rim','accent',[x,y,z+.022],r,front,.049,gold);
  around(12,(a,i)=>p.box(key+'-tick-'+i,'body',[x+sin(a)*r*.8,y+cos(a)*r*.8,z+.054],
    [.027,i%3?.073:.119,.022],[0,0,-a],ink));
  p.twig(key+'-hour',ink,[x,y,z+.069],[x+r*.384,y+r*.387,z+.08],.026,.013);
  p.twig(key+'-minute',scarlet,[x,y,z+.085],[x-r*.64,y+r*.37,z+.09],.018,.011);
  p.bead(key+'-pivot',p.accent,[x,y,z+.093],.047);
}

function wings(p, kind, root = 2.15) {
  const { body, accent, plume, curve, plate } = p;
  const web = kind==='moth', sail = kind==='shadow', vanes = kind==='rails';
  for(const s of sides) {
    const k='wing-'+s+'-';
    curve(k+'bone',ink,[[s*.22,root,-.17,.119],[s*.722,root+.22,-.417,.143],
      [s*1.19,root+.72,-.597,.078],[s*1.47,root+1.03,-.6,.012]],accent,up);
    if (sail) plate(k+'membrane',body,[s*.25,root,-.603],
      [[.016,0],[.51,.159],[1.21,1.061],[1.056,.064],[1.21,-.71],
        [.86,-.477],[.595,-.901],[.45,-.57],[.082,-.78]],s);
    const n=web ? 2 : vanes ? 3 : 6;
    around(n,(_,i)=>{
      const t=i/(n-1);
      const base=[s*(.54+.16*(1-t)),root+.18-.35*t,-.359];
      const edge=[s*(1.452-.46*t*t),root+.994-1.963*t,-.727-.286*t];
      const mid=[s*(1.027-.404*t*t),root+.511-.99*t,-.425];
      plume(k+i,base,mid,edge,sail?.056:web?.348:vanes?.135:.167,
        sail?slate:body,i%2?accent:ivory);
      if(web) {
        p.oval(k+'spot-'+i,ink,mid,[.177,.223,.13],0);
        p.bead(k+'iris-'+i,accent,[mid[0],mid[1],mid[2]+.089],.115,'eye');
      }
      if(vanes) p.twig(k+'vein-'+i,accent,base,edge,.047,.023,'eye');
    });
  }
}

// A tapered jaw, separate brow line and eyelids keep the face legible
// even at the small thumbnail camera size.
function portrait(p, form, y, z, suited) {
  const { body, accent, oval, curve, twig, plume, ring, plate } = p;
  const skin = suited ? slate : blush;
  const hair = form==='wave'?accent:form==='bob'?body:form==='quill'?gold:ink;
  curve('face',skin,[[0,y-.357,z+.065,.086,.095],[0,y-.259,z+.066,.208,.21],
    [0,y-.08,z,.285,.31],[0,y+.143,z-.024,.304,.315],[0,y+.313,z-.015,.2,.22]],skin,[1,0,0],14);
  oval('hair-back',hair,[0,y+.112,z-.118],[.339,.323,.305]);
  if (form==='visor'||form==='eye'||form==='mask'||form==='fox') {
    plate('mask-base',ink,[0,y,z+.281],[[-.335,.132],[0,.074],[.335,.132],[.256,-.123],[0,-.158],[-.256,-.123]]);
    if(form==='eye')facet(p,'optic',[0,y,z+.343],.162,accent,6);
    else for(const s of sides) plate('visor-'+s,accent,[0,y,z+.342],
      [[.017,.014],[.299,.093],[.213,-.063],[.042,-.087]],s,.031,'eye');
    if(form==='mask'||form==='fox') {
      for(const s of sides) {
        plate('cheek-'+s,ivory,[0,y,z+.345],[[.016,-.061],[.25,-.069],[.318,.019],[.258,-.161],[.012,-.323]],s);
        twig('mask-line-'+s,scarlet,[s*.187,y-.125,z+.399],[s*.096,y-.222,z+.399],.018);
      }
    }
  } else {
    for(const s of sides) {
      oval('sclera-'+s,snow,[s*.121,y-.042,z+.288],[.077,.061,.034],0);
      oval('pupil-'+s,ink,[s*.12,y-.042,z+.313],[.042,.058,.02],0);
      p.bead('glint-'+s,snow,[s*.105,y-.017,z+.334],.014,'eye');
      twig('brow-'+s,hair,[s*.06,y+.044,z+.3],[s*.202,y+.07,z+.248],.023,.012);
    }
    curve('lip',ink,[[-.07,y-.193,z+.301,.009],[0,y-.208,z+.312,.012],[.066,y-.195,z+.3,.01]],ink,up,6);
    for(let i=-2;i<=2;i++) {
      const x=i*.101;
      plume('fringe-'+i,[x+.04,y+.306,z+.026],[x,y+.212,z+.22],[x-.067,y+.049+.036*cos(3*i),z+.312],.09,hair,hair);
    }
  }
  for(const s of sides) {
    const long = ['wave','bob','ribbon','flower','feather','hat','halo'].includes(form);
    const dy = form==='wave'?1.325:form==='bob'?.376:form==='ribbon'?.856:.676;
    if (long) curve('lock-'+s,hair,[[s*.21,y+.256,z,.098],[s*.323,y-.072,z,.139],
      [s*.317,y-dy*.78,z-.082,.123],[s*(form==='wave'?.725:.445),y-dy,z-.287,.021]],body);
    if(form==='feather'||form==='ribbon') {
      for(let i=0;i<3;i++) plume('temple-'+s+i,[s*.25,y+.113,z],[s*(.487-.065*i),y+.232+i*.105,z-.1],
        [s*(.791-.133*i),y+.321+i*.204,z-.224],.086,body,form==='ribbon'?accent:ivory);
      p.bead('knot-'+s,gold,[s*.314,y+.176,z+.079],.097);
    }
    if (form==='cat'||form==='fox') {
      plate('ears-'+s,body,[s*.126,y+.164,z],[[0,0],[.245,.426],[.213,-.066]],s,.108);
      plate('ear-lining-'+s,accent,[s*.126,y+.164,z+.106],[[.063,.042],[.202,.28],[.17,.008]],s);
    }
    if (form==='horn')curve('horn-'+s,body,[[s*.197,y+.134,z,.156],
      [s*.48,y+.247,z-.079,.114],[s*.597,y+.62,z+.071,.016]],gold);
    if(form==='ribbon') {
      plume('curl-'+s,[s*.305,y+.191,z+.043],[s*.667,y-.146,z-.369],
        [s*.854,y-1.317,z-.531],.171,body,accent);
    }
    if(form==='spiral'||form==='spider') {
      const rows=[];
      for(let i=0;i<17;i++) {
        const a=i*.556,r=.039+i*.014;
        rows.push([s*(.396+sin(a)*r),y+.182+cos(a)*r,z-.103+i*.012,.039]);
      }
      curve('coil-'+s,accent,rows,body,[0,0,1],6);
    }
  }
  if(form==='quill'||form==='diamond'||form==='crown') {
    const spikes=form==='quill'?3:form==='diamond'?1:2;
    for(let i=-spikes;i<=spikes;i++) {
      const t=i/spikes;
      plume('crest-'+i,[i*.055,y+.143,z+.096],[t*.349,y+.365,z+.082],
        [t*.608,y+.782-.47*t*t,z-(form==='quill'?.467:.057)],.102,form==='crown'?gold:body,accent);
    }
    facet(p,'brow-gem',[0,y+.256,z+.271],.098,accent);
  }
  if(form==='visor') {
    oval('helmet-dome',body,[0,y+.197,z-.071],[.349,.209,.352],1);
    for(const s of sides) {
      twig('ear-pad-'+s,ink,[s*.238,y,z],[s*.363,y,z],.129,.131);
      p.bead('receiver-'+s,accent,[s*.381,y,z],.061,'eye');
    }
  }
  if(form==='mask'||form==='fox') {
    twig('mask-brow',gold,[0,y+.197,z+.318],[0,y+.355,z+.419],.066,.014);
    p.bead('mask-stone',accent,[0,y+.114,z+.349],.061,'eye');
  }
  if(form==='flower') bloom(p,'hair-flower',[-.309,y+.23,z+.195],.24,7);
  if(form==='hood') {
    ring('hood-cowl','body',[0,y,z+.112],.371,front,.089,body);
    curve('hood',body,[[0,y,z-.064,.395,.27],[0,y+.38,z-.139,.325,.263],[-.16,y+.55,z-.19,.104],
      [-.316,y+.478,z-.245,.01]],accent);
  }
  if(form==='halo') ring('halo','eye',[0,y+.511,z-.103],.431,[1.257,.163,.136],.039,accent);
  if(form==='hat'||form==='cap') {
    const hat=form==='hat';
    oval('brim',body,[0,y+.218,z+(hat?0:.187)],[hat?.593:.37,.05,hat?.592:.384]);
    if(hat)curve('hat',body,[[0,y+.212,z,.343],[0,y+.487,z,.258],[.119,y+.709,z-.103,.141],
      [.386,y+.736,z-.172,.025]],accent);
    else oval('cap',body,[0,y+.317,z-.04],[.37,.169,.329]);
    ring('hat-band','accent',[0,y+.307,z],.317,undefined,.036,gold);
  }
}

// Two curved strands share a centre line. The crossbars join corresponding
// samples rather than an approximate cylinder around the figure.
function helix(p, x, y, z, r, h, k='helix-') {
  const points=i=>{
    const a=i*.485;
    return [x+r*sin(a),y+h*i/24,z+r*cos(a)];
  };
  for (const s of sides) {
    const paths=[];
    for(let i=0;i<=24;i++) {
      const [u,v,w]=points(i);
      paths.push([x+s*(u-x),v,z+s*(w-z),.041]);
      if(s===1 && i%3===0)p.twig(k+'bond-'+i,ivory,[u,v,w],[2*x-u,v,2*z-w],.022);
    }
    p.curve(k+s,p.body,paths,p.accent,[1,0,0],5);
  }
}

function radiance(p, kind) {
  const {body,accent,curve,ring,plate,twig,plume,box,bead}=p;
  if(['wing','rails','moth','shadow'].includes(kind)) return wings(p,kind);
  if(kind==='stars'||kind==='gems'||kind==='sparks'||kind==='debris') {
    const gems=kind==='gems', count=gems?5:kind==='sparks'?11:7;
    around(count,(a,i)=>{
      const at=[1.251*sin(a),1.967+1.282*cos(a),-.13+.339*sin(3*a)];
      if(kind==='debris') box('matter-'+i,'body',at,[.206,.296,.2],[.611*i,.421*i,.31*i],i%2?accent:slate);
      else facet(p,'star-'+i,at,gems?.169:kind==='sparks'?.071:.118,i%2?accent:gold,gems?6:4);
    });
  } else if(kind==='storm') {
    for(const s of sides)plate('forked-light-'+s,accent,[s*.89,1.912,-.48],
      [[-.12,1.357],[.635,.309],[.249,.402],[.624,-.862],[.123,-.075],[.238,-.249]],s,.049,'eye');
  } else if(kind==='wave'||kind==='wind'||kind==='dream'||kind==='vortex'||kind==='rings'||kind==='orbit') {
    const floating=kind==='dream'||kind==='rings'||kind==='orbit';
    const n=floating?2:kind==='vortex'?4:3;
    for(let i=0;i<n;i++) {
      const h=.65+i*.498;
      if(floating)ring('orbit-'+i,i?'accent':'eye',[0,1.804,0],1.286-.18*i,
        [kind==='orbit'?.358:1.36,i?.706:-.755,.552],.034,i?gold:accent);
      else {
        const rows=[];
        for(let j=0;j<15;j++) {
          const a=(kind==='wave'?-.797:-2.548)+.289*j+i*1.191;
          const r=kind==='vortex'?.915+i*.159:1.246;
          rows.push([r*sin(a),h-.419+j*.072+.098*sin(3*a),r*cos(a),.012+.048*sin(j*.208)]);
        }
        curve('current-'+i,body,rows,accent,up,6);
      }
    }
    if(kind==='dream') around(5,(a,i)=>bead('sleep-'+i,ivory,[1.21*sin(a),1.87+1.256*cos(a),-.387],.099));
    if(kind==='orbit')clock(p,'back-watch',-.726,2.536,-.537,.666);
  } else if(kind==='helix') {
    helix(p,-1.087,.57,-.243,.26,2.328);
  } else if(kind==='clock') {
    clock(p,'back-watch',-.587,2.301,-.693,.836);
    twig('pendulum',gold,[-.795,1.55,-.713],[-1.152,.566,-.713],.04);
    facet(p,'weight',[-1.152,.553,-.721],.172,gold,6);
  } else if(kind==='portal') {
    ring('gate','eye',[0,1.868,-.631],1.347,front,.073,accent);
    around(12,(a,i)=>box('gate-brick-'+i,'body',[1.344*sin(a),1.868+1.344*cos(a),-.635],
      [.442,.204,.257],[0,0,-a],i%3?body:ivory));
  } else if(kind==='chains'||kind==='chain') {
    for(const s of sides) for(let i=0;i<(kind==='chain'?4:5);i++){
      const angle=i%2?1.148:0;
      ring('bond-'+s+'-'+i,'accent',[s*(.65+i*.154),.395+i*.353,-.36],.179,[0,angle,0],.037,i%2?gold:slate);
    }
  } else if(kind==='web') {
    around(8,(a,i)=>{
      const pt=(t,b)=>[1.409*t*sin(b),1.98+1.406*t*cos(b),-.74];
      twig('web-radius-'+i,ivory,[0,1.98,-.74],pt(1,a),.016);
      for (const t of [.537,.926])twig('web-chord-'+i+'-'+t,accent,pt(t,a),pt(t,a+PI*.25),.019);
    });
  } else if(kind==='ribbons'||kind==='cape'||kind==='straw') {
    for(const s of sides) {
      const n=kind==='straw'?7:3;
      for(let i=0;i<n;i++)plume('wing-'+s+'-streamer-'+i,[s*.237,2.245,-.302],
        [s*(.656+i*.084),1.52,-.386],[s*(.317+i*1.073/(n-1)),.259+i*.082,-.695],
        kind==='straw'?.061:kind==='cape'?.362:.114,i%2?body:gold,accent);
    }
  } else if(kind==='sun'||kind==='moon'||kind==='eclipse'||kind==='sky'||kind==='night'||kind==='horizon') {
    const dark=kind==='eclipse'||kind==='night';
    p.oval('disc',dark?ink:kind==='sky'?snow:gold,[-.578,2.284,-.629],[.711,.711,.165]);
    ring('corona','eye',[-.578,2.284,-.629],.716,front,.027,accent);
    if (kind==='moon') p.oval('lune',body,[-.307,2.431,-.478],[.603,.603,.124]);
    if (kind==='night')radiance(p,'stars');
    if (kind==='sky'||kind==='horizon') for(let i=0;i<4;i++)box('cloud-'+i,'accent',
      [i%2?-.571:.563,.763+i*.483,-.658],[1.666,.12+i*.042,.21],[0,0,.065],i%2?ivory:accent);
    if(kind==='sun')around(8,(a,i)=>plume('ray-'+i,[-.578,2.284,-.621],
      [-.578+.711*sin(a),2.284+.711*cos(a),-.664],[-.578+.97*sin(a),2.284+.97*cos(a),-.737],.109,ember,gold));
    if(kind==='eclipse')ring('ecliptic','accent',[0,1.956,0],1.453,[1.658,.73,0],.048,accent);
  } else if(kind==='cross') {
    for(const s of sides)box('cross-'+s,'body',[0,1.945,-.563],[.246,3.532,.157],[0,0,s*.727],accent);
  } else if(kind==='eye') {
    for(const s of sides) {
      p.oval('watch-'+s,ivory,[1.098*s,2.684,-.107],[.368,.216,.208]);
      facet(p,'eye-'+s,[s*1.098,2.684,.049],.132,scarlet);
    }
  } else if(kind==='double') {
    for(const s of sides) {
      twig('tube-'+s,body,[s*.752,2.489,-.578],[s*.869,2.394,.648],.258);
      ring('rim-'+s,'accent',[s*.87,2.384,.66],.229,front,.043,gold);
      p.oval('lens-'+s,accent,[s*.87,2.384,.651],[.176,.176,.059],1,'eye');
    }
  }
}

function prop(p, kind, [x,y,z]) {
  const {body,accent,plume,plate,ring,twig,oval,bead,box}=p;
  const k='staff-'+kind, at=(dx,dy,dz=0)=>[x+dx,y+dy,z+dz];
  switch(kind) {
    case 'flower':bloom(p,k,at(0,.5),.42,8);twig(k+'-stem',leaf,at(0,-.149),at(0,.457),.037);break;
    case 'scope':case 'horns':
      for(const s of sides) {
        twig(k+s,body,at(s*.164,.143,-.115),at(s*.164,.219,.497),.13,kind==='scope'?.14:.209);
        oval(k+'-glass-'+s,kind==='scope'?cyan:ink,at(s*.164,.219,.501),[.147,.147,.037],0);
      } break;
    case 'cards':case 'ticket':case 'fan': {
      const count=kind==='cards'?3:kind==='fan'?7:1;
      for(let i=0;i<count;i++) {
        const a=(i-(count-1)*.5)*.297;
        box(k+i,'body',at(.354*sin(a),.316*cos(a),-.033*i),[.254,.588,.035],[0,0,-a],i%2?body:ivory);
        box(k+'-bar-'+i,'accent',at(.533*sin(a),.534*cos(a),.02-.033*i),[.221,.074,.025],[0,0,-a],accent);
      }
      break;
    }
    case 'crown':case 'chalice':
      twig(k,gold,at(0,-.217),at(0,.411),.047);
      twig(k+'-basin',body,at(0,.254),at(0,.591),.07,.325);
      ring(k+'-lip','accent',at(0,.592),.308,undefined,.039,gold);
      if(kind==='crown')around(6,(a,i)=>twig(k+i,gold,at(.28*sin(a),.578,.28*cos(a)),at(.339*sin(a),.862,.339*cos(a)),.062,.011));
      break;
    case 'drum':
      twig(k,body,at(0,.241,-.163),at(0,.241,.176),.363);
      oval(k+'-skin',ivory,at(0,.241,.186),[.352,.352,.037]);
      ring(k+'-edge','accent',at(0,.241,.186),.339,front,.031,gold);
      facet(p,k+'-seal',at(0,.241,.23),.143,accent);
      break;
    case 'staff':case 'notes':
      twig(k,gold,[x,.253,z],at(0,1.046),.042);
      ring(k+'-arc','accent',at(0,1.252),.279,front,.053,accent);
      facet(p,k+'-heart',at(0,1.252),.147);
      if(kind==='notes')for(const s of sides){
        bead(k+'-note-'+s,accent,at(.339*s,.598),.099);
        twig(k+'-note-line-'+s,gold,at(.384*s,.61),at(.384*s,.886),.02);
      } break;
    case 'scroll':case 'book':
      for (const s of sides) {
        box(k+s,'body',at(s*.174,.228),[.35,.531,.062],[0,s*.368,0],ivory);
        for(let i=0;i<4;i++)box(k+'-bar-'+s+i,'body',at(s*.169,.1+i*.083,.036),[.225,.013,.011],[0,s*.368,0],ink);
        if(kind==='scroll') twig(k+'-roll-'+s,body,at(.339*s,-.098,-.054),at(.339*s,.566,-.054),.071);
        else box(k+'-cover-'+s,'body',at(s*.179,.226,-.065),[.361,.567,.076],[0,s*.368,0],body);
      } break;
    case 'guard':
      plate(k,body,at(0,.08,.135),[[0,.648],[.497,.325],[.411,-.292],[0,-.734],[-.411,-.292],[-.497,.325]],1,.14);
      facet(p,k+'-stone',at(0,.136,.306),.246,accent,6);break;
    case 'skull':
      oval(k,ivory,at(0,.267),[.287,.298,.253]);
      for(const s of sides)oval(k+'-socket-'+s,ink,at(.116*s,.259,.224),[.091,.079,.034],0);
      for(let i=-1;i<=1;i++) box(k+'-tooth-'+i,'body',at(i*.085,.068,.169),[.058,.146,.041],front,ivory);break;
    case 'flasks':
      for(const s of sides) {
        oval(k+s,s<0?cyan:leaf,at(s*.169,.147,.116),[.146,.169,.141]);
        twig(k+'-neck-'+s,ivory,at(s*.17,.266,.112),at(s*.17,.458,.112),.062);
      } break;
    case 'strings':
      box(k+'-bridge','body',at(0,.066),[.685,.063,.111],front,gold);
      for(let i=-2;i<=2;i++) {
        twig(k+i,accent,at(.154*i,.066),at(.144*i,-.623-.112*sin(2*i)),.012);
        bead(k+'-drop-'+i,i%2?ivory:gold,at(.144*i,-.623-.112*sin(2*i)),.066);
      } break;
    case 'rabbit':case 'bird':case 'dragon':
      oval(k,ivory,at(0,.211),[.237,.226,.23]);
      for (const s of sides) {
        bead(k+'-pupil-'+s,ink,at(s*.096,.236,.197),.039);
        if (kind==='rabbit')oval(k+'-ear-'+s,ivory,at(s*.125,.551),[.072,.244,.079]);
        else plume(k+'-flap-'+s,at(.11*s,.226),at(.293*s,.246),at(.467*s,.537),.119,body,accent);
        if(kind==='dragon')twig(k+'-horn-'+s,accent,at(.088*s,.386),at(.172*s,.697),.07,.014);
      }
      twig(k+'-nose',gold,at(0,.144,.199),at(0,.117,.338),.073,.008);break;
    case 'balls':
      for(let i=-2;i<=2;i++)bead('toss-'+i,i%2?accent:scarlet,[i*.614,3.684-i*i*.293,.246],.14);
      break;
    case 'medals':
      for(let i=-1;i<=1;i++)facet(p,'medal-'+i,[i*.19,2.095,.446],.084,gold,5);
      break;
    default:radiance(p,kind);
  }
}

// Joint anchors define the silhouette independently of palette. Legs use
// hip/knee/ankle chains, with a separate raised leg for each kicking stance.
const cuts = {
  // shoulder, waist, chest depth, left wrist y, right wrist y, stride
  acolyte:[.343,.211,.224,1.44,2.06,.235], caller:[.377,.24,.263,2.11,1.697,.304],
  show:[.373,.216,.241,2.347,1.83,.457], pilot:[.383,.251,.297,1.341,1.893,.422],
  inventor:[.396,.288,.301,1.617,2.17,.329], thief:[.354,.215,.267,1.868,1.526,.537],
  prism:[.476,.301,.346,1.389,1.648,.502], sentinel:[.511,.336,.393,1.453,1.721,.476],
  colossus:[.666,.405,.486,1.19,1.593,.586], cannon:[.571,.355,.411,1.598,1.683,.514],
  kicker:[.466,.292,.318,2.265,1.793,.366]
};
const kicks = {
  quill:[[-.711,1.853,.44],[-1.19,2.116,.94]],
  visor:[[-.672,1.188,.453],[-1.147,1.107,1.133]],
  eye:[[-.537,1.716,.468],[-.496,1.003,.782]],
  horn:[[-.818,1.526,.34],[-1.268,1.831,.692]]
};
function figure(p, form, detail, group) {
  const { body,accent,curve,box,oval,plume,twig,plate,ring } = p;
  const [shoulder, waist, depth, left, right, stride]=cuts[group];
  const suited=shoulder>.45, robe=group==='caller'||group==='acolyte';
  const massive=group==='colossus';
  const hips=1.431, neck=2.498, chest=2.181;
  const lift=['balls','storm','stars','moth','wing','helix','wave','sun','crown','ribbons'].includes(detail);
  const step=['ribbons','scope','cape','guard','strings','scroll','flower','shadow','helix','web'].includes(detail);
  const open=['sparks','stars','wing','gems','storm','moth','balls','ribbons','wave','cross','cape','wind','shadow'].includes(detail);
  const lean=['orbit','clock','vortex','rails','rings','straw','dream','night','helix'].includes(detail);
  const strideX=step?stride*1.216:lean?stride*.913:stride;
  const material=suited?ink:ivory;
  curve('bodice',body,[[0,hips-.128,0,waist*1.141,depth*.63],[0,hips+.237,0,waist,depth*.64],
    [0,2.021,0,shoulder*.764,depth*.973],[0,chest+.104,0,shoulder,depth],[0,neck-.098,0,shoulder*.601,depth*.762],
    [0,neck,.014,.153,.122]],suited?slate:ivory,[1,0,0],14);
  twig('neck',suited?ink:blush,[0,neck-.113,0],[0,neck+.254,.043],.127,.149);
  portrait(p,form,2.891,.063,suited);
  facet(p,'heart',[0,chest,depth],suited?.136:.085,accent,group==='prism'?4:6);
  oval('belt',ink,[0,1.551,0],[waist*1.145,.106,depth*.786],1);
  facet(p,'clasp',[0,1.559,depth*.759],.099,gold);
  if(group==='sentinel') {
    for(const s of sides) {
      const x=s*.294;
      const anchor=[x,1.387,.216];
      plate('hip-'+s,body,anchor,[[-.117,.08],[.186,.104],[.342,-.445],[.022,-.326]],s,.098);
      twig('inlay-'+s,accent,[x,1.377,.325],[s*.542,1.031,.325],.037,.013);
      if(detail==='rails') {
        const span=form==='visor'?.196:form==='eye'?.47:.319;
        box('rail-'+s,'body',[s*.911,2.66,-.826],[span,.891,.195],[.171,0,-s*.321],slate);
        for(let i=-1;i<=1;i++)box('signal-'+s+i,'eye',
          [s*(.911+i*.06),2.658+i*.174,-.631],[span*.83,.081,.031],[0,0,-s*.321],accent);
      }
    }
  }
  if(group==='thief') {
    twig('fob',ink,[-.139,1.533,.113],[-.397,1.209,.269],.029);
    facet(p,'fob-watch',[-.394,1.167,.264],.136,gold,8);
    for(const s of sides) {
      plate('coat-tail-'+s,body,[s*.05,1.459,-.207],[[.016,.164],[.279,.124],[.669,-.906],[.039,-.521]],s);
      twig('goggle-band-'+s,ink,[s*.13,2.829,.401],[s*.301,2.884,.026],.011);
    }
  }
  if(group==='pilot'&&form==='ribbon') {
    for(const s of sides)plume('wing-'+s+'-tie',[s*.287,3.057,.096],[s*.567,2.862,-.264],
      [s*.724,2.303,-.526],.129,accent,body);
  }
  if(robe&&['bird','rabbit','dragon','flower','scroll','staff','book'].includes(detail)) {
    const k=detail==='dragon'?5:detail==='flower'?6:7;
    const outer=form==='ribbon'||form==='wave'?.611:.458;
    for(const s of sides) {
      const height=form==='feather'?1.13:detail==='scroll'?.457:.863;
      plume('stole-'+s,[s*.077,2.391,.187],[s*.184,2.071,.237],[s*outer,height,.252],.072,body,accent);
      facet(p,'tassel-'+s,[s*outer,height,.256],.067,gold,k);
    }
    if(detail==='rabbit')bloom(p,'blossom',[-.37,2.977,.201],.193,5,scarlet);
    if(detail==='bird')for(let i=0;i<3;i++)plume('wing--1-feather-'+i,[-.134,2.323,-.251],
      [-.593,2.49-i*.224,-.146],[-1.166+i*.091,2.734-i*.341,-.285],.109,body,ivory);
  }
  if(robe||group==='show'||group==='inventor') {
    const hem=group==='caller'?.262:group==='inventor'?.768:group==='show'?1.164:step?.681:.971;
    const flare=group==='caller'?.654:.538;
    curve('coat',group==='inventor'?ivory:body,[[0,1.526,0,waist,.18],[0,1.248,-.023,.36,.263],
      [0,hem,-.071,flare,flare*.733]],group==='show'?ink:accent,[1,0,0],15);
    for(let i=-3;i<=3;i++){
      const a=.424*i;
      const top=[waist*sin(a),1.513,.174*cos(a)];
      const low=[flare*sin(a),hem,-.065+flare*.748*cos(a)];
      plume('pleat-'+i,top,[.368*sin(a),1.222,.263*cos(a)-.014],low,.068,i%2?ivory:body,accent);
    }
    if(group==='show') {
      for(let i=-2;i<=2;i++) facet(p,'diamond-'+i,[i*.135,1.27,.266-.017*i*i],.069,i%2?ink:accent);
      ring('collar','accent',[0,2.465,0],.327,undefined,.073,ivory);
    }
  }
  for(const s of sides) {
    const k='leg-'+s+'-', raised=s===-1 && group==='kicker';
    const hip=[s*waist*.622,hips,0];
    const [knee, ankle]=raised?kicks[form]:[
      [s*strideX*.826,s<0&&lean?1.029:.86,s>0?.286:step?.19:-.025],
      [s*strideX,s<0&&lean?.514:.299,s>0?.301:step?.421:-.228]];
    const thick=suited?.169:.114;
    curve(k+'thigh',material,[[...hip,thick*1.192],[...mix(hip,knee,.37),thick*1.152],
      [...knee,thick*.856]],slate);
    curve(k+'boot',body,[[...knee,thick*.86],[...mix(knee,ankle,.315),thick*1.157],
      [...ankle,thick*.756]],ink);
    const [x,y,z]=ankle;
    oval(k+'toe',ink,[x,y-.064,z+.086],[thick*1.027,.136,thick*1.712],1);
    facet(p,k+'knee',[knee[0],knee[1],knee[2]+thick*.71],thick*.681,accent);
    const a=[s*shoulder,2.247,0];
    const wristY=s>0?(open?right+.326:lean?right+.127:right):lift?2.539:step?left-.219:left;
    const elbow=[s*(shoulder+(open?.34:.191)),open?2.157:1.876,s<0?.097:.235];
    const hand=[s*(open?1.197:s>0?.887:massive?1.096:lift?.99:.806),wristY,s>0?(open?.33:.712):lean?.681:.497];
    const w=massive?.259:suited?.177:.112;
    const prefix=s>0?'mage-arm-1-':'arm-left-';
    curve(prefix+'sleeve',body,[[...a,w*1.14],[...mix(a,elbow,.461),w*1.06],[...elbow,w*.917]],material);
    curve(prefix+'forearm',material,[[...elbow,w*.858],[...mix(elbow,hand,.427),w*1.169],[...hand,w*.723]],body);
    const cuffA=mix(elbow,hand,.72),cuffB=mix(elbow,hand,.858);
    twig(prefix+'cuff',accent,cuffA,cuffB,w*1.11,w*1.166);
    const palm=suited?slate:blush;
    oval(prefix+'palm',palm,hand,[w*.9,.129,w*.86],0);
    for(let i=-1;i<=1;i++) {
      const offset=w*i*.468;
      twig(prefix+'finger-'+i,palm,[hand[0]+offset,hand[1]+.076,hand[2]+w*.47],
        [hand[0]+offset,hand[1]-.061,hand[2]+w*.884],w*.193,w*.164);
    }
    if(s>0 && group!=='cannon')prop(p,detail,hand);
    if(suited){
      const arm=shoulder*s;
      const outer=massive?.659:.571;
      plate('shoulder-'+s,body,[arm,2.228,.144],
        [[-.141,.131],[.114,.203],[outer,massive?.553:.298],[.316,-.218],[.087,-.276],[-.161,-.184]],s,.147,'body');
      twig('pauldron-band-'+s,accent,[arm,2.236,.321],[arm+s*.248,2.124,.327],.033,.051);
      for(let i=0;i<3;i++)plume('rib-'+s+'-'+i,[s*.019,chest-.079-i*.16,depth*(.927-.07*i)],
        [s*waist*.683,chest-.052-i*.166,depth*(.834-.07*i)],
        [s*shoulder*(1.017-.115*i),chest+.156-i*.207,.104],.074,i===1?accent:body,gold);
    } else {
      twig('lapel-'+s,accent,[s*shoulder*.61,2.343,depth*.649],[0,2.061,depth],.051,.019);
    }
    if(group==='thief'||group==='pilot') {
      plume('scarf-'+s,[0,2.476,-.133],[s*.509,2.507,-.298],
        [s*(s>0?1.014:1.299),s>0?2.746:2.129,-.644],.117,body,accent);
    }
    if(group==='prism') {
      const x=s*.922;
      plate('facet-'+s,body,[x,1.426,-.617],[[0,1.28],[.411,.857],[.301,-.173],[.029,-.656],[-.296,.01],[-.266,.967]],s,.193);
      facet(p,'facet-sigil-'+s,[x,1.867,-.418],.176,accent);
      twig('edge-'+s,ivory,[x,1.219,-.399],[x,.862,-.399],.033,.009);
    }
    if(group==='inventor') box('pack-'+s,'body',[s*.259,1.887,-.376],[.403,.848,.321],front,slate);
    if(group==='cannon') {
      if(detail==='single' && s===-1)continue;
      const count=detail==='quartet'?2:1;
      for(let i=0;i<count;i++) {
        const x=s*1.021,y=2.036+i*.611;
        const from=[x*.831,y+.289,-.538],to=[x,y,1.071];
        const key='emitter-'+s+'-'+i;
        twig(key,slate,from,to,.272,.223);
        for(let j=1;j<=3;j++) ring(key+j,'accent',mix(from,to,j*.25),.267,[.18,s*.134,0],.035,j===2?accent:body);
        oval(key+'-core',accent,to,[.147,.147,.051],0,'eye');
      }
    }
  }
}

// Large flying familiars carry their own small rider. The bird's head
// sits forward of the saddle, and the two hands meet the looped reins.
function companion(p, form, detail) {
  const { body,accent,oval,bead,twig,curve,plume } = p;
  const owl=form==='owl', lion=form==='lion', eagle=form==='eagle';
  const feathers=lion?gold:owl?ivory:eagle?body:slate;
  oval('breast',feathers,[0,1.46,0],[.518,.642,.79],2);
  oval('bib',ivory,[0,1.252,.41],[.414,.482,.482]);
  const headY=owl?1.786:eagle?1.845:1.696;
  oval('mount-head',feathers,[0,headY,.682],[owl?.529:.427,.422,.41],2);
  for(const s of sides) {
    if(owl)oval('disc-'+s,ink,[s*.205,headY,.989],[.206,.209,.088]);
    twig('claw-'+s,gold,[s*.253,1.126,.124],[s*.31,.737,.462],.127,.073);
    for(let i=-1;i<=1;i++) {
      const u=s*.31+i*.103;
      curve('talon-'+s+i,ink,[[u,.791,.445,.047],[u,.723,.583,.058],[u,.627,.639,.014]],ivory);
    }
    curve('reins-'+s,slate,[[s*.277,headY,.888,.024],[s*.495,headY+.036,.455,.031],[s*.338,2.32,.316,.031]]);
    plume('brow-'+s,[s*.04,headY+.067,1.076],[s*.219,headY+.184,1.016],
      [s*.441,headY+(owl?.562:.309),.742],.106,feathers,accent);
  }
  p.eyes(.189,headY,1.018,.105,gold);
  if(lion) {
    bloom(p,'mane',[0,headY,.568],.826,12,ember);
    oval('muzzle',ivory,[0,1.539,1.03],[.274,.166,.183]);
    bead('nose',ink,[0,1.606,1.207],.079);
  } else curve('beak',gold,[[0,headY-.066,1.031,.147],[0,headY-.134,1.229,.109],[0,headY-.291,1.282,.013]],ember);
  for(let i=-2;i<=2;i++) plume('tail-'+i,[0,1.533,-.412],[i*.226,1.218,-.911],
    [i*.441,.453+.042*i*i,-1.386],.194,body,i%2?ivory:accent);
  wings(p,'wing',1.886);

  oval('saddle',ink,[0,2.042,-.063],[.447,.119,.383]);
  curve('rider',body,[[0,1.984,-.115,.19],[0,2.179,-.046,.154],[0,2.452,-.098,.197],[0,2.542,-.047,.094]],ivory);
  oval('rider-head',blush,[0,2.68,-.05],[.227,.253,.206]);
  oval('rider-hair',slate,[0,2.792,-.12],[.246,.18,.21]);
  for (const s of sides) {
    bead('rider-eye-'+s,ink,[s*.089,2.694,.136],.034);
    curve('rider-arm-'+s,ivory,[[s*.139,2.421,-.079,.074],[s*.292,2.279,.09,.068],[s*.339,2.311,.313,.057]],body);
    twig('rider-leg-'+s,ink,[s*.113,2.081,-.111],[s*.481,1.772,.098],.103);
    plume('rider-lock-'+s,[s*.128,2.847,-.117],[s*.218,2.786,-.224],
      [s*.434,2.496,-.476],.104,slate,body);
  }
  if(detail==='lamp'){
    twig('lantern-cord',gold,[-.342,2.294,.273],[-.911,1.376,.388],.023);
    facet(p,'lantern',[-.906,1.34,.413],.236,gold,6);
  } else if(detail==='wing') {
    for(const s of sides) plume('rider-wing-'+s,[0,2.297,-.312],[s*.486,2.806,-.351],[s*.897,3.433,-.615],.153,ivory,accent);
  } else radiance(p, detail);
}

function wheel(p, key, [x,y,z], radius) {
  p.ring(key+'-tire','body',[x,y,z],radius,front,.095,ink);
  p.ring(key+'-rim','accent',[x,y,z],radius-.073,front,.038,p.accent);
  around(6,(a,i)=>p.twig(key+'-spoke-'+i,slate,[x,y,z],[x+sin(a)*radius,y+cos(a)*radius,z],.033,.021));
  facet(p,key+'-axle',[x,y,z],radius*.343,gold,6);
}

// Baked-metal apparitions: each vehicle has a distinct wheelbase, support
// structure or levitating keel. The small pilot leans over the controls.
function forge(p, form, detail) {
  const {body,accent,box,plate,ring,oval,plume,curve,twig} = p;
  const high=form==='crucible';
  const road=form==='tread'||form==='bike';
  const base=high?1.729:road?1.235:1.116;
  if(high) {
    curve('vessel',slate,[[0,.398,0,.571],[0,.753,0,.846],[0,1.357,0,.93],[0,1.636,0,.726]],body,[1,0,0],16);
    ring('lip','accent',[0,1.622,0],.758,undefined,.098,gold);
    oval('molten',ember,[0,1.624,0],[.749,.086,.749],1,'eye');
    around(10,(a,i)=>twig('band-'+i,gold,[.676*sin(a),.473,.676*cos(a)],[.904*sin(a),1.332,.904*cos(a)],.026,.054));
    p.eyes(.299,1.108,.876,.141);
  } else {
    if(road)for(const s of sides){
      wheel(p,'wheel-'+s,[s*.863,.691,.041],.457);
      twig('axle-'+s,slate,[s*.854,.699,.101],[s*.298,1.345,.105],.107);
      if(form==='tread') {
        box('belt-'+s,'body',[s*.784,.307,-.05],[1.274,.286,.561],front,ink);
        box('guard-'+s,'body',[s*.771,1.071,-.084],[1.314,.314,.705],front,body);
      }
    } else {
      for(const s of sides) {
        curve('runner-'+s,slate,[[s*.856,.709,-.957,.116],[s*.856,.523,.352,.142],[s*.856,.891,1.1,.069]],accent);
        twig('brace-'+s,body,[s*.836,.657,0],[s*.331,1.121,0],.117);
      }
      if(form==='skiff') {
        curve('keel',body,[[0,.315,-.242,.09],[0,.659,.051,.518],[0,1.123,.05,.742]],gold);
        ring('field','eye',[0,.249,0],.817,undefined,.041,accent);
      }
    }
    curve('fairing',body,[[-1.362,base+.086,0,.042],[-.768,base,.036,.288],
      [0,base,-.016,.335], [.746,base+.147,.079,.317],[1.407,base+.51,.191,.019]],accent,up,11);
    plate('nose',body,[0,base,.328],[[0,-.576],[.591,.23],[.165,.264],[-.576,.124]],1,.134,'body');
    facet(p,'dash',[0,base+.067,.488],.147);
  }
  curve('pilot',body,[[0,base,0,.257],[0,base+.371,-.09,.228],[0,base+.72,.047,.314],[.069,base+.835,.116,.18]],ink);
  oval('helmet',slate,[.081,base+1.055,.118],[.279,.303,.31]);
  oval('visor',accent,[.086,base+1.044,.372],[.252,.09,.075],1,'eye');
  for(const s of sides) {
    const hand=[s*.544,base+.362,.483];
    curve('arm-'+s,body,[[s*.194,base+.692,.063,.142],[s*.482,base+.448,.102,.118],[...hand,.092]],ink);
    twig('control-'+s,slate,[s*.302,base+.123,.234],hand,.046);
    plume('fin-'+s,[.078,base+1.203,.034],[s*.172,base+1.438,-.147],[s*.381,base+1.44,-.476],.098,body,accent);
    if(detail==='jets'){
      twig('engine-'+s,slate,[s*.571,base-.044,-.358],[s*1.166,base+.802,-.294],.212,.175);
      plume('thrust-'+s,[s*1.124,base+.771,-.294],[s*1.284,base+1.099,-.342],[s*1.482,base+1.477,-.527],.174,ember,gold,'eye');
    }
  }
  if(detail==='drill') {
    twig('auger',gold,[-.616,base+.312,.441],[-.986,base+1.139,1.041],.319,.018);
    for(let i=0;i<4;i++) ring('spiral-'+i,'accent',[-.616-i*.066,base+.317+i*.15,.441+i*.108],.326-.053*i,[.64,0,.286],.024,ivory);
  }
  if(detail==='wings'||detail==='rails')wings(p,detail,base+.328);
  if(detail==='flasks')prop(p,detail,[.544,base+.362,.483]);
}

function familiar(p, form, detail) {
  const {body,accent,oval,curve,twig,plume,ring,bead}=p;
  const fish=form==='fish', bird=form==='bird', long=form==='horse'||form==='elk'||form==='dragon';
  const r=form==='panda'||form==='lion'?.596:form==='turtle'?.562:.482;
  const y=long?2.25:fish?1.829:form==='turtle'?1.379:1.957;
  const z=fish?.742:.584;
  oval('belly',body,[0,1.228,-.023],[r+.098,fish?.715:r,.832],2);
  if(!fish) {
    curve('throat',ivory,[[0,1.151,.336,.412,.378],[0,1.528,.397,.359],[0,y,.526,.304]],body);
    for(const s of sides) for(const end of sides) {
      const offset=s*(end>0?.416:.354);
      const key='foot-'+s+'-'+end;
      curve(key,body,[[offset,1.277,.477*end,.154],[offset+s*.05,.854,.439*end-.077,.153],
        [offset,.363,.559*end,.105]],ink);
      oval(key+'-paw',form==='panda'?ink:ivory,[offset,.283,.567*end+.07],[.169,.136,.234],0);
      if(detail==='coil')ring(key+'-cuff','accent',[offset,.428,.544*end],.121,undefined,.033,accent);
    }
  }
  oval('head',body,[0,y,z],[r,r*.916,r*.905],2);
  if(form==='panda')for(const s of sides)oval('mask-'+s,ink,[s*.228,y,z+.465],[.164,.192,.091]);
  p.eyes(r*.414,y+.031,z+r*.773,.105,accent);
  if(bird) {
    twig('bill',gold,[0,y-.094,z+.333],[0,y-.173,z+.879],.156,.017);
    wings(p,'wing',1.496);
  } else {
    const h=long?.373:.235;
    oval('muzzle',ivory,[0,y-.153,z+r*.762],[r*.568,r*.367,h]);
    oval('snout',ink,[0,y-.108,z+r*.769+h*.936],[.113,.077,.054],0);
    if(!fish)for(const s of sides) {
      const ear=form==='bunny'?.771:form==='turtle'?.123:.361;
      if(form==='panda')oval('ear-'+s,ink,[s*.442,y+.422,z-.071],[.197,.221,.123]);
      else plume('ear-'+s,[s*.151,y+.143,z-.042],[s*.323,y+.311+ear*.367,z-.156],
        [s*.463,y+.413+ear,z-.162],.146,body,accent);
    }
  }
  if(form==='cat')for(const s of sides) {
    for(let i=-1;i<=1;i++)twig('whisker-'+s+i,ivory,[s*.091,y-.171,z+.581],
      [s*.675,y-.173+i*.113,z+.487],.013,.005);
    for(let i=-1;i<=1;i++)twig('claw-'+s+i,ivory,[s*.442+i*.084,.239,.767],
      [s*.442+i*.108,.168,.981],.057,.013);
    plume('ear-tip-'+s,[s*.292,y+.163,z-.016],[s*.422,y+.379,z-.186],
      [s*.481,y+.63,z-.209],.092,accent,ivory);
  }
  if(form==='wolf')for(const s of sides) {
    for(let i=0;i<4;i++)plume('ruff-'+s+i,[s*.164,y-.051-i*.127,z+.213],
      [s*.389,y-.168-i*.132,z+.191],[s*(.736-.071*i),y-.471-i*.191,z+.063],.128,body,ivory);
    twig('fang-'+s,ivory,[s*.139,y-.213,z+.509],[s*.168,y-.421,z+.522],.053,.009);
    facet(p,'greave-'+s,[s*.469,.711,.579],.149,gold);
  }
  if(form==='horse'||form==='dragon') {
    curve('spire',ivory,[[0,y+.291,z+.174,.132],[0,y+.686,z+.326,.071],[0,y+1.001,z+.495,.009]],gold);
    for(let i=0;i<5;i++)plume('frill-'+i,[0,y+.391-i*.254,.466],[0,y+.634-i*.243,.242-i*.102],
      [0,y+.553-i*.235,-.288-i*.171],.163,body,accent);
    if(form==='dragon') {
      wings(p,'rails',1.735);
      if(detail==='strings')prop(p,detail,[.939,2.347,.473]);
    }
  }
  if(form==='elk')for(const s of sides) {
    curve('antler-'+s,ivory,[[s*.174,y+.207,.536,.088],[s*.743,y+.722,.273,.078],[s*.829,y+1.29,.059,.016]]);
    for(let i=0;i<3;i++)twig('tine-'+s+i,ivory,[s*(.684+i*.05),y+.672+i*.142,.326-i*.069],
      [s*(1.187-i*.083),y+1.012+i*.141,.17],.064,.011);
  }
  if(form==='turtle') {
    oval('shell',ink,[0,1.323,-.359],[.934,.577,.784],2);
    ring('carapace','accent',[0,1.277,-.356],.918,undefined,.056,gold);
    oval('dish',gold,[0,y+.431,z],[.354,.073,.339]);
    ring('basin','accent',[0,y+.467,z],.347,undefined,.034,accent);
    around(8,(a,i)=>plume('crest-'+i,[.18*sin(a),y+.342,z+.18*cos(a)],
      [.323*sin(a),y+.5,z+.323*cos(a)],[.398*sin(a),y+.692,z+.398*cos(a)],.127,leaf,gold));
  }
  if(form==='panda'||detail==='coil') {
    for(const s of sides) {
      twig('earpiece-'+s,slate,[s*.404,y,.429],[s*.562,y,.416],.167);
      bead('conductor-'+s,accent,[s*.578,y,.41],.117,'eye');
    }
    facet(p,'crystal',[0,y+.268,z+.357],.105,accent,6);
  }
  if(form==='lion') bloom(p,'mane',[0,y,.459],1.013,13,gold);
  if(fish) {
    for (const s of sides) {
      plume('fin-'+s,[.237*s,1.34,.297],[.841*s,1.259,.12],[1.294*s,1.456,-.348],.264,body,accent);
      plume('fluke-'+s,[0,1.392,-.532],[s*.41,1.952,-.871],[s*.819,2.491,-1.274],.197,body,ivory);
      if(detail==='leaf')plume('leaf-'+s,[0,2.035,.716],[s*.199,2.523,.633],[s*.652,2.763,.337],.217,leaf,accent);
    }
  } else {
    const n=detail==='tails'?9:1;
    for(let i=0;i<n;i++) {
      const t=n===1?.938:(i-4)/4;
      curve('tail-'+i,body,[[0,1.363,-.521,.063],[t*.53,1.791,-.758,.131],[t*1.27,2.692-.94*t*t,-.841,.204],
        [t*1.427,3.429-1.611*t*t,-.577,.017]],ivory);
    }
  }
  if(detail==='spiral')helix(p,-.996,1.04,-.318,.328,1.954);
  else radiance(p,detail);
}

// The five floating frames are built around different cross sections.
// The inner gaps remain open even in the three-quarter camera.
const frames = {
  alpha:[[0,3.119],[-1.167,.699],[-.468,1.469],[.468,1.469],[1.167,.699]],
  beta:[[-.57,.679],[-.57,3.092],[.58,2.696],[-.061,1.946],[.85,1.546],[.28,.81]],
  delta:[[0,3.28],[-1.076,1.081],[1.076,1.081]],
  epsilon:[[-.671,.774],[-.671,2.897],[.914,2.897],[.676,2.431],[-.131,2.052],[.888,1.957],[-.111,1.453],[.887,.829]],
  gamma:[[-.608,.613],[-.637,3.091],[1.128,3.091],[.943,2.644],[-.209,2.646],[-.228,.818]]
};
function gear(p,form,detail) {
  const {body,accent,twig,ring,bead,plume}=p;
  const points=frames[form].map(([x,y])=>[x,y,.066]);
  points.forEach((point,i)=>{
    const end=points[(i+1)%points.length];
    twig('frame-'+i,body,point,end,.116,.144);
    twig('trace-'+i,accent,[point[0],point[1],.187],[end[0],end[1],.187],.039,.028,'eye');
    bead('node-'+i,slate,point,.162);
    facet(p,'cap-'+i,[point[0],point[1],.213],.094,accent,6);
  });
  ring('field','accent',[0,1.876,-.486],1.306,front,.056,accent);
  for(const s of sides) {
    const y=detail==='fins'?2.016:1.856;
    const at=[1.228*s,y,-.357];
    ring('coil-'+s,'body',at,.228,front,.051,body);
    bead('source-'+s,accent,at,.126,'eye');
    if(detail==='fins')for(let i=-1;i<=1;i++)plume('wing-'+s+'-fin-'+i,at,
      [s*(1.188+i*.151),y+.479,-.383],[s*(1.171+i*.253),y+1.203-i*.169,-.617],.102,body,gold);
    if(detail==='guard')for(let i=0;i<3;i++) p.plate('guard-'+s+i,slate,[s*.869,1.414+i*.347,-.292],
      [[0,.15],[.346,.284],[.521,.101],[.417,-.21],[.036,-.17]],s,.211);
    if(detail==='twin')for(const t of sides)twig('conduit-'+s+t,gold,at,[(1.217+t*.157)*s,.506,-.053],.083,.037);
  }
  ring('lens','accent',[0,1.911,.371],.276,front,.074,ink);
  facet(p,'lens-inset',[0,1.911,.41],.19,accent,6);
}

function herald(p,form,detail) {
  const { body,accent,plate,ring,oval,plume,twig }=p;
  plate('escutcheon',body,[0,1.978,-.224],[[0,1.127],[.865,.77],[.773,-.119],[0,-1.273],
    [-.773,-.119],[-.865,.77]],1,.256,'body');
  ring('seal','accent',[0,2.114,.124],.703,front,.06,gold);
  around(10,(a,i)=>facet(p,'pearl-'+i,[.689*sin(a),2.114+.689*cos(a),.213],.067,accent,6));
  if(form==='lion'||form==='mask') {
    if(form==='lion')bloom(p,'mane',[0,2.181,.245],.677,14,ember);
    oval('face',form==='lion'?gold:ink,[0,2.145,.322],[.462,.495,.287],2);
    p.eyes(.179,2.219,.601,.094,accent);
    if(form==='lion')oval('snout',ivory,[0,2.038,.599],[.234,.141,.159]);
    else plate('visage',ivory,[0,1.849,.563],[[0,-.227],[.354,.174],[-.354,.174]],1,.118);
  } else if(form==='eye') {
    oval('retina',snow,[0,2.093,.227],[.596,.372,.217],2);
    ring('iris','accent',[0,2.093,.417],.219,front,.041,body);
    facet(p,'pupil',[0,2.093,.469],.171,accent);
  } else {
    const wide=form==='horn';
    for(let i=-2;i<=2;i++) {
      const x=i*(wide?.56:.263);
      p.curve('prong-'+i,body,[[x*.43,1.771,.243,.13],[x*.532,2.289,.433,.119],
        [x,2.702+.165*cos(i*PI),.34,.02]],gold);
      facet(p,'flare-'+i,[x,2.702+.165*cos(i*PI),.34],.126);
    }
  }
  if(detail==='blades')around(8,(a,i)=>plume('ray-'+i,[.576*sin(a),2.012+.576*cos(a),0],
    [1.098*sin(a+.241),2.012+1.098*cos(a+.241),-.199],[1.479*sin(a),2.012+1.478*cos(a),-.353],.193,slate,ivory));
  if(detail==='crest')for(const s of sides)for(let i=0;i<3;i++) {
    const x=(1.011+i*.173)*s;
    twig('mantle-'+s+'-'+i,body,[.662*s,2.059-i*.291,-.013],[x,2.899-i*.42,-.24],.134,.02);
  }
  radiance(p,detail);
  facet(p,'pendant',[0,1.027,.184],.203,gold,6);
}

function colony(p,form,detail) {
  const {body,accent,bead,curve,oval,ring,plume}=p;
  const brain=form==='brain', octo=form==='octo', pearl=form==='pearl';
  const n=octo?8:pearl?6:brain?4:5;
  const radius=octo?.642:brain?.538:.616;
  const y=2.056;
  oval('membrane',body,[0,y,0],[radius,radius*1.184,radius],2);
  if(brain)for(const s of sides)for(let i=-2;i<=2;i++) {
    const z=i*.214;
    curve('fold-'+s+i,i%2?body:accent,[[.066*s,2.63,z,.078],[.316*s,2.68-.056*i*i,z,.146],
      [.526*s,2.451-.061*i*i,z,.164],[.602*s,2.171-.041*i*i,z,.108]],body);
  } else if(form==='spiral'){
    const rows=[];
    for(let i=0;i<25;i++) {
      const a=i*.515,r=.049+i*.021;
      rows.push([r*sin(a),2.106+r*cos(a),.639-.000308*i*i,.036+i*.0016]);
    }
    curve('whorl',accent,rows,ivory,[0,0,1],7);
  } else if(pearl) {
    around(7,(a,i)=>bead('bud-'+i,ivory,[.596*sin(a),y+.659*cos(a),.19],.143));
    facet(p,'heart',[0,y,.591],.27,accent,6);
  }
  if(octo)p.eyes(.23,2.116,.562,.161,gold);
  if(brain||form==='orb') {
    oval('eye',ivory,[0,y,.497],[.334,.263,.168]);
    oval('pupil',ink,[0,y,.631],[.157,.167,.057]);
    facet(p,'spark',[0,y,.666],.096);
  }
  around(n,(a,i)=>{
    const extra=detail==='spine'?.23:0;
    const at=(t,r,h,w)=>[r*sin(a+t),h,r*cos(a+t),w];
    const end=at(.766,1.214+extra,.607+.27*cos(a*3),.018);
    curve('tendril-'+i,body,[at(0,.327,1.823,.182),at(.456,.604,1.256,.134),
      at(.073,.967,.74,.087),end],accent);
    if(octo||detail==='spine')bead('cup-'+i,accent,end.slice(0,3),.077);
  });
  if(detail==='capsule') {
    oval('capsule',cyan,[0,1.763,0],[1.018,1.429,1.018],2,'glow');
    for(const dy of sides)ring('band-'+dy,'accent',[0,1.756+dy,0],.737,undefined,.076,gold);
  }
  if(detail==='spikes'||detail==='petals'||detail==='crown')around(detail==='spikes'?9:6,(a,i)=>{
    const high=detail==='crown',r=detail==='spikes'?1.447:1.088;
    plume('leaf-'+i,[.327*sin(a),y+.211,.255*cos(a)],
      [.726*sin(a),y+.644,.523*cos(a)],[r*sin(a),high?3.458:2.349+.364*cos(3*a),.897*cos(a)],
      detail==='petals'?.319:.091,high?gold:body,accent);
  });
  if(detail==='twin')for(const s of sides) {
    bead('parasite-'+s,body,[s*.883,y+.268,-.047],.294,'body');
    facet(p,'blink-'+s,[s*.883,y+.268,.204],.115,accent);
    p.twig('nerve-'+s,accent,[s*.367,y,0],[s*.798,y+.268,-.047],.074);
  }
  if(detail==='vortex')radiance(p,detail);
}

function relic(p,form,detail) {
  const {body,accent,ring,box,curve,plume,twig,bead,oval}=p;
  if(form==='chip'||form==='claw') {
    const claw=form==='claw';
    box('circuit','body',[0,1.907,0],[1.398,1.398,.737],[0,0,claw?.78:0],body);
    for(const s of sides) for(let i=-2;i<=2;i++) {
      if(claw)curve('pincer-claw-'+s+'-'+i,slate,[[i*.278,1.777+s*.344,0,.093],
        [i*.384,1.794+s*.957,.244,.127],[i*.327,1.749+s*.692,.843,.018]],gold);
      else {
        box('pin-'+s+'-'+i,'accent',[s*.953,1.897+i*.24,0],[.521,.104,.27],front,gold);
        box('contact-'+s+'-'+i,'accent',[i*.239,1.896+s*.969,0],[.108,.546,.243],front,gold);
      }
    }
    for(let i=0;i<3;i++) ring('cpu-'+i,'accent',[0,1.899,.386],.197+.162*i,front,.035,accent);
    facet(p,'chip-heart',[0,1.899,.434],.124);
  } else if(form==='sphere'||form==='wheel') {
    if(form==='wheel') wheel(p,'main',[0,1.774,0],1.003);
    else oval('hull',body,[0,1.776,0],[.801,.833,.804],2);
    ring('equator','accent',[0,1.777,0],.806,[1.506,0,.31],.062,accent);
    facet(p,'lens',[0,1.822,.789],.257,accent,6);
    if(detail==='skating') {
      wheel(p,'roller',[-.409,.597,0],.366);
      wheel(p,'rear',[.409,.597,0],.366);
      for(const s of sides) plume('wing-'+s+'-flap',[s*.177,2.031,0],[s*.986,2.365,-.135],[s*1.309,2.786,-.307],.219,body,ivory);
    }
  } else if(form==='crystal') {
    around(6,(a,i)=>curve('prism-'+i,body,[[.226*sin(a),.53,.226*cos(a),.076],
      [.566*sin(a),1.673,.566*cos(a),.353],[.239*sin(a),2.428,.239*cos(a),.264],
      [.203*sin(a),3+.246*sin(3*a+.59),.203*cos(a),.016]],accent,[1,0,0],5));
    if(detail==='clock')clock(p,'dial',0,1.856,.85,.536);
    else for(const s of sides) {
      oval('mirror-'+s,cyan,[s*.916,1.678,.309],[.486,.492,.069],2,'eye');
      ring('frame-'+s,'accent',[s*.916,1.678,.309],.487,front,.075,gold);
    }
  } else if(form==='pen'||form==='needle'){
    const pen=form==='pen';
    twig('shaft',body,[-.501,.684,.343],[.434,2.917,-.153],pen?.163:.104);
    twig('tip',gold,[-.489,.713,.342],[-.694,.226,.436],pen?.163:.104,.012);
    if(pen)for(const s of sides)for(let i=0;i<8;i++) {
      const v=i*.185,x=-.091+v*.417,y=1.944+v*.731;
      plume('point-'+s+'-'+i,[x,y,0],[x+.461*s,y+.263,-.107],
        [x+s*(.544+.241*sin(i*.517)),y+.59,-.157],.118,ivory,accent);
    }
    else for(let i=0;i<6;i++)ring('coil-'+i,'accent',[.133+i*.076,2.154+i*.173,-.059],.29-.026*i,[1.551,.374,0],.041,gold);
    p.eyes(.183,1.636,.143,.086);
  } else if(form==='citadel') {
    for(let i=-1;i<=1;i++) {
      const x=i*.797,top=2.742-.71*Math.abs(i);
      twig('tower-'+i,slate,[x,.469,0],[x,top,0],.363,.31);
      twig('roof-'+i,body,[x,top,0],[x,top+.668,0],.434,.01);
      for(let j=0;j<3;j++)box('window-'+i+j,'eye',[x,.854+j*.423,.343],[.137,.227,.026],front,accent);
    }
  } else {
    twig('tin',body,[0,.851,0],[0,2.37,0],.633);
    for(const s of sides) {
      ring('cap-'+s,'accent',[0,1.613+s*.743,0],.637,undefined,.064,ivory);
      curve('arm-'+s,slate,[[s*.537,1.786,0,.138],[s*.926,1.306,0,.123],[s*1.095,1.591,.282,.103]],body);
      bead('hand-'+s,accent,[s*1.095,1.591,.282],.17);
    }
    p.eyes(.234,1.687,.563,.129);
  }
  if(form==='sphere') {
    for(const s of sides) {
      twig('roller-joint-'+s,slate,[s*.731,1.887,0],[s*.899,1.887,0],.243);
      ring('bearings-'+s,'accent',[s*.917,1.887,0],.224,[0,PI/2,0],.041,gold);
      if(detail==='dish') {
        curve('leg-'+s,body,[[s*.591,1.591,.173,.113],[s*.986,1.031,.355,.137],[s*.86,.659,.519,.112]],slate);
        wheel(p,'caster-'+s,[s*.856,.536,.39],.264);
      }
    }
    for(let i=-2;i<=2;i++) box('grille-'+i,'accent',[i*.114,1.474,.716],
      [.052,.174,.062],[0,i*.159,0],ink);
  }
  if(form==='chip'||form==='wheel') {
    const n=form==='chip'?8:16;
    around(n,(a,i)=>{
      const r=form==='chip'?.583:1.042;
      box('tooth-'+i,'accent',[r*sin(a),1.852+r*cos(a),form==='chip'?.412:.083],
        [.131,.144,.159],[0,0,-a],i%2?accent:body);
    });
  }
  if(detail==='dish') {
    twig('antenna',slate,[0,2.06,0],[.52,3.168,0],.03);
    twig('horn',gold,[.25,2.59,0],[.391,2.933,0],.123,.366);
    bead('pin',accent,[.53,3.16,0],.111,'eye');
  } else if(detail==='glitch') {
    for(let i=0;i<13;i++) box('residue-'+i,i%2?'eye':'body',[(i%2?1:-1)*1.178,.501+i*.207,.316*cos(i)],
      [.472,.091,.139],front,i%2?accent:body);
  } else if(detail==='crown') {
    for(let i=-2;i<=2;i++)twig('crest-'+i,gold,[i*.217,2.534,0],[i*.38,3.35-.074*i*i,0],.145,.018);
  } else if(['rings','shadow','sparks'].includes(detail))radiance(p,detail);
}

function rift(p,form,detail) {
  const {body,accent,curve,twig,ring,plume,bead,box}=p;
  const level=form==='mountain'?1.989:form==='void'?1.511:1.826;
  const y=level+.334;
  ring('gate','accent',[0,y,-.161],.911,front,.113,body);
  ring('veil','eye',[0,y,-.161],.792,front,.034,accent);
  around(8,(a,i)=>{
    const at=(t,r,z)=>[r*sin(a+t),y+r*cos(a+t),z];
    const key='gate-'+i;
    facet(p,key,at(0,.902,-.027),.09,i%2?accent:gold,6);
    if(form==='void'||form==='vortex')plume(key+'-whirl',at(0,.213,.133),at(.653,.479,.021),
      at(1.333,1.231,-.481),.135,body,accent);
    if(detail==='shards')box(key+'-shard','accent',at(.173,1.293,0),[.226,.436,.113],[0,.356,-a],accent);
    if(detail==='drops')curve(key+'-drop',accent,[[...at(0,1.301,.347),.014],
      [...at(0,1.301,.41).map((v,j)=>j===1?v-.162:v),.093],[...at(0,1.301,.457).map((v,j)=>j===1?v-.248:v),.024]]);
    if(detail==='shade')twig(key+'-ray',slate,at(.32,.896,-.214),at(.245,1.43,-.416),.127,.016);
  });
  facet(p,'core',[0,y,.184],.287,accent,6);
  if(form==='mountain'||form==='fire'||form==='river') {
    for(let i=-3;i<=3;i++) {
      const x=i*.341,h=.963-.168*Math.abs(i)+.34*cos(i*2.713);
      if(form==='mountain')curve('peak-'+i,slate,[[x,.213,.09,.316],[x*.987,h*.52+.217,.138,.222],[x+.116,h+.468,.262,.013]],ivory,[1,0,0],5);
      else plume('crest-'+i,[x,.143,.047],[x-.09,.666,.127],[x+.149,h+.511,.287],.204,body,accent);
    }
    if(detail==='cairn')for(let i=0;i<3;i++)box('stack-'+i,'body',[.699,.291+i*.309,.63],
      [.727-i*.122,.311,.563],[0,i*.338,0],body);
  } else if(form==='sky') {
    for(let i=-3;i<=3;i++)bead('cloud-'+i,ivory,[i*.358,.793+.236*cos(i),.184],.342,'body');
  } else if(detail==='shade') {
    for(const s of sides)plume('shade-'+s,[0,1.16,-.131],[s*.774,.814,.229],[s*.79,.192,.431],.187,body,ink);
  }
  if(['wind','storm','sparks'].includes(detail))radiance(p,detail);
}

const builders = {
  ...Object.fromEntries(Object.keys(cuts).map(group=>[group,figure])),
  companion, forge, familiar, gear, herald, colony, relic, rift
};
export const psionBuilders = Object.fromEntries(Object.entries(builders).map(([group, build]) => [
  'psion12-'+group, p=>{
    const [, , form, detail]=p.anatomy.split('-');
    build(p,form,detail,group);
  }
]));
