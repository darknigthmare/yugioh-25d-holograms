import { InstancedBufferAttribute, Vector3, Vector4 } from 'three';
import { bindParticleClock } from './HologramParticles.js';

// A layer carries one site per public destination, even when sixteen
// pieces travel to it. Keep Three's instance colours for the two piles.
// Smaller decorative rings and tubes use the ordinary object matrices.
const groups = {
  fragments: 0, revival: 1, arrival: 2, release: 3, recover: 4, soul: 5, banish: 6,
  falling: 7, sweep: 8, fire: 9, debris: 10, mirror: 11, rise: 12
};

const header = /* glsl */`
  uniform float particleClock;
  uniform vec4 swarm;
  uniform vec3 secondOrigin;
  attribute vec4 swarmSite;

  // THREE.Euler(..., 'XYZ') acts on local vertices in Z, Y, X order.
  vec3 swarmRotation(vec3 v, vec3 a) {
    vec3 c=cos(a), s=sin(a);
    v.xy=mat2(c.z,s.z,-s.z,c.z)*v.xy;
    v.xz=mat2(c.y,-s.y,s.y,c.y)*v.xz;
    v.yz=mat2(c.x,s.x,-s.x,c.x)*v.yz;
    return v;
  }
  float fraction(float v) { return clamp(v,0.,1.); }
  float arch(float t) { return max(0.,sin(3.14159265*t)); }
`;

const project = /* glsl */`
  const float tau=6.28318530718;
  float path=swarm.x, variant=swarm.y;
  int perSite=int(swarm.z);
  float i=float(gl_InstanceID/perSite), k=float(gl_InstanceID%perSite);
  float turn=i*2.399963;
  float a=turn+k*tau/swarm.z;
  float t=fraction((particleClock-swarmSite.w)/(1.-swarmSite.w));
  vec3 p=swarmSite.xyz, r=vec3(0.), s=vec3(1.);
  if(path==${groups.fragments}.) {
    // Debris settles above its own zone, with one damped bounce.
    float h=1.-(k+.5)/9.;
    float radius=sqrt(max(0.,1.-h*h))*smoothstep(.08,.8,t)*(1.1+mod(k,3.)*.18);
    float flight=max(0.,(t-.08)/.92);
    float altitude=.42+flight*(3.25+1.6*h-5.65*flight);
    float bounce=.11*arch(fraction(-altitude/.72));
    p.xz+=radius*vec2(cos(k*2.399963),sin(k*2.399963));
    p.y+=max(.085,altitude)+bounce;
    r=vec3(k*.7+t*2.,k*.3,t*3.);
    s=vec3(.35,1.3,.6)*(1.-t*.7);
  } else if(path==${groups.revival}.) {
    // Opposite winding for the second simultaneous source.
    bool mixed=variant>0., second=mixed&&i>=swarm.w;
    float u=fraction((t-floor(k*.5)*(mixed?.017:.018))/.56);
    float angle=u*tau*(second?-1.:1.)+turn+mod(k,2.)*3.14159265;
    float arc=arch(u);
    p*=u;
    if(second)p+=secondOrigin*(1.-u);
    p.xz+=.38*arc*vec2(sin(angle),cos(angle));
    p.y+=.14+arc*(mixed?(second?3.6:2.4):2.65+.22*mod(i,3.));
    r=vec3(angle,a,t*5.);
    s*=arc*((mixed?1.4:1.36)-.05*k);
  } else if(path==${groups.arrival}.) {
    float u=fraction(t*1.65-k*.023), arc=arch(u);
    p*=u;
    p.y+=.14+arc*variant;
    p.x+=.13*sin(a+u*tau)*arc;
    r=vec3(a,u*tau,a+t*5.);
    s*=arc*(1.45-k*.055);
  } else if(path==${groups.release}.) {
    float u=fraction((t-.05*mod(k,4.))/.83), arc=arch(u);
    float spin=a+(variant<0.?-1.:1.)*tau*u;
    float radius=.14+(variant==2.?1.-u:variant==1.?u:arc)*1.12;
    p.xz+=vec2(cos(spin),sin(spin))*radius;
    p.y+=.16+(variant==2.?1.-u*u:variant==1.?u:arc)*(1.66+.23*mod(k,4.));
    r.y=spin;
    s=vec3(1.,2.7,1.)*arc;
  } else if(path==${groups.recover}.) {
    float u=fraction((t-.06*mod(k,4.))/.82);
    float angle=a+u*(variant>0.?1.57:3.88);
    p.xz+=vec2(cos(angle),sin(angle))*((1.-u)*.93+.24);
    p.y+=.15+u*u*2.39;
    r.y=angle;
    s=vec3(1.,variant>0.?2.16:3.54,1.)*arch(u);
  } else if(path==${groups.soul}.) {
    float u=fraction(t*1.32-.023*k), arc=arch(u);
    bool burst=variant>0.;
    float angle=a+(burst?0.:tau*u);
    p.xz+=vec2(cos(angle),sin(angle))*(burst?2.15*u:1.27*(1.-u));
    p.y+=.15+(burst?(1.45+.32*mod(k,4.))*arc:3.04*u);
    r=vec3(.38,angle,burst?1.24*u:.23);
    s=vec3(.73,burst?2.15:2.98,.73)*arc;
  } else if(path==${groups.banish}.) {
    float u=fraction(t*1.36-k*.036);
    float angle=a+(variant>0.?0.:tau*u);
    p.xz+=vec2(cos(angle),sin(angle))*(1.31*(1.-u*u));
    p.y+=.14+1.97*(1.-u);
    r=vec3(.63,angle,.39);
    s=vec3(.8,2.34,.8)*arch(u);
  } else if(path==${groups.falling}.) {
    float u=fraction((t-.022*k)/.54), h=4.*(1.-u*u);
    p+=vec3(.57*cos(a)+variant*h*.46,h+.42,.57*sin(a));
    r.z=3.14159265-variant*.43;
    s*=1.-fraction((t-.63)/.32);
  } else if(path==${groups.sweep}.) {
    float angle=a+tau*t, arc=arch(t);
    p.xz+=vec2(cos(angle),sin(angle))*((variant>0.?1.-t:t)*1.32);
    p.y+=arc*(1.+k*.22);
    r=vec3(a,t*tau,.36);
    s=vec3(.85,variant>0.?2.45:.88,.79)*arc;
  } else if(path==${groups.fire}.) {
    float u=fraction((t-.014*k)/.85), arc=arch(u);
    float angle=a+tau*u*(variant>0.&&mod(k,2.)>0.?-1.:1.);
    p.xz+=vec2(cos(angle),sin(angle))*(.2+.82*arc);
    p.y+=2.6*u;
    r=vec3(.36,angle,.17);
    s=vec3(.6,2.4,.7)*arc;
  } else if(path==${groups.debris}.) {
    float angle=a+t*tau*2.;
    p.xz+=vec2(cos(angle),sin(angle))*(.27+t*(.55+k*.06));
    p.y+=(1.7+k*.15)*t;
    r=vec3(angle,a,t*4.);
    s*=arch(t);
  } else if(path==${groups.mirror}.) {
    float u=fraction((t-.4)/.6), arc=arch(u);
    p+=vec3(cos(a)*u,1.3*arc,sin(a)*u);
    r=vec3(u*tau,a,.55);
    s=vec3(1.,2.4,1.)*arc;
  } else if(path==${groups.rise}.) {
    float u=fraction((t-.45)/.55);
    float h=arch(u)*(mod(k,2.)>0.?2.8:1.65);
    p+=vec3(.57*cos(a),.12+h*.5+u*u,.57*sin(a));
    s.y=h;
  }
  vec4 mvPosition=modelViewMatrix*vec4(swarmRotation(transformed*s,r)+p,1.);
  gl_Position=projectionMatrix*mvPosition;
`;

export function bindSwarm(batch, origins, delays, group, variant = 0, split = 0, secondOrigin = new Vector3()) {
  const count = batch.count / origins.length;
  const sites = new InstancedBufferAttribute(new Float32Array(origins.length * 4), 4, false, count);
  origins.forEach(({x, y, z}, i) => sites.setXYZW(i, x, y, z, delays[i]));
  batch.geometry.setAttribute('swarmSite', sites);
  const palette = batch.material;
  const material = batch.material = palette.clone();
  const simulate = bindParticleClock(material, 'swarm-v1', {
    swarm: { value: new Vector4(groups[group], +variant, count, split) },
    secondOrigin: { value: secondOrigin }
  }, source => header + source.replace('#include <project_vertex>', project));
  return progress => {
    material.opacity = palette.opacity;
    return simulate(progress);
  };
}
