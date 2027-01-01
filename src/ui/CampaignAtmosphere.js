import * as T from 'three';

// Periodic value noise plus cellular erosion, evaluated once per quality.
// Only the byte arrays survive a scene change. Each renderer owns its
// sampler so that two open views can release their contexts independently.
const fields=new Map();
const smooth=x=>x*x*(3-2*x);
const lerp=(a,b,u)=>a+u*(b-a);
function volume(size){
  if(fields.has(size))return fields.get(size);
  const bytes=new Uint8Array(size**3);
  let seed=3395;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function octave(n){
    const src=Float32Array.from({length:n*n*n},rand);
    // Interpolate across the seams as well as inside the tile.
    const corner=(x,y,z)=>src[(x%n)+n*((y%n)+n*(z%n))];
    function plane(i,j,k,u,v){
      return lerp(lerp(corner(i,j,k),corner(i+1,j,k),u),
        lerp(corner(i,j+1,k),corner(i+1,j+1,k),u),v);
    }
    return (x,y,z)=>{
      const i=Math.floor(x*=n),j=Math.floor(y*=n),k=Math.floor(z*=n);
      const u=smooth(x-i),v=smooth(y-j);
      return lerp(plane(i,j,k,u,v),plane(i,j,k+1,u,v),smooth(z-k));
    };
  }
  const bank=octave(4),puffs=octave(8),wisps=octave(16);
  const n=11;
  const cells=Float32Array.from({length:n**3*3},()=>.18+.64*rand());
  function erosion(x,y,z){
    const i=Math.floor(x*=n),j=Math.floor(y*=n),k=Math.floor(z*=n);
    let r2=1;
    for(let dz=k-1;dz<=k+1;dz++)for(let dy=j-1;dy<=j+1;dy++){
      const vertical=Math.max(0,Math.abs(z-dz-.5)-.32);
      const lateral=Math.max(0,Math.abs(y-dy-.5)-.32);
      if(vertical*vertical+lateral*lateral>=r2)continue;
      const row=n*((dy+n)%n+n*((dz+n)%n));
      for(let dx=i-1;dx<=i+1;dx++){
        const s=3*(row+(dx+n)%n);
        const a=x-dx-cells[s],b=y-dy-cells[s+1],c=z-dz-cells[s+2];
        r2=Math.min(r2,a*a+b*b+c*c);
      }
    }
    return 1-Math.sqrt(r2);
  }
  let index=0;
  for(let k=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/size,y=(j+.5)/size,z=(k+.5)/size;
    const value=.51*bank(x,y,z)+.21*puffs(x,y,z)+.10*wisps(x,y,z)+.18*erosion(x,y,z);
    bytes[index++]=Math.round(255*value);
  }
  fields.set(size,bytes);
  return bytes;
}

export function cloudVolume(ultra){
  const n=ultra?48:32;
  const map=new T.Data3DTexture(volume(n),n,n,n);
  map.name='Cumulus du détroit';
  map.format=T.RedFormat;
  map.type=T.UnsignedByteType;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping;
  map.userData.sharedCampaignResource=true;
  map.needsUpdate=true;
  return map;
}

export function cloudLayer(material,{eco=false,ultra=false}={}){
  if(eco)return null;
  const map=cloudVolume(ultra);
  const count=ultra?12:6;
  const steps={value:count};
  material.defines.CLOUD_VOLUME=count;
  material.uniforms.cloudField={value:map};
  material.uniforms.cloudSteps=steps;
  // Also fires when the resource manager invalidates a lost context.
  material.addEventListener('dispose',()=>map.dispose());
  material.needsUpdate=true;
  return (pressure=0,active=true)=>{
    steps.value=!active||pressure>=2?0:pressure?4:count;
  };
}

export const atmosphericLight=/* glsl */`
  // Single scattering through an exponential air column. Kasten's
  // air-mass approximation stays finite on a grazing view ray.
  vec3 airColumn(vec3 d,vec3 sunDir,float darkness,float storm){
    float h=max(.0,d.y),mu=clamp(dot(d,sunDir),-1.,1.);
    float mass=1./(h+.025*exp(-9.*h));
    float haze=.038+.098*storm;
    vec3 beta=vec3(.069,.145,.301);
    vec3 od=beta+vec3(haze);
    vec3 transmittance=exp(-od*mass);
    float rayleigh=.75*(1.+mu*mu);
    float mie=.4224/pow(max(.0784,1.5184-1.44*mu),1.5);
    vec3 inscatter=(beta*rayleigh+haze*mie)/od;
    vec3 incident=exp(-od*.48/max(.091,sunDir.y));
    return (1.-transmittance)*incident*inscatter*mix(1.42,.09,darkness);
  }
  #ifdef CLOUD_VOLUME
    uniform highp sampler3D cloudField;
    uniform int cloudSteps;

    float cloudDensity(vec3 p,float h,float threshold){
      float shell=smoothstep(.0,.13,h)*(1.-smoothstep(.44,1.,h));
      float shape=texture(cloudField,p).r-(1.-shell)*.29;
      #if CLOUD_VOLUME > 6
        if(shape>threshold-.12&&shape<threshold+.23){
          float billow=texture(cloudField,p.zxy*3.89+vec3(.3,0.,.61)).r-.49;
          float erosion=texture(cloudField,p.yxz*8.01).r-.49;
          shape+=.235*billow+.115*erosion;
        }
      #endif
      return smoothstep(threshold,threshold+.102,shape)*shell;
    }
    // March through a 142 m slab in world coordinates. RGB is integrated
    // radiance, A is opacity. The caller chooses its linear light palette.
    vec4 cloudBank(vec3 d,vec3 sunDir,float t,float darkness,float storm,vec3 light,vec3 shade){
      if(cloudSteps==0||d.y<.067)return vec4(0.);
      const float baseHeight=302.,thickness=142.;
      const vec3 scale=vec3(.00091,.00214,.00111);
      float delta=1./float(cloudSteps);
      float stepLength=thickness*delta/d.y;
      vec3 drift=vec3(t*.00124,.081,-t*.00042);
      vec3 start=(cameraPosition+d*((baseHeight-cameraPosition.y)/d.y))*scale+drift;
      vec3 path=d*scale*stepLength,probe=sunDir*scale;
      float mu=clamp(dot(d,sunDir),-1.,1.);
      float forward=(.021-.012*darkness)/pow(max(.09,1.49-1.4*mu),1.5);
      float threshold=.537-.119*storm;
      vec3 scattered=vec3(0.);
      float visibility=1.;
      for(int i=0;i<CLOUD_VOLUME;i++){
        if(i>=cloudSteps||visibility<.014)break;
        float u=float(i)+.5,h=u*delta;
        vec3 p=start+u*path;
        float density=cloudDensity(p,h,threshold);
        if(density<.003)continue;
        float shadow=cloudDensity(p+probe*47.,h+sunDir.y*47./thickness,threshold);
        #if CLOUD_VOLUME > 6
          shadow+=.43*cloudDensity(p+probe*106.,h+sunDir.y*106./thickness,threshold);
        #endif
        float clear=exp(-1.85*shadow);
        float absorption=1.-exp(-density*stepLength*.029);
        vec3 direct=mix(shade,light,clamp(.24*h+.83*clear,0.,1.));
        vec3 rim=light*(.085+clear)*forward*(1.-storm*.83);
        scattered+=(direct+rim)*visibility*absorption;
        visibility*=1.-absorption;
      }
      return vec4(scattered,1.-visibility)*smoothstep(.067,.27,d.y);
    }
  #endif
`;
