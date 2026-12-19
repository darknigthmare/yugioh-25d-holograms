import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';
import { buildArmouredToken } from './HologramTokenArmour.js';
import { buildDragonTableau } from './HologramTokenDragons.js';

const sides = [-1, 1];

// Each pose follows the tilt of the eyelids and visible hooves in the local
// illustration. Use a common pivot for every part, including the horn flutes.
const sleepers = new Map([
  ['60764582', [.18, -.19, -.09, 1]],
  ['60764583', [.08, .09, .05, .89]],
  ['73915052', [-.12, -.24, .39, 1]],
  ['73915053', [.31, .16, .33, 1]],
  ['73915054', [-.47, -.62, .27, 1]],
  ['73915055', [-.51, .77, .48, 1]],
]);

function sleepingFleece(tools, profile) {
  const { body, tokenCode, tokenAnatomy } = profile;
  const [pitch, yaw, roll, scale] = sleepers.get(tokenCode);
  const move = new THREE.Matrix4().makeTranslation(0, 1.45, 0)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'ZXY')))
    .scale(new THREE.Vector3(scale, scale, scale));
  const lamb = tokenAnatomy === 'lamb';
  const { orb, spike, arc, part } = studyTools(tools, move);
  orb('token-sheep-round-fleece', [0,0,0], [.93,.94,.9], body, 'body', 0, 24);
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * i / 11, z = Math.cos(a), x = Math.sin(a);
    arc(`token-sheep-wool-tip-${i}`, [[x*.78,-.14,z*.76],[x*.8,-.33,z*.78],[x*.74,-.61,z*.71]], .15,.002,body,'body',8);
  }
  for (const s of sides) {
    const horn = (lamb
      ? [[.491,.251,.434],[.565,-.05,.657],[.824,-.096,.624],[.99,.14,.55],[.92,.41,.5],[.77,.58,.47]]
      : [[.47,.25,.353],[.82,.37,.52],[1,.14,.52],[.93,-.09,.55],[.68,-.1,.67],[.65,.07,.76],[.8,.12,.77]]
    ).map(([x,y,z]) => [x*s,y,z]);
    arc(`token-sheep-curled-horn-${s}`, horn, .24, lamb ? .006 : .075, '#e2bd85','accent',36,14);
    const path = new THREE.CatmullRomCurve3(horn.map(p => new THREE.Vector3(...p)));
    const tilt = lamb ? 'lamb-crescent-horn' : 'sheep-horn';
    for (let j = 1; j < (lamb ? 3 : 8); j++) {
      const t = j / (lamb ? 5 : 8);
      const band = new THREE.TorusGeometry(.24*(1-t) + t*(lamb ? .006 : .075), .008, 5, 14);
      band.lookAt(path.getTangentAt(t));
      part(`token-${tilt}-groove-${s}-${j}`, band, 'accent', path.getPointAt(t).toArray(), undefined, undefined, '#996d51');
    }
    arc(`token-sheep-closed-eye-${s}`,[[s*.34,.07,.842],[s*.244,.045,.879],[s*.131,.071,.898]],.016,.012,'#5d3943','dark');
    for (const z of sides) spike(`token-sheep-tiny-hoof-${s}-${z}`, [s*.34,-.79,z*.33], [s*.34,-.97,z*.36], .115, '#e9c488');
    arc(`token-sheep-crown-tuft-${s}`,[[0,.86,.01],[s*.06,.973,0],[s*.18,1.04,0]],.099,.003,body);
  }
  arc('token-sheep-sleeping-mouth',[[-.073,-.075,.9],[0,-.11,.898],[.073,-.075,.9]],.013,.01,'#6f4242','dark');
}

// Apply a subject transform before batching. This keeps the same five
// materials and GPU rig even for the multi-subject illustrations.
function studyTools(helpers, transform) {
  const part = (name, geometry, role, position, scale = [1,1,1], rotation = [0,0,0], tint) => {
    if (!transform) return helpers.part(name,geometry,role,position,scale,rotation,tint);
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation))
      .scale(new THREE.Vector3(...scale)).setPosition(...position);
    geometry.applyMatrix4(local.premultiply(transform));
    helpers.part(name,geometry,role,[0,0,0],undefined,undefined,tint);
  };
  const { taperedCurve, curvedSheet } = createTokenGeometryTools({ part });
  function orb(name, at, size, color, role='body', rotation=0, detail=12) {
    part(name,new THREE.SphereGeometry(1,detail,Math.round(detail*.67)),role,at,size,[0,0,rotation],color);
  }
  function arc(name, path, r, tip, color, role='body', steps=12, radial=8) {
    taperedCurve(name, role, path, r, tip, color, steps, radial);
  }
  function sheet(name, points, z, color, role='body', bow=.06, subdivisions=1) {
    curvedSheet(name,role,points,.032,[0,0,z],undefined,color,{camber:bow,curl:bow*.4,subdivisions});
  }
  function spike(name, start, end, radius, color, tip=.003, role='accent') {
    const dir = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
    const shape = new THREE.CylinderGeometry(tip,radius,dir.length(),9);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
    part(name,shape,role,start.map((v,i)=>(v+end[i])*.5),undefined,undefined,color);
  }
  return { part, orb, arc, sheet, spike };
}

function ghost({ arc, orb, spike }, nightmare) {
  const tint = nightmare ? '#25604d' : '#cb9cdc';
  const x = nightmare ? 0 : -.22;
  orb('token-ghost-floating-head',[x,2.09,0],nightmare ? [.24,.18,.19] : [.44,.614,.4],tint,'body',.1,20);
  arc('token-ghost-swept-tail',nightmare
    ? [[0,2,0],[-.11,1.53,0],[.11,.95,-.1],[-.24,.46,0],[.14,.41,0]]
    : [[x,1.97,0],[-.09,1.46,0],[.36,1.14,0],[.91,1.17,-.08],[1.16,1.48,-.09],[1.07,1.94,0],[1.23,2.09,0]],
    nightmare ? .155 : .396, .003,tint,'body',40,16);
  if (nightmare) {
    const gust = Array.from({length:51},(_,i)=>[Math.cos(i*.27)*(.27+i*.026),.49+i*.054,Math.sin(i*.27)*(.19+i*.015)]);
    arc('token-nightmare-spiral-gust',gust,.024,.073,'#f2ca7d','glow',64);
    for (let i=-2; i<=2; i++) {
      const x=i*.23;
      arc('token-nightmare-rising-flame-'+i,[[x*.4,.341,-.198],[x*.78,1.348,-.47],[x,2.412,-.596],[x*1.751+.177,3.58-i*i*.08,-.53]],.18,.029,'#7fff75','glow',16,9);
    }
  } else orb('token-ghost-open-mouth',[x+.021,1.865,.372],[.091,.194,.044],'#7b1c59','dark');
  for (const s of sides) {
    orb(`token-ghost-frown-${s}`,[x+s*(nightmare ? .09 : .155),2.185,nightmare ? .153 : .368],[nightmare ? .06 : .104,.053,.037],nightmare?'#ffad41':'#aa1454','eye',s*.58);
    const y = nightmare ? 2.344+s*.218 : 1.76+s*.12;
    arc(`token-ghost-arm-${s}`,[[x+s*.1,1.87,0],[x+s*.56,y-.06,.02],[x+s*.76,y+.18,.15],[x+s*.92,y,.24]],.071,.05,tint);
    if (nightmare) spike(`token-nightmare-ear-${s}`,[s*.1,2.2,0],[s*.29,2.45,-.07],.084,tint);
    for (let i=0; i<4; i++) {
      const a=x+s*(.775+i*.077);
      arc(`token-ghost-digit-${s}-${i}`,[[x+s*.87,y+.07,.21],[a,y-.024,.3],[a+s*.031,y-.21+i*.014,.31]],.044,.008,tint,'body',8,6);
    }
  }
}

function torment({arc,orb,spike}) {
  // Three foreground spirits, one at upper left and four on the horizon.
  const positions = [[.17,1.96,.31,1],[-1.15,.96,.12,.52],[1.24,.946,.18,.56],[-1.04,2.35,-.37,.4],
    [-1.64,1.53,-.56,.21],[-.64,1.43,-.47,.16],[.97,1.61,-.52,.19],[1.64,1.82,-.54,.22]];
  positions.forEach(([x,y,z,r],i)=>{
    const key = `token-torment-${i}`, c = '#102439', cyan='#19f9ce';
    const at = (a,b,d=0)=>[x+a*r,y+b*r,z+d*r];
    orb(key+'-face',at(0,0),[.42*r,.43*r,.33*r],c,'dark',-.3,10);
    arc(key+'-wisp',[at(.04,-.15),at(.32,-.6),at(-.21,-1.07),at(-.4,-1.421)],.32*r,.004,c,'dark',10);
    for (const s of sides) {
      arc(key+'-flare-'+s,[at(s*.11,.09),at(s*.33,.65),at(s*.53,.98),at(s*.47,1.32)],.285*r,.003,c,'dark',10);
      orb(key+'-eye-'+s,at(s*.148,.076,.319),[.059*r,.148*r,.026*r],cyan,'eye',-s*.56,8);
      if (i<4) {
        arc(key+'-fissure-'+s,[at(s*.16,.11,.34),at(s*.24,.31,.282),at(s*.21,.48,.24),at(s*.42,.74,.16)],.024*r,.002,cyan,'eye',8,5);
        for(let j=0;j<4;j++) {
          spike(key+`-fang-${s}-${j}`,at(s*j*.06,-.145+.009*j*j,.328),at(s*(j+.33)*.06,-.255+.009*j*j,.308),.034*r,cyan,.001,'eye');
        }
      }
    }
  });
}

function wisp({orb,arc}, turned) {
  const d=turned ? 1 : -1, mist='#535068', jade='#82b6af';
  arc('token-wisp-smoke-tail',[[0,1.83,0],[d*.065,1.19,.02],[d*.17,.71,0],[d*.75,.59,0]],.432,.009,mist,'body',24,14);
  for(let i=0;i<4;i++) {
    const r=.405-.061*i;
    orb('token-wisp-fold-'+i,[d*i*.046,1.66-i*.24,.04],[r,r*.47,r*.9],i%2?mist:'#2e2748','body',d*(.16+i*.057),16);
  }
  orb('token-wisp-burning-head',[0,2.12,0],[.58,.51,.49],mist,'body',0,20);
  orb('token-ghost-single-eye',[d*.105,2.126,.474],[.23,.125,.05],'#86ffc8','eye',d*.13);
  orb('token-ghost-iris',[d*.108,2.126,.528],[.038,.126,.02],'#251937','dark',d*.13);
  for(let i=-2;i<=2;i++) {
    const a=i*.19, top=3.366-.24*Math.abs(i);
    arc('token-wisp-crown-'+i,[[a,2.34,.17],[a-d*.04,2.67,.08],[a+d*.12,top-.12,.026],[a-d*(turned ? .425 : .012),top,.04]],.183,.003,i%2?'#292443':mist);
    arc('token-wisp-spark-'+i,[[a,2.36,.391-Math.abs(a)*.39],[a+.03,2.55,.216],[a-.06,top-.17,.144]],.034,.002,jade,'glow');
  }
  for(const s of sides) {
    const x=s*(turned ? .77 : 1.04), h=turned?2.46-s*.15:2.38;
    arc('token-wisp-arm-'+s,[[s*.2,1.74,0],[s*.56,1.68,.07],[x,1.48,.15],[x+s*.16,h-.53,.13],[x,h,.06]],.165,.007,mist,'body',22,12);
    arc('token-wisp-flame-'+s,[[x*.75,1.59,.21],[x+s*.01,1.62,.31],[x+s*.08,h-.18,.164]],.074,.002,jade,'accent');
    arc('token-wisp-brow-'+s,[[0,2.215,.464],[s*.36,2.34,.37],[s*.59,2.59,.15]],.083,.004,'#261b38');
  }
}

export function buildIllustratedTokenStudy(profile, helpers) {
  if (!profile?.referenceArt) return false;
  const code = profile.tokenCode;
  if (sleepers.has(code)) {
    sleepingFleece(helpers, profile);
    return true;
  }
  switch (code) {
    case '35268888': case '42956964':
      ghost(studyTools(helpers), code === '42956964'); break;
    case '59160189':
      torment(studyTools(helpers)); break;
    case '46173680': case '46173681':
      wisp(studyTools(helpers), code === '46173681'); break;
    case '60025884': case '86871615':
      buildDragonTableau(studyTools(helpers), code); break;
    case '85771020': case '85771021': case '69890968': case '22404676':
    case '12958920': case '93224849':
      buildArmouredToken(studyTools(helpers), code); break;
    default: return false;
  }
  return true;
}
