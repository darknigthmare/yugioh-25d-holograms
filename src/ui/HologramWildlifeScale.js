// Species and appendage names come from the fixed per-print selection.
// All anatomy is constructed in local space, including the secondary heads.
const { PI, sin, cos } = Math;
const sides = [-1, 1], front = [0, 0, 1], vertical = [0, 1, 0], plane = [0, 0, 0];
const night = '#18233b', bone = '#ffecca', gold = '#f9c85c', pearl = '#fff9fb';
const indigo = '#5d4492', sky = '#75eaff', coral = '#fc5650', steel = '#96afca';
const spectrum = ['#e94864', '#fd9059', '#f9d259', '#7ae06c', '#33d4cd', '#4480df', '#a46ee5'];

function repeat(n, fn) {
  for (let i = 0; i < n; i++) fn(i, 2 * PI * i / n);
}

function design(p) {
  const [species, ...traits] = p.anatomy.slice('scale9-'.length).split('-');
  return { ...p, has: name => traits.includes(name), is: (...names) => names.includes(species) };
}

// Each builder supplies the same four landmarks to place additional anatomy.
// The face is its own local frame, independent of the centre of the plastron.
function extras(p, y, z, h, u, v) {
  const { has, body, accent, curve, oval, ring, plume, twig, box, bead } = p;
  if (has('halo')) {
    ring('halo', 'eye', [0,h+.381,z], .502, [1.206,0,.14], .032, gold);
    repeat(6, (i,a) => bead('light-' + i, pearl, [.47*sin(a),h+.381+.158*cos(a),z+.431*cos(a)], .048, 'eye'));
  }
  if (has('crown')) {
    ring('diadem', 'accent', [0,h-.071,z], .311, undefined, .071, gold);
    repeat(7, (i,a) => {
      const at = (r,dy) => [r*sin(a),h+dy,z+r*cos(a)];
      twig('royal-tine-' + i, gold, at(.309,-.062), at(.391,i ? .205 : .352), .128,.012);
      bead('royal-stone-' + i, i ? accent : coral, at(.399,.047), .047);
    });
  }
  if (has('helm')) {
    oval('bascinet', steel, [0,h-.146,z], [.531,.309,.498]);
    ring('visor', 'body', [0,h-.089,z], .502, undefined, .042, gold);
    plume('helmet-plume', [0,h,z], [.143,h+.479,z-.214], [.087,h+.394,z-.889], .129, coral, accent);
  }
  if (has('pearl')) {
    bead('forehead-bezel', night, [0,h-.114,z+.291], .156, 'body');
    bead('pearl', sky, [0,h-.106,z+.357], .133);
    bead('pearl-glint', pearl, [-.053,h-.047,z+.453], .034, 'eye');
  }
  if (has('crest')) repeat(5, i => {
    const t = (i-2)/2;
    plume('rosette-' + i, [.113*t,h-.181,z+.101], [.237*t,h+.233,z-.014],
      [.481*t,h+.652-.213*t*t,z-.511], .104, body, accent);
  });
  if (has('prism') || has('satellites')) repeat(5, (i,a) => {
    const prism = has('prism'), r = prism ? .72 : 1.14;
    const p = [r*sin(a), prism ? h+.29+.209*cos(a) : u+.942*cos(a), prism ? z-.206+.464*cos(a) : -.316];
    if (prism) {
      for (const t of sides) twig('gem-' + i + '-' + t, t > 0 ? pearl : sky, p, [p[0],p[1]+t*.215,p[2]], .103,.008);
    } else {
      bead('moon-' + i, i%2 ? gold : sky, p, .142);
      ring('moon-rim-' + i, 'glow', p, .189, [.915,0,.43], .026, accent);
    }
  });
  if (has('brood') || has('twins')) {
    const n = has('brood') ? 3 : 2;
    repeat(n, i => {
      const x = (i - (n-1)*.5) * (n === 3 ? .72 : .917), b = .717+.181*i;
      if (has('twins')) curve('secondary-neck-' + i, body, [[0,u,.116,.13],[x*1.846,u+.034,.023,.131],
        [x*2.121,u+.502,.201,.105]], accent);
      const f = n === 3 ? x : x*2.12, g = n === 3 ? b : u+.503;
      oval('hatchling-' + i, accent, [f,g,.304], [.214,.21,.238]);
      oval('hatchling-snout-' + i, body, [f,g-.079,.459], [.168,.091,.18], 0);
      for (const s of sides) {
        bead('hatchling-eye-' + i + '-' + s, night, [f+s*.094,g+.034,.519], .042);
        plume('hatchling-fin-' + i + '-' + s, [f,g+.037,.174], [f+s*.168,g+.163,.201],
          [f+s*.231,g+.262,.136], .069, body, accent);
      }
    });
  }
  if (has('shield')) {
    twig('buckler', steel, [0,u,v-.16], [0,u,v+.133], .496,.479);
    ring('buckler-rim', 'accent', [0,u,v+.127], .42, plane, .047, gold);
    repeat(6, (i,a) => plume('boss-' + i, [0,u,v+.148], [.151*sin(a),u+.151*cos(a),v+.237],
      [.391*sin(a),u+.391*cos(a),v+.153], .092, body, accent));
    bead('boss', gold, [0,u,v+.198], .128);
  }
  if (has('eclipse') || has('sun') || has('sigil')) {
    const bright = has('sun'), rune = has('sigil'), radius = rune ? 1.157 : .952;
    const center = [0,y+.149,-.686], hue = bright ? gold : rune ? accent : indigo;
    if (!rune) oval('disc', bright ? gold : night, center, [radius,radius,.185], 1);
    ring('corona', 'eye', center, radius+.023, plane, .031, hue);
    repeat(bright ? 13 : 11, (i,a) => {
      const at = (r,da,dz) => [r*sin(a+da),center[1]+r*cos(a+da),center[2]+dz];
      if (rune) box('seal-' + i, 'body', at(radius,.01,.046), [.108,.205,.061], [0,0,-a+PI/4], i%2 ? hue : gold);
      else plume('corona-ray-' + i, at(.851,0,0), at(1.103,.082,0), at(i%2 ? 1.211 : 1.37,bright ? .059 : .226,-.131), .094, hue, accent);
    });
  }
  if (has('rings')) repeat(3, i => {
    ring('wave-' + i, 'glow', [0,.683+.427*i,0], .773+.218*i, [1.441,0,.211*i], .043, accent);
  });
  if (has('bubbles') || has('stones')) repeat(10, (i,a) => {
    const x = 1.097*sin(a),b = .419+.186*sin(a*3),z = .803*cos(a);
    if (has('stones')) {
      twig('crag-' + i, '#5d514b', [x,.159,z], [x*1.156,b+.143,z*1.133], .228,.103);
      box('facet-' + i, 'body', [x*1.087,b,z], [.295,.226,.246], [.241,a,.413], accent);
    } else {
      bead('bubble-' + i, sky, [x,b+.229*i,z], .146+.067*cos(a*3), 'glow');
      bead('reflection-' + i, pearl, [x-.056,b+.229*i+.071,z+.113], .038, 'eye');
    }
  });
  if (has('frame')) {
    const points = [[-.94,.68],[.94,.68],[1.243,1.284],[1.243,2.458],[.692,3.16],[-.692,3.16],[-1.243,2.458],[-1.243,1.284]];
    repeat(points.length, i => {
      const a = [...points[i],-.53],b = [...points[(i+1)%points.length],-.53];
      twig('frame-' + i, steel, a, b, .078,.068);
      box('node-' + i, 'accent', a, [.203,.217,.201], [0,0,i*PI/4], night);
      bead('indicator-' + i, sky, [a[0],a[1],-.426], .047, 'eye');
    });
  }
  for (const s of sides) {
    if (has('antennae')) {
      curve('feeler-' + s, body, [[s*.176,h-.139,z,.063],[s*.501,h+.352,z-.114,.042],
        [s*.744,h+.638,z+.083,.022]], accent);
      bead('sensor-' + s, sky, [s*.744,h+.638,z+.083], .095, 'eye');
    }
    if (has('horns')) curve('horn-' + s, accent, [[s*.186,h-.147,z,.156],
      [s*.492,h+.141,z-.132,.121],[s*.546,h+.565,z-.227,.008]], bone);
    if (has('tusk')) curve('tusk-' + s, bone, [[s*.206,y-.154,z+.232,.077],
      [s*.281,y-.231,z+.512,.056],[s*.308,y+.041,z+.627,.011]], gold);
    if (has('ruff') || has('gills') || has('frill')) repeat(5, i => {
      const t = i/4, frill = has('frill'), r = frill ? .989 : has('gills') ? .736 : .861;
      const a = t * 1.976 + (frill ? .396 : .694);
      const at = (k,dz) => [s*k*sin(a), y+k*cos(a), z+dz];
      plume('ruff-' + s + '-' + i, at(.193,-.074), at(r*.671,-.033),
        at(r,-.264), frill ? .286 : .142, body, accent);
      if (frill || has('gills')) twig('filament-' + s + '-' + i, accent, at(.294,.061), at(r,-.22), .035,.009);
    });
    if (has('shears')) {
      const key = 'pincer-claw-' + s;
      curve(key, body, [[s*.281,u+.214,.172,.137],[s*.778,u-.146,.177,.118],
        [s*.941,u+.03,.627,.153]], accent);
      for (const t of sides) curve(key + '-tip-' + t, accent, [[s*.927,u,.582,.124],
        [s*(.963+t*.164),u+.227,.802,.083],[s*(.984+t*.072),u+.524,.926,.009]], bone);
    }
    if (has('wings') || has('ember') || has('frost')) {
      const wings = has('wings'), fire = has('ember'), n = wings ? (has('gorgon') ? 5 : 6) : 5;
      const key = wings ? 'wing-' + s + '-' : 'halo-' + s + '-';
      if (wings) curve(key + 'spar', body, [[s*.27,2.202,-.212,.127],[s*.937,2.798,-.363,.097],
        [s*1.482,3.294,-.191,.009]], accent);
      repeat(n, i => {
        const t = i/(n-1), x = s*(1.49-.54*t*t), b = wings ? 3.296-2.033*t : 1.927+.892*t;
        const start = [s*.341,wings ? 2.198 : .733,-.164], end = [x,b,-.653];
        if (has('frost')) {
          const mid = [x*.829,b-.258,-.553];
          twig(key + 'ice-' + i, sky, start, mid, .046,.157);
          twig(key + 'tip-' + i, pearl, mid, end, .157,.009);
        } else {
          plume(key + 'fan-' + i, start, [x*.756,.57*b+.827,-.488], end, .238, fire ? coral : body, fire ? gold : accent);
          plume(key + 'rib-' + i, start, [x*.727,.57*b+.827,-.368], [x*.912,b-.049,-.528], .057, accent, bone);
        }
      });
    }
  }
}

function skull(p, y, z, w, snout, r = .102) {
  const { body, accent, is, has, oval, eyes, bead, plume, curve, twig } = p;
  const head = has('skull') ? bone : body, nose = z + snout;
  const low = y - .131, mono = has('mono');
  oval('skull', head, [0,y,z], [w,.397,.422], 2);
  curve('muzzle', head, [[0,y,z+.106,w*.744,.242],[0,low+.051,nose-.126,w*.609,.18],
    [0,low,nose,w*.508,.091]], accent);
  oval('mandible', accent, [0,low-.073,nose-.145], [w*.597,.099,.208]);
  if (mono) {
    oval('socket', night, [0,y+.102,z+.36], [.241,.232,.115]);
    bead('iris', sky, [0,y+.102,z+.433], .177, 'eye');
    oval('pupil', night, [0,y+.102,z+.614], [.037,.118,.029], 0);
    bead('glint', pearl, [-.059,y+.177,z+.591], .031, 'eye');
  } else eyes(w*.463,y+.092,z+.368,r, has('skull') ? coral : gold);
  for (const s of sides) {
    oval('nostril-' + s, night, [s*w*.273,low+.043,nose], [.035,.029,.028], 0);
    if (!mono) plume('brow-' + s, [s*.083,y+.136,z+.42], [s*w*.641,y+.231,z+.327],
      [s*w*1.153,y+.311,z-.039], .068, body, accent);
    if (!has('beak')) repeat(is('viper','cobra') ? 2 : 3, i => {
      const length = i === 0 && is('viper','cobra','boa') ? .236 : .084;
      twig('fang-' + s + '-' + i, bone, [s*w*(.416+i*.054),low-.018,nose-.041-i*.088],
        [s*w*(.418+i*.061),low-.071-length,nose-.011-i*.101], .04,.006);
    });
  }
  if (has('beak')) curve('hook', gold, [[0,low+.049,nose-.173,.211,.129],[0,low,nose+.128,.17,.105],
    [0,low-.284,nose+.212,.013]], night);
}

function upright(raw) {
  const p = design(raw);
  const { body, accent, is, has, oval, twig, curve, sculpt, plume, bead, ring } = p;
  const imp = is('imp'), large = is('monitor'), hook = is('basilisk');
  const y = imp ? 2.174 : large ? 2.663 : 2.476;
  const z = hook ? .337 : .261;
  const w = imp ? .573 : large ? .629 : .458;
  sculpt('torso', [[0,.76,-.104,w*.55,.209],[0,1.114,-.053,w*.848,.421],
    [0,1.469,.029,w,.409],[0,y-.736,.069,w*.936,.397],[0,y-.259,.174,.217,.216]],
    body, { radial: 12, steps: 12, ventral: accent, ventralAxis: front });
  curve('tail', body, [[0,1.096,-.161,.302],[-.651,.571,-.548,.206],
    [-1.098,.371,-.013,.139],[-1.156,.502,.642,.076],[-.896,.705,.923,.012]], accent);
  repeat(5, i => {
    const u = 1.125+i*.148;
    oval('scute-' + i, i%2 ? accent : body, [0,u,.404], [.262+.056*sin(i*.776),.107,.063], 0);
    if (is('thorn') || hook) plume('nape-' + i, [0,u+.244,-.138], [.126,u+.467,-.442],
      [0,u+.661,-.861], .132, body, accent);
  });
  for (const s of sides) {
    const x = s*(imp ? .489 : .44), k = .692+s*.116;
    curve('thigh-' + s, body, [[s*.189,1.071,.043,.202],[x,.801,k-.283,.242],
      [s*.572,.424,.011,.133],[s*.554,.209,.177,.106]], accent);
    oval('foot-' + s, body, [s*.546,.204,.328], [.181,.107,.226]);
    repeat(3, i => twig('toe-' + s + '-' + i, bone, [s*(.432+i*.105),.207,.47],
      [s*(.396+i*.146),.113,.752-.073*Math.abs(i-1)], .057,.008));
    const b = y-.601, h = imp ? b-.188 : b-.488-.147*s;
    const key = s === 1 ? 'hand-1-scale-' : 'forepaw-';
    curve(key + 'arm', body, [[s*.266,b,.039,.18],[s*.686,b-.194,.076,.171],
      [s*.869,h,.304,.116],[s*.736,h+.08,.692,.139]], accent);
    if (has('brace')) ring(key + 'cuff', 'accent', [s*.793,h+.053,.534], .16, [.043,-.31*s,0], .048, gold);
    oval(key + 'palm', accent, [s*.736,h+.067,.676], [.179,.146,.122], 0);
    repeat(3, i => curve(key + 'digit-' + i, accent, [[s*(.631+.096*i),h+.081,.728,.061],
      [s*(.579+.146*i),h+.044,.883,.051],[s*(.607+.124*i),h-.168,.962,.007]], bone, vertical, 6));
    if (is('thorn') || large) repeat(3, i => twig('elbow-spike-' + s + '-' + i, accent,
      [s*(.456+.13*i),b-.107*i,.097], [s*(.719+.152*i),b+.294-.162*i,.086], .116,.006));
    if (is('iguana')) repeat(4, i => plume('dewlap-' + s + '-' + i,
      [s*.131,y-.221,z+.126], [s*(.16+.069*i),y-.34,z+.115],
      [s*(.051+.076*i),y-.695+.068*i,z+.232], .105, body, accent));
  }
  skull(p,y,z,imp ? .562 : .451,hook ? .768 : .604,imp ? .134 : .108);
  extras(p,y,z,y+.389,y-.81,.479);
}

function crawler(raw) {
  const p = design(raw);
  const { body, accent, is, has, oval, twig, curve, plume, bead, ring, eyes } = p;
  const crocodilian = is('caiman','gharial'), thin = is('gharial');
  const gecko = is('gecko'), camouflage = is('chameleon'), sail = has('sail');
  const base = crocodilian ? .866 : gecko ? 1.012 : 1.124;
  const y = crocodilian ? (has('bands') ? 1.789 : 1.477) : camouflage ? 1.845 : is('monitor') ? 1.877 : 1.719;
  const w = crocodilian ? .613 : .506;
  oval('trunk', body, [0,base,-.026], [w,.464,.806], 2);
  curve('neck', body, [[0,base-.019,.116,w*.812],[0,base+.161,.439,.381],
    [0,y,.443,.311]], accent);
  if (camouflage) {
    const points = Array.from({ length: 17 }, (_,i) => {
      const t = i / 16, a = -.439 + t * 2.71 * PI, radius = .911-.786*t;
      return [.512 + radius * sin(a),1.632-radius*cos(a),-.728-.387*t,.177-.143*t];
    });
    curve('spiral-tail',body,points,accent,front,10);
  } else {
    curve('long-tail', body, [[0,base,-.447,.303],[.462,base-.117,-.919,.239],
      [.993,base-.161,-.866,.148],[1.326,base+.053,-.351,.088],[1.061,base+.509,-.088,.011]], accent);
  }
  if (is('monitor')) {
    for (const s of sides) curve('fork-' + s, coral, [[0,y-.256,1.031,.032],
      [-.172,y-.279,1.316,.025],[-.312+s*.087,y-.287,1.482,.008]], coral);
  }
  if (has('bands')) {
    // The catalogue text specifies thirteen abdominal stripes.
    repeat(13, i => {
      const t = i/12, y = base-.312+.362*t, z = .344+.464*t;
      curve('belly-stripe-' + i, i%2 ? gold : night,
        [[-.329,y,z-.188,.016],[0,y-.067,z,.017],[.329,y,z-.188,.016]], i%2 ? gold : night, vertical, 6);
    });
  }
  if (sail || has('spines') || has('rainbow')) repeat(7, i => {
    const t = i/6, hue = has('rainbow') ? spectrum[i] : accent;
    const rise = sail ? 1.188 : .874;
    const from = [0,base+.266,.266-t*.989], tip = [0,base+rise+.403*sin(t*PI),.119-t*1.387];
    plume('dorsal-fin-' + i, from, [.054,base+.819,.153-t*1.184], tip, sail ? .206 : .117, body, hue);
    if (sail) twig('fin-ray-' + i, hue, from, tip, .053,.012);
  });
  for (const s of sides) {
    for (const t of sides) {
      const z = .461*t, dz = s*t*.119, key = 'foot-' + s + '-' + t + '-';
      curve(key + 'limb', body, [[s*w*.562,base,z,.192],[s*.822,base*.712,z-.069*t,.174],
        [s*.713,.274,z+dz,.127]], accent);
      oval(key + 'palm', body, [s*.714,.212,z+dz+.082], [.196,.101,.181], 0);
      const n = has('dimples') && s===1 && t===1 ? 4 : 3;
      repeat(n, i => {
        const dx = (i-(n-1)*.5)*.119;
        const end = [s*(.754+dx*1.476),.127,z+dz+.409-.508*Math.abs(dx)];
        twig(key + 'toe-' + i, accent, [s*(.715+dx),.192,z+dz+.146], end, .058,gecko ? .064 : .012);
        if (gecko) bead(key + 'pad-' + i, accent, end, .073);
        if (has('dimples')) bead(key + 'pore-' + i, night, [s*(.715+dx),.241,z+dz+.168], .029);
      });
    }
    if (crocodilian) repeat(6, i => {
      const t = i / 5;
      oval('back-plate-' + s + '-' + i, i%2 ? accent : body, [s*.254,base+.379-.131*t*t,.19-.839*t],
        [.177,.107,.137], 0);
    });
    if (has('spots')) repeat(6, (i,a) => bead('spot-' + s + '-' + i, accent,
      [s*.437,base+.17*sin(a),.367*cos(a)], .098));
  }
  if (crocodilian) {
    const r = thin ? .158 : .313;
    oval('braincase', body, [0,y,.439], [.492,.329,.422], 2);
    curve('lower-jaw', night, [[0,y-.168,.45,.364,.154],[0,y-.265,.935,r,.08],[0,y-.428,1.413,r,.053]], body);
    curve('long-rostrum', body, [[0,y,.451,.421,.226],[0,y-.037,.867,r,.099],
      [0,y-.119,1.225,r,.084],[0,y-.082,1.429,r+.034,.076]], accent);
    eyes(.291,y+.132,.737,.092);
    for (const s of sides) {
      bead('nostril-' + s, night, [s*r*.601,y-.033,1.436], .044);
      repeat(8, i => {
        const t = i / 7, x = s*r*.857, z = .746+.652*t;
        const low = y-.253-.124*t;
        const high = y-.082-.086*t;
        twig('tooth-' + s + '-' + i, bone, [x,i%2 ? low : high,z], [x,i%2 ? low+.131 : high-.132,z+.012], .042,.005);
      });
    }
  } else {
    skull(p,y,.467,.489,gecko ? .489 : .644, camouflage ? .148 : .113);
    if (camouflage) {
      curve('tongue', coral, [[0,y-.258,.967,.055],[-.312,y-.296,1.293,.039],[-.788,y-.163,1.382,.069]], '#fd99aa');
      for (const s of sides) ring('eye-rim-' + s, 'body', [s*.227,y+.096,.825], .19, plane, .033, body);
    }
  }
  extras(p,y,.458,y+.362,base+.111,.811);
}

function serpent(raw) {
  const p = design(raw);
  const { body, accent, is, has, sculpt, curve, plume, twig, bead, oval } = p;
  const boa = is('boa'), hood = is('cobra'), knot = has('knot');
  const y = boa ? 2.341 : 2.582, r = boa ? .36 : .254;
  const points = knot ? [[1.183,.636,.748,.026],[1.172,.874,-.356,.108],
    [.352,1.439,-.773,.14],[-.817,1.641,-.697,.162],[-1.137,1.008,-.148,.178],
    [-.544,.756,.091,.185],[.159,.829,-.087,.194],[.981,.434,-.412,.217]] :
    [[1.176,.916,.536,.038],[1.286,.434,-.191,.152],[.693,.368,-.699,.204]];
  points.push([-.521,.418,-.747,r*.782],[-.947,.432,.314,r*.868],
    [-.243,.416,.819,r],[.616,.597,.54,r],[.737,.996,-.033,r*.93],
    [.14,1.271,-.281,r*.916],[-.281,1.752,-.127,r*.842],[-.095,y-.339,.227,r*.764],[0,y,.367,r*.689]);
  sculpt('serpentine-body', points, body, { radial: hood ? 11 : 14, steps: knot ? 61 : 47,
    tip: accent, ventral: bone, ventralAxis: front });
  for (const s of sides) {
    if (hood) repeat(5, i => {
      const t = i/4;
      plume('hood-' + s + '-' + i, [0,y-.12,.161], [s*.422,y+.22-.916*t,.073],
        [s*(.579+.378*sin(PI*t)),y+.264-1.084*t,-.017], .206, body, i%2 ? accent : body);
      if (i%2 === 0) twig('hood-rib-' + s + '-' + i, accent, [s*.127,y-.129,.21],
        [s*(.561+.34*sin(PI*t)),y+.239-1.006*t,.031], .048,.008);
    });
    if (has('gorgon')) repeat(3, i => {
      const a = .387+i*.556, x = s*(.368+.589*sin(a)), b = y+.839*cos(a);
      const key = 'snake-' + s + '-' + i;
      curve(key, body, [[0,y,.142,.099],[s*.442,b-.241,-.26,.074],
        [x,b,-.173,.068],[x*.948,b+.091,.136,.067]], accent, vertical);
      oval(key + '-head', accent, [x*.948,b+.114,.159], [.132,.105,.149], 0);
      for (const t of sides) twig(key + '-eye-' + t, gold, [x*.948+.056*t,b+.139,.266],
          [x*.948+.056*t,b+.139,.304],.026,.009,'eye');
    });
    curve('forked-tongue-' + s, coral, [[0,y-.258,.906,.035],[0,y-.338,1.147,.023],
      [s*.118,y-.263,1.347,.011]], coral);
    if (is('viper')) plume('temple-' + s, [s*.212,y,.356], [s*.446,y+.154,.218],
      [s*.639,y+.321,-.122], .134, body, accent);
  }
  if (has('rattle')) repeat(6, i => bead('rattle-' + i, i%2 ? gold : body,
    [1.189-.041*i,.858+.113*i,.507+.046*i], .118-.011*i));
  if (has('bands')) repeat(7, i => {
    const a = .17+.35*i;
    curve('stripe-' + i, night, [[-.168+.936*cos(a),.133,.09+.687*sin(a),.028],
      [-.168+1.151*cos(a),.426,.097+.996*sin(a),.055],
      [-.168+.898*cos(a),.724,.102+.672*sin(a),.043]], accent);
  });
  skull(p,y,.382,boa ? .5 : .451,.642);
  extras(p,y,.382,y+.383,y-.614,.381);
}

function maw({ body, accent, curve, oval, twig, bead, ring }, y, z, radius) {
  oval('buccal-chamber', night, [0,y,z], [radius,radius,.187], 1);
  ring('outer-jaws', 'body', [0,y,z+.047], radius, plane, .093, body);
  ring('inner-jaws', 'body', [0,y,z+.128], radius*.738, plane, .044, coral);
  repeat(12, (i,a) => {
    const at = (r,dz,b = 0) => [r*sin(a+b),y+r*cos(a+b),z+dz];
    twig('incisor-' + i, bone, at(radius*.853,.125), at(radius*(i%2 ? .514 : .384),.253,.111), .05,.007);
  });
  bead('palate', accent, [0,y,z+.183], .076, 'eye');
}

function orbital(raw) {
  const p = design(raw);
  const { has, is, body, accent, curve, oval, plume, bead, twig, ring, box, eyes } = p;
  const jelly = is('jelly'), ray = is('ray'), snail = is('ammonite');
  const y = ray ? 2.097 : jelly ? 2.308 : snail ? 1.939 : 2.015;
  const z = snail ? .546 : .134;
  if (snail) {
    const segments = Array.from({ length: 22 }, (_,i) => {
      const t = i/21, a = .127 + 3.926*PI*t, r = .11+.867*t;
      return [r*sin(a),y+r*cos(a)-.026,-.206,.072+.24*t,.143+.174*t];
    });
    curve('shell', body, segments, accent, front, 12);
    repeat(15, i => {
      const [x,b,w,r] = segments[i+6];
      twig('suture-' + i, bone, [x,b,w], [x*1.204,b+(b-y)*.179,w+r*.88], .037,.093);
    });
    oval('mantle', body, [0,y-.526,.362], [.398,.755,.392], 2);
  } else if (jelly) {
    const umbrella = has('axis');
    oval('bell', body, [0,y+.223,z-.041], [.793,umbrella ? .297 : .553,.667], 2);
    ring('bell-rim', 'accent', [0,y+.028,z], .713, undefined, .068, accent);
    repeat(10, (i,a) => {
      const end = [sin(a)*.724,y+.088,z+cos(a)*.608];
      curve('canal-' + i, body, [[0,y+.659,z,.034],
        [.516*sin(a),y+.618,z+.441*cos(a),.043],[...end,.062]], accent, front, 6);
    });
  } else if (ray) {
    for (const s of sides) {
      const key = 'wing-' + s + '-ray-';
      curve(key + 'ridge', body, [[s*.133,y,-.067,.248],[s*.868,y+.327,-.147,.211,.131],
        [s*1.425,y+.612,-.323,.023]], accent, vertical);
      repeat(7, i => {
        const t = i/6;
        plume(key + 'pleat-' + i, [s*.151,y+.084,-.041], [s*.796,y+.249-.416*t,-.254],
          [s*(1.434-.803*t*t),y+.62-t*1.376,-.422], .266, body, i%2 ? accent : body);
      });
    }
    curve('barbed-tail', body, [[0,y,-.126,.281],[-.117,1.267,-.429,.157],
      [-.546,.747,-.367,.081],[-.498,.413,.161,.046],[-.237,.721,.467,.01]], accent);
    oval('trunk', body, [0,y-.054,0], [.656,.444,.403], 2);
  } else {
    curve('tadpole-tail', body, [[0,y,-.016,.393],[.207,1.236,-.164,.241],
      [.766,.671,-.423,.181],[.39,.361,-.023,.102],[-.276,.326,.327,.025]], accent);
    for (const s of sides) plume('fluke-' + s,[.526,.612,-.145],[.079,.612+s*.206,.097],
      [-.554,.382+s*.199,.332],.171,body,accent);
    oval('sac', body, [0,y-.239,-.049], [.511,.712,.527], 2);
    for (const s of sides) {
      const key = 'larval-arm-' + s;
      curve(key, body, [[s*.253,y-.223,.134,.106],[s*.703,1.576,.135,.084],
        [s*.812,1.832,.478,.098]], accent);
      repeat(3, j => {
        const end = [s*(.817+.092*(j-1)),1.989,.714-.042*Math.abs(j-1)];
        twig(key + '-digit-' + j, accent, [s*.817,1.832,.476], end, .037,.024);
        bead(key + '-pad-' + j, sky, end, .049, 'eye');
        plume(key + '-sail-' + j, [s*.338,1.846,.053], [s*.572,1.956+j*.046,-.14],
          [s*(.993-.083*j),2.229+j*.167,-.195], .158, body, accent);
      });
    }
  }
  if (jelly || snail || has('umbrella')) {
    const n = jelly ? 8 : 5;
    repeat(n, (i,a) => {
      const x = sin(a), z = cos(a);
      curve('tendril-' + i, body, [[x*.388,y-.149,z*.304,.091],[x*.642,y-.659,z*.543,.109],
        [x*.814+.104,.767+.108*z,z*.847,.046],[x*.951,.497+.274*sin(3*a),z*.497,.009]], accent, front, 7);
    });
  }
  oval('cephalon', has('skull') ? bone : body, [0,y,z+.246], [.466,.447,.396], 2);
  if (has('mono')) {
    ring('optic-rim', 'dark', [0,y,z+.589], .224, plane, .083, night);
    bead('optic', accent, [0,y,z+.652], .192, 'eye');
    oval('pupil', night, [0,y,z+.824], [.082,.124,.052], 0);
    bead('glint', pearl, [-.054,y+.048,z+.886], .035, 'eye');
  } else {
    eyes(.204,y+.081,z+.581,.127);
    if (has('maw')) maw(p,y-.259,z+.521,.221);
    else p.grin(.102,y-.123,z+.599);
  }
  if (has('spiral')) {
    curve('psychic-whorl', sky, Array.from({ length: 18 },(_,i) => {
      const a = i*.712, r = .074+i*.027;
      return [r*sin(a),1.248+r*cos(a),1.127,.026];
    }), gold, front, 6, 'eye');
  }
  if (has('citadel')) {
    repeat(5, i => {
      const x = (i-2)*.352, b = y+.511+.291*cos(i*PI);
      box('tower-' + i, 'body', [x,b,-.157], [.254,.947,.283], plane, steel);
      twig('cap-' + i, gold, [x,b+.47,-.157], [x,b+.714,-.157], .191,.012);
      repeat(3, j => box('window-' + i + '-' + j, 'eye', [x,b+.112*j,.001], [.114,.049,.042], plane, sky));
    });
  }
  if (has('umbrella')) {
    repeat(9, (i,a) => plume('canopy-' + i, [0,y+.683,z], [.317*sin(a),y+.61,z+.317*cos(a)],
      [.924*sin(a),y+.126,z+.851*cos(a)], .218, body, accent));
  }
  if (has('axis')) {
    twig('fulcrum', steel, [0,.421,0], [0,2.081,0], .026,.123);
    twig('crossbar', steel, [-1.167,1.649,0], [1.167,1.649,0], .042);
    for (const s of sides) {
      twig('suspension-' + s, gold, [s*1.146,1.667,0], [s*1.146,.934,0], .013);
      oval('pan-' + s, gold, [s*1.146,.898,0], [.318,.061,.318]);
    }
  }
  if (has('spines')) repeat(8,(i,a) => twig('spine-' + i, accent, [.554*sin(a),y+.371,.514*cos(a)],
    [1.017*sin(a),y+.73,.981*cos(a)], .092,.009));
  extras(p,y,z+.214,y+.48,1.237,.631);
}

function annelid(raw) {
  const p = design(raw);
  const { is, has, body, accent, oval, bead, ring, twig, curve, sculpt, plume, eyes } = p;
  const grub = is('grub'), leech = is('leech'), mawOpen = has('maw');
  const y = grub ? 1.984 : leech ? 2.329 : 2.198;
  const z = grub ? .348 : .422;
  const w = grub ? .558 : .424;
  const n = grub ? 9 : leech ? 12 : 10;
  // Vary the orientation of each annulus along the body rather than
  // stacking spheres down a vertical column.
  const at = t => {
    if (grub) return [.572*sin(PI*t*1.68)*(1-t), .484+1.076*t*t, -.895+1.158*t];
    if (leech) return [-.567*sin(PI*t*2.091)*(1-t*.496),.454+1.417*t,-.585+.716*t];
    return [.52*sin(PI*t*1.957),.492+1.291*t,-.674+.984*t];
  };
  const radius = t => grub ? .281+.187*t : leech ? .16+.127*t : .219+.176*t;
  const base = Array.from({length:n},(_,i) => [...at(i/(n-1)),radius(i/(n-1))]);
  base.push([0,y,z,w*.659]);
  sculpt('trunk', base, body, { radial: 10, steps: 22, tip: accent, ventral: bone, ventralAxis: front });
  repeat(n, i => {
    const t = i/(n-1), r = radius(t), [x,b,q] = at(t);
    const c = has('bands') && i%2 ? night : i%3 ? body : accent;
    oval('annulus-' + i, c, [x,b,q], [r*1.125,r*.856,r*1.062], 1);
    if (has('spines') || has('sail')) {
      const lift = has('sail') ? .807 : .534;
      plume('barb-' + i, [x,b,q-r*.721], [x+.151,b+.312,q-r*1.224],
        [x+.146,b+lift,q-r*1.693], has('sail') ? .185 : .118, body, accent);
    }
    if (i%2) for (const s of sides) {
      const k = 'proleg-' + s + '-' + i;
      if (grub) curve(k, body, [[x+s*r*.437,b,q,.106],[x+s*r*1.319,b-.022,q+.219,.116],
        [x+s*r*1.422,b-.279,q+.261,.033]], accent);
      if (has('spots')) bead('mark-' + k, gold, [x+s*r*.897,b+.063,q+r*.522], .067);
      if (has('brace')) ring('brace-' + k, 'accent', [x+s*r*1.342,b-.071,q+.225], .107, undefined, .025, steel);
    }
  });
  oval('head', body, [0,y,z], [w,.427,.448], 2);
  if (mawOpen) {
    maw(p,y-.065,z+.344,.306);
    for (const s of sides) bead('eye-' + s, sky, [s*.218,y+.294,z+.229], .081, 'eye');
  } else if (has('mono')) {
    oval('ocellus', accent, [0,y,z+.356], [.282,.244,.177]);
    bead('pupil', night, [0,y,z+.487], .127);
    bead('iris', sky, [0,y+.033,z+.596], .058, 'eye');
  } else {
    eyes(w*.486,y+.064,z+.383,grub ? .131 : .118);
    if (has('beak')) curve('beak', gold, [[0,y-.071,z+.304,.137],[0,y-.097,z+.559,.112],
      [0,y-.312,z+.647,.012]], night);
    else p.grin(.151,y-.099,z+.429);
    if (leech) for (const s of sides) twig('mandible-' + s, bone, [s*.203,y-.184,z+.272], [s*.117,y-.31,z+.527], .073,.009);
  }
  if (has('cross') || has('fork')) {
    const y = 1.182;
    for (const s of sides) {
      const a = has('cross') ? [-s*.436,y-.332,.636] : [0,y,.636];
      twig('glyph-' + s, gold, a, [s*.431,y+.324,.642], .067,.019,'eye');
    }
    if (has('fork')) twig('glyph-base',gold,[0,y,.636],[0,y-.416,.633],.067,.019,'eye');
  }
  if (has('tendrils')) repeat(9,(i,a) => {
    const x = sin(a), dy = cos(a);
    curve('tendril-' + i, body, [[x*.27,y+dy*.238,z-.037,.104],
      [x*.724,y+dy*.686,z-.246,.122],[x*1.129+.214*dy,y+dy*1.109-.194*x,z+.068,.064],
      [x*1.238,y+dy*1.224,z+.539,.012]], accent, front, 7);
  });
  extras(p,y,z,y+.409,y-.694,.614);
}

export const scaleBuilders = {
  'scale9-orbit': orbital, 'scale9-stride': upright,
  'scale9-crawl': crawler, 'scale9-coil': serpent, 'scale9-grub': annelid
};
