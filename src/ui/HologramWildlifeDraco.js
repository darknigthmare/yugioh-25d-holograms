import { dracoGroups } from './HologramWildlifeDracoProfiles.js';

// Closed lofts carry the scales from the belly to the dorsal ridge. The flight
// surfaces use the same joint prefixes as the duel wing animation.
const sides = [-1, 1];
const { cos, sin, PI } = Math;
const horn = '#ffe2a7', dusk = '#1a1938', bone = '#fff6dc', steel = '#b3cbde', gold = '#eca946';
const spectrum = ['#ee3955', '#f17b2b', '#eac83f', '#36d786', '#23a8ee', '#5254d3', '#ad56de'];

function head(p, neck, scale, label = '', tint = p.body) {
  const { crest, accent, form, oval, curve, lean, jaw, plume } = p;
  const [x,y,z] = neck;
  const compact = !!label;
  const round = ['cub','balloon','bit','squad','lynx'].includes(form);
  const metal = ['engine','drill','armor','rocket','salvage','lance','citadel'].includes(form);
  const ghost = ['skull','specter','plague'].includes(form);
  const snout = round ? .278 : metal ? .536 : .485;
  const spot = (a,b,c) => [x+a*scale, y+b*scale, z+c*scale];
  const inset = (key, color, at, size, light) => oval(label+key, color, spot(...at),
    size.map(n => n*scale), 0, light ? 'eye' : 'body');
  const arc = (key, color, points, tip = color) => curve(label+key,color,
    points.map(([a,b,c,r]) => [...spot(a,b,c),scale*r]), tip,[1,0,0],6);
  const shade = ghost ? '#dbccbc' : tint;
  const skull = round ? .405 : .325;
  oval(label+'cranium',shade,neck,[skull*scale,(round ? .355:.258)*scale,.297*scale],compact ? 0 : 1);
  const muzzle = [[0,.045,.066,.237,.153],[0,-.042,.24,.222,.145],
    [0,-.053,snout,.197,.107],[0,-.04,snout+.066,.121,.066]];
  p.sculpt(label+'muzzle', muzzle.map(([a,b,c,r,q])=>[...spot(a,b,c),r*scale,q*scale]),
    shade,{tip:metal?steel:shade,steps:5,radial:8});
  const gap = round ? .024 : jaw;
  const chin = compact ? label+'mandible-' : 'jaw-';
  arc(chin+'lower',ghost ? bone : accent,[[0,-.16,.038,.123],[0,-.146-gap,.27,.115],[0,-.143-gap,snout,.071]]);
  inset(chin+'tongue','#b63852',[0,-.109-gap,snout-.076],[.116,.041,.117]);
  if (form==='falcon') {
    arc('hooked-beak',gold,[[0,.074,.194,.144],[0,.016,.484,.122],[0,-.071,.609,.061],[0,-.203,.58,.009]],horn);
    for(const s of sides) arc('cheek-plume'+s,shade,[[s*.144,.051,.16,.067],
      [s*.286,-.129,.08,.094],[s*.332,-.316,-.076,.012]],gold);
  }
  if (form==='jewel') {
    for(const s of sides) arc('orbital-crystal'+s,accent,[[s*.27,.063,-.048,.033],
      [s*.403,.137,-.01,.104],[s*.577,.273,.056,.008]],bone);
  }
  for(const s of sides) {
    const u = s*(round ? .216 : .176), iris = form === 'jewel' && s<0 ? '#ff642d' : accent;
    const w = round ? .119 : .086;
    inset('socket'+s,dusk,[u,.035,.209],[w*1.23,w*1.14,.071]);
    inset('iris'+s,iris,[u,.04,.247],[w,w,.055],true);
    inset('pupil'+s,dusk,[u,.039,.294],[.031,w*.91,.021]);
    if (!compact) {
      inset('glint'+s,bone,[u-.017,.076,.315],[.019,.019,.012],true);
      inset('nostril'+s,dusk,[s*.092,.027,snout+.029],[.034,.018,.028]);
      arc('brow'+s,metal ? steel : shade,[[s*.062,.088,.27,.024],[u,.15,.23,.054],[s*skull,.195,.089,.018]],accent);
      if(!round) for(let i=0;i<2;i++) arc('fang'+s+i,bone,[[s*(.134-i*.02),-.09,snout-.12*i,.033],
        [s*(.128-i*.02),-.196+i*.042,snout-.12*i,.008]]);
      for(let i=0;i<(form==='coil'?2:1);i++) arc('whisker'+s+i,accent,[
        [s*.201,-.084,.106,.061],[s*.427,-.147-i*.081,.02,.047],
        [s*(form==='coil' ? .782:.513),-.196-i*.155,form==='coil' ? .29:-.179,.011]],horn);
    }
    const front = [s*.189,.108,-.044,.093];
    const reach = .475 + .18*lean;
    if (crest==='ram' || crest==='bone') {
      arc('curl'+s,horn,[front,[s*.398,.248,-.18,.098],[s*.539,.14,-.012,.076],
        [s*.466,-.048,.166,.049],[s*.348,.051,.176,.012]],crest==='ram'?dusk:bone);
    } else if (['fin','petals','ears','blaze'].includes(crest)) {
      const count = compact || crest==='ears' ? 1 : 3;
      for(let i=0;i<count;i++) plume(label+'crest'+s+i, spot(s*.18,.02,-.121),spot(s*.333,.22-i*.139,-.164),
        spot(s*(.382+i*.081),reach-i*.228,-.285),scale*(crest==='ears' ? .162:.103),shade,accent);
    } else {
      const length = ['spear','blade','helm'].includes(crest) ? .684 : .363;
      arc('horn'+s,metal?steel:accent,[front,[s*.294,.25,-.246,.072],
        [s*(crest==='antenna' ? .56:.329),reach,-length,.012]],horn);
      if(crest==='antler' || crest==='trident') arc('prong'+s,horn,[[s*.26,.21,-.199,.05],
        [s*.376,.29,-.122,.038],[s*.507,.344,-.161,.01]]);
    }
  }
  if(['tiara','sun','helm','spire','spear','trident','crest'].includes(crest)) {
    const h=crest==='spire' ? .73:crest==='spear' ? .62:.44;
    arc('spine',gold,[[0,.125,.11,.091],[0,.245,.23,.063],[0,h,crest==='spear' ? .628:-.135,.011]],accent);
    inset('diadem',accent,[0,.17,.21],[.063,.082,.048],true);
  }
}

function wings(p) {
  const {form,wing,body,accent,curve,plume,tilt,span,power} = p;
  const ray = ['feather','fin','petal','fan','frill'].includes(wing);
  const angular = wing==='prism'||wing==='jet';
  const clipped = wing==='frill' || form==='cub' || form==='bit';
  const top = clipped ? 2.43+tilt*.53 : 3.34+tilt;
  const lower = form==='raven' ? .43 : 1.02+.51*tilt;
  const count = form==='rainbow' ? 7 : ray ? 5 + (power> .54 ? 1 : 0) : 4;
  for(const s of sides) {
    const name='wing-'+s+'-';
    const root=[s*.267,1.843,-.156];
    const elbow=[s*.71,top-.526,-.451];
    const wrist=[s*span,top,-.69];
    const color=wing==='prism'?steel:body;
    curve(name+'spar',color,[[...root,.149],[...elbow,.097],[...wrist,.041]],
      accent,[0,0,1]);
    if(!ray) curve(name+'claw',horn,[[...wrist,.058],[s*(span-.085),top+.143,-.656,.043],
      [s*(span-.248),top+.119,-.563,.011]],bone);
    for(let i=0;i<count;i++){
      const v=i/(count-1), a=PI*.5*v;
      const start=[s*(.39+v*.426),1.827+(top-2.17)*v,-.251-.243*v];
      const end=[s*(.461+(span-.407)*sin(a)),lower+(top-lower-.257)*v*v,
        -.469-.38*cos(a)+.097*sin(PI*v)];
      const mid=[(end[0]+start[0])*.5+s*.138,(end[1]+start[1])*.5+.136,-.411-v*.219];
      const tint=form==='rainbow'?spectrum[i]:i%2 ? body : color;
      if(ray) {
        plume(name+'pinion'+i,start,mid,end,wing==='fin' ? .105:.177,tint,
          wing==='feather'?bone:accent);
        if(!clipped) plume(name+'covert'+i,start,[mid[0],mid[1]+.11,mid[2]+.101],
          [mid[0]+s*.118,mid[1]-.142,mid[2]+.121],.103,body,accent);
      } else if(angular) {
        const x=.49+i*.177, y=top-.36-(.46-i*.113);
        const tipY=wing==='jet'?lower-.167+i*.347:y+.419+i*.112;
        const tipX=wing==='jet'?end[0]:s*(span-.16+i*.069);
        curve(name+'foil'+i,tint,[[...start,.092,.042],[s*x,y-.31,.135,.092],
          [tipX,tipY,-.887,.011,.024]],accent,[1,0,0],5);
        if(wing==='jet') p.oval(name+'engine'+i,accent,[s*x,y-.306,-.434],[.075,.105,.058],0,'eye');
      } else {
        const x=span-.147*i;
        const y=top-.449-i*.397;
        const tip=[s*(x+.116),y-.287,-.667];
        p.plate(name+'sail'+i,i%2?body:accent,[0,0,-.749-i*.026],
          [[.33,1.77],[.523,top-.676],[x, y+.424],[x+.116,y-.287],[x-.134,y+.007],[.615,1.628]],s,.051);
        curve(name+'finger'+i,body,[[...elbow,.058],[s*x,y+.029,-.581,.052],[...tip,.021]],horn,[0,0,1],6);
        if(wing==='hook') curve(name+'spur'+i,horn,[[...tip,.044],
          [tip[0]-.043*s,tip[1]-.139,-.734,.033],[tip[0]-.153*s,tip[1]-.189,-.782,.009]]);
      }
    }
  }
}

function limbs(p, ankle, fore = false) {
  const {body,accent,curve,oval,pose,form,stance} = p;
  const clad = ['armor','engine','knight','salvage','citadel','drill','bulwark'].includes(form);
  for(const s of sides) {
    const id=(fore?'arm':'leg')+s;
    const x=fore ? .613:stance;
    const y=ankle+(fore?pose*s:0);
    const z=fore ? .739+s*pose*.61:s*.144;
    const origin = fore?[s*.321,1.883,.066]:[s*.201,1.254,-.08];
    const elbow = [s*(x+.061),fore?1.598:.72,fore ? .081:-.043];
    const palm=[x*s,y,z];
    curve(id,body,[[...origin,fore ? .173:.251],[...elbow,fore ? .121:.185],[...palm,fore ? .092:.148]],accent);
    oval(id+'knuckle',body,palm,fore?[.127,.107,.114]:[.196,.162,.21],0);
    if(clad) p.plate(id+'brace',steel,[elbow[0],elbow[1],elbow[2]+.127],
      [[0,.263],[.141,.111],[.106,-.152],[0,-.23],[-.146,-.069],[-.137,.152]],s);
    for(let i=-1;i<=1;i++){
      const v=x+i*.083;
      curve(id+'claw'+i,clad?steel:horn,[[v*s,y,z+.036,.057],
        [(v+i*.026)*s,y+.015,z+.175,.041],[(v+i*.053)*s,y-.106,z+.243,.011]],bone,[1,0,0],5);
    }
  }
}

function tail(p) {
  const {curve,body,accent,curl,form,lean} = p;
  const s=lean<0?-1:1;
  const x=s*(.984+.308*curl);
  const end=[x,.965+curl*.824,-.715];
  curve('tail',body,[[0,1.17,-.142,.31],[-s*.183,.66,-.543,.221],
    [s*.382,.323,-.99,.165],[x,.523,-.981,.115],[...end,.05],
    [x-s*.249,end[1]+.284,-.425,.01]],accent,[0,0,1],10);
  if(form==='scorpion')curve('stinger',dusk,[[...end,.145],[x-s*.175,end[1]+.26,-.451,.11],
    [x-s*.267,end[1]+.057,-.274,.009]],accent);
  if(form==='chain')for(let i=0;i<6;i++)
    p.ring('chain'+i,'accent',[x,.576+i*.127,-.798],.098,[0,i%2*PI/2,0],.017,steel);
  if(form==='tusk'||form==='spiny'||form==='carapace'||form==='plague')for(let i=0;i<6;i++){
    const t=i/6;
    curve('tail-thorn'+i,body,[[s*(.179+t*.934),.371,-.976,.087],[s*(.28+t*.988),.619,-1.23,.015]],horn);
  }
}

function pennants(p) {
  const {body,accent,form,curve,oval,power,span,lean} = p;
  if(['halo','solar','sigil','vortex','comet','moon','crescent','mirror','harp'].includes(form)) {
    const r=.741+.44*power;
    p.ring('aureole','accent',[0,2.45,-.953],r,[0,0,lean],.048,form==='solar'?gold:accent);
    const n=form==='solar'?12:form==='crescent'?4:7;
    for(let i=0;i<n;i++){
      const t=i*PI*2/(form==='crescent'?8:n)+lean;
      const a=sin(t), b=cos(t);
      const l=r+(form==='solar' ? .296:.147);
      curve('satellite'+i,accent,[[a*r,2.45+b*r,-.953,.048],[a*l,2.45+b*l,-.967,.012]],bone,[0,0,1],5);
    }
  }
  if(['rose','reef','magma','glacier','crystal','gemhide','plague','spiny','salvage','venom'].includes(form)){
    for(let i=0;i<9;i++){
      const a=i*PI*2/9, x=sin(a), y=cos(a);
      const length=form==='rose' ? .762:.869+.164*(i%2);
      const tint=form==='magma'?'#ff542b':body;
      if(['rose','reef'].includes(form)) p.plume('petal'+i,[0,1.782,.084],[x*.456,1.81+y*.46,.196],
        [x*length,1.788+y*length,.371],.183,accent,tint);
      else if(['gemhide','plague','venom'].includes(form)) oval('stud'+i,accent,[x*.364,1.686+y*.48,.299],
        [.072,.082,.062],0,'eye');
      else curve('thorn'+i,tint,[[x*.213,1.772+y*.216,-.147,.106],[x*.513,1.797+y*.47,-.274,.126],
        [x*length,1.853+y*length,-.468,.014]],accent,[0,0,1],5);
    }
  }
  if(['bulwark','stone','citadel','armor','rocket','engine','drill','salvage','lance','carapace','knight'].includes(form)) {
    for(const s of sides){
      const x=.415*s, h=1.947+.146*lean*s;
      p.plate('pauldron'+s,form==='stone'?body:steel,[x,h,.11],
        [[-.184,.138],[.088,.378],[.387,.172],[.492,-.215],[.069,-.101],[-.177,-.234]],s,.117);
      p.plate('inlay'+s,accent,[x,h,.233],[[.024,.246],[.317,.126],[.394,-.107],[.08,.042]],s,.024,'eye');
      if(form==='engine'||form==='rocket'){
        curve('jet'+s,dusk,[[s*.379,h+.141,-.643,.112],[s*.595,h+.32,-.18,.146],[s*.723,h+.069,.412,.128]],steel);
        p.ring('jet-mouth'+s,'accent',[s*.723,h+.069,.422],.134,[0,0,0],.026,accent);
        oval('jet-cell'+s,accent,[s*.723,h+.069,.441],[.076,.073,.032],0,'eye');
      } else if(form==='citadel'){
        p.box('tower'+s,'body',[.72*s,2.351,-.579],[.345,1.503,.293],undefined,body);
        for(let i=-1;i<=1;i++)p.box('battlement'+s+i,'accent',[.72*s+.119*i,3.14,-.579],[.073,.164,.284],undefined,gold);
      }
    }
  }
  if(form==='drill')for(let i=0;i<5;i++)
    p.ring('spiral'+i,'accent',[.643,1.543,.77+i*.086],.177-.027*i,[0,0,0],.028,steel);
  if(form==='harp')for(let i=0;i<7;i++)
    curve('string'+i,gold,[[.762+i*.085,1.312+i*.087,.132,.013],[.757+i*.085,2.134+i*.121,.198,.013]]);
  if(form==='lance' || form==='knight'|| form==='rider'){
    const h=form==='rider'?2.56:1.425;
    curve('sword-haft',dusk,[[.52,h-.583,.663,.043],[.827,h+.708,.732,.046]],gold);
    curve('sword-tip',steel,[[.791,h+.548,.732,.047],[.864,h+.769,.736,.113],[1.007,h+1.337,.759,.011]],accent,[1,0,0],5);
    p.box('sword-flange','accent',[.821,h+.619,.74],[.454,.048,.106],[0,0,-.21],gold);
  }
  if(form==='mantle'||form==='devil'||form==='specter'||form==='magma'||form==='sky'||form==='sprite'){
    for(const s of sides)for(let i=0;i<3;i++){
      const x=s*(span-.089*i);
      curve('ribbon'+s+i,body,[[s*.191,1.985,-.236,.102],[s*(.505+.107*i),1.631,-.479,.161],
        [x,.763+.123*i,-.306,.102],[x*.914,.262+.241*i,.28,.016]],accent,[0,0,1],6,
      form==='specter'||form==='sprite'?'glow':'body');
    }
  }
}

// A separate over-the-shoulder figure for mounts and several smaller portraits
// for flocks. Breastplates and collars sit on top of the limb roots.
function attendant(p, mounted) {
  const {body,accent,form,curve,oval,lean,pose} = p;
  const h=mounted?2.899+lean*.205:2.718+lean*.285;
  const z=mounted?-.395:.115;
  const scale=mounted ? .74:1;
  const skin=form==='herald'?'#e9bd9c':form==='maid'?'#edc5ac':steel;
  curve('rider-coat',body,[[0,h-1.04,z,.344],[0,h-.61,z,.186],[0,h-.274,z,.304],[0,h-.16,z,.083]],accent);
  oval('rider-mask',skin,[0,h,z],[.235*scale,.286*scale,.228*scale]);
  for(const s of sides) {
    const h2=h+pose*s-.676;
    oval('rider-eye'+s,dusk,[.091*s*scale,h+.027,z+.202*scale],[.034,.058,.018],0);
    oval('rider-glint'+s,bone,[.091*s*scale,h+.049,z+.219*scale],[.016,.015,.01],0,'eye');
    curve('rider-arm'+s,body,[[s*.205,h-.32,z,.124],[s*.386,h2,z+.088,.105],[s*.448,h2+.144,z+.51,.071]],gold);
    oval('rider-bracer'+s,steel,[s*.448,h2+.144,z+.51],[.117,.115,.119],0);
    if(mounted)curve('reins'+s,gold,[[s*.448,h2+.144,z+.51,.017],[s*.493,h2-.185,.515,.018],
      [s*.24,2.101,.836,.019]]);
    else curve('braid'+s,dusk,[[s*.185,h+.089,.031,.136],[s*.275,h-.347,-.168,.129],
      [s*.446,h-.61,-.362,.077],[s*.57,h-.861,-.276,.014]],accent);
    if(form==='maid')p.plume('bonnet'+s,[s*.052,h+.108,z],[s*.197,h+.265,z-.029],[s*.34,h+.346,z-.079],.127,bone,accent);
    else p.plume('crest-plume'+s,[s*.128,h+.119,z-.032],[s*.321,h+.34,z-.125],[s*.368,h+.627,z-.381],.091,accent,gold);
  }
  oval('rider-cap',body,[0,h+.16,z-.063],[.268*scale,.172*scale,.263*scale]);
  if(!mounted) {
    const w=.522+Math.abs(lean)*.21;
    curve('tabard',form==='maid'?bone:body,[[0,1.872,.185,.207,.163],[0,1.238,.256,w*.707,.177],
      [0,.669,.362,w,.286]],accent);
    for(const s of sides)curve('border'+s,gold,[[s*.154,1.84,.237,.027],[s*w*.671,1.221,.34,.032],[s*w,.677,.455,.023]]);
  }
}

function relic(p) {
  const {form,oval,accent,body,lean,tilt,pose} = p;
  const size=.61+.132*lean;
  const egg=form==='egg'||form==='balloon';
  oval('nucleus',body,[0,1.521,0],[size,egg ? .937:size,size],2);
  for(let i=0;i<3;i++){
    const a=i*PI/3+pose;
    p.ring('orbit'+i,'accent',[0,1.524,0],size+.261+.128*i,[a,lean+i,tilt],.034,i===2?accent:gold);
    for(const s of sides)p.plume('chip'+i+s,[s*.13,.873+i*.73,.072],[s*.605,1.175+i*.721,.052],
      [s*(.988+.255*tilt),1.306+i*.744,-.27],.132,body,accent);
  }
  if(form!=='seal')head(p,[0,1.847,size*.836],.953+pose);
  else p.ring('inscription','eye',[0,1.521,size],.291,[0,0,lean],.047,accent);
}

function sculpt(p) {
  const {form,body,accent,lean,pose,tilt,stance,power,curve,oval} = p;
  if(['seal','egg','balloon'].includes(form))return relic(p);
  const young=['cub','bit','squad'].includes(form);
  const heads = ({double:2,triple:3,five:5,hydra:4,squad:3})[form]||1;
  const coil=['coil','leviathan','reef','specter'].includes(form);
  const low=['rider','stalker','cave','lynx','carapace','raptor','scorpion'].includes(form);
  const person=form==='maid'||form==='herald';
  const h=low?1.97+tilt*.373:young?2.15+.38*tilt:2.492+.49*tilt;
  if(coil) {
    p.sculpt('body-coils',[[-1.194,.52,.135,.019],[-.658,.238,.606,.167],[.626,.497,.773,.267],
      [.918,.716,-.195,.314],[-.098,1.071,-.522,.345],[-.76,1.365,.08,.28],
      [lean*.14,1.995,.236,.241],[lean*.283,h,.495,.173]],body,
      {steps:36,radial:12,tip:accent,ventral:horn,ventralAxis:[0,0,1]});
    for(let i=0;i<6;i++)p.plume('fin'+i,[-.545,1.327,-.061],[i*.118-.543,1.712,-.209],
      [i*.117-.73,1.939+i*.082,-.482],.089,body,accent);
  } else {
    const width=young ? .373:.37+power*.16;
    p.sculpt('breast',[[0,.814,-.236,.142],[0,1.182,-.128,width,.396],[0,1.632,.038,width*1.083,.413],
      [0,1.928,.028,width*.89,.326],[0,2.113,.075,.192]],body,
    {steps:14,radial:12,ventral:accent,ventralAxis:[0,0,1]});
    tail(p);
    for(let i=0;i<5;i++){
      const y=1.049+i*.165, z=.256+.128*sin(i*.574);
      const w=width*(.463+.071*i);
      p.plate('sternum'+i,i===4?accent:i%2?horn:gold,[0,y,z],
        [[-w,.118],[0,.057],[w,.118],[w*.71,.003],[0,-.114],[-w*.71,.003]],1,.063);
    }
    limbs(p,.268);
    if(!person && !young && heads<=3)limbs(p,low ? .452:1.24+.306*tilt,true);
  }
  if(person || form==='rider')attendant(p,!person);
  if(!person) {
    for(let i=0;i<heads;i++){
      const turn=heads===1?0:2*i/(heads-1)-1;
      const spread=heads===2 ? .474:heads===3 ? .789:1.045;
      const x=spread*turn+lean*(heads===1 ? .281:.129);
      const y=h-.476*Math.abs(turn)+(i%2===1 ? .304:0);
      const z=low ? .693:.484-.135*Math.abs(turn);
      const scale=heads>=4 ? .558:heads>1 ? .758:young?1.279:1+.125*power;
      const tint=form==='five'?spectrum[i]:body;
      if(!coil)curve('neck'+i,tint,[[0,1.751,0,.219],[x*.52,1.96,.121,.191],
        [x*.975,y-.158,z-.21,.188*scale],[x,y,z,.185*scale]],tint);
      head(p,[x,y,z],scale,heads>1?'head'+i+'-':'',tint);
    }
  }
  wings(p);
  pennants(p);
}

export const dracoBuilders = Object.fromEntries(dracoGroups.map(([group]) => [group, tools => {
  const [,form,crest,wing,level,attack,study] = tools.anatomy.split('-');
  // Independent drawing parameters within a family: successive studies open
  // the wings, change the direction of the spine and move the forefeet.
  const angle = Number(study)*2.3999632297;
  const lean = .64*sin(angle+.46);
  const power = Math.min(1,Number(attack)/4000);
  const tilt = .27*cos(angle)+.26+.026*Number(level);
  const pose = .236*sin(angle+2);
  const span = 1.126+.18*power+.086*cos(angle-.8);
  sculpt({...tools,form,crest,wing,lean,pose,power,span,tilt,
    curl:.48+.42*cos(angle+.185),stance:.314+.18*power+.093*sin(angle),jaw:.049+.077*power+.028*sin(angle)});
}]));
