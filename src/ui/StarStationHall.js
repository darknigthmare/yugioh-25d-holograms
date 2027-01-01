import * as T from 'three';
import { stationBuilding } from './StarStationBuilding.js';
import { boardingZ,platformEdge,platformY,topZ,stationTrain,stationHeight,inStation,flight,landing,stationDesk }
  from '../content/StarStation.js';
import { doorPositions } from './StarCityMonorail.js';
import { passers } from './StarPassers.js';

const deck=64;
const {smoothstep}=T.MathUtils;

// Keep waiting passengers out of the ticket lanes, the top landing
// and the gap in front of each door.
const routes=[[-7.18,7.23,-6.76,13.7],[7.38,11.38,6.18,6.86],
  [-5.62,8.35,-1.98,10.26],[1.68,13.96,6.87,13.28],
  [-7.17,1.22,-1.78,1.77],[5.49,1.75,7.73,2.1],
  [-8.31,-14.56,6.46,-14.52],[7.81,-12.15,20.78,-12.67],
  [-21.82,-15.38,-9.41,-15.77],[17.31,-14.21,26.83,-14.66],
  [-26.6,-12.47,-12.23,-12.53],[8.71,-16.39,4.76,-16.6],
  [-6.88,-16.88,-10.51,-16.55],[22.75,-16.38,19.22,-16.53]]
  .map(([x,z,endX,endZ])=>({x,z,endX,endZ,y:deck+(z<topZ?platformY:0)+.032}));

// Shorten the shoulder camera at the curtain wall, the train and the
// staircase parapet. Give the avatar headroom when looking uphill.
export function stationCamera(focus,camera,eye,aim,hero){
  const {x,z,y,yaw,pitch,first,entering}=focus;
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const clamp=T.MathUtils.clamp;
  const short=camera.aspect<.87;
  let arm=first?0:short?5.28:4.72;
  if(entering)arm*=1-smoothstep(entering.time,.24,.89)*.62;
  for(let d=.16;d<arm;d+=.125){
    const u=x+sin*d,v=z+cos*d;
    const side=Math.abs(u),overFlights=v>topZ-.544&&v<.204;
    // Keep the entire arm on the near side of the platform displays
    // and the ends of the escalators, even when panning diagonally.
    const platformWall=v>topZ-.868&&v<topZ+.203&&side>5.737;
    const atLip=v>topZ-.632&&v<topZ+.146&&(side>5.56||Math.abs(side-3.652)<.27);
    if(v>16.62||v<platformEdge+.157||side>(v<topZ?28.69:8.077)||
      atLip||platformWall||overFlights&&(side>5.708||Math.abs(side-3.225)<.445)){
      arm=Math.max(0,d-.21);
      break;
    }
  }
  const backZ=z+arm*cos;
  const behind=stationHeight(backZ);
  const head=first?1.855:1.75;
  let h=y+head+arm*(.192+pitch);
  h=Math.max(behind+1.518,h);
  h=Math.min(h,behind+(backZ>0?3.14:3.417));
  const climb=stationHeight(z-cos*2.39)-y;
  const tilt=clamp(climb,-.813,1.1);
  const span=arm+2.39;
  let angle=Math.atan2(y+head+tilt-2.39*pitch-h,span);
  // Keep the whole silhouette on screen even when the lower landing is
  // almost a storey below the avatar, or when descending backwards.
  hero.root.visible=arm>1.8;
  if(hero.root.visible){
    const radius=short?.537:.458;
    angle=clamp(angle,Math.atan2(y+2.22-h,arm)-radius,Math.atan2(y-h,arm)+radius);
  }
  eye.set(x+sin*arm,deck+h,z+cos*arm);
  aim.set(x-sin*2.39,deck+h+span*Math.tan(angle),z-cos*2.39);
  hero.root.position.set(x,deck+y+.043,z);
  hero.root.rotation.y=focus.bearing;
}

// Intersect the actual sloping flights rather than picking a point on
// street level 64 m below them. The wall of the train leads to its door.
export function stationPick(ray,pose){
  const a=ray.origin,r=ray.direction;
  let best=Infinity,point;
  if(r.x){
    const x=r.x>0?8.63:-8.73;
    const t=(x-a.x)/r.x,y=a.y-deck+r.y*t;
    const desk=stationDesk({x,z:a.z+r.z*t});
    if(desk&&t>0&&y>.1&&y<4.2&&a.z>3.1)return desk;
  }
  if(pose?.open===1&&r.z<0){
    const t=(platformEdge-a.z)/r.z,x=a.x+t*r.x;
    const h=a.y-deck+r.y*t-stationHeight(platformEdge);
    if(t>0&&h>0&&h<2.77){
      const door=doorPositions.find(d=>Math.abs(d-x)<1.07);
      if(door!=null)return {x:door,z:boardingZ};
    }
  }
  for(const [near,far] of [[15,0],[0,-flight],[-flight,-flight-landing],[-flight-landing,topZ],[topZ,platformEdge]]){
    const slope=(stationHeight(near)-stationHeight(far))/(near-far);
    const t=(deck+stationHeight(near)-a.y+slope*(a.z-near))/(r.y-slope*r.z);
    if(t<=0||t>=best||!Number.isFinite(t))continue;
    const x=a.x+r.x*t,z=a.z+r.z*t;
    if(z<far||z>near||!inStation({x,z}))continue;
    best=t;
    point={x,z};
  }
  return point;
}

export function stationHall(scene,eco,reduced,city=scene){
  let hall,update,pose,group,walk;
  function draw(view,focus,camera,eye,aim,hero,t,elapsed,night=0){
    if(view!=='concourse'){
      if(hall)hall.visible=group.visible=false;
      return;
    }
    if(!hall){
      hall=new T.Group();
      hall.name='Centre · gare haute';
      hall.position.y=deck;
      scene.add(hall);
      update=stationBuilding(hall,eco,city);
      group=new T.Group();
      group.name='Centre · voyageurs';
      scene.add(group);
      walk=passers(group,eco,{routes});
    }
    hall.visible=group.visible=true;
    pose=stationTrain(focus);
    update(focus,pose,reduced?0:t,night);
    stationCamera(focus,camera,eye,aim,hero);
    hero.update(t,focus.walk,false);
  }
  return {draw,pick:ray=>stationPick(ray,pose),walkers:(t,camera,p)=>walk(t,camera,p,'walk',reduced)};
}
