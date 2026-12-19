import * as THREE from 'three';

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
export function populateMassDestruction(shape, slots, { group, material, brightMaterial, dimMaterial, animated }) {
  const pose = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const turns = slots.map((_, i) => i * 2.399963);
  const delays = slots.map((_, i) => .12 * i / Math.max(1, slots.length - 1));
  function layer(name, geometry, palette, count, animate) {
    const batch = new THREE.InstancedMesh(geometry, palette, slots.length * count);
    batch.name = name;
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(batch);
    animated.push(progress => {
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

  if (shape === 'forked-bolts' || shape === 'storm-bolts') {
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
    });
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
    });
  } else if (shape === 'surges') {
    layer('water-spouts', new THREE.CylinderGeometry(.87, .33, 1, 12, 1, true), dimMaterial, 1, t => {
      pose.scale.y = 2.4 * pulse(t);
      pose.position.y += pose.scale.y / 2;
      pose.rotation.y = t * TAU;
    });
    layer('water-spray', new THREE.IcosahedronGeometry(.105), brightMaterial, 11, (t, a, k) => {
      const height = (2 + k * .09) * 4;
      pose.position.x += Math.cos(a) * t;
      pose.position.z += Math.sin(a) * t;
      pose.position.y += t * (1 - t) * height;
      pose.rotation.set(Math.atan2(1, height * (1 - 2 * t)), Math.PI / 2 - a, 0, 'YXZ');
      pose.scale.set(.68, 1 + Math.abs(1 - 2 * t) * 2.4, .68);
    });
  }
}
