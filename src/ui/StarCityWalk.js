import { MathUtils } from 'three';
import { distance } from '../content/StarCircuit.js';

// One six-stop circuit around each dais, with separate pauses, stride
// lengths and orientation. The player can always meet them at the pin.
export function patrol(v,t,proximity) {
  const i=v.index, leg=1.8+.174*(i%4);
  const phase=t/leg+i*1.71;
  const step=Math.floor(phase);
  const a=i*.83+step*Math.PI/3*(i%2?1:-1);
  const r=(.89+.065*(i%5))*MathUtils.smoothstep(proximity,3.15,7.8);
  const b=a+Math.PI/3*(i%2?1:-1);
  const p=MathUtils.smoothstep(phase-step,.08,.72);
  return {
    x:v.x+r*MathUtils.lerp(Math.cos(a),Math.cos(b),p),
    z:v.z+r*MathUtils.lerp(Math.sin(a),Math.sin(b),p)
  };
}

export function approach(npc,p,t,dt,selected,talking,reduced) {
  const {v,actor,walk,marker}=npc, root=actor.root;
  const gap=distance(v,p);
  const next=selected||reduced?v:patrol(v,t,gap);
  const {x,z}=root.position, stride=distance(root.position,next);
  const speed=npc.ready&&dt>0&&!selected?Math.min(1,stride/dt):0;
  let bearing=root.rotation.y;
  if(gap<4.2||selected||(reduced&&gap<7))bearing=Math.atan2(p.x-v.x,p.z-v.z);
  else if(speed>.04)bearing=Math.atan2(next.x-x,next.z-z);
  else if(!npc.ready||reduced)bearing=Math.atan2(-v.x,-v.z);
  const turn=bearing-root.rotation.y;
  root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*
    (reduced||!npc.ready||selected?1:1-Math.exp(-dt*9));
  if(speed)walk.phase+=stride*4.2;
  walk.weight=selected?0:MathUtils.damp(walk.weight,speed,12,dt);
  root.position.set(next.x,.066,next.z);
  marker.position.set(next.x,2.84+.11*Math.sin(t*2+v.index),next.z);
  marker.rotation.y=.57*Math.sin(t*2);
  if(gap<3.7&&!npc.close)npc.welcome=t;
  npc.close=gap<4.1&&(npc.close||gap<3.7);
  const elapsed=t-npc.welcome;
  const greeting=npc.close&&!reduced&&!selected?
    MathUtils.smoothstep(elapsed,.08,.52)*(1-MathUtils.smoothstep(elapsed,1.3,1.91)):0;
  actor.update(t+v.index,walk,talking&&!reduced,greeting);
  npc.ready=true;
}
