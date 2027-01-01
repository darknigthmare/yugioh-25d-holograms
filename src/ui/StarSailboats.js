import * as T from 'three';
import { workshop,profile,metal,lamp } from './StarRelief.js';

const sides=[-1,1],tau=Math.PI*2;
const steel=0x304353,brass=0xc59961,ink=0x122238,salt=0xe6e1d6,amber=0xffbc53;
const wood=0x9a5840,grain=0xd6ac74,red=0xcd3529,ivory=0xffe6b5;
const glass=2,sail=3,rope=4,timber=6,pennant=7;

// Build a single training cutter at the waterline. The mooring basin is
// shallow, so its keel, not its deck, drops below the harbour surface.
function cutter(eco){
  const work=workshop(eco),f=work.plane();
  const a=new T.Vector3(),v=new T.Vector3(),u=new T.Vector3();
  // Crossed ribbons for the stays, polygonal shafts for the spars.
  function spar(p,q,r,color,n=0){
    a.fromArray(q).sub(v.fromArray(p)).normalize();
    u.crossVectors(a,Math.abs(a.y)>.94?v.set(1,0,0):v.set(0,1,0)).setLength(r);
    v.crossVectors(a,u);
    const edge=(point,t)=>point.map((k,j)=>k+u.getComponent(j)*Math.cos(t)+v.getComponent(j)*Math.sin(t));
    if(n===0){
      for(const t of [0,Math.PI/2])f.face(edge(p,t),edge(p,t+Math.PI),edge(q,t+Math.PI),edge(q,t),color,rope);
    }else{
      for(let j=0;j<n;j++){
        const t=tau*j/n,b=tau*(j+1)/n;
        f.face(edge(p,t),edge(p,b),edge(q,b),edge(q,t),color,metal);
      }
    }
  }

  // Height and beam vary independently along the sheer. A white boot
  // stripe and two thin brass rubbing strakes follow the full curve.
  const stations=[[-5.916,.021,.42],[-4.7,.812,.227],[-3.344,1.412,.097],[-1.42,1.825,.022],
    [.471,1.932,0],[2.65,1.812,.056],[3.937,1.53,.168],[4.972,1.09,.31]];
  const planks=[[-.86,.383],[.003,.838,red],[.196,.881,ink],[.257,.9,salt],
    [.794,.978,steel],[.868,.993,brass],[1.047,1,salt],[1.122,1.009,ink],[1.156,1.01,brass]];
  const deck=([z,w,r],s,[h,l]=planks.at(-1))=>[s*w*l,h+Math.max(0,h)*r,z+Math.min(0,h-1.)*Math.min(0,z)*.066];
  for(let i=1;i<stations.length;i++){
    const p=stations[i-1],q=stations[i];
    f.face(deck(p,-1),deck(p,1),deck(q,1),deck(q,-1),grain,timber);
    for(let k=1;k<planks.length;k++){
      const lo=planks[k-1],hi=planks[k],c=hi[2],m=c===brass?metal:0;
      for(const s of sides)f.face(deck(p,s,lo),deck(p,s,hi),deck(q,s,hi),deck(q,s,lo),c,m);
      if(i===1||i===stations.length-1){
        const edge=i===1?p:q;
        f.face(deck(edge,-1,lo),deck(edge,1,lo),deck(edge,1,hi),deck(edge,-1,hi),c,m);
      }
    }
    for(const s of sides){
      const offset=(p,h)=>[p[0],p[1]+h,p[2]];
      const x=deck(p,s),y=deck(q,s);
      spar(x,offset(x,.517),.038,steel);
      spar(offset(x,.521),offset(y,.521),.034,salt);
      if(!eco)spar(offset(x,.252),offset(y,.252),.021,brass);
      if(i===stations.length-1)spar(y,offset(y,.517),.038,steel);
      if(i>2&&i<6){
        const dx=p[1]*.964;
        // The small side scuttles are vertical, facing out from the hull.
        const window=work.plane((u,v,h)=>[s*(dx+h),v,p[0]+u]);
        window.ring(0,.61,.039,.159,.05,brass,metal,0,eco?6:11);
        window.ring(0,.61,.034,.114,.114,ink,glass,0,eco?6:11);
      }
    }
  }

  // Stern cabin with three windows and a shallow barrel roof.
  for(const s of sides){
    const cabin=work.plane((z,y,h)=>[s*(.956+h),y,2.503+z]);
    cabin.panel(0,1.761,0,2.551,1.274,wood,timber);
    for(let i=-1;i<=1;i++)cabin.panel(.777*i,2,.021,.683,.536,steel,glass);
    for(const h of [1.667,2.321])cabin.panel(0,h,.046,2.637,.074,ivory);
    const end=work.plane((x,y,h)=>[x,y,2.503+s*(1.281+h)]);
    end.panel(0,1.782,0,1.916,1.297,wood,timber);
    for(const d of sides)end.panel(.414*d,2,.022,.757,.541,ink,glass);
    end.panel(0,2.369,.036,2.163,.111,brass,metal);
    f.face([0,2.684,1.051],[0,2.684,3.966],[s*1.153,2.39,3.966],[s*1.153,2.39,1.051],ink);
    spar([s*1.153,2.39,1.038],[s*1.153,2.39,3.986],.043,salt,4);
  }
  profile(f,[[1.093,0,-.418,.149,.149],[9.793,0,-.418,.083,.083,wood,timber],
    [10.036,0,-.418,.12,.12,brass,metal],[10.23,0,-.418,0,0,ivory,lamp]],eco?5:9);
  spar([0,1.596,-3.71],[0,2.043,-6.59],.092,wood,5);
  spar([0,9.956,-.418],[0,2.043,-6.59],.026,ink);
  spar([0,9.916,-.418],[0,1.839,4.939],.025,ink);
  for(const s of sides){
    const top=[0,9.456,-.418];
    for(const z of [-1.42,.471])spar(top,[1.769*s,1.18,z],.021,ink);
    if(!eco)for(let k=0;k<8;k++){
      const r=.952-k*.069;
      spar([1.769*s*r,9.456-8.276*r,-.418-r],[1.769*s*r,9.456-8.276*r,-.418+.889*r],.017,wood);
    }
    spar([0,2.043,-6.59],[.824*s,1.592,-4.59],.023,brass);
    const tint=s<0?0xff4036:0x58ecc6;
    profile(f,[[1.531,1.69*s,-2.066,.118,.118],[1.81,1.69*s,-2.066,.079,.079,tint,lamp],
      [1.854,1.69*s,-2.066,0,0,ink]],5);
  }

  // The battens take the camber down to zero at the luff and leech.
  const width=eco?4:8,height=8;
  function main(i,j){
    const u=i/width,t=j/height;
    return [.106+.814*Math.sin(u*Math.PI)*(.67+.329*Math.sin(t*Math.PI)),
      3.149+t*(6.389-.774*u)+.469*u,-.418+u*(4.59-1.953*t*t)];
  }
  for(let j=0;j<=height;j++){
    for(let i=0;i<width;i++){
      const x=main(i,j),y=main(i+1,j);
      if(j<height){
        const c=j===0||j===height-1?ivory:j%2?red:0xe35237;
        f.face(x,y,main(i+1,j+1),main(i,j+1),c,sail);
      }
      spar(x,y,j===0||j===height?.057:.026,j===0||j===height?wood:ivory);
    }
  }
  const corner=main(width,0);
  spar(corner,[.006,1.971,4.943],.034,salt);
  spar(corner,[0,9.939,-.418],.024,steel);
  // Long triangular headsail, with the three clews held under tension.
  const tip=[0,9.222,-.746],base=[0,2.209,-6.228],tail=[0,2.392,-.834];
  const slices=eco?6:12;
  let previous=base;
  for(let i=1;i<=slices;i++){
    const k=i/slices;
    const edge=[.423*Math.sin(Math.PI*k),base[1]+.183*k,base[2]+5.394*k];
    f.face(previous,edge,tip,null,k<.32?red:salt,sail);
    previous=edge;
  }
  spar(base,tail,.031,brass);
  spar(tail,tip,.023,wood);
  const flag=work.plane((x,y,z)=>[z,y,x]);
  flag.panel(.667,9.946,.001,2.137,.433,red,pennant);
  flag.panel(.597,9.949,.023,1.953,.084,ivory,pennant);
  return work.geometry();
}
const vertex=`
  uniform float seconds,night;
  attribute vec4 finish;
  varying vec3 dye,local;
  flat varying float layer;
  mat2 spin(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
  void main(){
    vec3 p=position;
    local=p;
    layer=finish.w;
    float phase=instanceMatrix[3].x*1.873+instanceMatrix[3].z*.175;
    float clock=phase+seconds*1.12;
    if(layer==7.){
      p.x+=.12*max(0.,p.z+.4)*sin(-seconds*5.26+p.z*6.781+phase);
    }
    vec3 n=normal;
    mat2 roll=spin(.036*sin(.97*clock));
    mat2 pitch=spin(.018*sin(clock*1.231));
    p.xy=roll*p.xy;
    n.xy=roll*n.xy;
    p.yz=pitch*p.yz;
    n.yz=pitch*n.yz;
    p.y+=.061*sin(clock*.815);
    mat4 transform=modelMatrix*instanceMatrix;
    vec4 world=transform*vec4(p,1.);
    vec4 eye=viewMatrix*world;
    vec3 v=normalize(cameraPosition-world.xyz);
    n=faceforward(normalize(mat3(transform)*n),-v,n);
    float diffuse=.732+.268*dot(n,normalize(vec3(.23,.89,-.641)));
    dye=finish.rgb/255.;
    if(layer==3.||layer==7.){
      // Two squadrons carry the same cut of sail in different colours.
      if(instanceMatrix[3].x< -120.&&dye.g<.57)dye=mix(vec3(.07,.379,.512),vec3(.141,.598,.598),dye.g);
      dye*=.936+.176*diffuse;
    }else if(layer==1.){
      float shine=smoothstep(.71,.97,abs(reflect(-v,n).y));
      dye*=diffuse;
      dye+=.269*shine;
    }else dye*=diffuse;
    dye*=mix(vec3(.987,.992,1.),vec3(.49,.54,.717),night);
    if(layer==2.)dye=mix(vec3(.172,.388,.533),vec3(1.,.809,.55),night);
    if(layer==5.)dye=finish.rgb/255.*(1.11+.264*night);
    vec3 haze=mix(vec3(.69,.85,.98),vec3(.135,.163,.304),night);
    dye=mix(dye,haze,.76*smoothstep(38.,124.,-eye.z));
    gl_Position=projectionMatrix*eye;
  }`;

const fragment=`
  varying vec3 dye,local;
  flat varying float layer;
  void main(){
    vec3 c=dye;
    if(layer==3.){
      // A subtle seam where the strips of canvas meet.
      float u=(local.z+.418-.126*local.y)*1.763;
      float seam=abs(fract(u)-.5);
      float aa=fwidth(u);
      float t=1.-smoothstep(.007-aa,.027+aa,seam);
      c*=1.-t*.247;
      #ifndef ECO
        c*=.968+.048*cos(6.283*u)+.037*sin(137.91*u)*max(0.,1.-aa*27.);
      #endif
    }else if(layer==6.){
      float u=local.y*8.331+22.734*local.x;
      c*=.921+.079*sin(u);
    }
    gl_FragColor=vec4(c,1.);
  }`;

export function sailboats(scene,eco){
  // The southerly boats lie between the cargo cranes and the hotels.
  // Leave their bowsprits clear of both the crane bases and the water taxis.
  const berths=[
    [-109.736,49.221,-.345,1.083],[-146.66,28.14,.533,1.106],
    [-148.45,2.14,.243,1.074],[-154.14,11.1,-.58,.81]
  ];
  const uniforms={seconds:{value:0},night:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,defines:{ECO:eco},side:T.DoubleSide,toneMapped:false,
    vertexShader:vertex,fragmentShader:fragment
  });
  const mesh=new T.InstancedMesh(cutter(eco),material,berths.length);
  mesh.name='Port · voiliers';
  const matrix=new T.Matrix4(),scale=new T.Vector3();
  for(const [i,[x,z,yaw,r]] of berths.entries()){
    matrix.makeRotationY(yaw).setPosition(x,-1.24,z).scale(scale.setScalar(r));
    mesh.setMatrixAt(i,matrix);
  }
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius+=.77;
  scene.add(mesh);
  return (t,night,eye)=>{
    mesh.visible=Math.abs(eye.x+125)<74&&Math.abs(eye.z-16)<69;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
  };
}
