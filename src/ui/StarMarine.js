import * as T from 'three';
import { tank,lagoon } from '../content/StarAquarium.js';
import { orca } from './StarMarineOrca.js';
import { spray } from './StarMarineSpray.js';
import { shoals } from './StarMarineLife.js';
import { reef } from './StarMarineReef.js';

// The gallery and the grandstand share one clock. A numbered show time
// can be scrubbed in either direction without carrying a simulation state.
export function marine(group,eco,{tank:pool=tank,lagoon:nursery=lagoon}={}){
  const root=new T.Group();
  root.name='Faune des bassins';
  root.visible=false;
  group.add(root);
  let swim,foam,shoal,sand;
  let lastTime,lastShow,lastDistance,lastNight;
  return (time,{near=true,distance=0,show=null,night=0,reduced=false}={})=>{
    root.visible=near&&distance<(eco?36:50);
    if(!root.visible)return;
    const t=reduced?0:time;
    const elapsed=Number.isFinite(show)?T.MathUtils.clamp(show,0,8):null;
    if(lastTime===t&&lastShow===elapsed&&lastDistance===distance&&lastNight===night)return;
    lastTime=t;lastShow=elapsed;lastDistance=distance;lastNight=night;
    swim??=orca(root,eco,pool);
    const animal=swim(t,elapsed,night);
    if(distance<31)shoal??=shoals(root,eco,pool,nursery);
    const schools=shoal?.(elapsed??t,night,distance);
    if(distance<(eco?21:28))sand??=reef(root,eco,pool,nursery,schools);
    sand?.(elapsed??t,night,distance,animal);
    if(elapsed!==null)foam??=spray(root,eco,pool);
    foam?.(elapsed,night);
  };
}
