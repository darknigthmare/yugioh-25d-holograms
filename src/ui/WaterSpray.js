import * as THREE from 'three';
import { bindParticleFlight, waterFlight } from './HologramParticles.js';

/** One translucent draw for all public emitters. Time is sampled from the
 * combat effect so that skipped frames, pauses and replays follow the same arcs. */
export function addWaterSpray({ group, animated, material, origins, delays, travel, count, height, start = 0 }) {
  // The shared rune material lights both sides additively. A closed droplet
  // would turn white, so draw its front only and fade the trailing end.
  const geometry = new THREE.IcosahedronGeometry(.105);
  const positions = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3);
  for (let i = 0; i < positions.count; i++) {
    const tip = .5 + .5 * positions.getY(i) / .105;
    colors.setXYZ(i, .04 + .88 * tip ** 3, .25 + .75 * tip, .86 + .14 * tip);
  }
  geometry.setAttribute('color', colors);
  const tint = material.clone();
  tint.vertexColors = true;
  tint.side = THREE.FrontSide;
  const spray = new THREE.InstancedMesh(geometry, tint, origins.length * count);
  spray.name = 'water-spray';
  spray.frustumCulled = false;
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(spray);

  // Keep the forward component of a water strike. Vertical hits and fountains
  // spread radially. The golden angle separates overlapping bursts.
  const heading = new THREE.Vector3(travel?.x, 0, travel?.z).normalize();
  const yaw = Math.atan2(heading.z, heading.x);
  const drops = Array.from({ length: spray.count }, (_, i) => {
    const slot = Math.floor(i / count);
    const angle = yaw + i * 2.399963;
    const speed = .85 + .14 * (i % 6);
    const vx = Math.cos(angle) * speed + heading.x * .96;
    const vz = Math.sin(angle) * speed + heading.z * .96;
    const delay = delays?.[slot] ?? 0;
    // Reset each emitter on its own first contact, including 11-drop bursts.
    const launch = delay + (1 - delay) * (i % count % 4) * .075;
    return { origin: origins[slot], vx, vz, launch, horizontal: Math.hypot(vx, vz),
      yaw: Math.atan2(vx, vz), life: Math.min(1 - launch, .54 + .09 * (i % 6)),
      radius: .42 + .08 * (i % 5) };
  });
  const simulate = bindParticleFlight(spray, drops, (buffer, i, drop) => {
    buffer.setXYZW(i, drop.vx, drop.vz, 4 * height, drop.life);
  }, waterFlight);
  const pose = new THREE.Object3D();
  animated.push(progress => {
    const clock = (progress - start) / (1 - start);
    spray.visible = clock > 0 && clock < 1;
    if (!spray.visible) return;
    tint.opacity = material.opacity;
    if (simulate(clock)) return;
    for (let i = 0; i < drops.length; i++) {
      const { origin, vx, vz, launch, life, horizontal, yaw, radius } = drops[i];
      const t = THREE.MathUtils.clamp(clock - launch, 0, life);
      // y = vy*t - g*t²/2 with equal gravity for every drop in this burst.
      // Align the long axis with the derivative, including during descent.
      const vy = 4 * height * (life - 2 * t);
      pose.position.set(origin.x + vx * t, origin.y + 4 * height * t * (life - t), origin.z + vz * t);
      pose.rotation.set(Math.atan2(horizontal, vy), yaw, 0, 'YXZ');
      const r = radius * Math.min(1, t * 20, (life - t) * 9);
      const stretch = 1 + .39 * Math.hypot(horizontal, vy);
      const width = r / Math.sqrt(stretch);
      pose.scale.set(width, r * stretch, width);
      pose.updateMatrix();
      spray.setMatrixAt(i, pose.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  });
}
