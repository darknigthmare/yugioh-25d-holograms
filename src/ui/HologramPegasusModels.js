import * as THREE from 'three';
import { sculptor, soften } from './HologramSculpt.js';

// The front illustration is the authority for visible silhouettes and props.
// shortcut: hidden backs are interpreted; replace them when turnarounds exist.
const rows = [
  ['53183600', 'blue-eyes-toon-dragon', 'dragon', '#36a4c5', '#e3eff4', '#277bbb', 'dragon-burst'],
  ['65458948', 'toon-mermaid', 'aquatic', '#dd956f', '#9acae9', '#1d71ae', 'water'],
  ['91842653', 'toon-summoned-skull', 'fiend', '#b6c8a9', '#2b315b', '#e7dc32', 'lightning'],
  ['38369349', 'manga-ryu-ran', 'dragon', '#c55c29', '#5752bd', '#2b9ba8', 'dragon-flame'],
  ['64631466', 'relinquished', 'fiend', '#17636c', '#d2d3bb', '#a8cf4e', 'dark-magic'],
  ['63519819', 'thousand-eyes-restrict', 'fiend', '#614252', '#b9aa89', '#e1be3b', 'dark-magic'],
  ['27125110', 'thousand-eyes-idol', 'fiend', '#608044', '#3b46a4', '#ec9b2b', 'dark-magic'],
  ['38247752', 'dark-eyes-illusionist', 'magician', '#b28c43', '#276535', '#9b9baa', 'dark-magic'],
  ['59383041', 'toon-alligator', 'aquatic', '#319d41', '#d4c784', '#23242d', 'impact'],
  ['65570596', 'red-archery-girl', 'aquatic', '#e7b888', '#6459b7', '#363553', 'water'],
  ['55763552', 'dragon-piper', 'magician', '#714e99', '#d6d44a', '#45cda4', 'dark-magic'],
  ['88979991', 'killer-needle', 'insect', '#292d48', '#dbb63c', '#b05397', 'pincer'],
  ['62762898', 'parrot-dragon', 'dragon', '#308b43', '#d3a239', '#4695c7', 'dragon-burst'],
  ['99261403', 'dark-rabbit', 'beast', '#171943', '#3985a7', '#72c5dd', 'impact'],
  ['28546905', 'illusionist-faceless-mage', 'magician', '#d65846', '#51b5b7', '#d2b563', 'dark-magic'],
  ['2964201', 'ryu-ran', 'dragon', '#ece1af', '#718fc8', '#f3dd28', 'dragon-flame']
];
const HEAD_POSES = {
 'blue-eyes-toon-dragon':{pivot:[-.3,2.81,.36],yaw:-.7,hinge:[-.3,2.72,.35],parts:/^(?:toon-dragon-(?:oversized-head|open-mouth|broad-upper-snout|eye-|silver-armored-brow|swept-temple-ridge|cheek-horn|upper-fang|crown-blade|nostril)|jaw-toon-dragon)/},
 'toon-summoned-skull':{pivot:[0,2.71,.19],yaw:-.3,hinge:[0,2.52,.23],parts:/^(?:toon-skull-(?:oversized-cranium|open-mouth|manic-eye|red-ring-pupil|curving-horn|upper-teeth|nasal-hole)|jaw-toon-skull)/},
 'manga-ryu-ran':{pivot:[-.15,2.83,.41],yaw:-.55,parts:/^manga-ryu-ran-(?:head|big-snout|smiling-mouth|grin-tooth|eye-|nostril|horn|cap)/}
};
function headMatrix(spec){return new THREE.Matrix4().makeTranslation(...spec.pivot)
 .multiply(new THREE.Matrix4().makeRotationY(spec.yaw)).multiply(new THREE.Matrix4().makeTranslation(...spec.pivot.map(n=>-n)));}
function jawFrame(id){
 const spec=HEAD_POSES[id];if(!spec?.hinge)return {};
 return {jawFrame:Object.freeze({pivot:Object.freeze(new THREE.Vector3(...spec.hinge).applyMatrix4(headMatrix(spec)).toArray()),axis:Object.freeze([Math.cos(spec.yaw),0,-Math.sin(spec.yaw)])})};
}
export const PEGASUS_MODEL_PROFILES = Object.freeze(Object.fromEntries(rows.map(([code,id,family,body,accent,eye,attack]) => [code,Object.freeze({
  id,family,body,accent,eye,attack,anatomy:'pegasus-'+id,referenceArt:'/cards/cropped/'+code+'.jpg',
  bodyMetalness: ['blue-eyes-toon-dragon','relinquished'].includes(id)?.35:.025,
  bodyRoughness: ['blue-eyes-toon-dragon','relinquished'].includes(id)?.32:.64,
  accentMetalness: ['blue-eyes-toon-dragon','relinquished'].includes(id)?.42:.08,
  accentRoughness: .43,darkMetalness:.02,
  ...jawFrame(id),
  ...( ['blue-eyes-toon-dragon','toon-summoned-skull','manga-ryu-ran','parrot-dragon','killer-needle','ryu-ran'].includes(id)
    ? {flight:Object.freeze({root:.43,shoulder:2.28,hingeY:2.91,hingeZ:.56,stroke:.24,rise:-1})}:{}),
  illustrationFigures:id==='illusionist-faceless-mage'?3:1,
  referenceLimit:'single-front-illustration; hidden surfaces interpreted'
})])));

const sides=[-1,1], {PI,sin,cos}=Math;
function tools(build,profile){
  const {sphere,rod}=build,spec=HEAD_POSES[profile.id],posed=spec&&headMatrix(spec);
  function part(name,geometry,mat,position=[0,0,0],scale=[1,1,1],rotation=[0,0,0],tint){
    if(spec?.parts.test(name)){
      geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale)));
      geometry.applyMatrix4(posed);build.part(name,geometry,mat,[0,0,0],undefined,undefined,tint);
    }else build.part(name,geometry,mat,position,scale,rotation,tint);
  }
  const {sweep,stack,surface}=sculptor({part});
  function oval(name,mat,color,at,radii,rotation=[0,0,0]){
    part(name,new THREE.SphereGeometry(1,20,12),mat,at,radii,rotation,color);
  }
  function path(name,mat,color,points,radius=.05){
    const list=points.map((p,i)=>[...p,Array.isArray(radius)?radius[i]:radius]);
    sweep(name,mat,color,soften(list),10);
  }
  function plate(name,mat,color,points,at=[0,0,0],thickness=.055,rotation=[0,0,0]){
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1});g.translate(0,0,-thickness/2);
    part(name,g,mat,at,undefined,rotation,color);
  }
  function arc(name,mat,color,at,r,tube=.035,scale=[1,1,1]){
    part(name,new THREE.TorusGeometry(r,tube,8,32),mat,at,scale,[0,0,0],color);
  }
  function eye(name,x,y,z,w=.13,h=.2,color='#3c91be',white=true){
    oval(name+'-socket','dark','#20222d',[x,y,z],[w*1.1,h*1.1,.055]);
    if(white)oval(name+'-white','accent','#e8f4ee',[x,y,z+.035],[w,h,.052]);
    oval(name+'-iris','eye',color,[x+w*.1,y-h*.09,z+.083],[w*.5,h*.62,.027]);
    oval(name+'-pupil','dark','#111724',[x+w*.17,y-h*.08,z+.105],[w*.22,h*.43,.016]);
    oval(name+'-glint','eye','#ffffff',[x-w*.1,y+h*.24,z+.12],[w*.13,h*.12,.008]);
  }
  function claw(name,base,tip,color='#d9e3e7',r=.08){
    const mid=base.map((v,i)=>(v+tip[i])/2+(i===1?.035:0));
    sweep(name,'accent',color,soften([[...base,r],[...mid,r*.62],[...tip,.006]]),10);
  }
  function hand(name,at,color='#dddfea',spread=.22,open=false){
    const [x,y,z]=at;oval(name+'-palm','body',color,at,[.18,.19,.11]);
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*.084,dy=open?.26:.08;
      path(name+'-finger-'+i,'body',color,[[x+dx,y+.06,z],[x+dx*(open?1.6:1),y+dy,z+.03],[x+dx*(open?1.9:1),y+dy+.12,z+.075]],[.05,.047,.021]);
    }
    path(name+'-thumb','body',color,[[x-.12,y-.04,z],[x-spread,y+.02,z+.03],[x-spread-.03,y+.12,z+.05]],[.07,.06,.025]);
  }
  function batWing(side,color='#4c3766',tip=1.48,y=3.45){
    const prefix='wing-'+side+'-';
    const points=[[side*.4,2.25],[side*.72,y-.38],[side*tip,y],[side*(tip-.1),2.72],[side*1.05,2.93],[side*.89,2.31],[side*.65,2.64]];
    const shape=new THREE.Shape();shape.moveTo(...points[0]);
    shape.quadraticCurveTo(side*.55,y-.21,side*tip,y);
    shape.quadraticCurveTo(side*(tip-.035),y-.44,...points[3]);
    shape.quadraticCurveTo(side*(tip-.39),3.0,...points[4]);
    shape.quadraticCurveTo(side*.98,2.52,...points[5]);
    shape.quadraticCurveTo(side*.69,2.7,...points[6]);
    shape.quadraticCurveTo(side*.46,2.58,...points[0]);shape.closePath();
    const membrane=new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false,curveSegments:8,steps:1});
    membrane.translate(0,0,-.0275);part(prefix+'scalloped-membrane',membrane,'body',[0,0,-.32],undefined,undefined,color);
    for(const [i,p]of[points[1],points[2],points[4]].entries())path(prefix+'finger-'+i,'accent',color,[[side*.42,2.3,-.25],[side*.68,2.86,-.3],[p[0],p[1],-.32]],[.095,.055,.012]);
  }
  return {part,sphere,rod,oval,path,plate,arc,eye,claw,hand,batWing,sweep,stack,surface};
}

function toonDragon(t){
  const {oval,path,plate,eye,claw,batWing,arc,sweep}=t,blue='#39a1bd',pale='#d5edf0';
  oval('toon-dragon-rounded-belly','body',blue,[.18,1.44,.02],[.64,.8,.45]);
  for(let i=0;i<7;i++)oval('toon-dragon-belly-plate-'+i,'accent',i%2?'#92cad5':'#b4dce2',[.13,1.03+i*.147,.43],[.37-i*.015,.103,.08]);
  path('toon-dragon-curled-neck','body',blue,[[.25,1.91,-.12],[.62,2.45,-.08],[.38,2.95,.04],[-.2,2.93,.19]],[.34,.34,.29,.26]);
  oval('toon-dragon-oversized-head','body',blue,[-.3,2.81,.36],[.59,.48,.42]);
  oval('toon-dragon-open-mouth','dark','#23252c',[-.27,2.63,.69],[.45,.37,.11],[-.08,0,-.2]);
  oval('jaw-toon-dragon-red-tongue','body','#cc3c2d',[-.23,2.43,.79],[.23,.12,.045]);
  path('jaw-toon-dragon-lower-rim','body',blue,[[-.7,2.64,.66],[-.51,2.25,.67],[-.11,2.24,.74],[.12,2.51,.7]],[.1,.12,.12,.06]);
  oval('toon-dragon-broad-upper-snout','body',blue,[-.37,2.98,.61],[.49,.22,.33]);
  for(const s of sides){
    eye('toon-dragon-eye-'+s,-.29+s*.25,3.15,.62,s<0?.21:.17,s<0?.28:.23,'#2c7cb4');
    sweep('toon-dragon-silver-armored-brow-'+s,'accent',pale,soften([
      [-.31+s*.09,3.26,.68,.06,.04],[-.3+s*.27,3.39,.63,.1,.07],[-.3+s*.44,3.29,.43,.09,.07],[-.29+s*.5,2.99,.37,.025,.02]
    ]),12);
    path('toon-dragon-swept-temple-ridge-'+s,'body',blue,[[-.3+s*.16,3.27,.1],[-.21+s*.32,3.59,-.02],[-.2+s*.35,3.75,-.16]],[.1,.07,.008]);
    claw('toon-dragon-cheek-horn-'+s,[-.3+s*.42,2.87,.5],[-.28+s*.75,3.0,.62],pale,.13);
    oval('toon-dragon-haunch-'+s,'body',blue,[s*.58,1.18,.13],[.37,.37,.34]);
    oval('toon-dragon-foot-'+s,'body',blue,[s*.78,.91,.48],[.4,.2,.4]);
    for(let i=0;i<3;i++)claw('toon-dragon-foot-claw-'+s+'-'+i,[s*.78+(i-1)*.19,.94,.69],[s*.85+(i-1)*.23,.83,1.08],pale,.12);
    path('toon-dragon-arm-'+s,'body',blue,[[s*.47,2.09,.12],[s*.86,1.92,.38],[s*.74,1.7,.58]],[.23,.22,.19]);
    oval('toon-dragon-fist-'+s,'body',blue,[s*.76,1.67,.68],[.28,.25,.23]);
    for(let i=0;i<3;i++)claw('toon-dragon-hand-claw-'+s+'-'+i,[s*.75+(i-1)*.14,1.73,.78],[s*.77+(i-1)*.18,1.43,1.0],pale,.09);
    batWing(s,blue,1.42,3.68);
  }
  for(let i=0;i<4;i++){
    const x=-.64+i*.23;
    claw('toon-dragon-upper-fang-'+i,[x,2.79,.84],[x+.035,2.58+(i%2)*.03,.87],pale,.065);
    claw('jaw-toon-dragon-lower-fang-'+i,[x+.05,2.33,.79],[x+.07,2.48+(i%2)*.025,.83],pale,.052);
  }
  for(let i=0;i<3;i++)plate('toon-dragon-crown-blade-'+i,'accent',pale,[[-.12,0],[.03,.57-i*.07],[.15,.04]],[.01+i*.14,3.17,-.05]);
  path('toon-dragon-tail','body',blue,[[.24,1.1,-.28],[.77,.64,-.64],[1.08,.72,-.82],[1.22,1.08,-.63]],[.25,.19,.1,.008]);
  arc('toon-dragon-nostril','dark','#154056',[-.51,2.99,.91],.042,.012,[1,.65,1]);
}

function shell(t,toon){
  const {surface,path,oval,eye}=t,outer=toon?'#b49aa9':'#a35c2e',inner=toon?'#665063':'#68402d',rim=toon?'#ebe2df':'#efd093';
  // A scalloped, double-sided closed clam, not a flat circle behind a figure.
  for(const front of [false,true])for(const skin of [false,true]){
    const z=skin?.06:0;
    surface((toon?'toon-':'')+'mermaid-shell-'+(front?'lower':'upper')+(skin?'-inside':'-outside'),'body',skin?inner:outer,48,14,(u,v)=>{
      const a=u*2*PI,r=(.012+.988*v)*(1+.075*cos(a*12));
      return [1.45*r*sin(a),front?.55+.26*r*cos(a):1.72+1.3*r*cos(a),
        front?.13+.61*r*r+z:-.42+.45*r*r+z,.83+.17*cos(a*12)**2];
    });
  }
  for(const front of [false,true]){
    const points=[];for(let i=0;i<=96;i++){const a=i/96*2*PI,r=1+.075*cos(a*12);points.push([1.45*r*sin(a),front?.55+.26*r*cos(a):1.72+1.3*r*cos(a),front?.8:.1]);}
    path((toon?'toon-':'')+'mermaid-shell-'+(front?'lower':'upper')+'-rolled-rim','accent',rim,points,.035);
  }
  if(toon)for(const s of sides){
    const x=s<0?-.85:.23,y=s<0?3.2:3.46;
    oval('toon-shell-eye-stalk-'+s,'body',outer,[x,y,-.12],[.28,.4,.11],[0,0,-s*.2]);
    eye('toon-shell-looking-eye-'+s,x,y+.02,.0,.22,.31,'#4e8ebb');
  }
}
function mermaid(t,toon){
  const {oval,path,plate,eye,claw}=t,skin=toon?'#d38b68':'#e0b583',hair=toon?'#74a656':'#3e9678',blue=toon?'#589dc2':'#666cc1';
  shell(t,toon);
  path('mermaid-curved-scaled-tail','body',blue,[[.17,1.18,.16],[-.27,.83,.31],[-.78,.65,.44],[-1.08,.47,.47],[-1.05,.24,.52]],[.3,.32,.27,.15,.07]);
  for(let row=0;row<8;row++)for(let col=0;col<4;col++){
    const x=-.09-row*.123+(col-1.5)*.09,y=1.04-row*.082;
    oval('mermaid-tail-scale-'+row+'-'+col,'body',row%2?'#7db7d2':blue,[x,y,.55+row*.008],[.072,.075,.026]);
  }
  for(const s of sides)plate('mermaid-tail-fluke-'+s,'accent','#b0d7ef',[[0,0],[s*.32,.16],[s*.34,-.08],[s*.12,-.2]],[ -1.05,.3,.56],.045);
  path('mermaid-waist','body',skin,[[.18,1.04,.18],[.18,1.37,.21],[0,1.67,.25]],[.24,.21,.33]);
  oval('mermaid-hair-back','body',hair,[.2,2.13,-.04],[.52,.9,.25],[0,0,.1]);
  oval('mermaid-face','body',skin,[-.03,2.13,.37],[.27,.34,.18],[0,0,-.1]);
  for(const s of sides){
    oval('mermaid-shell-bodice-'+s,'accent','#b8d7e8',[s*.19,1.61,.48],[.2,.19,.085]);
    for(let i=0;i<3;i++)path('mermaid-bodice-rib-'+s+'-'+i,'accent','#dfedf3',[[s*.19,1.47,.53],[s*.19+(i-1)*.07,1.62,.565],[s*.19+(i-1)*.1,1.75,.52]],.012);
    eye('mermaid-eye-'+s,-.03+s*.115,2.18,.535,toon?.075:.055,toon?.11:.082,toon?'#151d26':'#254a4b');
    path('mermaid-upper-eyelash-'+s,'dark','#1a2631',[[ -.03+s*.05,2.24,.583],[-.03+s*.13,2.3,.57],[-.03+s*.2,2.27,.56]],.011);
    path('mermaid-pointed-front-hair-'+s,'body',hair,[[s*.06,2.49,.33],[s*.14,2.42,.45],[s*.28,2.18,.44],[s*.35,1.96,.29]],[.07,.08,.08,.015]);
    for(let i=0;i<4;i++){
      const x=s*(.11+i*.09),bottom=1.3+i*.06;
      path('mermaid-long-hair-lock-'+s+'-'+i,'body',i%2?hair:'#69ac88',[[s*.06,2.54,.21],[x,2.26,.24],[x+s*.2,1.82,.12],[x+s*.22,bottom,.04]],[.07,.12,.11,.015]);
    }
  }
  oval('mermaid-small-nose','body',skin,[-.03,2.105,.559],[.028,.044,.035]);
  path('mermaid-red-smile','body','#b5483b',[[-.095,2.03,.536],[-.025,2.006,.558],[.044,2.045,.539]],.014);
  path('mermaid-left-arm-to-cheek','body',skin,[[-.28,1.7,.27],[-.48,1.52,.48],[-.3,2.03,.56]],[.11,.12,.085]);
  oval('mermaid-cheek-resting-hand','body',skin,[-.25,2.0,.59],[.11,.2,.075],[0,0,.2]);
  path('mermaid-right-reaching-arm','body',skin,[[.28,1.74,.22],[.48,1.31,.45],[.12,1.08,.8]],[.12,.115,.09]);
  oval('mermaid-bow-gripping-hand','body',skin,[.1,1.11,.81],[.14,.13,.09]);
  for(let i=0;i<4;i++){
    path('mermaid-bow-gripping-finger-'+i,'body',skin,[[.02+i*.052,1.17,.85],[.015+i*.052,1.03,.96],[.06+i*.052,1.015,.96]],[.031,.03,.017]);
    path('mermaid-cheek-resting-finger-'+i,'body',skin,[[-.34+i*.046,1.99,.64],[-.34+i*.046,2.15,.63],[-.32+i*.046,2.18,.6]],[.021,.02,.012]);
  }
  const bow=toon?'#df7775':'#c8442b';
  path('mermaid-curved-red-bow','body',bow,[[-.8,2.47,.69],[-.58,1.75,.9],[.03,1.1,.85],[.67,.58,.86],[1.21,.36,.78]],[.055,.065,.09,.07,.045]);
  path('mermaid-taut-bowstring','accent','#dfd8bc',[[-.8,2.47,.69],[-.16,1.37,.87],[1.21,.36,.78]],.008);
  path('mermaid-arrow-shaft','accent','#98cfeb',[[-.11,1.12,.72],[.41,2.25,.5]],.018);
  plate('mermaid-arrowhead','accent','#b6ddf1',[[0,.18],[-.11,-.06],[.1,-.06]],[.45,2.36,.5],.045,[0,0,-.4]);
  for(let i=0;i<6;i++)oval('mermaid-bow-gold-inlay-'+i,'accent','#d3b451',[-.6+i*.26,1.99-i*.28,.955],[.033,.061,.018],[0,0,.4]);
}

function toonSkull(t){
  const {oval,path,eye,claw,batWing,arc}=t,bone='#b2c7aa',ink='#242343';
  oval('toon-skull-black-torso','body',ink,[0,1.74,0],[.61,.63,.36]);
  for(let i=0;i<5;i++)for(const s of sides)path('toon-skull-rib-'+s+'-'+i,'body',bone,[[0,1.37+i*.18,.36],[s*.29,1.39+i*.18,.41],[s*.49,1.59+i*.16,.23]],[.055,.073,.04]);
  oval('toon-skull-oversized-cranium','body',bone,[0,2.71,.19],[.48,.46,.34]);
  oval('toon-skull-open-mouth','dark','#13152b',[.07,2.44,.51],[.3,.34,.07]);
  path('jaw-toon-skull-lower-mandible','body',bone,[[-.23,2.52,.49],[-.19,2.14,.49],[.15,2.09,.54],[.36,2.42,.49]],[.07,.09,.09,.035]);
  for(const s of sides){
    eye('toon-skull-manic-eye-'+s,s*.205,2.79,.5,.133,.233,'#ded72a',false);
    oval('toon-skull-red-ring-pupil-'+s,'eye','#d53b21',[s*.2,2.75,.601],[.053,.071,.02]);
    path('toon-skull-curving-horn-'+s,'body',bone,[[s*.29,3.03,.12],[s*.49,3.34,.04],[s*.71,3.19,.15],[s*.76,2.95,.3]],[.17,.16,.1,.009]);
    oval('toon-skull-shoulder-ball-'+s,'accent','#2e3556',[s*.6,s>0?2.36:2.12,-.02],s>0?[.39,.38,.35]:[.31,.3,.27]);
    path('toon-skull-long-arm-'+s,'accent',ink,s>0?[[.62,2.32,0],[.94,2.52,.48],[1.04,2.74,.94]]:[[s*.62,2.11,0],[s*.99,1.75,.27],[s*1.04,1.19,.56]],s>0?[.28,.25,.19]:[.23,.18,.12]);
    if(s>0)oval('toon-skull-near-open-palm','accent',ink,[1.03,2.75,.96],[.28,.26,.16]);
    for(let i=0;i<3;i++)claw('toon-skull-enormous-hand-blade-'+s+'-'+i,s>0?[1.02+(i-1)*.17,2.81,1.04]:[s*.99+(i-1)*.12,1.33,.58],s>0?[1.08+(i-1)*.22,2.33+i*.04,1.28]:[s*(1.12+i*.07),.74+i*.05,.83],bone,s>0?.125:.095);
    path('toon-skull-leg-'+s,'accent',ink,[[s*.26,1.26,0],[s*.42,.63,.03],[s*.55,.27,.38]],[.2,.17,.13]);
    for(let i=0;i<3;i++)claw('toon-skull-foot-claw-'+s+'-'+i,[s*.53+(i-1)*.12,.27,.4],[s*.57+(i-1)*.16,.19,.69],bone,.07);
    batWing(s,ink,1.35,3.47);
  }
  for(let i=0;i<5;i++)claw('toon-skull-upper-teeth-'+i,[-.2+i*.1,2.52,.56],[-.19+i*.1,2.35,.61],bone,.04);
  arc('toon-skull-nasal-hole','dark','#18202b',[0,2.65,.537],.08,.03,[.7,1,1]);
}

function eggDragon(t,toon){
  const {oval,path,plate,eye,claw,batWing}=t,egg=toon?'#534aca':'#e1d3a4',dot=toon?'#81c9e6':'#7394c6',flesh=toon?'#bc5725':'#883438';
  oval('ryu-ran-egg-shell','body',egg,[0,1.42,0],[.89,1.14,.57]);
  for(const [i,x,y,z,rx,ry]of[[0,-.4,1.95,.43,.18,.21],[1,.35,1.63,.53,.24,.24],[2,-.44,1.17,.48,.22,.2],[3,.22,.68,.45,.28,.23],[4,.64,1.06,.39,.19,.2]])oval('ryu-ran-blue-egg-spot-'+i,'accent',dot,[x,y,z],[rx,ry,.026]);
  if(toon){
    oval('manga-ryu-ran-emerging-belly','accent','#9bb9cb',[0,2.0,.29],[.57,.82,.39]);
    plate('manga-ryu-ran-jagged-shell-edge','body',egg,[[-.91,1.8],[-.77,2.2],[-.58,1.89],[-.4,2.14],[-.19,1.8],[.08,1.95],[.34,1.75],[.56,2.08],[.75,1.85],[.93,2.11],[.88,1.59],[-.87,1.55]],[0,0,.46],.075);
    path('manga-ryu-ran-neck','body',flesh,[[.1,2.18,.03],[.14,2.69,.06],[-.1,2.85,.29]],[.36,.33,.31]);
    oval('manga-ryu-ran-head','body',flesh,[-.15,2.83,.41],[.49,.37,.38]);
    oval('manga-ryu-ran-big-snout','body',flesh,[-.3,2.73,.73],[.48,.25,.32]);
    oval('manga-ryu-ran-smiling-mouth','dark','#171b20',[.01,2.62,.83],[.33,.29,.065],[0,0,-.4]);
    for(let i=0;i<7;i++)claw('manga-ryu-ran-grin-tooth-'+i,[.04+(i-3)*.07,2.58+Math.abs(i-3)*.055,.91],[.07+(i-3)*.07,2.48+Math.abs(i-3)*.055,.93],'#e8f3f5',.035);
    for(const s of sides){eye('manga-ryu-ran-eye-'+s,s*.17,3.0,.69,.1,.16,'#3b9297');oval('manga-ryu-ran-nostril-'+s,'dark','#25160f',[-.3+s*.22,2.78,1.01],[.06,.09,.018]);claw('manga-ryu-ran-horn-'+s,[s*.31,3.12,.17],[s*.5,3.46,.27],'#c9e0e6',.12);}
    plate('manga-ryu-ran-cap','body','#414598',[[-.4,0],[-.3,.2],[.24,.22],[.41,.03],[.22,-.1],[.08,.0],[-.05,-.16],[-.16,.01]],[0,3.2,.35]);
  }else{
    plate('ryu-ran-black-zigzag-face','dark','#18151d',[[-.47,1.58],[-.32,1.82],[-.21,1.7],[.02,1.85],[.14,1.68],[.4,1.78],[.32,1.51],[.51,1.35],[.2,1.4],[.08,1.22],[-.09,1.4],[-.35,1.31],[-.28,1.48]],[0,0,.581],.025);
    for(const s of sides)oval('ryu-ran-glowing-eye-'+s,'eye','#ffe431',[s*.15,1.58,.613],[.095,.04,.025],[0,0,s*.3]);
    path('ryu-ran-jagged-crack','dark','#271a1e',[[-.75,1.28,.39],[-.45,1.08,.54],[-.22,1.24,.6],[.07,.97,.59],[.28,1.19,.57],[.54,1.02,.47],[.76,1.24,.35]],.025);
  }
  for(const s of sides){
    oval('ryu-ran-hindleg-'+s,'body',flesh,[s*.75,.47,.12],[.3,.28,.3]);
    for(let i=0;i<3;i++)claw('ryu-ran-foot-claw-'+s+'-'+i,[s*.73+(i-1)*.14,.42,.36],[s*.8+(i-1)*.2,.22,.74],'#c6d9e5',.1);
    if(toon){
      path('manga-ryu-ran-outstretched-arm-'+s,'body',flesh,[[s*.44,2.68,.02],[s*.86,2.64,.18],[s*1.11,2.75,.27]],[.15,.14,.08]);
      oval('manga-ryu-ran-open-hand-'+s,'body',flesh,[s*1.14,2.76,.29],[.16,.11,.08]);
      for(let i=0;i<3;i++)path('manga-ryu-ran-splayed-finger-'+s+'-'+i,'body',flesh,[[s*1.14,2.74+i*.055,.29],[s*(1.29+i*.025),2.74+i*.12,.3],[s*(1.35+i*.025),2.78+i*.15,.27]],[.033,.028,.006]);
    }
    else for(let i=0;i<3;i++)claw('ryu-ran-shell-gripping-claw-'+s+'-'+i,[s*.59+(i-1)*.105,1.58,.44],[s*.57+(i-1)*.11,1.3,.65],'#c6d9e5',.065);
    batWing(s,toon?flesh:'#7f2b36',toon?1.25:1.15,toon?3.5:2.72);
  }
}

function illusionBody(t,restrict){
  const {oval,path,plate,eye,claw,arc,stack}=t,skin=restrict?'#694457':'#17606c',bone=restrict?'#ae9a7d':'#d6d3bc';
  stack('relinquished-tapered-conical-pedestal','body',skin,[[0,.14,0,.035,.035],[0,.47,0,.19,.17],[0,.88,0,.39,.34],[0,1.02,0,.54,.39]],24);
  for(let i=0;i<5;i++)arc('relinquished-pedestal-ring-'+i,'accent',bone,[0,.32+i*.115,.13+i*.026],.08+i*.048,.02,[1,.3,1]);
  oval('relinquished-torso','body',skin,[0,1.92,0],[.6,.89,.35]);
  oval('relinquished-chest-mouth-depth','dark','#171419',[0,1.68,.36],[.42,.43,.08]);
  arc('relinquished-large-circular-maw','accent',bone,[0,1.68,.405],.435,.095,[1,1,.65]);
  for(let i=0;i<14;i++){const a=i*2*PI/14;path('relinquished-maw-radial-ridge-'+i,'body',bone,[[sin(a)*.37,1.68+cos(a)*.37,.49],[sin(a)*.3,1.68+cos(a)*.3,.48]],.023);}
  oval('relinquished-single-eye-head','body',skin,[0,2.67,.31],[.35,.32,.28]);
  eye('relinquished-millennium-eye',0,2.7,.59,.22,.135,restrict?'#c2a145':'#b9d947',false);
  arc('relinquished-eye-emblem-upper','accent',restrict?'#c4ab63':'#b9d947',[0,2.7,.62],.2,.027,[1.25,.62,1]);
  path('relinquished-crooked-neck','body',skin,[[0,2.48,.04],[.2,2.91,.0],[.03,3.03,.12],[0,2.77,.37]],[.25,.26,.23,.21]);
  for(const s of sides){
    path('relinquished-lateral-shoulder-'+s,'body',skin,[[s*.29,2.6,-.05],[s*.76,2.72,-.04],[s*1.05,2.43,.01]],[.34,.36,.26]);
    path('relinquished-long-arm-'+s,'body',skin,[[s*1.03,2.48,.01],[s*1.12,1.92,.07],[s*.93,1.27,.31]],[.24,.2,.12]);
    for(let i=0;i<3;i++)claw('relinquished-sickle-finger-'+s+'-'+i,[s*.95+(i-1)*.12,1.4,.38],[s*(1.08+i*.035),.92+i*.08,.69],bone,.085);
    for(let i=0;i<3;i++){const y=1.57+i*.3;arc('relinquished-forearm-emblem-'+s+'-'+i,'accent',bone,[s*1.03,y,.24],.13,.022,[1.1,1.1,1]);oval('relinquished-forearm-jewel-'+s+'-'+i,'accent',restrict?'#668c99':'#6d8b42',[s*1.03,y,.29],[.064,.064,.03]);}
    plate('relinquished-raised-horn-fan-'+s,'body',restrict?'#5c3c4b':'#303534',[[s*.26,2.99],[s*.31,3.75],[s*.79,3.89],[s*1.16,3.46],[s*.82,3.09]],[0,0,-.25],.14);
    for(let j=0;j<4;j++)path('relinquished-horn-fan-vein-'+s+'-'+j,'accent',bone,[[s*.3,3.06,-.15],[s*(.45+j*.16),3.35+j*.055,-.15]],.023);
    path('relinquished-ivory-body-tracery-'+s,'accent',bone,[[s*.17,2.72,.24],[s*.37,2.55,.3],[s*.49,2.23,.28],[s*.3,2.05,.36]],[.038,.052,.04,.027]);
    if(restrict){
      // Many eyes are painted into the visible flesh, not extra floating heads.
      for(let j=0;j<9;j++){const x=s*(.24+(j%3)*.24),y=2.28+Math.floor(j/3)*.43,z=.34-(j%3)*.045;eye('restrict-inset-eye-'+s+'-'+j,x,y,z,.055,.035,'#d7bd4c');}
      for(let j=0;j<4;j++)eye('restrict-horn-eye-'+s+'-'+j,s*(.42+j*.17),3.4+(j%2)*.12,-.15,.053,.031,'#d7bd4c');
    }
  }
  if(restrict){oval('restrict-recessed-idol-face','body','#7d617a',[0,3.11,.12],[.15,.21,.1]);for(const s of sides)claw('restrict-crown-prong-'+s,[s*.17,3.0,.13],[s*.24,3.48,.13],bone,.055);}
}

function idol(t){
  const {oval,path,plate,eye}=t;
  oval('idol-green-many-eyed-oval','body','#5d793c',[0,1.89,0],[.81,1.16,.42]);
  for(let row=0;row<5;row++)for(let col=0;col<3+(row%2);col++){
    const x=(col-(2+row%2)/2)*.39,y=1.06+row*.39,z=.16+.28*Math.sqrt(Math.max(0,1-(x/.9)**2-((y-1.9)/1.4)**2));
    eye('idol-embedded-eye-'+row+'-'+col,x,y,z,.113,.082,'#d59a3d');
  }
  for(const s of sides){
    plate('idol-blue-cape-'+s,'accent','#293e9c',[[s*.23,2.83],[s*.66,3.29],[s*.71,2.64],[s*1.03,.84],[s*.6,1.02]],[0,0,-.32],.055);
    path('idol-striped-arm-'+s,'accent','#d1dce5',[[s*.66,2.55,0],[s*1.0,2.63,.02],[s*1.09,2.39,.14]],[.12,.12,.1]);
    oval('idol-purple-glove-'+s,'body','#9943b0',[s*1.07,2.28,.19],[.15,.2,.12]);
    path('idol-striped-leg-'+s,'accent','#c4d2da',[[s*.45,.94,.01],[s*.56,.59,.11],[s*.67,.33,.22]],[.13,.13,.11]);
    oval('idol-purple-boot-'+s,'body','#8d419b',[s*.69,.28,.31],[.22,.22,.3]);
    for(let j=0;j<3;j++)oval('idol-arm-orange-band-'+s+'-'+j,'body','#b67d60',[s*(.71+j*.14),2.57,.026],[.05,.13,.12]);
  }
  path('idol-striped-cone-crown','accent','#cedce5',[[0,2.98,0],[0,3.31,0],[0,3.58,0]],[.22,.13,.006]);
  for(let j=0;j<2;j++)oval('idol-crown-copper-band-'+j,'body','#af7866',[0,3.08+j*.2,.04],[.17-j*.06,.047,.14-j*.05]);
}

function darkIllusionist(t){
  const {oval,path,plate,eye,hand,stack}=t;
  stack('dark-illusionist-gold-torso','body','#c6a05a',[[0,.91,0,.41,.26],[0,1.28,0,.34,.29],[0,1.88,0,.5,.33],[0,2.37,0,.6,.31]],18);
  for(const s of sides){
    plate('dark-illusionist-green-cape-'+s,'accent','#205c37',[[s*.2,2.7],[s*.57,3.21],[s*.73,2.87],[s*1.12,2.72],[s*.56,2.33],[s*.96,.35],[s*.36,.24]],[0,0,-.35],.07);
    path('dark-illusionist-forward-arm-'+s,'body','#b89451',[[s*.5,2.27,0],[s*.89,2.12,.36],[s*.94,2.06,.73]],[.24,.18,.14]);
    hand('dark-illusionist-purple-open-hand-'+s,[s*.94,2.08,.85],'#6057b2',.24,true);
  }
  oval('dark-illusionist-striped-puffed-waist','body','#73509d',[0,.83,.03],[.59,.3,.35]);
  for(let i=0;i<9;i++)path('dark-illusionist-waist-black-stripe-'+i,'dark','#171324',[[ -.5+i*.125,.85,.23],[ -.46+i*.115,.65,.25]],.028);
  oval('dark-illusionist-round-gold-face','body','#ad8a4d',[0,2.82,.13],[.34,.35,.27]);
  eye('dark-illusionist-single-emblem-eye',0,2.8,.397,.25,.13,'#989aa0');
  for(const s of sides)path('dark-illusionist-side-horn-'+s,'body','#b94924',[[s*.23,2.95,.04],[s*.52,3.06,.02],[s*.7,3.09,0]],[.11,.074,.006]);
  path('dark-illusionist-tall-horn','body','#b94924',[[0,3.03,.02],[0,3.45,-.03],[0,3.93,-.12]],[.18,.12,.006]);
  for(let i=0;i<4;i++)oval('dark-illusionist-horn-black-band-'+i,'dark','#171923',[0,3.15+i*.17,.11-i*.026],[.16-i*.027,.044,.035]);
  for(let i=0;i<4;i++){
    const y=1.13+i*.32;
    eye('dark-illusionist-torso-eye-sigil-'+i,0,y,.34,.18-i*.016,.09,'#25252a',false);
  }
  path('dark-illusionist-green-collar','accent','#88b44c',[[-.28,2.62,.24],[-.29,2.36,.39],[0,2.21,.44],[.29,2.36,.39],[.28,2.62,.24]],.075);
}

function alligator(t){
  const {oval,path,eye,claw,plate}=t,green='#329d44';
  oval('alligator-sitting-body','body',green,[0,1.26,.02],[.56,.74,.43]);
  oval('alligator-ivory-belly','accent','#d5cb93',[0,1.18,.38],[.38,.66,.11]);
  for(let i=0;i<5;i++)path('alligator-belly-ridge-'+i,'dark','#a49c6a',[[-.31, .75+i*.2,.45],[0,.71+i*.2,.5],[.31,.75+i*.2,.45]],.018);
  oval('alligator-large-grinning-head','body',green,[0,2.24,.24],[.79,.51,.5]);
  oval('alligator-black-grin','dark','#273331',[0,2.09,.65],[.66,.26,.12]);
  oval('alligator-broad-upper-snout','body','#49a549',[-.07,2.31,.56],[.74,.21,.37]);
  path('jaw-alligator-lower-lip','body',green,[[-.69,2.16,.58],[-.3,1.87,.69],[.25,1.87,.72],[.68,2.19,.59]],[.075,.09,.09,.05]);
  for(let i=0;i<12;i++){
    const x=-.59+i*.106,y=2.13-.1*(1-(x/.7)**2);
    claw('alligator-grinning-tooth-'+i,[x,y+.095,.75],[x+.035,y-.02,.79],'#e9eee2',.044);
  }
  for(const s of sides){
    oval('alligator-raised-eye-hill-'+s,'body',green,[s*.35,2.64,.18],[.25,.4,.22]);
    eye('alligator-googly-eye-'+s,s*.35,2.69,.38,.16,.25,'#101920');
    oval('alligator-splayed-foot-'+s,'body',green,[s*.54,.5,.34],[.39,.2,.38]);
    for(let i=0;i<3;i++)claw('alligator-tan-toenail-'+s+'-'+i,[s*.57+(i-1)*.17,.5,.55],[s*.57+(i-1)*.21,.4,.81],'#ccae65',.075);
    path('alligator-axe-holding-arm-'+s,'body',green,[[s*.43,1.68,.13],[s*.65,1.12,.44],[-.27+s*.18,1.11,.72]],[.17,.16,.15]);
    oval('alligator-gripping-hand-'+s,'body',green,[-.26+s*.17,1.12,.76],[.23,.16,.12]);
  }
  path('alligator-curled-tail','body',green,[[.27,.9,-.31],[.95,.74,-.45],[1.18,1.23,-.33],[1.05,1.79,-.27],[.92,1.83,-.2]],[.23,.18,.11,.065,.006]);
  path('alligator-axe-wooden-handle','body','#a7793c',[[-.57,.56,.75],[-.97,1.66,.75]],.075);
  plate('alligator-axe-steel-blade','accent','#9cb0c1',[[-1.0,1.62],[-1.36,1.91],[-1.4,1.36],[-1.14,1.17],[-1.01,1.36]],[0,0,.77],.08);
  for(let i=0;i<3;i++)path('alligator-axe-binding-'+i,'dark','#5a442d',[[-1.08,1.54-i*.06,.83],[-.84,1.49-i*.06,.83]],.014);
}

function piper(t){
  const {oval,path,arc,eye,hand}=t;
  oval('piper-round-pot-body','body','#6f4a91',[0,1.19,0],[.78,.87,.43]);
  oval('piper-double-turban','body','#75549b',[0,2.68,-.06],[.66,.57,.36]);
  for(let i=0;i<3;i++)arc('piper-turban-stitched-roll-'+i,'body',i%2?'#654583':'#8c69af',[0,2.45+i*.21,.02],.5-i*.055,.08,[1,.7,.7]);
  oval('piper-blue-face','body','#3186a2',[0,2.35,.29],[.38,.29,.15]);
  eye('piper-single-forehead-eye',0,2.47,.45,.14,.08,'#4aa788');
  for(const s of sides){
    path('piper-curved-gold-moustache-'+s,'accent','#d7d95c',[[s*.07,2.24,.47],[s*.35,2.29,.46],[s*.31,2.53,.39]],[.06,.11,.06]);
    path('piper-cyan-pipe-arm-'+s,'body','#22a6c4',[[s*.48,1.74,.02],[s*1.15,1.83,.07],[s*1.36,1.91,.07]],[.13,.15,.1]);
    arc('piper-arm-gold-cuff-'+s,'accent','#d9cd4b',[s*.66,1.76,.18],.22,.057,[.7,1,1]);
    hand('piper-white-flute-hand-'+s,[s*.2,1.98,.53],'#e6e9e9',.18,false);
  }
  path('piper-yellow-flute','accent','#e0dd49',[[0,2.26,.47],[.08,1.53,.7]],[.045,.055]);
  oval('piper-flute-bell','accent','#e1d62d',[.08,1.43,.73],[.14,.19,.12]);
  for(let i=0;i<5;i++)oval('piper-flute-finger-hole-'+i,'dark','#4c4a24',[.018+i*.009,2.16-i*.105,.57+i*.017],[.017,.02,.012]);
  for(let i=0;i<3;i++)arc('piper-pot-gold-ring-'+i,'accent','#d7d04c',[0,.78+i*.26,.34],.5-i*.03,.047,[1,.6,1]);
}

function needle(t){
  const {oval,path,plate,claw,eye}=t;
  oval('needle-striped-abdomen','body','#d6ae35',[0,1.25,.0],[.54,.79,.43],[.25,0,-.2]);
  for(let i=0;i<5;i++)path('needle-dark-abdomen-stripe-'+i,'dark','#252a43',[[-.46+i*.03,.83+i*.22,.11],[0,.73+i*.23,.45],[.41+i*.007,.94+i*.19,.12]],.074);
  oval('needle-thorax','body','#272c4b',[0,2.15,.02],[.43,.48,.34]);
  oval('needle-yellow-crowned-head','body','#282d45',[0,2.68,.2],[.39,.35,.33]);
  for(const s of sides){
    oval('needle-purple-compound-eye-'+s,'body','#a04f92',[s*.27,2.7,.4],[.17,.24,.12]);
    for(let j=0;j<8;j++){const a=j*2.399;oval('needle-compound-eye-facet-'+s+'-'+j,'body','#ba6aa8',[s*.27+sin(a)*.09,2.7+cos(a)*.14,.508],[.025,.035,.008]);}
    for(let i=0;i<3;i++){
      const y=2.45-i*.29;
      path('needle-articulated-leg-'+s+'-'+i,'body','#3e4053',[[s*.3,y,.06],[s*(.72+i*.06),y-.1,.28],[s*(.79+i*.02),y-.62,.44],[s*(.59+i*.09),y-.82,.56]],[.055,.061,.045,.009]);
      for(let j=0;j<3;j++)claw('needle-leg-barb-'+s+'-'+i+'-'+j,[s*(.78+i*.02),y-.27-j*.11,.43],[s*(.89+i*.02),y-.31-j*.11,.47],'#6c7180',.024);
    }
    plate('wing-'+s+'-needle-long-veined-wing','accent','#a2bdc7',[[s*.2,2.6],[s*.49,3.96],[s*1.37,3.77],[s*.66,2.91]],[0,0,-.22],.025);
    for(let j=0;j<5;j++)path('wing-'+s+'-needle-wing-vein-'+j,'dark','#3a4e5e',[[s*.24,2.64,-.18],[s*(.51+j*.16),3.77-j*.02,-.18]],.009);
  }
  claw('needle-long-steel-stinger',[0,.65,.16],[-.37,.03,.69],'#b3c2c8',.15);
  for(let i=0;i<5;i++)oval('needle-gold-head-mark-'+i,'accent','#d4b52d',[-.22+i*.11,2.82,.469],[.04,.09,.015],[0,0,(i-2)*.3]);
}

function parrot(t){
  const {oval,path,plate,eye,claw,batWing}=t,green='#318b45';
  oval('parrot-dragon-round-chest','body',green,[0,1.52,-.04],[.55,.79,.42]);
  for(let i=0;i<6;i++)oval('parrot-dragon-tan-belly-plate-'+i,'accent','#d2a27b',[0,1.02+i*.19,.37],[.35-i*.015,.12,.075]);
  oval('parrot-dragon-large-parrot-head','body',green,[-.09,2.65,.15],[.52,.5,.38]);
  eye('parrot-dragon-visible-blue-eye',-.32,2.75,.48,.17,.21,'#2a8bce');
  path('parrot-dragon-hooked-gold-beak','accent','#d3a137',[[-.15,2.6,.45],[-.58,2.62,.7],[-.75,2.41,.71],[-.55,2.25,.61]],[.22,.26,.19,.008]);
  oval('parrot-dragon-open-mouth','dark','#3c2343',[-.03,2.39,.48],[.21,.24,.13]);
  for(let i=0;i<7;i++)plate('parrot-dragon-orange-crest-feather-'+i,'body',i%2?'#bd4526':'#e87828',[[0,0],[.06,.71-i*.035],[.15,.15]],[ -.4+i*.13,2.98,-.02],.06,[0,0,-.45+i*.14]);
  for(const s of sides){
    batWing(s,green,1.45,3.8);
    path('parrot-dragon-hind-leg-'+s,'body',green,[[s*.35,1.0,.02],[s*.64,.65,.15],[s*.76,.44,.47]],[.26,.28,.16]);
    for(let i=0;i<3;i++)claw('parrot-dragon-large-blue-talon-'+s+'-'+i,[s*.73+(i-1)*.14,.42,.51],[s*.81+(i-1)*.19,.28,.91],'#9dc9e1',.1);
    oval('parrot-dragon-green-fist-'+s,'body',green,[s*.55,1.21,.46],[.21,.25,.18]);
  }
  path('parrot-dragon-long-tail','body',green,[[0,1.01,-.35],[.64,.89,-.58],[1.12,1.2,-.64],[1.35,1.36,-.6]],[.24,.17,.08,.008]);
}

function rabbit(t){
  const {oval,path,plate,eye,hand}=t,navy='#151640',tan='#c58259',blue='#25799c';
  oval('rabbit-lean-body','body',navy,[0,1.79,0],[.37,.59,.26]);
  plate('rabbit-blue-gold-waistcoat-border','accent','#c1a14a',[[-.4,2.2],[-.25,1.75],[-.35,1.07],[0,.9],[.35,1.07],[.25,1.75],[.4,2.2],[0,2.0]],[0,0,.24],.045);
  plate('rabbit-blue-waistcoat','body',blue,[[-.32,2.1],[-.16,1.7],[-.25,1.13],[0,1.0],[.25,1.13],[.16,1.7],[.32,2.1],[0,1.93]],[0,0,.281],.032);
  oval('rabbit-large-head','body',navy,[0,2.75,.06],[.34,.36,.27]);
  oval('rabbit-long-tan-muzzle','body',tan,[0,2.55,.35],[.37,.25,.18]);
  oval('rabbit-wide-black-grin','dark','#161b29',[0,2.45,.5],[.25,.17,.04]);
  for(let i=0;i<5;i++)path('rabbit-grin-white-tooth-'+i,'accent','#e7e5d6',[[ -.19+i*.09,2.52,.542],[-.17+i*.085,2.38,.542]],[.034,.029]);
  path('rabbit-long-orange-tongue','body','#db7c21',[[.07,2.35,.51],[.03,2.05,.59],[.12,1.96,.6]],[.1,.1,.03]);
  oval('rabbit-small-black-nose','dark','#141825',[0,2.69,.53],[.08,.07,.035]);
  for(const s of sides){
    eye('rabbit-large-blue-eye-'+s,s*.14,2.87,.31,.12,.2,'#52b2ce');
    path('rabbit-long-floppy-ear-'+s,'body',navy,[[s*.2,2.99,-.01],[s*.57,3.69,-.04],[s*.98,3.68,.01],[s*1.07,3.31,.07]],[.14,.18,.2,.12]);
    path('rabbit-rose-inner-ear-'+s,'body','#b26d6d',[[s*.29,3.12,.1],[s*.58,3.56,.12],[s*.93,3.52,.17]],[.044,.09,.055]);
    path('rabbit-exaggerated-bent-leg-'+s,'body',navy,[[s*.24,1.36,-.02],[s*.92,1.1,.0],[s*.43,.62,.2],[s*.73,.31,.41]],[.15,.16,.13,.14]);
    oval('rabbit-long-foot-'+s,'body',navy,[s*.81,.27,.46],[.37,.15,.23],[0,0,s*.2]);
    oval('rabbit-tan-foot-sole-'+s,'body',tan,[s*.81,.19,.59],[.29,.06,.12]);
    path('rabbit-extended-arm-'+s,'body',navy,[[s*.29,2.1,.01],[s*.61,2.0,.35],[s*.88,2.02,.65]],[.12,.115,.12]);
    hand('rabbit-enormous-pale-glove-'+s,[s*.92,2.05,.81],'#a9c5d5',.29,true);
    for(let i=0;i<3;i++)plate('rabbit-whisker-tuft-'+s+'-'+i,'body',navy,[[0,0],[s*.59,.1-i*.1],[s*.19,-.12]],[s*.25,2.6-i*.04,.05],.035);
  }
  path('rabbit-green-dagger-hilt','accent','#6d9e35',[[.22,1.62,.34],[.39,1.39,.35]],.07);
  plate('rabbit-sheathed-dagger','dark','#393647',[[.3,1.39],[.45,1.4],[.55,1.03],[.44,1.06]],[0,0,.31]);
  path('rabbit-small-curled-tail','body',navy,[[-.25,1.2,-.14],[-.6,1.36,-.25],[-.64,1.66,-.16]],[.11,.095,.03]);
}

function faceless(t){
  const {oval,path,plate,eye,hand,stack}=t,gold='#e2c76b',red='#d85c48',aqua='#60bdb8';
  stack('faceless-flared-long-robe','body',red,[[0,.26,0,.69,.35],[0,.8,0,.52,.28],[0,1.5,0,.4,.24],[0,2.24,0,.72,.28],[0,2.63,0,.97,.29]],24);
  for(const s of sides){
    plate('faceless-turquoise-robe-lightning-'+s,'accent',aqua,[[s*.02,.3],[s*.23,.36],[s*.19,1.29],[s*.36,1.72],[s*.26,1.93],[s*.68,2.46],[s*.83,2.48],[s*.54,2.27],[s*.47,2.17],[s*.08,2.31]],[0,0,.308],.03);
    plate('faceless-gold-shoulder-curtain-'+s,'accent','#d6ad4d',[[s*.71,2.47],[s*.85,2.37],[s*.81,.31],[s*.49,.3]],[0,0,-.03],.06);
    for(let i=0;i<7;i++)path('faceless-curtain-fold-'+s+'-'+i,'dark','#876125',[[s*(.56+i*.037),.36,.04],[s*(.73+i*.016),2.4,.04]],.009);
    path('faceless-floating-arm-'+s,'body',gold,[[s*.4,1.36,.18],[s*.56,1.37,.43],[s*.7,1.38,.62]],[.11,.105,.1]);
    hand('faceless-open-five-finger-hand-'+s,[s*.7,1.38,.68],gold,.26,true);
  }
  oval('faceless-neck-collar','accent',gold,[0,2.55,.06],[.52,.15,.3]);
  path('faceless-long-central-neck','body',red,[[0,2.57,.05],[0,2.96,.05]],[.26,.14]);
  oval('faceless-central-featureless-gold-head','body',gold,[0,3.34,.07],[.28,.45,.22]);
  oval('faceless-central-purple-lips','body','#a95388',[0,3.08,.28],[.16,.054,.03]);
  path('faceless-left-woman-neck','body',gold,[[-.57,2.53,.03],[-.61,2.88,.03]],.095);
  oval('faceless-left-woman-brown-hair','body','#ae6934',[-.61,3.01,-.02],[.28,.38,.16]);
  oval('faceless-left-woman-gold-face','body',gold,[-.61,3.0,.11],[.19,.27,.12]);
  for(const s of sides)eye('faceless-left-woman-eye-'+s,-.61+s*.078,3.035,.238,.042,.059,'#51a478');
  for(let i=0;i<6;i++)path('faceless-left-woman-wavy-hair-'+i,'body',i%2?'#b16f39':'#d0ac57',[[ -.85+i*.09,3.25,.02],[-.86+i*.1,2.99,.1],[-.8+i*.09,2.75,.04]],[.045,.05,.024]);
  for(const s of sides)plate('faceless-left-woman-red-bow-'+s,'body','#c85752',[[0,0],[s*.2,.1],[s*.18,-.13]],[ -.61,3.3,.17],.04);
  path('faceless-right-man-neck','body',gold,[[.57,2.52,.01],[.63,2.86,.02]],.09);
  oval('faceless-right-man-gold-profile','body',gold,[.64,3.04,.04],[.2,.3,.17],[0,.42,0]);
  oval('faceless-right-man-blond-swept-hair','body','#d4a755',[.62,3.25,-.02],[.22,.12,.17],[0,0,-.13]);
  oval('faceless-right-man-profile-nose','body',gold,[.84,3.03,.07],[.07,.06,.075]);
  eye('faceless-right-man-visible-eye',.722,3.084,.185,.045,.065,'#528aa4');
  oval('faceless-chest-purple-orb','body','#9e7ea4',[0,2.03,.36],[.27,.29,.055]);
  path('faceless-red-waist-belt','body','#d98b91',[[-.43,1.34,.28],[0,1.3,.31],[.43,1.34,.28]],.065);
}

export function buildPegasusMonsterAnatomy(profile,build){
  if(!profile.anatomy?.startsWith('pegasus-'))return false;
  const t=tools(build,profile);
  switch(profile.id){
    case 'blue-eyes-toon-dragon':toonDragon(t);break;
    case 'toon-mermaid':mermaid(t,true);break;
    case 'red-archery-girl':mermaid(t,false);break;
    case 'toon-summoned-skull':toonSkull(t);break;
    case 'manga-ryu-ran':eggDragon(t,true);break;
    case 'ryu-ran':eggDragon(t,false);break;
    case 'relinquished':illusionBody(t,false);break;
    case 'thousand-eyes-restrict':illusionBody(t,true);break;
    case 'thousand-eyes-idol':idol(t);break;
    case 'dark-eyes-illusionist':darkIllusionist(t);break;
    case 'toon-alligator':alligator(t);break;
    case 'dragon-piper':piper(t);break;
    case 'killer-needle':needle(t);break;
    case 'parrot-dragon':parrot(t);break;
    case 'dark-rabbit':rabbit(t);break;
    case 'illusionist-faceless-mage':faceless(t);break;
    default:return false;
  }
  return true;
}
