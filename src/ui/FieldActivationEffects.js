import * as THREE from 'three';

// Decorative Field Zone animations only. All geometry and materials belong
// to the enclosing CombatVisualEffect, including meshes sharing one buffer.
const TAU = Math.PI * 2;
const pulse = t => Math.sin(t * Math.PI);
const phase = (t, delay) => THREE.MathUtils.clamp((t - delay) / (1 - delay), 0, 1);
const path = points => new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point))), 32, .022, 4, false);

export function populateFieldActivation(profile, { material, brightMaterial, dimMaterial, animated, mesh, circle }) {
  if (!profile.sourceCardId || !profile.shape.startsWith('field-')) return false;
  const origin = new THREE.Vector3();
  // Create a third colour only when used. Shared materials live and die with
  // their meshes, including on cancellation before the animation completes.
  const palette = [brightMaterial, null, material];
  const glow = i => {
    if (!palette[i % 3]) {
      const accent = material.clone();
      accent.color.set(profile.accent);
      palette[1] = accent;
      animated.push(() => { accent.opacity = brightMaterial.opacity * .85; });
    }
    return palette[i % 3];
  };
  if (profile.shape === 'field-ridges') {
    const cliff = new THREE.CylinderGeometry(.24, .47, 1, 5, 1, false);
    for (let i = 0; i < 7; i++) {
      const ridge = mesh('field-ridges-butte-' + i, cliff, i % 2 ? dimMaterial : material);
      const a = Math.PI * (i / 6 - .5);
      ridge.position.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * .8);
      ridge.rotation.y = a;
      animated.push(t => {
        const height = pulse(phase(t, .05 * i)) * (1.85 - Math.abs(i - 3) * .36);
        ridge.scale.y = height;
        ridge.position.y = height * .5;
      });
    }
    const contour = path([[-1.5,.1,0], [-.7,.3,-.1], [0,.2,.5], [.9,.42,0], [1.5,.2,.1]]);
    for (let i = 0; i < 3; i++) {
      const layer = mesh('field-ridges-contour-' + i, contour, glow(i));
      animated.push(t => {
        layer.position.set(0, i * .22 * pulse(t), t * .72);
        layer.scale.set(.1 + pulse(t), pulse(t), 1);
      });
    }
  } else if (profile.shape === 'field-crystal') {
    const crystal = new THREE.OctahedronGeometry(.33);
    for (let i = 0; i < 9; i++) {
      const point = mesh('field-crystal-facet-' + i, crystal, glow(i));
      const angle = i * TAU / 9;
      animated.push(t => {
        const lift = pulse(phase(t, i * .035)), radius = .5 + .6 * lift;
        point.position.set(radius * Math.cos(angle), lift * (1.25 + (i % 3) * .25), radius * Math.sin(angle));
        point.rotation.set(Math.sin(angle) * .32, t * 2 + angle, -Math.cos(angle) * .32);
        point.scale.set(lift * .7, lift * (1.9 + i % 3 * .4), lift * .7);
      });
    }
  } else if (profile.shape === 'field-eruption') {
    const crater = mesh('field-eruption-crater', new THREE.CylinderGeometry(.51, 1.12, .48, 12, 1, true), dimMaterial);
    crater.position.y = .24;
    circle('field-eruption-rim', .52, new THREE.Vector3(0, .48, 0), true, brightMaterial);
    const cinder = new THREE.OctahedronGeometry(.1);
    for (let i = 0; i < 9; i++) {
      const ember = mesh('field-eruption-cinder-' + i, cinder, glow(i));
      const a = i * TAU / 9;
      animated.push(t => {
        const u = phase(t, .04 * i), radius = .18 + u * 1.46;
        const height = (1.15 + i % 3 * .42) * 4;
        ember.position.set(Math.sin(a) * radius, .48 + height * u * (1 - u), Math.cos(a) * radius);
        ember.rotation.set(Math.atan2(1.46, height * (1 - 2 * u)), a, 0, 'YXZ');
        ember.scale.set(.84, 1 + Math.abs(1 - 2 * u) * 4, .84);
        ember.visible = u > 0;
      });
    }
  } else if (profile.shape === 'field-skyline') {
    const tower = new THREE.BoxGeometry(.25, 1, .3), crown = new THREE.BoxGeometry(.27, .06, .32);
    for (let i = 0; i < 5; i++) {
      const block = mesh('field-skyline-tower-' + i, tower, dimMaterial);
      const light = mesh('field-skyline-crown-' + i, crown, glow(i));
      const x = (i - 2) * .47, z = Math.abs(x) * .4 - .25;
      const peak = [1.2, 1.8, 2.4, 1.5, .86][i];
      animated.push(t => {
        const height = pulse(phase(t, i * .05)) * peak;
        block.position.set(x, height / 2, z);
        block.scale.y = height;
        light.position.set(x, height, z);
      });
    }
  } else if (profile.shape === 'field-arches') {
    const arch = path([[-.84,0,0], [-.84,1.1,0], [-.63,1.6,0], [0,2.08,0],
      [.63,1.6,0], [.84,1.1,0], [.84,0,0]]);
    const keystone = new THREE.OctahedronGeometry(.13);
    for (let i = 0; i < 5; i++) {
      const gate = mesh('field-arches-vault-' + i, arch, glow(i));
      const stone = mesh('field-arches-keystone-' + i, keystone, brightMaterial);
      animated.push(t => {
        const lift = pulse(phase(t, .065 * i)), scale = lift * (1 - i * .08);
        gate.position.z = (.8 - i * .46) * lift;
        gate.scale.set(scale, scale, 1);
        stone.position.set(0, scale * 2.08, gate.position.z);
        stone.scale.setScalar(scale);
        stone.rotation.y = t * TAU;
      });
    }
  } else if (profile.shape === 'field-stage') {
    const light = new THREE.CylinderGeometry(.42, .04, 2.15, 12, 1, true);
    light.translate(0, 1.075, 0);
    const lamp = new THREE.SphereGeometry(.14, 8, 6);
    for (let i = 0; i < 5; i++) {
      const beam = mesh('field-stage-spotlight-' + i, light, dimMaterial);
      const source = mesh('field-stage-lamp-' + i, lamp, glow(i));
      source.position.set((i - 2) * .55, .16, Math.cos(i * Math.PI / 2) * .3);
      beam.position.copy(source.position);
      animated.push(t => {
        beam.rotation.set(Math.cos(i + t * TAU) * .25, 0, Math.sin(i + t * TAU) * .44);
        beam.scale.y = pulse(t);
        source.scale.setScalar(.5 + pulse(t));
      });
    }
  } else if (profile.shape === 'field-turbine') {
    const vane = new THREE.BoxGeometry(.21, .23, .54);
    vane.translate(0, 0, .81);
    for (let i = 0; i < 8; i++) {
      const blade = mesh('field-turbine-vane-' + i, vane, glow(i));
      animated.push(t => {
        blade.position.y = .75 * pulse(t);
        blade.rotation.set(.04, i * TAU / 8 + t * TAU, .6, 'YXZ');
        blade.scale.z = .52 + pulse(t) * .6;
      });
    }
    for (let i = 0; i < 3; i++) {
      const rim = circle('field-turbine-ring-' + i, [.4, 1.2, .4][i], origin, true, glow(i));
      animated.push(t => { rim.position.y = (.34 + i * .41) * pulse(t); });
    }
  } else if (profile.shape === 'field-grid') {
    const trace = path([[0,0,0], [0,0,.48], [.32,0,.85], [.32,0,1.34]]);
    const node = new THREE.BoxGeometry(.16, .16, .16);
    for (let i = 0; i < 5; i++) {
      const lane = mesh('field-grid-trace-' + i, trace, glow(i));
      const terminal = mesh('field-grid-node-' + i, node, brightMaterial);
      const a = i * TAU / 5;
      lane.rotation.y = a;
      animated.push(t => {
        const reach = Math.min(1, phase(t, i * .05) * 2.25);
        lane.scale.set(reach, 1, reach);
        lane.position.y = pulse(t) * .5;
        terminal.position.set((.32 * Math.cos(a) + 1.34 * Math.sin(a)) * reach,
          lane.position.y + Math.max(0, t - .64) * 3,
          (1.34 * Math.cos(a) - .32 * Math.sin(a)) * reach);
        terminal.rotation.y = a + t * TAU;
        terminal.visible = reach === 1;
      });
    }
  } else if (profile.shape === 'field-orbits') {
    const sun = mesh('field-orbits-star', new THREE.IcosahedronGeometry(.36, 1), brightMaterial);
    sun.position.y = 1;
    const satellite = new THREE.IcosahedronGeometry(.1, 1);
    for (let i = 0; i < 4; i++) {
      const radius = .78 + i * .22;
      const orbit = circle('field-orbits-track-' + i, radius, sun.position, false, glow(i));
      const moon = mesh('field-orbits-satellite-' + i, satellite, brightMaterial);
      orbit.rotation.set(.55 + i * .26, .38, i * .75, 'ZXY');
      animated.push(t => {
        const a = t * TAU + i * Math.PI * .5, r = radius * pulse(t);
        orbit.scale.setScalar(pulse(t));
        moon.position.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyQuaternion(orbit.quaternion).add(sun.position);
      });
    }
  } else if (profile.shape === 'field-story') {
    const spine = mesh('field-story-spine', new THREE.CylinderGeometry(.06, .06, 1.46, 6), brightMaterial);
    spine.rotation.x = Math.PI / 2;
    const cover = new THREE.BoxGeometry(1.15, .05, 1.46);
    cover.translate(.575, 0, 0);
    const sheet = new THREE.BoxGeometry(1, .012, 1.3);
    sheet.translate(.5, 0, 0);
    animated.push(t => { spine.position.y = .2 + pulse(t) * .36; });
    for (const sign of [-1, 1]) {
      const board = mesh('field-story-cover-' + sign, cover, sign === 1 ? glow(1) : material);
      animated.push(t => {
        board.position.y = spine.position.y;
        board.rotation.z = Math.PI / 2 + sign * (.2 + pulse(t) * 1.17);
      });
    }
    for (let i = 0; i < 7; i++) {
      const page = mesh('field-story-page-' + i, sheet, dimMaterial);
      animated.push(t => {
        page.position.y = spine.position.y;
        const fold = THREE.MathUtils.smoothstep(t, i * .09, .46 + i * .09);
        page.rotation.z = Math.PI / 2 + (2 * fold - 1) * (.12 + pulse(t) * .98);
      });
    }
  } else if (profile.shape === 'field-seal') {
    for (let i = 0; i < 5; i++) {
      const seal = mesh('field-seal-inscription-' + i,
        new THREE.TorusGeometry(.9 + i * .1, .022, 4, i < 3 ? 3 : 48), glow(i));
      animated.push(t => {
        seal.rotation.set(Math.PI / 2, 0, t * (i % 2 ? 1 : -1) * Math.PI + i * .34);
        seal.position.y = pulse(t) * (i + 1) * .15;
        seal.scale.setScalar(.1 + pulse(t));
      });
    }
  } else if (profile.shape === 'field-current') {
    const strand = path(Array.from({ length: 20 }, (_, i) => {
      const t = i / 19, angle = t * 1.5 * Math.PI;
      return [Math.sin(angle) * 1.1, t * 1.9, Math.cos(angle) * 1.1];
    }));
    for (let i = 0; i < 6; i++) {
      const wind = mesh('field-current-ribbon-' + i, strand, glow(i));
      animated.push(t => {
        wind.rotation.set(.4, t * TAU + i * TAU / 6, 0);
        wind.scale.set(.5 + pulse(t) * .5, pulse(t), .5 + pulse(t) * .5);
        wind.position.y = .22;
      });
    }
  } else {
    return false;
  }
  return true;
}
