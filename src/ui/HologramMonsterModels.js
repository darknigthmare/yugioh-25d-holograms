import * as THREE from 'three';
import { expandModelPart, mergeModelParts } from './ModelScreenLod.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';
import { HOLOGRAM_JOINTS, installHologramPoseRig, resolveHologramPartJoint } from './HologramPoseAnimation.js';
import { buildReferenceMonsterAnatomy } from './HologramReferenceAnatomy.js';
import { buildCreatureAnatomy } from './HologramCreatureAnatomy.js';
import { buildSmallCreature } from './HologramSmallCreatures.js';
import { buildSolarMotif } from './HologramSolarMotifs.js';
import { buildPopularGodMonsterAnatomy } from './HologramPopularGodModels.js';
import { buildPopularStapleAnatomy } from './HologramPopularStapleModels.js';
import { buildPegasusMonsterAnatomy } from './HologramPegasusModels.js';
import { buildRidingMonsterAnatomy } from './HologramRidingModels.js';
import {sculptor} from './HologramSculpt.js';
import { buildTokenMonsterAnatomy } from './HologramTokenModels.js';

// Body is a merged batch. Only opt in where it represents soft tissue or
// foliage, never on a whole family that also contains armour or machines.
const SOFT_BODIES = new Set([
  'bell-jelly', 'sail-fish', 'reef-serpent', 'slime-toad', 'frilled-lizard',
  'tufted-lynx', 'lantern-bloom', 'blue-armored-rodent', 'pond', 'tentacles', 'fish', 'surf', 'coils',
  'mammal', 'kittens', 'hounds', 'flower', 'garden', 'grove8-corolla', 'grove8-harvest'
]);
const SOFT_TOKENS = new Set(['slime', 'flower', 'ivy', 'maize', 'seed', 'worm']);

// Keep both hands on the same hilt and turn the fitted shoulder plates
// with the upper arm. One rotation about X serves either side of the rig.
function anatomicalJoint(anatomy, name) {
  switch (anatomy) {
    case 'slime-toad':
      if (/^slime-toad-(?:lower-lip|lip-shadow|chin-cleft)/.test(name)) return HOLOGRAM_JOINTS.JAW;
      break;
    case 'mystical-elf-prayer':
      if (name.startsWith('prayer-')) return HOLOGRAM_JOINTS.STAFF;
      break;
    case 'asymmetric-jester':
      if (name.startsWith('clown-casting-')) return HOLOGRAM_JOINTS.STAFF;
      break;
    case 'blue-armored-rodent':
      if (/^beaver-sword-(?:arm|hand|fist)/.test(name)) return HOLOGRAM_JOINTS.WEAPON;
      break;
    case 'red-armored-bull':
      if (/^(?:ox-gripping-|axe-)/.test(name)) return HOLOGRAM_JOINTS.WEAPON;
      break;
    case 'green-armored-celtic-elf':
      if (/^(?:pauldron|celtic-raised-shoulder-flange)--1/.test(name)) return HOLOGRAM_JOINTS.WEAPON;
      break;
    case 'crescent':
      if (name.startsWith('sode-')) return HOLOGRAM_JOINTS.WEAPON;
      break;
    case 'gold':
      if (/^(?:raider-pauldron|raider-cuff|raider-shoulder-rivet|kerchief-shadow)--1/.test(name)) return HOLOGRAM_JOINTS.WEAPON;
      break;
  }
  return resolveHologramPartJoint(name);
}

// Several linear albedos can belong to the same surface. Mark whole primitives
// before batching so gradients stay smooth and no triangle straddles the mask.
const SOFT_PARTS = new Map([
  ['celtic-guardian', name => /face|cheek|neck|ear|nose|hand-|lip/.test(name)],
  ['nature-crescent', name => /face|cheek|neck|ear|nose|hand-|lip/.test(name)],
  ['nature-gold', name => /face|cheek|neck|ear|nose|hand-|lip|muscle|thigh|torso/.test(name)],
  ['nature-gator', name => !/tail-fin|tooth|claw|spur/.test(name)],
  ['nature-plated-gecko', name => !name.startsWith('dragon-tail-band-')],
  ['nature-imp', name => !/claw-.*-digit|spur|horn/.test(name)],
  ['baby-dragon', name => !/claw|horn|spur/.test(name)],
  ['battle-ox', name => name.startsWith('ox-') && !/visor|gold-trim|hoof/.test(name)],
  ['mystical-elf', name => /^(prayer-|elf-(bare|blue|brow|collarbone|long-blue|lower-lip|nasal|neck|raised|serene|small-blue))/.test(name)],
  ['la-jinn', name => name.includes('genie') && !name.includes('mist-tail')],
  ['hippo', (name, profile) => !/balloon|eye-white/.test(name)
    && (!name.includes('round-body') || profile.tokenVisual.variant.endsWith('-dancer'))],
  ['fluff-angry', name => !name.includes('eye-white')],
  ['fluff-smile', name => !name.includes('eye-white')]
]);

const DIRECT_DIFFUSE = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
const SOFT_DIFFUSE = /* glsl */`
  // Single-pass subsurface approximation. Bright albedo channels scatter
  // farther. The wrapped cosine integrates to pi, like the Lambert lobe.
  vec3 scatterAlbedo = saturate( material.diffuseColor );
  vec3 spread = 0.08 + 0.36 * scatterAlbedo;
  float cosine = dot( geometryNormal, directLight.direction );
  vec3 wrapped = max( vec3( cosine ) + spread, vec3( 0.0 ) ) / ( ( 1.0 + spread ) * ( 1.0 + spread ) );
  vec3 diffusion = mix( vec3( dotNL ), wrapped, 0.42 );
  // Approximate a shorter light path at the silhouette without a thickness map.
  float edge = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
  diffusion = mix( diffusion, vec3( max( -cosine, 0.0 ) ), 0.23 * edge * edge * scatterAlbedo );
  reflectedLight.directDiffuse += directLight.color * diffusion * BRDF_Lambert( material.diffuseColor );
`;

function bindSubsurface(material, skin, masked) {
  const lighting = THREE.ShaderChunk.lights_physical_pars_fragment;
  if (!lighting?.includes(DIRECT_DIFFUSE)) return;
  const pose = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    pose(shader, renderer);
    const physical = '#include <lights_physical_pars_fragment>';
    if (!shader.fragmentShader?.includes(physical)) return;
    let response = SOFT_DIFFUSE;
    if (masked) {
      if (!shader.vertexShader.includes('#include <begin_vertex>')) return;
      shader.vertexShader = 'attribute float hologramSoft;\nvarying float vHologramSoft;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHologramSoft = hologramSoft;');
      shader.fragmentShader = 'varying float vHologramSoft;\n' + shader.fragmentShader;
      response = `if ( vHologramSoft > 0.5 ) { ${SOFT_DIFFUSE} } else { ${DIRECT_DIFFUSE} }`;
    } else if (skin) {
      // Skin and clothes share a batch. Only the exact authored swatch is skin.
      const metal = '#include <metalnessmap_fragment>';
      if (!shader.fragmentShader.includes(metal) || !material.vertexColors) return;
      shader.uniforms.uSkinAlbedo = { value: new THREE.Color(skin) };
      shader.fragmentShader = shader.fragmentShader
        .replace(physical, 'uniform vec3 uSkinAlbedo;\nbool isSkin;\n' + physical)
        .replace(metal, `${metal}
          isSkin = all( lessThan( abs( vColor.rgb - uSkinAlbedo ), vec3( 0.0001 ) ) );
          if ( isSkin ) { metalnessFactor = 0.02; roughnessFactor = 0.62; }
        `);
      response = `if ( isSkin ) { ${SOFT_DIFFUSE} } else { ${DIRECT_DIFFUSE} }`;
    }
    // Keep Three's shadow attenuation, GGX reflection and all indirect light.
    shader.fragmentShader = shader.fragmentShader.replace(physical, lighting.replace(DIRECT_DIFFUSE, response));
  };
  material.customProgramCacheKey = () => key + (masked ? '-subsurface-parts-v1' : skin ? '-subsurface-skin-v1' : '-subsurface-v1');
}

// A public bolt contributes one direct light to the existing PBR pass.
// The same BRDF handles metal, cloth and scattering skin. Eyes, projections
// and the depth/shadow programs keep their original response.
function bindContactLight(material, illumination) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    const lighting = '#include <lights_fragment_begin>';
    if (!shader.fragmentShader?.includes(lighting)) return;
    shader.uniforms.contactPoint = illumination.point;
    shader.uniforms.contactTint = illumination.tint;
    shader.uniforms.contactScale = illumination.inverseRadius;
    shader.uniforms.contactEnergy = illumination;
    shader.fragmentShader = /* glsl */`
      uniform vec3 contactPoint, contactTint;
      uniform float contactEnergy, contactScale;
    ` + shader.fragmentShader.replace(lighting, /* glsl */`
      ${lighting}
      if (contactEnergy > .001) {
        vec3 delta = ((viewMatrix * vec4(contactPoint, 1.)).xyz - geometryPosition) * contactScale;
        float distance2 = max(.0001, dot(delta, delta));
        float decay = 1. / (1. + 2.88 * distance2);
        directLight.color = contactTint * (contactEnergy * decay);
        directLight.direction = delta * inversesqrt(distance2);
        directLight.visible = true;
        RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir,
          geometryClearcoatNormal, material, reflectedLight);
      }
    `);
  };
  material.customProgramCacheKey = () => key + '-combat-light-v1';
}

/** Texture-free articulated silhouettes, merged by material to bound draw calls. */
export function createHologramMonsterModel(card = {}, { defense = false, projection = true, facing = 0, illumination } = {}) {
  const profile = resolveHologramMonsterProfile(card);
  const root = new THREE.Group();
  root.name = `hologram-${profile.id}`;
  root.userData.profile = profile;
  if (profile.referenceArt) root.userData.referenceArt = profile.referenceArt;
  root.userData.partNames = [];
  // Fur, cloth, skin and insects scatter broad matte light; armor and machines
  // keep the metal response selected by their illustrated identity.
  const organic = ['kuriboh','sangan','insect','aquatic','faith','beast','avian','spirit'].includes(profile.family)
    || ['shroud-wraith', 'mane-guard', 'ridge-raptor', 'jade-wyrm'].includes(profile.anatomy)
    || profile.baby === true || ['emerald-genie','mystical-elf-prayer','blue-armored-rodent','red-armored-bull','asymmetric-jester'].includes(profile.anatomy);
  const defaultMetalness = organic ? 0.04 : profile.family === 'dragon' ? 0.35 : 0.5;
  const defaultRoughness = organic ? 0.72 : profile.family === 'dragon' ? 0.4 : 0.36;
  const materials = {
    body: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: profile.accent, emissiveIntensity: 0.08, metalness: profile.bodyMetalness ?? defaultMetalness, roughness: profile.bodyRoughness ?? defaultRoughness, side: THREE.DoubleSide }),
    accent: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: profile.accent, emissiveIntensity: 0.13, metalness: profile.accentMetalness ?? (organic ? 0.12 : 0.65), roughness: profile.accentRoughness ?? (organic ? 0.6 : 0.28), side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: profile.accent, emissiveIntensity: 0.04, metalness: profile.darkMetalness ?? (organic ? 0.03 : 0.45), roughness: organic ? 0.72 : 0.46, side: THREE.DoubleSide }),
    eye: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, toneMapped: false })
  };
  const palette = { body: profile.body, accent: profile.accent, dark: profile.hair || '#263447', eye: profile.eye, glow: profile.accent };
  // Fitted plates, cloth and flesh share the normal rig and batches. Keep
  // reflections on the metal and avoid casting its hue onto the wearer's face.
  if (['celtic-guardian', 'nature-crescent', 'nature-gold', 'nature-obsidian'].includes(profile.id)) {
    materials.body.setValues({ metalness: .025, roughness: .68, emissive: 0x7f4438, emissiveIntensity: .03 });
    materials.accent.setValues({ metalness: .38, roughness: .31, emissiveIntensity: .02 });
    materials.dark.setValues({ metalness: .02, roughness: .85, emissiveIntensity: .005 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'mystical-elf' || profile.id === 'la-jinn') {
    materials.body.setValues({ metalness: .035, roughness: .62, emissiveIntensity: .012 });
    materials.accent.setValues({ metalness: .235, roughness: .32, emissiveIntensity: .024 });
    materials.dark.setValues({ metalness: .025, roughness: .63, emissiveIntensity: .003 });
  }
  if (profile.id === 'summoned-skull') {
    materials.body.setValues({ metalness: .19, roughness: .37, emissiveIntensity: .002 });
    materials.dark.setValues({ metalness: .11, roughness: .59, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'battle-ox') {
    materials.body.setValues({ metalness: .035, roughness: .55, emissiveIntensity: .012 });
    materials.accent.setValues({ metalness: .39, roughness: .286, emissiveIntensity: .012 });
    materials.dark.setValues({ metalness: .091, roughness: .71, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'stone-soldier') {
    materials.body.setValues({ metalness: .035, roughness: .91, emissiveIntensity: .004 });
    materials.dark.setValues({ metalness: .017, roughness: .92, emissiveIntensity: .002 });
  }
  if (profile.anatomy === 'blue-armored-rodent') {
    materials.body.setValues({ metalness: .022, roughness: .82, emissiveIntensity: .011 });
    materials.accent.setValues({ metalness: .351, roughness: .303, emissiveIntensity: .008 });
    materials.dark.setValues({ metalness: .174, roughness: .523, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'dark-magician') {
    materials.body.setValues({ metalness: .372, roughness: .279, emissiveIntensity: .007 });
    materials.accent.setValues({ metalness: .344, roughness: .245, emissiveIntensity: .026 });
    materials.dark.setValues({ metalness: .121, roughness: .583, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'saggi-dark-clown') {
    materials.body.setValues({ metalness: .026, roughness: .638, emissiveIntensity: .012 });
    materials.accent.setValues({ metalness: .219, roughness: .349, emissiveIntensity: .018 });
    materials.dark.setValues({ metalness: .153, roughness: .364, emissiveIntensity: .006 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'nature-gator') {
    materials.body.setValues({ metalness: .035, roughness: .521, emissiveIntensity: .011 });
    materials.accent.setValues({ metalness: .331, roughness: .281, emissiveIntensity: .013 });
    materials.dark.setValues({ metalness: .143, roughness: .469, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'baby-dragon') {
    materials.body.setValues({ metalness: .024, roughness: .714, emissiveIntensity: .017 });
    materials.accent.setValues({ metalness: .169, roughness: .34, emissiveIntensity: .011 });
    materials.dark.setValues({ metalness: .021, roughness: .611, emissiveIntensity: .005 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'nature-imp') {
    materials.body.setValues({ metalness: .024, roughness: .454, emissiveIntensity: .011 });
    materials.accent.setValues({ metalness: .157, roughness: .221, emissiveIntensity: .016 });
    materials.dark.setValues({ metalness: .027, roughness: .841, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.anatomy === 'slime-toad') {
    materials.body.setValues({ metalness: .013, roughness: .369, emissiveIntensity: .011 });
    materials.accent.setValues({ metalness: .022, roughness: .274, emissiveIntensity: .026 });
    materials.dark.setValues({ metalness: .014, roughness: .744, emissiveIntensity: .002 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'nature-plated-gecko') {
    materials.body.setValues({ metalness: .035, roughness: .545, emissiveIntensity: .003 });
    materials.accent.setValues({ metalness: .453, roughness: .248, emissiveIntensity: .016 });
    materials.dark.setValues({ metalness: .17, roughness: .52, emissiveIntensity: .004 });
    materials.eye.side = THREE.DoubleSide;
  }
  if (profile.id === 'nature-tide-jaws') {
    materials.body.setValues({ metalness: .36, roughness: .315, emissiveIntensity: .011 });
    materials.accent.setValues({ metalness: .41, roughness: .238, emissiveIntensity: .024 });
    materials.dark.setValues({ metalness: .137, roughness: .581, emissiveIntensity: .003 });
    materials.eye.side = THREE.DoubleSide;
  }
  if(['blue-eyes','red-eyes','blue-eyes-ultimate'].includes(profile.id)){
    const dark=profile.id==='red-eyes';
    materials.body.setValues({metalness:dark?.42:.43,roughness:.3,emissiveIntensity:.009});
    materials.accent.setValues({metalness:.31,roughness:.29,emissiveIntensity:.025});
    materials.dark.setValues({metalness:.13,roughness:.57,emissiveIntensity:.009});
  }
  const batches = new Map(Object.keys(materials).map(key => [key, []]));
  const softPart = !profile.digital && (SOFT_PARTS.get(profile.id) || SOFT_PARTS.get(profile.tokenAnatomy)
    || SOFT_PARTS.get(profile.tokenVisual?.variant));
  function registerGeometry(name, geometry, material, tint) {
    if (!projection && name.startsWith('projection-')) {
      geometry.dispose();
      return;
    }
    // These meshes use vertex colours only. Drop texture coordinates before
    // expanding indexed triangles and store one byte per joint.
    geometry.deleteAttribute('uv');
    const joint = new Uint8Array(geometry.attributes.position.count);
    joint.fill(anatomicalJoint(profile.anatomy, name));
    geometry.setAttribute('hologramJoint', new THREE.BufferAttribute(joint, 1));
    if (material === 'body' && softPart) {
      const mask = new Uint8Array(joint.length);
      if (softPart(name, profile)) mask.fill(1);
      geometry.setAttribute('hologramSoft', new THREE.BufferAttribute(mask, 1));
    }
    if (!geometry.attributes.color) {
      // Three converts the authored sRGB albedo to linear RGB exactly once.
      const vertexColor = new THREE.Color(tint ?? palette[material]);
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) {
        colors[i] = vertexColor.r; colors[i + 1] = vertexColor.g; colors[i + 2] = vertexColor.b;
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    batches.get(material).push(geometry);
    root.userData.partNames.push(name);
  }
  function part(name, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0], tint) {
    const transform = new THREE.Object3D();
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    geometry.applyMatrix4(transform.matrix);
    // All families use indexed positions, normals and UVs, including membranes.
    registerGeometry(name, geometry, material, tint);
  }
  // Smooth visible anatomy with UV latitude rings. Tokens keep their own
  // economical tiny glints; crystalline stone keeps its faceted surface.
  const smoothAnatomy = profile.family !== 'token' && profile.family !== 'rock';
  const sphere = (name, material, position, scale, detail = 1, tint) => {
    const resolution = detail >= 2 ? [20, 12] : detail === 1 ? [12, 8] : [8, 6];
    const geometry = profile.family === 'token' && detail > 0
      ? new THREE.SphereGeometry(1, 20, 12)
      : smoothAnatomy ? new THREE.SphereGeometry(1, ...resolution)
        : new THREE.IcosahedronGeometry(1, detail);
    part(name, geometry, material, position, scale, undefined, tint);
  };
  const box = (name, material, position, scale, rotation, tint) => part(name, new THREE.BoxGeometry(1, 1, 1), material, position, scale, rotation, tint);
  const cone = (name, material, position, scale, rotation, tint) => part(name, new THREE.ConeGeometry(1, 1, smoothAnatomy ? 20 : 10), material, position, scale, rotation, tint);
  const ring = (name, material, position, radius, rotation = [Math.PI / 2, 0, 0], tube = 0.025, tint) => part(name, new THREE.TorusGeometry(radius, tube, 5, 28), material, position, [1, 1, 1], rotation, tint);
  function rod(name, material, start, end, radius = 0.075, endRadius = radius, tint) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    const transform = new THREE.Object3D();
    transform.position.copy(a.add(b).multiplyScalar(0.5));
    transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    transform.updateMatrix();
    const geometry = new THREE.CylinderGeometry(endRadius, radius, direction.length(), smoothAnatomy ? 16 : 8);
    geometry.applyMatrix4(transform.matrix);
    registerGeometry(name, geometry, material, tint);
  }
  function membrane(name, material, vertices, tint) {
    const shape = new THREE.Shape();
    vertices.forEach(([x, y], index) => index ? shape.lineTo(x, y) : shape.moveTo(x, y));
    shape.closePath();
    const geometry = smoothAnatomy
      ? new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false, steps: 1, curveSegments: 1 })
      : new THREE.ShapeGeometry(shape);
    if (smoothAnatomy) geometry.translate(0, 0, -0.0225);
    part(name, geometry, material, [0, 0, -0.14], undefined, undefined, tint);
  }
  function eyePair(y, z, spread = 0.16, size = 0.055) {
    for (const side of [-1, 1]) sphere(`eye-${side}`, 'eye', [side * spread, y, z], [size, size * 0.8, size * 0.5]);
  }
  function wings({ baseY = 2.5, width = 2.1, bony = false } = {}) {
    // Only generic wings need folding to fit the 2.25-unit column. Named
    // models keep the proportions of their dedicated reference geometry.
    if (profile.id.startsWith('generic-')) width = Math.min(width, bony ? 1.45 : 1.54);
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.28, baseY - 0.3, -0.2];
      const elbow = [side * width * 0.56, baseY + 0.7, -0.15];
      const tip = [side * width, baseY + 0.55, -0.12];
      rod(`wing-${side}-arm`, 'body', shoulder, elbow, 0.11, 0.07);
      rod(`wing-${side}-tip`, 'accent', elbow, tip, 0.06, 0.025);
      const vertices = [[shoulder[0], shoulder[1]], [elbow[0], elbow[1]], [tip[0], tip[1]], [side * width * 0.77, baseY - 0.05], [side * width * 0.63, baseY + 0.05], [side * width * 0.44, baseY - 0.5], [side * 0.35, baseY - 0.7]];
      membrane(`wing-${side}-membrane`, bony ? 'glow' : 'dark', vertices);
      for (const fraction of [0.45, 0.65, 0.85]) rod(`wing-${side}-rib-${fraction}`, 'accent', elbow, [side * width * fraction, baseY - 0.4, -0.12], 0.027);
    }
  }
  function armoredHumanoid({ machine = false, rock = false } = {}) {
    if(profile.id==='junk-synchron') {
      const orange='#e67b37',pale='#e9ebe7',dark='#2a3439',brass='#c5b478';
      sphere('junk-rounded-black-torso','dark',[0,1.94,0],[.48,.56,.31],1,dark);
      part('junk-riveted-orange-chest',new THREE.CylinderGeometry(.441,.493,.871,24),'body',[0,2.025,0],[1,1,.821],undefined,orange);
      ring('junk-chrome-belt','accent',[0,1.554,0],.459,undefined,.046,pale);
      part('junk-open-hat-interior',new THREE.CircleGeometry(.412,24),'dark',[.015,3.554,-.08],undefined,[-Math.PI/2,0,0],'#b35322');
      rod('junk-angled-key','accent',[-.278,1.897,.314],[-.51,1.632,.551],.085,.04,'#ffc35c');
      sphere('junk-white-face-mask','accent',[0,2.77,.164],[.35,.292,.283],2,pale);
      part('junk-tall-orange-cylinder-hat',new THREE.CylinderGeometry(.45,.34,.66,24,1,false),'body',[0,3.213,-.08],undefined,[0,0,-.045],orange);
      part('junk-recessed-hat-rim',new THREE.TorusGeometry(.432,.027,6,24),'accent',[0,3.535,-.08],undefined,[Math.PI/2,0,-.045],'#f0bc64');
      sphere('junk-hat-small-dent','body',[.203,3.339,.209],[.052,.077,.016],1,'#ed9952');
      box('junk-eyes-black-slit','dark',[0,2.789,.419],[.545,.151,.072],undefined,dark);
      sphere('junk-scarf-padded-neck-ring','accent',[0,2.59,.03],[.393,.132,.328],2,pale);
      for(const side of [-1,1])sculptor({part}).surface(side<0?'junk-left-streaming-scarf':'junk-right-streaming-scarf','accent',pale,16,2,(u,v)=>[
        side*(.24+.88*u+.1*Math.sin(u*Math.PI*2)),2.62+.85*u+.19*Math.sin(u*Math.PI*3)+(v-.5)*(.17+.22*u),
        -.11+.2*Math.sin(u*Math.PI*2)+(v-.5)*.11,.8+.18*v]);
      for(const side of[-1,1]) {
        sphere(`junk-tired-eye-${side}`,'eye',[side*.122,2.792,.463],[.103,.065,.028],1,'#eddfbc');
        rod(`junk-dark-drooping-eyelid-${side}`,'dark',[side*.033,2.822,.493],[side*.218,2.856,.477],.018,.014,dark);
        sphere(`junk-goggle-pupil-${side}`,'dark',[side*.103,2.799,.491],[.034,.049,.015],0,dark);
        part(`junk-goggle-rim-${side}`,new THREE.TorusGeometry(.117,.017,4,16),'accent',
          [side*.131,2.79,.477],[1,.8,1],undefined,brass);
        sphere(`junk-large-orange-pauldron-${side}`,'body',[side*.6,2.356,.027],[.33,.365,.309],2,orange);
        part(`gear-${side}`,new THREE.TorusGeometry(.174,.044,6,20),'accent',[side*.623,2.36,.282],undefined,[0,0,0],brass);
        sphere(`gear-${side}-dark-center`,'dark',[side*.623,2.36,.301],[.114,.114,.033],1,dark);
        const raised = side === 1;
        const elbow = raised ? [.882,2.264,.365] : [-.826,1.916,.141];
        const glove = raised ? [.889,2.345,.909] : [-.994,1.315,.299];
        rod(`upper-arm-${side}-junk-dark-sleeve`,'dark',[side*.62,2.288,.048],elbow,.203,.197,dark);
        rod(`gauntlet-${side}-junk-orange`,'body',elbow,glove,raised?.331:.213,raised?.367:.156,orange);
        const [gx,gy,gz] = glove;
        if(raised) ring('gauntlet-1-black-rim','dark',glove,.351,[0,0,0],.038,dark);
        sphere(`hand-${side}-junk-brass-glove`,'accent',[gx,gy,gz+.096],[.199,.181,.147],1,brass);
        for(let f=0;f<4;f++) {
          const a = (f-1.5)*.103;
          sphere(`hand-${side}-junk-rounded-knuckle-${f}`,'accent',[gx+a,gy+.062,gz+.197],[.056,.081,.072],1,'#eadbae');
          rod(`hand-${side}-junk-finger-${f}`,'accent',[gx+a,gy+.059,gz+.216],
            [gx+a*1.523,gy-.092-.056*Math.abs(f-1.5),gz+.331],.055,.038,brass);
        }
        rod(`hand-${side}-thumb`,'accent',[gx-.147,gy,gz+.094],[gx-.278,gy-.099,gz+.226],.075,.057,brass);
        for(let i=0;i<4;i++) sphere(`junk-ankle-stud-${side}-${i}`,'accent',
          [side*.411+.165*Math.cos(i),.557,.083+.175*Math.sin(i)],[.043,.042,.045],0,brass);
        rod(`junk-dark-thigh-${side}`,'dark',[side*.223,1.47,0],[side*.41,.9,.03],.206,.157,dark);
        sphere(`junk-brass-knee-${side}`,'accent',[side*.41,.852,.141],[.147,.147,.09],1,brass);
        rod(`junk-short-black-shin-${side}`,'dark',[side*.41,.846,.043],[side*.477,.327,.126],.153,.126,dark);
        sphere(`junk-rounded-orange-shoe-${side}`,'body',[side*.555,.251,.238],[.438,.251,.523],2,orange);
        sphere(`junk-shoe-round-rivet-${side}`,'accent',[side*.416,.393,.642],[.042,.045,.022],1,brass);
        for(let i=0;i<3;i++) sphere(`junk-chest-rivet-${side}-${i}`,'accent',[side*.244,1.747+i*.284,.351],[.027,.027,.022],1,brass);
      }
      return;
    }
    const stone = rock ? 'body' : 'accent';
    sphere('armored-torso', 'body', [0, 1.95, 0], [0.58, 0.75, 0.33]);
    box('chest-plate', stone, [0, 2.13, 0.31], [0.75, 0.7, 0.15]);
    sphere('head', 'body', [0, 3.03, 0], [0.3, 0.37, 0.3]);
    box('helmet-brow', 'accent', [0, 3.2, 0.24], [0.63, 0.13, 0.17]);
    eyePair(3.05, 0.28);
    box('belt', 'dark', [0, 1.36, 0], [0.77, 0.17, 0.5]);
    for (const side of [-1, 1]) {
      sphere(`shoulder-${side}`, stone, [side * 0.66, 2.4, 0], [0.35, 0.35, 0.35]);
      rod(`upper-arm-${side}`, 'body', [side * 0.67, 2.37, 0], [side * 0.9, 1.87, 0.16], 0.16);
      rod(`gauntlet-${side}`, stone, [side * 0.9, 1.87, 0.16], [side * 0.93, 1.4, 0.32], 0.21, 0.17);
      sphere(`hand-${side}`, 'body', [side * 0.93, 1.38, 0.33], [0.21, 0.2, 0.18]);
      rod(`thigh-${side}`, 'body', [side * 0.28, 1.3, 0], [side * 0.4, 0.81, 0.05], 0.22);
      sphere(`knee-${side}`, 'accent', [side * 0.4, 0.78, 0.17], [0.21, 0.2, 0.13]);
      rod(`shin-${side}`, stone, [side * 0.4, 0.75, 0.05], [side * 0.43, 0.25, 0.1], 0.21, 0.18);
      box(`boot-${side}`, 'dark', [side * 0.43, 0.21, 0.24], [0.39, 0.25, 0.65]);
      if (machine) {
        ring(`gear-${side}`, 'accent', [side * 0.68, 2.41, 0.25], 0.22, [0, 0, 0], 0.045);
        box(`exhaust-${side}`, 'dark', [side * 0.3, 2.6, -0.38], [0.2, 0.75, 0.23]);
      }
    }
    if (!machine && !rock) {
      cone('helmet-crest', 'accent', [0, 3.49, -0.08], [0.15, 0.49, 0.15]);
      rod('sword-grip', 'dark', [0.95, 1.28, 0.4], [0.95, 1.8, 0.4], 0.065);
      box('sword-guard', 'accent', [0.95, 1.78, 0.4], [0.62, 0.1, 0.12]);
      cone('sword-blade', 'body', [0.95, 2.59, 0.4], [0.14, 1.65, 0.07]);
      sphere('shield', 'accent', [-0.96, 1.85, 0.53], [0.49, 0.65, 0.11]);
      sphere('shield-boss', 'body', [-0.96, 1.85, 0.64], [0.15, 0.15, 0.1]);
    }
    if (rock) for (let i = 0; i < 4; i += 1) box(`stone-joint-${i}`, 'dark', [0, 1.68 + i * 0.2, 0.34], [0.61, 0.026, 0.023], [0, 0, i % 2 ? 0.12 : -0.08]);
  }

  const helpers = { part, sphere, box, cone, ring, rod, membrane,
    projected: projection,
    // The street provides the opponent's side. Zero keeps each authored
    // head turn for the gallery, the catalogue and the board.
    facing: facing === 1 || facing === -1 ? facing : 0,
    emitter(point){
      (root.userData.emitters??=[]).push(new THREE.Vector3(...point));
    }
  };
  const refined = buildSmallCreature(profile, helpers)
    || buildSolarMotif(profile, helpers)
    || buildTokenMonsterAnatomy(profile, helpers)
    || buildPopularGodMonsterAnatomy(profile, helpers)
    || buildPopularStapleAnatomy(profile, helpers)
    || buildPegasusMonsterAnatomy(profile, helpers)
    || buildRidingMonsterAnatomy(profile, helpers)
    || buildReferenceMonsterAnatomy(profile, helpers);
  if (refined) {
    root.userData.visualBasis = profile.referenceArt ? 'card-reference' : 'card-motif';
  } else if (buildCreatureAnatomy(profile, helpers)) {
    root.userData.visualBasis = profile.referenceArt ? 'card-reference' : profile.wildlifeGroup ? 'card-motif' : 'public-race';
  } else if (profile.family === 'dragon') {
    sphere('dragon-breast', 'body', [0, 1.67, 0], [0.55, 0.85, 0.55]);
    sphere('dragon-belly', 'accent', [0, 1.5, 0.42], [0.37, 0.59, 0.12]);
    for (let i = 0; i < 5; i += 1) ring(`belly-scale-${i}`, 'body', [0, 1.2 + i * 0.19, 0.34], 0.28 + Math.sin(i / 5 * Math.PI) * 0.08, [Math.PI / 2, 0, 0], 0.028);
    const heads = profile.heads || 1;
    for (let h = 0; h < heads; h += 1) {
      const x = heads > 1 ? (h - 1) * 0.66 : 0;
      rod(`neck-${h}`, 'body', [x * 0.4, 2.1, 0], [x, 3.06 + (h === 1 ? 0.12 : 0), 0.16], 0.26, 0.18);
      sphere(`dragon-head-${h}`, 'body', [x, 3.12, 0.32], [profile.baby?.43:.3, profile.baby?.39:.29, .42]);
      sphere(`dragon-muzzle-${h}`, 'body', [x, 2.99, 0.63], [profile.baby?.31:.23, profile.baby?.21:.15, .29]);
      box(`jaw-${h}`, 'dark', [x, 2.91, 0.72], [0.35, 0.026, 0.36]);
      for (const side of [-1, 1]) {
        sphere(`dragon-eye-${h}-${side}`, 'eye', [x + side * 0.23, 3.18, 0.57], [profile.baby?.105:.067, profile.baby?.15:.045, .065],1,profile.baby?'#4a8ad0':undefined);
        if(profile.baby) sphere(`baby-dragon-glossy-eye-highlight-${side}`,'eye',[x+side*.233,3.228,.627],[.031,.047,.013],1,'#fff8ef');
        cone(`dragon-horn-${h}-${side}`, 'accent', [x + side * 0.2, 3.43, 0.18], [0.085, profile.baby?.31:.51, 0.085], [-0.3, 0, side * -0.2]);
        for (let tooth = 0; tooth < 3; tooth += 1) cone(`fang-${h}-${side}-${tooth}`, 'accent', [x + side * 0.14, 2.88, 0.6 + tooth * 0.1], [0.022, 0.11, 0.022], [Math.PI, 0, 0]);
      }
    }
    wings({ baseY: 2.55, width: profile.baby ? 1.45 : 2.1 });
    for (const side of [-1, 1]) {
      rod(`foreleg-${side}`, 'body', [side * 0.43, 2, 0.22], [side * 0.82, 1.3, 0.57], 0.13, 0.1);
      sphere(`haunch-${side}`, 'body', [side * 0.43, 0.94, 0], [0.31, 0.48, 0.4]);
      rod(`hindleg-${side}`, 'body', [side * 0.43, 1, 0.07], [side * 0.61, 0.31, 0.4], 0.17, 0.12);
      sphere(`dragon-foot-${side}`, 'body', [side * 0.61, 0.27, 0.54], [0.28, 0.15, 0.4]);
      for (let claw = 0; claw < 3; claw += 1) cone(`claw-${side}-${claw}`, 'accent', [side * 0.61 + (claw - 1) * 0.16, 0.27, 0.92], [0.055, 0.24, 0.055], [Math.PI / 2, 0, 0]);
    }
    const tail = [[0, 1.1, -0.38], [0.25, 0.65, -0.9], [0.68, 0.4, -1.4], [1.14, 0.54, -1.75]];
    for (let i = 1; i < tail.length; i += 1) rod(`tail-${i}`, 'body', tail[i - 1], tail[i], 0.21 / i, 0.12 / i);
    for (let i = 0; i < 5; i += 1) cone(`spine-${i}`, 'accent', [0, 2.6 - i * 0.29, -0.38 - i * 0.09], [0.09, 0.35, 0.09], [-0.7, 0, 0]);
    if (profile.digital) {
      for (let i = 0; i < 4; i += 1) {
        box(`cyber-chest-panel-${i}`, 'dark', [0, 1.27 + i * 0.23, 0.56], [0.55 - i * 0.04, 0.09, 0.06]);
        for (const side of [-1, 1]) {
          rod(`wing-${side}-circuit-${i}`, 'eye', [side * (0.52 + i * 0.3), 2.67, -0.1], [side * (0.72 + i * 0.3), 2.9, -0.1], 0.018);
        }
      }
      cone('cyber-beak', 'accent', [0, 3.03, 0.95], [0.13, 0.75, 0.12], [Math.PI / 2, 0, 0]);
      sphere('cyber-core', 'eye', [0, 2.14, 0.54], [0.12, 0.13, 0.06]);
    }
  } else if (profile.family === 'magician' || profile.family === 'faith') {
    cone('layered-robe', 'body', [0, 1.35, 0], [0.71, 1.91, 0.51]);
    cone('robe-hem', 'accent', [0, 0.5, 0], [0.76, 0.2, 0.55]);
    sphere('mage-torso', 'body', [0, 2.18, 0], [0.42, 0.52, 0.3]);
    sphere('mage-face', 'accent', [0, 2.96, 0.05], [0.26, 0.32, 0.25]);
    if (profile.family === 'faith') {
      sphere('faith-hair-crown', 'dark', [0, 3.13, -0.05], [0.31, 0.23, 0.3]);
      for (const side of [-1, 1]) {
        rod(`faith-hair-lock-${side}`, 'dark', [side * 0.24, 3.08, 0.04], [side * 0.31, 2.57, -0.11], 0.095, 0.04);
        membrane(`faith-cape-${side}`, 'body', [[side * 0.18, 2.59], [side * 0.85, 2.18], [side * 0.74, 0.64], [side * 0.24, 0.33]]);
      }
      ring('faith-halo', 'glow', [0, 3.5, -0.09], 0.36, [Math.PI / 2, 0, 0], 0.035);
      sphere('faith-heart-gem', 'eye', [0, 2.24, 0.3], [0.1, 0.14, 0.045]);
      ring('faith-orb-aureole', 'glow', [0.91, 3.46, 0.49], 0.35, [0, 0, 0], 0.018);
    } else {
      cone('pointed-hat', 'body', [0, 3.58, -0.07], [0.41, 1.18, 0.32], [-0.15, 0, 0]);
      ring('hat-brim', 'accent', [0, 3.15, 0], 0.34, [Math.PI / 2, 0, 0], 0.055);
      for (let i = 0; i < 3; i += 1) ring(`hat-gilding-${i}`, 'accent', [0, 3.25 + i * 0.21, -i * 0.025], 0.27 - i * 0.062, [Math.PI / 2, 0, 0], 0.018);
    }
    eyePair(3.02, 0.28, 0.12, 0.035);
    for (const side of [-1, 1]) {
      cone(`pauldron-${side}`, 'accent', [side * 0.56, 2.52, 0], [0.36, 0.36, 0.34], [0, 0, side * 0.9]);
      rod(`mage-arm-${side}`, 'body', [side * 0.43, 2.41, 0], [side * 0.82, 1.9, 0.32], 0.14);
      rod(`mage-glove-${side}`, 'accent', [side * 0.82, 1.9, 0.32], [side * 0.87, 1.6, 0.45], 0.17, 0.12);
      for (let i = 0; i < 3; i += 1) ring(`robe-trim-${side}-${i}`, 'accent', [side * 0.23, 1.03 + i * 0.35, 0.25], 0.15, [0, 0, 0], 0.018);
    }
    rod('staff', 'dark', [0.91, 0.25, 0.49], [0.91, 3.44, 0.49], 0.055);
    ring('staff-crown', 'accent', [0.91, 3.46, 0.49], 0.24, [0, 0, 0], 0.045);
    sphere('staff-crystal', 'eye', [0.91, 3.46, 0.49], [0.12, 0.17, 0.12]);
    if (profile.digital) {
      part('staff-digital-core', new THREE.OctahedronGeometry(0.2), 'accent', [0.91, 3.46, 0.49]);
      ring('cyber-mage-halo', 'glow', [0, 2.75, -0.24], 0.68, [0, 0, 0], 0.025);
    }
  } else if (['warrior', 'machine', 'rock'].includes(profile.family)) {
    armoredHumanoid({ machine: profile.family === 'machine', rock: profile.family === 'rock' });
  } else if (profile.family === 'kuriboh' || profile.family === 'sangan') {
    const wild = profile.family === 'sangan';
    const fur = new THREE.SphereGeometry(1, 32, 20);
    const colors = [];
    for (let i = 0; i < fur.attributes.position.count; i++) {
      const x = fur.attributes.position.getX(i), y = fur.attributes.position.getY(i);
      const fade = Math.max(0, Math.min(1, (y + .9) * .64 - .41 * x * x));
      const color = new THREE.Color(wild ? '#140b17' : '#331616').lerp(new THREE.Color(wild ? '#c36b42' : '#b37437'), fade * fade);
      colors.push(color.r, color.g, color.b);
    }
    fur.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    part('fur-body', fur, 'body', [0, 1.1, 0], [.8, .82, .67]);
    // Taper the outer locks down the sides and towards the feet.
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18;
      const x = Math.sin(a), y = Math.cos(a);
      const len = (i % 3 ? .33 : .464) * (wild ? .915 : 1);
      part('fur-lock-' + i, new THREE.ConeGeometry(wild ? .106 : .154,len,7), 'dark',
        [.77*x, 1.093+.76*y, .14], [1,1,.62], [0,0,-a-Math.sign(x)*.62],
        wild ? '#20121b' : y < -.1 ? '#34181a' : '#6c351d');
    }
    const tuftCount = wild ? 104 : 148;
    for (let i = 0; i < tuftCount; i += 1) {
      const angle = i * 2.399963;
      const y = 1 - i * 2 / tuftCount;
      const radial = Math.sqrt(1 - y * y);
      const axis = new THREE.Vector3(Math.cos(angle) * radial, y, Math.sin(angle) * radial);
      // Printed faces are clear; reserve dense fur for the outline and back.
      if(axis.z > .35 && Math.abs(axis.x) < .55 && axis.y > -.55 && axis.y < .85) continue;
      const geometry = new THREE.ConeGeometry(wild ? .094 : .126, wild ? .25 : .32, 7);
      const transform = new THREE.Object3D();
      transform.position.set(axis.x * 0.74, 1.1 + axis.y * 0.75, axis.z * 0.61);
      transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.add(new THREE.Vector3(0,-.58,0)).normalize());
      transform.updateMatrix();
      geometry.applyMatrix4(transform.matrix);
      registerGeometry(`fur-tuft-${i}`, geometry, 'body', wild ? '#261422' : y < 0 ? '#391a18' : '#794622');
    }
    // Curved talons taper along the knuckle, with a round base on the palm.
    function talon(name, base, bend, tip, radius, tint) {
      const curve = new THREE.QuadraticBezierCurve3(...[base, bend, tip].map(v => new THREE.Vector3(...v)));
      const geometry = new THREE.TubeGeometry(curve, 5, radius, 6);
      const positions = geometry.attributes.position;
      for (let i = 0; i <= 5; i++) {
        const center = curve.getPointAt(i / 5);
        for (let j = 0; j <= 6; j++) {
          const index = i * 7 + j;
          const point = new THREE.Vector3().fromBufferAttribute(positions, index).lerp(center, .99 * (i / 5) ** 1.4);
          positions.setXYZ(index, point.x, point.y, point.z);
        }
      }
      geometry.computeVertexNormals();
      registerGeometry(name, geometry, 'accent', tint);
    }
    if (profile.family === 'sangan') {
      sphere('sangan-third-eye', 'eye', [0, 1.69, 0.61], [0.18, 0.21, 0.09], 1, '#e4b95c');
      sphere('sangan-third-pupil', 'dark', [0, 1.69, 0.7], [0.022, 0.15, 0.025], 1, '#181614');
      sphere('sangan-mouth','dark',[0,.915,.644],[.469,.164,.084],2,'#380e29');
      part('sangan-arched-lip',new THREE.TorusGeometry(.439,.041,6,24,Math.PI),'body',[0,.994,.672],[1,.579,.84],[0,0,Math.PI],'#9b3927');
      part('sangan-crown-eye-rim',new THREE.TorusGeometry(.186,.016,5,24),'dark',[0,1.69,.637],[1,1.152,1],undefined,'#5b221b');
      for(let i=0;i<8;i++) {
        cone(`sangan-upper-serrated-tooth-${i}`,'accent',[-.348+i*.1,.978+.005*(3.5-i)**2,.737],[.042,.11,.026],[Math.PI,0,0],'#e5dcc5');
        cone(`sangan-lower-serrated-tooth-${i}`,'accent',[-.348+i*.1,.818+.006*(3.5-i)**2,.736],[.037,.091,.024],undefined,'#e5dcc5');
      }
      for (const side of [-1, 1]) cone(`sangan-fang-${side}`, 'accent', [side * 0.09, 0.89, 0.69], [0.04, 0.15, 0.03], [Math.PI, 0, 0]);
    }
    for (const side of [-1, 1]) {
      sphere(`wide-eye-${side}`, 'eye', [side * 0.25, 1.34, 0.61], [0.17, 0.21, 0.09], 1, wild ? '#ffce85' : '#ffe072');
      if(profile.family==='kuriboh') part(`kuriboh-golden-eye-rim-${side}`,new THREE.TorusGeometry(.173,.025,6,24),'accent',[side*.25,1.34,.676],[1,1.13,1],undefined,'#eac459');
      if (wild) {
        part(`sangan-amber-rim-${side}`,new THREE.TorusGeometry(.182,.019,5,24),'dark',[side*.25,1.34,.656],[1,1.16,1],undefined,'#682a14');
        sphere(`pupil-${side}`,'dark',[side*.25,1.338,.699],[.015,.169,.019],1,'#1f1315');
      } else {
        // The triangular catchlight in each pupil points to the left.
        part(`pupil-${side}`,new THREE.CircleGeometry(.148,32,Math.PI+.51,2*Math.PI-1.02),'eye',
          [side*.25,1.342,.709],[1,1.094,1],undefined,'#341860');
        sphere('fur-eye-gloss-'+side,'eye',[side*.25-.037,1.441,.719],[.071,.035,.011],0,'#957ddb');
      }
      sphere(`paw-${side}`, 'accent', [side * (wild ? .57 : .395), wild ? .504 : .321, .47], [.227, .14, .251],1,'#287246');
      const sangan=wild,handY=sangan?1.883:.899,clawColor=sangan?'#e1ddee':'#ffc475';
      const palm = sangan ? .851 : .557;
      sphere(`fur-green-hand-${side}`,'body',[side*palm,handY,.527],[.173,.17,.175],1,'#267845');
      if(sangan) {
        rod(`sangan-raised-green-wrist-${side}`,'body',[side*.596,1.494,.281],[side*.923,1.591,.413],.071,.088,'#286441');
        rod(`sangan-bent-elbow-${side}`,'body',[side*.923,1.591,.413],[side*palm,handY,.517],.088,.067,'#286441');
      }
      for(let finger=0;finger<3;finger++) {
        const x=side*palm+(finger-1)*.103, spread=(finger-1)*(sangan?.119:.029);
        const tipY=handY+(sangan?.244:-.099)+(finger===1?.03:0);
        rod(`fur-green-finger-${side}-${finger}`,'body',[x,handY,.597],[x+spread,tipY,.679],.071,.051,'#257644');
        talon(`fur-illustrated-hand-claw-${side}-${finger}`, [x+spread,tipY,.671],
          [x+spread*1.39,tipY+(wild?.109:-.017),.815],
          [x+spread*1.48-side*.037,tipY-(wild?.109:.176),.866],.058,clawColor);
        const toe = side*(wild?.583:.396)+(finger-1)*(wild?.151:.116);
        talon(`paw-claw-${side}-${finger}`,[toe,wild?.54:.319,.59],
          [toe+side*.078,wild?.827:.378,.756],
          [toe+side*.104,wild?.611:.236,.917],wild?.078:.058,clawColor);
      }
    }
  } else if (profile.family === 'insect') {
    sphere('insect-carapace', 'body', [0, 1.45, -0.06], [0.51, 0.78, 0.42]);
    sphere('insect-abdomen', 'dark', [0, 0.94, -0.14], [0.55, 0.57, 0.48]);
    for (let i = 0; i < 4; i += 1) ring(`insect-carapace-segment-${i}`, 'accent', [0, 1.11 + i * 0.2, 0], 0.38 + Math.sin(i) * 0.05, [Math.PI / 2, 0, 0], 0.035);
    sphere('insect-head', 'body', [0, 2.21, 0.13], [0.38, 0.31, 0.28]);
    for (const side of [-1, 1]) {
      sphere(`insect-compound-eye-${side}`, 'eye', [side * 0.29, 2.27, 0.32], [0.15, 0.18, 0.09]);
      rod(`insect-antenna-${side}`, 'accent', [side * 0.21, 2.46, 0.13], [side * 0.35, 2.9, 0.06], 0.025);
      sphere(`insect-antenna-tip-${side}`, 'dark', [side * 0.35, 2.9, 0.06], [0.06, 0.06, 0.06]);
      rod(`insect-mandible-${side}`, 'accent', [side * 0.21, 2.09, 0.29], [side * 0.16, 1.93, 0.48], 0.065, 0.025);
      rod(`pincer-upper-arm-${side}`, 'body', [side * 0.41, 1.96, 0.06], [side * 0.99, 1.8, 0.16], 0.085);
      rod(`pincer-blade-${side}`, 'accent', [side * 0.99, 1.8, 0.16], [side * 0.72, 2.44, 0.31], 0.11, 0.025);
      for (let tooth = 0; tooth < 4; tooth += 1) cone(`pincer-tooth-${side}-${tooth}`, 'dark', [side * (0.95 - tooth * 0.055), 1.91 + tooth * 0.12, 0.2], [0.04, 0.14, 0.04], [0, 0, side * Math.PI / 2]);
      for (let leg = 0; leg < 3; leg += 1) {
        const y = 0.94 + leg * 0.24;
        rod(`insect-leg-upper-${side}-${leg}`, 'body', [side * 0.39, y, 0.02], [side * (0.79 + leg * 0.09), y - 0.16, 0.05 - leg * 0.1], 0.057);
        rod(`insect-leg-lower-${side}-${leg}`, 'accent', [side * (0.79 + leg * 0.09), y - 0.16, 0.05 - leg * 0.1], [side * (1.05 + leg * 0.07), 0.23, 0.36 - leg * 0.28], 0.04, 0.018);
      }
    }
  } else if (profile.family === 'fiend') {
    sphere('fiend-pelvis', 'accent', [0, 1.3, 0], [0.48, 0.34, 0.34]);
    rod('spinal-column', 'body', [0, 1.35, 0], [0, 2.6, 0], 0.1);
    for (let i = 0; i < 5; i += 1) ring(`rib-${i}`, 'body', [0, 1.73 + i * 0.17, 0], 0.38 + i * 0.027, [Math.PI / 2, 0, 0], 0.052);
    sphere('skull', 'body', [0, 3.02, 0.09], [0.34, 0.37, 0.32]);
    box('skull-jaw', 'body', [0, 2.79, 0.24], [0.43, 0.17, 0.3]);
    eyePair(3.07, 0.4, 0.17, 0.07);
    for (const side of [-1, 1]) {
      cone(`fiend-horn-${side}`, 'body', [side * 0.38, 3.45, -0.04], [0.15, 0.98, 0.15], [0, 0, side * -0.53]);
      rod(`fiend-arm-${side}`, 'accent', [side * 0.49, 2.52, 0], [side * 0.85, 1.56, 0.32], 0.13);
      rod(`fiend-leg-${side}`, 'accent', [side * 0.3, 1.35, 0], [side * 0.53, 0.26, 0.29], 0.17);
      sphere(`fiend-foot-${side}`, 'body', [side * 0.53, 0.2, 0.41], [0.2, 0.16, 0.3]);
      for (let i = 0; i < 3; i += 1) rod(`fiend-finger-${side}-${i}`, 'body', [side * 0.86 + (i - 1) * 0.11, 1.6, 0.32], [side * 0.94 + (i - 1) * 0.13, 1.24, 0.42], 0.035);
    }
    wings({ baseY: 2.43, width: 1.8, bony: true });
  } else if (profile.family === 'clock') {
    sphere('clock-shell', 'body', [0, 1.8, 0], [0.81, 0.91, 0.23]);
    part('clock-face', new THREE.CircleGeometry(0.67, 32), 'accent', [0, 1.8, 0.245]);
    ring('clock-bezel', 'dark', [0, 1.8, 0.27], 0.7, [0, 0, 0], 0.06);
    for (let i = 0; i < 12; i += 1) {
      const angle = i * Math.PI / 6;
      box(`clock-tick-${i}`, 'dark', [Math.sin(angle) * 0.56, 1.8 + Math.cos(angle) * 0.56, 0.275], [0.035, 0.1, 0.023], [0, 0, -angle]);
    }
    rod('clock-minute', 'dark', [0, 1.8, 0.3], [0, 2.23, 0.3], 0.035);
    rod('clock-hour', 'dark', [0, 1.8, 0.31], [0.29, 1.64, 0.31], 0.045);
    cone('wizard-clock-hat', 'body', [0, 3.11, 0], [0.46, 1.02, 0.35], [0, 0, -0.15]);
    for (const side of [-1, 1]) {
      rod(`clock-arm-${side}`, 'body', [side * 0.72, 1.9, 0], [side * 1, 1.46, 0.06], 0.09);
      sphere(`clock-shoe-${side}`, 'body', [side * 0.36, 0.56, 0.17], [0.31, 0.18, 0.35]);
    }
  } else if (profile.family === 'aquatic') {
    sphere('aquatic-body', 'body', [0, 1.4, 0], [0.57, 1.25, 0.37]);
    sphere('aquatic-head', 'body', [0, 2.67, 0.22], [0.38, 0.38, 0.5]);
    eyePair(2.78, 0.62, 0.23);
    for (const side of [-1, 1]) membrane(`fin-${side}`, 'accent', [[side * 0.33, 1.95], [side * 1.35, 2.4], [side * 0.93, 1.1], [side * 0.23, 0.7]]);
    cone('tail-fin', 'accent', [0, 0.26, -0.3], [0.6, 0.64, 0.1]);
    for (let i = 0; i < 4; i += 1) ring(`water-scale-${i}`, 'accent', [0, 0.9 + i * 0.34, 0], 0.43, [Math.PI / 2, 0, 0], 0.025);
  } else if (profile.family === 'beast' || profile.family === 'avian') {
    sphere('creature-body', 'body', [0, 1.6, 0], [0.55, 0.74, 0.92]);
    sphere('creature-head', 'body', [0, 2.2, 0.72], [0.42, 0.45, 0.46]);
    eyePair(2.31, 1.1, 0.23);
    for (const side of [-1, 1]) {
      cone(`ear-${side}`, 'accent', [side * 0.26, 2.66, 0.62], [0.17, 0.43, 0.18]);
      for (const z of [-0.48, 0.6]) {
        rod(`creature-leg-${side}-${z}`, 'body', [side * 0.42, 1.38, z], [side * 0.58, 0.3, z + 0.17], 0.16);
        sphere(`creature-paw-${side}-${z}`, 'accent', [side * 0.58, 0.25, z + 0.27], [0.22, 0.17, 0.31]);
      }
    }
    if (profile.family === 'avian') wings({ baseY: 2.15, width: 1.8 });
    else rod('creature-tail', 'accent', [0, 1.65, -0.72], [0.67, 1.15, -1.44], 0.14, 0.04);
  } else {
    sphere('spirit-heart', 'body', [0, 1.6, 0], [0.55, 0.82, 0.55]);
    sphere('spirit-head', 'accent', [0, 2.6, 0.08], [0.3, 0.4, 0.3]);
    eyePair(2.65, 0.36);
    for (let i = 0; i < 3; i += 1) ring(`spirit-orbit-${i}`, 'glow', [0, 1.65, 0], 0.94, [i * 0.65, i * 0.85, 0], 0.025);
  }

  ring('projection-circle', 'glow', [0, 0.08, 0], 0.92, [Math.PI / 2, 0, 0], 0.028);
  ring('projection-inner-circle', 'accent', [0, 0.08, 0], 0.73, [Math.PI / 2, 0, 0], 0.016);
  for (let i = 0; i < 8; i += 1) {
    const angle = i * Math.PI / 4;
    box(`projection-glyph-${i}`, 'glow', [Math.sin(angle) * 0.82, 0.08, Math.cos(angle) * 0.82], [0.04, 0.015, 0.14], [0, angle, 0]);
  }
  if (profile.digital) {
    for (const side of [-1, 1]) cone(`projection-link-arrow-${side}`, 'eye', [side * 0.59, 0.09, 0.62], [0.15, 0.31, 0.015], [Math.PI / 2, 0, side * -Math.PI / 4]);
  }
  if (defense) {
    part('defense-barrier', new THREE.SphereGeometry(1, 16, 10, 0, Math.PI), 'glow', [0, 1.6, 0.15], [1.12, 1.64, 0.93]);
    ring('defense-barrier-rim', 'glow', [0, 1.6, 0.18], 1, [0, 0, 0], 0.035);
  }
  for (const [key, geometries] of batches) {
    if (!geometries.length) {
      materials[key].dispose();
      continue;
    }
    // ShapeGeometry is indexed; IcosahedronGeometry is not. Normalize before merge.
    const normalized = geometries.map(geometry => geometry.index ? expandModelPart(geometry) : geometry);
    const geometry = mergeModelParts(normalized);
    geometries.forEach(original => original.dispose());
    normalized.forEach((expanded,i) => { if (expanded !== geometries[i]) expanded.dispose(); });
    const mesh = new THREE.Mesh(geometry, materials[key]);
    mesh.name = `${profile.id}-${key}`;
    mesh.castShadow = key !== 'glow' && key !== 'eye';
    mesh.receiveShadow = key !== 'glow';
    root.add(mesh);
  }
  root.scale.setScalar(profile.family === 'kuriboh' ? 0.77 : 0.7);
  // Reflect the bent snout as a whole for the left duellist. Mirroring
  // indices here would invalidate the shared sweep patterns at low LOD.
  if (profile.id === 'nature-tide-jaws' && facing === 1) root.scale.x *= -1;
  root.userData.meshCount = root.children.length;
  root.userData.triangleCount = root.children.reduce((count, mesh) => count + mesh.geometry.attributes.position.count / 3, 0);
  root.userData.fidelity = 'procedural-interpretation';
  installHologramPoseRig(root, profile);
  const soft = SOFT_BODIES.has(profile.wildlifeGroup || profile.anatomy || profile.id)
    || SOFT_TOKENS.has(profile.tokenAnatomy);
  if (!profile.digital && batches.get('body').length && (profile.skin || softPart || (soft && materials.body.metalness < .15))) {
    bindSubsurface(materials.body, profile.skin, softPart);
  }
  if (illumination) {
    for (const { material } of root.children) {
      if (material.isMeshStandardMaterial) bindContactLight(material, illumination);
    }
  }
  return root;
}
