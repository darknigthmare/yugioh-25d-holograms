// Local coordinates keep the poses of a rider, passenger or companion independent.
import { guardGroups } from './HologramWildlifeGuardProfiles.js';

const { PI, cos, sin } = Math;
const ink = '#182139', ivory = '#fff1d3', gold = '#ffc55c', silver = '#a0c0d7';
const red = '#e23846', flame = '#ff6429', cyan = '#72edff';
const hair = '#763f32', brass = '#bc743a', peach = '#e9a686', plum = '#8c4477';
const sides = [-1, 1], front = [0, 0, 0];
const is = (x, ...list) => list.includes(x);
const repeat = (n, add) => { for (let i=0; i<n; i++) add(i, 2*PI*i/n); };
const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);

// Forward is +Z. The nested origins allow the mounted, paired and flanking
// figures to use exactly the same closed surfaces at smaller scales.
function frame(p, origin=front, scale=1, prefix='') {
  const { tools : t } = p;
  const small = is(p.style,'sylph','company','huntress','print','cavalry','court','pilgrim');
  const low = p.style==='company' || p.style==='sylph';
  const at = (x,y,z) => [origin[0]+scale*x,origin[1]+scale*y,origin[2]+scale*z];
  const size = v => v*scale;
  function oval(name,tint,point,radii,detail=0,material='body') {
    t.oval(prefix+name,tint,at(...point),radii.map(size),low ? 0 : small ? Math.min(1,detail) : detail,material);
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

// Coordinates are relative to an upright figure around 3.5 units tall.
// Each wrist has a separate reach, lift and projection. Knee heights follow
// the pelvis, so the raised foot stays clear of the supporting leg.
const poses = {
  // hip, lean, forward bend, stance width, step, right and left hand offsets
  turn:   [1.34, -.21,.13,.51, .41,[-.85,-.63,.52],[.91,-.19,.69]],
  guard:  [1.12,  .05,.26,.64, .34,[-.39,-.15,.67],[.58,-.21,.81]],
  leap:   [1.54, -.31,.22,.72,-.29,[-.81, .38,.29],[.86,-.62,.44]],
  raise:  [1.34,  .11,.08,.44,-.26,[-.64, .93,.22],[.83,-.69,.38]],
  crouch: [ .79, -.23,.43,.81, .29,[-.99,-.36,.48],[.79,-.86,.61]],
  dash:   [1.17, -.36,.48,.71, .38,[-.65,-.34,.85],[.96,-.49,-.33]],
  bow:    [1.03, -.08,.34,.41,-.41,[-.12,-.39,.62],[.46,-.79,.48]],
  rise:   [1.63,  .17,.08,.32,-.17,[-.93,-.34,.35],[.94, .41,.26]],
  tall:   [1.41, -.04,.04,.39, .06,[-.65,-.89,.32],[.78,-.38,.54]],
  throw:  [1.29, -.34,.25,.64,-.37,[-.64, .07,1.1],[.82,-.54,.24]],
  sweep:  [1.14,  .29,.21,.72, .46,[-.92,-.33,.72],[.58, .39,.43]],
  flex:   [1.12,  .01,.18,.73,-.17,[-.92, .44,.39],[.95, .39,.49]],
  lunge:  [1.01,  .36,.39,.8, -.33,[-.91,-.27,-.22],[.83,-.21,.95]],
  fly:    [1.41, -.12,.53,.31,-.33,[-.47, .68,.86],[1.04,-.41,.18]],
  fall:   [1.47,  .32,.37,.78,-.43,[-.82, .36,.34],[.69,-.87,.49]],
  spread: [1.31,  .03,.14,.45, .11,[-1.21,.05,.26],[1.14,.13,.32]],
  kick:   [1.27,  .28,.15,.69,-.29,[-.79,-.29,.68],[.99, .12,.23]],
  sprint: [1.19, -.27,.58,.49, .67,[-.37,-.09,.72],[.61,-.91,-.55]]
};

function medallion(p,name,at,r,n,tint=p.accent) {
  const outline=[];
  repeat(n*2,(i,a)=>{
    const d=i%2 ? r*.47 : r;
    outline.push([d*sin(a),d*cos(a)]);
  });
  p.tile(name,tint,at,outline,1,.043);
  p.oval(name+'-core',ivory,[at[0],at[1],at[2]+.047],[r*.23,r*.29,.031],0,'eye');
}

function face(p) {
  const {head:h,body,accent,trim,skin,oval,line,pin,tile,arc,leaf}=p;
  const open=is(h,'mane','knot','swept','elf','braid','beard','bob','hat','tiara','crown','jester');
  const skull=h==='skull', imp=h==='imp', beast=h==='beast', single=h==='cyclops';
  const flesh=open ? skin : imp ? '#86ba55' : skull ? ivory : beast ? brass : ink;
  const locks=is(h,'knot','hat','bob') ? ink : is(h,'mane','tiara') ? gold : h==='elf' ? silver : hair;
  const cap=h==='hood'||h==='mask' ? trim : open ? locks : body;
  line('jaw',flesh,[[0,-.347,.116,.096,.104],[0,-.226,.088,.249,.207],
    [0,-.053,.059,.299,.281],[0,.154,.009,.302,.283],[0,.29,-.019,.181,.153]],flesh,[1,0,0],11);
  oval('cap',cap,[0,.16,-.089],[.344,.298,.337],2);
  if(h==='visor') {
    oval('visor-rim',silver,[0,.058,.251],[.339,.174,.136],1);
    oval('visor',ink,[0,.043,.288],[.312,.119,.123],1);
    tile('reflection',cyan,[-.232,.039,.408],[[0,.058],[.442,.017],[.267,-.037],[.056,.011]]);
  } else for(const s of single ? [0] : sides) {
    const x=.131*s, scale=single ? 1.88 : 1;
    oval('socket'+s,ink,[x,.039,.299],[.119*scale,.103*scale,.053]);
    oval('iris'+s,open ? ivory : cyan,[x,.042,.341],[.089*scale,.064*scale,.026],0,'eye');
    oval('pupil'+s,open ? '#266992' : ink,[x,.041,.367],[.039*scale,.055*scale,.012]);
    oval('gleam'+s,ivory,[x-.018,.068,.379],[.019,.02,.01],0,'eye');
    if(s) pin('brow'+s,open ? locks : accent,[s*.033,.096,.38],[s*.259,.155,.265],.027,.052);
  }
  if(open || imp || beast || skull) {
    oval('nose',beast ? ink : flesh,[0,-.064,.337],beast ? [.119,.076,.094] : [.039,.059,.046]);
    line('lip',skull ? ink : '#742934',[[-.124,-.154,.294,.012],[0,-.171,.311,.018],[.117,-.147,.293,.011]]);
  } else {
    tile('mask',h==='mask' ? trim : body,[0,-.114,.325],
      [[-.223,.034],[0,.101],[.223,.034],[.143,-.148],[0,-.212],[-.147,-.151]]);
    repeat(3,i=>pin('vent'+i,accent,[-.109+i*.024,-.12-i*.044,.391],[.109-i*.024,-.12-i*.044,.391],.013,.014));
  }
  for(const s of sides) {
    oval('ear'+s,flesh,[s*.28,-.021,.061],[.082,.103,.079]);
    if(imp||h==='elf') arc('tip'+s,flesh,[s*.287,.012,.081],[s*.464,.068,.018],[s*(imp ? .758 : .542),.323,-.111],.125);
    if(imp||skull||beast) repeat(3,i=>pin('teeth'+s+i,ivory,[s*(.037+.045*i),-.171,.314],
      [s*(.04+.039*i),-.12+.031*i,.351],.029,.009));
    if(h==='horn'||beast) arc('horn'+s,accent,[s*.254,.183,-.091],[s*.516,.327,-.113],[s*.597,.768,.137],.129,ivory);
    if(h==='bird') repeat(4,i=>leaf('plumage'+s+i,accent,[s*.26,.124-i*.045,.062],
      [s*.419,.27-.082*i,-.121],[s*.603,.581-.173*i,-.316],.084,body));
    if(h==='jester') {
      arc('cap-bell'+s,body,[s*.144,.246,0],[s*.417,.619,.071],[s*.768,.369,.081],.196,accent);
      oval('bell'+s,gold,[s*.767,.366,.077],[.083,.09,.078]);
    }
    if(h==='hood') leaf('hood'+s,body,[0,.483,-.012],[s*.468,.134,.15],[s*.267,-.417,.27],.191,trim);
    if(h==='helm'||h==='crest'||h==='plume') {
      tile('cheek'+s,body,[s*.156,.046,.222],[[0,.125],[.201,.151],[.178,-.114],[.039,-.317],[.072,-.067]],s,.108);
      tile('ridge'+s,accent,[s*.033,.202,.311],[[0,.021],[.187,.107],[.45,.318],[.287,.024],[.072,-.043]],s,.049);
    }
    if(open || h==='toy') {
      const long=is(h,'mane','tiara','braid','elf');
      repeat(long ? 5 : 3,i=>{
        const length=long ? .682+.157*i : .24+.083*i;
        leaf('locks'+s+i,locks,[s*.221,.22,-.044*i],[s*(.338+.036*i),.038,-.102*i+.193],
          [s*(.373+.057*i)+(h==='mane'? .47:0),.061-length,-.113*i+(i===0 ? .339 : -.091)],.092,i%2 ? locks : accent);
      });
      leaf('fringe'+s,locks,[s*.069,.361,.129],[s*.177,.269,.331],[s*.294,.049,.29],.095,locks);
    }
    if(h==='beard') repeat(3,i=>leaf('beard'+s+i,hair,[s*(.07+.061*i),-.123,.234],
      [s*(.059+.04*i),-.344,.331],[s*.041,-.708+.096*i,.396],.107,brass));
  }
  if(h==='crown'||h==='tiara') {
    pin('tiara',gold,[0,.199,.021],[0,.308,.019],.366,.369);
    repeat(h==='crown' ? 7 : 5,(i,a)=>{
      const pos=(r,y)=>[r*sin(a),y,r*cos(a)];
      pin('prong'+i,gold,pos(.304,.252),pos(.393,h==='crown' ? .667 : .449),.111);
    });
    medallion(p,'ruby',[0,.306,.363],.122,4,red);
  }
  if(h==='knot') oval('bun',ink,[0,.512,-.093],[.19,.153,.196],1);
  if(h==='braid') repeat(6,i=>oval('braid'+i,i%2 ? hair : brass,[.143+.088*i,.316-i*.159,-.358-.057*i],[.123,.146,.134]));
  if(h==='hat') {
    oval('brim',body,[0,.239,.024],[.618,.071,.579],1);
    pin('felt',body,[0,.233,0],[0,.573,-.047],.338,.264);
    pin('band',accent,[0,.26,0],[0,.357,-.012],.347,.331);
  }
  if(h==='bird') arc('beak',gold,[0,-.053,.32],[0,-.082,.554],[0,-.278,.491],.124);
  if(is(h,'crest','swept','plume')) repeat(h==='plume'?7:4,i=>{
    const c=h==='swept'? locks : h==='crest'? accent : red;
    leaf('crest'+i,c,[0,.261,.175-.069*i],[.085*sin(i),.677,.062-.079*i],
      [.133*sin(i),.793-.104*i,h==='crest' ? -.386 : -.712-.09*i],.129,accent);
  });
}

// A cape, wing root or technical pack follows the chest when a figure
// leans into the foreground. Individual vanes have visible back surfaces.
function mantle(p) {
  const {style:g,body,accent,trim,tile,pin,oval,leaf,arc,line}=p;
  for(const s of sides) {
    const key='wing-'+s+'-';
    if(is(g,'pinion','sylph')) {
      if(g==='pinion') {
        line(key+'elbow',trim,[[s*.224,-.141,-.219,.153],[s*.817,.435,-.509,.141],[s*1.329,.857,-.451,.038]],accent);
        repeat(9,i=>{
          const f=i/8;
          leaf(key+'primary'+i,i%2 ? body : accent,[s*(.32+.939*f),.671*f,-.399],
            [s*(.839+.779*f),-.194+.97*f,-.467],[s*(1.14+.387*f),-1.178+2.437*f,-.634-.326*sin(PI*f)],.164,ivory);
        });
      } else for(const sign of sides) {
        const x=sign>0?1.222:1.037;
        const y=sign>0 ? .661:-.53;
        leaf(key+'fan'+sign,accent,[s*.218,0,-.263],[s*.794,y*.59,-.398],[s*1.552,y*1.457,-.519],.412,body);
        oval(key+'lobe'+sign,body,[s*x,y,-.44],[.297,.311,.128],1);
        oval(key+'eye'+sign,accent,[s*x,y,-.338],[.182,.224,.089]);
        oval(key+'pupil'+sign,ink,[s*x,y,-.27],[.091,.126,.068]);
        arc(key+'vein'+sign,ivory,[s*.349,0,-.223],[s*x,y,-.358],[s*1.538,y*1.45,-.455],.044);
      }
    } else if(is(g,'court','void','champion','shrine','scholar','omen','haunt','outlaw','pilgrim','cavalry')) {
      const tattered=is(g,'haunt','outlaw','omen'), long=is(g,'court','void','shrine','scholar');
      const n=tattered ? 5 : 3;
      repeat(n,i=>{
        const f=i/n;
        const d=long ? is(p.pose,'crouch','bow') ? 1.443 : 1.836 : tattered ? 1.09+.326*cos(i*4) : 1.235;
        leaf('cape'+s+i,i%2 ? trim : body,[s*(.091+.357*f),.086,-.146],[s*(.164+.886*f),-.577,-.548],
          [s*(.326+1.136*f)+.247,-d*(1-.229*f),-.831-f*.335],tattered ? .185 : .363,accent);
      });
    } else if(is(g,'ronin','shade','huntress','wild')) {
      if(g==='ronin') {
        pin('staff'+s,brass,[s*.591,-1.124,-.51],[s*.842,.941,-.313],.043,.045);
        tile('banner'+s,body,[s*.833,.837,-.339],[[0,0],[.421,.131],[.288,-.264],[.417,-.603],[.011,-.542]],s);
        medallion(p,'crest'+s,[s*1.056,.583,-.254],.147,5);
      } else repeat(3,i=>leaf('ribbon'+s+i,i%2?trim:accent,[s*.217,.124,-.139],[s*.812,.254-.207*i,-.413],
        [s*1.523,.573-.454*i+.107*s,-.889],.113,body));
    } else if(is(g,'zephyr','circuit','scrap','avatar','forge')) {
      const jet=is(g,'circuit','zephyr');
      const x=s*(jet ? .657 : .48);
      line('pod'+s,trim,[[x,-.684,-.64,.211],[x,-.337,-.547,.168],[x,.198,-.437,.229],[x,.519,-.388,.116]],body);
      repeat(jet ? 4 : 2,i=>tile(key+'fin'+i,i%2?accent:body,[x,.24-.186*i,-.489],
        [[-.084,.072],[jet ? .881 : .53,.394],[.389,.063],[.153,-.112],[0,-.107]],s,.154));
      pin('thruster'+s,cyan,[x,-.619,-.629],[x,jet?-1.301:-.903,-.823],.154,.023,'eye');
    } else if(is(g,'constellation','prism','portal')) {
      repeat(4,i=>{
        const a=.34+.62*i, x=s*1.184*sin(a), y=.176+1.061*cos(a);
        const u=[x,y,-.54+.137*sin(2*a)];
        if(g==='prism') {
          tile('crystal'+s+i,body,u,[[0,.421],[.132,-.041],[0,-.336],[-.157,.047]],s,.126);
          pin('shine'+s+i,cyan,[x,y+.318,u[2]+.129],[x-.042*s,y-.124,u[2]+.139],.021,.012);
        } else {
          medallion(p,'node'+s+i,u,g==='portal' ? .113 : .166,g==='portal'?4:6);
          if(i<3)pin('orbit'+s+i,trim,u,[s*1.184*sin(a+.62),.176+1.061*cos(a+.62),-.54+.137*sin(2*a+1.24)],.031,.027);
        }
      });
    } else if(g==='reef'||g==='grove') {
      repeat(5,i=>leaf('dorsal'+s+i,i%2 ? body : accent,[s*.249,.023,-.159],
        [s*(.507+.157*i),.441-.224*i,-.45],[s*(.634+.157*i),.987-.483*i,-.754],.156,trim));
    } else if(g==='furnace') {
      repeat(5,i=>arc('ember'+s+i,i%2 ? red : flame,[s*(.242+i*.104),-.928,-.301],
        [s*(.348+i*.186),-.117,-.581],[s*(.444+i*.143),.448+.337*cos(i*2),-.466],.183,gold));
    } else if(g==='print') {
      // A pair of raised lacquer panels frames the floral relief. Lay
      // their contrasting borders close to the facets on the rear face.
      const edge=[[0,.74],[.704,.828],[.741,-.97],[.021,-1.116]];
      const origin=[s*.449,.021,-.525];
      tile('lacquer'+s,ink,origin,edge,s,.11);
      tile('gilt'+s,gold,[s*.488,-.011,-.41],edge.map(([x,y])=>[.88*x,.904*y]),s,.044);
      tile('paper'+s,ivory,[s*.513,-.044,-.357],edge.map(([x,y])=>[.807*x,.832*y]),s,.029);
      for(const d of sides) {
        const x=s*(.836+d*.147);
        pin('stalk'+s+d,trim,[x,-.946,-.314],[x-s*.081,.283,-.303],.021,.014);
        repeat(3,(i,a)=>leaf('petal'+s+d+i,d>0 ? red : body,[x,.203+d*.177,-.29],
          [x+.098*sin(a),.203+d*.177+.1*cos(a),-.214],
          [x+.156*sin(a),.203+d*.177+.167*cos(a),-.233],.056,gold));
      }
    } else if(g==='fortune') {
      repeat(3,i=>tile('fan'+s+i,i%2 ? ivory : accent,[s*(.328+.242*i),.366-i*.206,-.326-.093*i],
        [[0,.214],[.224,.419],[.724,-.242],[.271,-.557]],s));
    }
  }
}

function costume(p,w) {
  const {style:g,body,accent,trim,skin,pin,oval,tile,leaf}=p;
  const bare=is(g,'grapple','ring','arena','giant');
  for(const s of sides) {
    if(bare) {
      oval('pec'+s,skin,[s*w*.438,-.108,.237],[w*.512,.217,.183],1);
      repeat(3,i=>oval('abs'+s+i,i%2?skin:body,[s*.135,-.391-.152*i,.214],[.142,.104,.098]));
      pin('strap'+s,trim,[s*w*.596,.155,.24],[s*w*.789,-.309,.335],.071,.067);
    } else if(is(g,'pilgrim','scholar','shrine','outlaw','temple','shade')) {
      tile('lapel'+s,trim,[0,0,.327],[[0,-.241],[.207,.092],[.397,.066],[.142,-.387],[.024,-.648]],s);
      pin('piping'+s,accent,[s*.31,.026,.402],[0,-.455,.403],.041,.029);
      repeat(3,i=>oval('button'+s+i,gold,[s*.106,-.36-.113*i,.397],[.031,.04,.039]));
    } else {
      const broad=is(g,'rampart','forge','scrap','ronin');
      const width=broad ? .758 : w+.121;
      tile('pectoral'+s,trim,[0,.027,.291],[[0,0],[width*.611,.132],[width,.064],[width*.716,-.242],
        [.241,-.278],[0,-.431]],s,.091);
      tile('inlay'+s,accent,[0,-.044,.387],[[0,-.112],[width*.935,.107],[width*.642,-.054],[0,-.314]],s,.023);
      repeat(broad?4:3,i=>tile('fauld'+s+i,i%2 ? trim : body,[0,-.411-.107*i,.292-.012*i],
        [[0,-.06],[w*.636,.056],[w*.502,-.092],[0,-.162]],s,.041));
    }
    if(g==='huntress'||g==='wild'||g==='grove')
      repeat(4,i=>pin('claw'+s+i,ivory,[s*(.099+.069*i),-.069+.047*i,.403],[s*(.078+.069*i),-.32+.062*i,.477],.039));
    if(g==='giant'||g==='grapple') arcTusk(p,s,w);
  }
  if(is(g,'league','arena','ring')) {
    pin('strap',trim,[-w*.607,.13,.328],[w*.533,-.636,.372],.081,.071);
  } else if(g==='ronin') {
    repeat(5,i=>leaf('knot'+i,i%2?gold:red,[0,-.351,.349],[.137*sin(i),-.467,.447],[.114*sin(i),-.78,.389],.041));
  } else medallion(p,'heart',[0,-.148,.419],g==='constellation' ? .216 : .131,g==='prism'?3:g==='champion'?6:4);
}

function arcTusk(p,s,w) {
  p.arc('fang'+s,ivory,[s*w,.053,.144],[s*(w+.238),.19,.098],[s*(w+.454),.519,-.091],.116);
}

function legs(p,hip,w,span,step) {
  const {pose:t,style:g,body,accent,trim,pin,oval,leaf,line,tile,heavy}=p;
  const mount=is(g,'stream','cavalry','racer');
  const r=heavy ? .214:g==='sylph' ? .128 : .166;
  for(const s of sides) {
    const kick=s===-1&&t==='kick';
    const air=is(t,'rise','fly','fall','leap','sprint');
    const lift=s===1&&air ? t==='sprint' ? .543 : .476 : air&&t!=='sprint' ? .198:0;
    const hipJoint=[s*w*.373,hip-.023,0];
    const knee=mount ? [s*.695,hip-.379,.449]
      : [s*(span+.04)+(s===1&&t==='bow' ? .137:0),kick?1.376:hip*.537+.591*lift,.243+s*step*.727];
    const foot=mount ? [s*.711,hip-.918,.215]
      : kick ? [-1.382,1.672,.554] : [s*span, .176+lift,s*step-(air ? .111+lift*.7:0)];
    const [x,y,z]=foot;
    line('leg'+s,trim,[[...hipJoint,r*1.223],[...mix(hipJoint,knee,.457),r*1.161],[...knee,r*.793],
      [...mix(knee,foot,.338),r],[...foot,r*.649]],body,[1,0,0],9);
    oval('knee'+s,body,knee,[r*1.103,r*1.163,r*1.122],1);
    pin('boot'+s,body,mix(knee,foot,.238),foot,r*1.167,r*.828);
    if(!mount&&g!=='company') {
      pin('band'+s,accent,mix(knee,foot,.156),mix(knee,foot,.263),r*1.239,r*1.186);
      tile('shin'+s,accent,[knee[0],knee[1],knee[2]+r],[[0,.212],[.121,.081],[0,-.217],[-.104,.089]],s,.062);
    }
    oval('sole'+s,ink,[x,y-.073,z+.104],[r*1.076,.089,.299]);
    oval('toe'+s,body,[x,y,z+.111],[r*1.109,.139,.292],1);
    pin('anklet'+s,accent,[x-.111,y+.067,z+.32],[x+.111,y+.067,z+.32],.031,.034);
  }
  const gown=is(g,'shrine','sylph','court','temple','ronin','festival','scholar','pilgrim','huntress','haunt');
  const kilt=is(g,'ronin','huntress','sylph','festival');
  if(gown) repeat(9,(i,a)=>{
    const point=(r,h)=>[sin(a)*r,hip+h,cos(a)*r*.829];
    const d=hip*(kilt ? .336 : .698)*(1-.225*cos(a));
    leaf('pleat'+i,i%2 ? trim : body,point(.276,.083),point(.48,-d*.47),point(kilt ? .748 : .826,-d),kilt ? .202 : .247,accent);
  });
  pin('belt',trim,[0,hip-.078,0],[0,hip+.054,.01],w*.776,w*.755);
  tile('buckle',gold,[0,hip,w*.759],[[0,.127],[.153,.056],[.103,-.092],[-.091,-.092],[-.143,.061]]);
}

function arms(p,w,r,wrists) {
  const {style:g,body,accent,trim,skin,pin,oval,line,tile,heavy}=p;
  const boxing=g==='ring', bare=is(g,'arena','huntress','ring','grapple','giant');
  for (const s of sides) {
    const k='pincer-'+s+'-';
    const hand=wrists[s>0 ? 1 : 0];
    const shoulder=[s*w,.026,0];
    const elbow=[s*(w+.307+(heavy ? .167:0)),hand[1]*.437-.347,hand[2]*.328-.163];
    const muscle=bare ? skin : trim;
    const large=boxing||g==='giant'||g==='forge';
    line(k+'arm',muscle,[[...shoulder,r],[...mix(shoulder,elbow,.422),r*1.168],[...elbow,r*.786],
      [...mix(elbow,hand,.404),r*1.123],[...hand,r*.626]],body,[1,0,0],9);
    const pad=is(g,'scrap','ronin','league','rampart','champion','forge');
    oval(k+'shoulder',bare?skin:body,shoulder,[r*1.389,r*1.256,r*1.279],1);
    if(pad) repeat(3,i=>tile(k+'lame'+i,i%2 ? trim : accent,[s*w,.099-i*.093,.216-.017*i],
      [[-.096,-.033],[0,.168],[.269,.153],[.493,-.043],[.172,-.116],[.044,-.027]],s,.107));
    else pin(k+'cuff',accent,mix(shoulder,elbow,.422),mix(shoulder,elbow,.556),r*1.204,r*1.168);
    pin(k+'bracer',body,mix(elbow,hand,.357),mix(elbow,hand,.919),r*1.221,r*.913);
    pin(k+'rim',accent,mix(elbow,hand,.753),mix(elbow,hand,.872),r*1.075,r*1.061);
    const [x,y,z]=hand;
    const f=large ? .247 : .154;
    oval(k+'palm',boxing?red:body,hand,[f,f*1.025,f*1.063],1);
    if(g!=='company'||p.pose!=='guard')repeat(4,i=>{
      const end=p.pose==='spread' ? .406-.059*Math.abs(i-1) : .137;
      const dx=(i-1.5)*f*.406;
      pin(k+'digit'+i,boxing?accent:trim,[x+dx,y-.033,z+f*.733],[x+dx*1.166,y+end,z+f*.883],f*.223,f*.183);
    });
    oval(k+'thumb',body,[x-s*f*.794,y-.057,z+f*.539],[f*.47,f*.634,f*.421]);
  }
}

// Hand props inherit the very same offsets as knuckles and cuffs. Oversized
// radial emblems instead attach behind the collar for a legible silhouette.
function prop(p,s) {
  const {piece:m,accent,body,trim,pin,oval,line,leaf,tile,arc,ring}=p;
  const k='pincer-'+s+'-';
  const at=[0,0,.206];
  if(is(m,'edge','twin','spear','fork','seven','hammer','anchor','key','cone')) {
    const reach=is(m,'spear','fork') ? 1.692 : m==='twin' ? .954 : 1.284;
    const dir=p.pose==='raise' ? -.679 : p.pose==='sweep' ? .689 : s*.317;
    const pos=(d,z=0)=>[dir*d,d*reach,z];
    pin(k+'grip',brass,pos(-.279),pos(.229),.058,.061);
    oval(k+'pommel',gold,pos(-.283),[.078,.089,.078]);
    if(m==='cone') {
      line(k+'auger',silver,[[0,.094,0,.149],[dir*.413,.416,0,.269],[dir,.99,.121,.023]]);
      repeat(5,i=>{
        const y=.416+i*.093;
        pin(k+'thread'+i,accent,[dir*y,y,0],[dir*(y+.05),y+.058,.007],.287-i*.042,.25-i*.042);
      });
    } else if(m==='anchor'||m==='hammer'||m==='key') {
      pin(k+'haft',trim,front,pos(.827),.073,.068);
      const [x,y]=pos(.827);
      if(m==='hammer') {
        pin(k+'drum',body,[x-.361,y,.03],[x+.361,y,.03],.224,.224);
        for(const sign of sides) pin(k+'cap'+sign,accent,[x+.276*sign,y,.033],[x+.409*sign,y,.033],.258,.268);
      } else {
        ring(k+'bow',gold,[x,y,0],m==='key' ? .226 : .157,.047);
        if(m==='key') repeat(3,i=>pin(k+'ward'+i,gold,pos(.236+.113*i),[x+.19,.271+.148*i,0],.048,.053));
        else for(const sign of sides) arc(k+'hook'+sign,silver,pos(.19),[sign*.352,.302,.053],[sign*.453,.609,.029],.083);
      }
    } else {
      const point=is(m,'spear','fork');
      if(point) {
        pin(k+'shaft',trim,pos(-.503),pos(.776),.047,.033);
        if(m==='fork') for(const sign of sides) arc(k+'prong'+sign,gold,pos(.564),[dir*.73+sign*.264,1.177,0],[dir+sign*.192,1.621,0],.071);
      }
      const shape=point ? .701 : .186;
      line(k+'edge',silver,[[...pos(shape),.049,.032],[...pos(shape+.094),point ? .155 : .123,.046],
        [...pos(.904),.071,.031],[...pos(1.081),.009,.008]],ivory);
      if(!point) pin(k+'hilt',accent,[dir*.183-.223,.261,0],[dir*.183+.223,.232,0],.054,.063);
      pin(k+'ridge',accent,pos(shape+.034,.048),pos(.901,.036),.031,.009);
    }
  } else if(is(m,'shield','buckler','tower','gate')) {
    const tall=m==='tower', round=m==='buckler', gate=m==='gate';
    if(round) {
      oval(k+'disc',trim,at,[.478,.457,.159],1);
      ring(k+'rim',accent,[0,0,.293],.392,.042);
    } else {
      const r=gate ? .611 : .543;
      const outline=[[0,.577],[r,.397],[r,-.312],[.283,tall?-.93:-.439],[0,tall?-1.012:-.692],[-.312,tall?-.93:-.453],[-r,-.31],[-r,.384]];
      tile(k+'rim',gold,at,outline,s,.083);
      tile(k+'plate',body,[0,0,.293],outline.map(([x,y])=>[x*.87,y*.901]),s,.061);
      if(gate)repeat(5,i=>pin(k+'bar'+i,trim,[(i-2)*.156,.341,.358],[(i-2)*.156,-.358,.358],.036,.037));
    }
    medallion(p,k+'boss',[0,.02,.369],round ? .226 : .297,tall?4:6);
  } else if(is(m,'pearl','orb','bubbles','gem','star','palm','fist','light','flash','bell','cup')) {
    if(m==='gem') {
      line(k+'facet',accent,[[0,.126,.1,.018],[0,.455,.113,.261],[0,.787,.089,.015]],ivory,[1,0,0],5);
      capGem(p,k);
    } else if(m==='star'||m==='flash') {
      medallion(p,k+'flare',[0,.341,.161],.422,m==='star'?5:8);
    } else if(m==='bell'||m==='cup') {
      const bell=m==='bell';
      line(k+'vessel',gold,[[0,.117,.034,bell ? .108 : .193],[0,.329,.027,bell ? .209 : .067],
        [0,.444,.033,bell ? .271 : .141],[0,.723,.029,bell ? .108 : .31]],ivory);
      for(const sign of sides)arc(k+'handle'+sign,accent,[sign*.18,.654,.034],[sign*.377,.619,.011],[sign*.131,.39,.033],.038);
    } else if(m==='palm'||m==='fist') {
      oval(k+'mitt',trim,at,[.34,.312,.271],1);
      repeat(4,i=>{
        const x=(i-1.5)*.156;
        pin(k+'finger'+i,gold,[x,.097,.287],[1.21*x,m==='palm' ? .751-.081*Math.abs(i-1) : .297,.376],.082,.074);
      });
    } else {
      const ball=m==='orb';
      oval(k+'ball',ball?ivory:m==='pearl'?'#e9dcff':cyan,[0,.378,.069],[.286,.291,.289],2,ball?'body':'eye');
      if(ball) repeat(4,i=>arc(k+'seam'+i,trim,[-.253,.328+i*.038,.206],[(i-1.5)*.168,.429,.376],[.267,.29+i*.062,.204],.029,trim));
      else repeat(m==='bubbles'?9:4,(i,a)=>oval(k+'mote'+i,i%2?ivory:accent,[sin(a)*.448,.371+.416*cos(a),.164*cos(2*a)],[.059,.071,.056]));
    }
  } else if(is(m,'fan','quill','plume','feather','cards','tome','dice','drum','harp','bow','lens')) {
    if(m==='cards'||m==='tome'||m==='dice') {
      const open=m==='tome', die=m==='dice';
      repeat(die?1:open?2:4,i=>{
        const x=(open?i-.5:i-1.5)*(open ? .342:die?0 : .13);
        const r=open ? .169:die ? .267 : .111;
        const dx=die?0:x*.609;
        const h=die ? .537 : .498;
        tile(k+'page'+i,die?ivory:open?hair:i%2?accent:ivory,[x,.033,.116+i*.066],
          [[-r,0],[r,.006],[r+dx,h],[-r+dx,h+.028]],1,die ? .41 : .051);
        if(die) repeat(5,j=>oval(k+'pip'+j,ink,[j<4?(j%2-.5)*.286:0,j<4?(j<2 ? .161 : .451) : .287,.537],[.055,.052,.028]));
        else medallion(p,k+'suit'+i,[x+dx*.5,.282,.18+i*.066],r*.77,4,open?gold:red);
      });
    } else if(is(m,'harp','bow')) {
      for(const sign of sides) {
        arc(k+'tip'+sign,gold,[0,0,.027],[s*.217,.47*sign,-.072],[-s*.095,.927*sign,.029],.062,ivory);
        pin(k+'string'+sign,ivory,[-s*.099,.906*sign,.026],[-s*.339,.044,.057],.013,.017);
      }
      if(m==='harp') repeat(5,i=>pin(k+'music'+i,accent,[i*.054-.146,-.671,.013],[i*.054-.153,.641,.014],.011,.012));
    } else if(m==='drum'||m==='lens') {
      pin(k+'case',trim,front,[0,0,.481],.276,.291);
      pin(k+'rim',gold,[0,0,.331],[0,0,.498],.297,.309);
      oval(k+'front',m==='lens'?cyan:ivory,[0,0,.486],[.243,.24,.051],1);
      oval(k+'reflection',ivory,[.045,.099,.528],[.087,.042,.024]);
    } else repeat(m==='fan'?9:3,i=>{
      const f=m==='fan' ? i/8-.5 : i/5-.21;
      leaf(k+'fan'+i,i%2?trim:accent,[0,0,.141],[f*.893,.452,.073],[1.173*f,.901-.799*f*f,-.027],.147,ivory);
    });
  } else if(is(m,'chain','echo','claw','flame','flare','wave','spark','pit','root','stone')) {
    if(m==='chain') {
      repeat(5,i=>{
        const y=Math.sin(i*.68)*-.739;
        const pt=[s*(i*.128-.051),y,.138];
        oval(k+'link'+i,silver,pt,[i%2 ? .079 : .131,.143,.069]);
        oval(k+'hole'+i,ink,[pt[0],y,.193],[.047,.079,.031]);
      });
    } else if(m==='pit'||m==='stone') {
      repeat(6,(i,a)=>oval(k+'rock'+i,i%2?trim:body,[.237*sin(a),.21+.223*cos(a),.173+.078*sin(3*a)],[.199,.177,.207]));
    } else if(m==='spark') {
      tile(k+'bolt',gold,at,[[-.12,.09],[.067,.513],[-.053,.509],[.291,1.079],[.18,.597],[.331,.61]],s,.071);
    } else {
      const claw=m==='claw';
      const c=claw?silver:m==='flame'||m==='flare'?flame:m==='root'?'#76c685':cyan;
      repeat(claw?3:6,i=>{
        const f=i/(claw?2:5)-.5;
        arc(k+'trace'+i,c,[f*.311,.064,.219],
          [f*.49+.114*s,.312,.298],[f*.78+(claw ? .177*s:0),claw ? .411 : .716+.176*sin(i*2.31),claw ? .642 : .081+.136*sin(i)],
          claw ? .063 : .094,claw?ivory:accent);
      });
    }
  }
}

function capGem(p,k) {
  for(const s of sides)p.arc(k+'setting'+s,gold,[0,.17,.112],[s*.293,.303,.054],[s*.322,.566,.064],.056);
}

function adorn(p) {
  const {piece:m,body,accent,trim,oval,leaf,pin,arc,tile}=p;
  if(is(m,'sun','moon','eclipse','halo','orbit','crescent','gear','wheel','disk','rune','stars')) {
    const low=is(m,'gear','wheel','disk','rune');
    const y=low?-.136 : .401;
    const r=m==='halo' ? .57:m==='orbit'?1.326:low ? .825 : .927;
    if(is(m,'moon','crescent')) {
      const outline=[];
      repeat(10,i=>{const a=i*.51-.726;outline.push([cos(a)*r,sin(a)*r]);});
      repeat(9,i=>{const a=3.761-i*.488;outline.push([.203+cos(a)*r*.8,.089+sin(a)*r*.824]);});
      tile('crescent',accent,[.157,y,-.737],outline);
    } else {
      const n=m==='stars'?7:12;
      repeat(n,(i,a)=>{
        const pos=(d,b=0)=>[d*sin(a+b),y+d*cos(a+b),-.636+.116*cos(2*(a+b))];
        const c=m==='eclipse'?plum:m==='sun'?gold:accent;
        pin('corona'+i,c,pos(r),pos(r,PI*2/n),low ? .074 : .037,low ? .075 : .04);
        if(m==='stars'||m==='rune') medallion(p,'star'+i,pos(r),.154,m==='stars'?5:3);
        if(m==='gear'||m==='sun')pin('ray'+i,c,pos(r*.929),pos(r*(low?1.234:1.39)),.074,low ? .085 : .011);
        if(m==='orbit'&&i%3===1)oval('moon'+i,ivory,pos(r),[.162,.164,.153],1);
      });
    }
  } else if(is(m,'scarf','sash','belt','ribbon','stripe','curtain','pennant','rain','steam','gust')) {
    if(m==='pennant') {
      pin('post',trim,[.596,-1.474,-.339],[.812,1.153,-.334],.041,.045);
      tile('cloth',body,[.797,.989,-.338],[[0,.136],[.679,.268],[.699,-.029],[.809,-.216],[.03,-.419]]);
      medallion(p,'seal',[1.137,.897,-.267],.203,5);
    } else if(m==='belt'||m==='stripe') {
      repeat(3,i=>pin('stripe'+i,i%2?ivory:accent,[-.343,.174-i*.122,.361],[.349,-.313-i*.122,.397],.045,.051));
      if(m==='belt') medallion(p,'trophy',[0,-.737,.347],.237,6,gold);
    } else if(m==='rain'||m==='curtain') {
      repeat(7,i=>pin('drop'+i,i%2?cyan:accent,[-1.046+i*.331,.714,-.316],[-.847+i*.331,-.984+.412*sin(i),-.411],m==='rain' ? .033 : .121,.021));
    } else {
      const steam=m==='steam'||m==='gust';
      if(!steam) oval('wrap',accent,[0,.212,.022],[.388,.165,.367],1);
      repeat(4,i=>leaf('trail'+i,i%2 ? ivory : accent,[.151,.113-i*.09,-.13],
        [.816,.567-i*.221,-.503],[1.606-.129*i,steam ? .812+.201*sin(i) : .221-.321*i,-.671],.116,body));
    }
  } else if(is(m,'rose','petals','flower','grass','laurel','antler','horn','fang','plumes','frost','fins','seven','crown','butterfly')) {
    if(is(m,'rose','petals','flower')) {
      repeat(m==='petals'?10:7,(i,a)=>{
        const at=(r,z)=>[.432+sin(a)*r,.048+cos(a)*r,z];
        leaf('petal'+i,i%2?red:'#ed6791',at(.06,.298),at(.226,.451),at(m==='petals' ? .483 : .341,.49),.109,ivory);
      });
      oval('pollen',gold,[.432,.048,.427],[.096,.102,.079]);
    } else if(m==='antler'||m==='horn') {
      for(const s of sides) {
        arc('antler'+s,ivory,[s*.211,.152,.067],[s*.596,.557,-.178],[s*.513,1.303,-.319],.116);
        if(m==='antler')repeat(3,i=>arc('fork'+s+i,ivory,[s*.53,.473+i*.163,-.132],[s*.715,.549+i*.161,-.191],[s*(.974-.054*i),.731+.191*i,-.281],.053));
      }
    } else if(m==='seven') {
      repeat(6,i=>{
        const s=i<3?-1:1, a=(i%3)*.539+.527;
        const pos=r=>[s*r*sin(a),.02+r*cos(a),-.41];
        pin('cross'+i,gold,pos(.333),pos(.648),.052,.063);
        leaf('blade'+i,silver,pos(.599),pos(1.101),pos(1.729),.099,ivory);
      });
    } else for(const s of sides)repeat(m==='fang'?3:5,i=>{
      const color=is(m,'laurel','grass')?'#78bf51':is(m,'fang','frost')?ivory:accent;
      const drop=m==='fang'?-.849:m==='fins'?-1.23:1.09;
      const spread=m==='butterfly'?1.677:m==='crown' ? .701:1.228;
      leaf('fan'+s+i,color,[s*.264,.037,-.099],[s*(.341+i*.125),.416-.139*i,-.232],
        [s*(.33+spread*.189*i),drop+.241*cos(i*2),-.52],is(m,'butterfly','fins') ? .231 : .126,body);
    });
  } else if(is(m,'skull','heart','spade','cross','eye','scales')) {
    const z=.493;
    if(m==='cross') {
      pin('cross',gold,[0,.127,z],[0,-.749,z],.058,.056);
      pin('beam',gold,[-.247,-.153,z],[.247,-.153,z],.056,.058);
    } else if(m==='skull'||m==='eye') {
      oval('amulet',ivory,[0,-.193,z],[.234,.219,.104],1);
      if(m==='eye') oval('iris',ink,[0,-.192,z+.109],[.073,.153,.038]);
      else for(const s of sides) {
        oval('orbit'+s,ink,[s*.084,-.162,z+.097],[.069,.063,.029]);
        repeat(2,i=>pin('fang'+s+i,ivory,[s*(.031+i*.067),-.291,z+.051],[s*(.031+i*.067),-.446,z+.044],.041,.032));
      }
    } else if(m==='scales') {
      pin('beam',gold,[-.81,-.013,.442],[.811,.096,.451],.03,.031);
      for(const s of sides) {
        pin('cord'+s,accent,[s*.761,0,.437],[s*.761,-.459,.439],.022,.021);
        oval('balance'+s,gold,[s*.758,-.437,.441],[.248,.078,.224]);
      }
    } else {
      const f=m==='heart'?1:-1;
      for(const s of sides)oval('lobe'+s,red,[s*.119,-.178,z],[.147,.161,.061]);
      tile('suit',red,[0,-.196,z],[[-.239,0],[.239,0],[0,-.261*f]]);
    }
  } else if(m==='engine') {
    for(const s of sides) {
      const pos=y=>[s*.631,y,-.241];
      pin('housing'+s,trim,pos(-.694),pos(.579),.177,.197);
      repeat(4,i=>pin('vent'+s+i,silver,pos(.14*i),pos(.14*i+.071),.226,.228));
      oval('indicator'+s,cyan,pos(.616),[.143,.095,.126],0,'eye');
    }
  }
}

function figure(p) {
  const {style:g,pose:t,head:h,piece:m,body,trim,heavy,line,pin,sub}=p;
  const [hip,x,z,span,step,left,right]=poses[t];
  const slim=is(g,'sylph','huntress','shrine','scholar','pilgrim','shade','temple');
  const small=is(h,'toy','imp');
  const hScale=small?1.323:heavy?1.117:slim ? .969:1.017;
  const w=heavy ? .604:small ? .362:slim ? .381 : .456;
  const r=heavy ? .202:slim ? .123 : .157;
  const y=hip+(small ? .747:heavy ? .953 : .927);
  legs(p,hip,w,span,step);
  line('trunk',trim,[[0,hip-.135,0,w*.511,.214],[x*.12,hip+.067,z*.11,w*.708,.246],
    [x*.361,hip+.312,z*.3,w*(slim ? .497 : .712),.228],
    [x*.862,y-.193,z*.839,w,.359],[x,y,z,w*.967,.318],[x,y+.168,z+.049,w*.444,.197]],body,[1,0,0],13);
  pin('neck',p.skin,[x,y+.012,z],[x,y+.432,z+.075],.197,.161);
  const torso=sub([x,y,z],1,'chest-');
  mantle(torso);
  if(g!=='company'||t!=='guard') costume(torso,w);
  arms(torso,w,r,[left,right]);
  face(torso.sub([0,small ? .597 : .528,.103],hScale,'head-'));
  adorn(torso);
  const side=t==='lunge'||t==='rise'?1:-1;
  if(g!=='rampart'||m!=='twin') prop(torso.sub(side===-1?left:right,1,'hand-'),side);
  if(m==='twin') {
    const pair=g==='rampart' ? {piece:'buckler'} : {};
    if(g==='rampart') prop(torso.sub(left,.91,'shield-',pair),-1);
    prop(torso.sub(side===-1?right:left,.83,'other-',pair),-side);
  }
  if(m==='cub') {
    const pet=sub([.89,.516,.305],.66,'cub-',{head:'beast'});
    pet.oval('body',brass,[0,-.061,0],[.415,.379,.496],1);
    pet.oval('muzzle',gold,[0,.367,.368],[.341,.302,.277]);
    for(const s of sides) {
      pet.pin('ear'+s,hair,[s*.211,.466,.303],[s*.306,.832,.189],.146);
      pet.oval('eye'+s,ink,[s*.146,.435,.612],[.048,.071,.033]);
    }
    pet.oval('nose',ink,[0,.296,.643],[.068,.059,.034]);
    for(const s of sides)pet.oval('paw'+s,hair,[s*.286,-.461,.228],[.149,.231,.242]);
  }
}

function cavalcade(p) {
  const {style:g,pose:t,body,accent,trim,pin,arc,oval,line,leaf,sub}=p;
  const horse=g==='cavalry',fish=g==='stream';
  if(horse) {
    const gallop=is(t,'leap','sprint','dash');
    line('steed',trim,[[.226,1.286,-1.182,.216],[.212,1.269,-.862,.479],
      [0,1.257,-.067,.453],[-.203,1.341,.512,.42],[-.371,1.776,.789,.311],[-.447,2.104,.938,.221]],body);
    line('nose',body,[[-.417,2.065,.827,.137],[-.48,2.008,1.099,.263],[-.619,1.749,1.56,.188],[-.648,1.743,1.691,.139]],trim);
    for(const s of sides) {
      oval('eye'+s,ivory,[-.49+s*.202,2.026,1.247],[.071,.049,.054],0,'eye');
      arc('ear'+s,body,[-.471+s*.11,2.161,.936],[-.464+s*.155,2.304,.911],[-.456+s*.211,2.414,.866],.071);
      arc('reins'+s,gold,[-.626+s*.143,1.746,1.589],[-.351+s*.521,1.741,.704],[s*.287,2.186,.267],.033);
      for(const sign of sides) {
        const hind=sign===-1;
        const raised=(gallop&&s*sign===1)||(!gallop&&!hind&&s===1);
        const point=[s*.341-sign*.208,1.238,sign*.736-.11];
        const knee=[point[0]+s*.141,.624+(raised ? .304:0),point[2]+(raised ? .413 : .164)];
        const hoof=[point[0]+s*.147,raised ? .461 : .159,point[2]+(gallop ? .556*sign : .129*s)];
        line('leg'+s+sign,body,[[...point,.215],[...knee,.112],[...hoof,.081]],trim);
        oval('hoof'+s+sign,ink,hoof,[.143,.127,.162]);
      }
    }
    repeat(4,i=>{
      leaf('mane'+i,i%2?accent:trim,[-.46,2.148,.93],[-.362+i*.057,2.172,.629],[-.191+i*.091,1.994,.244],.081);
      leaf('tail'+i,i%2?trim:accent,[.212,1.34,-.944],[.711,1.319,-1.348],[.818+i*.067,.294+i*.116,-1.564],.104);
    });
  } else if(fish) {
    line('reef-fish',body,[[-.891,.929,1.359,.087],[-.634,.843,1.051,.459],[-.13,.811,.164,.553],
      [.389,.911,-.843,.189],[.741,1.133,-1.176,.093]],trim,[1,0,0],11);
    oval('chin',ivory,[-.608,.611,.982],[.382,.213,.449],1);
    for(const s of sides) {
      oval('eye'+s,ink,[-.679+s*.294,.982,1.228],[.072,.096,.069]);
      leaf('fin'+s,trim,[0,.841,.151],[s*.706,.655,.032],[s*1.397,.401,-.482],.303,accent);
      leaf('fluke'+s,body,[.658,1.079,-1.123],[.942,1.124+s*.411,-1.316],[1.291,1.13+s*.742,-1.494],.223,accent);
    }
  } else {
    for(const s of sides) {
      const x=s*.439,z=-s*.814;
      pin('tyre'+s,ink,[x-.242,.527,z],[x+.242,.527,z],.501,.501);
      for(const j of sides) {
        pin('rim'+s+j,silver,[x+j*.211,.527,z],[x+j*.263,.527,z],.349,.354);
        pin('hub'+s+j,accent,[x+j*.232,.527,z],[x+j*.289,.527,z],.186,.179);
      }
      pin('fork'+s,body,[x,.509,z],[0,1.096,.013],.112,.146);
    }
    oval('fairing',body,[-.099,1.134,.33],[.495,.286,.791],2);
    oval('lens',cyan,[-.214,1.174,1.065],[.242,.131,.128],1,'eye');
    arc('tail',accent,[.211,1.063,-.332],[.738,1.269,-.805],[1.393,1.734,-1.153],.131);
  }
  const saddle=horse?1.717:fish?1.314:1.391;
  figure(sub([0,saddle-poses[t][0]*.634,-.163],.634,'rider-'));
}

function banquet(p) {
  const {pose:t,body,accent,pin,oval,arc,line,leaf}=p;
  const open=t==='bite';
  const y=open?2.386:2.062;
  oval('bun',body,[0,y,.044],[1.094,.692,.952],3);
  oval('bun-base',brass,[0,.801,0],[1.038,.316,.958],2);
  for(const s of sides) {
    const x=s*.398;
    oval('eye'+s,ink,[x,y+.069,.891],[.171,.146,.095],1);
    oval('iris'+s,ivory,[x,y+.061,.975],[.084,.097,.03],0,'eye');
    arc('brow'+s,hair,[x-s*.151,y+.154,.977],[x+s*.106,y+.267,.922],[x+s*.326,y+.294,.683],.079);
    const foot=[s*.536,.185,.138*s];
    pin('leg'+s,hair,[s*.48,.75,.078],foot,.172,.119);
    oval('shoe'+s,ink,foot,[.284,.157,.336],1);
    const u=[s*1.446,open?1.066:2.293,.388];
    line('pincer-'+s,hair,[[s*.903,1.67,0,.148],[s*1.374,1.48,-.19,.173],[...u,.127]],accent);
    oval('glove'+s,ivory,u,[.261,.234,.255],1);
    repeat(4,i=>pin('digit'+s+i,ivory,[u[0]+(i-1.5)*.11,u[1],.59],[u[0]+(i-1.5)*.131,u[1]+.177,.64],.063,.047));
  }
  const layers=[hair,ivory,'#6bb654',red,brass];
  layers.forEach((c,i)=>pin('layer'+i,c,[0,.914+i*.112,0],[0,1.057+i*.112,0],1.033,.989));
  oval('mouth',ink,[0,1.64,.096],[.918,open ? .569 : .281,.839],1);
  repeat(15,(i,a)=>{
    const pos=(r,h)=>[sin(a)*r,h,cos(a)*r];
    leaf('greens'+i,i%2?'#79cc5e':'#458844',pos(.734,1.235),pos(1.022,1.286),pos(1.164,1.082+.133*sin(4*a)),.192);
    pin('teeth'+i,ivory,pos(.876,y-.207),pos(.895,y-.527+.041*sin(5*a)),.121);
    pin('fang'+i,ivory,pos(.921,1.386),pos(.936,1.625+.039*cos(3*a)),.087);
    oval('seed'+i,ivory,pos(.591+.142*sin(3*a),y+.588-.086*sin(3*a)),[.064,.041,.101]);
  });
  if(!open) repeat(3,i=>arc('steam'+i,ivory,[(i-1)*.406,2.606,0],[i*.431-.551,3.17,-.171],[i*.412-.224,3.579,-.261],.093));
}

function relic(p) {
  const {pose:t,head:h,body,accent,trim,tile,oval,arc,pin,leaf,sub}=p;
  if(h==='egg') {
    oval('shell',ivory,[0,1.416,0],[.961,1.338,.921],3);
    repeat(14,(i,a)=>{
      const u=(r,y)=>[r*sin(a),y,r*cos(a)];
      leaf('crack'+i,body,u(.841,1.031),u(.964,1.56),u(.879,1.877+.2*sin(i)),.193,accent);
      pin('fracture'+i,trim,u(.961,1.499),u(.871,1.964+.104*sin(i)),.029,.014);
    });
    face(sub([0,1.996,.618],1.46,'head-',{head:'imp'}));
    return;
  }
  const r=t==='tall'?1.224:t==='guard'?1.113 : .959;
  const outline=[[0,1.336],[r,.864],[r*1.021,-.254],[.632,-.91],[0,-1.492],[-.632,-.91],[-r*1.021,-.254],[-r,.864]];
  for (const [i,c] of [trim,gold,body,accent,body].entries())
    tile('face'+i,c,[0,1.541,-.269+i*.126],outline.map(([x,y])=>[x*(1-.082*i),y*(1-.079*i)]),1,.15);
  for(const s of sides) {
    arc('fin'+s,gold,[s*.282,2.056,.322],[s*.991,2.341,.261],[s*1.147,3.201,.106],.167);
    repeat(7,i=>oval('stud'+s+i,ivory,[s*(r*.843-.076*Math.max(0,i-3)),2.234-i*.211,.102],[.066,.067,.089]));
  }
  if(t==='turn') face(sub([0,1.613,.468],1.73,'head-',{head:'imp'}));
  else {
    oval('eye',ivory,[0,1.577,.432],[.66,.361,.178],2);
    oval('iris',accent,[0,1.571,.571],[.272,.298,.121],1);
    oval('pupil',ink,[0,1.566,.668],[.116,.207,.057]);
    repeat(t==='guard'?11:16,(i,a)=>pin('ray'+i,gold,[.586*sin(a),1.563+.428*cos(a),.441],
      [.815*sin(a),1.564+.889*cos(a),.394],.046,.016));
  }
}

function build(tools) {
  const [,style,head,pose,piece] = tools.anatomy.split('-');
  const heavy=is(style,'giant','forge','ring','grapple','grove','rampart','wild','arena');
  const trim=is(style,'ronin','huntress','furnace','court','temple') ? red :
    is(style,'shrine','scholar','constellation','reef') ? ivory :
    is(style,'scrap','forge','circuit','prism','avatar') ? silver :
    is(style,'sylph','pilgrim','festival','omen','void') ? plum : ink;
  const skin=is(style,'huntress','grove','ring') ? '#ba7555' : style==='giant'? '#97826a' : peach;
  // Extended arms and pennants still need to fit the same duel zone.
  const wide=is(style,'ring','scrap','huntress','grapple','omen','circuit','zephyr','shade',
    'sylph','wild','champion','ronin','outlaw','haunt','court','pinion','void','avatar','giant',
    'portal','fortune','festival','temple','pilgrim','forge');
  const scale=is(style,'company','stream') ? 1 : style==='pinion' ? .756 : wide ? .806 : .888;
  const p=frame({tools,style,pose,piece,head,body:tools.body,accent:tools.accent,trim,skin,heavy},front,scale);
  if(style==='banquet')return banquet(p);
  if(head==='relic'||head==='egg')return relic(p);
  if(is(style,'stream','cavalry','racer'))return cavalcade(p);
  if(style==='company') {
    figure(p.sub([-.267,.071,.074],.736,'first-'));
    figure(p.sub([.649,.079,-.241],.603,'second-',{pose:'guard',head:'visor',piece:'belt',body:p.accent}));
    return;
  }
  figure(p);
}

export const guardBuilders = Object.fromEntries(guardGroups.map(([name]) => [name, build]));
