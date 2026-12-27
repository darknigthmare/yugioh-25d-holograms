import * as T from 'three';
import { roofShader } from './StarRain.js';
import { reflectionShader,reflectionUniforms } from './BayReflection.js';

// Eco has no point lights or shadow map. Its static architecture receives
// two directional lights and a hemisphere, all constant over a flat face.
// Evaluate the same Lambert response once per vertex in view space and
// keep the texture, fog and ACES output in the fragment shader.
export function lightFacets(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`
    #include <common>
    #include <lights_pars_begin>
    varying vec3 facetLight;`).replace('#include <normal_vertex>',`
    #include <normal_vertex>
    vec3 n=normalize(transformedNormal);
    facetLight=ambientLightColor;
    #if NUM_HEMI_LIGHTS > 0
      for(int i=0;i<NUM_HEMI_LIGHTS;i++){
        facetLight+=getHemisphereLightIrradiance(hemisphereLights[i],n);
      }
    #endif
    #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){
        facetLight+=directionalLights[i].color*max(0.,dot(n,directionalLights[i].direction));
      }
    #endif
    facetLight*=RECIPROCAL_PI;`);
  shader.fragmentShader='varying vec3 facetLight;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_begin>','')
    .replace('#include <lights_fragment_maps>','')
    .replace('#include <lights_fragment_end>','reflectedLight.directDiffuse=facetLight*diffuseColor.rgb;');
}

// The untextured architecture in Eco uses one colour per instance.
// Apply ACES once at the vertices. Box faces have a constant response,
// curved trim interpolates it, and fog still depends on fragment depth.
// The textured pavement and the actors keep their own lighting path.
export function ecoFacades(shader){
  lightFacets(shader);
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>',`
      #include <common>
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>`)
    .replace('facetLight*=RECIPROCAL_PI;',`
      facetLight*=RECIPROCAL_PI;
      vec3 facade=ACESFilmicToneMapping(facetLight*instanceColor);
      facetLight=sRGBTransferOETF(vec4(facade,1.)).rgb;`);
  shader.fragmentShader=`
    varying vec3 facetLight;
    #include <fog_pars_fragment>
    void main(){
      gl_FragColor=vec4(facetLight,1.);
      #include <fog_fragment>
    }`;
}

// Bake irradiance from the very same facades, trees and lanterns used to
// populate the bay. RGB stores the scattered light, A stores proximity to
// bases and pillars. A single UV lookup replaces hundreds of point lights.
export function groundLight(eco=false){
  const w=eco?512:1024,h=w/2,k=w/320;
  const pixels=new Uint8Array(w*h*4);
  const channel=new T.Color();
  function paint(x,z,rx,rz,a,fade,emit,round=false){
    const c=Math.cos(a),s=Math.sin(a);
    const ex=Math.abs(c)*rx+Math.abs(s)*rz+fade;
    const ez=Math.abs(s)*rx+Math.abs(c)*rz+fade;
    const left=Math.max(0,Math.floor((160+x-ex)*k)),right=Math.min(w,Math.ceil((160+x+ex)*k));
    const top=Math.max(0,Math.floor((96+z-ez)*k)),bottom=Math.min(h,Math.ceil((96+z+ez)*k));
    for(let j=top;j<bottom;j++){
      const dz=(j+.5)/k-96-z;
      for(let i=left;i<right;i++){
        const dx=(i+.5)/k-160-x;
        const u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);
        const du=Math.max(0,u-rx),dv=Math.max(0,v-rz);
        const d=round?Math.max(0,Math.sqrt(u*u+v*v)-rx):Math.sqrt(du*du+dv*dv);
        if(d>fade)continue;
        const p=4*(i+j*w),fall=1-d/fade;
        // A wall joining another wall must not darken their common corner twice.
        if(!emit)pixels[p+3]=Math.max(pixels[p+3],Math.round(255*fall*fall));
        else{
          const weight=emit*fall*fall*(3-2*fall);
          pixels[p]=Math.min(255,pixels[p]+Math.round(weight*channel.r));
          pixels[p+1]=Math.min(255,pixels[p+1]+Math.round(weight*channel.g));
          pixels[p+2]=Math.min(255,pixels[p+2]+Math.round(weight*channel.b));
        }
      }
    }
  }
  function base(shape,x,y,z,width,height,depth,yaw,tilt){
    if(tilt||height<.27||y-height/2>.35||y+height/2<.21)return;
    const radius=shape==='box'?0:['trunk','tube','column','rock','orb'].includes(shape)?Math.min(width,depth):-1;
    if(radius<0)return;
    const fade=Math.min(2.42,.58+Math.min(width,depth)*.24+height*.164);
    paint(x,z,radius||width*.5,radius||depth*.5,yaw,fade,0,radius>0);
  }
  function bulb(x,y,z,color,size){
    if(y<.94||y>6.8||size<1.32)return;
    channel.setHex(color);
    const radius=Math.min(5.35,1.14+.56*size+.38*y);
    const strength=108*size/(.85+.52*y*y);
    paint(x,z,0,0,0,radius,strength);
  }
  function apply(material,noiseMap=material.map,reflections=reflectionUniforms()){
    const map=new T.DataTexture(pixels,w,h);
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    map.name='Bay · pavement irradiance';
    // Kept on the material for the same lifetime as the three surface maps.
    material.bayLight=map;
    const exposure={value:0},wetness={value:new T.Vector3()};
    material.customProgramCacheKey=()=>'bay-ground-v2';
    material.onBeforeCompile=shader=>{
      if(eco)lightFacets(shader);
      Object.assign(shader.uniforms,{quays:{value:map},quayPower:exposure,
        wetPaving:wetness,streetNoise:{value:noiseMap}},reflections);
      shader.vertexShader='varying vec3 quayWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 pavement=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pavement=instanceMatrix*pavement;
        #endif
        quayWorld=(modelMatrix*pavement).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=`varying vec3 quayWorld;
        uniform sampler2D quays;
        uniform sampler2D streetNoise;
        uniform float quayPower;
        uniform vec3 wetPaving;
        ${roofShader}
        ${reflectionShader}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 district=(quayWorld.xz+vec2(160.,96.))/vec2(320.,160.);
        vec4 ground=texture2D(quays,district);
        float atStreet=1.-smoothstep(.42,1.5,abs(quayWorld.y));
        vec3 toEye=cameraPosition-quayWorld;
        float eyeDist=max(.001,length(toEye));
        vec3 viewRay=toEye/eyeDist;
        float grazing=1.-abs(viewRay.y);
        vec3 bounce=ground.rgb*(.12+diffuseColor.rgb)*quayPower;
        float contact=1.-ground.a*.57*atStreet;
        outgoingLight=(outgoingLight+bounce*(.9+.9*grazing*grazing)*atStreet)*contact;
        if(wetPaving.x>0. && atStreet>.01 && !underCanopy(quayWorld)){
          vec4 n=texture2D(streetNoise,quayWorld.xz*.043);
          float puddle=smoothstep(.35,.68,n.r*.57+n.g*.43);
          float damp=(.48+.52*puddle)*wetPaving.x;
          vec2 ripple=(n.gb-.5)*.11;
          if(wetPaving.y>0. && eyeDist<14.){
            // Concentric impacts on the pavement, anchored to its UVs.
            vec2 cell=quayWorld.xz*1.25;
            vec3 seed=texture2D(streetNoise,(floor(cell)+.5)/256.).bga;
            vec2 local=fract(cell)-.5-(seed.xy-.5)*.49;
            float phase=fract(seed.z+wetPaving.z*(.6+.98*seed.x));
            float ring=abs(length(local)-phase*(.22+.076*seed.y));
            float area=(1.-smoothstep(.0,.033,ring))*(1.-phase)*(1.-smoothstep(5.,14.,eyeDist));
            ripple+=local*area*.74;
            outgoingLight+=vec3(.11,.17,.22)*area;
          }
          // Even without a second render, a light at the far end of a
          // wet slab casts an oblique streak towards the viewing eye.
          vec2 reach=viewRay.xz*2.35/max(.24,viewRay.y);
          vec2 shineUv=district+(ripple*8.-reach)/vec2(320.,160.);
          vec3 shine=texture2D(quays,shineUv).rgb*quayPower;
          vec3 tint=vec3(.11,.18,.27)*grazing*grazing;
          vec3 base=outgoingLight*vec3(.54,.62,.7)+tint+(1.05+grazing)*shine;
          vec3 face=quayReflection(base,quayWorld,ripple,grazing);
          outgoingLight=mix(outgoingLight,mix(base,face,.4+.5*grazing),damp*contact);
        }
        #include <opaque_fragment>`);
    };
    return (night,weather='clear',t=0,animated=true)=>{
      exposure.value=.098+1.09*T.MathUtils.smoothstep(night,.13,.91);
      wetness.value.set(weather==='rain'?1:weather==='after'?.86:0,animated&&weather==='rain'?1:0,t);
    };
  }
  return {base,bulb,apply};
}
