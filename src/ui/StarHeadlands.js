import * as T from 'three';
import { workshop,profile } from './StarRelief.js';

// Outside the competition area, in the deep water behind the breakwaters.
// Heights are measured from the tide line. One batch per visible group.
// x, z, width and depth radii, height, rotation, signal station
const chains=[
  [
    [-51,-356,47,19,29,.46,0],
    [-111,-345,36,22,38,-.54,0],
    [-152,-309,28,16,15,.9,0],
    [-79,-321,17,14,9,.84,1],
    [-72,-307,8,7,5,.31,0],
    [-17,-354,9,7,6,.49,0]
  ],
  [
    [178,-349,42,18,23,-.52,0],
    [227,-320,35,27,34,.43,0],
    [236,-264,27,16,17,.29,0],
    [211,-290,24,16,18,.24,0],
    [144,-328,12,8,7,.64,0],
    [122,-321,9,6,6,.8,0]
  ],
  [
    [37,-412,56,18,23,-.14,0],
    [-10,-407,25,14,18,.73,0],
    [76,-407,34,13,16,-.18,0]
  ]
];
const tau=2*Math.PI;
const cliff=0,leaf=1,masonry=2,beam=3,foam=4;
const trees=[0x25453e,0x405e4e,0x476853,0x678050,0x446440,0x678743,0x476748];

function lightStation(pool,x,y,z,eco){
  const w=pool.plane(),rust=0xbd3131,ivory=0xffeed6,iron=0x293d54;
  const levels=[
    [-2,3], [.5,3,iron],[.85,2.24,ivory],[5,1.93,ivory],
    [7.7,1.81,rust],[11.3,1.66,ivory],[14.68,1.43,rust],
    [15.24,2.2,ivory],[15.81,2.34,iron],[16.19,1.41,ivory],
    [17.91,1.37,0xffcb70,beam],[18.26,1.83,iron],[19.63,.19,rust],
    [21.37,.13,iron],[21.4,0,iron]
  ];
  profile(w,levels.map(([h,r,c,type])=>[y+h,x,z,r,r,c,type??masonry]),eco?7:13);
  profile(w,[[y-1.3,x+3.4,z,3.54,3.54],[y+3.56,x+3.4,z,3.54,3.54,ivory,masonry],
    [y+3.81,x+3.4,z,3.78,3.78,rust,masonry],[y+5.23,x+3.4,z,0,0,rust,masonry]],4);
}

function headland(pool,site,eco,seed){
  const [x,z,r,d,h,phi,light]=site;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const c=Math.cos(phi),s=Math.sin(phi),w=pool.plane();
  const axis=rand()*tau;
  const n=eco?21:40;
  const point=(a,k,y)=>{
    const u=r*Math.cos(a)*k,v=d*Math.sin(a)*k;
    return [x+u*c+v*s,y-1.24,z+v*c-u*s];
  };
  // Eroded shelves, cliffs, terraced scree and a displaced wooded crest.
  // Never reuse an apex quad. Fan the last ring into one shared point.
  const rock=Array.from({length:n},(_,j)=>{
    const a=tau*j/n,cap=.58+.21*Math.cos(a+axis)+.118*Math.sin(4*a+phi)+.074*rand();
    const edge=1+.088*Math.sin(a*3+axis)+.079*Math.sin(9*a+phi)+.045*rand();
    const shelf=edge*(.88+.068*rand());
    const slope=cap*(light?.47:1);
    const foot=Math.min(2.62,.077*h+.55*rand());
    return [point(a,edge*1.04,-3.18),point(a,edge,.57),
      point(a,shelf,foot),point(a,shelf*(.86+.04*rand()),.69*foot+.48*h*slope),
      point(a,shelf*.78,.68*slope*h+.29*foot),
      point(a,.51,.82*slope*h),point(a,.273,(light?.63:.32+.66*slope)*h),
      point(a,.142,light?.66*h:h*(.64+.297*slope))];
  });
  const peak=[x,(light?.66:1)*h-1.24,z];
  const colors=[0x354858,0x757675,0x635f56,0x807c68,0x716c5f,0x4c6341,0x38554a];
  for(let i=0;i<n;i++){
    const p=rock[i],q=rock[(i+1)%n];
    for(let j=0;j<7;j++){
      const type=j>=4?leaf:cliff;
      const paint=colors[j]+Math.floor(rand()*20)*0x010101;
      w.face(p[j],p[j+1],q[j],null,paint,type);
      w.face(q[j],p[j+1],q[j+1],null,paint-0x0b0908,type);
    }
    w.face(p[7],peak,q[7],null,0x436142,leaf);
    const a=tau*i/n,b=tau*(i+1)/n;
    const edge=(u,k)=>point(u,(1+.088*Math.sin(u*3+axis)+.079*Math.sin(9*u+phi))*k,.092);
    if(rand()>.16)w.face(edge(a,1.057),edge(b,1.057),edge(b,1.121),edge(a,1.137),0x92dddc,foam);
    // Pines only grow on the upper shelves and stay clear of the lantern.
    if(light)continue;
    for(let j=4;j<=6;j++){
      const top=p[j],chance=eco?.51:.84;
      if(rand()>chance)continue;
      const h1=Math.min(h*.22,1.29+rand()*2.27);
      const width=h1*(.42+rand()*.31);
      const [tx,ty,tz]=top;
      const green=trees[Math.floor(rand()*trees.length)];
      const a=rand()*.71;
      const tip=[tx+.61*a,ty+h1,tz-.13];
      const side=k=>[tx+Math.cos(a+tau*k/4)*width,ty-.47,tz+Math.sin(a+tau*k/4)*width];
      for(let k=0;k<4;k++)w.face(side(k),side(k+1),tip,null,green,leaf);
    }
  }
  if(light)lightStation(pool,x,.66*h-1.24,z,eco);
}

function promontory(i,eco){
  const pool=workshop(eco);
  chains[i].forEach((site,j)=>headland(pool,site,eco,3731+i*491+j*9173));
  return pool.geometry();
}
function material(uniforms,haze){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 world,n;
      void main(){
        pigment=vec4(finish.rgb/255.,finish.a);
        n=normal;
        world=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      ${haze}
      uniform float t,night,rain;
      uniform vec3 lightDir;
      uniform sampler2D noiseMap;
      varying vec4 pigment;
      varying vec3 world,n;
      void main(){
        float dist=length(world-cameraPosition);
        vec3 N=normalize(n+vec3(.00001));
        N=faceforward(N,world-cameraPosition,N);
        vec2 uv=world.xz*.0183+world.y*.027;
        vec3 mottling=texture2D(noiseMap,uv).rgb;
        vec3 rock=texture2D(noiseMap,uv*2.9+mottling.gb*.16).rgb;
        float diffuse=max(0.,dot(N,lightDir));
        float fill=.558+.098*N.y+.079*mottling.g;
        vec3 light=mix(vec3(1.,.98,.917),vec3(.212,.256,.431),night);
        float dusk=1.-abs(night*2.-1.);
        light+=dusk*vec3(.39,.027,-.038);
        vec3 color=pigment.rgb*light*(fill+.66*diffuse*(1.-.77*rain));
        if(pigment.a<.5){
          float crease=sin(world.y*2.27+world.x*.27+mottling.b*9.2+rock.g*3.61);
          color*=.558+.089*crease+.483*mottling.r+.298*rock.r;
          float moss=smoothstep(.35,.68,mottling.g*rock.r+.21*rock.g+.2*abs(N.y));
          color*=mix(vec3(1.),vec3(.69,1.,.853),moss);
        }else if(pigment.a<1.5){
          color*=.445+.644*mottling.r+.411*rock.g;
          color+=vec3(.092,.149,.063)*smoothstep(.39,.75,mottling.b+rock.r*.29)*diffuse*(1.-night);
        }else if(pigment.a>3.5){
          color*=.72+.362*sin(t*2.2+world.z*.7);
        }
        color=mix(color,vec3(.024,.121,.133),.523*(1.-smoothstep(-1.22,1.04,world.y))*(1.-night));
        vec3 fog=seaHaze(night,rain);
        float fade=smoothstep(284.,352.,dist);
        float cover=smoothstep(32.,332.,dist)*(.526+.32*rain);
        fog=mix(fog,vec3(.298,.518,.729),.32*(1.-night));
        float marine=smoothstep(.0,.148,abs(normalize(world-cameraPosition).y));
        fog*=1.-marine*(.083+.083*night);
        color=mix(color,fog,cover);
        if(pigment.a>2.5&&pigment.a<3.5){
          float sweep=dot(normalize(cameraPosition.xz-world.xz),vec2(cos(t*1.4),sin(t*1.4)));
          color=vec3(1.,.83,.417)*(.613+.82*smoothstep(.64,.99,sweep));
        }
        gl_FragColor=vec4(mix(color,fog,fade),1.);
      }`
  });
}

// Keep the city cold path allocation-free. During a photo or the approach
// by air the new batches can also appear in the planar reflection.
export function headlands(scene,uniforms,eco,haze){
  const frustum=new T.Frustum(),vp=new T.Matrix4(),point=new T.Vector3();
  const groups=chains.map(sites=>{
    const box=new T.Box3();
    for(const [x,z,r,d,h] of sites){
      const size=Math.max(r,d)*1.24;
      box.expandByPoint(point.set(x-size,-5,z-size));
      box.expandByPoint(point.set(x+size,h+22,z+size));
    }
    return {box};
  });
  let shader;
  return (camera,inspect)=>{
    const eye=camera.position;
    const visit=!inspect&&eye.z< -66;
    if(visit){
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }
    for(let i=0;i<groups.length;i++){
      const item=groups[i],bounds=item.box;
      const show=visit&&bounds.distanceToPoint(eye)<342&&frustum.intersectsBox(bounds);
      if(show&&!item.mesh){
        shader??=material(uniforms,haze);
        item.mesh=new T.Mesh(promontory(i,eco),shader);
        item.mesh.name='Caps du nord · '+(i+1);
        item.mesh.renderOrder=74;
        scene.add(item.mesh);
      }
      if(item.mesh)item.mesh.visible=show;
    }
  };
}
