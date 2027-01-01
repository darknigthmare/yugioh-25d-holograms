import * as THREE from 'three';

// Each instance is launched once. Store only its origin, time interval
// and launch parameters. The regular Three shader still handles the
// material, colour space, depth and the selective halo pass.
const rotations = /* glsl */`
  uniform float particleClock;
  attribute vec4 particleSite;
  attribute vec4 particleLaunch;

  vec3 pitchParticle(vec3 p, float a) {
    float c=cos(a), s=sin(a);
    return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z);
  }
  vec3 yawParticle(vec3 p, float a) {
    float c=cos(a), s=sin(a);
    return vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x);
  }
`;

export function bindParticleClock(material, key, uniforms, project) {
  const clock = { value: 0 };
  // Delay the handoff until a real shader can consume the launch buffers.
  // Non-WebGL previews can continue sampling matrices on the CPU.
  let gpu = false;
  material.onBeforeCompile = shader => {
    if (!shader.vertexShader?.includes('#include <project_vertex>')
      || !shader.vertexShader.includes('#include <color_vertex>')) {
      gpu = false;
      return;
    }
    Object.assign(shader.uniforms, uniforms, { particleClock: clock });
    shader.vertexShader = project(shader.vertexShader);
    gpu = true;
  };
  material.customProgramCacheKey = () => 'particle-flight-' + key;
  return progress => {
    clock.value = progress;
    return gpu;
  };
}

export function bindParticleFlight(batch, paths, pack, motion) {
  const site = new THREE.InstancedBufferAttribute(new Float32Array(paths.length * 4), 4);
  const launch = new THREE.InstancedBufferAttribute(new Float32Array(paths.length * 4), 4);
  paths.forEach((path, i) => {
    const { origin } = path;
    site.setXYZW(i, origin.x, origin.y, origin.z, path.launch);
    pack(launch, i, path);
  });
  batch.geometry.setAttribute('particleSite', site);
  batch.geometry.setAttribute('particleLaunch', launch);
  return bindParticleClock(batch.material, batch.name, {}, source => rotations + source
    .replace('#include <color_vertex>', 'vColor = color;')
    .replace('#include <project_vertex>', `
      ${motion}
      vec4 mvPosition = modelViewMatrix * vec4(transformed + particleSite.xyz, 1.);
      gl_Position = projectionMatrix * mvPosition;
    `));
}

export const waterFlight = /* glsl */`
  float life=particleLaunch.w;
  float t=clamp(particleClock-particleSite.w,0.,life);
  vec2 speed=particleLaunch.xy;
  float vertical=particleLaunch.z*(life-2.*t);
  float planar=length(speed);
  // Orient the tapered drop along the tangent of the ballistic arc.
  float stretch=1.+.39*length(vec2(planar,vertical));
  float radius=(.42+.08*float(gl_InstanceID%5))*min(1.,min(t*20.,(life-t)*9.));
  float width=radius*inversesqrt(stretch);
  vec3 drop=position*vec3(width,radius*stretch,width);
  drop=pitchParticle(drop,atan(planar,vertical));
  transformed=yawParticle(drop,atan(speed.x,speed.y));
  transformed+=vec3(speed.x,particleLaunch.z*(life-t),speed.y)*t;
`;

const launch = /* glsl */`
  float t=clamp((particleClock-particleSite.w)/particleLaunch.w,0.,1.);
  float yaw=particleLaunch.x, speed=particleLaunch.y, scale=particleLaunch.z;
  float envelope=min(1.,min(t*9.,(1.-t)*4.));
`;

export const elementalFlight = {
  fire: launch + /* glsl */`
    float a=yaw+.52*t;
    float radius=speed*t*(1.65-t*.8);
    float r=.105*scale*envelope*(1.-.58*t);
    vec3 drop=position*r*vec3(1.,3.3-t,1.);
    transformed=yawParticle(pitchParticle(drop,.85*(1.-t)),a+.46);
    transformed+=vec3(radius*sin(a),t*(1.9*scale+.57*t),radius*cos(a));
    float heat=1.-t;
    vColor*=vec3(1.,heat*heat,.4*heat*heat*heat);
  `,
  ice: launch + /* glsl */`
    vec3 shard=position*(.094*scale*envelope)*vec3(1.,2.95,1.);
    float a=t*speed;
    shard.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*shard.xy;
    shard=pitchParticle(shard,.46+t*(gl_InstanceID%2==1?5.:-6.));
    transformed=yawParticle(shard,yaw);
    transformed+=vec3(sin(yaw)*speed*t,6.*scale*t*(1.-t),cos(yaw)*speed*t);
  `,
  lightning: launch + /* glsl */`
    float bolt=(.92+speed*.74)*(1.-pow(1.-t,5.));
    vec3 fork=position*envelope*vec3(1.38,bolt,1.38);
    fork=yawParticle(fork,yaw+.46*t);
    transformed=yawParticle(pitchParticle(fork,.48+float(gl_InstanceID%5)*.22),yaw);
  `
};

// A soft head with a short, velocity-aligned streak. The point sprite
// always faces the camera, including in the console and top views.
export const sparkFragment = /* glsl */`
  varying vec3 hue;
  varying vec2 direction;
  varying vec2 streak;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    p.y=-p.y;
    vec2 q=vec2(dot(p,direction),dot(p,vec2(-direction.y,direction.x)));
    float k=streak.y;
    float d=dot(p,p);
    float core=exp2(-26.*d);
    float ray=1./(1.+q.y*q.y*mix(68.,470.,k));
    float glow=1./(1.+17.*d);
    float spike=1./(1.+122.*q.x*q.x);
    float alpha=core+.3*glow+(.44+.42*k)*ray+(.32-.3*k)*spike;
    gl_FragColor=vec4(mix(hue,vec3(1.),.66*core),streak.x*alpha*(1.-smoothstep(.07,1.,d)));
    #include <colorspace_fragment>
  }
`;

export const sparkDirection = /* glsl */`
  varying vec3 hue;
  varying vec2 direction;
  varying vec2 streak;
  void pointSpark(vec3 p, vec3 velocity, vec3 colour, float fade, float trail){
    vec3 speed=mat3(modelViewMatrix)*velocity;
    float len=length(speed.xy);
    direction=len>.0001?speed.xy/len:vec2(1.,0.);
    hue=colour;
    streak=vec2(fade,trail);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;

export function addEnergySparks({ group, animated, profile, slots, origin, charging, start }) {
  const shatter=profile.shape==='shatter';
  const n=slots?14:shatter?44:24;
  const count=n*(slots?.length??1);
  const geometry=new THREE.BufferGeometry();
  const sites=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const impulses=new THREE.BufferAttribute(new Float32Array(count*4),4);
  for(let i=0;i<count;i++){
    const slot=Math.floor(i/n);
    const anchor=slots?slots[slot]:origin;
    sites.setXYZ(i,anchor.x,anchor.y,anchor.z);
    const a=2.399963*i;
    const elevation=slots?((i%n)+.5)/n:1-(i+.5)*2/n;
    const speed=Math.sqrt(1-elevation*elevation)*(.8+(i%5)*.12);
    // Both sides of a simultaneous return use the same arrival time.
    const delay=slot && profile.shape!=='mixed-return' ? .12*slot/(slots.length-1) : 0;
    impulses.setXYZW(i,speed*Math.cos(a),elevation*1.4,speed*Math.sin(a),delay);
  }
  geometry.setAttribute('position',sites);
  geometry.setAttribute('impulse',impulses);
  const uniforms={
    tint:{value:new THREE.Color(profile.color)}, hot:{value:new THREE.Color(profile.secondary)},
    phase:{value:0}, exposure:{value:0}, pixels:{value:1}, radius:{value:shatter ? .41 : .336},
    inward:{value:+charging}
  };
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:/* glsl */`
      ${sparkDirection}
      uniform float phase, exposure, pixels, radius, inward;
      uniform vec3 hot,tint;
      attribute vec4 impulse;
      void main(){
        float t=clamp((phase-impulse.w)/(1.-impulse.w),0.,1.);
        float arc=.92*inward*t;
        float c=cos(arc),s=sin(arc);
        vec3 velocity=impulse.xyz;
        velocity.xz=mat2(c,s,-s,c)*velocity.xz;
        vec3 point=position+t*velocity;
        point.y-=.5*t*t;
        velocity.xz+=arc*vec2(-velocity.z,velocity.x);
        velocity.y-=t;
        float f=fract(float(gl_VertexID)*.618034);
        float glow=exposure*smoothstep(.0,.08,t);
        vec3 colour=mix(tint,hot,.45+.54*f);
        pointSpark(point,velocity,colour,glow,mix(.16,.91,f));
        float distanceFactor=projectionMatrix[2].w==0.?1.:max(.05,gl_Position.w);
        gl_PointSize=clamp(radius*pixels*(.65+.65*f)/distanceFactor,2.,35.);
      }
    `,
    fragmentShader:sparkFragment
  });
  material.map=null;
  const sparks=new THREE.Points(geometry,material);
  sparks.name='energy-sparks';
  sparks.frustumCulled=false;
  const viewport=new THREE.Vector4();
  sparks.onBeforeRender=renderer=>{
    uniforms.pixels.value=.5*renderer.getCurrentViewport(viewport).w;
  };
  group.add(sparks);
  animated.push(progress=>{
    const burst=charging?1-progress:Math.max(0,(progress-start)/(1-start));
    uniforms.phase.value=burst;
    material.opacity=.85*(charging?Math.sin(progress*Math.PI):1-burst);
    uniforms.exposure.value=material.opacity;
    sparks.visible=burst>0&&material.opacity>.001;
  });
}
