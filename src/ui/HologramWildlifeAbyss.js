import { abyssGroups } from './HologramWildlifeAbyssProfiles.js';

// Articulated faces, limbs and accessories are modelled separately so that the same
// portrait can sit on a figure, a mount, a boat or a smaller companion.
const { sin, cos, PI } = Math;
const sides = [-1, 1];
const ink = '#19132e', dusk = '#382e51', bone = '#f1dbb6', cream = '#fff3d1';
const bronze = '#a85732', gold = '#ffc453', steel = '#b4c9dd', ember = '#f44730';
const wine = '#9a293d', leaf = '#5d9b63', frost = '#b4e8ff';
const orange = '#ef8529';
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

const court = ['diva','maid','queen','angel','mermaid'];
const bulky = ['ogre','titan','golem','brute','djinn'];
const children = ['imp','goblin','doll','jester'];
const hoof = ['bull','horse','gryphon'];
const fur = ['lion','tiger','wolf','beast','bear','hound'];
const avian = ['phoenix','bat','crow','moth'];
const naturalWings = [...avian,'angel','dragon','gryphon'];
function face(p, pos, size, key='face-', hat=p.hat) {
  const {form:f, body:b, accent:a}=p;
  const { orb, block, bar, leaf, path, pane }=socket(p,key,pos,size);
  const grace=court.includes(f), large=bulky.includes(f), plush=f==='fluff'||f==='puff';
  const beast=fur.includes(f)||hoof.includes(f);
  const skull=hat==='skull', single=hat==='eye', hollow=hat==='void';
  const skin=skull?bone:grace?'#fdd4b3':hollow?ink:b;
  const jaw=large||beast||hat==='tusk'||hat==='fang'||skull;
  const fringe=grace||hat==='mane'||hat==='coil';
  const width=large?.388:.351;
  if(fringe) {
    orb('coiffure',b,[0,.12,-.129],[.436,.419,.351],false,1);
    for(const s of sides){
      path('locks'+s,b,[[s*.13,.303,.129,.171],[s*.377,.114,.081,.113],
        [s*.371,-.381,.093,.157],[s*.57,-.781,-.197,.066],[s*.68,-.567,-.284,.012]],a);
      leaf('bang'+s,b,[s*.245,.307,.158],[s*.182,.311,.285],[s*-.046,.116,.387],.12,a);
    }
  }
  path('skull',skin,[[0,-.338,.081,jaw?.232:.129,.131],[0,-.18,.032,width*.886,.284],
    [0,.111,0,width,.346],[0,.285,-.037,.291,.242],[0,.393,-.055,.096,.069]]);
  if (hat==='split'||hat==='mask'||hat==='helm'||hat==='visor') for(const s of sides){
    if(hat==='split'&&s===-1)continue;
    pane('cheek'+s,hat==='mask'||hat==='split'?cream:steel,[0,0,.271],
      [[0,.104],[.412,.268],[.304,-.075],[.223,-.27],[.114,-.143],[0,-.087]],s,.073);
  }
  if(hat==='visor') {
    block('optic',ink,[0,.012,.349],[.644,.142,.07]);
    block('line',a,[0,.023,.386],[.486,.044,.025]);
  } else for (const s of single?[0]:sides){
    const x=s*(plush?.175:.153), z=grace?.31:.354, r=single?.215:plush?.143:skull?.121:.103;
    orb('socket'+s,ink,[x,0,z-.038],[r*1.18,r*.912,.081]);
    orb('iris'+s,a,[x,0,z+.026],[r*.809,r*.708,.054],true);
    orb('pupil'+s,ink,[x,.005,z+.066],[r*(plush?.49:.28),r*.55,.023]);
    orb('shine'+s,cream,[x-.019,r*.314,z+.084],r*.173,true);
    if(!plush&&!single) block('brow'+s,grace?b:skull?bone:ink,[x,.105,z+.013],[.257,.044,.06],s*(grace?.168:.314));
  }
  if(hat==='eyes') {
    orb('third',ink,[0,.221,.263],[.103,.11,.08]);
    orb('spark',a,[0,.219,.331],.046,true);
  }
  if(jaw){
    const z=beast?.442:.314;
    orb('chin',skin,[0,-.247,z-.136],[.286,.166,.204]);
    orb('maw',ink,[0,-.233,z+.015],[.23,.089,.069]);
    for(let i=-2;i<=2;i++)bar('tooth'+i,cream,[i*.076,-.179,z+.063],
      [i*.078,-.246-(i%2?.046:0),z+.109],.041,.006);
    if(beast)orb('nose',ink,[0,-.108,z+.067],[.107,.069,.077]);
    if(hat==='tusk'||large)for(const s of sides)path('tusk'+s,cream,[[s*.201,-.291,z,.069],
      [s*.341,-.19,z+.125,.054],[s*.323,.059,z+.198,.01]]);
  }else{
    block('lips',grace?wine:ink,[0,-.187,.309],[.129,.028,.034]);
    if(grace)bar('nose',skin,[0,-.042,.332],[0,-.113,.374],.034,.016);
  }
  if(hat==='horn'||hat==='ram'||hat==='bell'||hat==='crest'){
    for(const s of sides){
      const ram=hat==='ram', bell=hat==='bell', crest=hat==='crest';
      const points=[[s*.233,.213,0,.161],[s*(crest?.214:.528),.423,-.043,.122]];
      if(ram)points.push([s*.716,.205,-.023,.114],[s*.65,-.069,.092,.08],[s*.48,-.021,.263,.009]);
      else points.push([s*(crest?.366:bell?.677:.579),bell?.119:.804,crest?-.486:.119,.012]);
      path('horn'+s,bell||crest?b:bone,points,bell||crest?a:bronze);
      if(bell)orb('bell'+s,gold,[s*.673,.105,.122],.108);
    }
  }else if(hat==='hat'||hat==='chef'||hat==='santa'||hat==='mitre'||hat==='crown'||hat==='helm'){
    const crown=hat==='crown',chef=hat==='chef', cloth=chef||hat==='mitre';
    const color=crown?gold:cloth?cream:b;
    bar('rim',crown?gold:hat==='santa'?cream:ink,[0,.218,0],[0,.307,0],hat==='hat'?.624:.387);
    bar('cap',color,[0,.29,0],[0,crown||hat==='helm'?.439:.744,-.046],.341,hat==='santa'||hat==='mitre'?.026:.371);
    if(crown)radial(7,(i,t)=>bar('point'+i,gold,[.293*sin(t),.367,.293*cos(t)],[.425*sin(t),i%2?.611:.838,.425*cos(t)],.11,.009));
    if(chef)for(let i=-1;i<=1;i++)orb('cap'+i,cream,[i*.252,.713,0],.225);
    if(hat==='santa')orb('tuft',cream,[0,.739,0],.131);
    orb('jewel',a,[0,.332,.377],.085,true);
  }else if(hat==='hood'||hollow) {
    path('hood',b,[[0,-.468,-.284,.581,.34],[0,.248,-.16,.493,.374],[0,.443,-.037,.311],[.265,.654,-.19,.012]],a);
    for(const s of sides)path('seam'+s,b,[[0,.325,.245,.093],[s*.361,.19,.159,.128],[s*.401,-.469,.229,.038]],a);
  }else if(hat==='ears'||hat==='bow'||hat==='scarf'||hat==='beard'){
    for(const s of sides){
      if(hat==='ears') {
        bar('ear'+s,b,[s*.231,.06,0],[s*.739,.425,-.119],.178,.009);
        bar('inside'+s,'#fbb6b5',[s*.277,.073,.106],[s*.641,.378,-.033],.088,.005);
      }else if(hat==='bow')bar('bow'+s,wine,[0,.37,.261],[s*.368,.483,.216],.065,.204);
      else if(hat==='scarf')leaf('end'+s,wine,[s*.195,-.266,0],[s*.598,-.332,-.257],[s*.891,-.136,-.723],.15,a);
      else for(let i=0;i<3;i++)leaf('tuft'+s+i,bone,[s*.09*i,-.24,.247],[s*.112*i,-.412,.254],[s*.077*i,-.889+i*.16,.213],.113,cream);
    }
    if(hat==='scarf')bar('wrap',wine,[0,-.362,0],[0,-.231,0],.371);
  }else if(hat==='lens')for(const s of sides) {
    p.ring(key+'rim'+s,'accent',[pos[0]+s*.153*size,pos[1],pos[2]+.424*size],.143*size,[0,0,0],.026*size,gold);
  }else if(hat==='beak')bar('bill',gold,[0,-.125,.264],[0,-.266,.727],.142,.019);
  else if(hat==='flame'||hat==='snakes'||hat==='brain')for(let i=-2;i<=2;i++){
    const x=i*.231, y=.818-.12*Math.abs(i);
    if(hat==='brain')orb('fold'+i,'#ed8f96',[i*.122,.318,0],[.124,.226,.318]);
    else {
      path('crest'+i,hat==='snakes'?leaf:ember,[[i*.092,.2,0,.105],[x+.109,.46,-.031,.081],[x,y,.056,.017]],a);
      if(hat==='snakes')orb('cobra'+i,leaf,[x,y,.061],[.096,.073,.124]);
    }
  }else if(hat==='stitch')for(let i=-2;i<=2;i++)block('patch'+i,bone,[i*.071,.234,.245],[.031,.119,.046],-.352);
  else if(hat==='halo'||hat==='moon')p.ring(key+'halo','accent',[pos[0],pos[1]+size*(hat==='moon'?.113:.616),pos[2]-.31*size],size*(hat==='moon'?.518:.391),hat==='moon'?[0,0,0]:undefined,.047*size,a);
  else if(hat==='star')radial(5,(i,t)=>bar('star'+i,gold,[0,.37,.237],[.238*sin(t),.37+.238*cos(t),.263],.071,.008));
}

function wings(p,y,feathered=false) {
  const {body:b,accent:a,plate,twig,plume}=p;
  for(const s of sides) {
    const k='wing-'+s+'-', shoulder=[s*.269,y,-.242], elbow=[s*1.038,y+.877,-.472];
    twig(k+'arm',b,shoulder,elbow,.124,.074);
    if(feathered)for(let j=0;j<8;j++){
      const u=j/7;
      plume(k+'quill'+j,[s*(.31+u*.724),y+u*.811,-.352],[s*(.68+u*.568),y+u*1.046-.232,-.429],
        [s*(.757+u*.814),y+u*1.978-.842,-.665],.19,b,j%2?a:bone);
    } else {
      plate(k+'sail',b,[0,y,-.469],[[.194,.021],[1.038,.877],[1.55,.811],[1.244,.442],[1.541,-.184],
        [1.172,.039],[1.287,-.531],[.741,-.32],[.693,-.821],[.287,-.447]],s,.089);
      for(const [i,[x,h]] of [[1.547,.828],[1.55,-.167],[1.287,-.539],[.686,-.825]].entries())
        twig(k+'rib'+i,a,elbow,[s*x,y+h,-.377],.061,.018);
      twig(k+'hook',bone,elbow,[s*1.289,y+1.174,-.428],.094,.008);
    }
  }
}

function biped(p){
  const {form:f,hat:h,detail:d,body:b,accent:a,twig,curve,oval,plume,plate,block}=p;
  const big=bulky.includes(f), small=children.includes(f), graceful=court.includes(f);
  const robes=['diva','maid','queen','sage','seer','reaper','chef'].includes(f);
  const floating=f==='shade'||f==='djinn';
  const suit=['hero','knight','ronin','guard','regent','titan','golem'].includes(f);
  const w=f==='ogre'?.589:big?.704:graceful?.372:small?.411:.518;
  const y=small?1.661:big?2.39:2.261;
  const size=small?1.564:big?1.278:graceful?1.03:1.105;
  if(floating) {
    curve('vortex',dusk,[[.639,.079,-.091,.029],[.026,.566,.134,.185],[-.389,1.016,-.169,.339],[0,1.69,0,.302]],b);
    for(const s of sides)plume('smoke'+s,[0,1.714,0],[s*.623,.896,-.046],[s*.729,.419,-.533],.212,b,a);
  }else if(robes){
    const w=f==='queen'?1.129:f==='maid'?.771:.894;
    curve('gown',dusk,[[0,.182,-.065,w,.591],[0,.499,-.036,w*.86,.476],[0,1.394,0,.299,.247]],b);
    for(let i=-3;i<=3;i++){
      const r=i*.406;
      curve('pleat'+i,i===0?a:b,[[.3*sin(r),1.377,.233*cos(r),.071],[.542*sin(r),.769,.377*cos(r),.131],
        [w*sin(r),.147,.577*cos(r),.166]],i%2?ink:a);
    }
    if(f==='maid')plate('apron',cream,[0,1.233,.608],[[-.211,0],[.211,0],[.489,-.811],[0,-.953],[-.489,-.811]]);
  }else for(const s of sides){
    const x=s*w*.846,z=s*.218,r=big?.253:small?.159:.183;
    const knee=[x-.096,y*.327,z+.175], foot=[x+s*.09,.187,z];
    curve('leg'+s,dusk,[[s*.208,y-.762,0,r*1.18],[...knee,r*.79],[...foot,r*.631]],b);
    twig('greave'+s,b,foot,knee,r*.694,r*1.147);
    oval('boot'+s,ink,[foot[0],.161,z+.113],[r,.135,r*1.69]);
    if(suit||big)plate('knee'+s,steel,[knee[0],knee[1],knee[2]+r],[[0,.25],[.165,.079],[.061,-.216],[-.121,-.09]],s,.092);
  }
  const hip=y-(small?.727:1.04);
  curve('torso',suit?ink:b,[[0,hip,.019,w*.661,w*.531],[0,y-.661,0,w*.541,w*.529],
    [.033,y-.211,.013,w,w*.719],[0,y,.044,w*.826,w*.494],[0,y+.213,.059,.182,.162]],suit?b:dusk);
  if(suit||big)for(const s of sides){
    plate('gorget'+s,b,[0,y,w*.527],[[0,-.233],[w,-.061],[w*.848,-.388],[.117,-.565],[0,-.416]],s,.152);
    for(let j=0;j<3;j++)block('lamella'+s+j,j===0?gold:b,[s*.149,y-.571-j*.163,w*.535],[.318,.135,.122],s*.202);
  }
  if(f==='titan')for(const s of sides) {
    plate('pauldron'+s,steel,[s*.701,2.31,.372],[[0,.284],[.538,.666],[.391,.101],[.149,-.277]],s,.098);
    twig('fan'+s,a,[s*.718,2.341,.103],[s*1.072,2.982,-.194],.154,.012);
  }
  if(f==='golem')for(const s of sides)block('brick'+s,b,[s*.421,1.913,0],[.671,.821,.773],s*.077);
  if(f==='reaper'||f==='regent'||f==='rogue')cape(p,y,w,ink);
  if(f==='bard'||f==='jester'||f==='chef'){
    for(let i=-1;i<=1;i++)p.bead('button'+i,gold,[0,y-.413+i*.161,.328],.056);
    for(const s of sides)twig('bowtie'+s,wine,[0,y,.214],[s*.246,y+.062,.242],.049,.118);
  }
  if(f==='ronin')for(let i=0;i<4;i++)block('skirt'+i,b,[0,1.427-i*.136,.311],[.831+i*.091,.105,.112]);
  if(f==='hero')plate('badge',gold,[0,y-.306,.526],[[-.117,.068],[0,.198],[.117,.068],[0,-.117]]);
  if(f==='angel')p.ring('nimbus','accent',[0,y+.459,-.487],.814,[0,0,0],.046,gold);
  p.bead('brooch',a,[0,y-.154,w*.648+.116],.125,'eye');
  if(f==='knight'&&h==='void') {
    twig('socket',ink,[0,y+.131,0],[0,y+.278,.064],.298,.239);
    p.ring('rim','accent',[0,y+.28,.072],.243,undefined,.036,gold);
  }else face(p,[0,y+.129+size*.288,.129],size);
  for(const s of sides){
    const reach=d==='claws'||d==='chains'||d==='swords'||d==='blades'||d==='bow';
    const raised=d==='gale'||d==='wings'||f==='djinn'||f==='jester'||d==='storm'||d==='orbit';
    const k='upper-arm-'+s+'-',r=big?.227:.134;
    const shoulder=[s*w,y-.121,.005],elbow=[s*(w+.249),y-.48,.117];
    const grip=[s*(reach||raised?1.163:w+.281),y+(raised?.179:reach?-.292:s===1?-.448:-.814),reach?.867:.546];
    const [x,v,z]=grip;
    twig(k+'bicep',suit?ink:b,shoulder,elbow,r*1.011,r*.816);
    twig(k+'sleeve',b,elbow,grip,r*1.147,r*(robes?1.686:.813));
    oval(k+'fist',graceful?'#fdd4b3':big?b:dusk,grip,[r,r*1.141,r],0);
    if(suit||big) {
      oval(k+'guard',b,shoulder,[r*1.61,r*1.411,r*1.378]);
      for(let i=0;i<2;i++)twig(k+'spur'+i,i===0?a:steel,[s*w,y-.189+i*.133,0],[s*(w+.397),y+.027+i*.238,-.122],r*.659,.012);
    }
    if(big||d==='claws'||f==='imp')for(let i=-1;i<=1;i++)twig(k+'digit'+i,bone,[x+i*.082,v-.071,z],[x+i*.124,v-.339,z+.279],.061,.008);
    if(s===1||d==='swords'||d==='blades')held(p,grip,k);
  }
}
function cape(p,y,w,c) {
  for(const s of sides) p.curve('cloak'+s,c,[[s*w*.683,y,-.159,.177],[s*.583,1.328,-.339,.329,.147],
    [s*.939,.649,-.498,.396,.113],[s*1.217,.264,-.758,.056]],p.accent);
}

function held(p,pos,key){
  const {detail:d,form:f,body:b,accent:a}=p;
  const {orb,block,bar,leaf,path,pane}=socket(p,key,pos,1);
  const s=Math.sign(pos[0]);
  if(['sword','swords','blades','spear'].includes(d)){
    const lance=d==='spear',paired=d==='blades'||d==='swords';
    bar('grip',bronze,[0,lance?-1.2:-.343,0],[0,.381,0],.066);
    block('guard',gold,[0,.246,0],[lance?.26:.526,.109,.113]);
    pane('edge',steel,[0,.293,0],[[0,0],[.118,.099],[paired?.257:.104,.883],[lance?.037:paired?.417:.114,1.263],[-.106,.786],[-.111,.113]],s,.089);
    bar('inlay',a,[0,.314,.107],[s*(paired?.127:.033),1.173,.111],.046,.008);
  }else if(['wand','scepter','staff','fork','brush','spoon','hammer','candle','lamp','lantern','keys'].includes(d)||f==='reaper'){
    const tall=d==='scepter'||d==='staff'||d==='fork'||f==='reaper';
    const y=tall?1.207:.749;
    bar('grip',bronze,[0,tall?-1.046:-.295,0],[0,y,0],.049,.071);
    if(f==='reaper') {
      pane('crescent',steel,[0,y,0],[[.193,.189],[-.444,.155],[-.866,-.076],[-1.029,-.369],[-.533,-.18],[.223,-.066]]);
    }else if(d==='keys'||d==='scepter'){
      p.ring(key+'key','accent',[pos[0],pos[1]+y,pos[2]],.202,[0,0,0],.057,gold);
      if(d==='keys')for(let i=0;i<2;i++)block('bit'+i,gold,[.117,-.271+.141*i,0],[.183,.092,.093]);
      else orb('rune',a,[0,y,0],.113,true);
    }else if(d==='fork'){
      block('bridge',gold,[0,.599,0],[.496,.091,.117]);
      for(const side of sides)bar('tine'+side,a,[side*.222,.624,0],[side*.222,1.335,0],.049,.026);
    }else if(d==='spoon')orb('cup',steel,[0,y,0],[.19,.288,.084]);
    else if(d==='hammer')block('head',steel,[0,y,0],[.789,.427,.389]);
    else if(d==='brush')path('hair',ink,[[0,y-.244,0,.104],[0,y+.017,0,.136],[.094,y+.278,0,.014]],a);
    else if(d==='candle'){
      bar('wax',cream,[0,.126,0],[0,.632,0],.117);
      leaf('flame',ember,[0,.644,0],[.096,.746,0],[0,1.16,0],.124,gold);
    }else{
      orb('light',a,[0,y,0],.228,true);
      for(const k of sides)bar('end'+k,gold,[0,y+.186*k,0],[0,y+.261*k,0],.224,.09);
    }
  }else if(d==='scroll'||d==='book'||d==='cards'||d==='traps'){
    if(d==='cards'||d==='traps')for(let i=-1;i<=1;i++){
      block('card'+i,cream,[i*.139,.272,.076],[.206,.329,.024],-.269*i);
      block('sigil'+i,d==='traps'?wine:b,[i*.139,.273,.093],[.173,.291,.017],-.269*i);
    }else{
      for(const side of sides) {
        block('binding'+side,b,[side*.184,.279,0],[.366,.56,.116],side*.093);
        block('page'+side,bone,[side*.184,.282,.087],[.361,.508,.055],side*.093);
        for(let i=0;i<4;i++)block('line'+side+i,ink,[side*.188,.158+.081*i,.125],[.214,.024,.012]);
        if(d==='scroll')bar('post'+side,bronze,[side*.359,-.062,.073],[side*.359,.667,.089],.061);
      }
    }
  }else if(d==='shield'){
    pane('shield',b,[0,0,.179],[[-.45,.511],[0,.682],[.449,.511],[.394,-.195],[0,-.696],[-.391,-.195]],1,.206);
    pane('boss',gold,[0,0,.394],[[0,.513],[.267,.314],[0,-.48],[-.266,.314]],1,.056);
    orb('jewel',a,[0,.119,.449],.141,true);
  }else if(d==='lute'){
    orb('instrument',bronze,[0,.031,.173],[.347,.437,.159]);
    orb('hole',ink,[0,.046,.325],.096);
    block('neck',bronze,[0,.688,.129],[.136,.887,.17]);
    for(let i=-1;i<=1;i++)bar('string'+i,cream,[i*.036,-.215,.341],[i*.039,1.073,.208],.011);
  }else if(d==='bow'){
    path('arch',gold,[[0,-.942,.127,.039],[.115,-.482,.329,.067],[.039,.003,.238,.077],
      [.115,.482,.329,.067],[0,.942,.127,.039]],a);
    bar('string',cream,[0,-.933,.105],[0,.933,.105],.018);
  }else if(d==='whistle'||d==='apple'||d==='pearl'||d==='gem'||d==='bomb'||d==='disk'){
    orb('gift',d==='apple'?ember:d==='bomb'?ink:a,[0,.316,0],d==='disk'?[.364,.364,.091]:.244,false,2);
    if(d==='apple'||d==='bomb')leaf('stem',d==='apple'?'#7fbb59':ember,[0,.536,0],[.131,.683,0],[.216,.741,0],.069,gold);
    if(d==='whistle')block('lip',gold,[.214,.298,0],[.357,.196,.127]);
  }
}

function crawler(p){
  const {form:f,body:b,accent:a,detail:d,oval,curve,twig,plume,block}=p;
  const raptor=f==='raptor', insect=['bug','scorpion'].includes(f), horse=hoof.includes(f);
  const h=insect?.979:horse?1.393:raptor?1.472:1.166;
  const r=f==='bear'||f==='lion'||f==='bull'?.694:insect?.586:.504;
  oval('trunk',b,[0,h,-.135],[r,r*.962,.896],2);
  oval('bib',dusk,[0,h+.077,.405],[r*.973,r,.512],1);
  const height=h+(horse?.817:insect?.27:raptor?.867:.503);
  if(!insect)curve('neck',b,[[0,h-.09,.139,r*.692],[0,h+.253,.537,r*.78],[0,height,.774,r*.552]],dusk);
  face(p,[0,height,.666],insect?1.091:horse?1.244:1.449);
  if(horse){
    oval('snout',b,[0,height-.299,1.217],[.347,.245,.307]);
    for(const s of sides)oval('nostril'+s,ink,[s*.134,height-.339,1.471],[.057,.049,.038],0);
  }
  for(const s of sides){
    const count=insect?4:raptor?1:2;
    for(let i=0;i<count;i++){
      const k='leg'+i+s,z=insect?(i-1.5)*.57:i===0?-.606:.525;
      const x=s*(insect?1.079+Math.cos(i)*.166:raptor?.459:r*.857);
      const knee=[x,h*(insect?1.179:.558),z+.157],toe=[x*1.197,.128,z+.103];
      const radius=insect?.123:horse?.164:raptor?.257:.189;
      curve(k,b,[[s*r*.624,h,z*.817,radius*1.32],[...knee,radius],[x*1.148,.321,z-.067,radius*.678],[...toe,insect?.011:radius*.611]],dusk);
      if(!insect){
        oval(k+'foot',horse?ink:b,toe,[radius,.119,radius*1.62]);
        if(!horse)for(let j=-1;j<=1;j++)twig(k+'claw'+j,bone,[toe[0]+.092*j,.124,toe[2]+.14],[toe[0]+j*.124,.069,toe[2]+.413],.066,.011);
      }
    }
    if(raptor)curve('arm'+s,b,[[s*.234,h+.339,.372,.118],[s*.552,h+.196,.491,.084],[s*.373,h-.043,.771,.035]],cream);
    if(f==='scorpion'||insect) {
      const k='pincer-limb-'+s+'-';
      twig(k+'base',b,[s*.312,.711,.263],[s*.851,1,.996],.156,.201);
      for(const j of sides)twig(k+'tip'+j,steel,[s*.851,1+j*.122,.996],[s*.693,1+j*.198,1.577],.119,.014);
    }
    if(!insect&&!raptor) {
      twig('ear'+s,b,[s*.23,height+.197,.931],[s*.619,height+.795,.636],.191,.012);
      if(f==='wolf'||f==='lion'||f==='beast')for(let j=0;j<5;j++) {
        const t=.281+j*.644;
        plume('mane'+s+j,[s*.214,height,.662],[s*.601*sin(t),height+.584*cos(t),.689],
          [s*.993*sin(t),height+.977*cos(t),.364],.161,f==='wolf'?steel:b,a);
      }
      if(f==='tiger')for(let j=0;j<5;j++)twig('stripe'+s+j,ink,[s*.452,h+.295,.372-.224*j],[s*.52,h-.099,.372-.224*j],.088,.011);
    }
  }
  if(f==='scorpion')curve('tail',dusk,[[0,h,-.647,.179],[.227,h+.761,-.931,.201],[0,h+1.321,-.452,.123],[-.321,h+1.512,.19,.181],[-.405,h+.927,.641,.024]],a);
  else curve('tail',b,[[0,h,-.723,.172],[.389,h-.137,-1.215,.16],[.933,h+.413,-1.205,.201],[1.104,h+1.071,-.886,.017]],a);
  if(f==='rider') {
    curve('rider-coat',dusk,[[0,1.547,-.672,.481],[0,2.29,-.746,.291],[0,2.643,-.79,.225]],b);
    face(p,[0,2.831,-.743],.962,'rider-');
    for(const s of sides)twig('rein'+s,bronze,[s*.516,1.497,.997],[s*.348,2.104,-.766],.046);
  }
  if(f==='bull'&&d==='jar'){
    curve('vase',bronze,[[0,.175,0,.487],[0,.491,0,.883],[0,.98,0,.47],[0,1.137,0,.773]],gold);
    p.ring('rim','accent',[0,1.117,0],.748,undefined,.082,bronze);
  }
}

function soaring(p) {
  const {form:f,body:b,accent:a,oval,curve,twig,plume}=p;
  const snake=['serpent','mermaid','worm','wyrm','dragon','hydra'].includes(f);
  if(snake){
    const y=f==='worm'?1.779:2.397;
    curve('sinuous-body',dusk,[[1.369,.627,-.792,.029],[.937,.362,-.682,.193],[-.073,.362,-.476,.338],
      [-.599,.755,-.114,.447],[-.463,1.302,.066,.352],[0,y-.363,.233,.48],[0,y,.419,.319]],b);
    for(let i=0;i<7;i++){
      const u=i/6;
      oval('scute'+i,i%2?a:bone,[-.473*sin(Math.PI*u),.494+(y-.563)*u,.452*u+.132],[.279,.128,.103],0);
    }
    if(f==='mermaid')for(const s of sides)plume('fluke'+s,[1.119,.439,-.736],[1.231,.669,-.733+s*.284],[1.271,1.345,-.409+s*.814],.337,b,a);
    if(f==='hydra')for(const s of sides){
      curve('neck'+s,b,[[-.192,1.251,.126,.261],[s*.718,1.681,-.093,.159],[s*.871,2.21,.25,.246]]);
      face(p,[s*.88,2.267,.411],1.011,'secondary'+s,'fang');
    }
    face(p,[0,y+.237,.539],1.264);
    if(f==='dragon'||f==='wyrm')for(const s of sides) {
      twig('mandible'+s,b,[s*.267,2.434,.667],[s*.193,2.282,1.333],.214,.113);
      twig('fang'+s,bone,[s*.202,2.307,1.278],[s*.253,2.511,1.42],.072,.008);
    }
  }else {
    const bat=f==='bat',bird=f==='crow'||f==='phoenix';
    oval('breast',b,[0,1.526,0],[.566,.781,.624],2);
    oval('belly',dusk,[0,1.354,.425],[.434,.517,.22]);
    for(const s of sides) {
      twig('foot'+s,bronze,[s*.261,1.089,0],[s*.432,.591,.335],.146,.083);
      for(let i=-1;i<=1;i++)twig('talon'+s+i,bone,[s*.432,.601,.344],[s*.43+i*.146,.423,.703],.061,.009);
      if(bat)twig('ear'+s,b,[s*.296,2.446,0],[s*.759,3.304,-.063],.237,.022);
      if(f==='moth')curve('antenna'+s,b,[[s*.271,2.47,0,.063],[s*.664,3.163,0,.043],[s*1.064,3.191,.226,.119]],a);
    }
    face(p,[0,2.236,.256],1.481);
    if(bird) {
      twig('beak',gold,[0,2.037,.716],[0,1.971,1.295],.158,.023);
      for(let j=-2;j<=2;j++)plume('tail'+j,[0,1.426,-.246],[j*.238,1.179,-.781],[j*.487,.161,-1.273],.171,b,a);
    }
  }
}

function apparition(p) {
  const {form:f,body:b,accent:a,oval,curve,twig,plume,bead,ring}=p;
  const puff=f==='puff'||f==='fluff';
  if(puff||f==='slime'||f==='egg'||f==='heart'||f==='brain'){
    const y=f==='egg'?1.384:1.529;
    oval('core',b,[0,y,0],[.865,f==='egg'?1.214:.863,.827],2);
    if(puff)radial(f==='puff'?14:17,(i,t)=>{
      const x=sin(t),v=cos(t);
      if(f==='puff')oval('tuft'+i,b,[x*.787,y+v*.795,.151],[.306,.34,.419],0);
      else plume('tuft'+i,[.514*x,y+.51*v,.318],[.839*x,y+.85*v,.232],[1.177*sin(t+.19),y+1.207*cos(t+.19),-.161],.213,b,a);
    });
    if(f==='brain')for(const s of sides)for(let i=0;i<6;i++)oval('fold'+s+i,i%2?b:'#f497ac',[s*(.123+.469*sin(i*.601)),y+.716*cos(i*.601),0],[.316,.228,.769]);
    if(f==='slime')for(let i=-2;i<=2;i++)oval('drop'+i,b,[i*.39,.632,.069],[.243,.369+Math.cos(i)*.212,.472]);
    if(f==='heart')for(const s of sides)oval('atrium'+s,wine,[s*.34,y+.458,0],[.54,.574,.635]);
    for(const s of sides) {
      oval('sole'+s,dusk,[s*.451,.433,.226],[.387,.229,.337]);
      for(let i=-1;i<=1;i++)twig('paw'+s+i,cream,[s*.458+i*.132,.45,.457],[s*.503+i*.144,.332,.724],.084,.017);
    }
    face(p,[0,y,.559],1.497);
  }else if(f==='eye'||f==='orb'||f==='watcher'||f==='maw'||f==='squid'){
    const y=1.913, mouth=f==='maw',r=mouth?.89:.825;
    oval('globe',f==='eye'?bone:b,[0,y,0],[r,r,.753],2);
    oval('pupil',ink,[0,y,.517],[r*.864,r*.827,.349],2);
    if(mouth){
      radial(15,(i,t)=>twig('tooth'+i,cream,[.737*sin(t),y+.707*cos(t),.749],[.424*sin(t),y+.422*cos(t),1.189],.104,.011));
      curve('tongue',wine,[[0,y-.313,.812,.153],[.311,y-.537,1.161,.178],[.378,y-.941,1.239,.029]]);
    }else{
      oval('iris',a,[0,y,.772],[.437,.469,.121],1,'eye');
      oval('slit',ink,[0,y,.875],[.114,.409,.057]);
      bead('glint',cream,[-.186,y+.241,.916],.113,'eye');
    }
    if(p.hat==='halo')ring('halo','accent',[0,2.984,0],.471,undefined,.06,gold);
    if(p.hat==='horn'||p.hat==='ears')for(const s of sides) {
      twig('prong'+s,b,[s*.478,y+.326,0],[s*1.046,y+(p.hat==='horn'?1.194:.763),-.136],.193,.008);
    }
    if(f==='eye')for(const s of sides){
      curve('leg'+s,b,[[s*.247,y-.453,0,.236],[s*.614,.773,.176,.141],[s*.548,.276,.013,.107]]);
      for(let i=-1;i<=1;i++)twig('toe'+s+i,bone,[s*.548,.253,.093],[s*.592+i*.147,.083,.594],.089,.009);
    }
    if(f==='squid'||f==='watcher')radial(f==='squid'?8:5,(i,t)=>curve('tendril'+i,b,
      [[.518*sin(t),1.557,.471*cos(t),.166],[1.11*sin(t),.968,.832*cos(t),.13],
        [1.378*sin(t+.19),.434,1.124*cos(t+.19),.092],[1.241*sin(t+.59),.218,1.357*cos(t+.59),.014]],a));
    if(f==='orb')ring('ecliptic','accent',[0,y,0],1.091,[.991,.39,0],.053,a);
  }else if(f==='twins'){
    for(const s of sides){
      const x=s*.638;
      curve('coat'+s,s===1?b:dusk,[[x,.266,0,.446],[x,1.347,0,.246],[x,1.918,.111,.406],[x,2.27,.111,.174]],a);
      face(p,[x,2.481,.159],1.211,'twin'+s,s===1?p.hat:'mask');
      twig('arm'+s,b,[x,1.917,0],[s*1.141,1.148,.613],.113,.196);
    }
  }else if(f==='hands')for(const s of sides){
    const x=s*.607;
    curve('arm'+s,b,[[s*1.104,.302,-.518,.242],[s*.716,1.057,-.117,.161],[x,1.671,.097,.186]]);
    oval('palm'+s,b,[x,1.816,.228],[.454,.492,.221]);
    for(let i=-2;i<=2;i++)curve('digit'+s+i,b,[[x+i*.159,2.059,.274,.083],[x+i*.219,3.097-.119*i*i,.396,.089],[x+.179*i,2.746-.072*i*i,.836,.011]],cream);
    face(p,[x,1.826,.414],.844,'palm'+s);
  }else if(f==='plant'){
    curve('trunk',leaf,[[0,.215,0,.362],[-.296,1.369,0,.198],[0,2.157,.117,.361]]);
    radial(11,(i,t)=>plume('petal'+i,[0,2.151,0],[.817*sin(t),2.152+.816*cos(t),.373],[1.253*sin(t),2.147+1.165*cos(t),-.175],.237,b,a));
    face(p,[0,2.146,.317],1.714);
  }
}

function object(p) {
  const {form:f,body:b,accent:a,hat:h,detail:d,twig,bead,ring,block,curve,plate,oval}=p;
  if(f==='ship'){
    curve('hull',bronze,[[0,.269,0,.781,.256],[0,.762,0,1.451,.514],[0,1.003,0,1.551,.581]],b);
    for(const s of sides){
      twig('mast'+s,bronze,[s*.597,.845,0],[s*.597,2.866,0],.073);
      plate('sail'+s,b,[s*.083,1.22,-.098],[[0,.217],[.887,0],[1.093,.669],[.919,1.358],[.105,1.227]],s,.143);
      block('pennant'+s,a,[s*.821,2.79,0],[.589,.199,.084],s*.186);
      for(let i=0;i<3;i++)bead('port'+s+i,gold,[s*(.299+i*.391),.738,.481],.093);
    }
    face(p,[0,1.751,.294],1.344);
  }else if(['wall','theatre','castle','gate','mirror','idol','mask'].includes(f)){
    const glass=f==='mirror'||f==='gate', stone=f==='wall'||f==='castle'||f==='theatre';
    if(stone) {
      for(let i=0;i<4;i++)for(let j=-2;j<=2;j++)
        block('brick'+i+j,i%2?dusk:b,[j*.459+i%2*.099,.437+i*.467,-.338],[.437,.448,.591]);
      for(const s of sides) {
        const x=s*1.109;
        twig('tower'+s,b,[x,.237,0],[x,2.488,0],.309,.375);
        if(f==='castle')twig('roof'+s,dusk,[x,2.468,0],[x,3.478,0],.423,.009);
        else for(let i=-1;i<=1;i++)block('cap'+s+i,b,[x+i*.281,2.531,0],[.159,.243,.531]);
      }
    }else if(glass){
      oval('silver',f==='gate'?ink:frost,[0,1.713,-.309],[1.081,1.39,.21],2);
      radial(16,(i,t)=>{
        const at=u=>[1.084*sin(u),1.713+1.381*cos(u),-.157];
        twig('frame'+i,gold,at(t),at(t+PI/8),.094);
        bead('bead'+i,i%2?a:b,at(t),.143);
      });
    }else if(f==='idol'){
      twig('effigy',bronze,[0,.242,0],[0,2.764,0],.659,.766);
      for(let i=0;i<3;i++)ring('girdle'+i,'accent',[0,.294+i*.421,0],.669+i*.026,undefined,.073,gold);
    }else for(const s of sides)plate('cheek'+s,b,[0,1.688,-.127],[[0,.894],[1.361,1.217],[.877,.174],[1.193,-.419],[.528,-.329],[.259,-1.082],[0,-.816]],s,.247);
    face(p,[0,stone?1.723:1.856,f==='idol'?.591:.091],stone?1.724:glass?1.837:2.041);
  }else if(f==='chest'){
    block('coffer',b,[0,.762,-.079],[2.111,1.031,1.461]);
    block('lid',bronze,[0,2.114,-.396],[2.093,.344,1.293]);
    for(const s of sides) {
      block('band'+s,gold,[s*.791,.762,-.079],[.12,1.095,1.539]);
      twig('hinge'+s,steel,[s*.829,1.14,-.531],[s*.829,2.086,-.641],.077);
      for(let i=0;i<4;i++)twig('fang'+s+i,bone,[s*(.139+i*.236),1.259,.539],[s*(.14+i*.237),1.582,.652],.089,.019);
    }
    if(d==='tongue')curve('tongue',wine,[[0,1.592,-.327,.211],[.124,1.608,.756,.289],[.219,.969,1.299,.066]]);
    face(p,[0,2.044,.136],1.349);
  }else if(f==='cube'||f==='crystal') {
    block('nucleus',b,[0,1.591,0],[1.562,1.562,1.519],f==='crystal'?PI/4:0);
    for(const s of sides)for(const t of sides) {
      if(f==='crystal')twig('shard'+s+t,a,[s*.356,1.625+t*.364,.061],[s*1.168,1.604+t*1.353,.117],.341,.012);
      else block('corner'+s+t,a,[s*.779,1.591+t*.779,.747],[.264,.261,.263],.761);
    }
    face(p,[0,1.644,.821],1.286);
  }else if(f==='candles'||f==='clock'){
    if(f==='clock'){
      block('housing',bronze,[0,2.012,0],[1.537,1.471,.63]);
      plate('roof',b,[0,2.579,-.364],[[-1.136,.019],[0,.831],[1.136,.019]],1,.791);
      oval('dial',cream,[0,1.877,.318],[.699,.699,.066]);
      radial(12,(i,t)=>block('hour'+i,ink,[.553*sin(t),1.877+.553*cos(t),.381],[.049,.133,.041],-t));
      for(const s of sides)twig('needle'+s,ink,[0,1.877,.413],[s*.317,2.113-s*.073,.415],.036);
      face(p,[0,2.929,.416],.577);
    }else{
      twig('stem',b,[0,.379,0],[0,2.324,0],.128,.07);
      for(let i=-2;i<=2;i++){
        const x=i*.547,y=1.766+.123*i*i;
        curve('bough'+i,gold,[[0,1.22,0,.08],[x*.831,1.401,.029,.087],[x,y,0,.109]]);
        twig('wax'+i,cream,[x,y,0],[x,y+.543,0],.134);
        p.plume('flame'+i,[x,y+.546,0],[x+.079,y+.661,0],[x-.071,y+.961,0],.108,ember,a);
      }
      face(p,[0,1.337,.147],1.025);
    }
  }else if(f==='torus'||f==='saw') {
    const saw=f==='saw';
    ring('rim','accent',[0,1.635,0],.846,[0,0,0],saw?.193:.367,saw?steel:b);
    if(!saw)ring('icing','body',[0,1.628,.24],.855,[0,0,0],.173,wine);
    radial(18,(i,t)=>{
      const x=sin(t),y=cos(t);
      if(saw)twig('saw'+i,steel,[.921*x,1.634+.921*y,0],[1.294*sin(t+.149),1.634+1.294*cos(t+.149),0],.14,.009);
      else block('sprinkle'+i,[gold,cream,leaf][i%3],[.839*x,1.63+.839*y,.417],[.178,.059,.061],i*2.14);
    });
    face(p,[0,1.634,.19],.989);
  }else if(f==='shears'||f==='boomerang') {
    const arc=f==='boomerang';
    for(const s of sides){
      const x=s*.568;
      if(!arc)ring('handle'+s,'body',[x,.734,0],.382,[0,0,0],.107,b);
      twig('blade'+s,steel,[x,arc?1.717:.977,0],[-x*1.482,arc?2.425:3.117,-.018],.166,.009);
      if(arc)plate('arm'+s,b,[0,1.471,0],[[0,.774],[1.571,-.131],[1.576,-.426],[.194,.338],[0,.219]],s,.189);
    }
    face(p,[0,1.883,.201],1.072,'pivot-',h);
  }
}

function details(p){
  const {form:f,detail:d,body:b,accent:a,bead,plume,curve,plate,ring,twig,block,oval}=p;
  if(d==='wings'||naturalWings.includes(f))wings(p,avian.includes(f)?1.72:2.138,['angel','phoenix','crow','gryphon'].includes(f));
  if(d==='wings'&&naturalWings.includes(f))for(const s of sides)for(let i=0;i<3;i++)plume('tailfin'+s+i,[s*.28,1.68,-.436],[s*.769,1.376,-.594],[s*(1.433-i*.216),1.127-i*.264,-.612],.166,dusk,a);
  if(d==='cape'||d==='mantle'||d==='curtain') {
    if(d==='curtain')for(const s of sides)for(let i=0;i<4;i++)
      curve('velvet'+s+i,wine,[[s*(1.031+i*.121),.184,-.456,.126],[s*(.979+i*.154),1.128,-.447,.098],[s*(.271+i*.348),3.28,-.382,.189]],b);
    else cape(p,2.391,d==='mantle'?.836:.581,d==='mantle'?b:wine);
  }else if(['orbit','halo','moon','rune','eclipse','dawn','mirror','void','spiral','clock','compass'].includes(d)){
    const tilt=d==='orbit'||d==='spiral',clock=d==='clock'||d==='compass', y=d==='halo'?3.141:1.911;
    ring('aureole','accent',[0,y,tilt||d==='halo'?-.164:-.518],1.302,tilt?[1.176,.211,.516]:d==='halo'?undefined:[0,0,0],.051,a);
    if(tilt)ring('epicycle','accent',[0,y,-.21],1.155,[-1.164,.195,-.617],.045,gold);
    if(d==='orbit'||d==='dawn'||d==='mirror'||clock)radial(clock?12:d==='orbit'?5:8,(i,t)=>{
      const x=1.237*sin(t),z=1.237*cos(t);
      if(clock)block('hour'+i,gold,[x,y+z,-.384],[.071,i%3?.181:.316,.101],-t);
      else if(d==='mirror')block('facet'+i,steel,[x,y+z,-.43],[.361,.561,.138],-t);
      else bead('star'+i,i%2?gold:a,[x,y+z*(tilt?.361:1),tilt?z-.129:-.412],.127,'eye');
    });
    if(d==='moon'||d==='eclipse'||d==='dawn')oval('disc',d==='dawn'?gold:d==='moon'?frost:ink,[0,y,-.672],[1.322,1.326,.083],2);
    if(d==='spiral'||d==='void')for(let i=0;i<3;i++){
      const u=i*2*PI/3;
      curve('arc'+i,b,[[1.264*sin(u),y+1.264*cos(u),-.41,.131],[1.415*sin(u+.741),y+1.415*cos(u+.741),-.471,.072],
        [1.493*sin(u+1.233),y+1.493*cos(u+1.233),-.579,.011]],a);
    }
  }else if(['coils','chains','gears','cables','thread','pendulum'].includes(d)){
    if(d==='pendulum') {
      twig('wire',bronze,[0,1.557,0],[0,.429,0],.047);
      bead('pendant',gold,[0,.514,0],.242);
    }else for(const s of sides){
      if(d==='chains')for(let i=0;i<6;i++)ring('chain'+s+i,'accent',
        [s*(.459+.172*i),2.064-.799*sin(i*.498),.464],.126,[0,i%2?.991:0,0],.036,steel);
      else if(d==='gears'||d==='coils'){
        const x=s*.888,y=1.726+.39*s;
        ring('wheel'+s,'accent',[x,y,-.406],.514,[0,0,0],.083,gold);
        radial(10,(i,t)=>block('tooth'+s+i,d==='gears'?steel:a,[x+.541*sin(t),y+.541*cos(t),-.403],[.111,.231,.119],-t));
        if(d==='coils')twig('post'+s,steel,[x,.796,-.398],[x,2.677,-.403],.079);
      }else for(let i=0;i<3;i++){
        const x=s*(.718+i*.284);
        curve('strand'+s+i,d==='thread'?cream:ink,[[s*.416,1.978,0,.037],[x,1.284,-.518,.044],[s*1.406,1.189+i*.296,-.287,.063],[x,2.981,-.54,.024]],a);
      }
    }
  }else if(d==='twins'||d==='ghosts'||d==='doll'||d==='pack'||d==='eyes'){
    const doll=d==='doll', y=doll?1.171:1.547;
    for(const s of doll?[-1]:sides) {
      const x=s*.984;
      if(d==='eyes'){
        oval('lens'+s,bone,[x,y,.339],[.327,.318,.277]);
        bead('pupil'+s,ink,[x,y,.581],.156);
        bead('spark'+s,a,[x,y,.722],.064,'eye');
      }else{
        curve('sprite'+s,dusk,[[x+s*.193,y-.698,-.073,.024],[x,y-.457,.234,.249],[x,y-.197,.433,.156]],b);
        face(p,[x,y,.423],.744,'sprite'+s,doll?'stitch':d==='ghosts'?'void':d==='pack'?'ears':'horn');
      }
    }
  }else if(['fire','flame','gale','tide','storm','roots','snakes','petals','rays','rainbow','rose','hearts'].includes(d)){
    const reds=d==='flame'||d==='fire', storm=d==='storm',fall=d==='snakes'||d==='roots';
    if(d==='rainbow')for(let i=0;i<5;i++)ring('arc'+i,'accent',[0,1.516,-.624],1.036+.096*i,[0,0,0],.046,[wine,orange,gold,leaf,frost][i]);
    else if(d==='rose'||d==='petals'||d==='hearts')for(const s of sides) {
      const x=s*.984;
      if(d==='hearts')for(const j of sides)oval('heart'+s+j,ember,[x+j*.092,2.41,.047],[.138,.179,.143]);
      else radial(8,(i,t)=>plume('petal'+s+i,[x,2.656,.051],[x+.186*sin(t),2.656+.181*cos(t),.169],
        [x+.336*sin(t),2.656+.338*cos(t),.022],.078,wine,a));
    }else for(const s of sides)for(let i=0;i<4;i++){
      const x=s*(.32+i*.188),z=-.247-i*.094;
      if(storm)plate('bolt'+s+i,a,[x,1.148+i*.197,z],[[0,0],[.364,1.11],[.191,1.092],[.617,1.89],[.074,.811],[.213,.821]],s,.081);
      else if(fall)curve('root'+s+i,d==='roots'?leaf:b,[[s*.29,1.29,z,.104],[x,.543,z*.736,.117],[x*1.327,.189,z*1.237,.073],[x*1.429,.394,z*1.621,.016]],a);
      else {
        const top=d==='rays'?3.636:d==='fire'?1.649:d==='flame'?2.224:d==='gale'?2.875:1.428;
        plume('aura'+s+i,[x,.171,z],[x*1.517,top*.506,z-.19],[x*1.214,top-.418*cos(i*2.71),z-.144],.191,reds?ember:d==='tide'?frost:b,a);
      }
    }
  }else if(d==='crown'||d==='horn'||d==='spikes'||d==='crystal'||d==='fan'){
    const n=d==='horn'?1:d==='crown'?7:10;
    for(let i=0;i<n;i++){
      const t=n===1?0:((i/(n-1))-.5)*(d==='crown'?1.039:d==='fan'?3.238:4.326);
      const x=sin(t),y=cos(t);
      twig('thorn'+i,d==='crown'?gold:d==='crystal'?a:b,[.471*x,1.931+.331*y,-.341],[1.564*x,1.937+1.587*y,n===1?.934:-.614],d==='fan'?.284:.184,.014);
    }
  }else if(['lines','ribs','collar','scrap','plates','furnace','statue'].includes(d)){
    for(const s of sides)for(let i=0;i<4;i++){
      const x=s*(.271+i*.029),y=1.303+i*.193;
      if(d==='ribs')curve('rib'+s+i,bone,[[s*.442,y+.171,-.141,.077],[s*.559,y,.264,.065],[s*.055,y-.036,.494,.052]]);
      else block('panel'+s+i,d==='lines'?a:d==='furnace'?ember:steel,[x,y,.553],[.489,.114,.081],s*(d==='scrap'?sin(i)*.847:.218));
    }
    if(d==='furnace')ring('hatch','accent',[0,1.61,.631],.468,[0,0,0],.096,bronze);
    if(d==='statue')block('plinth',dusk,[0,.254,0],[1.871,.406,1.196]);
  }else if(d==='castle'||d==='house')for(const s of sides){
    block('tower'+s,steel,[s*1.051,1.093,-.412],[.674,1.862,.713]);
    twig('spire'+s,b,[s*1.057,2.03,-.413],[s*1.056,2.933,-.412],.514,.011);
    block('window'+s,gold,[s*1.05,1.641,-.047],[.159,.263,.056]);
  }else if(['bubbles','stars','sparks','coins','tears','chimes','saw','blades','scales','abacus'].includes(d)){
    for(const s of sides)for(let i=0;i<4;i++){
      const x=s*(1.071+.228*sin(i*1.58)),y=.591+i*.654;
      if(d==='coins'||d==='saw')oval('disc'+s+i,d==='saw'?steel:gold,[x,y,0],[.172,.177,.044]);
      else if(d==='chimes')twig('chime'+s+i,gold,[x,y+.412,-.126],[x,y,-.112],.046,.086);
      else if(d==='tears'||d==='blades')twig('drop'+s+i,d==='tears'?a:steel,[x,y,.218],[x+s*.184,y+.451,.044],.095,.011);
      else if(d==='stars'||d==='sparks')for(const j of sides)block('sparkle'+s+i+j,a,[x,y,.214],[.042,.299,.045],j*.788);
      else bead('bubble'+s+i,a,[x,y,.109],.082+.047*i,'eye');
      if(d==='abacus')twig('rod'+s+i,bronze,[s*.617,y,0],[s*1.497,y,0],.044);
    }
  }else if(d==='anchor'||d==='ankh'){
    twig('bar',gold,[0,.671,.878],[0,1.653,.878],.058);
    block('cross',gold,[0,1.206,.878],[.613,.093,.097]);
    if(d==='ankh')ring('loop','accent',[0,1.637,.878],.214,[0,0,0],.064,gold);
    else for(const s of sides)twig('hook'+s,gold,[0,.718,.873],[s*.397,.967,.879],.061,.106);
  }
}

const figures = {
  angel:biped, bard:biped, brute:biped, chef:biped, diva:biped, djinn:biped, doll:biped,
  goblin:biped, golem:biped, guard:biped, hero:biped, imp:biped, jester:biped, knight:biped,
  maid:biped, ogre:biped, queen:biped, reaper:biped, regent:biped, rogue:biped, ronin:biped,
  sage:biped, seer:biped, shade:biped, titan:biped,
  bear:crawler, beast:crawler, bug:crawler, bull:crawler, gryphon:crawler, horse:crawler,
  hound:crawler, lion:crawler, raptor:crawler, rider:crawler, scorpion:crawler, tiger:crawler, wolf:crawler,
  bat:soaring, crow:soaring, dragon:soaring, hydra:soaring, mermaid:soaring, moth:soaring,
  phoenix:soaring, serpent:soaring, worm:soaring, wyrm:soaring,
  brain:apparition, egg:apparition, eye:apparition, fluff:apparition, hands:apparition,
  heart:apparition, maw:apparition, orb:apparition, plant:apparition, puff:apparition,
  slime:apparition, squid:apparition, twins:apparition, watcher:apparition,
  boomerang:object, candles:object, castle:object, chest:object, clock:object, crystal:object,
  cube:object, gate:object, idol:object, mask:object, mirror:object, saw:object, shears:object,
  ship:object, theatre:object, torus:object, wall:object
};

export const abyssBuilders = Object.fromEntries(abyssGroups.map(([group]) => [
  group, tools => {
    const [,form,hat,detail]=tools.anatomy.split('-');
    const block=(n,c,v,size,a=0)=>tools.box(n,'body',v,size,[0,0,a],c);
    const p={...tools,form,hat,detail,block};
    figures[form](p);
    details(p);
  }
]));
