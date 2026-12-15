// The two words after the group select a sculpt and a second structure.
// All measurements are local to the same projection rig as the duel.
const sides = [-1,1];
const { sin, cos, PI } = Math;
const front=[0,0,0], up=[0,1,0];
const ink='#191329', shade='#514160', ivory='#ffe6bc', light='#fff2f3';
const gold='#ffba3d', blaze='#ff6237', ruby='#cf2448', leaf='#5baf77', skin='#e69876';
const circle=(n,f,phase=0)=>{
  for(let i=0;i<n;i++) f(i*2*PI/n+phase,i);
};
const has=(key,list)=>list.split(' ').includes(key);

function seal(p,k,x,y,z,r,n=4,tint=p.accent) {
  const points=[];
  circle(n,a=>points.push([sin(a)*r,cos(a)*r]));
  p.plate(k+'-rim',ink,[x,y,z],points,1,.066);
  p.plate(k+'-jewel',tint,[x,y,z+.06],points.map(([u,v])=>[u*.81,v*.81]),1,.036,'eye');
  p.plate(k+'-light',light,[x,y,z+.095],[[0,0],[0,r*.68],[-r*.56,r*.05]],1,.012);
}

function gaze(p,k,x,y,z,r,tint=p.accent) {
  p.oval(k+'-socket',ink,[x,y,z],[r*1.34,r*1.15,r*.63],0);
  p.oval(k+'-iris',tint,[x,y,z+.22*r],[r,r,r*.68],0,'eye');
  p.oval(k+'-slit',ink,[x,y,z+.7*r],[r*.245,r*.75,r*.27],0);
  p.bead(k+'-glint',light,[x-.25*r,y+.35*r,z+.89*r],.18*r,'eye');
}

function wings(p,form,y=2.08) {
  const silk=form==='moth', cloud=has(form,'glide feather'), plate=has(form,'rails jets');
  for(const s of sides) {
    const k='wing-'+s+'-';
    p.curve(k+'spar',shade,[[s*.18,y,-.23,.125],[s*.81,y+.44,-.51,.149],
      [s*1.19,y+.89,-.562,.091],[s*1.468,y+.94,-.54,.009]],ivory,up);
    if(!cloud&&!plate) p.plate(k+'web',p.body,[0,y,-.614],
      [[.26,.06],[.94,.69],[1.31,.877],[1.458,.151],[1.207,.116],
        [1.39,-.463],[1.097,-.29],[1.085,-.777],[.644,-.483],[.338,-.72]],s);
    if(form==='jets') {
      p.twig(k+'booster',p.body,[s*.79,y+.541,-.451],[s*1.144,y-.235,-.624],.157,.246);
      p.plume(k+'exhaust',[s*1.144,y-.235,-.624],[s*1.255,y-.56,-.678],[s*1.425,y-1.055,-.743],.213,blaze,p.accent);
    }
    const n=silk?2:form==='glide'?5:cloud?7:plate?3:4;
    for(let i=0;i<n;i++) {
      const t=i/(n-1), w=silk?.31:cloud?.184:plate?.127:.069;
      const a=[s*(.657-.25*t),y+.281-.654*t,-.455];
      const b=[s*(1.062-.172*t),y+.451-.846*t,-.368];
      const c=form==='glide'?[s*(1.479-.131*t),y+1.003-1.671*t,-.809]:
        [s*(1.464-.403*t*t),y+.749-1.573*t,-.621];
      p.plume(k+i,a,b,c,w,cloud||silk?p.body:ink,i%2?p.accent:ivory);
      if(silk) seal(p,k+'spot'+i,b[0],b[1],-.12,.142,6);
      if(plate) p.twig(k+'rail'+i,p.accent,a,c,.051,.023,'eye');
    }
  }
}

function minion(p,k,x,y,z,r,kind) {
  p.oval(k+'-face',has(kind,'skull rider')?ivory:p.body,[x,y,z],[r,r*.96,r*.892]);
  for(const s of sides) {
    p.plume(k+'-ear'+s,[x+s*r*.59,y+r*.43,z],[x+s*r*.939,y+r*.99,z],
      [x+s*r*.94,y+r*1.49,z+.04],r*.237,ink,gold);
    p.oval(k+'-eye'+s,ink,[x+s*r*.366,y,z+r*.811],[r*.203,r*.267,.058],0);
    p.bead(k+'-spark'+s,p.accent,[x+s*r*.366,y+.01,z+r*.839+.029],r*.088,'eye');
  }
  p.plate(k+'-mouth',ink,[x,y-r*.327,z+r*.81],[[-r*.384,0],[0,-r*.321],[r*.35,0]]);
}

// The mask, the mouth and the headdress are independent, so even a
// small face keeps its own silhouette above the high collars.
function portrait(p,f,y,z,r=.345) {
  const {body,accent,curve,oval,plate,twig,plume,bead}=p;
  const skinTone=has(f,'clown jack skull mask')?ivory:has(f,'bob cap lady beret chef tricorn')?skin:body;
  const at=(x,h,d)=>[x*r,y+r*h,z+r*d];
  curve('head',skinTone,[[...at(0,-.91,.21),r*.301,r*.34],[...at(0,-.56,.13),r*.789,r*.783],
    [...at(0,.19,0),r,r*.976],[...at(0,.732,-.06),r*.752,r*.828],[...at(0,.963,-.074),.037,.043]],
    skinTone,[1,0,0],12);
  if(f==='eye') gaze(p,'eye',0,y,z+.817*r,.625*r);
  else if(f==='visor'){
    plate('visor',ink,at(0,0,.954),[[-r,.442*r],[0,.266*r],[r,.442*r],[r*.68,-.383*r],[0,-.46*r],[-r*.68,-.383*r]]);
    for(const s of sides) plate('visor-beam'+s,accent,at(0,0,1.08),
      [[.04*r,0],[.94*r,.33*r],[.67*r,-.1*r],[.04*r,-.19*r]],s,.022,'eye');
  } else for(const s of sides){
    const dark=has(f,'jack skull mask');
    oval('orbit'+s,dark?ink:ivory,at(s*.39,.047,.89),[r*.272,r*.262,r*.127],0);
    oval('pupil'+s,dark?accent:ink,at(s*.39,.043,.992),[r*.138,r*.195,.032],0,'eye');
    bead('glint'+s,light,at(s*.325,.126,1.063),r*.052,'eye');
    twig('brow'+s,ink,at(s*.107,.219,1.041),at(s*.736,.424,.848),r*.093,r*.049);
  }
  const grin=has(f,'clown jack oni skull imp beast bull trident');
  if(grin) {
    plate('jaw-grin',ink,at(0,-.372,.89),[[-.559*r,.083*r],[0,0],[.559*r,.083*r],[.218*r,-.297*r],[-.25*r,-.297*r]]);
    for(const s of sides) twig('jaw-fang'+s,ivory,at(.31*s,-.35,1.055),at(.259*s,-.637,1.11),.036,.005);
  } else twig('jaw-lip',ruby,at(-.197,-.433,.933),at(.189,-.451,.954),.018,.012);
  if(f==='nose'||f==='clown') oval('nose',ruby,at(0,-.194,1.142),[.116,.115,f==='nose'?.278:.132],0);
  if(f==='halo') p.ring('halo','accent',at(0,1.291,-.19),.44,[1.301,0,0],.042,gold);
  if(has(f,'king mitre liberty crown star')) {
    const n={king:5,mitre:1,liberty:9,crown:3,star:7}[f];
    oval('diadem',gold,at(0,.77,0),[r*1.056,.099,r],0);
    for(let i=0;i<n;i++){
      const t=n===1?0:(2*i/(n-1)-1);
      plume('crown'+i,at(t,.771,.2),at(1.217*t,1.11,.176),at(1.556*t,1.908-.636*Math.abs(t),.019),
        n===1?.267:.103,body,gold);
    }
    seal(p,'diadem-gem',0,y+r*.902,z+r,.108,n+2);
  } else if(has(f,'cap tricorn beret chef bandana')) {
    oval('hat',f==='chef'?ivory:body,at(0,.884,0),[r*1.14,f==='chef'?.354:.185,r]);
    if(f==='tricorn')plate('brim',ink,at(0,.761,.784),[[-.62,.229],[-.294,.131],[0,.314],[.294,.131],[.62,.229],[.39,-.06],[-.39,-.06]]);
    else if(f==='cap') oval('bill',ink,at(0,.607,.86),[r,.057,.288],0);
    else if(f==='beret')bead('button',gold,at(-.733,1.391,.011),.096);
    else if(f==='bandana')plume('tie',at(-.875,.695,0),at(-1.49,.461,.029),at(-2.05,-.23,-.08),.105,body,accent);
    seal(p,'badge',0,y+r*.759,z+r,.092,5);
  } else if(has(f,'lady bob hood lion tuft')) {
    const hair=f==='lady'?gold:f==='bob'?ink:body;
    oval('hood',hair,at(0,.303,-.321),[r*1.198,r*1.22,r]);
    const n=f==='lion'?11:f==='tuft'?5:7;
    circle(n,(a,i)=>{
      const x=sin(a);
      plume('lock'+i,at(x*.802,.241+cos(a)*.81,-.438),at(x*1.12,.41+cos(a)*1.121,.05),
        at(x*(f==='lion'?1.708:1.214),.174+cos(a)*1.571-(f==='lady'?1.035:0),.404),.154,hair,accent);
    });
    if(f==='hood') seal(p,'hood-clasp',0,y+r*.714,z+r*.953,.126);
  } else {
    const horns={goat:[1.72,.256],bull:[2.062,1.413],jack:[1.93,.53],imp:[1.263,1.802],
      horn:[1.115,1.943],horns:[1.737,2.043],trident:[1.613,1.619],oni:[.673,1.584],
      cat:[1.026,1.301],jackal:[1.233,2.04],bat:[1.761,1.136],beast:[1.582,.726],
      mask:[1.186,.379],clown:[1.85,-.067],nose:[1.621,.817],eye:[1.506,1.025],
      skull:[1.429,-.527],visor:[1.491,.429]};
    const [x,h]=horns[f]||[1.047,1.502];
    for(const s of sides){
      const tip=at(s*x,h,.233);
      curve('horn'+s,f==='jack'?ruby:shade,[[...at(s*.658,.458,-.107),.128],
        [...at(s*x*.83,h*.47+.718,-.088),.102],[...tip,.011]],ivory,up);
      if(has(f,'jack clown'))bead('bell'+s,gold,tip,.078);
      if(has(f,'cat jackal bat'))plate('inner-ear'+s,ruby,at(0,0,.22),[[.566*r,.555*r],[x*r,h*r],[1.002*r,.337*r]],s);
    }
    if(has(f,'trident oni horns')) plume('crest',at(0,.61,.19),at(0,1.248,.44),at(0,2.091,.114),.111,body,accent);
  }
}


// Stage props and instruments are held near the right hand. Auras,
// scenery and attendants are free-standing behind the subject.
function detail(p,d) {
  const {body,accent,box,oval,ring,twig,bead,curve,plate,plume}=p;
  const x=.956,y=1.966,z=.768;
  const post=(height=2.547)=>twig('staff-shaft',gold,[x,.274,z],[x,height,z],.057,.043);
  const band=(key,h,r,tint=gold)=>ring(key,'accent',[0,h,-.719],r,front,.042,tint);
  if(d==='tongue'){
    curve('jaw-tongue',ruby,[[0,1.515,.859,.136,.074],[.09,1.37,1.251,.149,.071],
      [.693,1.169,1.287,.098,.043],[1.177,1.221,1.105,.011,.011]],blaze,up);
  } else if(d==='snake'||d==='helix'){
    for(const s of (d==='snake'?[1]:sides)){
      const knots=[];
      for(let i=0;i<=11;i++){
        const a=i*.679;
        knots.push([s*1.12*sin(a),.571+.231*i,s*1.08*cos(a),.028+i*.011]);
      }
      curve('coil'+s,body,knots,accent);
      if(d==='snake')minion(p,'serpent',...knots[11].slice(0,3),.246,'serpent');
    }
  } else if(d==='zigzag'||d==='cross'){
    for(const s of sides){
      if(d==='cross')twig('stroke'+s,accent,[s*.484,1.012,.724],[-s*.484,1.855,.724],.068);
      else twig('bar'+s,accent,[-.411,1.382+s*.369,.724],[.411,1.382+s*.369,.724],.068);
    }
    if(d==='zigzag')twig('diagonal',accent,[-.411,1.012,.724],[.411,1.751,.724],.068);
  } else if(d==='neck'){
    curve('neck',body,[[-.356,1.027,.452,.167],[-.729,1.569,.81,.103],[-.591,2.673,.796,.136]],ivory);
    minion(p,'second-head',-.591,2.729,.814,.292,d);
  } else if(has(d,'wings feather glide rails jets')) {
    wings(p,d);
  } else if(has(d,'twins crew twin rider skull doll shadow dream triple')) {
    // A pair is the principal and one companion.
    const n=has(d,'crew triple dream')?2:1;
    if(d==='rider') {
      oval('mount',shade,[0,.733,-.142],[.538,.427,.77]);
      for(const s of sides)for(const t of sides)twig('hoof'+s+t,shade,[s*.31,.71,t*.418],[s*.404,.101,t*.621],.125,.074);
      curve('mount-neck',body,[[0,.717,.148,.245],[-.493,1.031,.432,.229],[-.713,1.41,.529,.179]],shade);
      minion(p,'mount-head',-.761,1.42,.577,.348,'rider');
      oval('muzzle',shade,[-.818,1.308,.88],[.224,.189,.23],0);
      return;
    }
    for(let i=0;i<n;i++){
      const a=n===1?1:i===1?-1:1;
      const h=d==='shadow'?2.583:d==='twins'?2.189:d==='dream'?1.22:i===2?1.064:1.926+i*.408;
      const u=a*(n===1?.941:1.064);
      const size=d==='shadow'?.482:has(d,'twins twin')?.396:.296;
      minion(p,'attendant'+i,u,h,.716,size,d);
      if(has(d,'twins twin crew')) {
        oval('companion'+i,shade,[u,h-.559,.683],[.265,.321,.211],0);
        for(const s of sides) {
          twig('escort-leg'+s+i,body,[u+.103*s,h-.704,.699],[u+.193*s,h-1.031,.692],.098,.072);
          twig('escort-arm'+s+i,body,[u+.178*s,h-.51,.731],[u+.432*s,h-.346,.783],.09,.053);
        }
        seal(p,'escort-pin'+i,u,h-.49,.892,.118);
      }
      if(d==='doll')oval('attendant-belly'+i,ivory,[u,h-.367,.759],[.216,.238,.195],0);
    }
  } else if(has(d,'book cards map scroll fan parcel dice')) {
    const n=d==='cards'?4:d==='fan'?8:d==='book'?2:1;
    const cube=has(d,'dice parcel');
    for(let i=0;i<n;i++){
      const a=(i-(n-1)*.5)*(d==='book'?.222:.36);
      const u=x-.132+sin(a)*.452,h=y-.192+cos(a)*.415;
      box('page'+i,'body',[u,h,z+.031*i],[cube?.495:d==='map'?.801:d==='book'?.423:.36,cube?.495:.617,cube?.473:.041],[0,0,-a],d==='fan'?body:ivory);
      seal(p,'stamp'+i,u,h,z+(cube?.236:.024)+.031*i,d==='book'?.138:.096,d==='dice'?8:4);
    }
    if(d==='scroll'||d==='map')for(const s of sides)twig('roll'+s,gold,[.543,y+.22+s*.317,z],[1.121,y+.22+s*.317,z],.058);
    if(d==='parcel')box('ribbon','accent',[x-.132,y+.22,z],[.09,.511,.495],front,ruby);
  } else if(has(d,'mirror scope clock portal hoop disc gears sun vision')) {
    const near=has(d,'mirror scope clock vision'), r=near?.347:d==='sun'?.986:.857;
    const u=near?x:0,h=near?2.378:1.91,w=near?z:-.79;
    if(near)post(h);
    ring('rim','accent',[u,h,w],r,front,d==='portal'?.139:.048,gold);
    if(d==='vision'||d==='portal')gaze(p,'oracle',u,h,w+.055,r*.682);
    else if(d!=='hoop'){
      oval('inset',d==='clock'?ivory:accent,[u,h,w],[r,r,d==='scope'?.304:.062]);
      const n=d==='gears'?10:d==='sun'?14:d==='disc'?7:d==='mirror'?3:12;
      circle(n,(a,i)=>{
        const t=has(d,'clock scope mirror')?.792:1.048;
        box('hour'+i,'accent',[u+r*t*sin(a),h+r*t*cos(a),w+.083],[.115*r,.3*r,.038],[0,0,-a],near?ink:gold);
      });
      if(d==='clock'){
        twig('minute',ink,[u,h,w+.086],[u+.163,h+.164,w+.09],.018);
        twig('hour',ruby,[u,h,w+.092],[u-.148,h+.051,w+.095],.022);
      }
    }
  } else if(has(d,'cape apron throne castle tower')) {
    if(d==='cape'||d==='apron'){
      const v=d==='apron';
      for(const s of sides){
        const w=v?.418:1.237;
        plate('mantle'+s,v?ivory:body,[0,1.382,v?.529:-.454],
          [[-.04,.786],[.362,.842],[w,-.9],[w*.81,-.78],[w*.6,-.988],[-.04,-.914]],s,.078);
        twig('seam'+s,v?ruby:gold,[s*.345,2.179,v?.602:-.361],[s*w,.508,v?.602:-.361],.041,.023);
      }
    }else{
      for(const s of sides){
        const h=d==='tower'?1.21:d==='castle'?2.45:3.077;
        const u=s*(d==='throne'?.865:1.149);
        box('spire'+s,'body',[u,h*.5+.12,-.548],[.323,h,.462],front,shade);
        for(let i=-1;i<=1;i++)box('merlon'+s+i,'body',[u+i*.137,h+.17,-.548],[.085,.25,.451],front,gold);
        seal(p,'crest'+s,u,h-.236,-.301,.113);
      }
      if(d==='throne')box('seat','body',[0,.97,-.473],[1.771,.241,1.43],front,ruby);
    }
  } else if(has(d,'eclipse sigil wreath wind rings halo storm constellation vortex spiral wave moon fog')) {
    const n={eclipse:2,sigil:6,wreath:13,wind:5,rings:3,halo:9,storm:7,constellation:8,vortex:4,spiral:11,wave:10,moon:1,fog:12}[d];
    const h=d==='eclipse'?2.342:1.961;
    if(d==='moon'||d==='eclipse'){
      oval('moon',d==='eclipse'?ink:ivory,[0,h,-.973],[1.008,1.008,.141]);
      if(d==='moon')oval('night',ink,[.217,h+.123,-.864],[.904,.91,.123]);
    }
    band('aura',h,1.086,d==='eclipse'?blaze:accent);
    circle(n,(a,i)=>{
      const u=sin(a),v=cos(a);
      if(d==='rings')ring('orbit'+i,'accent',[u*.903,h+v*.77,-.576],.436,front,.036,gold);
      else if(has(d,'wind wave vortex spiral storm wreath')) {
        const t=d==='spiral'?.514+i*.066:1;
        plume('ripple'+i,[t*u*.814,h+t*v*.814,-.722],[t*u*1.172,h+t*v*1.172,-.517],
          [t*(u*1.17+v*.461),h+t*(v*1.17-u*.461),-.364],d==='wreath'?.122:.168,d==='wreath'?leaf:body,accent);
      } else if(d==='fog')oval('fog'+i,body,[u*1.029,h+v*.94,-.39],[.339,.268,.202],0,'glow');
      else seal(p,'sigil'+i,u*1.08,h+v*1.08,-.69,.15,d==='halo'?6:4);
    });
  } else if(has(d,'coins balls bubbles stars snow drops gems sparks rocks wisps fire flame lava glow')) {
    const n={coins:7,balls:3,bubbles:8,stars:6,snow:12,drops:11,gems:5,sparks:9,rocks:4,wisps:5,fire:8,flame:6,lava:7,glow:10}[d];
    circle(n,(a,i)=>{
      const u=sin(a)*1.168,h=1.876+cos(a)*1.124,w=.39*cos(a*3);
      if(has(d,'fire flame lava wisps drops')){
        plume('flare'+i,[u,h-.179,w],[u+.091,h+.151,w+.04],[u-.107,h+.512,w+.159],d==='drops'?.108:.186,
          has(d,'wisps drops')?body:blaze,accent);
        bead('spark'+i,light,[u+.051,h+.051,w+.164],.063,'eye');
      } else if(has(d,'stars snow gems sparks rocks'))seal(p,'spark'+i,u,h,w,d==='rocks'?.242:.127,d==='snow'?6:d==='stars'?5:4,d==='rocks'?shade:accent);
      else oval('ball'+i,d==='coins'?gold:accent,[u,h,w],[.179,.179,d==='coins'?.059:.179],0,d==='bubbles'?'glow':'accent');
    },.423);
  } else if(has(d,'chains collar strings stitches roots claws spikes wool horns')) {
    for(const s of sides){
      if(d==='chains'||d==='collar'){
        const n=d==='chains'?6:3;
        for(let i=0;i<n;i++)
          ring('link'+s+'-'+i,'accent',[s*(.127+.203*i),1.911+.041*i*i,.471-.054*i],
            .128,[0,i%2?.768:0,0],.032,d==='chains'?shade:gold);
      } else for(let i=0;i<(d==='horns'?1:4);i++){
        const u=s*(.501+i*.103);
        if(d==='strings')twig('string'+s+i,ivory,[u,1.002+i*.061,.22],[s*(.889+i*.142),3.073,.441],.013);
        else if(d==='stitches')box('seam'+s+i,'accent',[s*.23,1.328+i*.148,.594],[.306,.043,.073],[0,0,s*.317],ivory);
        else if(d==='wool')bead('fleece'+s+i,ivory,[u,1.015+i*.37,.246],.273);
        else {
          const h=d==='roots'?.229:d==='claws'?1.456:2.435;
          plume('prong'+s+i,[s*.322,h,-.154],[u,h+.352+i*.148,.059],
            [s*(1.46-.197*i),h+(d==='roots'?-.1:.246)+i*.266,.429],.128,body,ivory);
        }
      }
    }
  } else if(has(d,'guard crest badge shield crown mask puzzle chest tray')) {
    const large=d==='guard'||d==='shield';
    const u=large?-.836:d==='crest'||d==='badge'?0:.872;
    const h=d==='crown'?3.244:large?1.726:1.915,w=large?.798:.759;
    if(d==='tray') oval('tray',gold,[u,h,w],[.567,.064,.417]);
    if(d==='chest'||d==='puzzle')box('case','body',[u,h,w-.218],[.796,.574,.416],front,shade);
    if(large)plate('shield',d==='guard'?shade:body,[u,h,w],[[-.546,.41],[0,.625],[.546,.41],[.47,-.247],[0,-.769],[-.47,-.247]]);
    seal(p,'insignia',u,h,w+.052,large?.347:d==='badge'?.151:.272,
      {guard:8,shield:4,badge:5,crest:6,mask:3,crown:7,puzzle:4,chest:8,tray:5}[d]);
    if(d==='crown'||d==='mask')for(const s of sides)plume('crest'+s,[u+s*.102,h,w],[u+s*.272,h+.218,w],[u+s*.426,h+.409,w],.091,gold,ivory);
  } else if(has(d,'harp notes brass drum')) {
    if(d==='harp'){
      ring('lyre','accent',[x,y+.11,z],.479,front,.073,gold);
      for(let i=-2;i<=2;i++)twig('string'+i,ivory,[x+.118*i,y-.283,z],[x+.118*i,y+.52,z],.012);
    } else if(d==='notes'){
      for(const s of sides){
        oval('note'+s,accent,[s*1.119,2.197+s*.31,z],[.184,.128,.092],0);
        twig('stem'+s,gold,[s*1.119+.158,2.197+s*.31,z],[s*1.119+.158,2.81+s*.31,z],.026);
        twig('flag'+s,ivory,[s*1.119+.158,2.81+s*.31,z],[s*1.119-.074,2.683+s*.31,z],.095,.038);
      }
    } else if(d==='brass') {
      twig('horn',gold,[0,1.993,.546],[x,2.263,1.034],.102,.413);
      oval('bell',ink,[x,2.263,1.079],[.323,.33,.123],0);
    } else {
      twig('drum',ruby,[.22,1.061,.884],[.22,1.658,.884],.491);
      oval('drumhead',ivory,[.22,1.659,.884],[.501,.058,.501],0);
      for(const s of sides)twig('mallet'+s,gold,[s*.88,2.07,.749],[s*.265,1.742,.899],.033,.082);
    }
  } else if(has(d,'cage lamp lantern flasks chalice pumpkin pod camera bee hat flower eye jaws')) {
    if(has(d,'cage lamp lantern')) {
      const n=d==='cage'?8:d==='lamp'?4:6;
      circle(n,(a,i)=>twig('bar'+i,gold,[x+.351*sin(a),y-.347,z+.334*cos(a)],
        [x+.293*sin(a),y+.463,z+.292*cos(a)],.028));
      for(const s of sides)oval('rim'+s,shade,[x,y+.052+s*.413,z],[.408,.072,.371],0);
      if(d==='cage')minion(p,'prisoner',x,y,z,.227,d);
      else bead('light',accent,[x,y,z],.239,'eye');
    } else if(d==='flower') {
      circle(8,(a,i)=>plume('petal'+i,[x,y,z],[x+.276*sin(a),y+.276*cos(a),z+.167],[x+.526*sin(a),y+.526*cos(a),z],.127,ruby,ivory));
      bead('pollen',gold,[x,y,z+.147],.142);
    } else if(d==='camera'){
      box('camera','body',[x,y,z],[.814,.56,.264],front,ink);
      ring('lens','accent',[x,y,z+.154],.207,front,.044,shade);
      bead('lens-glass',accent,[x,y,z+.154],.134);
    } else if(d==='eye')gaze(p,'watcher',x,y,z,.321);
    else if(d==='jaws')minion(p,'mouth',x,y,z,.368,'skull');
    else if(d==='hat'){
      oval('brim',ink,[x,y,z],[.516,.059,.463],0);
      twig('hat',body,[x,y,z],[x,y+.555,z],.293,.335);
    }else if(d==='flasks'||d==='chalice') {
      const n=d==='flasks'?2:1;
      for(let i=0;i<n;i++){
        const u=x-i*.496;
        oval('cup'+i,n===1?gold:accent,[u,y,z],[.248,.261,.226]);
        twig('stem'+i,ivory,[u,y,z],[u,y+(n===1?-.341:.419),z],.069,.112);
      }
    } else {
      const tint=d==='pumpkin'?blaze:d==='bee'?gold:leaf;
      oval('fruit',tint,[x,y,z],[.364,d==='pod'?.496:.317,.308]);
      if(d==='bee')for(const s of sides)bead('wing'+s,ivory,[x+s*.287,y+.249,z],.168);
      twig('stem',leaf,[x,y+.207,z],[x+.07,y+.46,z],.067,.042);
      for(const s of sides)bead('seed'+s,ink,[x+s*.146,y,z+.268],.063);
    }
  } else {
    // Hand-held standards with distinct finials and handles.
    const h=2.436;
    post(h);
    if(has(d,'staff key anchor scales')){
      ring('staff-ring','accent',[x,h,z],d==='staff'?.305:.189,front,.051,gold);
      if(d==='staff') seal(p,'staff-focus',x,h,z,.175);
      if(d==='key')for(const s of sides)box('ward'+s,'accent',[x+.159,.521+s*.123,z],[.324,.093,.084],front,gold);
      if(d==='anchor')for(const s of sides)plume('fluke'+s,[x,.473,z],[x+s*.372,.608,z],[x+s*.502,.978,z],.101,shade,ivory);
      if(d==='scales')for(const s of sides){
        const u=x+s*.451;
        twig('beam'+s,gold,[x,h,z],[u,h,z],.038);
        twig('wire'+s,ivory,[u,h,z],[u,h-.497,z],.014);
        oval('pan'+s,gold,[u,h-.504,z],[.17,.078,.166],0);
      }
    } else if(has(d,'tools clubs brush lance shears fork')){
      const n=d==='fork'?3:d==='shears'||d==='tools'?2:1;
      for(let i=0;i<n;i++){
        const t=i-(n-1)*.5;
        if(d==='clubs')twig('club',shade,[x,h-.289,z],[x,h+.657,z],.132,.299);
        else plume('tip'+i,[x,h-.221,z],[x+t*.293,h+.264,z],[x+t*.375,h+(d==='lance'?.925:.66),z],
          d==='brush'?.232:d==='tools'?.183:.117,d==='brush'?ink:ivory,accent);
      }
    } else throw Error('Unknown inferno ornament '+d);
  }
}


// Shoulder span, height of collar and hip, stance, reach and helmet radius.
const posture={
  stage:      [.41,2.074,1.143,.39,.882,.371],
  sovereign:  [.64,2.317,1.217,.474,1.031,.36],
  abyss:      [.736,2.094,1.094,.657,1.14,.424],
  ossuary:    [.475,2.213,1.124,.493,1.037,.367],
  garden:     [.315,2.104,1.203,.255,.719,.397],
  captain:    [.531,2.18,1.144,.509,.818,.387],
  expedition: [.546,2.12,1.176,.556,.944,.339],
  court:      [.406,2.201,1.127,.389,.892,.36],
  juggernaut: [.792,2.027,1.025,.696,1.017,.401],
  revenant:   [.607,2.081,1.306,.443,1.142,.358],
  deity:      [.767,2.358,1.299,.481,1.15,.383],
  unbound:    [.685,2.016,1.114,.57,1.139,.426],
  duo:        [.356,1.729,.921,.332,.661,.458],
  sprite:     [.325,1.677,.902,.326,.735,.53]
};

function figure(p,f,d,g) {
  const {body,accent,oval,bead,twig,curve,plate,plume}=p;
  const [span,h,hip,stride,reach,r]=posture[g];
  const thin=g==='ossuary', heavy=has(g,'juggernaut abyss unbound');
  const armor=has(g,'expedition sovereign juggernaut');
  const dance=has(g,'stage sprite garden duo');
  const float=has(g,'deity revenant');
  const robe=has(g,'garden court sovereign deity');
  const free=has(d,'twins crew cards stars bubbles notes coins balls storm');
  const raised=has(d,'staff brush shears lance scales clock');
  const width=span*.892;
  const radius=thin?.077:heavy?.233:dance?.106:.142;
  const waist=hip+.182;
  curve('spine',thin?ivory:body,[[0,hip-.133,-.08,width*.742,width*.69],
    [0,waist,-.062,width*.592,width*.588],[0,h-.184,0,width,width*.824],
    [0,h,.023,width*1.059,width*.712],[0,h+.181,.071,width*.49,width*.441]],body,[1,0,0],12);
  portrait(p,f,h+r+.114,.185,r);
  if(robe) {
    const hem=g==='garden'?.931:g==='deity'?.784:.298;
    curve('skirt',shade,[[0,hem,-.093,.769,.611],[0,hem+.267,-.104,.624,.526],
      [0,hip,-.086,.399,.344],[0,waist,0,width*.648,width*.61]],body,[1,0,0],12);
    for(let i=-3;i<=3;i++){
      const t=i/3;
      plume('pleat'+i,[.21*t,waist,.17],[.433*t,hip,.308-.213*t*t],
        [.764*t,hem-.061+.085*(i%2),.534-.387*t*t],.118,body,i%2?gold:accent);
    }
  } else if(float) {
    curve('wisp',body,[[-.712,.329,-.372,.012],[.144,.564,-.546,.225],[.201,.908,-.196,.324],[0,hip,.042,.379]],accent);
  }
  if(thin) for(let i=0;i<4;i++)for(const s of sides){
    const y=h-.128*i;
    curve('rib'+s+i,ivory,[[0,y,-.25,.052],[s*(.466-.041*i),y-.069,.091,.057],
      [s*.051,y-.14,.389-.035*i,.028]],ivory,up);
  }
  if(d==='rider')for(const s of sides) {
    twig('thigh'+s,body,[s*.161,hip,-.037],[s*.554,.931,.212],.141,.123);
    twig('boot'+s,ink,[s*.554,.931,.212],[s*.526,.418,.094],.117,.079);
  }
  if(g==='captain'){
    plate('sash',ruby,[0,1.459,.422],[[-.46,.294],[.507,.002],[.42,-.146],[-.426,.104]]);
    minion(p,'insignia',0,1.513,.479,.134,'skull');
  }
  if(g==='stage'||g==='garden') {
    for(let i=-3;i<=3;i++) bead('ruff'+i,ivory,[i*.116,h+.124+.017*i*i,.306-.011*i*i],.101);
  }
  for(const s of sides) {
    if(!float && d!=='rider') {
      const step=free||g==='stage';
      const lift=step&&s<0?.215:0;
      const knee=[s*stride*.874,.646+lift,s*.174+.176];
      const foot=[s*stride,.227+lift,s*.153];
      twig('thigh'+s,thin?ivory:shade,[s*width*.408,hip,.018],knee,radius*1.23,radius*.932);
      twig('shin'+s,thin?ivory:body,knee,foot,radius,radius*.758);
      oval('foot'+s,ink,[foot[0],.178+lift,foot[2]+.114],[radius+.054,.134,radius+.196],0);
      bead('knee'+s,armor?gold:accent,knee,radius*1.065);
    }
    const a=[s*span,h-.025,0];
    const elbow=[s*(span+.31),h-.51+(free?.302:0),s*.117+.021];
    const hand=[s*reach,free?h+.124+s*.147:raised&&s>0?1.92:h-.571+s*.163,.542];
    twig('upper-arm-'+s,thin?ivory:body,a,elbow,radius*1.25,radius*.857);
    twig('gauntlet-'+s,thin?ivory:shade,elbow,hand,radius*1.22,radius*.812);
    bead('hand-'+s,dance?ivory:body,hand,radius*1.094);
    if(armor||heavy) {
      oval('pauldron'+s,shade,a,[radius+.148,radius+.085,radius+.073]);
      plate('cuirass'+s,body,[0,h,width*.814],[[.021,-.439],[span+.138,.068],[span*.29,.068],[.007,-.034]],s);
      plume('spaulder'+s,a,[s*(span+.303),h+.123,.134],[s*(span+.485),h+.425,.023],.152,body,gold);
    }
    if(heavy||float||g==='sprite')for(let i=-1;i<=1;i++) {
      const [u,v,w]=hand;
      plume('hand-'+s+'-talon'+i,[u+i*.106,v,w],[u+i*.118,v-.171,w+.175],[u+i*.105,v-.261,w+.349],.064,body,ivory);
    }
    if(g==='court'||g==='revenant'){
      plume('sleeve'+s,elbow,[s*.672,1.111,-.05],[s*1.107,.458,-.117],.288,body,accent);
    }
    if(g==='unbound'||g==='abyss'){
      curve('tendril'+s,ink,[[s*.34,hip,-.14,.162],[s*1.171,.753,-.41,.111],
        [s*1.389,1.23,-.21,.091],[s*1.249,1.554,.012,.012]],accent);
    }
    if(g==='deity'){
      twig('lower-arm'+s,shade,[s*.387,1.837,-.045],[s*1.149,1.109,.068],.16,.125);
      bead('lower-hand'+s,gold,[s*1.149,1.109,.068],.162);
    }
  }
  if(g==='abyss'&&d!=='wings') wings(p,'bat',1.801);
  seal(p,'heart',0,h-.184,width*.894+.051,span*.279,heavy?6:g==='stage'?3:4);
}

function quadruped(p,f,d,g) {
  const {body,accent,curve,oval,twig,plume}=p;
  const high=g==='herald', water=has(f,'whale egg snake'), bird=has(f,'bird bat');
  const h=high?1.702:1.296;
  oval('flank',body,[0,h,-.149],[.617,.519,.931],2);
  oval('bib',ivory,[0,h+.11,.411],[.491,.448,.416]);
  if(high&&!has(d,'wings glide feather'))wings(p,'bat',h+.297);
  if(water) {
    curve('tail',body,[[-1.189,2.36,-.833,.013],[-.984,1.31,-.908,.222],[-.357,.913,-.736,.314],[0,h,-.554,.372]],accent);
  }else for(const s of sides){
    const n=bird?1:2;
    for(let i=0;i<n;i++){
      const z=i===0?.4:-.631;
      const joint=[s*.548,h*.551,z+(i?.169:-.115)];
      const foot=[s*.61,high?.643:.232,z+.061];
      twig('haunch'+s+i,body,[s*.362,h,z],joint,bird?.107:.225,.154);
      twig('paw'+s+i,shade,joint,foot,.129,.159);
      oval('toes'+s+i,ivory,[foot[0],foot[1]-.053,foot[2]+.128],[.227,.134,.277],0);
    }
    if(bird&&!high&&d!=='wings')plume('wing-'+s,[s*.369,h,.013],[s*.91,h+.156,-.276],[s*1.369,h+.749,-.472],.314,body,accent);
  }
  if(f==='whale') {
    for(const s of sides){
      plume('flipper'+s,[s*.298,h,-.06],[s*.977,h-.114,.141],[s*1.342,h+.376,-.428],.187,body,ivory);
      plume('fluke'+s,[-.886,1.776,-.833],[-.91+.241*s,2.056,-.723],[-.91+.584*s,2.272,-.741],.134,body,ivory);
    }
  }
  const n=has(f,'double chimera')?2:has(f,'triple masks')?3:1;
  if(n>1){
    for(let i=0;i<n;i++) minion(p,'head'+i,(i-(n-1)*.5)*.731,h+.656+(i%2)*.249,.638,.399,f);
  }else{
    const face={wolf:'jackal',sheep:'goat',tiger:'cat',bear:'beast',tapir:'nose',bird:'tuft',snake:'eye',whale:'mask',egg:'halo'}[f]||f;
    portrait(p,face,h+.684,.622,.442);
    if(f==='bird')plume('beak',[0,h+.541,.999],[0,h+.461,1.224],[0,h+.241,1.334],.137,gold,ivory);
    if(f==='sheep'||f==='lion'||f==='bear')circle(f==='sheep'?10:6,(a,i)=>{
      p.bead('ruff'+i,ivory,[.561*sin(a),h+.641+.555*cos(a),.454],.219);
    });
    if(f==='tiger'||f==='wolf')for(const s of sides)for(let j=0;j<3;j++)
      plume('stripe'+s+j,[s*.122,h-.071,-.031-j*.27],[s*.519,h+.337,.134-j*.206],[s*.657,h-.114,.072-j*.178],.079,ink,shade);
  }
}

function floating(p,f,d,g) {
  const {body,accent,curve,oval,twig,plate,box,plume}=p;
  const h=1.829;
  if(g==='vapor') {
    const n={flame:5,wraith:3,cloud:7,slime:4,mask:6,storm:8,rock:9,snowman:2}[f];
    circle(n,(a,i)=>{
      const x=sin(a),z=cos(a);
      if(has(f,'cloud storm snowman')) oval('puff'+i,body,[x*.517,1.143+.246*sin(2*a),z*.389],[.466,.527,.397]);
      else curve('spiral'+i,body,[[.311*x,.246+.154*sin(a),.391*z,.016],[.824*x,1.081,z*.674,.118],
        [.479*x,1.734,.313*z,.241],[.627*x,2.296+.385*z,.541*z,.043]],accent);
    });
    oval('trunk',body,[0,1.171,0],[.592,.661,.52]);
    portrait(p,f==='mask'?'mask':f==='slime'?'eye':f==='snowman'?'cap':'imp',2.014,.093,.554);
  } else if(g==='maw'){
    if(f==='chest')for(const s of sides)box('lid'+s,'body',[0,h+s*.518,0],[1.849,.548,1.091],[s*-.37,0,0],body);
    else oval('body',body,[0,h,0],[.973,f==='sphere'?.982:f==='jaw'?.792:.843,.893],2);
    oval('jaw-cavern',ink,[0,h-.133,.541],[.826,.534,.459]);
    for(const s of sides) {
      gaze(p,'eye'+s,s*.318,h+.395,.833,.185);
      for(let j=-3;j<=3;j++){
        const x=j*.194,y=h-.133+s*(.411-.019*j*j);
        twig('jaw-fang'+s+j,ivory,[x,y,.876-.02*j*j],[x,y-s*(.248+.042*(j%2)),1.014-.025*j*j],.096,.008);
      }
      plume('spur'+s,[s*.516,h+.271,0],[s*.989,h+.531,-.218],[s*1.186,h+1.108,-.143],.197,body,accent);
    }
  } else {
    const n={cube:4,triangle:3,sphere:8,mirror:6,portal:5,eye:9,serpent:7,wing:10,hand:4,skull:6}[f];
    if(f==='cube')box('cube','body',[0,h,0],[1.357,1.357,1.357],[.108,.187,.079],body);
    else if(f==='sphere')oval('sphere',body,[0,h,0],[.791,.791,.791],2);
    else seal(p,'frame',0,h,-.162,.919,n,body);
    circle(n,(a,i)=>{
      const x=sin(a),y=cos(a);
      plume('tooth'+i,[x*.521,h+y*.521,0],[x*.946,h+y*.952,-.123],[x*1.271,h+y*1.271,-.345],.183,body,accent);
      seal(p,'satellite'+i,x*.961,h+y*.961,.031,.143,n);
    });
    if(g==='jailer'){
      for(const s of sides)curve('arm'+s,body,[[s*.116,h,.033,.214],[s*.823,h-.592,.207,.217],
        [s*1.216,h-.091,.376,.129],[s*1.046,h+.438,.291,.019]],ivory);
      if(f==='wing'&&d!=='wings')wings(p,'bat');
    }
    gaze(p,'eye',0,h,f==='cube'?.728:f==='sphere'?.677:.171,.477);
  }
}

function mechanism(p,f,d,g) {
  const {body,accent,twig,box,bead,plate,oval,ring,plume}=p;
  const h=g==='dread'?2.02:1.754;
  const radial=has(f,'ring cog crystal eye');
  if(radial){
    const n=f==='crystal'?6:f==='cog'?11:f==='ring'?8:5;
    ring('rim','body',[0,h,0],.732,front,.185,body);
    circle(n,(a,i)=>{
      box('spoke'+i,'body',[.842*sin(a),h+.842*cos(a),0],[.214,.419,.384],[0,0,-a],shade);
      seal(p,'stud'+i,.854*sin(a),h+.854*cos(a),.196,.087);
    });
    gaze(p,'core',0,h,.01,.51);
  } else {
    if(has(f,'pod barrel'))twig('boiler',body,[0,1.03,0],[0,h+.701,0],f==='pod'?.398:.696,.657);
    else box('shell','body',[0,h,0],[1.169,1.296,.965],[0,0,f==='stove'?.117:0],body);
    portrait(p,f==='ram'?'bull':f==='scythe'?'trident':f==='golem'?'visor':'eye',h+.751,.116);
    for(let i=-2;i<=2;i++)box('vent'+i,'accent',[0,h+i*.137,.533],[.793,.069,.191],front,i%2?accent:ink);
  }
  for(const s of sides){
    const k='gauntlet-'+s;
    const a=[s*.55,h+.188,.01],elbow=[s*1.079,h-.053,-.071],tip=[s*.975,h-.65,.226];
    twig('upper-arm-'+s,shade,a,elbow,.198,.207);
    bead(k+'hinge',gold,elbow,.258);
    twig(k+'cuff',body,elbow,tip,.211,.247);
    if(g==='dread'){
      plate(k+'hook',ivory,tip,[[.192,.348],[.391,.062],[.129,-.303],[-.286,-.592],[-.062,-.107]],s,.192);
      plume('jet'+s,[s*.435,1.497,-.137],[s*.554,.96,-.197],[s*.414,.267,-.264],.261,blaze,accent);
    }else{
      oval(k+'hand',ink,tip,[.243,.217,.266],0);
      box('leg'+s,'body',[s*.331,.841,.027],[.458,.911,.471],front,shade);
      box('foot'+s,'body',[s*.385,.301,.148],[.639,.363,.806],front,body);
    }
  }
}

function swarm(p,f) {
  const {body,accent,oval,twig,plume}=p;
  const n=f==='spider'?4:f==='mantis'?2:3;
  oval('thorax',shade,[0,1.443,-.061],[.549,.769,.651]);
  oval('elytra',body,[0,1.545,-.508],[.692,.827,.662],2);
  for(const s of sides){
    for(let i=0;i<n;i++){
      const k='pincer-limb-'+s+'-'+i;
      const z=.564-.422*i;
      const knee=[s*(1.104+.17*sin(i)),1.531+.071*i,z];
      twig(k,body,[s*.27,1.244,z*.681],knee,.126,.069);
      twig(k+'shin',shade,knee,[s*(1.253-.129*i),.613+.046*i,z*1.307],.084,.012);
      p.bead(k+'knuckle',accent,knee,.094);
    }
    if(has(f,'stag mantis horn'))plume('mandible'+s,[s*.411,2.059,.217],[s*.86,2.678,.385],[s*.37,3.199,.528],.185,shade,ivory);
  }
  portrait(p,f==='bug'?'visor':f==='pod'?'eye':f==='stag'?'bull':f==='horn'?'horn':'imp',2.124,.5,.417);
  if(f==='moth')wings(p,'moth',2);
}


function relic(p,f) {
  const {body,accent,box,twig,ring,oval,plate,plume}=p;
  const h=1.88;
  if(has(f,'axe knife fork scissors')) {
    twig('shaft',shade,[0,.236,0],[0,2.891,0],.164,.098);
    for(const s of sides) {
      if(f==='axe')plate('edge'+s,ivory,[0,2.411,-.131],[[0,.411],[.844,.532],[1.124,.743],[1.037,-.247],[.714,-.46],[.123,-.178]],s,.254);
      if(f==='knife')plume('blade'+s,[0,1.864,0],[s*.215,2.64,0],[0,3.64,.067],.265,ivory,accent);
      if(f==='fork')plume('tine'+s,[0,1.84,0],[s*.661,2.19,0],[s*.681,3.253,.067],.163,gold,ivory);
      if(f==='scissors'){
        ring('grip'+s,'body',[s*.419,1.073,0],.362,front,.089,body);
        plume('shear'+s,[s*.411,1.419,0],[-s*.222,2.552,.117],[-s*.965,3.36,.093],.189,body,ivory);
      }
    }
  } else if(has(f,'pillar tower barrel scroll pawn mushroom')) {
    const r=f==='pawn'?.329:f==='barrel'?.697:f==='scroll'?.618:.473;
    twig('pillar',body,[0,.283,0],[0,2.613,0],r,r*.893);
    for(const s of sides)oval('rim'+s,gold,[0,1.496+s*1.113,0],[r+.183,.166,r+.183],0);
    if(f==='mushroom')oval('cap',ruby,[0,2.61,0],[1.083,.583,.984]);
    if(f==='pawn')p.bead('pawn',body,[0,2.596,0],.577);
    if(f==='tower')for(let i=-2;i<=2;i++)box('spire'+i,'body',[i*.254,2.761,0],[.18,.314,.496],front,body);
  } else if(has(f,'hand shoes shackles')) {
    for(const s of sides){
      if(f==='shoes'){
        oval('shoe'+s,body,[s*.61,1.347,.189],[.501,.57,.693]);
        twig('cuff'+s,shade,[s*.599,1.416,-.244],[s*.588,2.599,-.177],.461,.408);
      } else if(f==='shackles') ring('cuff'+s,'body',[s*.62,h,0],.481,front,.154,body);
      else if(s===1){
        oval('palm',body,[0,h,0],[.601,.608,.325]);
        for(let i=-2;i<=2;i++) twig('finger'+i,body,[i*.24,h+.235,0],[i*.43,3.213-i*i*.106,.139],.145,.093);
      }
    }
  } else {
    oval('sphere',body,[0,h,0],[.821,.832,.657],2);
    if(f==='flower')circle(9,(a,i)=>plume('petal'+i,[.423*sin(a),h+.423*cos(a),.149],
      [.855*sin(a),h+.855*cos(a),.339],[1.292*sin(a),h+1.292*cos(a),.036],.24,body,accent));
    if(f==='shell'||f==='cell')for(let i=-2;i<=2;i++)
      ring('ripple'+i,'accent',[0,h+i*.279,0],.817-i*i*.052,[1.517,0,0],.061,gold);
  }
  gaze(p,'oracle',0,h,.637,.36);
  for(const s of sides)plume('tassel'+s,[s*.258,1.367,.316],[s*.753,1.23,.275],[s*1.016,1.541,.427],.127,body,gold);
}

function voyage(p,f) {
  const {body,box,curve,twig,ring,plate}=p;
  if(f==='ship') {
    curve('hull',body,[[0,1.631,-1.193,.139],[0,1.153,-.743,.659],[0,1.115,.658,.674],[0,1.653,1.302,.171]],shade);
    twig('mast',gold,[0,1.061,-.297],[0,3.288,-.309],.091,.057);
    plate('sail',ivory,[0,2.366,-.313],[[-.912,.415],[.931,.704],[1.141,-.624],[-1.027,-.446]]);
    minion(p,'standard',0,2.46,-.176,.286,'skull');
  }else{
    const bus=f==='bus';
    for(const s of sides){
      if(bus)box('bus'+s,'body',[s*.491,1.628,0],[.961,1.361,1.602],front,body);
      box('window'+s,'accent',[s*.435,1.912,.81],[.777,.488,.053],front,ink);
      for(const t of sides) if(bus||t===1)
        ring('wheel'+s+t,'body',[s*.676,.696,t*.521],.404,front,.132,shade);
    }
    if(!bus)portrait(p,'cap',2.306,.136,.4);
  }
  for(const s of sides)gaze(p,'headlight'+s,s*.371,1.468,f==='ship'?1.017:.899,.183);
}

const builders={
  ...Object.fromEntries(Object.keys(posture).map(k=>[k,figure])),
  familiar:quadruped, herald:quadruped, vapor:floating, maw:floating, geometry:floating,
  engine:mechanism, dread:mechanism, swarm, relic, jailer:floating, voyage
};
export const infernoBuilders = Object.fromEntries(Object.entries(builders).map(([group,build])=>[
  'inferno13-'+group, p=>{
    const [, , form, ornament] = p.anatomy.split('-');
    build(p,form,ornament,group);
    detail(p,ornament);
  }
]));
