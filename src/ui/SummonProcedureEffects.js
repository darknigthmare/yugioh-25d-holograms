import * as THREE from 'three';

const TAU = 2 * Math.PI;
const pulse = t => Math.sin(t * Math.PI);
const clamp = t => THREE.MathUtils.clamp(t, 0, 1);
const amount = (v, max) => Number.isInteger(v) && v > 0 && v <= max;
const arc = (point, width, steps = 64) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
  Array.from({ length: steps + 1 }, (_, i) => point(i / steps))), steps, width, 5);

// Model coordinates are relative to the front of the controller's card.
// On the board, +Z points towards the human player.
const LINK_DIRECTIONS = [
  [1, -1, 1], [2, 0, 1], [4, 1, 1], [8, -1, 0], [32, 1, 0],
  [64, -1, -1], [128, 0, -1], [256, 1, -1]
];

function star() {
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, radius = i % 2 ? .074 : .17;
    outline[i ? 'lineTo' : 'moveTo'](Math.sin(a) * radius, Math.cos(a) * radius);
  }
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, { depth: .036, bevelEnabled: false });
}

/** One public procedural detail per successful Summon. No live monster,
 * material pointer or texture enters these transient geometries. The owning
 * combat effect manages their clock, visibility and disposal. */
export function populateSummonProcedure({ options, profile, group, animated, mesh, circle,
  material, brightMaterial, dimMaterial }) {
  if (options.kind !== 'summon' || !options.summonDetail) return false;
  if (options.nativeSummonConfirmed !== true && options.galleryPreview !== true) return false;
  const detail = options.summonDetail;
  const pose = new THREE.Object3D();
  const origin = new THREE.Vector3();
  function instances(name, geometry, count, tint, animate) {
    const layer = new THREE.InstancedMesh(geometry, tint, count);
    layer.frustumCulled = false;
    layer.name = name;
    layer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(layer);
    animated.push(t => {
      for (let i = 0; i < count; i++) {
        pose.position.set(0, 0, 0);
        pose.rotation.set(0, 0, 0);
        pose.scale.setScalar(1);
        animate(t, i, i * TAU / count);
        pose.updateMatrix();
        layer.setMatrixAt(i, pose.matrix);
      }
      layer.instanceMatrix.needsUpdate = true;
    });
    return layer;
  }

  if (profile.shape === 'ritual' && amount(detail.offerings,12)) {
    const seal = circle('ritual-gate',1.22,origin,true,brightMaterial);
    animated.push(t => { seal.position.y = .12+t*1.72; seal.scale.setScalar(.76+.3*pulse(t)); });
    instances('ritual-offerings',new THREE.OctahedronGeometry(.23),detail.offerings,material,(t,i,a) => {
      const r = 1.46*(1-t*t);
      pose.position.set(Math.cos(a+TAU*t)*r,.24+2*t,Math.sin(a+TAU*t)*r);
      pose.rotation.y = a+TAU*t;
      pose.scale.y = 2.3*pulse(t);
    });
  } else if (profile.shape === 'summon' && amount(detail.tributes,5)) {
    material.color.set('#ffb240');
    instances('tribute-pillars',new THREE.CylinderGeometry(.08,.38,1,8),detail.tributes,brightMaterial,(t,i,a) => {
      const r = 1.15*(1-t*t);
      const h = 3.3*pulse(t);
      pose.position.set(r*Math.cos(a),.18+h/2,r*Math.sin(a));
      pose.scale.y = h;
    });
    const crown = circle('tribute-crown',1.19,origin,true,material);
    animated.push(t => { crown.position.y = .16+2.55*t; crown.scale.setScalar(1.27-.62*t); });
  } else if (profile.shape === 'summon' && detail.token === true) {
    instances('token-assembly',new THREE.OctahedronGeometry(.19),6,material,(t,i,a) => {
      const r = 1.3*(1-t);
      pose.position.set(r*Math.cos(a+t*TAU),.15+1.5*t,r*Math.sin(a+t*TAU));
      pose.rotation.y = t*TAU;
      pose.scale.setScalar(pulse(t));
    });
    const halo = circle('token-birth',.87,origin,true,brightMaterial);
    animated.push(t => { halo.position.y = .15+1.33*t; halo.scale.setScalar(.32+pulse(t)); });
  } else if (profile.shape === 'fusion' && amount(detail.strands, 12)) {
    material.color.set('#912cfd');
    brightMaterial.color.set('#ff9f28');
    // One incoming trail per observed public Fusion material. The endpoints
    // meet at the same focus before the halo expands.
    const radius = t => 1.52 * (1 - t * t);
    const point = (t, a, v) => v.set(radius(t) * Math.cos(t * TAU * 1.2 + a),
      .18 + 1.36 * t + .62 * pulse(t), radius(t) * Math.sin(t * TAU * 1.2 + a));
    const ribbon = arc(t => point(t, 0, new THREE.Vector3()), .05, 96);
    const trails = instances('fusion-material-ribbons', ribbon, detail.strands, material, (t, i, a) => {
      pose.rotation.y = -a;
    });
    const indicesPerStep = ribbon.index.count / 96;
    animated.push(t => {
      const front = Math.floor(clamp(t / .76) * 96);
      const back = Math.floor(clamp((t - .28) / .67) * 96);
      trails.geometry.setDrawRange(back * indicesPerStep, Math.max(0, front - back) * indicesPerStep);
    });
    instances('fusion-converging-energy-0', new THREE.IcosahedronGeometry(.18, 1), detail.strands, brightMaterial, (t, i, a) => {
      const u = clamp(t / .76);
      point(u, a, pose.position);
      pose.scale.setScalar(.55 + pulse(t) * .65);
    });
    const burst = mesh('fusion-focus', new THREE.IcosahedronGeometry(.44, 1), dimMaterial);
    burst.position.y = 1.54;
    animated.push(t => { burst.scale.setScalar(1.9 * pulse(clamp((t - .58) / .42))); });
    const seal = circle('fusion-convergence-seal', .84, origin, true, brightMaterial);
    animated.push(t => { seal.position.y = t * 1.54; seal.scale.setScalar(1.6 - t); });
  } else if (profile.shape === 'synchro' && amount(detail.level, 13)) {
    material.color.set('#13f984');
    // Separate ticks make the public Level legible around the rotating dial.
    instances('synchro-level-stars', star(), detail.level, brightMaterial, (t, i, a) => {
      const radius = 1.49 - clamp((t - .57) / .29) * 1.49;
      pose.position.set(radius * Math.cos(a), 1.42 + radius * Math.sin(a) * .76, radius * Math.sin(a) * -.34);
      pose.rotation.z = t * TAU * .2;
      pose.scale.setScalar(.38 + pulse(t));
    });
    instances('synchro-tuner-ring-0', new THREE.TorusGeometry(1, .035, 5, 56), 4, material, (t, i) => {
      const sweep = clamp((t - i * .06) / .65);
      pose.position.y = 2.73 - sweep * 2.49;
      pose.rotation.x = Math.PI / 2;
      pose.scale.setScalar(.35 + pulse(sweep) * .86);
    });
    const ray = mesh('synchro-white-convergence', new THREE.CylinderGeometry(.1, .3, 3.25, 8), dimMaterial);
    animated.push(t => {
      ray.scale.setScalar(.2 + .75 * pulse(t) + .38 * pulse(clamp((t - .68) / .32)));
      ray.position.y = ray.scale.y * 1.625;
    });
  } else if (profile.shape === 'xyz' && amount(detail.rank, 13)) {
    material.color.set('#ff9509');
    const dark = material.clone();
    dark.color.set('#080721');
    dark.blending = THREE.NormalBlending;
    const core = mesh('xyz-dark-convergence', new THREE.SphereGeometry(.74, 20, 14), dark);
    core.position.y = 1.28;
    animated.push(t => { dark.opacity = brightMaterial.opacity; core.scale.setScalar(.12 + pulse(t)); });
    // The Rank corona is independent of the current number of attachments.
    instances('xyz-rank-corona', new THREE.OctahedronGeometry(.2), detail.rank, material, (t, i, a) => {
      const angle = a + t * TAU * .3, radius = 1.48 * pulse(t);
      pose.position.set(radius * Math.cos(angle), 1.28 + radius * Math.sin(angle) * .8, .22);
      pose.rotation.set(.35, t * TAU, angle - Math.PI / 2);
      pose.scale.set(.72, 1.7, .72);
    });
    for (const sign of [-1, 1]) {
      const orbit = circle('xyz-accretion-orbit-' + sign, 1.13, core.position, false, material, TAU * .88);
      animated.push(t => {
        orbit.rotation.set(1.12, sign * .54, sign * t * TAU, 'XZY');
        orbit.scale.setScalar(.4 + pulse(t) * .73);
      });
    }
  } else if (profile.shape === 'link' && amount(detail.markers, 0x1ef) && !(detail.markers & 0x10)) {
    material.color.set('#1383ff');
    brightMaterial.color.set('#ff343c');
    const sign = options.sourceRef?.owner === 'opponent' ? -1 : 1;
    const directions = LINK_DIRECTIONS.filter(([flag]) => detail.markers & flag)
      .map(([, x, z]) => Math.atan2(sign * x, sign * z));
    instances('link-hexagonal-gate-0', new THREE.TorusGeometry(.86, .04, 5, 6), 3, material, (t, i) => {
      pose.rotation.x = Math.PI / 2;
      pose.position.y = .18 + i * .64 * pulse(t);
      pose.scale.setScalar(.8 + (.38 - i * .1) * pulse(t));
    });
    const arrow = new THREE.Shape();
    arrow.moveTo(0, .45); arrow.lineTo(.31, -.18); arrow.lineTo(0, -.04); arrow.lineTo(-.31, -.18);
    arrow.closePath();
    instances('link-marker-arrows', new THREE.ExtrudeGeometry(arrow, { depth: .09, bevelEnabled: false }),
      directions.length, brightMaterial, (t, i) => {
        const a = directions[i], r = .68 + .87 * clamp(t / .44);
        pose.position.set(Math.sin(a) * r, .22, Math.cos(a) * r);
        pose.rotation.set(Math.PI / 2, a, 0, 'YXZ');
        pose.scale.setScalar(.6 + .62 * pulse(t));
      });
    instances('link-marker-circuits', new THREE.BoxGeometry(.05, .052, 1), directions.length, material, (t, i) => {
      const a = directions[i], r = .68 + .87 * clamp(t / .44);
      pose.position.set(Math.sin(a) * r / 2, .22, Math.cos(a) * r / 2);
      pose.scale.z = r;
      pose.rotation.y = a;
    });
  } else if (profile.shape === 'pendulum' && amount(detail.group, 1e9)) {
    material.color.set('#12caff');
    brightMaterial.color.set('#ec237f');
    const angle = t => 1.08 * Math.cos(t * TAU);
    const pivot = new THREE.Vector3(0, 2.82, 0);
    const length = 1.81;
    const curve = arc(t => new THREE.Vector3(Math.sin(angle(t / 2)) * length,
      pivot.y - Math.cos(angle(t / 2)) * length, 0), .027);
    for (const side of [0, 1]) {
      const sign = side ? -1 : 1;
      const tint = side ? brightMaterial : material;
      const bob = mesh('pendulum-swinging-energy-' + side, new THREE.OctahedronGeometry(.22), tint);
      const string = mesh('pendulum-filament-' + side, new THREE.CylinderGeometry(.018, .018, length, 5), tint);
      const track = mesh('pendulum-arc-' + side, curve, tint);
      track.position.z = sign * .25;
      animated.push(t => {
        const a = angle(t) * sign;
        bob.position.set(Math.sin(a) * length, pivot.y - Math.cos(a) * length, track.position.z);
        bob.rotation.set(0, t * TAU, a, 'ZXY');
        bob.scale.set(.75, 1.44, .75);
        string.position.copy(bob.position).lerp(pivot, .5);
        string.position.z = track.position.z;
        string.rotation.z = a;
      });
    }
    const hub = mesh('pendulum-pivot', new THREE.OctahedronGeometry(.18), brightMaterial);
    hub.position.copy(pivot);
    hub.scale.z = 2;
    animated.push(t => { hub.rotation.z = t * TAU; });
  } else return false;
  return true;
}
