import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';

// Original animal-inspired gliders. Each of these native identities has a
// matching creator in the archived scripts, but no verified Token artwork.
// Wing sweep, tips, body proportions and head details belong to that motif.
// [motif, body, trim, wingspan / 2, lift, sweep, pinions, head, tail]
const FLIGHT = Object.freeze({
  4417408:  ['falcon',  '#374969','#fcbd48',1.64,.56,.66,5,'beak','split'],
  16943771: ['penguin', '#244b70','#edfcfc',1.36,-.62,.2,1,'beak','fan'],
  20368764: ['hound',   '#875f4d','#ffcd7f',1.45,.19,.35,3,'ear','curve'],
  22110648: ['drake',   '#6481a3','#ff875e',1.8,.58,.64,3,'horn','curve'],
  30811117: ['ray',     '#414878','#76efeb',1.9,-.24,.79,1,'fin','curve'],
  31480216: ['warbler', '#55a799','#fff4ab',1.31,.87,.19,4,'beak','fork'],
  31533705: ['raptor',  '#ab523e','#ffdd92',1.82,.3,.56,6,'crest','fan'],
  41329459: ['griffin', '#ded4bb','#f3ab3d',1.72,1,.57,5,'crest','curve'],
  44026394: ['storm',   '#4d5d87','#ffe350',1.81,.48,.17,2,'fin','split'],
  44097051: ['aurora',  '#327e95','#8effcf',1.86,.21,.96,4,'horn','fork'],
  66200211: ['hamster', '#e09a5e','#f7e8be',1.27,-.24,.32,2,'round','fan'],
  67489920: ['impala',  '#477acd','#d3f4fc',1.55,-.36,.77,2,'antler','split'],
  67922703: ['wolf',    '#6e899f','#d7e8fa',1.55,.36,.45,4,'ear','fan'],
  70875956: ['charge',  '#364477','#73dfed',1.4,.64,.02,2,'fin','fork'],
  72291079: ['lion',    '#b64c40','#ffd076',1.58,.18,.71,3,'round','curve'],
  94973029: ['colt',    '#6fa991','#fff2cc',1.47,.65,.77,5,'ear','fork'],
});

export function buildTokenFlight(profile, helpers) {
  const code = profile.tokenCode;
  if (profile.tokenVisual?.variant !== 'mecha-phantom-beast' || profile.tokenVisual.visualBasis !== 'native-definition'
      || profile.referenceArt || !Object.hasOwn(FLIGHT,code)) return false;
  const [motif,body,trim,span,lift,sweep,count,head,tail] = FLIGHT[code];
  const { part } = helpers;
  const { curvedSheet, roundedSolid, taperedCurve } = createTokenGeometryTools(helpers);
  const night = '#142338', light = '#86f5ff';
  const orb = (name,position,scale,tint,role='body',rot) =>
    part(name,new THREE.SphereGeometry(1,12,8),role,position,scale,rot,tint);
  const y = 1.95;
  const hull = head === 'round' || motif === 'penguin' ? .5 : head === 'fin' ? .26 : .355;
  orb(`token-flight-${motif}-hull`,[0,y,0],[hull,hull,.92],body);
  orb('token-flight-underside',[0,y-hull*.52,.16],[hull*.81,hull*.66,.8],trim);
  orb('token-flight-canopy',[0,y+hull*.62,.19],[hull*.72,hull*.61,.41],night);
  orb('token-flight-muzzle',[0,y,.8],[hull*.8,.205,head==='beak'?.42:.29],trim,'accent',[.24,0,0]);
  if (head === 'beak' || head === 'crest') {
    taperedCurve('token-flight-hooked-bill','accent',[[0,y,.86],[0,y-.06,1.13],[0,y-.3,1.19]],.17,.009,trim,12,8);
  }
  for (const s of [-1,1]) {
    const root = `wing-${s}-token-flight`;
    const edge = span*.62;
    const wing = [[.16,.17],[.41,.5],[edge,.33],[span,.27-sweep],[edge+.11,-.35-sweep*.6],[.34,-.58],[.16,-.45]];
    const panel = (name,outline,h,tint,role='body') => curvedSheet(`${root}-${name}`,role,
      outline.map(([x,z])=>[x*s,z]),.055,[0,y+h,0],[Math.PI/2,s*Math.atan2(lift,span),0],tint,{camber:-.1,curl:-.06});
    panel('leading-edge',wing,0,body);
    panel('inlay',[[.32,.32],[edge,.23],[span-.06,.26-sweep],[edge,.08],[.3,.19]],.08,trim,'accent');
    for (let i=0;i<count;i++) {
      const t=(i+.5)/count, x=.3+t*(span-.5), z=-.2-t*sweep*.64, width=(span-.31)/count*.55;
      panel(`pinion-${i}`,[[x-width,z],[x+width,z+.18],[x+width+.2,z-.44],[x+.18,z-.73+.2*t],[x-width,z-.19]],-.07,
        i%2 ? body : trim,'accent');
    }
    orb(`${root}-pod`,[s*.65,y+lift*.65/span,-.03],[.15,.155,.61],night);
    orb(`${root}-vent`,[s*.65,y+lift*.65/span,.53],[.105,.1,.047],light,'eye');
    orb(`token-flight-visor-${s}`,[s*hull*.72,y+.1,.635],[.079,.118,.235],night,'dark',[0,s*-.58,-s*.18]);
    orb(`token-flight-eye-${s}`,[s*hull*.75,y+.1,.71],[.061,.044,.128],light,'eye',[0,s*-.58,-s*.18]);
    if (head === 'round') {
      orb(`token-flight-ear-${s}`,[s*.4,y+.36,.25],[.23,.23,.125],trim);
      orb(`token-flight-ear-well-${s}`,[s*.4,y+.36,.32],[.14,.14,.08],body);
    } else if (head === 'horn' || head === 'antler') {
      const tip = head==='horn' ? .8 : 1.15;
      taperedCurve(`token-flight-horn-${s}`,'accent',[[s*.19,y+.18,.27],[s*.44,y+.56,.14],[s*.38,y+tip,-.24]],.123,.006,trim,15,8);
    } else if (head !== 'beak') {
      const tip = head==='crest' ? .78 : head==='fin' ? .48 : .55;
      roundedSolid(`token-flight-${head}-${s}`,'accent',[[s*.13,0],[s*tip,.49],[s*.41,.035],[s*.24,-.13]],.105,[0,y+.24,.16],[-.51,0,0],trim,.012);
    }
    if (tail!=='curve') {
      const width = tail==='fan'?.84:.5, end = tail==='fork'?1.64:1.26;
      panel('tail',[[.02,-.52],[width,-end],[tail==='fork'?.36:.02,-end+.08],[0,-.8]],.1,trim,'accent');
    }
  }
  if (tail==='curve') taperedCurve('token-flight-tapered-tail','accent',[[0,y,-.68],[0,y+.18,-1.13],[.26,y+.44,-1.52],[.3,y+.89,-1.39]],.142,.008,trim,20,8);
  return true;
}
