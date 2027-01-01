import * as T from 'three';
import { lagoon,tank } from '../content/StarAquarium.js';

// Each tank is a closed ellipse. The same edge samples define the waterline,
// the acrylic, the sand floor and the metal coping. The interior needs no
// stencil buffer, extra render target or pass over the rest of the city.
export const tankSegments=(pool,eco)=>pool===tank?(eco?80:144):(eco?44:80);
export const edgePoint=({x,z,rx,rz},a,y,d=0)=>[x+(rx+d)*Math.sin(a),y,z+(rz+d)*Math.cos(a)];
const tau=Math.PI*2;
function shell(eco,part){
  const pos=[],shape=[],index=[];
  for(const pool of [tank,lagoon]){
    const n=tankSegments(pool,eco),{rx,rz,floor,surface}=pool;
    const start=pos.length/3,wall=part==='wall',h=part==='bed'?floor:surface;
    const vertex=(p,u,v)=>{
      pos.push(...p);
      shape.push(u,v,rx,rz);
    };
    if(!wall)vertex([pool.x,h,pool.z],0,0);
    for(let i=0;i<n;i++){
      const a=i*tau/n,u=Math.sin(a),v=Math.cos(a);
      if(wall){
        vertex(edgePoint(pool,a,floor),u,v);
        vertex(edgePoint(pool,a,surface+.014),u,v);
        const j=start+i*2,k=start+((i+1)%n)*2;
        index.push(j,k,j+1,j+1,k,k+1);
      }else{
        vertex(edgePoint(pool,a,h),u,v);
        index.push(start,start+i+1,start+(i+1)%n+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('section',new T.Float32BufferAttribute(shape,4));
  geo.setIndex(index);
  return geo;
}

const vertex=`
  uniform float t;
  attribute vec4 section;
  varying vec4 rim;
  varying vec3 world;
  void main(){
    rim=section;
    world=position;
    #ifdef SURFACE
      world.y+=.009*sin(.72*t+world.x*4.6)*sin(world.z*3.1+t);
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  }
`;
const fluid=`
  uniform float t,night,rain;
  uniform sampler2D noiseMap;
  varying vec4 rim;
  varying vec3 world;
  // Shear the noise coordinates in opposite directions to break up
  // repeating cells. The shallow end and sea bed share the wave crests.
  vec2 waves(vec2 uv){
    vec2 a=texture2D(noiseMap,uv*.083+vec2(.012,-.009)*t).gb;
    vec2 b=texture2D(noiseMap,mat2(.046,.026,-.036,.051)*uv+vec2(-.008,.013)*t).gr;
    return a+.93*b-.965;
  }
  float rays(vec2 uv,vec2 flow){
    vec2 k=uv*3.65+flow.xy*1.72;
    vec2 a=sin(k*.91+vec2(1.37,.94)*t)+.56*sin(k.yx*1.27-t*.695);
    float v=abs(.69*a.x+.65*a.y+sin(dot(k,vec2(.613,-.98))+.84*t));
    return (1.-smoothstep(.0,.148+min(.3,fwidth(v)),v))*.82+.18*exp(-v*2.7);
  }
  vec3 horizon(vec3 eye,float h){
    float above=smoothstep(-.1,.78,eye.y);
    vec3 sky=mix(vec3(.78,.942,1.),vec3(.225,.576,.88),above);
    vec3 towers=mix(vec3(.082,.211,.372),vec3(.308,.513,.686),h);
    vec3 reflected=mix(towers,sky,smoothstep(.03,.41,eye.y));
    return mix(reflected,reflected*vec3(.136,.274,.388),night);
  }
`;
const bed=`${fluid}
  void main(){
    vec2 uv=world.xz;
    float edge=length(rim.xy);
    float shallow=1.-step(5.,rim.z);
    vec2 flow=waves(uv);
    float caustic=rays(uv,flow);
    vec4 pebbles=texture2D(noiseMap,uv*.39);
    float ring=smoothstep(.29,.98,edge);
    vec3 sand=mix(vec3(.061,.32,.475),vec3(.199,.676,.718),ring);
    sand=mix(sand,vec3(.784,.812,.634),shallow*.86);
    sand*=.743+.387*pebbles.g+.233*pebbles.a;
    sand*=1.-.52*smoothstep(.93,.99,edge);
    sand+=vec3(.23,.52,.52)*caustic*(.57+flow.y*.88);
    gl_FragColor=vec4(sand*(1.-.32*night),1.);
  }
`;
const rear=`${fluid}
  void main(){
    float shallow=1.-step(5.,rim.z);
    float h=world.y/mix(${tank.surface},${lagoon.surface},shallow);
    vec2 uv=vec2((world.x-world.z)*.58,world.y);
    vec2 flow=waves(uv);
    vec2 ray=vec2(.052*uv.x+.041*h+.002*t,.04*world.y+.013*t);
    float shaft=texture2D(noiseMap,ray).b;
    float foam=rays(uv,flow)*smoothstep(.62,1.,h);
    vec3 deep=mix(vec3(.014,.136,.309),vec3(.003,.328,.429),shallow);
    vec3 blue=mix(deep,vec3(.038,.661,.736),pow(h,1.31));
    vec3 c=blue+vec3(.273,.48,.481)*(shaft*shaft*(.19+.904*h)+foam*.38);
    c+=vec3(.25,.36,.33)*smoothstep(.95,1.,h);
    gl_FragColor=vec4(c*(1.-.167*night),1.);
  }
`;
const surface=`${fluid}
  void main(){
    vec3 v=normalize(cameraPosition-world);
    vec2 uv=world.xz;
    vec2 flow=waves(uv);
    vec2 ripple=vec2(sin(uv.x*9.1+t*1.47),cos(uv.y*8.15-t*1.51));
    vec2 tilt=flow*.271+ripple*.021;
    #ifndef ECO
      tilt+=waves(uv*2.713)*(.078+.11*rain);
    #endif
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 r=reflect(-v,n);
    float f=1.-clamp(abs(dot(n,v)),0.,1.);
    float fresnel=f*f*f;
    float edge=smoothstep(.951,.996,length(rim.xy));
    float foam=rays(uv,flow);
    float glint=pow(max(0.,dot(r,normalize(vec3(.46,.656,-.71)))),113.);
    float shine=pow(max(0.,dot(r,normalize(vec3(-.31,.61,.963)))),67.);
    float h=clamp(.5+.5*flow.x,0.,1.);
    vec3 pool=mix(vec3(.036,.636,.677),vec3(.256,.833,.833),h);
    pool*=1.-night*vec3(.791,.537,.387);
    vec3 c=mix(pool,horizon(r,h),.17+.76*fresnel);
    c+=vec3(.259,.448,.443)*foam*(edge+.29);
    c+=glint*(1.-.91*night)+vec3(.46,.736,.953)*shine*(.36+night);
    float alpha=.198+.56*fresnel+.22*edge+.41*glint+.33*shine;
    if(v.y<0.){
      // Total internal reflection on the underside of the open water.
      float window=smoothstep(.53,.73,-v.y);
      c=mix(pool*.75+foam*.17,c+.155,window);
      alpha=1.;
    }
    gl_FragColor=vec4(c,min(.957,alpha));
  }
`;
const front=`${fluid}
  void main(){
    vec3 v=normalize(cameraPosition-world);
    vec2 normal=normalize(rim.xy/rim.zw);
    vec3 n=vec3(normal.x,0.,normal.y);
    vec3 r=reflect(-v,n);
    float facing=clamp(dot(n,v),0.,1.);
    float f=1.-facing;
    float shallow=1.-step(5.,rim.z);
    float h=world.y/mix(${tank.surface},${lagoon.surface},shallow);
    vec2 uv=vec2((world.x-world.z)*.72,world.y);
    vec2 flow=waves(uv);
    float edge=1.-smoothstep(0.,.17,min(h,1.-h));
    float caustic=rays(uv,flow);
    vec3 glass=vec3(.099,.693,.781);
    // Reflected sun strips and the ribs of the covered stands. Keep the
    // normal almost clear when looking straight through at the animals.
    float arc=atan(r.x,r.z+.00001)*2.864789+h*.24;
    float pane=abs(fract(arc)-.5);
    float rib=1.-smoothstep(.014,.021+fwidth(pane),pane);
    float light=smoothstep(-.23,.23,r.y+.01*flow.x);
    float streak=(.19+.61*light)*rib;
    vec3 sky=horizon(r,.87);
    float alpha=.078+.293*f*f+.104*edge+.13*streak+.076*caustic*edge;
    vec3 c=mix(glass,sky,.33+.38*f)+.257*caustic+.36*streak;
    c+=vec3(.26,.64,.78)*edge*.42;
    #ifndef ECO
      vec4 mist=texture2D(noiseMap,uv*.173);
      alpha+=smoothstep(.611,.845,mist.b)*(.036+.216*edge+.114*rain);
      c+=mist.a*.128;
    #endif
    gl_FragColor=vec4(c,alpha);
  }
`;

export function pools(group,eco,noise){
  const uniforms={t:{value:0},night:{value:0},rain:{value:0},noiseMap:{value:noise}};
  const wall=shell(eco,'wall');
  function layer(name,geo,shader,order,side=T.FrontSide){
    const material=new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:shader,uniforms,side,defines:{ECO:eco,SURFACE:shader===surface},
      transparent:shader===front||shader===surface,depthWrite:shader===bed||shader===rear,
      forceSinglePass:true,toneMapped:false
    });
    const mesh=new T.Mesh(geo,material);
    mesh.name='Aquarium · '+name;
    mesh.renderOrder=order;
    group.add(mesh);
  }
  // Draw the far side first. A fish, a ripple and its spray can all sit
  // behind the near acrylic without punching a hole in the water surface.
  layer('Sable',shell(eco,'bed'),bed,0);
  layer('Profondeurs',wall,rear,-4,T.BackSide);
  layer('Surface',shell(eco,'surface'),surface,0,T.DoubleSide);
  layer('Vitre',wall,front,4);
  return (time,night,weather)=>{
    uniforms.t.value=time;
    uniforms.night.value=night;
    uniforms.rain.value=weather?.rain??(weather==='rain'?1:0);
  };
}
