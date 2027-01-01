import * as T from 'three';
const tau=Math.PI*2;

// The deepest lane along the main window stays clear for the rays. The
// shallows in the nursery are planted inside the surgeons' swimming lane.
function seabed(eco,main,small,anchors){
  let seed=8123;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const positions=[],tint=[],index=[];
  let x=0,y=0,z=0;
  function point(dx,dy,dz,color,part,light=1){
    const i=positions.length/3;
    positions.push(x+dx,y+dy,z+dz);
    for(const a of [16,8,0])tint.push(Math.min(255,Math.round(((color>>a)&255)*light)));
    tint.push(part);
    return i;
  }
  function ring(n,j,p){
    const q=p+(j+1===n?1-n:1);
    index.push(p-n,p,q-n,p,q,q-n);
  }

  // Irregular strata, a rough rim and a slightly sloping flat top.
  function stone(dx,dz,r,h,color,brain=false){
    const n=eco?5:8,phase=rand()*tau;
    const rings=brain?[[-.04,.96,.53],[.58,.89,.92],[.91,.54,1]]:
      [[-.11,1,.41],[.38,1,.711],[.92,.687,1]];
    for(const [k,[v,w,g]] of rings.entries()){
      for(let j=0;j<n;j++){
        const a=tau*j/n+phase;
        const radius=w*r*(brain?1:.884+.138*Math.sin(5.35*j)+.159*rand());
        const d=brain?1:.866+.143*rand()+.102*Math.sin(a);
        const p=point(dx+radius*Math.cos(a)+r*.077*v,h*d*v,dz+radius*.697*Math.sin(a),
          color,brain?1:0,g*(.916+.144*rand()));
        if(k)ring(n,j,p);
      }
    }
    const cap=point(dx,h,dz,color,brain?1:0,.97);
    for(let i=0;i<n;i++)index.push(cap,cap-n+(i+1)%n,cap-n+i);
  }
  function pebble(dx,dz,r,h,color){
    const top=point(dx,h,dz,color,0,1.15);
    const n=6;
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const p=point(dx+r*Math.sin(a),-.004,dz+.68*r*Math.cos(a),color,0,.49);
      index.push(top,p,i===n-1?top+1:p+1);
    }
  }

  // Small closed sponges with an outer wall, a bright rim and a dark throat.
  function sponge(dx,dz,r,h,color){
    const n=eco?4:7;
    const lean=rand()-.5;
    for(const [k,[v,w,g]] of [[.027,.61,.41],[.76,1,.91],[1,.82,1.33],[.971,.566,.97],[.687,.192,.172]].entries()){
      for(let j=0;j<n;j++){
        const a=tau*j/n;
        const p=point(dx+w*r*Math.cos(a)+v*h*.486*lean,h*v+.037*h*Math.sin(a*3.),
          dz+w*r*Math.sin(a),color,2,g);
        if(k)ring(n,j,p);
      }
    }
  }

  // Antler-shaped coral. The main branches share a base and sprout their
  // own lateral branches, narrowing and bleaching at the growing end.
  function antler(dx,dz,w,h,color){
    const n=eco?3:4;
    function fork(xx,yy,zz,u,v,b,r){
      const theta=rand()*tau;
      for(let k=0;k<=1;k++){
        const f=k*.621,a=f*(2-f);
        const radius=r*(1-.37*f);
        for(let j=0;j<n;j++){
          const bearing=tau*j/n+theta;
          const p=point(xx+a*u+radius*Math.cos(bearing),yy+v*f,
            zz+b*a+radius*Math.sin(bearing),color,2,.61+.47*(yy+v*f)/h);
          if(k)ring(n,j,p);
        }
      }
      const tip=point(xx+u,yy+v,zz+b,0xffdcaf,2,.958);
      for(let j=0;j<n;j++)index.push(tip,tip-n+(j+1)%n,tip-n+j);
    }
    const branches=eco?3:5;
    for(let i=0;i<branches;i++){
      const a=i/(branches-1)*2-1;
      const u=a*w*(.84+.25*rand()),v=h*(.761+.311*rand()-.112*Math.abs(a)),b=(rand()-.5)*w;
      fork(dx,0,dz,u,v,b,.069*h);
      const count=eco?1:i%2?3:2;
      for(let j=0;j<count;j++){
        const f=.34+j*.173;
        const side=j%2===0?1:-1;
        fork(dx+f*1.381*u,v*f,dz+b*f*1.381,side*w*(.246+.172*rand()),
          (.219+.227*rand())*h,w*(rand()-.5)*.696,.041*h);
      }
    }
  }

  // Ribbon-like kelp. The base is pinned. Each tip follows the water
  // current and twists toward the light independently of its neighbours.
  function kelp(dx,dz,w,h,count){
    const steps=eco?3:6;
    for(let j=0;j<count;j++){
      const angle=rand()*tau,u=Math.cos(angle),v=Math.sin(angle);
      const reach=w*(.21+.811*rand()),height=h*(.482+rand()*.612);
      const width=h*(.027+rand()*.047),color=[0x3bb78b,0x52d3a9,0x138999,0x90d274][j%4];
      for(let k=0;k<=steps;k++){
        const f=k/steps;
        const r=width*(.073+Math.sin(2.892*f));
        const curl=.106*height*Math.sin(2.1*f+angle)*f;
        const spread=reach*(1-(1-f)**2);
        for(const s of [-1,1]){
          const a=angle+f*2.813;
          const p=point(dx+spread*u+curl+s*r*Math.cos(a),height*f,
            dz+spread*v-s*r*Math.sin(a),color,3+Math.round(250*f*f),.25+.83*f+(s===1?.069:-.04));
          if(k&&s===1)index.push(p-3,p-2,p-1,p-2,p,p-1);
        }
      }
    }
  }
  function garden(pool,u,v,r,h,i){
    x=pool.x+u;z=pool.z+v;y=pool.floor;
    anchors.push([pool,u,v,r*1.871,r*1.056,0,.481]);
    const stoneColor=i%2?0x656687:0x47768b;
    stone(0,0,r,.361*h,stoneColor);
    if(!eco)stone(-.757*r,.129*r,.626*r,.226*h,0x427589);
    stone(.49*r,.18*r,.511*r,.412*h,i%2?0xb27594:0x739c88,true);
    const red=[0xff713b,0xff5581,0xdf5c5b,0xe65fa7][i%4];
    if(i%3!==2)antler(-.382*r,0,.487*r,h*(i%2?.861:1),red);
    if(i%2===1){
      for(let j=0;j<(eco?2:3);j++){
        sponge(.097*r+r*(j%2)*.164,.413*r+.181*r*Math.floor(j/2),r*(.089+.024*rand()),
          h*(.39+.32*rand()),i%4===1?0xff983b:0xae66d7);
      }
    }
    kelp(.526*r,-.179*r,.626*r,h,eco?5:10);
    kelp(-.941*r,.226*r,.337*r,.683*h,eco?4:6);
    if(!eco)for(let j=0;j<6;j++){
      const angle=rand()*tau;
      pebble(1.134*r*Math.cos(angle),.736*r*Math.sin(angle),r*(.073+.121*rand()),
        h*(.061+.117*rand()),stoneColor);
    }
  }
  const bank=[
    [-5.37,-2.613,.924,.776],[-3.961,-3.695,.712,.674],[-2.376,-4.105,.991,.876],
    [-.789,-4.216,1.026,.653],[1.062,-4.191,1.22,.841],[3.327,-3.615,1.038,.773],
    [5.096,-2.413,1.012,.848],[-4.684,3.216,.792,.639],[4.689,3.199,.853,.748],
    [-3.786,4.023,.439,.226],[3.856,3.98,.439,.211]
  ];
  const shelf=[
    [-1.34,-.16,.43,.544],[-.673,-.116,.381,.317],[.086,-.365,.401,.254],
    [.863,-.19,.44,.648],[1.321,.187,.351,.386],[-1.693,.938,.276,.259],
    [-.482,.554,.277,.113],[.641,.486,.25,.19],[1.926,.824,.329,.215]
  ];
  bank.forEach(([u,v,r,h],i)=>garden(main,u,v,r,h,i));
  shelf.forEach(([u,v,r,h],i)=>garden(small,u,v,r,h,i+3));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('pigment',new T.BufferAttribute(new Uint8Array(tint),4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const normal=geo.attributes.normal.array;
  geo.setAttribute('normal',new T.BufferAttribute(Int8Array.from(normal,n=>Math.round(n*127)),3,true));
  return geo;
}

const vertex=`
  uniform float t;
  attribute vec4 pigment;
  varying vec3 world,n,shade;
  flat varying float part;
  void main(){
    part=min(3.,pigment.a);
    n=normal;
    world=position;
    shade=pow(pigment.rgb/255.,vec3(2.2));
    float flex=max(0.,pigment.a-3.)/250.;
    if(flex>0.){
      float a=t*1.584+position.x*2.31+position.y*4.1;
      world.x+=.094*sin(a)*flex;
      world.z+=.029*cos(.742*a+position.z)*flex;
      n.x-=.193*cos(a)*flex;
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  }`;

const fragment=`
  uniform float t,night;
  varying vec3 world,n,shade;
  flat varying float part;
  float noise(vec3 p){
    return sin(p.x+.677*cos(p.z))+cos(1.054*p.z+.482*sin(p.y))+.414*sin(p.y);
  }
  void main(){
    vec3 N=normalize(n+vec3(.00001));
    vec3 eye=normalize(cameraPosition-world);
    if(dot(N,eye)<0.)N=-N;
    vec3 base=shade;
    if(part==0.){
      float fleck=noise(world*139.);
      base*=.917+.14*noise(world*23.)+.123*fleck;
    }else if(part==1.){
      float channel=abs(noise(world*76.));
      base*=.334+.927*smoothstep(.047,.579,channel);
      base+=.147*smoothstep(.836,1.78,channel);
    }
    float caustic=noise(world*10.4+vec3(t,t,-.89*t));
    float focus=1.-smoothstep(.056,.37+fwidth(caustic),abs(caustic));
    float light=max(0.,dot(N,normalize(vec3(-.351,.961,.227))));
    vec3 c=base*(vec3(.386,.526,.71)+vec3(.626,.651,.723)*light);
    c+=vec3(.111,.32,.294)*focus*(.079+.71*light);
    c+=vec3(.006,.039,.061)*(.273+.724*world.y);
    c*=1.-night*.247;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function reef(root,eco,pool,nursery,schools){
  const uniforms={t:{value:0},night:{value:0}};
  const anchors=[];
  const mesh=new T.Mesh(seabed(eco,pool,nursery,anchors),new T.ShaderMaterial({
    uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
  }));
  mesh.name='Coraux et laminaires';
  root.add(mesh);
  const shadows=shading(root,eco,pool,nursery,schools,anchors);
  return (time,night,distance,animal)=>{
    mesh.visible=distance<(eco?21:28);
    shadows(mesh.visible,animal);
    uniforms.t.value=time;
    uniforms.night.value=night;
  };
}
// Submerged shadows are projected onto the sand. The single transparent
// pass stays behind the reflective surface, constrained to both ellipses.
function shading(root,eco,main,small,{yellow,blue,rays},anchors){
  const count=anchors.length+rays.count+1+(eco?0:yellow.count+blue.count);
  const frames=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const spans=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  frames.setUsage(T.DynamicDrawUsage);
  spans.setUsage(T.DynamicDrawUsage);
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geo.setIndex([0,2,1,2,0,3]);
  geo.setAttribute('frame',frames);
  geo.setAttribute('span',spans);
  geo.boundingSphere=new T.Sphere(new T.Vector3(main.x,0,(main.z+small.z)/2),13);
  const vertexShader=`
    attribute vec4 frame,span;
    varying vec2 offset,bounds;
    varying float shade;
    uniform vec4 pool[2];
    void main(){
      vec4 ellipse=pool[int(frame.w)];
      float a=span.z;
      vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*(position.xy*span.xy);
      offset=position.xy;
      shade=span.w;
      bounds=(p+frame.xz)*ellipse.zw;
      vec2 c=ellipse.xy+frame.xz+p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(c.x,frame.y,c.y,1.);
    }`;
  const fragmentShader=`
    varying vec2 offset,bounds;
    varying float shade;
    void main(){
      float rim=1.-smoothstep(.927,.994,dot(bounds,bounds));
      float a=max(0.,1.-dot(offset,offset));
      gl_FragColor=vec4(.008,.032,.066,a*a*shade*rim);
    }`;
  const pool=[main,small].map(p=>new T.Vector4(p.x,p.z,1/p.rx,1/p.rz));
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{pool:{value:pool}},
    transparent:true,depthWrite:false,forceSinglePass:true,toneMapped:false,side:T.DoubleSide}));
  mesh.name='Ombres sur le sable';
  mesh.renderOrder=-1;
  root.add(mesh);
  let i=0;
  function paint(p,x,z,w,d,a,shade){
    frames.setXYZW(i,x,p.floor+.008,z,p===main?0:1);
    spans.setXYZW(i,w,d,a,shade);
    i++;
  }
  for(const anchor of anchors)paint(...anchor);
  function school(p,shoal){
    const values=shoal.instanceMatrix.array;
    for(let n=0;n<shoal.count;n++){
      const j=n*16;
      const scale=Math.hypot(values[j],values[j+1],values[j+2]);
      const h=values[j+13]-p.floor;
      const a=Math.atan2(-values[j+2],values[j]);
      if(shoal===rays)paint(p,values[j+12],values[j+14],.619*scale,.844*scale,a,.563-.13*h);
      else paint(p,values[j+12],values[j+14],scale*.65+.073*h,.369*scale+.085*h,a,.271/(1+h));
    }
  }
  return (visible,animal)=>{
    mesh.visible=visible;
    if(!visible)return;
    i=anchors.length;
    const h=animal.position.y;
    const angle=Math.cos(animal.rotation.z);
    const x=animal.position.x-main.x,z=animal.position.z-main.z;
    paint(main,x,z,1.017+1.98*angle+.058*h,.883+.079*h,animal.rotation.y,.71/(1+.276*h));
    school(main,rays);
    if(!eco){
      school(main,blue);
      school(small,yellow);
    }
    frames.needsUpdate=spans.needsUpdate=true;
    geo.instanceCount=i;
  };
}
