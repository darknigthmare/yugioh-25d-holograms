import * as T from 'three';
import { commuter,commuterMaterial } from './TravellerPasser.js';
import { districts } from '../content/StarTransit.js';
import { basinCentres,terraces } from '../content/StarWalkways.js';

const {smoothstep,clamp}=T.MathUtils;
const tau=Math.PI*2;
const sides=[-1,1];
const routes=[];

// Short promenades confined to the margins of the paved areas. No route
// crosses a duelist's dais, a station entrance, or the axis of a bridge.
function walkRoute(i,x,z,endX,endZ,y=0){
  const length=Math.hypot(endX-x,endZ-z);
  const bearing=Math.atan2(endX-x,endZ-z);
  const duration=length/(.99+.07*(i%4))+.65;
  const pause=2.53+.67*(i%5);
  return {x,z,endX,endZ,y,bearing,length,duration,pause};
}
function promenade(...args){
  routes.push(walkRoute(routes.length,...args));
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

// Keep the club turnstiles, exhibits and all three ceremonial circles clear.
for(const s of sides){
  promenade(s*7.75,24.09,s*7.76,31.43,.023);
  promenade(s*9.22,34.07,s*8.01,42.09,.023);
  promenade(s*5.01,36.64,s*5.51,43.53,.023);
  promenade(s*5.11,25.39,s*5.21,31.13,.023);
}
for(const x of basinCentres){
  for(const s of sides)promenade(x+s*2.88,-58.56,x+s*10.56,-58.94,.035);
  if(Math.abs(x)===54){
    for(const s of sides)promenade(x+s*1.94,-38.1,x+s*1.94,-22.6,.035);
  }
}

// Clock Square. The two aisles lead to the café and do not cross the
// circular basin, the duelists' mat or its southern camera line.
promenade(92.91,15.92,92.89,24.26);
promenade(77.39,26.86,90.88,27.18);
promenade(78.71,30.16,77.49,40.86);
promenade(96.49,29.24,96.67,39.63);
promenade(96.19,42.38,95.91,49.81);
promenade(77.55,43.32,78.44,49.84);

// Two passing lanes on either side of the main tank. The south axis
// stays clear for the photographers, the glass and the Duel.
for(const side of sides){
  promenade(-87+side*10.19,27.817,-87+side*9.944,38.347);
  promenade(-87+side*9.046,41.012,-87+side*9.936,50.142);
}

export const passerCount=routes.length;

// Sample both animation and translation from the absolute clock. The
// easing of each footfall slows to zero during the stop and half-turn.
export function passerPose(index,t,reduced=false,pose={},paths=routes){
  const {x,z,endX,endZ,y,bearing,length,duration,pause}=paths[index];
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
  const phase=d*length*tau/1.29;
  pose.stride=Math.sin(phase)*speed;
  pose.swing=Math.cos(phase)*speed;
  return pose;
}

function batch(scene,geometry,capacity,material){
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name='Promenade spectators';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(const name of ['color','pace']){
    const values=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    geometry.setAttribute(name,values.setUsage(T.DynamicDrawUsage));
  }
  mesh.frustumCulled=false;
  mesh.count=0;
  scene.add(mesh);
  return mesh;
}

export function passers(scene,eco,options={}){
  const paths=options.routes?.map(({x,z,endX,endZ,y},i)=>walkRoute(i,x,z,endX,endZ,y))??routes;
  const limit=eco?6:9;
  const material=commuterMaterial();
  material.forceSinglePass=true;
  const layers=[0,1,2].map(style=>batch(scene,commuter(style,eco),limit,material));
  const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.15);
  const pivot=new T.Object3D(),pose={};
  const coats=[0xa0435f,0x297979,0x855689,0x3c6797,0xb3744a,0x517563,0xb49b66].map(c=>new T.Color(c));
  function spectator(index,t,alpha){
    const {x,y,z,yaw,speed,stride,swing}=pose;
    const size=.92+.044*(index%4);
    const mesh=layers[index%3],i=mesh.count++;
    const coat=coats[index%coats.length];
    const breath=.009*Math.sin(2.42*t+index);
    const lift=.02*Math.abs(swing)-.047*stride*stride-.018*speed+breath;
    const turn=.32*(1-speed)*Math.sin(1.23*t+index);
    pivot.position.set(x,y,z);
    pivot.scale.set(.89+.048*(index%5),size,size);
    pivot.rotation.y=yaw;
    pivot.updateMatrix();
    mesh.setMatrixAt(i,pivot.matrix);
    mesh.geometry.attributes.color.setXYZW(i,coat.r,coat.g,coat.b,alpha);
    mesh.geometry.attributes.pace.setXYZW(i,stride,swing,lift,turn);
  }

  return (t,camera,p,view,reduced)=>{
    for(const mesh of layers)mesh.count=0;
    if(view==='walk'||view==='film'||view==='rail'||view==='vista'||view==='postcard'){
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const eye=camera.position;
      const dx=eye.x-p.x,dz=eye.z-p.z;
      const groundLength=dx*dx+dz*dz;
      const clock=reduced?0:t;
      let shown=0;
      for(let i=0;i<paths.length&&shown<limit;i++){
        passerPose(i,clock,reduced,pose,paths);
        const point=sphere.center.set(pose.x,pose.y+.84,pose.z);
        const range=eye.distanceTo(point);
        if(range>36||range<3.6||!frustum.intersectsSphere(sphere))continue;
        // Preserve the player silhouette from every orbit angle. Fade out
        // before a spectator can pass between the camera and the avatar.
        const ox=pose.x-p.x,oz=pose.z-p.z;
        const u=groundLength?clamp((ox*dx+oz*dz)/groundLength,0,1):0;
        const gap=Math.hypot(ox-u*dx,oz-u*dz);
        const alpha=smoothstep(gap,1.7,3.54)*smoothstep(range,3.6,6.35)*(1-smoothstep(range,29,36));
        if(alpha<.025)continue;
        spectator(i,clock,alpha);
        shown++;
      }
    }
    for(const mesh of layers) {
      mesh.visible=mesh.count>0;
      if(mesh.visible) {
        const {color,pace}=mesh.geometry.attributes;
        for(const a of [mesh.instanceMatrix,color,pace]){
          a.clearUpdateRanges();
          a.addUpdateRange(0,mesh.count*a.itemSize);
          a.needsUpdate=true;
        }
      }
    }
  };
}
