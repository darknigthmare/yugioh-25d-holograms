import { CylinderGeometry, InstancedMesh, Object3D, ShaderMaterial, Vector3 } from 'three';

const shafts = new Set([
  'clearing', 'forest', 'umi', 'mountain', 'sogen', 'cave', 'ice',
  'castle-palace', 'temple-sanctuary', 'arena-stadium', 'celestial-light'
]);

// Single scattering in a homogeneous medium. Rayleigh and Henyey–Greenstein
// phase functions relative to isotropic scattering. Work in linear light
// before ACES, in place of Three's post-sRGB fog on these surfaces only.
const scatter = /* glsl */`
#if defined( USE_FOG ) && defined( FOG_EXP2 ) && NUM_DIR_LIGHTS > 0
  float distanceToEye = length(vViewPosition);
  float mu = clamp(dot(-normalize(vViewPosition), directionalLights[0].direction), -1.0, 1.0);
  float rayleigh = 0.75 * (1.0 + mu * mu);
  const float g = 0.56;
  float mie = (1.0 - g*g) / pow(max(1.0 + g*g - 2.0*g*mu, 0.01), 1.5);
  vec3 air = vec3(0.35, 0.60, 1.0);
  vec3 depth = (air * 0.34 + 0.66) * fogDensity * distanceToEye * 0.53;
  vec3 transmission = exp(-depth);
  vec3 sky = arenaHaze * 0.58 + directionalLights[0].color * (air * 0.077 * rayleigh + 0.055 * mie);
  outgoingLight = outgoingLight * transmission + sky * (1.0 - transmission);
#endif
`;

// One instanced draw. Project the radial normal onto the view ray for a
// soft chord profile that follows the camera. Test the light-space depth
// against the existing static map, including after a resize/context reset.
function lightShafts(sun) {
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      sunlight: { value:sun.color }, intensity: { value:0 },
      lightSpace: { value:sun.shadow.matrix }, depthMap: { value:null }
    },
    vertexShader: /* glsl */`
      uniform mat4 lightSpace;
      varying vec3 shadowPoint;
      varying float chord;
      varying float progress;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 radial = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        chord = dot(radial, normalize(cameraPosition - world.xyz));
        progress = uv.y;
        shadowPoint = (lightSpace * world).xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */`
      #include <packing>
      uniform vec3 sunlight;
      uniform float intensity;
      uniform sampler2D depthMap;
      varying vec3 shadowPoint;
      varying float chord;
      varying float progress;
      void main() {
        float depth = unpackRGBAToDepth(texture2D(depthMap, shadowPoint.xy));
        float lit = smoothstep(-0.002, 0.002, depth - shadowPoint.z);
        float falloff = smoothstep(0.0, 0.24, progress) * (1.0 - smoothstep(0.58, 1.0, progress));
        float thickness = smoothstep(0.0, 0.94, chord);
        gl_FragColor = vec4(sunlight * 1.7, intensity * lit * falloff * thickness * thickness);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const ends = [[-5.3,-4.8,1.14,12], [-3.6,-4.3,.39,11], [5.6,-6.5,1.54,14]];
  const beams = new InstancedMesh(new CylinderGeometry(1,1,1,24,1,true), material, ends.length);
  beams.name = 'arena-light-shafts';
  beams.renderOrder = -1;
  const axis = sun.position.clone().sub(sun.target.position).normalize();
  const transform = new Object3D();
  transform.quaternion.setFromUnitVectors(new Vector3(0,1,0), axis);
  ends.forEach(([x,z,radius,length], i) => {
    transform.position.set(x,.62,z).addScaledVector(axis, length * .5);
    transform.scale.set(radius,length,radius);
    transform.updateMatrix();
    beams.setMatrixAt(i,transform.matrix);
  });
  beams.onBeforeRender = renderer => {
    material.uniforms.depthMap.value = renderer.shadowMap?.enabled ? sun.shadow.map?.texture ?? null : null;
  };
  return beams;
}

export function lightArenaSurfaces(scene, sun) {
  const haze = { value:null };
  // Bind once, before avatars, cards or effects join the scene.
  scene.traverse(({ material }) => {
    if (!material?.isMeshStandardMaterial || material.transparent) return;
    material.onBeforeCompile = shader => {
      shader.uniforms.arenaHaze = haze;
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform vec3 arenaHaze;\nvoid main() {')
        .replace('#include <opaque_fragment>', scatter + '\n#include <opaque_fragment>')
        .replace('#include <fog_fragment>', '');
    };
    material.customProgramCacheKey = () => 'arena-atmosphere-v1';
  });
  const beams = lightShafts(sun);
  scene.add(beams);
  return (family, fog) => {
    haze.value = fog.color;
    beams.visible = shafts.has(family);
    beams.material.uniforms.intensity.value = Math.min(.25, .085 + fog.density * 9);
  };
}
