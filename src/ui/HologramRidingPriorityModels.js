const sides=[-1,1],{PI,sin,cos}=Math;

// Refit from the four archived crops, including the illustrated foreshortening.
// shortcut: the reverse plates remain interpreted without a verified turnaround.
export function roadWarrior(t){
 const {oval,path,plate,ring,eye,spike,surface,stack}=t,ivory='#e6e2c7',gold='#c4a644',dark='#202b36';
 path('road-gold-ribbed-cuirass','dark',dark,[[0,1.31,0,.29,.26],[-.04,1.83,.02,.28,.29],[-.08,2.38,0,.43,.32],[-.08,2.62,-.01,.36,.25]],20);
 for(const s of sides){
  path('road-sculpted-ivory-cuirass-side-'+s,'body',ivory,[[s*.21,1.43,.2,.11,.08],[s*.3,1.85,.24,.1,.09],[s*.4,2.13,.24,.13,.1],[s*.33,2.48,.21,.15,.13]],14);
  oval('road-shaped-gold-pectoral-'+s,'accent',gold,[-.06+s*.2,2.39,.31],[.29,.17,.13],[0,0,-s*.2]);
  path('road-gold-curved-pectoral-border-'+s,'accent',gold,[[-.05,2.42,.42,.035],[s*.23,2.56,.36,.035],[s*.43,2.42,.27,.025]],10);
  const sh=[s*.61,2.53,s>0?.05:-.08];
  oval('road-black-muscular-upper-arm-'+s,'dark',dark,sh,[.4,.4,.34],[0,0,-s*.2]);
  path('road-ivory-shoulder-root-collar-'+s,'body',ivory,[[s*.35,2.65,.03,.18],[s*.53,2.75,.01,.26],[s*.71,2.68,.04,.3]],16);
  plate('road-swept-ivory-pauldrons-'+s,'body',ivory,[[0,-.17],[s*.11,.33],[s*.63,.78],[s*.52,.24],[s*.95,.02],[s*.69,-.12],[s*.28,-.35]],[s*.37,2.66,.08],[0,-s*.12,-s*.07],.3);
  plate('road-layered-lower-shoulder-blade-'+s,'body','#bcc5c0',[[0,.13],[s*.49,.14],[s*.8,-.25],[s*.39,-.09],[s*.25,-.28]],[s*.57,2.55,-.04],[0,s*.14,0],.17);
  path('road-gold-pauldron-lining-'+s,'accent',gold,[[s*.5,2.78,.26,.025],[s*.77,2.87,.3,.028],[s*1.12,2.69,.27,.023]],10);
  for(let i=0;i<2;i++)plate('road-gold-shoulder-chevron-'+s+'-'+i,'accent',gold,[[0,.13],[s*.3,.1],[s*.21,-.06],[s*.43,-.1],[s*.07,-.12]],[s*(.68+i*.08),2.65-i*.11,.27+i*.015],undefined,.027);
  const near=s===1,el=near?[.92,2.02,.37]:[-.81,1.99,.09],wrist=near?[1.0,1.94,.88]:[-1.12,1.49,.33];
  const arm=near?'upper-arm-1-road':'road-far-arm',cuff=near?'gauntlet-1-road-flared-ivory-cuff':'road-flared-ivory-cuff--1';
  path(arm,'dark',dark,[[...sh,.3,.27],[...el,.26,.23],[...wrist,.16,.15]],16);
  path(cuff,'body',ivory,[[...el,.27,.24],[(el[0]+wrist[0])/2,(el[1]+wrist[1])/2,(el[2]+wrist[2])/2,.31,.25],[...wrist,.21,.2]],18);
  plate((near?'gauntlet-1-':'')+'road-pointed-forearm-gold-inlay-'+s,'accent',gold,[[-.11,.36],[.12,.23],[.16,-.31],[0,-.49],[-.13,-.28]],[wrist[0],wrist[1]+.17,wrist[2]+.16],[near?.8:.1,0,near?-.12:-.33],.055);
  const palm=near?[.98,1.87,1.03]:[-1.16,1.35,.43],p=near?'hand-1-road-five-finger-hand':'road-five-finger-hand--1';
  path(p+'-armored-palm','body',ivory,[[palm[0],palm[1]+.16,palm[2]-.1,near?.23:.15,.11],[...palm,near?.27:.16,.14],[palm[0],palm[1]-.12,palm[2]+.07,near?.21:.12,.1]],12);
  for(let f=0;f<4;f++){
   const x=palm[0]+(f-1.5)*(near?.13:.075),y=palm[1]-.08,z=palm[2]+.08,reach=near?.38:.27;
   path(p+'-segmented-finger-'+f,'body',ivory,[[x,y,z,near?.068:.043],[x+(f-1.5)*.045,y-.16,z+.13,.066],[x+(f-1.5)*.065,y-reach,z+.08,.042],[x+(f-1.5)*.035,y-reach-.045,z-.01,.005]],10);
   for(let j=0;j<2;j++)path(p+'-gold-finger-joint-'+f+'-'+j,'accent',gold,[[x-.045,y-.08-j*.11,z+.085+j*.015,.009],[x+.04,y-.08-j*.11,z+.11+j*.015,.009]],6);
   plate(p+'-finger-dorsal-plate-'+f,'body',ivory,[[-.055,.1],[0,.16],[.055,.08],[.045,-.1],[0,-.17],[-.04,-.09]],[x,y-.05,z+.14],[.24,0,(f-1.5)*-.12],.035);
  }
  path(p+'-large-hooked-thumb','body',ivory,[[palm[0]-.19,palm[1]+.04,palm[2],.085],[palm[0]-(near?.36:.22),palm[1]-.06,palm[2]+.1,.07],[palm[0]-(near?.45:.28),palm[1]-.21,palm[2]+.07,.008]],12);
  const knee=s<0?[-.33,.75,-.01]:[.42,.8,.24],foot=s<0?[-.38,.14,.13]:[.46,.14,.53];
  path('road-black-articulated-leg-'+s,'dark',dark,[[s*.24,1.44,.0,.24],[...knee,.2],[...foot,.12]],16);
  path('road-ivory-long-leg-armor-'+s,'body',ivory,[[s*.32,1.47,.12,.33,.23],[s*.4,1.12,.2,.34,.24],[...knee,.23,.18]],18);
  path('road-gold-thigh-plate-edge-'+s,'accent',gold,[[s*.16,1.4,.33,.018],[s*.27,1.1,.39,.022],[knee[0],knee[1]+.04,knee[2]+.2,.018]],10);
  oval('road-gold-knee-disc-'+s,'accent',gold,[knee[0],knee[1],knee[2]+.2],[.12,.16,.045]);
  path('road-flared-ivory-greave-'+s,'body',ivory,[[...knee,.23,.16],[(knee[0]+foot[0])*.5,.41,(knee[2]+foot[2])*.5,.14,.14],[...foot,.18,.16]],14);
  spike('road-knee-down-spike-'+s,gold,[knee[0],knee[1]-.1,knee[2]+.2],[knee[0],.31,knee[2]+.24],.065);
  oval('road-ivory-pointed-foot-'+s,'body',ivory,[foot[0],.13,foot[2]+.1],[.21,.13,.33]);
  surface('road-black-coattail-'+s,'dark','#273442',16,8,(u,v)=>[s*(.28+u*.85),1.48-v*(.95+.13*u),-.2-.1*sin(u*PI)+.17*sin(v*PI)*sin(u*PI),.65+.25*u]);
 }
 for(let i=0;i<6;i++){
  oval('road-abdomen-rivet-center-'+i,'accent',gold,[-.04,1.67+i*.11,.3],[.045,.045,.026]);
  for(const s of sides)oval('road-abdomen-rivet-'+s+'-'+i,'dark',dark,[s*.18,1.67+i*.11,.3],[.025,.035,.02]);
 }
 path('road-gold-pelvic-armor','accent',gold,[[0,1.05,.05,.22,.21],[0,1.35,.08,.42,.3],[0,1.5,.06,.36,.25]],16);
 plate('road-ivory-codpiece','body',ivory,[[-.13,.14],[.16,.11],[.11,-.28],[0,-.39],[-.1,-.28]],[0,1.22,.34],undefined,.07);
 for(const s of sides){oval('road-hip-gold-disc-'+s,'accent',gold,[s*.32,1.45,.31],[.1,.12,.06]);for(let i=0;i<3;i++)path('road-red-hip-cable-'+s+'-'+i,'accent','#77323b',[[s*.08,1.31,.29,.023],[s*.2,1.15-i*.04,.29,.023],[s*.31,1.19-i*.025,.24,.02]],8);}
 path('road-gold-helmet','accent',gold,[[-.08,2.72,.03,.18,.18],[-.1,3.04,.06,.24,.21],[-.09,3.29,.02,.15,.15]],14);
 plate('road-black-face-grille','dark','#101d26',[[-.14,.11],[.12,.08],[.08,-.13],[-.06,-.22],[-.14,-.11]],[-.1,2.91,.28],[0,-.14,-.05],.05);
 for(let i=0;i<4;i++)path('road-ivory-mouth-vent-'+i,'body',ivory,[[-.2+i*.05,2.9,.316,.009],[-.17+i*.05,2.79,.325,.009]],6);
 plate('road-ivory-face-mask','body',ivory,[[-.18,.16],[-.1,.24],[0,.1],[.14,.17],[.13,.0],[0,-.03],[-.13,.03]],[-.1,3.02,.29],[0,-.14,0],.045);
 for(const s of sides){
  eye('road-red-eye-'+s,[-.1+s*.095,3.02,.33],'#b62523',.039);
  path('road-curved-crown-horn-'+s,'accent',gold,[[-.09+s*.14,3.16,.02,.09],[-.09+s*.22,3.43,-.01,.1],[-.09+s*.38,3.66,.03,.06],[-.09+s*.53,3.72,.08,.005]],12);
  plate('road-ivory-cheek-flange-'+s,'body',ivory,[[0,.13],[s*.21,.19],[s*.16,-.1],[0,-.19]],[-.1+s*.17,2.91,.13],[0,-s*.2,0],.07);
 }
 spike('road-central-crown-fin',gold,[-.09,3.17,.12],[-.07,3.54,.1],.07);
 oval('road-central-blue-chest-jewel','eye','#36557c',[-.07,2.35,.48],[.08,.085,.023]);ring('road-chest-gold-disc-1','accent',gold,[-.07,2.35,.47],.1,.023);
 ring('road-broad-gold-waist','accent',gold,[0,1.4,0],.35,.055,[PI/2,0,0],[1,1,.8]);
 for(const s of sides)for(let i=0;i<2;i++)path('road-long-back-exhaust-'+s+'-'+i,'dark',dark,[[s*(.27+i*.21),2.45,-.25,.1],[s*(.55+i*.21),3.7-i*.15,-.31,.095]],12);
}

export function nitroWarrior(t){
 const {oval,path,plate,ring,eye,spike,stack}=t,green='#438772',light='#63a08b',dark='#363640',horn='#b5aa90';
 path('nitro-dark-muscular-core','dark',dark,[[0,1.1,0,.29,.27],[-.03,1.72,.02,.35,.3],[-.08,2.26,0,.5,.34],[-.07,2.6,-.03,.44,.28]],20);
 for(const s of sides){
  stack('nitro-green-pectoral-'+s,'body',green,[[-.06+s*.2,2.21,.29,.12,.07],[-.06+s*.28,2.33,.3,.28,.16],[-.06+s*.34,2.49,.23,.27,.15],[-.06+s*.42,2.61,.14,.14,.07]],18);
  path('nitro-raised-pectoral-lip-'+s,'body',light,[[-.06+s*.05,2.29,.4,.017],[-.06+s*.25,2.23,.46,.022],[-.06+s*.45,2.43,.29,.018]],10);
  path('nitro-long-green-abdominal-flange-'+s,'body',green,[[s*.34,2.02,.27,.055],[s*.22,1.93,.36,.065],[s*.08,1.89,.38,.045]],12);
  path('nitro-green-lower-abdominal-flange-'+s,'body',green,[[s*.3,1.83,.24,.055],[s*.19,1.67,.33,.06],[s*.11,1.56,.31,.035]],12);
  const sh=[s*.62,2.53,-.01];
  path('nitro-dark-shoulder-muscle-'+s,'dark',dark,[[s*.41,2.55,0,.3],[s*.7,2.51,.01,.34],[s*.81,2.32,.08,.26]],18);
  path('nitro-huge-black-pauldron-'+s,'dark',dark,[[s*.38,2.66,-.02,.2,.22],[s*.67,2.83,-.04,.36,.31],[s*.99,2.7,.0,.31,.3],[s*1.13,2.51,.05,.04,.23]],14);
  plate('nitro-pauldron-blade-tip-'+s,'dark',dark,[[0,.28],[s*.43,.34],[s*.67,.12],[s*.25,-.04]],[s*.56,2.61,.12],[0,0,-s*.08],.18);
  for(let i=0;i<4;i++)path('nitro-sculpted-shoulder-ridge-'+s+'-'+i,'body','#45464d',[[s*(.46+i*.1),2.72-i*.03,.25,.03],[s*(.56+i*.1),2.78-i*.04,.24,.035],[s*(.72+i*.1),2.66-i*.025,.25,.015]],8);
  path('nitro-shoulder-tan-horn-'+s,'accent',horn,[[s*.77,2.63,.18,.12],[s*.83,2.89,.16,.11],[s*.79,3.14,.12,.005]],12);
  const near=s===1,el=near?[.94,2.01,.29]:[-.86,1.95,.09],hand=near?[.99,1.44,.86]:[-1.13,1.3,.35];
  path((near?'upper-arm-1-':'')+'nitro-dark-upper-arm-'+s,'body',green,[[s*.61,2.39,.07,.22],[...el,.22]],16);
  oval('nitro-elbow-joint-'+s,'dark',dark,el,[.21,.21,.19]);
  const p=near?'gauntlet-1-nitro':'nitro-far-gauntlet';
  path(p+'-black-piston-forearm','dark',dark,[[...el,.32,.29],[(el[0]+hand[0])*.5,(el[1]+hand[1])*.5,(el[2]+hand[2])*.5,.37,.31],[...hand,.2,.18]],18);
  for(let i=0;i<6;i++){
   const a=(i/5-.5)*PI*.84,dx=sin(a)*.25,z=cos(a)*.2;
   path(p+'-lengthwise-rib-'+i,'body','#484a52',[[el[0]+dx,el[1]-.05,el[2]+z,.04],[hand[0]+dx*.8,hand[1]+.12,hand[2]+z*.8,.035]],10);
  }
  const h=near?'hand-1-nitro-green-mechanical-hand':'nitro-green-mechanical-hand--1';
  path(h+'-palm','body',green,[[hand[0],hand[1]+.12,hand[2],.21,.14],[hand[0],hand[1]-.04,hand[2]+.1,.26,.15],[hand[0],hand[1]-.19,hand[2]+.12,.2,.1]],14);
  for(let i=0;i<4;i++){
   const x=hand[0]+(i-1.5)*.12;
   path(h+'-finger-'+i,'body',green,[[x,hand[1]-.14,hand[2]+.14,.06],[x+(i-1.5)*.04,hand[1]-.36,hand[2]+.24,.055],[x+(i-1.5)*.06,hand[1]-.47,hand[2]+.2,.035]],10);
   oval(h+'-round-knuckle-'+i,'body',light,[x,hand[1]-.12,hand[2]+.25],[.065,.07,.035]);
  }
  path(h+'-opposing-thumb','body',green,[[hand[0]-.19,hand[1]+.03,hand[2]+.06,.08],[hand[0]-.37,hand[1]-.1,hand[2]+.2,.065],[hand[0]-.4,hand[1]-.25,hand[2]+.19,.035]],12);
  const knee=s<0?[-.57,.69,.14]:[.44,.66,.49],foot=s<0?[-.55,.14,.12]:[.6,.14,.61];
  path('nitro-dark-articulated-thigh-'+s,'dark',dark,[[s*.23,1.34,.0,.28],[...knee,.29]],18);
  path('nitro-long-green-thigh-shields-'+s,'body',green,[[s*.25,1.38,.19,.23,.17],[s*.42,1.21,.27,.33,.2],[knee[0],knee[1]+.17,knee[2]+.11,.3,.18],[knee[0],knee[1]-.02,knee[2]+.14,.17,.11]],18);
  path('nitro-thigh-raised-center-keel-'+s,'body',light,[[s*.27,1.4,.35,.045],[s*.38,1.16,.46,.055],[knee[0],knee[1]+.13,knee[2]+.29,.03]],10);
  for(let i=0;i<3;i++)path('nitro-groin-muscle-fold-'+s+'-'+i,'body','#557d67',[[s*.14,1.24-i*.13,.21,.055],[s*.33,1.23-i*.13,.22,.07],[s*.4,1.12-i*.12,.17,.035]],10);
  path('nitro-black-shin-'+s,'dark',dark,[[...knee,.23],[...foot,.16]],16);oval('nitro-black-foot-'+s,'dark',dark,[foot[0],.14,foot[2]+.08],[.24,.14,.34]);
  oval('nitro-green-knee-cap-'+s,'body',green,[knee[0],knee[1],knee[2]+.13],[.15,.2,.12]);
 }
 for(let row=0;row<2;row++)plate('nitro-wide-articulated-dark-abdominal-plate-'+row,'dark',dark,[[-.36,.14],[-.23,-.09],[0,-.17],[.23,-.09],[.36,.14],[.13,.08],[0,-.02],[-.13,.08]],[0,2.12-row*.25,.32],undefined,.1);
 oval('nitro-central-green-abdominal-shield','body',green,[0,1.61,.31],[.13,.17,.08]);
 path('nitro-near-hip-enveloping-green-carapace','body','#497e68',[[.36,1.34,-.16,.21,.26],[.66,1.14,-.12,.43,.38],[.86,.68,-.08,.43,.35],[.96,.4,.0,.34,.28]],20);
 path('nitro-hip-carapace-silver-terminal-rim','accent','#a1b4a9',[[.88,.59,-.02,.4,.32],[.96,.4,.0,.35,.28],[.98,.33,.01,.3,.24]],20);
 plate('nitro-dark-pointed-codpiece','dark',dark,[[-.24,.24],[0,.34],[.24,.23],[.12,-.33],[0,-.43],[-.1,-.31]],[0,1.24,.31],undefined,.11);
 path('nitro-green-horned-helmet','body',green,[[-.08,2.65,.11,.14,.18],[-.09,2.84,.13,.23,.24],[-.09,3.07,.04,.24,.25],[-.09,3.4,-.01,.12,.15]],12);
 plate('nitro-black-face','dark',dark,[[-.19,.14],[-.08,.08],[0,.12],[.1,.07],[.19,.14],[.14,-.12],[0,-.25],[-.14,-.11]],[-.09,2.84,.36],undefined,.05);
 path('nitro-blocky-protruding-green-jaw','body','#527f6a',[[-.09,2.63,.24,.11,.12],[-.09,2.63,.39,.13,.1],[-.09,2.73,.46,.09,.07]],10);
 for(const s of sides){
  path('nitro-carved-helmet-brow-'+s,'body',light,[[-.09+s*.05,2.93,.36,.07],[-.09+s*.17,3.12,.22,.085],[-.09+s*.12,3.38,.09,.055]],12);
  path('nitro-huge-tan-horns-'+s,'accent',horn,[[-.09+s*.2,3.08,.02,.19],[-.09+s*.48,3.31,-.02,.17],[-.09+s*.87,3.64,-.03,.12],[-.09+s*1.15,3.68,.03,.06],[-.09+s*1.39,3.58,.08,.004]],16);
  path('nitro-horn-growth-ridge-'+s,'dark','#9b937e',[[-.09+s*.29,3.12,.15,.012],[-.09+s*.56,3.37,.11,.014],[-.09+s*1.0,3.65,.08,.008]],8);
  eye('nitro-small-orange-eye-'+s,[-.09+s*.12,2.91,.4],'#de6a28',.045);
  path('nitro-small-downward-face-tusk-'+s,'accent',horn,[[-.09+s*.18,2.84,.36,.065],[-.09+s*.25,2.77,.43,.05],[-.09+s*.26,2.62,.49,.005]],10);
  path('nitro-paired-exhausts-'+s,'accent','#a6b0ab',[[s*.1,3.12,-.15,.085],[s*.19,3.82+(s===-1?.08:0),-.27,.083]],14);
  ring('nitro-exhaust-terminal-lip-'+s,'dark','#656f70',[s*.19,3.82+(s===-1?.08:0),-.27],.083,.014,[PI/2,.12,0]);
 }
}

export function turboWarrior(t){
 const {oval,path,plate,ring,eye,spike,box}=t,red='#b83840',silver='#c6d0cc',dark='#252a34',brown='#81744a';
 path('turbo-narrow-black-waist','dark',dark,[[0,1.17,0,.23,.24],[-.02,1.68,0,.29,.3],[-.1,2.22,-.03,.42,.33]],18);
 path('turbo-massive-curved-red-cuirass','body',red,[[-.02,1.74,.06,.32,.29],[-.12,2.2,.02,.5,.38],[-.13,2.6,-.01,.5,.34],[-.12,2.76,-.06,.29,.24]],20);
 plate('turbo-silver-chest-v','accent',silver,[[-.11,.57],[.11,.63],[.28,.43],[.16,-.35],[-.15,-.5],[-.26,-.37],[-.09,-.25]],[-.16,2.12,.4],[0,-.05,-.05],.09);
 plate('turbo-chest-inset-gray-panel','dark','#88978e',[[-.07,.45],[.08,.5],[.17,.35],[.09,-.25],[-.1,-.35],[-.16,-.26],[-.05,-.15]],[-.16,2.12,.455],[0,-.05,-.05],.018);
 plate('turbo-wide-lower-chest-silver-edge','accent',silver,[[-.53,.1],[-.19,-.12],[.3,.15],[.55,.3],[.39,-.07],[-.08,-.32],[-.46,-.2]],[-.05,1.89,.29],[0,-.09,0],.1);
 oval('turbo-large-round-gold-chest-light','accent','#ded29b',[-.33,2.63,.35],[.14,.16,.06],[0,0,-.15]);ring('turbo-chest-light-silver-rim','accent',silver,[-.33,2.63,.39],.155,.019,[0,0,-.15]);
 oval('turbo-small-gold-chest-light','accent','#cab983',[-.45,2.3,.39],[.075,.09,.035]);
 for(const s of sides){
  const near=s===1,sh=near?[.68,2.74,.02]:[-.66,2.48,-.07];
  path('turbo-red-turbine-shoulders-'+s,'body',red,near?[[.46,2.55,.0,.33,.32],[.7,2.94,-.09,.43,.4],[.88,3.39,-.16,.32,.31]]:[[-.42,2.57,-.1,.31,.3],[-.72,2.55,-.11,.39,.33],[-.98,2.37,-.08,.24,.24]],20);
  if(near){
   oval('turbo-turbine-cavity-1','dark','#172420',[.83,3.19,.19],[.19,.25,.06],[0,0,.33]);ring('turbo-dark-turbine-opening-1','dark','#485234',[.83,3.19,.2],.21,.032,[0,0,.33],[.85,1.15,1]);
   path('turbo-near-shoulder-silver-rim','accent',silver,[[.43,2.53,.21,.03],[.77,2.62,.34,.034],[1.02,2.87,.2,.026]],10);
  }else{
   oval('turbo-dark-turbine-opening--1','dark','#37432a',[-.95,2.4,.14],[.12,.08,.04]);
   for(let i=0;i<4;i++)ring('turbo-far-shoulder-exhaust-band-'+i,'accent','#b8c2b9',[-.64,2.72+i*.055,-.11],.19-i*.009,.02,[PI/2,0,0]);
  }
  const el=near?[.86,2.25,.27]:[-.8,1.95,.0],hand=near?[1.02,1.96,.99]:[-1.0,1.18,.3];
  path((near?'upper-arm-1-':'')+'turbo-dark-arm-'+s,'dark',dark,[[...sh,.25],[...el,.25],[...hand,.18]],18);
  if(near){
   path('gauntlet-1-turbo-massive-brown-piston-glove','accent',brown,[[...el,.38,.32],[.96,2.13,.69,.44,.37],[...hand,.37,.31]],22);
   for(let i=0;i<9;i++){
    const a=(i/8-.5)*PI,dx=sin(a)*.34,z=cos(a)*.31;
    path('gauntlet-1-turbo-longitudinal-glove-rib-'+i,'dark','#49462f',[[el[0]+dx,el[1]-.05,el[2]+z,.018],[hand[0]+dx,hand[1]-.04,hand[2]+z*.85,.017]],8);
   }
   for(let i=0;i<3;i++){
    const x=.69+i*.285,dy=i===0?-.12:.12;
    path('gauntlet-1-turbo-huge-silver-blade-cuffs-'+i,'accent',silver,[[x,2.38+dy,.65,.065,.045],[x+.05,2.31+dy,1.0,.09,.05],[x+.08,1.98+dy,1.29,.085,.045],[x+.04,1.62+dy,1.43,.05,.027],[x-.025,1.43+dy,1.45,.004,.004]],14);
    path('gauntlet-1-turbo-raised-blade-keel-'+i,'body','#edf0e3',[[x,2.34+dy,.73,.015],[x+.06,2.23+dy,1.13,.019],[x+.07,1.95+dy,1.35,.015],[x+.015,1.59+dy,1.45,.004]],8);
   }
   plate('gauntlet-1-turbo-large-outside-silver-thumb','accent',silver,[[0,.2],[.18,.35],[.24,.04],[.13,-.46],[-.01,-.65],[-.1,-.27]],[.59,2.05,.87],[0,-.22,-.22],.14);
  }else{
   path('turbo-red-forearm-casing--1','body',red,[[...el,.28,.24],[-.97,1.53,.16,.3,.25],[...hand,.19,.17]],18);
   plate('turbo-far-forearm-silver-point','accent',silver,[[-.12,.33],[.1,.31],[.15,-.24],[0,-.43],[-.1,-.25]],[-1.01,1.39,.29],[0,0,-.2],.09);
   oval('turbo-dark-gloved-hand--1','dark',dark,[-1.02,1.04,.38],[.19,.2,.14]);for(let i=0;i<3;i++)spike('turbo-far-hand-blade-'+i,silver,[-1.03+(i-1)*.09,.99,.43],[-1.03+(i-1)*.13,.76,.53],.045);
  }
  const knee=near?[.48,.72,.26]:[-.49,.67,.03],foot=near?[.73,.14,.58]:[-.67,.14,.22];
  path('turbo-narrow-black-leg-'+s,'dark',dark,[[s*.23,1.22,0,.2],[...knee,.19],[...foot,.13]],16);
  plate('turbo-angular-olive-hip-armor-'+s,'dark','#4c5646',[[0,.34],[s*.26,.16],[s*.43,-.34],[s*.23,-.45],[-s*.14,.12]],[s*.28,1.14,.22],[0,0,-s*.13],.19);
  path('turbo-red-shin-armor-'+s,'body',red,[[...knee,.22,.2],[(knee[0]+foot[0])*.5,.41,(knee[2]+foot[2])*.5,.28,.24],[...foot,.19,.16]],18);
  oval('turbo-red-pointed-foot-'+s,'body',red,[foot[0],.13,foot[2]+.08],[.23,.13,.32]);
 }
 plate('turbo-red-codpiece','body',red,[[-.16,.15],[.17,.15],[.11,-.36],[.2,-.44],[-.1,-.44],[-.06,-.13]],[0,1.17,.32],undefined,.09);
 path('turbo-red-belt','body',red,[[-.32,1.36,.27,.055],[-.03,1.41,.4,.06],[.35,1.4,.32,.055]],12);for(const s of sides)box('turbo-gold-belt-buckle-'+s,'accent','#c9ba72',[s*.19,1.4,.4],[.1,.08,.035],[0,0,-s*.1]);
 path('turbo-low-central-silver-exhaust','accent','#aab4ae',[[0,1.43,-.22,.17],[.04,.5,-.23,.17]],16);ring('turbo-low-exhaust-terminal-rim','dark','#687971',[.04,.5,-.23],.17,.024,[PI/2,0,0]);
 path('turbo-red-long-helmet','body',red,[[-.14,2.75,.07,.13,.15],[-.2,3.04,.0,.17,.17],[-.26,3.43,-.08,.19,.17],[-.24,3.61,-.1,.1,.12]],18);
 oval('turbo-tiny-black-visor','dark','#18252b',[-.14,2.8,.21],[.16,.075,.03]);for(const s of sides)eye('turbo-yellow-eye-'+s,[-.14+s*.07,2.81,.243],'#dddc92',.027);
 plate('turbo-silver-faceguard','accent',silver,[[-.11,.04],[0,-.02],[.11,.04],[.07,-.07],[0,-.09],[-.07,-.07]],[-.14,2.73,.21],undefined,.025);
 path('turbo-red-head-crest','body',red,[[-.25,3.45,-.09,.14,.14],[-.24,3.63,-.1,.07,.1]],14);
}

export function debrisDragon(t){
 const {oval,path,plate,spike,eye,surface}=t,silver='#d3e2e0',pale='#edf1e9',green='#214e58',navy='#587791';
 path('debris-crouching-silver-body','body',silver,[[0,.91,-.02,.24,.26],[-.04,1.55,0,.38,.29],[-.08,2.1,-.04,.42,.3],[.1,2.49,.03,.2,.17]],18);
 path('debris-long-spear-snout','body',silver,[[.1,2.47,.12,.19,.17],[.17,2.65,.32,.22,.17],[.34,2.46,.65,.13,.1],[.6,2.11,1.0,.009,.009]],16);
 oval('debris-dark-open-mouth','dark','#2e353d',[.25,2.4,.59],[.11,.1,.08]);path('jaw-debris-long-mandible','body','#b5cfd4',[[.13,2.45,.27,.12],[.34,2.28,.67,.075],[.58,2.1,.96,.006]],12);
 oval('debris-central-orange-chest-orb','accent','#b86a36',[-.05,1.88,.3],[.25,.25,.15]);
 path('debris-curved-silver-chest-orb-rim','body',pale,[[-.31,1.91,.3,.037],[-.23,1.65,.39,.038],[.1,1.62,.41,.035],[.22,1.85,.34,.032]],12);
 for(const s of sides){
  eye('debris-red-eye-'+s,[.14+s*.15,2.58,.44],'#c8402a',.038);
  path('debris-swept-skull-horn-'+s,'body',pale,[[.1+s*.16,2.66,.09,.09,.07],[s*.27,3.03,-.02,.13,.075],[s*.31,3.4,-.12,.1,.05],[s*.44,3.69,-.15,.004,.004]],14);
  plate('debris-dark-green-cranial-inlay-'+s,'accent',green,[[0,.02],[s*.12,.38],[s*.23,.47],[s*.25,.09],[s*.12,-.08]],[.1+s*.11,2.65,.13],[0,-s*.22,-s*.15],.045);
  path('debris-long-swept-cheek-fin-'+s,'body',silver,[[.12+s*.14,2.56,.21,.07],[s*.4,2.83,-.02,.11],[s*.65,3.32,-.1,.005]],12);
  const shoulder=[s*.38,2.12,.12];oval('debris-orange-shoulder-orbs-'+s,'accent','#c47c42',shoulder,[.25,.27,.16]);
  path('debris-silver-shoulder-rim-'+s,'body',pale,[[s*.17,2.03,.18,.033],[s*.31,2.37,.13,.04],[s*.58,2.31,.01,.034]],12);
  const near=s===-1,el=near?[-.64,1.94,.32]:[.66,2.15,.14],hand=near?[-.9,1.99,.87]:[1.02,2.33,.4];
  path('debris-sinewy-silver-arm-'+s,'body',silver,[[s*.4,2.11,.01,.17],[...el,.16],[...hand,.14]],16);
  oval('debris-claw-hand-'+s,'body',silver,hand,near?[.25,.23,.14]:[.18,.21,.15],[0,0,near?.15:0]);
  if(near){
   for(let i=0;i<4;i++){
    const x=hand[0]+(i-1.5)*.12,up=(i-1.5)*.08;
    path('debris-long-hand-talon--1-'+i,'body',pale,[[x,hand[1]+up,.94,.06],[x-.11,hand[1]+.12+up,1.15,.06],[x-.22,hand[1]+.09+up,1.36,.033],[x-.28,hand[1]-.04+up,1.42,.004]],12);
    oval('debris-near-palm-knuckle-'+i,'body',pale,[x,hand[1]+up,1.0],[.075,.09,.045]);
   }
   path('debris-long-near-thumb','body',silver,[[-.75,1.91,.87,.075],[-.64,1.79,1.08,.07],[-.65,1.65,1.31,.035],[-.72,1.65,1.41,.004]],12);
  }else for(let i=0;i<4;i++){const y=hand[1]+(i-1.5)*.09;path('debris-long-hand-talon-1-'+i,'body',pale,[[1.04,y,.43,.06],[1.14,y+.045,.53,.06],[1.04,y+.1,.63,.03]],10);}
  const knee=near?[-.38,1.05,.05]:[.49,1.27,.23],foot=near?[-.54,.49,.32]:[.69,.78,.62];
  path('debris-folded-silver-haunch-'+s,'body',silver,[[s*.23,1.13,-.1,.23],[...knee,.31],[...foot,.12]],18);
  oval('debris-near-folded-thigh-armor-'+s,'body',pale,knee,[.29,.28,.23]);
  plate('debris-green-swept-knee-fin-'+s,'accent',green,[[0,.25],[s*.35,.49],[s*.28,-.07],[s*.03,-.27],[-s*.2,-.04]],[knee[0]+s*.08,knee[1]-.11,knee[2]+.2],[0,0,-s*.17],.12);
  for(let i=0;i<3;i++)spike('debris-silver-foot-talon-'+s+'-'+i,pale,[foot[0]+(i-1)*.1,foot[1],foot[2]+.08],[foot[0]+(i-1)*.16,foot[1]-.17,foot[2]+.37],.06,'body');
  const root=[s*.25,2.24,-.23],outer=1.53;
  const upper=q=>2.67+.67*sin(q*PI/2)+.18*sin(q*PI),lower=q=>2.24-.47*q+.25*sin(q*PI*5)**2;
  const at=(q,v,back=false)=>{
   const top=upper(q),bottom=lower(q),y=top+(bottom-top)*v;
   return [s*(.25+(outer-.25)*q),y,-.29+.12*sin(q*PI)*sin(v*PI)+(back?-.015:.015),.95+.12*sin(q*PI*5)**2+.08*(1-v)];
  };
  path('wing-'+s+'-debris-dark-ribbed-wings-leading-bone','body',silver,[[...root,.09],[s*.65,3.17,-.27,.075],[s*1.1,3.45,-.29,.06],[s*1.54,3.33,-.29,.016]],14);
  // Two opaque, oppositely wound surfaces and closed edges make a real thin shell.
  for(let panel=0;panel<5;panel++){
   const start=.012+panel*.988/5,span=.988/5;
   surface('wing-'+s+'-debris-dark-ribbed-wings-membrane-'+panel,'accent',navy,14,10,(u,v)=>at(start+span*u,v));
   surface('wing-'+s+'-debris-navy-membrane-reverse-'+panel,'accent',navy,14,10,(u,v)=>at(start+span*u,1-v,true));
   for(const v of [0,1])surface('wing-'+s+'-debris-closed-membrane-edge-'+panel+'-'+v,'accent',navy,14,1,(u,w)=>{const a=at(start+span*u,v,w>.5);return [a[0],a[1],a[2],a[3]];});
   const q=start+span,end=at(q,1);
   path('wing-'+s+'-debris-dark-ribbed-wings-finger-'+panel,'body',silver,Array.from({length:10},(_,i)=>{const u=i/9,p=at(.43+(q-.43)*u,u);return [p[0],p[1]-.055*u,p[2]+.045,.034-.027*u];}),10);
   path('wing-'+s+'-debris-membrane-fold-'+panel,'accent','#6c8ca2',Array.from({length:8},(_,i)=>{const u=i/7,p=at(.43+(q-.43)*u-.018,u);return [p[0],p[1],p[2]+.027,.012-.006*u];}),8);
  }
  for(const q of [.012,1])surface('wing-'+s+'-debris-closed-membrane-end-'+q,'accent',navy,10,1,(v,w)=>at(q,v,w>.5));
  spike('wing-'+s+'-debris-upper-hook',pale,[s*.79,3.34,-.26],[s*.85,3.7,-.31],.07,'body');
 }
 path('debris-curled-ivory-tail','body',silver,[[0,1.0,-.24,.19],[-.47,.73,-.42,.15],[-.95,.79,-.32,.1],[-1.17,1.13,-.23,.045]],14);
 for(let i=0;i<3;i++)spike('debris-tail-green-fin-'+i,green,[-.47-i*.19,.77,-.33],[-.7-i*.24,1.1-i*.04,-.34],.11);
 for(let i=0;i<4;i++)for(const s of sides)path('debris-curved-silver-abdominal-rib-'+s+'-'+i,'body',pale,[[s*.03,1.12+i*.16,.28,.035],[s*.23,1.17+i*.16,.32,.05],[s*.34,1.29+i*.16,.14,.024]],10);
 for(let i=0;i<3;i++)plate('debris-segmented-belly-'+i,'body','#b1d1d5',[[-.17,.1],[0,-.14],[.17,.1],[0,.035]],[0,1.17+i*.16,.29],undefined,.05);
}
