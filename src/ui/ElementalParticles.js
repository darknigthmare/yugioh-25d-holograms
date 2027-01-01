import * as THREE from 'three';
import { bindParticleFlight, elementalFlight } from './HologramParticles.js';
import { getTokenMonsterModelProfile } from './TokenMonsterModelProfiles.js';

// Canonical IDs from the native monster catalogue. The public renderer does
// not receive setcodes and must not interpret card names, rules or stats.
const ICE_ATTACKS = new Set([
  // Ice Barrier (0x2f)
  9056100, 9396662, 18319762, 18482591, 20700531, 23950192, 27527047, 32991027, 37806313,
  38528901, 41090784, 43256007, 44308317, 44877690, 50032342, 50088247, 50321796, 52687916,
  53535814, 53921056, 56704140, 59546528, 60161788, 64926005, 65424481, 65749035, 66661678,
  70583986, 70703416, 70980824, 73061465, 81275309, 81825063, 82498947, 88494899, 90311614, 92065772,
  // Icejade (0x16e)
  1295442, 3355732, 18494511, 28762303, 39354437, 55151012, 66749546, 82777208, 86682165,
  // Other ice and snow motifs, including the Glacial Beasts and Snowdust pair
  3070049, 4929256, 6568731, 6631034, 11449436, 13183454, 14462257, 15661378, 15893860,
  20848593, 24326617, 28348537, 30276969, 32176662, 32750510, 41077745, 43175027, 43694481,
  49275969, 51083544, 54520292, 57707471, 61802346, 64262809, 65892310,
  66870733, 67675300, 72700231, 73659078, 79169622, 85359414, 86848580, 91133740, 94515289,
  95929069, 96402918, 96565487, 97476032, 99328137
]);

export const isStormShape = shape => ['forked-bolts', 'storm-bolts', 'lightning-vortex'].includes(shape);

export function impactElement(options, profile) {
  if (profile.shape === 'charge') return;
  if (!options.destructionSlots) {
    if (profile.shape === 'field-eruption') return 'fire';
    if (profile.shape === 'field-crystal' && profile.sourceCardId === '7142724') return 'ice';
    if (options.kind && options.kind !== 'attack') return;
  }
  // Some monster attacks reuse a mass spell's visual profile. They still
  // have exactly one impact, at the confirmed attack target.
  if (isStormShape(profile.shape)) return 'lightning';
  if (['burning-attack', 'burning-magic', 'final-destiny', 'soul-burst'].includes(profile.shape)) return 'fire';
  if (options.destructionSlots) return;
  if (profile.id === 'dragon-flame') return 'fire';
  if (profile.id === 'lightning' || profile.id === 'spark-bolt') return 'lightning';
  if (options.profile || profile.sourceCardId) return;
  const card = options.card;
  if (ICE_ATTACKS.has(Number(card?.id)) || getTokenMonsterModelProfile(card?.id)?.tokenAnatomy === 'ice') return 'ice';
  if (String(card?.race).toLowerCase() === 'thunder') return 'lightning';
  if (String(card?.attribute).toUpperCase() === 'FIRE') return 'fire';
}

// A fork with triangular cross-sections and a taper at both tips. Its long
// axis is local +Y. Rotation about this axis varies the silhouette per strike.
function fork() {
  const vertices = [], colors = [], indices = [];
  function branch(points) {
    const base = vertices.length / 3;
    for (const [x, y, z, width] of points) {
      const row = vertices.length / 3;
      for (let k = 0; k < 3; k++) {
        const a = k * 2 * Math.PI / 3;
        vertices.push(x + width * Math.cos(a), y, z + width * Math.sin(a));
        colors.push(.35 + .5 * (1 - y), .6 + .4 * (1 - y), 1);
        if (row === base) continue;
        const i = row + k, j = row + (k + 1) % 3;
        indices.push(i - 3, i, j, j, j - 3, i - 3);
      }
    }
  }
  branch([[0, 0, 0, .027], [.08, .28, 0, .026], [-.07, .35, .02, .024], [.06, .62, -.05, .02],
    [-.09, .66, -.03, .014], [.01, 1, 0, 0]]);
  branch([[-.07, .35, .02, .016], [-.18, .49, .08, .012], [-.17, .58, .08, .009], [-.33, .71, .12, 0]]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

function fragment(ice) {
  const geometry = ice ? new THREE.OctahedronGeometry(1) : new THREE.IcosahedronGeometry(1);
  const position = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    if (ice) {
      // Asymmetric facets alternate between deep blue and a white glint.
      const glint = y > 0 ? 1 : .16 + Math.floor(i / 3) % 3 * .24;
      colors.setXYZ(i, glint ** 3, .15 + glint * .85, 1);
      if (y < 0) position.setXYZ(i, -.24, -.64, .1);
    } else {
      const tip = .5 + .5 * y;
      position.setX(i, position.getX(i) * (1.2 - tip) + tip * tip);
      colors.setXYZ(i, 1, 1 - .95 * tip, (1 - tip) ** 3);
    }
  }
  geometry.setAttribute('color', colors);
  return geometry;
}

/** One draw replaces the point cloud over every affected public zone.
 * All motion is a pure sample of the owning effect's normalized clock. */
export function addElementalParticles({ group, animated, material, origins, delays, start, element, travel }) {
  const ice = element === 'ice', fire = element === 'fire';
  const geometry = fire || ice ? fragment(ice) : fork();
  const tint = material.clone();
  tint.color.set(0xffffff);
  tint.vertexColors = true;
  tint.side = THREE.FrontSide;
  const count = delays ? (fire ? 10 : 5) : fire ? 24 : ice ? 18 : 9;
  const batch = new THREE.InstancedMesh(geometry, tint, origins.length * count);
  batch.name = fire ? 'fire-embers' : ice ? 'ice-shards' : 'lightning-arcs';
  if (!ice) batch.userData.bloom = true;
  batch.frustumCulled = false;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (fire) {
    batch.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(batch.count * 3), 3);
    batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
  }
  group.add(batch);

  const angle = travel ? Math.atan2(travel.x, travel.z) : 0;
  const particles = Array.from({ length: batch.count }, (_, i) => {
    const slot = Math.floor(i / count);
    const delay = delays?.[slot] ?? 0;
    const onset = delay + (1 - delay) * start;
    const launch = onset + (1 - onset) * (i % count % 4) * .075;
    return { origin: origins[slot], launch, life: (1 - launch) * (.77 + i % 4 * .076),
      yaw: angle + i * 2.399963, speed: .82 + i % 5 * .21, size: .68 + i % 7 * .09 };
  });
  const simulate = bindParticleFlight(batch, particles, (buffer, i, p) => {
    buffer.setXYZW(i, p.yaw, p.speed, p.size, p.life);
  }, elementalFlight[element]);
  const pose = new THREE.Object3D();
  const color = new THREE.Color();
  animated.push(progress => {
    batch.visible = progress > start && progress < 1;
    if (!batch.visible) return;
    tint.opacity = material.opacity;
    if (simulate(progress)) return;
    for (let i = 0; i < batch.count; i++) {
      const { origin, launch, life, yaw, speed, size } = particles[i];
      const t = THREE.MathUtils.clamp((progress - launch) / life, 0, 1);
      const envelope = Math.min(1, t * 9, (1 - t) * 4);
      pose.position.copy(origin);
      if (fire) {
        // Hot cinders lose outward momentum, curl upwards and cool to red.
        const radius = speed * t * (1.65 - t * .8), a = yaw + .52 * t;
        pose.position.x += radius * Math.sin(a);
        pose.position.z += radius * Math.cos(a);
        pose.position.y += t * (1.9 * size + .57 * t);
        pose.rotation.set(.85 * (1 - t), a + .46, 0, 'YXZ');
        const r = .105 * size * envelope * (1 - .58 * t);
        pose.scale.set(r, r * (3.3 - t), r);
        batch.setColorAt(i, color.setRGB(1, (1 - t) ** 2, .4 * (1 - t) ** 3));
      } else if (ice) {
        const r = .094 * size * envelope;
        pose.position.x += Math.sin(yaw) * speed * t;
        pose.position.z += Math.cos(yaw) * speed * t;
        pose.position.y += 6 * size * t * (1 - t);
        pose.rotation.set(.46 + t * (i % 2 ? 5 : -6), yaw, t * speed, 'YXZ');
        pose.scale.set(r, r * 2.95, r);
      } else {
        const length = (.92 + speed * .74) * (1 - (1 - t) ** 5);
        pose.rotation.set(.48 + (i % 5) * .22, yaw, 0, 'YXZ');
        pose.rotateY(yaw + .46 * t);
        pose.scale.set(1.38 * envelope, length * envelope, 1.38 * envelope);
      }
      pose.updateMatrix();
      batch.setMatrixAt(i, pose.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
    if (fire) batch.instanceColor.needsUpdate = true;
  });
}
