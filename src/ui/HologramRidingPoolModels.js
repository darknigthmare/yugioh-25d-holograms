import {roadWarrior as road} from './HologramRidingPriorityModels.js';
import * as THREE from 'three';
import {nitroWarrior,turboWarrior} from './HologramRidingPoolMachines.js';
import {debrisDragon,ironChainDragon,shieldWing,exploderDragonwing,dreadDragon,viceDragon} from './HologramRidingPoolDragons.js';

// Only the visible motifs of the archived card crops are authored here.
// shortcut: hidden surfaces are interpreted from a single illustration, not certified turnarounds.
const rows=[
 ['2322421','road-warrior','warrior','#eee7bf','#bba145','#c72d28','impact',['swept-ivory-pauldrons','gold-ribbed-cuirass','five-finger-hand']],
 ['4906301','necro-gardna','warrior','#575b65','#9b4134','#b62531','blade',['white-hair','horned-red-pauldrons','crescent-tail']],
 ['9365703','speed-warrior','warrior','#c5c9b8','#e7d989','#657aa1','impact',['long-swept-helmet','raised-fist','shin-blade']],
 ['13708425','flare-resonator','fiend','#40364f','#d54551','#d52da5','impact',['bent-two-prong-hat','flame-tabard','red-mallet']],
 ['14943837','debris-dragon','dragon','#cfdfdf','#194e55','#c52b22','dragon-burst',['long-spear-snout','orange-shoulder-orbs','dark-ribbed-wings']],
 ['18013090','nitro-warrior','warrior','#43846e','#36333e','#e25131','impact',['huge-tan-horns','paired-exhausts','long-green-thigh-shields']],
 ['19665973','battle-fader','fiend','#37313c','#bf8e49','#c72739','impact',['pendulum','bell-arm','small-bat-wings']],
 ['19974580','iron-chain-dragon','dragon','#3d5d69','#b9ac7e','#c93e28','dragon-burst',['chained-torso','coiled-tail','pale-sail-wings']],
 ['20932152','quickdraw-synchron','machine','#357898','#ad633e','#2f87a7','impact',['cowboy-hat-feather','handgun','red-poncho']],
 ['22754505','small-piece-golem','rock','#9a6849','#b78055','#7fc0e2','impact',['stacked-rock-body','black-face-opening','raised-block-fist']],
 ['23571046','quillbolt-hedgehog','machine','#ce8e20','#66777b','#239963','impact',['steel-bolt-quills','buck-teeth','whiskers']],
 ['28859794','shield-wing','avian','#278d82','#c4d9d4','#c72d4b','impact',['enormous-pale-wings','long-pointed-beak','four-taloned-limbs']],
 ['36472900','sonic-chick','avian','#ed97af','#d6313b','#1c241f','impact',['pink-feather-head','red-shoes','green-collar']],
 ['40225398','twin-sword-marauder','warrior','#35384c','#847b4d','#a0b7ad','blade',['two-broad-swords','tall-olive-helmet','pink-belt-tassels']],
 ['40529384','exploder-dragonwing','dragon','#413c4e','#db673f','#b92d43','dragon-flame',['orange-neck-spines','cloud-shaped-back','red-bat-wings']],
 ['46195773','turbo-warrior','warrior','#b33d3c','#bdc8c0','#e9d39a','impact',['red-turbine-shoulders','huge-silver-blade-cuffs','narrow-black-waist']],
 ['51925772','dread-dragon','dragon','#8b5636','#e6dec4','#cf342a','dragon-flame',['purple-fan-cap','cream-belly','curled-tail']],
 ['54343893','vice-dragon','dragon','#69607f','#e3d3a3','#e5c439','dragon-flame',['open-toothed-mouth','green-bat-wings','ivory-claws']],
 ['58843503','medium-piece-golem','rock','#8d8161','#b2aa87','#e92c33','impact',['angular-boulder-shoulders','red-eye-face','segmented-stone-fingers']],
 ['92676637','tuningware','machine','#e3bd57','#484754','#38c08e','impact',['frying-pan-hat-handle','yellow-scarf','tiny-rope-arms']],
 ['94664694','mad-archfiend','fiend','#ccb58c','#ad2c45','#dc7a29','impact',['magenta-spiked-hair','skull-torso','striped-baggy-trousers']],
 ['97021916','dark-resonator','fiend','#3f3e4c','#b24050','#c52c53','impact',['red-ruff','scalloped-gold-hat','gold-tuning-fork']]
];
const winged=new Set(['14943837','19974580','28859794','40529384','51925772','54343893']);
export const RIDING_POOL_MODEL_PROFILES=Object.freeze(Object.fromEntries(rows.map(([code,id,family,body,accent,eye,attack,sourceFeatures])=>[code,Object.freeze({
 id,family,anatomy:'riding-'+id,body,accent,eye,attack,referenceArt:'/cards/cropped/'+code+'.jpg',
 bodyMetalness:['machine','warrior'].includes(family)?.38:.045,bodyRoughness:family==='rock'?.9:.57,
 accentMetalness:['machine','warrior'].includes(family)?.55:.1,accentRoughness:.44,darkMetalness:.06,
 sourceFeatures:Object.freeze(sourceFeatures),referenceLimit:'single-front-illustration; hidden surfaces interpreted',
 ...(winged.has(code)?{flight:Object.freeze({root:.27,shoulder:2.2,hingeY:2.8,hingeZ:.45,stroke:.16,rise:-1})}:{}),
 ...(code==='19665973'?{bodyMetalness:.3}:{}),
})])));

const sides=[-1,1],{PI,sin,cos}=Math;
function extras(t){
 const {part,path,oval,plate}=t;
 const box=(n,m,c,p,s,r=[0,0,0])=>part(n,new THREE.BoxGeometry(1,1,1),m,p,s,r,c);
 const stone=(n,c,p,s,r=[0,0,0])=>part(n,new THREE.DodecahedronGeometry(1,0),'body',p,s,r,c);
 const spike=(n,c,a,b,r=.075,m='accent')=>path(n,m,c,[[...a,r],[a[0]*.4+b[0]*.6,a[1]*.4+b[1]*.6,a[2]*.4+b[2]*.6,r*.57],[...b,.003]],9);
 function fingers(n,c,p,spread=.08,length=.25){
  oval(n+'-palm','body',c,p,[.16,.19,.09]);
  for(let i=0;i<4;i++)path(n+'-finger-'+i,'body',c,[[p[0]+(i-1.5)*spread,p[1]-.02,p[2]+.025,.035],[p[0]+(i-1.5)*spread*1.15,p[1]-length*.65,p[2]+.12,.036],[p[0]+(i-1.5)*spread,p[1]-length,p[2]+.09,.025]],8);
  path(n+'-thumb','body',c,[[p[0]-.13,p[1]+.03,p[2],.06],[p[0]-.24,p[1]-.07,p[2]+.1,.04]],8);
 }
 function teeth(n,a,count,width=.32,up=false){for(let i=0;i<count;i++)spike(n+'-'+i,'#e4d8b7',[a[0]+(i/(count-1)-.5)*width,a[1],a[2]],[a[0]+(i/(count-1)-.5)*width,a[1]+(up?.09:-.09),a[2]+.035],.026);}
 function eye(n,p,c,r=.06){oval(n+'-socket','dark','#151f24',p,[r*1.35,r*1.16,.037]);oval(n,'eye',c,[p[0],p[1],p[2]+.034],[r,r*.83,.018]);}
 function batWing(n,s,color,root,tip,lower,steps=4){
  const design=n.startsWith('debris')?{bone:'#cadbdc',bulge:.25,scallop:.22}
   :n.startsWith('iron-chain')?{bone:'#7e9799',bulge:.1,scallop:.16}
   :n.startsWith('shield')?{bone:'#328e87',bulge:.34,scallop:.23}
   :n.startsWith('exploder')?{bone:'#443c4d',bulge:.02,scallop:.3}
   :n.startsWith('dread')?{bone:'#a6794c',bulge:.03,scallop:.16}
   :{bone:'#655b7a',bulge:.22,scallop:.26};
  const upper=q=>root[1]+(tip[1]-root[1])*sin(q*PI/2)+design.bulge*sin(q*PI);
  const edge=q=>root[1]+(lower-root[1])*q+design.scallop*sin(q*PI*steps)**2;
  const xyz=(q,y)=>[root[0]+(tip[0]-root[0])*q,y,root[2]+(tip[2]-root[2])*q];
  path('wing-'+s+'-'+n+'-leading-bone','body',design.bone,Array.from({length:13},(_,i)=>[...xyz(i/12,upper(i/12)),.075-.059*i/12]),10);
  const knuckle=xyz(.63,upper(.63));
  for(let i=0;i<steps;i++){
   const u0=i/steps,u1=(i+1)/steps;
   const p=(u,v)=>{const q=.012+.988*(u0+(u1-u0)*u),top=upper(q);return [root[0]+(tip[0]-root[0])*q,top+(edge(q)-top)*v,root[2]+(tip[2]-root[2])*q+sin(q*PI)*.14*sin(v*PI),.8+.16*(1-v)];};
   t.surface('wing-'+s+'-'+n+'-membrane-'+i,'accent',color,10,6,p);
   const q=.012+.988*u1,a=xyz(q,edge(q));
   path('wing-'+s+'-'+n+'-finger-'+i,'body',design.bone,[[...knuckle,.038],[(knuckle[0]+a[0])*.5,(knuckle[1]+a[1])*.5,root[2]+.08,.032],[...a,.009]],8);
  }
 }
 return {...t,box,stone,spike,fingers,teeth,eye,batWing};
}


function necro(t){
 const {oval,path,plate,box,spike,fingers,eye}=t,gray='#63646b',red='#8b382d',black='#282b33';
 path('necro-black-torso','dark',black,[[0,1.15,0,.25,.22],[0,2.15,0,.35,.23],[0,2.53,0,.42,.27]],14);
 for(let i=0;i<4;i++)box('necro-steel-abdomen-band-'+i,'body',gray,[0,1.55+i*.22,.255],[.52,.07,.07]);
 for(const s of sides){
  plate('necro-horned-red-pauldrons-'+s,'accent',red,[[0,-.1],[s*.14,.41],[s*.63,.58],[s*.72,-.06],[s*.25,.07]],[s*.25,2.52,0],undefined,.17);
  for(let i=0;i<2;i++)spike('necro-ivory-shoulder-horn-'+s+'-'+i,'#d7dbc7',[s*(.53+i*.18),2.88,-.03],[s*(.65+i*.2),3.42-i*.16,-.02],.1);
  const el=s<0?[-.64,1.84,.23]:[.91,2.22,.17],hand=s<0?[-.48,1.36,.41]:[1.3,2.31,.23];
  path('necro-armored-gray-arm-'+s,'body',gray,[[s*.47,2.47,0,.17],[...el,.19],[...hand,.13]]);
  for(let i=0;i<3;i++)box('necro-gauntlet-band-'+s+'-'+i,'dark',black,[el[0]+(hand[0]-el[0])*i/3,el[1]+(hand[1]-el[1])*i/3,el[2]+.14],[.3,.04,.05],[0,0,s*.3]);
  fingers('necro-open-armored-hand-'+s,gray,hand,.056,.22);
  const knee=[s*.5,.86,.12],foot=[s*.53,.15,.31];path('necro-wide-black-trouser-'+s,'dark',black,[[s*.24,1.3,0,.27],[...knee,.25]]);
  path('necro-segmented-shin-'+s,'body',gray,[[...knee,.2],[...foot,.1]]);
  oval('necro-pointed-steel-boot-'+s,'body',gray,[foot[0],.12,.4],[.16,.12,.32]);
 }
 oval('necro-hidden-head','dark',black,[0,2.87,.05],[.24,.32,.2]);
 for(let i=0;i<10;i++){const x=(i-4.5)*.043;spike('necro-white-hair-'+i,'#e0e0cb',[x,3.14,.12],[x-.12+sin(i)*.07,2.84-(i%3)*.06,.37],.075);}
 path('necro-long-white-hair-fall','accent','#dddcca',[[-.18,3.02,-.1,.16],[-.48,2.65,-.15,.22],[-.63,2.17,-.12,.17],[-.4,1.82,-.06,.008]],12);
 path('necro-tail-stalk','dark',black,[[0,1.3,-.17,.09],[.04,.81,-.25,.08],[.36,.62,-.23,.06]]);
 plate('necro-crescent-tail','accent','#d0d5c7',[[0,0],[.28,.11],[.43,.04],[.48,-.11],[.38,-.24],[.15,-.31],[.29,-.15],[.31,-.02]],[.28,.62,-.22]);
}

function speed(t){
 const {oval,path,plate,ring,box,eye}=t,ivory='#c4c8b7',dark='#363e40',gold='#c7b663';
 path('speed-lean-dark-core','dark',dark,[[0,1.14,0,.27,.25],[0,2.18,0,.34,.26],[0,2.59,0,.32,.24]],14);
 plate('speed-asymmetric-white-chest','body',ivory,[[-.42,.16],[-.26,.42],[.13,.31],[.43,.12],[.32,-.28],[-.22,-.26]],[0,2.33,.16],undefined,.19);
 oval('speed-mask-head','body',ivory,[-.12,2.96,.07],[.26,.31,.23]);
 plate('speed-long-swept-helmet','body',ivory,[[-.26,-.13],[-.34,.14],[-.22,.43],[.06,.53],[.68,.37],[.38,.26],[.17,.24],[.11,-.15]],[-.1,3.02,0],undefined,.22);
 path('speed-face-breathing-hose','accent',gold,[[-.32,2.95,.22,.04],[-.31,2.72,.35,.04],[-.06,2.61,.39,.04],[.22,2.77,.27,.04]],10);
 eye('speed-blue-visor',[-.2,3.02,.27],'#849bbb',.09);
 for(const s of sides){
  const el=s<0?[-.65,1.98,.16]:[.77,2.73,.18],f=s<0?[-.65,1.42,.35]:[1.05,2.62,.62];
  path('speed-black-upper-arm-'+s,'dark',dark,[[s*.36,2.45,.02,.17],[...el,.18]]);
  path('speed-white-forearm-'+s,'body',ivory,[[...el,.24,.19],[...f,.19,.17]]);
  oval('speed-raised-fist-'+s,'dark','#56666a',f,[.23,.23,.2]);for(let i=0;i<4;i++)oval('speed-fist-knuckle-'+s+'-'+i,'body',ivory,[f[0]+(i-1.5)*.085,f[1]+.08,f[2]+.16],[.056,.065,.044]);
  const knee=s<0?[-.52,.74,.28]:[.36,.81,-.09],foot=s<0?[-.7,.25,.63]:[.45,.16,.13];
  path('speed-running-leg-'+s,'dark',dark,[[s*.25,1.24,0,.23],[...knee,.2],[...foot,.1]]);
  plate('speed-curved-thigh-armor-'+s,'body',ivory,[[-.17,.24],[.21,.17],[.17,-.29],[-.1,-.38]],[(s*.25+knee[0])/2,1.01,.22],undefined,.21);
  path('speed-white-shin-armor-'+s,'body',ivory,[[...knee,.18,.16],[...foot,.13,.12]]);
  oval('speed-long-swept-shoe-'+s,'body',ivory,[foot[0],foot[1],foot[2]+.12],[.22,.13,.4]);
  plate('speed-shin-blade-'+s,'body',ivory,[[0,.25],[.22,.03],[.1,-.37],[-.14,-.4]], [foot[0]+s*.14,foot[1]+.25,foot[2]+.14],undefined,.07);
 }
}

function resonator(t,flare){
 const {oval,path,plate,ring,spike,eye}=t,p=flare?'flare':'dark-resonator',robe='#3c3b4e';
 t.stack(p+'-tattered-robed-body','body',robe,[[0,.35,0,.35,.2],[0,.92,0,.54,.27],[0,1.46,0,.43,.27],[0,1.77,0,.29,.2]],16);
 for(let i=0;i<9;i++)plate(p+'-torn-robe-hem-'+i,'body',robe,[[-.09,.15],[.1,.15],[.07,-.18],[0,-.08],[-.07,-.25]],[(i-4)*.1,.4,.12+(i%2)*.12],undefined,.035);
 if(!flare){
  for(let i=0;i<7;i++){const a=(i-3)*.38;oval('dark-resonator-scalloped-gold-hat-'+i,'accent','#b0aa6a',[sin(a)*.58,2.25+cos(a)*.23,-.07],[.28,.34,.08],[0,0,-a]);path('dark-resonator-hat-red-seam-'+i,'accent','#a64b50',[[sin(a)*.58-.15,2.33+cos(a)*.23,.02,.018],[sin(a)*.58,2.53+cos(a)*.23,.02,.018],[sin(a)*.58+.18,2.3+cos(a)*.23,.02,.018]],8);}
 }
 for(const s of sides)for(let i=0;i<6;i++)plate(p+'-red-ruff-'+s+'-'+i,'accent',flare?'#a32e72':'#a84050',[[0,0],[s*(.21+i*.015),.15-i*.04],[s*(.3+i*.017),-.08-i*.04],[.01,-.11]],[s*.21,1.99,.03+i*.006],undefined,.035);
 oval(p+'-gray-mask','body',flare?'#81977d':'#838887',[0,2.08,.14],[.31,.36,.21]);
 oval(p+'-black-smiling-face','dark','#151b22',[0,1.98,.325],[.25,.16,.025]);for(const s of sides)eye(p+'-pink-eye-'+s,[s*.14,2.1,.33],'#b52879',.061);
 plate(p+'-toothed-grin','accent','#ddd8b3',[[-.12,.01],[-.08,-.06],[-.04,-.01],[0,-.07],[.04,-.01],[.08,-.05],[.13,.02]],[0,1.94,.357],undefined,.012);
 for(const s of sides){path(p+'-bent-hat-prong-'+s,'body',flare?'#809e75':'#7f8581',[[s*.12,2.35,.04,.065],[s*.18,2.61,.02,.047],[s*.32,2.63,.02,.055],[s*.38,2.57,.02,.02]],9);oval(p+'-small-hand-'+s,'accent','#b8a78c',[s*.49,1.13,.37],[.13,.13,.1]);}
 if(flare){
  plate('flare-flame-tabard','accent','#b73943',[[-.21,.35],[.25,.33],[.29,-.25],[0,-.42],[-.24,-.24]],[0,1.21,.28],undefined,.035);
  plate('flare-visible-yellow-flame','accent','#dfa342',[[-.16,-.2],[-.23,.02],[-.12,.17],[-.12,-.01],[.02,.26],[.06,.03],[.16,.14],[.2,-.12],[.1,-.27]],[0,1.15,.31],undefined,.012);
  path('flare-red-mallet-handle','accent','#a88b58',[[.48,1.03,.4,.033],[.79,1.93,.41,.033]],8);oval('flare-red-mallet-head','accent','#ab3644',[.8,1.98,.41],[.14,.16,.14]);
 }else plate('dark-resonator-green-orange-tabard','accent','#4b9077',[[-.21,.5],[.21,.5],[.16,-.33],[0,-.49],[-.15,-.3]],[0,1.15,.29],undefined,.033);
 // A continuous U curve gives the fork two separated prongs and a handle.
 path(p+'-gold-tuning-fork-handle','accent','#d2bb64',[[-.72,.75,.49,.032],[.36,1.24,.49,.032]],8);
 path(p+'-gold-tuning-fork-prongs','accent','#d2bb64',[[.91,1.74,.49,.028],[.08,1.39,.49,.028],[-.08,1.23,.49,.028],[.08,1.11,.49,.028],[1.04,1.46,.49,.028]],9);
}

function battleFader(t){
 const {oval,path,plate,ring,eye,spike}=t,black='#332d3a',gold='#bda66d';
 plate('battle-fader-long-bat-body','body',black,[[-.13,.73],[-.43,.4],[-.36,-.24],[-.18,-.43],[0,-1.25],[.18,-.43],[.37,-.24],[.45,.43],[.16,.72]],[0,1.91,0],undefined,.13);
 path('battle-fader-pendulum-shaft','accent',gold,[[0,.36,.13,.025],[0,2.24,.13,.025]],8);
 oval('battle-fader-pendulum','accent',gold,[0,.64,.14],[.15,.32,.055]);
 oval('battle-fader-ornate-mask','body','#767887',[0,2.28,.13],[.23,.27,.15]);
 for(const s of sides){eye('battle-fader-red-eye-'+s,[s*.09,2.3,.27],'#c42843',.043);spike('battle-fader-crown-prong-'+s,gold,[s*.12,2.4,.15],[s*.23,2.74,.05],.06);
  plate('wing-'+s+'-battle-fader-small-bat-wings','body',black,[[0,0],[s*.35,.43],[s*.71,.53],[s*.85,.35],[s*.93,.1],[s*.7,.21],[s*.59,-.02],[s*.45,.09],[s*.28,-.15]],[s*.12,2.11,-.05],undefined,.04);
 }
 path('battle-fader-bell-arm','body',black,[[0,2.1,.04,.075],[-.54,2.15,.04,.065],[-.87,2.24,.04,.055]],10);
 t.stack('battle-fader-bell','accent',gold,[[-.91,1.9,.05,.22,.2],[-.91,2.24,.05,.16,.15],[-.91,2.42,.05,.1,.09]],14);
 ring('battle-fader-bell-lip','accent','#d2c995',[-.91,1.89,.05],.22,.028,[PI/2,0,0]);
}

function quickdraw(t){
 const {oval,path,plate,ring,box,fingers,spike}=t,blue='#397b9a',tan='#c9a768',red='#9c303b';
 t.stack('quickdraw-blue-cylinder-torso','body',blue,[[0,.95,0,.28,.25],[0,1.94,0,.4,.26]],16);
 for(const s of sides){
  oval('quickdraw-gold-boot-'+s,'accent',tan,[s*.37,.31,.25],[.34,.3,.38]);path('quickdraw-jointed-leg-'+s,'dark','#2e353c',[[s*.19,1.03,0,.14],[s*.33,.56,.05,.14],[s*.37,.37,.18,.12]]);oval('quickdraw-brown-padded-thigh-'+s,'accent','#9d693d',[s*.33,.65,.13],[.23,.28,.21]);
  plate('quickdraw-brown-holster-'+s,'accent','#82452c',[[-.16,.33],[.19,.25],[.12,-.3],[-.12,-.23]],[s*.38,.87,.28],[0,0,-s*.2],.09);
  for(let i=0;i<3;i++){const y=.83+i*.12;path('quickdraw-holster-cross-stitch-'+s+'-'+i,'accent','#c28667',[[s*.38-.04,y-.04,.34,.012],[s*.38+.04,y+.04,.34,.012]],6);}
  const el=s<0?[-.66,1.55,.14]:[.72,1.73,.25],hand=s<0?[-.87,1.41,.4]:[.71,2.04,.51];
  path('quickdraw-blue-arm-'+s,'body',blue,[[s*.4,1.9,0,.14],[...el,.13],[...hand,.11]],10);fingers('quickdraw-steel-hand-'+s,'#8fa6ac',hand,.053,.18);
  plate('quickdraw-red-poncho-'+s,'accent',red,[[0,.12],[s*.31,.26],[s*.91,.06],[s*.82,-.41],[s*.6,-.36],[s*.65,-.52],[s*.4,-.49],[s*.21,-.35]],[s*.12,2.13,-.11],undefined,.055);
 }
 oval('quickdraw-black-head','dark','#1d2c36',[0,2.27,.05],[.3,.29,.22]);oval('quickdraw-single-blue-eye','eye','#3988b0',[-.07,2.34,.26],[.13,.15,.028]);
 plate('quickdraw-red-face-bandanna','accent',red,[[-.29,.1],[.25,.13],[.16,-.24],[-.03,-.33],[-.21,-.2]],[0,2.13,.27],undefined,.047);
 oval('quickdraw-cowboy-hat-brim','accent','#70452e',[0,2.57,.0],[.67,.075,.39],[0,0,.14]);
 t.stack('quickdraw-cowboy-hat-crown','accent','#70452e',[[0,2.59,0,.35,.24],[-.07,2.92,-.02,.27,.2],[-.08,3.06,0,.24,.18]],16);
 plate('quickdraw-hat-white-feather','accent','#dedbc4',[[-.02,0],[-.1,.21],[.04,.59],[.1,.43],[.08,.13]],[.16,2.9,-.05],[0,0,-.26],.03);
 path('quickdraw-handgun-grip','accent',tan,[[.68,1.97,.58,.07],[.67,2.21,.67,.085]],10);
 path('quickdraw-handgun-barrel','accent','#c9bc8e',[[.67,2.26,.54,.11],[.67,2.26,1.04,.12]],12);
 oval('quickdraw-handgun-dark-muzzle','dark','#22252a',[.67,2.26,1.057],[.079,.079,.014]);
 ring('quickdraw-handgun-ivory-muzzle-rim','accent','#c9bc8e',[.67,2.26,1.063],.1,.022);
 for(let i=0;i<3;i++)oval('quickdraw-belt-colored-button-'+i,'eye',['#308b93','#6267b1','#2c77a1'][i],[(i-1)*.19,1.07,.27],[.064,.079,.018]);
}

function quillbolt(t){
 const {oval,path,box,eye,spike}=t,fur='#cb8c21';
 oval('quillbolt-round-golden-body','body',fur,[0,1.1,0],[.67,.97,.4]);oval('quillbolt-golden-cheeks','body','#dda42e',[0,1.68,.22],[.56,.48,.27]);
 for(let i=0;i<17;i++){const a=(i/16-.5)*PI;spike('quillbolt-pointed-fur-outline-'+i,fur,[sin(a)*.54,1.45+cos(a)*.57,0],[sin(a)*.73,1.48+cos(a)*.76,-.02],.11,'body');}
 for(const s of sides){
  for(let i=0;i<5;i++){const y=.65+i*.29,x=s*(.57+(i%2)*.07);path('quillbolt-steel-bolt-shaft-'+s+'-'+i,'dark','#5d6e72',[[s*.3,y,-.28,.08],[x,y+.09,-.25,.08]],10);box('quillbolt-steel-bolt-quills-'+s+'-'+i,'accent','#81969c',[x+s*.1,y+.14,-.25],[.25,.25,.21],[0,0,-s*.35]);}
  eye('quillbolt-large-green-eye-'+s,[s*.22,1.77,.46],'#238b57',.12);oval('quillbolt-eye-glint-'+s,'eye','#fffbe1',[s*.22-.03,1.81,.49],[.032,.034,.013]);
  oval('quillbolt-little-front-paw-'+s,'body','#a78547',[s*.22,1.07,.37],[.07,.22,.065],[0,0,s*.23]);
  oval('quillbolt-wide-flat-foot-'+s,'body','#aa8445',[s*.53,.19,.27],[.3,.055,.17]);
  for(let i=0;i<3;i++)path('quillbolt-whiskers-'+s+'-'+i,'dark','#57432e',[[s*.18,1.5,.51,.008],[s*.57,1.6-i*.1,.46,.006]],6);
  box('quillbolt-buck-teeth-'+s,'accent','#e9e2c6',[s*.052,1.4,.51],[.085,.14,.04]);
 }oval('quillbolt-brown-nose','dark','#5e4430',[0,1.61,.53],[.086,.075,.052]);
}

function sonic(t){
 const {oval,path,plate,ring,eye}=t,pink='#e89bb1';
 oval('sonic-chick-large-pink-head','body',pink,[-.12,1.72,.09],[.57,.59,.35]);oval('sonic-chick-little-body','body',pink,[.16,.98,-.02],[.3,.37,.24]);
 plate('sonic-chick-pink-feather-head','body',pink,[[-.13,.03],[.09,.26],[.46,.29],[.21,.1],[.52,.07],[.27,-.03],[.41,-.17],[.13,-.15]],[-.02,2.16,-.02],undefined,.08);
 path('sonic-chick-orange-crest','accent','#da9a24',[[-.27,2.22,0,.04],[-.25,2.52,0,.045],[.07,2.69,0,.03],[.29,2.65,0,.004]],10);
 eye('sonic-chick-black-eye',[-.35,1.9,.4],'#141b17',.145);oval('sonic-chick-eye-glint','eye','#fffce9',[-.38,1.95,.43],[.04,.055,.012]);oval('sonic-chick-pink-cheek','accent','#d1648d',[-.11,1.64,.42],[.13,.07,.012]);
 path('sonic-chick-long-yellow-bill','accent','#d8c47e',[[-.38,1.59,.23,.16,.1],[-.78,1.49,.34,.14,.08],[-.98,1.47,.37,.04,.025]]);
 oval('sonic-chick-wide-open-mouth','dark','#7e3930',[-.56,1.4,.38],[.22,.17,.03]);path('jaw-sonic-chick-bill','accent','#c5b16b',[[-.81,1.38,.38,.07],[-.47,1.23,.38,.055]],10);
 ring('sonic-chick-green-collar','accent','#57945c',[.02,1.29,.01],.27,.065,[PI/2,0,0]);oval('sonic-chick-collar-bell','accent','#b69448',[.02,1.13,.24],[.06,.09,.04]);
 for(const s of sides){plate('wing-'+s+'-sonic-chick-feathers','body',pink,[[0,0],[s*.2,.2],[s*.28,.68],[s*.36,.73],[s*.39,.51],[s*.5,.4],[s*.4,.26],[s*.44,.2],[s*.24,.03]],[s*.24,.99,-.1],undefined,.05);
  const foot=s<0?[-.58,.37,.42]:[.65,.47,.32];path('sonic-chick-bent-leg-'+s,'accent','#bd9c66',[[s*.2,.78,0,.065],[s*.4,.59,.1,.065],[...foot,.07]],10);oval('sonic-chick-red-shoe-'+s,'accent','#c62c35',foot,[.28,.38,.22],[0,0,s*-.47]);oval('sonic-chick-tan-shoe-sole-'+s,'body','#b49a67',[foot[0]+s*.06,foot[1]-.04,foot[2]+.2],[.21,.32,.027],[0,0,s*-.47]);}
}

function tuningware(t){
 const {oval,path,plate,ring,box}=t;
 oval('tuningware-round-yellow-head','body','#d6ae4c',[0,1.72,0],[.43,.42,.35]);oval('tuningware-black-eye-band','dark','#152629',[0,1.81,.28],[.39,.13,.04]);
 for(const s of sides){oval('tuningware-tiny-green-eye-'+s,'eye','#27a475',[s*.15,1.82,.319],[.035,.04,.011]);
  path('tuningware-tiny-rope-arms-'+s,'accent','#c7c9ae',[[s*.36,1.58,0,.035],[s*.65,1.61,.0,.035],[s*.9,1.43,.08,.035]],9);
  oval('tuningware-green-glove-'+s,'body','#5e7964',[s*.9,1.43,.08],[.1,.09,.07]);for(let i=0;i<3;i++)path('tuningware-little-rope-finger-'+s+'-'+i,'accent','#c7c9ae',[[s*.92,1.43,.1,.017],[s*(1.06+i*.025),1.37-i*.05,.11,.016],[s*1.1,1.33-i*.05,.11,.01]],6);
  oval('tuningware-green-flat-foot-'+s,'body','#596d59',[s*.23,.81,.11],[.27,.07,.18],[0,0,s*.2]);
  plate('tuningware-yellow-scarf-'+s,'accent','#dfbc5e',[[0,.4],[s*.13,.43],[s*.17,-.19],[s*.43,-.29],[s*.29,-.31],[s*.36,-.4],[s*.12,-.3]],[s*.12,1.11,.28],undefined,.035);
 }
 oval('tuningware-small-orange-body','body','#9e5e37',[0,1.09,0],[.24,.27,.19]);
 // The archived illustration shows a pan, with its handle protruding to the right.
 oval('tuningware-frying-pan-hat','dark','#44434f',[0,2.06,0],[.62,.4,.49]);ring('tuningware-pan-rim','accent','#797a7f',[0,1.99,0],.59,.027,[PI/2,0,0],[1,1,.8]);
 path('tuningware-hat-handle','dark','#3d3e48',[[.44,2.17,-.02,.09],[.83,2.37,-.02,.08],[1.24,2.39,-.02,.055]],10);
 oval('tuningware-handle-hanging-hole','accent','#bcc1b5',[1.21,2.39,.0],[.06,.025,.015]);
}

function golem(t,medium){
 const {stone,oval,path,box,plate,spike,eye}=t,p=medium?'medium-golem':'small-golem',c=medium?'#948b6c':'#966346';
 if(medium){
  stone(p+'-angular-boulder-chest',c,[0,1.95,0],[.62,.78,.36],[0,.15,.08]);stone(p+'-tapered-pelvis','#77664d',[0,1.05,0],[.37,.35,.28]);
  stone(p+'-angular-head','#a39b7c',[-.16,2.79,.02],[.38,.43,.31],[.03,.14,.11]);
  for(const s of sides){stone(p+'-angular-boulder-shoulders-'+s,'#a09878',[s*.57,2.4,-.03],[.42,.43,.4],[.1,s*.2,s*.2]);spike(p+'-shoulder-spike-'+s,'#a09878',[s*.45,2.69,-.03],[s*.56,3.02,-.12],.13,'body');
   const el=[s*.84,1.85,.04],h=[s*1.02,1.44,.37];stone(p+'-long-faceted-forearm-'+s,c,el,[.28,.48,.28],[0,0,s*.3]);stone(p+'-square-hand-'+s,c,h,[.22,.23,.17]);
   for(let f=0;f<3;f++){const x=h[0]+(f-1)*.12;stone(p+'-segmented-stone-fingers-'+s+'-'+f,c,[x,h[1]-.23,h[2]+.06],[.06,.15,.075],[0,0,0]);}
   const knee=[s*.41,.68,.04];stone(p+'-stone-thigh-'+s,c,[s*.29,.97,0],[.24,.38,.24],[0,0,s*-.18]);stone(p+'-shin-tower-'+s,c,knee,[.25,.4,.25],[0,0,s*.1]);stone(p+'-splayed-foot-'+s,c,[s*.47,.18,.25],[.31,.18,.31]);
  }
  for(const s of sides)eye(p+'-red-eye-face-'+s,[-.16+s*.1,2.81,.29],'#cf232b',.05);
  plate(p+'-dark-face-cleft','dark','#3e3a34',[[-.07,.17],[.04,.05],[.02,-.27],[-.03,-.19]],[0,2.63,.305],undefined,.025);
 }else{
  stone(p+'-stacked-rock-body',c,[0,1.42,0],[.65,.95,.4],[0,.1,-.11]);
  oval(p+'-black-face-opening','dark','#101521',[-.19,1.85,.33],[.31,.24,.04]);for(const s of sides)eye(p+'-blue-eye-'+s,[-.2+s*.12,1.91,.37],'#5899d0',.045);
  for(let i=0;i<3;i++)stone(p+'-stacked-rock-hat-'+i,c,[.1,2.35+i*.21,0],[.34-i*.07,.15,.22-i*.03],[0,0,i%2?.24:-.14]);
  for(const s of sides){const raised=s>0,el=[s*.72,raised?1.95:1.04,.12],h=[s*.9,raised?2.16:.75,.3];stone(p+'-joint-arm-'+s,c,el,[.15,.3,.16],[0,0,-s*.4]);stone(p+'-raised-block-fist-'+s,c,h,[raised?.25:.19,.22,.19]);
   for(let i=0;i<3;i++)box(p+'-fist-seam-'+s+'-'+i,'dark','#5d3d2c',[h[0]+(i-1)*.1,h[1]+.05,h[2]+.18],[.012,.23,.01]);
   stone(p+'-small-leg-'+s,c,[s*.35,.51,.03],[.12,.22,.12]);stone(p+'-upturned-stone-foot-'+s,c,[s*.57,.28,.13],[.39,.14,.2],[0,0,s*.13]);stone(p+'-upturned-toe-'+s,c,[s*.83,.44,.1],[.11,.26,.13],[0,0,-s*.13]);}
 }
}

function marauder(t){
 const {oval,path,plate,box,spike,fingers,eye}=t,olive='#74764b',cloth='#333749';
 path('marauder-black-cuirass','body',cloth,[[0,1.13,0,.26,.22],[0,2.29,0,.45,.27],[0,2.55,0,.3,.2]],14);
 for(const s of sides){plate('marauder-gold-edged-chest-lapel-'+s,'accent',olive,[[0,.49],[s*.26,.48],[s*.29,-.38],[s*.02,-.24]],[s*.08,2.02,.27],undefined,.055);
  plate('marauder-high-pointed-pauldron-'+s,'accent',olive,[[0,0],[s*.14,.51],[s*.43,.08],[s*.35,-.3]],[s*.42,2.42,0],undefined,.22);
  const el=[s*.72,1.94,.16],hand=s<0?[-1.02,1.4,.5]:[.68,2.31,.6];path('marauder-arm-'+s,'body',cloth,[[s*.45,2.33,0,.17],[...el,.16],[...hand,.13]]);oval('marauder-brown-bracer-'+s,'accent','#795635',[(el[0]+hand[0])/2,(el[1]+hand[1])/2,(el[2]+hand[2])/2],[.21,.3,.17],[0,0,s*.3]);fingers('marauder-gloved-hand-'+s,'#79673c',hand,.055,.2);
  const k=[s*.46,.68,.05];path('marauder-wide-trousers-'+s,'body',cloth,[[s*.23,1.23,0,.27],[...k,.26],[s*.61,.21,.17,.16]]);oval('marauder-boot-'+s,'dark','#4c4633',[s*.64,.14,.34],[.24,.13,.31]);
  oval('marauder-pink-belt-tassels-'+s,'accent','#aa5962',[s*.22,1.21,.28],[.065,.1,.05]);
  // Two independently placed broad blades remain solid volumes, not a texture.
  const base=s<0?[-.9,1.55,.64]:[.72,2.41,.68],end=s<0?[.68,2.45,.68]:[.65,3.52,.66];
  const dx=end[0]-base[0],dy=end[1]-base[1],len=Math.hypot(dx,dy),rot=-Math.atan2(dx,dy);
  plate('sword-marauder-two-broad-swords-'+s,'accent','#c2c8bc',[[-.1,0],[.1,0],[.12,len-.2],[0,len],[-.13,len-.2]],base,[0,0,rot],.07);
  box('marauder-sword-crossguard-'+s,'accent',olive,base,[.38,.08,.12],[0,0,rot]);
 }
 oval('marauder-hidden-face','dark','#202731',[0,2.78,.07],[.2,.27,.18]);for(const s of sides)eye('marauder-small-eye-'+s,[s*.08,2.81,.23],'#b6b9b2',.035);
 plate('marauder-tall-olive-helmet','accent',olive,[[-.23,-.04],[-.19,.31],[-.07,.65],[.08,.69],[.2,.37],[.24,-.06],[.1,.03],[0,.22],[-.12,.02]],[0,2.79,.05],undefined,.27);
}

function mad(t){
 const {oval,path,plate,ring,spike,fingers,teeth,eye}=t,bone='#cdbb94',pants='#b4a366';
 oval('mad-archfiend-narrow-ribcage','body',bone,[0,1.98,.0],[.27,.49,.21]);
 for(const s of sides)for(let i=0;i<5;i++)path('mad-archfiend-exposed-ribs-'+s+'-'+i,'body',bone,[[s*.03,1.75+i*.12,.2,.035],[s*.25,1.7+i*.12,.21,.04],[s*.3,1.8+i*.12,.01,.025]],8);
 oval('mad-archfiend-skull-torso','body',bone,[0,1.97,.29],[.23,.26,.1]);for(const s of sides)oval('mad-torso-skull-black-eye-'+s,'dark','#202324',[s*.09,2.02,.39],[.064,.083,.012]);teeth('mad-skull-belly-teeth',[0,1.8,.39],5,.22,false);
 oval('mad-main-orange-head','accent','#a86d35',[0,2.77,.02],[.22,.29,.21]);for(const s of sides)eye('mad-black-eye-'+s,[s*.1,2.81,.21],'#282126',.055);
 for(let i=0;i<17;i++){const a=(i/16-.5)*PI*1.5;spike('mad-magenta-spiked-hair-'+i,'#aa2755',[sin(a)*.18,2.92+cos(a)*.15,-.01],[sin(a)*(.49+(i%3)*.05),3.02+cos(a)*.48,-.06],.08,'accent');}
 for(const s of sides){
  const el=[s*.5,2.23,.03],h=s<0?[-.86,1.91,.6]:[.76,2.82,.62];path('mad-bony-arm-'+s,'body',bone,[[s*.27,2.33,0,.09],[...el,.1],[...h,.09]],10);oval('mad-pink-flared-cuff-'+s,'accent','#a02d4a',[h[0],h[1]-.12,h[2]-.1],[.23,.25,.13],[0,0,-s*.5]);fingers('mad-enlarged-clawed-hand-'+s,bone,h,.1,.31);for(let f=0;f<4;f++)spike('mad-hand-ivory-talons-'+s+'-'+f,'#e5dfc2',[h[0]+(f-1.5)*.1,h[1]-.28,h[2]+.08],[h[0]+(f-1.5)*.13,h[1]-.36,h[2]+.2],.036);
  path('mad-striped-baggy-trousers-'+s,'body',pants,[[s*.16,1.42,0,.28,.24],[s*.43,.92,.05,.39,.29],[s*.6,.41,.14,.28,.24]],14);
  for(let i=0;i<5;i++){const x=(i-2)*.1;path('mad-trouser-vertical-stripe-'+s+'-'+i,'dark','#655b36',[[s*.16+x,1.36,.23,.008],[s*.43+x*1.5,.9,.32,.008],[s*.6+x,.4,.37,.008]],6);}
  for(let i=0;i<6;i++)path('mad-trouser-cross-stripe-'+s+'-'+i,'dark','#655b36',[[s*.42-.27,.51+i*.13,.29,.007],[s*.42,.49+i*.13,.35,.007],[s*.42+.25,.54+i*.13,.29,.007]],6);
  oval('mad-pink-boot-'+s,'accent','#a7334a',[s*.61,.21,.28],[.2,.2,.29]);
 }
 ring('mad-white-waist-rope','accent','#d4ccad',[0,1.48,.01],.31,.035,[PI/2,0,0]);
}

const builders={'2322421':road,'4906301':necro,'9365703':speed,'13708425':t=>resonator(t,true),'14943837':debrisDragon,'18013090':nitroWarrior,'19665973':battleFader,'19974580':ironChainDragon,'20932152':quickdraw,'22754505':t=>golem(t,false),'23571046':quillbolt,'28859794':shieldWing,'36472900':sonic,'40225398':marauder,'40529384':exploderDragonwing,'46195773':turboWarrior,'51925772':dreadDragon,'54343893':viceDragon,'58843503':t=>golem(t,true),'92676637':tuningware,'94664694':mad,'97021916':t=>resonator(t,false)};

export function buildRidingPoolAnatomy(profile,toolkit){
 const code=Object.keys(RIDING_POOL_MODEL_PROFILES).find(code=>RIDING_POOL_MODEL_PROFILES[code].anatomy===profile.anatomy);
 const build=builders[code];if(!build)return false;build(extras(toolkit));return true;
}
