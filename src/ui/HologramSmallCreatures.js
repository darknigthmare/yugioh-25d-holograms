import * as T from 'three';

import { loft } from './HologramCreatureAnatomy.js';
import { buildHatchling } from './HologramHatchling.js';

// Use the same continuous closed geometry for tapered horns and bent limbs
// as the other creatures. A tiny final section keeps the tip normals valid.
function sweep(part, name, material, points, radii, tint) {
  const rows = points.map((point, i) => [...point, Math.max(.003, radii[i])]);
  part(name, loft(rows, tint, { radial: 10, steps: 12 }), material, [0, 0, 0]);
}

function predator({ part, sphere, rod, cone }) {
  const black = '#170e15', chitin = '#3e2418', bronze = '#744623', bone = '#d2c8ae';
  const curve = (name, points, radii, color) => sweep(part, name, 'body', points, radii, color);
  sphere('insect-carapace', 'body',[0,2.357,0],[.577,.477,.288],2,chitin);
  sphere('insect-abdomen', 'dark',[0,1.278,0],[.44,.327,.3],1,black);
  rod('insect-vertebrae','dark',[0,1.27,0],[0,2.25,0],.111,.126,black);
  for (let i=0;i<6;i++) {
    sphere('insect-carapace-segment-'+i,'accent',[0,1.597+i*.112,.076],[.115,.069,.086],0,bronze);
  }
  sphere('insect-head','body',[0,2.862,.201],[.39,.412,.36],2,chitin);
  sphere('insect-gaping-mouth','dark',[0,2.795,.487],[.334,.266,.123],2,'#1e0914');
  sphere('insect-palate','body',[0,2.798,.584],[.154,.108,.043],1,'#8f214b');
  const lip = new T.TorusGeometry(.279,.046,8,32);
  part('insect-jaw-ridge',lip,'accent',[0,2.796,.557],[1.13,.879,1],undefined,bronze);
  for (let i=0; i<22;i++) {
    const t = i*Math.PI/11;
    rod('insect-radial-tooth-'+i,'accent',[.282*Math.sin(t),2.794+.221*Math.cos(t),.586],
      [.208*Math.sin(t),2.794+.132*Math.cos(t),.661], .034,0,bone);
  }
  for(const s of [-1,1]) {
    const side = pts => pts.map(([x,y,z])=>[s*x,y,z]);
    sphere('insect-compound-eye-'+s,'eye',[s*.12,3.095,.461],[.042,.056,.026],0,'#ff384d');
    curve('insect-antenna-'+s,side([[.288,3.053,.117],[.488,3.187,.073],[.66,3.414,-.152]]),[.127,.078,0],bone);
    curve('insect-shoulder-blade-'+s,side([[.089,2.171,.121],[.563,2.47,.119],[1.135,2.993,-.161]]),[.18,.287,0],chitin);
    curve('insect-thorax-plate-'+s,side([[.326,2.463,.194],[.316,2.206,.222],[.176,1.824,.151]]),[.207,.148,0],bronze);
    for(let n=0;n<2;n++)curve('insect-hip-plate-'+s+'-'+n,side([[.013,1.213+n*.217,.23],[.237,1.283+n*.217,.16],[.631,1.515+n*.217,-.006]]),[.179,.11,0],bronze);
    curve('insect-collar-spur-'+s,side([[.19,2.228,.37],[.532,2.59,.396],[1.108,2.969,.023]]),[.063,.107,0],bronze);
    curve('insect-mandible-'+s,side([[.102,2.532,.499],[.268,2.351,.536],[.351,2.069,.328]]),[.096,.069,0],black);
    for (let n=0;n<3;n++) {
      const y=1.503+n*.179;
      curve('insect-rib-'+s+'-'+n,side([[.111,y,.017],[.28+n*.041,y+.098,.134],[.367+n*.073,y+.298,.031]]),
        [.062,.083,.012],chitin);
    }
    const joint = s===1?[1.467,1.89,.28]:[-1.199,1.741,.367];
    rod('pincer-upper-arm-'+s,'dark',[s*.608,2.457,.066],joint,.112,.078,black);
    sphere('pincer-hinge-'+s,'body',joint,[.18,.156,.18],1,bronze);
    curve('pincer-bracer-'+s,[joint,[joint[0]+s*.054,joint[1]-.103,.421],[joint[0]+s*.132,joint[1]-.221,.557]],[.109,.168,.201],chitin);
    const blade = [joint,[s*1.532,1.39,.651],[s*1.697,.969,.864],[s*1.537,.517,1.081]];
    curve('pincer-blade-'+s,blade,[.127,.16,.101,0],bone);
    curve('pincer-spur-'+s,[joint,[s*1.25,1.302,.61],[s*1.333,.987,.827]],[.114,.111,0],bronze);
    for(let i=0;i<4;i++)cone('pincer-tooth-'+s+'-'+i,'accent',[s*(1.434+i*.047),1.392-i*.132,.665+i*.073],[.06,.172,.046],[0,0,s*1.785],bone);
    for(let i=0;i<3;i++) {
      const x=1.255-i*.184, z=.093-i*.477;
      const knee = [s*x,1.129-i*.061,z];
      const heel = [s*(x-.064),.161,z+.147];
      rod('insect-leg-upper-'+s+'-'+i,'dark',[s*.312,1.276,0],knee,.138,.089,black);
      curve('insect-leg-lower-'+s+'-'+i,[knee,[s*(x-.055),.741,z+.026],heel],[.237,.106,.156],chitin);
      cone('insect-knee-fin-'+s+'-'+i,'body',[s*x,1.229,z],[.202,.542,.189],[0,0,-s*.227],bronze);
      for(let j=0;j<2;j++)rod('insect-tarsus-'+s+'-'+i+'-'+j,'accent',heel,[s*(x-.28+j*.359),.06,z+.451],.081,0,bone);
    }
  }
}

export function buildSmallCreature(profile, helpers) {
  if (profile.id === 'baby-dragon') buildHatchling(helpers);
  else if (profile.id === 'man-eater-bug') predator(helpers);
  else return false;
  return true;
}
