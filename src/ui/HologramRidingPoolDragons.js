const sides=[-1,1],{PI,sin,cos}=Math;

export {debrisDragon} from './HologramRidingPriorityModels.js';

export function ironChainDragon(t){
 const {oval,path,plate,spike,eye,batWing,ring,teeth}=t,blue='#3b5966',gold='#aaa382';
 path('iron-chain-long-armored-body','body',blue,[[0,.69,-.02,.28,.3],[0,1.52,0,.43,.32],[0,2.23,0,.4,.31],[0,2.62,.1,.25,.25]],16);
 oval('iron-chain-long-dark-skull','body',blue,[0,2.72,.23],[.29,.34,.31]);oval('iron-chain-open-black-mouth','dark','#1b2326',[0,2.55,.47],[.23,.23,.08]);
 path('jaw-iron-chain-lower-jaw','body',blue,[[0,2.46,.24,.17],[0,2.32,.55,.15],[0,2.41,.63,.1]],10);teeth('iron-chain-long-upper-teeth',[0,2.65,.53],7,.37);teeth('jaw-iron-chain-lower-teeth',[0,2.37,.57],6,.3,true);
 for(const s of sides){
  eye('iron-chain-orange-eye-'+s,[s*.18,2.85,.44],'#cd5a2c',.045);spike('iron-chain-antler-horn-'+s,gold,[s*.16,2.93,.11],[s*.35,3.62,.04],.07);
  for(let i=0;i<3;i++)spike('iron-chain-skull-plate-'+s+'-'+i,blue,[s*.1,2.89+i*.15,-.03],[s*(.31+i*.02),3.12+i*.16,-.08],.12,'body');
  const hand=[s*.85,1.23,.46];path('iron-chain-long-forearm-'+s,'body',blue,[[s*.35,2.21,.0,.18],[s*.76,1.78,.07,.17],[...hand,.12]]);oval('iron-chain-hand-'+s,'body',blue,hand,[.2,.18,.14]);for(let i=0;i<3;i++)spike('iron-chain-gold-claw-'+s+'-'+i,gold,[hand[0]+(i-1)*.11,1.2,.53],[hand[0]+(i-1)*.14,1.0,.66],.05);
  batWing('iron-chain-pale-sail-wings',s,'#9cc8ce',[s*.29,2.28,-.23],[s*1.49,3.5,-.29],1.28,5);
  oval('iron-chain-low-hindleg-'+s,'body',blue,[s*.36,.67,.0],[.24,.4,.26]);oval('iron-chain-splayed-foot-'+s,'body',blue,[s*.53,.26,.33],[.27,.14,.3]);
 }
 path('iron-chain-coiled-tail','body',blue,[[0,.69,-.23,.24],[-.64,.27,-.26,.23],[-1.03,.22,.12,.19],[-.63,.19,.65,.16],[.25,.23,.68,.13],[.87,.33,.31,.075],[.96,.51,-.08,.015]],16);
 for(let i=0;i<4;i++)plate('iron-chain-tail-armor-segment-'+i,'accent','#66808a',[[-.15,.04],[0,.13],[.19,.07],[.12,-.04]],[.17+i*.2,.28,.64-i*.09],undefined,.08);
 // Separate rounded links follow diagonal loops across the chest and shoulders.
 for(let loop=0;loop<3;loop++)for(let i=0;i<11;i++){const u=i/10,x=-.48+u*.96,y=2.24-loop*.27-.39*sin(u*PI),z=.23+.17*sin(u*PI);ring('iron-chain-chained-torso-'+loop+'-'+i,'accent',gold,[x,y,z],.086,.026,[0,i%2?PI/2:0,-.4+u*.8],[.72,1,1]);}
}

export function shieldWing(t){
 const {oval,path,plate,spike,eye,batWing}=t,teal='#2c8a83';
 path('shield-wing-lean-serpentine-torso','body',teal,[[0,.78,0,.21,.23],[0,1.58,0,.31,.25],[0,2.22,0,.26,.2]],14);
 path('shield-wing-long-pointed-beak','body',teal,[[0,2.12,.12,.19],[.04,2.5,.16,.18],[.16,2.62,.32,.11],[.32,2.27,.63,.014]],12);
 for(const s of sides){
  eye('shield-wing-small-red-eye-'+s,[s*.13,2.51,.31],'#b12d47',.037);spike('shield-wing-long-head-prong-'+s,teal,[s*.13,2.51,.04],[s*.26,3.36,-.09],.075,'body');
  const elbow=[s*.58,1.75,.07],hand=s<0?[-.83,2.04,.22]:[.72,2.82,.05];path('shield-wing-four-taloned-upper-limbs-'+s,'body',teal,[[s*.2,2.12,.02,.1],[...elbow,.1],[...hand,.065]]);for(let i=0;i<3;i++)spike('shield-wing-upper-finger-'+s+'-'+i,teal,[hand[0]+(i-1)*.05,hand[1],hand[2]],[hand[0]+(i-1)*.12,hand[1]+.17,hand[2]+.13],.035,'body');
  const knee=[s*.44,.97,.09],foot=[s*.62,.5,.4];path('shield-wing-bent-hind-leg-'+s,'body',teal,[[s*.19,1.06,0,.19],[...knee,.16],[...foot,.07]]);for(let i=0;i<3;i++)spike('shield-wing-hind-toe-'+s+'-'+i,teal,[foot[0]+(i-1)*.06,.5,.4],[foot[0]+(i-1)*.13,.4,.63],.039,'body');
  // Broad pale membranes dominate this card; the torso remains narrow.
  batWing('shield-wing-enormous-pale-wings',s,'#c7dfd8',[s*.23,2.05,-.19],[s*1.53,3.36,-.22],.27,6);
  for(let i=0;i<4;i++)path('shield-wing-raised-muscle-fold-'+s+'-'+i,'dark','#27746d',[[s*.05,1.62+i*.15,.22,.017],[s*.23,1.66+i*.15,.21,.025],[s*.33,1.85+i*.1,.12,.011]],8);
 }
 path('shield-wing-narrow-curved-tail','body',teal,[[0,.91,-.18,.12],[-.17,.6,-.38,.09],[-.43,.57,-.42,.05],[-.6,.78,-.38,.008]],10);
}

export function exploderDragonwing(t){
 const {oval,path,plate,stone,spike,eye,batWing}=t,purple='#444052',orange='#c35b3a';
 path('exploder-slender-black-torso','body',purple,[[0,1.0,0,.2,.22],[0,1.8,0,.3,.24],[0,2.38,0,.34,.24]],16);
 // The smoke-like carapace is a chain of lobed solid volumes, not an added effect.
 for(let i=0;i<8;i++){const y=2.4+i*.12,x=sin(i*1.5)*.09;oval('exploder-cloud-shaped-back-'+i,'body','#494357',[x,y,-.15-(i%3)*.035],[.33-(i*.01),.22,.23]);}
 path('exploder-forward-long-neck','body',purple,[[0,2.4,0,.16],[-.16,2.6,.21,.17],[-.25,2.48,.5,.13]],12);
 oval('exploder-narrow-dragon-head','body',purple,[-.25,2.47,.56],[.19,.23,.25]);path('exploder-pointed-muzzle','body',purple,[[-.25,2.5,.64,.14],[-.24,2.28,.89,.035]],10);
 for(const s of sides){
  eye('exploder-small-red-eye-'+s,[-.25+s*.13,2.51,.73],'#c83952',.034);
  for(let i=0;i<5;i++)spike('exploder-orange-neck-spines-'+s+'-'+i,orange,[-.21+s*.12,2.52-i*.08,.22+i*.035],[-.2+s*(.28+i*.025),3.2-i*.09,.03+i*.05],.07);
  const hand=[s*.96,1.45,.35];path('exploder-long-muscular-arm-'+s,'body',purple,[[s*.3,2.28,0,.16],[s*.68,1.92,.1,.15],[...hand,.1]],14);oval('exploder-open-hand-'+s,'body',purple,hand,[.16,.19,.13]);for(let i=0;i<4;i++)path('exploder-long-black-finger-'+s+'-'+i,'body',purple,[[hand[0]+(i-1.5)*.08,1.4,.41,.038],[hand[0]+(i-1.5)*.11,1.16,.48,.028],[hand[0]+(i-1.5)*.09,1.12,.6,.005]],9);
  const knee=s<0?[-.35,.75,.05]:[.39,.84,-.02],foot=s<0?[-.69,.25,.5]:[.4,.16,.33];path('exploder-asymmetric-haunch-'+s,'body',purple,[[s*.18,1.14,0,.23],[...knee,.22],[...foot,.1]],14);for(let i=0;i<3;i++)spike('exploder-black-foot-talons-'+s+'-'+i,purple,[foot[0]+(i-1)*.08,foot[1],foot[2]],[foot[0]+(i-1)*.16,.1,foot[2]+.28],.053,'body');
  batWing('exploder-red-bat-wings',s,'#be5b49',[s*.26,2.47,-.25],[s*1.52,3.17,-.24],1.55,4);
 }
 path('exploder-long-swept-tail','body',purple,[[0,1.0,-.2,.15],[.4,.55,-.27,.13],[.84,.48,-.17,.09],[1.05,.81,-.15,.05],[1.07,1.03,-.18,.01]],12);
 for(let i=0;i<4;i++)plate('exploder-red-belly-plate-'+i,'accent','#a74355',[[-.14,.12],[-.08,-.12],[0,-.2],[.08,-.12],[.14,.12]],[0,1.35+i*.2,.23],undefined,.04);
}

export function dreadDragon(t){
 const {oval,path,plate,spike,eye,teeth,batWing}=t,brown='#8b5635',cream='#d0c4a0',purple='#544178';
 oval('dread-pear-shaped-brown-body','body',brown,[0,1.26,.02],[.43,.65,.32]);oval('dread-cream-belly','accent',cream,[0,1.24,.28],[.28,.51,.1]);
 path('dread-upright-thin-neck','body',brown,[[0,1.64,.01,.18],[0,2.24,.05,.17],[0,2.51,.2,.2]],14);
 oval('dread-long-round-muzzle','body',brown,[0,2.47,.31],[.22,.3,.3]);oval('dread-black-open-mouth','dark','#3a2428',[0,2.29,.48],[.14,.17,.065]);teeth('dread-upper-fangs',[0,2.38,.51],5,.22);
 path('jaw-dread-lower-mandible','body',brown,[[0,2.28,.26,.11],[0,2.18,.5,.11]],10);
 for(const s of sides){
  eye('dread-yellow-eye-'+s,[s*.14,2.65,.39],'#d0a039',.042);
  path('dread-thin-bent-arm-'+s,'body',brown,[[s*.27,1.88,.0,.075],[s*.51,1.61,.12,.075],[s*.72,1.55,.39,.05]],10);for(let i=0;i<3;i++)spike('dread-small-hand-claw-'+s+'-'+i,cream,[s*.72+(i-1)*.06,1.55,.4],[s*.72+(i-1)*.1,1.39,.47],.025);
  path('dread-crouched-brown-hindleg-'+s,'body',brown,[[s*.28,.98,0,.26],[s*.48,.67,.08,.23],[s*.35,.27,.25,.1]]);oval('dread-big-foot-'+s,'body',brown,[s*.39,.2,.38],[.24,.16,.3]);for(let i=0;i<3;i++)spike('dread-foot-claw-'+s+'-'+i,cream,[s*.38+(i-1)*.11,.24,.51],[s*.38+(i-1)*.14,.13,.69],.04);
  batWing('dread-small-red-wings',s,'#7c2638',[s*.2,2.1,-.2],[s*1.22,2.94,-.25],2.08,3);
 }
 // The conspicuous purple fan cap is visible in the actual card crop.
 oval('dread-purple-cap-brim','accent',purple,[0,2.79,.13],[.33,.1,.29]);
 for(let i=0;i<11;i++){const a=(i/10-.5)*PI*.9;path('dread-purple-fan-cap-'+i,'accent',purple,[[sin(a)*.1,2.81,.06,.045],[sin(a)*.28,3.04+cos(a)*.12,.04,.055],[sin(a)*.33,3.08+cos(a)*.18,.03,.033]],9);}
 path('dread-curled-tail','body',brown,[[0,1.0,-.23,.21],[.55,.82,-.3,.19],[.88,1.04,-.22,.15],[1.0,1.65,-.18,.13],[.91,2.15,-.12,.1],[.66,2.29,-.03,.075],[.55,2.13,.02,.008]],14);
}

export function viceDragon(t){
 const {oval,path,plate,spike,eye,teeth,batWing}=t,purple='#665a7a',ivory='#d7cfb1';
 path('vice-heavy-purple-torso','body',purple,[[0,.82,0,.31,.3],[0,1.58,0,.42,.36],[0,2.17,0,.49,.33]],16);
 path('vice-thick-curved-neck','body',purple,[[0,2.02,-.04,.28],[0,2.51,.1,.25],[0,2.8,.27,.23]],14);
 oval('vice-long-toothed-head','body',purple,[0,2.83,.31],[.3,.32,.34]);path('vice-broad-upper-muzzle','body',purple,[[0,2.85,.42,.24,.16],[0,2.75,.79,.19,.11]],12);
 oval('vice-open-toothed-mouth','dark','#212531',[0,2.57,.65],[.23,.21,.09]);path('jaw-vice-lower-mandible','body',purple,[[0,2.57,.26,.2],[0,2.36,.65,.19],[0,2.45,.83,.11]],12);teeth('vice-upper-teeth',[0,2.71,.78],9,.38);teeth('jaw-vice-lower-teeth',[0,2.42,.77],8,.32,true);
 for(const s of sides){
  eye('vice-large-yellow-eye-'+s,[s*.22,2.95,.52],'#bfa932',.062);spike('vice-ivory-skull-horn-'+s,ivory,[s*.17,3.05,.14],[s*.26,3.49,.03],.085);
  for(let i=0;i<3;i++)oval('vice-round-neck-scale-'+s+'-'+i,'body','#736480',[s*.19,2.27+i*.14,.25],[.16,.12,.14],[0,0,s*.4]);
  const hand=[s*.92,1.88,.49];path('vice-heavy-upper-arm-'+s,'body',purple,[[s*.43,2.1,.03,.23],[s*.72,1.99,.13,.21],[...hand,.18]],14);oval('vice-enormous-open-palm-'+s,'body',purple,hand,[.23,.19,.16]);
  for(let i=0;i<4;i++)path('vice-separated-purple-fingers-'+s+'-'+i,'body',purple,[[hand[0]+(i-1.5)*.1,1.94,.57,.055],[hand[0]+(i-1.5)*.14,2.1,.7,.045],[hand[0]+(i-1.5)*.12,2.21,.72,.025]],10);
  for(let i=0;i<4;i++)spike('vice-ivory-claws-'+s+'-'+i,ivory,[hand[0]+(i-1.5)*.12,2.2,.72],[hand[0]+(i-1.5)*.1,2.3,.84],.048);
  const knee=[s*.4,.65,.17],foot=[s*.53,.18,.36];path('vice-thick-hindleg-'+s,'body',purple,[[s*.27,1.03,0,.29],[...knee,.27],[...foot,.15]],14);for(let i=0;i<3;i++)spike('vice-large-ivory-foot-talons-'+s+'-'+i,ivory,[foot[0]+(i-1)*.13,.19,.46],[foot[0]+(i-1)*.18,.1,.78],.072);
  batWing('vice-green-bat-wings',s,'#276d56',[s*.3,2.18,-.23],[s*1.52,3.51,-.25],1.2,4);
  spike('vice-elbow-spur-'+s,ivory,[s*.68,2.05,-.03],[s*.84,2.41,-.09],.075);
 }
 path('vice-heavy-curving-tail','body',purple,[[0,.83,-.24,.25],[-.5,.53,-.42,.21],[-.89,.47,-.25,.16],[-1.12,.74,-.08,.08]],14);
 for(let i=0;i<5;i++)spike('vice-tail-ivory-spine-'+i,ivory,[-.33-i*.15,.58,-.26],[-.48-i*.16,.89,-.27],.08);
 for(let i=0;i<4;i++)plate('vice-pointed-belly-plate-'+i,'accent','#b0a378',[[-.2,.1],[-.16,-.12],[0,-.22],[.16,-.12],[.2,.1]],[0,1.11+i*.22,.34],undefined,.05);
}
