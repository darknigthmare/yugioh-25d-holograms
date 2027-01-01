import * as T from 'three';
import { support } from '../content/StarPace.js';
import { sheltered } from './StarRain.js';
import { reflectionShader,reflectionUniforms } from './BayReflection.js';

// Four contacts cover a full ripple even at a sprint. Both the paving and
// the ballistic spray use the same positions and timestamps in world space.
const capacity=4,beads=15,lastRipple=.728;
const declarations=/* glsl */`
  uniform vec4 stepStamps[${capacity}];
  uniform int wetContacts;
`;

const rainMotion=/* glsl */`
  vec2 pavementFilm(vec2 world,float eyeDist,inout vec3 linearRGB,out float strength){
    vec4 n=texture2D(streetNoise,world*.043);
    float puddle=smoothstep(.35,.68,n.r*.57+n.g*.43);
    strength=(.48+.52*puddle)*wetPaving.x;
    vec2 ripple=(n.gb-.5)*.11;
    if(eyeDist>=14.)return ripple;
    if(wetPaving.y>0.){
      // Concentric impacts anchored to the ground, independent of resolution.
      vec2 cell=world*1.25;
      vec3 seed=texture2D(streetNoise,(floor(cell)+.5)/256.).bga;
      vec2 local=fract(cell)-.5-(seed.xy-.5)*.49;
      float phase=fract(seed.z+wetPaving.z*(.6+.98*seed.x));
      float ring=abs(length(local)-phase*(.22+.076*seed.y));
      float area=(1.-smoothstep(.0,.033,ring))*(1.-phase)*(1.-smoothstep(5.,14.,eyeDist))*wetPaving.y;
      ripple+=local*area*.74;
      linearRGB+=vec3(.11,.17,.22)*area;
    }
    #ifdef FOOTFALLS
      for(int i=0;i<${capacity};i++){
        if(i>=wetContacts)break;
        vec4 stamp=stepStamps[i];
        float age=(wetPaving.z-stamp.z)/${lastRipple};
        if(age<0.||age>=1.)continue;
        vec2 delta=world-stamp.xy;
        if(dot(delta,delta)>.89)continue;
        float dst=length(delta);
        float offset=dst-.055-age*(.44+.33*stamp.w);
        float width=.022+.027*age;
        float crest=1.-smoothstep(.0,width,abs(offset));
        float second=1.-smoothstep(.0,width,abs(offset+.092));
        float wave=(1.-age)*stamp.w*(1.-smoothstep(5.,13.,eyeDist));
        ripple+=delta*(crest-.54*second)*wave*.38/max(.022,dst);
        linearRGB+=vec3(.21,.32,.41)*(crest+.47*second)*wave;
      }
    #endif
    return ripple;
  }
`;

// Reuse the terrain's procedural noise. There is no separate map for rain.
export function rainFilm(shader,spray){
  if(!spray)return rainMotion;
  Object.assign(shader.uniforms,spray.contacts);
  return '#define FOOTFALLS\n'+declarations+rainMotion;
}

export function wetFootsteps(scene,{eco=false,reduced=false,coast=false}={}){
  if(eco||reduced)return null;
  const list=Array.from({length:capacity},()=>new T.Vector4(0,0,-1,0));
  const contacts={stepStamps:{value:list},wetContacts:{value:0}};
  const uniforms={...contacts,seconds:{value:0},night:{value:0}};
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:declarations+/* glsl */`
      uniform float seconds;
      varying vec2 uvBead;
      varying float glint;
      void main(){
        int slot=gl_InstanceID/${beads};
        vec4 stamp=stepStamps[slot];
        float age=seconds-stamp.z;
        float bead=float(gl_InstanceID);
        float h=fract(.754878*bead+.29+stamp.x*3.23);
        float a=2.399963*bead+stamp.y*5.1701;
        float t=age+.013-.042*h;
        float speed=(.59+1.48*h)*(.58+.42*stamp.w);
        float y=t*(speed-4.905*t);
        if(t<=0.||y<0.){
          gl_Position=vec4(0.,0.,2.,1.);
          return;
        }
        vec2 xz=stamp.xy+vec2(cos(a),sin(a))*(.063+t*(.92+.84*fract(bead*.4142))*stamp.w);
        vec4 eye=viewMatrix*vec4(xz.x,y+.032,xz.y,1.);
        glint=stamp.w*(.51+.39*h)*smoothstep(.0,.043,y);
        uvBead=position.xy;
        float elongation=1.36+.84*abs(speed-9.81*t);
        eye.xy+=uvBead*vec2(1.,elongation)*(.0055+.005*h);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:/* glsl */`
      uniform float night;
      varying float glint;
      varying vec2 uvBead;
      void main(){
        float bead=dot(uvBead,uvBead);
        float a=glint*(1.-smoothstep(.095,1.,bead));
        gl_FragColor=vec4(mix(vec3(.82,.942,1.),vec3(.49,.799,1.),night)*(.77+.23*glint),a);
      }`
  });
  const drops=new T.Mesh(geometry,material);
  drops.name='Pas dans les flaques';
  drops.frustumCulled=false;
  drops.visible=false;
  drops.renderOrder=64;
  scene.add(drops);
  const foot=new T.Vector3();
  function draw(t,night,wet,landed,hero,walk,level=0){
    drops.visible=false;
    const count=contacts.wetContacts;
    if(wet<=.04||level>1||!hero){
      count.value=0;
      return;
    }
    if(landed){
      const half=Math.floor((walk.phase+support(walk.step))/Math.PI);
      const ankle=hero.ankles[half%2===0?1:0];
      // The ankle is already posed. Walk the parent chain only on contact.
      ankle.localToWorld(foot.set(0,-.091,-.042));
      if(coast||!sheltered(foot)){
        const oldest=list.pop();
        oldest.set(foot.x,foot.z,t,wet*(.49+.51*T.MathUtils.smoothstep(walk.step,.77,2.1)));
        list.unshift(oldest);
        count.value=Math.min(capacity,count.value+1);
      }
    }
    while(count.value&&(t-list[count.value-1].z>=lastRipple||list[count.value-1].z>t))count.value--;
    if(!count.value)return;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
    const flying=t-list[0].z<.47?(count.value>1&&t-list[1].z<.47?2:1):0;
    geometry.instanceCount=flying*beads;
    drops.visible=flying>0;
  }
  return {drops,contacts,draw};
}

// The three terraces share one reflection camera. When the player crosses
// the channel the same render target goes back to mirroring the sea.
export function wetTerrace(scene,eco,spray){
  const terraces=new T.Group();
  terraces.name='Dalles sur les trois îles';
  scene.add(terraces);
  const uniforms=reflectionUniforms();
  const wetPaving={value:new T.Vector3()};
  function add(mesh,noise){
    terraces.add(mesh);
    if(eco)return;
    const m=mesh.material;
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-wet-paving-'+Number(!!spray);
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms,{streetNoise:noise,wetPaving});
      shader.vertexShader='varying vec3 terracePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        terracePoint=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=`
        varying vec3 terracePoint;
        uniform sampler2D streetNoise;
        uniform vec3 wetPaving;
        ${reflectionShader}
        ${rainFilm(shader,spray)}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(wetPaving.x>.001){
          vec3 toEye=cameraPosition-terracePoint;
          float span=max(.001,length(toEye));
          float grazing=1.-abs(toEye.y)/span;
          float amount;
          vec2 ripple=pavementFilm(terracePoint.xz,span,outgoingLight,amount);
          vec3 reflection=quayReflection(outgoingLight,terracePoint,ripple,grazing);
          outgoingLight=mix(outgoingLight,reflection,amount*(.24+.52*grazing));
        }
        #include <opaque_fragment>`);
    };
  }
  function update(t,wet,rain){
    wetPaving.value.set(wet,rain,t);
  }
  return {uniforms,mesh:terraces,height:0,add,update};
}
