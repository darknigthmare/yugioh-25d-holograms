import * as T from 'three';

// The display pass already owns the colour and depth of this frame.
// Gather one diffuse bounce from visible neighbours and integrate direct
// light through the key light's shadow map. There is no history texture.
export const transportShader=/* glsl */`
  #include <packing>
  uniform sampler2D zMap,occluders;
  uniform mat4 unproject,shadowFromView;
  uniform vec3 lightAxis;
  uniform vec4 frustum;
  uniform float fogLight,reflectLight;
  vec3 viewPoint(vec2 uv){
    float z=texture2D(zMap,uv).r;
    vec4 pos=unproject*vec4(uv*2.-1.,z*2.-1.,1.);
    return pos.xyz/max(pos.w,.00001);
  }
  // Choose the neighbour on the same side of a depth break.
  vec3 gradientAt(vec3 p,vec2 duv){
    vec3 a=viewPoint(uv0+duv)-p;
    vec3 b=p-viewPoint(uv0-duv);
    return abs(a.z)<abs(b.z)?a:b;
  }
  vec3 bounce(vec3 p){
    if(reflectLight<.01||p.z< -40.)return vec3(0.);
    vec3 tx=gradientAt(p,vec2(2.*step0.x,0.));
    vec3 ty=gradientAt(p,vec2(0.,2.*step0.y));
    vec3 normal=cross(tx,ty);
    normal*=inversesqrt(max(1.e-16,dot(normal,normal)));
    float extent=clamp(-p.z*.33,.78,3.8);
    float radius=min(.247,frustum.w*extent/(-p.z));
    vec2 axis=vec2(.92978,.36812);
    vec3 radiance=vec3(0.);
    for(int i=0;i<12;i++){
      float r=(float(i)+1.)/12.;
      vec2 uv=uv0+axis*vec2(radius/aspect,radius)*r;
      axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
      if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
      vec3 q=viewPoint(uv);
      vec3 gap=q-p;
      float gap2=dot(gap,gap);
      float cosine=dot(normal,gap)*inversesqrt(max(gap2,.000001));
      float weight=max(0.,cosine-.055)*(1.-smoothstep(.0,extent*extent,gap2));
      if(weight<.003)continue;
      // Compare along the projected segment (reciprocal depth is linear).
      vec3 mid=viewPoint(.5*(uv0+uv));
      float expected=2.*p.z*q.z/(p.z+q.z);
      float visible=1.-smoothstep(.032,.21,mid.z-expected);
      vec3 emitter=texture2D(source,uv).rgb;
      radiance+=emitter*emitter*visible*weight;
    }
    vec3 receiver=texture2D(source,uv0).rgb;
    // Keep dark paint dark and prevent one bright sign from clipping
    // adjacent faces. Boost chroma of the reflected colour in deep shade.
    vec3 chroma=max(vec3(0.),mix(vec3(luma(radiance)),radiance,1.31));
    return min(vec3(.33),chroma*.156)*(.43+.83*receiver)*
      (1.-smoothstep(19.,40.,-p.z))*reflectLight;
  }
  float litAir(vec3 p){
    if(fogLight<.001)return 0.;
    float depth=length(p);
    vec3 dir=p/max(.0001,depth);
    float stretch=min(depth,48.);
    vec3 start=shadowFromView[3].xyz;
    vec3 ray=mat3(shadowFromView)*dir*stretch;
    float phase=max(.0,dot(dir,lightAxis));
    float lobe=.18+.79*pow(phase,6.);
    // Interleaved gradient noise. Stable between frames and restricted to
    // the small glow buffer, never applied to the actors' skin or the HUD.
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float integral=0.;
    for(int i=0;i<12;i++){
      float q=(float(i)+noise)/12.;
      vec3 st=start+q*ray;
      if(any(lessThan(st,vec3(0.)))||any(greaterThan(st,vec3(1.))))continue;
      float z=unpackRGBAToDepth(texture2D(occluders,st.xy));
      float light=step(st.z-.0005,z);
      float fade=1.-smoothstep(.41,.5,max(abs(st.x-.5),abs(st.y-.5)));
      integral+=exp(-q*stretch*.028)*light*fade;
    }
    return min(.53,integral*(stretch/12.)*.026*lobe*fogLight);
  }
`;

// Project this frame's pixels back into the previous view. Lateral motion
// and rotation both follow perspective. No ghost frames at cuts or on UI.
export const shutterShader=/* glsl */`
  uniform mat4 pastClip;
  uniform float exposureFraction;
  vec3 shutter(vec3 raw,float dist){
    if(exposureFraction<=0.||dist<1.53)return raw;
    float depth=texture2D(zMap,uv0).r;
    vec4 previous=pastClip*vec4(2.*uv0-1.,depth*2.-1.,1.);
    if(previous.w<=.0)return raw;
    vec2 offset=(previous.xy/previous.w*.5+.5-uv0)*exposureFraction;
    float px=length(offset/step0);
    if(px<.68)return raw;
    offset*=min(1.,11./px)*smoothstep(1.53,4.7,dist);
    vec3 sum=raw;
    float weight=1.;
    for(int i=1;i<=5;i++){
      float q=float(i)/5.;
      vec2 uv=uv0+q*offset;
      if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
      float z=metres(uv);
      float permitted=1.-smoothstep(.037,.137,abs(z-dist)/dist);
      float w=(1.-.54*q)*permitted;
      sum+=texture2D(source,uv).rgb*w;
      weight+=w;
    }
    return sum/weight;
  }
`;

export function frameTransport(){
  const previous=new T.Matrix4(),worldFromClip=new T.Matrix4();
  const origin=new T.Vector3(),rotation=new T.Quaternion();
  let shot=null;
  const uniforms={
    unproject:{value:new T.Matrix4()},shadowFromView:{value:new T.Matrix4()},
    lightAxis:{value:new T.Vector3()},occluders:{value:null},
    fogLight:{value:0},reflectLight:{value:0},
    pastClip:{value:new T.Matrix4()},exposureFraction:{value:0}
  };
  function update(camera,sun,night,cover,settings){
    const {motion,dt,light,bounce}=settings;
    const shadows=light?.castShadow&&light.shadow;
    const map=shadows?.map?.texture;
    uniforms.unproject.value.copy(camera.projectionMatrixInverse);
    uniforms.occluders.value=map||null;
    uniforms.lightAxis.value.copy(sun).transformDirection(camera.matrixWorldInverse);
    uniforms.reflectLight.value=bounce?1:0;
    uniforms.fogLight.value=map?(1-.34*cover)*(1-.56*night):0;
    if(map)uniforms.shadowFromView.value.multiplyMatrices(shadows.matrix,camera.matrixWorld);
    const held=motion&&motion===shot&&dt>0&&dt<.111&&origin.distanceToSquared(camera.position)<2.56&&
      Math.abs(rotation.dot(camera.quaternion))>.991;
    const moving=held&&(origin.distanceToSquared(camera.position)>1e-10||
      Math.abs(rotation.dot(camera.quaternion))<.99999997);
    uniforms.exposureFraction.value=moving?Math.min(.52,.0078/dt):0;
    if(moving){
      worldFromClip.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
      uniforms.pastClip.value.multiplyMatrices(previous,worldFromClip);
    }
    previous.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    origin.copy(camera.position);
    rotation.copy(camera.quaternion);
    shot=dt>0&&dt<.111?motion:null;
  }
  return {uniforms,update,reset(){shot=null;uniforms.exposureFraction.value=0;}};
}
