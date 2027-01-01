import * as THREE from 'three';
import { signatureLight } from './HologramEmissions.js';
import { bindSwarm } from './HologramSwarms.js';
import { strikeHand } from './HologramGauntlet.js';
import { strikeSword, strikeShield } from './HologramArms.js';

// Inspected public illustrations and the existing explicit attack mappings.
// These are presentation choices, never a rule, target, damage or procedure.
const ATTACKS = Object.freeze({
  '89631139': ['blue-eyes-stream', .55, '/cards/cropped/89631139.jpg'],
  '74677422': ['red-eyes-plume', .65, '/cards/cropped/74677422.jpg'],
  '91152256': ['celtic-sword', .62, '/cards/cropped/91152256.jpg'],
  '70781052': ['skull-forks', .35, '/cards/cropped/70781052.jpg'],
  '53183600': ['blue-eyes-stream', .55, '/cards/cropped/53183600.jpg'],
  '91842653': ['skull-forks', .35, '/cards/cropped/91842653.jpg'],
  '65458948': ['archery-arrow', .52, '/cards/cropped/65458948.jpg', '#ef92b2', '#fff1cb'],
  '65570596': ['archery-arrow', .52, '/cards/cropped/65570596.jpg', '#9d4c95', '#f4d0aa'],
  '46986414': ['magician-ring-cannon', .64, '/cards/cropped/46986414.jpg', '#9852e8', '#b2f9d8'],
  '38033121': ['magician-girl-star-spiral', .66, '/cards/cropped/38033121.jpg', '#ed79c7', '#ffe69a'],
  '32452818': ['beaver-sword-charge', .61, '/cards/cropped/32452818.jpg', '#77b6e8', '#e6f2ed'],
  '97590747': ['genie-fist-vortex', .63, '/cards/cropped/97590747.jpg', '#36b970', '#efcf6c']
});

export function resolveCardSpecificVisualProfile(options, base) {
  if (options.hidden === true || options.faceDown === true || options.card?.isSetFaceDown === true) return null;
  const kind = options.kind || 'attack';
  if (kind === 'attack' && !options.profile) {
    const id = String(options.card?.id || '').replace(/^0+(?=\d)/, '');
    const source = ATTACKS[id];
    if (source) {
      const [shape, impactTime, referenceArt, color, secondary] = source;
      return Object.freeze({ ...base, shape, impactTime, sourceCardId: id, referenceArt,
        ...(color ? { color, secondary } : {}) });
    }
  }
  if (kind === 'negate') return Object.freeze({ ...base, shape: 'broken-seal' });
  if (base.id === 'revival') return Object.freeze({ ...base, shape: 'revival-ankh', color: '#45cfc4', secondary: '#e1ffff',
    referenceArt: '/cards/cropped/83764718.jpg' });
  return null;
}

/** Append deterministic, texture-free geometry to the caller's disposable group. */
export function populateCardSpecificVisualEffect({ options, profile, group, travel, distance, signature, breath,
  material, brightMaterial, dimMaterial, animated, mesh, circle }) {
  const { impactTime } = profile;
  if (!signature && impactTime) signature = signatureLight(animated, travel);
  const { direction, right, illuminate: light } = signature || {};
  const up = signature && new THREE.Vector3().crossVectors(right, direction).normalize();
  const aim = signature && new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const pose = new THREE.Object3D();
  const position = new THREE.Vector3(), scale = new THREE.Vector3(), outward = new THREE.Vector3();
  const orientation = new THREE.Quaternion(), vertical = new THREE.Vector3(0, 1, 0);
  const muzzle = breath?.positions[0] ?? new THREE.Vector3();
  const axis = new THREE.Vector3();
  function advance(value, reach, width = 1) {
    axis.subVectors(travel, muzzle);
    value.position.copy(muzzle).addScaledVector(axis, reach / 2);
    value.scale.set(width, Math.max(.001, axis.length() * reach), width);
    value.quaternion.setFromUnitVectors(vertical, axis.normalize());
  }
  function instances(name, geometry, usedMaterial, count) {
    const value = new THREE.InstancedMesh(geometry, usedMaterial, count);
    value.name = name;
    value.frustumCulled = false;
    group.add(value);
    return value;
  }
  function commit(value, index, position, scale, quaternion = aim) {
    pose.position.copy(position);
    pose.scale.copy(scale);
    pose.quaternion.copy(quaternion);
    pose.updateMatrix();
    value.setMatrixAt(index, pose.matrix);
  }

  function weapon(beaver) {
    const parts = strikeSword(beaver);
    const blade = mesh(beaver ? 'beaver-pointed-sword' : 'celtic-pointed-silver-blade', parts.blade, brightMaterial);
    const guard = mesh((beaver ? 'beaver' : 'celtic') + '-sword-crossguard', parts.guard, material);
    light(blade, 'blade', beaver ? '#429ad4' : '#487cae', '#e3fcff', beaver ? .96 : 1.04);
    light(guard, 'alloy', '#6a8195', '#ffeecc', 1.28);
    guard.material.vertexColors = true;
    guard.material.blending = THREE.NormalBlending;
    const basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, direction, up));
    const size = THREE.MathUtils.clamp(distance * .36, .29, beaver ? .72 : .94);
    const advance = Math.min(.9, 1.87 * size / distance);
    return { blade, size, swing(reach, visible) {
      // The point stops exactly on target. As the grip moves forward,
      // lift the blade, roll the cutting face and close the arc.
      const lift = Math.sin(Math.PI * reach);
      blade.position.copy(travel).multiplyScalar(reach + (1 - reach) * advance)
        .addScaledVector(right, size * (beaver ? .41 * (1 - reach) : -.11 * lift))
        .addScaledVector(up, size * (beaver ? .41 : .67) * lift);
      blade.quaternion.copy(basis);
      blade.rotateY((beaver ? .53 : 1.13) + reach * .79);
      blade.scale.setScalar(size);
      guard.position.copy(blade.position);
      guard.quaternion.copy(blade.quaternion);
      guard.scale.copy(blade.scale);
      blade.visible = guard.visible = visible;
    } };
  }

  if (profile.shape === 'blue-eyes-stream') {
    const shell = mesh('blue-eyes-tapered-breath', new THREE.CylinderGeometry(.32, .07, 1, 10, 1, true), material);
    const core = mesh('blue-eyes-white-core', new THREE.CylinderGeometry(.07, .025, 1, 8), brightMaterial);
    core.userData.bloom = true;
    const charge = mesh('blue-eyes-source-charge', new THREE.IcosahedronGeometry(.2, 1), brightMaterial);
    light(shell, 'stream', '#0d3fd8', '#4bcfff', .89, 1, .83);
    light(core, 'stream', '#88d5ff', '#ffffff', 1.38, 1, .83);
    light(charge, 'orb', '#2072ff', '#e7ffff', 1.36, 1, .4);
    const drift = direction.clone().divideScalar(distance);
    for (const strand of [-1, 1]) {
      const points = Array.from({ length: 33 }, (_, index) => {
        const t = index / 32, angle = t * Math.PI * 6 + (strand < 0 ? Math.PI : 0);
        return travel.clone().multiplyScalar(t)
          .addScaledVector(right, Math.cos(angle) * (.12 + t * .14))
          .addScaledVector(up, Math.sin(angle) * (.12 + t * .14));
      });
      const helix = mesh(`blue-eyes-breath-helix-${strand}`,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, .026, 4, false), brightMaterial);
      light(helix, 'coil', '#117aff', '#83eeff', .78, 1, .83);
      helix.matrixAutoUpdate = false;
      animated.push(progress => {
        // Move the helix by the muzzle displacement at its base and
        // taper this offset to zero at the fixed point of impact.
        const { x, y, z } = muzzle;
        helix.matrix.set(
          1 - drift.x * x, -drift.y * x, -drift.z * x, x,
          -drift.x * y, 1 - drift.y * y, -drift.z * y, y,
          -drift.x * z, -drift.y * z, 1 - drift.z * z, z,
          0, 0, 0, 1);
        helix.matrixWorldNeedsUpdate = true;
        helix.geometry.setDrawRange(0, Math.floor(helix.geometry.index.count * Math.min(1, progress / impactTime) / 6) * 6);
        helix.visible = progress < .83;
      });
    }
    const rays = instances('blue-eyes-crystalline-impact', new THREE.ConeGeometry(.055, .45, 4), brightMaterial, 8);
    light(rays, 'fire', '#158aff', '#f4ffff', 1.71);
    animated.push(progress => {
      const reach = Math.min(1, progress / impactTime), burst = Math.max(0, (progress - impactTime) / (1 - impactTime));
      for (const value of [shell, core]) {
        advance(value, reach);
        value.visible = progress < .83;
      }
      charge.position.copy(muzzle);
      charge.scale.setScalar(.55 + Math.sin(Math.min(1, progress / .3) * Math.PI) * .65);
      charge.visible = progress < .4;
      rays.visible = progress >= impactTime;
      for (let i = 0; i < 8; i += 1) {
        const a = i * Math.PI / 4;
        outward.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        commit(rays, i, position.copy(travel).addScaledVector(outward, .2 + burst * 1.05),
          scale.set(1, .5 + burst, 1), orientation.setFromUnitVectors(vertical, outward));
      }
      rays.instanceMatrix.needsUpdate = true;
    });
  } else if (profile.shape === 'red-eyes-plume') {
    const tongues = instances('red-eyes-burning-tongues', new THREE.ConeGeometry(.17, 1.05, 6), material, 9);
    const embers = instances('red-eyes-scattered-embers', new THREE.TetrahedronGeometry(.065), brightMaterial, 12);
    const smoke = instances('red-eyes-heat-smoke', new THREE.IcosahedronGeometry(.24, 1), dimMaterial, 5);
    light(smoke, 'smoke', '#241427', '#ff6935', 1.94);
    smoke.material.blending = THREE.NormalBlending;
    const core = mesh('red-eyes-incandescent-core', new THREE.CylinderGeometry(.19, .055, 1, 8, 1, true), brightMaterial);
    core.userData.bloom = true;
    light(core, 'stream', '#ff1c06', '#ffd239', 1.32);
    light(tongues, 'fire', '#e80817', '#ffb21a', 1.43);
    light(embers, 'orb', '#ff2022', '#ffdf54', 1.3);
    animated.push(progress => {
      const reach = Math.min(1, progress / impactTime), flare = Math.sin(progress * Math.PI);
      advance(core, reach, .7 + flare * .4);
      aim.copy(core.quaternion);
      core.visible = tongues.visible = progress < .86;
      for (let i = 0; i < 9; i += 1) {
        const t = Math.max(0, reach - i * .075), a = i * 2.399963 + progress * 1.7;
        position.lerpVectors(muzzle, travel, t)
          .addScaledVector(right, Math.cos(a) * t * .46).addScaledVector(up, Math.sin(a) * t * .46);
        commit(tongues, i, position, scale.set(.55 + t * 1.2, .7 + flare * .65, .55 + t * 1.2));
      }
      for (let i = 0; i < 12; i += 1) {
        const t = Math.min(1, Math.max(0, reach - (i % 4) * .12)), a = i * 2.399963;
        const radius = (.12 + progress * .65) * (i % 3 + 1) / 3;
        commit(embers, i, position.lerpVectors(muzzle, travel, t).addScaledVector(right, Math.cos(a) * radius)
          .addScaledVector(up, Math.sin(a) * radius + progress * .15), scale.set(1, 1, 1));
      }
      for (let i = 0; i < 5; i += 1) {
        commit(smoke, i, position.lerpVectors(muzzle, travel, Math.max(0, reach - i * .14))
          .addScaledVector(up, progress * (.4 + i * .07)), scale.set(1, 1.5, 1).multiplyScalar(.4 + flare * .8));
      }
      for (const value of [tongues, embers, smoke]) value.instanceMatrix.needsUpdate = true;
      embers.visible = smoke.visible = progress > .12;
    });
  } else if (profile.shape === 'celtic-sword') {
    const sweep = mesh('celtic-filled-sword-sweep', new THREE.RingGeometry(.62, 1.1, 32, 1, -.85, Math.PI * 1.2), brightMaterial);
    const edge = mesh('celtic-silver-cut-edge', new THREE.TorusGeometry(1.1, .022, 4, 32, Math.PI * 1.2), material);
    edge.userData.bloom = true;
    const sword = weapon(false);
    light(sweep, 'cut', '#178885', '#a8fff6', .95, 1.1);
    light(edge, 'coil', '#4db3bc', '#fcfff3', 1.5);
    animated.push(progress => {
      const reach = THREE.MathUtils.smoothstep(progress, .12, impactTime), turn = -1.3 + reach * 2.2;
      for (const value of [sweep, edge]) {
        value.position.copy(travel).multiplyScalar(reach);
        value.rotation.set(.25, .4, turn - (value === edge ? .85 : 0));
        value.scale.setScalar(.4 + Math.sin(progress * Math.PI) * .75);
        value.visible = progress > .15 && progress < .9;
      }
      sword.swing(reach, progress > .08 && progress < .82);
    });
  } else if (profile.shape === 'skull-forks') {
    for (let branch = 0; branch < 3; branch += 1) {
      const points = Array.from({ length: 13 }, (_, index) => {
        const t = index / 12, zigzag = Math.sin(index * 2.8 + branch) * Math.sin(t * Math.PI);
        return travel.clone().multiplyScalar(t)
          .addScaledVector(right, (branch - 1) * .42 * (1 - t) + zigzag * .28)
          .addScaledVector(up, Math.cos(index * 2.1 + branch) * Math.sin(t * Math.PI) * .25);
      });
      const positions = points.flatMap(point => [...point.clone().addScaledVector(right, .035).toArray(),
        ...point.clone().addScaledVector(right, -.035).toArray()]);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(Array.from({ length: 12 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2,
        i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
      const bolt = mesh(`skull-forked-lightning-ribbon-${branch}`, geometry, branch === 1 ? brightMaterial : material);
      light(bolt, 'bolt', '#5718ed', '#cbe5ff', branch === 1 ? 1.68 : 1.25, 1, .82);
      if (branch === 1) bolt.userData.bloom = true;
      animated.push(progress => {
        bolt.geometry.setDrawRange(0, Math.floor(12 * Math.min(1, progress / impactTime)) * 6);
        bolt.visible = progress < .82; // Continuous fade, never a strobe.
      });
    }
    for (const side of [-1, 1]) {
      const charge = mesh(`skull-claw-charge-${side}`, new THREE.IcosahedronGeometry(.18, 1), brightMaterial);
      light(charge, 'orb', '#481aea', '#c4f6ff', 1.26);
      charge.position.copy(right).multiplyScalar(side * .42);
      animated.push(progress => { charge.scale.setScalar(.5 + Math.sin(progress * Math.PI) * .6); });
    }
    const crown = circle('skull-electric-impact-crown', .44, travel, false, material, Math.PI * 1.65);
    light(crown, 'coil', '#5d25d6', '#d2faff', 1.18);
    crown.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
    animated.push(progress => { crown.visible = progress > impactTime; crown.scale.setScalar(.3 + progress * 1.6); });
  } else if (profile.shape === 'archery-arrow') {
    const shaft=mesh('archery-arrow-shaft',new THREE.CylinderGeometry(.018,.018,.65,6),material);
    const tip=mesh('archery-arrow-head',new THREE.ConeGeometry(.065,.17,4),brightMaterial);
    const feather=mesh('archery-arrow-fletching',new THREE.BoxGeometry(.11,.14,.012),material);
    const ring=circle('archery-arrow-impact',.24,travel,false,brightMaterial);
    shaft.quaternion.copy(aim);tip.quaternion.copy(aim);feather.quaternion.copy(aim);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction);
    light(shaft,'alloy',profile.color,profile.secondary,1.05);
    animated.push(progress=>{
      const reach=THREE.MathUtils.smoothstep(progress,.06,impactTime);
      shaft.position.copy(travel).multiplyScalar(reach).addScaledVector(direction,-.495);
      tip.position.copy(travel).multiplyScalar(reach).addScaledVector(direction,-.085);
      feather.position.copy(shaft.position).addScaledVector(direction,-.23);
      shaft.visible=tip.visible=feather.visible=progress<impactTime;
      ring.visible=progress>=impactTime&&progress<.85;
      ring.scale.setScalar(.3+Math.max(0,progress-impactTime)*4);
    });
  } else if (profile.shape === 'magician-ring-cannon') {
    // The public illustration supplies the staff's green tip and circular
    // spell motif. The rings travel toward the actual public attack target.
    const rings = instances('dark-magician-travelling-spell-rings',
      new THREE.TorusGeometry(.42, .035, 5, 32), material, 5);
    const front = mesh('dark-magician-staff-tip-charge', new THREE.IcosahedronGeometry(.2, 1), brightMaterial);
    front.userData.bloom = true;
    const ray = mesh('dark-magician-hollow-magic-cannon',
      new THREE.CylinderGeometry(.13, .025, 1, 10, 1, true), brightMaterial);
    light(rings, 'coil', '#5a11d6', '#e075ff', 1.46);
    light(ray, 'stream', '#7118da', '#acfbff', 1.23);
    light(front, 'orb', '#00ac8a', '#b6ffe1', 1.24);
    ray.quaternion.copy(aim);
    const ringAim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
    animated.push(progress => {
      const reach = THREE.MathUtils.smoothstep(progress, .08, impactTime), flare = Math.sin(progress * Math.PI);
      front.position.copy(travel).multiplyScalar(reach);
      front.scale.setScalar(.7 + flare * .65);
      ray.position.copy(travel).multiplyScalar(reach / 2);
      ray.scale.set(.7 + flare * .3, Math.max(.001, distance * reach), .7 + flare * .3);
      ray.visible = front.visible = rings.visible = progress < .87;
      for (let i = 0; i < 5; i += 1) {
        const t = Math.max(0, reach - i * .1);
        commit(rings, i, position.copy(travel).multiplyScalar(t),
          scale.setScalar(.42 + t * .75), ringAim);
      }
      rings.instanceMatrix.needsUpdate = true;
    });
  } else if (profile.shape === 'magician-girl-star-spiral') {
    const starGeometry = new THREE.BufferGeometry();
    const vertices = [0, 0, 0];
    for (let i = 0; i < 10; i += 1) {
      const angle = Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? .085 : .21;
      vertices.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    }
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    starGeometry.setIndex(Array.from({ length: 10 }, (_, i) => [0, i + 1, (i + 1) % 10 + 1]).flat());
    const stars = instances('magician-girl-orbiting-five-point-stars', starGeometry, brightMaterial, 7);
    const charge = mesh('magician-girl-golden-staff-tip', new THREE.IcosahedronGeometry(.18, 1), brightMaterial);
    charge.userData.bloom = true;
    light(stars, 'star', '#ff932e', '#fff8c0', 1.05);
    light(charge, 'orb', '#ff5147', '#ffe6ad', 1.18);
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 41 }, (_, i) => {
        const t = i / 40, angle = t * Math.PI * 5 + (side < 0 ? Math.PI : 0), radius = .11 + t * .23;
        return travel.clone().multiplyScalar(t).addScaledVector(right, Math.cos(angle) * radius)
          .addScaledVector(up, Math.sin(angle) * radius);
      });
      const ribbon = mesh(`magician-girl-pink-spiral-${side}`,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, .032, 4, false), material);
      light(ribbon, 'coil', '#b32680', '#ffa2eb', 1.27);
      animated.push(progress => {
        ribbon.geometry.setDrawRange(0, Math.floor(ribbon.geometry.index.count
          * THREE.MathUtils.smoothstep(progress, .06, impactTime) / 6) * 6);
        ribbon.visible = progress < .86;
      });
    }
    animated.push(progress => {
      const reach = THREE.MathUtils.smoothstep(progress, .06, impactTime);
      charge.position.copy(travel).multiplyScalar(reach);
      charge.visible = stars.visible = progress < .89;
      for (let i = 0; i < 7; i += 1) {
        const t = Math.max(0, reach - i * .055), a = t * Math.PI * 5 + i * .65;
        commit(stars, i, position.copy(travel).multiplyScalar(t)
          .addScaledVector(right, Math.cos(a) * (.2 + t * .33))
          .addScaledVector(up, Math.sin(a) * (.2 + t * .33)), scale.setScalar(.65 + reach * .6),
          orientation.setFromAxisAngle(direction, a));
      }
      stars.instanceMatrix.needsUpdate = true;
    });
  } else if (profile.shape === 'beaver-sword-charge') {
    const sword = weapon(true);
    sword.blade.userData.bloom = true;
    const parts = strikeShield();
    const shield = mesh('beaver-five-sided-shield', parts.body, material);
    const boss = mesh('beaver-shield-silver-boss', parts.boss, brightMaterial);
    const shieldAim = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(right.clone().negate(), up, direction));
    const sweep = mesh('beaver-silver-sword-cut', new THREE.RingGeometry(.48, .74, 28, 1, -.65, Math.PI * 1.1), brightMaterial);
    const outline = circle('beaver-shield-impact-ring', .54, travel, false, dimMaterial, Math.PI * 1.5);
    light(shield, 'alloy', '#173235', '#c4e3cd', 1.25);
    shield.material.blending = THREE.NormalBlending;
    light(boss, 'alloy', '#d5dcc6', '#fffcdc', 1.06);
    light(sweep, 'cut', '#347ab9', '#d6f7ff', .86, .74);
    animated.push(progress => {
      const reach = THREE.MathUtils.smoothstep(progress, .09, impactTime);
      sword.swing(reach, progress < .8);
      shield.position.copy(sword.blade.position).addScaledVector(right, -1.13 * sword.size)
        .addScaledVector(up, .57 * sword.size).addScaledVector(direction, -1.61 * sword.size);
      shield.quaternion.copy(shieldAim).multiply(orientation.setFromAxisAngle(vertical, -1.02 + reach * .32));
      shield.scale.setScalar(.85 * sword.size);
      boss.position.copy(shield.position);
      boss.quaternion.copy(shield.quaternion);
      boss.scale.copy(shield.scale);
      shield.visible = boss.visible = progress < .8;
      sweep.position.copy(travel).multiplyScalar(reach); sweep.rotation.set(.15, .3, -1.1 + reach * 2.2);
      sweep.scale.setScalar(.5 + Math.sin(progress * Math.PI) * .5);
      sweep.visible = progress > .17 && progress < .86;
      outline.visible = progress >= impactTime; outline.scale.setScalar(.35 + progress * 1.1);
    });
  } else if (profile.shape === 'genie-fist-vortex') {
    // The two hands share the same knuckles as the projected figure.
    // Roll the near wrist to expose the folded fingers, the other away.
    const fists = instances('la-jinn-paired-fists-and-knuckles', strikeHand(), material, 2);
    const fistAim = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, direction, up));
    const wrists = [-1.46, .45].map(angle => fistAim.clone().multiply(orientation.setFromAxisAngle(vertical, angle)));
    const rim = [[.128,-.086],[.181,-.086],[.198,-.07],[.174,-.049],[.17,.048],[.19,.07],[.157,.081],[.128,.074]];
    const cuffs = instances('la-jinn-golden-wrist-cuffs', new THREE.LatheGeometry(
      rim.map(([r, h]) => new THREE.Vector2(r, h)), 12), brightMaterial, 2);
    cuffs.userData.bloom = true;
    light(fists, 'fist', '#001914', '#32ce82', 1.4);
    fists.material.blending = THREE.NormalBlending;
    light(cuffs, 'cuff', '#642304', '#ffe479', .95);
    const punchSize = THREE.MathUtils.clamp(distance * .57, .33, 1.23);
    const reach = 1 - Math.min(.61, .488 * punchSize / distance);
    function punch(point, side, t) {
      const angle = t * Math.PI * 4 - .54, radius = (.215 + t * .063 + .119 * Math.sin(t * Math.PI)) * punchSize;
      return point.copy(travel).multiplyScalar(t * reach).addScaledVector(right, side * Math.cos(angle) * radius)
        .addScaledVector(up, side * Math.sin(angle) * radius);
    }
    for (const hand of [0, 1]) {
      const side = hand ? -1 : 1;
      const points = Array.from({ length: 37 }, (_, i) => punch(new THREE.Vector3(), side, i / 36));
      const curve = new THREE.CatmullRomCurve3(points);
      const volute = mesh(`la-jinn-green-genie-volute-${side}`,
        new THREE.TubeGeometry(curve, 40, .055, 5, false), dimMaterial);
      light(volute, 'coil', '#0c8155', '#71ffc3', 2.98);
      animated.push(progress => {
        const t = THREE.MathUtils.smoothstep(progress, .09 + .086 * hand, impactTime + .061 * hand);
        const size = (.52 + .48 * t) * punchSize;
        const center = curve.getPointAt(t, outward);
        commit(cuffs, hand, center, scale.setScalar(size), fistAim);
        commit(fists, hand, position.copy(center).addScaledVector(direction, .207 * size), scale, wrists[hand]);
        volute.geometry.setDrawRange(0, Math.round(40 * t) * 30);
        volute.visible = progress < .87;
      });
    }
    animated.push(progress => {
      fists.visible = cuffs.visible = progress < .87;
      fists.instanceMatrix.needsUpdate = cuffs.instanceMatrix.needsUpdate = true;
    });
  } else if (profile.shape === 'broken-seal') {
    for (let i = 0; i < 4; i += 1) {
      const arc = circle(`negated-broken-seal-quarter-${i}`, .78, travel, false, material, Math.PI * .36);
      animated.push(progress => {
        arc.rotation.z = i * Math.PI / 2 + progress * .45;
        arc.position.copy(travel);
        arc.position.x += Math.cos(i * Math.PI / 2) * progress * .28;
        arc.position.y += Math.sin(i * Math.PI / 2) * progress * .28;
      });
    }
    for (const side of [-1, 1]) {
      const cross = mesh(`negation-cross-${side}`, new THREE.BoxGeometry(.12, 1.4, .035), brightMaterial);
      cross.position.copy(travel); cross.rotation.z = side * Math.PI / 4;
      animated.push(progress => { cross.scale.y = .35 + Math.sin(progress * Math.PI) * .65; });
    }
  } else if (profile.shape === 'shatter') {
    const shards = instances('destruction-fractured-light-shards', new THREE.TetrahedronGeometry(.16), material, 18);
    const fault = circle('destruction-fracture-ring', .7, travel, true, brightMaterial, Math.PI * 1.65);
    const simulate = bindSwarm(shards, [travel], [0], 'fragments');
    animated.push(progress => {
      const burst = THREE.MathUtils.smoothstep(progress, .08, .8);
      fault.rotation.z = progress * .7; fault.scale.setScalar(.3 + burst * 1.4);
      if (simulate(progress)) return;
      const flight = Math.max(0, (progress-.08)/.92);
      for (let i = 0; i < 18; i += 1) {
        const a = i * 2.399963, height = 1 - (i + .5) / 18 * 2;
        const radius = Math.sqrt(1 - height * height) * burst * (1.1 + i % 3 * .18);
        pose.rotation.set(i * .7 + progress * 2, i * .3, progress * 3);
        position.copy(travel);
        position.x += Math.cos(a) * radius;
        // Absolute time keeps the fall deterministic when seeking or pausing.
        // Settle all shards above the slot, never under the board.
        const altitude = .42 + flight*(3.25 + 1.6*height - 5.65*flight);
        const bounce = .11*Math.sin(Math.PI * THREE.MathUtils.clamp(-altitude/.72,0,1));
        position.y += Math.max(.085, altitude) + bounce;
        position.z += Math.sin(a) * radius;
        commit(shards, i, position, scale.set(.35, 1.3, .6).multiplyScalar(1 - progress * .7), orientation.copy(pose.quaternion));
      }
      shards.instanceMatrix.needsUpdate = true;
    });
  } else if (profile.shape === 'revival-ankh') {
    // Monster Reborn's inspected ankh is an explicit visual symbol. Only a
    // confirmed summon raises it; a declared Spell merely charges its seal.
    const confirmed = options.kind === 'summon';
    const center = travel.clone().add(new THREE.Vector3(0, confirmed ? .45 : .2, 0));
    const loop = circle('revival-ankh-loop', .23, center.clone().add(new THREE.Vector3(0, .68, 0)), false, material);
    loop.scale.set(.8, 1.2, 1);
    const stem = mesh('revival-ankh-stem', new THREE.BoxGeometry(.11, .75, .09), material);
    stem.position.copy(center).add(new THREE.Vector3(0, .13, 0));
    const cross = mesh('revival-ankh-crossbar', new THREE.BoxGeometry(.66, .12, .09), brightMaterial);
    cross.position.copy(center).add(new THREE.Vector3(0, .45, 0));
    const rising = confirmed ? mesh('confirmed-revival-light-column',
      new THREE.CylinderGeometry(.42, .75, 2.1, 12, 1, true), dimMaterial) : null;
    if (rising) rising.position.copy(travel).add(new THREE.Vector3(0, 1, 0));
    const glyphs = [loop, stem, cross];
    const initial = glyphs.map(value => value.position.clone());
    animated.push(progress => {
      glyphs.forEach((value, index) => { value.position.copy(initial[index]);
        if (confirmed) value.position.y += THREE.MathUtils.smoothstep(progress, .12, .82) * 1.05; });
      if (rising) rising.scale.y = .2 + Math.sin(progress * Math.PI) * .9;
    });
  } else return false;
  return true;
}
