import { MathUtils,Vector3 } from 'three';
import { aquarium,lagoon,tank } from '../content/StarAquarium.js';
import { breach } from './StarMarineOrca.js';
import { rayPoint } from './StarMarineLife.js';

const {smoothstep,clamp,lerp}=MathUtils;
const {x,z}=tank;
const pose={};
const ray=new Vector3();

// Each display opens with the school crossing the glass. The free walk
// keeps its own clock, as does the numbered jump on the other side.
export function galleryTime(view,focus){
  if((view==='photo'||view==='survey')&&focus?.shot==='lagoon')return 1.27;
  if(view!=='aquarium')return null;
  const phase=focus?.phase??0;
  if(focus?.panel===2)return 1.27+phase;
  if(focus?.panel===0)return (focus.rays?11.68:2)+phase;
  return null;
}

export function aquariumFov(focus,aspect){
  if(aspect<.84)return 65;
  if(focus.panel===0)return focus.rays?39:49;
  if(focus.panel===2)return 48;
  // Keep the horizon in the upper third at the start. Give the flukes
  // room to clear the water before tightening around the second breath.
  const t=focus.time;
  return 39+16*smoothstep(t,1.05,2.4)-19*smoothstep(t,4.77,6.2);
}

export function aquariumCamera(eye,aim,mobile,time,focus={},aspect=1.6){
  const t=clamp(time??3.3,0,8),u=smoothstep(t,0,8);
  const narrow=clamp(1.38/aspect-1,0,1.7);
  switch(focus.panel){
    case 0:
      if(focus.rays){
        const seconds=galleryTime('aquarium',focus);
        rayPoint(seconds,0,ray);
        eye.set(ray.x+.38*Math.cos(seconds*.488+.558),1.14,z+5.99+narrow*.48);
        aim.set(ray.x,ray.y+.14,ray.z);
      }else{
        eye.set(x-.29+1.2*u,1.85-.54*u,z+6.299+narrow*.67);
        aim.set(x-.83*u,1.81-.95*u,z+4.91-u*.74);
      }
      break;
    case 2:
      eye.set(lagoon.x+.131-.646*u,1.032+.136*u,lagoon.z+2.241+narrow*.34);
      aim.set(lagoon.x+.215*u,1.019-.36*u,lagoon.z+1.294);
      break;
    case 3:
      eye.set(x-.87+1.74*u,4.14+narrow*.56,aquarium.z+6.46+narrow);
      aim.set(x,.22,aquarium.z-.95);
      break;
    default:{
      breach(t,pose);
      const arc=smoothstep(t,1.45,3.38)*(1-smoothstep(t,3.4,5.36));
      const end=smoothstep(t,4.55,6.25);
      const near=smoothstep(t,1.15,2.31)*(1-end);
      const lift=Math.max(0,pose.y);
      // The jump and stop-motion controls share the same world pose.
      // Follow the centre of mass, suppressing the high angular velocity
      // of the camera as the animal dives through the surface.
      eye.set(x+lerp(-1.04,1.75,u)+.42*arc,
        5.38+.715*arc+end*.36,42.18+1.06*near+(1.84+.59*(1-near))*narrow-.88*end);
      aim.set(x+pose.x*(mobile?.96:.862),
        2.92+Math.hypot(lift,.39)*.896+.54*arc-.18*end,z+pose.z*.79);
    }
  }
}
