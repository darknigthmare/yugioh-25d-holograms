import * as T from 'three';

// Stationary geometry fills a sparse street-level volume, including light
// sources outside the camera and outside the shadow pass. Keep diffuse
// reflection, sky visibility and emissive light in separate channels. No
// actor, stage position or exposure is baked into the samples.
const spacing=2;
const response=/* glsl */`
  #define PROBE_ALBEDO diffuseColor.rgb
  uniform highp sampler3D skyVolume;
  uniform highp sampler3D lampVolume;
  uniform vec3 probeOffset,probeScale,openSky;
  uniform float neonGain;
  varying vec3 probeWorld;

  void incomingLight(inout vec3 linearRGB,vec3 faceNormal,vec3 albedo) {
    if(neonGain<=.0)return;
    vec3 n=inverseTransformDirection(faceNormal,viewMatrix);
    vec3 uvw=(probeWorld+n*.61-probeOffset)*probeScale;
    if(any(lessThanEqual(uvw,vec3(0.)))||any(greaterThanEqual(uvw,vec3(1.))))return;
    vec3 f=min(uvw,1.-uvw)/probeScale;
    float blend=smoothstep(.0,2.1,min(f.x,min(f.y,f.z)));
    vec4 walls=texture(skyVolume,uvw);
    vec4 lit=texture(lampVolume,uvw);
    float tilt=clamp(.65-.31*n.y,.31,1.);
    float occlusion=walls.a*blend;
    linearRGB*=1.-.113*occlusion*tilt;
    vec3 energy=walls.rgb*openSky*(.44+.38*tilt)+lit.rgb*neonGain;
    linearRGB+=blend*energy*(albedo+min(albedo*.39,vec3(.029)));
  }
`;

function gridTexture(w,h,d,name){
  const map=new T.Data3DTexture(new Uint8Array(w*h*d*4),w,h,d);
  map.name=name;
  map.userData.sharedCampaignResource=true;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.format=T.RGBAFormat;
  return map;
}

export function indirectVolume({ultra=false,coast=false}={}){
  if(!ultra)return null;
  const w=coast?64:160,h=8,d=coast?48:80;
  const total=w*h*d,slice=w*h;
  const origin=new T.Vector3(-w,-4,coast?-64:-96);
  const sky=gridTexture(w,h,d,'Lumière réfléchie · volumes');
  const lamps=gridTexture(w,h,d,'Lampes · volumes');
  const controls={
    skyVolume:{value:sky},lampVolume:{value:lamps},
    probeScale:{value:new T.Vector3(1/(w*spacing),1/(h*spacing),1/(d*spacing))},
    probeOffset:{value:origin},openSky:{value:new T.Vector3(1,1,1)},neonGain:{value:.47}
  };
  const pigment=new T.Color();
  let voxels=new Uint8Array(total*4);
  // Sources and blockers are registered at instancing time, before the
  // culling list is built. A skinned sleeve must never light the street.
  function add(x,y,z,width,height,depth,yaw,colour,lit=false,round=false){
    if(!voxels||!Number.isFinite(width+height+depth+x+y+z)||width<=0||height<=0||depth<=0)return;
    const rx=width*(round?1:.5),rz=depth*(round?1:.5),ry=height*.5;
    const area=4*Math.max(rx*ry,rz*ry,rx*rz);
    if(area<(lit?.014:.48))return;
    const cx=x-origin.x,cy=y-origin.y,cz=z-origin.z;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const ex=Math.abs(c)*rx+Math.abs(s)*rz,ez=Math.abs(s)*rx+Math.abs(c)*rz;
    const low=(p,r)=>Math.max(0,Math.floor((p-r)/spacing));
    const high=(p,r,n)=>Math.min(n,Math.ceil((p+r)/spacing));
    const l=low(cx,ex),r=high(cx,ex,w),a=low(cz,ez),b=high(cz,ez,d);
    const bottom=low(cy,ry),top=high(cy,ry,h);
    if(l>=r||a>=b||bottom>=top)return;
    pigment.set(colour);
    const emit=Math.min(228,37+Math.sqrt(area)*96);
    const density=Math.min(255,60+69*Math.sqrt(area));
    for(let k=a;k<b;k++){
      const dz=(k+.5)*spacing-cz;
      for(let i=l;i<r;i++){
        const dx=(i+.5)*spacing-cx;
        if(Math.abs(c*dx-s*dz)>rx+1.12||Math.abs(s*dx+c*dz)>rz+1.12)continue;
        for(let j=bottom;j<top;j++){
          const start=4*(k*slice+j*w+i);
          if(lit){
            const data=lamps.image.data;
            data[start]=Math.min(255,data[start]+emit*pigment.r);
            data[start+1]=Math.min(255,data[start+1]+emit*pigment.g);
            data[start+2]=Math.min(255,data[start+2]+emit*pigment.b);
            continue;
          }
          // The largest solid wins. Short paving slabs may tint reflected
          // light but should not act as a solid head-height wall.
          const thick=Math.min(density,255*Math.min(1,ry*1.73));
          if(voxels[start+3]>thick)continue;
          voxels[start]=pigment.r*255;
          voxels[start+1]=pigment.g*255;
          voxels[start+2]=pigment.b*255;
          voxels[start+3]=thick;
        }
      }
    }
  }

  function build(){
    if(!voxels)return;
    const indirect=sky.image.data,emission=lamps.image.data;
    const steps=[-4,4,-4*w,4*w,-4*slice,4*slice];
    // Source cells send reflected colour into their six neighbour probes.
    // The alpha channel records enclosure. A second diffusion step moves
    // energy around corners without letting it through solid walls.
    for(let i=0;i<voxels.length;i+=4){
      const cover=voxels[i+3]/255;
      if(!cover)continue;
      indirect[i]=voxels[i]*cover;
      indirect[i+1]=voxels[i+1]*cover;
      indirect[i+2]=voxels[i+2]*cover;
      indirect[i+3]=voxels[i+3];
    }
    const tmp=new Uint8Array(total*4);
    function spread(source,keep){
      tmp.set(source);
      for(let k=1;k<d-1;k++)for(let y=1;y<h-1;y++){
        const begin=(k*slice+y*w)*4;
        for(let i=begin+4;i<begin+(w-1)*4;i+=4){
          let red=0,green=0,blue=0,closed=0;
          for(let j=0;j<6;j++){
            const p=i+steps[j];
            red+=tmp[p];green+=tmp[p+1];blue+=tmp[p+2];closed+=tmp[p+3];
          }
          const transfer=(1.-voxels[i+3]/255)*.14;
          source[i]=Math.min(255,tmp[i]*keep+red*transfer);
          source[i+1]=Math.min(255,tmp[i+1]*keep+green*transfer);
          source[i+2]=Math.min(255,tmp[i+2]*keep+blue*transfer);
          source[i+3]=Math.min(255,tmp[i+3]*keep+closed*transfer);
        }
      }
    }
    for(const light of [indirect,emission]){
      spread(light,.92);
      spread(light,.82);
    }
    voxels=null;
    sky.needsUpdate=lamps.needsUpdate=true;
  }

  function update(night,overcast,enabled=true){
    const fill=(1-.42*overcast)*(1-.81*night);
    const evening=4*night*(1-night);
    controls.openSky.value.set(.407+.29*evening,.409,.473+.167*night).multiplyScalar(fill);
    // The city already projects the lanterns onto the floor at a finer
    // resolution. Avoid counting the full light again inside each cell.
    const energy=coast?.52+.68*night:.24+.29*night;
    controls.neonGain.value=enabled?energy:0;
  }
  function apply(material){
    if(!material||material.skyVolume||!(material.isMeshStandardMaterial||material.isMeshLambertMaterial))return material;
    const prior=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.skyVolume=sky;
    material.lampVolume=lamps;
    material.customProgramCacheKey=()=>key+'-incident-v1';
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      Object.assign(shader.uniforms,controls);
      shader.vertexShader='varying vec3 probeWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 probePosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          probePosition=instanceMatrix*probePosition;
        #endif
        probeWorld=(modelMatrix*probePosition).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=shader.fragmentShader
        .replace('void main() {',response+'\nvoid main() {')
        .replace('#include <opaque_fragment>',`
          incomingLight(outgoingLight,normal,PROBE_ALBEDO);
          #include <opaque_fragment>`);
    };
    material.needsUpdate=true;
    return material;
  }
  return {add,build,apply,update,sky,lamps};
}
