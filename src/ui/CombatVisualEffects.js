import * as THREE from 'three';
import { impactElement, isStormShape, addElementalParticles } from './ElementalParticles.js';
import { addWaterSpray } from './WaterSpray.js';
import { addEnergySparks } from './HologramParticles.js';
import { signatureLight } from './HologramEmissions.js';
import { breathOrigins, convergingBreath } from './HologramEmitters.js';
import { populateFieldActivation } from './FieldActivationEffects.js';
import { populateMassDestruction } from './MassDestructionEffects.js';
import { populateSummonProcedure } from './SummonProcedureEffects.js';
import { resolveCombatVisualProfile } from './CombatVisualProfiles.js';
import { resolveCardSpecificVisualProfile, populateCardSpecificVisualEffect } from './CardSpecificVisualEffects.js';

/** One short-lived effect, with no timers, assets or perpetual animation. */
export function createCombatVisualEffect(options = {}) {
  // Reject concealed payloads before any identity getter or allocation of GPU
  // resources. The scene already suppresses reduced motion; direct callers do
  // so too, rather than creating a hidden transient render loop.
  if (options.hidden === true || options.faceDown === true || options.private === true || options.reducedMotion === true
    || options.card?.isSetFaceDown === true
    || (options.profile === 'mixed-return' && (!Array.isArray(options.banishedSource)
      || options.banishedSource.length !== 3 || !options.banishedSource.every(Number.isFinite)
      || !Number.isInteger(options.graveyardCount) || options.graveyardCount < 1
      || !(options.graveyardCount < options.destructionSlots?.length)))
    || (options.destructionSlots
      && (!Array.isArray(options.destructionSlots) || !options.destructionSlots.length || options.destructionSlots.length > 24
        || options.destructionSlots.some(p => !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite))))) {
    const group = new THREE.Group();
    group.name = 'combat-suppressed'; group.visible = false;
    let disposed = false;
    return { group, profile: Object.freeze({ id: 'suppressed', shape: 'none', duration: 0 }),
      duration: 0, update: () => false, dispose: () => {
        if (disposed) return false;
        disposed = true; group.removeFromParent(); group.clear(); return true;
      } };
  }
  const baseProfile = resolveCombatVisualProfile(options);
  const resolved = resolveCardSpecificVisualProfile(options, baseProfile) || baseProfile;
  const charging = options.kind === 'attack' && options.attackStage === 'charge';
  const profile = charging
    ? Object.freeze({ ...resolved, id: 'attack-charge', shape: 'charge', duration: 1000 })
    : resolved;
  const source = new THREE.Vector3(...(options.source || [0, 2, 0]));
  const slots = options.destructionSlots?.map(p => new THREE.Vector3(...p).sub(source));
  const target = new THREE.Vector3(...(options.target || options.source || [0, 2, 0]));
  const travel = target.clone().sub(source);
  const distance = Math.max(0.01, travel.length());
  const group = new THREE.Group();
  group.name = `combat-${profile.id}`;
  group.position.copy(source);
  group.userData.profile = profile.id;
  const material = new THREE.MeshBasicMaterial({
    color: profile.color, transparent: true, opacity: 0.8, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    forceSinglePass: true
  });
  const brightMaterial = material.clone();
  brightMaterial.color.set(profile.secondary);
  const dimMaterial = material.clone();
  dimMaterial.opacity = 0.3;
  const animated = [];
  function mesh(name, geometry, usedMaterial = material) {
    const value = new THREE.Mesh(geometry, usedMaterial);
    value.name = name;
    group.add(value);
    return value;
  }
  function circle(name, radius, position, horizontal = false, usedMaterial = material, arc = Math.PI * 2) {
    const value = mesh(name, new THREE.TorusGeometry(radius, 0.025, 5, 40, arc), usedMaterial);
    value.position.copy(position);
    if (horizontal) value.rotation.x = Math.PI / 2;
    return value;
  }
  // Repeated facets keep fixed relative transforms. The trajectory and
  // expansion affect the whole group, so no frame needs matrix uploads.
  function repeat(name, geometry, paint, count, place) {
    const swarm = new THREE.InstancedMesh(geometry, paint, count);
    swarm.name = name;
    swarm.position.copy(travel);
    const pose = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      place(pose, i, 2 * Math.PI * i / count);
      pose.updateMatrix();
      swarm.setMatrixAt(i, pose.matrix);
    }
    group.add(swarm);
    return swarm;
  }
  const zero = new THREE.Vector3();
  const element = impactElement(options, profile);
  const waterStrike = profile.id === 'water' && !slots;
  const breakOnImpact = waterStrike || Boolean(element);
  const isOrb = profile.shape === 'orb' || profile.shape === 'flame';
  const attack = !slots && !charging && (options.kind || 'attack') === 'attack';
  const impactTime = profile.impactTime ?? (isOrb && !breakOnImpact ? .68 : profile.shape === 'beam' ? .48 : .56);
  const signature = attack || charging || profile.impactTime || profile.shape === 'faith'
    ? signatureLight(animated, travel) : null;
  const light = signature?.illuminate;
  const breath = attack && !options.profile && (profile.id === 'dragon-burst' || profile.shape === 'red-eyes-plume')
    ? breathOrigins(options.card, group, signature, animated) : null;
  if (slots) {
    const banishedOffset = profile.shape === 'mixed-return' ? new THREE.Vector3(...options.banishedSource).sub(source) : null;
    populateMassDestruction(profile.shape, slots, { group, material, brightMaterial, dimMaterial, animated, element,
      banishedOffset, graveyardCount:options.graveyardCount });
  } else if (charging) {
    // A finite pulse gathers at the source. No projectile or remote burst
    // can reach the target, however long the response window remains open.
    const axis = travel.clone().normalize();
    if (!axis.lengthSq()) axis.set(0, 1, 0);
    const aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
    const core = mesh('charge-core', new THREE.IcosahedronGeometry(.22, 1), brightMaterial);
    light?.(core, 'orb', profile.color, profile.secondary, 1.2, 1, 1);
    core.position.copy(axis).multiplyScalar(.38);
    animated.push(progress => {
      core.scale.setScalar(.22 + Math.sin(progress * Math.PI) * .9);
      core.rotation.y = progress * Math.PI;
    });
    for (const direction of [-1, 1]) {
      const arc = circle(`charge-arc-${direction}`, .63, zero, false, material, Math.PI * 1.5);
      light?.(arc, 'coil', profile.color, profile.secondary, 1, 1, 1);
      animated.push(progress => {
        arc.quaternion.copy(aim);
        arc.rotateZ(direction * (progress * Math.PI * 1.6 + Math.PI / 2));
        arc.rotateX(direction * .38);
        arc.position.copy(axis).multiplyScalar(.38 + direction * (1 - progress) * .26);
        arc.scale.setScalar(1.24 - progress * .9);
      });
    }
  } else {
    const hitRing = circle('impact-wave', 0.6, travel, true, brightMaterial);
    light?.(hitRing, 'coil', profile.color, profile.secondary, profile.impactTime ? .42 : .53, 1, 1);
    animated.push(progress => {
      const hit = THREE.MathUtils.clamp((progress - impactTime) / (1 - impactTime), 0, 1);
      hitRing.visible = progress >= impactTime;
      hitRing.scale.setScalar(0.3 + hit * 2.7);
    });
  }
  const rune = circle('source-rune', 0.64, zero, true, dimMaterial);
  light?.(rune, 'coil', profile.color, profile.secondary, 1.4, 1, 1);
  animated.push(progress => {
    rune.scale.setScalar(0.55 + Math.sin(progress * Math.PI) * 0.7);
    rune.rotation.z = progress * Math.PI;
  });

  const specialized = populateSummonProcedure({ options, profile, group, animated, mesh, circle, material, brightMaterial, dimMaterial })
    || populateCardSpecificVisualEffect({ options, profile, group, travel, distance, signature, breath,
    material, brightMaterial, dimMaterial, animated, mesh, circle })
    || populateFieldActivation(profile, { material, brightMaterial, dimMaterial, animated, mesh, circle });
  if (specialized) {
    // The specialized builder shares this effect's update/disposal ownership.
  } else if (profile.shape === 'field-water') {
    for (let i = 0; i < 5; i += 1) {
      const ripple = circle(`field-water-ripple-${i}`, .45 + i * .3, zero, true, i % 2 ? material : brightMaterial);
      animated.push(progress => {
        const spread = Math.max(0, progress * 1.6 - i * .12);
        ripple.visible = spread > 0 && spread < 1.3;
        ripple.scale.setScalar(.35 + spread * 1.8);
        ripple.position.y = Math.sin(progress * Math.PI + i) * .12 + i * .04;
      });
    }
    addWaterSpray({ group, animated, material: brightMaterial, origins: [zero], count: 12, height: 1.9 });
  } else if (profile.shape === 'field-growth') {
    const leafGeometry = new THREE.BufferGeometry();
    leafGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, -.17, .28, .035, 0, .68, 0, .17, .28, .035, 0, .28, -.055
    ], 3));
    leafGeometry.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
    leafGeometry.computeVertexNormals();
    for (let i = 0; i < 6; i += 1) {
      const leaf = mesh(`field-growth-leaf-${i}`, leafGeometry, i % 2 ? material : brightMaterial);
      animated.push(progress => {
        const angle = i * Math.PI / 3 + progress * 2.2;
        const radius = .6 + Math.sin(progress * Math.PI) * .65;
        leaf.position.set(Math.cos(angle) * radius, .15 + progress * (1.1 + i % 3 * .2), Math.sin(angle) * radius);
        leaf.rotation.set(.3, angle + Math.PI / 2, Math.sin(progress * 4 + i) * .65);
        leaf.scale.setScalar(.4 + Math.sin(progress * Math.PI) * .7);
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const root = circle(`field-growth-root-arc-${i}`, .75 + i * .2, zero, true, material, Math.PI * 1.3);
      root.rotation.z = i * Math.PI * 2 / 3;
      animated.push(progress => { root.scale.setScalar(.2 + Math.sin(progress * Math.PI) * 1.3); });
    }
  } else if (profile.shape === 'field-gloom') {
    const gate = mesh('field-gloom-dim-aperture', new THREE.SphereGeometry(.72, 16, 10), dimMaterial);
    gate.scale.set(1, 1.5, .2);
    gate.position.y = .9;
    for (let i = 0; i < 4; i += 1) {
      const arc = circle(`field-gloom-seal-${i}`, .65 + i * .12, new THREE.Vector3(0, .9, 0), false,
        i % 2 ? material : brightMaterial, Math.PI * 1.55);
      animated.push(progress => {
        arc.rotation.z = (i % 2 ? -1 : 1) * progress * Math.PI + i * 1.3;
        arc.scale.setScalar(.3 + Math.sin(progress * Math.PI) * .9);
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const shard = mesh(`field-gloom-rising-shard-${i}`, new THREE.ConeGeometry(.09, .65, 4), material);
      animated.push(progress => {
        const angle = i * Math.PI * 2 / 3;
        shard.position.set(Math.cos(angle) * 1.1, progress * 1.5, Math.sin(angle) * .7);
        shard.rotation.z = Math.sin(progress * 3 + i) * .25;
      });
    }
    animated.push(progress => { gate.scale.set(.7 + Math.sin(progress * Math.PI) * .35, 1.1, .2); });
  } else if (profile.shape === 'field-radiance') {
    for (let i = 0; i < 6; i += 1) {
      const ray = mesh(`field-radiance-shaft-${i}`, new THREE.CylinderGeometry(.025, .065, 1, 6),
        i % 2 ? material : brightMaterial);
      animated.push(progress => {
        const angle = i * Math.PI / 3 + progress * .4;
        const height = .3 + Math.sin(progress * Math.PI) * (1.5 + i % 2 * .4);
        ray.position.set(Math.cos(angle) * .75, height / 2, Math.sin(angle) * .75);
        ray.scale.y = height;
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const halo = circle(`field-radiance-halo-${i}`, .5 + i * .28, zero, true,
        i === 1 ? material : brightMaterial);
      animated.push(progress => {
        halo.position.y = progress * (i + 1) * .4;
        halo.scale.setScalar(.4 + Math.sin(progress * Math.PI) * .9);
      });
    }
  } else if (profile.shape === 'beam') {
    const direction = travel.clone().normalize();
    if (travel.lengthSq() < 0.0001) direction.set(0, 1, 0);
    const cold = element === 'ice' ? '#1673f4' : profile.id === 'cyber-beam' ? '#003fc3' : '#007cc8';
    if (breath?.positions.length === 3) {
      convergingBreath({ group, travel, animated, light, breath, material, brightMaterial, impactTime });
    } else {
      const beam = mesh('beam-envelope', new THREE.CylinderGeometry(0.13, 0.28, 1, 12), material);
      const core = mesh('beam-core', new THREE.CylinderGeometry(0.042, 0.085, 1, 8), brightMaterial);
      light?.(beam, 'stream', cold, profile.color, .93, 1, .82);
      light?.(core, 'stream', profile.color, profile.secondary, 1.47, 1, .82);
      for (const value of [beam, core]) value.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      animated.push(progress => {
        const reach = Math.min(1, progress / impactTime);
        for (const value of [beam, core]) {
          value.position.copy(travel).multiplyScalar(reach / 2);
          value.scale.set(1 + Math.sin(progress * 10) * 0.1, distance * reach, 1);
          value.visible = progress < 0.82;
        }
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const shock = circle(`beam-wave-${i}`, 0.24 + i * 0.07, zero, false, dimMaterial);
      light?.(shock, 'coil', cold, profile.secondary, 2.19, 1, 1);
      shock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
      animated.push(progress => {
        const delay = i * .12;
        const phase = (progress - delay) / impactTime;
        shock.position.copy(travel).multiplyScalar(THREE.MathUtils.clamp(phase, 0, 1));
        shock.visible = phase > 0 && phase < 1;
        shock.scale.setScalar(0.7 + progress);
      });
    }
  } else if (isOrb) {
    const orb = mesh('projectile', new THREE.IcosahedronGeometry(profile.shape === 'flame' ? 0.27 : 0.2, 2), brightMaterial);
    const corona = mesh('projectile-corona', new THREE.IcosahedronGeometry(0.35, 1), dimMaterial);
    light?.(orb, 'orb', profile.color, profile.secondary, 1.32, 1, .83);
    light?.(corona, 'orb', profile.color, profile.secondary, 1.39, 1, .83);
    if (waterStrike) addWaterSpray({ group, animated, material: brightMaterial, origins: [travel], travel,
      count: 18, height: 1.38, start: impactTime });
    const trails = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16), material, 5);
    trails.name = 'projectile-trails';
    light?.(trails, 'orb', profile.color, profile.secondary, .78, 1, .79);
    trails.frustumCulled = false;
    trails.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(trails);
    const trail = new THREE.Matrix4();
    const point = new THREE.Vector3();
    animated.push(progress => {
      const flight = progress / impactTime;
      const reach = Math.min(1, flight);
      orb.position.copy(travel).multiplyScalar(reach);
      corona.position.copy(orb.position);
      corona.rotation.set(progress * 3, progress * 5, 0);
      corona.scale.setScalar(1 + Math.sin(progress * 17) * 0.15);
      orb.visible = corona.visible = progress < 0.83;
      if (breakOnImpact) {
        // Let the tail catch up as the core breaks up on contact.
        const remaining = 1 - THREE.MathUtils.smoothstep(progress, impactTime, impactTime + .13);
        orb.scale.setScalar(remaining);
        corona.scale.multiplyScalar(remaining);
        orb.visible = corona.visible = remaining > 0;
      }
      trails.visible = breakOnImpact ? flight < 1.3 : progress < .78;
      if (!trails.visible) return;
      for (let index = 0; index < trails.count; index++) {
        const phase = (breakOnImpact ? flight : reach) - (index + 1) * .06;
        point.copy(travel).multiplyScalar(THREE.MathUtils.clamp(phase, 0, 1));
        const scale = (1 - index * .14) * (1 - THREE.MathUtils.smoothstep(phase, .94, 1));
        trails.setMatrixAt(index, trail.makeScale(scale, scale, scale).setPosition(point));
      }
      trails.instanceMatrix.needsUpdate = true;
    });
  } else if (!slots && (profile.shape === 'lightning' || (element === 'lightning'
    && (profile.shape === 'impact' || isStormShape(profile.shape))))) {
    // Interleave three branches by distance, so one draw range advances all
    // of them up to the impact ring. A single fade replaces the old strobe.
    const lightningMaterial = new THREE.LineBasicMaterial({ color: profile.secondary, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const points = [], indices = [], colours = [];
    const hue = new THREE.Color(profile.color).multiplyScalar(.48);
    const accent = new THREE.Color(profile.secondary);
    const c = new THREE.Color();
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const envelope = Math.sin(t * Math.PI);
      for (let branch = 0; branch < 3; branch++) {
        const index = points.length;
        const offset = new THREE.Vector3(
          Math.sin(i * 2.37 + branch) * .45,
          Math.cos(i * 3.91 + branch) * .55,
          Math.sin(i * 1.73 + branch) * .32
        );
        if (signature) {
          // Keep the zigzag perpendicular to the shot. Lateral forks
          // cannot get ahead of the visible tip, even over one zone.
          offset.addScaledVector(signature.direction, -offset.dot(signature.direction));
          c.copy(hue).lerp(accent, branch === 1 ? .91 : .06 + .39 * Math.sin(i * .83 + branch) ** 2);
          colours.push(c.r, c.g, c.b);
        }
        points.push(travel.clone().multiplyScalar(t).addScaledVector(offset, envelope));
        if (i) indices.push(index - 3, index);
      }
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    geometry.setIndex(indices);
    if (signature) {
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
      lightningMaterial.color.set(0xffffff);
      lightningMaterial.vertexColors = true;
    }
    const bolt = new THREE.LineSegments(geometry, lightningMaterial);
    bolt.name = 'lightning-branches';
    group.add(bolt);
    animated.push(progress => {
      const reach = THREE.MathUtils.smoothstep(progress, 0, impactTime);
      geometry.setDrawRange(0, 6 * Math.floor(12 * reach));
      bolt.visible = geometry.drawRange.count > 0 && progress < .84;
      lightningMaterial.opacity = brightMaterial.opacity * (1 - THREE.MathUtils.smoothstep(progress, .64, .84));
    });
  } else if (profile.shape === 'slash') {
    for (let i = 0; i < 3; i += 1) {
      const slash = circle(`blade-slash-${i}`, 0.82 + i * 0.11, travel, false, i % 2 ? brightMaterial : material, Math.PI * 1.08);
      light?.(slash, 'coil', '#37688e', profile.secondary, i === 1 ? 1.53 : 1.22, 1, 1);
      if (light && i === 1) slash.userData.bloom = true;
      slash.rotation.set(0.3, 0.4, -Math.PI / 3 + i * 0.12);
      animated.push(progress => {
        slash.visible = progress > 0.25 + i * 0.06;
        slash.rotation.z = -Math.PI / 3 + i * 0.12 + progress * 1.9;
        slash.scale.setScalar(0.4 + Math.sin(progress * Math.PI) * 0.9);
      });
    }
  } else if (profile.shape === 'shield') {
    const shield = mesh('protective-dome', new THREE.SphereGeometry(1, 20, 12), dimMaterial);
    shield.position.copy(travel);
    shield.scale.set(1.15, 1.6, 1.15);
    for (let i = 0; i < 3; i += 1) {
      const seal = circle(`barrier-seal-${i}`, 1.13, travel, false, i % 2 ? brightMaterial : material);
      seal.rotation.y = i * Math.PI / 3;
    }
    animated.push(progress => { shield.scale.setScalar(1.1 + Math.sin(progress * Math.PI) * 0.15); });
  } else if (profile.shape === 'fusion') {
    for (let strand = 0; strand < 2; strand += 1) {
      const energy = mesh(`fusion-converging-energy-${strand}`, new THREE.IcosahedronGeometry(.24, 1), strand ? brightMaterial : material);
      for (let trail = 0; trail < 4; trail += 1) {
        const echo = circle(`fusion-helix-${strand}-${trail}`, .19, travel, false, strand ? brightMaterial : dimMaterial);
        animated.push(progress => {
          const t = Math.max(0, progress - trail * .035), radius = 1.5 * (1 - t);
          const angle = t * Math.PI * 5 + strand * Math.PI;
          echo.position.copy(travel).add(new THREE.Vector3(Math.cos(angle) * radius, .3 + t * 1.5, Math.sin(angle) * radius));
          echo.scale.setScalar(.3 + (1 - t) * .8);
          if (trail === 0) energy.position.copy(echo.position);
        });
      }
    }
    const seal = circle('fusion-convergence-seal', 1.1, travel, true, material);
    animated.push(progress => { seal.rotation.z = progress * Math.PI * 2; seal.scale.setScalar(.4 + Math.sin(progress * Math.PI)); });
  } else if (profile.shape === 'synchro') {
    for (let i = 0; i < 5; i += 1) {
      const tuner = circle(`synchro-tuner-ring-${i}`, .45 + i * .13, travel, true, i % 2 ? brightMaterial : material);
      animated.push(progress => {
        tuner.position.y = travel.y + .15 + i * .38 + Math.sin(progress * Math.PI) * .8;
        tuner.scale.setScalar(.2 + Math.sin(progress * Math.PI) * 1.5);
      });
    }
    const flash = mesh('synchro-white-convergence', new THREE.IcosahedronGeometry(.5, 1), brightMaterial);
    flash.position.copy(travel).add(new THREE.Vector3(0, 1.2, 0));
    animated.push(progress => { flash.visible = progress > .42; flash.scale.setScalar(Math.sin(progress * Math.PI) * .9); });
  } else if (profile.shape === 'xyz') {
    const voidMaterial = material.clone();
    voidMaterial.color.set('#10101c'); voidMaterial.blending = THREE.NormalBlending;
    const core = mesh('xyz-dark-convergence', new THREE.SphereGeometry(.6, 16, 10), voidMaterial);
    core.position.copy(travel).add(new THREE.Vector3(0, .9, 0));
    for (let i = 0; i < 3; i += 1) {
      const orbit = circle(`xyz-golden-orbit-${i}`, .9 + i * .16, core.position, false, material);
      animated.push(progress => { orbit.rotation.set(.5 + i * .7, progress * Math.PI * 2, i * 1.1); orbit.scale.setScalar(.5 + Math.sin(progress * Math.PI)); });
    }
    animated.push(progress => { core.scale.setScalar(.2 + Math.sin(progress * Math.PI)); voidMaterial.opacity = Math.sin(progress * Math.PI) * .75; });
  } else if (profile.shape === 'link') {
    for (let i = 0; i < 4; i += 1) {
      const gate = mesh(`link-hexagonal-gate-${i}`, new THREE.TorusGeometry(.9, .025, 4, 6), i % 2 ? brightMaterial : material);
      gate.position.copy(travel);
      gate.rotation.x = Math.PI / 2;
      animated.push(progress => { gate.position.y = travel.y + .1 + i * .5 + progress * .8; gate.scale.setScalar(.2 + Math.sin(progress * Math.PI) * (1.05 - i * .1)); });
    }
    for (let i = 0; i < 6; i += 1) {
      const node = mesh(`link-network-node-${i}`, new THREE.BoxGeometry(.12, .12, .12), material);
      const a = i * Math.PI / 3;
      animated.push(progress => { node.position.copy(travel).add(new THREE.Vector3(Math.cos(a) * .95, .2 + progress * 1.7, Math.sin(a) * .95)); node.rotation.y = progress * Math.PI; });
    }
  } else if (profile.shape === 'ritual') {
    for (let i = 0; i < 3; i += 1) {
      const seal = circle(`ritual-consecration-ring-${i}`, .6 + i * .25, travel, true, i % 2 ? brightMaterial : material);
      animated.push(progress => { seal.rotation.z = (i % 2 ? -1 : 1) * progress * Math.PI; seal.scale.setScalar(.3 + Math.sin(progress * Math.PI)); });
    }
    for (let i = 0; i < 6; i += 1) {
      const light = mesh(`ritual-rising-light-${i}`, new THREE.CylinderGeometry(.035, .035, 2, 6), brightMaterial);
      const a = i * Math.PI / 3;
      light.position.copy(travel).add(new THREE.Vector3(Math.cos(a) * .85, 1, Math.sin(a) * .85));
      animated.push(progress => { light.scale.y = Math.sin(progress * Math.PI); light.position.y = travel.y + .2 + progress * 1.4; });
    }
  } else if (profile.shape === 'pendulum') {
    for (let side = 0; side < 2; side += 1) {
      const sign = side ? 1 : -1;
      const pendulum = mesh(`pendulum-swinging-energy-${side}`, new THREE.OctahedronGeometry(.19), side ? brightMaterial : material);
      animated.push(progress => {
        pendulum.position.copy(travel).add(new THREE.Vector3(sign * Math.cos(progress * Math.PI) * (1 - progress) * 1.3, .8 + Math.sin(progress * Math.PI) * 1.2, Math.sin(progress * Math.PI * 2) * .25));
        pendulum.rotation.z = sign * Math.cos(progress * Math.PI) * .6;
      });
      for (let trail = 0; trail < 3; trail += 1) {
        const echo = circle(`pendulum-swing-trail-${side}-${trail}`, .18 + trail * .05, travel, false, dimMaterial);
        animated.push(progress => { echo.position.copy(pendulum.position); echo.position.x += sign * trail * .12 * (1 - progress); echo.scale.setScalar(.3 + Math.sin(progress * Math.PI)); });
      }
    }
  } else if (profile.shape === 'flip') {
    const reveal = mesh('flip-public-reveal-panel', new THREE.BoxGeometry(.7, 1.05, .025), brightMaterial);
    reveal.position.copy(travel).add(new THREE.Vector3(0, .55, 0));
    // The blank light panel carries no hidden card art or identity.
    animated.push(progress => { reveal.rotation.y = Math.PI * (1 - progress); reveal.scale.setScalar(.55 + Math.sin(progress * Math.PI) * .3); });
  } else if (profile.shape === 'rune' || profile.shape === 'summon') {
    const center = travel;
    const clock = attack && profile.id === 'time-magic';
    for (let i = 0; i < 3; i += 1) {
      const seal = circle(`ritual-circle-${i}`, 0.55 + i * 0.22, center, profile.id !== 'time-magic', i % 2 ? brightMaterial : material);
      if (clock) {
        light(seal, 'coil', i === 1 ? '#1787c1' : '#dc630d', i === 1 ? profile.secondary : profile.color, 1.38, 1, 1);
        if (i === 1) seal.userData.bloom = true;
      }
      animated.push(progress => {
        seal.rotation.z = progress * Math.PI * (i % 2 ? -1 : 1);
        seal.scale.setScalar(0.3 + Math.sin(progress * Math.PI) * 0.9);
        if (profile.shape === 'summon') seal.position.y = center.y + progress * (i + 1) * 0.9;
      });
    }
    if (clock) {
      const dial = repeat('ritual-glyphs', new THREE.OctahedronGeometry(.08), brightMaterial, 8, (pose, i, a) => {
        pose.position.set(Math.cos(a) * .82, Math.sin(a) * .82, 0);
        pose.rotation.z = a - Math.PI / 2;
        pose.scale.y = i % 2 ? 1.41 : 2.15;
      });
      light(dial, 'orb', '#db7515', '#ffed91', 1.5, 1, 1);
      animated.push(progress => {
        dial.scale.setScalar(.3 + Math.sin(progress * Math.PI) * .9);
        dial.rotation.z = -THREE.MathUtils.smoothstep(progress, 0, impactTime) * Math.PI;
      });
    } else {
      for (let i = 0; i < 8; i += 1) {
        const angle = i * Math.PI / 4;
        const sigil = mesh(`ritual-glyph-${i}`, new THREE.OctahedronGeometry(0.08), brightMaterial);
        sigil.position.copy(center).add(new THREE.Vector3(Math.cos(angle) * 0.82, 0, Math.sin(angle) * 0.82));
      }
    }
    if (profile.shape === 'summon') {
      const pillar = mesh('summon-column', new THREE.CylinderGeometry(0.55, 0.95, 3.2, 16, 1, true), dimMaterial);
      pillar.position.copy(center).add(new THREE.Vector3(0, 1.4, 0));
      animated.push(progress => { pillar.scale.y = Math.sin(progress * Math.PI); });
    }
  } else if (profile.shape === 'sanctuary') {
    const protectedCenter = travel.clone();
    protectedCenter.y += 1.05;
    const dome = mesh('sanctuary-golden-barrier', new THREE.SphereGeometry(1, 20, 12), dimMaterial);
    dome.position.copy(protectedCenter);
    const haloCenter = protectedCenter.clone();
    haloCenter.y += 1.35;
    const halo = circle('sanctuary-halo', 0.65, haloCenter, true, brightMaterial);
    for (let i = 0; i < 2; i += 1) {
      const meridian = circle(`sanctuary-meridian-${i}`, 1.01, protectedCenter, false, material);
      meridian.rotation.y = i * Math.PI / 2;
      meridian.scale.y = 1.3;
    }
    animated.push(progress => {
      const breathe = Math.sin(progress * Math.PI);
      dome.scale.set(0.93 + breathe * 0.12, 1.22 + breathe * 0.12, 0.93 + breathe * 0.12);
      halo.scale.setScalar(0.75 + breathe * 0.35);
    });
  } else if (profile.shape === 'boost') {
    const boostCenter = travel.clone();
    boostCenter.y += 0.5;
    for (let i = 0; i < 3; i += 1) {
      const ascent = circle(`skyscraper-rise-ring-${i}`, 0.6 + i * 0.11, boostCenter, true, i % 2 ? brightMaterial : material);
      animated.push(progress => {
        ascent.position.y = travel.y + 0.1 + (progress * 1.4 + i * 0.27) % 1 * 2;
        ascent.scale.setScalar(0.85 + Math.sin(progress * Math.PI) * 0.25);
      });
    }
    for (let i = 0; i < 6; i += 1) {
      const angle = i * Math.PI / 3;
      const arrow = mesh(`skyscraper-boost-arrow-${i}`, new THREE.ConeGeometry(0.11, 0.28, 4), brightMaterial);
      arrow.position.copy(boostCenter);
      arrow.position.x += Math.cos(angle) * 0.77;
      arrow.position.z += Math.sin(angle) * 0.77;
      animated.push(progress => { arrow.position.y = travel.y + 0.35 + progress * 1.65; });
    }
  } else if (profile.shape === 'roots') {
    for (let i = 0; i < 5; i += 1) {
      const angle = i * Math.PI * 0.4;
      const radialX = Math.cos(angle);
      const radialZ = Math.sin(angle);
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(radialX * 0.91, -0.08, radialZ * 0.91),
        new THREE.Vector3(radialX * 0.63, 0.29, radialZ * 0.63),
        new THREE.Vector3(radialX * 0.4, 0.93, radialZ * 0.4),
        new THREE.Vector3(radialX * 0.17, 1.31, radialZ * 0.17)
      ]);
      const root = mesh(`ancient-forest-binding-root-${i}`, new THREE.TubeGeometry(path, 12, 0.055, 5, false), i % 2 ? material : dimMaterial);
      root.position.copy(travel);
      const leaf = mesh(`ancient-forest-leaf-${i}`, new THREE.OctahedronGeometry(0.12), brightMaterial);
      leaf.position.copy(travel);
      leaf.position.x += radialX * 0.52;
      leaf.position.z += radialZ * 0.52;
      animated.push(progress => {
        root.scale.y = Math.min(1, progress * 2.3);
        leaf.position.y = travel.y + 0.3 + progress * 1.1;
        leaf.rotation.y = progress * 2 + angle;
      });
    }
  } else if (profile.shape === 'temple-eye') {
    const center = travel.clone().add(new THREE.Vector3(0, 1.15, 0));
    for (const side of [-1, 1]) {
      const lid = circle(`temple-eye-lid-${side}`, 0.72, center, false, brightMaterial, Math.PI);
      lid.rotation.z = side < 0 ? Math.PI : 0;
      lid.scale.set(1.25, 0.48, 1);
    }
    const iris = mesh('temple-eye-iris', new THREE.IcosahedronGeometry(0.18, 1), material);
    iris.position.copy(center);
    for (let i = 0; i < 4; i += 1) {
      const angle = Math.PI / 4 + i * Math.PI / 2;
      const column = mesh(`temple-gilded-column-${i}`, new THREE.CylinderGeometry(0.085, 0.12, 1.35, 6), dimMaterial);
      column.position.copy(travel).add(new THREE.Vector3(Math.cos(angle) * 0.92, 0.7, Math.sin(angle) * 0.92));
      const crown = mesh(`temple-column-crown-${i}`, new THREE.BoxGeometry(0.25, 0.11, 0.25), brightMaterial);
      crown.position.copy(column.position).add(new THREE.Vector3(0, 0.73, 0));
    }
    const altarMaterial = material.clone();
    altarMaterial.color.set(profile.accent);
    const altar = mesh('temple-red-altar', new THREE.BoxGeometry(1.5, 0.07, 1.25), altarMaterial);
    altar.position.copy(travel);
    const seal = circle('temple-golden-seal', 1.08, travel, true, material);
    animated.push(progress => {
      const breathe = Math.sin(progress * Math.PI);
      iris.scale.setScalar(0.6 + breathe * 0.5);
      seal.scale.setScalar(0.75 + breathe * 0.3);
      altarMaterial.opacity = breathe * 0.45;
    });
  } else if (profile.shape === 'canyon-echo') {
    for (const side of [-1, 1]) {
      for (let tier = 0; tier < 3; tier += 1) {
        const ledge = mesh(`canyon-sandstone-ledge-${side}-${tier}`, new THREE.BoxGeometry(0.34 + tier * 0.11, 0.24, 1.32 - tier * 0.15), tier % 2 ? dimMaterial : material);
        ledge.position.copy(travel).add(new THREE.Vector3(side * (0.88 + tier * 0.04), tier * 0.25 + 0.12, 0));
        animated.push(progress => {
          ledge.scale.y = 0.3 + Math.sin(progress * Math.PI) * 0.7;
          ledge.position.x = travel.x + side * (1.05 - Math.sin(progress * Math.PI) * 0.17 + tier * 0.04);
        });
      }
    }
    const skyMaterial = material.clone();
    skyMaterial.color.set(profile.accent);
    for (let i = 0; i < 2; i += 1) {
      const echo = circle(`canyon-double-impact-${i}`, 0.5, travel, true, i ? brightMaterial : skyMaterial);
      animated.push(progress => {
        const pulse = Math.max(0, Math.min(1, (progress - 0.12 - i * 0.2) / 0.65));
        echo.visible = progress > 0.12 + i * 0.2;
        echo.scale.setScalar(0.5 + pulse * 1.8);
        skyMaterial.opacity = Math.sin(progress * Math.PI) * 0.65;
      });
    }
  } else if (profile.shape === 'shien-mist') {
    const center = travel.clone().add(new THREE.Vector3(0, 0.7, 0));
    for (let i = 0; i < 3; i += 1) {
      const mist = circle(`shien-purple-mist-${i}`, 0.74 + i * 0.13, center, true, i % 2 ? material : dimMaterial, Math.PI * 1.55);
      animated.push(progress => {
        mist.position.y = travel.y + 0.2 + i * 0.4 - progress * 0.22;
        mist.rotation.z = i * 2.2 - progress * Math.PI;
        mist.scale.setScalar(1.15 - Math.sin(progress * Math.PI) * 0.2);
      });
    }
    // Two curved roof outlines evoke Shien's tiered castle, rather than a
    // generic barrier; descending points make the loss of ATK readable.
    for (let tier = 0; tier < 2; tier += 1) {
      const roofPath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.86 + tier * 0.1, 0.18, 0), new THREE.Vector3(-0.63 + tier * 0.1, 0, 0),
        new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.63 - tier * 0.1, 0, 0),
        new THREE.Vector3(0.86 - tier * 0.1, 0.18, 0)
      ]);
      const roof = mesh(`shien-curved-castle-roof-${tier}`, new THREE.TubeGeometry(roofPath, 16, 0.035, 4, false), brightMaterial);
      roof.position.copy(travel).add(new THREE.Vector3(0, 1.1 + tier * 0.43, 0));
    }
    for (const side of [-1, 1]) {
      const descent = mesh(`shien-atk-descent-${side}`, new THREE.ConeGeometry(0.12, 0.28, 4), material);
      descent.rotation.z = Math.PI;
      descent.position.copy(travel).add(new THREE.Vector3(side * 0.7, 1.1, 0));
      animated.push(progress => { descent.position.y = travel.y + 1.2 - progress * 0.7; });
    }
  } else if (profile.shape === 'dark-city') {
    const skylineMaterial = material.clone();
    skylineMaterial.color.set(profile.accent);
    skylineMaterial.blending = THREE.NormalBlending;
    for (let i = 0; i < 4; i += 1) {
      const height = 0.75 + i % 3 * 0.26;
      const tower = mesh(`dark-city-shadow-tower-${i}`, new THREE.BoxGeometry(0.29, height, 0.24), skylineMaterial);
      tower.position.copy(travel).add(new THREE.Vector3((i - 1.5) * 0.42, height / 2, -0.42));
      for (let floor = 0; floor < 2; floor += 1) {
        const window = mesh(`dark-city-golden-window-${i}-${floor}`, new THREE.BoxGeometry(0.075, 0.18, 0.02), brightMaterial);
        window.position.copy(tower.position).add(new THREE.Vector3(0, floor * 0.26 - 0.12, 0.135));
        animated.push(progress => { window.scale.y = 0.6 + Math.sin(progress * Math.PI) * 0.5; });
      }
    }
    const moon = circle('dark-city-yellow-moon', 0.35, travel.clone().add(new THREE.Vector3(0, 1.32, -0.42)), false, material);
    for (const side of [-1, 1]) {
      const beam = mesh(`dark-city-golden-ascent-${side}`, new THREE.CylinderGeometry(0.035, 0.055, 1.2, 5), dimMaterial);
      beam.position.copy(travel).add(new THREE.Vector3(side * 0.86, 0.65, 0));
      const arrow = mesh(`dark-city-atk-ascent-${side}`, new THREE.ConeGeometry(0.13, 0.27, 4), brightMaterial);
      arrow.position.copy(beam.position);
      animated.push(progress => { arrow.position.y = travel.y + 0.4 + progress * 1.1; });
    }
    animated.push(progress => {
      const breathe = Math.sin(progress * Math.PI);
      moon.scale.setScalar(0.8 + breathe * 0.25);
      skylineMaterial.opacity = breathe * 0.6;
    });
  } else if (profile.shape === 'pincer') {
    for (const side of [-1, 1]) {
      const pincer = circle(`pincer-strike-${side}`, 0.7, travel, false, brightMaterial, Math.PI * 0.82);
      const fang = mesh(`pincer-fang-${side}`, new THREE.ConeGeometry(0.09, 0.54, 7), material);
      light?.(pincer, 'coil', '#709521', profile.secondary, 1.33, 1, 1);
      light?.(fang, 'orb', '#408f50', profile.color, 1.3, 1, .82);
      if (light) fang.userData.bloom = true;
      fang.rotation.z = side * Math.PI / 2;
      animated.push(progress => {
        const close = attack
          ? THREE.MathUtils.smoothstep(progress, .08, impactTime) * (1 - THREE.MathUtils.smoothstep(progress, impactTime, .87))
          : Math.sin(Math.min(1, progress * 1.6) * Math.PI);
        pincer.position.x = travel.x + side * (0.64 - close * 0.44);
        pincer.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        pincer.scale.setScalar(0.75 + close * 0.3);
        fang.position.copy(travel);
        fang.position.x += side * (0.59 - close * 0.47);
        fang.visible = progress > 0.1 && progress < 0.82;
      });
    }
  } else if (profile.shape === 'faith') {
    const book = new THREE.Group();
    book.name = 'faith-restored-spellbook';
    book.position.copy(travel);
    group.add(book);
    for (const side of [-1, 1]) {
      const leaf = new THREE.BoxGeometry(.37, .49, .043, 8);
      const p = leaf.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const distance = .5 + side * p.getX(i) / .37;
        p.setZ(i, p.getZ(i) + .088 * distance + .073 * Math.sin(distance * 3.2));
      }
      leaf.computeVertexNormals();
      const page = new THREE.Mesh(leaf, brightMaterial);
      page.name = `faith-book-page-${side}`;
      page.position.set(side * .185, 0, 0);
      light(page, 'page', '#711540', profile.secondary, 1.24, side, 1);
      page.material.blending = THREE.NormalBlending;
      book.add(page);
    }
    const blessing = circle('faith-blessing-halo', 0.77, travel, true, material);
    const rays = repeat('faith-rays', new THREE.CylinderGeometry(.025, .04, 1.25, 6), dimMaterial, 3,
      (pose, i) => pose.position.set((i - 1) * .48, .65, -.31));
    light(blessing, 'coil', '#aa3384', profile.color, 1.31, 1, 1);
    light(rays, 'stream', '#bd7044', profile.secondary, 4.4, 1, 1);
    blessing.userData.bloom = true;
    animated.push(progress => {
      const lift = .38 + .62 * Math.sin(progress * Math.PI);
      book.position.y = travel.y + lift * (attack ? 1.89 : 1.26);
      book.scale.setScalar(1.33);
      book.rotation.y = Math.sin(progress * Math.PI) * 0.25;
      book.rotation.x = -.35 - .25 * progress;
      blessing.scale.setScalar(0.7 + progress);
      rays.scale.y = lift * (attack ? 1.86 : 1.36);
    });
  } else if (profile.shape === 'search') {
    const lens = circle('sangan-search-lens', 0.43, travel, false, brightMaterial);
    const card = mesh('revealed-search-card', new THREE.BoxGeometry(0.4, 0.57, 0.035), dimMaterial);
    card.position.copy(travel);
    for (let i = 0; i < 3; i += 1) {
      const eye = mesh(`sangan-search-eye-${i}`, new THREE.IcosahedronGeometry(0.075, 1), material);
      eye.position.copy(travel);
      eye.position.y += i === 0 ? 0.21 : -0.04;
      eye.position.x += i === 0 ? 0 : i === 1 ? -0.13 : 0.13;
      eye.position.z += 0.055;
    }
    animated.push(progress => {
      lens.scale.setScalar(0.6 + Math.sin(progress * Math.PI) * 0.6);
      lens.rotation.z = progress * 1.5;
      card.position.y = travel.y + Math.sin(progress * Math.PI) * 0.3;
      card.rotation.y = progress * 0.6;
    });
  } else if (profile.shape === 'vortex') {
    for (let i = 0; i < 6; i += 1) {
      const swirl = circle(`typhoon-spiral-${i}`, 0.35 + i * 0.12, travel, true, i % 2 ? dimMaterial : material, Math.PI * 1.7);
      animated.push(progress => {
        swirl.position.y = travel.y - 0.55 + i * 0.22;
        swirl.rotation.z = progress * Math.PI * 4 + i * 0.6;
        swirl.scale.setScalar(0.45 + Math.sin(progress * Math.PI));
      });
    }
  } else if (profile.shape === 'moon') {
    const crescent = circle('moon-crescent', 0.82, travel.clone().add(new THREE.Vector3(0, 0.95, 0)), false, brightMaterial, Math.PI * 1.35);
    crescent.rotation.z = 0.7;
    const halo = mesh('moon-veil', new THREE.SphereGeometry(1, 16, 10), dimMaterial);
    halo.position.copy(travel);
    animated.push(progress => {
      crescent.scale.setScalar(0.4 + Math.sin(progress * Math.PI) * 0.7);
      halo.scale.setScalar(1.15 - progress * 0.75);
      halo.rotation.y = progress * 2;
    });
  } else if (profile.shape === 'impact' && !element) {
    const rays = repeat('impact-rays', new THREE.ConeGeometry(.045, .55, 5), brightMaterial, 8, (pose, i, a) => {
      pose.position.set(Math.cos(a) * .55, Math.sin(a) * .55, 0);
      pose.rotation.z = a - Math.PI / 2;
      pose.scale.y = i % 2 ? 1 : 1.56;
    });
    light?.(rays, 'orb', '#ff5b16', profile.secondary, 1.48, 1, 1);
    if (light) rays.userData.bloom = true;
    const start = attack ? impactTime : .4;
    animated.push(progress => {
      rays.visible = progress >= start;
      rays.scale.setScalar(.48 + 1.38 * Math.sqrt(Math.max(0, (progress - start) / (1 - start))));
    });
  }

  // A tiny instanced seven-segment label adds the actual rule value without
  // fonts, canvas textures or dozens of individual text draw calls.
  const valueLabels = {
    'temple-minds-eye': { kind: 'damage-fixed', prefix: '', value: 1000 },
    'canyon-damage': { kind: 'damage-double', prefix: 'x', value: 2 },
    'shien-mist-reduction': { kind: 'atk-decrease', prefix: '-', value: 500 },
    'dark-city-boost': { kind: 'atk-increase', prefix: '+', value: 1000 }
  };
  const labelRule = valueLabels[profile.id];
  if (labelRule) {
    const proposed = options.ruleChange?.kind === labelRule.kind ? options.ruleChange.value : labelRule.value;
    const amount = Number.isInteger(proposed) && proposed > 0 && proposed <= 1000000 ? proposed : labelRule.value;
    const text = `${labelRule.prefix}${amount}`;
    const segments = {
      a: [0, .5, .42, .075, 0], b: [.25, .25, .075, .4, 0], c: [.25, -.25, .075, .4, 0],
      d: [0, -.5, .42, .075, 0], e: [-.25, -.25, .075, .4, 0], f: [-.25, .25, .075, .4, 0],
      g: [0, 0, .42, .075, 0], h: [0, 0, .075, .42, 0],
      i: [0, 0, .45, .075, Math.PI / 4], j: [0, 0, .45, .075, -Math.PI / 4]
    };
    const glyphs = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
      5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '+': 'gh', '-': 'g', x: 'ij' };
    const strokes = [...text].flatMap((character, index) => [...glyphs[character]].map(segment => ({ index, segment })));
    const label = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .075), brightMaterial, strokes.length);
    label.name = `${profile.id}-value-label`;
    label.userData.text = text;
    label.position.copy(travel).add(new THREE.Vector3(0, 2.1, .1));
    const transform = new THREE.Object3D();
    strokes.forEach(({ index, segment }, instance) => {
      const [x, y, width, height, angle] = segments[segment];
      transform.position.set((index - (text.length - 1) / 2) * .72 + x, y, 0);
      transform.scale.set(width, height, 1);
      transform.rotation.z = angle;
      transform.updateMatrix();
      label.setMatrixAt(instance, transform.matrix);
    });
    label.instanceMatrix.needsUpdate = true;
    label.scale.setScalar(.34);
    group.add(label);
    animated.push(progress => {
      label.scale.setScalar(.27 + Math.sin(progress * Math.PI) * .07);
      label.position.y = travel.y + 2.1 + Math.sin(progress * Math.PI) * .15;
    });
  }

  if (element) {
    if (!slots) {
      const field = profile.shape.startsWith('field-');
      const origin = field ? new THREE.Vector3(0, element === 'fire' ? .48 : .25, 0) : travel;
      addElementalParticles({ group, animated, material: brightMaterial, element,
        origins: [origin], travel: field ? null : travel, start: field ? .12 : impactTime });
    }
  } else {
    addEnergySparks({ group, animated, profile, slots, origin: charging ? zero : travel, charging,
      start: attack ? impactTime : .48 });
  }
  let disposed = false;
  function update(progress) {
    if (disposed) return false;
    const value = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const envelope = Math.min(1, value / 0.12) * Math.min(1, (1 - value) / 0.25);
    material.opacity = envelope * 0.8;
    brightMaterial.opacity = envelope * 0.95;
    dimMaterial.opacity = envelope * 0.23;
    animated.forEach(callback => callback(value));
    return value < 1;
  }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    breath?.close();
    const geometries = new Set();
    const usedMaterials = new Set([material, brightMaterial, dimMaterial]);
    group.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) usedMaterials.add(object.material);
      // Instanced labels also own GPU instance buffers; geometry disposal
      // alone does not release the renderer's per-object allocation.
      if (object.isInstancedMesh) object.dispose();
    });
    geometries.forEach(geometry => geometry.dispose());
    usedMaterials.forEach(value => value.dispose());
    group.removeFromParent();
    group.clear();
    return true;
  }
  update(0);
  return { group, profile, duration: profile.duration, impactTime: attack ? impactTime : undefined,
    bindEmitters: breath?.bind, update, dispose };
}
