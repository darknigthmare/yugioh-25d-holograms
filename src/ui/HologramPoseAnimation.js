import * as THREE from 'three';

const JOINT_NAMES = Object.freeze({
  BODY: 0, LEFT_WING: 1, RIGHT_WING: 2, STAFF: 3, JAW: 4, WEAPON: 5, BASE: 6,
  LEFT_PINCER: 7, RIGHT_PINCER: 8, LEFT_FORELEG: 9, RIGHT_FORELEG: 10,
  NEAR_CLAW:11,FAR_CLAW:12,TAIL:13
});
export const HOLOGRAM_JOINTS = JOINT_NAMES;

// Joint anchors are in unscaled model space. The first two coordinates locate
// the jaw hinge in YZ, the last two the mirrored shoulders in XY. The angles
// are signed so an already open jaw can close on contact.
const articulated = new Map([
  ['blue-eyes',          { pivots:[2.911,.486,1.932,.152], arm:.38, jaw:.18 }],
  ['red-eyes',           { pivots:[2.911,.486,1.932,.152], arm:.51, jaw:.13 }],
  ['blue-eyes-ultimate', { pivots:[2.914,.56,1.971,.086], arm:.418, jaw:.24 }],
  ['nature-gator',        { pivots: [3.10, .49, .40, 2.23], arm: .31, jaw: .18 }],
  ['nature-tide-jaws',    { pivots: [2.69, .55, .41, 1.96], arm: 0, jaw: -.52 }],
  ['slime-toad',          { pivots: [1.18, .569, .41, 1.96], arm: 0, jaw: .31 }],
  ['nature-plated-gecko', { pivots: [2.68, .46, .41, 2.25], arm: .33, jaw: .24 }],
  ['nature-obsidian',     { pivots: [2.68, .46, .41, 2.25], arm: .46, jaw: .19 }],
  ['nature-armored-tiger', { pivots: [2.68, .46, .41, 2.25], arm: -.48, jaw: .23 }],
  ['nature-imp',          { pivots: [2.06, .55, .42, 1.99], arm: .26, jaw: 0 }]
]);

/** Used while building a model; the joint attribute survives material merging. */
export function resolveHologramPartJoint(name) {
  if (/^projection-|^defense-/.test(name)) return JOINT_NAMES.BASE;
  if (/^wing--1-/.test(name)) return JOINT_NAMES.LEFT_WING;
  if (/^wing-1-/.test(name)) return JOINT_NAMES.RIGHT_WING;
  if (/^staff|^mage-arm-1|^mage-glove-1|^mage-(?:hand|glove-band)-1|^faith-hand-1|^faith-orb/.test(name)) return JOINT_NAMES.STAFF;
  if (/^pincer-.*--1(?:-|$)/.test(name)) return JOINT_NAMES.LEFT_PINCER;
  if (/^pincer-.*-1(?:-|$)/.test(name)) return JOINT_NAMES.RIGHT_PINCER;
  if (/^jaw-/.test(name)) return JOINT_NAMES.JAW;
  if (name.startsWith('predator-paw--1')) return JOINT_NAMES.LEFT_FORELEG;
  if (name.startsWith('predator-paw-1')) return JOINT_NAMES.RIGHT_FORELEG;
  if(name.startsWith('dragon-tail-band-'))return JOINT_NAMES.TAIL;
  const claw=/^(?:ultimate-(?:forearm|knuckle-shield|armored-palm|front-claw|thumb)|dragon-(?:arm|wrist-cuff|wrist|elbow-spur|forearm-ridge|rounded-claw-knuckle|hinged-knuckle)|foreclaw(?:-opposable)?)-(-?1)(?:-|$)/.exec(name);
  if(claw)return claw[1]==='1'?JOINT_NAMES.NEAR_CLAW:JOINT_NAMES.FAR_CLAW;
  if (/^sword|^gauntlet-1|^hand-1|^upper-arm-1/.test(name)) return JOINT_NAMES.WEAPON;
  return JOINT_NAMES.BODY;
}

const BODY_SHADER = /* glsl */`
mat3 hologramRotateX(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c);
}
vec3 hologramBody(vec3 value, mat3 bodyRotation, vec4 life) {
  vec3 center = vec3(0.0, 0.1, 0.0);
  value = bodyRotation * (value - center) * life.y + center;
  value += vec3(life.w, life.x, life.z);
  return value;
}
`;

// Zone markers have only the body joint. Their actions share the same transform
// as the individual rig, with one motion and tilt per visible instance.
export function bindZonePoseInstances(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 zoneViewOrigin;
attribute float zoneTilt;
attribute vec4 zoneMotion;
${BODY_SHADER}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed = hologramBody(transformed, hologramRotateX(zoneTilt), zoneMotion);`)
      .replace('#include <project_vertex>', `
vec4 mvPosition = vec4(mat3(modelViewMatrix) * mat3(instanceMatrix) * transformed + zoneViewOrigin, 1.0);
gl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => 'zone-poses-v1';
}

const RIG_SHADER = /* glsl */`
attribute float hologramJoint;
uniform vec4 uHologramPose;
uniform vec4 uHologramLife;
uniform vec4 uHologramAnchors;
uniform vec2 uHologramShoulder;
uniform vec3 uHologramJawPivot;
uniform vec3 uHologramJawAxis;
${BODY_SHADER}
mat3 hologramRotateZ(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0);
}
mat3 hologramAxisAngle(vec3 axis, float angle) {
  float c = cos(angle), s = sin(angle), t = 1.0-c;
  float x = axis.x, y = axis.y, z = axis.z;
  return mat3(t*x*x+c,t*x*y+s*z,t*x*z-s*y,
    t*x*y-s*z,t*y*y+c,t*y*z+s*x,
    t*x*z+s*y,t*y*z-s*x,t*z*z+c);
}
vec3 hologramMove(vec3 value, bool normalOnly) {
  if (hologramJoint > 5.5 && hologramJoint < 6.5) return value;
  vec3 pivot = vec3(0.0);
  mat3 jointRotation = mat3(1.0);
  if (hologramJoint > 0.5 && hologramJoint < 2.5) {
    float side = hologramJoint < 1.5 ? -1.0 : 1.0;
    pivot = vec3(side * uHologramShoulder.x, uHologramShoulder.y, -0.2);
    jointRotation = hologramRotateZ(side * uHologramPose.x);
  } else if (hologramJoint > 2.5 && hologramJoint < 3.5) {
    pivot = vec3(0.43, 2.41, 0.0);
    jointRotation = hologramRotateX(uHologramPose.y);
  } else if (hologramJoint > 3.5 && hologramJoint < 4.5) {
    pivot = uHologramJawPivot;
    jointRotation = hologramAxisAngle(uHologramJawAxis, uHologramPose.w);
  } else if (hologramJoint > 4.5 && hologramJoint < 5.5) {
    pivot = vec3(0.67, 2.37, 0.0);
    jointRotation = hologramRotateX(uHologramPose.y);
  } else if (hologramJoint > 6.5 && hologramJoint < 8.5) {
    float side = hologramJoint < 7.5 ? -1.0 : 1.0;
    pivot = vec3(side * uHologramAnchors.z, uHologramAnchors.w, 0.06);
    jointRotation = hologramRotateZ(side * uHologramPose.y);
  } else if (hologramJoint > 8.5 && hologramJoint < 10.5) {
    // The lead paw rises further than the trailing paw during a lunge.
    pivot = vec3(0.0, uHologramAnchors.zw);
    jointRotation = hologramRotateX(hologramJoint > 9.5 ? uHologramPose.y : uHologramPose.x);
  } else if(hologramJoint > 10.5 && hologramJoint < 12.5) {
    pivot=vec3(0., uHologramAnchors.zw);
    jointRotation=hologramRotateX(uHologramPose.y*(hologramJoint < 11.5 ? -1. : -.58));
  } else if(hologramJoint > 12.5) {
    pivot=vec3(0.,.977,-.383);
    float wind=.266*uHologramPose.x+.511*uHologramPose.z;
    jointRotation=hologramRotateZ(wind);
  }
  mat3 bodyRotation = hologramRotateX(uHologramPose.z);
  if (normalOnly) return bodyRotation * jointRotation * value;
  value = jointRotation * (value - pivot) + pivot;
  return hologramBody(value, bodyRotation, uHologramLife);
}
`;

/**
 * GPU deformation adds no meshes, geometry uploads or animation timers.
 * The same deformation is applied to visible geometry, normals and shadows.
 */
export function installHologramPoseRig(model, profile = {}) {
  const pose = { value: new THREE.Vector4(0, 0, 0, 0) };
  const life = { value: new THREE.Vector4(0, 1, 0, 0) };
  const flight = profile.flight;
  const wingHeight = profile.family === 'fiend' ? 2.13 : profile.family === 'avian' ? 1.85 : 2.25;
  const shoulder = { value: new THREE.Vector2(flight?.root ?? .28, flight?.shoulder ?? wingHeight) };
  const stance = profile.wildlifeGroup === 'predator' && profile.stance;
  const pivots = flight ? [flight.hingeY, flight.hingeZ, 0, 0]
    : stance ? [stance.hingeY, stance.hingeZ, stance.shoulder, .42]
    : articulated.get(profile.id)?.pivots ?? [2.91, .56, .41, 1.96];
  const anchors = { value: new THREE.Vector4(...pivots) };
  const jawPivot = { value: new THREE.Vector3(...(profile.jawFrame?.pivot ?? [0,pivots[0],pivots[1]])) };
  const jawAxis = { value: new THREE.Vector3(...(profile.jawFrame?.axis ?? [1,0,0])).normalize() };
  let disposed = false;
  let generation = 0;
  function bind(material) {
    material.onBeforeCompile = shader => {
      shader.uniforms.uHologramPose = pose;
      shader.uniforms.uHologramLife = life;
      shader.uniforms.uHologramAnchors = anchors;
      shader.uniforms.uHologramShoulder = shoulder;
      shader.uniforms.uHologramJawPivot = jawPivot;
      shader.uniforms.uHologramJawAxis = jawAxis;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${RIG_SHADER}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hologramMove(transformed, false);')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = hologramMove(objectNormal, true);');
    };
    material.customProgramCacheKey = () => 'hologram-pose-v6';
    return material;
  }
  const depth = bind(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const distance = bind(new THREE.MeshDistanceMaterial());
  const materialDisposal = () => dispose();
  const materials = new Set();
  model.traverse(object => {
    if (!object.isMesh) return;
    bind(object.material);
    materials.add(object.material);
    if (object.castShadow) {
      object.customDepthMaterial = depth;
      object.customDistanceMaterial = distance;
    }
    // GPU pose displacement must not be culled using the undeformed bounds.
    object.geometry.computeBoundingSphere();
    object.geometry.boundingSphere.radius += 1.2;
  });
  materials.forEach(material => material.addEventListener('dispose', materialDisposal));
  function reset() {
    pose.value.set(0, 0, 0, 0);
    life.value.set(0, 1, 0, 0);
  }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    generation += 1;
    reset();
    materials.forEach(material => material.removeEventListener('dispose', materialDisposal));
    depth.dispose();
    distance.dispose();
    return true;
  }
  const rig = {
    pose, life, profile, jawPivot, jawAxis, reset, dispose,
    begin() { if (disposed) return null; generation += 1; reset(); return generation; },
    isCurrent(token) { return !disposed && token === generation; },
    get disposed() { return disposed; }
  };
  model.userData.poseRig = rig;
  return rig;
}

/**
 * A scene-owned, finite action animation. Caller schedules frames and can pause
 * its clock together with combat effects; no idle animation is installed.
 */
export function createHologramPoseAnimation(model, options = {}) {
  const rig = model?.userData?.poseRig;
  const reduced = options.reducedMotion === true;
  const token = rig?.begin() ?? null;
  const kind = options.kind || 'attack';
  const movement = articulated.get(rig?.profile?.id);
  const stance = rig?.profile?.wildlifeGroup === 'predator' && rig.profile.stance;
  const flight = rig?.profile?.flight;
  const duration = Math.min(1500, Math.max(180, Number(options.duration) || (kind === 'summon' ? 900 : kind === 'recoil' ? 450 : 780)));
  let disposed = false;
  function update(progress) {
    if (disposed || !rig?.isCurrent(token) || reduced) return false;
    const p = Math.min(1, Math.max(0, Number(progress) || 0));
    if (p >= 1) { rig.reset(); return false; }
    const envelope = Math.sin(p * Math.PI);
    const pose = rig.pose.value;
    const life = rig.life.value;
    pose.set(0, 0, 0, 0);
    life.set(0, 1, 0, 0);
    if (kind === 'summon') {
      const ease = 1 - (1 - p) ** 3;
      life.set(-0.7 * (1 - ease), 0.3 + ease * 0.7, 0, 0);
      pose.x = Math.sin(p * Math.PI * 2) * 0.2 * (1 - p);
    } else if (kind === 'recoil' || kind === 'damage') {
      const hit = Math.sin(Math.min(1, p * 1.8) * Math.PI);
      life.z = -hit * 0.28;
      life.w = Math.sin(p * Math.PI * 5) * 0.045 * (1 - p);
      pose.z = hit * 0.13;
      pose.x = hit * -0.16;
    } else if (kind === 'casting' || kind === 'activate' || kind === 'shield') {
      pose.y = envelope * (movement?.arm ?? -.38);
      pose.x = Math.sin(p * Math.PI * 2) * 0.16 * envelope;
      pose.z = envelope * -0.05;
      life.x = envelope * 0.055;
    } else {
      const strike = Math.sin(Math.min(1, p / 0.72) * Math.PI);
      pose.x = Math.sin(p * Math.PI * 2) * 0.32 * envelope;
      pose.y = strike * (movement?.arm ?? (rig.profile.family === 'warrior' ? -.85 : -.32));
      pose.z = -strike * 0.1;
      pose.w = strike * (movement?.jaw ?? .35);
      life.z = strike * 0.36;
    }
    if (stance) {
      // Keep the forelegs in neutral alignment during unrelated animations.
      const lunge = kind === 'attack' ? Math.sin(Math.min(1, p / .72) * Math.PI) : 0;
      pose.x = -.135 * lunge;
      pose.y = -(.19 + stance.stride) * lunge;
      pose.w = stance.gape * lunge;
      life.x += lunge * .085;
    }
    if(model.userData.emitters&&kind==='attack'){
      // Draw the forefeet towards the chest as the membranes fold,
      // then push forward as the blast leaves the open jaws.
      const recoil=Math.sin(Math.PI*Math.min(1,p/.53));
      const push=Math.sin(Math.PI*Math.max(0,Math.min(1,(p-.248)/.752)));
      pose.x=.224*recoil-.183*push;
      pose.y=movement.arm*(.811*recoil-.32*push);
      pose.z=-.076*recoil+.114*push;
      pose.w=movement.jaw*(.814*recoil+.32*push);
      life.z=-.106*recoil+.417*push;
      life.x=.107*recoil+.126*push;
    }
    if (flight && kind === 'attack') {
      // Spread folded wings. Extended wings crest ahead of the downstroke.
      const lift = Math.sin(Math.PI * Math.min(1, p / .72));
      const beat = Math.sin(Math.PI * 2 * (p - .11)) * envelope;
      pose.x = flight.stroke * (flight.rise < 0 ? lift : beat);
      pose.w = lift * .309;
      life.x = lift * (flight.rise < 0 ? .082 : .196);
      pose.z = lift * .065;
      if (flight.rise > 0) {
        // Carry the extended wings forward while they sweep down. Returning
        // to the perch too early clips the outer primaries in close views.
        if (pose.x < 0) {
          pose.x *= .59;
          pose.z -= pose.x * .62;
        }
        life.z = envelope * (.216 + 1.4 * p * p);
      }
    }
    return true;
  }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    if (rig?.isCurrent(token)) rig.reset();
    return true;
  }
  if (!reduced) update(0);
  return { duration, kind, update, dispose };
}
