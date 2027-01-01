import * as T from 'three';
import { workshop } from './StarRelief.js';

// The axle lies just beyond the eastern shore. Spokes rotate in the local
// XY plane. The gondola pivots trace the same circle without rolling.
export function gardenWheel(scene,add,eco){
  const work=workshop(eco),w=work.plane();
  const tau=Math.PI*2,r=15.48,n=24,count=eco?48:96;
  const white=0xe9f3f4,blue=0x5bcaff,ink=0x345068;
  const spectrum=[0xe63c44,0xff8844,0xffc247,0x24ba96,0x1a89d6,0x9a6ac9];
  for(const z of [-1.24,1.24]){
    w.ring(0,0,z,r,.165,white,0,0,count);
    w.ring(0,0,z,r-1.09,.135,white,0,0,count);
    w.ring(0,0,z,r-.149,.123,blue,1,0,count);
    if(!eco)w.ring(0,0,z,r*.49,.075,white,0,0,count);
  }
  for(const z of [-2.32,2.32]){
    w.ring(0,0,z,2.039,2.039,ink,0);
    w.ring(0,0,z*1.01,2.02,.16,white,1);
    w.star(0,0,z*1.04,1.65,z*.16,0xffb955,1);
  }
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=a+tau/n,c=a+tau/(2*n);
    const color=spectrum[i%6];
    const x=r*Math.cos(a),y=r*Math.sin(a);
    const k=4+4*i;
    for(const z of [-1.24,1.24]){
      const ax=(r-1.12)*Math.cos(c),ay=(r-1.12)*Math.sin(c);
      w.strip(x,y,ax,ay,z,.114,white,0);
      w.strip(r*Math.cos(b),r*Math.sin(b),ax,ay,z,.114,white,0);
      w.strip(0,0,x,y,z,.077,i%3?white:blue,i%3?0:1);
      if(!eco)w.strip(0,0,ax,ay,z,.043,white,0);
      w.strip(x,y,r*Math.cos(b),r*Math.sin(b),z,.094,color,1);
    }
    const local=work.plane((u,v,z)=>[x+u,y+v,z]);
    for(const s of [-1,1]){
      const d=s*.796;
      local.strip(0,0,0,-.418,d,.146,white,k);
      local.plaque(0,-1.301,d,1.57,1.866,.303*s,color,k,.197);
      local.panel(0,-1.224,1.11*s,1.134,.684,ink,k+2);
      local.panel(0,-1.224,1.12*s,.059,.689,color,k);
      local.panel(0,-1.916,1.12*s,1.083,.095,white,k+1);
      local.face([x+s*.79,y-.53,-.79],[x+s*.79,y-.53,.79],
        [x+s*.79,y-1.98,.79],[x+s*.79,y-1.98,-.79],color,k);
    }
    for(const [h,width,depth] of [[-.419,1.61,1.667],[-2.228,1.276,1.61],[0,.12,2.702]]){
      const cover=work.plane((u,v,d)=>[x+u,y+d,v]);
      cover.panel(0,0,h,width,depth,h===0?white:color,k);
    }
  }
  const time={value:0},night={value:0};
  const geometry=work.geometry();
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),18.6);
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,
    uniforms:{time,night},
    vertexShader:`
      uniform float time,night;
      attribute vec4 finish;
      varying vec3 dye;
      void main(){
        float phase=time*.047;
        float c=cos(phase),s=sin(phase);
        mat2 spin=mat2(c,s,-s,c);
        vec3 p=position;
        float kind=mod(finish.w,4.);
        if(finish.w<4.)p.xy=spin*p.xy;
        else{
          float a=(floor(finish.w/4.)-1.)*6.2831853/${n}.;
          vec2 hub=vec2(cos(a),sin(a))*${r};
          p.xy+=spin*hub-hub;
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        vec3 tint=finish.rgb/255.;
        float glow=.5+.5*sin(p.x*.394+time*.72);
        vec3 paint=tint*mix(vec3(.948,.972,.994),vec3(.39,.5,.75),night);
        if(kind==1.)paint=mix(tint,tint+.21+.15*glow,night);
        else if(kind==2.)paint=mix(vec3(.082,.216,.33),vec3(1.,.817,.464),night);
        vec3 haze=mix(vec3(.69,.85,.98),vec3(.135,.163,.304),night);
        dye=mix(paint,haze,.76*smoothstep(38.,124.,-mv.z));
      }`,
    fragmentShader:'varying vec3 dye; void main(){gl_FragColor=vec4(dye,1.);}'
  }));
  mesh.name='Jardins · grande roue';
  mesh.position.set(162.6,19.84,1.38);
  mesh.rotation.y=-1.423;
  mesh.updateMatrix();
  const place=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(mesh.matrix);
  const quay=place(0,-20.5,0);
  add('box',quay.x,quay.y,quay.z,32.96,2.11,14.67,0x697f94,mesh.rotation.y);
  add('box',quay.x,.64,quay.z,27,.56,13.43,0xe3e9e9,mesh.rotation.y);
  for(const s of [-1,1]){
    const axle=place(0,0,s*2.35);
    for(const dir of [-1,1]){
      const base=place(dir*9.38,-19.23,s*5.41);
      const d=new T.Vector3().subVectors(axle,base);
      const mid=base.lerp(axle,.5);
      add('column',mid.x,mid.y,mid.z,.284,d.length(),.284,white,
        Math.atan2(d.x,d.z),false,Math.atan2(Math.hypot(d.x,d.z),d.y));
    }
    const station=place(0,-17.84,s*3.4);
    add('box',station.x,station.y,station.z,12.41,2.36,3.56,0x3b5969,mesh.rotation.y);
    add('box',station.x,3.29,station.z,13.5,.23,4.14,0xd4e1e4,mesh.rotation.y);
    add('box',station.x,2.43,station.z,12.66,.47,3.69,0xffd681,mesh.rotation.y,true);
  }
  scene.add(mesh);
  return (t,dusk,eye)=>{
    mesh.visible=eye.x>48&&Math.abs(eye.z)<102;
    time.value=t;night.value=dusk;
  };
}
