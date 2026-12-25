import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';

// Costume studies for unillustrated native humanoids. These are not source
// records. If a direct reference is added, its interpretation takes priority.
// [cloth, metal, light, head silhouette, shoulder height, mantle length, hem]
const COSTUMES = Object.freeze({
  adventurer: ['#368b85','#e9b35b','#91ffd5','hood',.2,1.76,'split'],
  pyrite: ['#765b46','#edc85b','#fff7c4','crystal',.53,1.08,'facets'],
  'armament-reincarnation': ['#4c537d','#aec2fa','#78fcff','flame',.38,2.04,'split'],
  doppelganger: ['#3d4161','#ad75e8','#ed96ff','mirror',.22,2.17,'veil'],
  'ancient-warriors': ['#9b3841','#d8a05b','#ffe599','fan',.47,1.52,'facets'],
  'noble-knight': ['#43669e','#e1dbc9','#fff59c','plume',.32,2.23,'veil'],
  'familiar-of-the-evil-eye': ['#4d375e','#ab6fba','#ff5a98','eye',.57,1.23,'split'],
  'dark-beast': ['#3a3557','#9374cf','#ff7293','ears',.29,1.16,'fur'],
  manipulator: ['#543670','#cf6fa6','#ffe675','fan',.3,2.14,'split'],
  fiendsmith: ['#494559','#e46c48','#ffd367','crystal',.31,1.26,'facets'],
  nouvelles: ['#604768','#eecbad','#ff9283','toque',.14,1.62,'veil'],
  'dark-creator': ['#41335f','#c9a356','#a2e3ff','hood',.68,2.26,'veil'],
  'sacrificial-offering': ['#784967','#dbab7e','#efed98','veil',.23,1.86,'split'],
  'plunder-patroll': ['#376376','#fea554','#84ebf1','tricorn',.23,1.29,'veil'],
  'tellus-wing': ['#92bccd','#fff0c9','#fdffe8','plume',.14,1.41,'fur'],
  homunculus: ['#68a390','#d1ecbb','#85ffea','eye',.28,1.75,'facets'],
  'light-beast': ['#edd097','#fff5da','#80ecff','ears',.33,1.25,'fur'],
  runick: ['#536297','#c0d9e2','#8affe7','runes',.47,2.14,'facets'],
  darklord: ['#453360','#b25b87','#ff9e8a','flame',.57,2.27,'split'],
  ebisu: ['#bf5f55','#e1ad54','#95ffe8','cap',.19,1.63,'veil'],
  delta: ['#527477','#bd9a61','#aaffa4','runes',.45,1.41,'facets'],
  shiranui: ['#823d55','#e19255','#fff090','flame',.31,1.75,'split'],
  vendread: ['#3a4965','#9cb6c9','#fe4764','mirror',.48,1.34,'fur'],
  haunted: ['#485861','#86ccb9','#aaffe6','veil',.21,2.13,'split'],
});

export function tokenCostume(profile) {
  const variant = profile.tokenVisual?.variant;
  return !profile.referenceArt && profile.tokenVisual?.visualBasis === 'native-definition'
      && Object.hasOwn(COSTUMES, variant) ? COSTUMES[variant] : null;
}

export function buildTokenRaiment(costume, helpers) {
  const [cloth,metal,light,crown,rise,length,cut] = costume;
  const ink = '#202337';
  const { part } = helpers;
  const { curvedSheet, roundedSolid, taperedCurve } = createTokenGeometryTools(helpers);
  const orb = (name,p,r,tint,role='body',rot) => part(`token-raiment-${name}`,new THREE.SphereGeometry(1,12,8),role,p,r,rot,tint);
  const gem = (name,p,r,tint,rot) => part(`token-raiment-${name}`,new THREE.OctahedronGeometry(1),'eye',p,r,rot,tint);
  // Layered chest, a detached collar and a hem that falls behind the rig.
  const width = cut === 'veil' ? 1.08 : cut === 'fur' ? .81 : .95;
  for (const s of [-1,1]) {
    const mirror = outline=>outline.map(([x,y])=>[s*x,y]);
    const hem = cut === 'split' ? [[width,-length],[.51,-length+.44],[.16,-length-.09]]
      : cut === 'facets' ? [[width,-length+.4],[.72,-length],[.08,-length+.34]]
      : cut === 'fur' ? [[width+.09,-length+.21],[.77,-length+.35],[.74,-length-.13],[.43,-length+.24],[.25,-length]]
      : [[width,-length+.24],[.65,-length],[0,-length+.08]];
    curvedSheet(`token-raiment-${cut}-mantle-${s}`,'body',mirror([[0,0],[.5,-.08],...hem,[-.04,-.25]]),
      .062,[0,2.62,-.23],[.14,-s*.16,0],cloth,{camber:-.21,curl:-.15,wave:.07});
    roundedSolid(`token-raiment-pauldrons-${s}`,'accent',mirror([[-.17,0],[.16,rise],[.38,.07],[.29,-.13],[.1,-.04],[-.08,-.18]]),
      .21,[s*.55,2.46,.1],[0,s*.22,0],metal,.024);
    curvedSheet(`token-raiment-collar-${s}`,'body',mirror([[0,0],[.42,.16],[.34,-.17],[.1,-.47],[0,-.39]]),
      .046,[0,2.52,.295],[0,s*.27,0],ink,{camber:.07,curl:0});
    for (let i=0;i<3;i++) {
      const w=.34-i*.033;
      roundedSolid(`token-raiment-tassets-${s}-${i}`,'accent',mirror([[0,.04],[w,.12],[w+.029,-.07],[.045,-.14]]),
        .044,[s*(.055+i*.019),1.55-i*.145,.239+i*.02],[.04,s*.2,0],i===1?metal:cloth,.009);
    }
    // Visor leaves both eyes visible. Temple pieces continue over the ears.
    curvedSheet(`token-raiment-cheek-${s}`,'accent',mirror([[-.06,.17],[.08,.21],[.12,-.095],[.03,-.28],[-.04,-.12]]),
      .055,[s*.21,3.06,.18],[0,s*.54,0],metal,{camber:.042,curl:0,subdivisions:1});
  }
  orb('helmet',[0,3.26,-.006],[.34,.217,.325],cloth);
  orb('chest-setting',[0,2.195,.343],[.184,.19,.071],metal);
  if (crown==='eye') {
    orb('iris',[0,2.195,.395],[.156,.127,.051],light,'eye');
    orb('pupil',[0,2.195,.44],[.034,.11,.022],ink,'dark');
  } else gem('clasp',[0,2.19,.407],[.09,.15,.045],light);
  gem('brow',[0,3.254,.312],[.078,.117,.04],light);
  switch (crown) {
    case 'hood': case 'veil':
      orb('cowl',[0,3.1,-.159],[.404,.485,.374],cloth);
      for(const s of [-1,1]) taperedCurve(`token-raiment-cowl-${s}`,'accent',
        [[0,3.37,.221],[s*.32,3.186,.185],[s*.39,2.7,.118],[s*.47,crown==='veil'?1.95:2.43,.19]],.091,.016,metal,14,8);
      break;
    case 'tricorn':
      roundedSolid('token-raiment-tricorn','body',[[-.66,.14],[-.29,.06],[0,.31],[.29,.06],[.66,.14],[.29,-.08],[-.29,-.08]],.34,[0,3.275,.07],undefined,ink,.024);
      break;
    case 'cap': case 'toque':
      orb('brim',[0,3.288,0],[.41,.1,.349],metal);
      if(crown==='cap') orb('cap',[.1,3.435,-.04],[.28,.24,.26],ink,'dark',[0,0,-.48]);
      else for(let i=-2;i<=2;i++) orb(`puff-${i}`,[i*.16,3.495-i*i*.016,0],[.187,.185,.221],'#fdeacc');
      break;
    case 'ears':
      for(const s of [-1,1]) {
        roundedSolid(`token-raiment-ear-${s}`,'body',[[0,0],[s*.256,.36],[s*.16,-.09]],.12,[s*.15,3.302,.03],undefined,cloth,.017);
        for(let i=0;i<3;i++) taperedCurve(`token-raiment-mane-${s}-${i}`,'accent',
          [[s*.225,3.07-i*.1,0],[s*.45,3.014-i*.1,.034],[s*(.48-i*.04),2.891-i*.13,.09]],.084,.006,metal,10,8);
      }
      break;
    case 'plume':
      taperedCurve('token-raiment-feather','accent',[[0,3.35,0],[.24,3.618,-.097],[.62,3.34,-.16],[.69,2.95,-.25]],.129,.008,metal,19,8,.41);
      break;
    case 'runes': case 'fan': case 'flame': case 'crystal': case 'eye': case 'mirror': {
      const count = {runes:3,fan:7,flame:5,crystal:3,eye:1,mirror:2}[crown];
      for(let i=0;i<count;i++) {
        const angle=(i-(count-1)/2)*(count<4?.67:.37), x=Math.sin(angle), y=Math.cos(angle);
        if(crown==='flame') taperedCurve(`token-raiment-flame-${i}`,'accent',
          [[x*.25,3.15+y*.22,0],[x*.38+.08,3.15+y*.34,-.08],[x*.62,3.15+y*.55,-.075]],.087,.008,metal,12,8);
        else {
          const r=crown==='runes'?.58:.345;
          gem(`crown-${i}`,[x*r,3.144+y*r,-.074],[count===1?.19:.099,crown==='runes'?.107:.212,.091],
            crown==='fan'?metal:light,[0,0,-angle]);
        }
      }
    }
  }
}
