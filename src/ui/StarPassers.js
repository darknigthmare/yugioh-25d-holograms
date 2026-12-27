import * as T from 'three';
import { districts } from '../content/StarTransit.js';
import { terraces } from '../content/StarWalkways.js';

const {smoothstep,clamp}=T.MathUtils;
const tau=Math.PI*2;
const sides=[-1,1];
const routes=[];

// Short promenades confined to the margins of the paved areas. No route
// crosses a duelist's dais, a station entrance, or the axis of a bridge.
function promenade(x,z,endX,endZ,y=0){
  const i=routes.length;
  const length=Math.hypot(endX-x,endZ-z);
  const bearing=Math.atan2(endX-x,endZ-z);
  const duration=length/(.99+.07*(i%4))+.65;
  const pause=2.53+.67*(i%5);
  routes.push({x,z,endX,endZ,y,bearing,length,duration,pause});
}
for(const s of sides){
  promenade(s*5.2,-5.56,s*14.64,-5.14);
  promenade(s*7.42,5.87,s*15.51,5.24);
  promenade(s*6.15,8.25,s*5.67,16.14);
  promenade(s*16.36,-8.7,s*16.19,-14.26);
  promenade(s*5.36,-8.02,s*6.25,s>0?-10.74:-12.7);
}
for(const {x} of terraces){
  for(const s of sides)promenade(x+s*6.58,15.92,x+s*7.36,24.1);
  promenade(x-6.1,5.84,x+6.42,5.32);
}
for(const {x} of districts.slice(1)){
  for(const s of sides){
    // Behind the rail terminus, between the line of planters and awnings.
    promenade(x+s*4.22,-20.3,x+s*17.82,-20.45,.055);
    promenade(x+s*5.21,16.32,x+s*15.21,16.1);
  }
  const inwards=-Math.sign(x);
  promenade(x+inwards*12.82,-11.89,x+inwards*12.07,-4.75);
  promenade(x+inwards*5.98,-8.4,x+inwards*5.58,-1.34);
}

export const passerCount=routes.length;

// Sample both animation and translation from the absolute clock. The
// easing of each footfall slows to zero during the stop and half-turn.
export function passerPose(index,t,reduced=false,pose={}){
  const {x,z,endX,endZ,y,bearing,length,duration,pause}=routes[index];
  const leg=duration+pause;
  const local=(t+index*7.127+.37)%(2*leg);
  const returning=local>=leg;
  const u=Math.min(1,(local%leg)/duration);
  const d=reduced?(index*.381+.41)%1:u*u*(3-2*u);
  const progress=!reduced&&returning?1-d:d;
  const turn=reduced?(index%2):Number(returning)+smoothstep(local%leg-duration,pause*.16,pause*.84);
  const speed=reduced?0:4*u*(1-u);
  pose.x=x+(endX-x)*progress;
  pose.z=z+(endZ-z)*progress;
  pose.y=y;
  pose.yaw=bearing+Math.PI*turn;
  pose.speed=speed;
  pose.stride=Math.sin(d*length*tau/1.29)*speed;
  return pose;
}

function batch(scene,geometry,capacity){
  const material=new T.MeshLambertMaterial({vertexColors:true,transparent:true});
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name='Promenade spectators';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const rgba=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  rgba.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('color',rgba);
  mesh.frustumCulled=false;
  mesh.count=0;
  scene.add(mesh);
  return mesh;
}

export function passers(scene,eco){
  const limit=eco?6:9;
  const shell=batch(scene,new T.CylinderGeometry(.87,1,1,7),limit*8);
  const trim=batch(scene,new T.BoxGeometry(),limit*15);
  const round=batch(scene,new T.SphereGeometry(1,6,4),limit*2);
  const layers=[shell,trim,round];
  const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.15);
  const pivot=new T.Object3D(),part=new T.Object3D(),pose={};
  const ink=new T.Color(0x1b2440),black=new T.Color(0x12142b),band=new T.Color(0xf1ba71);
  const shine=new T.Color(0x92fbff);
  const coats=[0xa0435f,0x297979,0x855689,0x3c6797,0xb3744a,0x517563].map(c=>new T.Color(c));
  let alpha=1;
  function put(layer,color,x,y,z,w,h,d,angle=0,roll=0,opacity=1){
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(angle,0,roll);
    part.updateMatrix();
    part.matrix.premultiply(pivot.matrix);
    layer.setMatrixAt(layer.count,part.matrix);
    layer.geometry.attributes.color.setXYZW(layer.count++,color.r,color.g,color.b,alpha*opacity);
  }

  function spectator(index,t) {
    const {x,y,z,yaw,speed,stride}=pose;
    const size=.89+.044*(index%4);
    pivot.position.set(x,y,z);
    pivot.scale.setScalar(size);
    pivot.rotation.y=yaw;
    pivot.updateMatrix();
    const coat=coats[index%coats.length];
    const breath=.014*Math.sin(2.42*t+index);
    const lift=.034*Math.abs(stride);
    const chest=1.053+lift+breath;
    const turn=.034*(1-speed)*Math.sin(1.23*t+index);
    put(round,black,0,.009,0,.41,.009,.265,0,0,.31);
    put(shell,coat,0,chest,0,.243,.561,.182);
    put(shell,ink,0,chest-.217,0,.253,.066,.19);
    put(shell,band,0,chest+.241,0,.225,.063,.193);
    put(trim,band,0,chest+.091,.166,.094,.094,.025,0,.785);
    put(round,coat,turn,chest+.453,-.013,.205,.211,.208);
    put(shell,black,turn,chest+.441,.042,.177,.138,.169);
    put(trim,shine,turn,chest+.445,.21,.128,.021,.012);
    put(trim,coat,0,chest-.034,-.163,.475,.657,.085,.134);
    if(!eco) {
      put(trim,band,0,chest-.317,-.255,.467,.031,.026,.134);
      put(trim,band,0,chest+.095,-.209,.101,.101,.026,.134,.785);
      put(trim,ink,turn,chest+.526,.137,.321,.036,.191);
    }
    for(const s of sides){
      const step=s*stride;
      const arm=-step*.51;
      const footZ=.265*step;
      // Pendulum limbs share a hip/shoulder pivot with their moving ends.
      put(shell,ink,s*.119,.448+lift*.5,footZ*.5,.089,.774,.095,-step*.352);
      put(trim,black,s*.119,.084,footZ+.036,.165,.141,.233);
      put(shell,coat,s*.269,chest+.038,.21*Math.sin(arm),.087,.416,.092,-arm,s*.084);
      put(trim,ink,s*.289,chest-.211,.42*Math.sin(arm)+.035,.13,.187,.134,-arm-.23);
      if(!eco)put(trim,band,s*.279,chest+.205,.019,.147,.028,.162);
    }
  }

  return (t,camera,p,view,reduced)=>{
    for(const mesh of layers)mesh.count=0;
    if(view==='walk'||view==='film'||view==='rail'||view==='vista'){
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const eye=camera.position;
      const dx=eye.x-p.x,dz=eye.z-p.z;
      const groundLength=dx*dx+dz*dz;
      const clock=reduced?0:t;
      let shown=0;
      for(let i=0;i<routes.length&&shown<limit;i++){
        passerPose(i,clock,reduced,pose);
        const point=sphere.center.set(pose.x,.84,pose.z);
        const range=eye.distanceTo(point);
        if(range>36||range<3.6||!frustum.intersectsSphere(sphere))continue;
        // Preserve the player silhouette from every orbit angle. Fade out
        // before a spectator can pass between the camera and the avatar.
        const ox=pose.x-p.x,oz=pose.z-p.z;
        const u=groundLength?clamp((ox*dx+oz*dz)/groundLength,0,1):0;
        const gap=Math.hypot(ox-u*dx,oz-u*dz);
        alpha=smoothstep(gap,1.7,3.54)*smoothstep(range,3.6,6.35)*(1-smoothstep(range,29,36));
        if(alpha<.025)continue;
        spectator(i,clock);
        shown++;
      }
    }
    for(const mesh of layers) {
      mesh.visible=mesh.count>0;
      if(mesh.visible) {
        mesh.instanceMatrix.needsUpdate=true;
        mesh.geometry.attributes.color.needsUpdate=true;
      }
    }
  };
}
