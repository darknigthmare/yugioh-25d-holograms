// Original articulated machines. Coordinate units are shared with the
// projection ring and the wing, mandible, shoulder and pincer shader pivots.
const { PI, sin, cos } = Math;
const side = [-1, 1], face = [0, 0, 0];
const ink = '#18243e', iron = '#415976', alloy = '#b1cee3', ivory = '#fff6db';
const gold = '#ffbd54', neon = '#9bffff', ruby = '#fa5063', jade = '#57e9b9';
const hot = '#ff8b38', blue = '#419be7', plum = '#a06fd6';
const any = (x, ...values) => values.includes(x);
function repeat(n, add) {
  for (let i=0; i<n; i++) add(i, i*2*PI/n);
}

function machine(p) {
  const [, rig, form, detail] = p.anatomy.split('-');
  const block = (name, tint, at, dims, angle, batch = 'body') =>
    p.box(name, batch, at, dims, angle, tint);
  function panel(name, tint, [x,y,z], [w,h,d], cut = .26) {
    const a=w/2, b=h/2, k=Math.min(a,b)*cut;
    p.plate(name,tint,[x,y,z-d/2],[[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],
      [a-k,-b],[-a+k,-b],[-a,-b+k],[-a,b-k]],1,d,'body');
  }
  function hub(key,x,y,z,r,teeth=0,tint=p.accent) {
    p.twig(key+'-cap',iron,[x,y,z-.12],[x,y,z],r,r*.94);
    if(teeth) repeat(teeth,(i,a)=>{
      block(key+'-lug-'+i,alloy,[x+r*cos(a),y+r*sin(a),z-.06],
        [r*.43,r*2.7/teeth,.103],[0,0,a]);
    });
    p.ring(key+'-bezel','accent',[x,y,z],r*.806,face,r*.143,teeth ? gold : tint);
    p.oval(key+'-eye',tint,[x,y,z+.016],[r*.529,r*.529,r*.24],0,'eye');
    if(r>.19) p.bead(key+'-glint',ivory,[x-r*.156,y+r*.202,z+r*.229],r*.115,'eye');
  }
  return {...p, rig, form, detail, block, panel, hub};
}

// A socket on each body accepts a fitting. The silhouettes remain readable
// edge-on through bent piping, layered plates and fully modelled housings.
function mount(p,x,y,z,r=.46) {
  const {detail:k,body,accent,twig,bead,oval,plate,block,panel,plume,ring,hub} = p;
  const pos=(u=0,v=0,w=0)=>[x+u*r,y+v*r,z+w*r];
  const bars=(name,tint,u,v,w,l,h,d,a=0,batch='body')=>
    block(name,tint,pos(u,v,w),[l*r,h*r,d*r],[0,0,a],batch);
  const edge=(name,tint,u,v,w,outline,s=1)=>
    plate(name,tint,pos(u,v,w),outline.map(([a,b])=>[a*r,b*r]),s,.16*r);
  const rod=(key,tint,a,b,w,f=w)=>twig(key,tint,pos(...a),pos(...b),w*r,f*r);
  const jewel=(name,tint,u,v,w,a)=>bead(name,tint,pos(u,v,w),r*a,'eye');
  const loop=(key,tint,u,v,w,d,thick=.09,angle=face)=>
    ring(key,'accent',pos(u,v,w),d*r,angle,r*thick,tint);
  const crystal=(key,tint,u,v,w,a)=>{
    rod(key+'-point',tint,[u,v,w],[u,v+a,w],.45*a,.015);
    rod(key+'-base',alloy,[u,v,w],[u,v-a*.65,w],.45*a,.015);
  };
  if (any(k,'cog','gear','clock','gauge','gong','target')) {
    if(k==='target') {
      loop('target-rim',ruby,0,0,.12,.87,.15);
      loop('target-mark',ivory,0,0,.12,.55,.13);
      jewel('bullseye',ruby,0,0,.12,.284);
    } else if(k==='gong') {
      for(const s of side) bars('gong-post-'+s,iron,s*.95,.31,0,.156,2.13,.19);
      bars('gong-brace',gold,0,1.31,0,2.36,.214,.23);
      rod('gong',gold,[0,0,0],[0,0,.249],.975,.778);
      jewel('gong-boss',hot,0,0,.274,.312);
    } else {
      hub('dial',x,y,z+.077,r,k==='cog'?12:k==='gear'?8:0,k==='gauge'?jade:accent);
      if(k==='clock'||k==='gauge') {
        repeat(k==='clock'?12:6,(i,a)=>bars('tick-'+i,ivory,.709*sin(a),.709*cos(a),.331,.072,.237,.075,-a));
        rod('indicator',ruby,[0,0,.53],k==='clock'?[.398,.571,.53]:[-.514,.293,.53],.07,.02);
        if(k==='clock') rod('hour',ink,[0,0,.537],[-.293,.161,.537],.081);
      }
    }
  } else if(any(k,'triad','quad','twin','jets','core','reactor','docking','zero')) {
    const n=k==='triad'?3:k==='quad'?4:any(k,'twin','jets')?2:1;
    const d=n===1?.94:.448;
    repeat(n,(i,a)=>{
      const u=n===1?0:.677*cos(a-PI/2*(n%2)),v=n===1?0:.677*sin(a-PI/2*(n%2));
      const h=k==='jets'?.977:k==='reactor'?.588:.393;
      rod('nozzle-'+i,iron,[u,v,-.153],[u,v,h],d*.71,d);
      loop('casing-'+i,alloy,u,v,h,d*.93,d*.145);
      if(k!=='zero') jewel('thruster-'+i,k==='jets'?hot:neon,u,v,h,d*.532);
      if(k==='core') repeat(6,(j,b)=>bars('radiator-'+j,accent,cos(b),sin(b),.256,.43,.239,.23,b));
      if(k==='reactor') repeat(3,(j,b)=>edge('fan-'+j,accent,0,0,h+.033,
        [[.23,.27],[.63,.43],[.703,.707],[.484,.523]].map(([u,v])=>[u*cos(b)-v*sin(b),u*sin(b)+v*cos(b)])));
      if(k==='docking')for(const s of side)bars('hatch-'+s,body,.627*s,0,.536,.734,1.556,.155);
    });
  } else if(any(k,'halo','vortex','rings','orbit','infinity','runes','null','orb','mind','ball','spring','buoy')) {
    if(k==='spring') {
      repeat(6,i=>loop('coil-'+i,alloy,0,i*.298,0,.588,.091,[1.34,0,0]));
      jewel('bob',ruby,0,1.587,0,.341);
    } else if(k==='ball') {
      oval('ball','#9e5632',pos(),[r*.577,r*.937,r*.61]);
      bars('seam',ivory,0,0,.619,.056,1.072,.053);
      repeat(4,i=>bars('lacing-'+i,ivory,0,i*.218-.318,.622,.37,.056,.055));
    } else if(k==='infinity') {
      for(const s of side)loop('knot-'+s,accent,s*.597,0,.21,.631,.137,[.447*s,0,0]);
      crystal('nexus',neon,0,0,.46,.321);
    } else if(k==='halo') loop('halo',gold,0,1.159,-.375,1.228,.12,[1.032,0,0]);
    else if(k==='orb'||k==='mind') {
      oval('orb',k==='mind'?plum:neon,pos(),[r*.83,r*.82,r*.83],2);
      loop('axis',gold,0,0,0,.96,.087,[1.126,0,.384]);
      if(k==='mind') jewel('eye',ivory,0,0,.78,.28);
    } else {
      loop('rim',k==='buoy'?ruby:accent,0,0,.108,1,.135);
      if(k==='vortex'||k==='orbit'||k==='rings'){
        loop('orbit',alloy,0,0,.108,.863,.069,[.61,.801,.6]);
        if(k==='orbit') jewel('satellite',ruby,.733,.59,.403,.195);
        if(k==='rings') loop('inner',gold,0,0,.109,.702,.083,[-.384,.84,0]);
        if(k==='vortex') jewel('gravity',plum,0,0,.125,.567);
      } else if(k==='null') bars('slash',ruby,0,0,.245,2.217,.23,.188,.778);
      else repeat(k==='buoy'?4:9,(i,a)=>bars('rune-'+i,k==='buoy'?ivory:neon,sin(a),cos(a),.13,
        k==='buoy'?.608:.148,.392,.336,-a));
    }
  } else if(any(k,'prism','crystal','star','sun','flower','sparks','slime','friends')) {
    const n=k==='slime'?7:k==='friends'?3:k==='star'?5:k==='prism'?3:k==='crystal'?4:8;
    repeat(n,(i,a)=>{
      const u=sin(a),v=cos(a);
      if(k==='flower') oval('petal-'+i,ruby,pos(u*.627,v*.627,.132),
        [r*.371,r*.381,r*.181],0);
      else if(k==='friends'){
        oval('pal-'+i,[hot,blue,jade][i],pos((i-1)*.786,i%2?1.043:.54,.09),[r*.441,r*.502,r*.416]);
        for(const s of side)jewel('dot-'+i+s,ivory,(i-1)*.786+s*.155,i%2?1.093:.59,.475,.068);
      } else if(k==='prism'||k==='crystal') crystal('crystal-'+i,i%2?accent:body,u*.687,v*.517,.146,i?.667:1.04);
      else if(k==='slime'||k==='sparks') jewel('droplet-'+i,k==='slime'?jade:hot,u*.923,v*.96,.166,i%2?.185:.291);
      else {
        const h=k==='sun'?1.169:1.369;
        edge('ray-'+i,gold,0,0,.134,[[u*.34-v*.269,v*.34+u*.269],[u*h,v*h],[u*.34+v*.269,v*.34-u*.269]]);
      }
    });
    if(k!=='friends') jewel('seed',k==='flower'?gold:accent,0,0,.284,.436);
  } else if(any(k,'visor','mirror','wall','gate','armor','fortress','dice','checker','console','cross','cards','tickets')) {
    if(any(k,'wall','gate','fortress','armor','mirror')) {
      for(const s of side) edge('shield-'+s,k==='mirror'?alloy:body,0,0,.168,
        [[0,1.16],[1,.824],[.86,-.488],[0,-1.202]],s);
      repeat(k==='gate'?7:3,i=>{
        const u=(i-(k==='gate'?3:1))*.24;
        bars('brace-'+i,accent,u,0,.379,.117,1.752-Math.abs(u)*.478,.145);
      });
      if(k==='fortress'||k==='wall')repeat(k==='fortress'?5:3,i=>{
        const u=k==='fortress'?(i-2)*.411:(i-1)*.698;
        bars('merlon-'+i,alloy,u,.996,.181,.289,.533,.413);
      });
      if(k==='armor') jewel('armor-boss',gold,0,0,.44,.402);
    } else if(k==='cards'||k==='tickets'){
      repeat(3,i=>{
        bars('card-'+i,[ruby,blue,gold][i],(i-1)*.49,.332,.184-i*.066,.773,k==='tickets'?.867:1.291,.08,(1-i)*.343);
        jewel('seal-'+i,ivory,(i-1)*.49,.426,.276-i*.068,.119);
      });
    } else if(k==='cross') {
      bars('cross-h',ruby,0,0,.182,1.571,.444,.205);
      bars('cross-v',ruby,0,0,.184,.441,1.612,.208);
    } else if(k==='visor'||k==='console') {
      panel('panel',ink,pos(0,0,.112),[2.34*r,.933*r,.281*r]);
      bars('display',jade,-.37,0,.291,1.318,.354,.065,0,'eye');
      if(k==='console')for(const s of side)jewel('key-'+s,ruby,.669,s*.182,.251,.129);
    } else {
      bars('tile',k==='dice'?ivory:iron,0,0,.104,1.81,1.81,.294);
      repeat(9,i=>{
        const u=i%3-1,v=Math.floor(i/3)-1;
        if(k==='dice'&&i%2===0)bead('pip-'+i,ink,pos(.539*u,.539*v,.255),r*.145);
        if(k==='checker')bars('check-'+i,i%2?ink:ivory,u*.593,v*.593,.29,.581,.581,.072);
      });
    }
  } else if(any(k,'spikes','fins','crown','crest','horns','wings','steam','plume','storm','trail','bolts','antenna','alarm')){
    if(k==='alarm'){
      rod('lamp-foot',iron,[0,0,0],[0,.352,0],.763);
      oval('beacon',ruby,pos(0,.468,0),[.544*r,.646*r,.551*r],1,'eye');
    } else if(k==='crown'||k==='spikes') {
      repeat(k==='crown'?7:9,(i,a)=>{
        const u=.887*sin(a),v=.884*cos(a);
        if(k==='crown')rod('tiara-'+i,gold,[u*.776,0,v*.76],[u,1.083,v],.289,.045);
        else rod('thorn-'+i,alloy,[u*.63,v*.641,0],[u*1.622,v*1.534,.235],.219,.019);
      });
      if(k==='crown')loop('tiara',gold,0,0,0,.689,.174,[PI/2,0,0]);
    } else for(const s of side) {
      if(k==='steam'||k==='bolts') {
        rod('pipe-'+s,iron,[s*.771,-.149,0],[s*.86,.934,0],.262);
        rod('fitting-'+s,alloy,[s*.85,.713,0],[s*.89,1.021,0],.348);
        if(k==='steam')repeat(3,i=>oval('vapor-'+s+i,ivory,pos(s*(.868+.155*i),1.179+.254*i,-.167*i),
          [.229*r,.227*r,.235*r],0,'glow'));
      } else if(k==='storm')edge('arc-'+s,neon,0,0,.281,[[.417,-.929],[.652,.261],[.988,.135],[1.257,1.536],
        [1.357,-.401],[.897,-.29]],s);
      else if(k==='horns'||k==='antenna') {
        rod('prong-'+s,alloy,[s*.343,-.178,0],[s*1.06,1.342,-.183],k==='horns'?.292:.072,.035);
        if(k==='antenna')jewel('bulb-'+s,accent,s*1.06,1.342,-.183,.175);
      } else {
        const n=k==='wings'?4:k==='crest'?1:k==='trail'?2:3;
        repeat(n,i=>{
          const h=k==='trail'?-1.136:k==='plume'?1.464:k==='wings'?.744:1.027;
          plume('flare-'+s+i,pos(s*.264,-.141*i),pos(s*(.91+.037*i),h*.63-.248*i,-.259),
            pos(s*(k==='wings'?1.863-.148*i:k==='plume'?.661:i*.27+.934),h-i*.278,-.659),
            .222*r,body,k==='plume'?hot:accent);
        });
      }
    }
  } else if(any(k,'spear','blade','rail','drill','dart','crusher','wrench','fists','scissors','prongs','magnet','arrows')){
    if(any(k,'blade','spear','dart')){
      rod('haft',iron,[0,-.897,0],[0,.433,0],.13);
      if(k==='blade')bars('hilt',gold,0,.267,0,1.314,.221,.184);
      const w=k==='spear'?.299:.439, h=k==='dart'?1.381:2.214;
      edge('point',alloy,0,0,-.071,[[-w,.316],[0,h],[w,.316],[0,.016]]);
      rod('ridge',accent,[0,.271,.131],[0,h,.067],.079,.012);
    } else if(k==='drill'){
      rod('auger',alloy,[0,0,0],[0,.398,1.52],.857,.022);
      repeat(4,i=>loop('flute-'+i,iron,0,.089*i,.311*i,.817-.166*i,.063,[.104,.097,.238]));
    } else if(k==='wrench'||k==='magnet'){
      bars('stem',k==='wrench'?alloy:ruby,0,-.232,.101,.489,1.532,.326);
      for(const s of side){
        rod('fork-'+s,k==='wrench'?alloy:ruby,[0,.43,0],[s*.517,.821,0],.243);
        bars('jawpiece-'+s,alloy,s*.524,1.118,0,.391,.842,.381);
      }
    } else for(const s of side) {
      if(k==='arrows')edge('arrow-'+s,accent,0,0,.241,[[.111,.427],[.567,.427],[.567,.891],[1.254,.34],[.567,-.264],[.567,.164],[.111,.164]],s);
      else if(k==='scissors'){
        loop('grip-'+s,accent,s*.403,-.566,.124*s,.348,.111);
        rod('shear-'+s,alloy,[s*.182,-.287,s*.123],[-s*.684,1.37,s*.123],.174,.014);
      } else if(k==='crusher'||k==='prongs'){
        const t=k==='crusher'?.457:.984;
        edge('clamp-'+s,alloy,0,0,.11,[[.172,-.617],[.931,-.376],[1.129,.398],[t,1.189],[.743,.14],[.24,-.107]],s);
      } else if(k==='fists'){
        bars('fist-'+s,body,s*.876,0,.292,.944,1.001,.749);
        repeat(3,i=>bars('digit-'+s+i,alloy,s*(.528+.327*i),.368,.573,.302,.533,.46));
      } else {
        bars('runner-'+s,alloy,s*.519,.334,.478,.382,.461,1.392,-s*.208);
        bars('stripe-'+s,accent,s*.519,.331,1.161,.347,.245,.144);
      }
    }
  } else if(k==='anchor'){
    loop('anchor-hoop',alloy,0,1,0,.326,.115);
    rod('shank',alloy,[0,.732,0],[0,-.746,0],.125);
    for(const s of side)edge('fluke-'+s,alloy,0,0,0,[[0,-.646],[.719,-.307],[.566,-.177],[1.068,.174],[.948,-.544],[0,-.929]],s);
  } else if(k==='strings'||k==='chains') {
    for(const s of side){
      rod('strand-'+s,alloy,[s*.367,1.246,0],[s*1.331,-1.426,.614],.052);
      if(k==='chains')repeat(5,i=>loop('chain-'+s+i,ink,s*(.367+.217*i),1.246-i*.612,.137*i,.293,.074,[0,.88*(i%2),0]));
    }
    bars('brace',gold,0,1.239,-.031,1.228,.151,.22);
  } else if(k==='bell'||k==='flask'||k==='cocoon') {
    oval('vessel',k==='bell'?gold:k==='flask'?jade:alloy,pos(),[.762*r,.963*r,.71*r]);
    if(k==='flask') {
      rod('bottle',alloy,[0,.783,0],[0,1.397,0],.328);
      rod('stopper',ink,[0,1.312,0],[0,1.571,0],.413);
    } else if(k==='bell'){
      rod('bell-flare',gold,[0,0,0],[0,-.612,0],.661,1.034);
      jewel('bell-clapper',hot,0,-.961,0,.267);
    } else repeat(4,i=>loop('rib-'+i,accent,0,.366*(i-1.5),0,.731,.073,[1.212,.231*(i%2),0]));
  } else if(k==='pilots'||k==='shoal') {
    repeat(k==='pilots'?2:4,i=>{
      const u=k==='pilots'?(i-.5)*1.237:(i-1.5)*.728;
      const v=i%2?.247:0;
      oval('capsule-'+i,i%2?ruby:alloy,pos(u,v,.191),[r*.382,r*.448,r*.412]);
      bars('windshield-'+i,ink,u,v,.537,.627,.247,.165);
      if(k==='shoal')edge('fluke-'+i,accent,u,v,0,[[0,0],[-.244,.669],[.058,.44],[.301,.744]]);
    });
  } else if(k==='terraces')repeat(4,i=>bars('ledge-'+i,alloy,0,i*.356,0,2.597-i*.494,.232,1.561-i*.167));
}

function wings(p, kind, y=2.25) {
  const {body,accent,plate,twig,plume} = p;
  const length=kind==='bat'?1.378:1.496;
  const lift=kind==='delta'?.063:kind==='axe'?1.209:kind==='phoenix'?1.573:kind==='swept'?-.47:.901;
  for(const s of side) {
    const key='wing-'+s+'-';
    const a=[s*.26,y,-.211],b=[s*.989,y+lift*.825,-.264],c=[s*length,y+lift,-.421];
    if(kind==='phoenix'||kind==='crest'){
      repeat(6,i=>plume(key+'pinion-'+i,a,[s*(.87-.054*i),y+.547*lift-.188*i,-.18],
        [s*(length-.133*i),y+lift-.351*i,-.433],.17,body,i%2?gold:accent));
    } else {
      plate(key+'foil',body,[0,y,-.409],[[.222,.063],[1.014,lift*.872+.076],[length,lift],
        [1.257,lift-.674],[.908,lift*.552-.354],[.77,-.824],[.532,-.533],[.235,-.786]],s,.149,'body');
      if(kind==='knight')plate(key+'crest',accent,[0,y,-.151],[[.469,.157],[1.072,1.401],[1.035,.371],[.852,-.186]],s);
      if(kind==='axe')twig(key+'crest',alloy,c,[s*1.381,y+1.673,-.49],.099,.02);
      twig(key+'rib',accent,a,b,.141,.098);
      twig(key+'spar',alloy,b,c,.101,.028);
      repeat(kind==='bat'?4:2,i=>{
        const u=i*.217;
        twig(key+'stay-'+i,iron,[s*(.741+u*.44),y+lift*.61,-.246],
          [s*(.557+u*1.192),y-.463+.047*i,-.191],.067,.03);
      });
    }
  }
}

function skull(p,x,y,z,size,key='face') {
  const {body,accent,twig,plate,block,panel,oval}=p;
  const at=(a,b,c)=>[x+a*size,y+b*size,z+c*size];
  panel(key+'-cranium',body,[x,y,z],[.744*size,.627*size,.72*size],.444);
  panel(key+'-snout',alloy,at(0,-.048,.434),[.548*size,.29*size,.434*size],.524);
  const jaw=key==='face'?'jaw-plate':key+'-plate';
  block(jaw,iron,at(0,-.253,.392),[.527*size,.114*size,.473*size],[.189,0,0]);
  for(const s of side) {
    plate(key+'-fin-'+s,accent,at(0,.037,.193),[[.099,.093],[.532,.607],[.431,.152],[.334,-.027]].map(([u,v])=>[u*size,v*size]),s,.087*size);
    oval(key+'-optic-'+s,ruby,at(s*.201,.123,.375),[.106*size,.048*size,.045*size],0,'eye');
    twig(jaw+'-tusk-'+s,ivory,at(s*.212,-.239,.598),at(s*.191,-.104,.616),.043*size,.01);
    twig(key+'-brow-'+s,ink,at(s*.066,.168,.387),at(s*.319,.256,.324),.037*size,.057*size);
  }
}

function pilot(p,x,y,z,form,large=false) {
  const {body,accent,oval,twig,plate,panel,block}=p;
  const w=large?.866:.627;
  panel('helm',body,[x,y,z],[w,.59,.56],.504);
  panel('mask',ink,[x,y-.025,z+.228],[w*.881,.282,.192]);
  block('glare',neon,[x,y+.024,z+.327],[w*.655,.055,.036],undefined,'eye');
  panel('chin',alloy,[x,y-.218,z+.236],[w*.36,.193,.18]);
  for(const s of side){
    oval('ear-'+s,iron,[x+s*w*.49,y,z],[.111,.16,.12],0);
    if(any(form,'knight','crest','admiral','charge','horns','jester','bells','brute')) {
      const h=form==='horns'?.976:form==='knight'?.718:form==='admiral'?.385:.502;
      const u=form==='charge'?.647:form==='brute'?.857:.48;
      const key='horn-'+s;
      if(form==='bells'||form==='jester') {
        twig(key,accent,[x+s*.119,y+.178,z],[x+s*.609,y+.491,z-.092],.16,.037);
        oval(key+'-bell',gold,[x+s*.61,y+.439,z-.092],[.107,.127,.106],0);
      } else plate(key,accent,[x,y,z+.13],[[.031,.137],[u,h],[u*.688,.143],[.083,-.031]],s,.096);
    }
  }
  if(form==='crest')plate('fin',ruby,[x,y,z-.247],[[-.093,.204],[0,.881],[.122,.182]],1,.5);
  if(form==='admiral'||form==='salute')panel('cap',iron,[x,y+.276,z+.062],[.886,.145,.756]);
  if(form==='wizard')twig('hat',accent,[x,y+.231,z],[x+.242,y+.949,z-.253],.428,.037);
  if(form==='pilot')for(const s of side)oval('goggle-'+s,blue,[x+s*.154,y+.083,z+.315],[.13,.124,.061]);
}

function legs(p,wide,charge=false){
  const {body,accent,block,twig,oval,panel}=p;
  for(const s of side) {
    const k='leg-'+s;
    const stride=charge?s*.442:s*.139;
    const foot=[s*wide,.273,stride];
    const knee=[s*(wide-.068),.871,stride+.186];
    twig(k+'-thigh',iron,[s*.25,1.576,0],knee,.184,.146);
    oval(k+'-joint',ink,knee,[.213,.212,.211],0);
    panel(k+'-pad',accent,[knee[0],.893,knee[2]+.116],[.302,.344,.303],.548);
    twig(k+'-greave',body,knee,foot,.253,.199);
    panel(k+'-boot',body,[foot[0],.204,foot[2]+.132],[.466,.298,.69],.543);
    block(k+'-sole',iron,[foot[0],.112,foot[2]+.158],[.476,.081,.71]);
    block(k+'-toe',accent,[foot[0],.201,foot[2]+.468],[.323,.104,.074]);
  }
}

function frame(p) {
  const {form:f,rig,detail,body,accent,twig,oval,panel,block,hub,plate}=p;
  const heavy=rig==='titan', w=heavy?.749:.556;
  const big=any(f,'fists','brute'), raised=f==='salute', leaning=f==='charge';
  legs(p,heavy?.614:f==='tablet'?.354:.453,leaning||big);
  panel('hips',iron,[0,1.344,0],[.741,.376,.594],.462);
  twig('spine',ink,[0,1.207,0],[0,2.822,0],.274,.235);
  repeat(3,i=>panel('rib-'+i,body,[0,1.608+i*.177,0],[.757+i*.198,.145,.649+i*.041]));
  panel('carapace',body,[0,2.233,0],[w*2,.596,w*1.41],.633);
  pilot(p,0,2.866,.07,f,heavy);
  for(const s of side){
    const key='upper-arm-'+s+'-';
    const shoulder=[s*.669,2.371,0];
    const up=s===1&&(raised||f==='crest');
    const elbow=[s*(heavy?.969:.921),up?2.54:1.886,.122];
    const end=[s*(up?.584:heavy?.939:.756),up?2.931:big?1.855:1.538,big?.84:up?.388:leaning?.976:.552];
    twig(key+'bicep',iron,shoulder,elbow,.179,.168);
    panel(key+'pad',body,shoulder,[heavy?.713:.47,heavy?.701:.441,heavy?.763:.522],.51);
    if(heavy)plate(key+'epaulette',accent,[s*w,2.322,.229],[[0,.315],[.476,.519],[.607,.034],[.384,-.252],[.158,-.047]],s,.105);
    if(f==='knight')plate('skirt-'+s,body,[s*.242,1.476,.256],[[0,.034],[.244,.022],[.573,-.463],[.033,-.423]],s,.155);
    if(f==='helm'||f==='brute'){
      hub(key+'piston',s*.743,2.32,.437,.149,6,accent);
      panel('vent-'+s,iron,[s*.39,1.726,.383],[.181,.271,.106]);
    }
    if(f==='horns'||f==='admiral')panel(key+'rack',iron,[s*w,2.692,-.296],[.263,.822,.241]);
    twig(key+'forearm',body,elbow,end,.207,big?.327:.219);
    const [x,y,z]=end;
    const h=big?.522:.291;
    panel(key+'fist',iron,end,[h,h,.319],.483);
    repeat(3,i=>block(key+'digit-'+i,alloy,[x+(i-1)*h*.293,y,z+.136],[h*.249,h*.616,.134]));
    if(f==='multi'){
      const point=[s*1.298,1.885,.567];
      twig('lower-arm-'+s,iron,[s*.336,1.961,-.197],point,.154,.118);
      hub('lower-grip-'+s,...point,.196);
    }
    if(f==='tablet')panel('wall-'+s,body,[s*.79,1.94,.398],[.626,1.321,.231],.318);
    if(f==='visor')twig(key+'antenna',accent,[s*.678,2.477,-.068],[s*.843,3.153,-.26],.071,.018);
  }
  const grip=any(detail,'blade','spear','wrench','gauge','crusher','drill');
  if(grip)hub('pectoral',0,2.201,.535,.243);
  mount(p,grip?-.783:0,grip?1.688:2.156,grip?.748:heavy?.549:.428,grip?.405:heavy?.472:.358);
}

function doll(p){
  const {form:f,detail,body,accent,twig,oval,curve,block,plume}=p;
  const armor=f==='armor',jester=f==='jester';
  if(f==='pilot'||armor) legs(p,.391,armor);
  else {
    curve('robe',body,[[0,.18,0,.81,.643],[0,.64,-.09,.698,.491],[0,1.412,0,.351,.331]],accent);
    repeat(jester?6:9,(i,a)=>{
      plume('pleat-'+i,[.311*sin(a),1.457,.271*cos(a)],[.588*sin(a),.737,.513*cos(a)],
        [.969*sin(a),jester&&i%2?.669:.113,.754*cos(a)],.204,body,i%2?alloy:accent);
    });
  }
  curve('bodice',body,[[0,1.295,0,.443,.377],[0,1.769,0,.26,.267],
    [0,2.287,0,.474,.317],[0,2.436,0,.311,.209]],alloy);
  twig('neck',iron,[0,2.372,0],[0,2.786,0],.164);
  pilot(p,0,2.812,0,f);
  for(const s of side){
    const key='upper-arm-'+s+'-';
    const elbow=[s*.698,2.064,0],end=[s*(armor?.633:.98),jester?2.874:s===1?2.519:1.721,.41];
    oval(key+'pad',accent,[s*.456,2.292,0],[.209,.208,.216]);
    twig(key+'arm',iron,[s*.474,2.359,0],elbow,.136,.092);
    twig(key+'gauntlet',body,elbow,end,.162,.109);
    block(key+'palm',alloy,end,[.196,.181,.144]);
    if(f==='skirt'||f==='bells')curve('ribbon-'+s,accent,[[s*.212,2.966,-.143,.134],[s*.544,2.64,-.31,.172],
      [s*.673,1.972,-.333,.113],[s*.961,1.56,-.39,.013]],gold);
  }
  const strings=detail==='strings'||detail==='chains';
  mount(p,0,strings?2.809:2.081,strings?-.189:.347,strings?.744:.44);
}

function automaton(p) {
  const {form:f,body,accent,twig,oval,block,panel,bead}=p;
  const box=f==='box',juggle=f==='juggler', boxer=f==='boxer';
  if(box){
    panel('chest',body,[0,1.188,0],[1.622,1.223,1.147]);
    block('lid',accent,[0,1.946,-.521],[1.736,.289,1.211],[-.952,0,0]);
    for(const s of side){
      const k='pincer-hand-'+s+'-';
      block('strap-'+s,iron,[s*.497,1.162,.579],[.124,1.256,.087]);
      for(const h of [.736,1.669])bead('rivet-'+s+h,gold,[s*.497,h,.642],.053);
      twig(k+'arm',iron,[s*.655,1.645,.015],[s*1.01,1.299,.32],.103,.137);
      p.hub(k+'palm',s*1.038,1.31,.353,.197,7);
      repeat(3,i=>twig(k+'key-'+i,alloy,[s*(.952+i*.086),1.201,.359],
        [s*(.913+i*.136),.923,.478],.052,.037));
      oval('lid-hinge-'+s,accent,[s*.654,1.771,-.48],[.168,.171,.171]);
    }
  } else {
    oval('body',body,[0,1.406,0],[.631,.663,.532],2);
    pilot(p,0,2.351,0,f,true);
    twig('neck',iron,[0,1.801,0],[0,2.254,0],.288);
    if(juggle)repeat(5,(i,a)=>bead('juggled-'+i,i%2?gold:ruby,[1.077*cos(a*.625),2.395+.916*sin(a*.625),.431],.158));
    for(const s of side){
      const k='pincer-hand-'+s;
      const elbow=[s*.819,1.462,.151], hand=[s*.966,boxer?1.916:juggle?2.014:1.166,.578];
      twig(k+'-arm',iron,[s*.424,1.84,0],elbow,.125);
      twig(k+'-wrist',accent,elbow,hand,.148,.106);
      oval(k+'-glove',boxer?ruby:alloy,hand,boxer?[.37,.346,.334]:[.186,.179,.217]);
    }
    if(f==='archer')for(const s of side)twig('arc-'+s,accent,[0,1.273,.542],[s*1.024,1.276,.253],.088,.025);
  }
  for(const s of side){
    twig('leg-'+s,iron,[s*.316,1.043,0],[s*.447,.221,0],.131,.103);
    panel('boot-'+s,accent,[s*.458,.247,.111],[.523,.341,.712],.526);
  }
  mount(p,0,box?1.366:1.546,box?.62:.536,.499);
}

function runner(p) {
  const {form:f,body,accent,block,panel,twig,hub,plate}=p;
  const bike=f==='bike',tank=f==='tank', fast=f==='race',train=f==='train';
  const w=bike?.306:train?.697:.601;
  panel('carriage',body,[0,.86,0],[w*2,.748,1.981],.429);
  panel('cockpit',body,[0,1.426,-.242],[w*1.782,fast?.628:1.128,1.304],.434);
  panel('glass',ink,[0,fast?1.497:1.598,.405],[w*1.472,.353,.142]);
  block('light',neon,[0,fast?1.493:1.599,.479],[w*1.219,.071,.028],undefined,'eye');
  const n=tank||train?3:2;
  for(const s of side) {
    const rail=fast?.947:1.291;
    for(const j of side) {
      p.bead('headlight-'+s+j,neon,[s*w*.796,.824+.111*j,.991],.081,'eye');
      block('strut-'+s+j,alloy,[s*w,rail-.16,j*.531],[.115,.476,.081],[.209*j,0,0]);
    }
    repeat(4,i=>block('louvre-'+s+i,iron,[s*w*.896,rail+.138,-.711+.217*i],[.131,.219,.071],[.247,0,0]));
    if(tank)panel('tread-'+s,iron,[s*w,.526,0],[.652,.876,2.411]);
    if(train)twig('stack-'+s,iron,[s*.414,1.933,-.596],[s*.414,2.529,-.596],.123,.191);
    if(bike||fast)plate('spoiler-'+s,accent,[s*w,1.401,-.693],[[0,0],[.368,.954],[.391,.069],[.119,-.314]],s,.412);
    repeat(n,i=>{
      const z=(i-(n-1)*.5)*(n===3?.762:1.644);
      const r=bike?.557:n===3?.361:.454, x=w+(tank?.27:0);
      twig('wheel-'+s+i,ink,[s*(x-.181),r+.098,z],[s*(x+.248),r+.098,z],r);
      twig('hub-'+s+i,accent,[s*(x+.248),r+.098,z],[s*(x+.314),r+.098,z],r*.662,r*.378);
    });
    if(f==='siege')twig('lever-'+s,iron,[s*w,1.14,.216],[s*.629,2.473,-.627],.106,.151);
  }
  if(f==='siege') {
    hub('windlass',0,1.979,-.132,.328,10);
    for(const s of side)twig('spring-'+s,alloy,[s*.527,.847,.288],[s*.587,2.489,-.622],.027);
  }
  if(f==='turret')hub('tower',0,2.319,0,.68);
  else if(f==='siege')panel('bucket',accent,[0,2.459,-.617],[1.379,.266,.611]);
  else if(tank)hub('turret',0,2.061,.193,.372);
  else if(!train)pilot(p,0,fast?2.151:2.369,-.168,'pilot');
  mount(p,0,1.047,.997,.421);
}

function spider(p) {
  const {rig,form:f,body,accent,twig,oval,panel,hub,curve}=p;
  const tall=rig==='strider', y=tall?1.914:1.602;
  const n=tall?1:f==='mantis'?3:f==='crab'?4:2;
  oval('carapace',body,[0,y,-.149],[.736,.728,.747],2);
  panel('brow',iron,[0,y+.413,.358],[1.041,.412,.331]);
  hub('sensor',0,y+.442,.551,.173);
  for(const s of side) {
    repeat(n,i=>{
      const z=(i-(n-1)*.5)*.49;
      const toe=[s*(tall?.663:1.332-.054*i),.161,z+.117];
      const knee=[s*(tall?.702:1.158-.053*i),tall?1.052:1.633-.104*i,z];
      twig('thigh-'+s+i,iron,[s*.384,y,z*.475],knee,tall?.259:.097);
      twig('shin-'+s+i,body,knee,toe,tall?.247:.133,tall?.132:.049);
      oval('hinge-'+s+i,accent,knee,[.169,.151,.166],0);
      if(tall)panel('boot-'+s,iron,toe,[.641,.209,.914]);
    });
    if(f==='float')oval('float-'+s,accent,[s*.841,1.764,0],[.22,.209,.827]);
    if(f==='shell')panel('side-'+s,accent,[s*.577,y+.14,0],[.317,.784,.936]);
    else {
      const k='pincer-clasp-'+s+'-';
      const h=f==='mantis'?2.744:f==='crab'?1.633:2.221;
      const end=[s*1.028,h,.768];
      twig(k+'arm',iron,[s*.438,1.959,.071],end,.144,.115);
      for(const d of side)curve(k+d,accent,[[...end,.107],[s*(1.027+d*.176),h+.146,.991,.098],
        [s*(1.018+d*.068),h+.31,1.299,.009]],alloy);
    }
  }
  mount(p,0,y-.141,.602,.442);
}

function beast(p) {
  const {form:f,rig,body,accent,twig,oval,curve,panel,plate,bead}=p;
  const dino=rig==='saurian', high=any(f,'rex','spino','longneck'), tall=f==='longneck', ape=f==='ape';
  const swim=any(f,'croc','plesio'), y=high?1.654:ape?1.598:1.227;
  const h=tall?3.322:f==='plesio'?2.788:high?2.611:ape?2.326:1.989;
  oval('hull',body,[0,y,-.165],[.691,.663,.847],2);
  curve('neck',iron,[[0,y,.057,.399],[0,y+.35,.366,.321],[0,h,.532,tall?.169:.302]],body);
  skull(p,0,h,.525,tall?.696:f==='armadillo'?.811:1.043,f==='rex'?'face':'snout');
  for(const s of side) {
    for(const j of side) {
      const front=j>0;
      const z=front?.284:-.673;
      const t=front&&high&&!tall;
      const foot=[s*(ape&&front?.969:.614),t?1.177:.183,z+.287];
      const joint=[s*(ape&&front?1.034:.609),t?1.501:.802,z-.118];
      const key='leg-'+s+'-'+j;
      if(swim) {
        p.plume(key,[s*.429,1.146,z],[s*.861,.837,z-.146],[s*1.238,.467,z-.496],.273,body,accent);
      } else {
        twig(key+'-limb',iron,[s*.386,y,z],joint,t?.119:.218,.139);
        twig(key+'-shin',body,joint,foot,t?.11:.171,.119);
        panel(key+'-paw',accent,foot,[t?.209:.323,.188,t?.341:.555]);
        for(const d of side) twig(key+'-claw-'+d,ivory,[foot[0]+d*.073,foot[1],foot[2]+.137],
          [foot[0]+d*.082,foot[1]-.061,foot[2]+(t?.267:.387)],.055,.014);
      }
    }
    if(f==='mammoth')curve('tusk-'+s,ivory,[[s*.258,h-.165,.855,.095],[s*.566,h-.376,1.067,.079],
      [s*.683,h+.119,1.356,.009]]);
    if(any(f,'wolf','fox','trike'))twig('ear-'+s,body,[s*.289,h+.109,.436],[s*.411,h+.866,f==='trike'?1.018:.184],.171,.019);
    if(any(f,'rex','chimera','scorpion'))twig('cheek-'+s,accent,[s*.25,h,.533],[s*.831,h+.133,.046],.138,.018);
    if(f==='lion')repeat(5,i=>p.plume('mane-'+s+i,[s*.25,h+.11,.501],[s*.531,h+.354-i*.176,.423],
      [s*(.952-.029*i),h+.672-i*.311,.274],.218,body,gold));
    if(f==='croc')panel('snout-'+s,alloy,[s*.154,h-.107,1.159],[.239,.212,.703]);
  }
  if(any(f,'rhino','trike'))twig('horn',alloy,[0,h+.053,1.036],[0,h+.621,1.426],.144,.008);
  if(f==='mammoth')curve('trunk',body,[[0,h,1.024,.12],[0,h-.643,1.102,.108],[.354,h-.724,1.26,.084]],accent);
  if(f==='chimera')skull(p,-.636,h+.38,.184,.619,'chimera');
  if(f==='armadillo')repeat(5,i=>panel('shell-'+i,iron,[0,1.315,.286-.192*i],[1.433,.886,.132],.625));
  if(f==='spino'||f==='stego')repeat(5,i=>{
    const z=.106-i*.252;
    plate('sail-'+i,accent,[0,y+.438,z],[[-.221,0],[0,f==='spino'?1.128:.714],[.242,0]],1,.139);
  });
  const point=[-1.024,f==='scorpion'?2.818:f==='fox'?2.19:1.048,-.566];
  curve('tail',body,[[0,y,-.603,.268],[-.569,y-.228,-1.167,.174],[-1.077,y+.176,-1.013,.126],
    [...point,f==='fox'?.243:.047]],accent);
  if(f==='ankylo'||f==='scorpion')bead('club',accent,point,.251);
  mount(p,0,dino?y+.089:1.226,.712,.432);
}

function dragon(p) {
  const {form:f,rig,body,accent,twig,oval,panel,curve,hub,plate}=p;
  const multi=rig==='hydra',bird=rig==='gryphon';
  const n=!multi?1:f==='swarm'?5:f==='twin'?2:f==='flotilla'?4:3;
  const w=n>3?.639:.771;
  if(!multi||f==='knight')wings(p,f);
  curve('body',iron,[[0,.666,-.091,.275],[0,1.077,-.168,.524],[0,1.923,0,.608],
    [0,2.25,0,.431]],body);
  repeat(4,i=>panel('scale-'+i,accent,[0,.974+i*.194,.369],[.59+i*.104,.173,.247],.424));
  for(const s of side) {
    twig('leg-'+s,iron,[s*.317,1.264,0],[s*.472,.311,s*.131],.227,.136);
    oval('boot-'+s,body,[s*.511,.279,s*.136],[.286,.214,.351]);
    repeat(3,i=>twig('claw-'+s+i,alloy,[s*.516+(i-1)*.128,.261,s*.136+.217],
      [s*.527+(i-1)*.143,.164,s*.136+.596],.077,.009));
    if(multi&&f!=='knight'){
      panel('battery-'+s,body,[s*.689,1.678,.073],[.492,f==='castle'?1.644:.976,.867]);
      hub('module-'+s,s*.699,1.647,.521,.226);
    } else if(!bird) {
      const key='pincer-claw-'+s+'-';
      twig(key+'arm',iron,[s*.419,1.958,.06],[s*.886,1.714,.711],.147,.086);
      for(const d of side)twig(key+'talon-'+d,alloy,[s*.886,1.714,.707],[s*(.862+.148*d),1.809,1.004],.069,.01);
    }
  }
  repeat(n,i=>{
    const u=i-(n-1)*.5, x=u*(n===5?.578:n===4?.688:.866), h=(multi?3.188:2.98)-.369*Math.abs(u);
    curve('neck-'+i,body,[[0,1.874,0,.226],[x*.741,2.303,-.126,.196],[x,h-.265,.187,.178],[x,h,.493,.148]],alloy);
    skull(p,x,h,.537,n===1?1.074:w,n===1?'face':'head-'+i);
    if(bird)plate('bill',gold,[0,h,.87],[[-.269,.043],[.228,.048],[.112,-.227],[0,-.418],[-.104,-.233]],1,.431);
    if(f==='flotilla') hub('thruster-'+i,x,h+.286,.076,.152);
  });
  curve('tail',body,[[0,1.062,-.229,.234],[-.342,.414,-.867,.213],[-.964,.488,-.513,.121],
    [-1.254,.914,.262,.011]],accent);
  mount(p,0,1.939,.602,.462);
}

function coil(p) {
  const {form:f,body,accent,curve,twig,bead,panel}=p;
  const loop=f==='loop',knot=f==='knot',high=f==='high',short=f==='short';
  const path=[];
  if(loop){
    repeat(16,(i,a)=>path.push([1.051*sin(a-.557),1.542+1.174*cos(a-.557),.262*cos(a),.089+.012*i]));
  } else {
    repeat(knot?20:14,(i,a)=>{
      const theta=a*(knot?1.822:1.36),x=.962*cos(theta),z=.746*sin(theta);
      path.push([x,.312+i*(knot?.038:.031),z,.123+.006*i]);
    });
  }
  const h=loop?2.699:high?3.445:short?2.307:2.957;
  const x=loop?-.446:short?.278:high?.141:-.146;
  if(!loop)path.push([-.501,1.073,.202,.333],[.131,1.609,.063,.428],[.419,h-.522,-.057,.278]);
  path.push([x,h-.197,.29,.247],[x,h,.534,.211]);
  curve('segmented-spine',body,path,alloy,[1,0,0],12);
  path.slice(1,-2).forEach(([a,b,c,r],i)=>{
    const point=path[i];
    const start=[a,b,c];
    const end=start.map((v,j)=>v+(point[j]-v)*.37);
    twig('vertebra-'+i,i%3?iron:accent,start,end,r*1.069,r*1.182);
    bead('light-'+i,neon,[a,b+r,c],.037,'eye');
  });
  skull(p,x,h,.541,.963,loop?'loop':'face');
  if(!loop)for(const s of side){
    panel('guard-'+s,body,[s*.463,1.539,.243],[.388,.641,.341]);
    twig('fin-'+s,accent,[s*.392,1.47,.118],[s*.912,short?1.797:2.475,-.31],.148,.011);
  }
  mount(p,0,1.554,loop?.037:.516,loop?.577:.418);
}

function fighter(p) {
  const {form:f,rig,body,accent,twig,oval,plate,panel,hub,curve}=p;
  const ship=rig==='ship',whale=f==='whale', h=ship?1.636:2.136;
  const wide=ship?.73:.419;
  curve('fuselage',body,[[0,h+.179,-1.207,wide*.468,.309],[0,h,-.463,wide,ship?.625:.47],
    [0,h,.469,wide*.925,.454],[0,h-.136,1.176,whale?.433:.092,.222]],alloy);
  oval('canopy',ink,[0,h+.368,.073],[wide*.634,.357,.601]);
  panel('canopy-light',accent,[0,h+.513,.419],[.42,.119,.403]);
  if(f==='swept')for(const s of side)plate('flap-'+s,body,[0,h,-.411],
    [[.319,.093],[1.234,.458],[1.441,.381],[.321,-.26]],s,.097);
  if(!ship)wings(p,f==='twin'?'delta':f,2.25);
  for(const s of side){
    const u=f==='twin'?.966:ship?.789:.462;
    if(whale) p.plume('fluke-'+s,[s*.336,h,-.152],[s*.981,h-.198,-.29],[s*1.434,h-.541,-.392],.225,accent,alloy);
    if(f==='cat')plate('ear-'+s,body,[0,h+.527,-.123],[[.117,.028],[.589,.846],[.354,.064]],s,.259);
    if(f==='spear')twig('nose-'+s,alloy,[s*.23,h,.784],[s*.092,h-.194,1.491],.106,.013);
    if(f==='carrier'||f==='harbor')panel('dock-'+s,body,[s*.902,h+.265,-.066],[.609,.214,2.218]);
    if(f==='triad'||f==='twin')panel('hull-'+s,body,[s*u,h-.126,0],[.461,.689,1.944]);
    if(f==='skiff')twig('rail-'+s,alloy,[s*.564,h+.224,.882],[s*.569,h+.291,-.923],.044);
    twig('pod-'+s,iron,[s*u,h-.066,-1.062],[s*u,h-.113,.434],.242,.171);
    hub('port-'+s,s*u,h-.113,.466,.197);
    plate('rudder-'+s,accent,[s*u,h,-.977],[[0,.087],[.322,.831],[.331,.14]],s,.311);
    repeat(4,i=>panel('vent-'+s+i,iron,[s*wide*.47,h-.304,.456-.242*i],[.126,.223,.118]));
  }
  mount(p,0,h-.34,.707,.407);
}

function castle(p){
  const {form:f,body,accent,twig,oval,block,panel,bead}=p;
  const cloud=f==='cloud',h=cloud?1.429:.966;
  panel('base',iron,[0,h,0],[2.124,.641,1.518],.716);
  panel('crown',body,[0,h+.307,0],[2.427,.28,1.702]);
  twig('spire',body,[0,h+.302,0],[0,h+1.543,0],.573,.329);
  twig('finial',accent,[0,h+1.518,0],[0,h+2.151,0],.347,.011);
  repeat(6,(i,a)=>{
    const x=.923*sin(a),z=.536*cos(a);
    const height=f==='tower'?1.259:f==='prism'?1.421-.364*cos(a):1.056-.389*cos(a);
    panel('tower-'+i,body,[x,h+height*.5,z],[.401,height,.428],.479);
    twig('roof-'+i,accent,[x,h+height,z],[x,h+height+.455,z],.333,.027);
    block('light-'+i,neon,[x,h+height*.75,z+.211],[.11,.171,.037],undefined,'eye');
    if(cloud) oval('cloud-'+i,ivory,[x,h-.453,z],[.583,.349,.486]);
    else twig('support-'+i,iron,[x,h-.313,z],[x*.892,.231,z*.92],.211,.159);
    if(f==='harbor')bead('buoy-'+i,hot,[x*1.328,.349,z*1.493],.131);
  });
  mount(p,0,h+.161,.88,.448);
}

function satellite(p) {
  const {form:f,rig,body,accent,block,plate,oval,bead,panel,hub,ring,twig}=p;
  const y=1.664, drone=rig==='drone', sphere=rig==='orb';
  if(drone){
    panel('shell',body,[0,y,0],[1.139,1.154,.944],.504);
    hub('lens',0,y+.282,.531,.247);
    if(f==='hand')repeat(5,i=>{
      const x=(i-2)*.253;
      twig('finger-'+i,body,[x,y+.381,0],[x*1.527,2.849-Math.abs(x)*.638,.136],.13,.089);
      twig('tip-'+i,alloy,[x*1.527,2.849-Math.abs(x)*.638,.136],[x*1.581,3.053-Math.abs(x)*.615,.442],.097,.03);
    });
    else if(f==='crown')repeat(7,(i,a)=>twig('fin-'+i,accent,[.493*sin(a),2.044,.334*cos(a)],
      [.87*sin(a),2.773,.583*cos(a)],.167,.013));
    else ring('iris','accent',[0,y+.219,-.157],.959,face,.088,alloy);
    for(const s of side){
      const k='pincer-hand-'+s+'-';
      twig(k+'arm',iron,[s*.409,1.933,0],[s*1.034,1.544,.042],.141,.088);
      for(const d of side)twig(k+'clamp-'+d,accent,[s*1.034,1.544,.042],[s*(1.042+d*.173),1.152,.399],.118,.013);
    }
  } else if(sphere) {
    if(f==='cube'){
      panel('cube',body,[0,y,0],[1.473,1.472,1.42]);
      for(const s of side)for(const d of side){
        bead('corner-'+s+d,alloy,[s*.608,y+d*.586,.634],.141);
        twig('axle-'+s+d,iron,[s*.616,y+d*.57,-.593],[s*.628,y+d*.57,.611],.153);
      }
      hub('top-hub',0,y+.711,.318,.316,8);
    }
    else if(f==='heart')for(const s of side){
      oval('core-'+s,body,[s*.338,y+.21,0],[.531,.556,.614],2);
      twig('point-'+s,accent,[s*.388,y+.139,0],[0,y-.963,.032],.481,.036);
    } else oval('shell',body,[0,y,0],[.867,.867,.867],2);
    if(f==='bomb') {
      twig('plug',iron,[0,2.418,0],[0,2.814,0],.227,.203);
      twig('cable',alloy,[0,2.801,0],[.328,3.143,0],.058);
      bead('spark',hot,[.328,3.143,0],.126,'eye');
    }
    repeat(10,(i,a)=>{
      if(f==='spike')twig('spire-'+i,alloy,[.693*sin(a),y+.693*cos(a),0],[1.402*sin(a),y+1.402*cos(a),0],.176,.016);
      if(f==='dynamo')panel('battery-'+i,accent,[1.067*sin(a),y+1.067*cos(a),0],[.389,.41,.353]);
      bead('stud-'+i,alloy,[.689*sin(a),y+.689*cos(a),.521],.086);
    });
  } else {
    ring('meridian','accent',[0,y,0],1.073,face,.094,body);
    ring('equator','accent',[0,y,0],1.055,[PI*.39,.49,0],.056,gold);
    repeat(12,(i,a)=>block('mark-'+i,alloy,[1.035*sin(a),y+1.035*cos(a),.069],[.087,.266,.103],[0,0,-a]));
    if(f==='scales')for(const s of side){
      twig('cord-'+s,alloy,[0,y+.932,0],[s*.91,1.112,.33],.036);
      oval('cup-'+s,body,[s*.91,1.112,.33],[.488,.127,.437]);
    }
    if(f==='compass')plate('needle',ruby,[0,y,.181],[[0,-.799],[-.152,.067],[0,1.436],[.152,.067]],1,.101);
  }
  mount(p,0,y-(drone?.194:0),drone?.532:sphere?.851:.213,drone?.337:.512);
}

const chassis = {
  strider:spider, spider, hydra:dragon, wyvern:dragon, runner, beast, orb:satellite, castle,
  drone:satellite, fighter, titan:frame, frame, doll, ship:fighter, gryphon:dragon,
  saurian:beast, automaton, orrery:satellite, coil
};
export const engineBuilders = Object.fromEntries(
  Object.entries(chassis).map(([key,build])=>['engine11-'+key,p=>build(machine(p))])
);
