import * as T from 'three';

import { loft } from './HologramCreatureAnatomy.js';

// Use the same continuous closed geometry for tapered horns and bent limbs
// as the other creatures. A tiny final section keeps the tip normals valid.
function sweep(part, name, material, points, radii, tint) {
  const rows = points.map((point, i) => [...point, Math.max(.003, radii[i])]);
  part(name, loft(rows, tint, { radial: 10, steps: 12 }), material, [0, 0, 0]);
}

function hatchling({ part, sphere, rod, membrane }) {
  const amber = '#e06b25', honey = '#f79430', belly = '#f5ccae', red = '#a5422d';
  const steel = '#394157', lip = '#6b2925';
  const curve = (name, points, radii, color) => sweep(part, name, 'body', points, radii, color);
  sphere('dragon-breast', 'body', [0, 1.5, 0], [.77, .9, .58], 2, amber);
  for (let i = 0; i < 6; i++) {
    const t = Math.sin((i + .65) * .5);
    sphere('belly-scale-' + i, 'accent', [0, .94 + .254 * i, .24 + .22 * t],
      [.33 + .23 * t, .2, .15], 1, i % 2 ? '#e4aa90' : belly);
  }
  curve('tail-curl', [[0, 1.1, -.32], [-.97, .67, -.61], [-1.67, 1.24, -.62], [-2.2, 1.27, -.4]],
    [.41, .34, .18, 0], amber);
  for (let i = 0; i < 5; i++) {
    const x = -.88 - i * .245, y = .99 + Math.sin(i * .42) * .45;
    rod('tail-ivory-saw-' + i, 'accent', [x, y - .12, -.59], [x - .07, y + .15, -.64], .098, 0, belly);
  }
  sphere('neck-0', 'body', [0, 2.42, .11], [.53, .68, .43], 2, red);
  sphere('dragon-head-0', 'body', [0, 2.96, .29], [.63, .66, .61], 2, amber);
  sphere('jaw-open', 'dark', [0, 2.58, .857], [.353, .315, .185], 2, lip);
  sphere('jaw-tongue', 'body', [0, 2.405, .98], [.188, .107, .075], 1, '#e85f66');
  sphere('dragon-muzzle-0', 'body', [0, 2.85, .886], [.417, .29, .384], 2, honey);
  for (const s of [-1, 1]) {
    const mirror = points => points.map(([x,y,z]) => [s * x,y,z]);
    const horn = (name, points, radii) => curve(name + s, mirror(points), radii, steel);
    horn('dragon-horn-0-', [[.33,3.38,.24],[.38,3.7,.15],[.47,3.91,.06]], [.163,.086,0]);
    sphere('dragon-eye-socket-' + s, 'dark', [s*.348,3.105,.716], [.221,.288,.152], 1, '#422730');
    sphere('dragon-eye-0-' + s, 'eye', [s*.343,3.1,.741], [.20,.261,.158], 2, '#fff6ea');
    sphere('baby-dragon-iris-' + s, 'eye', [s*.316,3.16,.857], [.13,.17,.077], 1, '#306fab');
    sphere('baby-dragon-pupil-' + s, 'eye', [s*.31,3.18,.902], [.089,.11,.044], 1, '#171e37');
    sphere('baby-dragon-glossy-eye-highlight-' + s, 'eye', [s*.286,3.217,.95], [.04,.045,.025], 0, '#ffffff');
    rod('dragon-brow-' + s, 'body', [s*.13,3.21,.889],[s*.54,3.487,.68], .079,.066, amber);
    sphere('nostril-' + s, 'dark', [s*.154,2.834,1.228], [.047,.062,.018], 0, red);
    rod('fang-0-' + s, 'accent',[s*.224,2.702,1.079],[s*.212,2.508,1.072], .058,0,'#fff3e2');
    const handY = s === 1 ? 2.54 : 2.65;
    curve('foreleg-' + s, mirror([[.49,2.09,0],[1.06,2.12,.15],[1.37,handY,.43]]), [.219,.216,.29], amber);
    sphere('hatchling-raised-fist-' + s, 'body',[s*1.44,handY,.415],[.4,.477,.342],2,honey);
    sphere('hatchling-thumb-' + s,'body',[s*1.16,handY,.577],[.18,.241,.145],1,amber);
    horn('fist-claw-',[[1.155,handY+.1,.61],[1.063,handY+.08,.797],[1.064,handY-.22,.857]],[.118,.076,0]);
    for (let i = 0; i < 3; i++) {
      rod('thumb-crease-' + s + '-' + i, 'dark', [s*1.31,handY+.17+i*.061,.724-i*.02],
        [s*1.53,handY+.2+i*.061,.71-i*.02], .018,.006,red);
    }
    curve('dragon-brow-' + s, mirror([[.123,3.18,.918],[.327,3.409,.877],[.523,3.35,.668]]),
      [.051,.094,.024], amber);
    for (let n=0;n<3;n++) {
      const y=2.436+n*.102;
      curve('dragon-wrist-fold-'+s+'-'+n, mirror([[.818,y-.246,.201],[.915,y-.202,.354],[.974,y-.092,.301]]),
        [.009,.025,.008], red);
    }
    const wing = 'wing-' + s + '-';
    membrane(wing + 'scalloped-hide', 'body', [[.46,2],[.89,2.73],[1.34,3.66],[1.82,3.34],
      [2.13,2.85],[2.24,2.38],[1.89,2.65],[1.71,2.58],[1.54,2.3],[1.18,2.55],[.91,2.14]]
      .map(([x,y]) => [s*x,y]), '#be4c26');
    curve(wing + 'arm', mirror([[.35,2.21,-.22],[.99,2.83,-.11],[1.359,3.59,-.087],
      [1.993,3.085,-.1],[2.24,2.38,-.118]]), [.17,.122,.135,.073,0], amber);
    for (let i=0;i<2;i++) rod(wing+'rib-'+i,'body',[s*1.359,3.59,-.086],[s*(1.11+i*.65),2.57,-.08],.086,.021,honey);
    horn(wing + 'spur-', [[1.34,3.59,-.05],[1.246,3.787,.027],[1.017,3.975,.072]], [.154,.085,0]);
    sphere('haunch-' + s,'body',[s*.785,1.11,0],[.55,.613,.521],2,amber);
    part('dragon-foot-' + s,new T.SphereGeometry(1,24,16),'body',[s*.815,.871,.789],[.595,.748,.514],[.43,0,-s*.27],honey);
    sphere('dragon-heel-pad-' + s,'body',[s*.755,.648,1.234],[.285,.285,.128],1,'#bc5337');
    for (let i=-1;i<=1;i++) {
      const x=.867+i*.307;
      sphere('dragon-toe-'+s+'-'+i, 'body', [s*x,1.278,1.041],[.199,.186,.166],1,amber);
      horn('claw-'+i+'-',[[x,1.291,1.099],[x+.058,1.554-i*.047,1.225],[x+.227,1.784-i*.103,1.273]], [.164,.11,0]);
    }
  }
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
  if (profile.id === 'baby-dragon') hatchling(helpers);
  else if (profile.id === 'man-eater-bug') predator(helpers);
  else return false;
  return true;
}
