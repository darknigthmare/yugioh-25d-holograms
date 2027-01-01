import { MathUtils } from 'three';
import { distance } from '../content/StarCircuit.js';
import { streetSegment } from '../content/StarWalkways.js';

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

export function approach(npc,p,t,dt,selected,talking,reduced,v=npc.v) {
  const {actor,walk,marker}=npc, root=actor.root;
  const gap=distance(v,p);
  const destination=v.path?.[0];
  let next=selected||reduced||v.kind==='meeting'?v:patrol(v,t,gap);
  // Keep the two wrist consoles clear when the player walks straight
  // through a pin. Use the previous side to avoid flipping at its centre.
  if(!selected&&gap<3.15){
    const radius=1.64;
    if(!npc.side)npc.side=gap>.001?{x:(p.z-v.z)/gap,z:(v.x-p.x)/gap}:{x:1,z:0};
    const side=radius*(1-MathUtils.smoothstep(gap,.51,2.18));
    next={x:v.x+npc.side.x*side,z:v.z+npc.side.z*side};
    // If the player changes direction mid-step, project onto the free
    // arc of the two equal circles centred on player and pin.
    const r=distance(p,next);
    if(r<radius&&gap>.001){
      const x=(v.x-p.x)/gap,z=(v.z-p.z)/gap;
      const dot=r>.001?((next.x-p.x)*x+(next.z-p.z)*z)/r:1;
      const c=Math.min(1,Math.max(dot,gap/(2*radius)));
      const s=Math.sqrt(1-c*c)*((next.z-p.z)*x<(next.x-p.x)*z?-1:1);
      next.x=p.x+radius*(x*c-z*s);
      next.z=p.z+radius*(z*c+x*s);
    }
    // At a bridge parapet only the inner side has room to give way.
    // Never draw the character across a wall from their actual route.
    if(destination&&!streetSegment(v,next)){
      const reflected={x:2*v.x-next.x,z:2*v.z-next.z};
      next=streetSegment(v,reflected)?reflected:v;
    }
  }else npc.side=null;
  const {x,z}=root.position, stride=distance(root.position,next);
  const speed=npc.ready&&dt>0&&!selected&&!reduced?Math.min(1,stride/dt):0;
  let bearing=root.rotation.y;
  if(destination&&!selected)bearing=Math.atan2(destination.x-v.x,destination.z-v.z);
  else if(gap<4.2||selected||(reduced&&gap<7))bearing=Math.atan2(p.x-next.x,p.z-next.z);
  else if(speed>.04)bearing=Math.atan2(next.x-x,next.z-z);
  else if(!npc.ready||reduced)bearing=v.angle??Math.atan2(-v.x,-v.z);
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
  const greeting=npc.close&&!reduced&&!selected&&!destination?
    MathUtils.smoothstep(elapsed,.08,.52)*(1-MathUtils.smoothstep(elapsed,1.3,1.91)):0;
  actor.update(t+v.index,walk,talking&&!reduced,greeting);
  npc.ready=true;
}
