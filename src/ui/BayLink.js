import { terminal } from '../content/StarFerries.js';

export const westBerth=terminal('lanterns');
export const sailingTime=reduced=>reduced?2:7.6;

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

export function linkCamera(cameraGoal,look,aspect,island,elapsed,reduced){
  const progress=elapsed===null?0:reduced?.57:elapsed/sailingTime(false);
  const pose=sailingPose(island,progress),q=pose.progress;
  const radius=Math.max(island?8.2:13.9,Math.min(25,(island?5.8:9.6)/aspect));
  const angle=island?.16+.89*q:.53-.84*q;
  const aim=island?-1.57:-.45;
  cameraGoal.set(pose.x+Math.sin(angle)*radius,2.4+(island?.86:1.75)+q*2.35,
    pose.z+Math.cos(angle)*radius);
  look.set(pose.x,aim-(aspect<.85?.2:.052)*radius,pose.z-.54);
  return {pose,from:westBerth};
}
