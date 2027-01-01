import { bowStation,terminal } from '../content/StarFerries.js';

export const westBerth=terminal('lanterns');
export const sailingTime=reduced=>reduced?2:7.6;

// The first victory sends the ferry out. The second follows it back in.
// The travelling camera and its wake share the exact same curve. Both
// shots can also be replayed from the city notebook without moving anyone.
export function finalCrossing(eye,aim,heat,elapsed,reduced,aspect,island){
  const u=reduced?.71:Math.max(0,Math.min(1,elapsed/8.4));
  const arrival=heat.leg===2;
  const pose=sailingPose(island,arrival?1-u:u);
  const side=heat.signal==='lamp'?-1:1;
  pose.speed*=reduced?0:1;
  if(arrival)pose.yaw+=Math.PI;
  const scale=pose.scale||1,r=scale*Math.max(12.45,7.36/aspect);
  const a=side*(.43+.75*Math.sin(Math.PI*u));
  const y=island?-1.35:-.37;
  const over=heat.signal==='lamp'?1:0;
  eye.set(pose.x+Math.sin(a)*r,y+scale*(5.32+u*3.71+over*2.85),pose.z+Math.cos(a)*r);
  aim.set(pose.x,y-r*(aspect<.85?.19:.132),pose.z-1.11*scale);
  return {pose,from:westBerth};
}

// A collar of open water surrounds the city terraces. The curve leaves the
// pontoon parallel to its edge, then turns away from both the quay and taxis.
// In the strait the launch keeps to the marked lane between the two tall ships.
export function sailingPose(island,u){
  const elapsed=Math.max(0,Math.min(1,u));
  const q=elapsed*elapsed*(1.72-.72*elapsed);
  const speed=Math.min(1,elapsed*3.1);
  if(island)return {x:0,z:20.4+q*19.4,scale:.54,yaw:0,speed,progress:q};
  const turn=Math.min(q*2,1)*Math.PI*.5;
  return {x:westBerth.x+12.6*Math.sin(turn),z:56.44+12.6*(1-Math.cos(turn))+Math.max(0,q-.5)*12.6*Math.PI,
    yaw:Math.PI*.5-turn,speed,progress:q};
}

// A lookout position at the bow. Keep the angular amplitude small even
// in portrait, with a clear view over the mooring lights at the front.
export function bowCamera(eye,aim,pose,island,aspect){
  const scale=pose.scale||1,x=Math.sin(pose.yaw),z=Math.cos(pose.yaw);
  const height=island?-2.37:-1.24;
  const h=height+scale*2.52;
  eye.set(pose.x+x*bowStation*scale,h,pose.z+z*bowStation*scale);
  const horizon=aspect<.84?.285:.19;
  aim.set(pose.x+x*13*scale,h-horizon*10*scale,pose.z+z*13*scale);
}
export function linkCamera(cameraGoal,look,aspect,island,elapsed,reduced,deck=null){
  const progress=elapsed===null?0:reduced?.57:elapsed/sailingTime(false);
  const pose=sailingPose(island,progress),q=pose.progress;
  // An explicit choice takes precedence over the arrival cut. On the
  // outward leg the quay and the channel share one line of travel.
  if(elapsed!=null&&(deck??(!reduced&&progress>.67))){
    bowCamera(cameraGoal,look,pose,island,aspect);
    return {pose,from:westBerth};
  }
  const radius=Math.max(island?8.2:13.9,Math.min(25,(island?5.8:9.6)/aspect));
  const angle=island?.16+.89*q:.53-.84*q;
  const aim=island?-1.57:-.45;
  cameraGoal.set(pose.x+Math.sin(angle)*radius,2.4+(island?.86:1.75)+q*2.35,
    pose.z+Math.cos(angle)*radius);
  look.set(pose.x,aim-(aspect<.85?.2:.052)*radius,pose.z-.54);
  return {pose,from:westBerth};
}
