import * as T from 'three';
import { sprayOrigin } from './StarMarineOrca.js';

const tau=Math.PI*2;
const events=[
  // time, x, z, strength, plume height
  [.588,-3.194,1.913,.623,0],
  [2.089,-3.558,.53,1.073,.724],
  [2.619,-3.424,.539,.685,.453],
  [4.041,4.031,.513,1.215,1.123],
  [4.398,3.396,.513,1.017,.941],
  [4.523,2.426,.575,.731,.739],
  [6.254,1.413,-2.36,.639,0]
];

// Breaking crests travel out over the horizontal surface. Each impact
// also throws a vertical, scalloped sheet which thins as it falls apart.
function crowns(eco){
  const vertices=[],start=[],indices=[],ranges=[];
  const sides=eco?40:78,rows=eco?4:7;
  for(const [t,x,z,strength,height] of events){
    ranges.push([t,indices.length]);
    const base=vertices.length/3,reach=strength*2.997;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      vertices.push(a*reach,b*reach,-1);
      start.push(t,x,z,strength);
    }
    indices.push(base,base+1,base+2,base+2,base+3,base);
    if(!height)continue;
    for(let i=0;i<=rows;i++){
      const u=i/rows;
      for(let j=0;j<sides;j++){
        const a=tau*j/sides;
        const h=height*(.84+.26*Math.sin(7*a+.32)+.19*Math.sin(11*a+.649*t)+.112*Math.sin(24*a-2.321*t));
        const p=vertices.length/3;
        vertices.push(Math.cos(a),Math.sin(a),u);
        start.push(t,x,z,h);
        if(!i)continue;
        const q=p+(j===sides-1?1-sides:1);
        indices.push(p-sides,p,q-sides,p,q,q-sides);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('impulse',new T.Float32BufferAttribute(start,4));
  geo.setIndex(indices);
  geo.userData.ranges=ranges;
  geo.boundingSphere=new T.Sphere(new T.Vector3(),8);
  return geo;
}

const wakeVertex=`
  uniform float t;
  attribute vec4 impulse;
  varying vec2 offset,local;
  varying vec3 arc;
  void main(){
    float dt=t-impulse.x;
    float power=impulse.w;
    float h=position.z;
    vec3 p;
    if(h<0.){
      p=vec3(position.x,.026,position.y);
      if(dt<0.||dt>2.267)p=vec3(0.);
    }else{
      float age=dt-.109*h;
      float radius=.323+1.17*age+.544*h*h;
      float a=atan(position.y,position.x);
      float scallop=.133*sin(7.*a+dt*1.14)+.087*sin(12.*a-dt*.817);
      float lift=sin(clamp(age,0.,.86)*3.653);
      float y=h*power*lift*(1.326-.739*age);
      p=vec3(position.x*radius*(1.+scallop),.011+y,position.y*radius*(1.+scallop));
      if(dt<0.||dt>1.)p=vec3(0.);
    }
    offset=p.xz;
    p.xz+=impulse.yz;
    local=p.xz;
    arc=vec3(h,dt,power);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;

const wakeFragment=`
  uniform float night;
  uniform vec2 inverseRadius;
  varying vec2 offset,local;
  varying vec3 arc;
  float line(float d,float w){
    float aa=.5*fwidth(d)+.005;
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  void main(){
    vec2 uv=local*inverseRadius;
    if(dot(uv,uv)>.98)discard;
    float h=arc.x,age=arc.y,power=arc.z;
    float d=length(offset);
    float white=0.,alpha=0.;
    vec2 p=offset*4.74;
    float swell=sin(3.7*p.x+cos(p.y*4.)-age*3.4);
    float flow=sin(dot(p,vec2(1.7,-.83))+age*2.57);
    float scatter=sin(7.36*p.y+5.*p.x+flow*3.)+cos(6.*p.x+7.*swell);
    float lace=smoothstep(.22,1.47,scatter+.18*swell);
    if(h<0.){
      float radius=power*(.194+age*(1.829-.32*age));
      float ripple=d+.039*swell+.06*flow;
      float gap=ripple-radius;
      float aa=max(.009,.599*fwidth(gap));
      float rim=line(gap,.026)+.51*line(gap-.105,.012);
      float inside=1.-smoothstep(.012,.076+aa,gap);
      float tear=sin(gap*19.+.164*swell);
      float surf=(.2+.49*lace+.18*tear)*inside;
      surf*=1.-smoothstep(.051,.254+age*.483,abs(gap+.062));
      float wash=(1.-smoothstep(.19,.62+age*.7,ripple))*(.588+.379*lace);
      float fade=1.-smoothstep(.15,2.267,age);
      alpha=clamp(.731*rim+surf+wash*fade,0.,1.)*fade;
      white=clamp(.46*rim+.86*lace+.17*tear+.21,0.,1.);
    }else{
      float thin=smoothstep(.11,.853,age);
      float fade=1.-smoothstep(.41,.886,age);
      float band=sin(16.*h+flow*4.+swell*3.);
      float fringe=smoothstep(.72,.993,h);
      alpha=(.562+.263*band+.488*fringe+.152*swell)*fade;
      alpha*=smoothstep(-.23,.23,1.-h*.44+scatter*.427-thin);
      white=clamp(.531+.384*h+.232*band+.17*lace,0.,1.);
    }
    vec3 col=mix(vec3(.073,.607,.737),vec3(1.,1.,1.),white);
    gl_FragColor=vec4(col*(1.-.19*night),alpha);
  }`;

function drops(eco){
  const origins=[],velocities=[],spray=[];
  let seed=7629;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  function particle(t,x,y,z,vx,vy,vz,size,kind,alpha=1){
    const life=kind===1?.481+.41*rand():kind===2?.75+rand()*.519:1.75;
    origins.push(x,y,z,t);
    velocities.push(vx,vy,vz,life);
    spray.push(size,kind,alpha,rand());
  }
  const p=new T.Vector3();
  for(const [start,x,z,strength,height] of events){
    if(height===0){
      // A whale exhales a warm plume of condensation through its blowhole.
      // Let the foot of the plume follow the moving animal as it surfaces.
      const count=eco?65:175;
      for(let i=0;i<count;i++){
        const t=start+rand()*.231,a=rand()*tau,v=.076+.714*rand(),up=2.74+rand()*1.647;
        sprayOrigin(t,'blow',p);
        const mist=i%3===0;
        particle(t,p.x,p.y,p.z,v*Math.cos(a)-.36,up,v*Math.sin(a),
          mist?.323+.153*rand():.026+.045*rand(),mist?1:0,mist?.34:.692);
      }
      continue;
    }
    const count=Math.floor((eco?124:379)*strength);
    for(let i=0;i<count;i++){
      const a=rand()*tau,r=.191+.583*rand(),u=Math.cos(a),v=Math.sin(a);
      const t=start+.061+rand()*.346;
      const speed=(.492+rand()*1.78)*strength;
      const lift=(1.68+rand()*3.971)*Math.sqrt(height);
      const kind=i%8===0?1:i%6===1?2:0;
      const radius=kind===1?.192+.297*rand():.013+.069*rand()**1.67;
      particle(t,x+u*r,kind===2?-.031:.031,z+v*r,speed*u,lift,speed*v,radius,kind,kind===1?.331:.92);
    }
  }
  // Jets peel away from the tips of the fins and fall back under gravity.
  for(const part of ['tail','flipper','back'])for(const side of [-1,1]){
    const count=eco?43:125;
    for(let i=0;i<count;i++){
      const t=(part==='tail'?2.656:2.45)+rand()*.941;
      sprayOrigin(t,part,p,side);
      const back=part==='back';
      const vx=.083+rand()*(back?3.77:2.814);
      const vy=(3.142-t)*4.46+rand()*1.746;
      const vxz=(back?.172:.071);
      particle(t,p.x+(rand()-.5)*.303,p.y,p.z+(rand()-.5)*vxz,vx,vy,(.01+1.589*rand())*side,
        .008+rand()*.021,0,.571+.34*rand());
    }
  }
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geo.setIndex([0,1,2,2,3,0]);
  geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),4));
  geo.setAttribute('speed',new T.InstancedBufferAttribute(new Float32Array(velocities),4));
  geo.setAttribute('spray',new T.InstancedBufferAttribute(new Float32Array(spray),4));
  geo.instanceCount=origins.length/4;
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.84,0),8.56);
  return geo;
}

const mistVertex=`
  uniform float t;
  uniform vec2 inverseRadius;
  attribute vec4 origin,speed,spray;
  varying vec2 local;
  varying vec3 glaze;
  void main(){
    float age=t-origin.w,progress=age/speed.w;
    if(age<0.||progress>1.){
      gl_Position=vec4(-2.,-2.,1.,1.);
      return;
    }
    float kind=spray.y,opacity=spray.z;
    float r=spray.x;
    local=position.xy;
    vec3 p=origin.xyz;
    vec3 v=speed.xyz;
    if(kind==0.){
      p+=v*age;
      p.y-=4.905*age*age;
      v.y-=9.81*age;
      if(p.y<0.)opacity=0.;
    }else if(kind==1.){
      float k=.39*(1.-exp(-3.978*max(0.,age)));
      p+=v*k;
      p.x+=.548*age;
      r*=.361+.988*progress;
      opacity*=1.-smoothstep(.01,.967,progress);
    }else{
      p.xz+=v.xz*age*.57;
      p.y-=v.y*age*.618-2.859*age*age;
      opacity*=1.-smoothstep(-.241,0.,p.y);
    }
    vec2 edge=p.xz*inverseRadius;
    if(opacity<.001||dot(edge,edge)>.957){
      gl_Position=vec4(-2.,-2.,1.,1.);
      return;
    }
    vec4 q=modelViewMatrix*vec4(p,1.);
    vec2 motion=(modelViewMatrix*vec4(v,0.)).xy;
    vec2 along=normalize(motion+vec2(.0001));
    float stretch=kind==0.?1.+.179*length(motion):1.;
    q.xy+=.637*r*(along*(position.y*stretch)+vec2(-along.y,along.x)*position.x);
    glaze=vec3(kind,opacity,spray.w);
    gl_Position=projectionMatrix*q;
  }`;
const mistFragment=`
  uniform float night;
  varying vec2 local;
  varying vec3 glaze;
  void main(){
    float d=length(local);
    float shape=1.-smoothstep(.64,1.,d);
    float alpha=glaze.y*shape;
    if(glaze.x==1.)alpha*=1.-smoothstep(.0,.848,d);
    else if(glaze.x==2.)alpha*=smoothstep(.24,.731,d);
    vec3 c=mix(vec3(.738,.946,1.),vec3(.997),glaze.z);
    gl_FragColor=vec4(c*(1.-night*.227),alpha);
  }`;

export function spray(root,eco,pool){
  const uniforms={t:{value:0},night:{value:0},inverseRadius:{value:new T.Vector2(1/pool.rx,1/pool.rz)}};
  function layer(geometry,vertexShader,fragmentShader,name,order){
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
      transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,toneMapped:false});
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.position.set(pool.x,pool.surface,pool.z);
    mesh.renderOrder=order;
    root.add(mesh);
    return mesh;
  }
  const waves=layer(crowns(eco),wakeVertex,wakeFragment,'Vagues de surface',1);
  const mist=layer(drops(eco),mistVertex,mistFragment,'Souffle et embruns',2);
  const ranges=waves.geometry.userData.ranges;
  return (t,night)=>{
    let start=0,end=waves.geometry.index.count;
    for(let i=0;i<ranges.length;i++){
      const [stamp,offset]=ranges[i];
      if(t<stamp){end=offset;break;}
      if(t-stamp>2.267)start=ranges[i+1]?.[1]??end;
    }
    waves.visible=t!==null&&start<end;
    if(waves.visible)waves.geometry.setDrawRange(start,end-start);
    mist.visible=waves.visible&&t<7.648;
    uniforms.t.value=t??0;
    uniforms.night.value=night;
  };
}
