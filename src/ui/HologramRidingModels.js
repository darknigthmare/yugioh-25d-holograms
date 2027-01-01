import * as THREE from 'three';
import {sculptor,soften} from './HologramSculpt.js';
import {RIDING_POOL_MODEL_PROFILES,buildRidingPoolAnatomy} from './HologramRidingPoolModels.js';

// Original local card JPEGs, not a reconstruction from a procedural race motif.
// shortcut: the reverse armour is inferred until usable turnarounds are supplied.
export const RIDING_MODEL_PROFILES=Object.freeze({
 ...RIDING_POOL_MODEL_PROFILES,
 '60800381':Object.freeze({id:'junk-warrior',family:'machine',anatomy:'purple-piston-junk-warrior',body:'#67558e',accent:'#d9c384',eye:'#e24d83',attack:'impact',referenceArt:'/cards/cropped/60800381.jpg',bodyMetalness:.5,bodyRoughness:.35,accentMetalness:.64,accentRoughness:.29,darkMetalness:.48,referenceLimit:'single-front-illustration; hidden surfaces interpreted'}),
 '70902743':Object.freeze({id:'red-dragon-archfiend',family:'dragon',anatomy:'crimson-black-ram-dragon',body:'#38303e',accent:'#a52c3b',eye:'#d5392e',attack:'dragon-flame',referenceArt:'/cards/cropped/70902743.jpg',bodyMetalness:.15,bodyRoughness:.53,accentMetalness:.24,accentRoughness:.41,darkMetalness:.08,flight:Object.freeze({root:.36,shoulder:2.41,hingeY:2.98,hingeZ:.5,stroke:.27,rise:-1}),referenceLimit:'single-front-illustration; hidden surfaces interpreted'})
});

const sides=[-1,1],{PI,sin,cos}=Math;
function kit(build){
 const {part,rod}=build,{sweep,stack,surface}=sculptor(build);
 const path=(name,mat,tint,rows,radial=12)=>{
  if(rows[0].length===3){rows=rows.map(p=>[...p,radial<1?radial:.04]);radial=10;}
  sweep(name,mat,tint,soften(rows),radial);
 };
 function oval(name,mat,tint,at,size,rotation=[0,0,0]){part(name,new THREE.SphereGeometry(1,20,12),mat,at,size,rotation,tint);}
 function ring(name,mat,tint,at,r,tube,rotation=[0,0,0],scale=[1,1,1]){part(name,new THREE.TorusGeometry(r,tube,8,32),mat,at,scale,rotation,tint);}
 function plate(name,mat,tint,points,at=[0,0,0],rotation=[0,0,0],depth=.065){
  const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});g.translate(0,0,-depth/2);part(name,g,mat,at,undefined,rotation,tint);
 }
 function claw(name,base,tip,r=.065){path(name,'accent','#c9c4a4',[[...base,r],[(base[0]+tip[0])/2,(base[1]+tip[1])/2+.05,(base[2]+tip[2])/2,r*.65],[...tip,.005]],10);}
 return {part,rod,sweep,stack,surface,path,oval,ring,plate,claw};
}

function junkWarrior(t){
 const {oval,path,stack,ring,plate,rod,surface}=t,purple='#655187',gold='#d8c68a',steel='#72766c',dark='#252a2d';
 stack('junk-warrior-mechanical-core','dark',steel,[[0,1.05,0,.29,.26],[0,1.49,0,.26,.25],[0,2.18,0,.44,.28],[0,2.51,0,.35,.23]],18);
 oval('junk-warrior-purple-hip-casing','body',purple,[0,1.37,.02],[.43,.34,.33]);
 for(let i=0;i<3;i++)plate('junk-warrior-overlapping-abdominal-panel-'+i,'body',purple,[[-.27,.1],[-.26,-.04],[.0,-.12],[.28,-.04],[.29,.1]],[0,1.67+i*.2,.295],[0,0,0],.07);
 plate('junk-warrior-gold-neck-to-chest-plate','accent',gold,[[-.15,0],[-.13,-.49],[.14,-.5],[.17,.03]],[0,2.51,.28]);
 for(const s of sides){
  oval('junk-warrior-steel-shoulder-ball-'+s,'dark',steel,[s*.52,2.41,.03],[.22,.22,.21]);
  const side=s===-1?'near':'far';
  path('junk-warrior-shoulder-outer-shell-'+s,'body',purple,[[s*.32,2.49,.02,.22,.18],[s*.57,2.62,.02,.34,.22],[s*.82,2.47,.07,.29,.2],[s*.88,2.27,.11,.14,.12]]);
  plate('junk-warrior-tall-shoulder-fin-'+s,'body',purple,[[0,0],[s*.28,.69],[s*.4,.65],[s*.38,.1]],[s*.39,2.52,-.13],[0,0,0],.13);
  // The source's nearer gauntlet is foreshortened towards the viewer.
  const elbow=s<0?[-.82,2.19,.53]:[.75,2.02,.08];
  const wrist=s<0?[-.95,2.11,.96]:[1.02,1.56,.36];
  rod('junk-warrior-exposed-upper-arm-'+s,'dark',[s*.57,2.4,.05],elbow,.11,.12,steel);
  for(const off of [-1,1]){
   const a=[s*.57+off*.08,2.35,.13],b=[elbow[0]+off*.07,elbow[1]+.05,elbow[2]];
   rod('junk-warrior-polished-arm-piston-'+s+'-'+off,'accent',a,b,.035,.038,'#b3b7aa');
  }
  path('junk-warrior-hollow-purple-gauntlet-'+s,'body',purple,[[...elbow,.24,.21],[(elbow[0]+wrist[0])/2,(elbow[1]+wrist[1])/2,(elbow[2]+wrist[2])/2,.3,.28],[...wrist,.31,.29]],16);
  ring('junk-warrior-gold-gauntlet-rim-'+s,'accent',gold,wrist,.32,.052,[s<0?.12:.65,s<0?-.2:.42,0]);
  oval('junk-warrior-gauntlet-dark-open-end-'+s,'dark','#13191c',[wrist[0],wrist[1],wrist[2]+.025],[.26,.25,.07]);
  const hand=[wrist[0],wrist[1]-.02,wrist[2]+.13];
  oval('junk-warrior-articulated-steel-palm-'+s,'dark',steel,hand,[.18,.16,.09]);
  for(let i=0;i<4;i++){
   const x=hand[0]+(i-1.5)*.084;
   path('junk-warrior-mechanical-finger-'+s+'-'+i,'dark',steel,[[x,hand[1]+.05,hand[2]+.01,.035],[x+.015,hand[1]-.1,hand[2]+.12,.04],[x+.012,hand[1]-.18,hand[2]+.06,.026]],8);
   oval('junk-warrior-finger-hinge-'+s+'-'+i,'accent','#a1a494',[x+.015,hand[1]-.1,hand[2]+.145],[.031,.035,.018]);
  }
  const knee=s<0?[-.53,.81,.24]:[.64,.98,-.02];
  const foot=s<0?[-.6,.51,.4]:[.76,.69,.5];
  path('junk-warrior-black-thigh-joint-'+s,'dark',dark,[[s*.29,1.39,.02,.2],[...knee,.2]]);
  path('junk-warrior-purple-thigh-armor-'+s,'body',purple,[[s*.34,1.35,.12,.25,.2],[(s*.34+knee[0])/2,1.1,.19,.28,.22],[...knee,.25,.22]]);
  for(let i=0;i<3;i++)plate('junk-warrior-gold-thigh-spur-'+s+'-'+i,'accent',gold,[[0,.12],[s*.19,.0],[s*.13,-.25]],[s*(.45+i*.08),1.25-i*.18,.28]);
  oval('junk-warrior-round-knee-casing-'+s,'body',purple,knee,[.23,.24,.2]);
  path('junk-warrior-purple-shin-'+s,'body',purple,[[...knee,.21,.18],[(knee[0]+foot[0])/2,(knee[1]+foot[1])/2,(knee[2]+foot[2])/2,.2,.17],[...foot,.15,.13]]);
  plate('junk-warrior-wide-steel-skate-'+s,'dark',steel,[[-.19,.13],[-.18,-.07],[.23,-.13],[.32,.04]],[foot[0],foot[1]-.13,foot[2]+.09],[0,0,s*.14],.37);
 }
 oval('junk-warrior-purple-helmet','body',purple,[0,2.96,.03],[.34,.4,.27]);
 plate('junk-warrior-gold-goggle-faceplate','accent',gold,[[-.28,.15],[-.17,.27],[.02,.15],[.17,.27],[.28,.14],[.21,-.19],[0,-.26],[-.21,-.19]],[0,3.0,.246]);
 for(const s of sides){
  oval('junk-warrior-black-goggle-socket-'+s,'dark','#1d2027',[s*.13,3.03,.31],[.1,.1,.041]);
  oval('junk-warrior-pink-goggle-lens-'+s,'eye','#db3980',[s*.13,3.03,.35],[.058,.064,.02]);
  path('junk-warrior-gold-antenna-'+s,'accent',gold,[[s*.2,3.25,.04,.05],[s*.24,3.38,.05,.06],[s*.31,3.35,.08,.008]],10);
 }
 path('junk-warrior-white-face-scarf','accent','#d3e0df',[[-.29,2.84,.23,.09],[0,2.77,.34,.1],[.28,2.84,.23,.08]],12);
 for(let i=0;i<4;i++)path('junk-warrior-scarf-fold-'+i,'dark','#8eaaa9',[[-.23,2.84-i*.04,.3],[0,2.78-i*.04,.39],[.21,2.84-i*.04,.3]],.008);
 for(const s of sides)surface('junk-warrior-flowing-white-scarf-tail-'+s,'accent','#e0e9e9',12,4,(u,v)=>{
  const x=s*(.19+u*1.1),y=2.76+sin(u*PI)*.38+(v-.5)*(.17+.18*u),z=-.35+sin(u*PI*1.7)*.15;
  return [x,y,z,.82+.18*v];
 });
 plate('junk-warrior-long-gold-wing-blade','accent',gold,[[-1.42,.09],[-1.43,.18],[1.39,-.08],[1.45,-.18],[1.18,-.15]],[0,3.13,-.31],[0,0,-.35],.055);
}

function redDragon(t){
 const {part,oval,path,plate,claw,surface}=t,black='#332d3d',red='#962b3b',rim='#c1b98e';
 path('rda-tapered-muscular-body','body',black,[[0,.98,0,.26,.24],[0,1.4,-.01,.38,.31],[0,1.94,-.04,.45,.34],[0,2.3,-.03,.56,.31],[0,2.5,-.05,.34,.28]],18);
 for(let i=0;i<7;i++)plate('rda-crimson-belly-chevron-'+i,'accent',red,[[-.3,.12],[-.25,-.035],[0,-.13],[.25,-.035],[.3,.12],[0,.04]],[0,1.16+i*.18,.3],undefined,.065);
 path('rda-long-forward-neck','body',black,[[0,2.27,-.11,.25],[.18,2.68,-.08,.23],[.13,3.03,.11,.22]],16);
 oval('rda-long-black-skull','body',black,[.1,3.03,.25],[.24,.3,.32]);
 path('rda-serrated-upper-muzzle','accent',red,[[.09,3.04,.35,.2,.14],[.06,2.9,.61,.17,.1],[.01,2.8,.74,.07,.06]],12);
 oval('rda-open-blue-black-mouth','dark','#10242b',[.07,2.78,.53],[.17,.2,.14]);
 path('jaw-rda-pointed-lower-mandible','body',black,[[.07,2.9,.25,.13,.09],[.04,2.62,.53,.13,.09],[.0,2.72,.75,.03,.025]],12);
 for(const s of sides){
  oval('rda-red-eye-'+s,'eye','#e84a28',[.1+s*.19,3.12,.43],[.064,.04,.027],[0,0,s*.28]);
  const horn=new THREE.CatmullRomCurve3([[.1+s*.13,3.2,.11],[.1+s*.42,3.45,-.04],[.1+s*.68,3.29,-.04],[.1+s*.73,2.97,.1],[.1+s*.82,2.78,.2]].map(p=>new THREE.Vector3(...p)));
  const radius=u=>.006+.14*sin((1-u)*PI*.58);
  path('rda-huge-curving-ram-horn-'+s,'accent',rim,Array.from({length:19},(_,i)=>[...horn.getPoint(i/18).toArray(),radius(i/18)]),14);
  for(let i=1;i<15;i++){
   const u=i/16,at=horn.getPoint(u),tangent=horn.getTangent(u);
   const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),tangent));
   part('rda-ram-horn-growth-ring-'+s+'-'+i,new THREE.TorusGeometry(radius(u),.011,6,20),'dark',at.toArray(),undefined,rotation.toArray().slice(0,3),'#76775e');
  }
  for(let i=0;i<4;i++)claw('rda-cheek-frill-'+s+'-'+i,[.1+s*.19,2.92+i*.08,.14],[.1+s*(.38+i*.035),2.82+i*.07,-.04],.047);
  oval('rda-red-shoulder-armor-'+s,'accent',red,[s*.55,2.32,-.05],[.31,.27,.25]);
  claw('rda-shoulder-spike-'+s,[s*.6,2.5,-.08],[s*.78,2.96,-.24],.1);
  path('rda-muscular-upper-arm-'+s,'body',black,[[s*.56,2.25,.02,.22],[s*.83,1.99,.11,.24],[s*.94,1.78,.31,.16]],14);
  path('rda-crimson-forearm-cuff-'+s,'accent',red,[[s*.92,1.84,.3,.18],[s*1.05,1.75,.41,.19],[s*1.15,1.76,.57,.14]],14);
  oval('rda-open-clawed-palm-'+s,'body',black,[s*1.16,1.77,.64],[.18,.16,.12]);
  for(let i=0;i<4;i++)claw('rda-long-ivory-hand-talon-'+s+'-'+i,[s*1.15+(i-1.5)*.077,1.82,.7],[s*1.17+(i-1.5)*.12,1.91,.94],.056);
  const lift=s===1?.5:0,hip=[s*.3,1.16,.0],knee=[s*.55,.84+lift*.65,.21],foot=[s*.59,.2+lift,.38];
  path('rda-dark-muscular-hindleg-'+s,'body',black,[[...hip,.28],[...knee,.26],[...foot,.12]],16);
  oval('rda-red-thigh-plate-'+s,'accent',red,[s*.48,1.0+lift*.5,.24],[.24,.36,.15],[0,0,s*.25]);
  for(let i=0;i<7;i++)path('rda-thigh-red-plate-seam-'+s+'-'+i,'dark','#4c1f2c',[[s*.32,.8+lift*.5+i*.07,.3],[s*.47,.78+lift*.5+i*.07,.4],[s*.64,.83+lift*.5+i*.07,.3]],.013);
  for(let i=0;i<3;i++)claw('rda-ivory-foot-talon-'+s+'-'+i,[s*.6+(i-1)*.1,.22+lift,.42],[s*.64+(i-1)*.16,.11+lift,.73],.065);
  for(let i=0;i<2;i++)claw('rda-shin-side-spur-'+s+'-'+i,[s*.6,.38+lift+i*.15,.28],[s*.76,.45+lift+i*.15,.1],.055);
  const wing='wing-'+s+'-rda';
  path(wing+'-black-armature','body',black,[[s*.35,2.43,-.21,.16],[s*.88,3.49,-.23,.13],[s*1.48,3.62,-.3,.055]],14);
  const lower=u=>2.42-1.6*u+.18*sin(u*PI*5)**2;
  surface(wing+'-continuous-curved-crimson-membrane','accent','#88283b',30,14,(u,v)=>{
   const q=.012+.988*u,upper=2.42+1.24*sin(q*PI/2);
   return [s*(.35+1.19*q),upper+(lower(q)-upper)*v,-.29+sin(q*PI)*sin(v*PI)*.18,.64+.3*(1-v)+.06*cos(q*PI*8)];
  });
  for(let vane=0;vane<4;vane++){
   const q=.28+vane*.235,tip=.35+1.19*q,y=lower(q);
   path(wing+'-rib-'+vane,'body',black,[[s*.49,2.5,-.23,.06],[s*(.72+q*.5),3.17-q*.2,-.1,.05],[s*tip,y,-.28,.012]],10);
   path(wing+'-thin-crimson-edge-'+vane,'accent','#a3424a',[[s*.49,2.5,-.2,.018],[s*(.72+q*.5),3.17-q*.2,-.065,.018],[s*tip,y,-.25,.009]],8);
   claw(wing+'-upper-knuckle-claw-'+vane,[s*(.9+vane*.13),3.49-vane*.025,-.18],[s*(1.13+vane*.13),3.53-vane*.02,.0],.045);
  }
 }
 path('rda-short-crimson-central-crest','accent',red,[[.1,3.2,.01,.08],[.13,3.41,-.09,.055],[.16,3.49,-.13,.006]],12);
 path('rda-long-looped-tail','body',black,[[0,1.1,-.28,.22],[-.6,.67,-.44,.2],[-1.0,.58,-.34,.17],[-1.13,1.04,-.23,.14],[-.92,1.35,-.18,.11],[-.72,1.46,-.05,.07]],14);
 plate('rda-arrowhead-tail-tip','accent',red,[[-.16,-.1],[.09,.07],[.01,.36],[-.22,.12]],[-.73,1.47,-.05],undefined,.08);
 for(let i=0;i<5;i++)plate('rda-crimson-nape-scale-'+i,'accent',red,[[-.07,0],[0,.2],[.07,0]],[.05,2.55+i*.12,-.2-i*.025],undefined,.08);
}

export function buildRidingMonsterAnatomy(profile,build){
 if(profile.anatomy==='purple-piston-junk-warrior'){junkWarrior(kit(build));return true;}
 if(profile.anatomy==='crimson-black-ram-dragon'){redDragon(kit(build));return true;}
 if(buildRidingPoolAnatomy(profile,kit(build)))return true;
 return false;
}
