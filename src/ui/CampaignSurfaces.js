import * as T from 'three';

// Pigment and cavity share one sampler. XYZ tangent-space normals and
// perceptual roughness share another. Both maps come from the same
// continuous height field, including its edge, so grooves catch the sun.
const tiles=new Map();
function pattern(n){
  if(tiles.has(n))return tiles.get(n);
  const height=new Float32Array(n*n);
  const albedoAO=new Uint8Array(4*n*n),normalRoughness=new Uint8Array(4*n*n);
  let seed=119901;
  const variation=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
  const fetch=(array,x,y,size)=>array[(x+size)%size+((y+size)%size)*size];
  function noise(count){
    const src=Float32Array.from({length:count**2},variation);
    return (x,y)=>{
      const u=x*count/n,v=y*count/n;
      const i=Math.floor(u),j=Math.floor(v);
      const low=(a,b)=>fetch(src,a,b,count);
      const s=T.MathUtils.smoothstep(u-i,0,1),t=T.MathUtils.smoothstep(v-j,0,1);
      const row=k=>low(i,k)*(1-s)+low(i+1,k)*s;
      return row(j)*(1-t)+row(j+1)*t;
    };
  }
  const cloudy=noise(6),flakes=noise(20),pits=noise(n/2);
  const oxidation=new Float32Array(n*n);
  for(let y=0;y<n;y++){
    const line=variation();
    for(let x=0;x<n;x++){
      const i=x+y*n;
      const pore=pits(x,y);
      const weather=cloudy(x,y)*.75+.62*flakes(x,y);
      const grain=.33*variation()+.12*line+.54*pore;
      const cavity=T.MathUtils.smoothstep(-pore,.287,.5);
      const poreDepth=.42*cavity;
      height[i]=.32*weather+.47*grain-poreDepth;
      oxidation[i]=weather;
      const value=234+26*weather+41*grain;
      const grey=T.MathUtils.clamp(Math.round(value),172,254);
      const ao=255-Math.round(86*cavity);
      albedoAO.set([grey,grey,Math.min(255,grey+1),ao],4*i);
    }
  }
  const h=(x,y)=>fetch(height,x,y,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n;
    const dx=h(x-1,y)-h(x+1,y),dy=h(x,y-1)-h(x,y+1);
    const scale=127/Math.hypot(dx,dy,1);
    const rough=T.MathUtils.clamp(149+65*oxidation[i]-116*height[i],48,252);
    normalRoughness.set([128+scale*dx,128+scale*dy,128+scale,rough],4*i);
  }
  const result={albedoAO,normalRoughness};
  tiles.set(n,result);
  return result;
}

const grainShader=/* glsl */`
  uniform sampler2D finishPigment,finishNormals;
  varying vec3 finishPoint;
  // Dominant-axis UVs have constant real-world scale on instanced walls
  // and pavements. Fade where the dominant plane changes on a bevel.
  void surfaceDetail(inout vec3 albedo,inout vec3 n,inout float rough){
    vec3 outward=inverseTransformDirection(n,viewMatrix);
    vec3 a=abs(outward);
    bool top=a.y>max(a.x,a.z),right=a.x>a.z;
    vec3 u=top||!right?vec3(1.,0.,0.):vec3(0.,0.,1.);
    vec3 v=top?vec3(0.,0.,1.):vec3(0.,1.,0.);
    vec2 uv=vec2(dot(finishPoint,u),dot(finishPoint,v))*FINISH_FREQUENCY;
    float flatness=max(a.x,max(a.y,a.z));
    float fade=smoothstep(.71,.91,flatness)*(1.-smoothstep(8.,29.,length(vViewPosition)));
    vec4 colour=texture2D(finishPigment,uv);
    vec4 textureInfo=texture2D(finishNormals,uv);
    vec2 xy=textureInfo.xy*2.-1.;
    vec3 tangent=(xy.x*u+xy.y*v);
    vec3 detail=tangent-outward*dot(outward,tangent);
    float cavity=colour.a;
    albedo*=1.+fade*((colour.rgb-vec3(.817))*.69+(cavity-1.)*.39);
    rough=clamp(rough+fade*(textureInfo.a-.585)*.72,.068,1.);
    n=normalize(n+mat3(viewMatrix)*detail*fade*FINISH_DEPTH);
  }
`;

const profiles={
  enamel:[.73,.27],
  stone:[.55,.45],
  asphalt:[.81,.58],
  rubber:[1.62,.31]
};

// Call once for a stage. The architecture and paving factories share
// these maps without new geometry, attributes, draw calls or UV channels.
// Explicit opt-in keeps artwork, moving actors and holograms untouched.
export function campaignSurfaces({eco=false,ultra=false}={}){
  if(eco)return m=>m;
  const size=ultra?128:64;
  const {albedoAO,normalRoughness}=pattern(size);
  function texture(bytes,name,sRGB=false){
    const map=new T.DataTexture(bytes,size,size);
    map.name=name;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.anisotropy=ultra?4:2;
    if(sRGB)map.colorSpace=T.SRGBColorSpace;
    map.userData.sharedCampaignResource=true;
    map.needsUpdate=true;
    return map;
  }
  const pigment=texture(albedoAO,'Pigment · occlusion',true);
  const relief=texture(normalRoughness,'Normales · rugosité');
  return (material,profile='stone')=>{
    if(!material?.isMeshStandardMaterial||material.finishPigment)return material;
    if(!Object.hasOwn(profiles,profile))throw new Error('Profil de surface inconnu');
    const [frequency,depth]=profiles[profile];
    const prior=material.onBeforeCompile;
    const cache=material.customProgramCacheKey();
    // Visible to the resource manager, including on context loss.
    material.finishPigment=pigment;
    material.finishNormals=relief;
    material.customProgramCacheKey=()=>cache+'-surface-v1-'+profile;
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.finishPigment={value:pigment};
      shader.uniforms.finishNormals={value:relief};
      shader.vertexShader='varying vec3 finishPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 finishPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          finishPos=instanceMatrix*finishPos;
        #endif
        finishPoint=(modelMatrix*finishPos).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=shader.fragmentShader
        .replace('void main() {',`
        #define FINISH_FREQUENCY ${frequency.toFixed(3)}
        #define FINISH_DEPTH ${depth.toFixed(3)}
        ${grainShader}
        void main() {`)
        .replace('#include <clearcoat_normal_fragment_begin>',`
          surfaceDetail(diffuseColor.rgb,normal,roughnessFactor);
          #include <clearcoat_normal_fragment_begin>`);
    };
    material.needsUpdate=true;
    return material;
  };
}
