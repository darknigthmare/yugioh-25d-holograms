// Original effigies for the Fairy catalogue. Recessed eyes, hems, antennae
// and filigree are geometry so they work both on the board and in portraits.
const ivory = '#fff2d6', gold = '#ffc351', amber = '#dd8441', ink = '#192039';
const cream = '#ffcfaa', rose = '#ee5c82', green = '#58ab79', ice = '#9beaff';
const silver = '#dbe5ff', violet = '#573363', red = '#c13a46';
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const among = (x, ...values) => values.includes(x);
function repeat(count, add) {
  for (let i = 0; i < count; i++) add(i, 2 * PI * i / count);
}

// Pair of feathered, membranous or folded wings. Names keep each layer on
// its moving side, including the inner quills and seam stitches.
function wings(p) {
  const { wing, pose, accent, body, plume, plate, curve, bead, oval, twig, kind } = p;
  if (wing === 'none') return;
  const bank = among(pose,'leap','dance','tilted','glide') ? .264 :
    among(pose,'sway','toss','reach','spin') ? -.291 : 0;
  const short = among(kind,'puff','egg','wisp','bear','rabbit','cat','penguin','sprite');
  for (const s of sides) {
    const key = 'wing-' + s + '-';
    const root = [s*.28,2.25,-.2];
    const y = 2.711 + bank*s - (short ? .218 : 0);
    const x = short ? .781 : .894;
    const high = wing === 'flare' || wing === 'six';
    const fold = wing === 'fold';
    const tip = y + (high ? .976 : fold ? -.138 : .576);
    const pale = among(wing,'feather','flare','fold','six','seam');
    const tone = pale ? ivory : body;
    if (among(wing,'fin','bat','paper')) {
      const dark = wing === 'bat';
      const h = dark ? .57 : .339;
      const outline = dark ?
        [[.213,-.33],[.762,.124],[1.161,h],[1.522,.354],[1.349,.164],
          [1.534,-.584],[1.252,-.461],[1.04,-.782],[.801,-.558],[.676,-.963],[.35,-.661]] :
        wing === 'fin' ? [[.201,-.338],[.89,.245],[1.523,h],[1.198,.068],
          [1.421,-.408],[1.108,-.286],[1.196,-.939],[.831,-.552],[.371,-.63]] :
          [[.295,-.77],[.361,.125],[1.531,.669],[1.022,-.233],[1.321,-.797],[.671,-.486]];
      plate(key+'sail',dark ? violet : body,[0,y,-.513],outline,s,.11,'body');
      for (const [i,j] of (dark ? [[2,5],[2,7],[1,9]] : [[1,2],[1,4],[1,wing === 'fin' ? 6 : 5]])) {
        const [ax,ay] = outline[i], [bx,by] = outline[j];
        twig(key+'rib-'+j,accent,[s*ax,y+ay,-.41],[s*bx,y+by,-.402],.048,.011);
      }
    }
    curve(key+'arm',tone,[[...root,.128],[s*x,y,-.39,.131],[s*(fold ? 1.062 : 1.41),
      tip,-.581,.017]],accent);
    if (among(wing,'fin','bat','paper')) continue;
    if (wing === 'mist') {
      repeat(5,i => {
        const up = i*.182;
        oval(key+'vapor-'+i,i%2 ? silver : accent,[s*(.552+.194*i),y-.53+up,-.459],
          [.233,.253+.089*sin(i),.296],0);
      });
      plume(key+'stream',[s*.317,y-.422,-.612],[s*1.063,y-.942,-.427],
        [s*1.282,y-.625,-.162],.109,body,silver);
      continue;
    }
    if (wing === 'moth' || wing === 'petal') {
      const round = wing === 'moth';
      repeat(round ? 2 : 4,i=>{
        const a = i*(round ? 1.16 : .599);
        const f = [.271*s,2.226,-.35];
        const m = [s*(.698+.352*sin(a)),y-.354+.347*cos(a*2.13),-.41];
        const e = [s*(1.318+.172*sin(a)),tip-i*(round ? 1.88 : .593),-.562];
        plume(key+'lobe-'+i,f,m,e,round ? .39 : .246,i%2 ? body : accent,i%2 ? accent : ivory);
        plume(key+'vein-'+i,[f[0],f[1],-.287],[m[0],m[1],-.349],[e[0]*.911,e[1],-.449],.053,body,gold);
        if (round) {
          oval(key+'spot-'+i,ink,m.map((n,j)=>j===2?-.335:n),[.136,.187,.049],0);
          bead(key+'pearl-'+i,accent,[m[0],m[1],-.287],.091,'eye');
        }
      });
      continue;
    }
    const rays = wing === 'ray', glass = wing === 'crystal';
    const n = wing === 'six' ? 9 : rays ? 4 : short ? 4 : 6;
    repeat(n,i=>{
      const t = i/(n-1);
      const h = y-.54*t;
      const m = x*(1-.554*t);
      const span = (short ? 1.29 : 1.48) - t*t*.46;
      const b = [s*m,h,-.399-.112*t];
      const end = fold ? [s*(1.018-.512*t),1.282-.673*t,-.672] :
        [s*(span+(i%2 ? -.072 : 0)),tip-(wing === 'six' ? 2.453 : 1.375)*t,-.677-.18*t];
      if (rays || glass) {
        const u = end[0]*s;
        plate(key+'facet-'+i, i%2 ? body : accent,[0,0,b[2]-.038],
          [[.365,2.25],[m,h+.127],[u,end[1]],[u-.15,end[1]-.328],[m,h-.163]],s,.098,'body');
        twig(key+'bevel-'+i,gold,b,end.map((v,j)=>j===2 ? b[2]+.077 : v),.048,.012);
      } else {
        const mid = [s*(m*.487+span*.513),h*.529+end[1]*.471+.058,-.44-t*.131];
        plume(key+'flight-'+i,b,mid,end,.154,ivory,i%3 ? accent : silver);
        if (wing === 'seam') {
          repeat(3,j=>twig(key+'thread-'+i+'-'+j,ink,[mid[0]+s*.078*j,mid[1]-.054,-.406],
            [mid[0]+s*.078*j,mid[1]+.021,-.406],.012));
        }
      }
      if (wing === 'six' && i%3 === 0) curve(key+'tier-'+i,body,[[...root,.09],
        [s*.708,h,-.372,.111],[end[0]*.93,end[1],-.527,.033]],gold);
    });
    if (pale && wing !== 'six') repeat(3,i=>plume(key+'covert-'+i,
      [s*.337,2.217,-.244],[s*(x-.122*i),y-.173*i,-.292],
      [s*(x+.293),y+.269-.358*i,-.362],.117,accent,ivory));
  }
}

function star(p, key, x,y,z,r,c,n=5) {
  const outline = [];
  repeat(2*n,(i,a)=>outline.push([sin(a)*r*(i%2 ? .459 : 1), cos(a)*r*(i%2 ? .459 : 1)]));
  p.plate(key,c,[x,y,z],outline,1,.066);
}

function gems(p, key, x,y,z,r,c,mat='accent') {
  p.plate(key,c,[x,y,z],[[0,r],[r*.582,0],[0,-r],[-r*.582,0]],1,.076,mat);
}

function wreath(p, key, [x,y,z],r,c,count) {
  repeat(count,(i,a)=>p.plume(key+'-'+i,[x+r*.56*sin(a),y+r*.56*cos(a),z],
    [x+r*.817*sin(a+.128),y+r*.817*cos(a+.128),z+.046],
    [x+r*sin(a),y+r*cos(a),z],r*.161,c,p.accent));
}

function crown(p,[x,y,z],scale=1,key='head') {
  const { head, body, accent, plume, bead, curve, twig, oval, ring, plate } = p;
  const pt=(a,b,c)=>[x+a*scale,y+b*scale,z+c*scale];
  if (head==='bald' || head==='round' || head==='grin' || head==='beak') return;
  if (among(head,'crown','helm','mask','tiara','mitre')) {
    const regal = head==='crown' || head==='mitre';
    plate(key+'-coronet',gold,pt(0,.153,.305),[
      [-.34,.114],[-.196,.033],[0,.196],[.196,.033],[.34,.114],[.247,-.06],[0,-.159],[-.244,-.067]
    ].map(v=>v.map(n=>n*scale)),1,.045);
    gems(p,key+'-gem',...pt(0,.215,.364),.111*scale,accent,'eye');
    if (head!=='tiara') {
      for (const s of sides) plume(key+'-guard-'+s,pt(s*.285,.168,.132),
        pt(s*.338,.067,.207),pt(s*.286,-.342,.169),.127*scale,body,accent);
    }
    if (regal) {
      for(const i of [-1,0,1]) twig(key+'-spire-'+i,gold,pt(i*.201,.26,.092),
        pt(i*.29,(head==='mitre' ? .758 : .627)-Math.abs(i)*.137,.023),.1*scale,.021*scale);
    } else if(head!=='tiara') plume(key+'-fin',pt(0,.228,.271),
      pt(0,.509,.108),pt(0,.547,-.425),.12*scale,accent,gold);
  } else if (among(head,'cap','hat','hood')) {
    const hood=head==='hood';
    const tall=head==='hat';
    curve(key+'-cap',body,[[...pt(0,hood ? -.104 : .259,-.068),.438*scale],
      [...pt(0,.354,-.081),.396*scale],[...pt(tall ? .092 : .025,tall ? .718 : .506,-.132),.178*scale],
      [...pt(tall ? .319 : .066,tall ? .986 : .567,-.192),.024*scale]],accent);
    if (!hood) {
      ring(key+'-trim','accent',pt(0,.283,-.062),(tall ? .579 : .381)*scale,undefined,.041*scale,gold);
      oval(key+'-brim',accent,pt(0,.284,tall ? 0 : .259),[tall ? .59 : .36,.049,tall ? .551 : .297].map(k=>k*scale),1);
    }
  } else if (among(head,'halo','glow','spiral','hept','eye','heart','star')) {
    const vertical=among(head,'hept','eye','star');
    ring(key+'-halo','eye',pt(0,.547,0),.369*scale,vertical ? [0,0,0] : [1.32,0,0],.027*scale,accent);
    if (head==='star') star(p,key+'-crest',...pt(0,.55,.072),.181*scale,gold);
    if (head==='eye') bead(key+'-eye',ice,pt(0,.552,.067),.136*scale,'eye');
    if (head==='hept')repeat(7,(i,a)=>gems(p,key+'-socket-'+i,...pt(.379*sin(a),.548+.379*cos(a),0),.091*scale,gold));
    if (head==='heart') for (const s of sides)bead(key+'-heart-'+s,rose,pt(s*.072,.552,.051),.101*scale);
    if (head==='spiral')ring(key+'-orbit','accent',pt(.12,.421,0),.273*scale,[1.047,.282,.347],.025,gold);
  } else {
    const horn=head==='horn'||head==='thorn';
    const curl=head==='curl'||head==='clown';
    const long=head==='braid'||head==='long';
    const tone=horn ? gold : head==='sprout' ? green : accent;
    for(const s of sides) {
      if (curl) {
        oval(key+'-bun-'+s,tone,pt(s*.322,.219,-.065),[.184,.199,.189].map(k=>k*scale),1);
        ring(key+'-coil-'+s,'accent',pt(s*.379,.198,.112),.094*scale,[0,0,0],.027*scale,gold);
      } else if (long) {
        if (head==='braid') repeat(5,i=>bead(key+'-plait-'+s+'-'+i,i===4 ? gold : tone,
          pt(s*(.312+.036*sin(i*2)),.125-.171*i,-.014),(.14-i*.013)*scale));
        else plume(key+'-ear-'+s,pt(s*.192,.203,-.029),pt(s*.329,.581,-.027),
          pt(s*.544,.949,-.082),.176*scale,body,rose);
      } else {
        const endX=horn ? .489 : head==='crest' ? .151 : .447;
        plume(key+'-diadem-'+s,pt(s*.093,.241,0),pt(s*.315,.391,0),
          pt(s*endX,horn ? .779 : .586,-.178),.124*scale,tone,horn ? ivory : body);
        if(head==='fin' || head==='fork') plume(key+'-diadem-low-'+s,pt(s*.264,.118,.083),
          pt(s*.387,.206,.085),pt(s*.567,.32,-.234),.103*scale,accent,ivory);
        if(head==='thorn') twig(key+'-stalk-'+s,body,pt(s*.181,.233,.15),
          pt(s*.157,.438,.32),.053*scale,.011);
      }
    }
  }
}

// The head is a closed loft with a tapered chin and a broader brow. Curls,
// hoods and hair fall behind the cheeks instead of obscuring the eyes.
function face(p,[x,y,z],k,key='head') {
  const { kind, head, accent, body, curve, plume, oval, bead, twig } = p;
  const mask=among(head,'mask','helm') || among(kind,'giant','clock');
  const long=key==='head' && among(kind,'empress','sylph','matron','soprano','choir','prima','dancer');
  const dark=among(kind,'giant','mantle') || p.wing==='bat';
  const cloth=dark ? body : accent;
  const skin=mask ? ink : dark ? '#e5ccdb' : among(kind,'monk','rider','hunter') ? '#d49a72' : cream;
  const at=(a,b,c)=>[x+a*k,y+b*k,z+c*k];
  curve(key+'-face',skin,[[...at(0,-.364,.076),.056*k,.112*k],[...at(0,-.211,.049),.247*k,.268*k],
    [...at(0,-.058,.04),.337*k,.321*k],[...at(0,.155,0),.332*k,.297*k],
    [...at(0,.307,0),.226*k,.239*k],[...at(0,.343,0),.106*k,.127*k]],skin,[1,0,0],10);
  if (head!=='bald') oval(key+'-hair',mask ? body : cloth,at(0,.125,-.076),
    [.379*k,.311*k,.373*k],1);
  for(const s of sides){
    const id=key+'-'+s;
    const h=mask ? .019 : -.068;
    oval(id+'-socket',mask ? accent : ink,at(s*.141,h,.324),[(mask ? .103 : .074)*k,
      (mask ? .035 : .082)*k,.037*k],0,mask ? 'eye' : 'dark');
    if (!mask) {
      bead(id+'-glint',ivory,at(s*.13,h+.03,.362),.022*k,'eye');
      twig(id+'-brow',dark ? violet : ink,at(s*.08,.032,.34),
        at(s*.224,dark ? .087 : .046,.271),.012*k,.018*k);
      if (head!=='bald') plume(id+'-fringe',at(s*.074,.328,.094),
        at(s*.157,.191,.274),at(s*.278,.022,.263),.117*k,cloth,body);
    }
    if (long && head!=='braid') {
      plume(id+'-lock',at(s*.18,.211,-.143),at(s*.399,-.222,-.139),
        at(s*.646,-1.036,-.472),.196*k,cloth,body);
      plume(id+'-strand',at(s*.172,.241,-.189),at(s*.477,-.371,-.174),
        at(s*.33,-.917,-.23),.117*k,cloth,body);
    }
    if (head==='beak')plume(id+'-gill',at(s*.247,-.159,.124),at(s*.366,-.229,.026),
      at(s*.477,-.393,-.082),.121*k,body,ivory);
  }
  if(head==='beak') twig(key+'-bill',gold,at(0,-.148,.262),at(0,-.253,.53),.132*k,.019*k);
  else if(!mask) {
    curve(key+'-mouth',red,[[...at(-.071,-.195,.322),.009*k],
      [...at(0,-.217,.331),.013*k],[...at(.071,-.195,.322),.009*k]],red,[0,1,0],5);
  } else gems(p,key+'-visor',...at(0,-.154,.315),.175*k,body);
  crown(p,[x,y,z],k,key);
}

function footwork(p,y,k) {
  const { pose, kind, body, accent, curve, oval, twig, plume } = p;
  const action=among(pose,'dance','jump','leap','toss','spin','ride');
  const forward=among(pose,'reach','raise','guard','pull','lead');
  const guard=among(kind,'sentinel','guard','hunter','giant');
  for (const s of sides) {
    const stride=action ? s<0 ? -.475 : .302 : forward ? s*.21 : .029;
    const lifted=s===-1 && action;
    const h=(lifted ? .71 : pose==='drift' ? .529 : .224)*k+.064;
    const x=s*(guard ? .421 : action ? .322 : .193)*k;
    const knee=[x*.79,y*.473+h*.527,.237+stride*.135];
    const pt=[x,h,stride];
    const key='leg-'+s;
    curve(key+'-thigh',guard ? ink : ivory,[[s*.157*k,y,0,.168*k],
      [x*.63,.754*y+h*.246,.118,.149*k],[...knee,.109*k]],guard ? body : accent);
    curve(key+'-boot',body,[[...knee,.143*k],[x*.952,h*.667+y*.333,.173+stride*.784,.16*k],
      [...pt,.093*k],[x,h-.066,stride+.153,.118*k,.097*k],
      [x+s*.058,h-.046,stride+.344,.044*k]],gold);
    if (guard){
      oval(key+'-knee',accent,[knee[0],knee[1],knee[2]+.086],[.136*k,.152*k,.074*k],0);
      twig(key+'-sabot',gold,[x,h+.071,stride+.037],[x,h-.041,stride+.231],.113*k,.094*k);
    }
    if (kind==='dancer' || kind==='sprinter')plume(key+'-ribbon',pt,
      [x+.156*s,h+.18,stride-.031],[x+.211*s,h+.248,stride-.269],.079,accent,ivory);
  }
}

// Sleeve and wrist positions are authored as pairs so the hands can meet
// on a prayer, hold the strings of a bow, or conduct independently.
const hands = {
  pray: [[-.087,2.12,.537],[.087,2.12,.537]],
  pull: [[-.929,2.282,.247],[.368,2.357,.559]],
  leap: [[-.986,2.193,-.134],[.652,1.816,.612]],
  toss: [[-.821,1.86,.493],[.671,2.741,.309]],
  spin: [[-.806,2.59,.27],[.952,1.846,.348]],
  sway: [[-.668,1.48,.167],[.573,2.097,.628]],
  dance: [[-.962,2.061,.321],[.678,2.875,.122]],
  drift: [[-.767,1.551,.287],[.772,1.855,.516]],
  call: [[-.228,2.248,.346],[.769,2.153,.561]],
  many: [[-.846,1.776,.336],[.846,1.776,.336]],
  open: [[-.939,2.041,.366],[.939,2.041,.366]],
  spread: [[-1.079,2.363,.17],[1.079,2.363,.17]],
  reach: [[-.543,1.627,-.131],[.454,2.312,.914]],
  sit: [[-.663,1.846,.289],[.677,1.829,.291]],
  raise: [[-.763,1.619,.316],[.653,2.866,.243]],
  guard: [[-.581,2.141,.551],[.694,1.738,.527]],
  jump: [[-.607,2.783,.179],[.834,2.489,.359]],
  ride: [[-.481,1.908,.463],[.653,2.031,.502]],
  rush: [[-.584,1.958,.537],[.779,1.86,.367]],
  lead: [[-.254,1.859,.543],[.836,2.498,.386]],
  stand: [[-.46,1.45,.134],[.638,1.586,.534]]
};

function drape(p,hips,offset,k) {
  const { body, accent, kind, pose, curve, plume, twig, plate } = p;
  const full=among(kind,'prima','matron','empress','choir','monk');
  const open=among(kind,'dancer','soprano','sylph');
  const out=pose==='spin' || pose==='dance';
  const seam=kind==='monk' ? gold : ivory;
  const sweep=out ? -.298 : pose==='sway' ? .298 : offset*.31;
  const bottom=full ? .232 : open ? .909 : 1.136;
  const reach=full ? (kind==='monk' ? .549 : .853) : open ? (out ? .769 : .634) : .457*k;
  const depth=reach*.71;
  curve('tunic',body,[[0,hips+.15,0,.287*k,.212*k],[sweep*.27,hips,-.039,.344*k,.238*k],
    [sweep*.998,bottom+.123,-.076,reach*.85,depth*.94],[sweep,bottom,-.073,reach,depth]],accent,[1,0,0],12);
  const n=kind==='choir' ? 5 : full ? 8 : 5;
  repeat(n,i=>{
    const a=(i/(n-1)-.5)*PI;
    const x=sin(a),z=cos(a);
    const b=[x*.276*k,hips+.173,z*.232*k];
    const end=[x*reach+sweep,bottom+.063*sin(a*3),z*depth-.033];
    const mid=[x*(reach*.53+.161)+.56*sweep,bottom*.55+hips*.508,z*(depth*.65+.084)];
    if (full) {
      curve('pleat-'+i,i%3 ? body : accent,[[...b,.061],
        [...mid,.124,.073],[...end,.142,.063]],i%3 ? accent : seam);
      twig('piping-'+i,seam,[mid[0],mid[1],mid[2]+.077],[end[0],end[1],end[2]+.071],.014,.028);
    } else if (open) {
      plume('tulle-'+i,b,mid,[end[0],end[1]-.12,end[2]],.143,i%2 ? accent : body,seam);
    } else plate('tasset-'+i,i%2 ? body : accent,mid,[
      [-.088,.159],[.097,.138],[.098,-.053],[.02,-.206],[-.111,-.116]],1,.094);
  });
}

function humanoid(p) {
  const { kind, body, accent, pose, prop, plume, oval, bead, twig, curve } = p;
  const small=kind==='sprite', rider=kind==='rider' || kind==='chariot';
  const solid=among(kind,'guard','sentinel','giant','centaur','mantle','hunter');
  const gown=among(kind,'empress','prima','matron','monk','choir');
  const k=kind==='giant' ? 1.37 : small ? .737 : rider ? .771 : solid ? 1.057 : .93;
  const lean=among(pose,'leap','drift','sway') ? .163 : among(pose,'reach','spin','toss') ? -.118 : 0;
  const waist=small ? 1.248 : rider ? 1.721 : 1.485;
  const y=small ? 1.967 : rider ? 2.333 : 2.267;
  const w=solid ? .44*k : .357*k;
  const reach=small ? .823 : rider ? .893 : kind==='giant' ? 1.073 : 1;
  const at=([a,b,c])=>[lean+a*reach,y+(b-2.267)*reach,c*reach];
  if(kind==='centaur'||rider) steed(p);
  else if(kind==='siren') {
    curve('tail',body,[[0,1.634,0,.286],[.068,1.226,.198,.361],[-.057,.81,.118,.294],
      [-.368,.485,-.183,.208],[-.819,.53,-.468,.094]],accent);
    for(const s of sides) plume('tail-fin-'+s,[-.81,.545,-.467],[-.91,.634+s*.178,-.614],
      [-1.205,.736+.417*s,-.678],.188,body,accent);
  } else if(!gown)footwork(p,waist,k);
  if(!rider && kind!=='centaur' && kind!=='siren' && kind!=='sprinter') drape(p,waist,lean,k);
  curve('chest',body,[[0,waist-.115,0,.298*k,.218*k],[lean*.24,waist+.167,0,.257*k,.199*k],
    [lean*.69,y-.18,0,w*.977,.232*k],[lean,y,0,w,.211*k],[lean,y+.094,0,.147*k,.139*k]],
    solid ? accent : body,[1,0,0],12);
  twig('neck',cream,[lean,y+.059,0],[lean,y+.31,.028],.105*k,.113*k);
  const h=small ? 1.195 : rider ? .795 : solid ? .94 : 1;
  face(p,[lean,y+.489*h,.04],h);
  for(const s of sides) {
    const key='collar-'+s;
    plume(key,[lean+w*.84*s,y+.055,.061],[lean*.78+s*w*.558,y-.123,.205*k],
      [lean*.53,y-.354,.293*k],.087*k,accent,gold);
    if(solid || kind==='empress'){
      const x=lean+s*w;
      oval(key+'-guard',accent,[x,y,.034],[.201*k,.156*k,.238*k],0);
      plume(key+'-ridge',[x,y-.15,.197],[x+.075*s,y+.058,.247],
        [x+.298*s,y+.284,.018],.097,body,gold);
    }
    if(kind==='mantle'||kind==='empress'||kind==='sylph'){
      curve(key+'-cape',body,[[lean+w*s,y+.018,-.11,.074],[.443*s,1.71,-.421,.287,.104],
        [.592*s,1.188,-.561,.396,.118],[1.052*s,.451,-.73,.399,.174]],accent);
    }
  }
  gems(p,'heart',lean*.68,y-.216,.264*k,.113*k,accent,'eye');
  curve('belt',gold,[[0,waist+.095,.018,.289*k,.226*k],[0,waist+.181,.024,.288*k,.215*k]]);
  const pair=hands[pose] || hands.open;
  for(const s of sides) {
    const wrist=at(pair[s===1 ? 1 : 0]);
    const key= s===1 && pose!=='pray' && !rider && !small ? 'mage-arm-1' : 'arm-'+s;
    const x=lean+s*w;
    const dx=pose==='pray' ? .265 : pose==='pull' && s>0 ? .497 : .119;
    const elbow=[(wrist[0]+x)*.5+s*dx*k,(wrist[1]+y)*.507-.176*reach,wrist[2]*.363];
    curve(key,solid ? ink : body,[[x,y-.018,.012,.126*k],[...elbow,.102*k],
      [...wrist,.071*k]],solid ? accent : body);
    const base=elbow.map((t,j)=>t*.787+wrist[j]*.213);
    const tip=elbow.map((t,j)=>t*.186+wrist[j]*.814);
    twig(key+'-cuff',accent,base,tip,(gown ? .131 : .122)*k,(gown ? .19 : .1)*k);
    oval(key+'-palm',solid ? body : cream,wrist,[.101*k,.124*k,.108*k],0);
    bead(key+'-thumb',solid ? accent : cream,[wrist[0]-.072*s*k,wrist[1]+.012,wrist[2]+.049*k],.059*k);
    if(pose==='many') repeat(2,i=>{
      const hand=[s*(1.083-.126*i),2.287+.417*i,.384];
      curve('votive-'+s+'-'+i,body,[[s*w*.912,y-.117,-.12,.121],[s*.687,y+.128*i,-.201,.101],
        [...hand,.068]],gold);
      oval('palm-'+s+'-'+i,accent,hand,[.114,.177,.083],0);
      repeat(4,j=>twig('finger-'+s+'-'+i+'-'+j,accent,[hand[0]+.044*(j-1.5),hand[1]+.116,.384],
        [hand[0]+.057*(j-1.5),hand[1]+.235+.015*(j%3),.411],.024,.018));
    });
  }
  if(pose==='pull'){
    const [x,h,z]=at(pair[0]);
    curve('crescent',gold,[[x-.137,h-.87,z,.026],[x-.32,h-.442,z,.063],
      [x,h,z,.072],[x-.32,h+.442,z,.066],[x-.137,h+.87,z,.026]],accent);
    for(const s of sides)twig('string-'+s,ivory,[x-.137,h+s*.87,z],at(pair[1]),.011);
  }
  if(kind==='choir'){
    for (const s of sides) {
      const x=s*.991;
      face({...p,head:'glow'},[x,1.598,.148],.536,'chorus-'+s);
      curve('chorus-robe-'+s,accent,[[x,1.407,.136,.103],[x,1.213,.2,.179],
        [x+s*.163,.809,.282,.249]],ivory);
    }
  }
  if (pose==='sit') for (const s of sides) {
    p.box('throne-'+s,'accent',[s*.602,1.061,-.089],[.222,1.409,.64],undefined,gold);
    twig('finial-'+s,body,[s*.602,.13,-.479],[s*.602,3.041,-.479],.189,.087);
  }
  const held=at(pair[1]);
  const middle=among(prop,'book','keys','cello','cards','dice','scales','pompoms','masks','pipes','beads','plane');
  const site=middle || pose==='pray' ? [0,y-.41,.747] : pose==='pull' || pose==='many' || pose==='spread'
    ? [0,1.466,.612] : held;
  const move=site===held && !rider && !small;
  emblem(p,site,move ? 'staff-' : 'emblem-',move || rider || small ? .791 : 1);
}

function steed(p) {
  const { kind, body, accent, curve, plume, oval, twig, ring, box } = p;
  const cart=kind==='chariot';
  if (cart) {
    box('cab','body',[0,1.132,.037],[1.112,.846,.651],undefined,body);
    for (const s of sides) {
      ring('wheel-'+s,'accent',[s*.759,.791,.145],.566,[.11,s*.949,0],.089,gold);
      repeat(6,(i,a)=>twig('spoke-'+s+'-'+i,accent,[s*.759,.791,.145],
        [s*.759+.321*sin(a),.791+.544*cos(a),.145-s*.46*sin(a)],.034,.045));
      plume('runner-'+s,[s*.413,1.381,.313],[s*.497,.769,.462],[s*.478,.437,1.098],.163,accent,gold);
    }
  } else {
    const ride=kind==='rider';
    curve('barrel',ivory,[[0,1.17,-.878,.306,.344],[0,1.168,-.523,.488,.401],
      [0,1.192,.029,.462,.382],[.081,1.215,.439,.404,.416],[.079,1.349,.579,.191]],body);
    if (ride) {
      curve('neck-horse',ivory,[[0,1.206,.357,.27,.322],[-.152,1.568,.531,.244,.28],
        [-.254,1.93,.654,.192,.288],[-.261,1.783,1.079,.147,.17]],ivory);
      for(const s of sides) {
        const x=-.253+s*.147;
        plume('horse-ear-'+s,[x,1.944,.702],[x+s*.084,2.116,.627],[x+s*.071,2.251,.604],.073,ivory,amber);
        oval('horse-eye-'+s,ink,[x,1.929,.848],[.038,.052,.065],0);
        twig('reins-'+s,gold,[x,1.779,.988],[s*.438,2.012,.43],.015);
      }
      repeat(5,i=>plume('mane-'+i,[-.253,1.911-.137*i,.508-.041*i],
        [-.26,2.084-.146*i,.348-.039*i],[-.44,2.129-.183*i,.129],.109,body,accent));
    } else {
      oval('gorget',gold,[0,1.306,.499],[.357,.264,.129],1);
      gems(p,'heart-horse',0,1.285,.612,.187,accent);
    }
    for (const s of sides) for (const t of sides) {
      const x=s*.259,z=t*.457, up=t===s ? .292 : 0;
      const key='hoof-'+t+'-'+s;
      curve(key,body,[[x,1.197,z,.199],[x*1.399,.769+up,z+.14,.147],
        [x*1.528,.413+up,z-.079,.103],[x*1.611,.245+up,z-.107,.074]],ivory);
      twig(key+'-toe',ink,[x*1.61,.279+up,z-.11],[x*1.611,.099+up,z-.057],.092,.137);
    }
    repeat(4,i=>plume('horse-tail-'+i,[0,1.206,-.714],[.418,1.407-i*.113,-1.164],
      [.996-i*.182,1.179-i*.294,-1.35],.159,body,accent));
  }
}

function creature(p) {
  const { kind, prop, body, accent, head, pose, oval, plume, bead, twig, curve } = p;
  const toy=among(kind,'rabbit','bear','cat','penguin');
  const cloud=kind==='cloud', wisp=kind==='wisp', egg=kind==='egg';
  const seated=pose==='sit', h=seated ? 1.819 : pose==='leap' ? 2.183 : 2.013;
  const tint=cloud ? ivory : body;
  if(toy) {
    oval('plush-body',body,[0,h-.795,-.035],[.586,.642,.549],2);
    oval('plush-belly',ivory,[0,h-.834,.256],[.467,.493,.334],1);
    for (const s of sides) {
      const x=s*.432;
      const y=seated ? .496 : .75+s*.207;
      const z=seated ? .394 : .302+s*.267;
      const paw=[s*.788,h-.637+(seated ? -.258 : s*.234),.306];
      curve('forepaw-'+s,body,[[x,h-.55,.037,.176],[x*1.43,h-.651,.051,.211],[...paw,.154]],accent);
      oval('pad-'+s,ivory,paw,[.159,.148,.193],0);
      oval('foot-'+s,body,[x,y,z],[.249,.282,.327],1);
      oval('sole-'+s,kind==='penguin' ? gold : accent,[x,y-.064,z+.25],[.172,.201,.117],0);
      if(p.wing==='seam')repeat(4,i=>twig('stitch-'+s+'-'+i,ink,[x*.617,h-.579-.121*i,.497],
        [x*.792,h-.614-.115*i,.456],.011));
      if(kind==='bear'){
        oval('ear-'+s,body,[x*1.114,h+.447,-.011],[.261,.256,.151],1);
        oval('concha-'+s,accent,[x*1.114,h+.447,.083],[.172,.162,.096],0);
      }
      if(kind==='cat'){
        p.plate('ear-'+s,body,[x,h+.403,.041],[[-.242,.063],[.202,.489],[.182,-.171]],s,.112);
        p.plate('concha-'+s,rose,[x,h+.403,.159],[[-.124,.052],[.158,.36],[.109,-.099]],s);
      }
    }
    if(kind==='cat')curve('tail',body,[[.117,h-.723,-.213,.171],[.981,h-.862,-.441,.132],
      [1.047,h-.153,-.398,.083],[.817,h-.232,-.337,.041]],accent);
  } else if (egg) {
    curve('shell',body,[[0,.618,0,.309],[0,.786,0,.604],[0,1.412,0,.814],
      [0,2.03,0,.741],[0,2.614,0,.416],[0,2.75,0,.066]],ivory,[1,0,0],14);
    repeat(8,(i,a)=>gems(p,'shell-spot-'+i,.805*sin(a),1.36+.16*(i%2),.786*cos(a),.144,accent));
  } else {
    if(cloud)repeat(11,(i,a)=>{
      const r=.775+.167*sin(3*a);
      oval('cloud-puff-'+i,i%3 ? ivory : accent,[r*sin(a),h+.636*cos(a),-.179-.154*sin(a*4)],
        [.387,.344+.066*sin(5*a),.387],1);
    });
    if(wisp) {
      const spin=pose==='spiral';
      curve('spirit-trail',accent,[[0,h-.12,-.092,.414],[-.125,h-.621,.038,.376],
        [spin ? -.536 : .101,.802,-.266,.213],[spin ? -.423 : .414,.398,-.546,.113],
        [spin ? .21 : .443,.243,-.647,.016]],ivory);
    } else if (!cloud){
      for(const s of sides) {
        oval('paw-'+s,accent,[.453*s,h-.682+s*(seated ? 0 : .117),.177],[.229,.196,.257],1);
        plume('ear-'+s,[s*.412,h+.221,0],[s*.683,h+.383,-.085],[s*.751,h+.624,-.288],.16,tint,accent);
      }
      if(head==='tuft')repeat(11,(i,a)=>plume('ruff-'+i,[.46*sin(a),h+.46*cos(a),-.191],
        [.752*sin(a),h+.714*cos(a),-.064],[.93*sin(a+.13),h+.914*cos(a+.13),-.136],.188,tint,accent));
    }
    if(pose==='cascade')for(const s of sides){
      const base=[s*.761,h-.847,.162];
      oval('satellite-'+s,tint,base,[.268,.316,.211],1);
      for(const t of sides)bead('satellite-eye-'+s+'-'+t,ink,[base[0]+.088*t,base[1],.359],.054);
    }
  }
  const width=toy ? .687 : .739;
  if(!egg) oval('crown',tint,[0,h,.023],[width,.643,.593],2);
  const z=egg ? .639 : .51;
  if(kind==='penguin') oval('mask',ivory,[0,h-.114,.41],[.558,.457,.242],1);
  const eyeZ=kind==='penguin' ? .591 : z;
  for(const s of sides) {
    const x=.253*s;
    const color=kind==='cat' ? ice : ink;
    oval('iris-'+s,color,[x,h+.044,eyeZ],[.132,.169,.106],1);
    oval('pupil-'+s,ink,[x,h+.032,eyeZ+.076],[.067,.113,.047],0);
    bead('shine-'+s,ivory,[x+.046,h+.113,eyeZ+.103],.041,'eye');
    if(toy && kind!=='penguin')oval('snout-'+s,ivory,[.095*s,h-.172,.563],[.184,.124,.102],1);
    else oval('cheek-'+s,rose,[s*.411,h-.149,eyeZ-.056],[.112,.044,.047],0);
  }
  if(kind==='penguin')twig('bill',gold,[0,h-.107,.627],[0,h-.172,.943],.148,.026);
  else if(toy)oval('nose',ink,[0,h-.128,.648],[.094,.066,.052],0);
  else if(prop==='grin' || head==='grin') {
    oval('smile',ink,[0,h-.192,z+.073],[.231,.111,.06],1);
    for(const s of sides)twig('fang-'+s,ivory,[.098*s,h-.115,z+.125],[.105*s,h-.23,z+.129],.055,.002);
  } else p.curve('smile',ink,[[-.099,h-.114,z+.105,.015],[0,h-.17,z+.108,.021],
    [.099,h-.114,z+.105,.015]],ink,[0,1,0],5);
  crown(p,[0,h+.291,-.01],1.079);
  if(prop!=='grin') emblem(p,[pose==='tilted' ?.27 : 0,h-.711,.712],'crest-',.977);
}

function bestiary(p) {
  const { kind, pose, body, accent, twig, curve, oval, plume, bead } = p;
  if(kind==='scorpion') {
    curve('tail',body,[[0,1.183,-.249,.297],[-.307,1.79,-.637,.229],[-.391,2.638,-.557,.208],
      [-.064,2.961,-.067,.206],[.232,2.679,.262,.176],[.19,2.36,.337,.022]],gold);
    repeat(6,i=>oval('tail-band-'+i,accent,[-.37*sin(.469*i),1.321+i*.294,-.43-.177*sin(.617*i)],
      [.242,.117,.263],0));
    oval('carapace',body,[0,1.343,.171],[.683,.581,.613],2);
    for(const s of sides) {
      repeat(4,i=>{
        const x=.683+i*.141;
        const z=.526-i*.307;
        curve('leg-'+s+'-'+i,body,[[s*.282,1.242,z,.126],[s*x,.86,z+.098,.099],
          [s*(x+.18),.343,z+.13,.064],[s*(x+.21),.168,z+.203,.018]],accent);
      });
      const key='pincer-claw-'+s+'-';
      curve(key+'arm',body,[[s*.388,1.437,.289,.164],[s*.824,1.266,.477,.177],
        [s*1.091,1.86,.592,.265]],gold);
      for(const t of sides)curve(key+'digit-'+t,accent,[[s*1.117,1.828,.536,.164],
        [s*(1.101+t*.213),2.132,.586,.142],[s*(1.073+t*.102),2.382,.726,.022]],gold);
      oval('compound-eye-'+s,rose,[s*.208,1.558,.702],[.119,.082,.057],0,'eye');
    }
    emblem(p,[0,1.172,.798],'pectoral-',.976);
    return;
  }
  const bird=kind==='ibis';
  const soar=pose==='soar';
  const x=soar ? .173 : -.256;
  const z=soar && !bird ? .802 : .366;
  curve('neck',body,[[0,1.321,0,.417],[x-.182,1.856,.068,.293],
    [x-.099,2.276,.174,.193],[x,2.63,z,.236]],ivory);
  oval('breast',body,[0,1.485,.057],[.623,.609,.543],2);
  if(!bird)curve('coil',body,[[.078,1.212,-.161,.381],[.542,.727,-.556,.258],
    [.913,.406,.062,.192],[.314,.335,.83,.129],[-.523,.361,.964,.067],
    [-.942,.68,.398,.014]],accent);
  const color=bird ? ivory : accent;
  oval('skull',color,[x,2.66,z],[.423,.351,.369],2);
  for (const s of sides) {
    oval('brow-'+s,ink,[x+s*.219,2.704,z+.279],[.127,.098,.09],1);
    bead('iris-'+s,gold,[x+s*.209,2.723,z+.346],.053,'eye');
    if(bird) {
      curve('talon-'+s,gold,[[s*.25,1.264,.045,.134],[s*.27,.691,-.029,.068],
        [s*.396,.304,.219,.093],[s*.354,.226,.404,.017]]);
      repeat(4,i=>plume('train-'+s+'-'+i,[s*.131,1.486,-.118],[s*(.295+.099*i),.814,-.581],
        [s*(.451+.203*i),.277+i*.123,-.916],.196,body,accent));
    } else {
      twig('fang-'+s,ivory,[x+s*.113,2.527,z+.485],[x+s*.129,2.346,z+.497],.065,.008);
      repeat(5,i=>plume('frill-'+s+'-'+i,[x+s*.249,2.602-i*.042,z-.082],
        [x+s*.431,2.884-i*.153,z-.204],[x+s*(.708-.061*i),3.18-i*.262,z-.438],.111,body,accent));
    }
  }
  if(bird)curve('beak',gold,[[x,2.591,z+.225,.151],[x,2.515,z+.597,.119],[x,2.238,z+.931,.017]]);
  else oval('muzzle',color,[x,2.566,z+.329],[.248,.157,.272],1);
  crown(p,[x,2.738,z]);
  emblem(p,[0,1.531,.572],'breast-',1.187);
}

function reliquary(p) {
  const { kind, pose, prop, head, body, accent, twig, box, oval, ring, curve, bead, plume } = p;
  const tilted=pose==='tilted';
  const ornate=pose==='cascade';
  const wheel=pose==='spiral';
  const x=tilted ? .178 : 0;
  const c=1.976;
  if (kind==='jug') {
    const pot=prop==='pot', chest=prop==='chest';
    if (chest) {
      box('casket','body',[0,1.412,0],[1.343,.943,.906],undefined,body);
      box('lid','body',[0,2.341,-.256],[1.43,1.011,.235],[-.39,0,0],body);
      box('clasp','accent',[0,1.71,.475],[.265,.361,.125],undefined,gold);
      for(const s of sides)box('band-'+s,'accent',[s*.516,1.423,0],[.1,.991,.93],undefined,gold);
    } else {
      const r=pot ? .758 : .553;
      curve('vase',body,[[0,.587,0,.438],[0,.774,0,r*.942],[0,1.448,0,r],
        [0,1.963,0,pot ? .452 : .67],[0,2.152,0,.624],[0,2.198,0,.714]],accent,[1,0,0],16);
      oval('mouth',ink,[0,2.195,0],[.614,.039,.614],1);
      ring('lip','accent',[0,2.215,0],.698,undefined,.058,gold);
      ring('bottom','accent',[0,.634,0],.493,undefined,.06,gold);
      if(pot)for(const s of sides)ring('handle-'+s,'accent',[s*.719,1.632,0],.282,[0,0,0],.087,gold);
      if(prop==='bucket')curve('handle',gold,[[-.679,1.967,0,.057],[-.717,2.637,0,.059],
        [0,2.93,-.076,.071],[.697,2.637,0,.059],[.663,1.967,0,.057]]);
      if(prop==='shell')oval('hatch',ivory,[0,2.421,.09],[.533,.605,.501],1);
      for(const s of sides) {
        oval('eye-'+s,ivory,[s*.249,1.527,r*.922],[.158,.224,.083],1);
        bead('iris-'+s,ink,[s*.261,1.544,r+.043],.071);
        if(pot)plume('lip-'+s,[0,1.121,r+.039],[s*.363,1.084,r*.941],
          [s*.58,1.291,r*.702],.069,ivory,rose);
      }
    }
    crown(p,[0,2.456,0],1);
    return;
  }
  if(kind==='hour') {
    for (const s of sides){
      const y=c+s*.957;
      twig('cap-'+s,gold,[x,y-.081,0],[x,y+.086,0],.651,.645,'accent');
      twig('glass-'+s,body,[x,c,0],[x,y,0],.089,.493,'glow');
      twig('grain-'+s,accent,[x,c-s*.149,0],[x,y,0],.025,s>0 ? .211 : .436);
      twig('post-'+s,gold,[x+s*.538,c-.972,0],[x+s*.538,c+.969,0],.059);
      for (const t of sides)bead('rivet-'+s+'-'+t,ivory,[x+s*.541,c+t*.838,0],.098);
    }
    if(prop==='pendulum'){
      twig('needle',gold,[x,c+.946,.514],[x-.368,c-.382,.514],.035);
      bead('bob',accent,[x-.368,c-.382,.513],.167);
    }
    crown(p,[x,3.01,0],.859);
    return;
  }
  if(kind==='chain'){
    repeat(9,i=>{
      const a=i*.653-.861;
      ring('link-'+i,'accent',[.696*sin(a),1.718+.908*cos(a),-.148*sin(2*a)],
        .334,i%2 ? [0,.889,.253] : [.352,-.421,0],.067,i%2 ? silver : body);
    });
    ring('clasp','accent',[0,1.663,.361],.231,[0,0,0],.067,gold);
    box('lock','body',[0,1.268,.366],[.614,.577,.26],undefined,gold);
    bead('keyhole',ink,[0,1.351,.496],.081);
    return;
  }
  if(kind==='pair'||kind==='star') {
    const duo=kind==='pair';
    for(const s of (duo ? sides : [1])){
      const h=c+(pose==='drift' ? s*.203 : 0);
      const a=duo ? s*.554 : 0;
      if(!duo)star(p,'outline',a,h,0,1.182,body);
      else {
        oval('spirit-'+s,s>0 ? body : accent,[a,h,0],[.486,.563,.402],2);
        plume('tail-'+s,[a,h-.378,0],[a,h-.764,.104],[a+s*.453,h-1.021,-.154],.202,accent,ivory);
      }
      for(const t of sides){
        const v=a+t*.177;
        if(!duo)ring('rim-'+t,'accent',[v,h,.131],.157,[0,0,0],.037,silver);
        oval('eye-'+s+'-'+t,ink,[v,h,duo ? .367 : .174],[.109,.143,.064],1);
        bead('shine-'+s+'-'+t,ivory,[v+.022,h+.026,duo ? .428 : .241],.034,'eye');
      }
      crown(p,[a,h+.257,0],.781,'spirit-'+s);
    }
    if(duo)emblem(p,[0,1.35,.521],'twin-',1);
    return;
  }
  if(kind==='clock'||kind==='arcana') {
    const clock=kind==='clock';
    const r=clock ? .784 : .641;
    const n=clock ? 12 : 8;
    ring('outer','accent',[0,c,-.084],r+.125,[0,0,0],.043,gold);
    oval('face',body,[0,c,0],[r,r,.33],2);
    ring('rim','accent',[0,c,.1],r,[0,0,0],.071,accent);
    repeat(n,(i,a)=>{
      const h=clock ? i%3===0 : i%2===0;
      const x=r*sin(a), y=c+r*cos(a);
      box('track-'+i,'accent',[x,y,.16],[h ? .119 : .056,h ? .268 : .122,.052],
        [0,0,-a],h ? ivory : gold);
      if(!clock && (h || wheel))box('tile-'+i,'body',[1.174*sin(a),c+1.174*cos(a),-.232],
        [.269,.399,.051],[.176,0,-a-.084],i%2 ? body : accent);
    });
    if(clock) {
      twig('short-hand',ivory,[0,c,.341],[tilted ? -.346 : .261,c+.326,.352],.041,.016);
      twig('long-hand',ivory,[0,c,.341],[.543,c+(tilted ? -.152 : .114),.352],.031,.012);
      bead('pivot',gold,[0,c,.361],.084);
    }
    face(p,[0,c+r+.224,0],.791);
    for (const s of sides)plume('pendant-'+s,[s*.412,c-.358,0],[s*.33,.95,.044],
      [s*(wheel ? .872 : .238),.378,.013],.243,body,accent);
    emblem(p,[x,c-(clock ? .367 : 0),.421],'seal-',clock ? .719 : 1.172);
    return;
  }
  if(kind==='relic') {
    curve('plinth',body,[[0,.186,0,.68],[0,.34,0,.635],[0,.561,0,.408],[0,.637,0,.515]],
      gold,[1,0,0],8);
    ring('inscription','accent',[0,.641,0],.455,undefined,.038,accent);
    if(prop==='statue'){
      curve('column',ivory,[[0,.637,0,.351],[0,1.88,0,.261],[0,2.442,0,.47],[0,2.571,0,.484]],gold);
      face(p,[0,2.891,0],.823);
      repeat(9,(i,a)=>twig('flute-'+i,gold,[.348*sin(a),.638,.348*cos(a)],
        [.352*sin(a),2.442,.352*cos(a)],.034));
    } else {
      for(const s of sides) {
        plume('scroll-'+s,[s*.168,.437,0],[s*.694,.926,-.079],[s*.92,1.819,-.181],.157,body,accent);
        gems(p,'gem-'+s,s*.785,1.614,-.052,.161,accent);
      }
      ring('openwork','accent',[0,1.947,-.311],.961,[0,0,0],.041,gold);
      crown(p,[x,2.761,.016],.92);
      emblem(p,[x,1.914,.213],'relic-',among(prop,'shield','disk','bow') ? 1.833 : 1.459);
    }
    return;
  }
  if(kind==='cube'){
    const n=ornate ? 5 : wheel ? 3 : 1;
    box('core','body',[x,c,0],[1.069,1.181,.897],undefined,body);
    for(const s of sides){
      oval('eye-'+s,ink,[x+s*.22,c,.464],[.108,.121,.041],0);
      box('rim-'+s,'accent',[x,c+s*.59,0],[1.127,.075,.951],undefined,accent);
    }
    if(n>1)repeat(n,(i,a)=>{
      box('satellite-'+i,'body',[1.045*sin(a),c+.98*cos(a),-.311],[.538,.44,.579],[a,-a,a*.5],accent);
      gems(p,'glyph-'+i,1.045*sin(a),c+.98*cos(a),.063,.118,body);
    });
    crown(p,[x,c+.343,.286],1);
    emblem(p,[x,c-.499,.526],'seal-',.73);
    return;
  }
  const prism=kind==='prism', herald=kind==='herald';
  const r=prism ? .59 : herald ? .673 : .571;
  const n=head==='hept' ? 7 : ornate ? 9 : head==='fork' ? 3 : herald ? 6 : 5;
  if(prism || !herald) {
    curve('core',body,[[x,.424,0,.072],[x,1.217,0,r*.628],[x,c,0,r],[x,2.419,0,r*.674],
      [x,2.741,0,.052]],accent,[1,0,0],prism ? 4 : 7);
    for (const s of sides)plume('vane-'+s,[x,c+.216,0],[x+s*.589,c-.171,.165],
      [x+s*.718,c-1.079,.037],.173,accent,gold);
  } else oval('seed',body,[x,c,0],[r,r*1.013,r*.762],2);
  ring('axis','accent',[x,c,.146],r+.267,[0,tilted ? .489 : 0,wheel ? .361 : 0],.047,accent);
  if(herald)ring('horizon','glow',[x,c,.063],r+.514,[1.1,.464,0],.035,accent);
  repeat(n,(i,a)=>{
    const h=c+(r+.298)*cos(a);
    const u=x+(r+.298)*sin(a);
    const v=wheel ? sin(2*a)*.419 : -.041;
    if(!herald || ornate){
      box('fin-'+i,'body',[u,h,v],[.192,.442,.133],[tilted ? .317 : -.135,0,-a+.114],body);
      box('brass-'+i,'accent',[u,h,v+.094],[.125,.29,.056],[0,0,-a+.114],gold);
    }
    if(herald)plume('petal-'+i,[x+.213*sin(a),c+.213*cos(a),0],[u,h,v],
      [u+.285*sin(a+.15),h+.234*cos(a+.15),v-.132],.178,ivory,accent);
    bead('orb-'+i,accent,[u,h,v+.159],.068,'eye');
  });
  crown(p,[x,2.521,0],1);
  emblem(p,[x,c,.552],'obelisk-',among(prop,'staff','wand','sabre') ? 1 : 1.202);
}

// Local coordinates let a staff follow the palm, while the same motif can
// be seated upright inside the larger suspended reliquaries.
function emblem(p,[x,y,z],id,k) {
  const { body,accent,prop:f,kind } = p;
  const at=(u,v,w=0)=>[x+u*k,y+v*k,z+w*k];
  const ball=(name,tint,u,v,w,r,batch='body')=>p.bead(id+name,tint,at(u,v,w),r*k,batch);
  const line=(name,tint,a,b,r,end=r)=>p.twig(id+name,tint,at(...a),at(...b),k*r,k*end);
  const petal=(name,tint,a,b,c,r,tip=accent)=>p.plume(id+name,at(...a),at(...b),at(...c),k*r,tint,tip);
  const oval=(name,tint,u,v,w,rx,ry,rz)=>p.oval(id+name,tint,at(u,v,w),[rx*k,ry*k,rz*k],1);
  const hoop=(name,tint,u,v,r,d=.036,rot=[0,0,0])=>p.ring(id+name,'accent',at(u,v,.121),r*k,rot,d*k,tint);
  const tile=(name,tint,u,v,w,a,b,c,angle=0)=>p.box(id+name,'body',at(u,v,w),[a*k,b*k,c*k],[0,0,angle],tint);
  const panel=(name,tint,pts,depth=.066)=>p.plate(id+name,tint,at(0,0,.114),pts.map(pair=>pair.map(n=>n*k)),1,k*depth);
  const eye=(u,v,r=.228)=> {
    oval('sclera',ivory,u,v,.121,r,r*.675,.096);
    ball('pupil',ink,u,v,.19,r*.447);
    ball('glint',accent,u+.036,v+.021,.264,.041,'eye');
  };
  if(among(f,'staff','wand','sabre','hook','hammer','mallet','axe','lance','pennant','key','brush','club','crescent')) {
    const short=among(f,'key','brush','mallet','club');
    const h=short ? .497 : .731;
    const d=f==='pennant' ? 1.31 : short ? .498 : .769;
    line('shaft',among(f,'brush','mallet','club') ? amber : gold,[0,-d,.066],[0,h,.066],.054,.047);
    ball('knop',accent,0,-d,.06,.098);
    if(f==='key'){
      hoop('bow',gold,0,h,.189,.056);
      for(const i of [0,1])tile('ward-'+i,gold,.104,-.441+.128*i,.079,.227,.08,.124);
    } else if(f==='brush'){
      line('ferrule',silver,[0,.337,.071],[0,h,.071],.084,.099);
      petal('bristles',ivory,[0,h,.061],[.063,h+.213,.075],[-.029,h+.422,.069],.146,body);
      ball('paint',body,.071,h+.267,.051,.104);
    } else if(f==='sabre'||f==='lance'){
      panel('blade',silver,[[-.059,.163],[-.133,.367],[.041,1.14],[.144,.398],[.062,.161]]);
      tile('ridge',gold,0,.443,.183,.036,.532,.056);
      for(const s of sides)petal('collar-'+s,accent,[0,.19,.162],[s*.16,.196,.147],
        [s*(f==='lance' ? .191 : .312),f==='lance' ? .487 : .256,.189],.077,gold);
    } else if(f==='club'){
      tile('toe',silver,.117,h,.063,.343,.126,.119,-.28);
      ball('ball',ivory,.277,-.059,.088,.115);
    } else if(f==='pennant'){
      panel('banner',body,[[-.038,.732],[-.516,.734],[-.739,.471],[-.572,.313],
        [-.786,.149],[-.341,.251],[-.04,.155]]);
      p.plate(id+'-crest',accent,at(-.294,.472,.214),[[0,.113],[.087,-.046],[0,-.118],[-.094,-.046]]);
    } else if(f==='axe'){
      for(const s of sides)petal('edge-'+s,silver,[0,.599,.041],[s*.262,.58,.039],[s*.469,.199,.047],.247,body);
    } else if(f==='hook'||f==='crescent'){
      petal('curve',silver,[.067,h,.042],[-.436,h+.084,.112],[-.782,h-.434,.148],.135,gold);
      if(f==='crescent')petal('tip',silver,[0,h,.072],[.153,h-.319,.112],[-.118,h-.519,.171],.093);
    } else if(f==='hammer'||f==='mallet'){
      tile('head',body,0,h,0,.667,.398,.339);
      for(const s of sides)tile('cap-'+s,gold,s*.337,h,0,.124,.441,.391);
      gems(p,id+'-inset',...at(0,h,.163),k*.141,accent);
    } else {
      hoop('cross',gold,0,h,.218);
      star(p,id+'-star',...at(0,h,.115),.166*k,accent);
    }
  } else if(among(f,'book','cards','keys','dice','masks')){
    for(const s of sides){
      if(f==='book'){
        tile('cover-'+s,body,.228*s,0,0,.475,.576,.134,s*.12);
        tile('pages-'+s,ivory,.221*s,.014,.091,.432,.492,.069,s*.12);
        repeat(5,i=>tile('ink-'+s+'-'+i,ink,s*.233,.188-.081*i,.131,.284,.013,.012,s*.12));
      } else if(f==='dice'){
        tile('die-'+s,s>0 ? ivory : red,.291*s,0,.044,.493,.493,.442);
        for(const t of sides) for(const w of sides)
          if(s>0 || w===t)ball('spot-'+s+'-'+t+'-'+w,s>0 ? ink : ivory,
            .291*s+t*.131,w*.131,.274,.042);
      } else if (f==='masks'){
        oval('shell-'+s,s>0 ? ivory : violet,.233*s,.054*s,.094,.205,.299,.159);
        for(const t of sides)ball('eye-'+s+'-'+t,s>0 ? ink : gold,.233*s+t*.076,.054*s+.047,.24,.048);
        petal('mouth-'+s,rose,[.233*s-.079,.054*s-.083,.25],[.233*s,.054*s-.081-.058*s,.25],
          [.233*s+.079,.054*s-.083,.25],.023,rose);
      } else if(f==='cards'){
        tile('card-'+s,ivory,.213*s,.042,.121,.357,.528,.044,-s*.176);
        gems(p,id+'-suit-'+s,...at(.213*s,.056,.155),.136*k,s>0 ? red : ink);
      } else {
        tile('manual-'+s,gold,.266*s,0,.048,.539,.352,.15,s*.15);
        repeat(7,i=>tile('key-'+s+'-'+i,i%2 ? ink : ivory,.073*s*(i+.599),.011*i,
          .127,.056,i%2 ? .211 : .307,.057,s*.146));
      }
    }
  } else if(among(f,'bow','scarf','ribbon','pompoms','threads','chain','beads')) {
    if(f==='bow' && kind==='relic') {
      for(const s of sides) {
        petal('limb-'+s,gold,[.092,0,0],[-.023,s*.413,.025],[-.422,s*.603,0],.096,silver);
        line('string-'+s,ivory,[-.422,s*.607,0],[-.487,0,0],.013);
      }
      line('shaft',accent,[-.487,0,0],[.541,0,0],.025);
      panel('point',silver,[[.511,.068],[.609,0],[.511,-.068]]);
    } else if(f==='chain'||f==='beads') {
      repeat(8,i=>{
        const a=-1.488+.425*i;
        if(f==='beads') ball('strand-'+i,i%2 ? gold : body,.431*sin(a),-.383*cos(a),.044,.083);
        else hoop('link-'+i,silver,.406*sin(a),-.371*cos(a),.119,.029,[0,i%2 ? .692 : -.692,0]);
      });
    } else if(f==='threads') {
      repeat(5,i=>line('string-'+i,ivory,[(i-2)*.056,0,.022],[(i-2)*.287,.811,.074],.013));
    } else {
      for(const s of sides) {
        if (f==='pompoms') wreath(p,id+'-pompom-'+s,at(s*.779,.211,.064),k*.436,gold,8);
        else {
          petal('knot-'+s,red,[0,0,.061],[s*.217,.057,.095],[s*.377,.21,.043],.181,rose);
          petal('tail-'+s,red,[0,0,.023],[.181*s,-.208,.044],[.317*s,-.54,.051],.096,gold);
        }
      }
      if (f!=='pompoms')ball('brooch',gold,0,0,.145,.088);
    }
  } else if (among(f,'clock','shield','ward','disk','mirror','lens','gear','planet','globe','void')) {
    const r=among(f,'planet','globe','mirror','shield') ? .34 : .287;
    const ring=among(f,'planet','globe');
    const color=f==='void' ? ink : f==='mirror' ? silver : body;
    oval('disk',color,0,.083,.092,r,r,ring ? r : .104);
    if (ring) {
      hoop('equator',gold,0,.089,.46,.034,[1.247,.379,0]);
      if(f==='planet')ball('moon',silver,.369,.36,.11,.083);
      else hoop('meridian',accent,0,.089,.341,.019,[0,1.167,0]);
    } else if(f==='gear') {
      repeat(8,(i,a)=>tile('cog-'+i,gold,.303*sin(a),.073+.303*cos(a),.132,.12,.154,.057,-a));
      ball('hub',accent,0,.083,.202,.098);
    } else {
      hoop('rim',f==='void' ? violet : gold,0,.086,r);
      if(f==='void')hoop('outer',accent,0,.086,r+.094,.023,[.616,.374,0]);
      else if(f==='clock')for(const s of sides)line('hand-'+s,ink,[0,.086,.21],[s*.145,.092+s*.153,.21],.018);
      else if(f==='shield'||f==='ward')panel('plate',body,[[-.264,.256],[0,.389],[.264,.256],[.296,-.023],[0,-.391],[-.296,-.023]],.139);
      if(f!=='void'&&f!=='clock')gems(p,id+'-jewel',...at(0,.081,.253),.142*k,accent,'eye');
    }
  } else if (among(f,'trumpet','pipes','note','notes','cello','bell')) {
    if(f==='trumpet') {
      line('tube',gold,[.364,.044,.08],[-.479,.253,.079],.029,.163);
      hoop('loop',gold,.036,-.024,.149);
    } else if(f==='pipes'){
      repeat(7,i=>line('pipe-'+i,i%2 ? gold : amber,[(i-3)*.103,-.34+.046*i,.13],
        [(i-3)*.103,.347,.13],.048));
      tile('trim',rose,0,.137,.181,.718,.073,.046);
    } else if(f==='bell'){
      line('bell',gold,[0,-.188,.057],[0,.182,.056],.307,.096);
      ball('clapper',amber,0,-.233,.063,.085);
      hoop('handle',accent,0,.227,.09);
    } else if(f==='cello'){
      oval('lower',amber,-.171,-.276,0,.354,.296,.149);
      oval('upper',amber,-.145,.088,0,.261,.251,.139);
      tile('neck',ink,-.147,.316,.026,.098,.821,.121,-.08);
      for(const s of sides)line('string-'+s,ivory,[-.147+s*.036,.698,.196],[-.202+s*.036,-.381,.196],.009);
      line('bow',gold,[-.712,-.12,.253],[.516,.094,.253],.019);
    } else {
      repeat(f==='note' ? 1 : 2,i=>{
        const x=i*.278-.069,h=.124*i;
        oval('note-'+i,gold,x,h,.07,.152,.102,.074);
        line('stem-'+i,gold,[x+.121,h,.064],[x+.121,h+.442,.064],.032);
        petal('flag-'+i,gold,[x+.117,h+.449,.067],[x+.232,h+.411,.066],[x+.341,h+.279,.052],.069,ivory);
      });
    }
  } else if(among(f,'star','sun','moon','frost','twins','crest','halo','bolt','flame')){
    if(f==='sun'){
      star(p,id+'-rays',...at(0,.192,.079),.429*k,gold,10);
      ball('core',ivory,0,.192,.173,.177,'eye');
    } else if (f==='bolt') {
      panel('lightning',gold,[[.127,.473],[-.247,.033],[-.06,.037],[-.106,-.375],[.253,.161],[.059,.144]]);
    } else if(f==='flame'){
      for(const s of [-1,0,1]) petal('tongue-'+s,red,[0,0,.062],[s*.159,.257,.089],
        [s*.306,.642-.157*Math.abs(s),.061],.103,gold);
    } else if(f==='moon') {
      oval('crescent',gold,0,.155,.075,.299,.303,.091);
      oval('shadow',ink,.092,.217,.121,.247,.26,.061);
    } else if(f==='frost') {
      repeat(6,(i,a)=>line('ray-'+i,silver,[0,.128,.083],[.387*sin(a),.128+.387*cos(a),.083],.052,.019));
      star(p,id+'-frost',...at(0,.121,.086),.267*k,ice,6);
    } else if(f==='twins'){
      for(const s of sides)star(p,id+'-star-'+s,...at(s*.211,s*.073,.057),.214*k,s>0 ? gold : ivory);
    } else if(f==='halo')hoop('circlet',gold,0,.059,.316,.053,[1.12,0,0]);
    else star(p,id+'-star',...at(0,.147,.104),.354*k,gold,f==='star' ? 5 : 4);
  } else if(among(f,'flask','salve','cup','lantern')){
    const cup=f==='cup';
    oval('glass',cup ? gold : accent,0,.112,.112,.203,.224,.178);
    line('neck',gold,[0,.211,.088],[0,.382,.088],cup ? .137 : .068,cup ? .224 : .067);
    if (f==='salve') {
      tile('white',ivory,0,.096,.282,.061,.214,.016);
      tile('cross',ivory,0,.096,.281,.217,.061,.018);
    } else if(f==='lantern')hoop('handle',gold,0,.289,.21);
    if(cup)line('foot',gold,[0,-.167,.105],[0,.112,.105],.162,.041);
    else ball('stopper',amber,0,.401,.097,.093);
  } else if (among(f,'tower','gauntlet','crystal','prism','ruby','rock','mountain','hill')) {
    if(f==='tower'||f==='gauntlet') {
      tile('keep',silver,0,.197,.094,.369,.398,.296);
      repeat(3,i=>tile('top-'+i,gold,.147*(i-1),.48,.108,.091,.162,.162));
      gems(p,id+'-window',...at(0,.199,.247),.122*k,body);
    } else {
      for(const s of [-1,1,0]){
        const r=s ? .197 : .296;
        const color=among(f,'hill','mountain','rock') ? (f==='hill' ? green : amber) : f==='ruby' ? red : accent;
        gems(p,id+'-shard-'+s,...at(s*.175,.142,s ? .061 : .161),r*k,color);
      }
      if(f==='mountain')panel('snow',ivory,[[-.081,.297],[0,.445],[.088,.285],[.037,.238],[0,.288],[-.046,.226]],.169);
    }
  } else if(among(f,'owl','bear','falcon','fish')){
    if(f==='fish'){
      oval('fish',ice,0,.164,.021,.332,.175,.114);
      panel('tail',accent,[[-.221,.154],[-.441,.354],[-.399,.122],[-.468,-.027]]);
      ball('eye',ink,.178,.214,.111,.057);
    } else {
      oval('head',f==='bear' ? amber : silver,0,.178,.096,.279,.232,.182);
      for (const s of sides){
        if(f==='bear')ball('ear-'+s,amber,s*.2,.324,.095,.107);
        else petal('wing-'+s,body,[s*.116,.169,.038],[s*.326,.207,.063],[s*.587,f==='owl' ? .079 : .417,.029],.127);
        ball('iris-'+s,ink,s*.115,.192,.249,.053);
      }
      line('nose',f==='bear' ? ink : gold,[0,.143,.202],[0,.084,.344],.073,.012);
    }
  } else if(among(f,'fan','leaf','tree','root','holly','lotus','flower','laurel','feather','shell')){
    if(f==='flower'||f==='lotus'){
      wreath(p,id+'-bloom',at(0,.21,.092),k*.313,f==='lotus'?ivory:rose,7);
      ball('heart',gold,0,.2,.177,.139);
      line('stalk',green,[0,0,0],[0,.202,.109],.04);
    } else if(f==='feather'||f==='leaf') {
      petal('leaf',f==='leaf'?green:ivory,[0,0,.023],[.142,.327,.093],[.336,.72,.03],.157);
      line('quill',gold,[0,-.079,.115],[.322,.687,.137],.019);
    } else if(f==='tree'||f==='holly'||f==='root'){
      line('branch',amber,[0,-.141,.069],[0,.357,.024],.037);
      for(const s of sides)petal('leaf-'+s,green,[0,.119,.031],[s*.206,.262,.043],
        [s*.276,.491,.059],.149,green);
      if(f==='holly')ball('berry',red,0,.258,.167,.091);
      if(f==='root')repeat(3,i=>line('root-'+i,ivory,[0,.034,.073],[.214*(i-1),-.321,.047],.049,.015));
      if(f==='tree')ball('canopy',green,0,.366,.109,.21);
    } else repeat(7,i=>{
      const a=(i-3)*.354;
      const r=f==='laurel' ? .481 : .467;
      petal('fillet-'+i,f==='fan'?body:ivory,[0,0,.061],[.286*sin(a),.275*cos(a),.108],
        [r*sin(a),r*cos(a),.101],.081,i%2 ? gold : accent);
    });
  } else if(among(f,'wind','wave','rain')){
    repeat(3,i=>{
      const u=.194*(i-1);
      if(f==='rain')line('drop-'+i,ice,[u,.259,.088],[u+.074,-.142-.126*(i%2),.074],.059,.015);
      else petal('curl-'+i,ice,[-.29,u,.019],[-.084,u+.128,.065],[.302,u+.079,.041],.078,f==='wave'?ivory:accent);
    });
  } else if (f==='scales'){
    line('handle',gold,[0,-.316,0],[0,.37,0],.038);
    line('bar',gold,[-.511,.245,0],[.511,.245,0],.028);
    for(const s of sides){
      for(const t of sides) line('cord-'+s+'-'+t,ivory,[s*.404,.235,0],[s*.404+t*.15,-.214,0],.017);
      oval('tray-'+s,gold,s*.404,-.21,0,.189,.063,.149);
    }
  } else if(f==='plane'){
    panel('plane',ivory,[[-.61,.184],[.713,.044],[-.556,-.264],[-.371,-.041]]);
    line('crease',ice,[-.441,-.066,.209],[.676,.051,.205],.019);
  } else if(f==='cake' || f==='berry' || f==='heart'){
    if(f==='heart'){
      for(const s of sides)ball('lobe-'+s,rose,s*.124,.182,.088,.157);
      panel('point',rose,[[-.236,.18],[0,-.141],[.237,.179]]);
    } else if(f==='cake'){
      line('cake',amber,[0,-.114,.056],[0,.107,.055],.259);
      line('frosting',ivory,[0,.097,.056],[0,.169,.055],.278);
      ball('cherry',red,0,.226,.043,.089);
    } else {
      repeat(3,i=>ball('berry-'+i,rose,.137*(i-1),.068+(i%2)*.117,.023,.155));
      petal('leaf',green,[0,.219,0],[.13,.353,.024],[.339,.431,.091],.093,green);
    }
  } else if(f==='eye') eye(0,.06);
  else {
    ball('orb',f==='pearl'?ivory:accent,0,.173,.036,f==='ball'?.204:.241,'eye');
    if(f==='ball')hoop('seam',body,0,.171,.206,.027,[1.098,0,.417]);
    if(f==='orb')hoop('aura',gold,0,.177,.328,.039,[.549,.132,.333]);
  }
}

function build(profile) {
  const [,kind,wing,pose,prop,head]=profile.anatomy.split('-');
  const p={ ...profile, kind, wing, pose, prop, head };
  wings(p);
  if(among(kind,'bear','cat','cloud','egg','penguin','puff','rabbit','wisp')) creature(p);
  else if(among(kind,'ibis','scorpion','wyrm')) bestiary(p);
  else if(among(kind,'arcana','chain','clock','cube','engine','herald','hour','jug','pair','prism','relic','star')) reliquary(p);
  else humanoid(p);
}

export const dawnBuilders = Object.freeze(Object.fromEntries([
  'arcana','bear','cat','centaur','chain','chariot','choir','clock','cloud','cube','dancer',
  'egg','empress','engine','giant','guard','herald','hour','hunter','ibis','jug','mantle',
  'matron','monk','pair','penguin','prima','prism','puff','rabbit','relic','rider','scorpion',
  'sentinel','siren','soprano','sprinter','sprite','star','sylph','wisp','wyrm'
].map(kind=>['dawn12-'+kind,build])));
