import * as T from 'three';
import { transmission } from './StarSurfaceResponse.js';

// One field in metres, independent of each bough's rotation and scale.
// Buds follow the same low-frequency motion as the core of the tree.
const breeze=/* glsl */`
  uniform float windTime,wetLeaf;
  vec3 gardenWind(vec3 p){
    float crest=sin(windTime*1.63+dot(p,vec3(-.472,.293,.227)));
    float echo=sin(2.352*windTime+dot(p,vec3(-.176,-.183,.699)));
    float force=(.036+.045*smoothstep(0.,3.72,p.y))*(1.+.42*wetLeaf);
    return vec3(crest+.33*echo,.236*echo,-.34*crest+.19*echo)*force;
  }
`;

function field(sky,reduced){
  return {
    windTime:reduced?{value:0}:sky.time,
    wetLeaf:sky.rainfall,
    leafNoise:sky.weather,
    gardenSun:sky.sun,
    dusk:sky.night,
    cover:sky.overcast
  };
}

// A closed crown stays in the panorama after its fine shoots disappear.
// Both cylinders and foliage keep the regular campaign lights, shadows,
// fog and sky reflection. Soft wood stays matte underneath the bark.
export function canopy(sky,eco,reduced,wood=false,atlas=null){
  const m=eco?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:wood?.922:.799});
  m.vertexColors=true;
  m.name=wood?'Island · wood':'Island · crowns';
  m.customProgramCacheKey=()=>`island:${wood?'wood':'leaves'}:${+eco}:${+reduced}:${+!!atlas}`;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,field(sky,reduced));
    shader.uniforms.sprigs={value:atlas};
    shader.vertexShader=`
      varying vec3 branch;
      ${wood||reduced?'':breeze}
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      branch=(instanceMatrix*vec4(position,1.)).xyz;
      ${wood||reduced?'':`
        mat3 basis=mat3(instanceMatrix);
        vec3 displacement=gardenWind(branch);
        transformed+=(displacement*basis)/max(vec3(.00001),
          vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
      `}
    `);
    const patina=wood?`
      vec4 grain=texture2D(leafNoise,vec2(dot(branch.xz,vec2(.919,.816)),branch.y*.077));
      float relief=smoothstep(.22,.62,grain.r+.17*grain.g);
      diffuseColor.rgb*=vec3(1.,.959,.936)*(.728+.433*relief-.24*wetLeaf);
    `:`
      vec2 st=branch.xz+branch.y*vec2(.57,.84);
      vec4 shade=texture2D(leafNoise,st*.64);
      float relief=smoothstep(.35,.68,shade.r+.162*(shade.g-.5));
      diffuseColor.rgb*=(.441+.422*relief-.124*wetLeaf);
      ${atlas?`
        // The exterior sprays cast a broken, leafy silhouette even when
        // seen from below. Alternate axes keep the drawing from stretching
        // into a stripe across gently curved surfaces.
        float foliage=step(vColor.r,vColor.g);
        float cherry=(1.-foliage)*step(vColor.g*1.117,vColor.b);
        vec2 tile=vec2(mix(1.-foliage,2.,cherry),1.);
        vec2 first=.864*st+shade.gb*.061;
        vec4 frond=texture2D(sprigs,(tile+fract(first))/vec2(4.,2.));
        ${eco?'':`
          vec2 second=vec2(branch.z*.633-branch.x*.46,branch.y*.727+branch.x*.29);
          vec4 fine=texture2D(sprigs,(tile+fract(second))/vec2(4.,2.));
          frond=mix(frond,fine,.757*step(frond.a*.772,fine.a));
        `}
        float coverLeaf=clamp(frond.a+.32*relief,0.,1.);
        float cut=1.-smoothstep(14.,42.,length(vViewPosition));
        if(coverLeaf<cut*.267)discard;
        diffuseColor.rgb*=.753+.631*frond.a+.339*frond.r;
        diffuseColor.rgb+=vec3(.317,.223,.181)*cherry*frond.b+.064*frond.g;
      `:''}
    `;
    shader.fragmentShader=`
      varying vec3 branch;
      uniform sampler2D leafNoise,sprigs;
      uniform vec3 gardenSun;
      uniform float wetLeaf,dusk,cover;
      ${wood?'':transmission}
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        ${patina}
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=.164*(relief-.5)+.28*wetLeaf;
      `)
      .replace('#include <opaque_fragment>',`
        ${wood?'':`
          vec3 sun=mat3(viewMatrix)*gardenSun;
          vec3 bleed=surfaceScatter(diffuseColor.rgb,normal,normalize(vViewPosition),sun,.439+.236*relief);
          outgoingLight+=bleed*vec3(1.14,1.,.822)*(1.-.84*dusk)*(1.-.68*cover);
        `}
        #include <opaque_fragment>
      `);
  };
  return m;
}

// The same plant drawing as the streets, wrapped around real branch
// cores. All five sheets face fixed directions, including in a mirror.
export function twigSurface(atlas,sky,eco,reduced){
  const material=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...field(sky,reduced),sprigs:{value:atlas}},
    fog:true,side:T.DoubleSide,
    vertexShader:/* glsl */`
      #include <fog_pars_vertex>
      ${breeze}
      uniform vec3 gardenSun;
      uniform float dusk,cover;
      varying vec2 coord;
      varying vec3 dye,accent;
      varying float glint,sheet;
      void main(){
        vec3 base=instanceMatrix[3].xyz;
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 light=mix(vec3(1.,.98,.908),vec3(.39,.479,.744),dusk);
        mat3 basis=mat3(instanceMatrix);
        vec3 n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
        vec3 eye=cameraPosition-p;
        float range=length(eye);
        float edge=abs(dot(eye,n))/max(.01,range);
        float focus=smoothstep(.367,.785,range);
        p=mix(base,p,focus);
        ${reduced?'':`
          p+=gardenWind(p);
          float flutter=sin(3.43*windTime+dot(p,vec3(2.03,-1.23,1.96)));
          p+=n*flutter*uv.y*(.029+.023*wetLeaf);
        `}
        float bright=dot(n,gardenSun);
        float through=clamp(-dot(eye,gardenSun)/max(.01,range),0.,1.);
        float bleed=max(0.,-bright)*(.32+.68*through*through)*(1.-cover)*(1.-dusk);
        float foliage=step(instanceColor.r,instanceColor.g);
        float cherry=(1.-foliage)*step(instanceColor.g*1.117,instanceColor.b);
        float needles=step(1.58,length(instanceMatrix[1].xyz))*foliage*step(base.y,10.);
        float tile=mix(mix(1.,2.,cherry),mix(0.,3.,needles),foliage);
        coord=(vec2(tile,1.)+uv)/vec2(4.,2.);
        light*=.713+.383*abs(bright)+.26*n.y-.19*cover-.131*wetLeaf;
        light*=.936+.134*sin(dot(base,vec3(.418,3.728,-.79)));
        light+=bleed*uv.y*vec3(.689,.443,.211);
        dye=instanceColor*color*light;
        accent=mix(instanceColor,vec3(1.,.577,.723),cherry*.717)*light;
        glint=(.12+.391*wetLeaf)*uv.y*(1.-dusk)*abs(bright);
        sheet=edge;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    vertexColors:true,
    fragmentShader:/* glsl */`
      #include <fog_pars_fragment>
      uniform sampler2D sprigs;
      varying vec2 coord;
      varying vec3 dye,accent;
      varying float glint,sheet;
      void main(){
        vec4 plant=texture2D(sprigs,coord);
        if(plant.a<.36||sheet<.079)discard;
        plant.rgb=min(plant.rgb/plant.a,vec3(1.));
        vec3 c=dye*(plant.r*1.124+.213);
        gl_FragColor=vec4(mix(c,accent,plant.b)+vec3(1.,.789,.318)*plant.g*glint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  material.name='Island · shoots';
  material.map=atlas; // campaignResources owns this shared local canvas
  return material;
}
// Unique static anchors interleaved by tree. Each seed picks a curved
// spiral, a fall speed and a tumbling axis. Reducing the instance count
// keeps the same leaves on every island without rewriting a buffer.
export function windfall(scene,sky,trees,eco,reduced){
  if(reduced||!trees.length)return ()=>{};
  const rounds=eco?3:9;
  const count=trees.length*rounds;
  const anchors=new Float32Array(count*4),dyes=new Uint8Array(count*3);
  const box=new T.Box3(),point=new T.Vector3(),color=new T.Color();
  for(let i=0;i<count;i++){
    const {x,y,z,r,palette}=trees[i%trees.length];
    const row=Math.floor(i/trees.length);
    const mote=row%3!==0;
    anchors.set([x,y,z,mote?-r:r],4*i);
    color.setHex(mote?0xffebb2:palette[(row/3)%palette.length]);
    dyes.set(color.toArray().map(c=>Math.round(c*255)),3*i);
    if(!row){
      const size=r+6.8;
      box.expandByPoint(point.set(x-size,-.35,z-size));
      box.expandByPoint(point.set(x+size,y+.61,z+size));
    }
  }
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.58, -.21,.097,-.116, -.194,.122,.215, 0,.076,.51,
    .235,.082,.135, .215,.032,-.174, 0,-.093,-.012
  ],3));
  geo.setAttribute('seed',new T.InstancedBufferAttribute(anchors,4));
  geo.setAttribute('dye',new T.InstancedBufferAttribute(dyes,3,true));
  geo.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
  geo.instanceCount=count;
  const material=new T.ShaderMaterial({
    uniforms:field(sky,false),side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:/* glsl */`
      ${breeze}
      uniform float dusk;
      uniform vec3 gardenSun;
      attribute vec4 seed;
      attribute vec3 dye;
      varying vec4 pigment;
      mat2 turn(float a){
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
      void main(){
        float id=float(gl_InstanceID)+1.;
        vec4 pick=fract(vec4(.61803,.41421,.73205,.23607)*id+.371);
        bool mote=seed.w<0.;
        float speed=mix(.487,.817,pick.y)*(mote?.47:1.);
        float age=fract(windTime*speed/seed.y+pick.x);
        float a=windTime*(1.12+pick.z)+id*2.39;
        float angle=6.283*pick.w;
        vec2 axis=vec2(cos(angle),sin(angle));
        vec3 p=seed.xyz;
        p.y*=1.-age;
        p.xz+=axis*(.68+.26*pick.y)*abs(seed.w);
        p.xz+=age*vec2(2.94,-1.47)*(mote?1.55:.88);
        vec3 sweep=gardenWind(p);
        p.xz+=sweep.xz*4.2+vec2(cos(a*.64),sin(a*.78))*(.192+.211*age);
        p.y+=.254*sweep.y+.164*sin(a*1.35);
        vec3 v=position;
        mat2 spin=turn(1.47*a);
        mat2 flutter=turn(.831*a+.419*sin(a*1.85));
        vec3 n=vec3(0.,flutter*vec2(1.,0.));
        v.yz=flutter*v.yz;
        v.xz=spin*v.xz;
        n.xz=spin*n.xz;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float distanceToEye=length(eye.xyz);
        float scale=(.847+.422*pick.y)*(mote?.037:.156);
        float fade=smoothstep(.0,.064,age)*(1.-smoothstep(.88,.996,age));
        fade*=smoothstep(1.31,2.624,distanceToEye)*(1.-smoothstep(17.,31.,distanceToEye));
        fade*=1.-smoothstep(.0,.328,wetLeaf);
        float light=mote?1.41:.818+.516*abs(dot(n,gardenSun))+.419*v.z;
        if(mote)eye.xy+=v.xz*scale*vec2(1.63,.88);
        else eye.xyz+=mat3(modelViewMatrix)*v*scale;
        pigment=vec4(dye*light*(1.-.487*dusk),fade*(mote?.683:.928));
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:/* glsl */`
      varying vec4 pigment;
      void main(){
        gl_FragColor=pigment;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const leaves=new T.Mesh(geo,material);
  material.name='Island · pollen';
  leaves.name='Beacon · airborne leaves';
  leaves.visible=false;
  scene.add(leaves);
  return (camera,level=0)=>{
    leaves.visible=level<3&&sky.rainfall.value<.328&&box.distanceToPoint(camera.position)<31;
    if(leaves.visible)geo.instanceCount=trees.length*Math.ceil(rounds/(1+level));
  };
}
