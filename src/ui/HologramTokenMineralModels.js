import * as THREE from 'three';
import { createTokenGeometryTools } from './HologramTokenGeometry.js';

const TAU = Math.PI * 2;
const sides = [-1, 1];

// These variants have a generator illustration only. The cuts and colours are
// original, with different silhouettes for an ice outcrop, a jade bloom and
// an articulated geode. A closed crystal has three girdles and two poles.
// Separate normals keep the facets sharp as the model turns in the Atlas.
function cutCrystal(palette, facets, lean) {
  const positions = [], colors = [], uv = [];
  const tints = palette.map(color => new THREE.Color(color));
  const levels = [[.75, -.71], [1, -.31], [.83, .57]];
  const rings = levels.map(([radius, y], row) => Array.from({ length: facets }, (_, i) => {
    const a = TAU * (i + (row === 1 ? .1 : 0)) / facets;
    return [radius * Math.sin(a) + lean * (y + 1) * .5, y, radius * Math.cos(a)];
  }));
  function facet(a, b, c, shade) {
    for (const point of [a, b, c]) {
      positions.push(...point);
      const tint = tints[shade];
      colors.push(tint.r, tint.g, tint.b);
      uv.push(point[0] * .5 + .5, point[1] * .5 + .5);
    }
  }
  for (let i = 0; i < facets; i++) {
    const j = (i + 1) % facets, [lower, waist, crown] = rings;
    facet([0, -1, 0], lower[j], lower[i], 0);
    facet(lower[i], lower[j], waist[i], i % 2);
    facet(waist[i], lower[j], waist[j], 1);
    facet(waist[i], waist[j], crown[i], i % 2 + 1);
    facet(waist[j], crown[j], crown[i], i % 3 ? 2 : 1);
    facet(crown[i], crown[j], [lean, 1, 0], 3 - i % 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildTokenMineralAnatomy(profile, helpers) {
  const variant = profile.tokenVisual?.variant;
  const jade = variant === 'icejade';
  const geode = variant === 'glimmer';
  const ice = profile.tokenAnatomy === 'ice' && (jade || variant === 'ice-pillar');
  if (!ice && !(geode && profile.tokenAnatomy === 'rock')) return false;
  const { part, rod, sphere, ring } = helpers;
  const { taperedCurve, roundedSolid } = createTokenGeometryTools(helpers);
  const colours = jade ? ['#183e69', '#168e96', '#52edc9', '#e6ffff']
    : geode ? ['#ab4525', '#ff9523', '#ffe75d', '#fff8d3']
      : ['#272780', '#3375cf', '#89e8ff', '#e4faff'];
  function gem(name, position, scale, rotation, lean = 0, facets = 6) {
    part(name, cutCrystal(colours, facets, lean), 'body', position, scale, rotation);
  }

  if (jade) {
    // The second whorl is offset by half a petal, exposing the core from
    // behind too. Each crystal grows from a common basin.
    for (let tier = 0; tier < 2; tier++) for (let i = 0; i < 8; i++) {
      const a = (i + tier * .5) * TAU / 8, radius = tier ? .52 : .71;
      const position = [radius * Math.sin(a), tier ? 1.24 : .92, radius * Math.cos(a)];
      const rotation = new THREE.Euler(tier ? .57 : 1.13, a, 0, 'YXZ').reorder('XYZ');
      gem(`token-icejade-petal-${tier}-${i}`, position, [.27, tier ? .78 : .69, .16], [rotation.x, rotation.y, rotation.z], .14);
    }
    ring('token-icejade-calyx', 'accent', [0, .58, 0], .42, undefined, .054, '#fadb7e');
    gem('token-icejade-keystone', [0, .55, 0], [.34, .34, .34]);
    gem('token-icejade-heart', [0, 2.21, 0], [.41, .87, .41], [0, .22, 0], 0, 8);
    ring('token-icejade-heart-band', 'accent', [0, 2.1, 0], .41, [1.55, .08, .15], .026, '#ffdf81');
    for (const side of sides) {
      taperedCurve(`token-icejade-filament-${side}`, 'accent', [[side*.5,1.3,0],[side*1.08,1.89,.08],[side*.99,2.48,-.1],[side*.7,2.65,-.04]], .045, .012, '#ffda73', 18, 7);
      for (let i = 0; i < 3; i++) {
        gem(`token-icejade-droplet-${side}-${i}`, [side*(.7+i*.22),2.65-i*.36,.05+i*.17], [.09,.16,.08], [0,0,-side*.19]);
      }
    }
    return true;
  }

  if (!geode) {
    gem('token-ice-pillar-spire', [0, 1.75, 0], [.54, 1.61, .5], [0,.19,0], -.33, 7);
    for (const side of sides) {
      gem(`token-ice-pillar-outrigger-${side}`, [side*.7, 1.18+side*.14, -.15], [.33,1.12+side*.18,.38], [.06,.1,-side*.29], side*.39);
      gem(`token-ice-pillar-splinter-${side}`, [side*.45,1.08,.34], [.19,.8,.2], [.23,.18,-side*.15]);
    }
    for (let i = 0; i < 11; i++) {
      const a = TAU * i / 11, h = .33 + .17 * Math.cos(i * 2.1);
      gem(`token-ice-pillar-bed-${i}`, [Math.sin(a)*.65,.24+h*.57,Math.cos(a)*.6], [.25,h,.24], [Math.cos(a)*.68,0,-Math.sin(a)*.68], .2, 5);
    }
    for (let i = 0; i < 3; i++) {
      const a = TAU * i / 3;
      const path = Array.from({length: 11}, (_, j) => {
        const t = j / 10, angle = a + 3.7*t, r = 1.43 - .83*t;
        return [Math.sin(angle)*r, .81+t*1.93, Math.cos(angle)*r*.75];
      });
      taperedCurve(`token-ice-pillar-snow-trail-${i}`, 'glow', path, .037, .006, '#8af8ff', 21, 6);
      path.filter((_, j) => j % 3 === 0).forEach((p, j) => {
        part(`token-ice-pillar-frost-${i}-${j}`, new THREE.OctahedronGeometry(.057), 'eye', p, [1,1.7,1], undefined, '#c2fdff');
      });
    }
    return true;
  }

  const slate = '#42465c', basalt = '#252437', granite = '#747989';
  const stone = (name, position, scale, tint, rotation) =>
    part(name, new THREE.DodecahedronGeometry(1), 'body', position, scale, rotation, tint);
  stone('token-glimmer-breast', [0,1.88,0], [.78,.79,.54], slate);
  stone('token-glimmer-waist', [0,1.17,0], [.58,.47,.4], basalt);
  stone('token-glimmer-mask', [0,2.76,.08], [.43,.47,.39], granite);
  roundedSolid('token-glimmer-visor', 'dark', [[-.34,.09],[0,.035],[.34,.09],[.28,-.065],[0,-.15],[-.28,-.065]], .15, [0,2.79,.37], undefined, basalt);
  gem('token-glimmer-furnace', [0,1.98,.43], [.32,.55,.31], [0,.3,0]);
  for (const side of sides) {
    sphere(`token-glimmer-eye-${side}`, 'eye', [side*.152,2.766,.451], [.09,.038,.022], 0, '#ffeb87');
    for (let i=0;i<3;i++) {
      stone(`token-glimmer-rib-${side}-${i}`, [side*(.32+i*.08),1.48+i*.29,.35], [.33,.17,.24], i%2 ? slate : granite, [0,0,side*.4]);
      gem(`token-glimmer-shoulder-vein-${side}-${i}`, [side*(.7+i*.22),2.56-i*.095,-.07], [.18,.52-i*.07+side*.12,.21], [0,0,-side*(.24+i*.35)]);
    }
    stone(`token-glimmer-pauldron-${side}`, [side*.84,2.28,0], [.55,.49,.55], slate);
    rod(`upper-arm-${side}-glimmer`, 'dark', [side*.85,2.33,0], [side*1.13,1.38,.14], .23,.24,basalt);
    stone(`hand-${side}-glimmer-cuff`, [side*1.11,1.65,.14], [.46,.44,.45], granite);
    stone(`hand-${side}-glimmer-thumb`, [side*.833,1.27,.478], [.198,.177,.194], slate, [.1,0,side*.44]);
    stone(`hand-${side}-glimmer-palm`, [side*1.11,1.18,.29], [.42,.37,.36], slate);
    for (let i=0;i<3;i++) {
      stone(`hand-${side}-glimmer-knuckle-${i}`, [side*(.9+.21*i),1.13,.54], [.145,.21,.17], granite);
      gem(`hand-${side}-glimmer-vein-${i}`, [side*(.89+.22*i),1.64,.53], [.065,.2,.07], [.1,0,.22]);
    }
    rod(`token-glimmer-shin-${side}`, 'dark', [side*.26,1.29,0], [side*.48,.19,.06], .24,.31,basalt);
    for (let i=0;i<3;i++) {
      const a = .33+i*.54;
      gem(`token-glimmer-shoulder-spark-${side}-${i}`, [side*(.84+.37*Math.cos(a)),2.28+.235*Math.sin(a),.299], [.074,.157,.083], [.14,0,side*(a-1.55)]);
    }
    stone(`token-glimmer-knee-${side}`, [side*.41,.69,.18], [.32,.38,.31], granite);
    stone(`token-glimmer-foot-${side}`, [side*.51,.26,.2], [.43,.23,.56], slate);
    gem(`token-glimmer-knee-vein-${side}`, [side*.41,.72,.41], [.11,.18,.12]);
    gem(`token-glimmer-back-vein-${side}`, [side*.25,2.1,-.43], [.21,.72,.19], [-.28,0,-side*.31]);
  }
  return true;
}
