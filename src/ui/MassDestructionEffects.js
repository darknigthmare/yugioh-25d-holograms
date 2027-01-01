import * as THREE from 'three';
import { addElementalParticles } from './ElementalParticles.js';
import { bindSwarm } from './HologramSwarms.js';
import { addWaterSpray } from './WaterSpray.js';

const TAU = Math.PI * 2;
const pulse = t => Math.sin(t * Math.PI);
const clamp = t => Math.max(0, Math.min(1, t));
const tube = points => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, .035, 5);
const sample = (count, point) => Array.from({ length: count + 1 }, (_, i) => point(i / count));

// A split vane with a raised, curved shaft. Each notch opens on the trailing edge.
function feather() {
  const positions = [];
  const indices = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, y = t * 1.65, x = t * t * .32;
    const width = Math.sin(Math.PI * t) * .28;
    positions.push(x - width * (i % 4 === 2 ? .4 : 1), y + width * .55, -.06,
      x, y, width * .4, x + width * .68, y + width * .75, -.02);
    const a = i * 3;
    if (i) indices.push(a - 3, a - 2, a, a, a - 2, a + 1, a - 2, a - 1, a + 1, a + 1, a - 1, a + 2);
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  result.setIndex(indices);
  return result;
}

/** One set of buffers per resolved link, regardless of the number of slots.
 * Everything is relative to the source. The owning combat effect disposes
 * all buffers and materials on completion, cancellation or scene teardown. */
export function populateMassDestruction(shape, slots, { group, material, brightMaterial, dimMaterial, animated, banishedOffset, graveyardCount, element }) {
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const turns = slots.map((_, i) => i * 2.399963);
  const delays = slots.map((_, i) => .12 * i / Math.max(1, slots.length - 1));
  if (element) {
    // Match the falling shards and bolts to the first ground contact of each staggered slot.
    const start = shape === 'final-destiny' ? .54 : shape === 'forked-bolts' || shape === 'storm-bolts' ? .32 : .28;
    addElementalParticles({ group, animated, material: brightMaterial, origins: slots, delays, start, element });
  }
  function layer(name, geometry, palette, count, animate, flight) {
    const batch = new THREE.InstancedMesh(geometry, palette, slots.length * count);
    batch.name = name;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(batch);
    const simulate = flight && bindSwarm(batch, slots, delays, ...flight);
    animated.push(progress => {
      if (simulate?.(progress)) return;
      for (let i = 0; i < slots.length; i++) {
        const t = clamp((progress - delays[i]) / (1 - delays[i]));
        for (let k = 0; k < count; k++) {
          pose.position.copy(slots[i]);
          pose.scale.set(1, 1, 1);
          pose.rotation.set(0, 0, 0);
          animate(t, turns[i] + k * TAU / count, k, i);
          pose.updateMatrix();
          batch.setMatrixAt(i * count + k, pose.matrix);
        }
      }
      batch.instanceMatrix.needsUpdate = true;
    });
  }

  layer('destruction-footprints', new THREE.TorusGeometry(.7, .028, 5, 32), brightMaterial, 1, t => {
    pose.position.y += .09;
    pose.rotation.x = Math.PI / 2;
    const hit = clamp((t - .28) / .72);
    pose.scale.setScalar(shape === 'gravity-wells' ? pulse(t) : Math.sqrt(hit) * 1.4);
  });

  if (shape === 'mixed-return') {
    // All paths use the same clock, including cross-field destinations.
    // The points in the second set of arcs start at the banished pile.
    delays.fill(0);
    layer('return-streams', new THREE.OctahedronGeometry(.12), material, 16, (t,a,k,i) => {
      const second = i >= graveyardCount;
      const travel = clamp((t - Math.floor(k / 2) * .017) / .56);
      const turn = travel * TAU * (second ? -1 : 1) + turns[i] + (k % 2) * Math.PI;
      const arc = Math.sin(Math.PI * travel);
      pose.position.multiplyScalar(travel);
      if (second) pose.position.addScaledVector(banishedOffset,1-travel);
      pose.position.x += .38 * arc * Math.sin(turn);
      pose.position.z += .38 * arc * Math.cos(turn);
      pose.position.y += .14 + arc * (second ? 3.6 : 2.4);
      pose.rotation.set(turn,a,t*5);
      pose.scale.setScalar(arc * (1.4 - .05 * k));
    }, ['revival', 1, graveyardCount, banishedOffset]);
    layer('return-halos',new THREE.TorusGeometry(.78,.045,5,32,TAU*.67),brightMaterial,2,(t,a,k,i) => {
      const land = clamp((t - .41) / .59);
      pose.position.y += .11 + k * .1 + pulse(land) * .52;
      pose.rotation.set(Math.PI/2,0,a + (i >= graveyardCount ? -1 : 1) * land * TAU);
      pose.scale.setScalar(pulse(land) * (1 + k * .24));
    });
    for (const mesh of group.children) {
      if (!mesh.name.startsWith('return-')) continue;
      const perSlot = mesh.count / slots.length;
      const violet = new THREE.Color('#ad79ff'), green = new THREE.Color('#55ffb1');
      for (let k=0;k<mesh.count;k++) mesh.setColorAt(k, k < graveyardCount * perSlot ? green : violet);
    }
    return;
  }

  if (shape === 'rise-pair' || shape === 'rise-wave') {
    // Two intertwining streams leave the public pile. Stagger each zone,
    // with an expanding seal at the instant its own streams land.
    const count = shape === 'rise-pair' ? 16 : 12;
    layer('revival-streams', new THREE.OctahedronGeometry(.105), material, count, (t, a, k, i) => {
      const travel = clamp((t - Math.floor(k/2) * .018) / .56);
      const turn = travel * TAU + turns[i] + (k % 2) * Math.PI;
      const arc = Math.sin(Math.PI * travel);
      pose.position.multiplyScalar(travel);
      pose.position.x += .38 * arc * Math.sin(turn);
      pose.position.y += .14 + arc * (2.65 + .22 * (i % 3));
      pose.position.z += .38 * arc * Math.cos(turn);
      pose.rotation.set(turn, a, t * 5);
      pose.scale.setScalar(arc * (1.36 - .05 * k));
    }, ['revival']);
    layer('revival-seals', new THREE.TorusGeometry(.8,.046,5,32,TAU*.43), brightMaterial, 2, (t,a,k) => {
      const land = clamp((t - .39) / .61);
      pose.position.y += .13 + .15 * pulse(land);
      pose.rotation.set(Math.PI/2,0,a + land * TAU);
      pose.scale.setScalar(pulse(land) * 1.15);
    });
    layer('revival-rays', new THREE.CylinderGeometry(.025,.075,1,6), dimMaterial, 6, (t,a,k) => {
      const rise = clamp((t - .45) / .55);
      const height = pulse(rise) * (k % 2 ? 2.8 : 1.65);
      pose.position.x += .57 * Math.cos(a);
      pose.position.z += .57 * Math.sin(a);
      pose.position.y += .12 + height / 2 + rise * rise;
      pose.scale.set(1,height,1);
    }, ['rise']);
    return;
  }

  if (shape?.startsWith('arrival-')) {
    const wave = shape === 'arrival-wave', reentry = shape === 'arrival-reentry';
    // Travel from the public banished pile along one arc per final zone.
    // The amber rewind has no summon column or opening flare.
    layer('return-trails',new THREE.OctahedronGeometry(.085),material,wave ? 13 : 9,(t,a,k,i) => {
      const p = clamp((t * 1.65 - k * .023));
      const height = Math.sin(Math.PI * p) * (reentry ? .8 : wave ? 3.2 : 2.4);
      pose.position.multiplyScalar(p);
      pose.position.y += .14 + height;
      pose.position.x += .13 * Math.sin(a + p * TAU) * Math.sin(Math.PI * p);
      pose.rotation.set(a,p * TAU,a + t * 5);
      pose.scale.setScalar(Math.sin(Math.PI * p) * (1.45 - k * .055));
    }, ['arrival', reentry ? .8 : wave ? 3.2 : 2.4]);
    layer('return-portals',new THREE.TorusGeometry(.78,.042,5,32,TAU*.68),brightMaterial,2,(t,a,k) => {
      const land = clamp((t - .41) / .59);
      pose.position.y += .11 + k * .09 + pulse(land) * (reentry ? .15 : .52);
      pose.rotation.set(Math.PI/2,0,a + (reentry ? -1 : 1) * land * TAU);
      pose.scale.setScalar(pulse(land) * (1 + k * .19));
    });
    if (!reentry) layer('return-columns',new THREE.CylinderGeometry(.2,.72,2.4,12,1,true),dimMaterial,1,(t,a) => {
      const land = clamp((t - .48) / .52);
      pose.position.y += 1.2 * pulse(land);
      pose.scale.set(1,pulse(land),1);
      pose.rotation.y = a + t * 5;
    });
    return;
  }

  if (shape === 'return-grave' || shape?.startsWith('release-')) {
    // Animate the public banished pile. The number of facets is constant,
    // unrelated to the size, order or identity of its cards.
    const grave = shape === 'return-grave', hand = shape === 'release-hand';
    const extra = shape === 'release-extra';
    layer('release-gates',new THREE.TorusGeometry(.78,.046,5,32,TAU*.71),material,3,(t,a,k) => {
      const u = clamp((t-k*.052)/.87);
      pose.rotation.set(Math.PI/2+.24*pulse(u),0,a+(extra?-1:1)*TAU*u);
      pose.position.y += .14 + (grave ? 1-u : u)*(.42+k*.37);
      pose.scale.setScalar(Math.sqrt(pulse(u))*(grave?1.64-u:.72+u*.88));
    });
    layer('release-sparks',new THREE.OctahedronGeometry(.085),brightMaterial,12,(t,a,k) => {
      const u = clamp((t-.05*(k%4))/.83), spin = a+(extra?-1:1)*TAU*u;
      const r = .14+(grave?1-u:hand?u:pulse(u))*1.12;
      pose.position.x += Math.cos(spin)*r;
      pose.position.y += .16 + (grave ? 1-u*u : hand ? u : pulse(u))*(1.66+.23*(k%4));
      pose.position.z += Math.sin(spin)*r;
      pose.rotation.y = spin;
      pose.scale.set(1,2.7,1).multiplyScalar(pulse(u));
    }, ['release', grave ? 2 : hand ? 1 : extra ? -1 : 0]);
    if (!grave) {
      const rim = new THREE.RingGeometry(.89,1,4,1,Math.PI/4).scale(.64,.93,1);
      layer('release-fan',rim,material,3,(t,a,k) => {
        const u = clamp((t-.058*k)/.88), side = k-1;
        pose.position.x += side*pulse(u)*(hand?1.13:.61);
        pose.position.y += .23 + (hand ? u*2.35 : pulse(u)*1.44) + k*.12;
        pose.rotation.set(Math.PI/2-.91*pulse(u),0,side*.54*pulse(u)+(hand?0:u*Math.PI*(extra?-1:1)));
        pose.scale.setScalar(Math.sqrt(pulse(u)));
      });
    }
  } else if (shape === 'extra-stack') {
    // Abstract layers converge into a single stack. They carry no card data.
    const sheet = (t,a,k) => {
      const u = clamp((t-.05*k)/.82), spread = pulse(u)*(1-u);
      pose.position.x += Math.cos(a)*1.66*spread;
      pose.position.z += Math.sin(a)*1.66*spread;
      pose.position.y += .16 + u*(1.54+k*.14);
      pose.rotation.y = Math.PI*u + (k-1.5)*.84*spread;
      pose.rotation.x = spread*.88 + Math.PI/2;
      pose.scale.setScalar(Math.min(clamp(u*7),clamp((1-t)*6)));
    };
    // Two-sided additive boxes turn white as they overlap. Keep the centre
    // translucent and light only the narrow, rectangular outline.
    dimMaterial.blending = THREE.NormalBlending;
    dimMaterial.color.multiplyScalar(.32);
    layer('extra-sheets',new THREE.PlaneGeometry(.94,1.34),dimMaterial,4,sheet);
    const outline = new THREE.RingGeometry(.87,1,4,1,Math.PI/4).scale(.665,.948,1);
    layer('extra-rims',outline,material,4,sheet);
    layer('extra-prisms',new THREE.RingGeometry(.87,.914,6),brightMaterial,2,(t,a,k) => {
      pose.rotation.set(Math.PI/2,0,a+(k?1:-1)*t*Math.PI);
      pose.position.y += .1 + t*(1.4+k*.34);
      pose.scale.setScalar(pulse(t)**.5*1.35);
    });
  } else if (shape === 'recover-ripple' || shape === 'recover-gear') {
    const gear = shape === 'recover-gear';
    layer('recover-rings',new THREE.RingGeometry(.86,.95,gear?8:40),material,3,(t,a,k) => {
      const u = clamp((t-.09*k)/.82);
      pose.position.y += .1 + u*u*.96;
      pose.rotation.set(Math.PI/2,0,a+u*Math.PI);
      pose.scale.setScalar((1.68-u)*pulse(u)**.5);
    });
    layer('recover-rise',new THREE.OctahedronGeometry(.088),brightMaterial,12,(t,a,k) => {
      const u = clamp((t-.06*(k%4))/.82), angle = a+u*(gear?1.57:3.88);
      const radius = (1-u)*.93+.24;
      pose.position.x += Math.cos(angle)*radius;
      pose.position.z += Math.sin(angle)*radius;
      pose.position.y += .15+u*u*2.39;
      pose.rotation.y = angle;
      pose.scale.set(1,gear?2.16:3.54,1).multiplyScalar(pulse(u));
    }, ['recover', gear]);
  } else if (shape === 'return-deck' || shape === 'return-whirlpool') {
    // Abstract stack, independent of the order or number of cards in the Deck.
    const water = shape === 'return-whirlpool';
    layer('return-fan',new THREE.BoxGeometry(1.05,.045,1.48),material,3,(t,a,k) => {
      const u = clamp((t-k*.052)/.88);
      const spread = pulse(u), spin = u*(water ? TAU : Math.PI);
      const angle = spin + a, r = (water ? 1.24 : .87)*spread*(1-u);
      pose.position.x += Math.sin(angle)*r;
      pose.position.z += Math.cos(angle)*r;
      pose.position.y += .14 + .09*k + 1.52*spread;
      pose.rotation.set(.72*spread,spin+(k-1)*spread,0);
      pose.scale.setScalar(clamp(u*8)*clamp((1-u)*7));
    });
    layer('return-swirl',new THREE.TorusGeometry(.92,.044,5,32,Math.PI*1.35),brightMaterial,4,(t,a,k) => {
      const u = clamp(t*1.24-.071*k);
      pose.position.y += .18 + (water ? 2*(1-u) : pulse(u)) + .09*k;
      pose.rotation.set(Math.PI/2+.24*pulse(u),0,a+TAU*u);
      pose.scale.setScalar((1.85-u)*pulse(u));
    });
  } else if (shape === 'soul-wisps' || shape === 'soul-burst') {
    const burst = shape === 'soul-burst';
    layer('soul-halo',new THREE.TorusGeometry(.8,.066,6,36),material,2,(t,a,k) => {
      const u = clamp(t*1.18-.17*k);
      pose.position.y += .18+u*(burst ? 1.23 : 2.6);
      pose.rotation.set(Math.PI/2+.18*Math.cos(a+t*TAU),0,a);
      pose.scale.setScalar(pulse(u)*(burst ? 1+u*1.8 : 1.7-u));
    });
    layer('soul-trails',new THREE.OctahedronGeometry(.15),brightMaterial,14,(t,a,k) => {
      const u = clamp(t*1.32-.023*k), r = burst ? 2.15*u : 1.27*(1-u);
      const theta = a + (burst ? 0 : TAU*u);
      pose.position.x += Math.cos(theta)*r;
      pose.position.z += Math.sin(theta)*r;
      pose.position.y += .15+(burst ? (1.45+.32*(k%4))*pulse(u) : 3.04*u);
      pose.rotation.set(.38,theta,burst ? 1.24*u : .23);
      pose.scale.set(.73,burst ? 2.15 : 2.98,.73).multiplyScalar(pulse(u));
    }, ['soul', burst]);
  } else if (shape === 'return-wind' || shape === 'return-mirror') {
    // Lift a blank outline from each vacated slot. The arc fades before
    // reaching either hand, so it cannot single out a card in a private fan.
    const wind = shape === 'return-wind';
    layer('return-echoes',new THREE.RingGeometry(.48,.53,wind ? 32 : 4),material,3,(t,a,k) => {
      const u = clamp((t-k*.071)/.8);
      pose.position.y += .14 + u*u*3.1;
      pose.rotation.set(Math.PI/2-.65*u,0,a+u*(wind ? TAU : .72));
      pose.scale.set(1.42*pulse(u),2*pulse(u),1);
    });
    layer('return-streams',new THREE.TorusGeometry(.61,.034,5,24,Math.PI*1.14),brightMaterial,3,(t,a,k) => {
      const u = clamp((t-k*.06)/.83);
      pose.position.y += .15+u*2.35;
      pose.rotation.set(Math.PI/2+.24,0,a+u*(wind ? -TAU : 1.72));
      pose.scale.setScalar(pulse(u)*(1.96-u));
    });
  } else if (shape === 'banish-rift' || shape === 'banish-grid') {
    const grid = shape === 'banish-grid';
    layer('banish-portals',new THREE.TorusGeometry(.65,.067,6,grid ? 4 : 32),material,2,(t,a,k) => {
      const u = clamp(t*1.16-k*.12);
      pose.position.y += .14+1.24*(1-u);
      pose.rotation.set(Math.PI/2,0,(grid ? Math.PI/4 : a)+u*1.6);
      pose.scale.setScalar(1.7*pulse(u));
    });
    layer('banish-fragments',new THREE.OctahedronGeometry(.11),brightMaterial,8,(t,a,k) => {
      const u = clamp(t*1.36-k*.036);
      const radius = 1.31*(1-u*u);
      const theta = a+(grid ? 0 : TAU*u);
      pose.position.x += radius*Math.cos(theta);
      pose.position.z += radius*Math.sin(theta);
      pose.position.y += .14+1.97*(1-u);
      pose.rotation.set(.63,theta,.39);
      pose.scale.set(.8*pulse(u),2.34*pulse(u),.8*pulse(u));
    }, ['banish', grid]);
  } else if (shape === 'burst-stream' || shape === 'dark-magic') {
    const arcane = shape === 'dark-magic';
    const paths = slots.map(slot => slot.clone().setY(.28));
    const axes = paths.map(path => new THREE.Quaternion().setFromUnitVectors(up,path.clone().normalize()));
    layer('focus-beams',new THREE.CylinderGeometry(.07,.21,1,10),brightMaterial,1,(t,a,k,i) => {
      const front = clamp(t/.38), back = clamp((t-.34)/.42);
      pose.position.copy(paths[i]).multiplyScalar((front+back)*.5);
      pose.quaternion.copy(axes[i]);
      pose.scale.y = paths[i].length() * (front-back);
    });
    layer('focus-waves',new THREE.TorusGeometry(.43,.066,6,arcane ? 6 : 32),material,3,(t,a,k,i) => {
      const u = clamp((t-.08*k)/.72);
      pose.position.copy(paths[i]).multiplyScalar(u);
      pose.quaternion.copy(axes[i]);
      pose.rotateX(Math.PI/2);
      pose.rotateZ(a+u*TAU);
      pose.scale.setScalar((arcane ? 1.8 : 1.3)*pulse(u));
    });
  } else if (shape === 'needle-ceiling' || shape === 'final-destiny') {
    const fire = shape === 'final-destiny';
    layer('falling-shards',new THREE.ConeGeometry(fire ? .34 : .11,1.8,6),brightMaterial,fire ? 3 : 7,(t,a,k) => {
      const u = clamp((t-.022*k)/.54);
      const h = 4*(1-u*u);
      pose.position.x += .57*Math.cos(a) + (fire ? h*.46 : 0);
      pose.position.z += .57*Math.sin(a);
      pose.position.y += h+.42;
      pose.rotation.z = Math.PI-(fire ? .43 : 0);
      pose.scale.setScalar(1-clamp((t-.63)/.32));
    }, ['falling', fire]);
    layer('shard-ripples',new THREE.TorusGeometry(1,.06,6,24),material,2,(t,a,k) => {
      const u = clamp((t-.45-k*.09)/.46);
      pose.position.y += .08+u*.44;
      pose.rotation.x = Math.PI/2;
      pose.scale.setScalar(1.35*u);
    });
  } else if (shape === 'catastrophe' || shape === 'lightning-vortex') {
    const storm = shape === 'lightning-vortex';
    const strand = tube(sample(28,u => new THREE.Vector3(Math.cos(u*TAU)*(.25+u),3*u,
      Math.sin(u*TAU)*(.25+u))));
    layer('spiral-discharge',strand,brightMaterial,3,(t,a) => {
      pose.rotation.y = a+TAU*t;
      pose.scale.setScalar(pulse(t));
    });
    layer('swept-fragments',new THREE.OctahedronGeometry(.15),material,9,(t,a,k) => {
      const r = (storm ? 1-t : t)*1.32;
      pose.position.x += r*Math.cos(a+TAU*t);
      pose.position.z += r*Math.sin(a+TAU*t);
      pose.position.y += pulse(t)*(1+k*.22);
      pose.rotation.set(a,t*TAU,.36);
      pose.scale.set(.85,storm ? 2.45 : .88,.79).multiplyScalar(pulse(t));
    }, ['sweep', storm]);
  } else if (shape === 'burning-attack' || shape === 'burning-magic') {
    const twin = shape === 'burning-magic';
    layer('flame-helix',new THREE.OctahedronGeometry(.21),brightMaterial,10,(t,a,k) => {
      const u = clamp((t-.014*k)/.85), r = .2+.82*pulse(u);
      const angle = a+TAU*u*(twin && k%2 ? -1 : 1);
      pose.position.x += r*Math.cos(angle);
      pose.position.z += r*Math.sin(angle);
      pose.position.y += 2.6*u;
      pose.rotation.set(.36,angle,.17);
      pose.scale.set(.6,2.4,.7).multiplyScalar(pulse(u));
    }, ['fire', twin]);
    layer('flame-seal',new THREE.TorusGeometry(.87,.076,5,5),material,twin ? 2 : 1,(t,a,k) => {
      pose.rotation.set(Math.PI/2,0,(k ? -1 : 1)*TAU*t);
      pose.position.y += .24 + (twin ? 1.5*k : .4)*t;
      pose.scale.setScalar(pulse(t));
    });
  } else if (shape === 'forked-bolts' || shape === 'storm-bolts') {
    const storm = shape === 'storm-bolts';
    const bolt = tube([[0, 0, 0], [.36, .95, .1], [.03, .98, 0], [.68, 2, .15],
      [.28, 2.08, -.1], [.85, 3.2, .07], [.47, 3.12, .16], [.95, 4.8, 0]]
      .map(p => new THREE.Vector3(...p)));
    layer('lightning-forks', bolt, brightMaterial, storm ? 3 : 2, (t, angle, k) => {
      const length = clamp((t - k * .035) / .32);
      const height = k === 0 ? 1 : .5;
      pose.position.y += 4.8 * height * (1 - length);
      pose.rotation.y = angle + (storm ? t * 1.2 : 0);
      pose.scale.set((storm ? 1.5 : .86) * length, height * length, length);
      if (t > .76) pose.scale.multiplyScalar((1 - t) / .24);
    });
    layer('lightning-column', new THREE.CylinderGeometry(.04, .47, 3.4, 7, 1, true), dimMaterial, 1, t => {
      const flash = pulse(clamp((t - .24) / .57));
      pose.position.y += flash * 1.7;
      pose.scale.setScalar(flash);
    });
  } else if (shape === 'gravity-wells') {
    const core = material.clone();
    core.blending = THREE.NormalBlending;
    core.color.set('#0c0419');
    animated.push(() => { core.opacity = brightMaterial.opacity; });
    layer('gravity-core', new THREE.SphereGeometry(.66, 16, 12), core, 1, t => {
      pose.position.y += pulse(t) * .72;
      pose.scale.setScalar(pulse(t));
    });
    const spiral = tube(sample(36, u => {
      const angle = u * TAU * 1.25, r = .25 + u;
      return new THREE.Vector3(r * Math.cos(angle), .3 * u, r * Math.sin(angle));
    }));
    layer('accretion-spirals', spiral, material, 3, (t, a) => {
      pose.position.y += .72 * pulse(t);
      pose.rotation.set(.32, a - t * TAU, -.23, 'YXZ');
      pose.scale.setScalar((1.3 - t) * clamp(t * 5));
    });
  } else if (shape === 'feather-gusts') {
    const gust = tube(sample(24, u => new THREE.Vector3((u - .5) * 2, u * u, .42 * Math.sin(u * TAU))));
    layer('wind-trails', gust, material, 2, (t, a) => {
      pose.rotation.y = a;
      pose.position.y += .2 + t * .64;
      pose.scale.setScalar(pulse(t));
    });
    layer('feather-sweep', feather(), brightMaterial, 3, (t, a, k) => {
      const distance = (t - .46) * 2.5;
      pose.position.x += Math.cos(a) * distance;
      pose.position.z += Math.sin(a) * distance;
      pose.position.y += .2 + t * (1 + k * .45);
      pose.rotation.set(.3 * Math.sin(a + t * TAU), a + t * 2, .48 - t * 2);
      pose.scale.setScalar(pulse(t) * .85);
    });
  } else if (shape === 'tornadoes') {
    const funnel = tube(sample(46, u => {
      const a = u * TAU * 2.5;
      return new THREE.Vector3((.12 + u) * Math.cos(a), 2.6 * u, (.12 + u) * Math.sin(a));
    }));
    layer('tornado-funnels', funnel, material, 3, (t, a) => {
      pose.rotation.y = a + TAU * t;
      pose.scale.setScalar(Math.sqrt(pulse(t)));
    });
    layer('tornado-debris', new THREE.BoxGeometry(.08, .23, .03), brightMaterial, 8, (t, a, k) => {
      const angle = a + t * TAU * 2, r = .27 + t * (.55 + k * .06);
      pose.position.x += r * Math.cos(angle);
      pose.position.z += r * Math.sin(angle);
      pose.position.y += (1.7 + k * .15) * t;
      pose.rotation.set(angle, a, t * 4);
      pose.scale.setScalar(pulse(t));
    }, ['debris']);
  } else if (shape === 'mirror-rays') {
    const mirror = new THREE.Mesh(new THREE.CircleGeometry(.94, 8), dimMaterial);
    mirror.name = 'mirror-facet';
    mirror.position.y = 1.2;
    group.add(mirror);
    animated.push(t => { mirror.rotation.z = t * Math.PI; mirror.scale.setScalar(1.3 * pulse(t)); });
    const paths = slots.map(slot => slot.clone().sub(mirror.position));
    const axes = paths.map(ray => new THREE.Quaternion().setFromUnitVectors(up, ray.clone().normalize()));
    layer('reflected-rays', new THREE.CylinderGeometry(.05, .17, 1, 6), brightMaterial, 1, (t, a, k, i) => {
      const front = clamp((t - .1) / .35), back = clamp((t - .42) / .34);
      pose.position.copy(mirror.position).addScaledVector(paths[i], (front + back) * .5);
      pose.quaternion.copy(axes[i]);
      pose.scale.y = (front - back) * paths[i].length();
    });
    layer('mirror-splinters', new THREE.OctahedronGeometry(.12), material, 6, (t, a) => {
      const burst = clamp((t - .4) / .6);
      pose.position.x += Math.cos(a) * burst;
      pose.position.z += Math.sin(a) * burst;
      pose.position.y += 1.3 * pulse(burst);
      pose.rotation.set(burst * TAU, a, .55);
      pose.scale.setScalar(pulse(burst));
      pose.scale.y *= 2.4;
    }, ['mirror']);
  } else if (shape === 'surges') {
    layer('water-spouts', new THREE.CylinderGeometry(.87, .33, 1, 12, 1, true), dimMaterial, 1, t => {
      pose.scale.y = 2.4 * pulse(t);
      pose.position.y += pose.scale.y / 2;
      pose.rotation.y = t * TAU;
    });
    addWaterSpray({ group, animated, material: brightMaterial, origins: slots, delays, count: 11, height: 3 });
  }
}
