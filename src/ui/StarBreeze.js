import * as T from 'three';

// Register the shared uniforms before building the districts. A streamed
// garden gets the current sun and weather immediately, even after eviction.
// Weak keys and child-to-parent lookup keep independent scenes isolated.
const gardens=new WeakMap();
export function cityBreeze(root,sun,reduced=false){
  const values={gardenSun:{value:sun},gust:{value:new T.Vector4(1,0,0,1)},reduced};
  gardens.set(root,values);
  return (t,rain,dusk,level=0)=>{
    const strength=.63+.14*Math.sin(t*.61)+.09*Math.sin(t*1.472)+.21*rain;
    const active=!reduced&&level<2;
    values.gust.value.set(Math.min(strength,1),rain,dusk,active?1:0);
  };
}

export function localBreeze(root){
  for(let o=root;o;o=o.parent)if(gardens.has(o))return gardens.get(o);
  return null;
}

export function blossoms(root,name,locations,eco,wind){
  if(!wind||wind.reduced||!locations.length)return;
  // A single cluster per crown. Adjacent clusters are interleaved by
  // round, so cutting the population at distance preserves every tree.
  const rounds=eco?3:7;
  const count=locations.length*rounds;
  const samples=new Float32Array(count*4);
  for(let i=0;i<count;i++)samples.set(locations[i%locations.length],i*4);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('bough',new T.InstancedBufferAttribute(samples,4));
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.52, -.322,.032,-.023, -.296,.144,.306, -.13,.169,.496, 0,.138,.414,
    .143,.148,.49, .311,.104,.333, .328,.022,-.041, 0,-.138,.061
  ],3));
  g.setIndex([0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0,8]);
  const box=new T.Box3(),p=new T.Vector3();
  for(const [x,y,z,r] of locations){
    const w=1.36*r+1.54;
    box.expandByPoint(p.set(x-w,-.09,z-w));
    box.expandByPoint(p.set(x+w+3.16,y+.23,z+w));
  }
  g.boundingSphere=box.getBoundingSphere(new T.Sphere());
  g.instanceCount=count;
  const uniforms={seconds:{value:0},gust:wind.gust,gardenSun:wind.gardenSun};
  const petals=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    vertexShader:/* glsl */`
      uniform float seconds;
      uniform vec4 gust;
      uniform vec3 gardenSun;
      attribute vec4 bough;
      varying vec3 petal;
      mat2 spin(float a){
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
      void main(){
        float id=float(gl_InstanceID)+1.;
        vec3 seed=fract(vec3(.754878,.56984,.331613)*id+.427);
        float t=seconds*(.564+.39*seed.y);
        float age=fract(t/bough.y+seed.x);
        float a=t*3.13+6.283*seed.x;
        vec2 axis=vec2(cos(a*.49),sin(a*.37));
        vec3 p=bough.xyz;
        p.y*=1.-age;
        p.xz+=bough.w*(seed.yz-.5)*1.66;
        p.xz+=age*(1.64*gust.x+1.04*seed.y)*vec2(1.,-.317);
        p.xz+=axis*(.13+.51*age*gust.x);
        p.y+=.074*sin(a*1.78)*smoothstep(.0,.68,p.y);
        vec3 v=position;
        mat2 roll=spin(a*.94);
        mat2 yaw=spin(a*.427+axis.y);
        v.yz=roll*v.yz;
        v.xz=yaw*v.xz;
        vec3 n=vec3(0.,roll*vec2(1.,0.));
        n.xz=yaw*n.xz;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=length(mv.xyz);
        float fade=smoothstep(.0,.079,age)*(1.-smoothstep(.93,1.,age));
        fade*=smoothstep(1.46,3.98,d)*(1.-smoothstep(19.,33.,d));
        fade*=1.-smoothstep(.21,.89,gust.y);
        p+=v*(.053+.066*seed.z)*fade;
        float light=dot(n,gardenSun);
        float translucence=abs(light)*.254+.064*sin(a);
        petal=mix(vec3(.99,.44,.667),vec3(1.,.857,.92),seed.x*.81+.19*position.z);
        petal*=.82+translucence-.39*gust.z+.17*position.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec3 petal; void main(){gl_FragColor=vec4(petal,1.);}'
  }));
  petals.name='Pétales · '+name;
  petals.visible=false;
  root.add(petals);
  return (t,range)=>{
    const gust=wind.gust.value;
    petals.visible=gust.w>0&&gust.y<.89&&range<46**2;
    if(!petals.visible)return;
    g.instanceCount=range>25**2?2*locations.length:count;
    uniforms.seconds.value=t;
  };
}

export function fireflies(scene,x,eco){
  const count=eco?52:109;
  const wind=localBreeze(scene);
  if(wind?.reduced)return ()=>{};
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  g.instanceCount=count;
  g.boundingSphere=new T.Sphere(new T.Vector3(),9);
  const uniforms={seconds:{value:0},brightness:{value:1}};
  const swarm=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/* glsl */`
      uniform float seconds;
      varying vec2 coord;
      varying float flash;
      void main(){
        float i=float(gl_InstanceID),family=mod(i,6.);
        float a=family*1.0472+.73*sin(i*13.72+seconds*.76);
        float r=.95+5.23*(i/${count.toFixed(1)});
        float h=.55+1.44*cos(seconds*1.12+r*1.8+family);
        vec3 p=vec3(r*sin(a),h+.35*sin(2.45*seconds+i),.81*r*cos(a));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float pulse=.5+.5*sin(seconds*(1.53+.71*fract(i*.618))+i*3.78);
        flash=.16+.84*pulse*pulse;
        coord=position.xy;
        eye.xy+=coord*(.049+.039*flash)*smoothstep(.58,2.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:/* glsl */`
      uniform float brightness;
      varying float flash;
      varying vec2 coord;
      void main(){
        float r=dot(coord,coord);
        float glow=.34*pow(max(1.-r,0.),3.)+.66*(1.-smoothstep(.014,.139,r));
        gl_FragColor=vec4(1.,1.,.454,brightness*flash*glow);
      }`
  }));
  swarm.name='Jardins · lucioles';
  swarm.position.set(x,1.56,2);
  scene.add(swarm);
  return (t,night,range)=>{
    const air=wind?.gust.value;
    swarm.visible=range<42**2&&night>.28&&(!air||air.w>0&&air.y<.68);
    if(!swarm.visible)return;
    uniforms.seconds.value=t;
    uniforms.brightness.value=T.MathUtils.smoothstep(night,.28,.74)*(1-T.MathUtils.smoothstep(air?.y||0,0,.68));
  };
}
