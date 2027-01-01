import { valleys } from './StarValley.js';
import { docks } from './StarWalkways.js';
import { bowStation } from './StarFerries.js';

// Each beacon floats off the south bank opposite its valley. The boat
// is a little over ten metres long. Reserve room for a full turn at the
// quay, at both breakwaters and inside the southern channel.
const moorings=[[-111,80],[-81,92],[-27,77],[23,91],[71,78],[112,91]];
export const beacons=valleys.map((field,index)=>{
  const [x,z]=moorings[index];
  return {index,kind:'buoy',field,id:field.id,title:field.title,hue:field.hue,x,z};
});
export const berths=docks.map((dock,index)=>({dock,kind:'berth',id:dock.id,title:dock.title,x:dock.x,z:66.25,index}));
export const channel={kind:'pass',id:'strait',x:-56,z:165,title:'Passe du détroit'};
export const marks=[...beacons,...berths,channel];
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
const turnAt={x:-58,z:86};
const reach=4.8;
const fairway=(x,z)=>x>=-79&&x<=-37&&z>=61&&z<=169;
export function afloat({x,z}){
  return x>=-148&&x<=148&&z>=61&&(z<=99||fairway(x,z));
}
export function launchAt(dock){
  const home=berths.find(b=>b.dock===dock);
  if(!home)return null;
  return {from:dock,pose:{x:home.x,z:home.z,yaw:0,speed:0},speed:0,turn:0,
    course:0,target:null,destination:null,deck:false,blocked:false};
}
export function arrivedMark(sea){
  return marks.find(b=>gap(sea.pose,b)<(b.kind==='buoy'?9.5:b===channel?9:reach));
}
export function seaGoal(sea,state){
  let nearest=channel,best=Infinity;
  for(const b of beacons){
    if(state.sounding?.includes(b.id))continue;
    const remaining=seaDistance(sea,b);
    if(remaining<best){nearest=b;best=remaining;}
  }
  return nearest;
}
// A leg between the inner basin and the deep channel must turn only
// after the stern has cleared the wall. The two legs are each wholly
// inside one convex region. Use the same turn to guide the compass.
export function nextLeg(sea,mark){
  if(sea.destination===mark&&sea.target)return sea.target;
  const a=sea.pose;
  if((a.z>99||mark.z>99)&&!(fairway(a.x,a.z)&&fairway(mark.x,mark.z)))return turnAt;
  return mark;
}
export function seaCourse(sea,mark){
  if(!sea||mark&&!marks.includes(mark))return false;
  sea.destination=mark||null;
  sea.target=null;
  sea.turn=0;
  sea.blocked=false;
  if(!mark){sea.speed=sea.pose.speed=0;return true;}
  // Cut reverse thrust before aiming the launch at the new course.
  if(sea.speed<0)sea.speed=sea.pose.speed=0;
  sea.target=nextLeg(sea,mark);
  return true;
}
export function seaCamera(eye,aim,aspect,sea){
  const {pose,course=pose.yaw}=sea;
  const slim=clamp((1.22-aspect)/.84,0,1);
  const a=sea.deck?pose.yaw:course;
  const x=Math.sin(a),z=Math.cos(a);
  const offset=sea.deck?bowStation:-10.44-5.56*slim;
  const altitude=sea.deck?1.39:5.56+slim*1.44;
  eye.set(pose.x+x*offset,altitude,pose.z+z*offset);
  aim.set(pose.x+x*(sea.deck?13:5.8),sea.deck?-.67:1.04+slim*.39,pose.z+z*(sea.deck?13:5.8));
  if(!sea.deck){
    // Clip the chase camera before it can enter the quay or a harbour wall.
    const bank=(u,v)=>u>=-157&&u<=157&&v>55.25&&(v<103||u>=-84&&u<=-32);
    for(let d=-1;;d=Math.max(d-.4,offset)){
      if(d===offset&&bank(eye.x,eye.z))break;
      if(bank(pose.x+x*d,pose.z+z*d))continue;
      const clear=d+.48;
      const h=4.74+(altitude-4.74)*clear/offset;
      eye.set(pose.x+x*clear,h,pose.z+z*clear);
      break;
    }
  }
}
// Manual helm and automatic approach use the same waterline and speed
// limits. Substeps prevent crossing corners during a slow frame.
export function steer(sea,seconds,throttle=0,helm=0){
  if(!(seconds>0)||!Number.isFinite(seconds))return;
  const p=sea.pose;
  if(throttle||helm)sea.target=sea.destination=null;
  sea.blocked=false;
  seconds=Math.min(seconds,.45);
  while(seconds>1e-8){
    const dt=Math.min(seconds,1/60);
    seconds-=dt;
    const target=sea.target;
    let u=clamp(throttle,-1,1)*18;
    let turn=-clamp(helm,-1,1)*1.76;
    let bearing=p.yaw;
    if(target){
      const offset=gap(p,target),radius=target.kind==='buoy'?7.26:target.kind==='pass'?4.5:target===turnAt?1.25:1.65;
      if(offset<=radius){
        sea.speed=p.speed=sea.turn=0;
        if(target===turnAt){sea.target=sea.destination;continue;}
        sea.target=sea.destination=null;
        return target;
      }
      bearing=Math.atan2(target.x-p.x,target.z-p.z);
      const difference=wrap(bearing-p.yaw);
      turn=clamp(difference*6,-2.14,2.14);
      u=Math.abs(difference)>.27?0:Math.min(18,Math.max(3,Math.sqrt(40*(offset-radius))));
    }
    sea.turn+=(turn-sea.turn)*(1-Math.exp(-dt*10));
    p.yaw=wrap(p.yaw+sea.turn*dt);
    sea.speed+=clamp(clamp(u,-7,18)-sea.speed,-21*dt,dt*13);
    if(target&&u===0)sea.speed=0;
    const distance=dt*sea.speed;
    const direction=target?bearing:p.yaw;
    const x=p.x+Math.sin(direction)*distance,z=p.z+Math.cos(direction)*distance;
    if(afloat({x,z})){p.x=x;p.z=z;}
    else{
      if(afloat({x,z:p.z}))p.x=x;
      if(afloat({x:p.x,z}))p.z=z;
      sea.speed*=.68;
      sea.blocked=true;
    }
    p.speed=Math.abs(sea.speed)/18;
    sea.course=wrap(sea.course+wrap(p.yaw-sea.course)*(1-Math.exp(-dt*5.7)));
  }
}

export function approachAngle(boat,point){
  return wrap(Math.atan2(point.x-boat.x,point.z-boat.z)-boat.yaw);
}
function seaDistance(sea,v){
  const first=nextLeg(sea,v);
  return gap(sea.pose,first)+gap(first,v);
}
export const rangeTo=(sea,v)=>Math.round(seaDistance(sea,v));
