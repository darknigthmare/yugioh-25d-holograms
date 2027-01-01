import * as T from 'three';
import { aquarium,aquariumGate,aquariumLagoon,aquariumWindow,inAquarium,lagoon,tank } from '../content/StarAquarium.js';
import { marine } from './StarMarine.js';
import { pools } from './StarAquariumPools.js';
import { workshop } from './StarRelief.js';
import { stadiumMetal } from './StarAquariumMetal.js';
import { aquaticFoundations,aquaticWorks } from './StarAquariumShell.js';
import { grandstand } from './TravellerSeats.js';
import { galleryTime } from './StarAquariumLens.js';
import { aquariumAtlas } from './StarAquariumPrints.js';
import { roomClip } from './StarRoomClip.js';
import { bridgeEntrance } from './StarBridges.js';

export { aquariumCamera } from './StarAquariumLens.js';

const {x,z}=tank;

// All four sides of a frustum cross the same slice of camera depth
// behind the glass. Convexity then guarantees the entire projected frame
// is inside the tank. Leave the far plane alone on an exposed corner.
function tankRange(){
  const ray=new T.Vector3(),forward=new T.Vector3(),sides=[-1,1];
  return roomClip(null,(camera,view)=>{
    if(view!=='aquarium'&&view!=='walk'&&view!=='photo'&&view!=='survey')return false;
    const p=camera.position,pool=p.z>30?tank:lagoon;
    const u=p.x-pool.x,v=p.z-pool.z;
    if(p.y<.34||p.y>pool.surface-.13||Math.abs(u)>pool.rx+.7||Math.abs(v)>pool.rz+2.32)return false;
    camera.updateMatrixWorld();
    camera.getWorldDirection(forward);
    const rx=pool.rx-.034,rz=pool.rz-.034;
    const r=u/rx,s=v/rz;
    let enter=camera.near+.034,leave=Infinity;
    for(const i of sides)for(const j of sides){
      ray.set(i,j,.4).unproject(camera).sub(p);
      ray.divideScalar(ray.dot(forward));
      const a=ray.x/rx,b=ray.z/rz;
      const k=a*a+b*b,h=r*a+s*b,d=h*h-k*(r*r+s*s-1);
      if(k<1e-7||h>=0||d<0)return false;
      enter=Math.max(enter,(-h-Math.sqrt(d))/k);
      leave=Math.min(leave,(-h+Math.sqrt(d))/k);
      // Below the sill the edge is solid down to the opaque quay.
      // The sky can only show above the top of the tank.
      if(ray.y>0)leave=Math.min(leave,(pool.surface-.061-p.y)/ray.y);
      if(enter>=leave)return false;
    }
    return true;
  },camera=>{
    const p=camera.position,pool=p.z>30?tank:lagoon;
    const widest=Math.hypot(forward.x*pool.rx,forward.z*pool.rz);
    return .28+widest+forward.x*(pool.x-p.x)+forward.z*(pool.z-p.z)+
      forward.y*((forward.y>0?pool.surface:pool.floor)-p.y);
  });
}

// Drop whole spectators outside the actual picture. One immutable copy
// per section keeps the cheering poses stable as other people are culled.
function audience(root){
  const view=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.1);
  const banks=root.children.map(mesh=>{
    const poses=mesh.instanceMatrix.array,paint=mesh.instanceColor.array;
    mesh.computeBoundingSphere();
    return {mesh,poses,paint,original:poses.slice(),colors:paint.slice(),ids:new Int16Array(mesh.count).fill(-1)};
  });
  return camera=>{
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh,poses,paint,original,colors,ids} of banks){
      if(!mesh.visible)continue;
      let n=0,dirty=false;
      for(let i=0;i<ids.length;i++){
        sphere.center.fromArray(original,16*i+12);
        sphere.center.y+=.39;
        if(!view.intersectsSphere(sphere))continue;
        if(ids[n]!==i){
          poses.set(original.subarray(i*16,i*16+16),n*16);
          paint.set(colors.subarray(i*3,i*3+3),n*3);
          ids[n]=i;
          dirty=true;
        }
        n++;
      }
      if(dirty)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
      mesh.count=n;
      mesh.visible=n>0;
    }
  };
}

function tankContact(ray,pool,margin=0){
  const rx=pool.rx+margin,rz=pool.rz+margin;
  const a=(ray.origin.x-pool.x)/rx,b=(ray.origin.z-pool.z)/rz;
  const u=ray.direction.x/rx,v=ray.direction.z/rz;
  const k=u*u+v*v,h=a*u+b*v,c=a*a+b*b-1,d=h*h-k*c;
  // Clip against both the ellipse and the vertical slab. A tap on
  // the top is valid even when looking straight down into the tank.
  let enter=0,leave=Infinity;
  if(k>1e-12){
    if(d<0)return Infinity;
    const root=Math.sqrt(d);
    enter=Math.max(enter,(-h-root)/k);
    leave=(-h+root)/k;
  }else if(c>0)return Infinity;
  const roof=pool.surface+.06+margin,y=ray.origin.y,dy=ray.direction.y;
  if(dy){
    const base=-y/dy,top=(roof-y)/dy;
    enter=Math.max(enter,dy>0?base:top);
    leave=Math.min(leave,dy>0?top:base);
  }else if(y<0||y>roof)return Infinity;
  return enter<=leave?enter:Infinity;
}

function obstacleRange(){
  const walls=[],hit=new T.Vector3();
  const block=(x1,x2,z1,z2)=>walls.push(new T.Box3(
    new T.Vector3(x1-.121,-2,z1-.121),new T.Vector3(x2+.121,33,z2+.121)));
  block(-90.384,-75.24,15.224,19.713);
  block(-81.238,-75.241,19.712,24.973);
  block(-98.988,-98.762,19,51.42);
  block(-75.251,-75.067,25.15,51.42);
  for(const s of [-1,1]){
    const u=aquariumGate.x+s*2.929;
    block(u-.41,u+.41,17.716,19.006);
  }
  return ray=>{
    let distance=Infinity;
    for(const wall of walls)if(ray.intersectBox(wall,hit)){
      distance=Math.min(distance,ray.origin.distanceTo(hit));
    }
    return distance;
  };
}

function shoulder(wall){
  const ray=new T.Ray(),{smoothstep}=T.MathUtils;
  return (p,eye,aim,pitch=0)=>{
    if(p.x< -104||p.x> -68||p.z<7||p.z>52)return;
    const inside=inAquarium(p);
    if(!inside&&!(p.z<=aquariumGate.z&&eye.z>aquariumGate.z))return;
    const span=Math.hypot(eye.x-p.x,eye.z-p.z);
    if(inside&&span>1.3&&aim){
      // Looking across the ring, the hero should not hide the opponent.
      const bearing=(eye.z-p.z)/span;
      const face=smoothstep(bearing,.931,.995)*(1-smoothstep(Math.abs(p.x-x),.75,2.77));
      const engaged=smoothstep(p.z,aquarium.z-.3,aquarium.z+1.63)*
        (1-smoothstep(p.z,aquarium.z+4.41,aquarium.z+6.04));
      const step=face*engaged*smoothstep(span,2.2,5.75);
      eye.x+=step*1.905;
      aim.x+=step*.131;
      aim.y+=step*.221*(1-smoothstep(Math.abs(pitch),.066,.378));
    }
    // Test the whole boom, especially on tall phones where the lens
    // itself can end up beyond both the portal and the elevated seats.
    const minZ=Math.min(p.z,eye.z),maxZ=Math.max(p.z,eye.z);
    const minX=Math.min(p.x,eye.x),maxX=Math.max(p.x,eye.x);
    bridgeEntrance(p,eye,aquariumGate);
    if(minZ<14.856&&minX< -98.17)eye.y=Math.min(4.527,eye.y);
    if(minZ<20.584&&maxZ>16.83&&minX< -89.57&&maxX> -98.43)eye.y=Math.min(3.113,eye.y);
    if(minZ<25.969&&maxZ>21.83&&minX< -80.8)eye.y=Math.min(3.072,eye.y);
    if(minZ<25.02&&maxZ>21.65&&minX< -97.18)eye.y=Math.min(2.392,eye.y);
    if(minZ<50.916&&maxZ>25.55&&(minX<x-8.42||maxX>x+8.42))
      eye.y=Math.min(5.741,eye.y);
    if(eye.z>51.8)eye.y=Math.max(1.37,eye.y);
    ray.origin.set(p.x,1.595,p.z);
    const length=ray.direction.subVectors(eye,ray.origin).length();
    if(length<.1)return;
    ray.direction.divideScalar(length);
    const end=Math.min(length,tankContact(ray,tank,.196),tankContact(ray,lagoon,.189),
      Math.max(.092,wall(ray)-.078));
    if(end<length)ray.at(end,eye);
    // At the narrow gap between the tanks, ease through the standard
    // first-person threshold before the hero fills the entire screen.
    const room=Math.hypot(eye.x-p.x,eye.z-p.z);
    if(inside&&room>1.23&&room<2.73){
      const desired=1.23+(room-1.23)*smoothstep(room,1.956,2.73);
      eye.lerp(ray.origin,1-desired/room);
    }
  };
}

function attraction(wall){
  const corner=(a,b,c)=>new T.Vector3(x+a,b,aquarium.z+c);
  const field=new T.Box3(corner(-1.48,0,-1.08),corner(1.48,2.23,1.08));
  const floor=new T.Plane(new T.Vector3(0,1,0),-.009),hit=new T.Vector3();
  return (ray,p)=>{
    if(!inAquarium(p))return;
    const basin=tankContact(ray,tank),nursery=tankContact(ray,lagoon);
    let duel=Infinity;
    if(!field.containsPoint(ray.origin)&&ray.intersectBox(field,hit))duel=ray.origin.distanceTo(hit);
    if(ray.intersectPlane(floor,hit)&&Math.hypot(hit.x-x,hit.z-aquarium.z)<3.825)
      duel=Math.min(duel,ray.origin.distanceTo(hit));
    const nearest=Math.min(basin,nursery,duel);
    if(nearest>=wall(ray))return;
    return nearest===duel?aquarium:nearest===nursery?aquariumLagoon:aquariumWindow;
  };
}

function arena(root,eco,noise){
  const water=pools(root,eco,noise);
  const metal=stadiumMetal(eco,noise),main=workshop(eco),finish=workshop(eco);
  const panels=[];
  const seats=aquaticWorks(main,finish,(...p)=>panels.push(p));
  const stand=new T.Mesh(main.geometry(),metal.material),trim=new T.Mesh(finish.geometry(),metal.material);
  stand.name='Aquarium · tribunes couvertes';
  trim.name='Aquarium · gradins et balustrades';
  root.add(stand,trim);
  return {root,trim,panels,metal,water,seats};
}

function signs(root,eco,panels,jobs){
  const prints=aquariumAtlas(root,eco,jobs);
  for(const panel of panels)prints.panel(...panel);
  return prints.finish();
}

function spectators(viewers,seats,eco){
  return {viewers,crowd:grandstand(viewers,seats,eco),trimSeats:audience(viewers)};
}

export function aquaticStadium({scene,add,eco,reduced,noise,exhibits,stream}){
  aquaticFoundations(add);
  const limit=tankRange(),wall=obstacleRange();
  const range=eco?84:126,near=eco?36:55;
  const bounds={center:[x,3,z],radius:29,range};
  const shell=stream?.area(scene,'aquarium',root=>arena(root,eco,noise),bounds);
  // From across the bay only the silhouette is discernible. The large
  // print atlas owns a separate range, between the shell and the crowd.
  const prints=stream?.area(scene,'affiches-aquarium',(root,jobs)=>signs(root,eco,current.panels,jobs),
    {...bounds,range:eco?69:101});
  const wildlife=stream?.area(scene,'lagon',root=>marine(root,eco,{tank,lagoon}),{...bounds,range:near});
  const seats=stream?.area(scene,'gradins',root=>spectators(root,current.seats,eco),{...bounds,range:near});
  // A standalone scene (for example the geometry inspector) owns all
  // modules directly, without a streaming stage or active camera.
  let current,localFish,localSeats,localSigns,time=0;
  if(!stream){
    const root=new T.Group(),viewers=new T.Group();
    root.name='Stade aquatique';
    scene.add(root);
    current=arena(root,eco,noise);
    localSigns=signs(root,eco,current.panels,exhibits);
    localFish=marine(root,eco,{tank,lagoon});
    root.add(viewers);
    localSeats=spectators(viewers,current.seats,eco);
  }
  return {
    prepare(p){
      if(!stream||!p||!inAquarium(p))return;
      current=shell(true,null,true);
      prints(true,null,true);
    },
    limit,
    clip(camera,view,submerged=!!limit(camera,view)){
      // A gallery wholly inside the pool never needs the spectators
      // behind the opaque rear wall. Build their meshes only on a return.
      const visible=!!current?.root.visible&&current.trim.visible&&!submerged;
      const group=stream?seats(visible,camera.position):localSeats;
      if(!group)return;
      group.viewers.visible=visible;
      if(!visible)return;
      group.crowd(time,camera.position);
      group.trimSeats(camera);
    },
    draw(t,eye,night,weather,view,elapsed,focus,liveCourt=false){
      if(stream)current=shell(true,eye);
      const distance=Math.hypot(eye.x-x,eye.z-z,eye.y-3);
      const detailed=!!current&&distance<near;
      const fish=stream?wildlife(detailed,eye):localFish;
      const labels=stream?prints(!!current,eye):localSigns;
      if(!current)return;
      const {root,trim,metal,water}=current;
      root.visible=distance<range;
      if(!root.visible)return;
      const active=view==='aquarium'&&focus?.panel===1||(view==='photo'||view==='survey')&&focus?.shot==='aquarium';
      trim.visible=detailed;
      labels?.(distance);
      time=reduced?0:t;
      metal.draw(time,night,weather,liveCourt);
      water(time,night,weather);
      if(!fish)return;
      const gallery=galleryTime(view,focus);
      fish(gallery??t,{near:detailed,reduced:gallery==null&&reduced,show:active?elapsed:null,night,distance});
    },
    camera:shoulder(wall),
    pick:attraction(wall)
  };
}
