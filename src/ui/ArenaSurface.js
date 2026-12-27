import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

// A tile of tangent-space normals. Alpha carries the height used for local
// roughness and crevice shading. Differencing wraps across both tile edges.
const size = 128;
function relief(kind) {
  const values = new Float32Array(size*size);
  const bytes = new Uint8Array(values.length*4);
  const water = kind === 'aquatic-hologram';
  const brushed = kind === 'kaibacorp-steel';
  let seed = 93;
  const noise = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296 - .5;
  for (let y=0; y<size; y++) {
    const v = y * 2 * Math.PI / size;
    const line = noise();
    for (let x=0; x<size; x++) {
      const u = x * 2 * Math.PI / size;
      values[y*size+x] = water
        ? .26*Math.sin(v*4+Math.sin(2*u)) + .15*Math.sin(3*u+v*7) + .08*Math.sin(u-11*v)
        : brushed ? .64*line + .36*noise()
          : .58*noise() + .13*Math.sin(u*3+v*4) + .08*Math.cos(8*u-5*v);
    }
  }
  const sample = (x,y) => values[(y & (size-1))*size + (x & (size-1))];
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const dx = sample(x-1,y) - sample(x+1,y);
    const dy = sample(x,y-1) - sample(x,y+1);
    const scale = 127.5 / Math.hypot(dx,dy,1);
    const i = 4*(x+y*size);
    bytes[i] = Math.round(127.5+dx*scale);
    bytes[i+1] = Math.round(127.5+dy*scale);
    bytes[i+2] = Math.round(127.5+scale);
    bytes[i+3] = Math.round(255*(sample(x,y)+.5));
  }
  const map = new DataTexture(bytes,size,size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(water ? 2 : 5, water ? 2.5 : 6.25);
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// The box's top face spans 16 x 20. Derive contact occlusion from the actual
// rail and joint layout instead of darkening the direct light or CSS layer.
// Approximate the reflected inner face of the rails at y=.82 in world space.
const lighting = /* glsl */`
  vec2 p = arenaPoint.xz;
  vec2 edge = vec2(8.,10.) - abs(p);
  float joint = min(abs(mod(p.x+2.625,5.25)-2.625), abs(mod(p.y,5.)-2.5));
  float rim = min(edge.x, edge.y);
  float occlusion = 1. - arenaDetail.y * (
      .52 * (1.-smoothstep(.0,.48,rim)) + .26 * (1.-smoothstep(.0,.13,joint))
      + .11 * (1.-grain));
  vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
  vec2 hit = abs(p + .22 * ray.xz / max(.06,ray.y)) - vec2(8.18,10.18);
  float blur = .16 + material.roughness * .99;
  float reflection = (1.-smoothstep(.025,blur,abs(max(hit.x,hit.y)))) * smoothstep(.0,.25,ray.y);
  // The key light is behind every player camera. A soft strip of sky
  // on the far side lets ripples catch highlights even from that angle.
  float gloss = 1. - material.roughness;
  vec3 light = arenaRail * reflection * gloss * 4.;
  #if NUM_DIR_LIGHTS > 0
    float band = abs(ray.y - .63 + ray.x*.16);
    float skyStrip = 1.-smoothstep(.0,.08+.47*material.roughness,band);
    light += directionalLights[0].color * gloss * gloss * (.06+.41*skyStrip*skyStrip);
  #endif
  reflectedLight.indirectSpecular += arenaDetail.z * light *
    EnvironmentBRDF(geometryNormal,geometryViewDir,material.specularColor,material.specularF90,material.roughness);
  reflectedLight.indirectDiffuse *= occlusion;
  reflectedLight.indirectSpecular *= occlusion;
`;

export function detailPlatform(material, rail) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const detail = { value:[1,1,1] };
  material.customProgramCacheKey = () => key + '-arena-surface-v1';
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.arenaRail = { value:rail.emissive };
    shader.uniforms.arenaDetail = detail;
    if (shader.vertexShader) shader.vertexShader = 'varying vec3 arenaPoint;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n arenaPoint = position;');
    shader.fragmentShader = 'varying vec3 arenaPoint; uniform vec3 arenaRail, arenaDetail;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float grain = texture2D(normalMap,vNormalMapUv).a;
        roughnessFactor = clamp(roughnessFactor + (.5-grain)*.27*arenaDetail.x,.08,1.);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + lighting);
  };
  let current;
  return kind => {
    const style = ['aquatic-hologram','kaibacorp-steel'].includes(kind) ? kind : 'grain';
    if (current !== style) {
      material.normalMap?.dispose();
      material.normalMap = relief(style);
      current = style;
    }
    const scale = style === 'aquatic-hologram' ? .72 : .12 + .16 * material.roughness;
    material.normalScale.set(scale,scale);
  };
}
